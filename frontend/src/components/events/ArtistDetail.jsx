import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  HiOutlineArrowLeft,
  HiOutlineCalendar,
  HiOutlineLocationMarker,
  HiOutlineClock,
  HiOutlineStar,
  HiOutlineTag,
  HiOutlineCheckCircle,
  HiOutlineTicket,
  HiOutlineShieldCheck,
  HiOutlineMusicNote,
} from "react-icons/hi";
import { fetchArtistById, fetchEventById } from "../../api/eventsApi";
import { getUpcomingDateDisplay, formatIsoOrDisplayDate, formatTimeSlot } from "../../utils/eventSchedule";
import ReviewsSection from "../common/ReviewsSection";
import { isUserLoggedIn, requireAuthForBooking } from "../../utils/authCheck";
import eventsBannerImg from "../../Assets/events banner.jpg";
import "./ArtistDetail.css";

const ARTISTS_DIRECTORY = [
  {
    id: 1,
    name: "Samay Raina",
    image: "/images/comedy/samay_raina_live.svg",
    genre: "Stand-Up Comedy & Live Entertainment",
    followers: "4.2M Followers",
    rating: "0.0",
    ratingCount: "0",
    bio: "Samay Raina is one of India's most celebrated standup comedians, content creators, and streamers. Known for his unfiltered humor, witty crowd-work, and sold-out national arena tours, Samay brings an unmatched raw charm to the stage.",
    careerHighlights: [
      "Winner of Comicstaan Season 2",
      "Over 100+ Sold-out shows across India, UK, USA & UAE",
      "Host of India's biggest live comedy & gaming streaming series",
    ],
    upcomingEvent: {
      id: 301,
      title: "Samay Raina Live | Unfiltered Comedy Tour",
      venue: "Yashobhoomi Convention Centre, Delhi/NCR",
      date: "Fri, 5 Feb – Sun, 7 Feb, 7:00 PM",
      time: "7:00 PM (Gates open 6:15 PM)",
      duration: "90 Minutes",
      price: "₹2,999 onwards",
      priceValue: 2999,
      ticketTiers: [
        { name: "Silver Seating", price: 2999 },
        { name: "Gold Premium", price: 4499 },
        { name: "VIP Front Row", price: 6999 },
      ],
    },
  },
  {
    id: 2,
    name: "Shreya Ghoshal",
    image: "/images/music/shreya_ghoshal_tour.svg",
    genre: "Bollywood Vocal & Indian Classical",
    followers: "28.5M Followers",
    rating: "0.0",
    ratingCount: "0",
    bio: "Five-time National Film Award recipient and world-renowned playback vocalist, Shreya Ghoshal is widely considered the melodious queen of modern Indian music. Her extraordinary vocal range and emotive depth have defined two decades of iconic cinematic soundscapes.",
    careerHighlights: [
      "5 National Film Awards & 4 Filmfare Awards",
      "Featured on Spotify's Global Top Indian Artists",
      "Performed at London's Royal Albert Hall and Sydney Opera House",
    ],
    upcomingEvent: {
      id: 302,
      title: "Shreya Ghoshal - The Unstoppable India Tour",
      venue: "Indira Gandhi Arena, New Delhi",
      date: "Sun, 14 Feb, 6:00 PM",
      time: "6:00 PM (Gates open 4:30 PM)",
      duration: "3 Hours",
      price: "₹1,799 onwards",
      priceValue: 1799,
      ticketTiers: [
        { name: "General Stand", price: 1799 },
        { name: "Silver Circle", price: 3499 },
        { name: "VIP Lounge", price: 6499 },
      ],
    },
  },
  {
    id: 3,
    name: "A. R. Rahman",
    image: "/images/music/ar_rahman_wonderment.svg",
    genre: "World Music, Fusion & Symphonic Orchestral",
    followers: "32.0M Followers",
    rating: "0.0",
    ratingCount: "0",
    bio: "Two-time Academy Award winner, two-time Grammy Award winner, and BAFTA recipient, A. R. Rahman is an immortal musical titan whose fusion of Eastern classical traditions with contemporary electronic sound has mesmerized global audiences for over three decades.",
    careerHighlights: [
      "2 Academy Awards (Oscars) & 2 Grammy Awards",
      "Padma Bhushan & Padma Shri National Honors",
      "Composer of timeless anthems including Jai Ho, Roja, Dil Se, and Rockstar",
    ],
    upcomingEvent: {
      id: 905,
      title: "A R Rahman | Wonderment Tour Live in Concert",
      venue: "Backyard Sports Club, Sector 59, Gurugram",
      date: "Sat, 21 Nov, 7:00 PM",
      time: "7:00 PM (Gates open 5:00 PM)",
      duration: "3.5 Hours",
      price: "₹2,499 onwards",
      priceValue: 2499,
      ticketTiers: [
        { name: "Bronze Lawn", price: 2499 },
        { name: "Gold Grandstand", price: 4999 },
        { name: "Platinum Diamond Box", price: 9999 },
      ],
    },
  },
  {
    id: 4,
    name: "Akhil Sachdeva",
    image: "/images/music/garba_groove.svg",
    genre: "Sufi Rock & Soulful Acoustic",
    followers: "3.1M Followers",
    rating: "0.0",
    ratingCount: "0",
    bio: "Revered as the 'Nasha Boy', Akhil Sachdeva has redefined contemporary Sufi music with heartfelt ballads such as Humsafar, Tera Ban Jaunga, and O Saajna. His electrifying stage presence and raw vocal power create an unforgettable communal live experience.",
    careerHighlights: [
      "Composer & Vocalist of Bollywood blockbusters 'Humsafar' & 'Tera Ban Jaunga'",
      "Lead vocalist of acclaimed touring Sufi-rock band 'Nasha'",
      "Multiple IIFA and Mirchi Music Award nominations",
    ],
    upcomingEvent: {
      id: 907,
      title: "Akhil Sachdeva Live | Soulful Sufi Night",
      venue: "The Piano Man | Eldeco Centre, New Delhi",
      date: `${getUpcomingDateDisplay(3)}, 8:00 PM`,
      time: "8:00 PM (Gates open 7:15 PM)",
      duration: "2 Hours",
      price: "₹999 onwards",
      priceValue: 999,
      ticketTiers: [
        { name: "Regular Entry", price: 999 },
        { name: "Table for Two (Drinks Incl.)", price: 2499 },
        { name: "VIP Stage View", price: 3999 },
      ],
    },
  },
  {
    id: 5,
    name: "Darshan Raval",
    image: "/images/music/meri_dilli_dandiya.svg",
    genre: "Indie Pop & Romantic Anthems",
    followers: "19.8M Followers",
    rating: "0.0",
    ratingCount: "0",
    bio: "Darshan Raval is India's reigning heartthrob of romantic pop and festive anthems. With chart-shattering records like Kamariya, Chogada, and Asal Mein, Darshan's high-energy live shows create a magnetic connection with fans.",
    careerHighlights: [
      "Over 4 Billion+ streams across global music platforms",
      "Headlined university festivals and stadium concerts nationwide",
      "Pioneer of modern Indian indie monsoon releases",
    ],
    upcomingEvent: {
      id: 908,
      title: "Darshan Raval - The Judaiyaan & Love Tour",
      venue: "Gymkhana Club Grounds, Sector 29, Gurugram",
      date: `${getUpcomingDateDisplay(5)}, 6:30 PM`,
      time: "6:30 PM (Gates open 5:00 PM)",
      duration: "2.5 Hours",
      price: "₹1,299 onwards",
      priceValue: 1299,
      ticketTiers: [
        { name: "Fan Pit Regular", price: 1299 },
        { name: "Gold Enclosure", price: 2499 },
        { name: "Exclusive Front Stage", price: 4499 },
      ],
    },
  },
  {
    id: 6,
    name: "Krishna Das",
    image: "/images/music/krishna_das_tour.svg",
    genre: "Devotional Kirtan & Call-and-Response",
    followers: "1.4M Followers",
    rating: "0.0",
    ratingCount: "0",
    bio: "Grammy-nominated American vocalist Krishna Das has been described as the 'Pavlov of yoga music'. By blending traditional Indian call-and-response kirtan with Western musical harmonies, he guides thousands through meditative, heart-opening chanting journeys.",
    careerHighlights: [
      "Grammy Award nominee for Best New Age Album",
      "Over 50 years of devotional kirtan practice",
      "Renowned recordings including 'Hanuman Chaleesa' and 'Pilgrim Heart'",
    ],
    upcomingEvent: {
      id: 903,
      title: "Krishna Das India Tour 2026 | Delhi",
      venue: "Brahmkamal Hall - Auditorium, New Delhi",
      date: `${getUpcomingDateDisplay(7)}, 7:00 PM`,
      time: "7:00 PM (Gates open 6:00 PM)",
      duration: "2.5 Hours",
      price: "₹1,499 onwards",
      priceValue: 1499,
      ticketTiers: [
        { name: "Balcony Seating", price: 1499 },
        { name: "Floor Seating", price: 2499 },
        { name: "Front Row Devotee Pass", price: 3999 },
      ],
    },
  },
  {
    id: 7,
    name: "Arijit Singh",
    image: "/images/music/rolling_loud_india.svg",
    genre: "Bollywood, Soulful Classical & Rock",
    followers: "45.0M Followers",
    rating: "0.0",
    ratingCount: "0",
    bio: "The undisputed voice of an entire generation, Arijit Singh is a musical phenomenon whose emotional resonance, versatility, and vocal mastery are unparalleled. His concerts sell out massive stadiums within minutes across the globe.",
    careerHighlights: [
      "Most streamed Indian artist worldwide on Spotify",
      "Multiple National Film Awards and over 6 Filmfare Awards",
      "Over 500+ chart-topping songs in Hindi, Bengali, and multiple Indian languages",
    ],
    upcomingEvent: {
      id: 909,
      title: "Arijit Singh - The Grand India Arena Tour",
      venue: "Jawaharlal Nehru Stadium, New Delhi",
      date: "Sat, 12 Dec, 6:30 PM",
      time: "6:30 PM (Gates open 4:30 PM)",
      duration: "3.5 Hours",
      price: "₹2,999 onwards",
      priceValue: 2999,
      ticketTiers: [
        { name: "Silver Lawn", price: 2999 },
        { name: "Gold Grandstand", price: 5999 },
        { name: "VIP Lounge & Hospitality", price: 11999 },
      ],
    },
  },
];

const ArtistDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [artist, setArtist] = useState(null);
  const [selectedTierIndex, setSelectedTierIndex] = useState(0);
  const [ticketQty, setTicketQty] = useState(1);
  const [authWarning, setAuthWarning] = useState("");

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [id]);

  useEffect(() => {
    const loadArtist = async () => {
      const trimmedId = String(id || "").trim();
      const isNumericArtistId = /^\d+$/.test(trimmedId);
      const artistId = isNumericArtistId ? Number(trimmedId) : NaN;
      const fallback = ARTISTS_DIRECTORY.find((a) => a.id === artistId) || ARTISTS_DIRECTORY[0];

      try {
        const backendArtist = isNumericArtistId ? await fetchArtistById(trimmedId) : null;
        const eventLookupId = backendArtist?.eventId || (!isNumericArtistId ? trimmedId : null);
        let backendEvent = null;

        if (eventLookupId) {
          try {
            backendEvent = await fetchEventById(eventLookupId);
          } catch {
            backendEvent = null;
          }
        }

        if (!backendArtist && !backendEvent) {
          setArtist(fallback);
          return;
        }

        const rawHighlights = backendArtist?.highlights || backendEvent?.artistHighlights;
        const highlights = typeof rawHighlights === "string"
          ? rawHighlights.split(/\r?\n/).filter(Boolean)
          : fallback.careerHighlights;

        const eventImageFallback =
          backendEvent?.eventImage ||
          (Array.isArray(backendEvent?.eventImages) && backendEvent.eventImages[0]) ||
          "";
        const basePrice = backendEvent?.eventPrice != null ? Number(backendEvent.eventPrice) : NaN;
        const hasEventPrice = Number.isFinite(basePrice) && basePrice > 0;
        const ticketTiers = hasEventPrice
          ? [
              { name: "General Admission", price: basePrice },
              {
                name: "Premium Pass",
                price: Math.round(basePrice * (Number(backendEvent?.premiumMultiplier) || 1.2)),
              },
              {
                name: "VIP Lounge",
                price: Math.round(basePrice * (Number(backendEvent?.vipMultiplier) || 1.5)),
              },
            ]
          : fallback.upcomingEvent.ticketTiers;

        setArtist({
          ...fallback,
          id: backendArtist?.id || backendEvent?.eventId || backendEvent?.id || fallback.id,
          name: backendArtist?.artistName || backendEvent?.artistName || backendEvent?.eventName || fallback.name,
          image: backendArtist?.artistImage || backendEvent?.artistImage || eventImageFallback || fallback.image,
          genre: backendEvent?.subcategoryName || backendEvent?.categoryName || fallback.genre,
          bio: backendArtist?.artistBio || backendEvent?.artistBio || backendEvent?.eventDescription || fallback.bio,
          rating: Number(backendEvent?.rating || 0).toFixed(1),
          ratingCount: String(backendEvent?.reviewCount || 0),
          careerHighlights: highlights.length > 0 ? highlights : fallback.careerHighlights,
          upcomingEvent: backendEvent ? {
            id: backendEvent.eventId || backendEvent.id || fallback.upcomingEvent.id,
            title: backendEvent.eventName || fallback.upcomingEvent.title,
            venue: backendEvent.eventLocation || fallback.upcomingEvent.venue,
            date: backendEvent.eventDate
              ? formatIsoOrDisplayDate(backendEvent.eventDate, 2)
              : fallback.upcomingEvent.date,
            time: backendEvent.eventTime
              ? formatTimeSlot(backendEvent.eventTime)
              : fallback.upcomingEvent.time,
            duration: fallback.upcomingEvent.duration,
            price: backendEvent.eventPrice != null
              ? `₹${backendEvent.eventPrice} onwards`
              : fallback.upcomingEvent.price,
            priceValue: Number(backendEvent.eventPrice) || fallback.upcomingEvent.priceValue,
            ticketTiers,
          } : fallback.upcomingEvent,
        });
      } catch {
        setArtist(fallback);
      }
    };

    loadArtist();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [id]);

  if (!artist) {
    return (
      <div className="artist-loading-state">
        <p>Loading artist profile...</p>
      </div>
    );
  }

  const currentTier = artist.upcomingEvent?.ticketTiers?.[selectedTierIndex] || {
    name: "General Admission",
    price: artist.upcomingEvent?.priceValue || 999,
  };

  const totalPrice = currentTier.price * ticketQty;

  const handleBookTickets = () => {
    if (!isUserLoggedIn()) {
      setAuthWarning("First sign in, then proceed with booking.");
      requireAuthForBooking(navigate, "Please sign in first to proceed with booking.");
      return;
    }
    setAuthWarning("");
    const subtotal = totalPrice;
    const taxesAndFees = Math.round(subtotal * 0.09);
    const finalTotal = subtotal + taxesAndFees;
    const tierName = currentTier.name || "General Admission";
    const eventTime =
      artist.upcomingEvent?.time ||
      (artist.upcomingEvent?.date?.includes(",")
        ? artist.upcomingEvent.date.split(",").pop().trim()
        : "7:00 PM");
    const eventLocation = artist.upcomingEvent?.venue || "Delhi NCR";
    const eventDate = artist.upcomingEvent?.date || "Upcoming Tour";

    const bookingPayload = {
      experience: {
        id: artist.upcomingEvent?.id,
        title: artist.upcomingEvent?.title || `${artist.name} Live in Concert`,
        name: artist.upcomingEvent?.title || `${artist.name} Live in Concert`,
        artistName: artist.name,
        image: artist.image,
        location: eventLocation,
        date: eventDate,
        time: eventTime,
        selectedTier: tierName,
        tierName,
        singleTicketPrice: currentTier.price,
        priceValue: currentTier.price,
        price: `₹${currentTier.price}`,
        ticketQuantity: ticketQty,
        totalPrice,
        calculatedPrice: `₹${totalPrice}`,
        category: "Live Concert",
      },
      guests: { adult: ticketQty, child: 0, infant: 0 },
      guestSummary: `${ticketQty} Ticket${ticketQty > 1 ? "s" : ""} (${tierName})`,
      priceDetails: {
        items: [
          {
            label: `${ticketQty} × ${tierName}`,
            amount: subtotal,
          },
        ],
        subtotal,
        taxesAndFees,
        total: finalTotal,
      },
      bookingDate: eventDate,
      bookingTime: eventTime,
    };

    try {
      sessionStorage.setItem("cityspace_current_booking", JSON.stringify(bookingPayload));
    } catch {
      // ignore storage error
    }

    navigate("/events/booking", {
      state: {
        event: {
          id: artist.upcomingEvent?.id,
          title: artist.upcomingEvent?.title || `${artist.name} Live in Concert`,
          location: eventLocation,
          date: eventDate,
          time: eventTime,
          image: artist.image,
          price: artist.upcomingEvent?.price || `₹${currentTier.price}`,
          priceValue: currentTier.price,
          organizer: artist.name,
          category: "Live Concert",
        },
        ...bookingPayload,
      },
    });
  };
  const handleExpressCheckout = () => {
  if (!isUserLoggedIn()) {
    setAuthWarning("First sign in, then proceed with booking.");
    requireAuthForBooking(navigate, "Please sign in first to proceed with booking.");
    return;
  }

  setAuthWarning("");

  const subtotal = totalPrice;
  const taxesAndFees = Math.round(subtotal * 0.09);
  const finalTotal = subtotal + taxesAndFees;

  const tierName = currentTier.name || "General Admission";
  const eventTime = artist.upcomingEvent?.time || "7:00 PM";
  const eventLocation = artist.upcomingEvent?.venue || "Delhi NCR";
  const eventDate = artist.upcomingEvent?.date || "Upcoming Tour";

  const bookingPayload = {
    eventId: artist.upcomingEvent?.id || "",
    ticketTier: tierName,
    ticketQuantity: ticketQty,

    experience: {
      id: artist.upcomingEvent?.id,
      title: artist.upcomingEvent?.title || `${artist.name} Live in Concert`,
      name: artist.upcomingEvent?.title || `${artist.name} Live in Concert`,
      artistName: artist.name,
      image: artist.image,
      location: eventLocation,
      date: eventDate,
      time: eventTime,
      selectedTier: tierName,
      tierName,
      singleTicketPrice: currentTier.price,
      priceValue: currentTier.price,
      price: `₹${currentTier.price}`,
      ticketQuantity: ticketQty,
      totalPrice,
      calculatedPrice: `₹${totalPrice}`,
      category: "Live Concert",
    },

    guests: {
      adult: ticketQty,
      child: 0,
      infant: 0,
    },

    guestSummary: `${ticketQty} Ticket${ticketQty > 1 ? "s" : ""} (${tierName})`,

    priceDetails: {
      items: [
        {
          label: `${ticketQty} × ${tierName}`,
          amount: subtotal,
        },
      ],
      subtotal,
      taxesAndFees,
      total: finalTotal,
    },

    bookingDate: eventDate,
    bookingTime: eventTime,
    location: eventLocation,
  };

  try {
    sessionStorage.setItem(
      "cityspace_current_booking",
      JSON.stringify(bookingPayload)
    );
  } catch {
    // ignore storage error
  }

  navigate("/payment", {
    state: {
      booking: bookingPayload,
    },
  });
};

  return (
    <div className="artist-page-root events-page-theme-dark">
      <main className="artist-page-container">
        {/* Breadcrumb */}
      <div className="artist-nav-bar">
        <button className="artist-back-btn" onClick={() => navigate(-1)} type="button">
          <HiOutlineArrowLeft aria-hidden="true" />
          <span>Back to Events</span>
        </button>
        <div className="artist-breadcrumbs">
          <Link to="/home">Home</Link>
          <span className="crumb-sep">/</span>
          <Link to="/events">Events</Link>
          <span className="crumb-sep">/</span>
          <span className="crumb-active">{artist.name}</span>
        </div>
      </div>

      {/* Main Content Layout */}
      <div className="artist-main-layout">
        {/* Left Column: Artist Details & Event Info */}
        <section className="artist-left-column">
          {/* Artist Hero Block */}
          <div className="artist-hero-card">
            <div className="artist-portrait-box">
              {artist.image ? (
                <img
                  src={artist.image}
                  alt={artist.name}
                  className="artist-portrait-img"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = eventsBannerImg;
                  }}
                />
              ) : (
                <span>{artist.name?.charAt(0) || "A"}</span>
              )}
            </div>

            <div className="artist-hero-details">
              <span className="artist-genre-pill">
                <HiOutlineMusicNote aria-hidden="true" />
                {artist.genre}
              </span>
              <h1 className="artist-name-title">{artist.name}</h1>
              <p className="artist-stats-meta">
                <span>{artist.followers}</span>
                <span className="meta-sep">•</span>
                <span className="artist-rating-star">
                  <HiOutlineStar aria-hidden="true" />
                  ★ {artist.rating} ({artist.ratingCount} Ratings)
                </span>
              </p>
              <p className="artist-bio-text">{artist.bio}</p>
            </div>
          </div>

          {/* Career Highlights */}
          <div className="artist-section-box">
            <h2 className="artist-section-heading">Key Highlights & Honors</h2>
            <div className="artist-highlights-grid">
              {artist.careerHighlights.map((item, idx) => (
                <div className="artist-highlight-item" key={idx}>
                  <HiOutlineCheckCircle aria-hidden="true" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Upcoming Event Details */}
          <div className="artist-section-box artist-event-spotlight">
            <div className="spotlight-header-tag">UPCOMING LIVE CONCERT & EVENT</div>
            <h2 className="spotlight-event-title">{artist.upcomingEvent.title}</h2>

            {/* Event Key Info Tiles */}
            <div className="artist-event-tiles">
              <div className="artist-event-tile">
                <HiOutlineCalendar aria-hidden="true" />
                <div>
                  <span className="tile-label">Date</span>
                  <strong className="tile-value">{artist.upcomingEvent.date}</strong>
                </div>
              </div>

              <div className="artist-event-tile">
                <HiOutlineClock aria-hidden="true" />
                <div>
                  <span className="tile-label">Show Timing</span>
                  <strong className="tile-value">{artist.upcomingEvent.time}</strong>
                </div>
              </div>

              <div className="artist-event-tile">
                <HiOutlineLocationMarker aria-hidden="true" />
                <div>
                  <span className="tile-label">Venue</span>
                  <strong className="tile-value">{artist.upcomingEvent.venue}</strong>
                </div>
              </div>

              <div className="artist-event-tile">
                <HiOutlineTag aria-hidden="true" />
                <div>
                  <span className="tile-label">Ticket Price</span>
                  <strong className="tile-value">{artist.upcomingEvent.price}</strong>
                </div>
              </div>
            </div>

            <div className="spotlight-notes">
              <p>
                <strong>Venue Guidelines:</strong> Gates open 90 minutes before showtime. Digital tickets will be scanned directly from your mobile screen. Reserved seating and VIP hospitality sections available.
              </p>
            </div>
          </div>

          {/* Customer Ratings & Reviews */}
          <div style={{ background: '#ffffff', borderRadius: '16px', padding: '24px', marginTop: '24px' }}>
            <ReviewsSection
              targetId={artist?.id ? `artist:${artist.id}` : id}
              targetName={artist?.name || "Artist"}
              categoryName="Events"
              onRatingUpdate={(newAvg, totalCount) => {
                setArtist((prev) => {
                  if (!prev) return prev;
                  return {
                    ...prev,
                    rating: String(newAvg),
                    ratingCount: String(totalCount),
                  };
                });
              }}
            />
          </div>
        </section>

        {/* Right Column: Sticky Booking Ticket Card */}
        <aside className="artist-right-column">
          <div className="artist-sticky-booking-card">
            <div className="booking-card-header">
              <span className="booking-card-label">Book Tickets For</span>
              <h3 className="booking-card-artist">{artist.name} Live</h3>
              <p className="booking-card-date">{artist.upcomingEvent.date}</p>
            </div>

            {/* Ticket Tier Selector */}
            <div className="booking-tier-group">
              <label className="booking-group-label">Select Ticket Tier</label>
              <div className="booking-tier-list">
                {artist.upcomingEvent.ticketTiers.map((tier, index) => (
                  <button
                    key={index}
                    type="button"
                    className={`booking-tier-btn${selectedTierIndex === index ? " is-active" : ""}`}
                    onClick={() => setSelectedTierIndex(index)}
                  >
                    <div className="tier-btn-info">
                      <span className="tier-btn-title">{tier.name}</span>
                      <span className="tier-btn-sub">Instant E-Ticket</span>
                    </div>
                    <span className="tier-btn-price">₹{tier.price}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Quantity Selector */}
            <div className="booking-qty-group">
              <span className="booking-group-label">Number of Passes</span>
              <div className="booking-qty-stepper">
                <button
                  type="button"
                  className="booking-step-btn"
                  onClick={() => setTicketQty((q) => Math.max(1, q - 1))}
                  disabled={ticketQty <= 1}
                >
                  −
                </button>
                <span className="booking-qty-number">{ticketQty}</span>
                <button
                  type="button"
                  className="booking-step-btn"
                  onClick={() => setTicketQty((q) => Math.min(10, q + 1))}
                >
                  +
                </button>
              </div>
            </div>

            {/* Pricing Summary */}
            <div className="booking-summary-box">
              <div className="summary-line">
                <span>{currentTier.name} × {ticketQty}</span>
                <span>₹{totalPrice}</span>
              </div>
              <div className="summary-line">
                <span>Convenience Fee</span>
                <span className="fee-waived">FREE</span>
              </div>
              <div className="summary-hr" />
              <div className="summary-line total-line">
                <strong>Total Amount</strong>
                <strong>₹{totalPrice}</strong>
              </div>
            </div>

            {/* Book Now Button */}
            {authWarning && (
              <div
                style={{
                  padding: "10px 14px",
                  borderRadius: "10px",
                  background: "rgba(239, 68, 68, 0.12)",
                  border: "1px solid rgba(239, 68, 68, 0.35)",
                  color: "#b91c1c",
                  fontSize: "13px",
                  fontWeight: 700,
                  textAlign: "center",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                  marginBottom: "12px",
                }}
              >
                <span>⚠️</span>
                <span>{authWarning}</span>
              </div>
            )}
            <button
              className="artist-book-submit-btn"
              type="button"
              onClick={handleBookTickets}
            >
              <HiOutlineTicket aria-hidden="true" />
              <span>Book Ticket • ₹{totalPrice}</span>
            </button>
            <button
              type="button"
              onClick={handleExpressCheckout}
              style={{
              width: "100%",
              padding: "12px 18px",
              borderRadius: "14px",
              border: "1.5px solid rgba(229, 169, 53, 0.45)",
              background: "rgba(255, 200, 87, 0.14)",
              color: "#b45309",
              fontFamily: "var(--cs-font-heading, 'Plus Jakarta Sans', sans-serif)",
              fontWeight: 700,
              fontSize: "14px",
              cursor: "pointer",
              transition: "all 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
              backdropFilter: "blur(8px)",
            }}
          >
            Express Checkout
          </button>
            {/* Buyer Trust */}
            <div className="booking-trust-block">
              <div className="trust-row">
                <HiOutlineShieldCheck aria-hidden="true" />
                <span>100% Genuine Tickets & Verified Organizer</span>
              </div>
              <div className="trust-row">
                <HiOutlineCheckCircle aria-hidden="true" />
                <span>Instant Confirmation & QR Access</span>
              </div>
            </div>
          </div>
        </aside>
      </div>
      </main>
    </div>
  );
};

export default ArtistDetail;
