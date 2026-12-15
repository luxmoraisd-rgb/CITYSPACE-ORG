import React, { useEffect, useState, useMemo } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import Footer from "../footer/Footer";
import { fetchVenueById } from "../../api/playApi";
import { formatIsoOrDisplayDate, isPresentOrFutureDateStr } from "../../utils/eventSchedule";
import "./SportingEventDetail.css";

const buildTicketCategories = (basePrice = 399) => {
  const numericPrice = Number(basePrice) > 0 ? Number(basePrice) : 399;
  return [
    {
      id: "standard-entry",
      name: "Standard Entry Pass",
      price: numericPrice,
      description: "General admission access for solo participants with full event schedule coverage.",
    },
    {
      id: "pro-challenge",
      name: "Pro Challenge Pass",
      price: numericPrice + 200,
      description: "Includes priority check-in, official participant kit, and finisher certificate.",
    },
    {
      id: "doubles-team",
      name: "Team / Doubles Entry",
      price: Math.round(numericPrice * 1.8),
      description: "Team of 2 entry pass with shared warm-up lane and match kit.",
    },
  ];
};

const buildSportingEventData = (eventId, passed = null) => {
  const basePrice = Number(passed?.startingPrice ?? passed?.priceNum ?? passed?.price ?? 399) || 399;
  const rawDate = passed?.date || passed?.eventDate || "";
  const resolvedLocation = passed?.venueName || passed?.location || passed?.address || "";
  const resolvedTitle = passed?.title || passed?.name || "";
  return {
    ...(passed || {}),
    id: passed?.id || passed?.eventId || eventId,
    title: resolvedTitle,
    date: rawDate
      ? isPresentOrFutureDateStr(rawDate)
        ? rawDate
        : formatIsoOrDisplayDate(rawDate)
      : "",
    location: passed?.location || resolvedLocation,
    venueName: resolvedLocation,
    distance: passed?.distance || "Within city limits",
    startingPrice: basePrice,
    bannerImage: passed?.bannerImage || passed?.image || "",
    scheduleTime: passed?.scheduleTime || passed?.time || "Gates open 1 hour before start",
    scheduleSubtitle: passed?.scheduleSubtitle || "View full schedule & timeline",
    aboutText:
      passed?.description ||
      passed?.aboutText ||
      `${resolvedTitle} at ${resolvedLocation}. Bring valid ID and arrive early for participant check-in.`,
    aboutMoreText:
      passed?.aboutMoreText ||
      " Includes venue access, event coordination support, and on-site assistance.",
    rules: Array.isArray(passed?.rules) && passed.rules.length > 0
      ? passed.rules
      : [
          "Participants must report to the venue at least 30 minutes before the scheduled start time.",
          "Carry a valid photo ID along with your booking confirmation.",
          "Follow designated safety guidelines and instructions from venue coordinators.",
        ],
    organizer: passed?.organizer || {
      name: "CitySpace Sports Events",
      rating: `${passed?.rating != null ? passed.rating : '0.0'} ★`,
      eventsCount: "Verified Organizer",
      hostingDuration: "CitySpace Partner",
    },
    ticketCategories:
      Array.isArray(passed?.ticketCategories) && passed.ticketCategories.length > 0
        ? passed.ticketCategories
        : buildTicketCategories(basePrice),
  };
};

// Calendar generator helper for an interactive monthly calendar grid
const getMonthCalendarDays = (year, month) => {
  const firstDayOfWeek = new Date(year, month, 1).getDay(); // 0 = Sunday
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const days = [];
  for (let i = 0; i < firstDayOfWeek; i++) {
    days.push(null);
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let d = 1; d <= daysInMonth; d++) {
    const dateObj = new Date(year, month, d);
    dateObj.setHours(0, 0, 0, 0);

    const isPast = dateObj < today;
    const isToday = dateObj.getTime() === today.getTime();

    days.push({
      dateObj,
      dayNum: d,
      dateNum: String(d).padStart(2, "0"),
      dayName: dateObj.toLocaleDateString("en-US", { weekday: "short" }),
      monthShort: dateObj.toLocaleDateString("en-US", { month: "short" }).toUpperCase(),
      monthName: dateObj.toLocaleDateString("en-US", { month: "short" }),
      year,
      month,
      isPast,
      isToday,
      formatted: dateObj.toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
    });
  }

  return days;
};

