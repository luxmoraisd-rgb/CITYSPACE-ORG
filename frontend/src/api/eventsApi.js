import axiosInstance from './axios';
import {
  createPaymentOrder,
  loadRazorpayCheckout,
  verifyPayment,
} from './paymentApi';
import { getAuthUser } from '../utils/authCheck';
import {
  formatIsoOrDisplayDate,
  formatTimeSlot,
  isPresentOrFutureEvent,
} from '../utils/eventSchedule';

const inFlightGetRequests = new Map();

const unwrapApiResponse = (payload) =>
  payload &&
  typeof payload === 'object' &&
  !Array.isArray(payload) &&
  typeof payload.success === 'boolean' &&
  'data' in payload
    ? payload.data
    : payload;

const getInFlight = (url, config) => {
  const params = new URLSearchParams(config?.params || {}).toString();
  const key = params ? `${url}?${params}` : url;
  const pendingRequest = inFlightGetRequests.get(key);
  if (pendingRequest) return pendingRequest;

  const request = axiosInstance.get(url, config);
  inFlightGetRequests.set(key, request);
  const clearRequest = () => {
    if (inFlightGetRequests.get(key) === request) {
      inFlightGetRequests.delete(key);
    }
  };
  request.then(clearRequest, clearRequest);
  return request;
};

const enrichEventsWithSlots = async (events) => {
  if (!Array.isArray(events) || events.length === 0) return events;

  return Promise.all(
    events.map(async (ev) => {
      const id = ev?.eventId || ev?.id;
      if (!id) return ev;
      try {
        const slotsRes = await getInFlight(`/events/${encodeURIComponent(id)}/slots`);
        const slots = Array.isArray(slotsRes.data) ? slotsRes.data : [];
        if (slots.length > 0) {
          return {
            ...ev,
            slots,
            eventDate: slots[0].slotDate || ev.eventDate,
            eventTime: slots[0].slotTime || ev.eventTime,
          };
        }
      } catch {
        // ignore slot lookup failures and keep base event schedule
      }
      return ev;
    })
  );
};

// Fetch all events
export const fetchAllEvents = async (params = {}, { includeSlots = true } = {}) => {
  const query = new URLSearchParams();
  if (params.category) query.append('category', params.category);
  if (params.location) query.append('location', params.location);
  if (params.search) query.append('search', params.search);

  const url = query.toString() ? `/events?${query.toString()}` : '/events';
  const res = await getInFlight(url);
  const payload = unwrapApiResponse(res.data);
  const events = Array.isArray(payload) ? payload : [];
  if (events.length === 0) return events;
  if (!includeSlots) return events;

  return enrichEventsWithSlots(events);
};

export const fetchEventsNearby = async (latitude, longitude, radiusKm = 50) => {
  const res = await axiosInstance.get('/events/nearby', {
    params: { latitude, longitude, radiusKm },
  });
  const payload = unwrapApiResponse(res.data);
  const events = Array.isArray(payload) ? payload : [];
  return enrichEventsWithSlots(events);
};

export const fetchEventCategories = async (locationOrOptions = {}) => {
  try {
    const opts =
      typeof locationOrOptions === 'string'
        ? { location: locationOrOptions }
        : (locationOrOptions || {});

    const params = {};
    if (opts.location && String(opts.location).trim()) {
      const cleanLoc = String(opts.location).trim();
      const lowerLoc = cleanLoc.toLowerCase();
      if (lowerLoc !== 'all' && lowerLoc !== 'all cities' && lowerLoc !== 'current location') {
        params.location = cleanLoc;
      }
    }
    if (Number.isFinite(opts.latitude) && Number.isFinite(opts.longitude)) {
      params.latitude = opts.latitude;
      params.longitude = opts.longitude;
      params.radius = Number.isFinite(opts.radius) ? opts.radius : 10;
    }

    const res = await getInFlight('/events/categories', { params });
    const payload = unwrapApiResponse(res.data);
    return Array.isArray(payload) ? payload : [];
  } catch {
    return [];
  }
};

// Fetch events by a backend category name/id
export const fetchEventsByCategory = async (categoryId) => {
  const res = await axiosInstance.get(`/events/category/${encodeURIComponent(categoryId)}`);
  return unwrapApiResponse(res.data);
};

