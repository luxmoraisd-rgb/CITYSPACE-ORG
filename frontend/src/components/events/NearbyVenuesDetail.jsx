import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  HiOutlineArrowLeft,
  HiOutlineLocationMarker,
  HiOutlineCalendar,
  HiOutlineTicket,
  HiOutlinePhone,
  HiOutlineCheckCircle,
  HiOutlineSparkles,
} from "react-icons/hi";
import { fetchAllEvents, normalizeBackendEvents } from "../../api/eventsApi";
import {
  formatIsoOrDisplayDate,
  getUpcomingDateDisplay,
  getUpcomingDateRangeDisplay,
} from "../../utils/eventSchedule";
import { useLocationContext } from "../home/LocationContext";
import { extractCityName, matchesCityLocation } from "../../utils/location";
import eventsBannerImg from "../../Assets/events banner.jpg";
import "./NearbyVenuesDetail.css";

const VENUES_DATA = [
  {
    id: 1,
    name: "Marièta",
    distance: "7.2 km",
    distanceKm: 7.2,
    location: "Unit no. T2 102, Two Horizon Centre, Golf Course Rd, Gurugram",
    image: "/images/food/candle_light_dinner.svg",
    type: "Cocktail Bar & Lounge",
    rating: "0.0",
    ratingCount: "0",
    phone: "+91 98112 34567",
    amenities: ["Valet Parking", "Craft Cocktails", "Indoor Seating", "Live DJ"],
    nextEvent: "Marièta x Stranger & Sons: After Hours",
    nextEventDate: getUpcomingDateRangeDisplay(0, 6, "12:00 PM"),
    nextEventPrice: "₹1,200 onwards",
    upcomingEvents: [
      { id: 901, title: "Stranger & Sons Gin Takeover", date: `${getUpcomingDateDisplay(1)}, 9:00 PM`, price: "₹1,200" },
      { id: 902, title: "Sunday Latin Jazz Brunch", date: `${getUpcomingDateDisplay(3)}, 1:00 PM`, price: "₹1,800" },
    ],
  },
  {
    id: 2,
    name: "Hideout Comedy Club",
    distance: "21.6 km",
    distanceKm: 21.6,
    location: "1, PVR Anupam Complex, Saket, New Delhi",
    image: "/images/comedy/hideout_all_star.svg",
    type: "Stand-Up Comedy Club",
    rating: "0.0",
    ratingCount: "0",
    phone: "+91 99990 12345",
    amenities: ["Intimate Seating", "AC Auditorium", "Beverage Counter", "Near Metro"],
    nextEvent: "Famous Comics Only: Live Stand-up",
    nextEventDate: getUpcomingDateRangeDisplay(0, 6, "Multiple Dates"),
    nextEventPrice: "₹499 onwards",
    upcomingEvents: [
      { id: 1101, title: "Famous Comics Only @ Hideout", date: `${getUpcomingDateDisplay(0)}, 8:00 PM`, price: "₹499" },
      { id: 1102, title: "Open Mic Extravaganza", date: `${getUpcomingDateDisplay(2)}, 7:00 PM`, price: "₹299" },
    ],
  },
  {
    id: 3,
    name: "AURO | Hauz Khas",
    distance: "23.0 km",
    distanceKm: 23.0,
    location: "201, 2nd Floor, DDA Shopping Complex, Aurobindo Marg, Hauz Khas, New Delhi",
    image: "/images/nightlife/auro_tuesdays.svg",
    type: "Live Music Venue & Rooftop",
    rating: "0.0",
    ratingCount: "0",
    phone: "+91 95999 87654",
    amenities: ["Open-Air Rooftop", "Pro Sound Rig", "Full Bar", "Dance Floor"],
    nextEvent: "Only on Tuesdays at Auro: Electronic Night",
    nextEventDate: `${getUpcomingDateDisplay(1)} onwards, 9:00 PM`,
    nextEventPrice: "₹800 onwards",
    upcomingEvents: [
      { id: 903, title: "Deep House Session with Kohra", date: `${getUpcomingDateDisplay(2)}, 10:00 PM`, price: "₹1,000" },
      { id: 904, title: "Midweek Vinyl Selects", date: `${getUpcomingDateDisplay(4)}, 8:30 PM`, price: "₹500" },
    ],
  },
  {
    id: 4,
    name: "ROOM XO Gurgaon",
    distance: "7.3 km",
    distanceKm: 7.3,
    location: "2nd Floor, XO Bar, Sector 29, Gurugram",
    image: "/images/nightlife/summer_block_party.svg",
    type: "Boutique Bar & Live Gig Space",
    rating: "0.0",
    ratingCount: "0",
    phone: "+91 97170 54321",
    amenities: ["Acoustic Stage", "Craft Beers", "Covered Terrace", "Valet"],
    nextEvent: "Room XO Presents: Live Music Night",
    nextEventDate: getUpcomingDateRangeDisplay(1, 2, "10:00 PM"),
    nextEventPrice: "₹999 onwards",
    upcomingEvents: [
      { id: 905, title: "Indie Rock Jam Sessions", date: `${getUpcomingDateDisplay(1)}, 10:00 PM`, price: "₹999" },
      { id: 906, title: "Saturday Bollywood Club Night", date: `${getUpcomingDateDisplay(2)}, 10:30 PM`, price: "₹1,500" },
    ],
  },
  {
    id: 5,
    name: "Nerds Of Comedy",
    distance: "9.4 km",
    distanceKm: 9.4,
    location: "14, Sector 30, Near Star Mall, Gurugram",
    image: "/images/comedy/noida_comedy_bar.svg",
    type: "Experimental Theatre & Comedy",
    rating: "0.0",
    ratingCount: "0",
    phone: "+91 99100 88776",
    amenities: ["Blackbox Studio", "Intimate Setting", "Free Parking", "Snack Bar"],
    nextEvent: "Let Me Try: A Stand-up Comedy Show",
    nextEventDate: `${getUpcomingDateDisplay(2)}, 6:00 PM`,
    nextEventPrice: "₹349 onwards",
    upcomingEvents: [
      { id: 1103, title: "Improv & Storytelling Workshop", date: `${getUpcomingDateDisplay(3)}, 4:00 PM`, price: "₹499" },
      { id: 1104, title: "Solo Trial Show by Gaurav", date: `${getUpcomingDateDisplay(5)}, 8:00 PM`, price: "₹399" },
    ],
  },
  {
    id: 6,
    name: "The Piano Man | Eldeco Centre",
    distance: "19.5 km",
    distanceKm: 19.5,
    location: "Eldeco Centre, Malviya Nagar, New Delhi",
    image: eventsBannerImg,
    type: "Jazz Club & Musical Theatre",
    rating: "0.0",
    ratingCount: "0",
    phone: "+91 98990 01122",
    amenities: ["World-Class Acoustics", "European Dining", "Balcony Seating", "Cocktail Lounge"],
    nextEvent: "Laila Majnu Musical Theatre",
    nextEventDate: `${getUpcomingDateDisplay(2)}, 3:45 PM`,
    nextEventPrice: "₹799 onwards",
    upcomingEvents: [
      { id: 101, title: "Laila Majnu Musical Theatre", date: `${getUpcomingDateDisplay(2)}, 3:45 PM`, price: "₹799" },
      { id: 102, title: "International Jazz Quartet", date: `${getUpcomingDateDisplay(4)}, 8:30 PM`, price: "₹1,200" },
    ],
  },
  {
    id: 7,
    name: "Backyard Sports Club",
    distance: "8.5 km",
    distanceKm: 8.5,
    location: "Near Sector 59, Golf Course Ext Road, Gurugram",
    image: "/images/sports/big_dink_energy.svg",
    type: "Sports Arena & Mega Event Lawn",
    rating: "0.0",
    ratingCount: "0",
    phone: "+91 98711 22334",
    amenities: ["Huge Open Lawn", "Floodlights", "Food Court", "Parking for 500+ Cars"],
    nextEvent: "A R Rahman Wonderment Tour Concert",
    nextEventDate: `${formatIsoOrDisplayDate("2026-11-21")}, 7:00 PM`,
    nextEventPrice: "₹2,499 onwards",
    upcomingEvents: [
      { id: 905, title: "A R Rahman Live in Concert", date: `${formatIsoOrDisplayDate("2026-11-21")}, 7:00 PM`, price: "₹2,499" },
      { id: 1201, title: "Corporate Football Championship", date: `${getUpcomingDateDisplay(6)}, 9:00 AM`, price: "₹500" },
    ],
  },
  {
    id: 8,
    name: "Kamani Auditorium",
    distance: "16.8 km",
    distanceKm: 16.8,
    location: "1, Copernicus Marg, Mandi House, New Delhi",
    image: eventsBannerImg,
    type: "Performing Arts & Live Theatre",
    rating: "0.0",
    ratingCount: "0",
    phone: "+91 11 4350 3351",
    amenities: ["Historic Proscenium Stage", "Tiered Seating", "Central AC", "Metro Station Adjacent"],
    nextEvent: "Dastan-e-Amir Khusrau: Sufi Theatre",
    nextEventDate: getUpcomingDateRangeDisplay(1, 3, "6:30 PM"),
    nextEventPrice: "₹599 onwards",
    upcomingEvents: [
      { id: 103, title: "Dastan-e-Amir Khusrau Sufi Musical", date: `${getUpcomingDateDisplay(1)}, 6:30 PM`, price: "₹599" },
      { id: 104, title: "Classical Kathak Dance Recital", date: `${getUpcomingDateDisplay(2)}, 7:00 PM`, price: "₹499" },
    ],
  },
];

