import axiosInstance, { vendorAxiosInstance } from './axios';
import {
  formatIsoOrDisplayDate,
  formatTimeSlot,
  getUpcomingDateDisplay,
  getUpcomingIsoDate,
  isPresentOrFutureEvent,
  parseSingleConcreteDate,
  toIsoDateString,
} from '../utils/eventSchedule';
import { matchesCityLocation } from '../utils/location';
import playBannerImg from '../Assets/play banner.jpg';

const CITY_COORDINATES = {
  chennai: { latitude: 13.0827, longitude: 80.2707 },
  bengaluru: { latitude: 12.9716, longitude: 77.5946 },
  bangalore: { latitude: 12.9716, longitude: 77.5946 },
  hyderabad: { latitude: 17.385, longitude: 78.4867 },
  mumbai: { latitude: 19.076, longitude: 72.8777 },
  delhi: { latitude: 28.6139, longitude: 77.209 },
  'new delhi': { latitude: 28.6139, longitude: 77.209 },
};

const SPORT_FALLBACK_IMAGES = {
  badminton: playBannerImg,
  'turf-football': playBannerImg,
  'box-cricket': playBannerImg,
  pickleball: playBannerImg,
  swimming: playBannerImg,
  bowling: playBannerImg,
  gaming: playBannerImg,
  vr: playBannerImg,
  adventure: playBannerImg,
  'escape-room': playBannerImg,
  default: playBannerImg,
};

const normalizeCityName = (rawLocation = '') => {
  if (!rawLocation || typeof rawLocation !== 'string') return 'Chennai';
  const parts = rawLocation.split(',').map((p) => p.trim()).filter(Boolean);
  return parts.length > 1 ? parts[parts.length - 1] : parts[0] || 'Chennai';
};

const resolveLocationQueryParams = (options = {}) => {
  let storedLocation = 'Chennai';
  let storedCoords = { latitude: null, longitude: null };
  let storedUserId = null;

  if (typeof window !== 'undefined') {
    try {
      const rawLoc = window.localStorage.getItem('cityspace_location');
      if (rawLoc) {
        const parsed = JSON.parse(rawLoc);
        if (parsed?.selectedLocation) storedLocation = parsed.selectedLocation;
        if (
          typeof parsed?.coordinates?.latitude === 'number' &&
          typeof parsed?.coordinates?.longitude === 'number'
        ) {
          storedCoords = {
            latitude: parsed.coordinates.latitude,
            longitude: parsed.coordinates.longitude,
          };
        }
      } else {
        const legacyLoc = window.localStorage.getItem('cityspace_selected_location');
        if (legacyLoc) storedLocation = legacyLoc;
      }

      const rawUser = window.localStorage.getItem('cityspace_user');
      if (rawUser) {
        const parsedUser = JSON.parse(rawUser);
        storedUserId = parsedUser?.userId || parsedUser?.id || null;
      }
    } catch {
      // Ignore storage access errors
    }
  }

  const location = normalizeCityName(options.location || storedLocation);
  const cityKey = location.toLowerCase();
  const cityFallbackCoords = CITY_COORDINATES[cityKey] || null;

  const hasExplicitCoords =
    typeof options.latitude === 'number' &&
    Number.isFinite(options.latitude) &&
    typeof options.longitude === 'number' &&
    Number.isFinite(options.longitude);

  const hasStoredCoords =
    typeof storedCoords.latitude === 'number' &&
    Number.isFinite(storedCoords.latitude) &&
    typeof storedCoords.longitude === 'number' &&
    Number.isFinite(storedCoords.longitude);

  const useStoredCoords =
    !hasExplicitCoords &&
    hasStoredCoords &&
    (!options.location || normalizeCityName(storedLocation).toLowerCase() === cityKey);

  const coords = hasExplicitCoords
    ? { latitude: options.latitude, longitude: options.longitude }
    : useStoredCoords
      ? storedCoords
      : cityFallbackCoords;

  const params = {
    location,
    radius: typeof options.radius === 'number' ? options.radius : 50,
  };

  if (coords) {
    params.latitude = coords.latitude;
    params.longitude = coords.longitude;
  }

  const userId = options.userId || storedUserId;
  if (userId) {
    params.userId = userId;
  }

  return params;
};

