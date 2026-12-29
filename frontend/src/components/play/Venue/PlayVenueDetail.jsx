
import React, { useEffect, useState, useRef, useMemo } from "react";
import { createPortal } from "react-dom";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
  fetchPlayVendorAvailability,
  fetchVenueById,
  fetchPlayVenueReviews,
  isPlayTimeSlotConfirmedBooked,
  markConfirmedPlayVendorSlots,
} from "../../../api/playApi";
import ReviewsSection from "../../common/ReviewsSection";
import { isUserLoggedIn, requireAuthForBooking } from "../../../utils/authCheck";
import { isSlotStartPast } from "../../../utils/playSlotTime";
import playBannerImg from "../../../Assets/play banner.jpg";
import "./PlayVenueDetail.css";

// Fallback images pool per sport
const SPORT_FALLBACK_IMAGES = {
  default: [playBannerImg],
};

// Dynamically generate upcoming dates starting from current real-time date (60 days advance booking)
const getUpcomingDates = (daysCount = 60) => {
  const dates = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0); // normalize to midnight of current date

  for (let i = 0; i < daysCount; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    dates.push({
      dateObj: d,
      dayName: d.toLocaleDateString("en-US", { weekday: "short" }),
      dateNum: String(d.getDate()).padStart(2, "0"),
      monthShort: d.toLocaleDateString("en-US", { month: "short" }).toUpperCase(),
      monthName: d.toLocaleDateString("en-US", { month: "short" }),
      formatted: d.toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
      isToday: i === 0,
      isTomorrow: i === 1,
    });
  }
  return dates;
};

// Calendar generator helper for an interactive monthly calendar grid
const getMonthCalendarDays = (year, month) => {
  const firstDayOfWeek = new Date(year, month, 1).getDay(); // 0 = Sunday
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const days = [];
  // Empty padding cells before 1st of month
  for (let i = 0; i < firstDayOfWeek; i++) {
    days.push(null);
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let d = 1; d <= daysInMonth; d++) {
    const dateObj = new Date(year, month, d);
    dateObj.setHours(0, 0, 0, 0);

    const isPast = dateObj < today;
    const isToday = dateObj.getTime() === today.getTime();

    days.push({
      dateObj,
      dayNum: d,
      dateNum: String(d).padStart(2, "0"),
      dayName: dateObj.toLocaleDateString("en-US", { weekday: "short" }),
      monthShort: dateObj.toLocaleDateString("en-US", { month: "short" }).toUpperCase(),
      monthName: dateObj.toLocaleDateString("en-US", { month: "short" }),
      year,
      month,
      isPast,
      isToday,
      formatted: dateObj.toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
    });
  }

  return days;
};

// Format start hour (with half-hour offset e.g. 7.5 = 7:30 AM) and duration into a clean range e.g. "07:30 AM - 08:30 AM"
const formatSlotRange = (startHourFloat, durationHours = 1) => {
  if (startHourFloat === null || startHourFloat === undefined) return "";
  const to12Hr = (hFloat) => {
    const totalMinutes = Math.round(hFloat * 60);
    const h24 = Math.floor(totalMinutes / 60) % 24;
    const m = totalMinutes % 60;
    const period = h24 >= 12 ? "PM" : "AM";
    let hour12 = h24 % 12;
    if (hour12 === 0) hour12 = 12;
    const hh = String(hour12).padStart(2, "0");
    const mm = String(m).padStart(2, "0");
    return `${hh}:${mm} ${period}`;
  };

  const endHourFloat = startHourFloat + durationHours;
  return `${to12Hr(startHourFloat)} - ${to12Hr(endHourFloat)}`;
};

const formatHHMMTo12Hr = (hhmm) => {
  const match = String(hhmm || "").match(/^(\d{1,2}):(\d{2})/);
  if (!match) return String(hhmm || "");
  const h24 = Number(match[1]) % 24;
  const mm = match[2];
  const period = h24 >= 12 ? "PM" : "AM";
  const hour12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(hour12).padStart(2, "0")}:${mm} ${period}`;
};

const computeSlotDurationHours = (startHHMM, endHHMM) => {
  const s = String(startHHMM || "").match(/^(\d{1,2}):(\d{2})/);
  const e = String(endHHMM || "").match(/^(\d{1,2}):(\d{2})/);
  if (!s || !e) return 1;
  const diffMins = (Number(e[1]) * 60 + Number(e[2])) - (Number(s[1]) * 60 + Number(s[2]));
  return diffMins > 0 ? Math.max(1, Math.round((diffMins / 60) * 10) / 10) : 1;
};

const isVendorSlotUnavailable = (slot) =>
  slot.isConfirmedBooked === true ||
  slot.availability === false ||
  ["FALSE", "0", "UNAVAILABLE", "BOOKED", "INACTIVE"].includes(
    String(slot.availability ?? "").trim().toUpperCase()
  );

const formatStartHourForAvailability = (startHour) => {
  const totalMinutes = Math.round(Number(startHour) * 60);
  const hour = Math.floor(totalMinutes / 60) % 24;
  const minutes = totalMinutes % 60;
  return `${String(hour).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
};

// Slot period tabs & timelines matching design specification
const SLOT_PERIODS = [
  { id: "twilight", label: "Twilight", icon: "" },
  { id: "morning", label: "Morning", icon: "" },
  { id: "noon", label: "Noon", icon: "☀️" },
  { id: "evening", label: "Evening", icon: "" },
];

const PERIOD_TIMELINES = {
  twilight: {
    row1: {
      markers: ["5 am", "6 am", "7 am", "8 am"],
      slots: [
        { id: "tw-1", startHour: 5, label: "05:00 AM - 06:00 AM", isBooked: false },
        { id: "tw-2", startHour: 6, label: "06:00 AM - 07:00 AM", isBooked: false },
        { id: "tw-3", startHour: 7, label: "07:00 AM - 08:00 AM", isBooked: false },
      ],
    },
    row2: {
      markers: ["9 pm", "10 pm", "11 pm", "12 am"],
      slots: [
        { id: "tw-4", startHour: 21, label: "09:00 PM - 10:00 PM", isBooked: false },
        { id: "tw-5", startHour: 22, label: "10:00 PM - 11:00 PM", isBooked: false },
        { id: "tw-6", startHour: 23, label: "11:00 PM - 12:00 AM", isBooked: false },
      ],
    },
  },
  morning: {
    row1: {
      markers: ["6 am", "7 am", "8 am", "9 am"],
      slots: [
        { id: "mo-1", startHour: 6, label: "06:00 AM - 07:00 AM", isBooked: false },
        { id: "mo-2", startHour: 7, label: "07:00 AM - 08:00 AM", isBooked: false },
        { id: "mo-3", startHour: 8, label: "08:00 AM - 09:00 AM", isBooked: false },
      ],
    },
    row2: {
      markers: ["9 am", "10 am", "11 am", "12 pm"],
      slots: [
        { id: "mo-4", startHour: 9, label: "09:00 AM - 10:00 AM", isBooked: false },
        { id: "mo-5", startHour: 10, label: "10:00 AM - 11:00 AM", isBooked: false },
        { id: "mo-6", startHour: 11, label: "11:00 AM - 12:00 PM", isBooked: false },
      ],
    },
  },
  noon: {
    row1: {
      markers: ["12 pm", "1 pm", "2 pm", "3 pm"],
      slots: [
        { id: "no-1", startHour: 12, label: "12:00 PM - 01:00 PM", isBooked: false },
        { id: "no-2", startHour: 13, label: "01:00 PM - 02:00 PM", isBooked: false },
        { id: "no-3", startHour: 14, label: "02:00 PM - 03:00 PM", isBooked: false },
      ],
    },
    row2: {
      markers: ["3 pm", "4 pm", "5 pm", "6 pm"],
      slots: [
        { id: "no-4", startHour: 15, label: "03:00 PM - 04:00 PM", isBooked: false },
        { id: "no-5", startHour: 16, label: "04:00 PM - 05:00 PM", isBooked: false },
        { id: "no-6", startHour: 17, label: "05:00 PM - 06:00 PM", isBooked: false },
      ],
    },
  },
  evening: {
    row1: {
      markers: ["6 pm", "7 pm", "8 pm", "9 pm"],
      slots: [
        { id: "ev-1", startHour: 18, label: "06:00 PM - 07:00 PM", isBooked: false },
        { id: "ev-2", startHour: 19, label: "07:00 PM - 08:00 PM", isBooked: false },
        { id: "ev-3", startHour: 20, label: "08:00 PM - 09:00 PM", isBooked: false },
      ],
    },
    row2: {
      markers: ["9 pm", "10 pm", "11 pm", "12 am"],
      slots: [
        { id: "ev-4", startHour: 21, label: "09:00 PM - 10:00 PM", isBooked: false },
        { id: "ev-5", startHour: 22, label: "10:00 PM - 11:00 PM", isBooked: false },
        { id: "ev-6", startHour: 23, label: "11:00 PM - 12:00 AM", isBooked: false },
      ],
    },
  },
};

// Group consecutive slots for timeline track rendering (merges booked slots into continuous pills)
const groupSlotsForDisplay = (slots) => {
  const groups = [];
  let currentGroup = null;

  slots.forEach((slot, index) => {
    if (slot.isBooked) {
      if (currentGroup && currentGroup.isBooked) {
        currentGroup.span += 1;
        currentGroup.slots.push(slot);
      } else {
        if (currentGroup) groups.push(currentGroup);
        currentGroup = {
          isBooked: true,
          span: 1,
          startIndex: index,
          slots: [slot],
        };
      }
    } else {
      if (currentGroup) groups.push(currentGroup);
      currentGroup = {
        isBooked: false,
        span: 1,
        startIndex: index,
        slots: [slot],
      };
    }
  });

  if (currentGroup) groups.push(currentGroup);
  return groups;
};

// 1-Hour to 1-Hour Slots with half-hour offset (e.g. 7.30 - 8.30)
const MORNING_START_HOURS = [6.5, 7.5, 8.5, 9.5, 10.5];
const AFTERNOON_START_HOURS = [12.5, 13.5, 14.5, 15.5, 16.5];
const EVENING_START_HOURS = [17.5, 18.5, 19.5, 20.5, 21.5, 22.5];

