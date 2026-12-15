import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { FiBookmark, FiCheck, FiShield, FiX } from "react-icons/fi";
import { cancelPlayBooking, getPlayBookingById } from "../../api/playApi";
import { getCurrentLocationName } from "../../utils/location";
import {
  formatIsoOrDisplayDate,
  getUpcomingDateDisplay,
  isPresentOrFutureDateStr,
} from "../../utils/eventSchedule";
import "./ConfirmationPage.css";

function ConfirmationPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const bookingIdParam = searchParams.get("bookingId");

  const [fetchedBooking, setFetchedBooking] = useState(null);
  const booking = location.state?.booking || fetchedBooking;
  const paymentMethod =
    location.state?.paymentMethod && location.state?.paymentMethod !== "Selected payment method"
      ? location.state?.paymentMethod
      : booking?.paymentMethod || "Google Pay";

  const confirmationNumber =
    booking?.bookingId ||
    booking?.confirmationNumber ||
    bookingIdParam ||
    "CS-BK-2026-8472";
  const guestSummary = booking?.guestSummary || "2 Persons";
  const total = booking?.priceDetails?.total ?? booking?.amount ?? 540;
  const bookingLocation =
    booking?.experience?.location ||
    booking?.state ||
    "Chennai";

  const [locationName, setLocationName] = useState(bookingLocation);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [isCancelled, setIsCancelled] = useState(
    () => String(booking?.status || "").toUpperCase() === "CANCELLED"
  );
  const [cancelError, setCancelError] = useState("");
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancellationId] = useState("CN-2026-9182");

  useEffect(() => {
    if (location.state?.booking || !bookingIdParam) return;
    let active = true;
    getPlayBookingById(bookingIdParam)
      .then((res) => {
        if (!active || !res) return;
        const parts = String(res.bookingDetails || "").split("|").map((p) => p.trim()).filter(Boolean);
        setFetchedBooking({
          bookingId: res.bookingId,
          confirmationNumber: res.bookingId,
          status: res.status,
          bookingDate: res.bookingDate,
          bookingTime: parts[2] || "",
          guestSummary: parts[1] || "1 Booking",
          paymentMethod: parts[3] || "Online Payment",
          amount: Number(res.amount ?? 0),
          state: res.state,
          experience: {
            title: parts[0] || "Play Venue Booking",
            name: parts[0] || "Play Venue Booking",
            date: res.bookingDate,
            time: parts[2] || "",
            location: res.state || "Chennai",
          },
          priceDetails: {
            total: Number(res.amount ?? 0),
          },
          contact: {
            name: res.customerName,
            email: res.email,
            phone: res.mobileNumber,
            state: res.state,
          },
        });
        if (String(res.status || "").toUpperCase() === "CANCELLED") {
          setIsCancelled(true);
        }
      })
      .catch((err) => {
        console.warn("Unable to fetch play booking confirmation:", err);
      });
    return () => {
      active = false;
    };
  }, [location.state, bookingIdParam]);

  useEffect(() => {
    if (String(booking?.status || "").toUpperCase() === "CANCELLED") {
      setIsCancelled(true);
    }
  }, [booking?.status]);

  const formatPrice = (amount) => `₹${amount.toLocaleString("en-IN")}`;

  const displayExperience =
    booking?.experience?.title ||
    booking?.experience?.name ||
    booking?.experience?.experienceName ||
    "Prime Shuttlers Badminton Hub";

  const rawPlayDate = booking?.bookingDate || booking?.experience?.date;
  const displayDate =
    rawPlayDate && isPresentOrFutureDateStr(rawPlayDate)
      ? formatIsoOrDisplayDate(rawPlayDate)
      : getUpcomingDateDisplay(0);
  const displayTime =
    booking?.bookingTime || booking?.experience?.time || "06:00 PM - 07:00 PM (1 hr)";
  const displayPayment = paymentMethod;
  const displayTotal = formatPrice(total);

  useEffect(() => {
    let isMounted = true;

    async function loadLocation() {
      if (booking?.experience?.location) {
        const fetchedLocation = await getCurrentLocationName(booking.experience.location);
        if (isMounted && fetchedLocation) setLocationName(fetchedLocation);
      }
    }

    loadLocation();
    return () => {
      isMounted = false;
    };
  }, [booking]);

  const handleConfirmCancel = async () => {
    setCancelError("");
    setIsCancelling(true);
    try {
      await cancelPlayBooking(confirmationNumber);
      setIsCancelled(true);
      setIsCancelModalOpen(false);
    } catch (err) {
      console.error("Backend cancel error:", err);
      const errData = err?.response?.data;
      setCancelError(
        (typeof errData === "string" ? errData : errData?.message || errData?.error) ||
          "Unable to cancel booking right now. Please sign in and try again."
      );
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <main className="play-confirmation-page">
      <header className="pc-top-bar">
        <nav className="pc-breadcrumb" aria-label="Breadcrumb">
          <Link to="/home" className="pc-bc-link">Home</Link>
          <span className="pc-bc-sep">/</span>
          <Link to="/play/venues" className="pc-bc-link">Play</Link>
          <span className="pc-bc-sep">/</span>
          <span className="pc-bc-current">Booking Confirmation</span>
        </nav>
      </header>

      <section className="pc-main-card">
        <section className="pc-header-sec">
          <div className={`pc-success-circle ${isCancelled ? "cancelled" : ""}`}>
            {isCancelled ? <FiX className="pc-check-icon" /> : <FiCheck className="pc-check-icon" />}
          </div>
          <div className={`pc-confirmed-pill ${isCancelled ? "cancelled" : ""}`}>
            <FiShield className="pc-shield-icon" />
            <span>{isCancelled ? "Booking Cancelled" : "Booking Confirmed & Reserved"}</span>
          </div>
          <h1 className={`pc-success-title ${isCancelled ? "cancelled" : ""}`}>
            {isCancelled ? "Booking Cancelled" : "Booking confirmed"}
          </h1>
          <p className="pc-success-desc">
            {isCancelled
              ? `Your reservation has been cancelled. A refund of ${displayTotal} will be refunded to your original payment method within 5–7 business days.`
              : "Your reservation is confirmed. We have saved your booking details and sent the confirmation to your email."}
          </p>
        </section>

        {isCancelled && (
          <div className="confirmation-cancelled-banner">
            <span className="cancelled-banner-icon">ℹ️</span>
            <div>
              <strong>Cancellation Successful:</strong> Reference #{cancellationId}. Full refund of{" "}
              <strong>{displayTotal}</strong> initiated to {displayPayment}.
            </div>
          </div>
        )}

        <section className="pc-details-grid">
          <div className="pc-grid-cell">
            <span className="pc-cell-label">EXPERIENCE</span>
            <span className="pc-cell-value">{displayExperience}</span>
          </div>
          <div className="pc-grid-cell">
            <span className="pc-cell-label">CONFIRMATION NUMBER</span>
            <span className="pc-cell-value">{confirmationNumber}</span>
          </div>
          <div className="pc-grid-cell">
            <span className="pc-cell-label">DATE</span>
            <span className="pc-cell-value">{displayDate}</span>
          </div>
          <div className="pc-grid-cell">
            <span className="pc-cell-label">TIME</span>
            <span className="pc-cell-value">{displayTime}</span>
          </div>
          <div className="pc-grid-cell">
            <span className="pc-cell-label">GUESTS / SLOTS</span>
            <span className="pc-cell-value">{guestSummary}</span>
          </div>
          <div className="pc-grid-cell">
            <span className="pc-cell-label">LOCATION</span>
            <span className="pc-cell-value">{locationName}</span>
          </div>
          <div className="pc-grid-cell">
            <span className="pc-cell-label">PAYMENT METHOD</span>
            <span className="pc-cell-value">{displayPayment}</span>
          </div>
          <div className="pc-grid-cell">
            <span className="pc-cell-label">STATUS</span>
            <span className={`pc-cell-value ${isCancelled ? "cancelled" : ""}`}>
              {isCancelled ? "Cancelled (Refund Processing)" : booking?.status || "Confirmed"}
            </span>
          </div>
          <div className="pc-grid-cell highlight-total">
            <span className="pc-cell-label">TOTAL AMOUNT</span>
            <span className="pc-cell-value total-val">{displayTotal}</span>
          </div>
          <div className="pc-grid-cell shaded-empty" />
        </section>

        <section className="pc-checkin-alert-box">
          <p className="pc-checkin-text">
            <strong>✓ Booking Reminder:</strong> Please arrive 15 minutes before your selected time.
            Keep your confirmation number <strong>{confirmationNumber}</strong> ready when you arrive.
          </p>
        </section>

        <section className="pc-actions-row">
          <button
            type="button"
            className="pc-btn pc-btn-bookings"
            onClick={() => navigate("/play/my-bookings")}
          >
            <FiBookmark className="pc-btn-icon" />
            <span>Go to My Bookings</span>
          </button>
          <button
            type="button"
            className="pc-btn pc-btn-print"
            onClick={() => window.print()}
          >
            <span>Print Confirmation</span>
          </button>
          {!isCancelled && (
            <button
              type="button"
              className="pc-btn pc-btn-cancel"
              onClick={() => setIsCancelModalOpen(true)}
              disabled={isCancelling}
            >
              <span>Cancel Booking</span>
            </button>
          )}
          <button
            type="button"
            className="pc-btn pc-btn-explore"
            onClick={() => navigate("/play/venues")}
          >
            <span>Book Another Experience</span>
          </button>
        </section>
      </section>

      {/* Cancel Confirmation Modal matching screenshot */}
      {isCancelModalOpen && (
        <div
          className="cancel-modal-overlay"
          onClick={() => setIsCancelModalOpen(false)}
        >
          <div
            className="cancel-modal-card"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            {/* Top row with trash icon and close button */}
            <div className="cancel-modal-top-row">
              <div className="cancel-modal-trash-icon">
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#ef4444"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="3 6 5 6 21 6" />
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                  <line x1="10" y1="11" x2="10" y2="17" />
                  <line x1="14" y1="11" x2="14" y2="17" />
                </svg>
              </div>
              <button
                type="button"
                className="cancel-modal-close-btn"
                onClick={() => setIsCancelModalOpen(false)}
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            <h2 className="cancel-modal-title">Cancel Booking</h2>
            <p className="cancel-modal-question">Are you sure you want to cancel this booking?</p>
            <p className="cancel-modal-desc">
              This action will cancel your reservation for <strong>{displayExperience}</strong> on{" "}
              <strong>{displayDate}</strong>, from <strong>{displayTime}</strong>.
            </p>

            {/* Note alert box */}
            <div className="cancel-modal-alert-box">
              <div className="cancel-modal-alert-header">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#e11d48"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                <span>Please note:</span>
              </div>
              <ul className="cancel-modal-alert-list">
                <li>Your booking will be cancelled immediately.</li>
                <li>Amount paid will be refunded to your original payment method within 5–7 business days.</li>
                <li>You will receive a confirmation email once the cancellation is processed.</li>
              </ul>
            </div>

            {cancelError && (
              <p style={{ color: "#be123c", background: "#fff1f2", border: "1px solid #fecdd3", borderRadius: "8px", padding: "8px 12px", fontSize: "13px", margin: "10px 0 0" }}>
                {cancelError}
              </p>
            )}

            {/* Bottom Actions */}
            <div className="cancel-modal-actions">
              <button
                type="button"
                className="btn-keep-booking"
                onClick={() => setIsCancelModalOpen(false)}
                disabled={isCancelling}
              >
                Keep Booking
              </button>
              <button
                type="button"
                className="btn-confirm-cancel"
                onClick={handleConfirmCancel}
                disabled={isCancelling}
              >
                {isCancelling ? "Cancelling..." : "Yes, Cancel Booking"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default ConfirmationPage;