const normalizeSportKey = (value = '') => {
  const text = String(value)
    .toLowerCase()
    .trim()
    .replace(/[_\s]+/g, '-');

  if (!text) return '';

  if (text.includes('badminton')) return 'badminton';
  if (text.includes('pickleball')) return 'pickleball';
  if (text.includes('snooker')) return 'snooker';
  if (text.includes('basketball')) return 'basketball';
  if (text.includes('squash')) return 'squash';
  if (text.includes('tennis')) return 'tennis';

  if (text.includes('cricket')) {
    return text.includes('box') ? 'box-cricket' : 'cricket';
  }

  if (text.includes('football')) {
    return text.includes('turf') ? 'turf-football' : 'football';
  }

  return text;
};

const inferPlaySportMeta = (item = {}) => {

  const rawSport =
    item.category ||
    item.sportName ||
    item.sport ||
    item.subcategoryName ||
    '';

  const sport = normalizeSportKey(rawSport);

  const sportDetails = {
    badminton: ['Badminton', '🏸'],
    tennis: ['Tennis', '🎾'],
    cricket: ['Cricket', '🏏'],
    'box-cricket': ['Box Cricket', '🏏'],
    snooker: ['Snooker', '🎱'],
    basketball: ['Basketball', '🏀'],
    football: ['Football', '⚽'],
    'turf-football': ['Turf Football', '⚽'],
    pickleball: ['Pickleball', '🏓'],
    squash: ['Squash', '🎾'],
  };

  const details = sportDetails[sport];

  return {
    sport: sport || 'indoor-games',
    sportName: details?.[0] || rawSport || 'Indoor Games',
    sportIcon: details?.[1] || '🎮',
  };
};

const normalizeReviewItem = (r = {}, idx = 0) => ({
  id: r.reviewId || r.id || idx + 1,
  name: r.userName || r.name || 'Customer',
  rating: Number(r.rating ?? 0),
  date: r.createdAt ? formatIsoOrDisplayDate(String(r.createdAt).slice(0, 10)) : (r.date || 'Recent'),
  comment: r.reviewComment || r.comment || '',
});

const formatTodayHoursFromAvailability = (rawAvailability) => {
  if (!rawAvailability) return { timing: '', todayHoursLabel: '', operatingHours: null };
  let parsed = rawAvailability;
  if (typeof rawAvailability === 'string') {
    try {
      parsed = JSON.parse(rawAvailability);
    } catch {
      return { timing: '', todayHoursLabel: '', operatingHours: null };
    }
  }
  if (!parsed || typeof parsed !== 'object') {
    return { timing: '', todayHoursLabel: '', operatingHours: null };
  }

  const dayIndex = new Date().getDay(); // 0=Sun..6=Sat
  const shortDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const targetShort = shortDays[dayIndex];

  let entry = null;
  if (Array.isArray(parsed)) {
    entry = parsed.find((item) => {
      const key = String(item?.day || item?.dayOfWeek || '').trim().slice(0, 3).toLowerCase();
      return key === targetShort.toLowerCase();
    });
  } else {
    const matchedKey = Object.keys(parsed).find(
      (k) => String(k || '').trim().slice(0, 3).toLowerCase() === targetShort.toLowerCase()
    );
    if (matchedKey) entry = parsed[matchedKey];
  }

  if (!entry || typeof entry !== 'object') {
    return { timing: '', todayHoursLabel: '', operatingHours: parsed };
  }

  if (entry.closed) {
    return { timing: 'Closed Today', todayHoursLabel: 'Closed Today', operatingHours: parsed };
  }

  const openStr = formatTimeSlot(entry.open || entry.openTime || '');
  const closeStr = formatTimeSlot(entry.close || entry.closeTime || '');
  if (!openStr || !closeStr) {
    return { timing: '', todayHoursLabel: '', operatingHours: parsed };
  }

  const range = `${openStr} - ${closeStr}`;
  return {
    timing: range,
    todayHoursLabel: `Open Today • ${range}`,
    operatingHours: parsed,
  };
};

