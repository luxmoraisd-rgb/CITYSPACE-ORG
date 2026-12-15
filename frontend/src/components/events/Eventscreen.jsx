
import { useEffect, useRef, useState, useMemo } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { HiOutlineArrowRight } from "react-icons/hi";
import CategoryArtwork from "./CategoryArtwork";
import Eventscard from "./Eventscard";
import AllEventsSection from "./AllEventsSection";
import FeaturedMusicEvents from "./FeaturedMusicEvents";
import EventHeroBanner from "./EventHeroBanner";
import ExploreEventsCircleLayout from "./ExploreEventsCircleLayout";
import {
  fetchAllArtists,
  fetchAllEvents,
  fetchEventCategories,
  normalizeBackendEvents,
  normalizeEventImageUrl,
} from "../../api/eventsApi";
import { getUpcomingDateDisplay, formatIsoOrDisplayDate } from "../../utils/eventSchedule";
import { useLocationContext } from "../home/LocationContext";
import { calculateDistanceKm, extractCityName, matchesCityLocation } from "../../utils/location";
import { matchesEventCategory } from "../../utils/eventCategory";
import eventsBannerImg from "../../Assets/events banner.jpg";
import "./Eventscreen.css";

const categoryPresentation = [
  {
    name: "Music",
    kind: "music",
    color: "blue",
    image: "/images/music/ar_rahman_wonderment.svg",
  },
  {
    name: "Nightlife",
    kind: "nightlife",
    color: "yellow",
    image: "/images/nightlife/auro_tuesdays.svg",
  },
  {
    name: "Comedy",
    kind: "comedy",
    color: "lemon",
    image: "/images/comedy/samay_raina_live.svg",
  },
  {
    name: "Sports",
    kind: "sports",
    color: "peach",
    image: "/images/sports/big_dink_energy.svg",
  },
  {
    name: "Theatre Performance",
    kind: "theatre",
    color: "cyan",
    image: eventsBannerImg,
  },
  {
    name: "Fests and Fairs",
    kind: "fairs",
    color: "pink",
    image: "/images/music/garba_groove.svg",
  },
  {
    name: "Food and Drinks",
    kind: "food",
    color: "cream",
    image: "/images/food/candle_light_dinner.svg",
  },
  {
    name: "Social Mixer",
    kind: "mixers",
    color: "orange",
    image: "/images/mixers/rolling_loud_fest.svg",
  },
  {
    name: "Screenings",
    kind: "screenings",
    color: "aqua",
    image: "/images/screenings/ratatouille_cinema.svg",
  },
  {
    name: "Fitness",
    kind: "fitness",
    color: "lilac",
    image: "/images/fitness/chase_10k_noida.svg",
  },
  {
    name: "Conferences",
    kind: "conferences",
    color: "mint",
    image: "/images/conferences/global_startups_club.svg",
  },
];

const ARTIST_CONCERT_METADATA = {
  1: {
    title: "Samay Raina Live | Unfiltered Comedy Tour",
    category: "Standup Comedy",
    location: "Yashobhoomi Convention Centre, Delhi",
    date: "Fri, 5 Feb, 7:00 PM",
    price: "₹2,999",
    rating: "0.0",
    badge: "STAR ARTIST",
  },
  2: {
    title: "Shreya Ghoshal | The Unstoppable India Tour",
    category: "Bollywood Vocal",
    location: "Indira Gandhi Arena, New Delhi",
    date: "Sun, 14 Feb, 6:00 PM",
    price: "₹1,799",
    rating: "0.0",
    badge: "STAR ARTIST",
  },
  3: {
    title: "A. R. Rahman | Wonderment Tour Live Concert",
    category: "World Music & Fusion",
    location: "Backyard Sports Club, Gurugram",
    date: "Sat, 21 Nov, 7:00 PM",
    price: "₹2,499",
    rating: "0.0",
    badge: "STAR ARTIST",
  },
  4: {
    title: "Akhil Sachdeva Live | Soulful Sufi Night",
    category: "Sufi & Bollywood",
    location: "The Piano Man | Eldeco Centre, New Delhi",
    date: `${getUpcomingDateDisplay(4)}, 8:00 PM`,
    price: "₹999",
    rating: "0.0",
    badge: "STAR ARTIST",
  },
  5: {
    title: "Darshan Raval | Judaiyaan & Love Tour 2026",
    category: "Pop & Romantic Hits",
    location: "Gymkhana Club Grounds, Gurugram",
    date: `${getUpcomingDateDisplay(6)}, 6:30 PM`,
    price: "₹1,299",
    rating: "0.0",
    badge: "STAR ARTIST",
  },
  6: {
    title: "Krishna Das Live | Sacred Kirtan & Chants",
    category: "Devotional & Chants",
    location: "Brahmkamal Hall - Auditorium, New Delhi",
    date: `${getUpcomingDateDisplay(8)}, 7:00 PM`,
    price: "₹1,499",
    rating: "0.0",
    badge: "STAR ARTIST",
  },
  7: {
    title: "Arijit Singh | Grand India Arena Tour 2026",
    category: "Bollywood Symphony",
    location: "Jawaharlal Nehru Stadium, New Delhi",
    date: `${formatIsoOrDisplayDate("2026-12-12")}, 6:30 PM`,
    price: "₹2,999",
    rating: "0.0",
    badge: "STAR ARTIST",
  },
};

