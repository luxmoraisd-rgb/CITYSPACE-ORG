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
import {
  getUpcomingDateDisplay,
  getUpcomingIsoDate,
  matchesQuickDateFilter,
} from "../../utils/eventSchedule";
import eventsBannerImg from "../../Assets/events banner.jpg";
import "./FeaturedTheatreEvents.css";

const FEATURED_THEATRE_EVENTS = [
  {
    id: 101,
    title: 'Mughal-e-Azam: The Grand Musical Spectacular',
    category: 'Theatre',
    location: 'NCPA Tata Theatre, Mumbai',
    date: `${getUpcomingDateDisplay(1)}, 7:30 PM`,
    price: '₹1,499 onwards',
    rating: '0.0',
    image: eventsBannerImg,
  },
  {
    id: 102,
    title: 'Aashadh Ka Ek Din (One Day in Aashadha)',
    category: 'Theatre',
    location: 'Kamani Auditorium, New Delhi',
    date: `${getUpcomingDateDisplay(3)}, 6:30 PM`,
    price: '₹699 onwards',
    rating: '0.0',
    image: eventsBannerImg,
  },
  {
    id: 103,
    title: 'The Lion King Broadway Musical Experience',
    category: 'Theatre',
    location: 'Jio World Garden, BKC, Mumbai',
    date: `${getUpcomingDateDisplay(2)}, 5:00 PM`,
    price: '₹1,799 onwards',
    rating: '0.0',
    image: eventsBannerImg,
  },
  {
    id: 104,
    title: 'Court Martial: Military Courtroom Drama',
    category: 'Theatre',
    location: 'Shri Ram Centre, New Delhi',
    date: `${getUpcomingDateDisplay(4)}, 7:00 PM`,
    price: '₹599 onwards',
    rating: '0.0',
    image: eventsBannerImg,
  },
  {
    id: 105,
    title: 'Laila Majnu: An Immortal Symphony of Love',
    category: 'Theatre',
    location: 'Sir Mutha Venkatasubba Rao Hall, Chennai',
    date: `${getUpcomingDateDisplay(5)}, 6:30 PM`,
    price: '₹799 onwards',
    rating: '0.0',
    image: eventsBannerImg,
  },
  {
    id: 106,
    title: 'Tughlaq: The Visionary Mad King',
    category: 'Theatre',
    location: 'Ranga Shankara, Bengaluru',
    date: `${getUpcomingDateDisplay(6)}, 7:30 PM`,
    price: '₹899 onwards',
    rating: '0.0',
    image: eventsBannerImg,
  },
  {
    id: 107,
    title: 'The Phantom of the Opera: West End Tour',
    category: 'Theatre',
    location: 'Good Shepherd Auditorium, Bengaluru',
    date: `${getUpcomingDateDisplay(7)}, 8:00 PM`,
    price: '₹1,999 onwards',
    rating: '0.0',
    image: eventsBannerImg,
  },
  {
    id: 108,
    title: 'Ghashiram Kotwal: Vibrant Folk-Musical Satire',
    category: 'Theatre',
    location: 'Bal Gandharva Ranga Mandir, Pune',
    date: `${getUpcomingDateDisplay(8)}, 6:00 PM`,
    price: '₹650 onwards',
    rating: '0.0',
    image: eventsBannerImg,
  },
  {
    id: 109,
    title: 'Piya Behrupiya: Twelfth Night Nautanki Musical',
    category: 'Theatre',
    location: 'Prithvi Theatre, Juhu, Mumbai',
    date: `${getUpcomingDateDisplay(9)}, 7:00 PM`,
    price: '₹799 onwards',
    rating: '0.0',
    image: eventsBannerImg,
  },
  {
    id: 110,
    title: 'Shakuntala: Classical Sanskrit Dance-Drama',
    category: 'Theatre',
    location: 'The Music Academy, Chennai',
    date: `${getUpcomingDateDisplay(10)}, 6:30 PM`,
    price: '₹850 onwards',
    rating: '0.0',
    image: eventsBannerImg,
  },
];

