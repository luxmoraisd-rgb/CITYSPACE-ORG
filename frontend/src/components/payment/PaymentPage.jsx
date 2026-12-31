import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import BookingSteps from "../play/Booking/PlayBookingSteps";
import { getCurrentLocationName } from "../../utils/location";
import { cancelPlayBooking, createPlayBooking } from "../../api/playApi";
import { executeEventBookingAndPayment } from "../../api/eventsApi";
import { createPaymentOrder, loadRazorpayCheckout, verifyPayment } from "../../api/paymentApi";
import { isUserLoggedIn, requireAuthForBooking } from "../../utils/authCheck";
import "./PaymentPage.css";

const PAYMENT_METHODS = [
  {
    id: "gpay",
    label: "Google Pay",
    type: "upi-app",
    icon: "GPay",
    brandColor: "#1d4ed8",
    bgLight: "rgba(37, 99, 235, 0.1)",
    subtext: "Fast UPI checkout",
    defaultHandle: "@oksbi",
  },
  {
    id: "phonepe",
    label: "PhonePe",
    type: "upi-app",
    icon: "PhonePe",
    brandColor: "#6d28d9",
    bgLight: "rgba(109, 40, 217, 0.1)",
    subtext: "Pay via PhonePe UPI",
    defaultHandle: "@ybl",
  },
  {
    id: "paytm",
    label: "Paytm UPI",
    type: "upi-app",
    icon: "Paytm",
    brandColor: "#0369a1",
    bgLight: "rgba(2, 132, 199, 0.1)",
    subtext: "Paytm UPI & Wallet",
    defaultHandle: "@paytm",
  },
  {
    id: "upi-qr",
    label: "Scan UPI QR",
    type: "upi-qr",
    icon: "QR / UPI",
    brandColor: "#b45309",
    bgLight: "rgba(255, 200, 87, 0.14)",
    subtext: "Any UPI app (BHIM, Cred)",
  },
  {
    id: "card",
    label: "Cards",
    type: "card",
    icon: "Debit / Credit",
    brandColor: "#18181b",
    bgLight: "rgba(24, 24, 27, 0.08)",
    subtext: "Visa, Mastercard, RuPay",
  },
  {
    id: "netbanking",
    label: "Net Banking",
    type: "netbanking",
    icon: "NetBanking",
    brandColor: "#b45309",
    bgLight: "rgba(217, 119, 6, 0.12)",
    subtext: "All major Indian banks",
  },
  {
    id: "cod",
    label: "Pay at Venue",
    type: "offline",
    icon: "Pay Later",
    brandColor: "#3f3f46",
    bgLight: "rgba(63, 63, 70, 0.1)",
    subtext: "Cash / UPI on arrival",
  },
];

const POPULAR_BANKS = [
  { id: "sbi", name: "State Bank of India", code: "SBI" },
  { id: "hdfc", name: "HDFC Bank", code: "HDFC" },
  { id: "icici", name: "ICICI Bank", code: "ICICI" },
  { id: "axis", name: "Axis Bank", code: "AXIS" },
  { id: "kotak", name: "Kotak Mahindra", code: "KOTAK" },
];

const EXPIRY_MONTHS = [
  "01", "02", "03", "04", "05", "06",
  "07", "08", "09", "10", "11", "12",
];
const EXPIRY_YEARS = Array.from({ length: 15 }, (_, i) => String(new Date().getFullYear() + i).slice(-2));

