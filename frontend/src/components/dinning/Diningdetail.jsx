import { useEffect, useState, useMemo, useRef } from 'react';
import { Link, useLocation, useParams, useNavigate } from 'react-router-dom';
import { createPortal } from 'react-dom';
import Calendar from 'react-calendar';
import 'react-calendar/dist/Calendar.css';
import { CalendarDays } from 'lucide-react';
import Footer from '../home/Footer';
import {
  formatSlotTimeLabel,
  parseTimeToMinutes,
  isDiningOpen,
  getDiningOpeningTimeLabel,
  generateDiningTimeSlots,
} from './diningHours';
import ReviewsSection from '../common/ReviewsSection';
import {
  fetchDiningDetails,
  fetchDiningHours,
  formatTodayDiningHours,
  fetchDiningAvailability,
  createDiningBooking,
  loadRazorpayCheckout,
  createDiningPaymentOrder,
  verifyDiningPayment,
  cancelDiningBooking,
} from '../../api/diningApi';
import { saveBooking } from '../../utils/bookingStorage';
import { isUserLoggedIn, requireAuthForBooking } from '../../utils/authCheck';
import './Diningdetail.css';

const DINING_BOOKING_FEE = 100;

const DINING_PAYMENT_METHODS = [
  { id: 'razorpay', label: 'Razorpay (UPI, Cards, NetBanking)', icon: 'R' },
];

const extractApiErrorMessage = (error, fallback = 'Unable to process your dining reservation. Please try again.') => {
  const data = error?.response?.data;
  if (typeof data === 'string' && data.trim()) return data.trim();
  if (data && typeof data === 'object') {
    if (data.message) return data.message;
    if (data.error) return data.error;
  }
  return error?.message || fallback;
};

const getToday = () => {
  const today = new Date();
  return new Date(today.getFullYear(), today.getMonth(), today.getDate());
};

const formatBookingDate = (date) => {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
};

const formatIsoDate = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getStoredUserAuth = () => {
  try {
    return JSON.parse(localStorage.getItem('cityspace_user') || 'null');
  } catch {
    return null;
  }
};

const getStoredUserId = (user) => {
  if (!user) return '';
  return (
    user.userId ||
    user.user?.userId ||
    user.id ||
    user.user?.id ||
    (user.authId != null ? String(user.authId) : '')
  );
};

const GUESTS_PER_TABLE = 5;

const SEATING_AREAS = [
  { id: 'ac', zoneName: 'AC Dining', aliases: ['AC Dining', 'AC'], name: 'AC Dining', icon: '❄️', desc: 'Air-Conditioned Comfort' },
  { id: 'non-ac', zoneName: 'Non-AC Dining', aliases: ['Non-AC Dining', 'Non-AC'], name: 'Non-AC Dining', icon: '🌿', desc: 'Standard / Open Dining' },
];

const resolveDiningImageUrl = (src) => {
  const trimmed = String(src || '').trim();
  if (!trimmed) return '';
  if (/^(https?:|data:|blob:)/i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('/uploads/')) return trimmed;
  if (trimmed.startsWith('uploads/')) return `/${trimmed}`;
  const clean = trimmed.replace(/^\/+/, '');
  if (/^(dining|stores|events|play|activities)\//i.test(clean)) {
    return `/uploads/${clean}`;
  }
  return trimmed;
};

const normalizeImages = (images) => {
  if (Array.isArray(images)) return images.map(resolveDiningImageUrl).filter(Boolean);
  if (typeof images === 'string') return images.split(/\s+/).map(resolveDiningImageUrl).filter(Boolean);
  return [];
};

const normalizeImageCandidates = (...candidates) =>
  candidates.flatMap((candidate) => normalizeImages(candidate));

