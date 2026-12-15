import { useEffect, useState } from "react";
import { useParams, useNavigate, useLocation, Link } from "react-router-dom";
import {
  HiOutlineCalendar,
  HiOutlineLocationMarker,
  HiOutlineClock,
  HiOutlineUserGroup,
  HiOutlineStar,
  HiOutlineTag,
  HiOutlineCheckCircle,
  HiOutlineShieldCheck,
  HiOutlineInformationCircle,
  HiOutlineExternalLink,
  HiOutlineX,
  HiOutlineArrowLeft,
} from "react-icons/hi";
import { fetchEventById, fetchAllEvents, fetchEventSlots, fetchEventTicketCategories, fetchEventGuidelines, normalizeBackendEvents } from "../../api/eventsApi";
import ReviewsSection from "../common/ReviewsSection";
import { isUserLoggedIn, requireAuthForBooking } from "../../utils/authCheck";
import {
  extractTimeFromText,
  formatDateDisplay,
  formatIsoOrDisplayDate,
  formatTimeSlot,
  getTodayMidnight,
  getUpcomingDateDisplay,
  getUpcomingDateRangeDisplay,
  parseSingleConcreteDate,
} from "../../utils/eventSchedule";
import "./Eventdetail.css";

export const parseEventDateTime = (dateStr) => {
  const fallbackDate = getUpcomingDateDisplay(0);
  if (!dateStr || typeof dateStr !== "string" || /^(upcoming|tba)$/i.test(dateStr.trim())) {
    return { datePart: fallbackDate, timePart: "05:00 PM" };
  }
  const timePart = extractTimeFromText(dateStr) || "05:00 PM";
  const cleanedDatePart = dateStr
    .replace(/\b\d{1,2}:\d{2}(?::\d{2})?\s*(?:AM|PM)?/gi, "")
    .replace(/[,\s–—\-]+$/, "")
    .trim();

  const parsedDt = parseSingleConcreteDate(cleanedDatePart || dateStr);
  const today = getTodayMidnight();
  const safeDatePart = parsedDt
    ? (parsedDt >= today ? formatDateDisplay(parsedDt) : fallbackDate)
    : formatIsoOrDisplayDate(cleanedDatePart || dateStr);

  return {
    datePart: safeDatePart || fallbackDate,
    timePart,
  };
};

