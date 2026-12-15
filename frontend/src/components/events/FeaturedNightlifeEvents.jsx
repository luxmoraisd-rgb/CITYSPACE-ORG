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
import "./FeaturedNightlifeEvents.css";

const quickFilterOptions = [
  { label: "Today", value: "today" },
  { label: "Tomorrow", value: "tomorrow" },
  { label: "This Weekend", value: "weekend" },
  { label: "Under 10 km", value: "nearby" },
];

export const FeaturedNightlifeSection = () => {
  const { selectedLocation, detectedLocation } = useLocationContext?.() || {};
  const activeCity = extractCityName(selectedLocation || detectedLocation || "Chennai", "Chennai") || "Chennai";

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const carouselRef = useRef(null);

  useEffect(() => {
    const loadEvents = async () => {
      try {
        const nightlifeEvents = await fetchCategoryEvents(["nightlife", "club", "dj", "party", "bar", "lounge", "techno"], "Nightlife", "", activeCity);
        setEvents(nightlifeEvents);
      } catch (error) {
        console.error("Error loading nightlife events:", error);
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
    <section className="featured-nightlife-section" aria-labelledby="featured-nightlife-heading">
      <div className="featured-nightlife-header">
        <h1 className="featured-nightlife-heading" id="featured-nightlife-heading">
          Featured
        </h1>
      </div>

      <div className="featured-nightlife-track-wrapper">
        <div
          className="featured-nightlife-track"
          ref={carouselRef}
          role="region"
          aria-roledescription="carousel"
          aria-label="Featured nightlife events"
        >
          {loading ? (
            <p className="featured-nightlife-message">Loading featured events...</p>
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
            <p className="featured-nightlife-message">No featured events available right now.</p>
          )}
        </div>
      </div>
    </section>
  );
};

export const AllNightlifeSection = () => {
  const { selectedLocation, detectedLocation } = useLocationContext?.() || {};
  const activeCity = extractCityName(selectedLocation || detectedLocation || "Chennai", "Chennai") || "Chennai";

  const [nightlifes, setNightlifes] = useState([]);
  const [activeFilter, setActiveFilter] = useState("");
  const [isFilterMenuOpen, setIsFilterMenuOpen] = useState(false);
  const [sortBy, setSortBy] = useState("default");

  useEffect(() => {
    const fetchNightlifes = async () => {
      try {
        const list = await fetchCategoryEvents(["nightlife", "club", "dj", "party", "bar", "lounge", "techno"], "Nightlife", "", activeCity);
        setNightlifes(list);
      } catch (err) {
        console.error("Error loading all nightlife events:", err);
      }
    };

    fetchNightlifes();
  }, [activeCity]);

  const filteredNightlifes = nightlifes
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
    <section className="all-nightlife-section" aria-labelledby="all-nightlife-heading">
      <h2 className="all-nightlife-heading" id="all-nightlife-heading">
        All Nightlife Events
      </h2>

      <div className="all-nightlife-toolbar">
        <div className="all-nightlife-filter-wrap">
          <button
            className="all-nightlife-filter-btn"
            type="button"
            aria-expanded={isFilterMenuOpen}
            onClick={() => setIsFilterMenuOpen((prev) => !prev)}
          >
            <HiOutlineAdjustments aria-hidden="true" />
            <span>Filters</span>
            <HiOutlineChevronDown aria-hidden="true" />
          </button>

          {isFilterMenuOpen && (
            <div className="all-nightlife-dropdown">
              <label htmlFor="nightlife-sort-select">Sort by</label>
              <select
                id="nightlife-sort-select"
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
            className={`all-nightlife-chip${activeFilter === filter.value ? " is-active" : ""}`}
            onClick={() => setActiveFilter((current) => (current === filter.value ? "" : filter.value))}
          >
            {filter.label}
          </button>
        ))}
      </div>

      <div className="all-nightlife-grid">
        {filteredNightlifes.map((item) => (
          <Eventscard
            key={item.id}
            id={item.id}
            title={item.title}
            location={item.location}
            date={item.date}
            price={item.price}
            image={item.image}
            type="event"
            category="Nightlife"
            showImage={true}
          />
        ))}
      </div>
    </section>
  );
};

const FeaturedNightlifeEvents = () => {
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, []);

  return (
    <div className="events-page-theme-dark featured-category-page-root">
      <main className="featured-nightlife-page">
        <Link to="/events" className="featured-nightlife-breadcrumb">
          <HiOutlineArrowLeft aria-hidden="true" />
          <span>Back to Events</span>
        </Link>
        <FeaturedNightlifeSection />
        <AllNightlifeSection />
      </main>
    </div>
  );
};

export default FeaturedNightlifeEvents;