function Diningdetail({ bookingMode = false }) {
  const params = useParams();
  const cleanId = String(params.slug || params.id || '').replace(/^dining:/i, '');
  const id = cleanId;
  const location = useLocation();
  const navigate = useNavigate();
  const initialDining =
    location.state?.diningData ||
    location.state?.event ||
    location.state?.experience ||
    null;
  const [dining, setDining] = useState(initialDining);
  const [loading, setLoading] = useState(!initialDining && Boolean(id));
  const [loadError, setLoadError] = useState('');
  const [requiresAuth, setRequiresAuth] = useState(false);
  const [guests, setGuests] = useState(() => String(location.state?.guests || '2'));
  const [maxGuestsAllowed, setMaxGuestsAllowed] = useState(null);
  const [date, setDate] = useState(() => {
    const bookingDate = location.state?.bookingDate;
    if (typeof bookingDate !== 'string') return getToday();
    const [year, month, day] = bookingDate.split('-').map(Number);
    const initialDate = new Date(year, month - 1, day);
    return formatIsoDate(initialDate) === bookingDate ? initialDate : getToday();
  });
  const [autoAdvancedToTomorrow, setAutoAdvancedToTomorrow] = useState(false);
  const [currentTime, setCurrentTime] = useState(() => new Date());
  const [selectedSlotId, setSelectedSlotId] = useState('');
  const [availabilitySlots, setAvailabilitySlots] = useState([]);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [availabilityError, setAvailabilityError] = useState('');
  const [activeZoneName, setActiveZoneName] = useState('AC Dining');
  const [zoneAvailabilityMap, setZoneAvailabilityMap] = useState({});
  const [availabilityZones, setAvailabilityZones] = useState([]);
  const [availabilityTables, setAvailabilityTables] = useState([]);
  const [selectedTableId, setSelectedTableId] = useState('');
  const [slotTables, setSlotTables] = useState(null);
  const [availabilityRefreshTick, setAvailabilityRefreshTick] = useState(0);
  const [submittingBooking, setSubmittingBooking] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [showCalendar, setShowCalendar] = useState(false);
  const [booked, setBooked] = useState(false);
  const [, setIsEditing] = useState(false);
  const [seatingArea, setSeatingArea] = useState('ac');
  const [bookingConfirmation, setBookingConfirmation] = useState(null);
  const [selectedOfferId, setSelectedOfferId] = useState(location.state?.selectedOfferId || '');
  const [paymentMethod, setPaymentMethod] = useState('razorpay');
  const [guestName, setGuestName] = useState(() => {
    const auth = getStoredUserAuth();
    return auth?.name || auth?.userName || auth?.user?.name || '';
  });
  const [billingEmail, setBillingEmail] = useState(() => {
    const auth = getStoredUserAuth();
    return auth?.email || auth?.user?.email || '';
  });
  const [contactPhone, setContactPhone] = useState(() => {
    const auth = getStoredUserAuth();
    const rawPhone = auth?.phone || auth?.phoneno || auth?.user?.phone || '';
    return String(rawPhone).replace(/\D/g, '').slice(-10);
  });
  const [paymentTouched, setPaymentTouched] = useState({});
  const [showAllPhotos, setShowAllPhotos] = useState(false);
  const [previewMenuImage, setPreviewMenuImage] = useState(null);
  const [brokenMenuImages, setBrokenMenuImages] = useState([]);
  const [showAdditionalOffers, setShowAdditionalOffers] = useState(false);
  const [diningHours, setDiningHours] = useState(
    Array.isArray(initialDining?.diningHours) ? initialDining.diningHours : []
  );
  const visibleDiningHours = diningHours.filter(
    (hour) => String(hour.day_of_week || hour.dayOfWeek || '').trim().toUpperCase() !== 'SLOT'
  );

  const todayDiningHours = formatTodayDiningHours(diningHours);
  const time = todayDiningHours?.range || dining?.eventTime || dining?.timings || dining?.time || '';
  const isOpen = todayDiningHours ? !todayDiningHours.closed && isDiningOpen(time, currentTime) : isDiningOpen(time, currentTime);
  const openTimeLabel = !isOpen ? getDiningOpeningTimeLabel(time, currentTime) : "";

  useEffect(() => {
    if (!previewMenuImage) return;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setPreviewMenuImage(null);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [previewMenuImage]);

  useEffect(() => {
    if (!showAllPhotos && !previewMenuImage) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [showAllPhotos, previewMenuImage]);

  useEffect(() => {
    const timer = window.setInterval(() => setCurrentTime(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!showCalendar) return;
    const handleOutsideClick = (e) => {
      if (!e.target.closest('.rd-date-picker')) {
        setShowCalendar(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [showCalendar]);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    setBrokenMenuImages([]);
    let active = true;

    const applyDiningData = (data) => {
      const name = data.eventName || data.name || data.title || 'Restaurant';
      const images = normalizeImageCandidates(
        data.eventImages,
        data.images,
        data.eventImage,
        data.image
      );
      const menuImages = normalizeImages(data.menuImages);
      const locationObj = data.location && typeof data.location === 'object' ? data.location : null;
      const resolvedLocation =
        locationObj?.address ||
        data.eventLocation ||
        (typeof data.location === 'string' ? data.location : '') ||
        data.address ||
        '';
      const resolvedLat = data.latitude ?? locationObj?.latitude ?? null;
      const resolvedLon = data.longitude ?? locationObj?.longitude ?? null;
      const resolvedPhone =
        locationObj?.phoneNo ||
        locationObj?.phoneNumber ||
        data.phoneNo ||
        data.phoneNumber ||
        data.contactNumber ||
        data.mobileNumber ||
        data.phone ||
        '';

      setDining((previous) => {
        const prevImages = previous?.eventImages?.length ? previous.eventImages : [];
        const finalImages = images.length > 0 ? images : prevImages;
        return {
          ...(previous || {}),
          ...data,
          id: data.eventId || previous?.id || id,
          eventId: data.eventId || previous?.eventId || id,
          name,
          eventName: name,
          eventLocation: resolvedLocation || previous?.eventLocation || '',
          latitude: resolvedLat,
          longitude: resolvedLon,
          phoneNo: resolvedPhone,
          locationDetails: locationObj,
          eventPrice: data.eventPrice ?? previous?.eventPrice,
          rating: data.rating ?? previous?.rating,
          eventImages: finalImages,
          menuImages,
          eventDescription: data.eventDescription || data.description || previous?.eventDescription || '',
          eventTime: data.eventTime || previous?.eventTime || '',
          offers: Array.isArray(data.offers) ? data.offers : [],
          seatingAreas: Array.isArray(data.seatingAreas) ? data.seatingAreas : [],
          paymentMethods: DINING_PAYMENT_METHODS,
        };
      });
    };

    const loadDining = async () => {
      if (!initialDining) setLoading(true);
      setLoadError('');
      setRequiresAuth(false);
      try {
        const [detailRes, hoursRes] = await Promise.allSettled([
          fetchDiningDetails(id),
          fetchDiningHours(id),
        ]);
        if (!active) return;
        if (hoursRes.status === 'fulfilled' && Array.isArray(hoursRes.value)) {
          setDiningHours(hoursRes.value);
        }
        if (detailRes.status === 'fulfilled' && detailRes.value) {
          applyDiningData(detailRes.value);
        } else if (detailRes.status === 'rejected') {
          throw detailRes.reason;
        }
      } catch (error) {
        if (!active) return;
        const status = error?.response?.status;
        if (status === 401 || status === 403) {
          setRequiresAuth(true);
          setLoadError('Please sign in to view restaurant details from the database.');
        } else if (!initialDining && !dining) {
          setLoadError(
            error?.response?.data?.message ||
              'Unable to load restaurant details from the server.'
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    if (id) loadDining();

    const handleAuthChange = () => {
      if (id) loadDining();
    };
    window.addEventListener('auth-change', handleAuthChange);

    return () => {
      active = false;
      window.removeEventListener('auth-change', handleAuthChange);
    };
  }, [id]);

  const rawSeatingAreas = dining?.seatingAreas;
  const seatingAreasList = useMemo(() => {
    const mergedRaw = [];
    const seen = new Set();
    const pushZone = (zone) => {
      const label =
        typeof zone === 'string'
          ? zone.trim()
          : String(zone?.zoneName || zone?.name || '').trim();
      if (!label) return;
      const key = label.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      mergedRaw.push(label);
    };

    if (Array.isArray(rawSeatingAreas)) {
      rawSeatingAreas.forEach(pushZone);
    }
    if (Array.isArray(availabilityZones)) {
      availabilityZones.forEach(pushZone);
    }

    if (mergedRaw.length > 0) {
      return mergedRaw.map((zoneLabel) => {
        const lower = zoneLabel.toLowerCase();
        const icon =
          lower.includes('rooftop') ||
          lower.includes('terrace') ||
          lower.includes('patio') ||
          lower.includes('outdoor') ||
          lower.includes('bay')
            ? '🌿'
            : lower.includes('private') || lower.includes('lounge') || lower.includes('rock')
            ? '🥂'
            : lower.includes('non-ac') || lower.includes('non ac')
            ? '🪴'
            : '❄️';
        return {
          id: zoneLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          zoneName: zoneLabel,
          aliases: [zoneLabel],
          name: zoneLabel,
          icon,
          desc: 'Restaurant Seating Zone',
        };
      });
    }
    return [];
  }, [rawSeatingAreas, availabilityZones]);

  const seatingAreasListRef = useRef(seatingAreasList);
  useEffect(() => {
    seatingAreasListRef.current = seatingAreasList;
  }, [seatingAreasList]);

  useEffect(() => {
    if (seatingAreasList.length > 0 && !seatingAreasList.some((a) => a.id === seatingArea)) {
      setSeatingArea(seatingAreasList[0].id);
    }
  }, [seatingAreasList, seatingArea]);

  // Fetch live slot & table availability from backend when in booking mode
  const targetEventId = dining?.eventId || id;
  const bookingIsoDate = formatIsoDate(date);
  const bookingGuestCount = Math.max(1, Number(guests) || 2);

  const lastAvailabilityDateKeyRef = useRef('');

  useEffect(() => {
    if (!bookingMode || !targetEventId) {
      lastAvailabilityDateKeyRef.current = '';
      return undefined;
    }
    let active = true;

    const currentZones = seatingAreasListRef.current;
    const areaConfig = currentZones.find((a) => a.id === seatingArea) || currentZones[0];
    const dateKey = `${targetEventId}|${bookingIsoDate}`;
    const isDateOrEventChanged = lastAvailabilityDateKeyRef.current !== dateKey;
    lastAvailabilityDateKeyRef.current = dateKey;

    const queryZoneWithFallback = async (area) => {
      const candidates = area?.aliases?.length ? area.aliases : [area?.zoneName || area?.name];
      for (const candidate of candidates) {
        const res = await fetchDiningAvailability(targetEventId, {
          bookingDate: bookingIsoDate,
          numberOfGuests: bookingGuestCount,
          zoneName: candidate,
        });
        const slots = Array.isArray(res?.timeSlots) ? res.timeSlots : [];
        const hasAnyTables = slots.some((slot) => Number(slot.availableTables) > 0);
        if (hasAnyTables || candidate === candidates[candidates.length - 1]) {
          return {
            zoneUsed: candidate,
            slots,
            maxGuests: Number(res?.maxGuests) || 0,
            seatingAreas: Array.isArray(res?.seatingAreas) ? res.seatingAreas : [],
            seatingZones: Array.isArray(res?.seatingZones) ? res.seatingZones : [],
            tables: Array.isArray(res?.tables) ? res.tables : [],
          };
        }
      }
      return {
        zoneUsed: area?.zoneName || area?.name,
        slots: [],
        maxGuests: 0,
        seatingAreas: [],
        seatingZones: [],
        tables: [],
      };
    };

    const loadAvailability = async () => {
      if (isDateOrEventChanged) {
        setAvailabilityLoading(true);
        setSelectedSlotId('');
        setSlotTables(null);
      }
      setAvailabilityError('');
      try {
        const primaryResult = await queryZoneWithFallback(areaConfig);
        let finalSlots = primaryResult.slots;
        let finalZone = primaryResult.zoneUsed;
        let finalMaxGuests = primaryResult.maxGuests || 0;
        let finalZonesMeta = primaryResult.seatingZones;
        let finalZoneNames = primaryResult.seatingAreas;
        let finalTables = primaryResult.tables;

        // If zone filtering had 0 tables everywhere, also check unfiltered availability across all zones
        if (!finalSlots.some((s) => Number(s.availableTables) > 0)) {
          const allZonesRes = await fetchDiningAvailability(targetEventId, {
            bookingDate: bookingIsoDate,
            numberOfGuests: bookingGuestCount,
          });
          const allZoneSlots = Array.isArray(allZonesRes?.timeSlots) ? allZonesRes.timeSlots : [];
          if ((Number(allZonesRes?.maxGuests) || 0) > finalMaxGuests) {
            finalMaxGuests = Number(allZonesRes.maxGuests) || 0;
          }
          if (Array.isArray(allZonesRes?.seatingZones) && allZonesRes.seatingZones.length > 0) {
            finalZonesMeta = allZonesRes.seatingZones;
          }
          if (Array.isArray(allZonesRes?.seatingAreas) && allZonesRes.seatingAreas.length > 0) {
            finalZoneNames = allZonesRes.seatingAreas;
          }
          if (finalTables.length === 0 && Array.isArray(allZonesRes?.tables) && allZonesRes.tables.length > 0) {
            finalTables = allZonesRes.tables;
          }
          if (allZoneSlots.some((s) => Number(s.availableTables) > 0)) {
            finalSlots = allZoneSlots;
            finalZone = '';
          } else if (finalSlots.length === 0) {
            finalSlots = allZoneSlots;
            finalZone = '';
          }
        }

        if (!active) return;
        if (finalSlots.length === 0 && bookingIsoDate === formatIsoDate(getToday()) && !autoAdvancedToTomorrow) {
          const tomorrow = getToday();
          tomorrow.setDate(tomorrow.getDate() + 1);
          const tomorrowRes = await fetchDiningAvailability(targetEventId, {
            bookingDate: formatIsoDate(tomorrow),
            numberOfGuests: bookingGuestCount,
          }).catch(() => null);
          const tomorrowSlots = Array.isArray(tomorrowRes?.timeSlots) ? tomorrowRes.timeSlots : [];
          if (active && tomorrowSlots.length > 0) {
            setAutoAdvancedToTomorrow(true);
            setDate(tomorrow);
            return;
          }
          if (!active) return;
        }
        setActiveZoneName(finalZone);
        setAvailabilitySlots(finalSlots);
        setAvailabilityTables(finalTables);
        setSelectedSlotId((prevSlotId) => {
          if (!prevSlotId) return '';
          const stillValid = finalSlots.some(
            (slot) =>
              slot.slotId === prevSlotId &&
              slot.available !== false &&
              Number(slot.availableTables) > 0
          );
          return stillValid ? prevSlotId : '';
        });
        if (finalZonesMeta.length > 0 || finalZoneNames.length > 0) {
          const nextZones = finalZonesMeta.length > 0 ? finalZonesMeta : finalZoneNames;
          setAvailabilityZones((prev) =>
            JSON.stringify(prev) === JSON.stringify(nextZones) ? prev : nextZones
          );
        }
        if (finalMaxGuests > 0) {
          setMaxGuestsAllowed(finalMaxGuests);
          setGuests((prev) => {
            const num = parseInt(prev, 10);
            return !isNaN(num) && num > finalMaxGuests ? finalMaxGuests : prev;
          });
        }

        const maxTablesForArea = finalSlots.reduce(
          (max, slot) => Math.max(max, Number(slot.availableTables) || 0),
          0
        );
        setZoneAvailabilityMap((prev) => {
          const next = { ...prev };
          if (Array.isArray(finalZonesMeta)) {
            finalZonesMeta.forEach((z) => {
              const zLabel = String(z?.zoneName || '').trim();
              if (!zLabel) return;
              const zId = zLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-');
              next[zId] = Number(z.availableTables) || 0;
            });
          }
          if (finalZone && areaConfig?.id && maxTablesForArea > 0) {
            next[areaConfig.id] = maxTablesForArea;
          }
          return next;
        });
      } catch (err) {
        if (!active) return;
        setAvailabilitySlots([]);
        setAvailabilityError(extractApiErrorMessage(err, 'Unable to load table availability. Please try again.'));
      } finally {
        if (active) setAvailabilityLoading(false);
      }
    };

    loadAvailability();

    return () => {
      active = false;
    };
  }, [bookingMode, targetEventId, bookingIsoDate, bookingGuestCount, seatingArea, autoAdvancedToTomorrow, availabilityRefreshTick]);

  // Fetch exact unbooked tables for the selected date + zone + time slot
  useEffect(() => {
    if (!bookingMode || !targetEventId || !selectedSlotId) {
      setSlotTables(null);
      return undefined;
    }
    let active = true;
    const currentZones = seatingAreasListRef.current;
    const areaConfig = currentZones.find((a) => a.id === seatingArea) || currentZones[0];
    const zoneLabel = areaConfig?.zoneName || areaConfig?.name || '';

    fetchDiningAvailability(targetEventId, {
      bookingDate: bookingIsoDate,
      numberOfGuests: bookingGuestCount,
      zoneName: zoneLabel || undefined,
      slotId: selectedSlotId,
    })
      .then((res) => {
        if (!active) return;
        if (Array.isArray(res?.tables)) {
          setSlotTables(res.tables);
        }
      })
      .catch(() => {
        // Keep base availabilityTables if slot-specific lookup fails
      });

    return () => {
      active = false;
    };
  }, [bookingMode, targetEventId, bookingIsoDate, bookingGuestCount, seatingArea, selectedSlotId]);

  // Scroll Reveal Observer: reveals all cards and sections smoothly when scrolled into view
  useEffect(() => {
    if (!('IntersectionObserver' in window)) {
      document.querySelectorAll('.rd-reveal').forEach((el) => el.classList.add('rd-revealed'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('rd-revealed');
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.05,
        rootMargin: '0px 0px -30px 0px',
      }
    );

    const revealElements = document.querySelectorAll('.rd-reveal:not(.rd-revealed)');
    revealElements.forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, [dining]);

  const images = normalizeImageCandidates(
    dining?.eventImages,
    dining?.images,
    dining?.eventImage,
    dining?.image
  );
  const gridThumbs = images.slice(1, 5);
  const allPhotos = images;

  const restaurantName = dining?.eventName || dining?.name || dining?.title || 'Restaurant';
  const cuisineValue = dining?.cuisine || dining?.cuisines || dining?.restaurantDetails?.cuisine;
  const cuisineLabel = Array.isArray(cuisineValue)
    ? cuisineValue.filter((value) => typeof value === 'string').join(', ')
    : typeof cuisineValue === 'string' ? cuisineValue : '';
  const category = cuisineLabel || dining?.category || 'Dining';
  const rating = dining?.rating ?? '';
  const price = dining?.eventPrice != null ? `₹${dining.eventPrice}` : '';
  const displayPrice = dining?.price || dining?.priceRange || (dining?.eventPrice != null ? `₹${dining.eventPrice}` : '');
  const address = dining?.eventLocation || (typeof dining?.location === 'string' ? dining.location : '') || 'Address unavailable';
  const phoneNo =
    dining?.phoneNo ||
    dining?.locationDetails?.phoneNo ||
    dining?.phoneNumber ||
    dining?.contactNumber ||
    dining?.mobileNumber ||
    dining?.phone ||
    '';
  const description = dining?.eventDescription || dining?.description || '';

  const rawOffers = dining?.offers;
  const offersList = useMemo(() => {
    if (!Array.isArray(rawOffers)) return [];
    return rawOffers
      .filter((offer) => (offer?.offerTitle || offer?.title || '').trim())
      .map((offer, idx) => ({
        id: String(offer.offerId || offer.id || offer.offerTitle || `offer-${idx}`),
        title: offer.offerTitle || offer.title,
        detail: offer.offerDescription || offer.detail || offer.description || '',
        validityLabel: offer.validity || '',
        timingLabel: offer.timingLabel || offer.timing || offer.availableFrom || '',
        slotsLeft: offer.slotsLeft ?? offer.remainingSlots ?? '',
        status: 'active',
        icon: '🏷️',
        requirement: '',
      }));
  }, [rawOffers]);

  const paymentMethodsList = DINING_PAYMENT_METHODS;

  const menuImages = useMemo(() => {
    const dbMenu = normalizeImages(dining?.menuImages);
    const candidates = dbMenu.length > 0
      ? [...new Set(dbMenu)].slice(0, 10)
      : normalizeImages(dining?.eventImages).slice(0, 5);
    return candidates.filter((img) => !brokenMenuImages.includes(img));
  }, [dining?.eventImages, dining?.menuImages, brokenMenuImages]);

  const heroImage = images[0] || '';

  if (loading && !dining) return <main className="rd-loading">Loading restaurant details…</main>;
  if (!dining) {
    return (
      <main className="rd-loading">
        <span>{loadError || 'Restaurant not found.'}</span>
        {requiresAuth ? (
          <Link to="/signin" style={{ marginLeft: '12px', fontWeight: 700, textDecoration: 'underline' }}>
            Sign In
          </Link>
        ) : null}
        <button onClick={() => navigate('/dining')} style={{ marginLeft: '12px' }}>← Go back</button>
      </main>
    );
  }

  const guestCountNum = Number(guests) || 0;
  const maxGuestLimit = maxGuestsAllowed && maxGuestsAllowed > 0 ? maxGuestsAllowed : 20;
  const tablesNeeded = guestCountNum > 0
    ? Math.max(1, Math.ceil(guestCountNum / (maxGuestsAllowed && maxGuestsAllowed > 0 ? maxGuestsAllowed : GUESTS_PER_TABLE)))
    : 1;
  const selectedOffer = offersList.find((offer) => offer.id === selectedOfferId);
  const selectedSeatingArea = seatingAreasList.find((area) => area.id === seatingArea) || seatingAreasList[0];

  const isToday = date.toDateString() === currentTime.toDateString();
  const currentTotalMins = currentTime.getHours() * 60 + currentTime.getMinutes();
  const activeSlotsList = availabilitySlots;

  // Hide elapsed slots on the booking page while preserving the detail-page fallback.
  let upcomingTodaySlots = activeSlotsList.filter((slot) => {
    if (!isToday) return true;
    const slotMin = parseTimeToMinutes(slot.slotStartTime);
    if (slotMin === null) return true;
    return slotMin > currentTotalMins;
  });

  let availableSlots;
  if (isToday && upcomingTodaySlots.length > 0) {
    availableSlots = upcomingTodaySlots;
  } else if (bookingMode) {
    availableSlots = upcomingTodaySlots;
  } else {
    availableSlots = activeSlotsList;
  }

  availableSlots = availableSlots.map((slot) => {
    const availableTables = Math.max(0, Number(slot.availableTables) || 0);
    return {
      ...slot,
      availableTables,
      available: slot.available !== false && availableTables >= tablesNeeded,
    };
  });

  const effectiveSelectedSlot =
    availableSlots.find(
      (slot) =>
        slot.slotId === selectedSlotId &&
        slot.available &&
        Number(slot.availableTables) >= tablesNeeded
    ) ||
    null;

  const effectiveBookingTime = effectiveSelectedSlot ? formatSlotTimeLabel(effectiveSelectedSlot.slotStartTime) : '';
  const selectedSlotHasCapacity = Boolean(
    effectiveSelectedSlot &&
    effectiveSelectedSlot.available &&
    Number(effectiveSelectedSlot.availableTables) >= tablesNeeded
  );
  const displayedTables = Array.isArray(slotTables) ? slotTables : availabilityTables;
  const suitableTables = displayedTables.filter(
    (tbl) => Number(tbl?.capacity || 0) >= Math.max(1, guestCountNum)
  );
  const activeSelectedTable =
    suitableTables.find((tbl) => String(tbl.tableId) === String(selectedTableId)) ||
    suitableTables[0] ||
    null;

  const isOfferEligible = (offerId) => {
    const offer = offersList.find((item) => item.id === offerId);
    return Boolean(offer && offer.status === 'active');
  };

  const paymentFieldErrors = {
    guestName: /^[A-Za-z][A-Za-z .'-]{1,}$/.test(guestName.trim())
      ? ''
      : 'Enter guest full name (at least 2 characters).',
    billingEmail: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(billingEmail.trim())
      ? ''
      : 'Enter a valid email address, for example name@example.com.',
    contactPhone: /^[6-9]\d{9}$/.test(contactPhone.trim())
      ? ''
      : 'Enter a valid 10-digit Indian mobile number.',
  };
  const requiredPaymentFields = ['guestName', 'billingEmail', 'contactPhone'];
  const paymentDetailsAreValid = requiredPaymentFields.every((field) => !paymentFieldErrors[field]);
  const canConfirmBooking =
    Boolean(effectiveBookingTime) &&
    Boolean(guests) &&
    Number(guests) >= 1 &&
    selectedSlotHasCapacity &&
    paymentDetailsAreValid;
  const getPaymentFieldError = (field) => paymentTouched[field] ? paymentFieldErrors[field] : '';
  const renderPaymentFieldError = (field) => {
    const error = getPaymentFieldError(field);
    return error
      ? <span id={`rd-${field}-error`} className="rd-payment-field-error" role="alert">{error}</span>
      : null;
  };
  const markPaymentFieldTouched = (field) => {
    setPaymentTouched((touched) => ({ ...touched, [field]: true }));
  };

  const handleBookTable = async () => {
    setPaymentTouched(Object.fromEntries(requiredPaymentFields.map((field) => [field, true])));
    if (!guests || Number(guests) < 1) {
      setBookingError('Please enter the number of guests.');
      return;
    }
    if (!effectiveSelectedSlot?.slotId) {
      setBookingError('Please choose an available time slot for this date.');
      return;
    }
    if (!selectedSlotHasCapacity) {
      setBookingError('Not enough tables are available for this guest count. Choose another time slot or seating zone.');
      return;
    }
    const selectedTimeMinutes = parseTimeToMinutes(effectiveSelectedSlot.slotStartTime);
    const now = new Date();
    if (
      date.toDateString() === now.toDateString() &&
      selectedTimeMinutes !== null &&
      selectedTimeMinutes <= now.getHours() * 60 + now.getMinutes()
    ) {
      setCurrentTime(now);
      setBookingError('That time has passed. Please choose a later time slot.');
      return;
    }
    if (selectedOfferId && !isOfferEligible(selectedOfferId)) {
      setBookingError('This offer is not available for your selected date, time, or party size.');
      return;
    }
    if (!paymentDetailsAreValid) {
      setBookingError('Complete your guest name, email, and 10-digit mobile number before paying with Razorpay.');
      return;
    }

    const storedUser = getStoredUserAuth();
    const userId = getStoredUserId(storedUser);
    if (!userId || !isUserLoggedIn()) {
      setBookingError('First sign in, then proceed with booking.');
      requireAuthForBooking(navigate, 'Please sign in first to proceed with booking.');
      return;
    }

    const bookingIsoDate = formatIsoDate(date);
    const zoneParam = activeZoneName || selectedSeatingArea?.zoneName || selectedSeatingArea?.name || '';

    setSubmittingBooking(true);
    setBookingError('');

    let pendingBookingId = '';
    let pendingBookingUserId = userId;

    try {
      const RazorpayCheckout = await loadRazorpayCheckout();

      const response = await createDiningBooking({
        userId,
        id: targetEventId,
        numberOfGuests: guestCountNum,
        bookingDate: bookingIsoDate,
        slotId: effectiveSelectedSlot.slotId,
        zoneName: zoneParam,
        tableId: activeSelectedTable?.tableId || undefined,
        attendeeName: guestName.trim(),
        attendeeEmail: billingEmail.trim(),
        attendeePhone: contactPhone.trim(),
      });

      const bookingId = response?.bookingId || '';
      if (!bookingId) {
        throw new Error('Unable to create dining reservation ID.');
      }
      pendingBookingId = bookingId;
      pendingBookingUserId = response?.userId || userId;

      const orderResponse = await createDiningPaymentOrder(bookingId, pendingBookingUserId);
      if (!orderResponse?.razorpayOrderId || !orderResponse?.razorpayKeyId) {
        throw new Error('Failed to initialize Razorpay payment order.');
      }

      const dateFormatted = response?.bookingDate || formatBookingDate(date);
      const startTimeLabel =
        formatSlotTimeLabel(response?.slotStartTime) || effectiveBookingTime;
      const endTimeLabel = response?.slotEndTime
        ? formatSlotTimeLabel(response.slotEndTime)
        : '';
      const confirmedTimeRange = endTimeLabel
        ? `${startTimeLabel} – ${endTimeLabel}`
        : startTimeLabel;
      const confirmedGuests = response?.numberOfGuests || guestCountNum;
      const chargedAmount = Number(orderResponse.amount) > 0
        ? Math.round(Number(orderResponse.amount) / 100)
        : DINING_BOOKING_FEE;

      await new Promise((resolve, reject) => {
        let paymentHandled = false;

        const rzp = new RazorpayCheckout({
          key: orderResponse.razorpayKeyId,
          amount: orderResponse.amount,
          currency: orderResponse.currency || 'INR',
          name: restaurantName,
          description: `Table Reservation Fee (₹${chargedAmount})`,
          order_id: orderResponse.razorpayOrderId,
          prefill: {
            name: guestName.trim(),
            email: billingEmail.trim(),
            contact: contactPhone.trim(),
          },
          notes: {
            bookingId,
            restaurant: restaurantName,
            bookingDate: dateFormatted,
          },
          theme: {
            color: '#ffc857',
          },
          modal: {
            ondismiss: async () => {
              if (paymentHandled) return;
              paymentHandled = true;
              try {
                await cancelDiningBooking(bookingId, pendingBookingUserId);
              } catch {
                // Ignore cleanup cancellation failures
              }
              reject(new Error('Razorpay payment was cancelled. Your selected table has been released.'));
            },
          },
          handler: async (razorpayResult) => {
            if (paymentHandled) return;
            paymentHandled = true;
            try {
              const verifyRes = await verifyDiningPayment({
                razorpay_order_id: razorpayResult.razorpay_order_id,
                razorpay_payment_id: razorpayResult.razorpay_payment_id,
                razorpay_signature: razorpayResult.razorpay_signature,
              });

              if (
                verifyRes &&
                verifyRes.paymentStatus &&
                verifyRes.paymentStatus.toUpperCase() !== 'SUCCESS'
              ) {
                throw new Error(verifyRes.message || 'Payment verification failed.');
              }

              const createdAt = new Date().toISOString();
              const transactionId = razorpayResult.razorpay_payment_id;
              const savedBooking = {
                id: bookingId,
                bookingId,
                confirmationNumber: bookingId,
                userId: pendingBookingUserId,
                transactionId,
                razorpayOrderId: razorpayResult.razorpay_order_id,
                type: 'dining',
                category: 'Dining',
                title: response?.eventName || restaurantName,
                name: response?.eventName || restaurantName,
                experience: {
                  title: response?.eventName || restaurantName,
                  date: dateFormatted,
                  time: confirmedTimeRange,
                  location: response?.eventLocation || address,
                },
                date: dateFormatted,
                time: confirmedTimeRange,
                venue: response?.eventLocation || address,
                location: response?.eventLocation || address,
                guestSummary: `${confirmedGuests} ${confirmedGuests === 1 ? 'Person' : 'Persons'}`,
                guests: { adult: confirmedGuests, child: 0, infant: 0 },
                tablesCount: tablesNeeded,
                seating: selectedSeatingArea?.name || '',
                seatingArea: selectedSeatingArea?.id || '',
                seatingAreaName: selectedSeatingArea?.name || '',
                offer: selectedOffer ? { id: selectedOffer.id, title: selectedOffer.title, detail: selectedOffer.detail } : null,
                paymentMethod: 'Razorpay',
                paymentStatus: 'Completed',
                status: 'Confirmed',
                amount: chargedAmount,
                total: chargedAmount,
                createdAt,
                paidAt: createdAt,
                attendee: {
                  name: guestName.trim(),
                  fullName: guestName.trim(),
                  email: billingEmail.trim(),
                  phone: contactPhone.trim(),
                },
                event: {
                  id: targetEventId,
                  title: response?.eventName || restaurantName,
                  category: 'Dining',
                  location: response?.eventLocation || address,
                  date: dateFormatted,
                  time: confirmedTimeRange,
                  image: heroImage || menuImages[0] || '',
                  price: `₹${chargedAmount}`,
                },
                ticketTier: selectedSeatingArea?.name || '',
                ticketQuantity: confirmedGuests,
                priceDetails: { total: chargedAmount },
              };

              saveBooking(savedBooking);

              try {
                const stored = localStorage.getItem('cityspace_bookings');
                const existing = stored ? JSON.parse(stored) : [];
                if (Array.isArray(existing)) {
                  localStorage.setItem('cityspace_bookings', JSON.stringify([savedBooking, ...existing]));
                }
              } catch (storageErr) {
                console.warn('Unable to cache dining reservation locally:', storageErr);
              }

              setBookingConfirmation({
                refCode: bookingId,
                bookingStatus: 'CONFIRMED',
                tablesCount: tablesNeeded,
                tableNumber: response?.tableNumber || activeSelectedTable?.tableNumber || '',
                dateFormatted,
                time: confirmedTimeRange,
                guests: confirmedGuests,
                seatingAreaName: selectedSeatingArea?.name || '',
                offer: selectedOffer?.title,
                paymentMethod: 'Razorpay',
                transactionId,
                amountPaid: chargedAmount,
              });
              setIsEditing(false);
              setBooked(true);
              resolve();
            } catch (verifyErr) {
              reject(verifyErr);
            }
          },
        });

        rzp.on('payment.failed', async (failureEvent) => {
          if (paymentHandled) return;
          paymentHandled = true;
          try {
            await cancelDiningBooking(bookingId, pendingBookingUserId);
          } catch {
            // Ignore cleanup cancellation failures
          }
          const failureReason =
            failureEvent?.error?.description ||
            failureEvent?.error?.reason ||
            'Razorpay payment failed. Your selected table has been released.';
          reject(new Error(failureReason));
        });

        rzp.open();
      });
    } catch (error) {
      if (pendingBookingId && !booked) {
        cancelDiningBooking(pendingBookingId, pendingBookingUserId).catch(() => {});
      }
      const status = error?.response?.status;
      if (status === 401) {
        setBookingError('Your session has expired or requires login. Please sign in to confirm your table booking.');
      } else {
        setBookingError(
          extractApiErrorMessage(
            error,
            status === 403
              ? 'You are signed in, but the booking request was denied.'
              : undefined
          )
        );
      }
    } finally {
      setSubmittingBooking(false);
    }
  };

  const openDiningBooking = (offerId = '') => {
    const storedUser = getStoredUserAuth();
    const userId = getStoredUserId(storedUser);
    if (!userId || !isUserLoggedIn()) {
      requireAuthForBooking(navigate, 'Please sign in first to proceed with booking.');
      return;
    }
    if (offerId) setSelectedOfferId(offerId);
    navigate(`/dining/${encodeURIComponent(id)}/book`, {
      state: {
        diningData: dining,
        selectedOfferId: offerId,
        bookingDate: formatIsoDate(date),
        guests,
      },
    });
  };

  const renderBookingCardContent = () => (
    <>
      {/* Header with Live Status Indicator */}
      <div className="rd-box-header">
        <div>
          <b className="rd-box-title">Book a table</b>
          <p className="rd-box-sub-hint">Choose a time and confirm your table</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <div className="rd-live-status-pill" title="Real-time Table Availability">
            <span className="rd-pulse-dot" />
            <span>Live Tables</span>
          </div>
        </div>
      </div>

      {booked && bookingConfirmation ? (
        /* Confirmed Reservation Pass */
        <div className="rd-booked-confirmation-card">
          <div className="rd-booked-badge-wrap">
            <span className="rd-booked-check-icon">✓</span>
            <div>
              <h4 className="rd-booked-success-title">Table Reserved Successfully!</h4>
              <p className="rd-booked-ref">Reservation ID: <b>{bookingConfirmation.refCode}</b></p>
            </div>
          </div>

          <div className="rd-ticket-grid">
            <div className="rd-ticket-cell">
              <span className="rd-ticket-label">Booking Status</span>
              <strong className="rd-ticket-val rd-highlight-table">
                {bookingConfirmation.bookingStatus}
                <span style={{ fontSize: '11.5px', display: 'block', color: '#b45309', marginTop: '2px', fontWeight: 600 }}>
                  {[
                    bookingConfirmation.seatingAreaName,
                    bookingConfirmation.tableNumber ? `Table ${bookingConfirmation.tableNumber}` : '',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </strong>
            </div>
            <div className="rd-ticket-cell">
              <span className="rd-ticket-label">Party Size</span>
              <strong className="rd-ticket-val">
                {bookingConfirmation.guests} {bookingConfirmation.guests === 1 ? 'Person' : 'Persons'}
              </strong>
            </div>
            <div className="rd-ticket-cell">
              <span className="rd-ticket-label">Date & Time</span>
              <strong className="rd-ticket-val">{bookingConfirmation.dateFormatted}, {bookingConfirmation.time}</strong>
            </div>
            {bookingConfirmation.offer && (
              <div className="rd-ticket-cell">
                <span className="rd-ticket-label">Selected Offer</span>
                <strong className="rd-ticket-val">{bookingConfirmation.offer}</strong>
              </div>
            )}
            <div className="rd-ticket-cell">
              <span className="rd-ticket-label">Registration Fee</span>
              <strong className="rd-ticket-val">{bookingConfirmation.paymentMethod} · ₹{bookingConfirmation.amountPaid}</strong>
            </div>
          </div>

          <div className="rd-ticket-notices">
            <div className="rd-notice-item">
              <span className="rd-notice-icon">📲</span>
              <span>Confirmation pass saved to your reservations.</span>
            </div>
            <div className="rd-notice-item">
              <span className="rd-notice-icon">⏱️</span>
              <span>Table held for 15 minutes past reservation time.</span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', marginTop: '24px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="rd-fullpage-back-btn"
              onClick={() => {
                setBookingConfirmation(null);
                setBooked(false);
              }}
            >
              🔄 Reserve Another Table
            </button>
            <button
              type="button"
              className="rd-fullpage-back-btn"
              onClick={() => navigate(`/dining/${encodeURIComponent(id)}`)}
            >
              ← Back to Restaurant
            </button>
            <button
              type="button"
              className="rd-fullpage-back-btn"
              style={{ background: '#ffc857', color: '#18181b', borderColor: '#ffc857', fontWeight: 800 }}
              onClick={() => navigate('/dining/my-bookings')}
            >
              View My Bookings →
            </button>
          </div>
        </div>
      ) : (
        /* Active Booking Form */
        <>
          {/* Row 1: Select Date (left) & Select Time (right) */}
          <div className="rd-booking-form-row">
            {/* Left: Select Date */}
            <div className="rd-book-field rd-booking-form-col">
              <span className="rd-book-label">Select Date</span>
              <div className="rd-date-picker">
                <button
                  aria-expanded={showCalendar}
                  aria-haspopup="dialog"
                  className="rd-sel rd-date-button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowCalendar((visible) => !visible);
                    setIsEditing(true);
                  }}
                  type="button"
                >
                  <span className="rd-date-text">{formatBookingDate(date)}</span>
                  <CalendarDays className="rd-custom-calendar-icon" aria-hidden="true" />
                </button>
                {showCalendar && (
                  <div
                    className="rd-calendar-popover"
                    role="dialog"
                    aria-label="Choose a booking date"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Calendar
                      calendarType="iso8601"
                      minDate={getToday()}
                      onChange={(selectedDate) => {
                        setDate(selectedDate);
                        setShowCalendar(false);
                        setIsEditing(true);
                      }}
                      value={date}
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Right: Select Time Slot (From Backend Availability API) */}
            <div className="rd-book-field rd-booking-form-col">
              <div className="rd-book-label-row">
                <span className="rd-book-label">Select Time Slot</span>
                {time && (
                  <span className="rd-book-timing-badge" title="Operational hours for this restaurant">
                    🕒 {time}
                  </span>
                )}
              </div>

              <div className="rd-time-slots-grid">
                {availabilityLoading ? (
                  <p className="rd-no-time-slots" role="status">
                    Checking live table availability...
                  </p>
                ) : availabilityError ? (
                  <div className="rd-no-slots-box">
                    <p className="rd-no-time-slots" role="status" style={{ margin: '0 0 10px' }}>
                      {availabilityError}
                    </p>
                    <button
                      type="button"
                      className="rd-switch-tomorrow-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        setAvailabilityRefreshTick((t) => t + 1);
                      }}
                    >
                      🔄 Retry Loading Slots
                    </button>
                  </div>
                ) : availableSlots.length > 0 ? availableSlots.map((slot) => {
                  const slotLabel = formatSlotTimeLabel(slot.slotStartTime);
                  const isSelected = effectiveSelectedSlot?.slotId === slot.slotId;
                  const openTables = Number(slot.availableTables) || 0;
                  const slotCanFitParty = Boolean(slot.available) && openTables >= tablesNeeded;
                  return (
                    <button
                      key={slot.slotId}
                      type="button"
                      className={`rd-time-chip ${isSelected ? 'active' : ''}`}
                      disabled={!slotCanFitParty}
                      aria-label={`${slotLabel}, ${openTables} ${openTables === 1 ? 'table' : 'tables'} available`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedSlotId(slot.slotId);
                        setBookingError('');
                        setIsEditing(true);
                      }}
                    >
                      <span className="rd-chip-time">{slotLabel}</span>
                      <span className={`rd-chip-avail ${openTables <= 1 ? 'warning' : 'ok'}`}>
                        {openTables} {openTables === 1 ? 'table' : 'tables'}
                      </span>
                    </button>
                  );
                }) : isToday ? (
                  <div className="rd-no-slots-box">
                    <div className="rd-no-slots-header">
                      <span className="rd-clock-alert-icon">🕒</span>
                      <div>
                        <strong>Today's table reservations have concluded</strong>
                        <p>All time slots for today have already passed. Advance table bookings are open for tomorrow.</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="rd-switch-tomorrow-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        const nextDay = new Date(date);
                        nextDay.setDate(nextDay.getDate() + 1);
                        setDate(nextDay);
                        setIsEditing(true);
                      }}
                    >
                      📅 View Available Slots for Tomorrow
                    </button>
                  </div>
                ) : (
                  <div className="rd-no-slots-box">
                    <div className="rd-no-slots-header">
                      <span className="rd-clock-alert-icon">🕒</span>
                      <div>
                        <strong>No remaining slots for this date</strong>
                        <p>Operational hours are {time || '11:00 AM - 11:30 PM'}. Advance table bookings are available for upcoming dates.</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="rd-switch-tomorrow-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        const nextDay = new Date(date);
                        nextDay.setDate(nextDay.getDate() + 1);
                        setDate(nextDay);
                        setIsEditing(true);
                      }}
                    >
                      📅 Check Next Available Date
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Row 2: Table Seating Zone (left) & Number of Guests (right) */}
          <div className="rd-booking-form-row">
            {/* Left: Table Seating Zone */}
            <div className="rd-book-field rd-booking-form-col">
              <div className="rd-book-label-row">
                <span className="rd-book-label">Table Seating Zone</span>
                <span className="rd-tables-free-indicator">
                  <span className="rd-mini-dot dot-green" />
                  {effectiveSelectedSlot ? Number(effectiveSelectedSlot.availableTables) || 0 : (zoneAvailabilityMap[seatingArea] ?? 0)} tables available
                </span>
              </div>
              <div className="rd-seating-grid">
                {seatingAreasList.length === 0 ? (
                  <p style={{ color: 'var(--cs-text-muted, #71717a)', fontSize: 13, margin: '6px 0' }}>
                    {availabilityLoading ? 'Loading tables...' : 'No tables added yet.'}
                  </p>
                ) : seatingAreasList.map((area) => {
                  const isSelected = seatingArea === area.id;
                  const areaTables = isSelected && effectiveSelectedSlot
                    ? Number(effectiveSelectedSlot.availableTables) || 0
                    : zoneAvailabilityMap[area.id];
                  return (
                    <button
                      type="button"
                      key={area.id}
                      className={`rd-seating-card${isSelected ? ' active' : ''}`}
                      aria-pressed={isSelected}
                      onClick={() => {
                        setSeatingArea(area.id);
                        setBookingError('');
                      }}
                    >
                      <span className="rd-seating-top">
                        <span className="rd-seating-icon">{area.icon}</span>
                        {isSelected && <span className="rd-seating-check">✓</span>}
                      </span>
                      <span className="rd-seating-title">{area.name}</span>
                      <span className="rd-seating-desc">{area.desc}</span>
                      {areaTables != null && (
                        <span className="rd-seating-count">
                          <span className="rd-mini-dot dot-green" />
                          {areaTables} {areaTables === 1 ? 'table' : 'tables'} open
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {availableSlots.length > 0 && displayedTables.length > 0 && (
                <div className="rd-table-picker-block">
                  <div className="rd-book-label-row" style={{ marginTop: 12, marginBottom: 6 }}>
                    <span className="rd-book-label" style={{ fontSize: '12.5px' }}>Select Table</span>
                    {activeSelectedTable && (
                      <span className="rd-tables-free-indicator">
                        Selected: Table {activeSelectedTable.tableNumber} ({activeSelectedTable.capacity} seats)
                      </span>
                    )}
                  </div>
                  <div className="rd-tables-chip-list" aria-label="Select a table">
                    {displayedTables.map((tbl) => {
                      const fitsParty = Number(tbl.capacity || 0) >= Math.max(1, guestCountNum);
                      const isTableSelected =
                        activeSelectedTable && String(activeSelectedTable.tableId) === String(tbl.tableId);
                      return (
                        <button
                          type="button"
                          key={tbl.tableId || `${tbl.zoneName}-${tbl.tableNumber}`}
                          className={`rd-table-chip rd-table-select-btn${isTableSelected ? ' active' : ''}`}
                          disabled={!fitsParty}
                          aria-pressed={Boolean(isTableSelected)}
                          title={
                            fitsParty
                              ? `Select Table ${tbl.tableNumber} (${tbl.capacity} seats)`
                              : `Table ${tbl.tableNumber} fits up to ${tbl.capacity} guests`
                          }
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedTableId(tbl.tableId);
                            setBookingError('');
                            setIsEditing(true);
                          }}
                        >
                          <span>
                            Table {tbl.tableNumber} · {tbl.capacity} {Number(tbl.capacity) === 1 ? 'seat' : 'seats'}
                          </span>
                          {isTableSelected && <span className="rd-table-check">✓</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Right: Number of Guests */}
            <div className="rd-book-field rd-booking-form-col">
              <div className="rd-book-label-row">
                <span className="rd-book-label">Number of Guests</span>
                <span className="rd-guests-total-badge">
                  {guests ? `${guestCountNum} ${guestCountNum === 1 ? 'Guest' : 'Guests'}` : 'Enter guests'}
                </span>
              </div>

              <div className="rd-guest-stepper-wrap">
                <button
                  type="button"
                  className="rd-guest-step-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    setGuests((prev) => {
                      const num = parseInt(prev, 10);
                      if (isNaN(num) || num <= 1) return 1;
                      return num - 1;
                    });
                    setIsEditing(true);
                  }}
                  disabled={!guests || Number(guests) <= 1}
                  title="Decrease guests"
                >
                  −
                </button>
                <input
                  type="number"
                  className="rd-guest-input"
                  min="1"
                  max={maxGuestLimit}
                  value={guests}
                  placeholder="e.g. 2"
                  onClick={(e) => e.stopPropagation()}
                  onFocus={() => setIsEditing(true)}
                  onChange={(e) => {
                    setIsEditing(true);
                    const rawVal = e.target.value;
                    if (rawVal === '') {
                      setGuests('');
                    } else {
                      const val = parseInt(rawVal, 10);
                      if (!isNaN(val)) {
                        if (val <= 0) {
                          setGuests('');
                        } else {
                          setGuests(Math.min(maxGuestLimit, val));
                        }
                      }
                    }
                  }}
                  aria-label={`Number of guests (max ${maxGuestLimit})`}
                />
                <button
                  type="button"
                  className="rd-guest-step-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    setGuests((prev) => {
                      const num = parseInt(prev, 10);
                      if (isNaN(num)) return 1;
                      return Math.min(maxGuestLimit, num + 1);
                    });
                    setIsEditing(true);
                  }}
                  disabled={Number(guests) >= maxGuestLimit}
                  title={Number(guests) >= maxGuestLimit ? `Limit reached (Max ${maxGuestLimit} guests)` : 'Add more guests'}
                >
                  +
                </button>
              </div>
            </div>
          </div>

          {offersList.length > 0 && (
            <div className="rd-offer-select">
              <label className="rd-book-label" htmlFor="rd-booking-offer">Choose a dining offer (optional)</label>
              <select
                id="rd-booking-offer"
                className="rd-sel"
                value={selectedOfferId}
                onChange={(event) => {
                  setSelectedOfferId(event.target.value);
                  setBookingError('');
                }}
              >
                <option value="">No offer selected</option>
                {offersList.map((offer) => (
                  <option key={offer.id} value={offer.id} disabled={!isOfferEligible(offer.id)}>
                    {offer.title}{offer.validityLabel ? ` (${offer.validityLabel})` : ''}
                  </option>
                ))}
              </select>
              {selectedOffer && (
                <p className="rd-offer-selection-note">
                  {selectedOffer.detail} Offer savings are redeemed at the restaurant; the ₹{DINING_BOOKING_FEE} registration payment is separate.
                </p>
              )}
            </div>
          )}

          <section className="rd-dining-payment" aria-labelledby="rd-dining-payment-title">
            <div className="rd-dining-payment-heading">
              <div>
                <h3 id="rd-dining-payment-title">Registration payment</h3>
                <p>Pay ₹{DINING_BOOKING_FEE} securely via Razorpay (UPI, Cards, NetBanking, Wallets) to confirm your table.</p>
              </div>
              <strong>₹{DINING_BOOKING_FEE}</strong>
            </div>

            <span className="rd-book-label">Payment gateway</span>
            <div className="rd-dining-payment-methods">
              {paymentMethodsList.map((method) => (
                <button
                  type="button"
                  key={method.id}
                  className={`rd-dining-payment-method${paymentMethod === method.id ? ' active' : ''}`}
                  aria-pressed={paymentMethod === method.id}
                  onClick={() => {
                    setPaymentMethod(method.id);
                    setBookingError('');
                  }}
                >
                  <span>{method.icon}</span>
                  {method.label}
                </button>
              ))}
            </div>

            <div className="rd-payment-fields">
              <label className="rd-payment-field rd-payment-field-full">
                Guest full name
                <input
                  autoComplete="name"
                  required
                  aria-invalid={Boolean(getPaymentFieldError('guestName'))}
                  aria-describedby={getPaymentFieldError('guestName') ? 'rd-guestName-error' : undefined}
                  value={guestName}
                  onChange={(event) => {
                    setGuestName(event.target.value.replace(/[^a-zA-Z\s.'-]/g, ''));
                    setBookingError('');
                  }}
                  onBlur={() => markPaymentFieldTouched('guestName')}
                  placeholder="Enter your full name"
                />
                {renderPaymentFieldError('guestName')}
              </label>
              <label className="rd-payment-field">
                Confirmation email
                <input
                  type="email"
                  autoComplete="email"
                  required
                  aria-invalid={Boolean(getPaymentFieldError('billingEmail'))}
                  aria-describedby={getPaymentFieldError('billingEmail') ? 'rd-billingEmail-error' : undefined}
                  value={billingEmail}
                  onChange={(event) => {
                    setBillingEmail(event.target.value);
                    setBookingError('');
                  }}
                  onBlur={() => markPaymentFieldTouched('billingEmail')}
                  placeholder="you@example.com"
                />
                {renderPaymentFieldError('billingEmail')}
              </label>
              <label className="rd-payment-field">
                Mobile number
                <input
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel"
                  maxLength={10}
                  required
                  aria-invalid={Boolean(getPaymentFieldError('contactPhone'))}
                  aria-describedby={getPaymentFieldError('contactPhone') ? 'rd-contactPhone-error' : undefined}
                  value={contactPhone}
                  onChange={(event) => {
                    setContactPhone(event.target.value.replace(/\D/g, '').slice(0, 10));
                    setBookingError('');
                  }}
                  onBlur={() => markPaymentFieldTouched('contactPhone')}
                  placeholder="10-digit mobile number"
                />
                {renderPaymentFieldError('contactPhone')}
              </label>
            </div>
            {!canConfirmBooking && (
              <p className="rd-payment-required-note">
                Select a date, time slot, and enter guest contact details to continue to Razorpay checkout.
              </p>
            )}
          </section>

          <div style={{ display: 'flex', justifyContent: 'center', width: '100%', marginTop: '20px' }}>
            <button
              className="rd-book-btn rd-book-btn-enhanced"
              disabled={!canConfirmBooking || submittingBooking}
              onClick={(e) => {
                e.stopPropagation();
                handleBookTable();
              }}
            >
              <span>{submittingBooking ? 'Opening Razorpay checkout...' : `Pay ₹${DINING_BOOKING_FEE} via Razorpay & confirm`}</span>
              <span className="rd-btn-arrow">→</span>
            </button>
          </div>

          {bookingError && (
            <div className="rd-book-error-msg">
              {bookingError}
              {!getStoredUserId(getStoredUserAuth()) && (
                <Link to="/signin" style={{ marginLeft: '10px', fontWeight: 700, textDecoration: 'underline' }}>
                  Sign In
                </Link>
              )}
            </div>
          )}

          <div className="rd-book-guarantee-note">
            🔒 Secured by Razorpay · ₹{DINING_BOOKING_FEE} booking fee is verified instantly before confirming your table
          </div>
        </>
      )}
    </>
  );

  const onDirections = () => {
    const query =
      dining?.latitude != null && dining?.longitude != null
        ? `${dining.latitude},${dining.longitude}`
        : `${restaurantName} ${address}`;
    window.open(
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  if (bookingMode) {
    const storedUser = getStoredUserAuth();
    const isBookingAuthenticated = Boolean(getStoredUserId(storedUser) && isUserLoggedIn());
    return (
      <main className="rd-booking-page">
        <div className="rd-booking-page-inner">
          <div className="rd-fullpage-topbar">
            <button
              type="button"
              className="rd-fullpage-back-btn"
              onClick={() => navigate(`/dining/${encodeURIComponent(id)}`)}
            >
              ← Back to Restaurant
            </button>
            <div className="rd-fullpage-res-info">
              <span className="rd-fullpage-badge">Table Reservation</span>
              <span className="rd-fullpage-title">{restaurantName}</span>
            </div>
            <span className="rd-booking-page-spacer" aria-hidden="true" />
          </div>
          <div className="rd-fullpage-card-wrap">
            <div className="rd-booking-modal-content rd-booking-fullpage-box">
              {isBookingAuthenticated ? (
                renderBookingCardContent()
              ) : (
                <div style={{ textAlign: 'center', padding: '40px 20px' }}>
                  <h2 style={{ marginBottom: '8px' }}>Sign In Required</h2>
                  <p style={{ color: 'var(--cs-text-muted, #71717a)', marginBottom: '20px' }}>
                    Please sign in first to proceed with booking a table at {restaurantName}.
                  </p>
                  <button
                    type="button"
                    className="rd-side-booking-submit"
                    style={{ maxWidth: '240px', margin: '0 auto' }}
                    onClick={() =>
                      navigate('/signin', {
                        state: { from: window.location.pathname },
                      })
                    }
                  >
                    Sign In to Proceed
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
        <Footer />
      </main>
    );
  }

  return (
    <div className="rd-page-container" key={id || dining?.id || 'dining-detail'}>
      <div className="rd-wrap">
        {/* ── Photo Grid (Database Images Only) ── */}
        {heroImage && (
          <div className="rd-grid">
            {/* Main hero (Photo 1) */}
            <div
              className="rd-g0 rd-reveal rd-reveal-card"
              style={{ '--reveal-delay': 0, cursor: 'pointer' }}
              onClick={() => setShowAllPhotos(true)}
            >
              <span className="rd-sign">{restaurantName}</span>
              <img src={heroImage} alt={restaurantName} className="rd-hero-img" />
              {gridThumbs.length === 0 && allPhotos.length > 0 && (
                <span className="rd-show-all">▦ Show photo ({allPhotos.length})</span>
              )}
            </div>
            {/* Thumbnails */}
            {gridThumbs.map((img, i) => {
              const isLastThumb = i === gridThumbs.length - 1;
              return (
                <div
                  key={i}
                  className={`rd-thumb rd-g${i + 1} rd-reveal rd-reveal-card${isLastThumb ? ' rd-last-thumb' : ''}`}
                  style={{ '--reveal-delay': i + 1, cursor: 'pointer' }}
                  onClick={() => setShowAllPhotos(true)}
                >
                  <img src={img} alt={`view ${i + 1}`} />
                  {isLastThumb && (
                    <span className="rd-show-all">▦ Show all photos ({allPhotos.length})</span>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* ── Two-column layout ── */}
        <div className="rd-cols">
          <div className="rd-detail-top-grid">
            <div className="rd-header-block rd-header-card rd-reveal">
              <h1 className="rd-header-title">{restaurantName}</h1>

              <div className="rd-header-facts">
                <span className="dining-pill-glass dining-pill-rating">
                  <span className="dining-star-icon">★</span>
                  <span className="dining-rating-num">{Number(rating || 0).toFixed(1)}</span>
                </span>
                {category && <span className="rd-header-fact">{category}</span>}
                {displayPrice && <span className="rd-header-fact">{displayPrice}</span>}
                {time && (
                  <span className={`rd-header-open${isOpen ? '' : ' is-closed'}`}>
                    <span className="rd-pulse-status-dot" />
                    {isOpen ? 'Open' : 'Closed'} · {time}
                  </span>
                )}
              </div>

              <div className="dining-meta-container rd-header-meta-container">
                <div className="dining-meta-item">
                  <svg className="dining-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/>
                    <circle cx="12" cy="9" r="2.5"/>
                  </svg>
                  <span>{address}</span>
                </div>
              </div>

              <div className="rd-btns">
                <button type="button" className="rd-btn" onClick={onDirections}>
                  ➤ Directions
                </button>
                <button
                  type="button"
                  className="rd-btn"
                  onClick={() =>
                    navigator.share
                      ? navigator.share({ title: restaurantName, url: window.location.href })
                      : navigator.clipboard?.writeText(window.location.href)
                  }
                >
                  ⇪ Share
                </button>
                {phoneNo && (
                  <a className="rd-btn" href={`tel:${phoneNo}`} aria-label={`Call ${restaurantName}`}>
                    ☎ Call
                  </a>
                )}
              </div>
            </div>

            <aside className="rd-sidebar rd-booking-sidebar rd-reveal">
              <div className="rd-side-booking-card">
                <h2>Book a table</h2>
                <div className="rd-side-booking-fields">
                  <label className="rd-side-booking-field">
                    <span>Date</span>
                    <input
                      type="date"
                      value={formatIsoDate(date)}
                      min={formatIsoDate(getToday())}
                      onChange={(event) => {
                        if (event.target.value) {
                          setDate(new Date(`${event.target.value}T00:00:00`));
                        }
                      }}
                    />
                  </label>
                  <label className="rd-side-booking-field">
                    <span>Guests</span>
                    <input
                      type="number"
                      min="1"
                      max={maxGuestLimit}
                      step="1"
                      inputMode="numeric"
                      value={guests}
                      placeholder="Enter guests"
                      onChange={(event) => {
                        const value = event.target.value;
                        if (value === '') {
                          setGuests('');
                          return;
                        }
                        const count = Number(value);
                        if (Number.isFinite(count)) {
                          setGuests(String(Math.min(maxGuestLimit, Math.max(1, Math.floor(count)))));
                        }
                      }}
                      onBlur={(event) => {
                        const count = Number(event.target.value);
                        setGuests(String(Math.min(maxGuestLimit, Math.max(1, Math.floor(count) || 1))));
                      }}
                      aria-label="Number of guests"
                    />
                  </label>
                  <button
                    type="button"
                    className="rd-side-booking-submit"
                    onClick={() => openDiningBooking()}
                  >
                    {isOpen || !isToday ? 'Book a table' : (openTimeLabel ? `Book advance table (Opens ${openTimeLabel})` : 'Book a table')}
                  </button>
                </div>
              </div>
            </aside>
          </div>

          <div className="rd-main">
            <div id="rd-menu-section" className="rd-section-block rd-menu-deck-section rd-reveal">
              <div className="rd-menu-heading-row">
                <div>
                  <h2 className="rd-menu-heading">Explore the menu</h2>
                </div>
              </div>
              {menuImages.length > 0 ? (
                <div className="rd-menu-pages-carousel">
                  <div className="rd-menu-pages-track" aria-label="Restaurant menu pages">
                    {menuImages.map((image, index) => (
                      <button
                        key={image}
                        type="button"
                        className="rd-menu-page-card"
                        onClick={() => setPreviewMenuImage(image)}
                        aria-label={`Open menu page ${index + 1}`}
                      >
                        <span className="rd-menu-page-image">
                          <img
                            src={image}
                            alt=""
                            loading="lazy"
                            onError={() => {
                              setBrokenMenuImages((prev) =>
                                prev.includes(image) ? prev : [...prev, image]
                              );
                            }}
                          />
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="rd-menu-empty-state">
                  Digital menu card is currently being updated for this restaurant.
                </p>
              )}
            </div>

            {/* Offers */}
            <div id="rd-offers-section" className="rd-section-block rd-reveal">
              <h2 className="rd-h2">Offers</h2>
              {offersList.length > 0 ? (
                <>
                  <div className={`rd-offers-grid${offersList.length === 1 ? ' is-single' : ''}`}>
                    {offersList.map((offer, index) => {
                    if (index >= 2 && !showAdditionalOffers) return null;
                    const discountMatch = `${offer.title} ${offer.detail}`.match(/(\d+(?:\.\d+)?\s*%|₹\s?\d+(?:\.\d+)?)/i);
                    const hasDiscount = Boolean(discountMatch);
                    const titleHasDiscount = /\d+(?:\.\d+)?\s*%|₹\s?\d+/i.test(offer.title);
                    const discountValue = discountMatch?.[1].replace(/\s+/g, '');
                    const hasRemainingSlots = offer.slotsLeft !== '' && offer.slotsLeft != null;
                    const otherDetail = offer.detail && !/\d+(?:\.\d+)?\s*%|₹\s?\d+/i.test(offer.detail)
                      ? offer.detail
                      : '';
                    const primaryDetail = titleHasDiscount
                      ? offer.timingLabel || offer.validityLabel || 'No booking required'
                      : offer.title;
                    const secondaryDetail = hasRemainingSlots
                      ? `${offer.slotsLeft} slots left`
                      : titleHasDiscount
                        ? otherDetail || 'Valid all day'
                        : offer.validityLabel || otherDetail || 'Valid all day';
                    const eligible = offer.status === 'active' && isOfferEligible(offer.id);
                    return (
                      <article
                        className={`rd-offer-card${selectedOfferId === offer.id ? ' selected' : ''}${eligible ? ' is-clickable' : ''}`}
                        key={offer.id}
                        role={eligible ? 'button' : undefined}
                        tabIndex={eligible ? 0 : undefined}
                        aria-label={eligible ? `Choose ${offer.title} offer` : undefined}
                        onClick={eligible ? () => openDiningBooking(offer.id) : undefined}
                        onKeyDown={eligible ? (event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            openDiningBooking(offer.id);
                          }
                        } : undefined}
                      >
                        <div className="rd-offer-ticket-value">
                          <span>{hasDiscount ? 'FLAT' : 'SPECIAL OFFER'}</span>
                          <strong>{hasDiscount ? `${discountValue} OFF` : offer.title}</strong>
                        </div>
                        <div className="rd-offer-ticket-details">
                          <div>
                            <strong>{primaryDetail}</strong>
                            <span>{secondaryDetail}</span>
                          </div>
                        </div>
                      </article>
                    );
                    })}
                  </div>
                  {offersList.length > 2 && (
                    <button
                      type="button"
                      className="rd-offers-additional-toggle"
                      aria-expanded={showAdditionalOffers}
                      onClick={() => setShowAdditionalOffers((show) => !show)}
                    >
                      <span className="rd-offers-additional-icon">{showAdditionalOffers ? '−' : '+'}</span>
                      <span>Additional offers</span>
                      <span className="rd-offers-additional-rule" />
                      <span className="rd-offers-additional-count">{offersList.length - 2}</span>
                    </button>
                  )}
                </>
              ) : (
                <p style={{ color: '#71717a', padding: '8px 0' }}>
                  No active offers are currently listed for this restaurant.
                </p>
              )}
            </div>

            {/* About & Opening Hours */}
            {(description || visibleDiningHours.length > 0) && (
              <div id="rd-about-section" className="rd-section-block rd-reveal">
                <h2 className="rd-h2">{description ? 'About the restaurant' : 'Opening Hours'}</h2>
                <div className="rd-about-card rd-reveal rd-reveal-card">
                  {description && (
                    <p className="rd-about-narrative">{description}</p>
                  )}
                  {visibleDiningHours.length > 0 && (
                    <div style={{ marginTop: description ? 16 : 0 }}>
                      {description && (
                        <p className="rd-about-narrative-sub" style={{ fontWeight: 700, marginBottom: 8 }}>
                          Opening Hours
                        </p>
                      )}
                      <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 6 }}>
                        {visibleDiningHours.map((h, idx) => {
                          const day = h.day_of_week || h.dayOfWeek || '';
                          const closed = Boolean(h.closed);
                          const open = String(h.open_time || h.opening_time || h.slot_start_time || '').slice(0, 5);
                          const close = String(h.close_time || h.closing_time || h.slot_end_time || '').slice(0, 5);
                          return (
                            <li key={`${day}-${idx}`} style={{ fontSize: 14, color: 'var(--cs-text-primary, #18181b)' }}>
                              <strong>{day}:</strong>{' '}
                              {closed ? 'Closed' : (open && close ? `${open} - ${close}` : 'Open')}
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Customer Ratings & Reviews (Store Style) */}
            <ReviewsSection
              targetId={dining?.eventId || dining?.id || id}
              targetName={restaurantName}
              categoryName="Dining"
              hideInviteStrip
              hideBadge
              allowDelete
              onRatingUpdate={(newAvg, cnt) => {
                setDining((prev) => {
                  if (!prev || (prev.rating === newAvg && prev.reviews === cnt)) return prev;
                  return { ...prev, rating: newAvg, reviews: cnt };
                });
              }}
            />

          </div>
        </div>
      </div>

      {/* ── All Photos Lightbox ── */}
      {showAllPhotos && (
        createPortal(
          <div className="rd-lightbox-overlay" onClick={() => setShowAllPhotos(false)}>
            <div className="rd-lightbox" onClick={e => e.stopPropagation()}>
              <div className="rd-lightbox-header">
                <h3>All Photos — {restaurantName} ({allPhotos.length} photos)</h3>
                <button className="rd-lightbox-close" onClick={() => setShowAllPhotos(false)}>✕</button>
              </div>
              <div className="rd-lightbox-grid">
                {allPhotos.map((img, i) => (
                  <img key={i} src={img} alt={`photo ${i + 1}`} className={`rd-lightbox-img${i === 0 ? ' rd-lightbox-main' : ''}`} />
                ))}
              </div>
            </div>
          </div>,
          document.body,
        )
      )}

      {previewMenuImage && (
        createPortal(
          <div
            className="rd-menu-simple-popup-overlay"
            onClick={() => setPreviewMenuImage(null)}
          >
            <button
              type="button"
              className="rd-menu-simple-popup-close rd-menu-preview-close"
              onClick={() => setPreviewMenuImage(null)}
              aria-label="Close menu preview"
            >
              ✕
            </button>
            <div
              className="rd-menu-simple-popup-content"
              role="dialog"
              aria-modal="true"
              aria-label="Full menu preview"
              onClick={(event) => event.stopPropagation()}
            >
              <img
                src={previewMenuImage}
                alt={`${restaurantName} full menu`}
                className="rd-menu-simple-popup-img"
              />
            </div>
          </div>,
          document.body,
        )
      )}

      <Footer />
    </div>
  );
}

export default Diningdetail;