const Eventdetail = () => {
  const { id } = useParams();
  const cleanId = String(id || '').replace(/^experience:/i, '');
  const navigate = useNavigate();
  const location = useLocation();
  const stateEvent = location.state?.event || location.state?.experience || null;
  const handleBackToActivities = () => {
    const returnTo = location.state?.returnTo;
    if (typeof returnTo === "string" && returnTo.startsWith("/")) {
      navigate(returnTo, { state: location.state?.returnToState });
    } else if (location.key !== "default") {
      navigate(-1);
    } else {
      navigate("/activities");
    }
  };
  const [event, setEvent] = useState(
    stateEvent ? (normalizeBackendEvents([stateEvent])[0] || stateEvent) : null
  );
  const [loading, setLoading] = useState(!stateEvent && Boolean(cleanId));
  const [ticketQuantity, setTicketQuantity] = useState(1);
  const [selectedTier, setSelectedTier] = useState("general");
  const [authWarning, setAuthWarning] = useState("");

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [cleanId]);

  useEffect(() => {
    const fetchDetails = async () => {
      try {
        if (!stateEvent) setLoading(true);
        let selected = null;
        let slots = [];
        let ticketCategories = [];
        let eventGuidelines = null;
        try {
          const [eventRes, slotsRes, ticketCatsRes, guidelinesRes] = await Promise.all([
            fetchEventById(cleanId),
            fetchEventSlots(cleanId).catch(() => []),
            fetchEventTicketCategories(cleanId).catch(() => []),
            fetchEventGuidelines(cleanId).catch(() => null),
          ]);
          selected = eventRes;
          slots = Array.isArray(slotsRes) ? slotsRes : [];
          ticketCategories = Array.isArray(ticketCatsRes) ? ticketCatsRes : [];
          eventGuidelines = guidelinesRes;
        } catch {
          const allEvents = normalizeBackendEvents(await fetchAllEvents());
          selected = allEvents.find((item) => String(item.id) === String(cleanId)) || null;
          slots = Array.isArray(selected?.slots) ? selected.slots : [];
          if (slots.length === 0 && cleanId) {
            slots = await fetchEventSlots(cleanId).catch(() => []);
          }
          if (cleanId) {
            ticketCategories = await fetchEventTicketCategories(cleanId).catch(() => []);
            eventGuidelines = await fetchEventGuidelines(cleanId).catch(() => null);
          }
        }
        if (ticketCategories.length > 0) {
          const firstKey = ticketCategories[0].ticketCategoryId || ticketCategories[0].tier;
          if (firstKey) setSelectedTier(firstKey);
        }
        if (selected && (selected.eventId || selected.id || selected.eventName)) {
          const slotMergedSelected = slots.length > 0
            ? {
                ...selected,
                slots,
                eventDate: slots[0].slotDate || selected.eventDate,
                eventTime: slots[0].slotTime || selected.eventTime,
              }
            : selected;
          const normalized = normalizeBackendEvents([slotMergedSelected])[0];
          if (normalized) {
            setEvent((prev) => ({ ...(prev || {}), ...normalized, slots, ticketCategories, eventGuidelines }));
          } else {
            const rawDate = slotMergedSelected.eventDate || slotMergedSelected.date || "";
            const timeText = slotMergedSelected.eventTime ? formatTimeSlot(slotMergedSelected.eventTime) : "05:00 PM";
            setEvent((prev) => ({
              ...(prev || {}),
              ...slotMergedSelected,
              slots,
              ticketCategories,
              eventGuidelines,
              id: slotMergedSelected.eventId || slotMergedSelected.id || cleanId,
              title: slotMergedSelected.eventName || slotMergedSelected.title || "CitySpace Event",
              category: slotMergedSelected.categoryName || slotMergedSelected.category || "Events",
              location: slotMergedSelected.eventLocation || slotMergedSelected.location || "CitySpace Venue",
              date: rawDate ? formatIsoOrDisplayDate(rawDate) : getUpcomingDateDisplay(0),
              time: timeText,
              image: slotMergedSelected.eventImage || slotMergedSelected.image || "",
              price: slotMergedSelected.eventPrice != null ? `₹${slotMergedSelected.eventPrice} onwards` : "₹499 onwards",
              priceValue: Number(slotMergedSelected.eventPrice) || 499,
              rating: String(slotMergedSelected.rating != null ? slotMergedSelected.rating : "0.0"),
              description: slotMergedSelected.eventDescription || slotMergedSelected.description || "",
            }));
          }
        } else if (!stateEvent) {
          setEvent(null);
        }
      } catch (err) {
        console.error(err);
        if (!stateEvent) setEvent(null);
      } finally {
        setLoading(false);
      }
    };

    fetchDetails();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [id]);

  if (loading) {
    return (
      <div className="event-detail-page-root events-page-theme-dark">
        <div className="event-detail-loading-state">
          <div className="detail-spinner" />
          <p>Loading event details...</p>
        </div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="event-detail-page-root events-page-theme-dark">
        <div className="event-detail-empty">
          <h2>Event Not Found</h2>
          <p>We couldn't find the event you were looking for.</p>
          <button onClick={handleBackToActivities}>Back to Activities</button>
        </div>
      </div>
    );
  }

  // Calculate pricing based on tier and quantity
  const ticketCategories = Array.isArray(event.ticketCategories) ? event.ticketCategories : [];
  const parseGuidelineLines = (text) => {
    if (!text || typeof text !== "string") return [];
    return text
      .split(/\r?\n/)
      .map((line) => line.replace(/^\s*[-•*]\s*/, "").trim())
      .filter(Boolean);
  };
  const vendorInclusions = parseGuidelineLines(event.eventGuidelines?.inclusions);
  const vendorFaqs = parseGuidelineLines(event.eventGuidelines?.faqs);
  const hasVendorGuidelinesRecord = Boolean(
    event.eventGuidelines &&
    (event.eventGuidelines.guidelineId != null ||
      event.eventGuidelines.eventId ||
      vendorInclusions.length > 0 ||
      vendorFaqs.length > 0)
  );
  const inclusionsList = hasVendorGuidelinesRecord
    ? vendorInclusions
    : (event.highlights || [
        "Full event access with seamless digital entry ticket",
        "Dedicated on-ground staff and medical assistance",
        "High-fidelity acoustic sound & stage illumination",
        "Convenient parking and transit connectivity",
      ]);
  const guidelinesList = hasVendorGuidelinesRecord
    ? vendorFaqs
    : [
        "Please arrive at least 30 minutes before showtime to complete security check-in.",
        "A valid digital ticket with QR code and government photo ID must be presented at the gate.",
        "Professional cameras, outside food, and beverages are not permitted inside the arena.",
        "Free cancellation available up to 48 hours prior to event commencement.",
      ];
  const basePriceNumber =
    Number(String(event.price || "").replace(/[^0-9]/g, "")) ||
    Number(event.priceValue) ||
    999;

  const matchedCategory = ticketCategories.length > 0
    ? ticketCategories.find((tc) => (tc.ticketCategoryId || tc.tier) === selectedTier) || ticketCategories[0]
    : null;
  const rawCategoryCapacity = matchedCategory
    ? (matchedCategory.availableCapacity != null
        ? Number(matchedCategory.availableCapacity)
        : Number(matchedCategory.capacity))
    : null;
  const maxTickets =
    rawCategoryCapacity != null && Number.isFinite(rawCategoryCapacity) && rawCategoryCapacity > 0
      ? rawCategoryCapacity
      : 10;
  const clampedTicketQuantity = Math.min(ticketQuantity, maxTickets);
  const tierMultiplier = selectedTier === "vip" ? 2.2 : selectedTier === "early" ? 0.85 : 1.0;
  const singleTicketPrice = matchedCategory
    ? Number(matchedCategory.price) || basePriceNumber
    : Math.round(basePriceNumber * tierMultiplier);
  const totalPrice = singleTicketPrice * clampedTicketQuantity;
  const tierName = matchedCategory
    ? matchedCategory.tier || "General"
    : selectedTier === "vip"
    ? "VIP Front Row"
    : "General Access";

  const createBookingPayload = () => {
    const subtotal = totalPrice;
    const taxesAndFees = Math.round(subtotal * 0.09);
    const finalTotal = subtotal + taxesAndFees;

    const eventParsed = parseEventDateTime(event.date);
    const finalBookingDate = eventParsed.datePart || event.date;
    const finalBookingTime = eventParsed.timePart || "05:00 PM";
    const finalLocation = event.location || "Gurugram";

    return {
      eventId: event.eventId || event.id || "",
      vendorId: event.vendorId || "",
      slotId: event.slots?.[0]?.slotId || "",
      ticketCategoryId: matchedCategory?.ticketCategoryId || "",
      ticketTier: tierName,
      ticketQuantity: clampedTicketQuantity,
      experience: {
        ...event,
        vendorId: event.vendorId || "",
        title: event.title,
        name: event.title,
        ticketQuantity: clampedTicketQuantity,
        selectedTier,
        ticketCategoryId: matchedCategory?.ticketCategoryId || "",
        tierName,
        singleTicketPrice,
        priceValue: singleTicketPrice,
        price: `₹${singleTicketPrice}`,
        totalPrice,
        calculatedPrice: `₹${totalPrice}`,
        date: finalBookingDate,
        time: finalBookingTime,
        dateTime: `${finalBookingDate} • ${finalBookingTime}`,
        location: finalLocation,
      },
      guests: { adult: clampedTicketQuantity, child: 0, infant: 0 },
      guestSummary: `${clampedTicketQuantity} Ticket${clampedTicketQuantity > 1 ? "s" : ""} (${tierName})`,
      priceDetails: {
        items: [
          {
            label: `${clampedTicketQuantity} × ${tierName}`,
            amount: subtotal,
          },
        ],
        subtotal,
        taxesAndFees,
        total: finalTotal,
      },
      bookingDate: finalBookingDate,
      bookingTime: finalBookingTime,
      location: finalLocation,
    };
  };

  const handleBooking = () => {
    if (!isUserLoggedIn()) {
      setAuthWarning("First sign in, then proceed with booking.");
      requireAuthForBooking(navigate, "Please sign in first to proceed with your booking.");
      return;
    }
    setAuthWarning("");
    const bookingPayload = createBookingPayload();
    try {
      sessionStorage.setItem("cityspace_current_booking", JSON.stringify(bookingPayload));
    } catch {
      // ignore storage error
    }
    navigate("/events/booking", {
      state: { event, ...bookingPayload },
    });
  };

  const handleDirectPayment = () => {
    if (!isUserLoggedIn()) {
      setAuthWarning("First sign in, then proceed with booking.");
      requireAuthForBooking(navigate, "Please sign in first to proceed with your booking.");
      return;
    }
    setAuthWarning("");
    const bookingPayload = createBookingPayload();
    try {
      sessionStorage.setItem("cityspace_current_booking", JSON.stringify(bookingPayload));
    } catch {
      // ignore storage error
    }
    navigate("/payment", {
      state: {
        booking: bookingPayload,
      },
    });
  };

  const cleanVenueName = String(event.venueName || "").trim();
  const cleanLocation = String(event.location || "").trim();
  const displayVenueLocation = cleanVenueName && cleanLocation
    ? (cleanLocation.toLowerCase().includes(cleanVenueName.toLowerCase())
        ? cleanLocation
        : cleanVenueName.toLowerCase().includes(cleanLocation.toLowerCase())
        ? cleanVenueName
        : `${cleanVenueName}, ${cleanLocation}`)
    : (cleanVenueName || cleanLocation || "CitySpace Venue");
  const mapSearchQuery = cleanLocation && cleanVenueName
    ? (cleanLocation.toLowerCase().includes(cleanVenueName.toLowerCase())
        ? cleanLocation
        : `${cleanVenueName}, ${cleanLocation}`)
    : (cleanLocation || cleanVenueName || "CitySpace Venue");
  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapSearchQuery)}`;

  return (
    <div className="event-detail-page-root events-page-theme-dark">
      <main className="event-detail-page">
      <button
        className="event-detail-back-btn"
        type="button"
        onClick={handleBackToActivities}
        aria-label="Back to Activities"
      >
        <HiOutlineArrowLeft aria-hidden="true" />
        <span>Back to Activities</span>
      </button>
      {/* Main Two-Column Layout */}
      <div className="event-detail-main-layout">
        {/* Left Column: Media Banner & Extensive Information */}
        <section className="event-detail-left-col">
          {/* Section 1 (Picture 1): Hero Poster Banner & Main Title */}
          <div className="event-detail-slide-panel event-detail-slide-1">
            <div className="event-detail-hero-media">
              {event.image && (
                <img
                  src={event.image}
                  alt={event.title}
                  className="event-detail-banner-img"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              )}
              <div className="event-detail-hero-overlay">
                <span className="event-detail-cat-pill">
                  <HiOutlineTag aria-hidden="true" />
                  {event.category || "Live Event"}
                </span>
                <span className="event-detail-rating-pill">
                  <HiOutlineStar aria-hidden="true" />
                  Rated {Number(event.rating || 0).toFixed(1)} / 5
                </span>
              </div>
            </div>

            {/* Title and Quick Badges */}
            <div className="event-detail-heading-block">
              <h1 className="event-detail-main-title">{event.title}</h1>
            </div>
          </div>

          {/* Section 2 (Picture 2): Key Event Highlights Grid, About The Event & Inclusions */}
          <div className="event-detail-slide-panel event-detail-slide-2">
            <div className="event-detail-tiles-grid">
              {/* Date & Time Tile */}
              <div className="event-detail-tile">
                <div className="detail-tile-icon-box">
                  <HiOutlineCalendar aria-hidden="true" />
                </div>
                <div className="detail-tile-text">
                  <span className="detail-tile-label">Date & Time</span>
                  <strong className="detail-tile-val">{event.date}</strong>
                </div>
              </div>

              {/* Venue Location Tile (Direct link to Google Maps) */}
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="event-detail-tile event-detail-tile-interactive event-detail-tile-link"
                title="Click to open direct venue location on Google Maps"
              >
                <div className="detail-tile-icon-box">
                  <HiOutlineLocationMarker aria-hidden="true" />
                </div>
                <div className="detail-tile-text">
                  <div className="detail-tile-header-line">
                    <span className="detail-tile-label">{cleanVenueName ? "Venue Name" : "Venue Location"}</span>
                    <span className="detail-tile-interactive-badge map-badge">
                      Direct Map <HiOutlineExternalLink aria-hidden="true" />
                    </span>
                  </div>
                  {cleanVenueName && (
                    <strong className="detail-tile-val" style={{ display: "block", marginBottom: "6px" }}>
                      {cleanVenueName}
                    </strong>
                  )}
                  {cleanVenueName && (
                    <span className="detail-tile-label" style={{ display: "block", marginBottom: "2px" }}>
                      Venue Location
                    </span>
                  )}
                  <strong className="detail-tile-val">{cleanLocation || displayVenueLocation}</strong>
                  <span className="detail-tile-subhint">Click to navigate on Google Maps ↗</span>
                </div>
              </a>

              <div className="event-detail-tile">
                <div className="detail-tile-icon-box">
                  <HiOutlineClock aria-hidden="true" />
                </div>
                <div className="detail-tile-text">
                  <span className="detail-tile-label">Duration & Timing</span>
                  <strong className="detail-tile-val">{event.duration || "2.5 Hours • Gates open 45m prior"}</strong>
                </div>
              </div>

              <div className="event-detail-tile">
                <div className="detail-tile-icon-box">
                  <HiOutlineUserGroup aria-hidden="true" />
                </div>
                <div className="detail-tile-text">
                  <span className="detail-tile-label">Audience & Age</span>
                  <strong className="detail-tile-val">{event.ageLimit || "All Ages • Family Friendly"}</strong>
                </div>
              </div>
            </div>

            {/* About The Event */}
            <div className="event-detail-section-card">
              <h2 className="event-detail-section-title">About the Event</h2>
              <p className="event-detail-full-description">
                {event.description ||
                  "Immerse yourself in one of the city's most anticipated live experiences. Complete with high production value, ambient staging, verified security, and a vibrant community atmosphere."}
              </p>
            </div>

            {/* Event Inclusions & Highlights */}
            <div className="event-detail-section-card">
              <h2 className="event-detail-section-title">What to Expect & Inclusions</h2>
              <div className="event-detail-highlights-list">
                {inclusionsList.map((highlight, index) => (
                  <div className="event-detail-highlight-row" key={index}>
                    <HiOutlineCheckCircle aria-hidden="true" />
                    <span>{highlight}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Section 3 (Picture 3): Venue & Directions & Important Guidelines/FAQs */}
          <div className="event-detail-slide-panel event-detail-slide-3">
            <div className="event-detail-section-card">
              <h2 className="event-detail-section-title">Venue & Directions</h2>
              {cleanVenueName && (
                <p className="event-detail-venue-address" style={{ marginBottom: "4px" }}>
                  <span style={{ color: "#71717a", fontSize: "13px", fontWeight: 600 }}>Venue Name: </span>
                  <strong>{cleanVenueName}</strong>
                </p>
              )}
              <p className="event-detail-venue-address">
                {cleanVenueName && (
                  <span style={{ color: "#71717a", fontSize: "13px", fontWeight: 600 }}>Venue Location: </span>
                )}
                <strong>{cleanLocation || displayVenueLocation}</strong>
              </p>
              <p className="event-detail-venue-hint">
                Valet parking and rideshare drop-off zones available. Nearest metro station within 1.5 km.
              </p>
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noreferrer"
                className="event-detail-directions-link"
              >
                Open in Google Maps →
              </a>
            </div>

            {/* Important Terms */}
            <div className="event-detail-section-card">
              <h2 className="event-detail-section-title">Important Guidelines & FAQs</h2>
              <ul className="event-detail-terms-list">
                {guidelinesList.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Customer Ratings & Reviews (Dining Style) */}
          <div style={{ marginTop: '24px' }}>
            <ReviewsSection
              targetId={event?.eventId || event?.id || id}
              targetName={event?.title || event?.eventName || event?.name || "Event"}
              categoryName="Events"
              hideInviteStrip
              allowDelete
              onRatingUpdate={(newAvg, cnt) => {
                setEvent((prev) => {
                  if (!prev || (prev.rating === String(newAvg) && prev.reviews === cnt)) return prev;
                  return { ...prev, rating: String(newAvg), reviews: cnt };
                });
              }}
            />
          </div>
        </section>

        {/* Section 4 (Picture 4): Right Column Sticky Ticket Booking Checkout Card */}
        <aside className="event-detail-right-col event-detail-slide-panel event-detail-slide-4">
          <div className="event-detail-sticky-box">
            <div className="event-detail-ticket-header">
              <span className="ticket-price-label">Starting Price</span>
              <div className="ticket-price-display">
                <span className="ticket-price-currency">₹{singleTicketPrice}</span>
                <span className="ticket-price-sub">/ person</span>
              </div>
              <span className="ticket-tax-badge">Taxes & fees included</span>
            </div>

            {/* Select Tier */}
            <div className="ticket-tier-selector">
              <label className="ticket-tier-label">Choose Ticket Type</label>
              <div className="ticket-tier-options">
                {ticketCategories.length > 0 ? (
                  ticketCategories.map((tc, idx) => {
                    const key = tc.ticketCategoryId || tc.tier || `tier-${idx}`;
                    const isSelected = (matchedCategory?.ticketCategoryId || matchedCategory?.tier) === key || selectedTier === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        className={`ticket-tier-btn${isSelected ? " is-selected" : ""}`}
                        onClick={() => {
                          setSelectedTier(key);
                          const cap = tc.availableCapacity != null ? Number(tc.availableCapacity) : Number(tc.capacity);
                          if (Number.isFinite(cap) && cap > 0) {
                            setTicketQuantity((q) => Math.min(q, cap));
                          }
                        }}
                      >
                        <span className="tier-name">{tc.tier || "General"}</span>
                        <span className="tier-price">₹{Number(tc.price) || basePriceNumber}</span>
                      </button>
                    );
                  })
                ) : (
                  <>
                    <button
                      type="button"
                      className={`ticket-tier-btn${selectedTier === "general" ? " is-selected" : ""}`}
                      onClick={() => setSelectedTier("general")}
                    >
                      <span className="tier-name">General Access</span>
                      <span className="tier-price">₹{basePriceNumber}</span>
                    </button>

                    <button
                      type="button"
                      className={`ticket-tier-btn${selectedTier === "vip" ? " is-selected" : ""}`}
                      onClick={() => setSelectedTier("vip")}
                    >
                      <span className="tier-name">VIP Front Row</span>
                      <span className="tier-price">₹{Math.round(basePriceNumber * 2.2)}</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Quantity Selector */}
            <div className="ticket-quantity-control">
              <span className="ticket-qty-label">Number of Tickets</span>
              <div className="ticket-qty-stepper">
                <button
                  type="button"
                  className="qty-btn"
                  onClick={() => setTicketQuantity((q) => Math.max(1, Math.min(maxTickets, q) - 1))}
                  disabled={clampedTicketQuantity <= 1}
                >
                  −
                </button>
                <span className="qty-value">{clampedTicketQuantity}</span>
                <button
                  type="button"
                  className="qty-btn"
                  onClick={() => setTicketQuantity((q) => Math.min(maxTickets, q + 1))}
                  disabled={clampedTicketQuantity >= maxTickets}
                >
                  +
                </button>
              </div>
            </div>

            {/* Price Breakdown */}
            <div className="ticket-summary-breakdown">
              <div className="summary-row">
                <span>{tierName} × {clampedTicketQuantity}</span>
                <span>₹{totalPrice}</span>
              </div>
              <div className="summary-row">
                <span>Booking Fee</span>
                <span className="text-free">FREE</span>
              </div>
              <div className="summary-divider" />
              <div className="summary-row summary-total">
                <strong>Total Amount</strong>
                <strong>₹{totalPrice}</strong>
              </div>
            </div>

            {/* Action CTA */}
            <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginTop: "16px" }}>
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
                  }}
                >
                  <span>⚠️</span>
                  <span>{authWarning}</span>
                </div>
              )}
              <button className="event-detail-book-now-btn" type="button" onClick={handleBooking}>
                Book Tickets
              </button>
              <button
                type="button"
                onClick={handleDirectPayment}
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
            </div>

            <div style={{ marginTop: "12px", textAlign: "center", fontSize: "12px", color: "#71717a" }}>
              🛡️ Free cancellation up to 24h prior · <Link to="/events/cancellation" style={{ color: "#b45309", fontWeight: 700, textDecoration: "underline" }}>Policy</Link>
            </div>

            {/* Trust Badges */}
            <div className="ticket-trust-badges">
              <div className="trust-badge-item">
                <HiOutlineShieldCheck aria-hidden="true" />
                <span>100% Verified Event</span>
              </div>
              <div className="trust-badge-item">
                <HiOutlineCheckCircle aria-hidden="true" />
                <span>Instant Mobile Tickets</span>
              </div>
              <div className="trust-badge-item">
                <HiOutlineInformationCircle aria-hidden="true" />
                <span>Customer Support 24/7</span>
              </div>
            </div>
          </div>
        </aside>
      </div>

      </main>
    </div>
  );
};

export default Eventdetail;