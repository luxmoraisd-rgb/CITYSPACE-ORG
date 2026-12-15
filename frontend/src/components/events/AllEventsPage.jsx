import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  HiOutlineArrowLeft,
  HiOutlineSearch,
  HiOutlineAdjustments,
  HiOutlineChevronDown,
  HiOutlineCalendar,
  HiOutlineLocationMarker,
  HiOutlineTag,
  HiOutlineStar,
} from "react-icons/hi";
import Eventscard from "./Eventscard";
import { fetchAllEvents, normalizeBackendEvents } from "../../api/eventsApi";
import { useLocationContext } from "../home/LocationContext";
import { extractCityName, matchesCityLocation } from "../../utils/location";
import { matchesEventCategory } from "../../utils/eventCategory";
import {
  matchesQuickDateFilter,
} from "../../utils/eventSchedule";
import "./AllEventsPage.css";

const categoryList = [
  "All",
  "Music",
  "Comedy",
  "Theatre",
  "Sports",
  "Nightlife",
  "Fests & Fairs",
  "Food & Drinks",
  "Social Mixer",
  "Screenings",
  "Fitness",
];

const quickDateFilters = [
  { label: "All Dates", value: "all" },
  { label: "Today", value: "today" },
  { label: "Tomorrow", value: "tomorrow" },
  { label: "This Weekend", value: "weekend" },
  { label: "Under 10 km", value: "nearby" },
];

const AllEventsPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { selectedLocation, detectedLocation } = useLocationContext();
  const activeCity = extractCityName(selectedLocation || detectedLocation || "Chennai");
  const handleBack = useCallback(() => {
    navigate(location.state?.fromAllEventsSection ? -1 : "/events");
  }, [location.state?.fromAllEventsSection, navigate]);

  const [events, setEvents] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedDateFilter, setSelectedDateFilter] = useState("all");
  const [sortBy, setSortBy] = useState("featured");
  const [visibleCount, setVisibleCount] = useState(12);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, []);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;

      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          target.closest('input, textarea, select, [role="textbox"], [role="combobox"], [role="listbox"]'))
      ) {
        return;
      }

      event.preventDefault();
      handleBack();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleBack]);

  useEffect(() => {
    const loadAll = async () => {
      try {
        const backendEvents = await fetchAllEvents({}, { includeSlots: false });
        const apiEvents = normalizeBackendEvents(backendEvents).map((event) => ({
          ...event,
          badge: event.eventStatus || event.badge || "Available",
        }));

        if (apiEvents.length > 0) {
          const cityEvents = apiEvents.filter((event) =>
            matchesCityLocation(event.eventLocation || event.location, activeCity)
          );
          setEvents(activeCity ? cityEvents : apiEvents);
        } else {
          setEvents([]);
        }
      } catch (err) {
        console.error("Error loading all events catalog:", err);
      }
    };
    loadAll();
  }, [activeCity]);

  const filtered = events
    .filter((evt) => {
      // Category filter
      if (selectedCategory !== "All") {
        if (!matchesEventCategory(evt, selectedCategory)) return false;
      }
      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = evt.title?.toLowerCase().includes(q);
        const matchesLoc = evt.location?.toLowerCase().includes(q);
        const matchesCat = evt.category?.toLowerCase().includes(q);
        if (!matchesTitle && !matchesLoc && !matchesCat) return false;
      }
      // Date filter
      return matchesQuickDateFilter(evt, selectedDateFilter);
    })
    .sort((a, b) => {
      if (sortBy === "priceAsc") return (a.priceValue || 500) - (b.priceValue || 500);
      if (sortBy === "priceDesc") return (b.priceValue || 500) - (a.priceValue || 500);
      if (sortBy === "rating") return Number(b.rating || 0) - Number(a.rating || 0);
      if (sortBy === "soonest") return (a.startDate || "").localeCompare(b.startDate || "");
      return 0;
    });

  const visibleList = filtered.slice(0, visibleCount);

  return (
    <div className="all-events-page-root events-page-theme-dark">
      <main className="all-events-page-wrap">
      {/* Hero Header */}
      <section className="all-events-hero">
        <button
          type="button"
          className="all-events-breadcrumb"
          onClick={handleBack}
        >
          <HiOutlineArrowLeft aria-hidden="true" />
          <span>Back to Events</span>
        </button>
        <h1 className="all-events-hero-title">All Live Events & Experiences</h1>
        <p className="all-events-hero-sub">
          Discover handpicked concerts, comedy specials, theatrical dramas, sporting spectacles, festivals, workshops and nightlife parties happening in your city.
        </p>

        {/* Search Bar */}
        <div className="all-events-search-bar">
          <HiOutlineSearch aria-hidden="true" />
          <input
            type="text"
            placeholder="Search by event title, artist, genre or venue..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              type="button"
              className="all-events-clear-search"
              onClick={() => setSearchQuery("")}
            >
              ✕
            </button>
          )}
        </div>
      </section>

      {/* Category Pills Slider */}
      <section className="all-events-categories-slider">
        {categoryList.map((cat) => (
          <button
            key={cat}
            type="button"
            className={`all-events-cat-pill${selectedCategory === cat ? " is-active" : ""}`}
            onClick={() => setSelectedCategory(cat)}
          >
            {cat}
          </button>
        ))}
      </section>

      {/* Toolbar / Filters */}
      <section className="all-events-toolbar-row">
        <div className="all-events-chips-group">
          {quickDateFilters.map((df) => (
            <button
              key={df.value}
              type="button"
              className={`all-events-filter-chip${selectedDateFilter === df.value ? " is-active" : ""}`}
              onClick={() => setSelectedDateFilter(df.value)}
            >
              {df.label}
            </button>
          ))}
        </div>

        <div className="all-events-sort-wrap">
          <label htmlFor="all-events-page-sort">Sort by:</label>
          <select
            id="all-events-page-sort"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="featured">Featured / Recommended</option>
            <option value="soonest">Date: Soonest First</option>
            <option value="priceAsc">Price: Low to High</option>
            <option value="priceDesc">Price: High to Low</option>
            <option value="rating">Highest Rated</option>
          </select>
        </div>
      </section>

      {/* Count & Status */}
      <div className="all-events-count-banner">
        Showing <strong>{filtered.length}</strong> events found
        {selectedCategory !== "All" && ` in ${selectedCategory}`}
        {searchQuery && ` matching "${searchQuery}"`}
      </div>

      {/* Grid */}
      <section className="all-events-cards-grid" aria-label="Events catalog">
        {visibleList.length > 0 ? (
          visibleList.map((event) => (
            <Eventscard
              key={event.id}
              {...event}
              type="event"
              showImage={true}
            />
          ))
        ) : (
          <div className="all-events-empty-state">
            <p>No events found matching your criteria.</p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("All");
                setSelectedDateFilter("all");
                setSearchQuery("");
              }}
            >
              Reset All Filters
            </button>
          </div>
        )}
      </section>

      {/* Load More Button */}
      {visibleCount < filtered.length && (
        <div className="all-events-load-more-container">
          <button
            type="button"
            className="all-events-load-more-action"
            onClick={() => setVisibleCount((c) => c + 12)}
          >
            <span>Load More Events ({filtered.length - visibleCount} remaining)</span>
            <HiOutlineChevronDown aria-hidden="true" />
          </button>
        </div>
      )}
      </main>
    </div>
  );
};

export default AllEventsPage;
