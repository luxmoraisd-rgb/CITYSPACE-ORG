import axiosInstance from './axios';
import { extractCityName } from '../utils/location';

const AUTH_STORAGE_KEY = 'cityspace_user';

export const getStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem(AUTH_STORAGE_KEY) || 'null');
  } catch {
    return null;
  }
};

export const getStoredUserId = (user = getStoredUser()) => {
  if (!user) return '';
  return (
    user.userId ||
    user.user?.userId ||
    user.id ||
    user.user?.id ||
    (user.authId != null ? String(user.authId) : '')
  );
};

export const extractStoreCity = (rawLocation) => {
  if (!rawLocation || typeof rawLocation !== 'string') return '';
  const trimmed = rawLocation.trim();
  if (!trimmed || trimmed.toLowerCase() === 'all' || trimmed.toLowerCase() === 'all cities') {
    return '';
  }
  return extractCityName(trimmed, '');
};

const normalizeStoreImage = (rawUrl = '') => {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim().replace(/\\/g, '/');
  if (!trimmed) return '';
  if (/^(?:data:|https?:\/\/|blob:|\/)/i.test(trimmed)) return trimmed;
  return `/uploads/${trimmed.replace(/^uploads\//i, '')}`;
};

export const normalizeStoreItem = (store) => {
  if (!store || typeof store !== 'object') return null;
  const id = store.storeId || store.id || '';
  const name = store.storeName || store.name || '';
  const image = normalizeStoreImage(store.storeLogo || store.image || '');
  const location = store.storeLocation || store.location || '';
  const category = store.storeCategory || store.category || store.categoryName || '';
  const offer = store.offer || store.offerText || '';

  return {
    ...store,
    id,
    storeId: id,
    name,
    storeName: name,
    image,
    storeLogo: image,
    location,
    storeLocation: location,
    category,
    storeCategory: category,
    categories: category ? [category] : [],
    offer,
    offerText: offer,
  };
};

export const normalizeStoreCategory = (cat) => {
  if (!cat || typeof cat !== 'object') return null;
  const categoryId = cat.categoryId || cat.id || '';
  const categoryName = cat.categoryName || cat.name || '';
  return {
    ...cat,
    id: categoryId || categoryName,
    categoryId: categoryId || categoryName,
    name: categoryName,
    categoryName,
  };
};

export const fetchStoreCategories = async ({ latitude, longitude, location, radius = 10 } = {}) => {
  const params = {};
  if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
    params.latitude = latitude;
    params.longitude = longitude;
    params.radius = radius;
  }
  const city = extractStoreCity(location);
  if (city) {
    params.location = city;
  }
  const response = await axiosInstance.get('/user/store/categories', { params });
  const list = Array.isArray(response.data) ? response.data : [];
  return list.map(normalizeStoreCategory).filter(Boolean);
};

export const fetchStoreList = async ({
  categoryName,
  latitude,
  longitude,
  location,
  radius = 10,
} = {}) => {
  const city = extractStoreCity(location);
  const params = {
    radius,
  };
  if (city) {
    params.location = city;
  }
  if (categoryName && categoryName !== 'All') {
    params.categoryName = categoryName;
  }
  if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
    params.latitude = latitude;
    params.longitude = longitude;
  }
  const response = await axiosInstance.get('/user/store/list', { params });
  const list = Array.isArray(response.data) ? response.data : [];
  return list.map(normalizeStoreItem).filter(Boolean);
};

export const fetchStoresByCategory = async (categoryName = 'Stores') => {
  const response = await axiosInstance.get('/user/store/category', {
    params: { categoryName },
  });
  const list = Array.isArray(response.data) ? response.data : [];
  return list.map(normalizeStoreItem).filter(Boolean);
};

export const fetchStoresByFilter = async (storeCategory) => {
  const response = await axiosInstance.get('/user/store/filter', {
    params: { storeCategory },
  });
  const list = Array.isArray(response.data) ? response.data : [];
  return list.map(normalizeStoreItem).filter(Boolean);
};