export const mapPlayVenue = (item = {}) => {
  if (!item) return null;

  const id = String(item.id || item.eventId || '');
  const title = item.name || item.venueName || item.title || item.eventName || 'Sports Arena';
 const sportMeta = inferPlaySportMeta(item);
  const priceNum = Number(item.startingPrice ?? item.priceNum ?? item.eventPrice ?? item.price ?? 0);
  const imageList = (Array.isArray(item.eventImages)
    ? item.eventImages.filter(Boolean)
    : typeof item.eventImages === 'string' && item.eventImages.trim().startsWith('[')
      ? (() => { try { return JSON.parse(item.eventImages); } catch { return []; } })()
      : Array.isArray(item.images)
        ? item.images.filter(Boolean)
        : []).map(normalizePhotoUrl).filter(Boolean);
  const primaryImage = normalizePhotoUrl(
    item.image ||
    item.imageUrl ||
    imageList[0] ||
    item.eventImage ||
    ''
  );
  const locationText =
    typeof item.location === 'string'
      ? item.location
      : item.eventLocation || item.location?.address || '';
  const ratingVal = Number(item.rating);
  const ratingStr = Number.isFinite(ratingVal) ? ratingVal.toFixed(1) : '0.0';
  const formattedTime = item.nextSlot || (item.eventTime ? formatTimeSlot(item.eventTime) : '');
  const reviews = Array.isArray(item.reviews) ? item.reviews.map(normalizeReviewItem) : [];
  const hoursInfo = formatTodayHoursFromAvailability(item.operatingHours || item.weeklyAvailability);

  return {
    ...item,
    id,
    eventId: id,
    vendorId: item.vendorId || '',
    title,
    name: title,
    venueName: item.venueName || title,
    sport: sportMeta.sport,

sports: [
  ...new Set([
    sportMeta.sport,
    ...(Array.isArray(item.sports)
      ? item.sports.map(normalizeSportKey)
      : [])
  ].filter(Boolean))
],

sportName: sportMeta.sportName,
sportIcon: sportMeta.sportIcon,
    courts: item.courtDetails || item.courts || item.subcategoryName || '',
    courtDetails: item.courtDetails || item.courts || '',
    location: locationText,
    address: item.address || locationText,
    landmark: item.landmark || '',
    distance: typeof item.distance === 'number' ? item.distance : null,
    price: typeof item.price === 'string' && item.price.trim() ? item.price : priceNum > 0 ? `₹${priceNum} / hr` : '',
    priceNum,
    startingPrice: priceNum,
    rating: ratingStr,
    reviewsCount: Number(item.reviewCount ?? item.reviewsCount ?? reviews.length),
    reviews,
    offers: Array.isArray(item.offers) ? item.offers : [],
    badge: item.badge || item.offers?.[0]?.offerTitle || '',
    badgeColor: item.badgeColor || '#ffc857',
    image: primaryImage,
    imageUrl: primaryImage,
    images: imageList.length > 0 ? imageList : (primaryImage ? [primaryImage] : []),
    features: Array.isArray(item.features) ? item.features : [],
    tags: Array.isArray(item.tags) ? item.tags : [sportMeta.sportName, item.subcategoryName].filter(Boolean),
    eventDate: item.eventDate || item.date || '',
    date: formatIsoOrDisplayDate(item.eventDate || item.date) || '',
    nextSlot: item.nextSlot || (formattedTime ? `Today, ${formattedTime}` : ''),
    timing: hoursInfo.timing || item.timing || (formattedTime ? `${formattedTime} - 11:00 PM` : ''),
    todayHoursLabel: hoursInfo.todayHoursLabel || '',
    operatingHours: hoursInfo.operatingHours || item.operatingHours || null,
    description: item.description || item.eventDescription || item.about?.aboutText || '',
    latitude: item.latitude ?? null,
    longitude: item.longitude ?? null,
    timeSlots: Array.isArray(item.timeSlots) ? item.timeSlots : [],
  };
};

export const fetchAllVenues = async (params = {}) => {
  // Query exclusively from backend database via /api/play-venues
  try {
    const response = await axiosInstance.get('/play-venues');
    const rawItems = Array.isArray(response.data) ? response.data : [];
    let mapped = rawItems.map(mapPlayVenue).filter(Boolean);

    if (params.location && String(params.location).trim()) {
      mapped = mapped.filter((v) =>
        matchesCityLocation(v.location || v.venue || v.address, params.location)
      );
    }

    if (params.sport) {
      const target = String(params.sport).trim().toLowerCase();
      mapped = mapped.filter(
        (v) =>
          (v.sport || '').toLowerCase() === target ||
          (v.sportName || '').toLowerCase().includes(target) ||
          (Array.isArray(v.sports) && v.sports.some((s) => String(s).toLowerCase() === target))
      );
    }

    if (params.search) {
      const q = String(params.search).trim().toLowerCase();
      mapped = mapped.filter(
        (v) =>
          (v.title || '').toLowerCase().includes(q) ||
          (v.location || '').toLowerCase().includes(q) ||
          (v.sportName || '').toLowerCase().includes(q) ||
          (v.courts || '').toLowerCase().includes(q)
      );
    }

    return mapped;
  } catch (err) {
    console.error('Error loading play venues from backend database:', err?.message);
    return [];
  }
};

