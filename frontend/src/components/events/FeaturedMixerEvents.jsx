import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  HiOutlineChevronLeft,
  HiOutlineChevronRight,
  HiOutlineArrowLeft,
  HiOutlineAdjustments,
  HiOutlineChevronDown,
  HiOutlineTag,
} from "react-icons/hi";
import Eventscard from "./Eventscard";
import { fetchCategoryEvents } from "../../api/categoryEventsApi";
import { useLocationContext } from "../home/LocationContext";
import { extractCityName } from "../../utils/location";
import {
  matchesQuickDateFilter,
} from "../../utils/eventSchedule";
import "./FeaturedMixerEvents.css";

const quickFilterOptions = [
  { label: "Today", value: "today" },
  { label: "Tomorrow", value: "tomorrow" },
  { label: "This Weekend", value: "weekend" },
  { label: "Under 10 km", value: "nearby" },
];

export const FeaturedMixerSection = () => {
  const { selectedLocation, detectedLocation } = useLocationContext?.() || {};
  const activeCity = extractCityName(selectedLocation || detectedLocation || "Chennai", "Chennai") || "Chennai";

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const carouselRef = useRef(null);

  useEffect(() => {
    const loadEvents = async () => {
      try {
        const mixerEvents = await fetchCategoryEvents(["mixer", "social", "dating", "networking", "party", "meetup", "concert"], "Social Mixers", "", activeCity);
        setEvents(mixerEvents);
      } catch (error) {
        console.error("Error loading mixer events:", error);
      } finally {
        setLoading(false);
      }
    };

    loadEvents();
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
    <section className="featured-mixer-section" aria-labelledby="featured-mixer-heading">
      <div className="featured-mixer-header">
        <h1 className="featured-mixer-heading" id="featured-mixer-heading">
          Featured
        </h1>
      </div>

      <div className="featured-mixer-track-wrapper">
        <div
          className="featured-mixer-track"
          ref={carouselRef}
          role="region"
          aria-roledescription="carousel"
          aria-label="Featured social mixer events"
        >
          {loading ? (
            <p className="featured-mixer-message">Loading featured events...</p>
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
            <p className="featured-mixer-message">No featured events available right now.</p>
          )}
        </div>
      </div>
    </section>
  );
};

export const AllMixersSection = () => {
  const { selectedLocation, detectedLocation } = useLocationContext?.() || {};
  const activeCity = extractCityName(selectedLocation || detectedLocation || "Chennai", "Chennai") || "Chennai";

  const [mixers, setMixers] = useState([]);
  const [activeFilter, setActiveFilter] = useState("");
  const [isFilterMenuOpen, setIsFilterMenuOpen] = useState(false);
  const [sortBy, setSortBy] = useState("default");

  useEffect(() => {
    const fetchMixers = async () => {
      try {
        const list = await fetchCategoryEvents(["mixer", "social", "dating", "networking", "party", "meetup", "concert"], "Social Mixers", "", activeCity);
        setMixers(list);
      } catch (err) {
        console.error("Error loading all mixer events:", err);
      }
    };

    fetchMixers();
  }, [activeCity]);

  const filteredMixers = mixers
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
    <section className="all-mixers-section" aria-labelledby="all-mixers-heading">
      <h2 className="all-mixers-heading" id="all-mixers-heading">
        All Music Events
      </h2>

      <div className="all-mixers-toolbar">
        <div className="all-mixers-filter-wrap">
          <button
            className="all-mixers-filter-btn"
            type="button"
            aria-expanded={isFilterMenuOpen}
            onClick={() => setIsFilterMenuOpen((prev) => !prev)}
          >
            <HiOutlineAdjustments aria-hidden="true" />
            <span>Filters</span>
            <HiOutlineChevronDown aria-hidden="true" />
          </button>

          {isFilterMenuOpen && (
            <div className="all-mixers-dropdown">
              <label htmlFor="mixer-sort-select">Sort by</label>
              <select
                id="mixer-sort-select"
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
            className={`all-mixers-chip${activeFilter === filter.value ? " is-active" : ""}`}
            onClick={() => setActiveFilter((current) => (current === filter.value ? "" : filter.value))}
          >
            {filter.label}
          </button>
        ))}
      </div>

      <div className="all-mixers-grid">
        {filteredMixers.map((item) => (
          <Eventscard
            key={item.id}
            id={item.id}
            title={item.title}
            location={item.location}
            date={item.date}
            price={item.price}
            image={item.image}
            badge={item.badge}
            type="event"
            category="Social Mixer"
            showImage={true}
          />
        ))}
      </div>
    </section>
  );
};

const FeaturedMixerEvents = () => {
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, []);

  return (
    <div className="events-page-theme-dark featured-category-page-root">
      <main className="featured-mixer-page">
        <Link to="/events" className="featured-mixer-breadcrumb">
          <HiOutlineArrowLeft aria-hidden="true" />
          <span>Back to Events</span>
        </Link>
        <FeaturedMixerSection />
        <AllMixersSection />
      </main>
    </div>
  );
};

export default FeaturedMixerEvents;
