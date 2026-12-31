import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  HiOutlineArrowLeft,
  HiOutlineCalendar,
  HiOutlineLocationMarker,
  HiOutlineClock,
  HiOutlineTicket,
  HiOutlineCheckCircle,
  HiOutlineX,
  HiOutlineSearch,
  HiOutlinePrinter,
  HiOutlineShieldCheck,
  HiOutlineSparkles,
  HiOutlineDownload,
  HiOutlineQrcode,
  HiOutlineTag,
  HiOutlineUser,
  HiOutlineCreditCard,
} from "react-icons/hi";
import { QRCodeSVG } from "qrcode.react";
import axiosInstance from "../../api/axios";
import { fetchBookingsByUser } from "../../api/eventsApi";
import {
  getActivityBookingsByUserId,
  getActivityById,
  getActivitySlots,
  cancelActivityBooking,
} from "../../api/activityApi";
import {
  fetchPlayBookings,
  fetchAllVenues,
  fetchVenueById,
  cancelPlayBooking,
} from "../../api/playApi";
import {
  getAllBookings,
  cancelBooking,
} from "../../utils/bookingStorage";
import { cancelDiningBooking, fetchDiningDetails } from "../../api/diningApi";
import "./MyBookingsPage.css";

const CANCELLATION_REASONS = [
  "Schedule conflict / Change of plans",
  "Accidentally booked wrong date or time",
  "Personal or medical emergency",
  "Travel or transportation issue",
  "Found alternative event",
  "Other reason",
];

const BOOKING_DETAIL_VIEWS = {
  "qr-passes": {
    title: "QR Passes",
    description: "Choose a confirmed booking to open its digital pass and check-in QR code.",
    emptyTitle: "No QR passes available",
    emptyMessage: "Confirmed bookings with digital passes will appear here.",
  },
  "venue-directions": {
    title: "Venue Directions",
    description: "Open directions to the venue saved with each confirmed booking.",
    emptyTitle: "No venue directions available",
    emptyMessage: "Confirmed bookings with a venue location will appear here.",
  },
  "invoice-receipts": {
    title: "Invoice Receipts",
    description: "Review payment details and receipts for your supported bookings.",
    emptyTitle: "No invoice receipts available",
    emptyMessage: "Bookings with payment details will appear here.",
  },
};

const formatBookingDate = (dateVal) => {
  if (!dateVal) return "";
  try {
    const d = new Date(dateVal);
    if (isNaN(d.getTime())) return "";
    return d.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return String(dateVal);
  }
};