// Fetch event by ID
export const fetchEventById = async (id) => {
  const res = await axiosInstance.get(`/events/${id}`);
  return unwrapApiResponse(res.data);
};

export const searchEvents = async (name) => {
  const res = await axiosInstance.get('/events/search', { params: { name } });
  return unwrapApiResponse(res.data);
};

export const createEvent = async (event) => {
  const res = await axiosInstance.post('/events', event);
  return res.data;
};

export const updateEvent = async (eventId, event) => {
  const res = await axiosInstance.put(`/events/${encodeURIComponent(eventId)}`, event);
  return res.data;
};

export const deleteEvent = async (eventId) => {
  const res = await axiosInstance.delete(`/events/${encodeURIComponent(eventId)}`);
  return res.data;
};

export const fetchEventSlots = async (eventId, date) => {
  const res = await axiosInstance.get(`/events/${encodeURIComponent(eventId)}/slots`, {
    params: date ? { date } : {},
  });
  return res.data;
};

export const fetchEventTicketCategories = async (eventId) => {
  const res = await axiosInstance.get(`/events/${encodeURIComponent(eventId)}/ticket-categories`);
  return Array.isArray(res.data) ? res.data : [];
};

export const fetchEventGuidelines = async (eventId) => {
  const res = await axiosInstance.get(`/events/${encodeURIComponent(eventId)}/guidelines`);
  return res.data && typeof res.data === "object" ? res.data : null;
};

export const createEventSlot = async (eventId, slot) => {
  const res = await axiosInstance.post(`/events/${encodeURIComponent(eventId)}/slots`, slot);
  return res.data;
};

export const updateEventSlotAvailability = async (eventId, slotId, availability) => {
  const res = await axiosInstance.put(
    `/events/${encodeURIComponent(eventId)}/slots/${encodeURIComponent(slotId)}/availability`,
    null,
    { params: availability }
  );
  return res.data;
};

export const fetchBookingsByUser = async (userId) => {
  const res = await axiosInstance.get(`/events/booking/user/${encodeURIComponent(userId)}`);
  return res.data;
};

export const fetchAllBookings = async () => {
  const res = await axiosInstance.get('/events/booking');
  return res.data;
};

export const fetchBookingsByVendor = async (vendorId) => {
  const res = await axiosInstance.get(`/events/booking/vendor/${encodeURIComponent(vendorId)}`);
  return res.data;
};

export const fetchBookingsByEvent = async (eventId) => {
  const res = await axiosInstance.get(`/events/booking/event/${encodeURIComponent(eventId)}`);
  return res.data;
};

export const fetchBookingsByStatus = async (status) => {
  const res = await axiosInstance.get(`/events/booking/status/${encodeURIComponent(status)}`);
  return res.data;
};

export const fetchAllArtists = async () => {
  try {
    const res = await getInFlight('/event-artists');
    return Array.isArray(res.data) ? res.data : [];
  } catch {
    return [];
  }
};

export const fetchArtistsByEvent = async (eventId) => {
  const res = await axiosInstance.get(`/events/${encodeURIComponent(eventId)}/artists`);
  return res.data;
};

export const fetchArtistById = async (artistId) => {
  const res = await axiosInstance.get(`/event-artists/${encodeURIComponent(artistId)}`);
  return res.data;
};

export const createEventArtist = async (eventId, artist) => {
  const res = await axiosInstance.post(`/events/${encodeURIComponent(eventId)}/artists`, artist);
  return res.data;
};

export const updateEventArtist = async (artistId, artist) => {
  const res = await axiosInstance.put(`/event-artists/${encodeURIComponent(artistId)}`, artist);
  return res.data;
};

export const deleteEventArtist = async (artistId) => {
  const res = await axiosInstance.delete(`/event-artists/${encodeURIComponent(artistId)}`);
  return res.data;
};

