
import React, { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { fetchVenueById } from "../../api/playApi";
import { isUserLoggedIn, requireAuthForBooking } from "../../utils/authCheck";
import playBannerImg from "../../Assets/play banner.jpg";
import "./PlayVenueDetail.css";

// Fallback images pool per sport
const SPORT_FALLBACK_IMAGES = {
  default: [playBannerImg],
};

// Generate 14 upcoming dates for slot booking
const getUpcomingDates = () => {
  const dates = [];
  const today = new Date();
  for (let i = 0; i < 14; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    dates.push({
      dateObj: d,
      dayName: d.toLocaleDateString("en-US", { weekday: "short" }),
      dateNum: String(d.getDate()).padStart(2, "0"),
      monthShort: d.toLocaleDateString("en-US", { month: "short" }).toUpperCase(),
      monthName: d.toLocaleDateString("en-US", { month: "short" }),
      formatted: d.toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
    });
  }
  return dates;
};

// Format start hour (with half-hour offset e.g. 7.5 = 7:30 AM) and duration into a clean range e.g. "07:30 AM - 08:30 AM"
const formatSlotRange = (startHourFloat, durationHours = 1) => {
  if (startHourFloat === null || startHourFloat === undefined) return "";
  const to12Hr = (hFloat) => {
    const totalMinutes = Math.round(hFloat * 60);
    const h24 = Math.floor(totalMinutes / 60) % 24;
    const m = totalMinutes % 60;
    const period = h24 >= 12 ? "PM" : "AM";
    let hour12 = h24 % 12;
    if (hour12 === 0) hour12 = 12;
    const hh = String(hour12).padStart(2, "0");
    const mm = String(m).padStart(2, "0");
    return `${hh}:${mm} ${period}`;
  };

  const endHourFloat = startHourFloat + durationHours;
  return `${to12Hr(startHourFloat)} - ${to12Hr(endHourFloat)}`;
};

// 1-Hour to 1-Hour Slots with half-hour offset (e.g. 7.30 - 8.30)
const MORNING_START_HOURS = [6.5, 7.5, 8.5, 9.5, 10.5];
const AFTERNOON_START_HOURS = [12.5, 13.5, 14.5, 15.5, 16.5];
const EVENING_START_HOURS = [17.5, 18.5, 19.5, 20.5, 21.5, 22.5];

export default function PlayVenueDetail() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const stateVenue = location.state?.venue;
  const [venue, setVenue] = useState(stateVenue || null);
  const [loading, setLoading] = useState(!stateVenue);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [showMapPreview, setShowMapPreview] = useState(false);
  const [aboutExpanded, setAboutExpanded] = useState(false);
  const [expandedPolicy, setExpandedPolicy] = useState(null); // 'cancellation' | 'reschedule' | 'faq' | null
  const [activePolicyModal, setActivePolicyModal] = useState(null); // 'cancellation' | 'reschedule' | 'faq' | null
  const [isSaved, setIsSaved] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [reviewExpanded, setReviewExpanded] = useState(false);
  const [showAllReviews, setShowAllReviews] = useState(false);

  // Reviews state (retrieved from backend database)
  const [reviewsList, setReviewsList] = useState([]);
  const [isReviewsModalOpen, setIsReviewsModalOpen] = useState(false);
  const [filterRating, setFilterRating] = useState("all");
  const [activeNavSection, setActiveNavSection] = useState("photos");
  const [newAuthor, setNewAuthor] = useState("");
  const [newRating, setNewRating] = useState(5);
  const [newComment, setNewComment] = useState("");
  const [reviewSubmittedMsg, setReviewSubmittedMsg] = useState("");

  // Duration & Slot booking state
  const upcomingDates = getUpcomingDates();
  const [selectedDate, setSelectedDate] = useState(upcomingDates[0]);
  const [durationHours, setDurationHours] = useState(1);
  const [selectedStartHour, setSelectedStartHour] = useState(null); // No default slot chosen; user selects manually
  const [activeSlotPeriod, setActiveSlotPeriod] = useState("all"); // "all" | "evening" | "morning" | "afternoon"

  // Calculate active formatted slot
  const selectedSlot = selectedStartHour !== null ? formatSlotRange(selectedStartHour, durationHours) : "";

  // Price calculations based on duration
  const basePriceNum = venue?.priceNum || 800;
  const totalPrice = basePriceNum * durationHours;

  // Fetch venue from CitySpace backend if not provided in state
  useEffect(() => {
    if (stateVenue) return;

    const fetchVenue = async () => {
      try {
        setLoading(true);
        const liveVenue = await fetchVenueById(id);
        if (liveVenue && liveVenue.id) {
          setVenue(liveVenue);
        }
      } catch (err) {
        console.error("CitySpace backend fetchVenueById error:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchVenue();
  }, [id, stateVenue]);

  // Backspace key navigation back to venues
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (
        e.key === "Backspace" &&
        !["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName)
      ) {
        e.preventDefault();
        navigate("/play/venues");
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [navigate]);

  if (loading) {
    return (
      <div className="venue-detail-loading">
        <div className="venue-detail-spinner" />
        <p>Loading venue details...</p>
      </div>
    );
  }

  if (!venue) {
    return (
      <div className="venue-detail-notfound">
        <h2>Venue not found</h2>
        <p>We could not find the requested sports arena.</p>
        <button
          type="button"
          className="venue-detail-back-btn"
          onClick={() => navigate("/play/venues")}
        >
          ← Back to All Venues
        </button>
      </div>
    );
  }

  // Build images array
  const sportKey = venue.sport || "default";
  const defaultList = SPORT_FALLBACK_IMAGES[sportKey] || SPORT_FALLBACK_IMAGES.default;
  const images =
    Array.isArray(venue.images) && venue.images.length > 0
      ? venue.images
      : [venue.image, ...defaultList.filter((img) => img !== venue.image)].slice(0, 4);

  const displayTags =
    Array.isArray(venue.tags) && venue.tags.length > 0
      ? venue.tags
      : [venue.sportName || "Sports"];

  // Proceed to booking with selected date, duration and time
  const handleProceedBooking = () => {
    if (!selectedSlot || selectedStartHour === null) {
      setToastMessage("Please select an available time slot to proceed.");
      setTimeout(() => setToastMessage(""), 3500);
      return;
    }
    if (!isUserLoggedIn()) {
      setToastMessage("First sign in, then proceed with booking.");
      requireAuthForBooking(navigate, "Please sign in first to proceed with booking.");
      return;
    }
    const bookingTimeLabel = `${selectedSlot} (${durationHours} hr${durationHours > 1 ? "s" : ""})`;
    const bookingPayload = {
      experience: {
        id: venue.id,
        vendorId: venue.vendorId || venue.id,
        title: venue.title,
        name: venue.title,
        category: venue.sportName,
        price: totalPrice,
        priceNum: totalPrice,
        location: venue.location,
        image: venue.image,
        rating: venue.rating,
        duration: `${durationHours} hr${durationHours > 1 ? "s" : ""}`,
        date: selectedDate.formatted,
        time: bookingTimeLabel,
        isPlayVenue: true,
        isPlayGame: true,
        isGame: true,
        sport: venue.sport,
        sportName: venue.sportName,
        courts: venue.courts,
      },
      vendorId: venue.vendorId || venue.id,
      venueId: venue.id,
      bookingDate: selectedDate.formatted,
      bookingTime: bookingTimeLabel,
      durationHours,
      guests: { adult: 1, child: 0, infant: 0 },
      guestSummary: `${venue.courts || "1 Court"} • ${durationHours} hr${durationHours > 1 ? "s" : ""}`,
      priceDetails: {
        subtotal: totalPrice,
        taxesAndFees: 0,
        total: totalPrice,
      },
      isPlayGame: true,
    };
    try {
      sessionStorage.setItem("cityspace_current_booking", JSON.stringify(bookingPayload));
    } catch {
      // ignore storage quota errors
    }
    navigate("/play/booking", {
      state: {
        booking: bookingPayload,
        ...bookingPayload,
      },
    });
  };

  // Reviews Statistics & Handlers
  const totalReviewsCount = reviewsList.length;
  const excellentCount = reviewsList.filter((r) => r.rating === 5).length;
  const veryGoodCount = reviewsList.filter((r) => r.rating === 4).length;
  const averageCount = reviewsList.filter((r) => r.rating === 3).length;
  const poorCount = reviewsList.filter((r) => r.rating === 2).length;
  const terribleCount = reviewsList.filter((r) => r.rating === 1).length;
  const avgRating = totalReviewsCount > 0
    ? (reviewsList.reduce((acc, r) => acc + r.rating, 0) / totalReviewsCount).toFixed(1)
    : "3.8";

  const handleAddReview = (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    const newReview = {
      id: Date.now(),
      name: newAuthor.trim() || "Player_" + Math.floor(100 + Math.random() * 900),
      rating: Number(newRating),
      date: "Just now",
      comment: newComment.trim(),
    };

    setReviewsList((prev) => [newReview, ...prev]);
    setNewComment("");
    setNewAuthor("");
    setNewRating(5);
    setReviewSubmittedMsg("Thank you! Your comment and rating have been posted.");
    setTimeout(() => setReviewSubmittedMsg(""), 4500);
  };

  const filteredReviews = filterRating === "all"
    ? reviewsList
    : reviewsList.filter((r) => r.rating === Number(filterRating));

  return (
    <div className="venue-detail-page">
      {/* Top Header Row with Back Button */}
      <div className="venue-detail-topbar">
        <button
          type="button"
          className="venue-detail-back-btn"
          onClick={() => navigate("/play/venues")}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="15 18 9 12 15 6" />
          </svg>
          <span>Back to Venues</span>
        </button>

        {/* Subnav links */}
        <div className="venue-subnav-links">
          <button
            type="button"
            className="venue-subnav-btn"
            onClick={() => {
              const el = document.querySelector(".venue-gallery-wrapper");
              if (el) el.scrollIntoView({ behavior: "smooth" });
            }}
          >
            Photos
          </button>
          <button
            type="button"
            className="venue-subnav-btn"
            onClick={() => {
              const el = document.getElementById("venue-address-section");
              if (el) el.scrollIntoView({ behavior: "smooth" });
            }}
          >
            Location
          </button>
          <button
            type="button"
            className="venue-subnav-btn"
            onClick={() => {
              const el = document.getElementById("venue-amenities-section");
              if (el) el.scrollIntoView({ behavior: "smooth" });
            }}
          >
            Amenities
          </button>
          <button
            type="button"
            className="venue-subnav-btn"
            onClick={() => {
              const el = document.getElementById("venue-about-section");
              if (el) el.scrollIntoView({ behavior: "smooth" });
            }}
          >
            About
          </button>
          <button
            type="button"
            className="venue-subnav-btn"
            onClick={() => {
              const el = document.getElementById("venue-more-section");
              if (el) el.scrollIntoView({ behavior: "smooth" });
            }}
          >
            Policies
          </button>
          <button
            type="button"
            className="venue-subnav-btn"
            onClick={() => {
              const el = document.getElementById("venue-reviews-section");
              if (el) el.scrollIntoView({ behavior: "smooth" });
            }}
          >
            Reviews
          </button>
        </div>
      </div>

      {toastMessage && (
        <div className="venue-toast-banner">
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Venue Hero Header (Title, Rating, Sport Badges) Spanning Top */}
      <div className="venue-hero-header venue-hero-header-top">
        <div className="venue-hero-title-row">
          <h1 className="venue-hero-title">{venue.title}</h1>
          {venue.rating && (
            <div className="venue-hero-rating-badge">
              ★ {venue.rating} ({venue.reviews || 110} reviews)
            </div>
          )}
        </div>

        {/* Tags Row */}
        <div className="venue-hero-tags">
          {displayTags.map((tag, idx) => (
            <span key={idx} className="venue-tag-badge">
              {tag}
            </span>
          ))}
          {venue.courts && (
            <span className="venue-court-badge">
              🏟️ {venue.courts}
            </span>
          )}
        </div>
      </div>

      {/* Main Container */}
      <div className="venue-detail-container">
        {/* Left Column: Gallery */}
        <div className="venue-detail-left">
          {/* Image Gallery */}
          <div className="venue-gallery-wrapper">
            <div className="venue-gallery-label-row">
              <span className="venue-gallery-label">GALLERY</span>
            </div>

            <div className="venue-main-image-box">
              <img
                src={images[activeImageIndex] || venue.image || playBannerImg}
                alt={`${venue.title} view ${activeImageIndex + 1}`}
                className="venue-main-image"
                onError={(e) => {
                  e.target.src = playBannerImg;
                }}
              />
              <span className="venue-image-counter">
                📷 {activeImageIndex + 1} / {images.length}
              </span>
            </div>

            {/* Thumbnail Row */}
            <div className="venue-thumbs-row">
              {images.map((imgUrl, idx) => {
                const isLastWithMore = idx === 3;
                return (
                  <button
                    key={idx}
                    type="button"
                    className={`venue-thumb-btn ${idx === activeImageIndex ? "active" : ""}`}
                    onClick={() => setActiveImageIndex(idx)}
                  >
                    <img
                      src={imgUrl || playBannerImg}
                      alt={`Thumbnail ${idx + 1}`}
                      className="venue-thumb-img"
                      onError={(e) => {
                        e.target.src = playBannerImg;
                      }}
                    />
                    {isLastWithMore && (
                      <div className="venue-thumb-more-overlay">
                        <span className="venue-thumb-more-plus">+1</span>
                        <span className="venue-thumb-more-text">more</span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dark Venue Info Card (Matching Image 1 with Image 2 About section below) */}
          <div className="venue-dark-info-card">
            {/* 1. Address Section */}
            <div className="venue-dark-section">
              <h2 className="venue-dark-heading">Address</h2>
              <p className="venue-dark-address-text">
                {venue.address || "New no.41&43, Old No.19&20, Halls Rd, Agasthiya Nagar, Kilpauk"}
              </p>
              <div className="venue-dark-address-actions">
                <a
                  className="venue-dark-btn-directions"
                  href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
                    venue.address || `${venue.title || ""}, Halls Rd, Kilpauk, Chennai`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Get Directions
                </a>
                <a
                  className="venue-dark-btn-phone"
                  href={`tel:${venue.phone || "+919876543210"}`}
                  title="Call Venue"
                  aria-label="Call Venue"
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <path d="M6.62 10.79a15.053 15.053 0 006.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z" />
                  </svg>
                </a>
              </div>
            </div>

            {/* 2. Venue info Section */}
            <div className="venue-dark-section">
              <h2 className="venue-dark-heading">Venue info</h2>
              <div className="venue-dark-subpill-row">
                <span className="venue-dark-subpill">
                  <span className="venue-dark-subpill-bold">Pitch</span>
                  <span className="venue-dark-subpill-dot">•</span>
                  <span>{venue.courts || "1 Nets"}</span>
                </span>
              </div>

              <div className="venue-dark-features-grid">
                {/* Equipment Provided */}
                <div className="venue-dark-feature-item">
                  <div className="venue-dark-feature-icon equipment-icon">
                    <svg width="28" height="28" viewBox="0 0 36 36" fill="none">
                      {/* Crossed cricket bats & ball */}
                      <rect x="7" y="5" width="4.5" height="18" rx="2" transform="rotate(-30 7 5)" fill="#ca8a04" stroke="#854d0e" strokeWidth="1" />
                      <rect x="25" y="3" width="4.5" height="18" rx="2" transform="rotate(30 25 3)" fill="#eab308" stroke="#854d0e" strokeWidth="1" />
                      <line x1="8" y1="21" x2="5" y2="28" stroke="#fef08a" strokeWidth="3" strokeLinecap="round" />
                      <line x1="28" y1="21" x2="31" y2="28" stroke="#fef08a" strokeWidth="3" strokeLinecap="round" />
                      <circle cx="18" cy="18" r="5" fill="#dc2626" stroke="#991b1b" strokeWidth="1" />
                      <path d="M15 17 Q18 19 21 17" stroke="#ffffff" strokeWidth="0.8" fill="none" strokeDasharray="1,1" />
                    </svg>
                  </div>
                  <span className="venue-dark-feature-text">Equipment Provided</span>
                </div>

                {/* Artificial Turf */}
                <div className="venue-dark-feature-item">
                  <div className="venue-dark-feature-icon turf-icon">
                    <svg width="28" height="28" viewBox="0 0 36 36" fill="none">
                      <rect x="4" y="4" width="28" height="28" rx="4" fill="#b45309" />
                      <rect x="4" y="9" width="28" height="5" fill="#ffc857" />
                      <rect x="4" y="19" width="28" height="5" fill="#ffc857" />
                      <rect x="4" y="29" width="28" height="3" fill="#ffc857" />
                      <rect x="8" y="7" width="20" height="22" rx="2" stroke="#ffffff" strokeWidth="1.2" strokeOpacity="0.85" fill="none" />
                      <line x1="8" y1="18" x2="28" y2="18" stroke="#ffffff" strokeWidth="1.2" strokeOpacity="0.85" />
                      <circle cx="18" cy="18" r="3.5" stroke="#ffffff" strokeWidth="1.2" strokeOpacity="0.85" fill="none" />
                    </svg>
                  </div>
                  <span className="venue-dark-feature-text">Artificial Turf</span>
                </div>
              </div>
            </div>

            {/* 3. Amenities Section */}
            <div className="venue-dark-section">
              <h2 className="venue-dark-heading">Amenities</h2>
              <div className="venue-dark-amenities-grid">
                {/* UPI Accepted */}
                <div className="venue-dark-amenity-item">
                  <div className="venue-dark-amenity-icon upi-badge">
                    <span>UPI</span>
                  </div>
                  <span className="venue-dark-amenity-label">UPI Accepted</span>
                </div>

                {/* Toilets */}
                <div className="venue-dark-amenity-item">
                  <div className="venue-dark-amenity-icon blue-icon">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#b45309" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M7 3h10v6a5 5 0 01-5 5H12a5 5 0 01-5-5V3z" />
                      <path d="M10 14v4a2 2 0 002 2h0a2 2 0 002-2v-4" />
                      <path d="M8 20h8" />
                    </svg>
                  </div>
                  <span className="venue-dark-amenity-label">Toilets</span>
                </div>

                {/* Changing Rooms */}
                <div className="venue-dark-amenity-item">
                  <div className="venue-dark-amenity-icon blue-icon">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#b45309" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 4a2 2 0 012 2c0 1.2-.8 2-2 2.5L2.5 15.5A2 2 0 004 19h16a2 2 0 001.5-3.5L12 8.5" />
                    </svg>
                  </div>
                  <span className="venue-dark-amenity-label">Changing Rooms</span>
                </div>

                {/* Free Parking */}
                <div className="venue-dark-amenity-item">
                  <div className="venue-dark-amenity-icon blue-icon">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#b45309" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 17h14v-5l-2-4H7l-2 4v5z" />
                      <circle cx="7.5" cy="17.5" r="1.5" fill="#b45309" />
                      <circle cx="16.5" cy="17.5" r="1.5" fill="#b45309" />
                    </svg>
                  </div>
                  <span className="venue-dark-amenity-label">Free Parking</span>
                </div>

                {/* Showers */}
                <div className="venue-dark-amenity-item">
                  <div className="venue-dark-amenity-icon blue-icon">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#b45309" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M4 4h7a4 4 0 014 4v2" />
                      <path d="M11 10h8l-1 3H12l-1-3z" />
                      <line x1="13" y1="17" x2="13" y2="17.01" />
                      <line x1="15" y1="16" x2="15" y2="16.01" />
                      <line x1="17" y1="17" x2="17" y2="17.01" />
                    </svg>
                  </div>
                  <span className="venue-dark-amenity-label">Showers</span>
                </div>
              </div>
            </div>

            {/* 4. About Section (Image 2) */}
            <div className="venue-dark-section venue-dark-about-section" id="venue-about-section">
              <h2 className="venue-dark-heading">About</h2>
              <p className="venue-dark-about-text">
                {aboutExpanded
                  ? "Welcome to our sports facility, a space designed to bring players together and create an enjoyable, high-quality sporting experience. We provide a well-maintained environment suitable for casual play and friendly matches. Whether you're visiting to stay active, improve your skills, or simply have a good time with friends, our facility is designed to meet your sporting needs. Clean spaces, top-notch equipment, and a welcoming community await you every time you play."
                  : "Welcome to our sports facility, a space designed to bring players together and create an enjoyable, high-quality sporting experience. We provide a well-maintained environment suitable for casual play and friendly matches. Whether you're visiting to stay active, improve your skills, or simply have a good time with friends, our facility is..."}
              </p>
              <button
                type="button"
                className="venue-dark-read-more-btn"
                onClick={() => setAboutExpanded((prev) => !prev)}
              >
                {aboutExpanded ? "Read less ˄" : "Read more ˅"}
              </button>
            </div>

            {/* 5. MORE Section (Image 1: Added down below About section) */}
            <div className="venue-dark-section venue-dark-more-section" id="venue-more-section">
              <h3 className="venue-more-heading">MORE</h3>
              <div className="venue-more-card">
                {/* 1. Cancellation policy */}
                <div className="venue-more-item-wrapper">
                  <div
                    className={`venue-more-item-row ${expandedPolicy === "cancellation" ? "active" : ""}`}
                    onClick={() =>
                      setExpandedPolicy((prev) => (prev === "cancellation" ? null : "cancellation"))
                    }
                    role="button"
                    tabIndex={0}
                    aria-expanded={expandedPolicy === "cancellation"}
                  >
                    <div className="venue-more-item-icon">
                      {/* Rupee icon inside circle outline */}
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="9" />
                        <path d="M8.5 7.5h7" />
                        <path d="M8.5 10.5h6" />
                        <path d="M8.5 10.5c1.8 0 3.2.9 3.2 2.2 0 1.4-1.4 2.3-3.2 2.3" />
                        <path d="M12 15l-3.5 4" />
                      </svg>
                    </div>

                    <div className="venue-more-item-content">
                      <span className="venue-more-item-title">Cancellation policy</span>
                    </div>

                    <div className={`venue-more-item-chevron ${expandedPolicy === "cancellation" ? "rotated" : ""}`}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="9 18 15 12 9 6" />
                      </svg>
                    </div>
                  </div>

                  {expandedPolicy === "cancellation" && (
                    <div className="venue-more-expanded-body">
                      <div className="venue-policy-timeline">
                        <div className="venue-policy-rule">
                          <span className="policy-badge green">100% Refund</span>
                          <span className="policy-desc">Cancelled up to 4 hours before the slot start time.</span>
                        </div>
                        <div className="venue-policy-rule">
                          <span className="policy-badge yellow">50% Refund</span>
                          <span className="policy-desc">Cancelled between 2 to 4 hours before the slot start time.</span>
                        </div>
                        <div className="venue-policy-rule">
                          <span className="policy-badge red">No Refund</span>
                          <span className="policy-desc">Cancelled less than 2 hours before the slot start time.</span>
                        </div>
                      </div>
                      <p className="venue-policy-note">
                        Refunds are processed back to your original payment method in 3–5 working days or instantly to CitySpace wallet.
                      </p>
                      <button
                        type="button"
                        className="venue-policy-view-details-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActivePolicyModal("cancellation");
                        }}
                      >
                        View Full Cancellation Terms ↗
                      </button>
                    </div>
                  )}
                </div>

                {/* 2. Reschedule policy */}
                <div className="venue-more-item-wrapper">
                  <div
                    className={`venue-more-item-row ${expandedPolicy === "reschedule" ? "active" : ""}`}
                    onClick={() =>
                      setExpandedPolicy((prev) => (prev === "reschedule" ? null : "reschedule"))
                    }
                    role="button"
                    tabIndex={0}
                    aria-expanded={expandedPolicy === "reschedule"}
                  >
                    <div className="venue-more-item-icon">
                      {/* Calendar outline icon */}
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="3" y="4" width="18" height="18" rx="3" ry="3" />
                        <line x1="16" y1="2" x2="16" y2="6" />
                        <line x1="8" y1="2" x2="8" y2="6" />
                        <line x1="3" y1="10" x2="21" y2="10" />
                        <circle cx="8" cy="15" r="1" fill="currentColor" />
                        <circle cx="12" cy="15" r="1" fill="currentColor" />
                        <circle cx="16" cy="15" r="1" fill="currentColor" />
                      </svg>
                    </div>

                    <div className="venue-more-item-content">
                      <span className="venue-more-item-title">Reschedule policy</span>
                      <span className="venue-more-item-subtitle">
                        You can reschedule your booking up to 2 hours before the slot start time.
                      </span>
                    </div>

                    <div className={`venue-more-item-chevron ${expandedPolicy === "reschedule" ? "rotated" : ""}`}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="9 18 15 12 9 6" />
                      </svg>
                    </div>
                  </div>

                  {expandedPolicy === "reschedule" && (
                    <div className="venue-more-expanded-body">
                      <div className="venue-policy-timeline">
                        <div className="venue-policy-rule">
                          <span className="policy-badge blue">Free Reschedule</span>
                          <span className="policy-desc">Allowed up to 2 hours before the booked slot time.</span>
                        </div>
                        <div className="venue-policy-rule">
                          <span className="policy-badge purple">1 Time Modification</span>
                          <span className="policy-desc">Can be rescheduled once per booking with no penalty fees.</span>
                        </div>
                        <div className="venue-policy-rule">
                          <span className="policy-badge cyan">Any Available Date</span>
                          <span className="policy-desc">Pick any open slot within the next 30 calendar days.</span>
                        </div>
                      </div>
                      <p className="venue-policy-note">
                        Price adjustment: If new slot has higher pricing, pay the difference; if lower, difference is credited.
                      </p>
                      <button
                        type="button"
                        className="venue-policy-view-details-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActivePolicyModal("reschedule");
                        }}
                      >
                        View Full Reschedule Terms ↗
                      </button>
                    </div>
                  )}
                </div>

                {/* 3. Frequently asked questions */}
                <div className="venue-more-item-wrapper">
                  <div
                    className={`venue-more-item-row ${expandedPolicy === "faq" ? "active" : ""}`}
                    onClick={() =>
                      setExpandedPolicy((prev) => (prev === "faq" ? null : "faq"))
                    }
                    role="button"
                    tabIndex={0}
                    aria-expanded={expandedPolicy === "faq"}
                  >
                    <div className="venue-more-item-icon">
                      {/* Question mark circle icon */}
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="9" />
                        <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
                        <line x1="12" y1="17" x2="12.01" y2="17" strokeWidth="2.5" />
                      </svg>
                    </div>

                    <div className="venue-more-item-content">
                      <span className="venue-more-item-title">Frequently asked questions</span>
                    </div>

                    <div className={`venue-more-item-chevron ${expandedPolicy === "faq" ? "rotated" : ""}`}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="9 18 15 12 9 6" />
                      </svg>
                    </div>
                  </div>

                  {expandedPolicy === "faq" && (
                    <div className="venue-more-expanded-body">
                      <div className="venue-faqs-list">
                        <div className="venue-faq-item">
                          <h4 className="venue-faq-q">Q: What sports equipment is available at the venue?</h4>
                          <p className="venue-faq-a">Bats, balls, and basic equipment are provided free of charge. You may also bring your personal gear.</p>
                        </div>
                        <div className="venue-faq-item">
                          <h4 className="venue-faq-q">Q: What footwear is allowed on the turf?</h4>
                          <p className="venue-faq-a">Rubber turf studs or standard running sneakers are permitted. Metal studs and formal shoes are prohibited.</p>
                        </div>
                        <div className="venue-faq-item">
                          <h4 className="venue-faq-q">Q: Is parking and drinking water available?</h4>
                          <p className="venue-faq-a">Yes, free parking for 2-wheelers and 4-wheelers as well as filtered drinking water are available.</p>
                        </div>
                        <div className="venue-faq-item">
                          <h4 className="venue-faq-q">Q: What happens if it rains during outdoor play?</h4>
                          <p className="venue-faq-a">If heavy rain renders the arena unplayable, you get an automatic free reschedule or 100% refund.</p>
                        </div>
                        <div className="venue-faq-item">
                          <h4 className="venue-faq-q">Q: Can we extend our slot duration?</h4>
                          <p className="venue-faq-a">Yes, subject to subsequent slot availability, you can extend your slot directly with venue staff or in-app.</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="venue-policy-view-details-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActivePolicyModal("faq");
                        }}
                      >
                        Open All FAQs Modal ↗
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* 6. Reviews Section */}
            <div className="venue-dark-section venue-dark-reviews-section" id="venue-reviews-section">
              <div className="venue-reviews-section-top">
                <div>
                  <h2 className="venue-dark-heading">Reviews</h2>
                  <div className="venue-reviews-rating-header">
                    <span className="venue-reviews-score-bold">
                      {avgRating} ★
                    </span>
                    <span className="venue-reviews-dot">·</span>
                    <span className="venue-reviews-count-text">
                      {totalReviewsCount} ratings
                    </span>
                  </div>
                  <p className="venue-reviews-subtext">
                    Ratings can only be made by players who have played at this venue.
                  </p>
                </div>
                <button
                  type="button"
                  className="venue-open-reviews-page-btn"
                  onClick={() => navigate(`/play/venue/${id}/reviews`, { state: { venue, reviews: reviewsList } })}
                >
                  Open Full Reviews Page ↗
                </button>
              </div>

              {/* Rating Breakdown Card matching Image 1 format */}
              <div className="venue-rating-breakdown-card">
                <div className="rating-breakdown-row">
                  <span className="rating-breakdown-label">Excellent</span>
                  <div className="rating-breakdown-track">
                    <div
                      className="rating-breakdown-bar"
                      style={{ width: `${totalReviewsCount > 0 ? (excellentCount / totalReviewsCount) * 100 : 0}%` }}
                    />
                  </div>
                  <span className="rating-breakdown-count">{excellentCount}</span>
                </div>
                <div className="rating-breakdown-row">
                  <span className="rating-breakdown-label">Very Good</span>
                  <div className="rating-breakdown-track">
                    <div
                      className="rating-breakdown-bar"
                      style={{ width: `${totalReviewsCount > 0 ? (veryGoodCount / totalReviewsCount) * 100 : 0}%` }}
                    />
                  </div>
                  <span className="rating-breakdown-count">{veryGoodCount}</span>
                </div>
                <div className="rating-breakdown-row">
                  <span className="rating-breakdown-label">Average</span>
                  <div className="rating-breakdown-track">
                    <div
                      className="rating-breakdown-bar"
                      style={{ width: `${totalReviewsCount > 0 ? (averageCount / totalReviewsCount) * 100 : 0}%` }}
                    />
                  </div>
                  <span className="rating-breakdown-count">{averageCount}</span>
                </div>
                <div className="rating-breakdown-row">
                  <span className="rating-breakdown-label">Poor</span>
                  <div className="rating-breakdown-track">
                    <div
                      className="rating-breakdown-bar"
                      style={{ width: `${totalReviewsCount > 0 ? (poorCount / totalReviewsCount) * 100 : 0}%` }}
                    />
                  </div>
                  <span className="rating-breakdown-count">{poorCount}</span>
                </div>
                <div className="rating-breakdown-row">
                  <span className="rating-breakdown-label">Terrible</span>
                  <div className="rating-breakdown-track">
                    <div
                      className="rating-breakdown-bar"
                      style={{ width: `${totalReviewsCount > 0 ? (terribleCount / totalReviewsCount) * 100 : 0}%` }}
                    />
                  </div>
                  <span className="rating-breakdown-count">{terribleCount}</span>
                </div>
              </div>

              {/* Preview Reviews List (Top 2 only matching screenshot) */}
              <div className="venue-reviews-cards-grid">
                {reviewsList.slice(0, 2).map((rev) => {
                  const badgeColor =
                    rev.rating >= 4 ? "green" : rev.rating === 3 ? "blue" : "red";

                  return (
                    <div key={rev.id} className="venue-user-review-card">
                      <div className="venue-review-avatar">
                        <svg viewBox="0 0 24 24" fill="currentColor">
                          <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                        </svg>
                      </div>
                      <div className="venue-review-body">
                        <div className="venue-review-header-line">
                          <span className="venue-review-author">{rev.name}</span>
                          <span className="venue-review-dot">·</span>
                          <span className={`venue-badge-pill ${badgeColor}`}>
                            {rev.rating} ★
                          </span>
                        </div>
                        <div className="venue-review-date-str">{rev.date}</div>
                        {rev.comment && (
                          <p className="venue-review-comment">{rev.comment}</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Action button: Opens dedicated Reviews page with all comments */}
              <div className="venue-reviews-footer-action">
                <button
                  type="button"
                  className="venue-see-all-reviews-btn"
                  onClick={() => navigate(`/play/venue/${id}/reviews`, { state: { venue, reviews: reviewsList } })}
                >
                  See all {totalReviewsCount} reviews
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Booking Slot Card (Displayed directly at bottom / side of image) */}
        <div className="venue-detail-right">
          <div className="venue-booking-slot-card">
            <div className="slot-card-header">
              <span className="slot-badge">⚡ INSTANT BOOKING</span>
              <div className="slot-price-row">
                <span className="slot-price-label">Starts at</span>
                <span className="slot-price-val">{venue.price || "₹500 / hr"}</span>
              </div>
            </div>

            {/* 1. Date Selection Bar with Month Badges matching screenshot */}
            <div className="slot-picker-section">
              <div className="district-date-picker-bar">
                {upcomingDates.map((item, idx) => {
                  const isSelected = selectedDate.formatted === item.formatted;
                  const isFirstOfMonth = idx === 0 || item.monthShort !== upcomingDates[idx - 1]?.monthShort;

                  return (
                    <React.Fragment key={idx}>
                      {isFirstOfMonth && (
                        <div className="district-month-pill">
                          <span>{item.monthShort}</span>
                        </div>
                      )}
                      <button
                        type="button"
                        className={`district-date-btn ${isSelected ? "selected" : ""}`}
                        onClick={() => setSelectedDate(item)}
                      >
                        <span className="district-date-day">{item.dayName}</span>
                        <span className="district-date-num">{item.dateNum}</span>
                      </button>
                    </React.Fragment>
                  );
                })}
              </div>
            </div>

            {/* 2. Duration Selector (matching screenshot) */}
            <div className="district-duration-row">
              <div className="district-duration-info">
                <h3 className="district-duration-title">Duration</h3>
                <p className="district-duration-sub">Duration of the slots</p>
              </div>

              <div className="district-duration-counter">
                <button
                  type="button"
                  className="duration-stepper-btn"
                  disabled={durationHours <= 1}
                  onClick={() => setDurationHours((prev) => Math.max(1, prev - 1))}
                  aria-label="Decrease duration"
                >
                  −
                </button>
                <span className="duration-count-label">
                  {durationHours} {durationHours > 1 ? "hrs" : "hr"}
                </span>
                <button
                  type="button"
                  className="duration-stepper-btn"
                  disabled={durationHours >= 5}
                  onClick={() => setDurationHours((prev) => Math.min(5, prev + 1))}
                  aria-label="Increase duration"
                >
                  +
                </button>
              </div>
            </div>

            {/* 3. Time Slots Available */}
            <div className="slot-picker-section">
              <div className="slot-picker-header">
                <div className="slot-picker-title-group">
                  <h3 className="slot-picker-title">Select Time Slot</h3>
                  <span className="slot-picker-date-tag">
                    📅 {selectedDate.dayName}, {selectedDate.dateNum} {selectedDate.monthName} • 1-Hour Slots
                  </span>
                </div>
                <div className="slot-current-selection-badge">
                  <span className="selection-label">Selected:</span>
                  <strong className="selection-val">{selectedSlot}</strong>
                </div>
              </div>

              {/* Slot Period Filter Tabs */}
              <div className="slot-period-tabs">
                <button
                  type="button"
                  className={`slot-period-tab ${activeSlotPeriod === "all" ? "active" : ""}`}
                  onClick={() => setActiveSlotPeriod("all")}
                >
                  <span>✨ All Slots</span>
                  <span className="slot-tab-count">16</span>
                </button>
                <button
                  type="button"
                  className={`slot-period-tab ${activeSlotPeriod === "evening" ? "active" : ""}`}
                  onClick={() => setActiveSlotPeriod("evening")}
                >
                  <span>🌆 Evening &amp; Night</span>
                  <span className="slot-tab-count popular-badge">🔥 6</span>
                </button>
                <button
                  type="button"
                  className={`slot-period-tab ${activeSlotPeriod === "morning" ? "active" : ""}`}
                  onClick={() => setActiveSlotPeriod("morning")}
                >
                  <span>🌅 Morning</span>
                  <span className="slot-tab-count">5</span>
                </button>
                <button
                  type="button"
                  className={`slot-period-tab ${activeSlotPeriod === "afternoon" ? "active" : ""}`}
                  onClick={() => setActiveSlotPeriod("afternoon")}
                >
                  <span>☀️ Afternoon</span>
                  <span className="slot-tab-count">5</span>
                </button>
              </div>

              {/* Evening / Prime Slots */}
              {(activeSlotPeriod === "all" || activeSlotPeriod === "evening") && (
                <div className="slot-category-group">
                  <div className="slot-category-header">
                    <span className="slot-category-label">🌆 Evening &amp; Night (Popular)</span>
                    <span className="slot-category-sublabel">Prime floodlight hours</span>
                  </div>
                  <div className="slot-chips-grid">
                    {EVENING_START_HOURS.map((startH, idx) => {
                      const slotText = formatSlotRange(startH, durationHours);
                      const isSelected = selectedStartHour === startH;
                      return (
                        <button
                          key={idx}
                          type="button"
                          className={`slot-chip-card ${isSelected ? "selected" : ""} popular`}
                          onClick={() => setSelectedStartHour(startH)}
                          aria-pressed={isSelected}
                        >
                          <div className="slot-chip-top">
                            <span className="slot-clock-icon">⏱️</span>
                            {isSelected ? (
                              <span className="slot-selected-badge">✓ Selected</span>
                            ) : (
                              <span className="slot-prime-pill">🔥 Prime</span>
                            )}
                          </div>
                          <div className="slot-chip-time">{slotText}</div>
                          <div className="slot-chip-footer">
                            <span className="slot-avail-indicator">
                              <span className="slot-avail-dot" />
                              <span>Available</span>
                            </span>
                            <span className="slot-duration-tag">{durationHours} hr</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Morning Slots */}
              {(activeSlotPeriod === "all" || activeSlotPeriod === "morning") && (
                <div className="slot-category-group">
                  <div className="slot-category-header">
                    <span className="slot-category-label">🌅 Morning</span>
                    <span className="slot-category-sublabel">Fresh energy sessions</span>
                  </div>
                  <div className="slot-chips-grid">
                    {MORNING_START_HOURS.map((startH, idx) => {
                      const slotText = formatSlotRange(startH, durationHours);
                      const isSelected = selectedStartHour === startH;
                      return (
                        <button
                          key={idx}
                          type="button"
                          className={`slot-chip-card ${isSelected ? "selected" : ""}`}
                          onClick={() => setSelectedStartHour(startH)}
                          aria-pressed={isSelected}
                        >
                          <div className="slot-chip-top">
                            <span className="slot-clock-icon">⏱️</span>
                            {isSelected ? (
                              <span className="slot-selected-badge">✓ Selected</span>
                            ) : (
                              <span className="slot-avail-pill">Open</span>
                            )}
                          </div>
                          <div className="slot-chip-time">{slotText}</div>
                          <div className="slot-chip-footer">
                            <span className="slot-avail-indicator">
                              <span className="slot-avail-dot" />
                              <span>Available</span>
                            </span>
                            <span className="slot-duration-tag">{durationHours} hr</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Afternoon Slots */}
              {(activeSlotPeriod === "all" || activeSlotPeriod === "afternoon") && (
                <div className="slot-category-group">
                  <div className="slot-category-header">
                    <span className="slot-category-label">☀️ Afternoon</span>
                    <span className="slot-category-sublabel">Standard arena hours</span>
                  </div>
                  <div className="slot-chips-grid">
                    {AFTERNOON_START_HOURS.map((startH, idx) => {
                      const slotText = formatSlotRange(startH, durationHours);
                      const isSelected = selectedStartHour === startH;
                      return (
                        <button
                          key={idx}
                          type="button"
                          className={`slot-chip-card ${isSelected ? "selected" : ""}`}
                          onClick={() => setSelectedStartHour(startH)}
                          aria-pressed={isSelected}
                        >
                          <div className="slot-chip-top">
                            <span className="slot-clock-icon">⏱️</span>
                            {isSelected ? (
                              <span className="slot-selected-badge">✓ Selected</span>
                            ) : (
                              <span className="slot-avail-pill">Open</span>
                            )}
                          </div>
                          <div className="slot-chip-time">{slotText}</div>
                          <div className="slot-chip-footer">
                            <span className="slot-avail-indicator">
                              <span className="slot-avail-dot" />
                              <span>Available</span>
                            </span>
                            <span className="slot-duration-tag">{durationHours} hr</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Action Button */}
            <div className="slot-summary-box">
              <button
                type="button"
                className="confirm-slot-btn"
                onClick={handleProceedBooking}
              >
                Book Slot (₹{totalPrice.toLocaleString("en-IN")}) →
              </button>
            </div>

            {/* Guarantees */}
            <div className="slot-perks-row">
              <span>✓ Instant Confirmation</span>
              <span>✓ Free Equipment Rental</span>
              <span>✓ 100% Verified Arena</span>
            </div>
          </div>
        </div>
      </div>

      {/* Dedicated Full Reviews Page / Modal */}
      {isReviewsModalOpen && (
        <div
          className="venue-reviews-modal-overlay"
          onClick={() => setIsReviewsModalOpen(false)}
        >
          <div
            className="venue-reviews-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="venue-reviews-modal-header">
              <div>
                <h2 className="venue-reviews-modal-title">
                  All Reviews &amp; Ratings
                </h2>
                <div className="venue-reviews-modal-subtitle">
                  {venue.title} · <span className="modal-rating-score">{avgRating} ★</span> ({totalReviewsCount} reviews)
                </div>
              </div>
              <button
                type="button"
                className="venue-reviews-modal-close-btn"
                onClick={() => setIsReviewsModalOpen(false)}
                aria-label="Close reviews modal"
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div className="venue-reviews-modal-body">
              {/* Filter Pills */}
              <div className="venue-reviews-filter-pills">
                <button
                  type="button"
                  className={`review-filter-pill ${filterRating === "all" ? "active" : ""}`}
                  onClick={() => setFilterRating("all")}
                >
                  All ({totalReviewsCount})
                </button>
                <button
                  type="button"
                  className={`review-filter-pill ${filterRating === "5" ? "active" : ""}`}
                  onClick={() => setFilterRating("5")}
                >
                  5 ★ ({excellentCount})
                </button>
                <button
                  type="button"
                  className={`review-filter-pill ${filterRating === "4" ? "active" : ""}`}
                  onClick={() => setFilterRating("4")}
                >
                  4 ★ ({veryGoodCount})
                </button>
                <button
                  type="button"
                  className={`review-filter-pill ${filterRating === "3" ? "active" : ""}`}
                  onClick={() => setFilterRating("3")}
                >
                  3 ★ ({averageCount})
                </button>
                <button
                  type="button"
                  className={`review-filter-pill ${filterRating === "2" ? "active" : ""}`}
                  onClick={() => setFilterRating("2")}
                >
                  2 ★ ({poorCount})
                </button>
                <button
                  type="button"
                  className={`review-filter-pill ${filterRating === "1" ? "active" : ""}`}
                  onClick={() => setFilterRating("1")}
                >
                  1 ★ ({terribleCount})
                </button>
              </div>

              {/* Filtered Reviews List */}
              <div className="venue-modal-reviews-list">
                {filteredReviews.length === 0 ? (
                  <div className="venue-no-reviews-msg">
                    No {filterRating} ★ reviews found. Be the first to leave one!
                  </div>
                ) : (
                  filteredReviews.map((rev) => {
                    const badgeColor =
                      rev.rating >= 4 ? "green" : rev.rating === 3 ? "blue" : "red";

                    return (
                      <div key={rev.id} className="venue-user-review-card in-modal">
                        <div className="venue-review-avatar">
                          <svg viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                          </svg>
                        </div>
                        <div className="venue-review-body">
                          <div className="venue-review-header-line">
                            <span className="venue-review-author">{rev.name}</span>
                            <span className="venue-review-dot">·</span>
                            <span className={`venue-badge-pill ${badgeColor}`}>
                              {rev.rating} ★
                            </span>
                          </div>
                          <div className="venue-review-date-str">{rev.date}</div>
                          {rev.comment && (
                            <p className="venue-review-comment">{rev.comment}</p>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Policy Details Modal Dialog */}
      {activePolicyModal && (
        <div
          className="venue-reviews-modal-overlay"
          onClick={() => setActivePolicyModal(null)}
        >
          <div
            className="venue-reviews-modal-card venue-policy-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="venue-reviews-modal-header">
              <div>
                <h2 className="venue-reviews-modal-title">
                  {activePolicyModal === "cancellation"
                    ? "Cancellation Policy"
                    : activePolicyModal === "reschedule"
                    ? "Reschedule Policy"
                    : "Frequently Asked Questions"}
                </h2>
                <div className="venue-reviews-modal-subtitle">
                  {venue.title} · Official Arena Policies
                </div>
              </div>
              <button
                type="button"
                className="venue-reviews-modal-close-btn"
                onClick={() => setActivePolicyModal(null)}
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            {/* Policy Modal Tabs */}
            <div className="venue-policy-modal-tabs">
              <button
                type="button"
                className={`policy-tab-btn ${activePolicyModal === "cancellation" ? "active" : ""}`}
                onClick={() => setActivePolicyModal("cancellation")}
              >
                ₹ Cancellation
              </button>
              <button
                type="button"
                className={`policy-tab-btn ${activePolicyModal === "reschedule" ? "active" : ""}`}
                onClick={() => setActivePolicyModal("reschedule")}
              >
                📅 Reschedule
              </button>
              <button
                type="button"
                className={`policy-tab-btn ${activePolicyModal === "faq" ? "active" : ""}`}
                onClick={() => setActivePolicyModal("faq")}
              >
                ❔ FAQs
              </button>
            </div>

            {/* Modal Body */}
            <div className="venue-policy-modal-body">
              {activePolicyModal === "cancellation" && (
                <div className="policy-modal-panel">
                  <h3 className="policy-modal-panel-title">Cancellation &amp; Refund Rules</h3>
                  <div className="policy-cards-stack">
                    <div className="policy-rule-card green-border">
                      <div className="policy-rule-badge green-badge">100% Refund</div>
                      <div className="policy-rule-content">
                        <strong>Before 4 Hours of Slot Start:</strong>
                        <p>Cancel at least 4 hours before your booking time to receive a full 100% refund without any cancellation fee.</p>
                      </div>
                    </div>

                    <div className="policy-rule-card yellow-border">
                      <div className="policy-rule-badge yellow-badge">50% Refund</div>
                      <div className="policy-rule-content">
                        <strong>Between 2 to 4 Hours of Slot:</strong>
                        <p>A 50% refund will be issued if cancelled between 2 and 4 hours before the booked start time.</p>
                      </div>
                    </div>

                    <div className="policy-rule-card red-border">
                      <div className="policy-rule-badge red-badge">Non-Refundable</div>
                      <div className="policy-rule-content">
                        <strong>Within 2 Hours of Slot:</strong>
                        <p>No refund is permitted for cancellations requested less than 2 hours prior to the slot or in case of a no-show.</p>
                      </div>
                    </div>
                  </div>

                  <div className="policy-extra-info">
                    <h4>Refund Crediting:</h4>
                    <p>• <strong>Wallet Refund:</strong> Instant credit to your CitySpace Wallet.</p>
                    <p>• <strong>Original Mode:</strong> Credited within 3–5 working days to your original UPI / Net Banking / Card.</p>
                    <p>• <strong>Bad Weather Guarantee:</strong> In case of heavy rain or unforeseen facility maintenance, a 100% refund or free slot swap is provided automatically.</p>
                  </div>
                </div>
              )}

              {activePolicyModal === "reschedule" && (
                <div className="policy-modal-panel">
                  <h3 className="policy-modal-panel-title">Rescheduling Guidelines</h3>
                  <div className="policy-cards-stack">
                    <div className="policy-rule-card blue-border">
                      <div className="policy-rule-badge blue-badge">Free Reschedule</div>
                      <div className="policy-rule-content">
                        <strong>Up to 2 Hours Before Start:</strong>
                        <p>You can reschedule your booking up to 2 hours before the slot start time directly from your booking summary.</p>
                      </div>
                    </div>

                    <div className="policy-rule-card purple-border">
                      <div className="policy-rule-badge purple-badge">1 Reschedule Allowed</div>
                      <div className="policy-rule-content">
                        <strong>Single Change Limit:</strong>
                        <p>Each reservation can be rescheduled one time at zero convenience fee.</p>
                      </div>
                    </div>

                    <div className="policy-rule-card cyan-border">
                      <div className="policy-rule-badge cyan-badge">30-Day Window</div>
                      <div className="policy-rule-content">
                        <strong>Pick Any Open Date / Time:</strong>
                        <p>Choose any alternative open slot available within the next 30 calendar days at this venue.</p>
                      </div>
                    </div>
                  </div>

                  <div className="policy-extra-info">
                    <h4>Slot Price Differences:</h4>
                    <p>• If the new slot has a <strong>higher tariff</strong> (e.g. prime evening slot or weekend), you only pay the incremental price difference.</p>
                    <p>• If the new slot is <strong>lower priced</strong>, the remaining balance will be credited to your CitySpace wallet.</p>
                  </div>
                </div>
              )}

              {activePolicyModal === "faq" && (
                <div className="policy-modal-panel">
                  <h3 className="policy-modal-panel-title">Frequently Asked Questions</h3>
                  <div className="policy-faq-accordion">
                    <div className="policy-faq-entry">
                      <h4>🏏 What sports equipment is available at the venue?</h4>
                      <p>Cricket bats, tennis balls, badminton racquets, shuttlecocks, and footballs are provided complimentary by the venue. You are welcome to carry your personal match gear.</p>
                    </div>
                    <div className="policy-faq-entry">
                      <h4>👟 What footwear is allowed on the turf / court?</h4>
                      <p>Turf shoes with rubber studs or flat-sole trainers are mandatory. Metal studs and formal footwear are strictly forbidden to ensure player safety and court upkeep.</p>
                    </div>
                    <div className="policy-faq-entry">
                      <h4>🚗 Is vehicle parking and drinking water available?</h4>
                      <p>Yes, complimentary two-wheeler and four-wheeler parking spaces are available on premises. Filtered drinking water is provided free of charge.</p>
                    </div>
                    <div className="policy-faq-entry">
                      <h4>🌧️ What happens if it rains during outdoor play?</h4>
                      <p>If outdoor ground conditions are rendered unplayable due to rain, you can immediately reschedule your slot for another day or opt for a full refund.</p>
                    </div>
                    <div className="policy-faq-entry">
                      <h4>⏰ Can we extend our play session?</h4>
                      <p>Yes, if the immediately subsequent slot is unreserved, you can easily extend your slot duration directly via the app or with the ground manager.</p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="venue-policy-modal-footer">
              <button
                type="button"
                className="venue-policy-modal-close-btn-bottom"
                onClick={() => setActivePolicyModal(null)}
              >
                Close Policies
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Bottom Action Bar matching Image 1 */}
      <div className="venue-mobile-bottom-bar">
        <div className="venue-mobile-bottom-info">
          <span className="venue-mobile-sport-title">
            {venue.sportName || "Box Cricket"}
          </span>
          <span className="venue-mobile-sport-sub">
            {venue.price || "₹800 / hr"}
          </span>
        </div>
        <button
          type="button"
          className="venue-mobile-book-slots-btn"
          onClick={() => {
            const el = document.querySelector(".venue-booking-slot-card");
            if (el) {
              el.scrollIntoView({ behavior: "smooth" });
            } else {
              handleProceedBooking();
            }
          }}
        >
          Book slots
        </button>
      </div>
    </div>
  );
}