const formatEventDate = (dateVal) => {
  const raw = String(dateVal || "").trim();
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return raw;

  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  if (Number.isNaN(date.getTime())) return raw;
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const getDirectionsUrl = (location) =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(location)}`;

const normalizeBookingImage = (image) => {
  const value = String(image || "").trim();
  if (!value) return "";
  if (/^(https?:|data:|blob:)/i.test(value)) return value;
  if (value.startsWith("/uploads/")) return value;
  if (value.startsWith("uploads/")) return `/${value}`;
  if (/^(dining|events|stores|play|activities)\//i.test(value)) {
    return `/uploads/${value}`;
  }
  return value;
};

const getFirstBookingImage = (...candidates) => {
  for (const candidate of candidates) {
    if (Array.isArray(candidate)) {
      const image = getFirstBookingImage(...candidate);
      if (image) return image;
      continue;
    }

    if (typeof candidate !== "string" || !candidate.trim()) continue;
    const value = candidate.trim();
    if (value.startsWith("[")) {
      try {
        const parsed = JSON.parse(value);
        if (Array.isArray(parsed)) {
          const image = getFirstBookingImage(...parsed);
          if (image) return image;
        }
      } catch {
        continue;
      }
      continue;
    }
    return normalizeBookingImage(value);
  }
  return "";
};

const getCurrentUserId = () => {
  try {
    const user = JSON.parse(localStorage.getItem("cityspace_user") || "null");
    const userId =
      user?.userId ||
      user?.user?.userId ||
      user?.id ||
      user?.user?.id ||
      (user?.authId != null ? String(user.authId) : "");
    return userId == null ? "" : String(userId).trim();
  } catch {
    return "";
  }
};

const MyBookingsPage = ({ bookingType = "all" }) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedFeatureView = searchParams.get("view");
  const featureView = Object.prototype.hasOwnProperty.call(BOOKING_DETAIL_VIEWS, requestedFeatureView)
    ? requestedFeatureView
    : "";
  const featureViewDetails = BOOKING_DETAIL_VIEWS[featureView];
  const isActivityBookingsPage = bookingType === "activity";
  const isPlayBookingsPage = bookingType === "play";
  const isDiningBookingsPage = bookingType === "dining";
  const isEventBookingsPage = bookingType === "event";
  const bookingPageLabels = isActivityBookingsPage
    ? {
        backPath: "/activities",
        sectionPath: "/activities",
        sectionName: "Activities",
        pageName: "My Activity Bookings",
        newBookingPath: "/activities",
        newBookingLabel: "Book New Activity",
        emptyMessage: "You haven't booked any activities yet.",
        exploreLabel: "Explore Activities →",
      }
    : isPlayBookingsPage
      ? {
          backPath: "/play/venues",
          sectionPath: "/play/venues",
          sectionName: "Play",
          pageName: "My Play Bookings",
          newBookingPath: "/play/venues",
          newBookingLabel: "Book Play Venue",
          emptyMessage: "You haven't booked any Play venues yet.",
          exploreLabel: "Explore Play Venues →",
        }
      : isDiningBookingsPage
        ? {
            backPath: "/dining",
            sectionPath: "/dining",
            sectionName: "Dining",
            pageName: "My Dining Bookings",
            newBookingPath: "/dining",
            newBookingLabel: "Book a Table",
            emptyMessage: "You haven't made any dining reservations yet.",
            exploreLabel: "Explore Dining →",
          }
        : isEventBookingsPage
          ? {
              backPath: "/events",
              sectionPath: "/events",
              sectionName: "Events",
              pageName: "My Event Bookings",
              newBookingPath: "/events/booking",
              newBookingLabel: "Book New Event",
              emptyMessage: "You haven't booked any event tickets yet.",
              exploreLabel: "Explore Events & Book Tickets →",
            }
          : {
              backPath: "/home",
              sectionPath: "/home",
              sectionName: "Bookings",
              pageName: "My Bookings",
              newBookingPath: "/home",
              newBookingLabel: "Explore CitySpace",
              emptyMessage: "You haven't made any bookings yet.",
              exploreLabel: "Explore CitySpace →",
            };

  const [bookings, setBookings] = useState([]);
  const [activeTab, setActiveTab] = useState("all"); // 'all', 'confirmed', 'cancelled'
  const [searchQuery, setSearchQuery] = useState(searchParams.get("id") || "");

  // Modal states
  const [ticketModalBooking, setTicketModalBooking] = useState(null);
  const [receiptModalBooking, setReceiptModalBooking] = useState(null);
  const [cancelModalBooking, setCancelModalBooking] = useState(null);
  const [selectedReason, setSelectedReason] = useState(CANCELLATION_REASONS[0]);
  const [customNotes, setCustomNotes] = useState("");
  const [isProcessingCancel, setIsProcessingCancel] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  const loadData = async () => {
    const localList = getAllBookings();
    let localActivityList = [];
    try {
      const parsed = JSON.parse(localStorage.getItem("cityspace_bookings") || "[]");
      if (Array.isArray(parsed)) {
        localActivityList = parsed.filter((booking) => booking?.type === "activity");
      }
    } catch (err) {
      console.error("Error reading activity bookings:", err);
    }

    const userId = getCurrentUserId();
    if (!userId) {
      setBookings([...localList, ...localActivityList]);
      return;
    }

    try {
      const [eventsRes, activityRes, playRes, playVenuesRes] = await Promise.allSettled([
        fetchBookingsByUser(userId),
        getActivityBookingsByUserId(userId),
        fetchPlayBookings(userId),
        isActivityBookingsPage ? Promise.resolve([]) : fetchAllVenues(),
      ]);

      const data = eventsRes.status === "fulfilled" && Array.isArray(eventsRes.value) ? eventsRes.value : [];
      const activityData = activityRes.status === "fulfilled" && Array.isArray(activityRes.value) ? activityRes.value : [];
      const playData = playRes.status === "fulfilled" && Array.isArray(playRes.value) ? playRes.value : [];
      const playVenues = playVenuesRes.status === "fulfilled" && Array.isArray(playVenuesRes.value)
        ? playVenuesRes.value
        : [];
      const playVenueDetails = new Map();
      const playVenuesByTitle = new Map();
      playVenues.forEach((venue) => {
        [venue.id, venue.vendorId].filter(Boolean).forEach((id) => {
          playVenueDetails.set(String(id).trim(), venue);
        });
        if (venue.title) playVenuesByTitle.set(String(venue.title).trim().toLowerCase(), venue);
      });

      const localBookings = [...localList, ...localActivityList];
      const diningBookingsMissingImages = localBookings.filter(
        (booking) =>
          booking?.type === "dining" &&
          !booking.event?.image &&
          !booking.experience?.image &&
          (booking.id || booking.event?.id)
      );
      const diningEventIds = [
        ...new Set(
          diningBookingsMissingImages.map((booking) =>
            String(booking.id || booking.event?.id)
          )
        ),
      ];
      const diningDetailResults = await Promise.allSettled(
        diningEventIds.map(async (eventId) => [eventId, await fetchDiningDetails(eventId)])
      );
      const diningImagesByEventId = new Map();
      diningDetailResults.forEach((result, index) => {
        if (result.status === "rejected") {
          console.warn(
            `Unable to load dining details for ${diningEventIds[index]}:`,
            result.reason
          );
          return;
        }
        const [eventId, details] = result.value;
        const image = getFirstBookingImage(
          details?.eventImages,
          details?.images,
          details?.eventImage,
          details?.image,
          details?.menuImages
        );
        if (image) diningImagesByEventId.set(eventId, image);
      });
      const bookingsWithDiningImages = localBookings.map((booking) => {
        if (booking?.type !== "dining" || booking.event?.image || booking.experience?.image) {
          return booking;
        }
        const eventId = String(booking.id || booking.event?.id || "");
        const image = diningImagesByEventId.get(eventId);
        return image
          ? {
              ...booking,
              event: { ...(booking.event || {}), image },
              experience: { ...(booking.experience || {}), image },
            }
          : booking;
      });
      const findLocalBooking = (booking) =>
        bookingsWithDiningImages.find(
          (local) =>
            local.bookingId === booking.bookingId ||
            local.confirmationNumber === booking.bookingId
        );
      const activityRows = activityData.filter((booking) => {
        const status = String(booking.bookingStatus || "").toUpperCase();
        const paymentMethod = String(booking.paymentMethod || "").toUpperCase();
        return status !== "PENDING" || paymentMethod === "PAY_AT_VENUE";
      });
      const activityIdsToLoad = [
        ...new Set(
          activityRows
            .filter((booking) => {
              const local = findLocalBooking(booking);
              return (
                booking.activityId &&
                local?.type !== "dining" &&
                !/^(DIN_|CSDIN)/i.test(String(booking.activityId || "")) &&
                !local
              );
            })
            .map((booking) => String(booking.activityId))
        ),
      ];
      const activityDetailResults = await Promise.allSettled(
        activityIdsToLoad.map(async (activityId) => {
          const [activity, slots] = await Promise.all([
            getActivityById(activityId),
            getActivitySlots(activityId),
          ]);
          return [activityId, { activity, slots }];
        })
      );
      const activityDetails = new Map(
        activityDetailResults
          .filter((result) => result.status === "fulfilled")
          .map((result) => result.value)
      );
      const playVenueIdsToLoad = [
        ...new Set(
          playData
            .filter((booking) => {
              const bookingId = String(booking.vendorId || "").trim();
              const parts = String(booking.bookingDetails || "").split("|").map((part) => part.trim());
              const venue =
                playVenueDetails.get(bookingId) ||
                playVenuesByTitle.get(String(parts[0] || "").trim().toLowerCase());
              const local = findLocalBooking(booking);
              return (
                bookingId &&
                !venue?.image &&
                !venue?.images?.[0] &&
                !local?.event?.image &&
                !local?.experience?.image
              );
            })
            .map((booking) => String(booking.vendorId).trim())
        ),
      ];
      const playVenueDetailResults = await Promise.allSettled(
        playVenueIdsToLoad.map(async (venueId) => [venueId, await fetchVenueById(venueId)])
      );
      playVenueDetailResults.forEach((result, index) => {
        if (result.status === "rejected") {
          console.warn(
            `Unable to load Play venue details for ${playVenueIdsToLoad[index]}:`,
            result.reason
          );
        }
      });
      const detailedPlayVenues = new Map(
        playVenueDetailResults
          .filter((result) => result.status === "fulfilled" && result.value[1])
          .map((result) => result.value)
      );

      const eventBookingIdSet = new Set(
        data.map((b) => String(b.booking_id || b.bookingId || "")).filter(Boolean)
      );

      const mappedActivityBookings = activityRows
        .filter((a) => {
          const id = String(a.bookingId || "");
          return !eventBookingIdSet.has(id) && !/^(EVTBK-|BK-)/i.test(id);
        })
        .map((a) => {
          const localMatch = findLocalBooking(a);
          const activityDetail = activityDetails.get(String(a.activityId || ""));
          const activity = activityDetail?.activity;
          const selectedSlot = activityDetail?.slots?.find(
            (slot) => String(slot.slotId) === String(a.slotId)
          );
          const eventDate =
            localMatch?.date ||
            formatEventDate(selectedSlot?.slotDate || activity?.rawDate || a.bookingDate);
          const eventTime =
            localMatch?.time ||
            selectedSlot?.label ||
            activity?.timings ||
            "";
          const isDiningRow =
            localMatch?.type === "dining" ||
            /^(DIN_|CSDIN)/i.test(String(a.activityId || ""));
          if (isDiningRow) {
            return {
              ...(localMatch || {}),
              confirmationNumber: a.bookingId,
              bookingId: a.bookingId,
              id: a.activityId || localMatch?.id,
              userId: a.userId || localMatch?.userId,
              type: "dining",
              status:
                String(a.bookingStatus || "").toUpperCase() === "CANCELLED"
                  ? "Cancelled"
                  : "Confirmed",
              event: {
                ...(localMatch?.event || {}),
                id: a.activityId || localMatch?.event?.id,
                title: localMatch?.event?.title || localMatch?.title || "Dining Reservation",
                category: "Dining",
                location: localMatch?.event?.location || localMatch?.location || "",
                date: eventDate,
                time: eventTime,
                price: a.totalAmount != null ? `₹${a.totalAmount}` : (localMatch?.event?.price || "₹100"),
              },
              experience: {
                ...(localMatch?.experience || {}),
                id: a.activityId || localMatch?.experience?.id,
                title: localMatch?.experience?.title || localMatch?.title || "Dining Reservation",
                date: eventDate,
                time: eventTime,
              },
              attendee: {
                name: a.attendeeName || localMatch?.attendee?.name || "",
                email: a.attendeeEmail || localMatch?.attendee?.email || "",
                phone: a.attendeePhone || localMatch?.attendee?.phone || "",
              },
              ticketQuantity: Number(a.numberOfGuests) || localMatch?.ticketQuantity || 1,
              priceDetails: {
                total: a.totalAmount != null ? Number(a.totalAmount) : (localMatch?.priceDetails?.total ?? 100),
              },
              paymentMethod: a.paymentMethod || localMatch?.paymentMethod || "Razorpay",
              bookedAt: a.createdAt || localMatch?.createdAt || "",
            };
          }

          return {
            ...(localMatch || {}),
            confirmationNumber: a.bookingId,
            bookingId: a.bookingId,
            id: a.activityId,
            type: "activity",
            status: String(a.bookingStatus || "").toUpperCase() === "CANCELLED" ? "Cancelled" : "Confirmed",
            event: {
              ...(localMatch?.event || {}),
              id: a.activityId,
              title: localMatch?.event?.title || localMatch?.title || activity?.title || (a.activityId ? `Activity (${a.activityId})` : "Activity Booking"),
              category: localMatch?.event?.category || activity?.category || "Activities",
              location: localMatch?.event?.location || localMatch?.location || activity?.venue || activity?.location || "",
              date: eventDate,
              time: eventTime,
              image: localMatch?.event?.image || localMatch?.image || activity?.image || activity?.images?.[0] || "",
              price: a.totalAmount != null ? `₹${a.totalAmount}` : "",
            },
            experience: {
              ...(localMatch?.experience || {}),
              id: a.activityId,
              title: localMatch?.experience?.title || localMatch?.title || activity?.title || (a.activityId ? `Activity (${a.activityId})` : "Activity Booking"),
              date: eventDate,
              time: eventTime,
            },
            attendee: {
              ...localMatch?.attendee,
              name: a.attendeeName || localMatch?.attendee?.fullName || localMatch?.attendee?.name || "",
              email: a.attendeeEmail || localMatch?.attendee?.email || "",
              phone: a.attendeePhone || localMatch?.attendee?.phone || "",
            },
            ticketTier: localMatch?.ticketType || "",
            ticketQuantity: Number(a.numberOfGuests) || localMatch?.ticketCount || 1,
            priceDetails: {
              total: a.totalAmount != null ? Number(a.totalAmount) : (localMatch?.priceDetails?.total ?? localMatch?.total),
            },
            paymentMethod: a.paymentMethod === "PAY_AT_VENUE"
              ? "Pay at Venue"
              : (a.paymentMethod || localMatch?.paymentMethod || ""),
            bookedAt: a.createdAt || localMatch?.createdAt || "",
          };
        });

      const mappedPlayBookings = playData.map((p) => {
        const parts = String(p.bookingDetails || "").split("|").map((s) => s.trim()).filter(Boolean);
        const localMatch = findLocalBooking(p);
        const venueId = String(p.vendorId || "").trim();
        const venue =
          playVenueDetails.get(venueId) ||
          playVenuesByTitle.get(String(parts[0] || "").trim().toLowerCase());
        const detailedVenue = detailedPlayVenues.get(venueId);
        const title =
          venue?.title ||
          detailedVenue?.title ||
          localMatch?.event?.title ||
          localMatch?.experience?.title ||
          parts[0] ||
          "Play Venue Booking";
        const location =
          venue?.location ||
          venue?.address ||
          detailedVenue?.location ||
          detailedVenue?.address ||
          localMatch?.event?.location ||
          p.state ||
          "";
        const image =
          venue?.image ||
          venue?.images?.[0] ||
          detailedVenue?.image ||
          detailedVenue?.images?.[0] ||
          localMatch?.event?.image ||
          localMatch?.experience?.image ||
          "";
        const guestSummary = parts[1] || localMatch?.guestSummary || "Play venue booking";
        return {
          ...(localMatch || {}),
          confirmationNumber: p.bookingId,
          bookingId: p.bookingId,
          id: p.vendorId,
          type: "play",
          status: String(p.status || "").toUpperCase() === "CANCELLED" ? "Cancelled" : "Confirmed",
          event: {
            ...(localMatch?.event || {}),
            id: p.vendorId,
            title,
            category: venue?.sportName || venue?.sport || detailedVenue?.sportName || detailedVenue?.sport || localMatch?.event?.category || "Sports & Play",
            location,
            date: p.bookingDate || "",
            time: parts[2] || "",
            image,
            price: p.amount != null ? `₹${p.amount}` : "",
          },
          experience: {
            ...(localMatch?.experience || {}),
            id: p.vendorId,
            title,
            location,
            image,
            date: p.bookingDate || "",
            time: parts[2] || "",
          },
          guestSummary,
          attendee: {
            ...localMatch?.attendee,
            name: p.customerName || localMatch?.attendee?.name || "",
            email: p.email || localMatch?.attendee?.email || "",
            phone: p.mobileNumber || localMatch?.attendee?.phone || "",
          },
          ticketQuantity: 1,
          priceDetails: {
            total: p.amount != null ? Number(p.amount) : undefined,
          },
          paymentMethod: parts[3] || "Online Payment",
          bookedAt: p.createdAt || "",
        };
      });

      const backendBookings = [
        ...data.map((b) => {
          const bookingId = b.booking_id || b.bookingId;
          const eventId = b.id || b.eventId || b.event_id;
          const localMatch = findLocalBooking(b);
          const rawStatus = String(b.booking_status || b.bookingStatus || b.status || "CONFIRMED").toUpperCase();
          const rawImages = b.event_images || b.eventImages;
          const rawTotal = b.total_amount ?? b.totalAmount ?? b.amount;
          const rawGuests = b.number_of_guests ?? b.numberOfGuests ?? b.numberOfTickets;
          const eventTitle = b.event_name || b.eventName || localMatch?.event?.title || localMatch?.title || "";
          const categoryName = b.category_name || b.categoryName || "";
          const isDiningBooking =
            localMatch?.type === "dining" ||
            /dining|restaurant/i.test(String(categoryName)) ||
            /^(DIN_|CSDIN)/i.test(String(eventId || ""));
          const eventLoc = b.event_location || b.eventLocation || localMatch?.event?.location || "";
          const slotDisplay = b.slot_time || b.slotTime || b.slot_id || b.slotId || "";
          const bookingDate = b.booking_date || b.bookingDate || localMatch?.event?.date || "";

          let eventImg = "";
          try {
            if (rawImages) {
              if (Array.isArray(rawImages) && rawImages.length > 0) {
                eventImg = rawImages[0];
              } else if (typeof rawImages === "string" && rawImages.startsWith("[")) {
                const arr = JSON.parse(rawImages);
                if (arr.length > 0 && arr[0]) eventImg = arr[0];
              } else if (typeof rawImages === "string") {
                eventImg = rawImages;
              }
            }
          } catch (e) {}
          eventImg = normalizeBookingImage(
            eventImg ||
              b.event_image ||
              b.eventImage ||
              b.image ||
              localMatch?.event?.image ||
              localMatch?.experience?.image ||
              localMatch?.image
          );

          return {
            confirmationNumber: bookingId,
            bookingId,
            id: eventId,
            type: isDiningBooking ? "dining" : "event",
            status:
              rawStatus === "CONFIRMED"
                ? "Confirmed"
                : rawStatus === "CANCELLED"
                  ? "Cancelled"
                  : rawStatus === "PENDING"
                    ? "Pending Payment"
                    : rawStatus,
            razorpayOrderId: b.razorpay_order_id || b.razorpayOrderId || "",
            razorpayPaymentId: b.razorpay_payment_id || b.razorpayPaymentId || "",
            transactionId: b.razorpay_payment_id || b.razorpayPaymentId || "",
            paymentStatus: b.payment_status || b.paymentStatus || "",
            event: {
              id: eventId,
              title: eventTitle,
              category: isDiningBooking ? "Dining" : categoryName,
              location: eventLoc,
              date: bookingDate,
              time: slotDisplay || localMatch?.event?.time || "",
              image: eventImg,
              price: rawTotal != null ? `₹${rawTotal}` : "",
            },
            experience: {
              id: eventId,
              title: eventTitle,
              location: eventLoc,
              date: bookingDate,
              time: slotDisplay,
            },
            attendee: {
              name: b.attendee_name || b.attendeeName || b.created_by || "",
              email: b.attendee_email || b.attendeeEmail || "",
              phone: b.attendee_phone || b.attendeePhone || "",
            },
            ticketTier: b.ticket_tier || b.ticketTier || "",
            ticketQuantity: Number(rawGuests) || 1,
            priceDetails: {
              total: rawTotal != null ? Number(rawTotal) : undefined,
            },
            paymentMethod: b.payment_method || b.paymentMethod || "",
            bookedAt: b.created_at || b.createdAt || "",
          };
        }),
        ...mappedActivityBookings,
        ...mappedPlayBookings,
      ];

      if (backendBookings.length > 0) {
        const backendConfNumbers = new Set(backendBookings.map((b) => b.confirmationNumber));
        const merged = [
          ...backendBookings,
          ...bookingsWithDiningImages.filter(
            (local) => !backendConfNumbers.has(local.confirmationNumber || local.bookingId)
          ),
        ];
        setBookings(merged);
        return;
      }
      setBookings(bookingsWithDiningImages);
      return;
    } catch (err) {
      console.warn("Backend user bookings fetch failed, using local list:", err);
    }
    setBookings([...localList, ...localActivityList]);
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

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(""), 4000);
  };

  const handlePrintTicket = (event) => {
    const ticketCard = event.currentTarget.closest(".booking-ticket-card");
    if (!ticketCard) return;

    ticketCard.classList.add("print-selected-ticket");
    document.body.classList.add("printing-booking-ticket");

    window.addEventListener(
      "afterprint",
      () => {
        ticketCard.classList.remove("print-selected-ticket");
        document.body.classList.remove("printing-booking-ticket");
      },
      { once: true }
    );
    setTimeout(() => window.print(), 300);
  };

  const handleConfirmCancel = async () => {
    if (!cancelModalBooking) return;

    setIsProcessingCancel(true);

    try {
      const targetBookingId = cancelModalBooking.bookingId || cancelModalBooking.confirmationNumber;
      if (cancelModalBooking.type === "dining") {
        let userId = cancelModalBooking.userId || "";
        if (!userId) {
          try {
            const storedUser = JSON.parse(localStorage.getItem("cityspace_user") || "null");
            userId =
              storedUser?.userId ||
              storedUser?.user?.userId ||
              storedUser?.id ||
              storedUser?.user?.id ||
              (storedUser?.authId != null ? String(storedUser.authId) : "");
          } catch {
            userId = "";
          }
        }
        if (targetBookingId && userId) {
          await cancelDiningBooking(targetBookingId, userId);
        }
      } else if (
        cancelModalBooking.type === "activity" ||
        String(targetBookingId || "").startsWith("ACTBK-")
      ) {
        await cancelActivityBooking(targetBookingId);
      } else if (
        cancelModalBooking.type === "play" ||
        String(targetBookingId || "").startsWith("PLAYBK-")
      ) {
        await cancelPlayBooking(targetBookingId);
      } else {
        await axiosInstance.post(`/events/booking/${cancelModalBooking.confirmationNumber}/cancel`);
      }
    } catch (apiErr) {
      console.warn("Backend cancel notice:", apiErr);
    }

    const result = cancelBooking(
      cancelModalBooking.confirmationNumber,
      selectedReason,
      customNotes
    );
    setIsProcessingCancel(false);
    setCancelModalBooking(null);

    if (result.success) {
      showToast(`✓ Booking ${cancelModalBooking.confirmationNumber} cancelled. 100% refund initiated!`);
      loadData();
    } else {
      loadData();
      showToast(`✓ Booking ${cancelModalBooking.confirmationNumber} status updated.`);
    }
  };

  // Filter bookings
  const filteredBookings = bookings.filter((b) => {
    if (isActivityBookingsPage && b.type !== "activity") return false;
    if (isPlayBookingsPage && b.type !== "play") return false;
    if (isDiningBookingsPage && b.type !== "dining") return false;
    if (isEventBookingsPage && b.type !== "event") return false;
    if (activeTab === "confirmed" && b.status !== "Confirmed") return false;
    if (activeTab === "cancelled" && b.status !== "Cancelled") return false;
    if (featureView === "qr-passes" && b.status !== "Confirmed") return false;
    if (featureView === "venue-directions" && (b.status !== "Confirmed" || !b.event?.location)) return false;
    if (
      featureView === "invoice-receipts" &&
      b.priceDetails?.total == null &&
      b.total == null &&
      !b.paymentMethod
    ) return false;

    if (!searchQuery.trim()) return true;

    const query = searchQuery.trim().toLowerCase();
    const conf = String(b.confirmationNumber || "").toLowerCase();
    const title = String(b.event?.title || "").toLowerCase();
    const venue = String(b.event?.location || "").toLowerCase();
    const name = String(b.attendee?.name || "").toLowerCase();
    const email = String(b.attendee?.email || "").toLowerCase();

    return (
      conf.includes(query) ||
      title.includes(query) ||
      venue.includes(query) ||
      name.includes(query) ||
      email.includes(query)
    );
  });

  const pageBookings = bookings.filter((booking) => {
    if (isActivityBookingsPage) return booking.type === "activity";
    if (isPlayBookingsPage) return booking.type === "play";
    if (isDiningBookingsPage) return booking.type === "dining";
    if (isEventBookingsPage) return booking.type === "event";
    return true;
  });
  const confirmedCount = pageBookings.filter((b) => b.status === "Confirmed").length;
  const cancelledCount = pageBookings.filter((b) => b.status === "Cancelled").length;
  const receiptTotal = receiptModalBooking?.priceDetails?.total ?? receiptModalBooking?.total;
  const receiptDetails = receiptModalBooking
    ? [
        ["Booking ID", receiptModalBooking.confirmationNumber],
        ["Experience", receiptModalBooking.event?.title],
        ["Venue", receiptModalBooking.event?.location],
        [
          "Date & time",
          [receiptModalBooking.event?.date, receiptModalBooking.event?.time].filter(Boolean).join(" • "),
        ],
        ["Booking date", formatBookingDate(receiptModalBooking.bookedAt)],
        ["Payment method", receiptModalBooking.paymentMethod],
        ["Payment status", receiptModalBooking.paymentStatus || receiptModalBooking.status],
        [
          "Amount paid",
          receiptTotal != null
            ? Number.isFinite(Number(receiptTotal))
              ? `₹${Number(receiptTotal).toLocaleString("en-IN")}`
              : String(receiptTotal)
            : "",
        ],
      ].filter(([, value]) => value)
    : [];

  return (
    <main className="my-bookings-page">
      {/* Toast notification */}
      {toastMessage && (
        <div className="bookings-toast">
          <span>{toastMessage}</span>
          <button type="button" onClick={() => setToastMessage("")}>✕</button>
        </div>
      )}

      <div className="my-bookings-container">
        {/* Navigation Breadcrumb */}
        <nav className="my-bookings-nav-bar" aria-label="Breadcrumb">
          <button
            type="button"
            className="bookings-back-btn"
            onClick={() => navigate(bookingPageLabels.backPath)}
          >
            <HiOutlineArrowLeft aria-hidden="true" />
            <span>Back to {bookingPageLabels.sectionName}</span>
          </button>

          <div className="bookings-breadcrumbs">
            <Link to="/home">Home</Link>
            <span>/</span>
            <Link to={bookingPageLabels.sectionPath}>
              {bookingPageLabels.sectionName}
            </Link>
            <span>/</span>
            <span className="current">
              {bookingPageLabels.pageName}
            </span>
          </div>

          <div className="bookings-nav-actions">
            <Link
              to={bookingPageLabels.newBookingPath}
              className="book-more-events-btn"
            >
              <HiOutlineSparkles aria-hidden="true" />
              <span>{bookingPageLabels.newBookingLabel}</span>
            </Link>
          </div>
        </nav>

        {featureViewDetails && (
          <section className="booking-feature-view-header" aria-labelledby="booking-feature-view-title">
            <div>
              <h1 id="booking-feature-view-title">{featureViewDetails.title}</h1>
              <p>{featureViewDetails.description}</p>
            </div>
            <Link to="/my-bookings" className="booking-feature-view-all">
              All bookings
            </Link>
          </section>
        )}

        {/* Bookings List Cards */}
        <section className="my-bookings-list-section" aria-label="Booked tickets list">
          {filteredBookings.length === 0 ? (
            <div className="bookings-empty-state">
              <div className="empty-icon-wrap">
                <HiOutlineTicket aria-hidden="true" />
              </div>
              <h3>{featureViewDetails?.emptyTitle || "No bookings found"}</h3>
              <p>
                {searchQuery
                  ? "No booked tickets matched your search query. Try adjusting your search."
                  : featureViewDetails
                  ? featureViewDetails.emptyMessage
                  : activeTab === "confirmed"
                  ? "You don't have any active bookings right now."
                  : activeTab === "cancelled"
                  ? "You don't have any cancelled bookings."
                  : bookingPageLabels.emptyMessage}
              </p>
              <div className="empty-actions">
                {searchQuery && (
                  <button
                    type="button"
                    className="clear-filters-btn"
                    onClick={() => {
                      setSearchQuery("");
                      setActiveTab("all");
                    }}
                  >
                    Clear Search
                  </button>
                )}
                <Link to={bookingPageLabels.sectionPath} className="explore-events-btn">
                  {bookingPageLabels.exploreLabel}
                </Link>
              </div>
            </div>
          ) : (
            <div className="bookings-grid-container">
              {filteredBookings.map((booking) => {
                const isConfirmed = booking.status === "Confirmed";
                const isPending =
                  booking.status === "Pending" || booking.status === "Pending Payment";
                const isCancelled = booking.status === "Cancelled";
                const totalValue = booking.priceDetails?.total ?? booking.total;
                const totalPaid = totalValue == null
                  ? ""
                  : Number(totalValue).toLocaleString("en-IN");
                const bookingDateFormatted = formatBookingDate(booking.bookedAt);
                const eventDateTime = [booking.event?.date, booking.event?.time]
                  .filter(Boolean)
                  .join(" • ");
                const ticketQuantity = Number(booking.ticketQuantity) || 0;
                const ticketDetails = booking.type === "play"
                  ? booking.guestSummary || "Play venue reservation"
                  : [
                      ticketQuantity > 0
                        ? booking.type === "dining"
                          ? `${ticketQuantity} Guest${ticketQuantity > 1 ? "s" : ""}`
                          : `${ticketQuantity} Ticket${ticketQuantity > 1 ? "s" : ""}`
                        : "",
                      booking.ticketTier,
                    ]
                      .filter(Boolean)
                      .join(" • ");
                const attendeeDetails = [
                  booking.attendee?.name,
                  booking.attendee?.phone,
                ]
                  .filter(Boolean)
                  .join(" · ");

                return (
                  <article
                    key={booking.confirmationNumber}
                    className={`booking-ticket-card ${booking.status.toLowerCase()}`}
                  >
                    {/* Top Bar: Booking ID & Confirmation Status */}
                    <div className="ticket-card-header">
                      <div className="ticket-conf-block">
                        <span className="conf-label">Booking Confirmation ID</span>
                        <strong className="conf-value">{booking.confirmationNumber}</strong>
                      </div>

                      <div className="ticket-status-wrapper">
                        <span
                          className={`status-badge status-${isPending ? "pending" : isCancelled ? "cancelled" : "confirmed"}`}
                        >
                          {isPending ? (
                            <HiOutlineClock aria-hidden="true" />
                          ) : isCancelled ? (
                            <HiOutlineX aria-hidden="true" />
                          ) : (
                            <HiOutlineCheckCircle aria-hidden="true" />
                          )}
                          <span>
                            {isPending ? "Pending" : isCancelled ? "Cancelled" : "Confirmed"}
                          </span>
                        </span>
                      </div>
                    </div>

                    {/* Middle: Event Details Grid */}
                    <div className="ticket-card-body">
                      {/* Event Poster Image */}
                      <div className="ticket-poster-wrap">
                        <div className="ticket-poster-placeholder" aria-hidden="true">
                          <HiOutlineTicket />
                        </div>
                        {booking.event?.image && (
                          <img
                            src={booking.event.image}
                            alt={booking.event?.title || ""}
                            className="ticket-poster-img"
                            onError={(event) => {
                              event.currentTarget.style.display = "none";
                            }}
                          />
                        )}
                        {booking.event?.category && (
                          <span className="poster-category-tag">{booking.event.category}</span>
                        )}
                      </div>

                      {/* Ticket Info Columns */}
                      <div className="ticket-main-details">
                        {booking.event?.title && (
                          <h2 className="ticket-event-title">{booking.event.title}</h2>
                        )}

                        {booking.event?.organizer && (
                          <p className="ticket-organizer-line">
                            Organized by <strong>{booking.event.organizer}</strong>
                          </p>
                        )}

                        {/* Explicit details required: Booking Date, Event Date & Time, Ticket Quantity */}
                        <div className="ticket-key-attributes-grid">
                          {/* Booking Date */}
                          {bookingDateFormatted && <div className="attr-item attr-highlight">
                            <span className="attr-label">
                              <HiOutlineCalendar aria-hidden="true" />
                              <span>Booking Date</span>
                            </span>
                            <strong className="attr-value">{bookingDateFormatted}</strong>
                          </div>}

                          {/* Event Date & Time */}
                          {eventDateTime && <div className="attr-item attr-highlight">
                            <span className="attr-label">
                              <HiOutlineClock aria-hidden="true" />
                              <span>{booking.type === "dining" ? "Reservation Date & Time" : "Event Date & Time"}</span>
                            </span>
                            <strong className="attr-value">{eventDateTime}</strong>
                          </div>}

                          {/* Ticket Quantity & Tier */}
                          {ticketDetails && <div className="attr-item">
                            <span className="attr-label">
                              <HiOutlineTicket aria-hidden="true" />
                              <span>{booking.type === "play" ? "Court / Duration" : "Ticket Quantity & Tier"}</span>
                            </span>
                            <strong className="attr-value">{ticketDetails}</strong>
                          </div>}

                          {/* Venue / Location */}
                          {booking.event?.location && <div className="attr-item">
                            <span className="attr-label">
                              <HiOutlineLocationMarker aria-hidden="true" />
                              <span>Venue Location</span>
                            </span>
                            <strong className="attr-value">{booking.event.location}</strong>
                          </div>}

                          {/* Attendee Details */}
                          {attendeeDetails && <div className="attr-item">
                            <span className="attr-label">
                              <HiOutlineUser aria-hidden="true" />
                              <span>Primary Attendee</span>
                            </span>
                            <strong className="attr-value">{attendeeDetails}</strong>
                          </div>}

                          {/* Total Paid & Payment Method */}
                          {(totalValue != null || booking.paymentMethod) && <div className="attr-item">
                            <span className="attr-label">
                              <HiOutlineCreditCard aria-hidden="true" />
                              <span>Total Paid &amp; Method</span>
                            </span>
                            <strong className="attr-value price-green">
                              {totalValue != null && <>₹{totalPaid}</>}
                              {totalValue != null && booking.paymentMethod && " • "}
                              {booking.paymentMethod && <span className="payment-sub">{booking.paymentMethod}</span>}
                            </strong>
                          </div>}
                        </div>

                        {/* If Cancelled, show cancellation and refund details */}
                        {!isConfirmed && (
                          <div className="ticket-cancellation-summary">
                            <div className="cancellation-badge-info">
                              <HiOutlineShieldCheck aria-hidden="true" />
                              <span>
                                <strong>100% Refund Approved:</strong> ₹{totalPaid} will be credited to {booking.paymentMethod || "original source"} within 3-5 business days.
                              </span>
                            </div>
                            {booking.cancellationReason && (
                              <p className="cancellation-reason-text">
                                Reason: <em>{booking.cancellationReason}</em>
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Bottom Action Footer */}
                    <div className="ticket-card-footer">
                      <div className="footer-left-notes">
                        {isConfirmed ? (
                          <span className="assurance-tag">
                            🛡️ 100% Refundable up to 24h prior to event
                          </span>
                        ) : (
                          <span className="assurance-tag text-cancelled">
                            Refund Reference: {booking.refundDetails?.refundId || "REF-COMPLETED"}
                          </span>
                        )}
                      </div>

                      <div className="footer-action-buttons">
                        {(!featureView || featureView === "qr-passes") && (
                          <>
                            <button
                              type="button"
                              className="action-btn view-pass-btn"
                              onClick={() => setTicketModalBooking(booking)}
                              title="View Digital QR Pass"
                            >
                              <HiOutlineQrcode aria-hidden="true" />
                              <span>View Digital Pass</span>
                            </button>

                            <button
                              type="button"
                              className="action-btn print-pass-btn"
                              onClick={handlePrintTicket}
                              title="Print Ticket"
                            >
                              <HiOutlinePrinter aria-hidden="true" />
                              <span>Print Ticket</span>
                            </button>
                          </>
                        )}

                        {featureView === "venue-directions" && booking.event?.location && (
                          <a
                            className="action-btn booking-directions-btn"
                            href={getDirectionsUrl(booking.event.location)}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <HiOutlineLocationMarker aria-hidden="true" />
                            <span>Open Directions</span>
                          </a>
                        )}

                        {featureView === "invoice-receipts" && (
                          <button
                            type="button"
                            className="action-btn receipt-view-btn"
                            onClick={() => setReceiptModalBooking(booking)}
                          >
                            <HiOutlineCreditCard aria-hidden="true" />
                            <span>View Receipt</span>
                          </button>
                        )}

                        {/* Cancel Booking button (only if confirmed) */}
                        {isConfirmed && (
                          <button
                            type="button"
                            className="action-btn cancel-booking-btn"
                            onClick={() => {
                              setSelectedReason(CANCELLATION_REASONS[0]);
                              setCustomNotes("");
                              setCancelModalBooking(booking);
                            }}
                            title="Cancel Booking & Claim Full Refund"
                          >
                            <HiOutlineX aria-hidden="true" />
                            <span>Cancel Booking</span>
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
      </div>

      {/* Digital Ticket / QR Pass Modal */}
      {ticketModalBooking && createPortal(
        <div
          className="bookings-modal-overlay"
          onClick={() => setTicketModalBooking(null)}
          role="dialog"
          aria-modal="true"
        >
          <div className="bookings-modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-top-bar">
              <span className="modal-brand">CITYSPACE DIGITAL PASS</span>
              <button
                type="button"
                className="modal-close-icon"
                onClick={() => setTicketModalBooking(null)}
                aria-label="Close pass"
              >
                <HiOutlineX />
              </button>
            </div>

            <div className="modal-ticket-pass">
              <div className="pass-header">
                {ticketModalBooking.event?.category && (
                  <span className="pass-tag">{ticketModalBooking.event.category}</span>
                )}
                {ticketModalBooking.event?.title && (
                  <h3 className="pass-title">{ticketModalBooking.event.title}</h3>
                )}
                <span className={`pass-status ${ticketModalBooking.status.toLowerCase()}`}>
                  ● Status: {ticketModalBooking.status}
                </span>
              </div>

              <div className="pass-qr-row">
                <div className="qr-box">
                  <QRCodeSVG
                    value={`CITYSPACE:${ticketModalBooking.confirmationNumber}|${ticketModalBooking.event?.title}|${ticketModalBooking.attendee?.name}`}
                    size={160}
                    level="H"
                    includeMargin={true}
                  />
                </div>
                <div className="qr-info">
                  <span className="qr-scan-label">Scan at Venue Gate</span>
                  <strong className="qr-conf-code">{ticketModalBooking.confirmationNumber}</strong>
                  {ticketModalBooking.type === "play" ? (
                    <span className="qr-sub">{ticketModalBooking.guestSummary || "Play venue reservation"}</span>
                  ) : Number(ticketModalBooking.ticketQuantity) > 0 && (
                    <span className="qr-sub">Valid for {ticketModalBooking.ticketQuantity} Person(s)</span>
                  )}
                </div>
              </div>

              <div className="pass-meta-grid">
                {ticketModalBooking.bookedAt && <div>
                  <span className="meta-lbl">Booking Date</span>
                  <strong className="meta-val">{formatBookingDate(ticketModalBooking.bookedAt)}</strong>
                </div>}
                {(ticketModalBooking.event?.date || ticketModalBooking.event?.time) && <div>
                  <span className="meta-lbl">Event Date &amp; Time</span>
                  <strong className="meta-val">
                    {[ticketModalBooking.event?.date, ticketModalBooking.event?.time].filter(Boolean).join(" • ")}
                  </strong>
                </div>}
                {ticketModalBooking.event?.location && <div>
                  <span className="meta-lbl">Venue</span>
                  <strong className="meta-val">{ticketModalBooking.event?.location}</strong>
                </div>}
                {ticketModalBooking.ticketTier && <div>
                  <span className="meta-lbl">Ticket Tier</span>
                  <strong className="meta-val">{ticketModalBooking.ticketTier}</strong>
                </div>}
                {ticketModalBooking.attendee?.name && <div>
                  <span className="meta-lbl">Primary Guest</span>
                  <strong className="meta-val">{ticketModalBooking.attendee?.name}</strong>
                </div>}
                {(ticketModalBooking.priceDetails?.total ?? ticketModalBooking.total) != null && <div>
                  <span className="meta-lbl">Total Amount</span>
                  <strong className="meta-val text-green">
                    ₹{Number(ticketModalBooking.priceDetails?.total ?? ticketModalBooking.total).toLocaleString("en-IN")}
                  </strong>
                </div>}
              </div>

              <div className="pass-footer-notes">
                <span>Please arrive at least 30 minutes before showtime with a valid government photo ID.</span>
              </div>
            </div>

            <div className="modal-actions-bar">
              <button
                type="button"
                className="modal-print-btn"
                onClick={() => window.print()}
              >
                <HiOutlinePrinter aria-hidden="true" />
                <span>Print Pass</span>
              </button>
              <button
                type="button"
                className="modal-dismiss-btn"
                onClick={() => setTicketModalBooking(null)}
              >
                Done
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {receiptModalBooking && (
        <div
          className="bookings-modal-overlay"
          onClick={() => setReceiptModalBooking(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="booking-receipt-title"
        >
          <div className="bookings-modal-dialog bookings-receipt-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-top-bar">
              <span className="modal-brand">CITYSPACE BOOKING RECEIPT</span>
              <button
                type="button"
                className="modal-close-icon"
                onClick={() => setReceiptModalBooking(null)}
                aria-label="Close receipt"
              >
                <HiOutlineX />
              </button>
            </div>
            <div className="booking-receipt-body">
              <h2 id="booking-receipt-title">{receiptModalBooking.event?.title || "Booking receipt"}</h2>
              <div className="booking-receipt-details">
                {receiptDetails.map(([label, value]) => (
                  <div className="booking-receipt-detail" key={label}>
                    <span>{label}</span>
                    <strong>{value}</strong>
                  </div>
                ))}
              </div>
            </div>
            <div className="modal-actions-bar">
              <button
                type="button"
                className="modal-dismiss-btn"
                onClick={() => setReceiptModalBooking(null)}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Booking Confirmation Modal */}
      {cancelModalBooking && (
        <div
          className="bookings-modal-overlay"
          onClick={() => !isProcessingCancel && setCancelModalBooking(null)}
          role="dialog"
          aria-modal="true"
        >
          <div className="bookings-modal-dialog cancel-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-top-bar cancel-header">
              <span className="modal-brand text-red">CANCEL BOOKING &amp; CLAIM REFUND</span>
              <button
                type="button"
                className="modal-close-icon"
                onClick={() => !isProcessingCancel && setCancelModalBooking(null)}
                aria-label="Close modal"
              >
                <HiOutlineX />
              </button>
            </div>

            <div className="cancel-modal-body">
              <div className="cancel-warning-box">
                <h4>Are you sure you want to cancel this booking?</h4>
                <p>
                  You are cancelling{" "}
                  {cancelModalBooking.type === "play" ? (
                    <strong>{cancelModalBooking.guestSummary || "the Play reservation"}</strong>
                  ) : Number(cancelModalBooking.ticketQuantity) > 0 && (
                    <strong>{cancelModalBooking.ticketQuantity} ticket(s)</strong>
                  )}{" "}
                  <strong>{cancelModalBooking.event?.title}</strong> (Booking ID: <strong>{cancelModalBooking.confirmationNumber}</strong>).
                </p>
              </div>

              <div className="refund-guarantee-pill">
                <HiOutlineShieldCheck aria-hidden="true" />
                <div>
                  <strong>100% Full Refund Guarantee</strong>
                  <p>
                    Full amount of{" "}
                    <strong>₹{Number(cancelModalBooking.priceDetails?.total || cancelModalBooking.total || 0).toLocaleString("en-IN")}</strong>{" "}
                    will be refunded to your {cancelModalBooking.paymentMethod || "original payment method"}.
                  </p>
                </div>
              </div>

              <div className="cancel-reason-group">
                <label className="reason-label">Please select a reason for cancellation:</label>
                <select
                  value={selectedReason}
                  onChange={(e) => setSelectedReason(e.target.value)}
                  className="reason-select"
                >
                  {CANCELLATION_REASONS.map((r, i) => (
                    <option key={i} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div className="cancel-notes-group">
                <label className="reason-label">Additional notes (optional):</label>
                <textarea
                  placeholder="Share feedback on why you're cancelling..."
                  value={customNotes}
                  onChange={(e) => setCustomNotes(e.target.value)}
                  rows={2}
                  className="reason-textarea"
                />
              </div>
            </div>

            <div className="modal-actions-bar">
              <button
                type="button"
                className="modal-dismiss-btn"
                onClick={() => setCancelModalBooking(null)}
                disabled={isProcessingCancel}
              >
                Keep Booking
              </button>
              <button
                type="button"
                className="modal-confirm-cancel-btn"
                onClick={handleConfirmCancel}
                disabled={isProcessingCancel}
              >
                {isProcessingCancel ? "Processing Refund..." : "Confirm Cancellation & Refund"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};

export default MyBookingsPage;