export const isEventOnly = (event) => {
  if (!event) return false;

  const id = String(event.eventId || event.id || '').trim().toUpperCase();
  if (
    id.startsWith('CSDIN') ||
    id.startsWith('DIN') ||
    id.startsWith('CSSTR') ||
    id.startsWith('STR') ||
    id.startsWith('CSPLY') ||
    id.startsWith('PLY') ||
    id.startsWith('CSACT') ||
    id.startsWith('ACT')
  ) {
    return false;
  }

  const category = String(event.categoryName || event.category || '').trim().toLowerCase();
  const nonEventCategories = [
    'dining',
    'fine dining',
    'casual dining',
    'restaurant',
    'restaurants',
    'stores',
    'store',
    'play',
    'sports & play',
    'activities',
    'activity',
  ];
  if (
    nonEventCategories.some(
      (nec) => category === nec || category.includes('dining') || category.includes('restaurant')
    )
  ) {
    return false;
  }

  const subcategory = String(event.subcategoryName || event.subcategory || '').trim().toLowerCase();
  if (
    subcategory.includes('dining') ||
    subcategory.includes('restaurant') ||
    subcategory === 'stores' ||
    subcategory === 'store' ||
    subcategory === 'play' ||
    subcategory === 'activities' ||
    subcategory === 'activity'
  ) {
    return false;
  }

  const title = String(event.eventName || event.title || '').trim().toLowerCase();
  if (
    title.includes('fine dining') ||
    title.includes('buffet lunch') ||
    title.includes('buffet dinner') ||
    title.includes('candlelight dinner')
  ) {
    return false;
  }

  return true;
};

export const normalizeEventImageUrl = (img) => {
  if (!img || typeof img !== 'string') return '';
  const trimmed = img.trim().replace(/\\/g, '/');
  if (!trimmed) return '';
  if (/^(?:data:|https?:\/\/|blob:|\/)/i.test(trimmed)) return trimmed;
  return `/uploads/${trimmed.replace(/^uploads\//i, '')}`;
};

export const normalizeBackendEvents = (events = []) =>
  (Array.isArray(events) ? events : [])
    .filter((event) => isEventOnly(event) && isPresentOrFutureEvent(event))
    .map((event, index) => {
      const eventId = event.eventId || event.id || `backend-event-${index}`;
      const priceValue = Number(event.eventPrice) || Number(event.priceValue) || 499;
      const rawDate = event.eventDate || event.date || '';
      const formattedDate = formatIsoOrDisplayDate(rawDate);
      const formattedTime = event.eventTime ? formatTimeSlot(event.eventTime) : '';
      const rawImages = Array.isArray(event.eventImages)
        ? event.eventImages.map(normalizeEventImageUrl).filter(Boolean)
        : [];
      const rawImage = event.eventImage || rawImages[0] || event.image || '';
      const image = normalizeEventImageUrl(rawImage);
      const eventImages = rawImages.length > 0 ? rawImages : (image ? [image] : []);
      const mins = Number(event.durationMinutes);
      const duration =
        event.duration ||
        (!Number.isNaN(mins) && mins > 0
          ? mins <= 24
            ? `${mins} ${mins === 1 ? 'Hour' : 'Hours'}`
            : `${Number((mins / 60).toFixed(1))} Hours`
          : '');
      return {
        ...event,
        id: eventId,
        eventId,
        title: event.eventName || event.title || 'CitySpace Event',
        category: event.categoryName || event.category || 'Events',
        subcategory: event.subcategoryName || event.subcategory || '',
        location: event.eventLocation || event.location || 'CitySpace Venue',
        venueName: event.venueName || '',
        address: event.address || '',
        organizer: event.organizer || '',
        venue: event.venueName || event.eventLocation || event.location || 'CitySpace Venue',
        duration,
        ageLimit: event.ageLimit || '',
        eventDate: rawDate,
        date: formattedTime && !/\d{1,2}:\d{2}\s*(?:AM|PM)/i.test(formattedDate)
          ? `${formattedDate}, ${formattedTime}`
          : formattedDate,
        time: formattedTime || event.time || '05:30 PM',
        startDate: event.eventDate || event.startDate || '',
        price: event.eventPrice != null
          ? `₹${event.eventPrice} onwards`
          : (event.price || '₹499 onwards'),
        priceValue,
        rating: String(event.rating != null ? event.rating : "0.0"),
        image,
        eventImages,
        description: event.eventDescription || event.description || '',
      };
    });

// Book event
export const resolveBookingUserId = (userProfile = getAuthUser(), fallbackEmail = '') => {
  const user = userProfile || {};
  return String(
    user.userId ||
      user.user?.userId ||
      user.id ||
      user.user?.id ||
      (user.authId != null ? String(user.authId) : '') ||
      user.email ||
      fallbackEmail ||
      ''
  ).trim();
};