const ALL_THEATRE_EVENTS = [
  {
    id: 201,
    title: 'Mughal-e-Azam: The Grand Musical Spectacular',
    location: 'NCPA Tata Theatre, Nariman Point, Mumbai',
    date: `${getUpcomingDateDisplay(1)}, 7:30 PM`,
    price: '₹1,499 onwards',
    priceValue: 1499,
    startDate: getUpcomingIsoDate(1),
    distanceKm: 4,
    image: eventsBannerImg,
  },
  {
    id: 202,
    title: 'Aashadh Ka Ek Din (One Day in Aashadha)',
    location: 'Kamani Auditorium, Mandi House, New Delhi',
    date: `${getUpcomingDateDisplay(3)}, 6:30 PM`,
    price: '₹699 onwards',
    priceValue: 699,
    startDate: getUpcomingIsoDate(3),
    distanceKm: 6,
    image: eventsBannerImg,
  },
  {
    id: 203,
    title: 'The Lion King Broadway Musical Experience',
    location: 'Jio World Garden, BKC, Mumbai',
    date: `${getUpcomingDateDisplay(2)}, 5:00 PM`,
    price: '₹1,799 onwards',
    priceValue: 1799,
    startDate: getUpcomingIsoDate(2),
    distanceKm: 7,
    image: eventsBannerImg,
  },
  {
    id: 204,
    title: 'Court Martial: Military Courtroom Drama',
    location: 'Shri Ram Centre, Safdar Hashmi Marg, New Delhi',
    date: `${getUpcomingDateDisplay(4)}, 7:00 PM`,
    price: '₹599 onwards',
    priceValue: 599,
    startDate: getUpcomingIsoDate(4),
    distanceKm: 8,
    image: eventsBannerImg,
  },
  {
    id: 205,
    title: 'Laila Majnu: An Immortal Symphony of Love',
    location: 'Sir Mutha Venkatasubba Rao Hall, Chetpet, Chennai',
    date: `${getUpcomingDateDisplay(5)}, 6:30 PM`,
    price: '₹799 onwards',
    priceValue: 799,
    startDate: getUpcomingIsoDate(5),
    distanceKm: 5,
    image: eventsBannerImg,
  },
  {
    id: 206,
    title: 'Tughlaq: The Visionary Mad King',
    location: 'Ranga Shankara, JP Nagar, Bengaluru',
    date: `${getUpcomingDateDisplay(6)}, 7:30 PM`,
    price: '₹899 onwards',
    priceValue: 899,
    startDate: getUpcomingIsoDate(6),
    distanceKm: 9,
    image: eventsBannerImg,
  },
  {
    id: 207,
    title: 'The Phantom of the Opera: West End Tour',
    location: 'Good Shepherd Auditorium, Museum Road, Bengaluru',
    date: `${getUpcomingDateDisplay(7)}, 8:00 PM`,
    price: '₹1,999 onwards',
    priceValue: 1999,
    startDate: getUpcomingIsoDate(7),
    distanceKm: 11,
    image: eventsBannerImg,
  },
  {
    id: 208,
    title: 'Ghashiram Kotwal: Vibrant Folk-Musical Satire',
    location: 'Bal Gandharva Ranga Mandir, JM Road, Pune',
    date: `${getUpcomingDateDisplay(8)}, 6:00 PM`,
    price: '₹650 onwards',
    priceValue: 650,
    startDate: getUpcomingIsoDate(8),
    distanceKm: 6,
    image: eventsBannerImg,
  },
  {
    id: 209,
    title: 'Piya Behrupiya: Twelfth Night Nautanki Musical',
    location: 'Prithvi Theatre, Janki Kutir, Juhu, Mumbai',
    date: `${getUpcomingDateDisplay(9)}, 7:00 PM`,
    price: '₹799 onwards',
    priceValue: 799,
    startDate: getUpcomingIsoDate(9),
    distanceKm: 8,
    image: eventsBannerImg,
  },
  {
    id: 210,
    title: 'Shakuntala: Classical Sanskrit Dance-Drama',
    location: 'The Music Academy, TTK Road, Chennai',
    date: `${getUpcomingDateDisplay(10)}, 6:30 PM`,
    price: '₹850 onwards',
    priceValue: 850,
    startDate: getUpcomingIsoDate(10),
    distanceKm: 5,
    image: eventsBannerImg,
  },
  {
    id: 211,
    title: 'The Play That Goes Wrong: Slapstick Comedy Hit',
    location: 'Shilpakala Vedika, Hitec City, Hyderabad',
    date: `${getUpcomingDateDisplay(11)}, 5:30 PM`,
    price: '₹999 onwards',
    priceValue: 999,
    startDate: getUpcomingIsoDate(11),
    distanceKm: 10,
    image: eventsBannerImg,
  },
  {
    id: 212,
    title: 'Tumhari Amrita: An Epistolary Masterpiece',
    location: 'Academy of Fine Arts, Cathedral Road, Kolkata',
    date: `${getUpcomingDateDisplay(12)}, 6:30 PM`,
    price: '₹1,200 onwards',
    priceValue: 1200,
    startDate: getUpcomingIsoDate(12),
    distanceKm: 7,
    image: eventsBannerImg,
  },
];