export default function PaymentPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const [selectedMethodId, setSelectedMethodId] = useState("gpay");
  const [upiId, setUpiId] = useState("");
  const [showQrCode, setShowQrCode] = useState(false);
  const [selectedBank, setSelectedBank] = useState("sbi");
  const [cardholderName, setCardholderName] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiryMonth, setCardExpiryMonth] = useState("12");
  const [cardExpiryYear, setCardExpiryYear] = useState("28");
  const [cardCvv, setCardCvv] = useState("");
  const [billingEmail, setBillingEmail] = useState(
    () => location.state?.booking?.contact?.email || ""
  );
  const [billingPhone, setBillingPhone] = useState(() => {
    const raw = location.state?.booking?.contact?.phone || "";
    return String(raw).replace(/\D/g, "").slice(0, 10);
  });
  const [errors, setErrors] = useState({});
  const [isProcessing, setIsProcessing] = useState(false);

  // Helper to clear error when user types
  const clearError = (field) => {
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  // Extract booking details from location state or fallback
  const bookingData = location.state?.booking;
  const experience = bookingData?.experience || location.state?.experience || {
    title: "Chennai Sports & Experience",
    name: "Chennai Sports & Experience",
    date: location.state?.bookingDate || "Today",
    time: location.state?.bookingTime || "06:00 PM",
    location: "Chennai",
    priceNum: 450,
  };

  const guests = bookingData?.guests || location.state?.guests || { adult: 2, child: 0, infant: 0 };
  const guestSummary = bookingData?.guestSummary || "2 Adults";
  const rawSubtotal = bookingData?.priceDetails?.subtotal ?? 900;
  const rawTaxes = bookingData?.priceDetails?.taxesAndFees ?? Math.round(rawSubtotal * 0.08);
  const totalAmount = bookingData?.priceDetails?.total ?? (rawSubtotal + rawTaxes);

  const bookingLocation = experience?.location || "Chennai";
  const [locationName, setLocationName] = useState(bookingLocation);

  const formatPrice = (amt) => `₹${Number(amt || 0).toLocaleString("en-IN")}`;

  useEffect(() => {
    let isMounted = true;
    async function loadLocation() {
      try {
        const fetched = await getCurrentLocationName(bookingLocation);
        if (isMounted && fetched) setLocationName(fetched);
      } catch {
        if (isMounted) setLocationName(bookingLocation);
      }
    }
    loadLocation();
    return () => {
      isMounted = false;
    };
  }, [bookingLocation]);

  const selectedMethod = PAYMENT_METHODS.find((m) => m.id === selectedMethodId) || PAYMENT_METHODS[0];
  const isPlayCheckout = Boolean(
    experience?.isPlayVenue ||
    experience?.isPlayGame ||
    bookingData?.isPlayGame ||
    experience?.sport ||
    experience?.sportName ||
    experience?.courts ||
    (experience?.category && String(experience.category).toLowerCase().includes("sport"))
  );

  const handleCompletePayment = async () => {
    if (!isUserLoggedIn()) {
      setErrors({ submit: "First sign in, then proceed with booking." });
      requireAuthForBooking(navigate, "Please sign in first to proceed with booking.");
      return;
    }

    const validationErrors = {};

    // 1. Validate optional UPI ID format if user entered one manually
    if (["gpay", "phonepe", "paytm"].includes(selectedMethodId) && !showQrCode) {
      const trimmedUpi = upiId.trim();
      if (trimmedUpi && (!trimmedUpi.includes("@") || trimmedUpi.length < 4)) {
        validationErrors.upiId = `Please enter a valid UPI ID with '@' (e.g. yourname${selectedMethod.defaultHandle || "@oksbi"})`;
      }
    }

    // 3. Validate Email for confirmation
    const trimmedEmail = billingEmail.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!trimmedEmail) {
      validationErrors.billingEmail = "Email is required to send your booking confirmation & ticket";
    } else if (!emailRegex.test(trimmedEmail)) {
      validationErrors.billingEmail = "Please enter a valid email address (e.g. name@example.com)";
    }

    // 4. Validate Phone for SMS confirmation (strictly 10 digits)
    const cleanPhone = billingPhone.trim().replace(/\D/g, "");
    if (!cleanPhone) {
      validationErrors.billingPhone = "Mobile number is required for SMS confirmation";
    } else if (cleanPhone.length !== 10) {
      validationErrors.billingPhone = `Mobile number must be exactly 10 digits (currently ${cleanPhone.length} digits)`;
    } else if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      validationErrors.billingPhone = "Please enter a valid 10-digit Indian mobile number (starting with 6, 7, 8, or 9)";
    }

    // If there are validation errors, block booking and highlight fields
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setIsProcessing(true);

    const storedUser = (() => {
      try {
        return JSON.parse(localStorage.getItem("cityspace_user") || "null");
      } catch {
        return null;
      }
    })();
    const resolvedUserId = String(
      storedUser?.userId ||
      storedUser?.user?.userId ||
      storedUser?.id ||
      storedUser?.user?.id ||
      (storedUser?.authId != null ? String(storedUser.authId) : "") ||
      storedUser?.email ||
      trimmedEmail
    ).trim();
    const resolvedName =
      bookingData?.contact?.name ||
      bookingData?.attendee?.name ||
      cardholderName.trim() ||
      storedUser?.fullName ||
      storedUser?.userName ||
      storedUser?.name ||
      trimmedEmail.split("@")[0] ||
      "Guest User";

    const baseBookingPayload = {
      experience: {
        ...experience,
        title: experience.title || experience.name || "CitySpace Booking",
        name: experience.title || experience.name || "CitySpace Booking",
        date: bookingData?.bookingDate || experience.date || "Today",
        time: bookingData?.bookingTime || experience.time || "06:00 PM",
        location: locationName || "Chennai",
        image: experience.image,
      },
      guests,
      guestSummary,
      priceDetails: {
        subtotal: rawSubtotal,
        taxesAndFees: rawTaxes,
        total: totalAmount,
      },
      paymentMethod: selectedMethod.label,
      upiId: selectedMethod.type === "upi-app" ? upiId.trim() || undefined : undefined,
      contact: {
        name: resolvedName,
        email: trimmedEmail,
        phone: cleanPhone,
      },
    };

    let persistedPayload = baseBookingPayload;
    let createdPlayBookingId = null;
    let playCallbackStarted = false;

    try {
      if (isPlayCheckout) {
        const apiRes = await createPlayBooking({
          userId: resolvedUserId,
          vendorId: bookingData?.vendorId || experience?.vendorId || experience?.id || "VND001",
          customerName: resolvedName,
          mobileNumber: cleanPhone,
          email: trimmedEmail,
          state: bookingData?.contact?.state || "Tamil Nadu",
          bookingDetails: `${experience.title || experience.name} (${guestSummary}) | ${selectedMethod.label}`,
          bookingDate: bookingData?.bookingDateIso || baseBookingPayload.experience.date,
          amount: totalAmount,
          paymentMethod: selectedMethodId === "cod" ? "PAY_AT_VENUE" : selectedMethod.label,
        });

        const bookingId = apiRes?.bookingId || apiRes?.id;
        if (!bookingId) {
          throw new Error("Play booking was created without a confirmation ID.");
        }
        createdPlayBookingId = bookingId;

        let razorpayOrderId = "";
        let razorpayPaymentId = "";
        if (selectedMethodId !== "cod" && Number(totalAmount) > 0) {
          const orderResponse = await createPaymentOrder(bookingId, resolvedUserId);
          if (!orderResponse?.razorpayOrderId || !orderResponse?.razorpayKeyId || Number(orderResponse.amount) <= 0) {
            throw new Error("Unable to start secure Razorpay checkout for this Play booking.");
          }

          const RazorpayCheckout = await loadRazorpayCheckout();
          const paymentResponse = await new Promise((resolve, reject) => {
            let settled = false;
            const settle = (cb, val) => {
              if (settled) return;
              settled = true;
              cb(val);
            };
            const checkout = new RazorpayCheckout({
              key: orderResponse.razorpayKeyId,
              amount: orderResponse.amount,
              currency: orderResponse.currency || "INR",
              name: experience.title || experience.name || "Play Booking",
              description: `Play booking payment (${guestSummary})`,
              order_id: orderResponse.razorpayOrderId,
              prefill: {
                name: resolvedName,
                email: trimmedEmail,
                contact: cleanPhone,
              },
              handler: async (response) => {
                playCallbackStarted = true;
                try {
                  const verification = await verifyPayment(response);
                  if (verification?.paymentStatus !== "SUCCESS") {
                    throw new Error("The payment could not be verified.");
                  }
                  settle(resolve, response);
                } catch (verifyError) {
                  settle(reject, verifyError);
                }
              },
              modal: {
                ondismiss: () =>
                  settle(reject, new Error("Payment was cancelled. Your Play booking was not confirmed.")),
              },
              theme: { color: "#ffc857" },
            });
            checkout.on("payment.failed", (resp) =>
              settle(reject, new Error(resp?.error?.description || "Play payment failed."))
            );
            checkout.open();
          });

          razorpayOrderId = paymentResponse.razorpay_order_id;
          razorpayPaymentId = paymentResponse.razorpay_payment_id;
        }

        persistedPayload = {
          ...baseBookingPayload,
          bookingId,
          confirmationNumber: bookingId,
          status: "Confirmed",
          paymentStatus: selectedMethodId === "cod" ? "Payable at Venue" : "Paid via Razorpay",
          razorpayOrderId,
          razorpayPaymentId,
          transactionId: razorpayPaymentId || (selectedMethodId === "cod" ? "PAY-AT-VENUE" : bookingId),
          attendee: {
            name: apiRes.customerName || resolvedName,
            email: apiRes.email || trimmedEmail,
            phone: apiRes.mobileNumber || cleanPhone,
          },
        };
      } else {
        const ticketQuantity = Number(
          bookingData?.ticketQuantity ||
          experience?.ticketQuantity ||
          guests?.adult ||
          1
        );
        const eventResult = await executeEventBookingAndPayment({
          bookingInput: {
            userId: resolvedUserId,
            eventId: bookingData?.eventId || experience?.eventId || experience?.id || "",
            vendorId: bookingData?.vendorId || experience?.vendorId || "",
            bookingDate: bookingData?.bookingDate || experience?.date || "",
            slotId: bookingData?.slotId || experience?.slotId || bookingData?.bookingTime || experience?.time || "",
            ticketCategoryId:
              bookingData?.ticketCategoryId ||
              experience?.ticketCategoryId ||
              experience?.ticketAreaId ||
              "",
            ticketTier: bookingData?.ticketTier || experience?.tierName || experience?.viewingArea || "",
            numberOfTickets: ticketQuantity,
            amount: totalAmount,
            totalAmount,
            paymentMethod: selectedMethodId === "cod" ? "PAY_AT_VENUE" : selectedMethod.label,
            paymentApp: selectedMethod.type?.includes("upi") ? selectedMethod.id : "",
            upiId: selectedMethod.type?.includes("upi") ? upiId.trim() : "",
            attendeeName: resolvedName,
            attendeeEmail: trimmedEmail,
            attendeePhone: cleanPhone,
          },
          eventTitle: experience?.title || experience?.name || "CitySpace Event",
          description: `Event ticket booking (${guestSummary})`,
          attendee: {
            name: resolvedName,
            email: trimmedEmail,
            phone: cleanPhone,
          },
        });

        persistedPayload = {
          ...baseBookingPayload,
          bookingId: eventResult.bookingId,
          confirmationNumber: eventResult.bookingId,
          status: eventResult.status === "PENDING" ? "Pending" : "Confirmed",
          paymentStatus:
            eventResult.paymentStatus === "SUCCESS"
              ? "Paid via Razorpay"
              : selectedMethodId === "cod"
                ? "Payable at Venue"
                : "Confirmed",
          razorpayOrderId: eventResult.razorpayOrderId,
          razorpayPaymentId: eventResult.razorpayPaymentId,
          transactionId: eventResult.transactionId || eventResult.bookingId,
          ticketTier: bookingData?.ticketTier || experience?.tierName || experience?.viewingArea || "",
          ticketQuantity,
          attendee: {
            name: resolvedName,
            email: trimmedEmail,
            phone: cleanPhone,
          },
        };
      }
    } catch (err) {
      console.error("Payment checkout failed:", err);
      if (isPlayCheckout && createdPlayBookingId && selectedMethodId !== "cod" && !playCallbackStarted) {
        try {
          await cancelPlayBooking(createdPlayBookingId);
        } catch (cancelErr) {
          console.error("Unable to cancel pending Play booking:", cancelErr);
        }
      }
      const errMsg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        "Unable to complete payment right now. Please try again.";
      setErrors({ submit: errMsg });
      setIsProcessing(false);
      return;
    }

    setIsProcessing(false);
    navigate("/confirmation", {
      state: {
        paymentMethod: selectedMethod.label,
        booking: persistedPayload,
      },
    });
  };

  const handleBackToGuests = () => {
    navigate("/guestcount", {
      state: {
        experience,
        guests,
        bookingDate: bookingData?.bookingDate || experience.date,
        bookingTime: bookingData?.bookingTime || experience.time,
      },
    });
  };

  return (
    <main className="payment-page" style={{ minHeight: "100vh", background: "linear-gradient(180deg, #ffffff 0%, #ffffff 26%, #ffffff 60%, #ffffff 100%)", padding: "28px 24px 64px", fontFamily: "var(--cs-font-body, 'Inter', sans-serif)", color: "#18181b" }}>
      <div style={{ maxWidth: "1240px", margin: "0 auto", display: "grid", gridTemplateColumns: "300px 1fr", gap: "28px", alignItems: "start" }}>
        
        {/* Left Column: Booking Steps & Summary Card */}
        <div className="payment-left-column" style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          {/* Booking Steps Indicator with 5 Steps */}
          <BookingSteps currentStep={4} />

          {/* Booking Overview Card */}
          <aside
            className="payment-summary-card"
            style={{
              background: "#ffffff",
              borderRadius: "20px",
              border: "1.5px solid rgba(24, 24, 27, 0.12)",
              padding: "22px",
              boxShadow: "0 10px 30px rgba(24, 24, 27, 0.09)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "14px" }}>
              <span style={{ fontSize: "20px" }}>🏟️</span>
              <div>
                <span style={{ fontSize: "11px", fontWeight: 700, color: "#b45309", textTransform: "uppercase", letterSpacing: "0.5px" }}>Selected Experience</span>
                <h3 style={{ margin: "2px 0 0", fontSize: "16px", fontWeight: 800, color: "#18181b" }}>
                  {experience.title || experience.name || "Sports Arena Booking"}
                </h3>
              </div>
            </div>

            <div style={{ display: "grid", gap: "10px", fontSize: "13px", padding: "14px 0", borderTop: "1px solid rgba(24, 24, 27, 0.12)", borderBottom: "1px solid rgba(24, 24, 27, 0.12)", color: "#3f3f46" }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#71717a" }}>Date</span>
                <strong style={{ color: "#18181b" }}>{bookingData?.bookingDate || experience.date || "Today"}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#71717a" }}>Time</span>
                <strong style={{ color: "#18181b" }}>{bookingData?.bookingTime || experience.time || "06:00 PM"}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#71717a" }}>Guests / Slots</span>
                <strong style={{ color: "#18181b" }}>{guestSummary}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#71717a" }}>Location</span>
                <strong style={{ color: "#18181b" }}>{locationName}</strong>
              </div>
            </div>

            {/* Price Details */}
            <div style={{ marginTop: "14px", display: "grid", gap: "8px", fontSize: "13px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", color: "#71717a" }}>
                <span>Subtotal</span>
                <strong style={{ color: "#18181b" }}>{formatPrice(rawSubtotal)}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", color: "#71717a" }}>
                <span>Taxes &amp; Service Fee</span>
                <strong style={{ color: "#18181b" }}>{formatPrice(rawTaxes)}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "16px", fontWeight: 800, color: "#b45309", paddingTop: "8px", borderTop: "1px dashed rgba(24, 24, 27, 0.16)" }}>
                <span>Total Amount</span>
                <span>{formatPrice(totalAmount)}</span>
              </div>
            </div>
          </aside>
        </div>

        {/* Right Column: Interactive Online Payment Section */}
        <section
          className="payment-right-column"
          style={{
            background: "#ffffff",
            borderRadius: "24px",
            border: "1.5px solid rgba(24, 24, 27, 0.12)",
            padding: "32px 36px",
            boxShadow: "0 12px 36px rgba(24, 24, 27, 0.1)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "22px", flexWrap: "wrap", gap: "12px" }}>
            <div>
              <div style={{ display: "inline-block", background: "rgba(255, 200, 87, 0.14)", color: "#b45309", border: "1px solid rgba(229, 169, 53, 0.32)", padding: "4px 12px", borderRadius: "20px", fontSize: "12px", fontWeight: 800, marginBottom: "8px", letterSpacing: "0.3px" }}>
                04 PAYMENT
              </div>
              <h1 style={{ fontSize: "26px", fontWeight: 800, color: "#18181b", margin: 0 }}>
                Choose Online Payment Method
              </h1>
              <p style={{ margin: "4px 0 0", color: "#71717a", fontSize: "14px" }}>
                100% Safe &amp; Encrypted Payments via UPI, Cards, and Net Banking.
              </p>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "6px", background: "#ffffff", border: "1.5px solid rgba(24, 24, 27, 0.14)", padding: "6px 12px", borderRadius: "10px", fontSize: "12px", fontWeight: 600, color: "#b45309" }}>
              <span>🔒 256-Bit SSL Encrypted</span>
            </div>
          </div>

          {/* Payment Method Selector Grid */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: "10px", marginBottom: "26px" }}>
            {PAYMENT_METHODS.map((method) => {
              const isSelected = selectedMethodId === method.id;
              return (
                <button
                  key={method.id}
                  type="button"
                  className="payment-method-pill"
                  onClick={() => {
                    setSelectedMethodId(method.id);
                    setShowQrCode(false);
                  }}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "6px",
                    padding: "12px 10px",
                    borderRadius: "14px",
                    border: isSelected ? "2px solid #ffc857" : "1.5px solid rgba(24, 24, 27, 0.14)",
                    background: isSelected ? "rgba(255, 200, 87, 0.14)" : "#ffffff",
                    cursor: "pointer",
                    transition: "all 0.18s ease",
                    textAlign: "center",
                    boxShadow: isSelected ? "0 4px 14px rgba(255, 200, 87, 0.18)" : "none",
                  }}
                >
                  <span style={{ fontSize: "13px", fontWeight: 800, color: isSelected ? "#b45309" : method.brandColor }}>
                    {method.icon}
                  </span>
                  <span style={{ fontSize: "13px", fontWeight: isSelected ? 800 : 600, color: "#18181b" }}>
                    {method.label}
                  </span>
                  <span style={{ fontSize: "10.5px", color: isSelected ? "#3f3f46" : "#71717a" }}>
                    {method.subtext}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Payment Method Details & Fields */}
          <div style={{ background: "#ffffff", border: "1.5px solid rgba(24, 24, 27, 0.12)", borderRadius: "18px", padding: "24px", marginBottom: "26px" }}>
            
            {/* GOOGLE PAY (GPay) */}
            {selectedMethodId === "gpay" && (
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <div style={{ width: "36px", height: "36px", borderRadius: "10px", background: "#1a73e8", color: "#ffffff", display: "grid", placeItems: "center", fontWeight: 900, fontSize: "14px" }}>
                      G
                    </div>
                    <div>
                      <h4 style={{ margin: 0, fontSize: "16px", fontWeight: 800, color: "#18181b" }}>Google Pay UPI</h4>
                      <p style={{ margin: 0, fontSize: "12px", color: "#71717a" }}>Enter UPI ID or click to pay instantly with Google Pay</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowQrCode(!showQrCode)}
                    style={{ background: "#ffffff", border: "1.5px solid rgba(24, 24, 27, 0.18)", borderRadius: "8px", padding: "6px 12px", fontSize: "12px", fontWeight: 700, color: "#b45309", cursor: "pointer" }}
                  >
                    {showQrCode ? "Enter UPI ID" : "Show GPay QR Code"}
                  </button>
                </div>

                {showQrCode ? (
                  <div style={{ textAlign: "center", padding: "20px 0" }}>
                    <div style={{ width: "180px", height: "180px", margin: "0 auto 12px", background: "#ffffff", padding: "12px", borderRadius: "12px", border: "2px solid rgba(24, 24, 27, 0.18)", display: "grid", placeItems: "center" }}>
                      <svg viewBox="0 0 100 100" style={{ width: "100%", height: "100%" }}>
                        <rect x="0" y="0" width="100" height="100" fill="#ffffff" />
                        <rect x="10" y="10" width="25" height="25" fill="#1a73e8" />
                        <rect x="15" y="15" width="15" height="15" fill="#ffffff" />
                        <rect x="18" y="18" width="9" height="9" fill="#1a73e8" />
                        <rect x="65" y="10" width="25" height="25" fill="#1a73e8" />
                        <rect x="70" y="15" width="15" height="15" fill="#ffffff" />
                        <rect x="73" y="18" width="9" height="9" fill="#1a73e8" />
                        <rect x="10" y="65" width="25" height="25" fill="#1a73e8" />
                        <rect x="15" y="70" width="15" height="15" fill="#ffffff" />
                        <rect x="18" y="73" width="9" height="9" fill="#1a73e8" />
                        <circle cx="50" cy="50" r="12" fill="#1a73e8" />
                        <text x="50" y="55" fontSize="12" fill="#ffffff" textAnchor="middle" fontWeight="bold">GPay</text>
                      </svg>
                    </div>
                    <p style={{ margin: 0, fontSize: "13px", fontWeight: 700, color: "#18181b" }}>Scan using Google Pay App</p>
                    <p style={{ margin: "2px 0 0", fontSize: "12px", color: "#71717a" }}>UPI ID: cityspace.pay@oksbi</p>
                  </div>
                ) : (
                  <div>
                    <label style={{ display: "block", fontSize: "13px", fontWeight: 700, marginBottom: "6px", color: "#3f3f46" }}>
                      Google Pay UPI ID (e.g. mobile@oksbi, yourname@okaxis) <span style={{ color: "#e11d48" }}>*</span>
                    </label>
                    <div style={{ display: "flex", gap: "10px" }}>
                      <input
                        type="text"
                        className="payment-input"
                        value={upiId}
                        onChange={(e) => {
                          setUpiId(e.target.value);
                          clearError("upiId");
                        }}
                        placeholder="yourname@oksbi"
                        style={{
                          flex: 1,
                          padding: "12px 14px",
                          borderRadius: "10px",
                          border: errors.upiId ? "2px solid #e11d48" : "1.5px solid rgba(24, 24, 27, 0.18)",
                          background: errors.upiId ? "rgba(225, 29, 72, 0.08)" : "#ffffff",
                          color: "#18181b",
                          fontSize: "14px",
                          outline: "none",
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setUpiId("shibi.cityspace@oksbi");
                          clearError("upiId");
                        }}
                        style={{ background: "rgba(255, 200, 87, 0.14)", border: "1.5px solid rgba(229, 169, 53, 0.35)", color: "#b45309", fontWeight: 800, fontSize: "12.5px", padding: "0 14px", borderRadius: "10px", cursor: "pointer" }}
                      >
                        Auto-Fill
                      </button>
                    </div>
                    {errors.upiId && (
                      <span style={{ color: "#be123c", fontSize: "12.5px", fontWeight: 600, display: "block", marginTop: "6px" }}>
                        ⚠️ {errors.upiId}
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* PHONEPE */}
            {selectedMethodId === "phonepe" && (
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <div style={{ width: "36px", height: "36px", borderRadius: "10px", background: "#5f259f", color: "#ffffff", display: "grid", placeItems: "center", fontWeight: 900, fontSize: "14px" }}>
                      पे
                    </div>
                    <div>
                      <h4 style={{ margin: 0, fontSize: "16px", fontWeight: 800, color: "#18181b" }}>PhonePe UPI</h4>
                      <p style={{ margin: 0, fontSize: "12px", color: "#71717a" }}>Pay directly via PhonePe mobile number or VPA</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowQrCode(!showQrCode)}
                    style={{ background: "#ffffff", border: "1.5px solid rgba(24, 24, 27, 0.18)", borderRadius: "8px", padding: "6px 12px", fontSize: "12px", fontWeight: 700, color: "#b45309", cursor: "pointer" }}
                  >
                    {showQrCode ? "Enter UPI ID" : "Show PhonePe QR"}
                  </button>
                </div>

                {showQrCode ? (
                  <div style={{ textAlign: "center", padding: "20px 0" }}>
                    <div style={{ width: "180px", height: "180px", margin: "0 auto 12px", background: "#ffffff", padding: "12px", borderRadius: "12px", border: "2px solid rgba(24, 24, 27, 0.18)", display: "grid", placeItems: "center" }}>
                      <svg viewBox="0 0 100 100" style={{ width: "100%", height: "100%" }}>
                        <rect x="0" y="0" width="100" height="100" fill="#ffffff" />
                        <rect x="10" y="10" width="25" height="25" fill="#5f259f" />
                        <rect x="15" y="15" width="15" height="15" fill="#ffffff" />
                        <rect x="18" y="18" width="9" height="9" fill="#5f259f" />
                        <rect x="65" y="10" width="25" height="25" fill="#5f259f" />
                        <rect x="70" y="15" width="15" height="15" fill="#ffffff" />
                        <rect x="73" y="18" width="9" height="9" fill="#5f259f" />
                        <rect x="10" y="65" width="25" height="25" fill="#5f259f" />
                        <rect x="15" y="70" width="15" height="15" fill="#ffffff" />
                        <rect x="18" y="73" width="9" height="9" fill="#5f259f" />
                        <circle cx="50" cy="50" r="14" fill="#5f259f" />
                        <text x="50" y="55" fontSize="10" fill="#ffffff" textAnchor="middle" fontWeight="bold">PhonePe</text>
                      </svg>
                    </div>
                    <p style={{ margin: 0, fontSize: "13px", fontWeight: 700, color: "#18181b" }}>Scan with PhonePe App</p>
                    <p style={{ margin: "2px 0 0", fontSize: "12px", color: "#71717a" }}>UPI ID: cityspace@ybl</p>
                  </div>
                ) : (
                  <div>
                    <label style={{ display: "block", fontSize: "13px", fontWeight: 700, marginBottom: "6px", color: "#3f3f46" }}>
                      PhonePe UPI ID (e.g. 9876543210@ybl, yourname@ibl) <span style={{ color: "#e11d48" }}>*</span>
                    </label>
                    <div style={{ display: "flex", gap: "10px" }}>
                      <input
                        type="text"
                        className="payment-input"
                        value={upiId}
                        onChange={(e) => {
                          setUpiId(e.target.value);
                          clearError("upiId");
                        }}
                        placeholder="9876543210@ybl"
                        style={{
                          flex: 1,
                          padding: "12px 14px",
                          borderRadius: "10px",
                          border: errors.upiId ? "2px solid #e11d48" : "1.5px solid rgba(24, 24, 27, 0.18)",
                          background: errors.upiId ? "rgba(225, 29, 72, 0.08)" : "#ffffff",
                          color: "#18181b",
                          fontSize: "14px",
                          outline: "none",
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setUpiId("9840123456@ybl");
                          clearError("upiId");
                        }}
                        style={{ background: "rgba(255, 200, 87, 0.14)", border: "1.5px solid rgba(229, 169, 53, 0.35)", color: "#b45309", fontWeight: 800, fontSize: "12.5px", padding: "0 14px", borderRadius: "10px", cursor: "pointer" }}
                      >
                        Auto-Fill
                      </button>
                    </div>
                    {errors.upiId && (
                      <span style={{ color: "#be123c", fontSize: "12.5px", fontWeight: 600, display: "block", marginTop: "6px" }}>
                        ⚠️ {errors.upiId}
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* PAYTM UPI */}
            {selectedMethodId === "paytm" && (
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "16px" }}>
                  <div style={{ width: "36px", height: "36px", borderRadius: "10px", background: "#002e6e", color: "#00b9f5", display: "grid", placeItems: "center", fontWeight: 900, fontSize: "11px" }}>
                    Paytm
                  </div>
                  <div>
                    <h4 style={{ margin: 0, fontSize: "16px", fontWeight: 800, color: "#18181b" }}>Paytm UPI &amp; Wallet</h4>
                    <p style={{ margin: 0, fontSize: "12px", color: "#71717a" }}>Pay using Paytm UPI Handle or Linked Bank Account</p>
                  </div>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "13px", fontWeight: 700, marginBottom: "6px", color: "#3f3f46" }}>
                    Paytm UPI ID (e.g. mobile@paytm) <span style={{ color: "#e11d48" }}>*</span>
                  </label>
                  <div style={{ display: "flex", gap: "10px" }}>
                    <input
                      type="text"
                      className="payment-input"
                      value={upiId}
                      onChange={(e) => {
                        setUpiId(e.target.value);
                        clearError("upiId");
                      }}
                      placeholder="mobile@paytm"
                      style={{
                        flex: 1,
                        padding: "12px 14px",
                        borderRadius: "10px",
                        border: errors.upiId ? "2px solid #e11d48" : "1.5px solid rgba(24, 24, 27, 0.18)",
                        background: errors.upiId ? "rgba(225, 29, 72, 0.08)" : "#ffffff",
                        color: "#18181b",
                        fontSize: "14px",
                        outline: "none",
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setUpiId("9840123456@paytm");
                        clearError("upiId");
                      }}
                      style={{ background: "rgba(255, 200, 87, 0.14)", border: "1.5px solid rgba(229, 169, 53, 0.35)", color: "#b45309", fontWeight: 800, fontSize: "12.5px", padding: "0 14px", borderRadius: "10px", cursor: "pointer" }}
                    >
                      Auto-Fill
                    </button>
                  </div>
                  {errors.upiId && (
                    <span style={{ color: "#be123c", fontSize: "12.5px", fontWeight: 600, display: "block", marginTop: "6px" }}>
                      ⚠️ {errors.upiId}
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* GENERIC UPI / QR CODE */}
            {selectedMethodId === "upi-qr" && (
              <div style={{ textAlign: "center", padding: "10px 0" }}>
                <h4 style={{ margin: "0 0 6px", fontSize: "16px", fontWeight: 800, color: "#18181b" }}>Scan Dynamic UPI QR Code</h4>
                <p style={{ margin: "0 0 16px", fontSize: "12.5px", color: "#71717a" }}>Open any UPI App (GPay, PhonePe, Paytm, BHIM, Cred) and scan below</p>
                <div style={{ width: "190px", height: "190px", margin: "0 auto 14px", background: "#ffffff", padding: "14px", borderRadius: "14px", border: "2px solid rgba(24, 24, 27, 0.18)", display: "grid", placeItems: "center" }}>
                  <svg viewBox="0 0 100 100" style={{ width: "100%", height: "100%" }}>
                    <rect x="0" y="0" width="100" height="100" fill="#ffffff" />
                    <rect x="10" y="10" width="25" height="25" fill="#e5a935" />
                    <rect x="15" y="15" width="15" height="15" fill="#ffffff" />
                    <rect x="18" y="18" width="9" height="9" fill="#e5a935" />
                    <rect x="65" y="10" width="25" height="25" fill="#e5a935" />
                    <rect x="70" y="15" width="15" height="15" fill="#ffffff" />
                    <rect x="73" y="18" width="9" height="9" fill="#e5a935" />
                    <rect x="10" y="65" width="25" height="25" fill="#e5a935" />
                    <rect x="15" y="70" width="15" height="15" fill="#ffffff" />
                    <rect x="18" y="73" width="9" height="9" fill="#e5a935" />
                    <circle cx="50" cy="50" r="10" fill="#e5a935" />
                    <text x="50" y="54" fontSize="9" fill="#ffffff" textAnchor="middle" fontWeight="bold">UPI</text>
                  </svg>
                </div>
                <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", background: "rgba(255, 200, 87, 0.14)", border: "1.5px solid rgba(229, 169, 53, 0.32)", padding: "6px 14px", borderRadius: "20px", fontSize: "12px", color: "#b45309", fontWeight: 700 }}>
                  <span>⚡ Instant Payment Verification</span>
                </div>
              </div>
            )}

            {/* CARDS (DEBIT / CREDIT) */}
            {selectedMethodId === "card" && (
              <div style={{ display: "grid", gap: "14px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "13px", fontWeight: 700, marginBottom: "6px", color: "#3f3f46" }}>
                    Cardholder Name <span style={{ color: "#e11d48" }}>*</span>
                  </label>
                  <input
                    type="text"
                    className="payment-input"
                    value={cardholderName}
                    onChange={(e) => {
                      setCardholderName(e.target.value);
                      clearError("cardholderName");
                    }}
                    placeholder="Full Name as on card"
                    style={{
                      width: "100%",
                      padding: "12px 14px",
                      borderRadius: "10px",
                      border: errors.cardholderName ? "2px solid #e11d48" : "1.5px solid rgba(24, 24, 27, 0.18)",
                      background: errors.cardholderName ? "rgba(225, 29, 72, 0.08)" : "#ffffff",
                      color: "#18181b",
                      fontSize: "14px",
                      outline: "none",
                      boxSizing: "border-box",
                    }}
                  />
                  {errors.cardholderName && (
                    <span style={{ color: "#be123c", fontSize: "12.5px", fontWeight: 600, display: "block", marginTop: "4px" }}>
                      ⚠️ {errors.cardholderName}
                    </span>
                  )}
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "13px", fontWeight: 700, marginBottom: "6px", color: "#3f3f46" }}>
                    Card Number <span style={{ color: "#e11d48" }}>*</span>
                  </label>
                  <input
                    type="text"
                    className="payment-input"
                    maxLength={19}
                    value={cardNumber}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, "").replace(/(.{4})/g, "$1 ").trim();
                      setCardNumber(val);
                      clearError("cardNumber");
                    }}
                    placeholder="4111 2222 3333 4444"
                    style={{
                      width: "100%",
                      padding: "12px 14px",
                      borderRadius: "10px",
                      border: errors.cardNumber ? "2px solid #e11d48" : "1.5px solid rgba(24, 24, 27, 0.18)",
                      background: errors.cardNumber ? "rgba(225, 29, 72, 0.08)" : "#ffffff",
                      color: "#18181b",
                      fontSize: "14px",
                      outline: "none",
                      boxSizing: "border-box",
                    }}
                  />
                  {errors.cardNumber && (
                    <span style={{ color: "#be123c", fontSize: "12.5px", fontWeight: 600, display: "block", marginTop: "4px" }}>
                      ⚠️ {errors.cardNumber}
                    </span>
                  )}
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
                  <div>
                    <label style={{ display: "block", fontSize: "13px", fontWeight: 700, marginBottom: "6px", color: "#3f3f46" }}>Expiry (MM / YY)</label>
                    <div style={{ display: "flex", gap: "8px" }}>
                      <select
                        className="payment-select"
                        value={cardExpiryMonth}
                        onChange={(e) => setCardExpiryMonth(e.target.value)}
                        style={{ flex: 1, padding: "11px", borderRadius: "10px", border: "1.5px solid rgba(24, 24, 27, 0.18)", background: "#ffffff", color: "#18181b", fontSize: "13.5px", outline: "none" }}
                      >
                        {EXPIRY_MONTHS.map((m) => (<option key={m} value={m}>{m}</option>))}
                      </select>
                      <select
                        className="payment-select"
                        value={cardExpiryYear}
                        onChange={(e) => setCardExpiryYear(e.target.value)}
                        style={{ flex: 1, padding: "11px", borderRadius: "10px", border: "1.5px solid rgba(24, 24, 27, 0.18)", background: "#ffffff", color: "#18181b", fontSize: "13.5px", outline: "none" }}
                      >
                        {EXPIRY_YEARS.map((y) => (<option key={y} value={y}>{y}</option>))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label style={{ display: "block", fontSize: "13px", fontWeight: 700, marginBottom: "6px", color: "#3f3f46" }}>
                      CVV <span style={{ color: "#e11d48" }}>*</span>
                    </label>
                    <input
                      type="password"
                      className="payment-input"
                      maxLength={4}
                      value={cardCvv}
                      onChange={(e) => {
                        setCardCvv(e.target.value.replace(/\D/g, ""));
                        clearError("cardCvv");
                      }}
                      placeholder="•••"
                      style={{
                        width: "100%",
                        padding: "12px 14px",
                        borderRadius: "10px",
                        border: errors.cardCvv ? "2px solid #e11d48" : "1.5px solid rgba(24, 24, 27, 0.18)",
                        background: errors.cardCvv ? "rgba(225, 29, 72, 0.08)" : "#ffffff",
                        color: "#18181b",
                        fontSize: "14px",
                        outline: "none",
                        boxSizing: "border-box",
                      }}
                    />
                    {errors.cardCvv && (
                      <span style={{ color: "#be123c", fontSize: "12.5px", fontWeight: 600, display: "block", marginTop: "4px" }}>
                        ⚠️ {errors.cardCvv}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* NET BANKING */}
            {selectedMethodId === "netbanking" && (
              <div>
                <h4 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 800, color: "#18181b" }}>Select Your Bank</h4>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: "10px" }}>
                  {POPULAR_BANKS.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setSelectedBank(b.id)}
                      style={{
                        padding: "12px 10px",
                        borderRadius: "10px",
                        border: selectedBank === b.id ? "2px solid #ffc857" : "1.5px solid rgba(24, 24, 27, 0.14)",
                        background: selectedBank === b.id ? "rgba(255, 200, 87, 0.14)" : "#ffffff",
                        fontWeight: 700,
                        fontSize: "12.5px",
                        cursor: "pointer",
                        color: selectedBank === b.id ? "#b45309" : "#3f3f46",
                        transition: "all 0.18s ease",
                      }}
                    >
                      {b.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* PAY AT VENUE */}
            {selectedMethodId === "cod" && (
              <div style={{ background: "#ffffff", padding: "16px", borderRadius: "12px", border: "1.5px solid rgba(24, 24, 27, 0.14)" }}>
                <strong style={{ fontSize: "14.5px", color: "#18181b" }}>💵 Pay upon arrival at the venue</strong>
                <p style={{ margin: "6px 0 0", fontSize: "13px", color: "#71717a", lineHeight: 1.5 }}>
                  You can pay <strong style={{ color: "#b45309" }}>{formatPrice(totalAmount)}</strong> directly at the counter via Cash, Google Pay, PhonePe, or Cards when you check in.
                </p>
              </div>
            )}

            {/* Billing Contact details */}
            <div style={{ marginTop: "18px", paddingTop: "18px", borderTop: "1px solid rgba(24, 24, 27, 0.12)", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "4px", color: "#3f3f46" }}>
                  Send Confirmation To (Email) <span style={{ color: "#e11d48" }}>*</span>
                </label>
                <input
                  type="email"
                  className="payment-input"
                  value={billingEmail}
                  onChange={(e) => {
                    setBillingEmail(e.target.value);
                    clearError("billingEmail");
                  }}
                  placeholder="user@example.com"
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    borderRadius: "8px",
                    border: errors.billingEmail ? "2px solid #e11d48" : "1.5px solid rgba(24, 24, 27, 0.18)",
                    background: errors.billingEmail ? "rgba(225, 29, 72, 0.08)" : "#ffffff",
                    color: "#18181b",
                    fontSize: "13px",
                    boxSizing: "border-box",
                    outline: "none",
                  }}
                />
                {errors.billingEmail && (
                  <span style={{ color: "#be123c", fontSize: "12px", fontWeight: 600, display: "block", marginTop: "4px" }}>
                    ⚠️ {errors.billingEmail}
                  </span>
                )}
              </div>
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#3f3f46" }}>
                    Mobile (SMS confirmation) <span style={{ color: "#e11d48" }}>*</span>
                  </label>
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: 700,
                      color: billingPhone.length === 10 ? "#b45309" : "#71717a",
                      transition: "color 0.2s ease",
                    }}
                  >
                    {billingPhone.length}/10 {billingPhone.length === 10 ? "✓" : "digits"}
                  </span>
                </div>
                <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                  <span
                    style={{
                      position: "absolute",
                      left: "12px",
                      color: "#71717a",
                      fontSize: "13px",
                      fontWeight: 700,
                      userSelect: "none",
                      pointerEvents: "none",
                    }}
                  >
                    +91
                  </span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={10}
                    className="payment-input"
                    value={billingPhone}
                    onChange={(e) => {
                      let digits = e.target.value.replace(/\D/g, "");
                      if (digits.startsWith("91") && digits.length > 10) {
                        digits = digits.slice(2);
                      }
                      digits = digits.slice(0, 10);
                      setBillingPhone(digits);
                      clearError("billingPhone");
                    }}
                    placeholder="9876543210"
                    style={{
                      width: "100%",
                      padding: "10px 65px 10px 44px",
                      borderRadius: "8px",
                      border: errors.billingPhone
                        ? "2px solid #e11d48"
                        : billingPhone.length === 10
                        ? "1.5px solid #ffc857"
                        : "1.5px solid rgba(24, 24, 27, 0.18)",
                      background: errors.billingPhone ? "rgba(225, 29, 72, 0.08)" : "#ffffff",
                      color: "#18181b",
                      fontSize: "13.5px",
                      fontWeight: 600,
                      letterSpacing: "0.5px",
                      boxSizing: "border-box",
                      outline: "none",
                    }}
                  />
                  {billingPhone.length < 10 && (
                    <button
                      type="button"
                      onClick={() => {
                        setBillingPhone("9876543210");
                        clearError("billingPhone");
                      }}
                      style={{
                        position: "absolute",
                        right: "6px",
                        background: "rgba(255, 200, 87, 0.14)",
                        border: "1px solid rgba(229, 169, 53, 0.32)",
                        color: "#b45309",
                        fontSize: "11px",
                        fontWeight: 700,
                        padding: "3px 8px",
                        borderRadius: "5px",
                        cursor: "pointer",
                      }}
                    >
                      Auto-Fill
                    </button>
                  )}
                </div>
                {errors.billingPhone && (
                  <span style={{ color: "#be123c", fontSize: "12px", fontWeight: 600, display: "block", marginTop: "4px" }}>
                    ⚠️ {errors.billingPhone}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Validation summary alert banner if any error exists */}
          {Object.keys(errors).length > 0 && (
            <div
              style={{
                background: "rgba(225, 29, 72, 0.08)",
                border: "1.5px solid #e11d48",
                borderRadius: "14px",
                padding: "14px 18px",
                color: "#be123c",
                fontSize: "13.5px",
                fontWeight: 600,
                marginBottom: "20px",
                display: "flex",
                alignItems: "center",
                gap: "10px",
              }}
            >
              <span style={{ fontSize: "18px" }}>⚠️</span>
              <div>
                <strong style={{ color: "#9f1239" }}>
                  {errors.submit ? "Unable to complete payment" : "Please complete all required fields above:"}
                </strong>
                <div style={{ fontSize: "12.5px", color: "#be123c", marginTop: "2px" }}>
                  {errors.submit || `Enter your ${selectedMethod.label} details, Email, and Mobile number before placing your booking.`}
                </div>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div style={{ display: "flex", alignItems: "center", gap: "14px", flexWrap: "wrap" }}>
            <button
              type="button"
              className="payment-back-btn"
              onClick={handleBackToGuests}
              style={{
                padding: "14px 28px",
                borderRadius: "30px",
                border: "1.5px solid rgba(24, 24, 27, 0.18)",
                background: "#ffffff",
                color: "#18181b",
                fontSize: "14px",
                fontWeight: 700,
                cursor: "pointer",
                transition: "all 0.18s ease",
              }}
            >
              ← Back to Guests
            </button>

            <button
              type="button"
              className="payment-submit-btn"
              disabled={isProcessing}
              onClick={handleCompletePayment}
              style={{
                flex: 1,
                padding: "14px 28px",
                borderRadius: "30px",
                border: "none",
                background: isProcessing ? "#cbd5e1" : "#ffc857",
                color: isProcessing ? "#334155" : "#18181b",
                fontSize: "15px",
                fontWeight: 800,
                cursor: isProcessing ? "not-allowed" : "pointer",
                boxShadow: isProcessing ? "none" : "0 6px 20px rgba(255, 200, 87, 0.28)",
                transition: "all 0.18s ease",
              }}
            >
              {isProcessing
                ? "Processing Payment..."
                : selectedMethodId === "cod"
                ? `Confirm Booking (${formatPrice(totalAmount)})`
                : `Pay ${formatPrice(totalAmount)} with ${selectedMethod.label}`}
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}
