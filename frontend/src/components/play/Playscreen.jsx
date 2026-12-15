import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import ExploreSports from "./ExploreSports/ExploreSports";
import CommonHeroBanner from "../common/CommonHeroBanner";
import CategoryHeroBanner from "../common/CategoryHeroBanner";
import Footer from "../footer/Footer";
import FavoriteButton from "../home/FavoriteButton";
import Eventscard from "../events/Eventscard";
import { useLocationContext } from "../home/LocationContext";
import { extractCityName } from "../../utils/location";
import { localizeVenues, localizeSportingEvents } from "../../utils/citySportsData";
import { formatIsoOrDisplayDate } from "../../utils/eventSchedule";
import {
  fetchAllVenues,
  fetchExploreSports,
  fetchSportingEvents,
  fetchPlayBanner,
} from "../../api/playApi";
import "./Playscreen.css";
import "./Venue/PlayVenuesPage.css";
import playBannerImg from "../../Assets/play banner.jpg";

export default function Playscreen() {
  const { selectedLocation, detectedLocation } = useLocationContext?.() || {};
  const currentCity = extractCityName(selectedLocation || detectedLocation || "Chennai", "Chennai") || "Chennai";

  const [rawVenues, setRawVenues] = useState([]);
  const [rawSportingEvents, setRawSportingEvents] = useState([]);
  const [allVenues, setAllVenues] = useState([]);
  const [sportsList, setSportsList] = useState([]);
  const [sportingEvents, setSportingEvents] = useState([]);
  const [selectedSport, setSelectedSport] = useState(null);
  const [selectedArea, setSelectedArea] = useState("");
  const [selectedAmenity, setSelectedAmenity] = useState("");
  const [isUnder5km, setIsUnder5km] = useState(false);
  const [sortBy, setSortBy] = useState("");
  const [selectedCourtType, setSelectedCourtType] = useState("");
  const [selectedDimension, setSelectedDimension] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [venues, setVenues] = useState([]);

  // Dynamically update venues and sporting events whenever currentCity changes
  useEffect(() => {
    if (rawVenues && rawVenues.length > 0) {
      const localized = localizeVenues(rawVenues, currentCity);
      setAllVenues(localized);
      setVenues(localized);
    } else {
      setAllVenues([]);
      setVenues([]);
    }
    if (rawSportingEvents && rawSportingEvents.length > 0) {
      setSportingEvents(localizeSportingEvents(rawSportingEvents, currentCity));
    } else {
      setSportingEvents([]);
    }
    setSelectedArea("");
  }, [currentCity, rawVenues, rawSportingEvents]);
  const [banner, setBanner] = useState(null);
  const [loading, setLoading] = useState(true);
  const [visibleCount, setVisibleCount] = useState(8);
  const navigate = useNavigate();

  // Fetch Play venues, ExploreSports, SportingEvents and PlayBanner from backend via Axios
  useEffect(() => {
    let cancelled = false;

    const fetchPlayData = async () => {
      try {
        setLoading(true);
        const locationOpts = { location: currentCity };
        const [venuesRes, sportsRes, eventsRes, bannerRes] = await Promise.allSettled([
          fetchAllVenues(locationOpts),
          fetchExploreSports(locationOpts),
          fetchSportingEvents(locationOpts),
          fetchPlayBanner(locationOpts),
        ]);

        if (cancelled) return;

        if (venuesRes.status === "fulfilled" && Array.isArray(venuesRes.value)) {
          setRawVenues(venuesRes.value);
          const localized = localizeVenues(venuesRes.value, currentCity);
          setAllVenues(localized);
          setVenues(localized);
        }
        if (sportsRes.status === "fulfilled" && Array.isArray(sportsRes.value) && sportsRes.value.length > 0) {
          setSportsList(sportsRes.value);
        }
        if (eventsRes.status === "fulfilled" && Array.isArray(eventsRes.value) && eventsRes.value.length > 0) {
          setRawSportingEvents(eventsRes.value);
          setSportingEvents(localizeSportingEvents(eventsRes.value, currentCity));
        }
        if (bannerRes.status === "fulfilled" && bannerRes.value) {
          setBanner(bannerRes.value);
        }
      } catch (err) {
        console.error("Error loading play data:", err);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchPlayData();
    return () => {
      cancelled = true;
    };
  }, [currentCity]);

  // Filter & Sort venues based on active criteria (including search)
  useEffect(() => {
    let filtered = [...allVenues];

    // Search filter: match title, location, sportName
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      filtered = filtered.filter((v) =>
        (v.title || "").toLowerCase().includes(q) ||
        (v.location || "").toLowerCase().includes(q) ||
        (v.sportName || "").toLowerCase().includes(q) ||
        (v.courts || "").toLowerCase().includes(q)
      );
    }

    if (selectedSport) {
      const target = selectedSport.toLowerCase().trim();
      filtered = filtered.filter((v) => {
        const vSport = (v.sport || "").toLowerCase().trim();
        if (vSport === target) return true;
        if (Array.isArray(v.sports) && v.sports.map(s => s.toLowerCase()).includes(target)) {
          return true;
        }
        return false;
      });
    }

    if (isUnder5km) {
      filtered = filtered.filter((v) => typeof v.distance === "number" && v.distance <= 5.0);
    }

    if (selectedCourtType) {
      filtered = filtered.filter((v) => {
        const text = (v.courts || "") + " " + (v.features || []).join(" ");
        return text.toLowerCase().includes(selectedCourtType.toLowerCase());
      });
    }

    if (selectedDimension) {
      filtered = filtered.filter((v) => {
        const text = (v.courts || "") + " " + (v.title || "");
        return text.toLowerCase().includes(selectedDimension.toLowerCase());
      });
    }

    if (selectedArea) {
      filtered = filtered.filter((v) =>
        (v.location || "").toLowerCase().includes(selectedArea.toLowerCase())
      );
    }

    if (selectedAmenity) {
      filtered = filtered.filter((v) =>
        (v.features || []).some((f) => f.toLowerCase().includes(selectedAmenity.toLowerCase()))
      );
    }

    // Apply Sorting
    if (sortBy === "price-asc") {
      filtered.sort((a, b) => (a.priceNum || 0) - (b.priceNum || 0));
    } else if (sortBy === "price-desc") {
      filtered.sort((a, b) => (b.priceNum || 0) - (a.priceNum || 0));
    } else if (sortBy === "rating-desc") {
      filtered.sort((a, b) => parseFloat(b.rating || 0) - parseFloat(a.rating || 0));
    } else if (sortBy === "distance-asc") {
      filtered.sort((a, b) => (a.distance || 99) - (b.distance || 99));
    }

    setVenues(filtered);
    setVisibleCount(8);
  }, [selectedSport, selectedArea, selectedAmenity, isUnder5km, selectedCourtType, selectedDimension, sortBy, searchQuery, allVenues, currentCity]);

  const handleBookVenue = (venue) => {
    navigate(`/play/venue/${venue.id}`, {
      state: { venue },
    });
  };

  const handleEventClick = (event) => {
    const eventId = event.id || event.eventId;
    if (!eventId) return;

    navigate(`/sporting-events/${encodeURIComponent(eventId)}`, {
      state: {
        event: {
          ...event,
          id: eventId,
          title: event.title || event.name || "",
          name: event.title,
          category: event.category || "",
          startingPrice: event.startingPrice ?? event.priceNum,
          price: event.price,
          location: event.location || event.venueName || "",
          venueName: event.venueName || event.location || "",
          date: event.date,
          bannerImage: event.bannerImage || event.image || "",
          image: event.image || "",
        },
      },
    });
  };

  return (
    <div className="playscreen-root">
      <CategoryHeroBanner category="play" image={playBannerImg} title="Play" description="" tagline="" titleVariant="ball-hop" />

      <div className="play-page-container">

        {/* Explore Sports Component */}
        <ExploreSports
          sports={sportsList}
          selectedSport={selectedSport}
          onSelectSport={(sportId) => {
            if (sportId) {
              navigate(`/play/venues?sport=${sportId}`, { state: { selectedSport: sportId } });
            } else {
              setSelectedSport(null);
            }
          }}
        />

        {/* Sporting Events near you (Directly below Explore Sports) */}
        {sportingEvents && sportingEvents.length > 0 && (
          <section className="sporting-events-section">
            <div className="section-header-row">
              <h2 className="section-main-title">Sporting Events near you</h2>
              <span className="section-subtitle-badge">Live Tournaments</span>
            </div>
            <div className="sporting-events-list">
              {sportingEvents.map((evt, idx) => (
                <div
                  key={evt.id || idx}
                  className="sporting-event-card"
                  onClick={() => handleEventClick(evt)}
                  style={{ "--event-delay": `${(idx % 4) * 0.25}s` }}
                >
                  <div className="sporting-event-poster-wrapper">
                    <img
                      src={evt.image}
                      alt={evt.title}
                      className="sporting-event-poster"
                      loading="lazy"
                    />
                    <div className="sporting-event-tag-badge">
                      <span className="event-live-dot"></span>
                      <span>{evt.tag || "🏆 EVENT"}</span>
                    </div>
                    <FavoriteButton
                      className="card-favorite-button"
                      item={{
                        id: `experience:${evt.id}`,
                        eventId: evt.id,
                        title: evt.title,
                        category: evt.sport || "Sports Event",
                        location: evt.location,
                        image: evt.image,
                        price: evt.price,
                        date: evt.date,
                        route: `/play/event/${evt.id}`,
                        state: { event: evt },
                      }}
                    />
                    {evt.price && (
                      <div className="sporting-event-price-badge">
                        <span>{evt.price}</span>
                      </div>
                    )}
                    <div className="event-poster-vignette"></div>
                    <div className="event-card-sheen"></div>
                  </div>
                  <div className="sporting-event-details">
                    <div className="sporting-event-location">
                      <svg
                        className="location-compass-icon"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="#b45309"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <polygon points="12 2 19 21 12 17 5 21 12 2" fill="currentColor" opacity="0.25" />
                        <polygon points="12 2 19 21 12 17 5 21 12 2" />
                      </svg>
                      <span>{evt.location}</span>
                    </div>
                    <h3 className="sporting-event-title">{evt.title}</h3>
                    <div className="sporting-event-footer">
                      <p className="sporting-event-date">{evt.date}</p>
                      <span className="sporting-event-cta">Register →</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* All Sports Venues Section */}
        <section className="venues-section">
          <div className="venues-section-header">
            <div className="venues-title-row">
              <h2 className="section-main-title">All Sports Venues</h2>
            </div>
          </div>

          {/* Clear button (shown only when a filter is active) */}
          {(selectedSport || isUnder5km || searchQuery || sortBy || selectedCourtType || selectedDimension || selectedArea || selectedAmenity) && (
            <div className="venues-filter-bar">
              <button
                type="button"
                className="district-clear-all-btn"
                onClick={() => {
                  setSelectedSport(null);
                  setIsUnder5km(false);
                  setSearchQuery("");
                  setSortBy("");
                  setSelectedCourtType("");
                  setSelectedDimension("");
                  setSelectedArea("");
                  setSelectedAmenity("");
                }}
              >
                ✕ Clear
              </button>
            </div>
          )}

          {/* Venues Grid */}
          {loading ? (
            <p className="loading">Loading venues...</p>
          ) : venues.length === 0 ? (
            <div className="no-venues-box">
              <p>No venues found matching your active filters.</p>
              <button
                type="button"
                className="reset-filter-btn"
                onClick={() => {
                  setSelectedSport(null);
                  setIsUnder5km(false);
                }}
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <>
              <div className="district-venues-grid">
                {venues.slice(0, visibleCount).map((venue) => {
                  const slotText = venue.nextSlot
                    ? `Next Slot: ${venue.nextSlot}`
                    : venue.todayHoursLabel || venue.timing || "";
                  const favoriteItem = {
                    id: `experience:${venue.id}`,
                    eventId: venue.id,
                    title: venue.name || venue.title,
                    category: venue.sportName || "Sports Venue",
                    location: venue.location,
                    image: venue.image || venue.images?.[0],
                    price: venue.price,
                    rating: venue.rating,
                    route: `/play/venue/${venue.id}`,
                    state: { venue },
                  };

                  return (
                    <Eventscard
                      key={venue.id}
                      id={venue.id}
                      title={venue.title || venue.name}
                      location={`${venue.location || "Chennai"}${venue.distance ? ` • ${venue.distance} km` : ""}`}
                      date={slotText}
                      price={venue.price || `₹${venue.priceNum || 500} / hr`}
                      image={venue.image || venue.images?.[0]}
                      fallbackImage={playBannerImg}
                      category={venue.sportName || venue.sport || "Sports"}
                      rating={venue.rating}
                      type="play"
                      actionText="Book Arena"
                      targetRoute={`/play/venue/${venue.id}`}
                      priceLabel="STARTING FROM"
                      showDateChip={Boolean(slotText)}
                      favoriteItem={favoriteItem}
                      onCardClick={() => handleBookVenue(venue)}
                      onActionClick={() => handleBookVenue(venue)}
                    />
                  );
                })}
              </div>

              {venues.length > visibleCount ? (
                <div className="venues-load-more-container">
                  <button
                    type="button"
                    className="load-more-btn"
                    onClick={() => setVisibleCount(venues.length)}
                  >
                    <span>Load More Venues (Show All {venues.length})</span>
                    <svg
                      className="load-more-chevron"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polyline points="6 9 12 15 18 9" />
                    </svg>
                  </button>
                </div>
              ) : venues.length > 8 ? (
                <div className="venues-all-loaded-container">
                  <span className="all-loaded-text">✨ All {venues.length} venues loaded</span>
                  <button
                    type="button"
                    className="show-less-btn"
                    onClick={() => setVisibleCount(8)}
                  >
                    Show Less ↑
                  </button>
                </div>
              ) : null}
            </>
          )}
        </section>
      </div>

      {/* Footer */}
      <Footer />
    </div>
  );
}