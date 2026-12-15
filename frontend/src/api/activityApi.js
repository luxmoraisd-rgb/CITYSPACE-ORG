import axiosInstance, { vendorAxiosInstance } from './axios';
import {
  formatIsoOrDisplayDate,
  isPresentOrFutureEvent,
} from '../utils/eventSchedule';
import { extractCityName, matchesCityLocation } from '../utils/location';

const parseLocalDate = (rawDate = '') => {
  if (!rawDate) return null;
  const isoMatch = String(rawDate).trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    return new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]));
  }
  const parsed = new Date(rawDate);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const isSameCalendarDay = (a, b) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

const inferActivityDays = (rawDate = '', rawDay = '') => {
  const result = new Set();
  const dayText = String(rawDay || '').toLowerCase();
  if (dayText.includes('sat') || dayText.includes('sun')) {
    result.add('weekend');
  }

  const parsed = parseLocalDate(rawDate);
  if (parsed) {
    const today = new Date();
    const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);

    if (isSameCalendarDay(parsed, today)) result.add('today');
    if (isSameCalendarDay(parsed, tomorrow)) result.add('tomorrow');
    const dow = parsed.getDay();
    if (dow === 0 || dow === 6) result.add('weekend');
  }

  return Array.from(result);
};

const parseTagsList = (rawTags, category) => {
  if (Array.isArray(rawTags)) {
    return rawTags.map((t) => String(t).trim()).filter(Boolean);
  }
  if (typeof rawTags === 'string' && rawTags.trim()) {
    return rawTags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
  }
  return category ? [category] : [];
};

const getCategoryEmoji = (categoryName = '') => {
  const lower = String(categoryName).toLowerCase();
  if (lower.includes('water')) return '🌊';
  if (lower.includes('theme') || lower.includes('amusement')) return '🎢';
  if (lower.includes('workshop') || lower.includes('art')) return '🎨';
  if (lower.includes('game') || lower.includes('arcade') || lower.includes('vr')) return '🎮';
  if (lower.includes('kid')) return '🧸';
  if (lower.includes('adventure') || lower.includes('trek') || lower.includes('zipline')) return '🧗';
  if (lower.includes('comedy')) return '🎤';
  if (lower.includes('music')) return '🎵';
  if (lower.includes('fitness') || lower.includes('sport')) return '🏃';
  return '🎯';
};

export const mapDatabaseEvent = (activity = {}) => {
  if (!activity) return null;

  const id = String(activity.id ?? activity.eventId ?? '');
  const title = activity.name || activity.title || activity.eventName || '';
  const category = activity.category || activity.categoryName || '';
  const venue = activity.venue || activity.location || '';
  const location = activity.location || activity.venue || '';
  const description = activity.description || '';
  const image = activity.image || '';
  const price = activity.price != null ? Number(activity.price) : 0;
  const rawRating = activity.rating != null ? Number(activity.rating) : 0;
  const rating = Number.isFinite(rawRating) ? rawRating : 0;
  const rawReviews = activity.reviewCount != null ? Number(activity.reviewCount) : 0;
  const reviewCount = Number.isFinite(rawReviews) ? rawReviews : 0;
  const distance = activity.distance != null && activity.distance !== '' ? Number(activity.distance) : null;
  const rawDate = activity.date || activity.eventDate || '';
  const day = activity.day || '';
  const duration = activity.duration || '';
  const isFixed = ['theme park', 'water park', 'amusement'].some((k) =>
    category.toLowerCase().includes(k)
  );
  const derivedTags = parseTagsList(activity.tags, category);

  return {
    id,
    eventId: id,
    vendorId: activity.vendorId || '',
    title,
    name: title,
    category,
    categoryName: category,
    venue,
    location,
    image,
    images: image ? [image] : [],
    price,
    priceLabel: price > 0 ? `₹${price} onwards` : 'Free Entry',
    rating,
    reviewCount,
    description,
    badge: activity.badge || '',
    badgeColor: activity.badgeColor || '#6366f1',
    rawDate,
    eventDate: rawDate,
    date: rawDate ? formatIsoOrDisplayDate(rawDate) : '',
    day,
    dayCount: activity.days ?? null,
    duration,
    timings: duration || (isFixed ? '10:00 AM – 07:30 PM' : 'Scheduled Slot'),
    distance,
    days: inferActivityDays(rawDate, day),
    tags: derivedTags,
    hasVip: ['theme park', 'water park', 'music', 'theatre', 'comedy', 'adventures'].some((k) =>
      category.toLowerCase().includes(k)
    ),
    isFixedTiming: isFixed,
  };
};