export const normalizeEventPaymentMethod = (rawMethod = '') => {
  const upper = String(rawMethod || '').trim().toUpperCase();
  if (!upper) return 'UPI';
  if (upper === 'COD' || upper === 'PAY_AT_VENUE' || upper.includes('VENUE')) {
    return 'PAY_AT_VENUE';
  }
  if (upper.includes('CARD')) return 'CARD';
  if (upper.includes('NET')) return 'NETBANKING';
  if (upper.includes('UPI') || upper.includes('GPAY') || upper.includes('PHONEPE') || upper.includes('PAYTM')) {
    return 'UPI';
  }
  return upper;
};

export const createEventBooking = async (bookingData = {}) => {
  const paymentMethod = normalizeEventPaymentMethod(bookingData.paymentMethod);
  const rawPhone = String(bookingData.attendeePhone || bookingData.phone || '').replace(/\D/g, '');
  const attendeeEmail = String(bookingData.attendeeEmail || bookingData.email || '').trim();
  const resolvedUserId = String(
    bookingData.userId || resolveBookingUserId(getAuthUser(), attendeeEmail)
  ).trim();

  const tickets = Math.max(1, Number(bookingData.numberOfTickets ?? bookingData.numberOfGuests ?? 1) || 1);
  const totalAmount = Number(bookingData.totalAmount ?? bookingData.amount ?? 0);

  const payload = {
    userId: resolvedUserId,
    eventId: String(bookingData.eventId || bookingData.id || '').trim(),
    vendorId: String(bookingData.vendorId || '').trim(),
    bookingDate: String(bookingData.bookingDate || '').trim(),
    slotId: String(bookingData.slotId || bookingData.bookingTime || '').trim(),
    ticketCategoryId: String(bookingData.ticketCategoryId || '').trim(),
    ticketTier: String(bookingData.ticketTier || '').trim(),
    numberOfTickets: tickets,
    numberOfGuests: tickets,
    amount: totalAmount,
    totalAmount,
    attendeeName: String(bookingData.attendeeName || bookingData.name || '').trim(),
    attendeeEmail,
    attendeePhone: rawPhone,
    specialRequests: String(bookingData.specialRequests || '').trim(),
    promoCode: String(bookingData.promoCode || '').trim(),
    paymentMethod,
    paymentApp: paymentMethod === 'UPI' ? String(bookingData.paymentApp || 'upi').trim() : '',
    upiId: paymentMethod === 'UPI' ? String(bookingData.upiId || '').trim() : '',
  };

  const res = await axiosInstance.post('/events/booking', payload);
  return res.data;
};

export const cancelEventBooking = async (bookingId) => {
  if (!bookingId) throw new Error('Booking ID is required');
  const res = await axiosInstance.post(`/events/booking/${encodeURIComponent(bookingId)}/cancel`);
  return res.data;
};

export const bookEvent = async (bookingData) => {
  return createEventBooking(bookingData);
};

