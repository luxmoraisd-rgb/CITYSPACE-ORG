import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Diningexperience.css";
import Footer from "../home/Footer";
import FavoriteButton from "../home/FavoriteButton";
import DiningHeroSlider from "./DiningHeroSlider";
import { isDiningOpen, getDiningOpeningTimeLabel } from "./diningHours";
import { useLocationContext } from "../home/LocationContext";
import { attachDiningHoursBanner, fetchDiningData } from "../../api/diningApi";
import { extractCityName, matchesCityLocation } from "../../utils/location";
import { formatIsoOrDisplayDate } from "../../utils/eventSchedule";
import diningFallbackBanner from "../../Assets/banner1.jpg";

const normalizeImages = (images) => {
  if (Array.isArray(images)) return images.filter(Boolean);
  if (typeof images === "string") return images.split(/\s+/).filter(Boolean);
  return [];
};

const Diningexperience = () => {
  const [categories, setCategories] = useState([]);
  const [banners, setBanners] = useState([]);
  const [heroItems, setHeroItems] = useState([]);
  const [diningShops, setDiningShops] = useState([]);
  const [showAllDiningShops, setShowAllDiningShops] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [requiresAuth, setRequiresAuth] = useState(false);
  const [currentTime, setCurrentTime] = useState(() => new Date());
  const categoryCarouselRef = useRef(null);
  const { selectedLocation, detectedLocation, coordinates } = useLocationContext();
  const activeCity = extractCityName(selectedLocation || detectedLocation || "Chennai", "Chennai") || "Chennai";
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const selectCategory = (category) => {
    setSelectedCategory(category);
    setShowAllDiningShops(false);
  };

  const isLoading = loading;

  useEffect(() => {
    let active = true;

    const loadDiningFromBackend = async () => {
      setLoading(true);
      setLoadError("");
      setRequiresAuth(false);
      try {
        const data = await fetchDiningData({
          subCategoryName: selectedCategory,
          location: activeCity,
          latitude: coordinates?.latitude,
          longitude: coordinates?.longitude,
        });
        if (!active) return;

        const apiCategories = Array.isArray(data?.categories)
          ? data.categories
              .filter((cat) => Boolean(cat?.categoryName && String(cat.categoryName).trim()))
              .map((cat) => ({
                id: cat.categoryId || cat.id || cat.categoryName,
                name: String(cat.categoryName).trim(),
                image: cat.categoryImage || cat.image || "",
                location: String(cat.location || "").trim(),
              }))
          : [];

        const visibleCategories = [];
        const seenCategoryNames = new Set();
        for (const category of apiCategories) {
          const location = String(category.location || "").trim();
          if (location && activeCity && !matchesCityLocation(location, activeCity)) {
            continue;
          }
          const key = category.name.toLowerCase();
          if (seenCategoryNames.has(key)) continue;
          seenCategoryNames.add(key);
          visibleCategories.push(category);
        }
        setCategories(visibleCategories);

        const apiBanners = Array.isArray(data?.banners) ? data.banners.filter(Boolean) : [];
        if (apiBanners.length > 0 || selectedCategory === "All") {
          setBanners(apiBanners);
        }

        const items = (Array.isArray(data?.items) ? data.items : []).filter((item) => {
          const itemId = String(item?.eventId || item?.id || "");
          return !itemId.startsWith("STORE_") && !itemId.startsWith("CSSTR");
        });
        let mappedItems = items.map((item) => {
          const images = normalizeImages(item.eventImages);
          const itemCategory = selectedCategory !== "All" ? selectedCategory : (item.category || "Dining");
          const categoryNames = [item.category, itemCategory]
            .map((name) => String(name || "").trim().toLowerCase())
            .filter(Boolean);
          const categoryLocation =
            apiCategories.find((category) => categoryNames.includes(category.name.trim().toLowerCase()))?.location || "";
          const itemLocation = categoryLocation || item.eventLocation || item.location;
          const priceValue = item.eventPrice != null ? item.eventPrice : (item.price || "");
          const shortDescription =
            item.shortDescription ||
            item.short_description ||
            item.eventDescription ||
            item.description ||
            "";
          return {
            ...item,
            id: item.eventId || item.id,
            eventId: item.eventId || item.id,
            name: item.eventName || item.name || "Dining Restaurant",
            category: item.category || itemCategory,
            image: images[0] || item.image || "",
            images: images.length > 0 ? images : (item.image ? [item.image] : []),
            price: priceValue,
            priceRange: priceValue !== "" ? `₹${priceValue}` : (item.priceRange || ""),
            location: itemLocation || "",
            address: item.eventLocation || item.address || "",
            date: item.eventDate ? formatIsoOrDisplayDate(item.eventDate) : (item.date || ""),
            eventDate: item.eventDate || item.date || "",
            time: item.eventTime || item.time || "11:00 AM - 11:30 PM",
            timings: item.eventTime || item.time || "11:00 AM - 11:30 PM",
            shortDescription,
            description: item.eventDescription || item.description || "",
            rating: item.rating != null ? item.rating : 0.0,
            offer: item.offer || item.offerText || "",
            eventName: item.eventName || item.name,
            eventLocation: itemLocation || "",
            eventImages: images.length > 0 ? images : (item.image ? [item.image] : []),
            eventDescription: item.eventDescription || item.description,
            eventTime: item.eventTime || item.time,
          };
        });

        if (activeCity) {
          mappedItems = mappedItems.filter((item) => {
            const location = item.eventLocation || item.location;
            return !location || matchesCityLocation(location, activeCity);
          });
        }

        const withHours = await attachDiningHoursBanner(mappedItems);
        if (!active) return;
        setDiningShops(withHours);
        if (selectedCategory === "All") {
          setHeroItems(mappedItems);
        } else if (mappedItems.length > 0) {
          setHeroItems((prev) => (prev.length > 0 ? prev : mappedItems));
        } else {
          setHeroItems([]);
        }

        if (mappedItems.length === 0 && data?.emptyMessage) {
          setLoadError(data.emptyMessage);
        }
      } catch (err) {
        if (!active) return;
        setDiningShops([]);
        if (selectedCategory === "All") {
          setHeroItems([]);
        }
        setCategories([]);
        const status = err?.response?.status;
        if (status === 401 || status === 403) {
          setRequiresAuth(true);
          setLoadError("Please sign in to view dining restaurants from the database.");
        } else if (status === 404) {
          setLoadError(
            err?.response?.data?.message ||
              `No dining restaurants found in ${selectedLocation || activeCity || "your area"}.`
          );
        } else {
          setLoadError(
            err?.response?.data?.message ||
              "Unable to load dining restaurants from database."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadDiningFromBackend();

    const handleAuthChange = () => {
      loadDiningFromBackend();
    };
    window.addEventListener("auth-change", handleAuthChange);

    return () => {
      active = false;
      window.removeEventListener("auth-change", handleAuthChange);
    };
  }, [selectedCategory, activeCity, coordinates?.latitude, coordinates?.longitude]);

  useEffect(() => {
    const carousel = categoryCarouselRef.current;
    if (!carousel || categories.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      if (carousel.matches(":hover, :focus-within")) return;

      const firstCategory = carousel.querySelector(".dining-category-card");
      const maxScroll = carousel.scrollWidth - carousel.clientWidth;
      if (!firstCategory || maxScroll <= 1) return;

      if (carousel.scrollLeft >= maxScroll - 1) {
        carousel.scrollLeft = 0;
      } else {
        carousel.scrollBy({ left: firstCategory.getBoundingClientRect().width, behavior: "smooth" });
      }
    }, 4000);

    return () => window.clearInterval(timer);
  }, [categories.length]);

  return (
    <div className="dining-page-root">
      <DiningHeroSlider
        banners={banners}
        items={heroItems}
      />

      {categories.length > 0 && (
        <section
          id="dining-categories"
          className="dining-category-banner-section"
          aria-label="Dining categories"
        >
          <div className="dining-category-panels" ref={categoryCarouselRef}>
            {categories.map((category, index) => {
              const isSelected = selectedCategory === category.name;
              return (
                <button
                  key={`dining-category-${category.id || category.name || index}`}
                  type="button"
                  className={`dining-category-card${isSelected ? " selected" : ""}`}
                  onClick={() => selectCategory(isSelected ? "All" : category.name)}
                  aria-pressed={isSelected}
                >
                  {category.image && (
                    <img
                      src={category.image}
                      alt=""
                      className="dining-category-image"
                      onError={(event) => {
                        event.currentTarget.style.display = "none";
                      }}
                    />
                  )}
                  <span className="dining-category-overlay">
                    <span className="dining-category-name">{category.name}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

    <div className="dining-page-container">
      {/* All Dining Shops */}
      <div className="dining-section" id="dining-shops">
        <h2 className="dining-section-title">{selectedCategory === "All" ? "All Dining Shops" : `${selectedCategory} Shops`}</h2>

        {loadError && diningShops.length > 0 && (
          <p role="alert" style={{ color: '#be123c', marginBottom: '16px' }}>
            {loadError}{" "}
            {requiresAuth && (
              <Link to="/signin" style={{ fontWeight: 700, textDecoration: 'underline', marginLeft: '8px' }}>
                Sign In
              </Link>
            )}
          </p>
        )}
        {isLoading && diningShops.length === 0 && (
          <p style={{ color: '#71717a', padding: '16px 0' }}>Loading dining restaurants from database...</p>
        )}
        {!isLoading && diningShops.length === 0 && (
          <div className="dining-empty-state" style={{
            textAlign: 'center',
            padding: '48px 24px',
            background: 'var(--cs-bg-surface, #ffffff)',
            borderRadius: '20px',
            border: '1px solid var(--cs-border-subtle, rgba(24, 24, 27, 0.12))',
            margin: '24px 0 40px',
          }}>
            <div style={{ fontSize: '42px', marginBottom: '14px' }}>🍽️</div>
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: 'var(--cs-text-primary, #18181b)', marginBottom: '8px' }}>
              No Dining Restaurants Found
            </h3>
            <p style={{ color: 'var(--cs-text-secondary, #71717a)', maxWidth: '480px', margin: '0 auto 18px', fontSize: '14px', lineHeight: '1.5' }}>
              {loadError || `There are no dining restaurants found in ${selectedLocation || activeCity || 'your area'}${selectedCategory !== 'All' ? ` for "${selectedCategory}"` : ''} in the database.`}
            </p>
            {requiresAuth && (
              <div style={{ marginBottom: '16px' }}>
                <Link to="/signin" style={{ color: '#b45309', fontWeight: 700, textDecoration: 'underline', fontSize: '14px' }}>
                  Sign In
                </Link>
              </div>
            )}
            {selectedCategory !== 'All' && (
              <button
                type="button"
                onClick={() => selectCategory('All')}
                style={{
                  background: '#b45309',
                  color: '#ffffff',
                  border: 'none',
                  padding: '10px 22px',
                  borderRadius: '24px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  fontSize: '14px',
                  transition: 'background 0.2s ease',
                }}
                onMouseOver={(e) => { e.currentTarget.style.background = '#92400e'; }}
                onMouseOut={(e) => { e.currentTarget.style.background = '#b45309'; }}
              >
                View All Dining
              </button>
            )}
          </div>
        )}
        {/* Cards: static 5-column row for <= 5 cards, auto-scrolling marquee for 6+ cards */}
        {diningShops.length === 0 ? null : (() => {
          const renderDiningCard = (item, keyPrefix, idx) => {
            const isOpen = item.hoursClosed ? false : isDiningOpen(item.time, currentTime);
            const parts = String(item.location || "")
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean);
            const uniqueLocation = [...new Set(parts.map((p) => p.toLowerCase()))]
              .map((l) => parts.find((p) => p.toLowerCase() === l))
              .join(", ");

            return (
              <article
                key={`${keyPrefix}-${item.id || idx}`}
                className={`dining-card${isOpen ? "" : " is-closed"}`}
                onTouchStart={() => {}}
                onClick={() => {
                  navigate(`/dining/${encodeURIComponent(item.id)}`, { state: { diningData: item } });
                }}
              >
                {/* Circular Photo Wrap with Dashed Ring */}
                <div className="dining-card-img-ring">
                  <img
                    src={item.image || diningFallbackBanner}
                    alt={item.name}
                    className="dining-card-circle-img"
                    loading="lazy"
                    onError={(e) => {
                      const fallback = diningFallbackBanner;
                      if (e.target.src !== fallback) {
                        e.target.src = fallback;
                      }
                    }}
                  />
                </div>

                {/* Card Body */}
                <div className="dining-card-body">
                  <h3 className="dining-card-title">{item.name}</h3>
                  {uniqueLocation && (
                    <p className="dining-card-subtitle">
                      <svg
                        className="dining-card-loc-icon"
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                        <circle cx="12" cy="10" r="3" />
                      </svg>
                      <span>{uniqueLocation}</span>
                    </p>
                  )}
                  {item.shortDescription && (
                    <p className="dining-card-desc">
                      {item.shortDescription}
                    </p>
                  )}
                </div>
              </article>
            );
          };

          if (diningShops.length >= 6) {
            return (
              <div className="dining-cards-marquee-wrapper">
                <div className="dining-cards-marquee-track">
                  <div className="dining-cards-marquee-group">
                    {diningShops.map((item, idx) => renderDiningCard(item, "shop-1", idx))}
                  </div>
                  <div className="dining-cards-marquee-group" aria-hidden="true">
                    {diningShops.map((item, idx) => renderDiningCard(item, "shop-2", idx))}
                  </div>
                </div>
              </div>
            );
          }

          return (
            <div className="dining-cards-grid">
              {diningShops.map((item, idx) => renderDiningCard(item, "shop", idx))}
            </div>
          );
        })()}
      </div>
    </div>

    <Footer />
    </div>
  );
};

export default Diningexperience;
