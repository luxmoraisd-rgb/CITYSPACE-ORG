import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  FiArrowLeft,
  FiArrowRight,
  FiCalendar,
  FiCheck,
  FiClock,
  FiMapPin,
  FiShield,
  FiUsers,
} from "react-icons/fi";
import { formatIsoOrDisplayDate } from "../../utils/eventSchedule";
import "./PlayBookingPage.css";

function readSavedBooking() {
  try {
    return JSON.parse(sessionStorage.getItem("cityspace_current_booking") || "null");
  } catch (error) {
    console.error("Unable to read the saved Play booking:", error);
    return null;
  }
}

export default function PlayBookingPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [savedBooking] = useState(readSavedBooking);
  const booking = location.state?.booking || savedBooking;
  const experience = booking?.experience || {};

  if (!booking?.isPlayGame && !experience?.isPlayGame && !experience?.isPlayVenue) {
    return (
      <main className="pbp-page">
        <section className="pbp-empty-card">
          <h1>Choose a venue to start your booking</h1>
          <p>Select a venue and time slot first. Your booking details will appear here.</p>
          <button type="button" className="pbp-primary-btn" onClick={() => navigate("/play/venues")}>
            Browse Play venues <FiArrowRight />
          </button>
        </section>
      </main>
    );
  }

  const rawDate = booking.bookingDate || booking.bookingDateIso || experience.date;
  const dateLabel = rawDate ? formatIsoOrDisplayDate(rawDate) : "Not selected";
  const timeLabel = booking.bookingTime || experience.time || "Not selected";
  const locationLabel = experience.location || booking.location || "Location not provided";
  const durationLabel = booking.durationHours
    ? `${booking.durationHours} hour${Number(booking.durationHours) === 1 ? "" : "s"}`
    : experience.duration || "Not specified";
  const courtLabel = experience.courts || booking.courtName || "Court selection";
  const guestLabel = booking.guestSummary || courtLabel;
  const amount = Number(
    booking.priceDetails?.total ?? booking.amount ?? experience.priceNum ?? experience.price
  );
  const hasAmount = Number.isFinite(amount) && amount > 0;
  const formattedAmount = hasAmount ? `₹${amount.toLocaleString("en-IN")}` : "Price unavailable";
  const experienceTitle = experience.title || experience.name || "Play venue booking";
  const experienceImage = experience.image || "";

  const continueToPayment = () => {
    navigate("/play/payment", {
      state: {
        booking,
        ...booking,
      },
    });
  };

  return (
    <main className="pbp-page">
      <header className="pbp-header">
        <button type="button" className="pbp-back-btn" onClick={() => navigate(-1)}>
          <FiArrowLeft />
          <span>Back</span>
        </button>
        <nav className="pbp-breadcrumb" aria-label="Breadcrumb">
          <Link to="/home">Home</Link>
          <span>/</span>
          <Link to="/play/venues">Play</Link>
          <span>/</span>
          <span aria-current="page">Booking details</span>
        </nav>
        <Link to="/play/my-bookings" className="pbp-bookings-link">My Play Bookings</Link>
      </header>

      <section className="pbp-intro">
        <div className="pbp-step-label"><FiCheck /> Booking details</div>
        <h1>Review your Play booking</h1>
        <p>Check your venue, selected slot and total before continuing to payment.</p>
      </section>

      <div className="pbp-layout">
        <section className="pbp-details-card">
          <div className="pbp-venue-card">
            {experienceImage ? (
              <img src={experienceImage} alt={experienceTitle} className="pbp-venue-image" />
            ) : (
              <div className="pbp-image-placeholder" aria-hidden="true">PLAY</div>
            )}
            <div className="pbp-venue-copy">
              <span className="pbp-category">{experience.sportName || experience.category || "PLAY VENUE"}</span>
              <h2>{experienceTitle}</h2>
              <p><FiMapPin /> {locationLabel}</p>
            </div>
          </div>

          <div className="pbp-details-heading">
            <h2>Booking information</h2>
            <button type="button" onClick={() => navigate(-1)}>Edit selection</button>
          </div>
          <div className="pbp-info-grid">
            <div className="pbp-info-item">
              <FiCalendar />
              <div><span>Date</span><strong>{dateLabel}</strong></div>
            </div>
            <div className="pbp-info-item">
              <FiClock />
              <div><span>Time slot</span><strong>{timeLabel}</strong></div>
            </div>
            <div className="pbp-info-item">
              <FiUsers />
              <div><span>Court / players</span><strong>{guestLabel}</strong></div>
            </div>
            <div className="pbp-info-item">
              <FiClock />
              <div><span>Duration</span><strong>{durationLabel}</strong></div>
            </div>
          </div>

          <div className="pbp-secure-note">
            <FiShield />
            <span>Your selected time and venue will be included with your booking.</span>
          </div>
        </section>

        <aside className="pbp-summary-card">
          <h2>Booking summary</h2>
          <div className="pbp-summary-row">
            <span>Venue</span>
            <strong>{experienceTitle}</strong>
          </div>
          <div className="pbp-summary-row">
            <span>Reservation</span>
            <strong>{guestLabel}</strong>
          </div>
          {booking.priceDetails?.taxesAndFees != null && (
            <div className="pbp-summary-row">
              <span>Taxes & fees</span>
              <strong>₹{Number(booking.priceDetails.taxesAndFees).toLocaleString("en-IN")}</strong>
            </div>
          )}
          <div className="pbp-total-row">
            <span>Total</span>
            <strong>{formattedAmount}</strong>
          </div>
          <button
            type="button"
            className="pbp-primary-btn pbp-continue-btn"
            onClick={continueToPayment}
            disabled={!hasAmount}
          >
            Continue to payment <FiArrowRight />
          </button>
          {!hasAmount && <p className="pbp-price-error">The venue price is unavailable. Go back and select a valid time slot.</p>}
          <p className="pbp-payment-note">You can review your payment method on the next step.</p>
        </aside>
      </div>
    </main>
  );
}