const venueCategories = [
  { label: "All Venues", value: "all" },
  { label: "Under 10 km", value: "under10" },
  { label: "Under 20 km", value: "under20" },
  { label: "Comedy Clubs", value: "comedy" },
  { label: "Cocktail & Lounges", value: "bar" },
  { label: "Live Theatres", value: "theatre" },
];

const NearbyVenuesDetail = () => {
  const navigate = useNavigate();
  const { selectedLocation, detectedLocation } = useLocationContext?.() || {};
  const activeCity = extractCityName(selectedLocation || detectedLocation || "Chennai", "Chennai") || "Chennai";

  const [venues, setVenues] = useState(VENUES_DATA);
  const [activeFilter, setActiveFilter] = useState("all");

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, []);

  useEffect(() => {
    const fetchVenues = async () => {
      try {
        const rawEvents = normalizeBackendEvents(await fetchAllEvents());
        const cityEvents = rawEvents.filter((item) =>
          matchesCityLocation(item.eventLocation || item.location, activeCity)
        );
        const targetVenues = activeCity ? cityEvents : rawEvents;
        const venueLocations = targetVenues.map((event) => ({
          id: event.eventId,
          name: event.location || event.venue || "CitySpace Venue",
          location: event.location || event.venue || "CitySpace Venue",
          eventCount: 1,
        }));
        setVenues(activeCity ? venueLocations : (venueLocations.length > 0 ? venueLocations : VENUES_DATA));
      } catch (err) {
        console.error("Error loading nearby venues:", err);
      }
    };
    fetchVenues();
  }, [activeCity]);

  const filteredVenues = venues.filter((v) => {
    if (activeFilter === "all") return true;
    if (activeFilter === "under10") return v.distanceKm <= 10;
    if (activeFilter === "under20") return v.distanceKm <= 20;
    if (activeFilter === "comedy") return v.type?.toLowerCase().includes("comedy");
    if (activeFilter === "bar") return v.type?.toLowerCase().includes("bar") || v.type?.toLowerCase().includes("lounge");
    if (activeFilter === "theatre") return v.type?.toLowerCase().includes("theatre") || v.type?.toLowerCase().includes("jazz");
    return true;
  });

  return (
    <div className="venues-page-root events-page-theme-dark">
      <main className="venues-page-container">
      {/* Breadcrumb */}
      <Link to="/events" className="venues-breadcrumb">
        <HiOutlineArrowLeft aria-hidden="true" />
        <span>Back to Events</span>
      </Link>

      {/* Header */}
      <section className="venues-hero-header">
        <div className="venues-hero-badge">
          <HiOutlineSparkles aria-hidden="true" />
          <span>Curated Spots In Your City</span>
        </div>
        <h1 className="venues-page-title">The Local Scene</h1>
        <p className="venues-page-desc">
          Explore iconic nightlife spots, cozy comedy lounges, open-air amphitheatres, and performing arts centers host to Delhi NCR's most exciting live events.
        </p>

        {/* Filter Chips */}
        <div className="venues-chips-container">
          {venueCategories.map((chip) => (
            <button
              key={chip.value}
              type="button"
              className={`venues-chip${activeFilter === chip.value ? " is-active" : ""}`}
              onClick={() => setActiveFilter(chip.value)}
            >
              {chip.label}
            </button>
          ))}
        </div>
      </section>

      {/* Venue Count */}
      <div className="venues-results-bar">
        <span>
          Showing <strong>{filteredVenues.length}</strong> top venues hosting live events
        </span>
      </div>

      {/* Venues Grid */}
      <section className="venues-grid" aria-label="Venues list">
        {filteredVenues.map((venue) => (
          <article className="venue-detail-card" key={venue.id}>
            {/* Left media banner */}
            <div className="venue-card-media-wrap">
              {venue.image && (
                <img
                  src={venue.image}
                  alt={venue.name}
                  className="venue-card-img"
                  loading="lazy"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = eventsBannerImg;
                  }}
                />
              )}
            </div>

            {/* Right details content */}
            <div className="venue-card-body">
              <div className="venue-card-header">
                <div>
                  <div className="venue-badges-header">
                    <span className="venue-type-tag">{venue.type}</span>
                    <span className="venue-card-distance-badge-inline">
                      <HiOutlineLocationMarker aria-hidden="true" />
                      <span>{venue.distance} away</span>
                    </span>
                    <span className="venue-card-rating-badge-inline">★ {Number(venue.rating || 0).toFixed(1)}</span>
                  </div>
                  <h2 className="venue-name">{venue.name}</h2>
                  <p className="venue-address">
                    <HiOutlineLocationMarker aria-hidden="true" />
                    <span>{venue.location}</span>
                  </p>
                </div>
              </div>

              {/* Amenities */}
              <div className="venue-amenities-row">
                {(venue.amenities || ["Valet Parking", "Food & Bar"]).map((amenity, idx) => (
                  <span className="venue-amenity-pill" key={idx}>
                    <HiOutlineCheckCircle aria-hidden="true" />
                    {amenity}
                  </span>
                ))}
              </div>

              {/* Next Event Spotlight */}
              <div className="venue-spotlight-box">
                <div className="venue-spotlight-header">
                  <span className="venue-spotlight-label">NEXT UPCOMING EVENT</span>
                  <span className="venue-spotlight-price">{venue.nextEventPrice || "₹499 onwards"}</span>
                </div>
                <h3 className="venue-spotlight-title">{venue.nextEvent}</h3>
                <p className="venue-spotlight-date">
                  <HiOutlineCalendar aria-hidden="true" />
                  <span>{venue.nextEventDate}</span>
                </p>
              </div>

              {/* Upcoming Event List */}
              {venue.upcomingEvents && venue.upcomingEvents.length > 0 && (
                <div className="venue-upcoming-list">
                  <span className="venue-upcoming-header">More Scheduled Shows</span>
                  {venue.upcomingEvents.map((evt) => (
                    <div
                      key={evt.id}
                      className="venue-upcoming-row"
                      onClick={() => navigate(`/events/${evt.id}`)}
                    >
                      <span className="venue-upcoming-title">{evt.title}</span>
                      <span className="venue-upcoming-meta">{evt.date} • {evt.price}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Action Buttons */}
              <div className="venue-card-actions">
                <button
                  type="button"
                  className="venue-primary-btn"
                  onClick={() =>
                    navigate("/events/booking", {
                      state: {
                        event: {
                          id: venue.upcomingEvents?.[0]?.id || venue.id,
                          title: venue.nextEvent,
                          location: `${venue.name}, ${venue.location}`,
                          date: venue.nextEventDate,
                          image: venue.image,
                          price: venue.nextEventPrice || "₹999 onwards",
                          organizer: venue.name,
                          category: "Venue Event",
                        },
                      },
                    })
                  }
                >
                  <HiOutlineTicket aria-hidden="true" />
                  <span>Book Tickets for Next Event</span>
                </button>
                <a
                  href={`https://maps.google.com/?q=${encodeURIComponent(venue.name + " " + venue.location)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="venue-secondary-btn"
                >
                  Get Directions
                </a>
              </div>
            </div>
          </article>
        ))}
      </section>
    </main>
  </div>
  );
};

export default NearbyVenuesDetail;
