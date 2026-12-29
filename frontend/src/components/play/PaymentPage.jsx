import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axiosInstance from "../../api/axios";
import { executeEventBookingAndPayment } from "../../api/eventsApi";
import { cancelPlayBooking, createPlayBooking } from "../../api/playApi";
import { loadRazorpayCheckout, createPaymentOrder, verifyPayment } from "../../api/paymentApi";
import BookingSteps from "./Booking/PlayBookingSteps";
import { getCurrentLocationName } from "../../utils/location";
import { getUpcomingIsoDate } from "../../utils/eventSchedule";
import { isUserLoggedIn, requireAuthForBooking } from "../../utils/authCheck";
import { isPlayBookingSlotPast } from "../../utils/playSlotTime";

const INDIAN_STATES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chandigarh",
  "Chhattisgarh",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu & Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Ladakh",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Puducherry",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
];

const inferDefaultState = (locationStr = "") => {
  const lower = String(locationStr).toLowerCase();
  if (lower.includes("chennai") || lower.includes("tamil")) return "Tamil Nadu";
  if (lower.includes("bengaluru") || lower.includes("bangalore") || lower.includes("karnataka")) return "Karnataka";
  if (lower.includes("hyderabad") || lower.includes("telangana")) return "Telangana";
  if (lower.includes("mumbai") || lower.includes("pune") || lower.includes("maharashtra")) return "Maharashtra";
  if (lower.includes("delhi") || lower.includes("gurugram") || lower.includes("noida")) return "Delhi";
  return "";
};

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
    brandColor: "#b45309",
    bgLight: "rgba(255, 200, 87, 0.14)",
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

  const [storedUserProfile] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("cityspace_user") || "null");
    } catch {
      return null;
    }
  });

  const [selectedMethodId, setSelectedMethodId] = useState("gpay");
  const [upiId, setUpiId] = useState("");
  const [showQrCode, setShowQrCode] = useState(false);
  const [selectedBank, setSelectedBank] = useState("sbi");
  const [cardholderName, setCardholderName] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiryMonth, setCardExpiryMonth] = useState("12");
  const [cardExpiryYear, setCardExpiryYear] = useState("28");
  const [cardCvv, setCardCvv] = useState("");
  const [customerName, setCustomerName] = useState(
    () => storedUserProfile?.fullName || storedUserProfile?.userName || storedUserProfile?.name || ""
  );
  const [billingEmail, setBillingEmail] = useState(() => storedUserProfile?.email || "");
  const [billingPhone, setBillingPhone] = useState(() => {
    const raw = storedUserProfile?.phoneno || storedUserProfile?.mobile || storedUserProfile?.phone || "";
    return String(raw).replace(/\D/g, "").slice(0, 10);
  });
  const [billingState, setBillingState] = useState(() => {
    const loc = location.state?.booking?.experience?.location || "";
    return inferDefaultState(loc) || "Tamil Nadu";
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

  // Extract booking details from location state, sessionStorage, or fallback
  const savedBooking = (() => {
    try {
      return JSON.parse(sessionStorage.getItem("cityspace_current_booking") || "null");
    } catch {
      return null;
    }
  })();
  const bookingData = location.state?.booking || savedBooking;
  const experience = bookingData?.experience || location.state?.experience || {
    title: "Chennai Sports & Experience",
    name: "Chennai Sports & Experience",
    date: location.state?.bookingDate || "Today",
    time: location.state?.bookingTime || "06:00 PM",
    location: "Chennai",
    priceNum: 450,
  };

  const guests = bookingData?.guests || location.state?.guests || { adult: 1, child: 0, infant: 0 };
  const guestSummary = bookingData?.guestSummary || "1 Court";
  const rawSubtotal =
    bookingData?.priceDetails?.subtotal ??
    Number(String(experience?.priceNum ?? experience?.price ?? 900).replace(/[^\d.]/g, "") || 900);
  const rawTaxes =
    bookingData?.priceDetails?.taxesAndFees != null
      ? Number(bookingData.priceDetails.taxesAndFees)
      : Math.round(rawSubtotal * 0.08);
  const totalAmount = bookingData?.priceDetails?.total ?? (rawSubtotal + rawTaxes);

  const bookingLocation = experience?.location || "Chennai";
  const [locationName, setLocationName] = useState(bookingLocation);

  const formatPrice = (amt) => `₹${Number(amt || 0).toLocaleString("en-IN")}`;

  useEffect(() => {
    let isMounted = true;
    if (experience?.isPlayGame || experience?.isPlayVenue) {
      setLocationName(bookingLocation);
      return () => {
        isMounted = false;
      };
    }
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
  }, [bookingLocation, experience?.isPlayGame, experience?.isPlayVenue]);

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
    if (
      isPlayCheckout &&
      isPlayBookingSlotPast(
        bookingData?.bookingDateIso || bookingData?.bookingDate || experience?.date,
        bookingData?.bookingTime || experience?.time
      )
    ) {
      setErrors({ submit: "This slot has already started. Please select a future slot." });
      return;
    }

    if (!isUserLoggedIn()) {
      setErrors({ submit: "First sign in, then proceed with booking." });
      requireAuthForBooking(navigate, "Please sign in first to proceed with booking.");
      return;
    }

    const validationErrors = {};

    // 1. Validate UPI fields if UPI app is selected without QR mode
    if (!isPlayCheckout && ["gpay", "phonepe", "paytm"].includes(selectedMethodId) && !showQrCode) {
      const trimmedUpi = upiId.trim();
      if (!trimmedUpi) {
        validationErrors.upiId = `Please enter your ${selectedMethod.label} UPI ID (e.g. yourname${selectedMethod.defaultHandle || "@upi"})`;
      } else if (!trimmedUpi.includes("@") || trimmedUpi.length < 4) {
        validationErrors.upiId = `Please enter a valid UPI ID with '@' (e.g. yourname${selectedMethod.defaultHandle || "@oksbi"})`;
      }
    }

    // 2. Validate Card fields if card payment is selected
    if (!isPlayCheckout && selectedMethodId === "card") {
      if (!cardholderName.trim()) {
        validationErrors.cardholderName = "Please enter cardholder name";
      }
      const cleanCard = cardNumber.replace(/\s/g, "");
      if (!cleanCard || cleanCard.length < 15) {
        validationErrors.cardNumber = "Please enter a valid 16-digit card number";
      }
      if (!cardCvv || cardCvv.length < 3) {
        validationErrors.cardCvv = "Please enter 3 or 4 digit CVV";
      }
    }

    // 3. Validate Customer Name
    const trimmedName = customerName.trim();
    if (!trimmedName) {
      validationErrors.customerName = "Full name is required for booking confirmation";
    }

    // 4. Validate Email for confirmation
    const trimmedEmail = billingEmail.trim();
    const emailRegex = /^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
    if (!trimmedEmail) {
      validationErrors.billingEmail = "Email is required to send your booking confirmation & ticket";
    } else if (!emailRegex.test(trimmedEmail)) {
      validationErrors.billingEmail = "Please enter a valid email address (e.g. name@example.com)";
    }

    // 5. Validate Phone for SMS confirmation
    const cleanPhone = billingPhone.trim().replace(/\D/g, "");
    if (!cleanPhone) {
      validationErrors.billingPhone = "Mobile number is required for SMS confirmation and slot alerts";
    } else if (cleanPhone.length < 10 || cleanPhone.length > 15) {
      validationErrors.billingPhone = "Please enter a valid 10-digit mobile number";
    }

    // 6. Validate State
    if (!billingState.trim()) {
      validationErrors.billingState = "Please select your state";
    }

    // If there are validation errors, block booking and highlight fields
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setIsProcessing(true);

    let backendBookingId = null;
    let backendStatus = null;
    let createdPlayBookingId = null;
    let paymentCallbackStarted = false;
    let razorpayPaymentId = null;
    const finalEventId = experience?.id || experience?.eventId || "CSEVT001";
    const finalVendorId = bookingData?.vendorId || experience?.vendorId || experience?.id || "VND001";
    const guestCount = guests?.adult || guests?.total || (parseInt(guestSummary, 10) || 1);
    const resolvedUserId = String(
      storedUserProfile?.userId ||
      storedUserProfile?.user?.userId ||
      storedUserProfile?.id ||
      storedUserProfile?.user?.id ||
      (storedUserProfile?.authId != null ? String(storedUserProfile.authId) : "") ||
      storedUserProfile?.email ||
      trimmedEmail
    ).trim();

    try {
      if (location.state?.isStoreOrder) {
        const storeCartItems = location.state?.cartItems || [];
        const isDirect = storeCartItems.length === 1 && storeCartItems[0].productId;
        const res = await axiosInstance.post("/user/store/payment", {
          userId: resolvedUserId,
          checkoutType: isDirect ? "DIRECT" : "CART",
          productId: isDirect ? storeCartItems[0].productId : null,
          quantity: isDirect ? storeCartItems[0].quantity : null,
          paymentMethod: selectedMethod.id?.toUpperCase() === "COD" ? "COD" : (selectedMethod.type?.includes("upi") ? "UPI" : "CARD"),
          recipientName: trimmedName || cardholderName || "Guest User",
          phoneNumber: cleanPhone,
          address: "123, Anna Salai",
          city: "Chennai",
          state: billingState.trim(),
          pincode: "600002"
        });
        if (res.data && res.data.bookingId) {
          backendBookingId = res.data.bookingId;
          backendStatus = res.data.paymentStatus === "PENDING" ? "CONFIRMED" : "PENDING";
        }
        if (selectedMethodId !== "cod" && res.data?.razorpayOrderId && res.data?.razorpayKeyId) {
          const RazorpayCheckout = await loadRazorpayCheckout();
          const storePayRes = await new Promise((resolve, reject) => {
            let settled = false;
            const settle = (cb, val) => {
              if (settled) return;
              settled = true;
              cb(val);
            };
            const checkout = new RazorpayCheckout({
              key: res.data.razorpayKeyId,
              amount: res.data.amount,
              currency: res.data.currency || "INR",
              name: location.state?.storeName || "CitySpace Store",
              description: "Store order payment",
              order_id: res.data.razorpayOrderId,
              prefill: {
                name: trimmedName,
                email: trimmedEmail,
                contact: cleanPhone,
              },
              handler: async (response) => {
                paymentCallbackStarted = true;
                try {
                  const verification = await verifyPayment(response);
                  if (verification?.paymentStatus !== "SUCCESS") {
                    throw new Error("Payment verification failed.");
                  }
                  settle(resolve, response);
                } catch (err) {
                  settle(reject, err);
                }
              },
              modal: {
                ondismiss: () =>
                  settle(reject, new Error("Payment was cancelled. Your order was not confirmed.")),
              },
              theme: { color: "#ffc857" },
            });
            checkout.on("payment.failed", (resp) =>
              settle(reject, new Error(resp?.error?.description || "Store payment failed."))
            );
            checkout.open();
          });
          razorpayPaymentId = storePayRes.razorpay_payment_id;
          backendStatus = "CONFIRMED";
        }
      } else if (isPlayCheckout) {
        const bookingDetailsSummary = [
          experience?.title || experience?.name,
          guestSummary,
          bookingData?.bookingTime || experience?.time,
          selectedMethod.label,
        ]
          .filter(Boolean)
          .join(" | ");

        const playRes = await createPlayBooking({
          vendorId: finalVendorId,
          userId: resolvedUserId,
          customerName: trimmedName,
          mobileNumber: cleanPhone,
          email: trimmedEmail,
          state: billingState.trim(),
          bookingDetails: bookingDetailsSummary,
          bookingDate: bookingData?.bookingDateIso || bookingData?.bookingDate || experience?.date,
          bookingTime: bookingData?.bookingTime || experience?.time,
          amount: totalAmount,
          paymentMethod: selectedMethodId === "cod" ? "PAY_AT_VENUE" : selectedMethod.label,
        });
        if (playRes && (playRes.bookingId || playRes.id)) {
          backendBookingId = playRes.bookingId || playRes.id;
          createdPlayBookingId = backendBookingId;
          backendStatus = playRes.status;
        } else {
          throw new Error("Play booking was created without a confirmation ID.");
        }

        if (selectedMethodId !== "cod") {
          const orderResponse = await createPaymentOrder(backendBookingId, resolvedUserId);
          if (!orderResponse?.razorpayOrderId || !orderResponse?.razorpayKeyId || Number(orderResponse.amount) <= 0) {
            throw new Error("Unable to start secure payment for this Play booking.");
          }

          const RazorpayCheckout = await loadRazorpayCheckout();
          const paymentResponse = await new Promise((resolve, reject) => {
            let settled = false;
            const settle = (callback, value) => {
              if (settled) return;
              settled = true;
              callback(value);
            };
            const checkout = new RazorpayCheckout({
              key: orderResponse.razorpayKeyId,
              amount: orderResponse.amount,
              currency: orderResponse.currency || "INR",
              name: experience?.title || experience?.name || "Play booking",
              description: `Play booking payment (${guestSummary})`,
              order_id: orderResponse.razorpayOrderId,
              method: selectedMethod.type === "card"
                ? { card: true }
                : selectedMethod.type === "netbanking"
                  ? { netbanking: true }
                  : { upi: true },
              prefill: {
                name: trimmedName,
                email: trimmedEmail,
                contact: cleanPhone,
              },
              handler: async (response) => {
                paymentCallbackStarted = true;
                try {
                  const verification = await verifyPayment(response);
                  if (verification?.paymentStatus !== "SUCCESS") {
                    throw new Error("The payment could not be verified. Please contact support before retrying.");
                  }
                  settle(resolve, response);
                } catch (error) {
                  settle(reject, error);
                }
              },
              modal: {
                ondismiss: () => settle(
                  reject,
                  new Error("Payment was cancelled. Your Play booking was not confirmed.")
                ),
              },
              theme: { color: "#ffc857" },
            });
            checkout.on("payment.failed", (response) => settle(
              reject,
              new Error(response?.error?.description || "Play payment failed.")
            ));
            checkout.open();
          });

          razorpayPaymentId = paymentResponse.razorpay_payment_id;
          backendStatus = "CONFIRMED";
        }
      } else {
        const result = await executeEventBookingAndPayment({
          bookingInput: {
            eventId: finalEventId,
            userId: resolvedUserId,
            vendorId: finalVendorId,
            bookingDate: bookingData?.bookingDate || experience?.date || getUpcomingIsoDate(0),
            slotId: bookingData?.slotId || bookingData?.bookingTime || experience?.time || "06:00 PM",
            ticketCategoryId: bookingData?.ticketCategoryId || "",
            ticketTier: bookingData?.ticketTier || bookingData?.tier || "",
            numberOfTickets: guestCount,
            amount: totalAmount,
            totalAmount,
            paymentMethod: selectedMethodId === "cod" ? "PAY_AT_VENUE" : selectedMethod.label,
            paymentApp: selectedMethod.type?.includes("upi") ? selectedMethod.id : "",
            upiId: selectedMethod.type?.includes("upi") ? upiId.trim() : "",
            attendeeName: trimmedName || cardholderName || "Guest User",
            attendeeEmail: trimmedEmail,
            attendeePhone: cleanPhone,
          },
          eventTitle: experience?.title || experience?.name || "CitySpace Event",
          description: `Event ticket booking (${guestSummary})`,
          attendee: {
            name: trimmedName || cardholderName || "Guest User",
            email: trimmedEmail,
            phone: cleanPhone,
          },
        });
        backendBookingId = result.bookingId;
        backendStatus = result.status || "CONFIRMED";
        razorpayPaymentId = result.razorpayPaymentId || null;
      }
    } catch (err) {
      console.error("Backend booking API error:", err);
      if (createdPlayBookingId && selectedMethodId !== "cod" && !paymentCallbackStarted) {
        try {
          await cancelPlayBooking(createdPlayBookingId);
        } catch (cancelError) {
          console.error("Unable to release the pending Play booking:", cancelError);
        }
      }
      const status = err?.response?.status;
      const errData = err?.response?.data;
      const msg =
        status === 401 || status === 403
          ? "Please sign in first to complete your Play booking."
          : (typeof errData === "string" ? errData : errData?.message || errData?.error) ||
            "Unable to complete booking right now. Please check your details and try again.";
      setErrors({ submit: msg });
      setIsProcessing(false);
      return;
    }

    const generatedConf = backendBookingId || `CS-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;

    const bookingPayload = {
      bookingId: generatedConf,
      confirmationNumber: generatedConf,
      status: backendStatus || "PENDING",
      experience: {
        id: location.state?.isStoreOrder ? (location.state?.storeId || "STR001") : finalEventId,
        title: location.state?.isStoreOrder ? (location.state?.storeName || "Store Order") : (experience.title || experience.name || "Sports Booking"),
        name: location.state?.isStoreOrder ? (location.state?.storeName || "Store Order") : (experience.title || experience.name || "Sports Booking"),
        date: bookingData?.bookingDate || experience.date || new Date().toLocaleDateString(),
        time: location.state?.isStoreOrder ? "Express Delivery" : (bookingData?.bookingTime || experience.time || "06:00 PM"),
        location: locationName || "Chennai",
        image: location.state?.isStoreOrder ? location.state?.cartItems?.[0]?.img : experience.image,
      },
      guests,
      guestSummary,
      priceDetails: {
        subtotal: rawSubtotal,
        taxesAndFees: rawTaxes,
        total: totalAmount,
      },
      paymentMethod: selectedMethod.label,
      transactionId: razorpayPaymentId || (selectedMethodId === "cod" ? "PAY-AT-VENUE" : ""),
      paymentStatus: selectedMethodId === "cod" ? "PENDING" : "SUCCESS",
      amount: totalAmount,
      upiId: selectedMethod.type === "upi-app" ? upiId || `user${selectedMethod.defaultHandle || "@upi"}` : undefined,
      contact: {
        name: trimmedName,
        email: trimmedEmail,
        phone: cleanPhone,
        state: billingState.trim(),
      },
    };

    setIsProcessing(false);
    const confirmationPath =
      experience?.isPlayGame || experience?.isPlayVenue || bookingData?.isPlayGame
        ? `/play/confirmation?bookingId=${encodeURIComponent(generatedConf)}`
        : "/confirmation";
    navigate(confirmationPath, {
      state: {
        paymentMethod: selectedMethod.label,
        booking: bookingPayload,
      },
    });
  };

  return (
    <main className="payment-page" style={{ minHeight: "100vh", background: "linear-gradient(180deg, #ffffff 0%, #ffffff 26%, #ffffff 60%, #ffffff 100%)", padding: "28px 24px 64px", fontFamily: "var(--cs-font-body, 'Inter', sans-serif)", color: "#18181b" }}>
      <div style={{ maxWidth: "1240px", margin: "0 auto", display: "grid", gridTemplateColumns: "300px 1fr", gap: "28px", alignItems: "start" }}>
        
        {/* Left Column: Booking Steps & Summary Card */}
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          {/* Booking Steps Indicator with 5 Steps */}
          <BookingSteps currentStep={4} />

          {/* Booking Overview Card */}
          <aside style={{ background: "#ffffff", borderRadius: "20px", border: "1px solid rgba(24, 24, 27, 0.12)", padding: "22px", boxShadow: "0 14px 36px rgba(24, 24, 27, 0.09)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "14px" }}>
              <span style={{ fontSize: "20px" }}>🏟️</span>
              <div>
                <span style={{ fontSize: "11px", fontWeight: 700, color: "#b45309", textTransform: "uppercase", letterSpacing: "0.5px" }}>Selected Experience</span>
                <h3 style={{ margin: "2px 0 0", fontSize: "16px", fontWeight: 800, color: "#18181b", fontFamily: "var(--cs-font-heading, 'Plus Jakarta Sans', sans-serif)" }}>
                  {experience.title || experience.name || "Sports Arena Booking"}
                </h3>
              </div>
            </div>

            <div style={{ display: "grid", gap: "10px", fontSize: "13px", padding: "14px 0", borderTop: "1px solid rgba(24, 24, 27, 0.12)", borderBottom: "1px solid rgba(24, 24, 27, 0.12)", color: "#3f3f46" }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#71717a" }}>Date</span>
                <strong>{bookingData?.bookingDate || experience.date || "Today"}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#71717a" }}>Time</span>
                <strong>{bookingData?.bookingTime || experience.time || "06:00 PM"}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#71717a" }}>Guests / Slots</span>
                <strong>{guestSummary}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#71717a" }}>Location</span>
                <strong>{locationName}</strong>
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
        <section style={{ background: "#ffffff", borderRadius: "24px", border: "1px solid rgba(24, 24, 27, 0.12)", padding: "32px 36px", boxShadow: "0 18px 44px rgba(24, 24, 27, 0.1)" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "22px", flexWrap: "wrap", gap: "12px" }}>
            <div>
              <div style={{ display: "inline-block", background: "rgba(255, 200, 87, 0.14)", border: "1px solid rgba(229, 169, 53, 0.3)", color: "#b45309", padding: "4px 12px", borderRadius: "20px", fontSize: "12px", fontWeight: 800, marginBottom: "8px", letterSpacing: "0.3px", fontFamily: "var(--cs-font-heading, 'Plus Jakarta Sans', sans-serif)" }}>
                04 PAYMENT
              </div>
              <h1 style={{ fontSize: "26px", fontWeight: 800, color: "#18181b", margin: 0, fontFamily: "var(--cs-font-heading, 'Plus Jakarta Sans', sans-serif)" }}>
                Choose Online Payment Method
              </h1>
              <p style={{ margin: "4px 0 0", color: "#71717a", fontSize: "14px" }}>
                100% Safe &amp; Encrypted Payments via UPI, Cards, and Net Banking.
              </p>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "6px", background: "#ffffff", border: "1px solid rgba(24, 24, 27, 0.14)", padding: "6px 12px", borderRadius: "10px", fontSize: "12px", fontWeight: 600, color: "#b45309" }}>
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
                    border: isSelected ? `2px solid ${method.brandColor}` : "1.5px solid rgba(24, 24, 27, 0.14)",
                    background: isSelected ? method.bgLight : "#ffffff",
                    cursor: "pointer",
                    transition: "all 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
                    textAlign: "center",
                    boxShadow: isSelected ? "0 6px 18px rgba(24, 24, 27, 0.1)" : "none",
                  }}
                >
                  <span style={{ fontSize: "13px", fontWeight: 800, color: method.brandColor }}>
                    {method.icon}
                  </span>
                  <span style={{ fontSize: "13px", fontWeight: isSelected ? 800 : 600, color: "#18181b" }}>
                    {method.label}
                  </span>
                  <span style={{ fontSize: "10.5px", color: "#71717a" }}>
                    {method.subtext}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Payment Method Details & Fields */}
          <div style={{ background: "#ffffff", border: "1px solid rgba(24, 24, 27, 0.12)", borderRadius: "18px", padding: "24px", marginBottom: "26px" }}>
            {isPlayCheckout && selectedMethodId !== "cod" && (
              <p style={{ margin: 0, color: "#52525b", fontSize: "14px", lineHeight: 1.6 }}>
                Your booking will be saved first. Complete payment securely in Razorpay checkout; card and UPI details are entered only there.
              </p>
            )}

            {/* GOOGLE PAY (GPay) */}
            {!isPlayCheckout && selectedMethodId === "gpay" && (
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <div style={{ width: "36px", height: "36px", borderRadius: "10px", background: "#1a73e8", color: "#ffffff", display: "grid", placeItems: "center", fontWeight: 900, fontSize: "14px" }}>
                      G
                    </div>
                    <div>
                      <h4 style={{ margin: 0, fontSize: "16px", fontWeight: 800, color: "#18181b", fontFamily: "var(--cs-font-heading, 'Plus Jakarta Sans', sans-serif)" }}>Google Pay UPI</h4>
                      <p style={{ margin: 0, fontSize: "12px", color: "#71717a" }}>Enter UPI ID or click to pay instantly with Google Pay</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowQrCode(!showQrCode)}
                    style={{ background: "#ffffff", border: "1px solid rgba(24, 24, 27, 0.18)", borderRadius: "8px", padding: "6px 12px", fontSize: "12px", fontWeight: 700, color: "#1d4ed8", cursor: "pointer" }}
                  >
                    {showQrCode ? "Enter UPI ID" : "Show GPay QR Code"}
                  </button>
                </div>

                {showQrCode ? (
                  <div style={{ textAlign: "center", padding: "20px 0" }}>
                    <div style={{ width: "180px", height: "180px", margin: "0 auto 12px", background: "#ffffff", padding: "12px", borderRadius: "12px", border: "2px dashed #1d4ed8", display: "grid", placeItems: "center" }}>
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
                        style={{ background: "rgba(37, 99, 235, 0.1)", border: "1px solid rgba(37, 99, 235, 0.3)", color: "#1d4ed8", fontWeight: 700, fontSize: "12.5px", padding: "0 14px", borderRadius: "10px", cursor: "pointer" }}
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
            {!isPlayCheckout && selectedMethodId === "phonepe" && (
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <div style={{ width: "36px", height: "36px", borderRadius: "10px", background: "#5f259f", color: "#ffffff", display: "grid", placeItems: "center", fontWeight: 900, fontSize: "14px" }}>
                      पे
                    </div>
                    <div>
                      <h4 style={{ margin: 0, fontSize: "16px", fontWeight: 800, color: "#18181b", fontFamily: "var(--cs-font-heading, 'Plus Jakarta Sans', sans-serif)" }}>PhonePe UPI</h4>
                      <p style={{ margin: 0, fontSize: "12px", color: "#71717a" }}>Pay directly via PhonePe mobile number or VPA</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowQrCode(!showQrCode)}
                    style={{ background: "#ffffff", border: "1px solid rgba(24, 24, 27, 0.18)", borderRadius: "8px", padding: "6px 12px", fontSize: "12px", fontWeight: 700, color: "#6d28d9", cursor: "pointer" }}
                  >
                    {showQrCode ? "Enter UPI ID" : "Show PhonePe QR"}
                  </button>
                </div>

                {showQrCode ? (
                  <div style={{ textAlign: "center", padding: "20px 0" }}>
                    <div style={{ width: "180px", height: "180px", margin: "0 auto 12px", background: "#ffffff", padding: "12px", borderRadius: "12px", border: "2px dashed #6d28d9", display: "grid", placeItems: "center" }}>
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
                        style={{ background: "rgba(109, 40, 217, 0.1)", border: "1px solid rgba(109, 40, 217, 0.3)", color: "#6d28d9", fontWeight: 700, fontSize: "12.5px", padding: "0 14px", borderRadius: "10px", cursor: "pointer" }}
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
            {!isPlayCheckout && selectedMethodId === "paytm" && (
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "16px" }}>
                  <div style={{ width: "36px", height: "36px", borderRadius: "10px", background: "#002e6e", color: "#38bdf8", display: "grid", placeItems: "center", fontWeight: 900, fontSize: "11px" }}>
                    Paytm
                  </div>
                  <div>
                    <h4 style={{ margin: 0, fontSize: "16px", fontWeight: 800, color: "#18181b", fontFamily: "var(--cs-font-heading, 'Plus Jakarta Sans', sans-serif)" }}>Paytm UPI &amp; Wallet</h4>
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
                      style={{ background: "rgba(2, 132, 199, 0.1)", border: "1px solid rgba(2, 132, 199, 0.3)", color: "#0369a1", fontWeight: 700, fontSize: "12.5px", padding: "0 14px", borderRadius: "10px", cursor: "pointer" }}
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
            {!isPlayCheckout && selectedMethodId === "upi-qr" && (
              <div style={{ textAlign: "center", padding: "10px 0" }}>
                <h4 style={{ margin: "0 0 6px", fontSize: "16px", fontWeight: 800, color: "#18181b", fontFamily: "var(--cs-font-heading, 'Plus Jakarta Sans', sans-serif)" }}>Scan Dynamic UPI QR Code</h4>
                <p style={{ margin: "0 0 16px", fontSize: "12.5px", color: "#71717a" }}>Open any UPI App (GPay, PhonePe, Paytm, BHIM, Cred) and scan below</p>
                <div style={{ width: "190px", height: "190px", margin: "0 auto 14px", background: "#ffffff", padding: "14px", borderRadius: "14px", border: "2px dashed #ffc857", display: "grid", placeItems: "center" }}>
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
                <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", background: "rgba(255, 200, 87, 0.14)", border: "1px solid rgba(229, 169, 53, 0.32)", padding: "6px 14px", borderRadius: "20px", fontSize: "12px", color: "#b45309", fontWeight: 700 }}>
                  <span>⚡ Instant Payment Verification</span>
                </div>
              </div>
            )}

            {/* CARDS (DEBIT / CREDIT) */}
            {!isPlayCheckout && selectedMethodId === "card" && (
              <div style={{ display: "grid", gap: "14px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "13px", fontWeight: 700, marginBottom: "6px", color: "#3f3f46" }}>
                    Cardholder Name <span style={{ color: "#e11d48" }}>*</span>
                  </label>
                  <input
                    type="text"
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
                        value={cardExpiryMonth}
                        onChange={(e) => setCardExpiryMonth(e.target.value)}
                        style={{ flex: 1, padding: "11px", borderRadius: "10px", border: "1.5px solid rgba(24, 24, 27, 0.18)", background: "#ffffff", color: "#18181b", fontSize: "13.5px" }}
                      >
                        {EXPIRY_MONTHS.map((m) => (<option key={m} value={m}>{m}</option>))}
                      </select>
                      <select
                        value={cardExpiryYear}
                        onChange={(e) => setCardExpiryYear(e.target.value)}
                        style={{ flex: 1, padding: "11px", borderRadius: "10px", border: "1.5px solid rgba(24, 24, 27, 0.18)", background: "#ffffff", color: "#18181b", fontSize: "13.5px" }}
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
            {!isPlayCheckout && selectedMethodId === "netbanking" && (
              <div>
                <h4 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 800, color: "#18181b", fontFamily: "var(--cs-font-heading, 'Plus Jakarta Sans', sans-serif)" }}>Select Your Bank</h4>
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
                        background: selectedBank === b.id ? "rgba(255, 200, 87, 0.16)" : "#ffffff",
                        fontWeight: 700,
                        fontSize: "12.5px",
                        cursor: "pointer",
                        color: selectedBank === b.id ? "#b45309" : "#3f3f46",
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
              <div style={{ background: "#ffffff", padding: "16px", borderRadius: "12px", border: "1px solid rgba(24, 24, 27, 0.14)" }}>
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
                  Customer Name <span style={{ color: "#e11d48" }}>*</span>
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => {
                    setCustomerName(e.target.value);
                    clearError("customerName");
                  }}
                  placeholder="Full Name"
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    borderRadius: "8px",
                    border: errors.customerName ? "2px solid #e11d48" : "1px solid rgba(24, 24, 27, 0.18)",
                    background: errors.customerName ? "rgba(225, 29, 72, 0.08)" : "#ffffff",
                    color: "#18181b",
                    fontSize: "13px",
                    boxSizing: "border-box",
                  }}
                />
                {errors.customerName && (
                  <span style={{ color: "#be123c", fontSize: "12px", fontWeight: 600, display: "block", marginTop: "4px" }}>
                    ⚠️ {errors.customerName}
                  </span>
                )}
              </div>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "4px", color: "#3f3f46" }}>
                  State <span style={{ color: "#e11d48" }}>*</span>
                </label>
                <select
                  value={billingState}
                  onChange={(e) => {
                    setBillingState(e.target.value);
                    clearError("billingState");
                  }}
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    borderRadius: "8px",
                    border: errors.billingState ? "2px solid #e11d48" : "1px solid rgba(24, 24, 27, 0.18)",
                    background: errors.billingState ? "rgba(225, 29, 72, 0.08)" : "#ffffff",
                    color: "#18181b",
                    fontSize: "13px",
                    boxSizing: "border-box",
                  }}
                >
                  <option value="">Select state</option>
                  {INDIAN_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
                {errors.billingState && (
                  <span style={{ color: "#be123c", fontSize: "12px", fontWeight: 600, display: "block", marginTop: "4px" }}>
                    ⚠️ {errors.billingState}
                  </span>
                )}
              </div>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "4px", color: "#3f3f46" }}>
                  Send Confirmation To (Email) <span style={{ color: "#e11d48" }}>*</span>
                </label>
                <input
                  type="email"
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
                    border: errors.billingEmail ? "2px solid #e11d48" : "1px solid rgba(24, 24, 27, 0.18)",
                    background: errors.billingEmail ? "rgba(225, 29, 72, 0.08)" : "#ffffff",
                    color: "#18181b",
                    fontSize: "13px",
                    boxSizing: "border-box",
                  }}
                />
                {errors.billingEmail && (
                  <span style={{ color: "#be123c", fontSize: "12px", fontWeight: 600, display: "block", marginTop: "4px" }}>
                    ⚠️ {errors.billingEmail}
                  </span>
                )}
              </div>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "4px", color: "#3f3f46" }}>
                  Mobile (SMS confirmation) <span style={{ color: "#e11d48" }}>*</span>
                </label>
                <input
                  type="tel"
                  maxLength={10}
                  value={billingPhone}
                  onChange={(e) => {
                    setBillingPhone(e.target.value.replace(/\D/g, "").slice(0, 10));
                    clearError("billingPhone");
                  }}
                  placeholder="9876543210"
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    borderRadius: "8px",
                    border: errors.billingPhone ? "2px solid #e11d48" : "1px solid rgba(24, 24, 27, 0.18)",
                    background: errors.billingPhone ? "rgba(225, 29, 72, 0.08)" : "#ffffff",
                    color: "#18181b",
                    fontSize: "13px",
                    boxSizing: "border-box",
                  }}
                />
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
                border: "1.5px solid rgba(225, 29, 72, 0.38)",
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
                  {errors.submit ? errors.submit : "Please complete all required fields above:"}
                </strong>
                {!errors.submit && (
                  <div style={{ fontSize: "12.5px", color: "#be123c", marginTop: "2px" }}>
                    Enter your {selectedMethod.label} details, Name, State, Email, and Mobile number before placing your booking.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div style={{ display: "flex", alignItems: "center", gap: "14px", flexWrap: "wrap" }}>
            <button
              type="button"
              disabled={isProcessing}
              onClick={handleCompletePayment}
              style={{
                flex: 1,
                padding: "14px 28px",
                borderRadius: "30px",
                border: "none",
                background: isProcessing ? "#cbd5e1" : "linear-gradient(135deg, #ffc857 0%, #e5a935 100%)",
                color: isProcessing ? "#334155" : "#18181b",
                fontSize: "15px",
                fontWeight: 800,
                fontFamily: "var(--cs-font-heading, 'Plus Jakarta Sans', sans-serif)",
                cursor: isProcessing ? "not-allowed" : "pointer",
                boxShadow: "0 8px 24px rgba(255, 200, 87, 0.28)",
                transition: "all 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
              }}
            >
              {isProcessing
                ? "Processing Payment..."
                : selectedMethodId === "cod"
                ? `Confirm Booking (${formatPrice(totalAmount)})`
                : isPlayCheckout
                  ? `Pay ${formatPrice(totalAmount)} securely with Razorpay`
                  : `Pay ${formatPrice(totalAmount)} with ${selectedMethod.label}`}
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}
