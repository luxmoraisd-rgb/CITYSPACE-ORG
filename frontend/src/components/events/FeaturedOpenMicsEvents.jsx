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
import "./FeaturedOpenMicsEvents.css";

const quickFilterOptions = [
  { label: "Today", value: "today" },
  { label: "Tomorrow", value: "tomorrow" },
  { label: "This Weekend", value: "weekend" },
  { label: "Under 10 km", value: "nearby" },
];

export const FeaturedOpenMicsSection = () => {
  const { selectedLocation, detectedLocation } = useLocationContext?.() || {};
  const activeCity = extractCityName(selectedLocation || detectedLocation || "Chennai", "Chennai") || "Chennai";

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activePage, setActivePage] = useState(0);
  const carouselRef = useRef(null);
  const totalDots = 3;

  useEffect(() => {
    const loadEvents = async () => {
      try {
        const openMicEvents = await fetchCategoryEvents(["open mic", "openmic", "poetry", "spoken word", "storytelling", "standup"], "Open Mics", "", activeCity);
        setEvents(openMicEvents);
      } catch (error) {
        console.error("Error loading open mic events:", error);
      } finally {
        setLoading(false);
      }
    };

    loadEvents();
  }, [activeCity]);

  const scrollToPage = (pageIndex) => {
    const carousel = carouselRef.current;
    if (!carousel) return;

    const targetPage = Math.max(0, Math.min(pageIndex, totalDots - 1));
    const maxScroll = carousel.scrollWidth - carousel.clientWidth;

    if (maxScroll <= 0) return;

    carousel.scrollTo({
      left: (maxScroll * targetPage) / (totalDots - 1),
      behavior: "smooth",
    });
    setActivePage(targetPage);
  };

  const updateActivePage = () => {
    const carousel = carouselRef.current;
    if (!carousel) return;

    const maxScroll = carousel.scrollWidth - carousel.clientWidth;
    if (maxScroll <= 0) {
      setActivePage(0);
      return;
    }

    const calculatedPage = Math.round((carousel.scrollLeft / maxScroll) * (totalDots - 1));
    setActivePage(Math.max(0, Math.min(calculatedPage, totalDots - 1)));
  };

  return (
    <section className="featured-openmics-section" aria-labelledby="featured-openmics-heading">
      <div className="featured-openmics-header">
        <h1 className="featured-openmics-heading" id="featured-openmics-heading">
          Featured
        </h1>
      </div>

      <div className="featured-openmics-track-wrapper">
        <div
          className="featured-openmics-track"
          ref={carouselRef}
          onScroll={updateActivePage}
          role="region"
          aria-roledescription="carousel"
          aria-label="Featured open mic events"
        >
          {loading ? (
            <p className="featured-openmics-message">Loading featured events...</p>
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
            <p className="featured-openmics-message">No featured events available right now.</p>
          )}
        </div>
      </div>

      {!loading && events.length > 0 && (
        <nav className="featured-openmics-pagination" aria-label="Featured open mic events pagination">
          {activePage > 0 && (
            <button
              className="featured-openmics-arrow"
              type="button"
              aria-label="Previous events"
              onClick={() => scrollToPage(activePage - 1)}
            >
              <HiOutlineChevronLeft aria-hidden="true" />
            </button>
          )}

          <div className="featured-openmics-dots">
            {Array.from({ length: totalDots }, (_, index) => (
              <button
                className={`featured-openmics-dot${index === activePage ? " is-active" : ""}`}
                key={index}
                type="button"
                aria-label={`Go to page ${index + 1}`}
                aria-current={index === activePage ? "true" : undefined}
                onClick={() => scrollToPage(index)}
              />
            ))}
          </div>

          <button
            className="featured-openmics-arrow"
            type="button"
            aria-label="Next events"
            onClick={() => scrollToPage(activePage < totalDots - 1 ? activePage + 1 : 0)}
          >
            <HiOutlineChevronRight aria-hidden="true" />
          </button>
        </nav>
      )}
    </section>
  );
};

export const AllOpenMicsSection = () => {
  const { selectedLocation, detectedLocation } = useLocationContext?.() || {};
  const activeCity = extractCityName(selectedLocation || detectedLocation || "Chennai", "Chennai") || "Chennai";

  const [openMics, setOpenMics] = useState([]);
  const [activeFilter, setActiveFilter] = useState("");
  const [isFilterMenuOpen, setIsFilterMenuOpen] = useState(false);
  const [sortBy, setSortBy] = useState("default");

  useEffect(() => {
    const fetchOpenMics = async () => {
      try {
        const openMicEvents = await fetchCategoryEvents(["open mic", "openmic", "poetry", "spoken word", "storytelling", "standup"], "Open Mics", "", activeCity);
        setOpenMics(openMicEvents);
      } catch (err) {
        console.error("Error loading all open mic events:", err);
      }
    };

    fetchOpenMics();
  }, [activeCity]);

  const filteredOpenMics = openMics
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
    <section className="all-openmics-section" aria-labelledby="all-openmics-heading">
      <h2 className="all-openmics-heading" id="all-openmics-heading">
        All Open Mic Events
      </h2>

      <div className="all-openmics-toolbar">
        <div className="all-openmics-filter-wrap">
          <button
            className="all-openmics-filter-btn"
            type="button"
            aria-expanded={isFilterMenuOpen}
            onClick={() => setIsFilterMenuOpen((prev) => !prev)}
          >
            <HiOutlineAdjustments aria-hidden="true" />
            <span>Filters</span>
            <HiOutlineChevronDown aria-hidden="true" />
          </button>

          {isFilterMenuOpen && (
            <div className="all-openmics-dropdown">
              <label htmlFor="openmics-sort-select">Sort by</label>
              <select
                id="openmics-sort-select"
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
            className={`all-openmics-chip${activeFilter === filter.value ? " is-active" : ""}`}
            onClick={() => setActiveFilter((current) => (current === filter.value ? "" : filter.value))}
          >
            {filter.label}
          </button>
        ))}
      </div>

      <div className="all-openmics-grid">
        {filteredOpenMics.map((item) => (
          <Link to={`/events/${item.id}`} className="all-openmics-card" key={item.id}>
            <div className="all-openmics-poster">
              {item.image && <img src={item.image} alt={item.title} loading="lazy" />}
            </div>
            <div className="all-openmics-info">
              <p className="all-openmics-date">{item.date}</p>
              <h3 className="all-openmics-title">{item.title}</h3>
              <p className="all-openmics-location">{item.location}</p>
              {item.price && <p className="all-openmics-price">{item.price}</p>}
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
};

const FeaturedOpenMicsEvents = () => {
  return (
    <main className="featured-openmics-page">
      <Link to="/events" className="featured-openmics-breadcrumb">
        <HiOutlineArrowLeft aria-hidden="true" />
        <span>Back to Events</span>
      </Link>
      <FeaturedOpenMicsSection />
      <AllOpenMicsSection />
    </main>
  );
};

export default FeaturedOpenMicsEvents;