const quickFilterOptions = [
  { label: "Today", value: "today" },
  { label: "Tomorrow", value: "tomorrow" },
  { label: "This Weekend", value: "weekend" },
  { label: "Under 10 km", value: "nearby" },
];

export const FeaturedTheatreSection = () => {
  const { selectedLocation, detectedLocation } = useLocationContext?.() || {};
  const activeLocation = selectedLocation || detectedLocation || "";

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const carouselRef = useRef(null);

  useEffect(() => {
    const fetchTheatreEvents = async () => {
      try {
        setLoading(true);
        const list = await fetchCategoryEvents(
          ["theatre", "theater", "play", "drama", "musical", "stage", "performance"],
          "Theatre",
          eventsBannerImg,
          activeLocation
        );
        setEvents(list);
      } catch (err) {
        console.error("Error loading featured theatre events:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchTheatreEvents();
  }, [activeLocation]);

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
    <section className="featured-theatre-section" aria-labelledby="featured-theatre-heading">
      <div className="featured-theatre-header">
        <h1 className="featured-theatre-heading" id="featured-theatre-heading">
          Featured
        </h1>
      </div>

      <div className="featured-theatre-track-wrapper">
        <div
          className="featured-theatre-track"
          ref={carouselRef}
          role="region"
          aria-roledescription="carousel"
          aria-label="Featured theatre events"
        >
          {loading ? (
            <p className="featured-theatre-message">Loading featured events...</p>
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
            <p className="featured-theatre-message">No featured events available right now.</p>
          )}
        </div>
      </div>
    </section>
  );
};

export const AllTheatreSection = () => {
  const { selectedLocation, detectedLocation } = useLocationContext?.() || {};
  const activeLocation = selectedLocation || detectedLocation || "";

  const [theatres, setTheatres] = useState([]);
  const [activeFilter, setActiveFilter] = useState("");
  const [isFilterMenuOpen, setIsFilterMenuOpen] = useState(false);
  const [sortBy, setSortBy] = useState("default");

  useEffect(() => {
    const fetchTheatres = async () => {
      try {
        const list = await fetchCategoryEvents(
          ["theatre", "theater", "play", "drama", "musical", "stage", "performance"],
          "Theatre",
          eventsBannerImg,
          activeLocation
        );
        setTheatres(list);
      } catch (err) {
        console.error("Error loading all theatre events:", err);
      }
    };

    fetchTheatres();
  }, [activeLocation]);

  const filteredTheatres = theatres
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
    <section className="all-theatre-section" aria-labelledby="all-theatre-heading">
      <div className="all-theatre-header">
        <h2 className="all-theatre-heading" id="all-theatre-heading">
          All Theatre Events
        </h2>
      </div>

      <div className="all-theatre-filter-bar">
        <div className="all-theatre-filter-menu-wrapper">
          <button
            type="button"
            className="all-theatre-filter-trigger"
            onClick={() => setIsFilterMenuOpen((prev) => !prev)}
            aria-expanded={isFilterMenuOpen}
          >
            <HiOutlineAdjustments aria-hidden="true" />
            <span>Filters</span>
            <HiOutlineChevronDown aria-hidden="true" />
          </button>

          {isFilterMenuOpen}
          {isFilterMenuOpen && (
            <div className="all-theatre-dropdown">
              <label htmlFor="theatre-sort-select">Sort By</label>
              <select
                id="theatre-sort-select"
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
            className={`all-theatre-chip${activeFilter === filter.value ? " is-active" : ""}`}
            onClick={() => setActiveFilter((current) => (current === filter.value ? "" : filter.value))}
          >
            {filter.label}
          </button>
        ))}
      </div>

      <div className="all-theatre-grid">
        {filteredTheatres.map((item) => (
          <Eventscard
            key={item.id}
            id={item.id}
            title={item.title}
            location={item.location}
            date={item.date}
            price={item.price}
            image={item.image}
            type="theatre"
            category="Theatre"
            showImage={true}
          />
        ))}
      </div>
    </section>
  );
};

const FeaturedTheatreEvents = () => {
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, []);

  return (
    <div className="events-page-theme-dark featured-category-page-root">
      <main className="featured-theatre-page">
        <Link to="/events" className="featured-theatre-breadcrumb">
          <HiOutlineArrowLeft aria-hidden="true" />
          <span>Back to Events</span>
        </Link>
        <FeaturedTheatreSection />
        <AllTheatreSection />
      </main>
    </div>
  );
};

export default FeaturedTheatreEvents;
