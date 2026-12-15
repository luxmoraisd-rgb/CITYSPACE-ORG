import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { HiOutlineChevronDown } from "react-icons/hi";
import Eventscard from "./Eventscard";
import { fetchAllEvents, normalizeBackendEvents } from "../../api/eventsApi";
import { useLocationContext } from "../home/LocationContext";
import { extractCityName, matchesCityLocation } from "../../utils/location";
import { matchesEventCategory } from "../../utils/eventCategory";
import "./AllEventsSection.css";

const AllEventsSection = ({
  location: propLocation,
  selectedCategory = "",
  events: providedEvents,
  eventsLoading,
}) => {
  const { selectedLocation, detectedLocation } = useLocationContext?.() || {};
  const rawLocation = propLocation || selectedLocation || detectedLocation;
  const activeCity = extractCityName(rawLocation || "Chennai", "Chennai");

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [visibleCount, setVisibleCount] = useState(10);
  const hasProvidedEvents = Array.isArray(providedEvents);

  useEffect(() => {
    if (hasProvidedEvents) return;

    const loadEvents = async () => {
      try {
        setLoading(true);
        const backendEvents = await fetchAllEvents({}, { includeSlots: false });
        const normalized = normalizeBackendEvents(backendEvents);
        const cityEvents = normalized
          .filter((event) =>
            matchesCityLocation(event.eventLocation || event.location, activeCity)
          )
          .sort((first, second) => (first.featuredOrder ?? 999) - (second.featuredOrder ?? 999));
        setEvents(cityEvents);
      } catch (error) {
        console.error("Error loading all events:", error);
      } finally {
        setLoading(false);
      }
    };

    loadEvents();
  }, [activeCity, hasProvidedEvents]);

  const sourceEvents = hasProvidedEvents
    ? [...providedEvents].sort((first, second) => (first.featuredOrder ?? 999) - (second.featuredOrder ?? 999))
    : events;
  const isLoading = hasProvidedEvents ? eventsLoading : loading;
  const filteredEvents = selectedCategory
    ? sourceEvents.filter((event) => matchesEventCategory(event, selectedCategory))
    : sourceEvents;
  const visibleEvents = filteredEvents.slice(0, visibleCount);
  const hasMoreEvents = visibleCount < filteredEvents.length;

  return (
    <section className="all-events-section" aria-labelledby="all-events-heading">
      <div className="section-header all-events-header-row">
        <h2 className="events-heading" id="all-events-heading">All Events</h2>
        <Link
          to="/events/all"
          state={{ fromAllEventsSection: true }}
          className="events-see-all-btn"
        >
          See All
        </Link>
      </div>

      {isLoading ? (
        <p className="all-events-message">Loading events...</p>
      ) : filteredEvents.length ? (
        <>
          <div className="all-events-grid card-grid">
            {visibleEvents.map((event) => (
              <Eventscard
                key={event.id}
                {...event}
                type="event"
                showImage={true}
              />
            ))}
          </div>

          {hasMoreEvents && (
            <div className="all-events-load-more-wrap">
              <button
                type="button"
                className="all-events-load-more"
                onClick={() => setVisibleCount((count) => Math.min(count + 5, filteredEvents.length))}
              >
                <span>More to Discover</span>
                <HiOutlineChevronDown aria-hidden="true" />
              </button>
            </div>
          )}
        </>
      ) : (
        <p className="all-events-message">
          {selectedCategory
            ? `No matching events found${activeCity ? ` in ${activeCity}` : ""}.`
            : activeCity
              ? `No events found in ${activeCity}.`
              : "No events found right now."}
        </p>
      )}
    </section>
  );
};

export default AllEventsSection;
