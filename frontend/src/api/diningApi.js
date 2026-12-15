import axiosInstance from './axios';
import { extractCityName } from '../utils/location';
import { createPaymentOrder, loadRazorpayCheckout, verifyPayment } from './paymentApi';

const getOptionalUserId = () => {
  try {
    const user = JSON.parse(localStorage.getItem('cityspace_user') || 'null');
    return user?.userId || user?.user?.userId || undefined;
  } catch {
    return undefined;
  }
};

const normalizeCategoryParams = ({
  categoryName = 'Dining',
  subCategoryName,
  location,
  latitude,
  longitude,
  userId = getOptionalUserId(),
  radius = 50,
} = {}) => {
  const params = { categoryName };
  if (subCategoryName && subCategoryName !== 'All' && String(subCategoryName).trim()) {
    params.subCategoryName = String(subCategoryName).trim();
  }
  if (userId) {
    params.userId = userId;
  }
  const cleanCity = location ? extractCityName(location, 'Chennai') : 'Chennai';
  params.location = cleanCity;
  if (latitude != null && longitude != null) {
    params.latitude = latitude;
    params.longitude = longitude;
    params.radius = radius;
  }
  return params;
};

// Fetch Dining Categories and items (/api/user/category)
export const fetchDiningData = async (
  subCategoryOrOptions = 'All',
  latitudeArg = null,
  longitudeArg = null,
  locationArg = 'Chennai',
  userIdArg,
  radiusArg = 50
) => {
  const options =
    typeof subCategoryOrOptions === 'object' && subCategoryOrOptions !== null
      ? subCategoryOrOptions
      : {
          subCategoryName: subCategoryOrOptions,
          latitude: latitudeArg,
          longitude: longitudeArg,
          location: locationArg,
          userId: userIdArg,
          radius: radiusArg,
        };

  try {
    const res = await axiosInstance.get('/user/category', {
      params: normalizeCategoryParams(options),
    });
    return res.data;
  } catch (error) {
    if (error?.response?.status === 404) {
      return {
        banners: [],
        categories: [],
        items: [],
        emptyMessage:
          error.response?.data?.message ||
          'No Dining restaurants available in this area right now.',
      };
    }
    throw error;
  }
};

// Fetch Dining Categories
export const fetchDiningCategories = async (options = {}) => {
  return fetchDiningData({ ...options, subCategoryName: '' });
};

// Fetch Dining List / by Subcategory (maps to /api/user/category with subCategoryName)
export const fetchDiningList = async (subCategoryName = '', options = {}) => {
  return fetchDiningData({ ...options, subCategoryName });
};

// Fetch Dining Details by ID (/api/user/diningevent/{Id})
export const fetchDiningDetails = async (id) => {
  const res = await axiosInstance.get(`/user/diningevent/${encodeURIComponent(id)}`);
  return res.data;
};

export const fetchDiningHours = async (eventId) => {
  const res = await axiosInstance.get(`/user/dining/${encodeURIComponent(eventId)}/hours`);
  return Array.isArray(res.data) ? res.data : [];
};