export default function SportingEventDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const eventId = id || location.state?.event?.id || "";

  const [eventData, setEventData] = useState(() =>
    buildSportingEventData(eventId, location.state?.event)
  );

  const [isReadMore, setIsReadMore] = useState(false);
  const [isViewMoreRules, setIsViewMoreRules] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  // Month Calendar View State
  const [viewDate, setViewDate] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState(() => {
    const d = new Date();
    return {
      dateObj: d,
      dayNum: d.getDate(),
      dateNum: String(d.getDate()).padStart(2, "0"),
      dayName: d.toLocaleDateString("en-US", { weekday: "short" }),
      monthName: d.toLocaleDateString("en-US", { month: "short" }),
      formatted: d.toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
      isToday: true,
    };
  });
  const [selectedSlot, setSelectedSlot] = useState(""); // No default slot chosen; user selects manually

  const currentYear = viewDate.getFullYear();
  const currentMonth = viewDate.getMonth();
  const calendarDays = useMemo(
    () => getMonthCalendarDays(currentYear, currentMonth),
    [currentYear, currentMonth]
  );

  const todayDate = new Date();
  const isCurrentMonth =
    currentYear === todayDate.getFullYear() && currentMonth === todayDate.getMonth();

  const handlePrevMonth = () => {
    if (isCurrentMonth) return;
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    if (location.state?.event || !eventId) return;

    let cancelled = false;
    fetchVenueById(eventId)
      .then((fetched) => {
        if (!cancelled && fetched) {
          setEventData(buildSportingEventData(eventId, fetched));
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [eventId, location.state]);

  // Keyboard Backspace / Escape handler to navigate back
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (
        (e.key === "Backspace" && !["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName)) ||
        e.key === "Escape"
      ) {
        if (window.history.length > 1) {
          navigate(-1);
        } else {
          navigate("/play");
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [navigate]);

  const handleBookTickets = () => {
    if (!selectedSlot) {
      alert("Please select a time slot to proceed with booking.");
      return;
    }
    navigate(`/sporting-events/${eventData.id || "se1"}/tickets`, {
      state: {
        event: {
          ...eventData,
          bookingDate: selectedDate?.formatted || eventData.date,
          bookingTime: selectedSlot,
          date: selectedDate?.formatted || eventData.date,
          time: selectedSlot,
        },
      },
    });
  };

  return (
    <div className="sporting-detail-root">
      <div className="sporting-detail-container">
        {/* Two column content layout */}
        <div className="sporting-content-layout">
          {/* Left Column: Title, Badges, Gallery/Photo, About, Things to know, Organized by */}
          <div className="sporting-left-column">
            {/* Header Title & Badges */}
            <div className="sporting-hero-header">
              {eventData.title && (
                <h1 className="sporting-detail-title">{eventData.title}</h1>
              )}
              {(eventData.rating || (Array.isArray(eventData.tags) && eventData.tags.length > 0)) && (
                <div className="sporting-hero-badges-row">
                  {eventData.rating && (
                    <span className="sporting-rating-badge">★ {eventData.rating}</span>
                  )}
                  {Array.isArray(eventData.tags) && eventData.tags.map((tag) => (
                    <span key={tag} className="sporting-tag-chip">{tag}</span>
                  ))}
                </div>
              )}
              {(eventData.date || eventData.location) && (
                <p className="sporting-detail-date-sub">
                  {eventData.date && <>📅 {eventData.date}</>}
                  {eventData.date && eventData.location && " • "}
                  {eventData.location && <>📍 {eventData.location}</>}
                </p>
              )}
            </div>

            {eventData.bannerImage && (
              <>
                <div className="sporting-gallery-label-row">
                  <span className="sporting-gallery-label">GALLERY</span>
                </div>
                <div className="sporting-banner-wrapper">
                  <img
                    src={eventData.bannerImage}
                    alt={eventData.title}
                    className="sporting-banner-img"
                  />
                </div>
              </>
            )}

            {/* About */}
            <section className="sporting-section">
              <h2 className="sporting-section-title">About</h2>
              <p className="sporting-about-desc">
                {eventData.aboutText}
                {isReadMore && <span>{eventData.aboutMoreText}</span>}
              </p>
              <button
                type="button"
                className="sporting-toggle-btn"
                onClick={() => setIsReadMore(!isReadMore)}
              >
                {isReadMore ? "Read less ⌃" : "Read more ⌄"}
              </button>
            </section>

            {/* Things to know */}
            <section className="sporting-section">
              <h2 className="sporting-section-title">Things to know</h2>
              <ul className="sporting-bullet-list">
                {eventData.rules.map((rule, idx) => (
                  <li key={idx}>{rule}</li>
                ))}
                {isViewMoreRules && (
                  <>
                    <li>Baggage counter and first-aid stations are available at the holding area.</li>
                    <li>No pets or bicycles are allowed along the race route for safety reasons.</li>
                  </>
                )}
              </ul>
              <button
                type="button"
                className="sporting-toggle-btn"
                onClick={() => setIsViewMoreRules(!isViewMoreRules)}
              >
                {isViewMoreRules ? "View less ⌃" : "View more ›"}
              </button>
            </section>

            {/* Organized by */}
            <section className="sporting-section">
              <h2 className="sporting-section-title">Organized by</h2>
              <div className="sporting-organizer-card">
                <div className="organizer-avatar">
                  <svg viewBox="0 0 24 24" fill="currentColor" width="36" height="36">
                    <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                  </svg>
                </div>
                <div className="organizer-info">
                  <h3 className="organizer-name">{eventData.organizer.name}</h3>
                  <div className="organizer-stats">
                    <span className="organizer-stat-item">
                      <strong>{eventData.organizer.rating}</strong>
                    </span>
                    <span className="stat-dot">•</span>
                    <span className="organizer-stat-item">{eventData.organizer.eventsCount}</span>
                    <span className="stat-dot">•</span>
                    <span className="organizer-stat-item">{eventData.organizer.hostingDuration}</span>
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Right Column: Interactive Booking Slot Card with Calendar */}
          <div className="sporting-right-column">
            <div className="sporting-booking-slot-card">
              <div className="slot-card-header">
                <span className="slot-badge">⚡ INSTANT BOOKING</span>
                <div className="slot-price-row">
                  <span className="slot-price-label">Starts at</span>
                  <span className="slot-price-val">₹{eventData.startingPrice}</span>
                  <span className="slot-price-suffix">onwards</span>
                </div>
              </div>

              {/* 1. Date Selection Section — Full Month Interactive Calendar */}
              <div className="slot-picker-section">
                <div className="slot-date-picker-header">
                  <div className="slot-date-title-wrap">
                    <span className="slot-date-picker-label">Select Date</span>
                    <span className="slot-date-picker-active-display">
                      {selectedDate?.isToday
                        ? `Today • ${selectedDate.dayName}, ${selectedDate.dateNum} ${selectedDate.monthName}`
                        : `${selectedDate?.dayName || "Sun"}, ${selectedDate?.dateNum || "15"} ${selectedDate?.monthName || "Nov"}`}
                    </span>
                  </div>
                </div>

                {/* Full Month Interactive Calendar Grid */}
                <div className="venue-monthly-calendar-card">
                  {/* Calendar Month Navigation Header */}
                  <div className="calendar-month-nav-header">
                    <button
                      type="button"
                      className="cal-month-nav-arrow prev"
                      disabled={isCurrentMonth}
                      onClick={handlePrevMonth}
                      aria-label="Previous month"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="13" height="13">
                        <polyline points="15 18 9 12 15 6" />
                      </svg>
                    </button>

                    <h4 className="cal-month-nav-title">
                      {viewDate.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
                    </h4>

                    <button
                      type="button"
                      className="cal-month-nav-arrow next"
                      onClick={handleNextMonth}
                      aria-label="Next month"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="13" height="13">
                        <polyline points="9 18 15 12 9 6" />
                      </svg>
                    </button>
                  </div>

                  {/* Weekdays Row: Sun to Sat */}
                  <div className="calendar-weekdays-grid">
                    {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((dayName) => (
                      <span key={dayName} className="cal-weekday-label">
                        {dayName}
                      </span>
                    ))}
                  </div>

                  {/* Days of Month Grid */}
                  <div className="calendar-days-matrix">
                    {calendarDays.map((d, index) => {
                      if (!d) {
                        return <div key={`empty-${index}`} className="cal-day-cell empty" />;
                      }

                      const isSelected = selectedDate?.formatted === d.formatted;

                      return (
                        <button
                          key={d.formatted}
                          type="button"
                          disabled={d.isPast}
                          className={`cal-day-cell ${isSelected ? "selected" : ""} ${d.isToday ? "today" : ""} ${d.isPast ? "past" : ""}`}
                          onClick={() => setSelectedDate(d)}
                        >
                          <span className="cal-day-number">{d.dayNum}</span>
                          {d.isToday && !isSelected && <span className="cal-today-indicator" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 2. Time Slots Section */}
              <div className="slot-picker-section">
                <div className="slot-picker-header">
                  <h4 className="slot-picker-title">Time slots available</h4>
                  <span className="slot-current-selection">
                    Selected: <strong>{selectedSlot}</strong>
                  </span>
                </div>

                <div className="slot-category-group">
                  <span className="slot-category-label">🌅 MORNING SLOTS (POPULAR)</span>
                  <div className="slot-chips-grid">
                    {[
                      "05:00 AM - 06:00 AM 🔥",
                      "06:00 AM - 07:00 AM 🔥",
                      "07:00 AM - 08:00 AM",
                      "08:00 AM - 09:00 AM",
                    ].map((slotText) => {
                      const clean = slotText.replace(" 🔥", "");
                      const isSel = selectedSlot === clean;
                      return (
                        <button
                          key={slotText}
                          type="button"
                          className={`slot-chip-btn ${isSel ? "selected" : ""}`}
                          onClick={() => setSelectedSlot(clean)}
                        >
                          {slotText}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="slot-category-group" style={{ marginTop: "10px" }}>
                  <span className="slot-category-label">🌆 EVENING SLOTS</span>
                  <div className="slot-chips-grid">
                    {["04:30 PM - 05:30 PM", "05:30 PM - 06:30 PM 🔥"].map((slotText) => {
                      const clean = slotText.replace(" 🔥", "");
                      const isSel = selectedSlot === clean;
                      return (
                        <button
                          key={slotText}
                          type="button"
                          className={`slot-chip-btn ${isSel ? "selected" : ""}`}
                          onClick={() => setSelectedSlot(clean)}
                        >
                          {slotText}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Action Button: Book Tickets */}
              <button
                type="button"
                className={`sporting-book-tickets-action-btn ${!selectedSlot ? "disabled" : ""}`}
                disabled={!selectedSlot}
                onClick={handleBookTickets}
              >
                <span>{selectedSlot ? `Book tickets for ${selectedSlot}` : "Select a time slot to book"}</span>
                <span className="book-btn-arrow">→</span>
              </button>
            </div>

            {/* Venue Location card */}
            <div className="sporting-info-card">
              <div className="info-card-icon-wrap">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="20" height="20">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
              </div>
              <div className="info-card-text">
                <h4 className="info-card-title">{eventData.venueName}</h4>
                <p className="info-card-subtitle">{eventData.distance}</p>
              </div>
              <div className="info-card-arrow">›</div>
            </div>

            {/* Schedule / Timeline card */}
            <div className="sporting-info-card">
              <div className="info-card-icon-wrap">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="20" height="20">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="3" y1="10" x2="21" y2="10" />
                </svg>
              </div>
              <div className="info-card-text">
                <h4 className="info-card-title">{eventData.scheduleTime}</h4>
                <p className="info-card-subtitle">{eventData.scheduleSubtitle}</p>
              </div>
              <div className="info-card-arrow">›</div>
            </div>
          </div>
        </div>
      </div>

      {toastMessage && <div className="venue-toast-banner">{toastMessage}</div>}

      <Footer />
    </div>
  );
}
