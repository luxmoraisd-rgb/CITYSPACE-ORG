import { useState, useEffect, useMemo } from "react";
import { useLocation, useNavigate, useParams, Link, useSearchParams } from "react-router-dom";
import {
  HiOutlineArrowLeft,
  HiOutlineCalendar,
  HiOutlineLocationMarker,
  HiOutlineClock,
  HiOutlineTicket,
  HiOutlineShieldCheck,
  HiOutlineCheckCircle,
  HiOutlineUser,
  HiOutlineMail,
  HiOutlinePhone,
  HiOutlineSparkles,
  HiOutlineX,
  HiOutlineSearch,
  HiOutlinePrinter,
  HiOutlineRefresh,
  HiOutlineLightningBolt,
  HiOutlineLockClosed,
  HiOutlineLibrary,
  HiOutlineCheck,
  HiOutlineQrcode,
} from "react-icons/hi";
import { executeEventBookingAndPayment, fetchAllEvents, fetchEventById, fetchEventSlots, fetchEventTicketCategories, normalizeBackendEvents } from "../../api/eventsApi";
import { QRCodeSVG } from "qrcode.react";
import { saveBooking } from "../../utils/bookingStorage";
import {
  parseEventSchedule,
  getUpcomingDateDisplay,
  getUpcomingDateRangeDisplay,
  isPresentOrFutureDateStr,
  formatIsoOrDisplayDate,
  formatTimeSlot,
} from "../../utils/eventSchedule";
import { getAuthUser, isUserLoggedIn, requireAuthForBooking } from "../../utils/authCheck";
import eventsBannerImg from "../../Assets/events banner.jpg";
import "./EventBookingPage.css";

const DEFAULT_EVENT = {
  id: 1,
  title: "Garba Ni Raat 2.0 - Dandiya Night 2026",
  category: "Garba & Dandiya",
  location: "One7 Sports Park, Sector 48, Gurugram",
  date: `${getUpcomingDateDisplay(1)}, 05:30 PM`,
  time: "05:30 PM",
  image: "/images/music/garba_groove.svg",
  price: "₹999 onwards",
  priceValue: 999,
  organizer: "Vibrant Beats Entertainment",
  rating: "0.0",
};

const FEATURED_CATALOG = [
  DEFAULT_EVENT,
  {
    id: 1104,
    title: "Samay Raina Live | Delhi | Yashobhoomi",
    category: "Comedy",
    location: "Yashobhoomi, Delhi/NCR",
    date: getUpcomingDateDisplay(5),
    time: "07:30 PM",
    image: "/images/comedy/samay_raina_live.svg",
    price: "₹999 onwards",
    priceValue: 999,
    organizer: "Hideout Comedy Club",
    rating: "0.0",
  },
  {
    id: 905,
    title: "A R Rahman | Wonderment Tour Live in Concert",
    category: "Music",
    location: "Backyard Sports Club, Sector 59, Gurugram",
    date: formatIsoOrDisplayDate("2026-11-21"),
    time: "07:00 PM",
    image: "/images/music/ar_rahman_wonderment.svg",
    price: "₹2,499 onwards",
    priceValue: 2499,
    organizer: "Live Nation & BookMyShow",
    rating: "0.0",
  },
  {
    id: 101,
    title: "Laila Majnu Musical Theatre",
    category: "Theatre & Drama",
    location: "The Piano Man | Eldeco Centre, New Delhi",
    date: getUpcomingDateDisplay(2),
    time: "03:45 PM",
    image: eventsBannerImg,
    price: "₹799 onwards",
    priceValue: 799,
    organizer: "Theatre Guild of India",
    rating: "0.0",
  },
  {
    id: 501,
    title: "Chase 10k Noida 2nd Edition Marathon",
    category: "Sports & Fitness",
    location: "Noida Stadium, Sector 21A, Noida",
    date: getUpcomingDateDisplay(3),
    time: "05:00 AM",
    image: "/images/fitness/chase_10k_noida.svg",
    price: "₹999 onwards",
    priceValue: 999,
    organizer: "NCR Runners Club",
    rating: "0.0",
  },
  {
    id: 2,
    title: "Dandiya Raas Utsav 2.0 | Gurugram",
    category: "Garba & Dandiya",
    location: "M3M 65th Avenue, Sector 65, Gurugram",
    date: getUpcomingDateRangeDisplay(1, 3, "4:00 PM"),
    time: "04:00 PM",
    image: "/images/music/meri_dilli_dandiya.svg",
    price: "₹799 onwards",
    priceValue: 799,
    organizer: "M3M Cultural Club",
    rating: "0.0",
  },
];

const PROMO_CODES = {
  CITY20: { discountPercent: 20, description: "20% Discount applied!" },
  FESTIVE: { discountFlat: 250, description: "₹250 Festive Discount applied!" },
  WELCOME: { discountPercent: 10, description: "10% Welcome Discount applied!" },
};

// Supported Bank & Payment Definitions
const POPULAR_BANKS = [
  { id: "hdfc", name: "HDFC Bank", code: "HDFC", icon: "🏛️" },
  { id: "sbi", name: "State Bank of India (SBI)", code: "SBI", icon: "🏦" },
  { id: "icici", name: "ICICI Bank", code: "ICICI", icon: "🏢" },
  { id: "axis", name: "Axis Bank", code: "AXIS", icon: "💳" },
  { id: "kotak", name: "Kotak Mahindra Bank", code: "KOTAK", icon: "💰" },
  { id: "pnb", name: "Punjab National Bank (PNB)", code: "PNB", icon: "🏛️" },
];

const ALL_OTHER_BANKS = [
  "Bank of Baroda",
  "Canara Bank",
  "Union Bank of India",
  "IndusInd Bank",
  "IDFC FIRST Bank",
  "Yes Bank",
  "Federal Bank",
  "Indian Bank",
  "Central Bank of India",
  "Bank of India",
  "RBL Bank",
  "South Indian Bank",
  "UCO Bank",
  "Standard Chartered Bank",
  "Citi Bank India",
];

const UPI_APPS = [
  { id: "gpay", name: "Google Pay", handleSuffix: "@okaxis", color: "#1a73e8", label: "GPay" },
  { id: "phonepe", name: "PhonePe", handleSuffix: "@ybl", color: "#5f259f", label: "PhonePe" },
  { id: "paytm", name: "Paytm", handleSuffix: "@paytm", color: "#00b9f5", label: "Paytm" },
  { id: "bhim", name: "BHIM UPI", handleSuffix: "@upi", color: "#b45309", label: "BHIM" },
];

function EventBookingPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { id: routeParamId } = useParams();
  const [searchParams] = useSearchParams();
  const requestedEventId = routeParamId || searchParams.get("eventId") || searchParams.get("id");

  const getSavedBooking = () => {
    try {
      return JSON.parse(sessionStorage.getItem("cityspace_current_booking") || "{}");
    } catch {
      return {};
    }
  };

  const savedBooking = getSavedBooking();

  function FEATUREET_MATCH(id) {
    if (!id) return null;
    return FEATURED_CATALOG.find((e) => String(e.id) === String(id));
  }

  const savedEventMatchesRoute =
    savedBooking?.event || savedBooking?.experience
      ? !requestedEventId ||
        String(savedBooking?.event?.id || savedBooking?.experience?.id || "") === String(requestedEventId)
      : false;

  // Determine initial event dynamically
  const initialEvent =
    location.state?.event ||
    location.state?.experience ||
    (savedEventMatchesRoute ? savedBooking?.event || savedBooking?.experience : null) ||
    FEATUREET_MATCH(requestedEventId) ||
    DEFAULT_EVENT;

  const [selectedEvent, setSelectedEvent] = useState(initialEvent);
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);
  const [catalogSearch, setCatalogSearch] = useState("");
  const [catalogList, setCatalogList] = useState(FEATURED_CATALOG);

  // Dynamically compute exact schedule matching event details
  const schedule = useMemo(() => {
    const slots = Array.isArray(selectedEvent?.slots) ? selectedEvent.slots : [];
    if (slots.length > 0) {
      const dates = [...new Set(slots.map((s) => formatIsoOrDisplayDate(s.slotDate)).filter(Boolean))];
      const timeSlots = [...new Set(slots.map((s) => formatTimeSlot(s.slotTime)).filter(Boolean))];
      if (dates.length > 0 && timeSlots.length > 0) {
        return {
          dates,
          timeSlots,
          defaultDate: dates[0],
          defaultTime: timeSlots[0],
          isMultiDate: dates.length > 1,
        };
      }
    }
    return parseEventSchedule(selectedEvent?.date, selectedEvent?.time);
  }, [selectedEvent?.date, selectedEvent?.time, selectedEvent?.slots]);

  // Form states
  const [selectedDate, setSelectedDate] = useState(schedule.defaultDate);
  const [selectedTime, setSelectedTime] = useState(schedule.defaultTime);
  const [selectedTier, setSelectedTier] = useState(
    location.state?.selectedTier || savedBooking?.ticketTier?.toLowerCase()?.includes("vip") ? "vip" : "general"
  );
  const [quantity, setQuantity] = useState(
    Number(location.state?.ticketQuantity) || Number(savedBooking?.ticketQuantity) || 1
  );

  // Attendee info (prefilled from saved booking or signed-in profile)
  const authUser = getAuthUser();
  const [attendeeName, setAttendeeName] = useState(
    savedBooking?.attendee?.name || authUser?.fullName || authUser?.userName || authUser?.name || ""
  );
  const [attendeeEmail, setAttendeeEmail] = useState(
    savedBooking?.attendee?.email || authUser?.email || ""
  );
  const [attendeePhone, setAttendeePhone] = useState(() => {
    const raw =
      savedBooking?.attendee?.phone ||
      authUser?.phoneno ||
      authUser?.mobile ||
      authUser?.phone ||
      "";
    const digits = String(raw).replace(/\D/g, "");
    return digits.length > 10 ? digits.slice(-10) : digits;
  });
  const [sendEmailConfirmation, setSendEmailConfirmation] = useState(true);
  const [sendSmsConfirmation, setSendSmsConfirmation] = useState(true);
  const [specialNotes, setSpecialNotes] = useState(savedBooking?.attendee?.notes || "");

  // Promo code
  const [promoCodeInput, setPromoCodeInput] = useState("");
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [promoError, setPromoError] = useState("");

  // Payment method & fields state (Default: 'upi')
  const [paymentMethod, setPaymentMethod] = useState("upi"); // 'upi' | 'card' | 'netbanking' | 'cod'

  // UPI fields
  const [upiMode, setUpiMode] = useState("id"); // 'id' | 'qr'
  const [upiId, setUpiId] = useState("");
  const [selectedUpiApp, setSelectedUpiApp] = useState("gpay");

  // Net banking fields
  const [selectedBank, setSelectedBank] = useState("HDFC Bank");

  // Pay at Venue fields
  const [venueAgreed, setVenueAgreed] = useState(true);

  // Booking completion state
  const [confirmedBooking, setConfirmedBooking] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState({});
  const [authWarning, setAuthWarning] = useState("");

  // Sync date and time dynamically when selectedEvent changes
  useEffect(() => {
    if (schedule) {
      const stateDate = location.state?.bookingDate;
      const cachedDate = savedEventMatchesRoute ? savedBooking?.bookingDate : null;
      const candidateDate = [stateDate, cachedDate].find(
        (d) => d && isPresentOrFutureDateStr(d) && schedule.dates.includes(d)
      );
      const candidateTime =
        location.state?.bookingTime || (savedEventMatchesRoute ? savedBooking?.bookingTime : null);

      setSelectedDate(candidateDate || schedule.defaultDate);

      if (candidateTime && schedule.timeSlots.includes(candidateTime)) {
        setSelectedTime(candidateTime);
      } else {
        setSelectedTime(schedule.defaultTime);
      }
    }
  }, [schedule]);

  // Load the booking catalog from the backend & hydrate selected event from DB by ID
  const activeHydrateEventId = requestedEventId || initialEvent?.eventId || initialEvent?.id || "";
  useEffect(() => {
    let active = true;
    const loadCatalogAndEvent = async () => {
      try {
        const rawAll = await fetchAllEvents();
        const backendEvents = normalizeBackendEvents(rawAll);
        if (active && backendEvents.length > 0) {
          const map = new Map();
          [...backendEvents, ...FEATURED_CATALOG].forEach((item) => {
            if (item.id && !map.has(item.id)) map.set(item.id, item);
          });
          setCatalogList(Array.from(map.values()));
        }

        if (activeHydrateEventId) {
          let dbMatch =
            backendEvents.find(
              (item) =>
                String(item.id) === String(activeHydrateEventId) ||
                String(item.eventId) === String(activeHydrateEventId)
            ) || null;

          if (!dbMatch) {
            try {
              const single = await fetchEventById(activeHydrateEventId);
              if (single && (single.eventId || single.id || single.eventName)) {
                const rawDate = single.eventDate || single.date || "";
                const timeText = single.eventTime ? formatTimeSlot(single.eventTime) : "";
                const dateDisplay = rawDate ? formatIsoOrDisplayDate(rawDate) : getUpcomingDateDisplay(0);
                dbMatch = {
                  ...single,
                  id: single.eventId || single.id || activeHydrateEventId,
                  eventId: single.eventId || single.id || activeHydrateEventId,
                  title: single.eventName || single.title || "CitySpace Event",
                  category: single.categoryName || single.category || "Events",
                  location: single.eventLocation || single.location || "CitySpace Venue",
                  date: timeText ? `${dateDisplay}, ${timeText}` : dateDisplay,
                  eventDate: rawDate,
                  time: timeText || "05:30 PM",
                  image: single.eventImage || single.image || "",
                  price: single.eventPrice != null ? `₹${single.eventPrice} onwards` : "₹499 onwards",
                  priceValue: Number(single.eventPrice) || 499,
                  rating: String(single.rating != null ? single.rating : "0.0"),
                  description: single.eventDescription || "",
                };
              }
            } catch {
              // Event ID not found in DB; keep resolved state or upcoming fallback
            }
          }

          const [slotsRes, ticketCatsRes] = await Promise.all([
            fetchEventSlots(activeHydrateEventId).catch(() => []),
            fetchEventTicketCategories(activeHydrateEventId).catch(() => []),
          ]);
          const slots = Array.isArray(slotsRes) ? slotsRes : [];
          const ticketCategories = Array.isArray(ticketCatsRes) ? ticketCatsRes : [];

          if (active && (dbMatch || slots.length > 0 || ticketCategories.length > 0)) {
            setSelectedEvent((prev) => ({
              ...prev,
              ...(dbMatch || {}),
              ...(slots.length > 0 ? { slots } : {}),
              ...(ticketCategories.length > 0 ? { ticketCategories } : {}),
              date: dbMatch?.date || prev?.date,
              time: dbMatch?.time || prev?.time,
            }));
          }
        }
      } catch {
        // use default featured list
      }
    };
    loadCatalogAndEvent();
    return () => {
      active = false;
    };
  }, [activeHydrateEventId]);

  // Pricing calculations
  const basePrice =
    Number(String(selectedEvent?.price || "").replace(/[^0-9]/g, "")) ||
    Number(selectedEvent?.priceValue) ||
    799;

  const ticketCategories = Array.isArray(selectedEvent?.ticketCategories) ? selectedEvent.ticketCategories : [];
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
  const clampedQuantity = Math.min(quantity, maxTickets);

  let unitPrice = basePrice;
  let tierLabel = "General Access";

  if (matchedCategory) {
    unitPrice = Number(matchedCategory.price) || basePrice;
    tierLabel = matchedCategory.tier || "General";
  } else if (selectedTier === "vip") {
    unitPrice = Math.round(basePrice * 2.2);
    tierLabel = "VIP Front Row";
  } else if (selectedTier === "early") {
    unitPrice = Math.round(basePrice * 0.85);
    tierLabel = "Early Bird Pass";
  } else if (selectedTier === "group") {
    unitPrice = Math.round(basePrice * 0.9);
    tierLabel = "Group Pass (Friends & Family)";
  }

  const subtotal = unitPrice * clampedQuantity;

  let discountAmount = 0;
  if (appliedPromo) {
    if (appliedPromo.discountPercent) {
      discountAmount = Math.round((subtotal * appliedPromo.discountPercent) / 100);
    } else if (appliedPromo.discountFlat) {
      discountAmount = Math.min(subtotal, appliedPromo.discountFlat);
    }
  }

  const taxableAmount = Math.max(0, subtotal - discountAmount);
  const taxesAndFees = Math.round(taxableAmount * 0.09);
  const totalAmount = taxableAmount + taxesAndFees;

  const handleApplyPromo = () => {
    const code = promoCodeInput.trim().toUpperCase();
    if (!code) {
      setPromoError("Please enter a promo code");
      return;
    }
    if (PROMO_CODES[code]) {
      setAppliedPromo({ code, ...PROMO_CODES[code] });
      setPromoError("");
    } else {
      setPromoError("Invalid code. Try CITY20, FESTIVE, or WELCOME");
      setAppliedPromo(null);
    }
  };

  const handleRemovePromo = () => {
    setAppliedPromo(null);
    setPromoCodeInput("");
    setPromoError("");
  };

  // Indian mobile number validation
  const validateIndianMobile = (value) => {
    const raw = String(value || "").trim();
    if (!raw) {
      return "Phone number is required";
    }
    const digitsOnly = raw.replace(/\D/g, "");
    if (digitsOnly.length === 0) {
      return "Please enter a valid 10-digit mobile number";
    }
    if (digitsOnly.length < 10) {
      return `Phone number must be 10 digits (currently ${digitsOnly.length} digits)`;
    }
    if (digitsOnly.length > 10) {
      return `Phone number cannot exceed 10 digits`;
    }
    if (!/^[6-9]/.test(digitsOnly)) {
      return "Indian mobile numbers must start with 6, 7, 8, or 9";
    }
    return null;
  };

  const handlePhoneChange = (e) => {
    let inputVal = e.target.value;
    let digits = inputVal.replace(/\D/g, "");

    if (digits.length === 12 && digits.startsWith("91")) {
      digits = digits.slice(2);
    } else if (digits.length === 11 && digits.startsWith("0")) {
      digits = digits.slice(1);
    }

    if (digits.length > 10) {
      digits = digits.slice(0, 10);
    }

    setAttendeePhone(digits);

    if (digits.length === 10) {
      const err = validateIndianMobile(digits);
      setFormErrors((prev) => ({ ...prev, phone: err || undefined }));
    } else if (formErrors.phone) {
      const err = validateIndianMobile(digits);
      setFormErrors((prev) => ({ ...prev, phone: err || undefined }));
    }
  };

  const handlePhoneBlur = () => {
    const err = validateIndianMobile(attendeePhone);
    if (err) {
      setFormErrors((prev) => ({ ...prev, phone: err }));
    }
  };

  // Standard Email validation accepting all standard email addresses
  const validateEmail = (value) => {
    const email = String(value || "").trim();
    if (!email) {
      return "Email address is required";
    }
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(email)) {
      return "Please enter a valid email address (e.g. name@gmail.com)";
    }
    return null;
  };

  const handleEmailChange = (e) => {
    const val = e.target.value;
    setAttendeeEmail(val);
    if (formErrors.email) {
      const err = validateEmail(val);
      setFormErrors((prev) => ({ ...prev, email: err || undefined }));
    }
  };

  const handleEmailBlur = () => {
    const err = validateEmail(attendeeEmail);
    if (err) {
      setFormErrors((prev) => ({ ...prev, email: err }));
    }
  };

  // Payment interaction handlers
  const handleUpiIdChange = (e) => {
    setUpiId(e.target.value.trim().toLowerCase());
    if (formErrors.payment) {
      setFormErrors((prev) => ({ ...prev, payment: undefined }));
    }
  };

  const handleQuickUpiHandle = (handle) => {
    const username = upiId.split("@")[0].trim();
    if (!username) return;
    setUpiId(`${username}${handle}`);
    if (formErrors.payment) {
      setFormErrors((prev) => ({ ...prev, payment: undefined }));
    }
  };

  const isUpiValid = Boolean(
    upiId.trim() && /^[a-zA-Z0-9.\-_]{2,64}@[a-zA-Z]{2,64}$/.test(upiId.trim())
  );

  const validateForm = () => {
    const errors = {};
    if (!attendeeName.trim()) {
      errors.name = "Attendee name is required";
    }
    const emailError = validateEmail(attendeeEmail);
    if (emailError) {
      errors.email = emailError;
    }
    const phoneError = validateIndianMobile(attendeePhone);
    if (phoneError) {
      errors.phone = phoneError;
    }

    // Payment validation per selected payment method (online methods are completed securely via Razorpay)
    if (paymentMethod === "upi") {
      const trimmedUpi = upiId.trim();
      if (upiMode === "id" && trimmedUpi && !/^[a-zA-Z0-9.\-_]{2,64}@[a-zA-Z]{2,64}$/.test(trimmedUpi)) {
        errors.payment = "Invalid UPI ID format. Must include username and bank handle (e.g. user@okhdfcbank)";
      }
    } else if (paymentMethod === "cod") {
      if (!venueAgreed) {
        errors.payment = "Please check the box confirming payment at the venue box office counter";
      }
    }
    if (
      paymentMethod === "netbanking" &&
      !sendEmailConfirmation &&
      !sendSmsConfirmation
    ) {
      errors.payment = "Select at least one booking confirmation method.";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    if (!isUserLoggedIn()) {
      setAuthWarning("First sign in, then proceed with booking.");
      requireAuthForBooking(navigate, "Please sign in first to proceed with booking.");
      return;
    }
    setAuthWarning("");
    if (!validateForm()) {
      // Smoothly scroll to the first error
      setTimeout(() => {
        const firstErrorEl = document.querySelector(".input-has-error, .payment-error-banner, .phone-input-box.is-invalid");
        if (firstErrorEl) {
          firstErrorEl.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }, 50);
      return;
    }

    setIsSubmitting(true);
    setFormErrors((prev) => ({ ...prev, payment: undefined }));

    let paymentMethodTitle = "UPI Fast Pay";
    let paymentDisplayDetail = "Razorpay Secure Checkout";
    if (paymentMethod === "upi") {
      paymentMethodTitle = "UPI Fast Pay";
      paymentDisplayDetail = upiId.trim() || "Razorpay UPI / QR";
    } else if (paymentMethod === "card") {
      paymentMethodTitle = "Credit / Debit Card";
      paymentDisplayDetail = "Razorpay Card Checkout";
    } else if (paymentMethod === "netbanking") {
      paymentMethodTitle = "Net Banking";
      paymentDisplayDetail = `${selectedBank || "Online"} via Razorpay`;
    } else if (paymentMethod === "cod") {
      paymentMethodTitle = "Pay at Venue Counter";
      paymentDisplayDetail = "Box Office Counter (Cash / Card / UPI)";
    }

    const matchedSlotObj = Array.isArray(selectedEvent?.slots)
      ? selectedEvent.slots.find(
          (s) =>
            formatIsoOrDisplayDate(s.slotDate) === selectedDate &&
            formatTimeSlot(s.slotTime) === selectedTime
        ) || selectedEvent.slots.find((s) => formatTimeSlot(s.slotTime) === selectedTime)
      : null;

    try {
      const paymentResult = await executeEventBookingAndPayment({
        bookingInput: {
          eventId: selectedEvent.eventId || selectedEvent.id,
          vendorId: selectedEvent.vendorId || "",
          bookingDate: selectedDate,
          slotId: matchedSlotObj?.slotId || "",
          ticketCategoryId: matchedCategory?.ticketCategoryId || "",
          ticketTier: tierLabel,
          numberOfTickets: clampedQuantity,
          amount: totalAmount,
          totalAmount,
          attendeeName: attendeeName.trim(),
          attendeeEmail: attendeeEmail.trim(),
          attendeePhone: attendeePhone.trim(),
          specialRequests: specialNotes.trim(),
          promoCode: appliedPromo?.code || "",
          paymentMethod: paymentMethod === "cod" ? "PAY_AT_VENUE" : paymentMethod,
          paymentApp: paymentMethod === "upi" ? selectedUpiApp : "",
          upiId: paymentMethod === "upi" ? upiId.trim() : "",
        },
        eventTitle: selectedEvent.title,
        description: `${clampedQuantity} Ticket${clampedQuantity > 1 ? "s" : ""} (${tierLabel})`,
        attendee: {
          name: attendeeName.trim(),
          email: attendeeEmail.trim(),
          phone: attendeePhone.trim(),
        },
      });

      const bookingPayload = {
        bookingId: paymentResult.bookingId,
        confirmationNumber: paymentResult.bookingId,
        id: selectedEvent.id,
        razorpayOrderId: paymentResult.razorpayOrderId,
        razorpayPaymentId: paymentResult.razorpayPaymentId,
        event: {
          id: selectedEvent.id,
          vendorId: selectedEvent.vendorId || "",
          title: selectedEvent.title,
          category: selectedEvent.category || "Event",
          location: selectedEvent.location,
          date: selectedDate,
          time: selectedTime,
          image: selectedEvent.image,
          organizer: selectedEvent.organizer || "CitySpace Verified",
          price: selectedEvent.price,
        },
        experience: {
          ...selectedEvent,
          title: selectedEvent.title,
          name: selectedEvent.title,
          date: selectedDate,
          time: selectedTime,
          location: selectedEvent.location,
          ticketQuantity: clampedQuantity,
          tierName: tierLabel,
          priceValue: unitPrice,
          totalPrice: subtotal,
        },
        attendee: {
          name: attendeeName.trim(),
          email: attendeeEmail.trim(),
          phone: attendeePhone ? (attendeePhone.startsWith("+91") ? attendeePhone : `+91 ${attendeePhone}`) : "",
          notes: specialNotes.trim(),
        },
        ...(paymentMethod === "netbanking"
          ? {
              confirmationMethods: {
                email: sendEmailConfirmation,
                sms: sendSmsConfirmation,
              },
            }
          : {}),
        ticketTier: tierLabel,
        ticketQuantity: clampedQuantity,
        singleTicketPrice: unitPrice,
        priceDetails: {
          subtotal,
          discount: discountAmount,
          taxesAndFees,
          total: totalAmount,
        },
        paymentMethod: paymentMethodTitle,
        paymentDetail: paymentDisplayDetail,
        paymentStatus:
          paymentResult.paymentStatus === "SUCCESS"
            ? "Paid via Razorpay"
            : paymentMethod === "cod"
              ? `Payable at Counter (₹${totalAmount.toLocaleString("en-IN")})`
              : "Confirmed",
        transactionId: paymentResult.transactionId || paymentResult.bookingId,
        bookingDate: selectedDate,
        bookingTime: selectedTime,
        location: selectedEvent.location,
        guestSummary: `${clampedQuantity} Ticket${clampedQuantity > 1 ? "s" : ""} (${tierLabel})`,
        status: paymentResult.status === "PENDING" ? "Pending" : "Confirmed",
        bookedAt: new Date().toISOString(),
      };

      const saved = saveBooking(bookingPayload);
      try {
        sessionStorage.setItem("cityspace_current_booking", JSON.stringify(saved));
      } catch (err) {
        console.error("Storage error:", err);
      }

      setConfirmedBooking(saved);
      setIsSubmitting(false);

      // Successfully process the booking and navigate to the booking confirmation page!
      navigate("/confirmation", {
        state: {
          booking: saved,
          paymentMethod: paymentMethodTitle,
        },
      });
    } catch (err) {
      console.error("Event booking/Razorpay payment error:", err);
      const errMsg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        "Unable to complete payment for this event booking. Please try again.";
      setFormErrors((prev) => ({ ...prev, payment: errMsg }));
      setIsSubmitting(false);
      setTimeout(() => {
        const paymentErrorEl = document.querySelector(".payment-error-banner");
        if (paymentErrorEl) {
          paymentErrorEl.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }, 50);
    }
  };

  const normalizedCatalogSearch = catalogSearch.trim().toLowerCase();
  const filteredCatalog = catalogList.filter((item) =>
    String(item.title || item.eventName || "").toLowerCase().includes(normalizedCatalogSearch)
  );

  return (
    <main className="event-booking-page">
      <div className="event-booking-container">
        {/* Navigation Breadcrumb */}
        <div className="event-booking-nav-bar">
          <button
            type="button"
            className="event-booking-back-btn"
            onClick={() => navigate(-1)}
          >
            <HiOutlineArrowLeft aria-hidden="true" />
            <span>Back</span>
          </button>

          <div className="event-booking-breadcrumbs">
            <Link to="/home">Home</Link>
            <span>/</span>
            <Link to="/events">Events</Link>
            <span>/</span>
            <span className="current">Book Tickets</span>
          </div>

          <div className="event-booking-top-actions">
            <Link to="/my-bookings" className="cancellation-quick-link">
              🎟️ View My Bookings →
            </Link>
          </div>
        </div>

        {/* Main Booking Grid */}
        <div className="event-booking-grid">
          {/* Left Column: Form & Options */}
          <section className="booking-form-col">
            <div className="booking-card-wrapper">
              {/* Event Showcase Banner */}
              <div className="selected-event-card">
                <div className="event-card-poster">
                  <img
                    src={selectedEvent.image}
                    alt={selectedEvent.title}
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = eventsBannerImg;
                    }}
                  />
                </div>
                <div className="event-card-content">
                  <div className="event-card-top-row">
                    <span className="event-tag">{selectedEvent.category || "Live Event"}</span>
                    <button
                      type="button"
                      className="change-event-btn"
                      onClick={() => setIsEventModalOpen(true)}
                      title="Choose a different event"
                    >
                      <HiOutlineRefresh aria-hidden="true" />
                      <span>Change Event</span>
                    </button>
                  </div>

                  <h1 className="selected-event-title">{selectedEvent.title}</h1>

                  <div className="selected-event-meta-lines">
                    <p>
                      <HiOutlineLocationMarker aria-hidden="true" />
                      <span>{selectedEvent.location}</span>
                    </p>
                    <p>
                      <HiOutlineCalendar aria-hidden="true" />
                      <span>{selectedDate} • {selectedTime}</span>
                    </p>
                  </div>
                </div>
              </div>

              <form onSubmit={handleConfirmBooking} className="booking-interactive-form">
                {/* Step 1: Dynamic Date & Time Slot matching event details */}
                <div className="form-section-block" id="booking-step-datetime">
                  <div className="section-header-row">
                    <span className="step-num-pill">1</span>
                    <div>
                      <h2 className="section-heading">
                        {schedule.isMultiDate ? "Select Scheduled Date & Time Slot" : "Event Date & Showtime"}
                      </h2>
                      <span className="section-badge-schedule">
                        {schedule.isMultiDate ? "Multiple Dates Scheduled" : "Fixed Showtime"}
                      </span>
                    </div>
                  </div>

                  {/* Schedule Context Banner */}
                  <div className="schedule-context-banner">
                    <HiOutlineCalendar className="schedule-banner-icon" />
                    <div>
                      <strong>
                        {schedule.isMultiDate ? "Dates for this event:" : "Fixed Date & Time for this event:"}
                      </strong>
                      <p>{selectedEvent?.date || schedule.displaySummary}</p>
                    </div>
                  </div>

                  {/* Date Selection: ONLY the dates specified for this event */}
                  <div className="booking-field-group">
                    <label className="booking-field-sublabel">
                      <span>{schedule.isMultiDate ? "Select from available event dates:" : "Event Date:"}</span>
                    </label>
                    <div className="date-selection-pills">
                      {schedule.dates.map((d) => (
                        <button
                          key={d}
                          type="button"
                          className={`date-pill ${selectedDate === d ? "active" : ""}`}
                          onClick={() => setSelectedDate(d)}
                        >
                          <HiOutlineCalendar aria-hidden="true" />
                          <span>{d}</span>
                          {selectedDate === d && <span className="pill-check-badge">✓</span>}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Time Slot Selection: ONLY the time slots specified for this event */}
                  <div className="booking-field-group" style={{ marginTop: "14px" }}>
                    <label className="booking-field-sublabel">
                      <span>{schedule.timeSlots.length > 1 ? "Select Showtime:" : "Event Showtime:"}</span>
                    </label>
                    <div className="slot-selection-grid">
                      {schedule.timeSlots.map((slot) => (
                        <button
                          key={slot}
                          type="button"
                          className={`slot-pill ${selectedTime === slot ? "active" : ""}`}
                          onClick={() => setSelectedTime(slot)}
                        >
                          <HiOutlineClock aria-hidden="true" />
                          <span>{slot}</span>
                          {selectedTime === slot && <span className="pill-check-badge">✓</span>}
                        </button>
                      ))}
                    </div>
                  </div>

                  {!schedule.isMultiDate && (
                    <p className="fixed-schedule-note">
                      ✓ This event is scheduled specifically for <strong>{selectedDate}</strong> at <strong>{selectedTime}</strong>. Additional dates or time slots are not applicable.
                    </p>
                  )}
                </div>

                {/* Step 2: Ticket Tier */}
                <div className="form-section-block">
                  <div className="section-header-row">
                    <span className="step-num-pill">2</span>
                    <h2 className="section-heading">Choose Ticket Type</h2>
                  </div>

                  <div className="tier-cards-list">
                    {ticketCategories.length > 0 ? (
                      ticketCategories.map((tc, idx) => {
                        const key = tc.ticketCategoryId || tc.tier || `tier-${idx}`;
                        const isSelected = (matchedCategory?.ticketCategoryId || matchedCategory?.tier) === key || selectedTier === key;
                        const tcPrice = Number(tc.price) || basePrice;
                        const tcCap = tc.availableCapacity != null ? Number(tc.availableCapacity) : Number(tc.capacity);
                        const handleTierSelect = () => {
                          setSelectedTier(key);
                          if (Number.isFinite(tcCap) && tcCap > 0) {
                            setQuantity((q) => Math.min(q, tcCap));
                          }
                        };
                        return (
                          <label
                            key={key}
                            className={`tier-card ${isSelected ? "selected" : ""}`}
                            onClick={handleTierSelect}
                          >
                            <input
                              type="radio"
                              name="tier"
                              checked={isSelected}
                              onChange={handleTierSelect}
                            />
                            <div className="tier-info">
                              <div className="tier-top">
                                <span className="tier-name">{tc.tier || "General"}</span>
                                <span className="tier-price">₹{tcPrice.toLocaleString("en-IN")}</span>
                              </div>
                              <p className="tier-perks">{tc.perks || "Standard event entry"}</p>
                            </div>
                          </label>
                        );
                      })
                    ) : (
                      <>
                    <label
                      className={`tier-card ${selectedTier === "general" ? "selected" : ""}`}
                      onClick={() => setSelectedTier("general")}
                    >
                      <input
                        type="radio"
                        name="tier"
                        checked={selectedTier === "general"}
                        onChange={() => setSelectedTier("general")}
                      />
                      <div className="tier-info">
                        <div className="tier-top">
                          <span className="tier-name">General Access</span>
                          <span className="tier-price">₹{basePrice.toLocaleString("en-IN")}</span>
                        </div>
                        <p className="tier-perks">Standard entry with full stage view</p>
                      </div>
                    </label>

                    <label
                      className={`tier-card ${selectedTier === "vip" ? "selected" : ""}`}
                      onClick={() => setSelectedTier("vip")}
                    >
                      <input
                        type="radio"
                        name="tier"
                        checked={selectedTier === "vip"}
                        onChange={() => setSelectedTier("vip")}
                      />
                      <div className="tier-info">
                        <div className="tier-top">
                          <span className="tier-name">
                            VIP Front Row <span className="tier-badge-pop">Popular</span>
                          </span>
                          <span className="tier-price">₹{Math.round(basePrice * 2.2).toLocaleString("en-IN")}</span>
                        </div>
                        <p className="tier-perks">Fast-track entry, front row seating &amp; complimentary welcome drink</p>
                      </div>
                    </label>

                    <label
                      className={`tier-card ${selectedTier === "early" ? "selected" : ""}`}
                      onClick={() => setSelectedTier("early")}
                    >
                      <input
                        type="radio"
                        name="tier"
                        checked={selectedTier === "early"}
                        onChange={() => setSelectedTier("early")}
                      />
                      <div className="tier-info">
                        <div className="tier-top">
                          <span className="tier-name">
                            Early Bird Pass <span className="tier-badge-save">15% OFF</span>
                          </span>
                          <span className="tier-price">₹{Math.round(basePrice * 0.85).toLocaleString("en-IN")}</span>
                        </div>
                        <p className="tier-perks">Limited release discounted passes for early bookings</p>
                      </div>
                    </label>
                      </>
                    )}
                  </div>

                  {/* Quantity Stepper */}
                  <div className="ticket-quantity-row">
                    <div>
                      <span className="qty-heading">Number of Tickets</span>
                      <span className="qty-sub">Max {maxTickets} {maxTickets === 1 ? "ticket" : "tickets"} per booking</span>
                    </div>
                    <div className="quantity-stepper">
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.max(1, Math.min(maxTickets, q) - 1))}
                        disabled={clampedQuantity <= 1}
                      >
                        −
                      </button>
                      <span className="qty-val">{clampedQuantity}</span>
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.min(maxTickets, q + 1))}
                        disabled={clampedQuantity >= maxTickets}
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>

                {/* Step 3: Attendee Details */}
                <div className="form-section-block">
                  <div className="section-header-row" style={{ justifyContent: "space-between" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      <span className="step-num-pill">3</span>
                      <h2 className="section-heading">Primary Attendee Details</h2>
                    </div>
                  </div>

                  <div className="attendee-inputs-grid">
                    <div className="input-field-group">
                      <label>
                        <HiOutlineUser aria-hidden="true" />
                        <span>Full Name *</span>
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Tom Walker"
                        value={attendeeName}
                        onChange={(e) => {
                          setAttendeeName(e.target.value);
                          if (formErrors.name) setFormErrors((prev) => ({ ...prev, name: undefined }));
                        }}
                        className={formErrors.name ? "input-has-error" : ""}
                      />
                      {formErrors.name && <span className="error-text">{formErrors.name}</span>}
                    </div>

                    <div className="input-field-group">
                      <label htmlFor="attendee-email">
                        <HiOutlineMail aria-hidden="true" />
                        <span>Email Address *</span>
                      </label>
                      <input
                        id="attendee-email"
                        type="email"
                        autoComplete="email"
                        placeholder="tom.walker@gmail.com"
                        value={attendeeEmail}
                        onChange={handleEmailChange}
                        onBlur={handleEmailBlur}
                        className={formErrors.email ? "input-has-error" : (attendeeEmail && !formErrors.email ? "input-has-success" : "")}
                      />
                      {formErrors.email && (
                        <span className="error-text email-error-text" role="alert">
                          ⚠️ {formErrors.email}
                        </span>
                      )}
                      {!formErrors.email && attendeeEmail && (
                        <span className="success-helper-text">
                          ✓ Verified Email Address
                        </span>
                      )}
                    </div>

                    <div className="input-field-group full-width">
                      <label htmlFor="attendee-phone">
                        <HiOutlinePhone aria-hidden="true" />
                        <span>Phone Number *</span>
                        <span className="field-hint">(10-digit Indian Mobile)</span>
                      </label>
                      <div className={`phone-input-box ${formErrors.phone ? "is-invalid" : attendeePhone.length === 10 ? "is-valid" : ""}`}>
                        <span className="phone-prefix" aria-label="India Country Code">🇮🇳 +91</span>
                        <input
                          id="attendee-phone"
                          type="tel"
                          inputMode="numeric"
                          autoComplete="tel-national"
                          maxLength={10}
                          placeholder="98765 43210"
                          value={attendeePhone}
                          onChange={handlePhoneChange}
                          onBlur={handlePhoneBlur}
                          className="phone-native-input"
                        />
                        <span className="digit-counter" title={`${attendeePhone.length} of 10 digits`}>
                          {attendeePhone.length}/10
                        </span>
                      </div>
                      {formErrors.phone && (
                        <span className="error-text phone-error-text" role="alert">
                          ⚠️ {formErrors.phone}
                        </span>
                      )}
                      {!formErrors.phone && attendeePhone.length === 10 && (
                        <span className="success-helper-text">
                          ✓ Valid Mobile Number
                        </span>
                      )}
                    </div>

                    <div className="input-field-group full-width">
                      <label>
                        <span>Special Requests or Notes (Optional)</span>
                      </label>
                      <input
                        type="text"
                        placeholder="Wheelchair access, group seating requests..."
                        value={specialNotes}
                        onChange={(e) => setSpecialNotes(e.target.value)}
                      />
                    </div>
                  </div>
                </div>

                {/* Step 4: Fully Functional Payment Methods */}
                <div className="form-section-block" id="booking-step-payment">
                  <div className="section-header-row">
                    <span className="step-num-pill">4</span>
                    <h2 className="section-heading">Payment Method</h2>
                  </div>

                  <div className="payment-options-grid">
                    <button
                      type="button"
                      className={`payment-option-btn ${paymentMethod === "upi" ? "active" : ""}`}
                      onClick={() => {
                        setPaymentMethod("upi");
                        if (formErrors.payment) {
                          setFormErrors((prev) => ({ ...prev, payment: undefined }));
                        }
                      }}
                    >
                      <span className="payment-icon">⚡</span>
                      <div className="payment-text">
                        <strong>UPI Fast Pay</strong>
                        <small>GPay, PhonePe, Paytm, QR</small>
                      </div>
                      {paymentMethod === "upi" && <span className="method-active-radio">●</span>}
                    </button>

                    <button
                      type="button"
                      className={`payment-option-btn ${paymentMethod === "card" ? "active" : ""}`}
                      onClick={() => {
                        setPaymentMethod("card");
                        if (formErrors.payment) {
                          setFormErrors((prev) => ({ ...prev, payment: undefined }));
                        }
                      }}
                    >
                      <span className="payment-icon">💳</span>
                      <div className="payment-text">
                        <strong>Credit / Debit Card</strong>
                        <small>Visa, Mastercard, RuPay</small>
                      </div>
                      {paymentMethod === "card" && <span className="method-active-radio">●</span>}
                    </button>

                    <button
                      type="button"
                      className={`payment-option-btn ${paymentMethod === "netbanking" ? "active" : ""}`}
                      onClick={() => {
                        setPaymentMethod("netbanking");
                        if (formErrors.payment) {
                          setFormErrors((prev) => ({ ...prev, payment: undefined }));
                        }
                      }}
                    >
                      <span className="payment-icon">🏦</span>
                      <div className="payment-text">
                        <strong>Net Banking</strong>
                        <small>All Indian Banks</small>
                      </div>
                      {paymentMethod === "netbanking" && <span className="method-active-radio">●</span>}
                    </button>

                    <button
                      type="button"
                      className={`payment-option-btn ${paymentMethod === "cod" ? "active" : ""}`}
                      onClick={() => {
                        setPaymentMethod("cod");
                        if (formErrors.payment) {
                          setFormErrors((prev) => ({ ...prev, payment: undefined }));
                        }
                      }}
                    >
                      <span className="payment-icon">📍</span>
                      <div className="payment-text">
                        <strong>Pay at Venue</strong>
                        <small>Cash / Card at counter</small>
                      </div>
                      {paymentMethod === "cod" && <span className="method-active-radio">●</span>}
                    </button>
                  </div>

                  {/* Interactive Payment Method Details Panel */}
                  <div className="payment-details-panel-container">
                    {/* Method 1: UPI */}
                    {paymentMethod === "upi" && (
                      <div className="payment-subpanel upi-subpanel">
                        <div className="payment-subtab-bar">
                          <button
                            type="button"
                            className={`payment-subtab-btn ${upiMode === "id" ? "active" : ""}`}
                            onClick={() => setUpiMode("id")}
                          >
                            <HiOutlineLightningBolt aria-hidden="true" />
                            <span>UPI ID / VPA</span>
                          </button>
                          <button
                            type="button"
                            className={`payment-subtab-btn ${upiMode === "qr" ? "active" : ""}`}
                            onClick={() => setUpiMode("qr")}
                          >
                            <HiOutlineQrcode aria-hidden="true" />
                            <span>Scan UPI QR Code</span>
                          </button>
                        </div>

                        {upiMode === "id" ? (
                          <div className="upi-id-content">
                            <div className="upi-quick-apps-label">
                              <span>Choose your preferred UPI App:</span>
                            </div>
                            <div className="upi-apps-chips-grid">
                              {UPI_APPS.map((app) => (
                                <button
                                  key={app.id}
                                  type="button"
                                  className={`upi-app-chip ${selectedUpiApp === app.id ? "selected" : ""}`}
                                  onClick={() => {
                                    setSelectedUpiApp(app.id);
                                    handleQuickUpiHandle(app.handleSuffix);
                                  }}
                                >
                                  <span className="app-dot" style={{ backgroundColor: app.color }} />
                                  <span className="app-name">{app.name}</span>
                                </button>
                              ))}
                            </div>

                            <div className="payment-field-group">
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                <label htmlFor="upi-vpa-input">
                                  <span>Enter your UPI ID / Virtual Payment Address</span>
                                  <span className="required-star">*</span>
                                </label>
                              </div>

                              <div className={`payment-input-with-icon ${isUpiValid ? "is-valid" : ""}`}>
                                <span className="payment-input-icon">@</span>
                                <input
                                  id="upi-vpa-input"
                                  type="text"
                                  placeholder="e.g. tom@okhdfcbank or 9876543210@paytm"
                                  value={upiId}
                                  onChange={handleUpiIdChange}
                                  autoComplete="off"
                                />
                                {isUpiValid && (
                                  <span className="upi-valid-badge">
                                    <HiOutlineCheck aria-hidden="true" /> Verified
                                  </span>
                                )}
                              </div>

                              <p className="payment-security-note">
                                <HiOutlineShieldCheck aria-hidden="true" />
                                <span>A collect request of <strong>₹{totalAmount.toLocaleString("en-IN")}</strong> will be approved seamlessly in your UPI App.</span>
                              </p>
                            </div>
                          </div>
                        ) : (
                          <div className="upi-qr-content">
                            <div className="upi-qr-card-box">
                              <div className="qr-badge-top">
                                <span>⚡ Instant UPI QR Scanner</span>
                              </div>
                              <div className="upi-qr-wrapper">
                                <QRCodeSVG
                                  value={`upi://pay?pa=cityspace.events@icici&pn=CitySpace%20Events&am=${totalAmount}&cu=INR&tn=CitySpaceTickets`}
                                  size={160}
                                  level="M"
                                  includeMargin={true}
                                />
                              </div>
                              <div className="qr-scan-amount">
                                <span>Scan to pay <strong>₹{totalAmount.toLocaleString("en-IN")}</strong></span>
                              </div>
                              <div className="qr-apps-supported-text">
                                <span>Works with Google Pay • PhonePe • Paytm • BHIM • Cred UPI</span>
                              </div>
                              <div className="qr-timer-pill">
                                <span>✓ Active &amp; Ready for Instant Booking Confirmation</span>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Method 2: Card */}
                    {paymentMethod === "card" && (
                      <div className="payment-subpanel card-subpanel card-checkout-note">
                        <HiOutlineLockClosed aria-hidden="true" />
                        <div>
                          <strong>Secure card checkout</strong>
                          <p>
                            Enter card details and choose whether to save the card in Razorpay Checkout.
                            Saved cards appear on future bookings after the feature is enabled for our Razorpay account.
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Method 3: Net Banking */}
                    {paymentMethod === "netbanking" && (
                      <div className="payment-subpanel netbanking-subpanel">
                        <div className="nb-header-info">
                          <span>Select your bank for Net Banking:</span>
                        </div>

                        <div className="popular-banks-grid">
                          {POPULAR_BANKS.map((b) => (
                            <button
                              key={b.id}
                              type="button"
                              className={`bank-card-btn ${selectedBank === b.name ? "selected" : ""}`}
                              onClick={() => {
                                setSelectedBank(b.name);
                                if (formErrors.payment) {
                                  setFormErrors((prev) => ({ ...prev, payment: undefined }));
                                }
                              }}
                            >
                              <span className="bank-icon-emoji">{b.icon}</span>
                              <span className="bank-name-text">{b.name}</span>
                              <span className="bank-radio-circle">
                                {selectedBank === b.name && <span className="bank-radio-inner" />}
                              </span>
                            </button>
                          ))}
                        </div>

                        <div className="payment-field-group other-banks-group">
                          <label htmlFor="all-banks-select">
                            <span>Or choose from other Indian banks</span>
                          </label>
                          <div className="bank-dropdown-wrapper">
                            <HiOutlineLibrary className="bank-select-icon" />
                            <select
                              id="all-banks-select"
                              value={ALL_OTHER_BANKS.includes(selectedBank) ? selectedBank : ""}
                              onChange={(e) => {
                                if (e.target.value) {
                                  setSelectedBank(e.target.value);
                                  if (formErrors.payment) {
                                    setFormErrors((prev) => ({ ...prev, payment: undefined }));
                                  }
                                }
                              }}
                            >
                              <option value="">-- Select Any Other Indian Bank --</option>
                              {ALL_OTHER_BANKS.map((bank) => (
                                <option key={bank} value={bank}>
                                  {bank}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div className="nb-redirect-note">
                          <HiOutlineShieldCheck aria-hidden="true" />
                          <span>
                            You will be securely redirected to <strong>{selectedBank || "your bank"}</strong> to authorize <strong>₹{totalAmount.toLocaleString("en-IN")}</strong>.
                          </span>
                        </div>

                        <div className="nb-confirmation-options" role="group" aria-labelledby="nb-confirmation-heading">
                          <div className="nb-confirmation-header">
                            <h4 id="nb-confirmation-heading">Booking confirmations</h4>
                            <p>Choose where to receive your booking details.</p>
                          </div>
                          <label className={`nb-confirmation-option ${sendEmailConfirmation ? "is-selected" : ""}`}>
                            <input
                              type="checkbox"
                              checked={sendEmailConfirmation}
                              onChange={(e) => {
                                setSendEmailConfirmation(e.target.checked);
                                if (e.target.checked && formErrors.payment) {
                                  setFormErrors((prev) => ({ ...prev, payment: undefined }));
                                }
                              }}
                            />
                            <span className="nb-confirmation-option-copy">
                              <strong>Send Confirmation To (Email)</strong>
                              <small>{attendeeEmail || "Add an email in Primary Attendee Details"}</small>
                            </span>
                          </label>
                          <label className={`nb-confirmation-option ${sendSmsConfirmation ? "is-selected" : ""}`}>
                            <input
                              type="checkbox"
                              checked={sendSmsConfirmation}
                              onChange={(e) => {
                                setSendSmsConfirmation(e.target.checked);
                                if (e.target.checked && formErrors.payment) {
                                  setFormErrors((prev) => ({ ...prev, payment: undefined }));
                                }
                              }}
                            />
                            <span className="nb-confirmation-option-copy">
                              <strong>Mobile (SMS Confirmation)</strong>
                              <small>{attendeePhone ? `+91 ${attendeePhone}` : "Add a mobile number in Primary Attendee Details"}</small>
                            </span>
                          </label>
                        </div>
                      </div>
                    )}

                    {/* Method 4: Pay at Venue */}
                    {paymentMethod === "cod" && (
                      <div className="payment-subpanel venue-panel">
                        <div className="venue-banner-top">
                          <div className="venue-badge-pill">
                            <span>📍 Box Office Counter Pickup</span>
                          </div>
                          <h3>Pay at Venue Counter</h3>
                          <p>No upfront online payment required today. Reserve your tickets now and pay directly at the venue counter upon entry.</p>
                        </div>

                        <div className="venue-instructions-list">
                          <div className="venue-step-item">
                            <span className="v-step-num">1</span>
                            <div>
                              <strong>Instant Reservation &amp; Pass ID</strong>
                              <p>Your tickets will be confirmed under <strong>{attendeeName || "Attendee"}</strong> with a unique confirmation code.</p>
                            </div>
                          </div>

                          <div className="venue-step-item">
                            <span className="v-step-num">2</span>
                            <div>
                              <strong>Box Office Arrival</strong>
                              <p>Arrive at <strong>{selectedEvent.location}</strong> on <strong>{selectedDate}</strong> at least 30 minutes before <strong>{selectedTime}</strong>.</p>
                            </div>
                          </div>

                          <div className="venue-step-item">
                            <span className="v-step-num">3</span>
                            <div>
                              <strong>Pay via Cash, Card or UPI at Counter</strong>
                              <p>Present your Digital Pass ID and pay <strong>₹{totalAmount.toLocaleString("en-IN")}</strong> at the priority counter to collect tickets.</p>
                            </div>
                          </div>
                        </div>

                        <label className="venue-agreement-checkbox">
                          <input
                            type="checkbox"
                            checked={venueAgreed}
                            onChange={(e) => {
                              setVenueAgreed(e.target.checked);
                              if (formErrors.payment) {
                                setFormErrors((prev) => ({ ...prev, payment: undefined }));
                              }
                            }}
                          />
                          <span>
                            I confirm that I will pay <strong>₹{totalAmount.toLocaleString("en-IN")}</strong> at the venue box office counter to receive my tickets.
                          </span>
                        </label>
                      </div>
                    )}
                  </div>

                  {formErrors.payment && (
                    <div className="payment-error-banner" role="alert">
                      <span>⚠️ {formErrors.payment}</span>
                    </div>
                  )}
                </div>

                {/* Form Level Error Notice if any fields are invalid */}
                {authWarning && (
                  <div
                    className="payment-error-banner"
                    role="alert"
                    style={{
                      background: "rgba(239, 68, 68, 0.15)",
                      color: "#b91c1c",
                      borderColor: "rgba(239, 68, 68, 0.4)",
                      marginBottom: "12px",
                      textAlign: "center",
                      fontWeight: 700,
                    }}
                  >
                    <span>⚠️ {authWarning}</span>
                  </div>
                )}
                {(formErrors.name || formErrors.email || formErrors.phone) && (
                  <div className="form-summary-error-box" role="alert">
                    <span>⚠️ Please check the required fields above before completing your booking.</span>
                  </div>
                )}

                {/* Submit CTA */}
                <button
                  type="submit"
                  className="booking-submit-btn"
                  disabled={isSubmitting}
                  aria-label="Book Ticket"
                >
                  {isSubmitting ? (
                    <span className="submit-spinner-text">
                      <span className="submit-spinner-dot" /> Processing Booking...
                    </span>
                  ) : (
                    <span>
                      {paymentMethod === "cod"
                        ? `Confirm Booking (Pay ₹${totalAmount.toLocaleString("en-IN")} at Venue)`
                        : `Book Ticket${clampedQuantity > 1 ? "s" : ""}`}
                    </span>
                  )}
                </button>
              </form>
            </div>
          </section>

          {/* Right Column: Sticky Summary & Breakdown */}
          <aside className="booking-summary-col">
            <div className="sticky-summary-box">
              <div className="summary-header">
                <HiOutlineTicket aria-hidden="true" />
                <h3>Booking Summary</h3>
              </div>

              <div className="summary-event-mini">
                <strong>{selectedEvent.title}</strong>
                <span className="summary-date-line">
                  {selectedDate} • {selectedTime}
                </span>
                <span className="summary-venue-line">{selectedEvent.location}</span>
              </div>

              {/* Promo Code Box */}
              <div className="promo-box-container">
                <div className="promo-input-row">
                  <input
                    type="text"
                    placeholder="Promo code (e.g. CITY20)"
                    value={promoCodeInput}
                    onChange={(e) => setPromoCodeInput(e.target.value.toUpperCase())}
                    disabled={Boolean(appliedPromo)}
                  />
                  {appliedPromo ? (
                    <button
                      type="button"
                      className="promo-remove-btn"
                      onClick={handleRemovePromo}
                    >
                      Remove
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="promo-apply-btn"
                      onClick={handleApplyPromo}
                    >
                      Apply
                    </button>
                  )}
                </div>
                {appliedPromo && (
                  <div className="promo-success-badge">
                    ✓ {appliedPromo.description}
                  </div>
                )}
                {promoError && <div className="promo-error-text">{promoError}</div>}
                <div className="promo-suggestions">
                  <span>Try: </span>
                  <button type="button" onClick={() => setPromoCodeInput("CITY20")}>CITY20</button>
                  <button type="button" onClick={() => setPromoCodeInput("FESTIVE")}>FESTIVE</button>
                </div>
              </div>

              {/* Price Line Items */}
              <div className="summary-price-lines">
                <div className="price-line">
                  <span>
                    {tierLabel} × {clampedQuantity}
                  </span>
                  <strong>₹{subtotal.toLocaleString("en-IN")}</strong>
                </div>

                {discountAmount > 0 && (
                  <div className="price-line text-green">
                    <span>Promo Discount ({appliedPromo?.code})</span>
                    <strong>−₹{discountAmount.toLocaleString("en-IN")}</strong>
                  </div>
                )}

                <div className="price-line">
                  <span>Taxes &amp; Service Fee (9% GST)</span>
                  <strong>₹{taxesAndFees.toLocaleString("en-IN")}</strong>
                </div>

                <div className="price-line">
                  <span>Platform Booking Fee</span>
                  <span className="text-free">FREE</span>
                </div>

                <div className="summary-divider-line" />

                <div className="price-line total-line">
                  <span>Total Amount</span>
                  <strong className="grand-total">₹{totalAmount.toLocaleString("en-IN")}</strong>
                </div>

                <div className="summary-payment-mode-pill">
                  <span className="pay-mode-label">Payment via:</span>
                  <strong className="pay-mode-val">
                    {paymentMethod === "upi" && (upiMode === "qr" ? "⚡ UPI (QR Scanner)" : `⚡ UPI (${upiId || "Fast Pay"})`)}
                    {paymentMethod === "card" && "💳 Credit / Debit Card"}
                    {paymentMethod === "netbanking" && `🏦 Net Banking (${selectedBank || "Selected Bank"})`}
                    {paymentMethod === "cod" && "📍 Pay at Venue Counter"}
                  </strong>
                </div>
              </div>

              {/* Cancellation Assurance Notice */}
              <div className="cancellation-policy-callout">
                <div className="policy-callout-icon">🛡️</div>
                <div className="policy-callout-text">
                  <strong>100% Refundable Booking</strong>
                  <p>
                    Plans change? Cancel your tickets anytime up to 24 hours prior to the show for a full refund.
                  </p>
                  <Link to="/events/cancellation" className="policy-link">
                    View Cancellation Policy →
                  </Link>
                </div>
              </div>

              {/* Security Badges */}
              <div className="summary-security-footer">
                <div className="sec-item">
                  <HiOutlineShieldCheck aria-hidden="true" />
                  <span>256-Bit SSL Encrypted</span>
                </div>
                <div className="sec-item">
                  <HiOutlineCheckCircle aria-hidden="true" />
                  <span>Instant Digital E-Tickets</span>
                </div>
              </div>
            </div>
          </aside>
        </div>

        {/* Change Event Modal */}
        {isEventModalOpen && (
          <div className="event-modal-backdrop" onClick={() => setIsEventModalOpen(false)}>
            <div className="event-modal-dialog" onClick={(e) => e.stopPropagation()}>
              <div className="event-modal-header">
                <div>
                  <h3>Select an Event to Book</h3>
                  <p>Choose from our full catalog of city experiences</p>
                </div>
                <button
                  type="button"
                  className="modal-close-btn"
                  onClick={() => setIsEventModalOpen(false)}
                >
                  <HiOutlineX aria-hidden="true" />
                </button>
              </div>

              <div className="modal-search-box">
                <HiOutlineSearch aria-hidden="true" />
                <input
                  type="text"
                  placeholder="Search events by name..."
                  aria-label="Search events by name"
                  value={catalogSearch}
                  onChange={(e) => setCatalogSearch(e.target.value)}
                  autoFocus
                />
              </div>

              <div className="modal-events-list">
                {filteredCatalog.length === 0 ? (
                  <p className="modal-events-empty" role="status">
                    No events match "{catalogSearch.trim()}".
                  </p>
                ) : filteredCatalog.map((item) => (
                  <div
                    key={item.id}
                    className={`modal-event-item ${selectedEvent.id === item.id ? "current-selected" : ""}`}
                    onClick={() => {
                      setSelectedEvent(item);
                      setIsEventModalOpen(false);
                    }}
                  >
                    <img
                      src={item.image}
                      alt={item.title}
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = eventsBannerImg;
                      }}
                    />
                    <div className="modal-item-details">
                      <span className="modal-cat-tag">{item.category}</span>
                      <h4>{item.title}</h4>
                      <p className="modal-loc">{item.location}</p>
                      <span className="modal-price">{item.price}</span>
                    </div>
                    <button type="button" className="modal-select-action">
                      {selectedEvent.id === item.id ? "Selected" : "Select"}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

export default EventBookingPage;