const formatTime12h = (raw) => {
  if (Array.isArray(raw) && raw.length >= 2) {
    let h = Number(raw[0]);
    const m = String(raw[1]).padStart(2, '0');
    const suffix = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${h}:${m} ${suffix}`;
  }
  const str = String(raw || '').trim();
  const match = str.match(/^(\d{1,2}):(\d{2})/);
  if (!match) return '';
  let h = Number(match[1]);
  const m = match[2];
  const suffix = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${m} ${suffix}`;
};

export const formatTodayDiningHours = (hoursList) => {
  if (!Array.isArray(hoursList) || hoursList.length === 0) {
    return null;
  }
  const days = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
  const shortDays = days.map((d) => d.slice(0, 3));
  const weekdayRows = hoursList.filter((h) => {
    const d = String(h.day_of_week || h.dayOfWeek || '').trim().toUpperCase();
    return days.includes(d) || shortDays.includes(d);
  });
  if (weekdayRows.length === 0) {
    return null;
  }
  const todayFull = days[new Date().getDay()];
  const todayShort = todayFull.slice(0, 3);
  const match =
    weekdayRows.find((h) => {
      const d = String(h.day_of_week || h.dayOfWeek || '').trim().toUpperCase();
      return d === todayFull || d === todayShort;
    }) || weekdayRows[0];
  if (!match) return null;
  if (match.closed) {
    return { closed: true, range: 'Closed Today', banner: 'Closed Today' };
  }
  const open = formatTime12h(match.open_time || match.opening_time || match.slot_start_time || match.slotStartTime);
  const close = formatTime12h(match.close_time || match.closing_time || match.slot_end_time || match.slotEndTime);
  if (open && close) {
    const range = `${open} - ${close}`;
    return { closed: false, range, banner: `Open Today • ${range}` };
  }
  return { closed: false, range: '', banner: 'Open Today' };
};

export const attachDiningHoursBanner = async (shops) => {
  const list = Array.isArray(shops) ? shops : [];
  if (!list.length) return [];
  return Promise.all(
    list.map(async (shop) => {
      const id = shop?.eventId || shop?.id;
      if (!id) return shop;
      try {
        const hours = await fetchDiningHours(id);
        const today = formatTodayDiningHours(hours);
        if (!today) return shop;
        return {
          ...shop,
          diningHours: hours,
          hoursBanner: today.banner,
          hoursClosed: today.closed,
          time: today.range || shop.time,
          timings: today.range || shop.timings,
          eventTime: today.range || shop.eventTime,
        };
      } catch {
        return shop;
      }
    })
  );
};

// Fetch Live Slot & Table Availability (/api/user/dining/{eventId}/availability)
export const fetchDiningAvailability = async (
  eventId,
  { bookingDate, numberOfGuests = 2, zoneName, slotId } = {}
) => {
  const params = {
    numberOfGuests: Number(numberOfGuests) > 0 ? Number(numberOfGuests) : 2,
  };
  if (bookingDate) {
    params.bookingDate = bookingDate;
  }
  if (zoneName && String(zoneName).trim()) {
    params.zoneName = String(zoneName).trim();
  }
  if (slotId && String(slotId).trim()) {
    params.slotId = String(slotId).trim();
  }
  const res = await axiosInstance.get(
    `/user/dining/${encodeURIComponent(eventId)}/availability`,
    { params }
  );
  return res.data;
};

// Book Dining Table (POST /api/user/booking/dining with DiningBookingRequest JSON body)
export const createDiningBooking = async (requestOrUserId, eventIdArg, bookingDataArg) => {
  const payload =
    typeof requestOrUserId === 'object' && requestOrUserId !== null
      ? requestOrUserId
      : {
          userId: requestOrUserId,
          id: eventIdArg,
          ...(bookingDataArg || {}),
        };

  const res = await axiosInstance.post('/user/booking/dining', {
    userId: payload.userId,
    id: payload.id || payload.eventId,
    numberOfGuests: Number(payload.numberOfGuests),
    bookingDate: payload.bookingDate,
    slotId: payload.slotId,
    zoneName: payload.zoneName,
    tableId: payload.tableId || undefined,
    attendeeName: payload.attendeeName,
    attendeeEmail: payload.attendeeEmail,
    attendeePhone: payload.attendeePhone,
  });
  return res.data;
};

export { loadRazorpayCheckout };
export const createDiningPaymentOrder = createPaymentOrder;
export const verifyDiningPayment = verifyPayment;

// Get Dining Payment Details (GET /api/user/payment/{bookingId})
export const getDiningPaymentDetails = async (bookingId, userId) => {
  const res = await axiosInstance.get(`/user/payment/${encodeURIComponent(bookingId)}`, {
    params: { userId },
  });
  return res.data;
};

// Cancel Dining Booking (PATCH /api/user/booking/dining/cancel)
export const cancelDiningBooking = async (bookingId, userId) => {
  const res = await axiosInstance.patch('/user/booking/dining/cancel', null, {
    params: { bookingId, userId },
  });
  return res.data;
};

export default {
  fetchDiningData,
  fetchDiningCategories,
  fetchDiningList,
  fetchDiningDetails,
  fetchDiningAvailability,
  createDiningBooking,
  loadRazorpayCheckout,
  createDiningPaymentOrder,
  verifyDiningPayment,
  getDiningPaymentDetails,
  cancelDiningBooking,
};