export const fetchNearbyStores = async ({
  latitude,
  longitude,
  location = 'Chennai',
  radius = 10,
}) => {
  const response = await axiosInstance.get('/user/store/nearby', {
    params: {
      latitude,
      longitude,
      location: extractStoreCity(location),
      radius,
    },
  });
  const list = Array.isArray(response.data) ? response.data : [];
  return list.map(normalizeStoreItem).filter(Boolean);
};

export const fetchStoresByLocation = async (location = 'Chennai') => {
  const response = await axiosInstance.get('/user/store/by-location', {
    params: { location: extractStoreCity(location) },
  });
  const list = Array.isArray(response.data) ? response.data : [];
  return list.map(normalizeStoreItem).filter(Boolean);
};

export const fetchStoreDetails = async (storeId) => {
  const response = await axiosInstance.get(`/user/store/${encodeURIComponent(storeId)}`);
  const detail = response.data;
  if (!detail) return null;
  const catalogue = Array.isArray(detail.eventCatalogue)
    ? detail.eventCatalogue
        .map((entry) => {
          if (typeof entry === 'string') {
            const isUrl = entry.startsWith('http://') || entry.startsWith('https://') || entry.startsWith('/');
            return isUrl ? { image: entry, url: entry, title: '' } : { title: entry, name: entry };
          }
          return entry && typeof entry === 'object' ? entry : null;
        })
        .filter(Boolean)
    : [];

  return {
    ...detail,
    storeId: detail.storeId || storeId,
    storeLogo: normalizeStoreImage(detail.storeLogo || detail.image || ''),
    eventImages: Array.isArray(detail.eventImages)
      ? detail.eventImages.map(normalizeStoreImage).filter(Boolean)
      : [],
    eventCatalogue: catalogue.map((entry) => ({
      ...entry,
      ...(entry.image ? { image: normalizeStoreImage(entry.image) } : {}),
      ...(entry.url ? { url: normalizeStoreImage(entry.url) } : {}),
    })),
    ratingSummary: detail.ratingSummary || {
      averageRating: 0,
      totalReviews: 0,
      fiveStarCount: 0,
      fourStarCount: 0,
      threeStarCount: 0,
      twoStarCount: 0,
      oneStarCount: 0,
    },
  };
};

export const fetchStoreProducts = async (storeId) => {
  const url = storeId
    ? `/user/store/${encodeURIComponent(storeId)}/products`
    : '/user/store/products';
  const response = await axiosInstance.get(url);
  const list = Array.isArray(response.data) ? response.data : [];
  return list.map((p) => ({
    ...p,
    productImage: normalizeStoreImage(p.productImage || ''),
  }));
};