const normalizeVendorSlotDate = (value) => {
  if (Array.isArray(value) && value.length >= 3) {
    return `${String(value[0]).padStart(4, '0')}-${String(value[1]).padStart(2, '0')}-${String(value[2]).padStart(2, '0')}`;
  }
  const str = String(value || '').trim();
  const commaMatch = str.match(/^(\d{4}),\s*(\d{1,2}),\s*(\d{1,2})/);
  if (commaMatch) {
    return `${commaMatch[1]}-${commaMatch[2].padStart(2, '0')}-${commaMatch[3].padStart(2, '0')}`;
  }
  const isoMatch = str.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2].padStart(2, '0')}-${isoMatch[3].padStart(2, '0')}`;
  }
  return str.slice(0, 10);
};

const normalizeVendorSlotTime = (value) => {
  if (Array.isArray(value) && value.length >= 2) {
    return `${String(value[0]).padStart(2, '0')}:${String(value[1]).padStart(2, '0')}`;
  }
  const str = String(value || '').trim();
  const amPmMatch = str.match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)\b/i);
  if (amPmMatch) {
    let hour = Number(amPmMatch[1]);
    const minute = amPmMatch[2] || '00';
    const period = amPmMatch[3].toUpperCase();
    if (period === 'PM' && hour < 12) hour += 12;
    if (period === 'AM' && hour === 12) hour = 0;
    return `${String(hour).padStart(2, '0')}:${minute}`;
  }
  const commaMatch = str.match(/^(\d{1,2}),\s*(\d{1,2})/);
  if (commaMatch) {
    return `${commaMatch[1].padStart(2, '0')}:${commaMatch[2].padStart(2, '0')}`;
  }
  const colonMatch = str.match(/^(\d{1,2}):(\d{2})/);
  if (colonMatch) {
    return `${colonMatch[1].padStart(2, '0')}:${colonMatch[2]}`;
  }
  return str;
};

export const fetchPlayVendorTimeSlots = async (vendorId, courtId) => {
  if (!vendorId) return [];
  try {
    const res = await vendorAxiosInstance.post('/play/time-slots/list', {
      vendorId,
      ...(courtId != null ? { courtId } : {}),
    });
    const rows = Array.isArray(res.data) ? res.data : [];
    return rows.map((slot) => ({
      ...slot,
      slotDate: normalizeVendorSlotDate(slot.slotDate),
      startTime: normalizeVendorSlotTime(slot.startTime),
      endTime: normalizeVendorSlotTime(slot.endTime),
    }));
  } catch {
    return [];
  }
};

const normalizeBookingDate = (value) => {
  if (Array.isArray(value) && value.length >= 3) {
    return `${String(value[0]).padStart(4, '0')}-${String(value[1]).padStart(2, '0')}-${String(value[2]).padStart(2, '0')}`;
  }
  return normalizeVendorSlotDate(value);
};

const normalizeBookingTime = (value) => {
  const match = String(value || '').trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)\b/i);
  if (match) {
    let hour = Number(match[1]);
    const minute = match[2] || '00';
    const period = match[3].toUpperCase();
    if (period === 'PM' && hour < 12) hour += 12;
    if (period === 'AM' && hour === 12) hour = 0;
    return `${String(hour).padStart(2, '0')}:${minute}`;
  }
  return normalizeVendorSlotTime(value);
};

export const fetchPlayVendorAvailability = async (vendorId) => {
  if (!vendorId) return [];
  const response = await axiosInstance.get(
    `/play/bookings/vendor/${encodeURIComponent(vendorId)}/availability`
  );
  return Array.isArray(response.data) ? response.data : [];
};

export const isPlayTimeSlotConfirmedBooked = (slot, confirmedBookings = []) => {
  const slotDate = normalizeBookingDate(slot.slotDate);
  const slotTime = normalizeBookingTime(slot.startTime);
  const slotCourtName = String(slot.courtName || '').trim().toLowerCase();
  return confirmedBookings.some((booking) => {
    if (normalizeBookingDate(booking.bookingDate) !== slotDate) return false;
    if (normalizeBookingTime(booking.bookingTime) !== slotTime) return false;

    const bookedCourtName = String(booking.courtName || '').trim().toLowerCase();
    return !bookedCourtName || !slotCourtName || bookedCourtName === slotCourtName;
  });
};

export const markConfirmedPlayVendorSlots = (slots, confirmedBookings) =>
  slots.map((slot) => ({
    ...slot,
    isConfirmedBooked: isPlayTimeSlotConfirmedBooked(slot, confirmedBookings),
  }));

const normalizePhotoUrl = (rawPath = '') => {
  if (!rawPath) return '';
  if (/^https?:\/\//i.test(rawPath) || rawPath.startsWith('data:')) return rawPath;
  const clean = String(rawPath).replace(/^\/+/, '');
  return clean.startsWith('uploads/') ? `/${clean}` : `/uploads/${clean}`;
};

export const fetchPlayVendorDetails = async (vendorId) => {
  if (!vendorId) return null;

  const [profileRes, courtsRes, amenitiesRes, hoursRes, policiesRes, photosRes, bookingsRes] =
    await Promise.allSettled([
      vendorAxiosInstance.post('/play/venue-profile/details', { vendorId }),
      vendorAxiosInstance.post('/play/courts/list', { vendorId }),
      vendorAxiosInstance.post('/play/amenities-safety/details', null, { params: { vendorId } }),
      vendorAxiosInstance.post('/play/operating-hours/details', null, { params: { vendorId } }),
      vendorAxiosInstance.post('/play/policies-faqs/details', { vendorId }),
      vendorAxiosInstance.post('/play/photos/list', null, { params: { vendorId } }),
      fetchPlayVendorAvailability(vendorId),
    ]);

  const profile = profileRes.status === 'fulfilled' ? profileRes.value?.data : null;
  const courtsList = courtsRes.status === 'fulfilled' && Array.isArray(courtsRes.value?.data) ? courtsRes.value.data : [];
  const amenitiesSafety = amenitiesRes.status === 'fulfilled' ? amenitiesRes.value?.data : null;
  const operatingHours = hoursRes.status === 'fulfilled' ? hoursRes.value?.data?.weeklyAvailability : null;
  const policies = policiesRes.status === 'fulfilled' ? policiesRes.value?.data : null;
  const rawPhotos = photosRes.status === 'fulfilled' && Array.isArray(photosRes.value?.data) ? photosRes.value.data : [];
  const confirmedBookings = bookingsRes.status === 'fulfilled' && Array.isArray(bookingsRes.value)
    ? bookingsRes.value
    : [];

  const photos = rawPhotos
    .filter((p) => !String(p?.imageName || '').startsWith('dining-photo-'))
    .map((p) => normalizePhotoUrl(p?.imagePath))
    .filter(Boolean);

  let vendorTimeSlots = [];
  if (courtsList.length > 0) {
    const slotLists = await Promise.all(
      courtsList.map((c) =>
        fetchPlayVendorTimeSlots(vendorId, c.courtId).then((slots) =>
          slots.map((slot) => {
            return {
              ...slot,
              courtName: c.courtName,
            };
          })
        )
      )
    );
    vendorTimeSlots = markConfirmedPlayVendorSlots(slotLists.flat(), confirmedBookings);
  }

  const amenitiesList = [];
  const safetyList = [];
  if (amenitiesSafety) {
    const flagAmenities = [];
    if (String(amenitiesSafety.parkingAvailable).toLowerCase() === 'yes') flagAmenities.push('Free Parking');
    if (String(amenitiesSafety.restroomsAvailable).toLowerCase() === 'yes') flagAmenities.push('Toilets');
    if (String(amenitiesSafety.foodBeveragesAvailable).toLowerCase() === 'yes') flagAmenities.push('Food & Beverages');
    if (String(amenitiesSafety.seatingWaitingArea).toLowerCase() === 'yes') flagAmenities.push('Seating Area');
    if (String(amenitiesSafety.birthdayPartyBookings).toLowerCase() === 'yes') flagAmenities.push('Birthday Bookings');
    if (String(amenitiesSafety.lockerFacility).toLowerCase() === 'yes') flagAmenities.push('Lockers');

    if (Array.isArray(amenitiesSafety.amenities) && amenitiesSafety.amenities.length > 0) {
      const seen = new Set();
      [...amenitiesSafety.amenities, ...flagAmenities].forEach((item) => {
        const label = String(item || '').trim();
        if (!label) return;
        const key = label.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          amenitiesList.push(label);
        }
      });
    } else {
      amenitiesList.push(...flagAmenities);
    }

    if (String(amenitiesSafety.firstAidAvailable).toLowerCase() === 'yes') safetyList.push('First Aid');
    if (String(amenitiesSafety.trainedStaffAvailable).toLowerCase() === 'yes') safetyList.push('Trained Staff');
    if (String(amenitiesSafety.safetyInstructionsProvided).toLowerCase() === 'yes') safetyList.push('Safety Instructions');
    if (Array.isArray(amenitiesSafety.safetyEquipment)) {
      amenitiesSafety.safetyEquipment.filter(Boolean).forEach((eq) => safetyList.push(eq));
    }
    if (amenitiesSafety.adultSupervisionRequired && String(amenitiesSafety.adultSupervisionRequired).trim()) {
      safetyList.push(`Adult Supervision: ${amenitiesSafety.adultSupervisionRequired}`);
    }
    if (amenitiesSafety.suitableAges && String(amenitiesSafety.suitableAges).trim()) {
      safetyList.push(`Suitable Ages: ${amenitiesSafety.suitableAges}`);
    }
  }

  return {
    vendorId,
    profile,
    courtsList,
    amenitiesSafety,
    amenitiesList,
    safetyList,
    operatingHours,
    policies,
    photos,
    vendorTimeSlots,
  };
};

export const fetchVenueById = async (id) => {
  if (!id) return null;

  let baseVenue = null;
  let slots = [];

  // Retrieve from user backend /api/play-venues/{id} and /api/time-slots/venue/{id}
  try {
    const venueRes = await axiosInstance.get(`/play-venues/${encodeURIComponent(id)}`);
    if (venueRes.data) {
      baseVenue = venueRes.data;
      try {
        const slotsRes = await axiosInstance.get(`/time-slots/venue/${encodeURIComponent(id)}`);
        if (Array.isArray(slotsRes.data)) slots = slotsRes.data;
      } catch {
        // slots fallback
      }
    }
  } catch (err) {
    console.error(`Error loading play venue ${id} from database:`, err?.message);
  }

  const candidateVendorId = baseVenue?.vendorId || (/^(VND|CSVEN)/i.test(String(id)) ? String(id) : null);
  let vendorData = null;
  if (candidateVendorId) {
    vendorData = await fetchPlayVendorDetails(candidateVendorId);
  }

  if (!baseVenue && !vendorData?.profile?.venueName) {
    return null;
  }

  const profile = vendorData?.profile;
  const courtsList = vendorData?.courtsList || [];
  const minCourtPrice = courtsList.length > 0
    ? Math.min(...courtsList.map((c) => Number(c.pricePerHour || 0)).filter((n) => n > 0))
    : null;

  const mergedImages = [
    ...(vendorData?.photos || []),
    ...(Array.isArray(baseVenue?.images) ? baseVenue.images : []),
    baseVenue?.image,
    baseVenue?.imageUrl,
  ].filter(Boolean);

  return mapPlayVenue({
    ...(baseVenue || {}),
    id: baseVenue?.id || id,
    vendorId: candidateVendorId || baseVenue?.vendorId || '',
    name: profile?.venueName || baseVenue?.name || baseVenue?.venueName,
    venueName: profile?.venueName || baseVenue?.venueName || baseVenue?.name,
    sportName: profile?.sport || baseVenue?.sportName,
    venueType: profile?.venueType || baseVenue?.venueType || '',
    phone: profile?.phone || baseVenue?.phone || '',
    address: profile?.address || baseVenue?.address || baseVenue?.location || '',
    location: profile?.address || baseVenue?.location || '',
    latitude: profile?.latitude ?? baseVenue?.latitude ?? null,
    longitude: profile?.longitude ?? baseVenue?.longitude ?? null,
    description: profile?.description || baseVenue?.description || '',
    startingPrice:
      minCourtPrice && Number.isFinite(minCourtPrice)
        ? minCourtPrice
        : baseVenue?.startingPrice ?? 0,
    courtDetails:
      courtsList.length > 0
        ? courtsList.map((c) => c.courtName).filter(Boolean).join(', ')
        : baseVenue?.courtDetails || '',
    images: [...new Set(mergedImages)],
    image: mergedImages[0] || baseVenue?.image || '',
    timeSlots: slots,
    courtsList,
    vendorTimeSlots: vendorData?.vendorTimeSlots || [],
    amenitiesList: vendorData?.amenitiesList || [],
    safetyList: vendorData?.safetyList || [],
    amenitiesSafety: vendorData?.amenitiesSafety || null,
    operatingHours: vendorData?.operatingHours || null,
    policies: vendorData?.policies || null,
  });
};

export const fetchPlayVenueSlots = async (venueId) => {
  if (!venueId) return [];
  try {
    const response = await axiosInstance.get(`/time-slots/venue/${encodeURIComponent(venueId)}`);
    return Array.isArray(response.data) ? response.data : [];
  } catch (err) {
    console.error(`Error loading time slots for venue ${venueId} from database:`, err?.message);
    return [];
  }
};

export const fetchPlayVenueReviews = async (id) => {
  if (!id) return [];
  try {
    const response = await axiosInstance.get(`/user/store/${encodeURIComponent(id)}/reviews`);
    const list = Array.isArray(response.data)
      ? response.data
      : Array.isArray(response.data?.reviews)
      ? response.data.reviews
      : [];
    return list.map(normalizeReviewItem);
  } catch {
    try {
      const fallback = await axiosInstance.get(`/user/reviews/${encodeURIComponent(id)}`);
      const list = Array.isArray(fallback.data)
        ? fallback.data
        : Array.isArray(fallback.data?.reviews)
        ? fallback.data.reviews
        : [];
      return list.map(normalizeReviewItem);
    } catch {
      return [];
    }
  }
};

export const fetchExploreSports = async () => {
  // Query exclusively from database via /api/sports-categories
  try {
    const response = await axiosInstance.get('/sports-categories');
    const rawCategories = Array.isArray(response.data) ? response.data : [];
    return rawCategories
      .filter((cat) => cat.isActive !== false)
      .map((cat) => {
        const rawName = cat.categoryName || '';
        const slug = String(cat.id || rawName).toLowerCase().replace(/\s+/g, '-');
        return {
          id: slug,
          name: rawName,
          image: cat.imageUrl || SPORT_FALLBACK_IMAGES[slug] || SPORT_FALLBACK_IMAGES.default,
          tagline: 'Live Action',
        };
      });
  } catch (err) {
    console.error('Error loading sports categories from database:', err?.message);
    return [];
  }
};

export const fetchPlayBanner = async () => {
  // Query exclusively from database via /api/banners
  try {
    const bannerRes = await axiosInstance.get('/banners');
    const banners = Array.isArray(bannerRes.data) ? bannerRes.data : [];
    const activeBanner = banners.find((b) => b && b.active !== false);
    if (activeBanner) {
      return {
        id: activeBanner.id,
        title: activeBanner.title || '',
        description: activeBanner.description || '',
        image: activeBanner.imageUrl || '',
        link: activeBanner.link || '',
      };
    }
    return null;
  } catch (err) {
    console.error('Error loading play banner from database:', err?.message);
    return null;
  }
};

export const fetchSportingEvents = async (options = {}) => {
  // Query exclusively from Play events database via /api/play-events (never fall back to general /api/events)
  try {
    const eventRes = await axiosInstance.get('/play-events');
    const rawEvents = Array.isArray(eventRes.data) ? eventRes.data : [];

    const city = options.location ? String(options.location).trim() : '';
    let mapped = rawEvents.map((e) => ({
      id: String(e.id || e.eventId || ''),
      eventId: String(e.id || e.eventId || ''),
      title: e.eventName || e.title || e.name || 'Tournament',
      name: e.eventName || e.title || e.name || 'Tournament',
      location: e.eventLocation || e.location || '',
      venueName: e.eventLocation || e.location || '',
      date: formatIsoOrDisplayDate(e.eventDate || e.date) || '',
      eventDate: e.eventDate || e.date || '',
      price: e.price ? `₹${e.price} onwards` : '',
      priceNum: Number(e.price || 0),
      startingPrice: Number(e.price || 0),
      tag: '🏆 TOURNAMENT',
      image: e.eventImage || e.image || '',
      bannerImage: e.eventImage || e.image || '',
      description: e.eventDescription || e.description || '',
      category: e.categoryName || 'Sporting Event',
    }));

    if (city && city.toLowerCase() !== 'all' && city.toLowerCase() !== 'all cities') {
      mapped = mapped.filter((e) => matchesCityLocation(e.location || e.venueName, city));
    }

    return mapped;
  } catch (err) {
    console.error('Error loading play events from database:', err?.message);
    return [];
  }
};

// 3. Games API (/api/games)
export const fetchGames = async () => {
  try {
    const response = await axiosInstance.get('/games');
    return Array.isArray(response.data) ? response.data : [];
  } catch (err) {
    console.error('Error fetching games:', err?.message);
    return [];
  }
};

export const fetchGamesByActivityId = async (activityId) => {
  try {
    const response = await axiosInstance.get(`/games/activity/${encodeURIComponent(activityId)}`);
    return Array.isArray(response.data) ? response.data : [];
  } catch (err) {
    console.error('Error fetching games by activity:', err?.message);
    return [];
  }
};

// 4. Time Slots API (/api/time-slots)
export const fetchAllTimeSlots = async () => {
  try {
    const response = await axiosInstance.get('/time-slots');
    return Array.isArray(response.data) ? response.data : [];
  } catch (err) {
    console.error('Error fetching time slots:', err?.message);
    return [];
  }
};

// 5. Play Bookings API (/api/play/bookings)
const resolveStoredPlayUserId = () => {
  if (typeof window === 'undefined') return '';
  try {
    const rawUser = window.localStorage.getItem('cityspace_user');
    if (!rawUser) return '';
    const user = JSON.parse(rawUser);
    const id =
      user?.userId ||
      user?.user?.userId ||
      user?.id ||
      user?.user?.id ||
      (user?.authId != null ? String(user.authId) : '') ||
      user?.email ||
      '';
    return String(id).trim();
  } catch {
    return '';
  }
};

const normalizePlayBookingDate = (rawDate) => {
  if (rawDate instanceof Date && !Number.isNaN(rawDate.getTime())) {
    return toIsoDateString(rawDate);
  }
  const str = String(rawDate || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  if (str) {
    const parsed = parseSingleConcreteDate(str);
    if (parsed) return toIsoDateString(parsed);
  }
  return getUpcomingIsoDate(0);
};

export const fetchPlayBookings = async (userId) => {
  const resolvedUserId = String(userId || resolveStoredPlayUserId()).trim();
  if (!resolvedUserId) return [];
  const response = await axiosInstance.get(`/play/bookings/user/${encodeURIComponent(resolvedUserId)}`);
  return Array.isArray(response.data) ? response.data : [];
};

export const getPlayBookingById = async (bookingId) => {
  if (!bookingId) throw new Error('Booking ID is required');
  const response = await axiosInstance.get(`/play/bookings/${encodeURIComponent(bookingId)}`);
  return response.data;
};

// 6. Booking Members API (/api/booking-members)
export const fetchBookingMembers = async (bookingId) => {
  try {
    const url = bookingId ? `/booking-members/booking/${encodeURIComponent(bookingId)}` : '/booking-members';
    const response = await axiosInstance.get(url);
    return Array.isArray(response.data) ? response.data : [];
  } catch (err) {
    console.error('Error fetching booking members:', err?.message);
    return [];
  }
};

export const createPlayBooking = async (bookingData = {}) => {
  const userId = String(bookingData.userId || resolveStoredPlayUserId()).trim();
  const vendorId = String(bookingData.vendorId || bookingData.venueId || 'VND001').trim();
  const customerName = String(
    bookingData.customerName ||
    bookingData.attendee?.name ||
    bookingData.fullName ||
    ''
  ).trim();
  const mobileNumber = String(
    bookingData.mobileNumber ||
    bookingData.phone ||
    bookingData.attendee?.phone ||
    ''
  ).replace(/\D/g, '');
  const email = String(
    bookingData.email ||
    bookingData.attendee?.email ||
    ''
  ).trim();
  const state = String(bookingData.state || '').trim();
  const bookingDetails = String(
    bookingData.bookingDetails ||
    [
      bookingData.venueName || bookingData.title,
      bookingData.courtName || bookingData.courts,
      bookingData.bookingTime || bookingData.slotId,
      bookingData.paymentMethod,
    ]
      .filter(Boolean)
      .join(' | ')
  ).trim();
  const bookingDate = normalizePlayBookingDate(
    bookingData.bookingDateIso || bookingData.bookingDate
  );
  const amount = Number(bookingData.amount ?? bookingData.totalAmount ?? 0);

  const payload = {
    vendorId,
    userId,
    customerName,
    mobileNumber,
    email,
    state,
    bookingDetails,
    bookingDate,
    bookingTime: String(bookingData.bookingTime || '').trim(),
    amount,
    ...(bookingData.paymentMethod ? { paymentMethod: String(bookingData.paymentMethod).trim() } : {}),
  };

  const res = await axiosInstance.post('/play/bookings', payload);
  return res.data;
};

export const cancelPlayBooking = async (bookingId) => {
  if (!bookingId) throw new Error('Booking ID is required');
  const res = await axiosInstance.patch(`/play/bookings/${encodeURIComponent(bookingId)}/cancel`);
  return res.data;
};

export const getSportHeading = (sportId) => {
  if (!sportId) return 'All Sports Venues';
  const nameMap = {
    badminton: 'Badminton Courts',
    'turf-football': 'Turf Football Grounds',
    'box-cricket': 'Box Cricket Arenas',
    pickleball: 'Pickleball Courts',
    swimming: 'Swimming Pools',
    'table-tennis': 'Table Tennis Arenas',
    tennis: 'Tennis Courts',
    basketball: 'Basketball Courts',
    padel: 'Padel Courts',
    'cricket-nets': 'Cricket Practice Nets',
    snooker: 'Snooker & Billiards Clubs',
    pool: 'Pool Lounges',
    volleyball: 'Volleyball Courts',
    football: 'Football Grounds',
    squash: 'Squash Courts',
    cricket: 'Cricket Grounds',
  };
  return nameMap[sportId] || `${sportId.charAt(0).toUpperCase() + sportId.slice(1)} Venues`;
};

export default axiosInstance;
