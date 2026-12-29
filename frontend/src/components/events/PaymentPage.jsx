import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { executeEventBookingAndPayment } from "../../api/eventsApi";
import { isUserLoggedIn, requireAuthForBooking } from "../../utils/authCheck";
import { saveBooking } from "../../utils/bookingStorage";
import { parseEventDateTime } from "./Eventdetail";
import { getUpcomingDateDisplay, isPresentOrFutureDateStr } from "../../utils/eventSchedule";

const paymentMethods = [
  { id: "upi", label: "UPI / Fast Pay", icon: "⚡" },
  { id: "credit-card", label: "Credit or Debit Card", icon: "💳" },
  { id: "netbanking", label: "Net Banking", icon: "🏦" },
  { id: "cod", label: "Pay at Venue", icon: "📍" },
];
const months = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const expiryYears = Array.from({ length: 20 }, (_, index) => new Date().getFullYear() + index);

function PaymentPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [selectedMethod, setSelectedMethod] = useState("upi");
  const [cardholderName, setCardholderName] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [upiId, setUpiId] = useState("");
  const [selectedBank, setSelectedBank] = useState("HDFC Bank");
  const [billingEmail, setBillingEmail] = useState(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem("cityspace_current_booking") || "{}");
      const user = JSON.parse(localStorage.getItem("cityspace_user") || "null");
      return saved?.attendee?.email || saved?.contact?.email || user?.email || "";
    } catch {
      return "";
    }
  });
  const [billingPhone, setBillingPhone] = useState(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem("cityspace_current_booking") || "{}");
      const user = JSON.parse(localStorage.getItem("cityspace_user") || "null");
      const raw = saved?.attendee?.phone || saved?.contact?.phone || user?.phoneno || user?.mobile || user?.phone || "";
      return String(raw).replace(/\D/g, "").slice(-10);
    } catch {
      return "";
    }
  });
  const [billingAddress, setBillingAddress] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentError, setPaymentError] = useState("");

  const selectedMethodObj = paymentMethods.find((method) => method.id === selectedMethod);
  const selectedMethodLabel = selectedMethodObj ? selectedMethodObj.label : "UPI / Fast Pay";

  const isCardPayment = selectedMethod === "credit-card";
  const isNetBanking = selectedMethod === "netbanking";
  const getSavedBooking = () => {
    try {
      return JSON.parse(sessionStorage.getItem("cityspace_current_booking") || "{}");
    } catch {
      return {};
    }
  };

  const savedBooking = getSavedBooking();
  const rawBooking = location.state?.booking || (location.state?.experience ? location.state : null) || savedBooking;
  const experience =
    rawBooking?.experience ||
    (rawBooking?.title ? rawBooking : null) || {
      title: "Dandiya Raas Utsav 2.0 | Gurugram",
      name: "Dandiya Raas Utsav 2.0 | Gurugram",
      date: getUpcomingDateDisplay(0),
      time: "7:30 PM",
      location: "M3M 65th Avenue, Sector 65, Gurugram",
    };

  const defaultQty = Number(experience?.ticketQuantity) || Number(rawBooking?.guests?.adult) || 1;
  const defaultUnitPrice =
    Number(experience?.singleTicketPrice) ||
    Number(experience?.priceValue) ||
    Number(String(experience?.price || "").replace(/[^0-9]/g, "")) ||
    799;
  const fallbackSubtotal = Number(experience?.totalPrice) || defaultUnitPrice * defaultQty;
  const fallbackTaxes = Math.round(fallbackSubtotal * 0.09);

  const priceDetails = rawBooking?.priceDetails || {
    subtotal: fallbackSubtotal,
    taxesAndFees: fallbackTaxes,
    total: fallbackSubtotal + fallbackTaxes,
  };

  const guestSummary =
    rawBooking?.guestSummary ||
    `${defaultQty} Ticket${defaultQty > 1 ? "s" : ""}${experience?.tierName ? ` (${experience.tierName})` : ""}`;

  const booking = {
    ...rawBooking,
    experience,
    priceDetails,
    guestSummary,
  };

  const bookingLocation =
    booking.experience?.location ||
    rawBooking?.location ||
    experience?.location ||
    "Gurugram";
  const locationName = bookingLocation;

  const rawDate =
    [booking.bookingDate, experience?.date].find((d) => d && isPresentOrFutureDateStr(d)) ||
    getUpcomingDateDisplay(0);
  const parsed = parseEventDateTime(rawDate);
  const displayDate = parsed.datePart;
  const displayTime = booking.bookingTime || experience?.time || parsed.timePart || "05:00 PM";

  const formatPrice = (amount) => `₹${(amount || 0).toLocaleString("en-IN")}`;

  return (
    <main
      className="payment-page"
      style={{
        minHeight: "100vh",
        background: "linear-gradient(180deg, #ffffff 0%, #ffffff 26%, #ffffff 60%, #ffffff 100%)",
        padding: "28px",
        fontFamily: "var(--cs-font-body, 'Inter', sans-serif)",
        color: "#18181b",
        animation: "csPageFadeIn 0.35s cubic-bezier(0.16, 1, 0.3, 1) both",
      }}
    >
      <div
        style={{
          maxWidth: "1220px",
          margin: "0 auto",
          minHeight: "calc(100vh - 56px)",
          display: "grid",
          gridTemplateColumns: "0.95fr 1.35fr",
          gap: "24px",
        }}
      >
        <aside
          style={{
            background: "#ffffff",
            borderRadius: "24px",
            border: "1px solid rgba(24, 24, 27, 0.12)",
            boxShadow: "0 20px 50px rgba(24, 24, 27, 0.1)",
            padding: "26px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          <div>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                padding: "8px 16px",
                background: "rgba(255, 200, 87, 0.14)",
                border: "1px solid rgba(229, 169, 53, 0.32)",
                borderRadius: "999px",
                color: "#b45309",
                fontFamily: "var(--cs-font-heading, 'Plus Jakarta Sans', sans-serif)",
                fontWeight: 700,
                fontSize: "13px",
                marginBottom: "18px",
              }}
            >
              05 Payment
            </div>

            <h1 style={{ margin: "0 0 10px", fontSize: "2.2rem", fontFamily: "var(--cs-font-heading, 'Plus Jakarta Sans', sans-serif)", color: "#18181b", letterSpacing: "-0.02em" }}>Secure checkout</h1>
            <p style={{ margin: 0, color: "#71717a", lineHeight: 1.6, fontSize: "1rem" }}>
              Confirm your reservation and complete the payment for your upcoming experience.
            </p>

            <div
              style={{
                marginTop: "24px",
                background: "#ffffff",
                borderRadius: "20px",
                padding: "20px",
                border: "1px solid rgba(24, 24, 27, 0.12)",
                boxShadow: "0 8px 24px rgba(24, 24, 27, 0.06)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "18px" }}>
                <div>
                  <div style={{ color: "#b45309", fontFamily: "var(--cs-font-heading, 'Plus Jakarta Sans', sans-serif)", fontSize: "12px", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase" }}>
                    Experience
                  </div>
                  <h2 style={{ margin: "8px 0 0", fontSize: "1.5rem", fontFamily: "var(--cs-font-heading, 'Plus Jakarta Sans', sans-serif)", color: "#18181b" }}>
                    {booking?.experience?.title || booking?.experience?.name || "Experience Reservation"}
                  </h2>
                </div>
                <div
                  style={{
                    width: "52px",
                    height: "52px",
                    borderRadius: "16px",
                    background: "rgba(255, 200, 87, 0.14)",
                    border: "1px solid rgba(229, 169, 53, 0.28)",
                    display: "grid",
                    placeItems: "center",
                    fontSize: "26px",
                  }}
                >
                  🎟️
                </div>
              </div>

              <div style={{ display: "grid", gap: "12px", color: "#3f3f46" }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "#71717a" }}>Date</span>
                  <strong style={{ color: "#18181b" }}>{displayDate}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "#71717a" }}>Time</span>
                  <strong style={{ color: "#18181b" }}>{displayTime}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "#71717a" }}>Guests</span>
                  <strong style={{ color: "#18181b" }}>{guestSummary}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "#71717a" }}>Location</span>
                  <strong style={{ color: "#18181b" }}>{locationName}</strong>
                </div>
              </div>
            </div>
          </div>

          <div
            style={{
              marginTop: "24px",
              background: "#ffffff",
              borderRadius: "18px",
              border: "1px solid rgba(24, 24, 27, 0.12)",
              padding: "18px",
              boxShadow: "0 4px 16px rgba(24, 24, 27, 0.06)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "12px" }}>
              <span style={{ color: "#71717a" }}>Subtotal</span>
              <strong style={{ color: "#18181b" }}>{formatPrice(priceDetails.subtotal)}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "12px" }}>
              <span style={{ color: "#71717a" }}>Taxes & fees</span>
              <strong style={{ color: "#18181b" }}>{formatPrice(priceDetails.taxesAndFees)}</strong>
            </div>
            <div style={{ borderTop: "1px solid rgba(24, 24, 27, 0.12)", margin: "14px 0 10px", paddingTop: "14px" }} />
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "1.1rem" }}>
              <span style={{ fontWeight: 700, color: "#18181b" }}>Total</span>
              <strong style={{ color: "#b45309" }}>{formatPrice(priceDetails.total)}</strong>
            </div>
          </div>
        </aside>

        <section
          style={{
            background: "#ffffff",
            borderRadius: "24px",
            border: "1px solid rgba(24, 24, 27, 0.12)",
            boxShadow: "0 20px 50px rgba(24, 24, 27, 0.1)",
            padding: "28px 30px",
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "22px" }}>
            <div style={{ width: "10px", height: "10px", borderRadius: "50%", background: "#ffc857", boxShadow: "0 0 10px rgba(255, 200, 87, 0.5)" }} />
            <span style={{ fontWeight: 700, fontFamily: "var(--cs-font-heading, 'Plus Jakarta Sans', sans-serif)", color: "#18181b" }}>Payment details</span>
          </div>

          <div style={{ display: "grid", gap: "18px", marginBottom: "22px" }}>
            {isCardPayment ? (
              <>
                <div>
                  <label style={{ display: "block", marginBottom: "8px", fontWeight: 700 }}>Cardholder name</label>
                  <input
                    type="text"
                    value={cardholderName}
                    onChange={(event) => setCardholderName(event.target.value.replace(/[^a-zA-Z\s]/g, ""))}
                    placeholder="Enter full name"
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label style={{ display: "block", marginBottom: "8px", fontWeight: 700 }}>{selectedMethodLabel} number</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength="16"
                    value={cardNumber}
                    onChange={(event) => setCardNumber(event.target.value.replace(/\D/g, ""))}
                    placeholder="1234567890123456"
                    style={inputStyle}
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "18px" }}>
                  <div>
                    <label style={{ display: "block", marginBottom: "8px", fontWeight: 700 }}>Expiry month and year</label>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                      <select aria-label="Expiry month" defaultValue="" style={inputStyle}>
                        <option value="" disabled>Month</option>
                        {months.map((month, index) => (
                          <option key={month} value={index + 1}>{month}</option>
                        ))}
                      </select>
                      <select aria-label="Expiry year" defaultValue="" style={inputStyle}>
                        <option value="" disabled>Year</option>
                        {expiryYears.map((year) => (
                          <option key={year} value={year}>{year}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label style={{ display: "block", marginBottom: "8px", fontWeight: 700 }}>CVV</label>
                    <input type="password" placeholder="123" style={inputStyle} />
                  </div>
                </div>
              </>
            ) : selectedMethod === "cod" ? (
              <div style={{ background: "rgba(255, 200, 87, 0.12)", border: "1px solid rgba(229, 169, 53, 0.3)", borderRadius: "16px", padding: "18px", color: "#18181b" }}>
                <strong>Pay when you arrive</strong>
                <p style={{ margin: "8px 0 0", color: "#3f3f46", lineHeight: 1.5 }}>
                  No online payment is required. Please carry the exact amount of {formatPrice(priceDetails.total)} on the day of your experience.
                </p>
              </div>
            ) : isNetBanking ? (
              <div>
                <label style={{ display: "block", marginBottom: "8px", fontWeight: 700 }}>
                  Select bank for Net Banking
                </label>
                <select
                  value={selectedBank}
                  onChange={(e) => setSelectedBank(e.target.value)}
                  style={inputStyle}
                >
                  <option value="HDFC Bank">HDFC Bank</option>
                  <option value="State Bank of India (SBI)">State Bank of India (SBI)</option>
                  <option value="ICICI Bank">ICICI Bank</option>
                  <option value="Axis Bank">Axis Bank</option>
                  <option value="Kotak Mahindra Bank">Kotak Mahindra Bank</option>
                  <option value="Punjab National Bank (PNB)">Punjab National Bank (PNB)</option>
                  <option value="Bank of Baroda">Bank of Baroda</option>
                  <option value="Canara Bank">Canara Bank</option>
                </select>
              </div>
            ) : (
              <div>
                <label style={{ display: "block", marginBottom: "8px", fontWeight: 700 }}>
                  Enter UPI ID / VPA
                </label>
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="e.g. tom@okhdfcbank or 9876543210@paytm"
                  style={inputStyle}
                />
              </div>
            )}

            <div>
              <label style={{ display: "block", marginBottom: "8px", fontWeight: 700 }}>Billing email</label>
              <input
                type="email"
                value={billingEmail}
                onChange={(e) => setBillingEmail(e.target.value)}
                placeholder="you@example.com"
                style={inputStyle}
              />
            </div>

            <div>
              <label style={{ display: "block", marginBottom: "8px", fontWeight: 700 }}>Mobile number (10 digits)</label>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={billingPhone}
                onChange={(e) => setBillingPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                placeholder="9876543210"
                style={inputStyle}
              />
            </div>

            {selectedMethod !== "cod" && (
              <div>
                <label style={{ display: "block", marginBottom: "8px", fontWeight: 700 }}>Billing address</label>
                <textarea
                  rows="2"
                  value={billingAddress}
                  onChange={(e) => setBillingAddress(e.target.value)}
                  placeholder="Street address, city, postal code"
                  style={{ ...inputStyle, resize: "vertical" }}
                />
              </div>
            )}
          </div>

          <div
            style={{
              border: "1px solid rgba(24, 24, 27, 0.12)",
              borderRadius: "16px",
              background: "#ffffff",
              padding: "16px 18px",
              marginBottom: "24px",
              boxShadow: "0 4px 16px rgba(24, 24, 27, 0.06)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px" }}>
              <span style={{ fontWeight: 700, fontFamily: "var(--cs-font-heading, 'Plus Jakarta Sans', sans-serif)", color: "#18181b" }}>Choose payment method</span>
              <span style={{ color: "#b45309", fontSize: "13px", fontWeight: 600 }}>🔒 Secure 256-bit</span>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(135px, 1fr))", gap: "10px" }}>
              {paymentMethods.map((method) => (
                <button
                  key={method.id}
                  type="button"
                  onClick={() => setSelectedMethod(method.id)}
                  style={{
                    border: selectedMethod === method.id ? "1.5px solid #ffc857" : "1px solid rgba(24, 24, 27, 0.14)",
                    background: selectedMethod === method.id ? "rgba(255, 200, 87, 0.16)" : "#ffffff",
                    borderRadius: "14px",
                    padding: "12px 10px",
                    fontFamily: "var(--cs-font-heading, 'Plus Jakarta Sans', sans-serif)",
                    fontWeight: 700,
                    cursor: "pointer",
                    color: selectedMethod === method.id ? "#b45309" : "#3f3f46",
                    transition: "all 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
                  }}
                >
                  <span style={{ display: "block", fontSize: "11px", color: "#b45309", marginBottom: "4px" }}>{method.icon}</span>
                  {method.label}
                </button>
              ))}
            </div>
          </div>

          {paymentError && (
            <div
              role="alert"
              style={{
                marginTop: "12px",
                marginBottom: "12px",
                padding: "12px 14px",
                borderRadius: "12px",
                border: "1px solid #e11d48",
                background: "rgba(225, 29, 72, 0.08)",
                color: "#be123c",
                fontSize: "13px",
                fontWeight: 600,
              }}
            >
              ⚠️ {paymentError}
            </div>
          )}

          <div style={{ marginTop: "auto", display: "flex", gap: "12px" }}>
            <button
              type="button"
              disabled={isProcessing}
              onClick={() =>
                navigate("/summary", {
                  state: {
                    booking,
                    experience: booking.experience,
                    guests: booking.guests,
                    bookingDate: booking.experience?.date || booking.bookingDate,
                    bookingTime: booking.experience?.time || booking.bookingTime,
                    priceDetails: booking.priceDetails,
                    guestSummary: booking.guestSummary,
                  },
                })
              }
              style={{
                flex: 1,
                border: "1px solid rgba(24, 24, 27, 0.18)",
                background: "#ffffff",
                color: "#18181b",
                padding: "16px 18px",
                borderRadius: "999px",
                fontFamily: "var(--cs-font-heading, 'Plus Jakarta Sans', sans-serif)",
                fontWeight: 700,
                cursor: isProcessing ? "not-allowed" : "pointer",
              }}
            >
              Back
            </button>

            <button
              type="button"
              disabled={isProcessing}
              onClick={async () => {
                if (!isUserLoggedIn()) {
                  setPaymentError("Please sign in first to proceed with booking.");
                  requireAuthForBooking(navigate, "Please sign in first to proceed with your booking.");
                  return;
                }

                setPaymentError("");
                setIsProcessing(true);

                try {
                  const storedUser = (() => {
                    try {
                      return JSON.parse(localStorage.getItem("cityspace_user") || "null");
                    } catch {
                      return null;
                    }
                  })();
                  const attendeeName =
                    booking?.attendee?.name ||
                    booking?.contact?.name ||
                    storedUser?.fullName ||
                    storedUser?.userName ||
                    storedUser?.name ||
                    "Guest User";
                  const attendeeEmail =
                    billingEmail.trim() ||
                    booking?.attendee?.email ||
                    booking?.contact?.email ||
                    storedUser?.email ||
                    "";
                  const attendeePhone = String(
                    billingPhone ||
                    booking?.attendee?.phone ||
                    booking?.contact?.phone ||
                    storedUser?.phoneno ||
                    storedUser?.mobile ||
                    storedUser?.phone ||
                    ""
                  ).replace(/\D/g, "").slice(-10);

                  if (!attendeeEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(attendeeEmail)) {
                    setPaymentError("Please enter a valid email address for your booking confirmation.");
                    setIsProcessing(false);
                    return;
                  }
                  if (!/^[6-9]\d{9}$/.test(attendeePhone)) {
                    setPaymentError("Please enter a valid 10-digit Indian mobile number.");
                    setIsProcessing(false);
                    return;
                  }

                  const ticketQuantity = Number(
                    booking?.ticketQuantity ||
                    experience?.ticketQuantity ||
                    booking?.guests?.adult ||
                    1
                  );

                  const paymentResult = await executeEventBookingAndPayment({
                    bookingInput: {
                      eventId: booking?.eventId || experience?.eventId || experience?.id || "",
                      vendorId: booking?.vendorId || experience?.vendorId || "",
                      bookingDate: displayDate,
                      slotId: booking?.slotId || experience?.slotId || displayTime,
                      ticketCategoryId: booking?.ticketCategoryId || experience?.ticketCategoryId || experience?.ticketAreaId || "",
                      ticketTier: booking?.ticketTier || experience?.tierName || experience?.viewingArea || "",
                      numberOfTickets: ticketQuantity,
                      amount: priceDetails.total,
                      totalAmount: priceDetails.total,
                      paymentMethod: selectedMethod === "cod" ? "PAY_AT_VENUE" : selectedMethodLabel,
                      paymentApp: selectedMethod === "upi" ? "upi" : "",
                      upiId: selectedMethod === "upi" ? upiId.trim() : "",
                      attendeeName,
                      attendeeEmail,
                      attendeePhone,
                    },
                    eventTitle: experience?.title || experience?.name || "CitySpace Event",
                    description: `Event ticket booking (${guestSummary})`,
                    attendee: {
                      name: attendeeName,
                      email: attendeeEmail,
                      phone: attendeePhone,
                    },
                  });

                  const confirmedBooking = {
                    ...booking,
                    bookingId: paymentResult.bookingId,
                    confirmationNumber: paymentResult.bookingId,
                    razorpayOrderId: paymentResult.razorpayOrderId,
                    razorpayPaymentId: paymentResult.razorpayPaymentId,
                    transactionId: paymentResult.transactionId || paymentResult.bookingId,
                    paymentStatus: paymentResult.paymentStatus === "SUCCESS" ? "Paid via Razorpay" : selectedMethod === "cod" ? "Payable at Venue" : "Confirmed",
                    attendee: {
                      name: attendeeName,
                      email: attendeeEmail,
                      phone: attendeePhone,
                    },
                    experience: {
                      ...experience,
                      date: displayDate,
                      time: displayTime,
                      location: locationName,
                    },
                    bookingDate: displayDate,
                    bookingTime: displayTime,
                    location: locationName,
                    paymentMethod: selectedMethodLabel,
                    confirmedAt: new Date().toISOString(),
                    status: paymentResult.status === "PENDING" ? "Pending" : "Confirmed",
                    event: {
                      ...experience,
                      date: displayDate,
                      time: displayTime,
                      location: locationName,
                    },
                  };
                  sessionStorage.setItem("cityspace_current_booking", JSON.stringify(confirmedBooking));
                  saveBooking(confirmedBooking);
                  navigate("/confirmation", {
                    state: {
                      paymentMethod: selectedMethodLabel,
                      booking: confirmedBooking,
                    },
                  });
                } catch (err) {
                  const msg =
                    err?.response?.data?.message ||
                    err?.response?.data?.error ||
                    err?.message ||
                    "Unable to complete payment for this event booking.";
                  setPaymentError(msg);
                } finally {
                  setIsProcessing(false);
                }
              }}
              style={{
                flex: 1.3,
                border: "none",
                background: isProcessing
                  ? "#cbd5e1"
                  : "linear-gradient(135deg, #ffc857 0%, #e5a935 100%)",
                color: "#18181b",
                padding: "16px 18px",
                borderRadius: "999px",
                fontFamily: "var(--cs-font-heading, 'Plus Jakarta Sans', sans-serif)",
                fontWeight: 800,
                cursor: isProcessing ? "not-allowed" : "pointer",
                boxShadow: isProcessing ? "none" : "0 12px 24px rgba(255, 200, 87, 0.28)",
              }}
            >
              {isProcessing
                ? "Processing Payment..."
                : selectedMethod === "cod"
                  ? `Confirm booking · ${formatPrice(priceDetails.total)}`
                  : `Pay with ${selectedMethodLabel} · ${formatPrice(priceDetails.total)}`}
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}

const inputStyle = {
  width: "100%",
  padding: "14px 16px",
  borderRadius: "14px",
  border: "1px solid rgba(24, 24, 27, 0.18)",
  background: "#ffffff",
  color: "#18181b",
  fontFamily: "var(--cs-font-body, 'Inter', sans-serif)",
  fontSize: "1rem",
  boxSizing: "border-box",
};

export default PaymentPage;
