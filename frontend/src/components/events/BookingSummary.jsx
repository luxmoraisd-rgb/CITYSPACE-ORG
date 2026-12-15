import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import "./Booking summary.css";
import bookingData from "./BookingData.json"; 
import SummarySteps from "./BookingSteps";
import { getCurrentLocationName } from "../../utils/location";
import { parseEventDateTime } from "./Eventdetail";
import { isPresentOrFutureDateStr } from "../../utils/eventSchedule";

// Booking Summary

function BookingSummary() {
  const location = useLocation();
  const navigate = useNavigate();

  const getSavedBooking = () => {
    try {
      return JSON.parse(sessionStorage.getItem("cityspace_current_booking") || "{}");
    } catch {
      return {};
    }
  };

  const savedBooking = getSavedBooking();
  const experience =
    location.state?.experience ||
    savedBooking.experience ||
    null;
  const experienceData = experience || {};

  const rawBookingDate =
    [location.state?.bookingDate, savedBooking.bookingDate, experienceData.date].find(
      (d) => d && isPresentOrFutureDateStr(d)
    ) || "";

  const parsed = rawBookingDate ? parseEventDateTime(rawBookingDate) : {};
  const bookingDate = parsed.datePart;
  const bookingTime =
    location.state?.bookingTime ||
    savedBooking.bookingTime ||
    experienceData.time ||
    parsed.timePart ||
    "";

  const guestSelection = location.state?.guests || savedBooking.guests || {};

  const [currentStep, setCurrentStep] = useState(4);
  const summary = bookingData.bookingSummary;
  const steps = bookingData.bookingSteps;
  const actions = bookingData.actions;

  const adultCount = Number(guestSelection.adult) || 0;
  const childCount = Number(guestSelection.child) || 0;
  const infantCount = Number(guestSelection.infant) || 0;
  const parsePrice = (value) => {
    if (value == null || String(value).trim() === "") return null;
    const price = Number(String(value).replace(/[^\d.]/g, ""));
    return Number.isFinite(price) ? price : null;
  };
  const adultPrice = [
    parsePrice(experienceData.singleTicketPrice),
    experienceData.ticketQuantity && experienceData.totalPrice
      ? parsePrice(experienceData.totalPrice / experienceData.ticketQuantity)
      : null,
    parsePrice(experienceData.priceValue),
    parsePrice(experienceData.price),
  ].find((price) => price !== null) ?? null;
  const childPrice = adultPrice === null ? null : Math.round(adultPrice * 0.6);
  const infantPrice = 0;

  const savedPriceDetails = location.state?.priceDetails || savedBooking.priceDetails || {};
  const itemDefinitions = savedPriceDetails.items || [
    adultCount > 0 && adultPrice !== null
      ? { label: `${adultCount} × Adult`, amount: adultCount * adultPrice }
      : null,
    childCount > 0 && childPrice !== null
      ? { label: `${childCount} × Child`, amount: childCount * childPrice }
      : null,
    infantCount > 0
      ? { label: `${infantCount} × Infant`, amount: infantCount * infantPrice }
      : null,
  ].filter(Boolean);

  const subtotal = savedPriceDetails.subtotal ?? itemDefinitions.reduce((sum, item) => sum + item.amount, 0);
  const taxesAndFees = savedPriceDetails.taxesAndFees ?? Math.round(subtotal * 0.09);
  const total = savedPriceDetails.total ?? subtotal + taxesAndFees;

  const priceDetails = {
    items: itemDefinitions,
    subtotal,
    taxesAndFees,
    total,
  };

  const activeStep = steps.find((step) => step.id === currentStep) || steps[3];

  const guestSummary =
    location.state?.guestSummary ||
    savedBooking.guestSummary ||
    [
      adultCount > 0 ? `${adultCount} Adult${adultCount > 1 ? "s" : ""}` : null,
      childCount > 0 ? `${childCount} Child${childCount > 1 ? "ren" : ""}` : null,
      infantCount > 0 ? `${infantCount} Infant${infantCount > 1 ? "s" : ""}` : null,
    ]
      .filter(Boolean)
      .join(" · ");

  const locationName =
    experienceData.location ||
    savedBooking.location ||
    "";

  const handleContinue = () => {
    const bookingPayload = {
      ...savedBooking,
      experience: {
        ...experience,
        title: experience.title || experience.name,
        name: experience.name || experience.title,
        date: bookingDate,
        time: bookingTime,
        location: locationName,
      },
      guests: { adult: adultCount, child: childCount, infant: infantCount },
      guestSummary,
      priceDetails,
      bookingDate,
      bookingTime,
    };

    sessionStorage.setItem("cityspace_current_booking", JSON.stringify(bookingPayload));

    navigate("/payment", {
      state: {
        booking: bookingPayload,
      },
    });
  };

  const handleStepClick = (stepId) => {
    const payload = {
      ...savedBooking,
      experience,
      guests: guestSelection,
      guestSummary,
      priceDetails,
      bookingDate,
      bookingTime,
    };
    if (stepId === 1) {
      if (experience?.id) {
        navigate(`/events/${experience.id}`, { state: payload });
      } else {
        navigate("/events");
      }
    } else if (stepId === 2) {
      navigate("/date-time", { state: payload });
    } else if (stepId === 3) {
      navigate("/tickets", { state: payload });
    } else if (stepId === 4) {
      setCurrentStep(4);
    } else if (stepId === 5) {
      handleContinue();
    }
  };

  if (!experience?.id && !experience?.title && !experience?.name) {
    return (
      <div className="booking-page">
        <div className="booking-empty-state">
          <h1>No booking details found</h1>
          <p>Select an experience before reviewing your booking.</p>
          <Link to="/events">Browse events</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="booking-page">
      <BookingHeading summary={summary} description={activeStep.description} />

      <div className="booking-layout">
        <SummarySteps steps={steps} currentStep={currentStep} setCurrentStep={handleStepClick} />

        <BookingCard
          experience={{
            ...experience,
            title: experience.title || experience.name,
            date: bookingDate,
            time: bookingTime,
            location: locationName,
            guests: { adults: adultCount + childCount + infantCount },
            guestSummary,
          }}
        />

        <PriceDetails
          priceDetails={priceDetails}
          action={actions.continueButton}
          onContinue={handleContinue}
          currentStep={currentStep}
        />
      </div>
    </div>
  );
}


// -------------------------
// Heading
// -------------------------

function BookingHeading({ summary, description }) {

  return (
    <div className="booking-heading">

      <div className="step-badge">
        {summary.stepNumber} {summary.stepTitle}
      </div>

      <h1>
        {summary.title}
      </h1>

      <p>
        {summary.subtitle}
      </p>

      <div className="step-description">
        {description}
      </div>

    </div>
  );
}



// -------------------------
// Booking Card
// -------------------------

function BookingCard({ experience }) {
  const dateTime = [experience.date, experience.time].filter(Boolean).join(" · ");
  const guestAndLocation = [experience.guestSummary, experience.location]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="booking-card">
      <div
        className="experience-image"
        style={{
          background: experience.image ? "#ffffff" : "#ffffff",
          border: "1px solid rgba(24, 24, 27, 0.12)",
          borderRadius: "20px",
          position: "relative",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: experience.image ? "0" : "30px 45px",
          height: experience.image ? "190px" : "auto",
          overflow: "hidden",
        }}
      >
        {experience.image ? (
          <img
            src={experience.image}
            alt={experience.title || "Experience"}
            style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
          />
        ) : (
          <>
            <div className="food-icon" style={{ fontSize: "42px" }}>🎟️</div>
            <div
              className="image-shape"
              style={{
                background: "#ffffff",
                border: "1px solid rgba(229, 169, 53, 0.28)",
                borderRadius: "16px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "8px 16px",
              }}
            >
              <span style={{ fontSize: "12px", fontWeight: 700, color: "#b45309", letterSpacing: "0.05em" }}>
                EVENT PASS
              </span>
            </div>
          </>
        )}
      </div>

      <div className="booking-info">
        <h2>{experience.title}</h2>
        {dateTime && <p>{dateTime}</p>}
        {guestAndLocation && <p>{guestAndLocation}</p>}
      </div>
    </div>
  );
}



// -------------------------
// Price Details
// -------------------------

function PriceDetails({
  priceDetails,
  action,
  onContinue,
  currentStep
}) {
  const formatPrice = (amount) => `₹${amount.toLocaleString("en-IN")}`;

  return (
    <div className="price-card">
      <h3>Price details</h3>

      {priceDetails.items.map((item, index) => (
        <div className="price-row" key={`${item.label}-${index}`}>
          <span>{item.label}</span>
          <span>{formatPrice(item.amount)}</span>
        </div>
      ))}

      <div className="price-row">
        <span>Taxes & fees</span>
        <span>{formatPrice(priceDetails.taxesAndFees)}</span>
      </div>

      <div className="divider"></div>

      <div className="total-row">
        <span>Total</span>
        <strong>{formatPrice(priceDetails.total)}</strong>
      </div>

      <button className="continue-btn" onClick={onContinue}>
        {currentStep === 4 ? action.label : "Continue"}
      </button>
    </div>
  );
}


export default BookingSummary;