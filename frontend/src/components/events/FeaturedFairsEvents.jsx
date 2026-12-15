import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  HiOutlineChevronLeft,
  HiOutlineChevronRight,
  HiOutlineArrowLeft,
  HiOutlineAdjustments,
  HiOutlineChevronDown,
} from "react-icons/hi";
import Eventscard from "./Eventscard";
import { fetchCategoryEvents } from "../../api/categoryEventsApi";
import { useLocationContext } from "../home/LocationContext";
import { extractCityName } from "../../utils/location";
import {
  matchesQuickDateFilter,
} from "../../utils/eventSchedule";
import "./FeaturedFairsEvents.css";

const quickFilterOptions = [
  { label: "Today", value: "today" },
  { label: "Tomorrow", value: "tomorrow" },
  { label: "This Weekend", value: "weekend" },
  { label: "Under 10 km", value: "nearby" },
];

export const FeaturedFairsSection = () => {
  const { selectedLocation, detectedLocation } = useLocationContext?.() || {};
  const activeCity = extractCityName(selectedLocation || detectedLocation || "Chennai", "Chennai") || "Chennai";

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const carouselRef = useRef(null);

  useEffect(() => {
    const fetchFairsEvents = async () => {
      try {
        setLoading(true);
        const list = await fetchCategoryEvents(["fair", "fairs", "fest", "fests", "carnival", "bazaar", "exhibition", "mela"], "Fests & Fairs", "", activeCity);
        setEvents(list);
      } catch (err) {
        console.error("Error loading featured fairs:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchFairsEvents();
  }, [activeCity]);

  // Mouse wheel horizontal scrolling & mouse drag-to-scroll
  useEffect(() => {
    const el = carouselRef.current;
    if (!el) return;

    let isDown = false;
    let startX = 0;
    let scrollLeft = 0;

    const onMouseDown = (e) => {
      if (e.target.closest("button") || e.target.closest("a") || e.target.closest(".cyber-event-floating-capsule")) return;
      isDown = true;
      startX = e.pageX - el.offsetLeft;
      scrollLeft = el.scrollLeft;
      el.style.cursor = "grabbing";
    };

    const onMouseLeave = () => {
      isDown = false;
      el.style.cursor = "grab";
    };

    const onMouseUp = () => {
      isDown = false;
      el.style.cursor = "grab";
    };

    const onMouseMove = (e) => {
      if (!isDown) return;
      e.preventDefault();
      const x = e.pageX - el.offsetLeft;
      const walk = (x - startX) * 1.8;
      el.scrollLeft = scrollLeft - walk;
    };

    el.style.cursor = "grab";
    el.addEventListener("mousedown", onMouseDown);
    el.addEventListener("mouseleave", onMouseLeave);
    el.addEventListener("mouseup", onMouseUp);
    el.addEventListener("mousemove", onMouseMove);

    return () => {
      el.removeEventListener("mousedown", onMouseDown);
      el.removeEventListener("mouseleave", onMouseLeave);
      el.removeEventListener("mouseup", onMouseUp);
      el.removeEventListener("mousemove", onMouseMove);
    };
  }, [events.length, loading]);

  return (
    <section className="featured-fairs-section" aria-labelledby="featured-fairs-heading">
      <div className="featured-fairs-header">
        <h1 className="featured-fairs-heading" id="featured-fairs-heading">
          Featured
        </h1>
      </div>

      <div className="featured-fairs-track-wrapper">
        <div
          className="featured-fairs-track"
          ref={carouselRef}
          role="region"
          aria-roledescription="carousel"
          aria-label="Featured fests & fairs events"
        >
          {loading ? (
            <p className="featured-fairs-message">Loading featured events...</p>
          ) : events.length ? (
            events.map((event) => (
              <Eventscard
                key={event.id}
                id={event.id}
                title={event.title}
                location={event.location}
                date={event.date}
                image={event.image}
                showImage={true}
              />
            ))
          ) : (
            <p className="featured-fairs-message">No featured events available right now.</p>
          )}
        </div>
      </div>
    </section>
  );
};

export const AllFairsSection = () => {
  const { selectedLocation, detectedLocation } = useLocationContext?.() || {};
  const activeCity = extractCityName(selectedLocation || detectedLocation || "Chennai", "Chennai") || "Chennai";

  const [fairs, setFairs] = useState([]);
  const [activeFilter, setActiveFilter] = useState("");
  const [isFilterMenuOpen, setIsFilterMenuOpen] = useState(false);
  const [sortBy, setSortBy] = useState("default");

  useEffect(() => {
    const fetchFairs = async () => {
      try {
        const list = await fetchCategoryEvents(["fair", "fairs", "fest", "fests", "carnival", "bazaar", "exhibition", "mela"], "Fests & Fairs", "", activeCity);
        setFairs(list);
      } catch (err) {
        console.error("Error loading all fairs events:", err);
      }
    };

    fetchFairs();
  }, [activeCity]);

  const filteredFairs = fairs
    .filter((item) => {
      if (!activeFilter) return true;
      if (activeFilter === "nearby") return (item.distanceKm || 0) <= 10;
      return matchesQuickDateFilter(item, activeFilter);
    })
    .sort((a, b) => {
      if (sortBy === "priceAsc") return (a.priceValue || 0) - (b.priceValue || 0);
      if (sortBy === "priceDesc") return (b.priceValue || 0) - (a.priceValue || 0);
      return 0;
    });

  return (
    <section className="all-fairs-section" aria-labelledby="all-fairs-heading">
      <div className="all-fairs-header">
        <h2 className="all-fairs-heading" id="all-fairs-heading">
          All Fests & Fairs Events
        </h2>
      </div>

      <div className="all-fairs-filter-bar">
        <div className="all-fairs-filter-menu-wrapper">
          <button
            type="button"
            className="all-fairs-filter-trigger"
            onClick={() => setIsFilterMenuOpen((prev) => !prev)}
            aria-expanded={isFilterMenuOpen}
          >
            <HiOutlineAdjustments aria-hidden="true" />
            <span>Filters</span>
            <HiOutlineChevronDown aria-hidden="true" />
          </button>

          {isFilterMenuOpen && (
            <div className="all-fairs-dropdown">
              <label htmlFor="fairs-sort-select">Sort By</label>
              <select
                id="fairs-sort-select"
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value);
                  setIsFilterMenuOpen(false);
                }}
              >
                <option value="default">Recommended</option>
                <option value="priceAsc">Price: Low to High</option>
                <option value="priceDesc">Price: High to Low</option>
              </select>
            </div>
          )}
        </div>

        {quickFilterOptions.map((filter) => (
          <button
            key={filter.value}
            type="button"
            className={`all-fairs-chip${activeFilter === filter.value ? " is-active" : ""}`}
            onClick={() => setActiveFilter((current) => (current === filter.value ? "" : filter.value))}
          >
            {filter.label}
          </button>
        ))}
      </div>

      <div className="all-fairs-grid">
        {filteredFairs.map((item) => (
          <Eventscard
            key={item.id}
            id={item.id}
            title={item.title}
            location={item.location}
            date={item.date}
            price={item.price}
            image={item.image}
            type="event"
            category="Fairs & Festivals"
            showImage={true}
          />
        ))}
      </div>
    </section>
  );
};

const FeaturedFairsEvents = () => {
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, []);

  return (
    <div className="events-page-theme-dark featured-category-page-root">
      <main className="featured-fairs-page">
        <Link to="/events" className="featured-fairs-breadcrumb">
          <HiOutlineArrowLeft aria-hidden="true" />
          <span>Back to Events</span>
        </Link>
        <FeaturedFairsSection />
        <AllFairsSection />
      </main>
    </div>
  );
};

export default FeaturedFairsEvents;