const normalizeActivityList = (rawList, options = {}) => {
  const list = Array.isArray(rawList) ? rawList : [];
  const filteredByDate = list.filter((item) => {
    const d = item?.date || item?.eventDate;
    if (!d) return true;
    return isPresentOrFutureEvent({ eventDate: d, date: d });
  });

  const mapped = filteredByDate.map(mapDatabaseEvent).filter(Boolean);

  if (options.location && String(options.location).trim() && !options.ignoreLocationFilter) {
    return mapped.filter(
      (item) =>
        matchesCityLocation(item.location, options.location) ||
        matchesCityLocation(item.venue, options.location)
    );
  }

  return mapped;
};

export const getAllActivities = async (options = {}) => {
  const [res, tiersRes] = await Promise.all([
    axiosInstance.get('/activities'),
    getAllActivityTicketCategories(),
  ]);
  const mapped = normalizeActivityList(res.data, options);
  return attachStartingPricesFromTiers(mapped, tiersRes);
};

export const getActivityById = async (activityId) => {
  if (!activityId) throw new Error('Activity ID is required');
  const res = await axiosInstance.get(`/activities/${encodeURIComponent(activityId)}`);
  return mapDatabaseEvent(res.data);
};

// ==================== VENDOR-ADDED ACTIVITY DETAILS (/vendor-api) ====================

