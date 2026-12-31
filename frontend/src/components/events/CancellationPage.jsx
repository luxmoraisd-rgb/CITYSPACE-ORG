import { useState, useEffect } from "react";
import { useLocation, useNavigate, Link, useSearchParams } from "react-router-dom";
import {
  HiOutlineArrowLeft,
  HiOutlineSearch,
  HiOutlineX,
  HiOutlineCheckCircle,
  HiOutlineExclamationCircle,
  HiOutlineCalendar,
  HiOutlineLocationMarker,
  HiOutlineClock,
  HiOutlineTicket,
  HiOutlineShieldCheck,
  HiOutlineQuestionMarkCircle,
  HiOutlineChevronDown,
  HiOutlineChevronUp,
} from "react-icons/hi";
import {
  getAllBookings,
  cancelBooking,
} from "../../utils/bookingStorage";
import "./CancellationPage.css";

const CANCELLATION_REASONS = [
  "Schedule conflict / Change of plans",
  "Accidentally booked wrong date or time",
  "Personal or medical emergency",
  "Travel or transportation issue",
  "Found alternative event",
  "Other reason",
];

function CancellationPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const [bookings, setBookings] = useState([]);
  const [activeTab, setActiveTab] = useState("all"); // 'all', 'confirmed', 'cancelled'
  const [searchQuery, setSearchQuery] = useState(
    searchParams.get("bookingId") || location.state?.bookingId || ""
  );

  // Modal states
  const [bookingToCancel, setBookingToCancel] = useState(null);
  const [selectedReason, setSelectedReason] = useState(CANCELLATION_REASONS[0]);
  const [customNotes, setCustomNotes] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [cancellationResult, setCancellationResult] = useState(null);

  // FAQ accordion
  const [expandedFaq, setExpandedFaq] = useState(null);

  const loadData = () => {
    const list = getAllBookings();
    setBookings(list);
  };

  useEffect(() => {
    loadData();

    const handleUpdate = () => {
      loadData();
    };

    window.addEventListener("cityspace-bookings-updated", handleUpdate);
    window.addEventListener("storage", handleUpdate);

    return () => {
      window.removeEventListener("cityspace-bookings-updated", handleUpdate);
      window.removeEventListener("storage", handleUpdate);
    };
  }, []);

  // If a bookingId was provided in query or state, open modal automatically if found
  useEffect(() => {
    const targetId = searchParams.get("bookingId") || location.state?.bookingId;
    if (targetId && bookings.length > 0) {
      const match = bookings.find(
        (b) =>
          String(b.confirmationNumber).toUpperCase() ===
          String(targetId).toUpperCase()
      );
      if (match && match.status === "Confirmed") {
        setBookingToCancel(match);
      }
    }
  }, [searchParams, location.state, bookings]);

  // Filtering
  const filteredBookings = bookings.filter((b) => {
    if (activeTab === "confirmed" && b.status !== "Confirmed") return false;
    if (activeTab === "cancelled" && b.status !== "Cancelled") return false;

    if (!searchQuery.trim()) return true;

    const query = searchQuery.trim().toLowerCase();
    const conf = String(b.confirmationNumber || "").toLowerCase();
    const title = String(b.event?.title || "").toLowerCase();
    const name = String(b.attendee?.name || "").toLowerCase();
    const email = String(b.attendee?.email || "").toLowerCase();
    const phone = String(b.attendee?.phone || "").toLowerCase();

    return (
      conf.includes(query) ||
      title.includes(query) ||
      name.includes(query) ||
      email.includes(query) ||
      phone.includes(query)
    );
  });

  const handleConfirmCancel = () => {
    if (!bookingToCancel) return;

    setIsProcessing(true);
    setTimeout(() => {
      const result = cancelBooking(
        bookingToCancel.confirmationNumber,
        selectedReason,
        customNotes
      );
      setIsProcessing(false);
      setBookingToCancel(null);

      if (result.success) {
        setCancellationResult(result);
        loadData();
      } else {
        alert(result.message || "Failed to cancel booking");
      }
    }, 600);
  };

  const confirmedCount = bookings.filter((b) => b.status === "Confirmed").length;
  const cancelledCount = bookings.filter((b) => b.status === "Cancelled").length;

  return (
    <main className="cancellation-page">
      <div className="cancellation-container">
        {/* Top Header & Breadcrumbs */}
        <div className="cancellation-nav-row">
          <button
            type="button"
            className="cancellation-back-btn"
            onClick={() => navigate("/events")}
          >
            <HiOutlineArrowLeft aria-hidden="true" />
            <span>Back to Events</span>
          </button>

          <div className="cancellation-breadcrumbs">
            <Link to="/home">Home</Link>
            <span>/</span>
            <Link to="/events">Events</Link>
            <span>/</span>
            <span className="current">Booking Cancellation &amp; Refunds</span>
          </div>

          <div className="cancellation-header-actions">
            <Link to="/events/my-bookings" className="book-events-action-btn" style={{ background: "#ffffff", color: "#18181b", border: "1px solid rgba(24, 24, 27, 0.18)", marginRight: "10px" }}>
              🎟️ My Bookings
            </Link>
            <Link to="/events/booking" className="book-events-action-btn">
              + Book New Events
            </Link>
          </div>
        </div>

        {/* Hero Section */}
        <div className="cancellation-hero-card">
          <div className="cancellation-hero-text">
            <span className="hero-pill-badge">Hassle-Free Refunds</span>
            <h1>Manage &amp; Cancel Bookings</h1>
            <p>
              Review your booked event tickets, track status, and cancel bookings with our 100% full refund policy up to 24 hours prior to showtime.
            </p>
          </div>

          <div className="cancellation-policy-quick-box">
            <div className="policy-stat-item">
              <strong>100%</strong>
              <span>Full Refund (24h prior)</span>
            </div>
            <div className="policy-divider" />
            <div className="policy-stat-item">
              <strong>3-5 Days</strong>
              <span>Bank/UPI Processing</span>
            </div>
            <div className="policy-divider" />
            <div className="policy-stat-item">
              <strong>Instant</strong>
              <span>Cancellation E-Receipt</span>
            </div>
          </div>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="cancellation-toolbar-card">
          <div className="search-input-wrapper">
            <HiOutlineSearch aria-hidden="true" />
            <input
              type="text"
              placeholder="Search by Confirmation ID (e.g. CS-EVT-...), Event Name, or Guest Email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                className="clear-search-btn"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
              >
                <HiOutlineX />
              </button>
            )}
          </div>

          <div className="filter-tabs-row">
            <button
              type="button"
              className={`filter-tab ${activeTab === "all" ? "active" : ""}`}
              onClick={() => setActiveTab("all")}
            >
              All Bookings ({bookings.length})
            </button>
            <button
              type="button"
              className={`filter-tab ${activeTab === "confirmed" ? "active" : ""}`}
              onClick={() => setActiveTab("confirmed")}
            >
              Active / Confirmed ({confirmedCount})
            </button>
            <button
              type="button"
              className={`filter-tab ${activeTab === "cancelled" ? "active" : ""}`}
              onClick={() => setActiveTab("cancelled")}
            >
              Cancelled ({cancelledCount})
            </button>
          </div>
        </div>

        {/* Bookings List */}
        <section className="bookings-list-section">
          {filteredBookings.length === 0 ? (
            <div className="bookings-empty-state">
              <div className="empty-icon-bubble">
                <HiOutlineTicket />
              </div>
              <h3>No bookings found</h3>
              <p>
                {searchQuery
                  ? "No bookings matched your search query. Try another confirmation ID or clear filters."
                  : "You don't have any bookings matching this filter."}
              </p>
              <div className="empty-state-buttons">
                {searchQuery && (
                  <button
                    type="button"
                    className="btn-clear-filter"
                    onClick={() => {
                      setSearchQuery("");
                      setActiveTab("all");
                    }}
                  >
                    Clear Search Filters
                  </button>
                )}
                <Link to="/events/booking" className="btn-browse-events">
                  Book an Event Now →
                </Link>
              </div>
            </div>
          ) : (
            <div className="bookings-cards-grid">
              {filteredBookings.map((b) => {
                const isConfirmed = b.status === "Confirmed";
                const ticketQuantity = Number(b.ticketQuantity) || 0;
                const ticketDetails = [
                  b.ticketTier,
                  ticketQuantity > 0 ? `${ticketQuantity} Ticket${ticketQuantity > 1 ? "s" : ""}` : "",
                ].filter(Boolean).join(" • ");
                const totalValue = b.priceDetails?.total ?? b.total;
                const total = totalValue == null
                  ? ""
                  : Number(totalValue).toLocaleString("en-IN");

                return (
                  <article key={b.confirmationNumber} className={`booking-item-card ${b.status.toLowerCase()}`}>
                    <div className="card-top-header">
                      <div className="conf-badge-group">
                        <span className="conf-label">Booking ID:</span>
                        <strong className="conf-id">{b.confirmationNumber}</strong>
                      </div>
                      <span className={`status-badge ${isConfirmed ? "confirmed" : "cancelled"}`}>
                        {isConfirmed ? "✓ Active / Confirmed" : "✕ Cancelled"}
                      </span>
                    </div>

                    <div className="card-event-body">
                      {b.event?.image && <div className="card-poster">
                        <img
                          src={b.event.image}
                          alt={b.event?.title || ""}
                        />
                      </div>}

                      <div className="card-details">
                        {b.event?.category && <span className="event-cat-tag">{b.event.category}</span>}
                        {b.event?.title && <h2 className="event-title">{b.event.title}</h2>}

                        <div className="event-info-grid">
                          {b.event?.date && <p>
                            <HiOutlineCalendar aria-hidden="true" />
                            <span>{b.event.date}</span>
                          </p>}
                          {b.event?.time && <p>
                            <HiOutlineClock aria-hidden="true" />
                            <span>{b.event.time}</span>
                          </p>}
                          {b.event?.location && <p className="full-span">
                            <HiOutlineLocationMarker aria-hidden="true" />
                            <span>{b.event.location}</span>
                          </p>}
                          {ticketDetails && <p>
                            <HiOutlineTicket aria-hidden="true" />
                            <span>{ticketDetails}</span>
                          </p>}
                          {b.attendee?.name && <p>
                            <span className="info-label">Guest:</span>
                            <span>{b.attendee.name}</span>
                          </p>}
                        </div>
                      </div>
                    </div>

                    {/* Refund info for cancelled bookings */}
                    {!isConfirmed && b.refundDetails && (
                      <div className="cancelled-refund-panel">
                        <div className="refund-panel-top">
                          <strong>Refund Initiated: ₹{Number(b.refundDetails.amount).toLocaleString("en-IN")}</strong>
                          <span className="refund-ref">Ref: {b.refundDetails.refundId}</span>
                        </div>
                        <p className="refund-panel-desc">
                          Cancelled on {new Date(b.cancelledAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })} • Reason: <em>"{b.cancellationReason}"</em>
                        </p>
                        <div className="refund-method-tag">
                          Status: {b.refundDetails.status}
                        </div>
                      </div>
                    )}

                    {/* Card Actions Footer */}
                    <div className="card-actions-footer">
                      <div className="total-paid-display">
                          {totalValue != null && (
                            <>
                              <span className="total-label">{isConfirmed ? "Amount Paid:" : "Original Payment:"}</span>
                              <strong className="total-val">₹{total}</strong>
                            </>
                          )}
                        </div>

                      <div className="card-buttons-group">
                        {isConfirmed ? (
                          <>
                            <button
                              type="button"
                              className="btn-cancel-action"
                              onClick={() => {
                                setBookingToCancel(b);
                                setSelectedReason(CANCELLATION_REASONS[0]);
                                setCustomNotes("");
                              }}
                            >
                              <HiOutlineX aria-hidden="true" />
                              <span>Cancel Booking</span>
                            </button>
                            <button
                              type="button"
                              className="btn-view-ticket"
                              onClick={() =>
                                navigate("/events/booking", {
                                  state: { event: b.event },
                                })
                              }
                            >
                              View / Book Again
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className="btn-rebook"
                            onClick={() =>
                              navigate("/events/booking", {
                                state: { event: b.event },
                              })
                            }
                          >
                            <HiOutlineRefresh aria-hidden="true" />
                            <span>Rebook This Event</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Cancellation Confirmation Modal */}
        {bookingToCancel && (
          <div className="cancel-modal-backdrop" onClick={() => setBookingToCancel(null)}>
            <div className="cancel-modal-card" onClick={(e) => e.stopPropagation()}>
              <div className="cancel-modal-header">
                <div>
                  <h3>Confirm Ticket Cancellation</h3>
                  <p>Booking ID: <strong>{bookingToCancel.confirmationNumber}</strong></p>
                </div>
                <button
                  type="button"
                  className="modal-close-icon"
                  onClick={() => setBookingToCancel(null)}
                >
                  <HiOutlineX />
                </button>
              </div>

              <div className="cancel-modal-body">
                {/* Event Mini Box */}
                <div className="modal-event-summary">
                  <h4>{bookingToCancel.event?.title}</h4>
                  <p>{bookingToCancel.event?.date} • {bookingToCancel.event?.time}</p>
                  <p>{bookingToCancel.event?.location}</p>
                  <div className="modal-tier-pills">
                    {(bookingToCancel.ticketTier || bookingToCancel.ticketQuantity) && (
                      <span>
                        {[bookingToCancel.ticketTier, bookingToCancel.ticketQuantity]
                          .filter(Boolean)
                          .join(" × ")}
                      </span>
                    )}
                    {(bookingToCancel.priceDetails?.total ?? bookingToCancel.total) != null && (
                      <strong className="modal-refund-highlight">
                        100% Refund: ₹{Number(bookingToCancel.priceDetails?.total ?? bookingToCancel.total).toLocaleString("en-IN")}
                      </strong>
                    )}
                  </div>
                </div>

                {/* Refund Terms Box */}
                <div className="modal-refund-alert">
                  <HiOutlineShieldCheck aria-hidden="true" />
                  <div>
                    <strong>Full Refund Guaranteed</strong>
                    <p>
                      Your refund will be credited directly to your original payment method
                      {bookingToCancel.paymentMethod ? ` (${bookingToCancel.paymentMethod})` : ""} within 3-5 business days.
                    </p>
                  </div>
                </div>

                {/* Reason Selection */}
                <div className="modal-reason-section">
                  <label className="reason-label">Please tell us why you are cancelling:</label>
                  <div className="reason-radios-list">
                    {CANCELLATION_REASONS.map((reason) => (
                      <label key={reason} className="reason-radio-item">
                        <input
                          type="radio"
                          name="cancel-reason"
                          checked={selectedReason === reason}
                          onChange={() => setSelectedReason(reason)}
                        />
                        <span>{reason}</span>
                      </label>
                    ))}
                  </div>

                  <div className="notes-box">
                    <label>Additional Feedback or Comments (Optional):</label>
                    <textarea
                      rows={2}
                      placeholder="Let us know how we can improve..."
                      value={customNotes}
                      onChange={(e) => setCustomNotes(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div className="cancel-modal-footer">
                <button
                  type="button"
                  className="btn-keep-booking"
                  onClick={() => setBookingToCancel(null)}
                  disabled={isProcessing}
                >
                  Keep My Booking
                </button>
                <button
                  type="button"
                  className="btn-confirm-cancel"
                  onClick={handleConfirmCancel}
                  disabled={isProcessing}
                >
                  {isProcessing ? "Processing Cancellation..." : "Yes, Cancel Booking & Refund"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Cancellation Success Modal */}
        {cancellationResult && (
          <div className="cancel-modal-backdrop" onClick={() => setCancellationResult(null)}>
            <div className="cancel-success-card" onClick={(e) => e.stopPropagation()}>
              <div className="success-icon-large">
                <HiOutlineCheckCircle />
              </div>
              <h2>Booking Cancelled Successfully</h2>
              <p>Your tickets have been cancelled and your refund has been initiated.</p>

              <div className="success-refund-details">
                <div className="detail-row">
                  <span>Refund Amount:</span>
                  <strong>₹{Number(cancellationResult.refundAmount).toLocaleString("en-IN")}</strong>
                </div>
                <div className="detail-row">
                  <span>Refund Transaction ID:</span>
                  <strong>{cancellationResult.refundId}</strong>
                </div>
                <div className="detail-row">
                  <span>Estimated Credit:</span>
                  <strong>3 to 5 business days</strong>
                </div>
                <div className="detail-row">
                  <span>Destination:</span>
                  <strong>Original Payment Method</strong>
                </div>
              </div>

              <div className="success-modal-buttons">
                <button
                  type="button"
                  className="btn-done"
                  onClick={() => setCancellationResult(null)}
                >
                  View My Bookings
                </button>
                <Link to="/events" className="btn-explore-more">
                  Explore More Events →
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Cancellation FAQs Accordion */}
        <section className="cancellation-faqs-section">
          <div className="faqs-header">
            <HiOutlineQuestionMarkCircle aria-hidden="true" />
            <h2>Frequently Asked Questions &amp; Refund Policy</h2>
          </div>

          <div className="faqs-list">
            {[
              {
                q: "What is the cancellation timeline and refund percentage?",
                a: "You can cancel your booking up to 24 hours prior to the event commencement for a 100% full refund with zero cancellation fees. If cancelled within 24 hours, a 50% refund applies to cover organizer logistics.",
              },
              {
                q: "How long does it take for my refund to reflect in my bank account?",
                a: "UPI refunds are processed within 24 to 48 hours. Credit / Debit card and Net Banking refunds are settled back to the issuing bank within 3 to 5 business days.",
              },
              {
                q: "Can I reschedule my event tickets instead of cancelling?",
                a: "Yes! If you'd like to switch to a different date or time slot, you can rebook using the 'Rebook This Event' button or contact our support team at support@cityspace.in.",
              },
              {
                q: "What if the event is cancelled or postponed by the organizer?",
                a: "If an event is cancelled or postponed by the verified organizer, a 100% full refund is automatically issued to all ticket holders without requiring manual cancellation.",
              },
            ].map((faq, idx) => (
              <div key={idx} className="faq-item">
                <button
                  type="button"
                  className="faq-question-btn"
                  onClick={() => setExpandedFaq(expandedFaq === idx ? null : idx)}
                >
                  <span>{faq.q}</span>
                  {expandedFaq === idx ? <HiOutlineChevronUp /> : <HiOutlineChevronDown />}
                </button>
                {expandedFaq === idx && <p className="faq-answer">{faq.a}</p>}
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}

export default CancellationPage;