const toCategorySlug = (value) =>
  value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const Events = () => {
  const { category } = useParams();
  const { selectedLocation, detectedLocation, coordinates } = useLocationContext();
  const rawLocation = String(selectedLocation || detectedLocation || "").trim();
  const hasCoordinates =
    Number.isFinite(coordinates?.latitude) && Number.isFinite(coordinates?.longitude);
  const isCoordinateOnlyLocation =
    !selectedLocation && rawLocation.toLowerCase() === "current location" && hasCoordinates;
  const activeCity = isCoordinateOnlyLocation
    ? ""
    : extractCityName(rawLocation || "Chennai");

  const [categoriesList, setCategoriesList] = useState([]);
  const [events, setEvents] = useState([]);
  const [districtArtists, setDistrictArtists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const eventCarouselRef = useRef(null);
  const venueCarouselRef = useRef(null);
  const theatreCarouselRef = useRef(null);
  const artistCarouselRef = useRef(null);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, []);

  useEffect(() => {
    let active = true;

    const loadEvents = async () => {
      try {
        setLoading(true);
        setCategoriesLoading(true);
        const categoryParams = isCoordinateOnlyLocation
          ? {
              latitude: coordinates.latitude,
              longitude: coordinates.longitude,
              radius: 50,
            }
          : activeCity
            ? { location: activeCity }
            : {};

        const categoriesRequest = fetchEventCategories(categoryParams);
        const artistsRequest = fetchAllArtists();
        const backendEvents = await fetchAllEvents({}, { includeSlots: false });
        if (!active) return;

        const normalizedEvents = normalizeBackendEvents(backendEvents);

        // Filter events by active city or GPS coordinates
        let currentEvents = normalizedEvents;
        if (isCoordinateOnlyLocation) {
          currentEvents = normalizedEvents.filter((event) => {
            const dist = calculateDistanceKm(
              coordinates.latitude,
              coordinates.longitude,
              event.latitude,
              event.longitude
            );
            return dist <= 50;
          });
        } else if (activeCity) {
          currentEvents = normalizedEvents.filter((event) =>
            matchesCityLocation(event.eventLocation || event.address || event.location, activeCity)
          );
        }
        setEvents(currentEvents);
        setLoading(false);

        const [backendCategories, backendArtists] = await Promise.all([
          categoriesRequest,
          artistsRequest,
        ]);
        if (!active) return;

        const matchesCurrentEventCategory = (cat) => {
          const catId = String(cat?.categoryId || "").trim().toLowerCase();
          const catSlug = toCategorySlug(String(cat?.categoryName || cat?.name || ""));
          return currentEvents.some((ev) => {
            if (catId && String(ev.categoryId || "").trim().toLowerCase() === catId) {
              return true;
            }
            const evCatSlug = toCategorySlug(ev.category || "");
            const evSubSlug = toCategorySlug(ev.subcategory || "");
            return Boolean(catSlug && (evCatSlug === catSlug || evSubSlug === catSlug));
          });
        };

        const categoryMap = new Map();
        (Array.isArray(backendCategories) ? backendCategories : []).forEach((cat) => {
          const name = String(cat?.categoryName || cat?.name || "").trim();
          if (!name || name.toLowerCase() === "events") return;

          const catLocation = String(cat?.location || "").trim();
          if (activeCity) {
            if (catLocation) {
              if (!matchesCityLocation(catLocation, activeCity)) return;
            } else if (!matchesCurrentEventCategory(cat)) {
              return;
            }
          } else if (isCoordinateOnlyLocation && !matchesCurrentEventCategory(cat)) {
            const matchesAnyNearbyLoc = currentEvents.some((ev) =>
              catLocation
                ? matchesCityLocation(catLocation, ev.eventLocation || ev.address || ev.location)
                : false
            );
            if (!matchesAnyNearbyLoc) return;
          }

          const key = toCategorySlug(name);
          if (!key) return;
          const catImage = normalizeEventImageUrl(cat?.categoryImage || cat?.image || "");
          const existing = categoryMap.get(key);
          if (!existing) {
            categoryMap.set(key, {
              name,
              kind: key,
              image: catImage,
            });
          } else if (!existing.image && catImage) {
            existing.image = catImage;
          }
        });

        currentEvents.forEach((event) => {
          const name = event.category?.trim();
          if (!name || name.toLowerCase() === "events") return;
          const lowerName = name.toLowerCase();
          if (
            lowerName.includes("dining") ||
            lowerName.includes("restaurant") ||
            lowerName === "stores" ||
            lowerName === "store" ||
            lowerName === "play" ||
            lowerName.includes("activities") ||
            lowerName === "activity"
          ) {
            return;
          }

          const categoryKey = toCategorySlug(name);
          if (!categoryKey) return;

          const existing = categoryMap.get(categoryKey);
          if (!existing) {
            categoryMap.set(categoryKey, {
              name,
              kind: categoryKey,
              image: event.image || "",
            });
          } else if (!existing.image && event.image) {
            existing.image = event.image;
          }
        });

        setCategoriesList([...categoryMap.values()]);
        setCategoriesLoading(false);

        const eventsById = new Map(
          (Array.isArray(backendEvents) ? backendEvents : [])
            .map((ev) => [String(ev?.eventId || ev?.id || "").trim(), ev])
            .filter(([id]) => Boolean(id))
        );

        const mappedArtists = (Array.isArray(backendArtists) ? backendArtists : [])
          .filter((artist) => {
            if (!artist?.artistName) return false;
            const linkedEventId = String(artist?.eventId || "").trim();
            if (!linkedEventId || (!activeCity && !isCoordinateOnlyLocation)) return true;
            const linkedEvent = eventsById.get(linkedEventId);
            if (!linkedEvent) return true;
            if (isCoordinateOnlyLocation) {
              if (linkedEvent.latitude != null && linkedEvent.longitude != null) {
                return (
                  calculateDistanceKm(
                    coordinates.latitude,
                    coordinates.longitude,
                    linkedEvent.latitude,
                    linkedEvent.longitude
                  ) <= 50
                );
              }
              return true;
            }
            const evLoc = linkedEvent.eventLocation || linkedEvent.address || linkedEvent.location;
            return !evLoc || matchesCityLocation(evLoc, activeCity);
          })
          .map((artist) => ({
            id: artist.id,
            title: artist.artistName,
            name: artist.artistName,
            image: normalizeEventImageUrl(artist.artistImage),
            location: artist.highlights || "Featured Artist",
            date: artist.artistBio || "Live Performer",
            badge: "STAR ARTIST",
          }));
        setDistrictArtists(mappedArtists.length > 0 ? mappedArtists : currentEvents.slice(0, 10));
      } catch (error) {
        console.error("Error loading events:", error);
      } finally {
        if (active) {
          setLoading(false);
          setCategoriesLoading(false);
        }
      }
    };

    loadEvents();
    return () => {
      active = false;
    };
  }, [activeCity, coordinates?.latitude, coordinates?.longitude, isCoordinateOnlyLocation]);

  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedCategoryKey, setSelectedCategoryKey] = useState(
    () => (category || searchParams.get("category") || "").trim().toLowerCase()
  );

  useEffect(() => {
    const nextFromRoute = (category || searchParams.get("category") || "").trim().toLowerCase();
    setSelectedCategoryKey(nextFromRoute);
  }, [category, searchParams]);

  const handleCategorySelect = (card, event) => {
    event?.preventDefault();
    const clickedKey = toCategorySlug(card?.kind || card?.title || card?.name || "");
    const nextKey =
      !clickedKey || clickedKey === "all" || toCategorySlug(selectedCategoryKey) === clickedKey
        ? ""
        : clickedKey;
    setSelectedCategoryKey(nextKey);
    const nextParams = new URLSearchParams(searchParams);
    if (nextKey) {
      nextParams.set("category", nextKey);
    } else {
      nextParams.delete("category");
    }
    setSearchParams(nextParams, { replace: true });
  };

  const activeCategoryKey = selectedCategoryKey ? selectedCategoryKey.toLowerCase() : "";
  const activeCategoryItem = activeCategoryKey
    ? categoriesList.find(
        (item) => toCategorySlug(item.kind || item.name || "") === toCategorySlug(activeCategoryKey)
      )
    : null;
  const activeCategoryLabel = activeCategoryItem?.name || "";
  const categoryFilteredEvents = activeCategoryKey
    ? events.filter((event) => matchesEventCategory(event, activeCategoryKey))
    : events;
  const featuredEvent = categoryFilteredEvents[0] || events[0] || null;

  // Local theatre events for this city first; fallback to all theatre events if none
  const theatreEvents = useMemo(() => {
    const local = events.filter((event) =>
      [event.category, event.subcategory].some((value) =>
        /theatre|theater|play|drama|musical/i.test(value || "")
      )
    );
    return local;
  }, [events]);

  const trendingEvents = useMemo(() => {
    return categoryFilteredEvents.slice(0, 5);
  }, [categoryFilteredEvents]);

  const popularEvents = useMemo(() => {
    if (categoryFilteredEvents.length > 5) {
      return categoryFilteredEvents.slice(5, 10);
    }
    return categoryFilteredEvents.slice(0, 5);
  }, [categoryFilteredEvents]);

  const theatreEventsList = useMemo(() => {
    return theatreEvents.slice(0, 5);
  }, [theatreEvents]);

  const artistEventsList = useMemo(() => {
    return districtArtists;
  }, [districtArtists]);
  const nearbyVenues = [
    ...new Map(
      events
        .map((event) => ({
          event,
          location: (event.eventLocation || event.location || "").trim(),
        }))
        .filter(({ location }) =>
          location && location.toLowerCase() !== "cityspace venue"
        )
        .map(({ event, location }) => [
          location.toLowerCase(),
          {
            ...event,
            id: `venue:${location.toLowerCase()}`,
            title: location,
            location,
            category: "Venue",
            nextEvent: event.title,
            nextEventDate: event.date,
          },
        ])
    ).values(),
  ];

  // Enable smooth mouse drag-to-scroll across all card rows without hijacking vertical page scroll
  useEffect(() => {
    const refs = [eventCarouselRef, venueCarouselRef, theatreCarouselRef, artistCarouselRef];
    const cleanups = [];

    refs.forEach((ref) => {
      const el = ref.current;
      if (!el) return;

      let isDown = false;
      let startX = 0;
      let scrollLeft = 0;

      const onMouseDown = (e) => {
        if (e.target.closest(".cyber-event-floating-capsule") || e.target.closest("button") || e.target.closest("a")) return;
        isDown = true;
        startX = e.pageX - el.offsetLeft;
        scrollLeft = el.scrollLeft;
      };

      const onMouseLeave = () => {
        isDown = false;
      };

      const onMouseUp = () => {
        isDown = false;
      };

      const onMouseMove = (e) => {
        if (!isDown) return;
        e.preventDefault();
        const x = e.pageX - el.offsetLeft;
        const walk = (x - startX) * 1.8;
        el.scrollLeft = scrollLeft - walk;
      };

      el.addEventListener("mousedown", onMouseDown);
      el.addEventListener("mouseleave", onMouseLeave);
      el.addEventListener("mouseup", onMouseUp);
      el.addEventListener("mousemove", onMouseMove);

      cleanups.push(() => {
        el.removeEventListener("mousedown", onMouseDown);
        el.removeEventListener("mouseleave", onMouseLeave);
        el.removeEventListener("mouseup", onMouseUp);
        el.removeEventListener("mousemove", onMouseMove);
      });
    });

    const artistTrack = artistCarouselRef.current;
    if (artistTrack && typeof IntersectionObserver !== "undefined") {
      const artistCardObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach(({ target, isIntersecting, intersectionRatio }) => {
            target.classList.toggle(
              "is-partially-visible",
              isIntersecting && intersectionRatio < 1
            );
          });
        },
        { root: artistTrack, threshold: [0, 1] }
      );
      artistTrack.querySelectorAll(".ev-artist-item").forEach((card) => {
        artistCardObserver.observe(card);
      });
      cleanups.push(() => artistCardObserver.disconnect());
    }

    return () => {
      cleanups.forEach((fn) => fn());
    };
  }, [loading, categoryFilteredEvents.length, nearbyVenues.length, theatreEvents.length, districtArtists.length]);

  const handleScroll = (ref, direction) => {
    if (!ref?.current) return;
    const containerWidth = ref.current.clientWidth;
    const scrollStep = containerWidth > 768 ? 668 : 334;
    ref.current.scrollBy({
      left: direction === "left" ? -scrollStep : scrollStep,
      behavior: "smooth",
    });
  };

  return (
    <div className="events-page-theme-dark">
      {/* Category Hero Banner */}
      <EventHeroBanner image={eventsBannerImg} title="Events" description="" tagline="" titleVariant="bounce-drop" />

      <main className="events-container">
        {/* 3D Cylindrical Panoramic Neon Carousel for Explore Events */}
        <ExploreEventsCircleLayout
          categories={categoriesList}
          activeCategoryKey={activeCategoryKey}
          onCategorySelect={handleCategorySelect}
          title="Explore Events"
          headerAction={
            <Link to="/events/my-bookings" className="ev-cat-bookings-link">
              <span>View My Bookings</span>
              <HiOutlineArrowRight aria-hidden="true" />
            </Link>
          }
        />
        {categoriesLoading && (
          <p className="events-message">Loading event categories...</p>
        )}
        {!categoriesLoading && !categoriesList.length && (
          <p className="events-message">
            {activeCity
              ? `No event categories available in ${activeCity}.`
              : "No event categories available right now."}
          </p>
        )}

        {/* 1. Trending Near You Section */}
        <section
          className="trending-events-section"
          aria-labelledby="trending-events-heading"
        >
          <div className="section-header">
            <h2 className="events-heading" id="trending-events-heading">
              {activeCategoryLabel ? `${activeCategoryLabel} Events` : "Trending Near You"}
            </h2>
            {activeCategoryKey ? (
              <button
                type="button"
                className="events-see-all-btn"
                onClick={() => handleCategorySelect({ kind: "all" })}
              >
                Show All Events
              </button>
            ) : (
              <button
                type="button"
                className="events-see-all-btn"
                onClick={() => document.querySelector(".all-events-section")?.scrollIntoView({ behavior: "smooth" })}
              >
                See All
              </button>
            )}
          </div>
          {loading ? (
            <p className="events-message">Loading events...</p>
          ) : trendingEvents.length ? (
            <div className="card-grid">
              {trendingEvents.map((event) => (
                <Eventscard key={event.id} {...event} showImage={true} />
              ))}
            </div>
          ) : (
            <p className="events-message">
              {activeCategoryLabel
                ? `No ${activeCategoryLabel} events available${activeCity ? ` in ${activeCity}` : ""}.`
                : "No events available right now."}
            </p>
          )}
        </section>

        {/* 2. Popular Highlights Section */}
        {popularEvents.length > 0 && (
          <section className="popular-events-section" aria-labelledby="popular-events-heading">
            <div className="section-header">
              <h2 className="events-heading" id="popular-events-heading">Popular Highlights</h2>
              <button
                type="button"
                className="events-see-all-btn"
                onClick={() => document.querySelector(".all-events-section")?.scrollIntoView({ behavior: "smooth" })}
              >
                See All
              </button>
            </div>
            {loading ? (
              <p className="events-message">Loading events...</p>
            ) : (
              <div className="card-grid">
                {popularEvents.map((event) => (
                  <Eventscard key={event.id} {...event} showImage={true} />
                ))}
              </div>
            )}
          </section>
        )}

        {/* 3. Breathtaking Theatre Performances Section */}
        {(loading || theatreEventsList.length > 0) && (
          <section className="theatre-events-section" aria-labelledby="theatre-events-heading">
            <div className="section-header">
              <h2 className="events-heading" id="theatre-events-heading">Breathtaking Theatre Performances</h2>
              <Link to="/events/theatre" className="events-see-all-btn">
                See All
              </Link>
            </div>
            {loading ? (
              <p className="events-message">Loading theatre performances...</p>
            ) : (
              <div className="card-grid">
                {theatreEventsList.map((event) => (
                  <Eventscard
                    key={event.id}
                    {...event}
                    type="theatre"
                    badge="THEATRE SPECIAL"
                    showImage={true}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {/* 4. Artists in Your City Section */}
        {artistEventsList.length > 0 && (
          <section className="district-artists-section" aria-labelledby="district-artists-heading">
            <div className="section-header">
              <h2 className="events-heading" id="district-artists-heading">Artists in your city</h2>
            </div>
            {loading ? (
              <p className="events-message">Loading artists...</p>
            ) : (
              <div className="artist-carousel-track" ref={artistCarouselRef}>
                {artistEventsList.map((artist) => (
                  <Eventscard
                    key={artist.id}
                    {...artist}
                    type="artist"
                    badge={artist.badge || "STAR ARTIST"}
                    actionText="Book Now"
                    targetRoute={`/artists/${artist.id}`}
                    showImage={true}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        <AllEventsSection
          location={activeCity}
          selectedCategory={activeCategoryKey}
          events={events}
          eventsLoading={loading}
        />
      </main>
    </div>
  );
};

export default Events;