const formatSlotTime12h = (timeStr = '') => {
  if (!timeStr) return '';
  const match = String(timeStr).trim().match(/^(\d{1,2}):(\d{2})/);
  if (!match) return String(timeStr);
  let h = Number(match[1]);
  const m = match[2];
  const period = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${String(h).padStart(2, '0')}:${m} ${period}`;
};

export const getActivityVendorDetails = async (activityId) => {
  if (!activityId) return null;
  try {
    const res = await vendorAxiosInstance.get(`/activities/add/${encodeURIComponent(activityId)}`);
    return res.data || null;
  } catch {
    return null;
  }
};

export const getActivitySlots = async (activityId) => {
  if (!activityId) return [];
  try {
    const res = await vendorAxiosInstance.get(`/activities/slots/activity/${encodeURIComponent(activityId)}`);
    const list = Array.isArray(res.data) ? res.data : [];
    return list.map((s) => ({
      slotId: s.slotId,
      activityId: s.activityId,
      slotDate: s.slotDate ? String(s.slotDate).slice(0, 10) : '',
      startTime: s.startTime || '',
      endTime: s.endTime || '',
      label: s.startTime
        ? s.endTime && s.endTime !== s.startTime
          ? `${formatSlotTime12h(s.startTime)} – ${formatSlotTime12h(s.endTime)}`
          : formatSlotTime12h(s.startTime)
        : '',
      capacity: s.capacity ?? null,
      availableSeats: s.availableSeats ?? s.capacity ?? null,
      status: s.status || 'ACTIVE',
    }));
  } catch {
    return [];
  }
};

export const getActivityPolicies = async (activityId) => {
  if (!activityId) return null;
  try {
    const res = await vendorAxiosInstance.get(`/activities/policies/${encodeURIComponent(activityId)}`);
    return res.data || null;
  } catch {
    return null;
  }
};

export const getActivityOffers = async (activityId) => {
  if (!activityId) return [];
  try {
    const res = await vendorAxiosInstance.get(`/activities/offers/activity/${encodeURIComponent(activityId)}`);
    return Array.isArray(res.data) ? res.data : [];
  } catch {
    return [];
  }
};

export const getActivityImages = async (activityId) => {
  if (!activityId) return [];
  try {
    const res = await vendorAxiosInstance.get(`/activities/images/activity/${encodeURIComponent(activityId)}`);
    const list = Array.isArray(res.data) ? res.data : [];
    return list.map((img) => img?.imageUrl).filter(Boolean);
  } catch {
    return [];
  }
};

export const getActivityTicketCategories = async (activityId) => {
  if (!activityId) return [];
  try {
    const res = await vendorAxiosInstance.get(`/activities/ticket-categories/activity/${encodeURIComponent(activityId)}`);
    const list = Array.isArray(res.data) ? res.data : [];
    return list
      .map((item) => ({
        id: item.id,
        activityId: item.activityId || activityId,
        activityName: item.activityName || '',
        tier: item.tier || '',
        price: item.price != null ? Number(item.price) : 0,
        capacity: item.capacity != null ? Number(item.capacity) : null,
        availableCapacity: item.availableCapacity != null
          ? Number(item.availableCapacity)
          : item.capacity != null ? Number(item.capacity) : null,
        perks: item.perks || '',
      }))
      .filter((item) => item.tier)
      .sort((a, b) => a.price - b.price);
  } catch {
    return [];
  }
};

export const getAllActivityTicketCategories = async () => {
  try {
    const res = await vendorAxiosInstance.get('/activities/ticket-categories');
    return Array.isArray(res.data) ? res.data : [];
  } catch {
    return [];
  }
};

const attachStartingPricesFromTiers = (activities = [], ticketCategories = []) => {
  if (!Array.isArray(ticketCategories) || ticketCategories.length === 0) return activities;
  const minPriceByActivity = new Map();
  ticketCategories.forEach((tc) => {
    const actId = String(tc?.activityId || '');
    const p = tc?.price != null ? Number(tc.price) : NaN;
    if (!actId || !Number.isFinite(p)) return;
    if (!minPriceByActivity.has(actId) || p < minPriceByActivity.get(actId)) {
      minPriceByActivity.set(actId, p);
    }
  });
  return activities.map((act) => {
    const tierMin = minPriceByActivity.get(String(act.id || ''));
    if (tierMin == null || Number(act.price || 0) > 0) return act;
    return {
      ...act,
      price: tierMin,
      priceLabel: tierMin > 0 ? `₹${tierMin} onwards` : 'Free Entry',
    };
  });
};

export const getActivityFullDetails = async (activityId) => {
  const base = await getActivityById(activityId);
  if (!base) return null;

  const [vendorRes, slotsRes, policiesRes, offersRes, imagesRes, tiersRes] = await Promise.allSettled([
    getActivityVendorDetails(activityId),
    getActivitySlots(activityId),
    getActivityPolicies(activityId),
    getActivityOffers(activityId),
    getActivityImages(activityId),
    getActivityTicketCategories(activityId),
  ]);

  const vendorDetails = vendorRes.status === 'fulfilled' ? vendorRes.value : null;
  const slots = slotsRes.status === 'fulfilled' && Array.isArray(slotsRes.value) ? slotsRes.value : [];
  const policies = policiesRes.status === 'fulfilled' ? policiesRes.value : null;
  const offers = offersRes.status === 'fulfilled' && Array.isArray(offersRes.value)
    ? offersRes.value.filter((o) => !o?.status || String(o.status).toUpperCase() === 'ACTIVE')
    : [];
  const galleryImages = imagesRes.status === 'fulfilled' && Array.isArray(imagesRes.value) ? imagesRes.value : [];
  const ticketCategories = tiersRes.status === 'fulfilled' && Array.isArray(tiersRes.value) ? tiersRes.value : [];
  const minTierPrice = ticketCategories.length > 0
    ? Math.min(...ticketCategories.map((t) => Number(t.price ?? 0)))
    : null;
  const resolvedPrice =
    minTierPrice != null && !(Number(base.price) > 0)
      ? minTierPrice
      : base.price;

  const mergedImages = [...new Set([base.image, ...galleryImages].filter(Boolean))];

  return {
    ...base,
    price: resolvedPrice,
    priceLabel: resolvedPrice > 0 ? `₹${resolvedPrice} onwards` : 'Free Entry',
    vendorId: vendorDetails?.vendorId || base.vendorId || '',
    image: mergedImages[0] || base.image,
    images: mergedImages,
    minParticipants: vendorDetails?.minParticipants ?? null,
    maxParticipants: vendorDetails?.maxParticipants ?? null,
    meetingPoint: vendorDetails?.meetingPoint || '',
    locationType: vendorDetails?.locationType || '',
    slots,
    ticketCategories,
    highlights:
      Array.isArray(policies?.inclusions) && policies.inclusions.length > 0
        ? policies.inclusions
        : base.highlights || [],
    guidelines:
      Array.isArray(policies?.guidelines) && policies.guidelines.length > 0
        ? policies.guidelines
        : [],
    freeCancellationHours: policies?.freeCancellationHours ?? null,
    refundPercentage: policies?.refundPercentage ?? null,
    offers,
  };
};

export const searchActivities = async (keyword = '', options = {}) => {
  if (!keyword || !String(keyword).trim()) {
    return getAllActivities(options);
  }
  const res = await axiosInstance.get('/activities/search', {
    params: { keyword: String(keyword).trim() },
  });
  return normalizeActivityList(res.data, options);
};

export const filterByCategory = async (categoryName = '', options = {}) => {
  if (!categoryName || categoryName.toLowerCase() === 'all') {
    return getAllActivities(options);
  }
  const res = await axiosInstance.get('/activities/filter/category', {
    params: { category: categoryName.trim() },
  });
  return normalizeActivityList(res.data, options);
};

export const filterActivitiesByLocationPriceDate = async ({
  location,
  maxPrice,
  date,
} = {}, options = {}) => {
  const params = {};
  if (location && String(location).trim()) params.location = String(location).trim();
  if (maxPrice !== undefined && maxPrice !== null && maxPrice !== '') params.maxPrice = maxPrice;
  if (date && String(date).trim()) params.date = String(date).trim();

  const res = await axiosInstance.get('/activities/filter', { params });
  return normalizeActivityList(res.data, { ...options, ignoreLocationFilter: true });
};

export const filterActivitiesByDateRange = async (startDate, endDate, options = {}) => {
  const res = await axiosInstance.get('/activities/filter/date-range', {
    params: { startDate, endDate },
  });
  return normalizeActivityList(res.data, options);
};

export const filterActivitiesByDistance = async (maxDistance = 5, options = {}) => {
  const res = await axiosInstance.get('/activities/filter/distance', {
    params: { maxDistance },
  });
  return normalizeActivityList(res.data, options);
};

export const filterActivitiesByTag = async (tag, options = {}) => {
  const res = await axiosInstance.get('/activities/filter/tag', {
    params: { tag },
  });
  return normalizeActivityList(res.data, options);
};

export const getActivityCategories = async (_latitude, _longitude, _radius, location) => {
  const activeCity = extractCityName(location, 'Chennai');
  const [catsRes, actsRes, allActsRes] = await Promise.allSettled([
    axiosInstance.get('/activities/categories'),
    getAllActivities({ location: activeCity }),
    getAllActivities({ ignoreLocationFilter: true }),
  ]);

  const activities =
    actsRes.status === 'fulfilled' && Array.isArray(actsRes.value) && actsRes.value.length > 0
      ? actsRes.value
      : (allActsRes.status === 'fulfilled' && Array.isArray(allActsRes.value) ? allActsRes.value : []);

  const globalActivities =
    allActsRes.status === 'fulfilled' && Array.isArray(allActsRes.value) ? allActsRes.value : [];

  const rawCategories =
    catsRes.status === 'fulfilled' && Array.isArray(catsRes.value?.data)
      ? catsRes.value.data
      : [];

  const categoryNames =
    rawCategories.length > 0
      ? rawCategories.filter(Boolean)
      : [...new Set(activities.map((a) => a.category).filter(Boolean))];

  return categoryNames.map((name, idx) => {
    // 1. Prefer category image from the active city
    const localMatch = activities.find(
      (item) => (item.category || '').toLowerCase() === String(name).toLowerCase() && item.image
    );
    // 2. Fallback to global match if active city doesn't have an image for this specific category
    const fallbackMatch = localMatch || globalActivities.find(
      (item) => (item.category || '').toLowerCase() === String(name).toLowerCase() && item.image
    );

    return {
      id: `cat-${idx}-${String(name).toLowerCase().replace(/\s+/g, '-')}`,
      name,
      emoji: getCategoryEmoji(name),
      image: fallbackMatch?.image || '',
    };
  });
};

export const getPopularActivities = async (options = {}) => {
  const activities = await getAllActivities(options);
  return [...activities].sort((a, b) => (b.rating || 0) - (a.rating || 0));
};

export const getWeekendActivities = async (options = {}) => {
  const activities = await getAllActivities(options);
  return activities.filter((a) => Array.isArray(a.days) && a.days.includes('weekend'));
};

const splitBannerTitle = (title = '') => {
  const words = String(title).trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return { titleLine1: '', titleLine2: '', titleLine3: '' };
  if (words.length === 1) return { titleLine1: words[0], titleLine2: '', titleLine3: '' };
  if (words.length === 2) return { titleLine1: words[0], titleLine2: words[1], titleLine3: '' };
  return {
    titleLine1: words[0],
    titleLine2: words[1],
    titleLine3: words.slice(2).join(' '),
  };
};

export const fetchActivityBanners = async (options = {}) => {
  const [activitiesRes, bannersRes] = await Promise.allSettled([
    getAllActivities(options),
    axiosInstance.get('/home/banners'),
  ]);

  const activities =
    activitiesRes.status === 'fulfilled' && Array.isArray(activitiesRes.value)
      ? activitiesRes.value
      : [];

  if (activities.length > 0) {
    return activities.slice(0, 5).map((act) => {
      const lines = splitBannerTitle(act.title);
      return {
        id: act.id,
        category: act.category,
        ...lines,
        subTitle: act.badge || act.category || act.venue,
        hasSplash: Boolean(act.badge),
        description: act.description,
        bgImage: act.image,
        cardImage: act.image,
      };
    });
  }

  const rawBanners =
    bannersRes.status === 'fulfilled' && Array.isArray(bannersRes.value?.data)
      ? bannersRes.value.data
      : [];

  return rawBanners.map((b) => {
    const lines = splitBannerTitle(b.title);
    return {
      id: b.id,
      category: '',
      ...lines,
      subTitle: b.subtitle || '',
      hasSplash: false,
      description: b.description || '',
      bgImage: b.image || '',
      cardImage: b.image || '',
    };
  });
};

export const filterActivities = async (filterCriteria = {}, options = {}) => {
  let result;

  if (filterCriteria.search) {
    result = await searchActivities(filterCriteria.search, options);
  } else if (filterCriteria.category) {
    result = await filterByCategory(filterCriteria.category, options);
  } else if (filterCriteria.location || filterCriteria.maxPrice != null || filterCriteria.date) {
    result = await filterActivitiesByLocationPriceDate(
      {
        location: filterCriteria.location,
        maxPrice: filterCriteria.maxPrice,
        date: filterCriteria.date,
      },
      options
    );
  } else {
    result = await getAllActivities(options);
  }

  if (Array.isArray(filterCriteria.days) && filterCriteria.days.length > 0) {
    const wanted = filterCriteria.days.map((d) => String(d).toLowerCase());
    result = result.filter(
      (a) => Array.isArray(a.days) && a.days.some((d) => wanted.includes(String(d).toLowerCase()))
    );
  }

  if (Array.isArray(filterCriteria.distances) && filterCriteria.distances.length > 0) {
    const maxDist = Math.max(...filterCriteria.distances);
    result = result.filter((a) => typeof a.distance === 'number' && a.distance <= maxDist);
  }

  if (Array.isArray(filterCriteria.tags) && filterCriteria.tags.length > 0) {
    const wantedTags = filterCriteria.tags.map((t) => String(t).toLowerCase());
    result = result.filter(
      (a) =>
        wantedTags.includes((a.category || '').toLowerCase()) ||
        (Array.isArray(a.tags) && a.tags.some((t) => wantedTags.includes(String(t).toLowerCase())))
    );
  }

  if (Array.isArray(filterCriteria.priceRanges) && filterCriteria.priceRanges.length > 0) {
    result = result.filter((a) => {
      const p = Number(a.price || 0);
      return filterCriteria.priceRanges.some((pr) => {
        if (pr === 'under-500') return p < 500;
        if (pr === '500-1000') return p >= 500 && p <= 1000;
        if (pr === 'above-1000') return p > 1000;
        return true;
      });
    });
  }

  if (filterCriteria.sortBy === 'rating-desc') {
    result.sort((a, b) => (b.rating || 0) - (a.rating || 0));
  } else if (filterCriteria.sortBy === 'price-asc') {
    result.sort((a, b) => (a.price || 0) - (b.price || 0));
  } else if (filterCriteria.sortBy === 'price-desc') {
    result.sort((a, b) => (b.price || 0) - (a.price || 0));
  } else if (filterCriteria.sortBy === 'distance-asc') {
    result.sort((a, b) => (a.distance ?? Number.MAX_SAFE_INTEGER) - (b.distance ?? Number.MAX_SAFE_INTEGER));
  }

  return result;
};

// ==================== ACTIVITY BOOKINGS (/api/activity-bookings) ====================

const normalizeActivityPaymentMethod = (method = '') => {
  const upper = String(method || '').trim().toUpperCase();
  if (upper === 'UPI' || upper.includes('UPI')) return 'UPI';
  if (upper === 'CARD' || upper.includes('CARD')) return 'CARD';
  if (upper === 'PAY_AT_VENUE' || upper === 'VENUE' || upper.includes('VENUE') || upper === 'COD') {
    return 'PAY_AT_VENUE';
  }
  return upper || 'UPI';
};

export const createActivityBooking = async (bookingData = {}) => {
  const paymentMethod = normalizeActivityPaymentMethod(bookingData.paymentMethod);
  const rawPhone = String(bookingData.attendeePhone || bookingData.phone || '').replace(/\D/g, '');
  const payload = {
    userId: String(bookingData.userId || bookingData.createdBy || '').trim(),
    activityId: String(bookingData.activityId || bookingData.eventId || bookingData.id || '').trim(),
    vendorId: String(bookingData.vendorId || 'VND001').trim(),
    bookingDate: String(bookingData.bookingDate || '').trim(),
    slotId: String(bookingData.slotId || bookingData.selectedShowtime || bookingData.time || 'DEFAULT').trim(),
    ticketCategoryId: String(bookingData.ticketCategoryId || '').trim(),
    numberOfGuests: Number(bookingData.numberOfGuests ?? bookingData.ticketCount ?? 1),
    attendeeName: String(bookingData.attendeeName || bookingData.userName || bookingData.fullName || '').trim(),
    attendeeEmail: String(bookingData.attendeeEmail || bookingData.userEmail || bookingData.email || '').trim(),
    attendeePhone: rawPhone,
    specialRequests: String(bookingData.specialRequests || '').trim(),
    promoCode: String(bookingData.promoCode || '').trim(),
    paymentMethod,
    paymentApp: paymentMethod === 'UPI' ? String(bookingData.paymentApp || 'gpay').trim() : '',
    upiId: paymentMethod === 'UPI' ? String(bookingData.upiId || '').trim() : '',
    totalAmount: Number(bookingData.totalAmount ?? bookingData.amount ?? 0),
  };

  const res = await axiosInstance.post('/activity-bookings', payload);
  return res.data;
};

export const getActivityBookingById = async (bookingId) => {
  if (!bookingId) throw new Error('Booking ID is required');
  const res = await axiosInstance.get(`/activity-bookings/${encodeURIComponent(bookingId)}`);
  return res.data;
};

export const getActivityBookingsByUserId = async (userId) => {
  if (!userId) throw new Error('User ID is required');
  const res = await axiosInstance.get(`/activity-bookings/user/${encodeURIComponent(userId)}`);
  return Array.isArray(res.data) ? res.data : [];
};

export const cancelActivityBooking = async (bookingId) => {
  if (!bookingId) throw new Error('Booking ID is required');
  const res = await axiosInstance.patch(`/activity-bookings/${encodeURIComponent(bookingId)}/cancel`);
  return res.data;
};

// ==================== CONFIRMATIONS & MY BOOKINGS ====================

export const confirmActivityBooking = async (bookingId) => {
  if (!bookingId) throw new Error('Booking ID is required');
  const res = await axiosInstance.get(`/booking-confirmations/${encodeURIComponent(bookingId)}`);
  return res.data;
};

export const getMyActivityBookings = async (userId) => {
  if (!userId) throw new Error('User ID is required');
  const res = await axiosInstance.get(`/my-bookings/${encodeURIComponent(userId)}`);
  return res.data;
};

export const getMyActivityBookingById = async (userId, bookingId) => {
  if (!userId || !bookingId) throw new Error('User ID and Booking ID are required');
  const res = await axiosInstance.get(
    `/my-bookings/${encodeURIComponent(userId)}/${encodeURIComponent(bookingId)}`
  );
  return res.data;
};

// ==================== TIMING HELPERS ====================

export const DEFAULT_TIME_SLOTS = [
  '10:00 AM',
  '12:30 PM',
  '03:00 PM',
  '05:30 PM',
  '08:00 PM',
  '10:00 PM',
];

export const isFixedTimingActivity = (activity) => {
  if (!activity) return false;
  if (typeof activity.isFixedTiming === 'boolean') return activity.isFixedTiming;
  const category = (activity.category || activity.categoryName || '').toLowerCase();
  return ['theme park', 'water park', 'amusement'].some((cat) => category.includes(cat));
};

export const getActivityTimingMeta = (activity) => {
  if (!activity) {
    return {
      isFixed: false,
      detailHeader: 'DATE & TIME',
      timings: '10:00 AM – 07:30 PM',
      duration: '2 Hours',
    };
  }
  const isFixed = isFixedTimingActivity(activity);
  const timings = activity.timings || activity.duration || (isFixed ? '10:00 AM – 07:30 PM' : '08:00 PM');
  const duration = activity.duration || (isFixed ? 'Full Day Access' : '2 Hours');
  return {
    isFixed,
    detailHeader: isFixed ? 'OPERATING HOURS' : 'DATE & TIME',
    timings,
    duration,
  };
};

export const hasVipAccess = (activity) => {
  if (!activity) return false;
  if (typeof activity.hasVip === 'boolean') return activity.hasVip;
  const category = (activity.category || activity.categoryName || '').toLowerCase();
  return ['theme park', 'water park', 'music', 'theatre', 'comedy', 'adventures'].some((cat) =>
    category.includes(cat)
  );
};

export default {
  mapDatabaseEvent,
  getAllActivities,
  getActivityById,
  getActivityVendorDetails,
  getActivitySlots,
  getActivityPolicies,
  getActivityOffers,
  getActivityImages,
  getActivityTicketCategories,
  getAllActivityTicketCategories,
  getActivityFullDetails,
  searchActivities,
  filterByCategory,
  filterActivitiesByLocationPriceDate,
  filterActivitiesByDateRange,
  filterActivitiesByDistance,
  filterActivitiesByTag,
  getActivityCategories,
  getPopularActivities,
  getWeekendActivities,
  fetchActivityBanners,
  filterActivities,
  createActivityBooking,
  getActivityBookingById,
  getActivityBookingsByUserId,
  cancelActivityBooking,
  confirmActivityBooking,
  getMyActivityBookings,
  getMyActivityBookingById,
  DEFAULT_TIME_SLOTS,
  isFixedTimingActivity,
  getActivityTimingMeta,
  hasVipAccess,
};