export default function PlayVenueDetail() {
  const { id } = useParams();
  const cleanId = String(id || '').replace(/^venue:/i, '');
  const location = useLocation();
  const navigate = useNavigate();

  const stateVenue = location.state?.venue || location.state?.event || location.state?.experience || null;
  const [venue, setVenue] = useState(stateVenue || null);
  const [confirmedBookings, setConfirmedBookings] = useState([]);
  const [loading, setLoading] = useState(!stateVenue && Boolean(cleanId));
  const [isFullscreenModalOpen, setIsFullscreenModalOpen] = useState(false);
  const [showMapPreview, setShowMapPreview] = useState(false);
  const [aboutExpanded, setAboutExpanded] = useState(false);
  const [expandedPolicy, setExpandedPolicy] = useState(null); // 'cancellation' | 'reschedule' | 'faq' | null
  const [activePolicyModal, setActivePolicyModal] = useState(null); // 'cancellation' | 'reschedule' | 'faq' | null
  const [isSaved, setIsSaved] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [reviewExpanded, setReviewExpanded] = useState(false);
  const [showAllReviews, setShowAllReviews] = useState(false);

  // Reviews state (retrieved from backend database)
  const [reviewsList, setReviewsList] = useState([]);
  const [isReviewsModalOpen, setIsReviewsModalOpen] = useState(false);
  const [filterRating, setFilterRating] = useState("all");
  const [activeNavSection, setActiveNavSection] = useState("photos");
  const [newAuthor, setNewAuthor] = useState("");
  const [newRating, setNewRating] = useState(5);
  const [newComment, setNewComment] = useState("");
  const [reviewSubmittedMsg, setReviewSubmittedMsg] = useState("");

  // Lock body scroll when any modal in PlayVenueDetail is open
  useEffect(() => {
    const isAnyModalOpen = Boolean(isReviewsModalOpen || activePolicyModal || isFullscreenModalOpen);
    if (isAnyModalOpen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [isReviewsModalOpen, activePolicyModal, isFullscreenModalOpen]);

  // Duration & Slot booking state (60 dynamic days)
  const dateBarRef = useRef(null);
  const [upcomingDates, setUpcomingDates] = useState(() => getUpcomingDates(60));
  const [dateStartIndex, setDateStartIndex] = useState(0);
  const [selectedDate, setSelectedDate] = useState(() => getUpcomingDates(60)[0]);
  const [durationHours, setDurationHours] = useState(1);
  const [selectedStartHour, setSelectedStartHour] = useState(null); // NO default slot selected; user selects manually
  const [selectedSlotText, setSelectedSlotText] = useState("");
  const [selectedVendorSlot, setSelectedVendorSlot] = useState(null);
  const [activeSlotPeriod, setActiveSlotPeriod] = useState("noon"); // Default "noon" matching reference image
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [selectedCourtId, setSelectedCourtId] = useState(null);
  const [currentTimeMs, setCurrentTimeMs] = useState(() => Date.now());
  const hasAutoSelectedVendorDateRef = useRef(false);

  // Month Calendar view state
  const [viewDate, setViewDate] = useState(() => new Date());

  const currentYear = viewDate.getFullYear();
  const currentMonth = viewDate.getMonth();

  const calendarDays = useMemo(() => {
    return getMonthCalendarDays(currentYear, currentMonth);
  }, [currentYear, currentMonth]);

  const todayDate = new Date();
  const isCurrentMonth =
    currentYear === todayDate.getFullYear() && currentMonth === todayDate.getMonth();

  const handlePrevMonth = () => {
    if (isCurrentMonth) return;
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  // Automatically refresh dates if user keeps app open across day rollover
  useEffect(() => {
    const checkRollover = () => {
      const todayStr = String(new Date().getDate()).padStart(2, "0");
      if (upcomingDates[0]?.dateNum !== todayStr) {
        const fresh = getUpcomingDates(60);
        setUpcomingDates(fresh);
        setSelectedDate(fresh[0]);
      }
    };
    const timer = setInterval(checkRollover, 60000);
    return () => clearInterval(timer);
  }, [upcomingDates]);

  // Smooth scroll handler for date picker arrow buttons
  const handleScrollDateBar = (direction) => {
    if (!dateBarRef.current) return;
    const amount = direction === "left" ? -280 : 280;
    dateBarRef.current.scrollBy({ left: amount, behavior: "smooth" });
  };

  // Center clicked date in horizontal view
  const handleSelectDate = (item, e) => {
    if (!item?.dateObj) return;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (item.dateObj < today) return;
    setSelectedDate(item);
    setSelectedStartHour(null);
    setSelectedSlotText("");
    setSelectedVendorSlot(null);
    if (e?.currentTarget) {
      e.currentTarget.scrollIntoView({
        behavior: "smooth",
        inline: "center",
        block: "nearest",
      });
    }
  };

  // Date carousel navigation handlers
  const handlePrevDates = () => {
    setDateStartIndex((prev) => Math.max(0, prev - 1));
  };

  const handleNextDates = () => {
    setDateStartIndex((prev) => Math.min(upcomingDates.length - 6, prev + 1));
  };

  // Period switching handlers for timeline arrows
  const handlePrevPeriod = () => {
    const periodIds = SLOT_PERIODS.map((p) => p.id);
    const curIdx = periodIds.indexOf(activeSlotPeriod);
    const prevIdx = (curIdx - 1 + periodIds.length) % periodIds.length;
    setActiveSlotPeriod(periodIds[prevIdx]);
  };

  const handleNextPeriod = () => {
    const periodIds = SLOT_PERIODS.map((p) => p.id);
    const curIdx = periodIds.indexOf(activeSlotPeriod);
    const nextIdx = (curIdx + 1) % periodIds.length;
    setActiveSlotPeriod(periodIds[nextIdx]);
  };

  // Slot toggle handler
  const handleToggleSlot = (slot) => {
    if (isFallbackSlotBooked(slot) || isSlotStartPast(slot.startHour, selectedDateISO)) return;
    if (selectedStartHour === slot.startHour) {
      setSelectedStartHour(null);
      setSelectedSlotText("");
    } else {
      setSelectedStartHour(slot.startHour);
      setSelectedSlotText(slot.label);
    }
  };

  // Active timeline data
  const currentTimeline = PERIOD_TIMELINES[activeSlotPeriod] || PERIOD_TIMELINES.noon;
  const visibleDates = upcomingDates.slice(dateStartIndex, dateStartIndex + 6);

  const courtsList = useMemo(
    () => (Array.isArray(venue?.courtsList) ? venue.courtsList : []),
    [venue?.courtsList]
  );

  useEffect(() => {
    if (courtsList.length > 0 && selectedCourtId == null) {
      setSelectedCourtId(courtsList[0].courtId);
    }
  }, [courtsList, selectedCourtId]);

  const selectedCourt = useMemo(
    () => courtsList.find((c) => c.courtId === selectedCourtId) || courtsList[0] || null,
    [courtsList, selectedCourtId]
  );

  const selectedDateISO = useMemo(() => {
    const d = selectedDate?.dateObj;
    if (!d) return "";
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  }, [selectedDate]);

  const isFallbackSlotBooked = (slot) =>
    slot.isBooked ||
    isPlayTimeSlotConfirmedBooked(
      {
        slotDate: selectedDateISO,
        startTime: formatStartHourForAvailability(slot.startHour),
        courtName: selectedCourt?.courtName,
      },
      confirmedBookings
    );

  const getAvailabilityAwareTimelineSlots = (slots) =>
    slots.map((slot) => ({
      ...slot,
      isBooked: isFallbackSlotBooked(slot),
    }));

  const vendorCourtSlots = useMemo(() => {
    const all = Array.isArray(venue?.vendorTimeSlots) ? venue.vendorTimeSlots : [];
    if (all.length === 0) return [];
    return selectedCourt
      ? all.filter((s) => s.courtId === selectedCourt.courtId)
      : all;
  }, [venue?.vendorTimeSlots, selectedCourt]);

  const vendorSlotsForSelection = useMemo(() => {
    if (vendorCourtSlots.length === 0) return [];
    const todayISO = (() => {
      const d = new Date();
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    })();
    return selectedDateISO
      ? vendorCourtSlots
          .filter((s) => String(s.slotDate || "").slice(0, 10) === selectedDateISO)
          .filter((s) => String(s.slotDate || "").slice(0, 10) >= todayISO)
          .filter((s) => !isSlotStartPast(s.startTime, selectedDateISO, currentTimeMs))
      : [];
  }, [vendorCourtSlots, selectedDateISO, currentTimeMs]);

  const availableVendorDates = useMemo(() => {
    if (vendorCourtSlots.length === 0) return [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dateSet = new Set(
      vendorCourtSlots
        .map((s) => String(s.slotDate || "").slice(0, 10))
        .filter(Boolean)
    );
    return upcomingDates
      .map((item, idx) => {
        const d = item.dateObj;
        const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        return { item, idx, iso };
      })
      .filter((entry) => entry.item.dateObj >= today)
      .filter((entry) => dateSet.has(entry.iso))
      .filter((entry) => vendorCourtSlots.some((s) =>
        String(s.slotDate || "").slice(0, 10) === entry.iso &&
        !isSlotStartPast(s.startTime, entry.iso)
      ));
  }, [vendorCourtSlots, upcomingDates]);

  useEffect(() => {
    if (hasAutoSelectedVendorDateRef.current) return;
    if (vendorCourtSlots.length === 0 || availableVendorDates.length === 0) return;
    const hasToday = availableVendorDates.some((entry) => entry.iso === selectedDateISO);
    hasAutoSelectedVendorDateRef.current = true;
    if (!hasToday) {
      const first = availableVendorDates[0];
      setSelectedDate(first.item);
      setDateStartIndex(Math.max(0, Math.min(upcomingDates.length - 6, first.idx)));
    }
  }, [vendorCourtSlots.length, availableVendorDates, selectedDateISO, upcomingDates.length]);

  // Calculate active formatted slot
  const selectedSlot =
    selectedSlotText ||
    (selectedStartHour !== null ? formatSlotRange(selectedStartHour, durationHours) : "");
  const hasSelectedSlotPassed = (nowMs) =>
    Boolean(selectedVendorSlot && selectedDateISO &&
      isSlotStartPast(selectedVendorSlot.startTime, selectedDateISO, nowMs)) ||
    Boolean(selectedStartHour !== null && selectedDateISO &&
      isSlotStartPast(selectedStartHour, selectedDateISO, nowMs));
  const selectedSlotIsPast = hasSelectedSlotPassed(currentTimeMs);

  // Price calculations based on duration, selected date/hour (weekend/peak), and selected vendor slot
  const basePriceNum = Number(selectedCourt?.pricePerHour || venue?.priceNum || 800);
  const getCourtEffectiveHourlyPrice = (startHourVal) => {
    const isWeekend = selectedDate?.dateObj ? [0, 6].includes(selectedDate.dateObj.getDay()) : false;
    const weekendRate = Number(selectedCourt?.weekendPrice || 0);
    const peakRate = Number(selectedCourt?.peakPrice || 0);
    const hourNum = startHourVal != null ? Number(startHourVal) : null;
    if (isWeekend && weekendRate > 0) return weekendRate;
    if (hourNum != null && hourNum >= 18 && hourNum < 22 && peakRate > 0) return peakRate;
    return basePriceNum;
  };
  const totalPrice =
    selectedVendorSlot?.price != null && Number(selectedVendorSlot.price) > 0
      ? Number(selectedVendorSlot.price)
      : getCourtEffectiveHourlyPrice(selectedStartHour) * durationHours;

  useEffect(() => {
    const timerId = setInterval(() => setCurrentTimeMs(Date.now()), 10000);
    return () => clearInterval(timerId);
  }, []);

  // Fetch venue and live reviews from backend via Axios
  useEffect(() => {
    let cancelled = false;

    const loadVenueAndReviews = async () => {
      if (!stateVenue) {
        try {
          setLoading(true);
          const fetchedVenue = await fetchVenueById(cleanId);
          if (!cancelled && fetchedVenue) {
            setVenue(fetchedVenue);
            if (Array.isArray(fetchedVenue.reviews) && fetchedVenue.reviews.length > 0) {
              setReviewsList(fetchedVenue.reviews);
            }
            return;
          }
        } catch (err) {
          console.error("Error loading venue:", err);
        } finally {
          if (!cancelled) {
            setLoading(false);
          }
        }
        if (!cancelled && !stateVenue) {
          setVenue(null);
        }
      } else {
        try {
          const fetchedVenue = await fetchVenueById(cleanId);
          if (!cancelled && fetchedVenue) {
            setVenue((prev) => ({ ...prev, ...fetchedVenue }));
            if (Array.isArray(fetchedVenue.reviews) && fetchedVenue.reviews.length > 0) {
              setReviewsList(fetchedVenue.reviews);
            }
          }
        } catch {
          // Keep stateVenue
        }
        if (Array.isArray(stateVenue.reviews) && stateVenue.reviews.length > 0) {
          setReviewsList(stateVenue.reviews);
          return;
        }
      }

      if (cleanId) {
        try {
          const liveReviews = await fetchPlayVenueReviews(cleanId);
          if (!cancelled && Array.isArray(liveReviews) && liveReviews.length > 0) {
            setReviewsList(liveReviews);
          }
        } catch (err) {
          console.error("Error loading venue reviews:", err);
        }
      }
    };

    loadVenueAndReviews();
    return () => {
      cancelled = true;
    };
  }, [cleanId, stateVenue]);

  const playVendorId = venue?.vendorId || venue?.id;

  useEffect(() => {
    if (!playVendorId) return undefined;

    let active = true;
    let requestInProgress = false;
    const refreshAvailability = async () => {
      if (requestInProgress) return;
      requestInProgress = true;
      try {
        const confirmedBookings = await fetchPlayVendorAvailability(playVendorId);
        if (active) {
          setConfirmedBookings((previousBookings) => {
            const nextKeys = new Set(
              confirmedBookings.map(
                (booking) =>
                  `${booking.bookingDate}|${booking.courtName}|${booking.bookingTime}`
              )
            );
            const hasSameBookings =
              previousBookings.length === confirmedBookings.length &&
              previousBookings.every((booking) =>
                nextKeys.has(
                  `${booking.bookingDate}|${booking.courtName}|${booking.bookingTime}`
                )
              );
            return hasSameBookings ? previousBookings : confirmedBookings;
          });
          setVenue((prev) => {
            if (!prev) return prev;
            const currentSlots = prev.vendorTimeSlots || [];
            if (currentSlots.length === 0) return prev;
            const updatedSlots = markConfirmedPlayVendorSlots(
              currentSlots,
              confirmedBookings
            );
            const availabilityChanged = currentSlots.some(
              (slot, index) =>
                slot.isConfirmedBooked !== updatedSlots[index]?.isConfirmedBooked
            );
            return availabilityChanged
              ? { ...prev, vendorTimeSlots: updatedSlots }
              : prev;
          });
        }
      } catch (requestError) {
        console.error("Could not refresh Play slot availability:", requestError);
      } finally {
        requestInProgress = false;
      }
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") refreshAvailability();
    };

    refreshAvailability();
    const intervalId = window.setInterval(refreshAvailability, 15000);
    window.addEventListener("focus", refreshAvailability);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      active = false;
      window.clearInterval(intervalId);
      window.removeEventListener("focus", refreshAvailability);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [playVendorId]);

  // Backspace key navigation back to venues
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (
        e.key === "Backspace" &&
        !["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName) &&
        !isFullscreenModalOpen
      ) {
        e.preventDefault();
        navigate("/play/venues");
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [navigate, isFullscreenModalOpen]);

  // Keyboard navigation for Fullscreen Lightbox
  useEffect(() => {
    if (!isFullscreenModalOpen) return;
    const handleLightboxKeys = (e) => {
      if (e.key === "Escape") {
        setIsFullscreenModalOpen(false);
      }
    };
    window.addEventListener("keydown", handleLightboxKeys);
    return () => window.removeEventListener("keydown", handleLightboxKeys);
  }, [isFullscreenModalOpen]);

  const singleImage = useMemo(() => {
    if (Array.isArray(venue?.images) && venue.images.length > 0) {
      return venue.images[activePhotoIdx] || venue.images[0];
    }
    if (venue?.image && typeof venue.image === "string") return venue.image;
    return "";
  }, [venue?.image, venue?.images, activePhotoIdx]);

  if (loading) {
    return (
      <div className="venue-detail-root">
        <div className="venue-detail-loading">
          <div className="venue-detail-spinner" />
          <p>Loading venue details...</p>
        </div>
      </div>
    );
  }

  if (!venue) {
    return (
      <div className="venue-detail-root">
        <div className="venue-detail-notfound">
          <h2>Venue not found</h2>
          <p>We could not find the requested sports arena.</p>
          <button
            type="button"
            className="venue-detail-back-btn"
            onClick={() => navigate("/play/venues")}
          >
            ← Back to All Venues
          </button>
        </div>
      </div>
    );
  }

  // Deduplication helper to extract clean base URL
  const getBaseImageUrl = (url) => {
    if (!url || typeof url !== "string") return "";
    return url.split("?")[0].trim().toLowerCase();
  };

  // Build single primary verified image for the venue
  const sportKey = venue.sport || "default";
  const defaultList = SPORT_FALLBACK_IMAGES[sportKey] || SPORT_FALLBACK_IMAGES.default;

  const displayTags =
    Array.isArray(venue.tags) && venue.tags.length > 0
      ? venue.tags
      : [venue.sportName || "Sports"];

  // Proceed to Play payment/checkout with selected court, date, duration, slot, and price
  const handleProceedBooking = async () => {
    if (hasSelectedSlotPassed(Date.now())) {
      setToastMessage("This slot has already started. Please select a future slot.");
      setTimeout(() => setToastMessage(""), 3500);
      return;
    }
    const refreshedSelectedSlot = selectedVendorSlot
      ? vendorCourtSlots.find(
          (slot) => String(slot.slotId) === String(selectedVendorSlot.slotId)
        )
      : null;
    const fallbackSelectionIsBooked =
      !selectedVendorSlot &&
      selectedStartHour !== null &&
      isFallbackSlotBooked({ startHour: selectedStartHour });
    if (
      (refreshedSelectedSlot && isVendorSlotUnavailable(refreshedSelectedSlot)) ||
      fallbackSelectionIsBooked
    ) {
      setSelectedVendorSlot(null);
      setSelectedSlotText("");
      setSelectedStartHour(null);
      setToastMessage("This slot was just booked. Please select another slot.");
      setTimeout(() => setToastMessage(""), 3500);
      return;
    }
    if (!selectedSlot) {
      setToastMessage("Please select an available time slot to proceed.");
      setTimeout(() => setToastMessage(""), 3500);
      return;
    }
    if (!isUserLoggedIn()) {
      setToastMessage("First sign in, then proceed with booking.");
      requireAuthForBooking(navigate, "Please sign in first to proceed with booking.");
      return;
    }
    const vendorIdVal = venue.vendorId || venue.id;
    if (vendorIdVal) {
      try {
        const latestBookings = await fetchPlayVendorAvailability(vendorIdVal);
        const slotToVerify = selectedVendorSlot || {
          slotDate: selectedDateISO,
          startTime: formatStartHourForAvailability(selectedStartHour),
          courtName: selectedCourt?.courtName,
        };
        if (isPlayTimeSlotConfirmedBooked(slotToVerify, latestBookings)) {
          setSelectedVendorSlot(null);
          setSelectedSlotText("");
          setSelectedStartHour(null);
          setConfirmedBookings(latestBookings);
          setToastMessage("This slot was just booked. Please select another slot.");
          setTimeout(() => setToastMessage(""), 3500);
          return;
        }
        setConfirmedBookings(latestBookings);
      } catch (requestError) {
        console.error("Could not verify Play slot availability:", requestError);
        setToastMessage("Could not verify this slot. Please try again.");
        setTimeout(() => setToastMessage(""), 3500);
        return;
      }
    }
    const bookingTimeLabel = `${selectedSlot} (${durationHours} hr${durationHours > 1 ? "s" : ""})`;
    const bookingPayload = {
      experience: {
        id: venue.id,
        vendorId: vendorIdVal,
        title: venue.title,
        name: venue.title,
        category: venue.sportName,
        price: totalPrice,
        priceNum: totalPrice,
        location: venue.location || venue.address || venue.city || "Chennai",
        image: venue.image,
        rating: venue.rating,
        duration: `${durationHours} hr${durationHours > 1 ? "s" : ""}`,
        date: selectedDateISO || selectedDate.formatted,
        time: bookingTimeLabel,
        isPlayVenue: true,
        isPlayGame: true,
        isGame: true,
        sport: venue.sport,
        sportName: venue.sportName,
        courts: selectedCourt?.courtName || venue.courts,
        courtId: selectedCourt?.courtId,
        slotId: selectedVendorSlot?.slotId,
      },
      vendorId: vendorIdVal,
      venueId: venue.id,
      courtId: selectedCourt?.courtId,
      slotId: selectedVendorSlot?.slotId,
      bookingDate: selectedDate.formatted,
      bookingDateIso: selectedDateISO,
      bookingTime: bookingTimeLabel,
      durationHours,
      guests: { adult: 1, child: 0, infant: 0 },
      guestSummary: `${selectedCourt?.courtName || venue.courts || "1 Court"} • ${durationHours} hr${durationHours > 1 ? "s" : ""}`,
      priceDetails: {
        subtotal: totalPrice,
        taxesAndFees: 0,
        total: totalPrice,
      },
      isPlayGame: true,
    };
    try {
      sessionStorage.setItem("cityspace_current_booking", JSON.stringify(bookingPayload));
    } catch {
      // ignore storage quota errors
    }
    navigate("/play/booking", {
      state: {
        booking: bookingPayload,
        ...bookingPayload,
      },
    });
  };

  // Reviews Statistics & Handlers
  const totalReviewsCount = reviewsList.length;
  const excellentCount = reviewsList.filter((r) => r.rating === 5).length;
  const veryGoodCount = reviewsList.filter((r) => r.rating === 4).length;
  const averageCount = reviewsList.filter((r) => r.rating === 3).length;
  const poorCount = reviewsList.filter((r) => r.rating === 2).length;
  const terribleCount = reviewsList.filter((r) => r.rating === 1).length;
  const avgRating = totalReviewsCount > 0
    ? (reviewsList.reduce((acc, r) => acc + r.rating, 0) / totalReviewsCount).toFixed(1)
    : "3.8";

  const handleAddReview = (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    const newReview = {
      id: Date.now(),
      name: newAuthor.trim() || "Player_" + Math.floor(100 + Math.random() * 900),
      rating: Number(newRating),
      date: "Just now",
      comment: newComment.trim(),
    };

    setReviewsList((prev) => [newReview, ...prev]);
    setNewComment("");
    setNewAuthor("");
    setNewRating(5);
    setReviewSubmittedMsg("Thank you! Your comment and rating have been posted.");
    setTimeout(() => setReviewSubmittedMsg(""), 4500);
  };

  const filteredReviews = filterRating === "all"
    ? reviewsList
    : reviewsList.filter((r) => r.rating === Number(filterRating));

  return (
    <div className="venue-detail-root">
      <div className="venue-detail-page">
      {toastMessage && (
        <div className="venue-toast-banner">
          <span>{toastMessage}</span>
        </div>
      )}

      {/* 1. Venue Hero Header (Title, Rating, Sport Badges) Spanning Top */}
      <div className="venue-hero-header venue-hero-header-top">
        <div className="venue-hero-title-row">
          <h1 className="venue-hero-title">{venue.title}</h1>
          <div className="venue-hero-rating-badge">
            ★ {Number(venue.rating || 0).toFixed(1)} ({venue.reviews || 0} reviews)
          </div>
        </div>

        {/* Tags Row */}
        <div className="venue-hero-tags">
          {displayTags.map((tag, idx) => (
            <span key={idx} className="venue-tag-badge">
              {tag}
            </span>
          ))}
          {venue.courts && (
            <span className="venue-court-badge">
              🏟️ {venue.courts}
            </span>
          )}
          {(venue.todayHoursLabel || venue.timing) && (
            <span className="venue-court-badge">
              🕒 {venue.todayHoursLabel || venue.timing}
            </span>
          )}
        </div>
      </div>

      {/* Main Container: Gallery on Left, Slot Booking Card on Right */}
      <div className="venue-detail-container">
        {/* Left Column: Gallery */}
        <div className="venue-detail-left">
          {/* Image Gallery */}
          <div className="venue-gallery-wrapper">
            <div className="venue-gallery-label-row" style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span className="venue-gallery-label">GALLERY</span>
              {Array.isArray(venue.images) && venue.images.length > 0 && (
                <span style={{ fontSize: "12px", fontWeight: 600, color: "#71717a" }}>
                  {venue.images.length} {venue.images.length === 1 ? "Photo" : "Photos"}
                </span>
              )}
            </div>

            <div
              className="venue-main-image-box"
              onClick={() => singleImage && setIsFullscreenModalOpen(true)}
              title={singleImage ? "Click to view full screen" : "No photos uploaded"}
            >
              {singleImage ? (
                <img
                  src={singleImage}
                  alt={venue.title}
                  className="venue-main-image"
                />
              ) : (
                <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "#71717a", fontSize: "14px", fontWeight: 600 }}>
                  No venue photos uploaded yet
                </div>
              )}
              {Array.isArray(venue.images) && venue.images.length > 1 && (
                <>
                  <button
                    type="button"
                    className="venue-gallery-nav-btn prev"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActivePhotoIdx((prev) => (prev - 1 + venue.images.length) % venue.images.length);
                    }}
                    aria-label="Previous photo"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="16" height="16">
                      <polyline points="15 18 9 12 15 6" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    className="venue-gallery-nav-btn next"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActivePhotoIdx((prev) => (prev + 1) % venue.images.length);
                    }}
                    aria-label="Next photo"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="16" height="16">
                      <polyline points="9 18 15 12 9 6" />
                    </svg>
                  </button>
                  <span className="venue-image-counter">
                    {activePhotoIdx + 1} / {venue.images.length}
                  </span>
                </>
              )}
              {singleImage && (
                <button
                  type="button"
                  className="venue-fullscreen-trigger-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsFullscreenModalOpen(true);
                  }}
                  title="View full screen"
                  aria-label="View full screen"
                >
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
                  </svg>
                  <span>Fullscreen</span>
                </button>
              )}
            </div>
            {Array.isArray(venue.images) && venue.images.length > 1 && (
              <div className="venue-thumbs-row">
                {venue.images.slice(0, 4).map((imgUrl, idx) => {
                  const isLastVisible = idx === 3 && venue.images.length > 4;
                  const extraCount = venue.images.length - 4;
                  return (
                    <button
                      key={`${imgUrl}-${idx}`}
                      type="button"
                      className={`venue-thumb-btn ${idx === activePhotoIdx ? "active" : ""}`}
                      onClick={() => setActivePhotoIdx(idx)}
                      aria-label={`View photo ${idx + 1}`}
                    >
                      <img src={imgUrl} alt={`${venue.title} ${idx + 1}`} className="venue-thumb-img" />
                      {isLastVisible && (
                        <div className="venue-thumb-more-overlay">
                          <span className="venue-thumb-more-plus">+{extraCount}</span>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

        </div>

        {/* Right Column: Modern Play Venue Slot Booking Card (Matching Reference Image & CitySpace Light UI) */}
        <div className="venue-detail-right">
          <div className="venue-booking-slot-card play-ui-slot-card">
            {/* Header with Instant Booking badge & price */}
            <div className="slot-card-header">
              <span className="slot-badge">⚡ INSTANT BOOKING</span>
              <div className="slot-price-row">
                <span className="slot-price-label">Starts at</span>
                <span className="slot-price-val">
                  {selectedCourt?.pricePerHour
                    ? `₹${selectedCourt.pricePerHour} / hr`
                    : venue.price || "₹500 / hr"}
                </span>
              </div>
            </div>

            {courtsList.length > 0 && (
              <div style={{ marginBottom: "12px" }}>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                  {courtsList.map((court) => {
                    const isActive = court.courtId === selectedCourt?.courtId;
                    return (
                      <button
                        key={court.courtId}
                        type="button"
                        onClick={() => {
                          setSelectedCourtId(court.courtId);
                          setSelectedSlotText("");
                          setSelectedStartHour(null);
                          setSelectedVendorSlot(null);
                        }}
                        style={{
                          padding: "6px 12px",
                          borderRadius: "999px",
                          border: isActive ? "1.5px solid #ffc857" : "1px solid #d1d5db",
                          background: isActive ? "#fff8e6" : "#fff",
                          color: isActive ? "#92400e" : "#374151",
                          fontSize: "12px",
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                      >
                        {court.courtName} • ₹{court.pricePerHour}/hr
                      </button>
                    );
                  })}
                </div>
                {selectedCourt && (Number(selectedCourt.peakPrice) > 0 || Number(selectedCourt.weekendPrice) > 0) && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginTop: "8px", fontSize: "11.5px", color: "#71717a" }}>
                    <span style={{ background: "#ffffff", border: "1px solid rgba(255, 200, 87, 0.2)", borderRadius: "8px", padding: "3px 8px" }}>
                      Regular: <strong style={{ color: "#18181b" }}>₹{selectedCourt.pricePerHour}/hr</strong>
                    </span>
                    {Number(selectedCourt.peakPrice) > 0 && (
                      <span style={{ background: "#ffffff", border: "1px solid rgba(255, 200, 87, 0.2)", borderRadius: "8px", padding: "3px 8px" }}>
                        Peak (6–10 PM): <strong style={{ color: "#18181b" }}>₹{selectedCourt.peakPrice}/hr</strong>
                      </span>
                    )}
                    {Number(selectedCourt.weekendPrice) > 0 && (
                      <span style={{ background: "#ffffff", border: "1px solid rgba(255, 200, 87, 0.2)", borderRadius: "8px", padding: "3px 8px" }}>
                        Weekend: <strong style={{ color: "#18181b" }}>₹{selectedCourt.weekendPrice}/hr</strong>
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* 1. Date Carousel with Left/Right Nav Chevrons */}
            <div className="play-slot-date-carousel">
              <button
                type="button"
                className="play-carousel-nav-btn prev"
                disabled={dateStartIndex === 0}
                onClick={handlePrevDates}
                aria-label="Previous dates"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="14" height="14">
                  <polyline points="15 18 9 12 15 6" />
                </svg>
              </button>

              <div className="play-date-strip">
                {visibleDates.map((d) => {
                  const isSelected = selectedDate?.formatted === d.formatted;
                  return (
                    <button
                      key={d.formatted}
                      type="button"
                      className={`play-date-card ${isSelected ? "selected" : ""}`}
                      onClick={() => handleSelectDate(d)}
                    >
                      <span className="play-date-day">{d.dayName}</span>
                      <span className="play-date-num">{d.dateNum} {d.monthName}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                className="play-carousel-nav-btn next"
                disabled={dateStartIndex >= upcomingDates.length - 6}
                onClick={handleNextDates}
                aria-label="Next dates"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="14" height="14">
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </button>
            </div>

            {/* Divider */}
            <div className="play-slot-divider" />

            {vendorCourtSlots.length > 0 ? (
              vendorSlotsForSelection.length > 0 ? (
                <div>
                  <div className="play-vendor-slots-header">
                    <span className="play-vendor-slots-title">Available Slots</span>
                    <span className="play-vendor-slots-count">
                      {vendorSlotsForSelection.filter((slot) => !isVendorSlotUnavailable(slot)).length} available
                    </span>
                  </div>
                  <div className="play-vendor-slots-grid">
                    {vendorSlotsForSelection.map((slot) => {
                      const label = `${formatHHMMTo12Hr(slot.startTime)} - ${formatHHMMTo12Hr(slot.endTime)}`;
                      const isBooked = isVendorSlotUnavailable(slot);
                      const isExpired = isSlotStartPast(slot.startTime, selectedDateISO, currentTimeMs);
                      const isUnavailable = isBooked || isExpired;
                      const isSelected =
                        selectedVendorSlot?.slotId != null
                          ? selectedVendorSlot.slotId === slot.slotId
                          : selectedSlotText === label;
                      return (
                        <button
                          key={slot.slotId}
                          type="button"
                          disabled={isUnavailable}
                          className={`play-vendor-slot-btn ${isSelected ? "selected" : ""} ${isUnavailable ? "booked" : ""}`}
                          onClick={() => {
                            if (isUnavailable) return;
                            if (isSelected) {
                              setSelectedSlotText("");
                              setSelectedStartHour(null);
                              setSelectedVendorSlot(null);
                            } else {
                              setSelectedVendorSlot(slot);
                              setSelectedSlotText(label);
                              const h = Number(String(slot.startTime || "0").split(":")[0]);
                              setSelectedStartHour(Number.isFinite(h) ? h : 0);
                              setDurationHours(computeSlotDurationHours(slot.startTime, slot.endTime));
                            }
                          }}
                        >
                          <span className="play-vendor-slot-time">{label}</span>
                          <span className="play-vendor-slot-price">
                            {isExpired
                              ? "Closed"
                              : isBooked
                              ? "Unavailable"
                              : `₹${slot.price != null && Number(slot.price) > 0 ? slot.price : getCourtEffectiveHourlyPrice(String(slot.startTime || "0").split(":")[0])}`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div style={{ padding: "14px 12px", borderRadius: "12px", background: "#ffffff", border: "1px dashed rgba(255, 200, 87, 0.35)", textAlign: "center", margin: "8px 0" }}>
                  <div style={{ fontSize: "13px", fontWeight: 600, color: "#18181b", marginBottom: availableVendorDates.length > 0 ? "8px" : "0" }}>
                    No slots scheduled for {selectedDate.dayName}, {selectedDate.dateNum} {selectedDate.monthName}.
                  </div>
                  {availableVendorDates.length > 0 && (
                    <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "center", gap: "6px" }}>
                      <span style={{ fontSize: "12px", color: "#71717a" }}>Available on:</span>
                      {availableVendorDates.map(({ item, idx, iso }) => (
                        <button
                          key={iso}
                          type="button"
                          onClick={() => {
                            handleSelectDate(item);
                            setDateStartIndex(Math.max(0, Math.min(upcomingDates.length - 6, idx)));
                          }}
                          style={{
                            padding: "4px 10px",
                            borderRadius: "999px",
                            border: "1px solid #ffc857",
                            background: "#fff",
                            color: "#b45309",
                            fontSize: "12px",
                            fontWeight: 600,
                            cursor: "pointer",
                          }}
                        >
                          {item.dayName}, {item.dateNum} {item.monthName}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )
            ) : (
              <>
            {/* 2. Period Filter Tabs: Twilight | Morning | Noon | Evening */}
            <div className="play-period-tabs">
              {SLOT_PERIODS.map((period) => {
                const isActive = activeSlotPeriod === period.id;
                return (
                  <button
                    key={period.id}
                    type="button"
                    className={`play-period-tab ${isActive ? "active" : ""}`}
                    onClick={() => setActiveSlotPeriod(period.id)}
                  >
                    {period.icon ? `${period.icon} ${period.label}` : period.label}
                  </button>
                );
              })}
            </div>

            {/* 3. Slot Timeline Area with Left/Right Period Nav Arrows */}
            <div className="play-timeline-wrapper">
              <button
                type="button"
                className="play-timeline-nav-arrow prev"
                onClick={handlePrevPeriod}
                aria-label="Previous slot period"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="16" height="16">
                  <polyline points="15 18 9 12 15 6" />
                </svg>
              </button>

              <div className="play-timeline-rows">
                {/* Row 1 */}
                <div className="play-timeline-row">
                  <div className="play-time-markers-row">
                    {currentTimeline.row1.markers.map((marker, mIdx) => (
                      <React.Fragment key={marker}>
                        <span className="play-time-marker-label">{marker}</span>
                        {mIdx < currentTimeline.row1.markers.length - 1 && (
                          <span className="play-time-marker-dot">•</span>
                        )}
                      </React.Fragment>
                    ))}
                  </div>

                  <div className="play-slots-grid">
                    {groupSlotsForDisplay(getAvailabilityAwareTimelineSlots(currentTimeline.row1.slots)).map((group, gIdx) => {
                      if (group.slots.every((slot) =>
                        isSlotStartPast(slot.startHour, selectedDateISO, currentTimeMs)
                      )) return null;
                      if (group.isBooked) {
                        return (
                          <div
                            key={`booked-r1-${gIdx}`}
                            className="play-slot-booked-bar"
                            style={{ gridColumn: `${group.startIndex + 1} / span ${group.span}` }}
                            title="Unavailable"
                            aria-label="Unavailable"
                          >
                            <span>Unavailable</span>
                          </div>
                        );
                      }
                      const slot = group.slots[0];
                      const isSelected = selectedStartHour === slot.startHour;
                      return (
                        <button
                          key={slot.id}
                          type="button"
                          className={`play-slot-pill ${isSelected ? "selected" : ""}`}
                          style={{ gridColumn: `${group.startIndex + 1} / span 1` }}
                          onClick={() => handleToggleSlot(slot)}
                          title={`${slot.label} • Click to select`}
                          aria-pressed={isSelected}
                        >
                          <span className="slot-pill-divider" />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Row 2 */}
                <div className="play-timeline-row">
                  <div className="play-time-markers-row">
                    {currentTimeline.row2.markers.map((marker, mIdx) => (
                      <React.Fragment key={marker}>
                        <span className="play-time-marker-label">{marker}</span>
                        {mIdx < currentTimeline.row2.markers.length - 1 && (
                          <span className="play-time-marker-dot">•</span>
                        )}
                      </React.Fragment>
                    ))}
                  </div>

                  <div className="play-slots-grid">
                    {groupSlotsForDisplay(getAvailabilityAwareTimelineSlots(currentTimeline.row2.slots)).map((group, gIdx) => {
                      if (group.slots.every((slot) =>
                        isSlotStartPast(slot.startHour, selectedDateISO, currentTimeMs)
                      )) return null;
                      if (group.isBooked) {
                        return (
                          <div
                            key={`booked-r2-${gIdx}`}
                            className="play-slot-booked-bar"
                            style={{ gridColumn: `${group.startIndex + 1} / span ${group.span}` }}
                            title="Unavailable"
                            aria-label="Unavailable"
                          >
                            <span>Unavailable</span>
                          </div>
                        );
                      }
                      const slot = group.slots[0];
                      const isSelected = selectedStartHour === slot.startHour;
                      return (
                        <button
                          key={slot.id}
                          type="button"
                          className={`play-slot-pill ${isSelected ? "selected" : ""}`}
                          style={{ gridColumn: `${group.startIndex + 1} / span 1` }}
                          onClick={() => handleToggleSlot(slot)}
                          title={`${slot.label} • Click to select`}
                          aria-pressed={isSelected}
                        >
                          <span className="slot-pill-divider" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <button
                type="button"
                className="play-timeline-nav-arrow next"
                onClick={handleNextPeriod}
                aria-label="Next slot period"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="16" height="16">
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </button>
            </div>
              </>
            )}

            {/* 4. Slot Summary & Manual Selection Notice */}
            <div className="play-ui-slot-footer">
              <div className="play-ui-selection-status">
                {selectedSlot ? (
                  <>
                    <span className="play-selection-dot active" />
                    <span className="play-selection-text">
                      Selected Slot: <strong>{selectedSlot}</strong> • {selectedDate.dayName}, {selectedDate.dateNum} {selectedDate.monthName}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="play-selection-dot prompt" />
                    <span className="play-selection-text prompt">
                      No slot selected • Please select an available slot above
                    </span>
                  </>
                )}
              </div>

              <button
                type="button"
                className={`play-ui-confirm-btn ${!selectedSlot || selectedSlotIsPast ? "disabled" : ""}`}
                disabled={!selectedSlot || selectedSlotIsPast}
                onClick={handleProceedBooking}
              >
                {selectedSlot && !selectedSlotIsPast ? (
                  <>Book Slot for {selectedDate.dayName}, {selectedDate.dateNum} {selectedDate.monthName} (₹{totalPrice.toLocaleString("en-IN")}) →</>
                ) : (
                  <>Select a Time Slot to Book</>
                )}
              </button>

              <div className="play-ui-perks-row">
                <span>✓ Instant Confirmation</span>
                <span>✓ Free Equipment</span>
                <span>✓ 100% Verified Arena</span>
              </div>
            </div>
          </div>
        </div>
      </div>

            {/* Venue Dark Info Card (Spanning 100% full width below the top 2-column balanced section) */}
      <div className="venue-fullwidth-info-container">
          {/* Dark Venue Info Card (Matching Image 1 with Image 2 About section below) */}
          <div className="venue-dark-info-card venue-fullwidth-info-card">
            {/* 1. Address Section */}
            <div className="venue-dark-section">
              <h2 className="venue-dark-heading">Address</h2>
              <p className="venue-dark-address-text">
                {venue.address || `${venue.landmark ? `${venue.landmark}, ` : ""}${venue.location || "Central"}, ${venue.city || "Chennai"}`}
              </p>
              <div className="venue-dark-address-actions">
                <a
                  className="venue-dark-btn-directions"
                  href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
                    venue.address || `${venue.title || ""}, ${venue.location || ""}, ${venue.city || "Chennai"}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Get Directions
                </a>
                <a
                  className="venue-dark-btn-phone"
                  href={`tel:${venue.phone || "+919876543210"}`}
                  title="Call Venue"
                  aria-label="Call Venue"
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <path d="M6.62 10.79a15.053 15.053 0 006.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z" />
                  </svg>
                </a>
              </div>
            </div>

            {/* 2. Venue info Section */}
            <div className="venue-dark-section">
              <h2 className="venue-dark-heading">Venue info</h2>
              <div className="venue-dark-subpill-row">
                <span className="venue-dark-subpill">
                  <span className="venue-dark-subpill-bold">Pitch</span>
                  <span className="venue-dark-subpill-dot">•</span>
                  <span>{venue.courts || "1 Nets"}</span>
                </span>
              </div>

              <div className="venue-dark-features-grid">
                {/* Equipment Provided */}
                <div className="venue-dark-feature-item">
                  <div className="venue-dark-feature-icon equipment-icon">
                    <svg width="28" height="28" viewBox="0 0 36 36" fill="none">
                      {/* Crossed cricket bats & ball */}
                      <rect x="7" y="5" width="4.5" height="18" rx="2" transform="rotate(-30 7 5)" fill="#ca8a04" stroke="#854d0e" strokeWidth="1" />
                      <rect x="25" y="3" width="4.5" height="18" rx="2" transform="rotate(30 25 3)" fill="#eab308" stroke="#854d0e" strokeWidth="1" />
                      <line x1="8" y1="21" x2="5" y2="28" stroke="#fef08a" strokeWidth="3" strokeLinecap="round" />
                      <line x1="28" y1="21" x2="31" y2="28" stroke="#fef08a" strokeWidth="3" strokeLinecap="round" />
                      <circle cx="18" cy="18" r="5" fill="#dc2626" stroke="#991b1b" strokeWidth="1" />
                      <path d="M15 17 Q18 19 21 17" stroke="#ffffff" strokeWidth="0.8" fill="none" strokeDasharray="1,1" />
                    </svg>
                  </div>
                  <span className="venue-dark-feature-text">Equipment Provided</span>
                </div>

                {/* Artificial Turf */}
                <div className="venue-dark-feature-item">
                  <div className="venue-dark-feature-icon turf-icon">
                    <svg width="28" height="28" viewBox="0 0 36 36" fill="none">
                      <rect x="4" y="4" width="28" height="28" rx="4" fill="#b45309" />
                      <rect x="4" y="9" width="28" height="5" fill="#ffc857" />
                      <rect x="4" y="19" width="28" height="5" fill="#ffc857" />
                      <rect x="4" y="29" width="28" height="3" fill="#ffc857" />
                      <rect x="8" y="7" width="20" height="22" rx="2" stroke="#ffffff" strokeWidth="1.2" strokeOpacity="0.85" fill="none" />
                      <line x1="8" y1="18" x2="28" y2="18" stroke="#ffffff" strokeWidth="1.2" strokeOpacity="0.85" />
                      <circle cx="18" cy="18" r="3.5" stroke="#ffffff" strokeWidth="1.2" strokeOpacity="0.85" fill="none" />
                    </svg>
                  </div>
                  <span className="venue-dark-feature-text">Artificial Turf</span>
                </div>
              </div>
            </div>

            {/* 3. Amenities Section */}
            <div className="venue-dark-section">
              <h2 className="venue-dark-heading">Amenities</h2>
              {Array.isArray(venue.amenitiesList) && venue.amenitiesList.length > 0 ? (
                <div className="venue-dark-amenities-grid">
                  {venue.amenitiesList.map((amenity) => (
                    <div key={amenity} className="venue-dark-amenity-item">
                      <div className="venue-dark-amenity-icon blue-icon">
                        <span>✓</span>
                      </div>
                      <span className="venue-dark-amenity-label">{amenity}</span>
                    </div>
                  ))}
                </div>
              ) : (
              <div className="venue-dark-amenities-grid">
                {/* UPI Accepted */}
                <div className="venue-dark-amenity-item">
                  <div className="venue-dark-amenity-icon upi-badge">
                    <span>UPI</span>
                  </div>
                  <span className="venue-dark-amenity-label">UPI Accepted</span>
                </div>

                {/* Toilets */}
                <div className="venue-dark-amenity-item">
                  <div className="venue-dark-amenity-icon blue-icon">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#b45309" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M7 3h10v6a5 5 0 01-5 5H12a5 5 0 01-5-5V3z" />
                      <path d="M10 14v4a2 2 0 002 2h0a2 2 0 002-2v-4" />
                      <path d="M8 20h8" />
                    </svg>
                  </div>
                  <span className="venue-dark-amenity-label">Toilets</span>
                </div>

                {/* Changing Rooms */}
                <div className="venue-dark-amenity-item">
                  <div className="venue-dark-amenity-icon blue-icon">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#b45309" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 4a2 2 0 012 2c0 1.2-.8 2-2 2.5L2.5 15.5A2 2 0 004 19h16a2 2 0 001.5-3.5L12 8.5" />
                    </svg>
                  </div>
                  <span className="venue-dark-amenity-label">Changing Rooms</span>
                </div>

                {/* Free Parking */}
                <div className="venue-dark-amenity-item">
                  <div className="venue-dark-amenity-icon blue-icon">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#b45309" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 17h14v-5l-2-4H7l-2 4v5z" />
                      <circle cx="7.5" cy="17.5" r="1.5" fill="#b45309" />
                      <circle cx="16.5" cy="17.5" r="1.5" fill="#b45309" />
                    </svg>
                  </div>
                  <span className="venue-dark-amenity-label">Free Parking</span>
                </div>

                {/* Showers */}
                <div className="venue-dark-amenity-item">
                  <div className="venue-dark-amenity-icon blue-icon">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#b45309" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M4 4h7a4 4 0 014 4v2" />
                      <path d="M11 10h8l-1 3H12l-1-3z" />
                      <line x1="13" y1="17" x2="13" y2="17.01" />
                      <line x1="15" y1="16" x2="15" y2="16.01" />
                      <line x1="17" y1="17" x2="17" y2="17.01" />
                    </svg>
                  </div>
                  <span className="venue-dark-amenity-label">Showers</span>
                </div>
              </div>
              )}
            </div>

            {/* 3.5 Safety Section */}
            {Array.isArray(venue.safetyList) && venue.safetyList.length > 0 && (
              <div className="venue-dark-section">
                <h2 className="venue-dark-heading">Safety</h2>
                <div className="venue-dark-amenities-grid">
                  {venue.safetyList.map((item) => (
                    <div key={item} className="venue-dark-amenity-item">
                      <div className="venue-dark-amenity-icon blue-icon">
                        <span>✓</span>
                      </div>
                      <span className="venue-dark-amenity-label">{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 4. About Section (Image 2) */}
            <div className="venue-dark-section venue-dark-about-section" id="venue-about-section">
              <h2 className="venue-dark-heading">About</h2>
              <p className="venue-dark-about-text">
                {venue.description
                  ? venue.description
                  : aboutExpanded
                  ? "Welcome to our sports facility, a space designed to bring players together and create an enjoyable, high-quality sporting experience. We provide a well-maintained environment suitable for casual play and friendly matches. Whether you're visiting to stay active, improve your skills, or simply have a good time with friends, our facility is designed to meet your sporting needs. Clean spaces, top-notch equipment, and a welcoming community await you every time you play."
                  : "Welcome to our sports facility, a space designed to bring players together and create an enjoyable, high-quality sporting experience. We provide a well-maintained environment suitable for casual play and friendly matches. Whether you're visiting to stay active, improve your skills, or simply have a good time with friends, our facility is..."}
              </p>
              {!venue.description && (
                <button
                  type="button"
                  className="venue-dark-read-more-btn"
                  onClick={() => setAboutExpanded((prev) => !prev)}
                >
                  {aboutExpanded ? "Read less ˄" : "Read more ˅"}
                </button>
              )}
            </div>

            {/* 5. MORE Section (Image 1: Added down below About section) */}
            <div className="venue-dark-section venue-dark-more-section" id="venue-more-section">
              <h3 className="venue-more-heading">MORE</h3>
              <div className="venue-more-card">
                {/* 1. Cancellation policy */}
                <div className="venue-more-item-wrapper">
                  <div
                    className={`venue-more-item-row ${expandedPolicy === "cancellation" ? "active" : ""}`}
                    onClick={() =>
                      setExpandedPolicy((prev) => (prev === "cancellation" ? null : "cancellation"))
                    }
                    role="button"
                    tabIndex={0}
                    aria-expanded={expandedPolicy === "cancellation"}
                  >
                    <div className="venue-more-item-icon">
                      {/* Rupee icon inside circle outline */}
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="9" />
                        <path d="M8.5 7.5h7" />
                        <path d="M8.5 10.5h6" />
                        <path d="M8.5 10.5c1.8 0 3.2.9 3.2 2.2 0 1.4-1.4 2.3-3.2 2.3" />
                        <path d="M12 15l-3.5 4" />
                      </svg>
                    </div>

                    <div className="venue-more-item-content">
                      <span className="venue-more-item-title">Cancellation policy</span>
                      {venue.policies?.cancellationPolicy && (
                        <span className="venue-more-item-subtitle">
                          {venue.policies.cancellationPolicy}
                        </span>
                      )}
                    </div>

                    <div className={`venue-more-item-chevron ${expandedPolicy === "cancellation" ? "rotated" : ""}`}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="9 18 15 12 9 6" />
                      </svg>
                    </div>
                  </div>

                  {expandedPolicy === "cancellation" && (
                    <div className="venue-more-expanded-body">
                      {venue.policies?.cancellationPolicy ? (
                        <p className="venue-policy-note">{venue.policies.cancellationPolicy}</p>
                      ) : (
                        <>
                          <div className="venue-policy-timeline">
                            <div className="venue-policy-rule">
                              <span className="policy-badge green">100% Refund</span>
                              <span className="policy-desc">Cancelled up to 4 hours before the slot start time.</span>
                            </div>
                            <div className="venue-policy-rule">
                              <span className="policy-badge yellow">50% Refund</span>
                              <span className="policy-desc">Cancelled between 2 to 4 hours before the slot start time.</span>
                            </div>
                            <div className="venue-policy-rule">
                              <span className="policy-badge red">No Refund</span>
                              <span className="policy-desc">Cancelled less than 2 hours before the slot start time.</span>
                            </div>
                          </div>
                          <p className="venue-policy-note">
                            Refunds are processed back to your original payment method in 3–5 working days or instantly to CitySpace wallet.
                          </p>
                        </>
                      )}
                      <button
                        type="button"
                        className="venue-policy-view-details-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActivePolicyModal("cancellation");
                        }}
                      >
                        View Full Cancellation Terms ↗
                      </button>
                    </div>
                  )}
                </div>

                {/* 2. Reschedule policy */}
                <div className="venue-more-item-wrapper">
                  <div
                    className={`venue-more-item-row ${expandedPolicy === "reschedule" ? "active" : ""}`}
                    onClick={() =>
                      setExpandedPolicy((prev) => (prev === "reschedule" ? null : "reschedule"))
                    }
                    role="button"
                    tabIndex={0}
                    aria-expanded={expandedPolicy === "reschedule"}
                  >
                    <div className="venue-more-item-icon">
                      {/* Calendar outline icon */}
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="3" y="4" width="18" height="18" rx="3" ry="3" />
                        <line x1="16" y1="2" x2="16" y2="6" />
                        <line x1="8" y1="2" x2="8" y2="6" />
                        <line x1="3" y1="10" x2="21" y2="10" />
                        <circle cx="8" cy="15" r="1" fill="currentColor" />
                        <circle cx="12" cy="15" r="1" fill="currentColor" />
                        <circle cx="16" cy="15" r="1" fill="currentColor" />
                      </svg>
                    </div>

                    <div className="venue-more-item-content">
                      <span className="venue-more-item-title">Reschedule policy</span>
                      {venue.policies?.reschedulePolicy && (
                        <span className="venue-more-item-subtitle">
                          {venue.policies.reschedulePolicy}
                        </span>
                      )}
                    </div>

                    <div className={`venue-more-item-chevron ${expandedPolicy === "reschedule" ? "rotated" : ""}`}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="9 18 15 12 9 6" />
                      </svg>
                    </div>
                  </div>

                  {expandedPolicy === "reschedule" && (
                    <div className="venue-more-expanded-body">
                      {venue.policies?.reschedulePolicy ? (
                        <p className="venue-policy-note">{venue.policies.reschedulePolicy}</p>
                      ) : (
                        <>
                          <div className="venue-policy-timeline">
                            <div className="venue-policy-rule">
                              <span className="policy-badge blue">Free Reschedule</span>
                              <span className="policy-desc">Allowed up to 2 hours before the booked slot time.</span>
                            </div>
                            <div className="venue-policy-rule">
                              <span className="policy-badge purple">1 Time Modification</span>
                              <span className="policy-desc">Can be rescheduled once per booking with no penalty fees.</span>
                            </div>
                            <div className="venue-policy-rule">
                              <span className="policy-badge cyan">Any Available Date</span>
                              <span className="policy-desc">Pick any open slot within the next 30 calendar days.</span>
                            </div>
                          </div>
                          <p className="venue-policy-note">
                            Price adjustment: If new slot has higher pricing, pay the difference; if lower, difference is credited.
                          </p>
                        </>
                      )}
                      <button
                        type="button"
                        className="venue-policy-view-details-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActivePolicyModal("reschedule");
                        }}
                      >
                        View Full Reschedule Terms ↗
                      </button>
                    </div>
                  )}
                </div>

                {/* 3. Frequently asked questions */}
                <div className="venue-more-item-wrapper">
                  <div
                    className={`venue-more-item-row ${expandedPolicy === "faq" ? "active" : ""}`}
                    onClick={() =>
                      setExpandedPolicy((prev) => (prev === "faq" ? null : "faq"))
                    }
                    role="button"
                    tabIndex={0}
                    aria-expanded={expandedPolicy === "faq"}
                  >
                    <div className="venue-more-item-icon">
                      {/* Question mark circle icon */}
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="9" />
                        <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
                        <line x1="12" y1="17" x2="12.01" y2="17" strokeWidth="2.5" />
                      </svg>
                    </div>

                    <div className="venue-more-item-content">
                      <span className="venue-more-item-title">Frequently asked questions</span>
                      {Array.isArray(venue.policies?.faqs) && venue.policies.faqs.length > 0 && (
                        <span className="venue-more-item-subtitle">
                          {venue.policies.faqs[0].question}
                          {venue.policies.faqs.length > 1 ? ` (+${venue.policies.faqs.length - 1} more)` : ""}
                        </span>
                      )}
                    </div>

                    <div className={`venue-more-item-chevron ${expandedPolicy === "faq" ? "rotated" : ""}`}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="9 18 15 12 9 6" />
                      </svg>
                    </div>
                  </div>

                  {expandedPolicy === "faq" && (
                    <div className="venue-more-expanded-body">
                      <div className="venue-faqs-list">
                        {Array.isArray(venue.policies?.faqs) && venue.policies.faqs.length > 0 ? (
                          venue.policies.faqs.map((faq, idx) => (
                            <div key={idx} className="venue-faq-item">
                              <h4 className="venue-faq-q">Q: {faq.question}</h4>
                              {faq.answer && <p className="venue-faq-a">{faq.answer}</p>}
                            </div>
                          ))
                        ) : (
                          <>
                            <div className="venue-faq-item">
                              <h4 className="venue-faq-q">Q: What sports equipment is available at the venue?</h4>
                              <p className="venue-faq-a">Bats, balls, and basic equipment are provided free of charge. You may also bring your personal gear.</p>
                            </div>
                            <div className="venue-faq-item">
                              <h4 className="venue-faq-q">Q: What footwear is allowed on the turf?</h4>
                              <p className="venue-faq-a">Rubber turf studs or standard running sneakers are permitted. Metal studs and formal shoes are prohibited.</p>
                            </div>
                            <div className="venue-faq-item">
                              <h4 className="venue-faq-q">Q: Is parking and drinking water available?</h4>
                              <p className="venue-faq-a">Yes, free parking for 2-wheelers and 4-wheelers as well as filtered drinking water are available.</p>
                            </div>
                            <div className="venue-faq-item">
                              <h4 className="venue-faq-q">Q: What happens if it rains during outdoor play?</h4>
                              <p className="venue-faq-a">If heavy rain renders the arena unplayable, you get an automatic free reschedule or 100% refund.</p>
                            </div>
                            <div className="venue-faq-item">
                              <h4 className="venue-faq-q">Q: Can we extend our slot duration?</h4>
                              <p className="venue-faq-a">Yes, subject to subsequent slot availability, you can extend your slot directly with venue staff or in-app.</p>
                            </div>
                          </>
                        )}
                      </div>
                      <button
                        type="button"
                        className="venue-policy-view-details-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActivePolicyModal("faq");
                        }}
                      >
                        Open All FAQs Modal ↗
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
      </div>

{/* 6. Customer Ratings & Reviews (Spanning Full Width Across Left and Right) */}
      <div className="venue-fullwidth-reviews-container" id="venue-reviews-section">
        <ReviewsSection
          targetId={venue?.id || id}
          targetName={venue?.title || venue?.name || "Play Venue"}
          categoryName="Play"
          onRatingUpdate={(newAvg, cnt) => {
            setVenue((prev) => {
              if (!prev || (prev.rating === newAvg && prev.reviews === cnt)) return prev;
              return { ...prev, rating: newAvg, reviews: cnt };
            });
          }}
        />
      </div>

      {/* Dedicated Full Reviews Page / Modal */}
      {isReviewsModalOpen &&
        createPortal(
          <div
            className="venue-reviews-modal-overlay"
            onClick={() => setIsReviewsModalOpen(false)}
          >
          <div
            className="venue-reviews-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="venue-reviews-modal-header">
              <div>
                <h2 className="venue-reviews-modal-title">
                  All Reviews &amp; Ratings
                </h2>
                <div className="venue-reviews-modal-subtitle">
                  {venue.title} · <span className="modal-rating-score">{avgRating} ★</span> ({totalReviewsCount} reviews)
                </div>
              </div>
              <button
                type="button"
                className="venue-reviews-modal-close-btn"
                onClick={() => setIsReviewsModalOpen(false)}
                aria-label="Close reviews modal"
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div className="venue-reviews-modal-body">
              {/* Filter Pills */}
              <div className="venue-reviews-filter-pills">
                <button
                  type="button"
                  className={`review-filter-pill ${filterRating === "all" ? "active" : ""}`}
                  onClick={() => setFilterRating("all")}
                >
                  All ({totalReviewsCount})
                </button>
                <button
                  type="button"
                  className={`review-filter-pill ${filterRating === "5" ? "active" : ""}`}
                  onClick={() => setFilterRating("5")}
                >
                  5 ★ ({excellentCount})
                </button>
                <button
                  type="button"
                  className={`review-filter-pill ${filterRating === "4" ? "active" : ""}`}
                  onClick={() => setFilterRating("4")}
                >
                  4 ★ ({veryGoodCount})
                </button>
                <button
                  type="button"
                  className={`review-filter-pill ${filterRating === "3" ? "active" : ""}`}
                  onClick={() => setFilterRating("3")}
                >
                  3 ★ ({averageCount})
                </button>
                <button
                  type="button"
                  className={`review-filter-pill ${filterRating === "2" ? "active" : ""}`}
                  onClick={() => setFilterRating("2")}
                >
                  2 ★ ({poorCount})
                </button>
                <button
                  type="button"
                  className={`review-filter-pill ${filterRating === "1" ? "active" : ""}`}
                  onClick={() => setFilterRating("1")}
                >
                  1 ★ ({terribleCount})
                </button>
              </div>

              {/* Filtered Reviews List */}
              <div className="venue-modal-reviews-list">
                {filteredReviews.length === 0 ? (
                  <div className="venue-no-reviews-msg">
                    No {filterRating} ★ reviews found. Be the first to leave one!
                  </div>
                ) : (
                  filteredReviews.map((rev) => {
                    const badgeColor =
                      rev.rating >= 4 ? "green" : rev.rating === 3 ? "blue" : "red";

                    return (
                      <div key={rev.id} className="venue-user-review-card in-modal">
                        <div className="venue-review-avatar">
                          <svg viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                          </svg>
                        </div>
                        <div className="venue-review-body">
                          <div className="venue-review-header-line">
                            <span className="venue-review-author">{rev.name}</span>
                            <span className="venue-review-dot">·</span>
                            <span className={`venue-badge-pill ${badgeColor}`}>
                              {rev.rating} ★
                            </span>
                          </div>
                          <div className="venue-review-date-str">{rev.date}</div>
                          {rev.comment && (
                            <p className="venue-review-comment">{rev.comment}</p>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Policy Details Modal Dialog */}
      {activePolicyModal &&
        createPortal(
          <div
            className="venue-reviews-modal-overlay"
            onClick={() => setActivePolicyModal(null)}
          >
          <div
            className="venue-reviews-modal-card venue-policy-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="venue-reviews-modal-header">
              <div>
                <h2 className="venue-reviews-modal-title">
                  {activePolicyModal === "cancellation"
                    ? "Cancellation Policy"
                    : activePolicyModal === "reschedule"
                    ? "Reschedule Policy"
                    : "Frequently Asked Questions"}
                </h2>
                <div className="venue-reviews-modal-subtitle">
                  {venue.title} · Official Arena Policies
                </div>
              </div>
              <button
                type="button"
                className="venue-reviews-modal-close-btn"
                onClick={() => setActivePolicyModal(null)}
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            {/* Policy Modal Tabs */}
            <div className="venue-policy-modal-tabs">
              <button
                type="button"
                className={`policy-tab-btn ${activePolicyModal === "cancellation" ? "active" : ""}`}
                onClick={() => setActivePolicyModal("cancellation")}
              >
                ₹ Cancellation
              </button>
              <button
                type="button"
                className={`policy-tab-btn ${activePolicyModal === "reschedule" ? "active" : ""}`}
                onClick={() => setActivePolicyModal("reschedule")}
              >
                📅 Reschedule
              </button>
              <button
                type="button"
                className={`policy-tab-btn ${activePolicyModal === "faq" ? "active" : ""}`}
                onClick={() => setActivePolicyModal("faq")}
              >
                ❔ FAQs
              </button>
            </div>

            {/* Modal Body */}
            <div className="venue-policy-modal-body">
              {activePolicyModal === "cancellation" && (
                <div className="policy-modal-panel">
                  <h3 className="policy-modal-panel-title">Cancellation &amp; Refund Rules</h3>
                  {venue.policies?.cancellationPolicy ? (
                    <div className="policy-extra-info">
                      <p style={{ whiteSpace: "pre-line" }}>{venue.policies.cancellationPolicy}</p>
                    </div>
                  ) : (
                    <>
                      <div className="policy-cards-stack">
                        <div className="policy-rule-card green-border">
                          <div className="policy-rule-badge green-badge">100% Refund</div>
                          <div className="policy-rule-content">
                            <strong>Before 4 Hours of Slot Start:</strong>
                            <p>Cancel at least 4 hours before your booking time to receive a full 100% refund without any cancellation fee.</p>
                          </div>
                        </div>

                        <div className="policy-rule-card yellow-border">
                          <div className="policy-rule-badge yellow-badge">50% Refund</div>
                          <div className="policy-rule-content">
                            <strong>Between 2 to 4 Hours of Slot:</strong>
                            <p>A 50% refund will be issued if cancelled between 2 and 4 hours before the booked start time.</p>
                          </div>
                        </div>

                        <div className="policy-rule-card red-border">
                          <div className="policy-rule-badge red-badge">Non-Refundable</div>
                          <div className="policy-rule-content">
                            <strong>Within 2 Hours of Slot:</strong>
                            <p>No refund is permitted for cancellations requested less than 2 hours prior to the slot or in case of a no-show.</p>
                          </div>
                        </div>
                      </div>

                      <div className="policy-extra-info">
                        <h4>Refund Crediting:</h4>
                        <p>• <strong>Wallet Refund:</strong> Instant credit to your CitySpace Wallet.</p>
                        <p>• <strong>Original Mode:</strong> Credited within 3–5 working days to your original UPI / Net Banking / Card.</p>
                        <p>• <strong>Bad Weather Guarantee:</strong> In case of heavy rain or unforeseen facility maintenance, a 100% refund or free slot swap is provided automatically.</p>
                      </div>
                    </>
                  )}
                </div>
              )}

              {activePolicyModal === "reschedule" && (
                <div className="policy-modal-panel">
                  <h3 className="policy-modal-panel-title">Rescheduling Guidelines</h3>
                  {venue.policies?.reschedulePolicy ? (
                    <div className="policy-extra-info">
                      <p style={{ whiteSpace: "pre-line" }}>{venue.policies.reschedulePolicy}</p>
                    </div>
                  ) : (
                    <>
                      <div className="policy-cards-stack">
                        <div className="policy-rule-card blue-border">
                          <div className="policy-rule-badge blue-badge">Free Reschedule</div>
                          <div className="policy-rule-content">
                            <strong>Up to 2 Hours Before Start:</strong>
                            <p>You can reschedule your booking up to 2 hours before the slot start time directly from your booking summary.</p>
                          </div>
                        </div>

                        <div className="policy-rule-card purple-border">
                          <div className="policy-rule-badge purple-badge">1 Reschedule Allowed</div>
                          <div className="policy-rule-content">
                            <strong>Single Change Limit:</strong>
                            <p>Each reservation can be rescheduled one time at zero convenience fee.</p>
                          </div>
                        </div>

                        <div className="policy-rule-card cyan-border">
                          <div className="policy-rule-badge cyan-badge">30-Day Window</div>
                          <div className="policy-rule-content">
                            <strong>Pick Any Open Date / Time:</strong>
                            <p>Choose any alternative open slot available within the next 30 calendar days at this venue.</p>
                          </div>
                        </div>
                      </div>

                      <div className="policy-extra-info">
                        <h4>Slot Price Differences:</h4>
                        <p>• If the new slot has a <strong>higher tariff</strong> (e.g. prime evening slot or weekend), you only pay the incremental price difference.</p>
                        <p>• If the new slot is <strong>lower priced</strong>, the remaining balance will be credited to your CitySpace wallet.</p>
                      </div>
                    </>
                  )}
                </div>
              )}

              {activePolicyModal === "faq" && (
                <div className="policy-modal-panel">
                  <h3 className="policy-modal-panel-title">Frequently Asked Questions</h3>
                  <div className="policy-faq-accordion">
                    {Array.isArray(venue.policies?.faqs) && venue.policies.faqs.length > 0 ? (
                      venue.policies.faqs.map((faq, idx) => (
                        <div key={idx} className="policy-faq-entry">
                          <h4>Q: {faq.question}</h4>
                          {faq.answer && <p>{faq.answer}</p>}
                        </div>
                      ))
                    ) : (
                      <>
                        <div className="policy-faq-entry">
                          <h4>🏏 What sports equipment is available at the venue?</h4>
                          <p>Cricket bats, tennis balls, badminton racquets, shuttlecocks, and footballs are provided complimentary by the venue. You are welcome to carry your personal match gear.</p>
                        </div>
                        <div className="policy-faq-entry">
                          <h4>👟 What footwear is allowed on the turf / court?</h4>
                          <p>Turf shoes with rubber studs or flat-sole trainers are mandatory. Metal studs and formal footwear are strictly forbidden to ensure player safety and court upkeep.</p>
                        </div>
                        <div className="policy-faq-entry">
                          <h4>🚗 Is vehicle parking and drinking water available?</h4>
                          <p>Yes, complimentary two-wheeler and four-wheeler parking spaces are available on premises. Filtered drinking water is provided free of charge.</p>
                        </div>
                        <div className="policy-faq-entry">
                          <h4>🌧️ What happens if it rains during outdoor play?</h4>
                          <p>If outdoor ground conditions are rendered unplayable due to rain, you can immediately reschedule your slot for another day or opt for a full refund.</p>
                        </div>
                        <div className="policy-faq-entry">
                          <h4>⏰ Can we extend our play session?</h4>
                          <p>Yes, if the immediately subsequent slot is unreserved, you can easily extend your slot duration directly via the app or with the ground manager.</p>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="venue-policy-modal-footer">
              <button
                type="button"
                className="venue-policy-modal-close-btn-bottom"
                onClick={() => setActivePolicyModal(null)}
              >
                Close Policies
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Floating Bottom Action Bar matching Image 1 */}
      <div className="venue-mobile-bottom-bar">
        <div className="venue-mobile-bottom-info">
          <span className="venue-mobile-sport-title">
            {venue.sportName || "Box Cricket"}
          </span>
          <span className="venue-mobile-sport-sub">
            {venue.price || "₹800 / hr"}
          </span>
        </div>
        <button
          type="button"
          className="venue-mobile-book-slots-btn"
          onClick={() => {
            const el = document.querySelector(".venue-booking-slot-card");
            if (el) {
              el.scrollIntoView({ behavior: "smooth" });
            } else {
              handleProceedBooking();
            }
          }}
        >
          Book slots
        </button>
      </div>

      {/* Fullscreen Image Lightbox Modal */}
      {isFullscreenModalOpen &&
        createPortal(
          <div
            className="venue-fullscreen-lightbox"
            onClick={() => setIsFullscreenModalOpen(false)}
          >
          <div
            className="venue-fullscreen-content"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="venue-fullscreen-close-btn"
              onClick={() => setIsFullscreenModalOpen(false)}
              aria-label="Close fullscreen view"
            >
              ✕
            </button>

            <div className="venue-fullscreen-img-wrap" style={{ position: "relative" }}>
              <img
                src={singleImage}
                alt={`${venue.title} fullscreen view`}
                className="venue-fullscreen-img"
              />
              {Array.isArray(venue.images) && venue.images.length > 1 && (
                <>
                  <button
                    type="button"
                    className="venue-gallery-nav-btn prev"
                    onClick={() => setActivePhotoIdx((prev) => (prev - 1 + venue.images.length) % venue.images.length)}
                    aria-label="Previous fullscreen photo"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="18" height="18">
                      <polyline points="15 18 9 12 15 6" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    className="venue-gallery-nav-btn next"
                    onClick={() => setActivePhotoIdx((prev) => (prev + 1) % venue.images.length)}
                    aria-label="Next fullscreen photo"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="18" height="18">
                      <polyline points="9 18 15 12 9 6" />
                    </svg>
                  </button>
                </>
              )}
            </div>

            <div className="venue-fullscreen-footer">
              <span className="venue-fullscreen-counter">
                {venue.title}{Array.isArray(venue.images) && venue.images.length > 1 ? ` • ${activePhotoIdx + 1} / ${venue.images.length}` : ""}
              </span>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  </div>
);
}