export const fetchStoreHours = async (storeId) => {
  const response = await axiosInstance.get(`/user/store/${encodeURIComponent(storeId)}/hours`);
  return Array.isArray(response.data) ? response.data : [];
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

export const formatTodayHoursBanner = (hoursList) => {
  if (!Array.isArray(hoursList) || hoursList.length === 0) {
    return 'Open Today • 10:00 AM - 9:30 PM';
  }
  const days = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
  const todayFull = days[new Date().getDay()];
  const todayShort = todayFull.slice(0, 3);
  const match = hoursList.find((h) => {
    const d = String(h.day_of_week || h.dayOfWeek || '').trim().toUpperCase();
    return d === todayFull || d === todayShort;
  }) || hoursList[0];
  if (!match) return 'Open Today • 10:00 AM - 9:30 PM';
  if (match.closed) return 'Closed Today';
  const open = formatTime12h(match.opening_time || match.open_time || match.openingTime);
  const close = formatTime12h(match.closing_time || match.close_time || match.closingTime);
  if (open && close) return `Open Today • ${open} - ${close}`;
  return 'Open Today';
};

export const attachStoreHoursBanner = async (stores) => {
  const list = Array.isArray(stores) ? stores : [];
  if (!list.length) return [];
  const enriched = await Promise.all(
    list.map(async (store) => {
      if (!store?.id) return store;
      try {
        const hours = await fetchStoreHours(store.id);
        return { ...store, hoursBanner: formatTodayHoursBanner(hours) };
      } catch (err) {
        console.warn('Failed to fetch store hours for', store.id, err?.response?.status || err?.message);
        return store;
      }
    })
  );
  return enriched;
};

export const fetchStoreProductById = async (productId) => {
  const response = await axiosInstance.get(`/user/store/product/${encodeURIComponent(productId)}`);
  return response.data;
};

export const fetchStoreReviews = async (storeId) => {
  const response = await axiosInstance.get(`/user/store/${encodeURIComponent(storeId)}/reviews`);
  return Array.isArray(response.data) ? response.data : [];
};

export const submitStoreReview = async ({
  storeId,
  id,
  userId,
  userName,
  categoryName = 'Stores',
  rating,
  reviewComment,
}) => {
  const response = await axiosInstance.post('/user/store/review', {
    id: id || storeId,
    userId,
    userName,
    categoryName,
    rating,
    reviewComment,
  });
  return response.data;
};

export const fetchUserCart = async (userId) => {
  const response = await axiosInstance.get(`/user/store/cart/${encodeURIComponent(userId)}`);
  return Array.isArray(response.data) ? response.data : [];
};

export const addToCart = async ({ userId, productId, quantity }) => {
  const response = await axiosInstance.post('/user/store/cart', {
    userId,
    productId,
    quantity,
  });
  return response.data;
};

export const updateCartQuantity = async (cartId, quantity) => {
  const response = await axiosInstance.put(`/user/store/cart/${encodeURIComponent(cartId)}`, {
    quantity,
  });
  return response.data;
};

export const deleteCartItem = async (cartId) => {
  const response = await axiosInstance.delete(`/user/store/cart/${encodeURIComponent(cartId)}`);
  return response.data;
};

export const createStoreBooking = async (userId) => {
  const response = await axiosInstance.post('/user/store/booking', { userId });
  return response.data;
};

export const createDirectStoreBooking = async ({ userId, productId, quantity }) => {
  const response = await axiosInstance.post('/user/store/booking/direct', {
    userId,
    productId,
    quantity,
  });
  return response.data;
};

export const makeStorePayment = async (paymentData) => {
  const response = await axiosInstance.post('/user/store/payment', paymentData);
  return response.data;
};

export const cancelStoreBooking = async (bookingId) => {
  if (!bookingId) return null;
  const response = await axiosInstance.patch(`/user/store/booking/${encodeURIComponent(bookingId)}/cancel`);
  return response.data;
};

export const saveStoreDeliveryDetails = async (deliveryData, userId) => {
  const response = await axiosInstance.post(
    `/user/store/delivery?userId=${encodeURIComponent(userId)}`,
    deliveryData
  );
  return response.data;
};

export const fetchStoreBookingHistory = async (userId) => {
  const response = await axiosInstance.get(
    `/user/store/booking/history/${encodeURIComponent(userId)}`
  );
  return Array.isArray(response.data) ? response.data : [];
};

export const fetchCouponList = async () => {
  const response = await axiosInstance.get('/user/coupon/list');
  return Array.isArray(response.data) ? response.data : [];
};

export const applyCoupon = async ({ bookingId, couponId }) => {
  const response = await axiosInstance.post('/user/coupon/apply', {
    bookingId,
    couponId,
  });
  return response.data;
};

export const fetchCouponDetails = async (couponId) => {
  const response = await axiosInstance.get(`/user/store/coupon/${encodeURIComponent(couponId)}`);
  return response.data;
};

const storeApi = {
  getStoredUser,
  getStoredUserId,
  extractStoreCity,
  normalizeStoreItem,
  normalizeStoreCategory,
  fetchStoreCategories,
  fetchStoreList,
  fetchStoresByCategory,
  fetchStoresByFilter,
  fetchNearbyStores,
  fetchStoresByLocation,
  fetchStoreDetails,
  fetchStoreProducts,
  fetchStoreProductById,
  fetchStoreReviews,
  submitStoreReview,
  fetchUserCart,
  addToCart,
  updateCartQuantity,
  deleteCartItem,
  createStoreBooking,
  createDirectStoreBooking,
  makeStorePayment,
  saveStoreDeliveryDetails,
  fetchStoreBookingHistory,
  fetchCouponList,
  applyCoupon,
  fetchCouponDetails,
};

export default storeApi;
