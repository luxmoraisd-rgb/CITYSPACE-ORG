import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  HiOutlineArrowLeft,
  HiOutlineAdjustments,
  HiOutlineChevronDown,
  HiOutlineCalendar,
  HiOutlineLocationMarker,
  HiOutlineTag,
  HiOutlineStar,
  HiOutlineFire,
  HiOutlineSparkles,
} from "react-icons/hi";
import { fetchEventsByCategory, normalizeBackendEvents } from "../../api/eventsApi";
import { matchesQuickDateFilter } from "../../utils/eventSchedule";
import { useLocationContext } from "../home/LocationContext";
import { extractCityName, matchesCityLocation } from "../../utils/location";
import FavoriteButton from "../home/FavoriteButton";
import "./TopNavaratriEvents.css";

const quickFilterOptions = [
  { label: "All Events", value: "all" },
  { label: "This Weekend", value: "weekend" },
  { label: "Under 10 km", value: "nearby" },
  { label: "Dandiya Nights", value: "dandiya" },
  { label: "Garba & Raas", value: "garba" },
];

const TopNavaratriEvents = () => {
  const navigate = useNavigate();
  const { selectedLocation, detectedLocation } = useLocationContext?.() || {};
  const activeCity = extractCityName(selectedLocation || detectedLocation || "Chennai", "Chennai") || "Chennai";

  const [events, setEvents] = useState([]);
  const [activeFilter, setActiveFilter] = useState("all");
  const [sortBy, setSortBy] = useState("recommended");
  const [isFilterMenuOpen, setIsFilterMenuOpen] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, []);

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const apiEvents = normalizeBackendEvents(
          await fetchEventsByCategory("Fests & Fairs")
        );
        const cityEvents = apiEvents.filter((item) =>
          matchesCityLocation(item.eventLocation || item.location, activeCity)
        );
        setEvents(activeCity ? cityEvents : apiEvents);
      } catch (err) {
        console.error("Error loading Navaratri events:", err);
      }
    };
    fetchEvents();
  }, [activeCity]);

  const filteredEvents = events
    .filter((item) => {
      if (activeFilter === "all") return true;
      if (activeFilter === "nearby") return (item.distanceKm || 6) <= 10;
      if (activeFilter === "weekend") {
        return matchesQuickDateFilter(item, "weekend");
      }
      if (activeFilter === "dandiya") {
        return item.title?.toLowerCase().includes("dandiya") || item.category?.toLowerCase().includes("dandiya");
      }
      if (activeFilter === "garba") {
        return item.title?.toLowerCase().includes("garba") || item.category?.toLowerCase().includes("garba");
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === "priceAsc") return (a.priceValue || 500) - (b.priceValue || 500);
      if (sortBy === "priceDesc") return (b.priceValue || 500) - (a.priceValue || 500);
      if (sortBy === "rating") return Number(b.rating || 0) - Number(a.rating || 0);
      return 0;
    });

  return (
    <div className="navaratri-page-root events-page-theme-dark">
      <main className="navaratri-page-container">
        {/* Top Breadcrumb */}
        <Link to="/events" className="navaratri-breadcrumb">
        <HiOutlineArrowLeft aria-hidden="true" />
        <span>Back to Events</span>
      </Link>

      {/* Hero Banner */}
      <section className="navaratri-hero-banner" aria-label="Festival Fever Showcase">
        <div className="navaratri-hero-content">
          <div className="navaratri-hero-badge">
            <HiOutlineSparkles aria-hidden="true" />
            <span>Grand Festive Special 2026</span>
          </div>
          <h1 className="navaratri-hero-title">Festival Fever</h1>
          <p className="navaratri-hero-subtitle">
            Immerse yourself in high-energy festive celebrations, live musical beats, vibrant festive attire, and grand cultural gatherings across the city.
          </p>
          <div className="navaratri-hero-stats">
            <div className="navaratri-stat-item">
              <strong>15+</strong>
              <span>Grand Venues</span>
            </div>
            <div className="navaratri-stat-divider" />
            <div className="navaratri-stat-item">
              <strong>100k+</strong>
              <span>Celebrants</span>
            </div>
            <div className="navaratri-stat-divider" />
            <div className="navaratri-stat-item">
              <strong>10 Days</strong>
              <span>Non-stop Celebrations</span>
            </div>
          </div>
        </div>
      </section>

      {/* Toolbar / Filters */}
      <section className="navaratri-toolbar-section">
        <div className="navaratri-toolbar-header">
          <div>
            <h2 className="navaratri-section-title">All Festival Fever Events</h2>
            <p className="navaratri-section-count">
              Showing <strong>{filteredEvents.length}</strong> festive experiences
            </p>
          </div>

          <div className="navaratri-controls-group">
            <div className="navaratri-filter-dropdown-wrap">
              <button
                className="navaratri-sort-btn"
                type="button"
                onClick={() => setIsFilterMenuOpen((prev) => !prev)}
                aria-expanded={isFilterMenuOpen}
              >
                <HiOutlineAdjustments aria-hidden="true" />
                <span>Sort & Filter</span>
                <HiOutlineChevronDown aria-hidden="true" />
              </button>

              {isFilterMenuOpen && (
                <div className="navaratri-dropdown-menu">
                  <label htmlFor="navaratri-sort">Sort Events By</label>
                  <select
                    id="navaratri-sort"
                    value={sortBy}
                    onChange={(e) => {
                      setSortBy(e.target.value);
                      setIsFilterMenuOpen(false);
                    }}
                  >
                    <option value="recommended">Featured / Recommended</option>
                    <option value="priceAsc">Price: Low to High</option>
                    <option value="priceDesc">Price: High to Low</option>
                    <option value="rating">Highest Rated</option>
                  </select>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Quick Filter Chips */}
        <div className="navaratri-chips-row">
          {quickFilterOptions.map((chip) => (
            <button
              key={chip.value}
              type="button"
              className={`navaratri-chip${activeFilter === chip.value ? " is-active" : ""}`}
              onClick={() => setActiveFilter(chip.value)}
            >
              {chip.label}
            </button>
          ))}
        </div>
      </section>

      {/* Events Grid */}
      <section className="navaratri-events-grid" aria-label="Navaratri event cards">
        {filteredEvents.map((event) => (
          <article
            key={event.id}
            className="navaratri-card"
            onClick={() => navigate(`/events/${event.id}`)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === "Enter" && navigate(`/events/${event.id}`)}
          >
            <div className="navaratri-card-media">
              {event.image && (
                <img
                  src={event.image}
                  alt={event.title}
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              )}
              {event.badge && <span className="navaratri-card-badge">{event.badge}</span>}
              <FavoriteButton
                className="card-favorite-button"
                item={{
                  id: `experience:${event.id}`,
                  eventId: event.id,
                  title: event.title,
                  category: event.category || "Navaratri Events",
                  location: event.location,
                  image: event.image,
                  price: event.price,
                  route: `/events/${event.id}`,
                  state: { event },
                }}
              />
            </div>

            <div className="navaratri-card-info">
              <div className="navaratri-card-header-row">
                <p className="navaratri-card-category">{event.category || "Garba & Dandiya"}</p>
                  <span className="navaratri-card-rating-inline">
                    <HiOutlineStar aria-hidden="true" />
                    <span>{Number(event.rating || 0).toFixed(1)}</span>
                  </span>
              </div>

              <h3 className="navaratri-card-title">{event.title}</h3>

              {event.badge && (
                <div className="navaratri-card-badge-row">
                  <span className="navaratri-card-badge-inline">
                    <HiOutlineSparkles aria-hidden="true" />
                    <span>{event.badge}</span>
                  </span>
                </div>
              )}

              <p className="navaratri-card-meta">
                <HiOutlineCalendar aria-hidden="true" />
                <span>{event.date}</span>
              </p>

              <p className="navaratri-card-meta">
                <HiOutlineLocationMarker aria-hidden="true" />
                <span>{event.location}</span>
              </p>

              <div className="navaratri-card-footer">
                <div className="navaratri-card-price">
                  <span className="navaratri-price-label">Tickets from</span>
                  <span className="navaratri-price-val">{event.price}</span>
                </div>

                <button
                  type="button"
                  className="navaratri-card-action"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(`/events/${event.id}`);
                  }}
                >
                  Book Now
                </button>
              </div>
            </div>
          </article>
        ))}
        {filteredEvents.length === 0 && (
          <p className="navaratri-empty-state">No festival events are available right now.</p>
        )}
      </section>

      {/* Festival Guide & FAQs */}
      <section className="navaratri-guide-section">
        <h2>Navaratri 2026 Celebration Guide</h2>
        <div className="navaratri-guide-grid">
          <div className="navaratri-guide-item">
            <h4>Traditional Dress Code</h4>
            <p>Embrace colorful Chaniya Cholis and Kediyu Kurta sets. Many venues host best-dressed competitions with exciting prizes!</p>
          </div>
          <div className="navaratri-guide-item">
            <h4>Dandiya Sticks</h4>
            <p>Complimentary dandiya sticks are provided at select premium venues, or you can purchase handcrafted wooden sets on-site.</p>
          </div>
          <div className="navaratri-guide-item">
            <h4>Festive Food Stalls</h4>
            <p>Savor authentic Fafda, Jalebi, Dhokla, and special Navratri Vrat-friendly menus curated by renowned Gujarati caterers.</p>
          </div>
          <div className="navaratri-guide-item">
            <h4>Safety & Parking</h4>
            <p>All venues feature reserved parking, dedicated women security teams, and well-lit entry & exit passages.</p>
          </div>
        </div>
      </section>
      </main>
    </div>
  );
};

export default TopNavaratriEvents;