export const executeEventBookingAndPayment = async ({
  bookingInput = {},
  eventTitle = 'Event Booking',
  description = 'Event ticket booking payment',
  attendee = {},
  themeColor = '#ffc857',
} = {}) => {
  const paymentMethod = normalizeEventPaymentMethod(bookingInput.paymentMethod);
  const attendeeEmail = String(
    attendee.email || bookingInput.attendeeEmail || ''
  ).trim();
  const attendeeName = String(
    attendee.name || bookingInput.attendeeName || ''
  ).trim();
  const attendeePhone = String(
    attendee.phone || bookingInput.attendeePhone || ''
  ).replace(/\D/g, '');
  const resolvedUserId = String(
    bookingInput.userId || resolveBookingUserId(getAuthUser(), attendeeEmail)
  ).trim();

  if (!resolvedUserId) {
    throw new Error('Please sign in first to proceed with your event booking.');
  }

  const createdBooking = await createEventBooking({
    ...bookingInput,
    userId: resolvedUserId,
    attendeeName,
    attendeeEmail,
    attendeePhone,
    paymentMethod,
  });

  const bookingId = createdBooking?.bookingId || createdBooking?.id;
  if (!bookingId) {
    throw new Error('Event booking was created without a confirmation ID.');
  }

  const payableAmount = Number(bookingInput.totalAmount ?? bookingInput.amount ?? createdBooking.amount ?? 0);

  if (paymentMethod === 'PAY_AT_VENUE' || payableAmount <= 0) {
    return {
      booking: createdBooking,
      bookingId,
      status: createdBooking.status || 'CONFIRMED',
      paymentStatus: paymentMethod === 'PAY_AT_VENUE' ? 'PENDING' : 'SUCCESS',
      transactionId: paymentMethod === 'PAY_AT_VENUE' ? 'PAY-AT-VENUE' : 'FREE-PASS',
      razorpayOrderId: '',
      razorpayPaymentId: '',
      userId: resolvedUserId,
    };
  }

  let paymentCallbackStarted = false;

  try {
    const orderResponse = await createPaymentOrder(bookingId, resolvedUserId);
    if (!orderResponse?.razorpayOrderId || !orderResponse?.razorpayKeyId || Number(orderResponse.amount) <= 0) {
      throw new Error('Unable to start Razorpay checkout for this event booking.');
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
        currency: orderResponse.currency || 'INR',
        name: eventTitle || 'CitySpace Event',
        description: description || 'Event ticket booking payment',
        order_id: orderResponse.razorpayOrderId,
        ...(paymentMethod === 'CARD'
          ? {
              method: 'card',
              ...(orderResponse.razorpayCustomerId
                ? { customer_id: orderResponse.razorpayCustomerId }
                : {}),
            }
          : {}),
        prefill: {
          name: attendeeName,
          email: attendeeEmail,
          contact: attendeePhone,
        },
        handler: async (response) => {
          paymentCallbackStarted = true;
          try {
            const verification = await verifyPayment(response);
            if (verification?.paymentStatus !== 'SUCCESS') {
              throw new Error('Payment verification did not succeed. Please contact support.');
            }
            settle(resolve, response);
          } catch (verifyError) {
            settle(reject, verifyError);
          }
        },
        modal: {
          ondismiss: () =>
            settle(
              reject,
              new Error('Payment was cancelled. Your event booking was not confirmed.')
            ),
        },
        theme: { color: themeColor },
      });

      checkout.on('payment.failed', (failureResponse) =>
        settle(
          reject,
          new Error(failureResponse?.error?.description || 'Razorpay payment failed.')
        )
      );

      checkout.open();
    });

    return {
      booking: {
        ...createdBooking,
        status: 'CONFIRMED',
        bookingStatus: 'CONFIRMED',
        paymentStatus: 'SUCCESS',
        razorpayOrderId: paymentResponse.razorpay_order_id,
        razorpayPaymentId: paymentResponse.razorpay_payment_id,
      },
      bookingId,
      status: 'CONFIRMED',
      paymentStatus: 'SUCCESS',
      transactionId: paymentResponse.razorpay_payment_id,
      razorpayOrderId: paymentResponse.razorpay_order_id,
      razorpayPaymentId: paymentResponse.razorpay_payment_id,
      userId: resolvedUserId,
    };
  } catch (paymentError) {
    if (!paymentCallbackStarted) {
      try {
        await cancelEventBooking(bookingId);
      } catch (cancelErr) {
        console.error('Unable to release pending event booking:', cancelErr);
      }
    }
    throw paymentError;
  }
};

export default {
  fetchAllEvents,
  fetchEventsNearby,
  fetchEventCategories,
  fetchEventsByCategory,
  fetchEventById,
  searchEvents,
  createEvent,
  updateEvent,
  deleteEvent,
  fetchEventSlots,
  fetchEventTicketCategories,
  fetchEventGuidelines,
  createEventSlot,
  updateEventSlotAvailability,
  fetchBookingsByUser,
  fetchAllBookings,
  fetchBookingsByVendor,
  fetchBookingsByEvent,
  fetchBookingsByStatus,
  fetchArtistsByEvent,
  fetchArtistById,
  createEventArtist,
  updateEventArtist,
  deleteEventArtist,
  normalizeEventImageUrl,
  normalizeBackendEvents,
  isEventOnly,
  resolveBookingUserId,
  normalizeEventPaymentMethod,
  createEventBooking,
  cancelEventBooking,
  bookEvent,
  executeEventBookingAndPayment,
};
