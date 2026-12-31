import { useEffect } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { saveBooking } from "../../utils/bookingStorage";
import { getUpcomingDateDisplay, isPresentOrFutureDateStr, formatIsoOrDisplayDate } from "../../utils/eventSchedule";
import {
  HiOutlineCheckCircle,
  HiOutlineTicket,
  HiOutlinePrinter,
  HiOutlineX,
  HiOutlineCalendar,
  HiOutlineClock,
  HiOutlineLocationMarker,
  HiOutlineUser,
  HiOutlineCreditCard,
  HiOutlineShieldCheck,
  HiOutlineSparkles,
} from "react-icons/hi";

function ConfirmationPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const getSavedBooking = () => {
    try {
      return JSON.parse(sessionStorage.getItem("cityspace_current_booking") || "{}");
    } catch {
      return {};
    }
  };

  const savedBooking = getSavedBooking();
  const booking = location.state?.booking || savedBooking;

  useEffect(() => {
    if (booking && (booking.confirmationNumber || booking.experience || booking.event)) {
      saveBooking({
        ...booking,
        confirmationNumber: booking.confirmationNumber || `CS-2026-${Math.floor(100000 + Math.random() * 900000)}`,
        status: "Confirmed",
        event: booking.experience || booking.event,
      });
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [booking]);

  const paymentMethod =
    location.state?.paymentMethod ||
    booking?.paymentMethod ||
    "Credit / Debit Card";
  const confirmationNumber =
    booking?.confirmationNumber || `CS-2026-${Math.floor(100000 + Math.random() * 900000)}`;
  const guestSummary =
    booking?.guestSummary ||
    (booking?.ticketQuantity ? `${booking.ticketQuantity} Ticket(s) (${booking.ticketTier || "General"})` : "1 Ticket (General Access)");

  const total = booking?.priceDetails?.total ?? booking?.total ?? 999;
  const experienceTitle =
    booking?.event?.title ||
    booking?.experience?.title ||
    booking?.experience?.name ||
    booking?.title ||
    "CitySpace Live Experience";

  const bookingLocation =
    booking?.location ||
    booking?.event?.location ||
    booking?.experience?.location ||
    "Gurugram";

  const rawCandidateDate = booking?.bookingDate || booking?.date || booking?.event?.date;
  const displayDate =
    rawCandidateDate && isPresentOrFutureDateStr(rawCandidateDate)
      ? formatIsoOrDisplayDate(rawCandidateDate)
      : getUpcomingDateDisplay(0);
  const displayTime = booking?.bookingTime || booking?.time || booking?.event?.time || "05:30 PM";

  const attendeeName = booking?.attendee?.name || "Confirmed Attendee";
  const attendeeEmail = booking?.attendee?.email || "attendee@gmail.com";
  const attendeePhone = booking?.attendee?.phone || "";
  const confirmationMethods = booking?.confirmationMethods
    ? [
        booking.confirmationMethods.email
          ? `Email${attendeeEmail ? ` (${attendeeEmail})` : ""}`
          : null,
        booking.confirmationMethods.sms
          ? `SMS${attendeePhone ? ` (${attendeePhone})` : ""}`
          : null,
      ].filter(Boolean)
    : null;
  const transactionId = booking?.transactionId || `TXN-${Math.floor(10000000 + Math.random() * 90000000)}`;
  const paymentStatus = booking?.paymentStatus || (paymentMethod.includes("Venue") ? "Payable at Venue Counter" : "Paid & Confirmed");

  const formatPrice = (amount) => `₹${Number(amount || 0).toLocaleString("en-IN")}`;

  return (
    <main
      style={{
        minHeight: "100vh",
        backgroundColor: "#ffffff",
        backgroundImage: "linear-gradient(180deg, #ffffff 0%, #ffffff 26%, #ffffff 60%, #ffffff 100%)",
        padding: "36px 20px 80px",
        fontFamily: "var(--cs-font-body, 'Inter', sans-serif)",
        color: "#18181b",
        animation: "csPageFadeIn 0.35s cubic-bezier(0.16, 1, 0.3, 1) both",
      }}
    >
      <div
        style={{
          maxWidth: "880px",
          margin: "0 auto",
        }}
      >
        {/* Top Breadcrumb */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: "24px",
            flexWrap: "wrap",
            gap: "12px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "14px", color: "#71717a" }}>
            <Link to="/home" style={{ color: "#b45309", textDecoration: "none", fontWeight: 700 }}>Home</Link>
            <span>/</span>
            <Link to="/events" style={{ color: "#b45309", textDecoration: "none", fontWeight: 700 }}>Events</Link>
            <span>/</span>
            <span style={{ color: "#18181b", fontWeight: 700 }}>Booking Confirmation</span>
          </div>
          <Link
            to="/events/my-bookings"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "8px 18px",
              borderRadius: "999px",
              background: "#ffffff",
              border: "1px solid rgba(229, 169, 53, 0.32)",
              color: "#b45309",
              fontFamily: "var(--cs-font-heading, 'Plus Jakarta Sans', sans-serif)",
              fontWeight: 700,
              fontSize: "13px",
              textDecoration: "none",
              backdropFilter: "blur(10px)",
              boxShadow: "0 4px 15px rgba(24, 24, 27, 0.1)",
            }}
          >
            🎟️ View In My Bookings →
          </Link>
        </div>

                {/* Confirmation Separated Cards Stack */}
        <section
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "24px",
            background: "transparent",
            border: "none",
            boxShadow: "none",
            padding: 0,
            color: "#18181b",
          }}
        >
          {/* Card 1: Success Status Card */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid rgba(24, 24, 27, 0.12)",
              borderRadius: "24px",
              boxShadow: "0 20px 50px rgba(24, 24, 27, 0.1)",
              padding: "40px 32px 34px",
              textAlign: "center",
              color: "#18181b",
            }}
          >
            {/* Celebratory Monkey Success Mascot */}
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                margin: "0 auto 16px",
              }}
            >
              <img
                src="/images/light-green-tick.webp"
                alt="Booking Confirmed"
                style={{
                  width: "165px",
                  height: "auto",
                  maxWidth: "100%",
                  objectFit: "contain",
                  filter: "drop-shadow(0 12px 28px rgba(255, 200, 87, 0.4))",
                }}
              />
            </div>

            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "6px 16px",
                borderRadius: "999px",
                background: "rgba(255, 200, 87, 0.16)",
                color: "#b45309",
                border: "1px solid rgba(229, 169, 53, 0.35)",
                fontWeight: 800,
                fontSize: "13px",
                marginBottom: "16px",
              }}
            >
              <HiOutlineShieldCheck style={{ fontSize: "16px" }} />
              <span>Booking Confirmed &amp; Reserved</span>
            </div>

            <h1 style={{ margin: "0 0 10px", fontSize: "2.4rem", fontFamily: "var(--cs-font-heading, 'Plus Jakarta Sans', sans-serif)", color: "#18181b", fontWeight: 800, letterSpacing: "-0.02em" }}>
              {paymentMethod.includes("Venue") ? "Tickets Reserved (Pay at Venue)!" : "Payment Successful & Tickets Confirmed!"}
            </h1>
            <p style={{ maxWidth: "580px", margin: "0 auto", color: "#3f3f46", lineHeight: 1.6, fontSize: "1.05rem" }}>
              {confirmationMethods
                ? <>Your digital pass has been generated. Your selected confirmation methods are <strong style={{ color: "#b45309" }}>{confirmationMethods.join(" and ")}</strong>.</>
                : <>Your digital pass has been generated. Confirmation details and admission pass have been sent to <strong style={{ color: "#b45309" }}>{attendeeEmail}</strong>.</>}
            </p>
          </div>

          {/* Card 2: Digital Pass Ticket View */}
          <div
            style={{
              background: "linear-gradient(135deg, #ffffff 0%, #ffffff 100%)",
              border: "1px solid rgba(24, 24, 27, 0.14)",
              borderRadius: "24px",
              padding: "28px 30px",
              color: "#18181b",
              textAlign: "left",
              display: "grid",
              gridTemplateColumns: "1fr auto",
              gap: "24px",
              alignItems: "center",
              boxShadow: "0 20px 50px rgba(24, 24, 27, 0.1)",
            }}
          >
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "10px" }}>
                <span style={{ fontSize: "11px", fontWeight: 800, letterSpacing: "0.1em", textTransform: "uppercase", background: "rgba(255, 200, 87, 0.16)", color: "#b45309", border: "1px solid rgba(229, 169, 53, 0.35)", padding: "4px 10px", borderRadius: "999px" }}>
                  Digital Admission Pass
                </span>
                <span style={{ fontSize: "12px", color: "#b45309", fontWeight: 700 }}>Pass ID: {confirmationNumber}</span>
              </div>
              <h2 style={{ margin: "0 0 10px", fontSize: "1.5rem", fontFamily: "var(--cs-font-heading, 'Plus Jakarta Sans', sans-serif)", color: "#18181b", fontWeight: 800 }}>
                {experienceTitle}
              </h2>
              <div style={{ display: "grid", gap: "8px", color: "#3f3f46", fontSize: "14px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <HiOutlineCalendar style={{ color: "#b45309", fontSize: "16px" }} />
                  <strong style={{ color: "#18181b" }}>{displayDate}</strong>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <HiOutlineClock style={{ color: "#b45309", fontSize: "16px" }} />
                  <strong style={{ color: "#18181b" }}>{displayTime}</strong>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <HiOutlineLocationMarker style={{ color: "#b45309", fontSize: "16px" }} />
                  <span>{bookingLocation}</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <HiOutlineUser style={{ color: "#b45309", fontSize: "16px" }} />
                  <span>Attendee: <strong style={{ color: "#18181b" }}>{attendeeName}</strong> ({guestSummary})</span>
                </div>
              </div>
            </div>

            <div
              style={{
                background: "#ffffff",
                padding: "12px",
                borderRadius: "16px",
                textAlign: "center",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "6px",
                border: "2px solid #ffc857",
                boxShadow: "0 0 20px rgba(255, 200, 87, 0.25)",
              }}
            >
              <QRCodeSVG
                value={`CITYSPACE-TICKET:${confirmationNumber}|${experienceTitle}|${attendeeName}|${displayDate}|${displayTime}`}
                size={110}
                level="M"
                includeMargin={false}
              />
              <span style={{ color: "#0f172a", fontSize: "10.5px", fontWeight: 800, letterSpacing: "0.04em" }}>
                Scan at Arena
              </span>
            </div>
          </div>

          {/* Card 3: Breakdown Grid Card */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid rgba(24, 24, 27, 0.12)",
              borderRadius: "24px",
              padding: "28px 30px",
              boxShadow: "0 20px 50px rgba(24, 24, 27, 0.1)",
              textAlign: "left",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "18px" }}>
              <span style={{ fontSize: "20px" }}>📋</span>
              <h2 style={{ margin: 0, fontSize: "1.3rem", fontFamily: "var(--cs-font-heading, 'Plus Jakarta Sans', sans-serif)", fontWeight: 800, color: "#18181b", letterSpacing: "-0.01em" }}>
                Booking Details &amp; Summary
              </h2>
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(2, 1fr)",
                gap: "1px",
                background: "rgba(24, 24, 27, 0.1)",
                border: "1px solid rgba(24, 24, 27, 0.1)",
                borderRadius: "18px",
                overflow: "hidden",
                textAlign: "left",
              }}
            >
              {[
                ["Experience", experienceTitle],
                ["Confirmation ID", confirmationNumber],
                ["Scheduled Date", displayDate],
                ["Scheduled Time", displayTime],
                ["Passes & Tier", guestSummary],
                ["Primary Attendee", `${attendeeName} (${attendeeEmail})`],
                ["Venue Location", bookingLocation],
                ["Payment Method", paymentMethod],
                ["Transaction Ref", transactionId],
                ["Status", paymentStatus],
                ["Total Amount", formatPrice(total)],
              ].map(([label, value]) => (
                <div key={label} style={{ background: "#ffffff", padding: "16px 20px" }}>
                  <div style={{ color: "#b45309", fontFamily: "var(--cs-font-heading, 'Plus Jakarta Sans', sans-serif)", fontSize: "11.5px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "5px" }}>
                    {label}
                  </div>
                  <strong style={{ color: "#18181b", fontSize: "14px", wordBreak: "break-word" }}>{value}</strong>
                </div>
              ))}
            </div>
          </div>

          {/* Card 4: Entry Information Note Card */}
          <div
            style={{
              padding: "20px 24px",
              borderRadius: "20px",
              background: paymentMethod.includes("Venue") ? "#fef3c7" : "#ffffff",
              border: paymentMethod.includes("Venue") ? "1px solid rgba(217, 119, 6, 0.35)" : "1px solid rgba(229, 169, 53, 0.28)",
              color: paymentMethod.includes("Venue") ? "#92400e" : "#3f3f46",
              lineHeight: 1.6,
              fontSize: "14px",
              textAlign: "left",
              boxShadow: "0 12px 32px rgba(24, 24, 27, 0.08)",
            }}
          >
            {paymentMethod.includes("Venue") ? (
              <span>
                📍 <strong>Pay at Box Office Counter:</strong> Please arrive at <strong>{bookingLocation}</strong> 30 minutes before <strong>{displayTime}</strong>. Present your Confirmation ID <strong>{confirmationNumber}</strong> and complete payment of <strong>{formatPrice(total)}</strong> to collect entry wristbands.
              </span>
            ) : (
              <span>
                ✓ <strong>Digital Check-in:</strong> Please arrive at <strong>{bookingLocation}</strong> at least 20 minutes before <strong>{displayTime}</strong>. Keep your digital pass or confirmation number <strong>{confirmationNumber}</strong> ready on your mobile screen.
              </span>
            )}
          </div>

          {/* Card 5: Action CTAs Card */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid rgba(24, 24, 27, 0.12)",
              borderRadius: "20px",
              padding: "20px 24px",
              display: "flex",
              justifyContent: "center",
              gap: "14px",
              flexWrap: "wrap",
              boxShadow: "0 12px 32px rgba(24, 24, 27, 0.08)",
            }}
          >
            <button
              type="button"
              onClick={() => navigate("/events/my-bookings")}
              style={{
                border: "none",
                background: "linear-gradient(135deg, #ffc857, #e5a935)",
                color: "#18181b",
                padding: "14px 24px",
                borderRadius: "999px",
                fontFamily: "var(--cs-font-heading, 'Plus Jakarta Sans', sans-serif)",
                fontWeight: 800,
                fontSize: "14px",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                boxShadow: "0 6px 20px rgba(255, 200, 87, 0.28)",
                transition: "all 0.2s ease",
              }}
            >
              <HiOutlineTicket />
              <span>Go to My Bookings</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              style={{
                border: "1px solid rgba(24, 24, 27, 0.18)",
                background: "#ffffff",
                color: "#18181b",
                padding: "14px 22px",
                borderRadius: "999px",
                fontFamily: "var(--cs-font-heading, 'Plus Jakarta Sans', sans-serif)",
                fontWeight: 700,
                fontSize: "14px",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <HiOutlinePrinter />
              <span>Print / Save Pass</span>
            </button>

            <button
              type="button"
              onClick={() =>
                navigate(`/events/cancellation?bookingId=${confirmationNumber}`, {
                  state: { bookingId: confirmationNumber },
                })
              }
              style={{
                border: "1px solid rgba(225, 29, 72, 0.3)",
                background: "rgba(225, 29, 72, 0.08)",
                color: "#be123c",
                padding: "14px 22px",
                borderRadius: "999px",
                fontFamily: "var(--cs-font-heading, 'Plus Jakarta Sans', sans-serif)",
                fontWeight: 700,
                fontSize: "14px",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <HiOutlineX />
              <span>Cancel / Manage</span>
            </button>

            <button
              type="button"
              onClick={() => navigate("/events")}
              style={{
                border: "1px solid rgba(229, 169, 53, 0.35)",
                background: "rgba(255, 200, 87, 0.14)",
                color: "#b45309",
                padding: "14px 24px",
                borderRadius: "999px",
                fontFamily: "var(--cs-font-heading, 'Plus Jakarta Sans', sans-serif)",
                fontWeight: 700,
                fontSize: "14px",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                boxShadow: "0 6px 20px rgba(255, 200, 87, 0.18)",
              }}
            >
              <HiOutlineSparkles />
              <span>Explore More Events</span>
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}

export default ConfirmationPage;
