import { useState, useMemo, useEffect } from 'react';
import { useLocation, useNavigate, useParams, Link } from 'react-router-dom';
import {
  FiArrowLeft,
  FiMapPin,
  FiCalendar,
  FiClock,
  FiRefreshCw,
  FiUser,
  FiMail,
  FiPhone,
  FiShield,
  FiCheck,
  FiZap,
  FiCreditCard,
  FiFileText,
  FiCheckCircle,
  FiLock,
  FiX
} from 'react-icons/fi';
import './ActivityBookingPage.css';
import { isFixedTimingActivity } from '../../../utils/activityTiming';
import {
  getActivityFullDetails,
  createActivityBooking,
  cancelActivityBooking,
} from '../../../api/activityApi';
import { loadRazorpayCheckout, createPaymentOrder, verifyPayment } from '../../../api/paymentApi';
import {
  formatIsoOrDisplayDate,
  getUpcomingDatesList,
  getUpcomingIsoDate,
  isPresentOrFutureDateStr,
  parseSingleConcreteDate,
  toIsoDateString,
} from '../../../utils/eventSchedule';
import { isUserLoggedIn, requireAuthForBooking } from '../../../utils/authCheck';

const AVAILABLE_DATES = getUpcomingDatesList(9, 0);

const SHOWTIMES = ['08:00 PM', '05:30 PM', '10:00 PM'];

const QUICK_UPI_HANDLES = ['@okhdfcbank', '@okaxis', '@oksbi', '@paytm', '@ybl', '@upi'];
const availabilityLimit = (value) => {
  if (value == null || value === '') return null;
  const count = Number(value);
  return Number.isFinite(count) ? Math.max(0, Math.floor(count)) : null;
};

export default function ActivityBookingPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();
  const [fetchedActivity, setFetchedActivity] = useState(null);
  const [loadingActivity, setLoadingActivity] = useState(
    Boolean(!location.state?.activity && !location.state?.experience && id)
  );
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let active = true;
    const passedActivity = location.state?.activity || location.state?.experience;
    if (!passedActivity && id) {
      setLoadingActivity(true);
      setLoadError('');
      getActivityFullDetails(id)
        .then((res) => {
          if (active) setFetchedActivity(res || null);
        })
        .catch((err) => {
          if (active) {
            setLoadError(err?.response?.data?.message || 'Unable to load activity details.');
            setFetchedActivity(null);
          }
        })
        .finally(() => {
          if (active) setLoadingActivity(false);
        });
    } else {
      setLoadingActivity(false);
    }
    return () => {
      active = false;
    };
  }, [id, location.state]);

  // ── 1. Resolve Activity/Event Details from State or Backend API ──
  const eventData = useMemo(() => {
    const passedActivity = location.state?.activity || location.state?.experience || fetchedActivity;
    if (!passedActivity) {
      return null;
    }

    const base = Number(
      location.state?.selectedTier?.price ??
      location.state?.basePrice ??
      passedActivity.price ??
      0
    );
    const isFixed = location.state?.isFixedTiming !== undefined
      ? location.state.isFixedTiming
      : isFixedTimingActivity(passedActivity);
    const timings = passedActivity.timings || passedActivity.duration || '10:00 AM – 7:30 PM';
    const resolvedTime =
      location.state?.selectedTime ||
      (isFixed ? `Full Day (${timings})` : '08:00 PM');
    const rawDate =
      location.state?.selectedDate ||
      passedActivity.date ||
      passedActivity.eventDate ||
      '';
    const safeDateLabel =
      rawDate && isPresentOrFutureDateStr(rawDate)
        ? formatIsoOrDisplayDate(rawDate)
        : AVAILABLE_DATES[0];

    return {
      id: passedActivity.id || id || '',
      vendorId: passedActivity.vendorId || fetchedActivity?.vendorId || '',
      title: passedActivity.title || passedActivity.name || '',
      badge: passedActivity.category?.toUpperCase() || passedActivity.badge || 'ACTIVITY',
      venue: passedActivity.venue || passedActivity.location || '',
      location: passedActivity.location || passedActivity.venue || '',
      image: passedActivity.image || '',
      dateString: `${safeDateLabel} • ${resolvedTime}`,
      dateRangeText: `${safeDateLabel} (${timings})`,
      basePrice: base,
      timings,
      isFixedTiming: isFixed,
      category: passedActivity.category,
      tags: passedActivity.tags
    };
  }, [location.state, fetchedActivity, id]);

  // ── Step 1: Date & Showtime ──
  const [selectedDate, setSelectedDate] = useState(
    location.state?.selectedDate && isPresentOrFutureDateStr(location.state?.selectedDate)
      ? formatIsoOrDisplayDate(location.state.selectedDate)
      : AVAILABLE_DATES[0]
  );
  const [selectedShowtime, setSelectedShowtime] = useState(
    location.state?.selectedTime ||
    (eventData?.isFixedTiming ? `Full Day (${eventData?.timings || 'Park Hours'})` : SHOWTIMES[0])
  );

  // ── Step 2: Ticket Count ──
  const [ticketCount, setTicketCount] = useState(location.state?.ticketCount || 1);
  const selectedSlot = location.state?.selectedSlot;
  const knownAvailabilityLimits = [
    availabilityLimit(location.state?.selectedTier?.availableCapacity),
    availabilityLimit(selectedSlot?.availableSeats),
  ].filter((limit) => limit != null);
  const maxSelectableTickets = knownAvailabilityLimits.length > 0
    ? Math.min(...knownAvailabilityLimits)
    : 10;

  useEffect(() => {
    setTicketCount((previous) => Math.min(previous, Math.max(1, maxSelectableTickets)));
  }, [maxSelectableTickets]);

  // ── Step 3: Attendee Details ──
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');
  const [formErrors, setFormErrors] = useState({});

  // ── Step 4: Payment Method & Details ──
  const [paymentMethod, setPaymentMethod] = useState('upi'); // 'upi' | 'card' | 'venue'
  const [selectedUpiApp, setSelectedUpiApp] = useState('gpay'); // 'gpay' | 'phonepe' | 'paytm' | 'bhim'
  const [vpaId, setVpaId] = useState('');

  // Card details
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [cardName, setCardName] = useState('');

  // Promo Code State
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [promoError, setPromoError] = useState('');

  // Modal State
  const [isPolicyModalOpen, setIsPolicyModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState('');

  // Sync showtime when fetched activity has fixed timings
  useEffect(() => {
    if (eventData?.isFixedTiming && !location.state?.selectedTime) {
      setSelectedShowtime(`Full Day (${eventData.timings || 'Park Hours'})`);
    }
  }, [eventData, location.state]);

  // Scroll to top on mount
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  // ── Pricing Calculations ──
  const unitPrice = Number(location.state?.selectedTier?.price ?? eventData?.basePrice ?? 0);
  const ticketTypeLabel =
    location.state?.selectedTier?.name ||
    location.state?.booking?.ticketType ||
    (typeof location.state?.ticketType === 'string' && location.state.ticketType !== 'general' && location.state.ticketType !== 'vip'
      ? location.state.ticketType
      : 'General Access');

  const subtotal = unitPrice * ticketCount;

  // Promo Code Discount Calculation
  const discount = useMemo(() => {
    if (!appliedPromo) return 0;
    if (appliedPromo.code === 'CITY20') {
      return Math.round(subtotal * 0.2); // 20% OFF
    }
    if (appliedPromo.code === 'FESTIVE') {
      return Math.min(200, subtotal); // ₹200 OFF
    }
    return 0;
  }, [appliedPromo, subtotal]);

  const subtotalAfterDiscount = Math.max(0, subtotal - discount);

  // 9% GST as shown in the UI image (1299 * 0.09 = 117)
  const taxesAndFees = Math.round(subtotalAfterDiscount * 0.09);
  const totalAmount = subtotalAfterDiscount + taxesAndFees;

  // ── Apply Quick UPI Handle ──
  const handleQuickHandle = (handle) => {
    const username = vpaId ? vpaId.split('@')[0] : '';
    if (!username) return;
    setVpaId(`${username}${handle}`);
  };

  // ── Apply Promo Code ──
  const handleApplyPromo = (codeToApply) => {
    const code = (codeToApply || promoInput).trim().toUpperCase();
    setPromoError('');
    if (!code) {
      setPromoError('Please enter a promo code');
      return;
    }
    if (code === 'CITY20') {
      setAppliedPromo({ code: 'CITY20', label: '20% Off' });
      setPromoInput('CITY20');
    } else if (code === 'FESTIVE') {
      setAppliedPromo({ code: 'FESTIVE', label: '₹200 Festive Discount' });
      setPromoInput('FESTIVE');
    } else {
      setPromoError('Invalid coupon code. Try CITY20 or FESTIVE');
    }
  };

  // ── Validate Form ──
  const validateForm = () => {
    const errors = {};
    if (!fullName.trim()) errors.fullName = 'Please enter your full name';
    if (!email.trim() || !/^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(email.trim())) {
      errors.email = 'Please enter a valid email address';
    }
    if (!phone.trim() || phone.replace(/\D/g, '').length !== 10) {
      errors.phone = 'Please enter a valid 10-digit mobile number';
    }
    if (specialRequests.trim() && /^\d+$/.test(specialRequests.trim())) {
      errors.specialRequests = 'Please include text, not only numbers';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // ── Handle Final Booking ──
  const handleBookTicket = async () => {
    setBookingError('');
    if (maxSelectableTickets === 0) {
      setBookingError('No tickets remain for this ticket type and time slot.');
      return;
    }
    if (!isUserLoggedIn()) {
      setBookingError('First sign in, then proceed with booking.');
      requireAuthForBooking(navigate, 'Please sign in first to proceed with booking.');
      return;
    }
    if (!validateForm()) {
      document.getElementById('attendee-step-card')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    if (!eventData?.id) {
      setBookingError('Activity information is missing. Please select an activity from the list.');
      return;
    }

    setIsSubmitting(true);

    let createdBookingId = '';
    let paymentCallbackStarted = false;
    let razorpayPaymentId = '';
    try {
      const storedUser = localStorage.getItem('cityspace_user');
      const parsedUser = storedUser ? JSON.parse(storedUser) : null;
      const userId = String(
        parsedUser?.userId ||
        parsedUser?.user?.userId ||
        parsedUser?.id ||
        parsedUser?.user?.id ||
        (parsedUser?.authId != null ? String(parsedUser.authId) : '') ||
        parsedUser?.email ||
        email
      ).trim();

      const parsedDateObj = parseSingleConcreteDate(selectedDate);
      const bookingDateIso =
        location.state?.selectedDateISO ||
        (parsedDateObj ? toIsoDateString(parsedDateObj) : getUpcomingIsoDate(0));
      const backendPaymentMethod =
        paymentMethod === 'venue' ? 'PAY_AT_VENUE' : 'RAZORPAY';

      const apiRes = await createActivityBooking({
        userId,
        activityId: eventData.id,
        vendorId: eventData.vendorId || 'VND001',
        bookingDate: bookingDateIso,
        slotId: location.state?.selectedSlotId || selectedShowtime,
        ticketCategoryId: location.state?.selectedTier?.ticketCategoryId || '',
        numberOfGuests: ticketCount,
        attendeeName: fullName.trim(),
        attendeeEmail: email.trim(),
        attendeePhone: phone.replace(/\D/g, ''),
        specialRequests: specialRequests.trim(),
        promoCode: appliedPromo?.code || '',
        paymentMethod: backendPaymentMethod,
        paymentApp: '',
        upiId: '',
        totalAmount,
      });

      const realBookingId = apiRes?.bookingId || apiRes?.id;
      if (!realBookingId) {
        throw new Error('Booking was created without a confirmation ID.');
      }
      createdBookingId = realBookingId;
      let backendStatus = apiRes?.bookingStatus || (paymentMethod === 'venue' || Number(totalAmount) <= 0 ? 'CONFIRMED' : 'PENDING');

      if (paymentMethod !== 'venue' && Number(totalAmount) > 0) {
        const orderResponse = await createPaymentOrder(realBookingId, userId);
        if (!orderResponse?.razorpayOrderId || !orderResponse?.razorpayKeyId || Number(orderResponse.amount) <= 0) {
          throw new Error('Unable to start secure payment for this activity.');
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
            name: eventData.title,
            description: `Activity booking for ${ticketCount} ticket${ticketCount === 1 ? '' : 's'}`,
            order_id: orderResponse.razorpayOrderId,
            method: paymentMethod === 'card' ? { card: true } : { upi: true },
            prefill: {
              name: fullName.trim(),
              email: email.trim(),
              contact: phone.replace(/\D/g, ''),
            },
            handler: async (response) => {
              paymentCallbackStarted = true;
              try {
                const verification = await verifyPayment(response);
                if (verification?.paymentStatus !== 'SUCCESS') {
                  throw new Error('The payment could not be verified. Please contact support before retrying.');
                }
                settle(resolve, response);
              } catch (error) {
                settle(reject, error);
              }
            },
            modal: {
              ondismiss: () => settle(
                reject,
                new Error('Payment was cancelled. Your activity booking was not confirmed.')
              ),
            },
            theme: { color: '#ffc857' },
          });
          checkout.on('payment.failed', (response) => settle(
            reject,
            new Error(response?.error?.description || 'Activity payment failed.')
          ));
          checkout.open();
        });

        razorpayPaymentId = paymentResponse.razorpay_payment_id;
        backendStatus = 'CONFIRMED';
      }

      const resolvedTotal = Number(apiRes?.totalAmount ?? totalAmount);
      const persistedBooking = {
        id: realBookingId,
        bookingId: realBookingId,
        backendBookingId: realBookingId,
        activityId: apiRes?.activityId || eventData.id,
        vendorId: apiRes?.vendorId || eventData.vendorId || 'VND001',
        slotId: apiRes?.slotId || selectedShowtime,
        transactionId:
          paymentMethod === 'venue'
            ? 'PAY-AT-VENUE'
            : razorpayPaymentId,
        createdAt: apiRes?.createdAt || new Date().toISOString(),
        paidAt: backendStatus === 'CONFIRMED' ? new Date().toISOString() : null,
        title: eventData.title,
        name: eventData.title,
        type: 'activity',
        category: eventData.category || 'Activities',
        venue: eventData.venue,
        location: eventData.location,
        image: eventData.image,
        date: selectedDate,
        time: selectedShowtime,
        ticketType: ticketTypeLabel,
        ticketCount: Number(apiRes?.numberOfGuests ?? ticketCount),
        attendee: {
          fullName: apiRes?.attendeeName || fullName,
          email: apiRes?.attendeeEmail || email,
          phone: apiRes?.attendeePhone || phone,
          specialRequests: apiRes?.specialRequests ?? specialRequests,
        },
        paymentMethod:
          paymentMethod === 'upi'
            ? 'UPI Fast Pay'
            : paymentMethod === 'card'
              ? 'Credit / Debit Card'
              : 'Pay at Venue',
        subtotal,
        discount,
        taxesAndFees,
        amount: resolvedTotal,
        total: resolvedTotal,
        status:
          backendStatus === 'CONFIRMED'
            ? 'Paid online'
            : (paymentMethod === 'venue' ? 'Reserved (Pay at Venue)' : backendStatus),
        paymentStatus: paymentMethod === 'venue' ? 'Pending' : 'Completed',
        priceDetails: {
          subtotal: subtotalAfterDiscount,
          taxesAndFees,
          total: resolvedTotal,
        },
        guestSummary: `${Number(apiRes?.numberOfGuests ?? ticketCount)} ${Number(apiRes?.numberOfGuests ?? ticketCount) > 1 ? 'Tickets' : 'Ticket'} (${ticketTypeLabel})`,
        experience: {
          title: eventData.title,
          date: selectedDate,
          time: selectedShowtime,
          location: eventData.venue || eventData.location,
          image: eventData.image,
        },
      };

      try {
        const stored = localStorage.getItem('cityspace_bookings');
        const bookings = stored ? JSON.parse(stored) : [];
        localStorage.setItem(
          'cityspace_bookings',
          JSON.stringify([persistedBooking, ...(Array.isArray(bookings) ? bookings : [])])
        );
      } catch (storageErr) {
        console.error('Error saving booking summary to localStorage:', storageErr);
      }

      navigate(`/activities/confirmation?bookingId=${encodeURIComponent(realBookingId)}`, {
        state: { booking: persistedBooking },
      });
    } catch (apiError) {
      console.error('Activity booking API error:', apiError);
      if (createdBookingId && paymentMethod !== 'venue' && !paymentCallbackStarted) {
        try {
          await cancelActivityBooking(createdBookingId);
        } catch (cancelError) {
          console.error('Unable to release the pending activity booking:', cancelError);
        }
      }
      const status = apiError?.response?.status;
      if (status === 401 || status === 403) {
        setBookingError('Please sign in first to complete your activity booking.');
      } else {
        const errData = apiError?.response?.data;
        setBookingError(
          (typeof errData === 'string' ? errData : errData?.message || errData?.error) ||
          'Unable to complete booking right now. Please try again.'
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loadingActivity) {
    return (
      <div className="abp-page-wrapper" style={{ display: 'grid', placeItems: 'center', minHeight: '60vh' }}>
        <p>Loading activity booking details...</p>
      </div>
    );
  }

  if (!eventData) {
    return (
      <div className="abp-page-wrapper" style={{ display: 'grid', placeItems: 'center', minHeight: '60vh' }}>
        <div style={{ textAlign: 'center', padding: '2rem' }}>
          <h2>Activity Not Found</h2>
          <p style={{ color: '#4b5563', margin: '0.75rem 0 1.25rem' }}>
            {loadError || 'Please choose an activity from the activities page to book tickets.'}
          </p>
          <button
            type="button"
            className="abp-nav-back-btn"
            onClick={() => navigate('/activities')}
          >
            <FiArrowLeft />
            <span>Browse Activities</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="abp-page-wrapper">
      {/* ── Top Header Navigation Bar ── */}
      <header className="abp-top-navbar">
        <button
          type="button"
          className="abp-nav-back-btn"
          onClick={() => navigate(-1)}
          aria-label="Go back"
        >
          <FiArrowLeft />
          <span>Back</span>
        </button>

        <nav className="abp-breadcrumbs" aria-label="Breadcrumb">
          <Link to="/home" className="abp-bc-link">Home</Link>
          <span className="abp-bc-sep">/</span>
          <Link to="/activities" className="abp-bc-link">Activities</Link>
          <span className="abp-bc-sep">/</span>
          <span className="abp-bc-current">Book Tickets</span>
        </nav>

        <button
          type="button"
          className="abp-nav-my-bookings-btn"
          onClick={() => navigate('/activities/my-bookings')}
        >
          <span className="abp-pulsing-dot" />
          <span>View My Bookings →</span>
        </button>
      </header>

      {/* ── Main 2-Column Grid Layout ── */}
      <main className="abp-main-layout">
        {/* ════════════════════════════════════════════════════════════
            LEFT COLUMN: Step by step booking forms
           ════════════════════════════════════════════════════════════ */}
        <div className="abp-left-col">
          {/* Top Activity/Event Banner Card (Image 1) */}
          <div className="abp-event-card">
            <div className="abp-event-img-wrap">
              <img
                src={eventData.image}
                alt={eventData.title}
                className="abp-event-thumb"
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.style.display = 'none';
                }}
              />
            </div>

            <div className="abp-event-info">
              <div className="abp-event-badge-row">
                <span className="abp-event-badge">{eventData.badge}</span>
              </div>
              <h1 className="abp-event-title">{eventData.title}</h1>
              <div className="abp-event-meta-row">
                <div className="abp-meta-item">
                  <FiMapPin className="abp-meta-icon" />
                  <span>{eventData.venue}</span>
                </div>
              </div>
              <div className="abp-event-meta-row">
                <div className="abp-meta-item">
                  <FiCalendar className="abp-meta-icon" />
                  <span>{selectedDate} • {selectedShowtime}</span>
                </div>
                {eventData.isFixedTiming && (
                  <span className="abp-fixed-badge">Fixed Park Hours</span>
                )}
              </div>
            </div>

            <button
              type="button"
              className="abp-change-event-btn"
              onClick={() => navigate('/activities')}
              title="Select a different experience"
            >
              <FiRefreshCw className="abp-change-icon" />
              <span>Change Event</span>
            </button>
          </div>

          {/* ── STEP 1: Number of Tickets ── */}
          <section className="abp-step-card">
            <div className="abp-step-header">
              <div className="abp-step-number">1</div>
              <h2 className="abp-step-title">Number of Tickets</h2>
            </div>

            <div className="abp-ticket-counter-card">
              <div>
                <div className="abp-tcc-sub">Max 10 tickets per booking</div>
              </div>
              <div className="abp-stepper-ctrls">
                <button
                  type="button"
                  className="abp-step-btn"
                  onClick={() => setTicketCount((prev) => Math.max(1, prev - 1))}
                  disabled={ticketCount <= 1}
                  aria-label="Decrease tickets"
                >
                  −
                </button>
                <span className="abp-step-val">{ticketCount}</span>
                <button
                  type="button"
                  className="abp-step-btn"
                  onClick={() => setTicketCount((prev) => Math.min(maxSelectableTickets, prev + 1))}
                  disabled={ticketCount >= maxSelectableTickets || maxSelectableTickets === 0}
                  aria-label="Increase tickets"
                >
                  +
                </button>
              </div>
            </div>
          </section>

          {/* ────────────────────────────────────────────────────────────
              STEP 2: Primary Attendee Details (Image 2 & 3)
             ──────────────────────────────────────────────────────────── */}
          <section className="abp-step-card" id="attendee-step-card">
            <div className="abp-step-header between">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
                <div className="abp-step-number">2</div>
                <h2 className="abp-step-title">Primary Attendee Details</h2>
              </div>
            </div>

            <div className="abp-inputs-grid-2">
              <div className="abp-input-field">
                <label className="abp-input-label">
                  <FiUser className="abp-lbl-icon" />
                  <span>Full Name *</span>
                </label>
                <input
                  type="text"
                  className={`abp-text-input ${formErrors.fullName ? 'has-error' : ''}`}
                  placeholder="e.g. Tom Walker"
                  value={fullName}
                  onChange={(e) => {
                    const value = e.target.value.replace(/^\s+/, '');
                    setFullName(value ? value[0].toUpperCase() + value.slice(1) : '');
                    if (formErrors.fullName) setFormErrors((p) => ({ ...p, fullName: '' }));
                  }}
                />
                {formErrors.fullName && <span className="abp-err-msg">{formErrors.fullName}</span>}
              </div>

              <div className="abp-input-field">
                <label className="abp-input-label">
                  <FiMail className="abp-lbl-icon" />
                  <span>Email Address *</span>
                </label>
                <input
                  type="email"
                  className={`abp-text-input ${formErrors.email ? 'has-error' : ''}`}
                  placeholder="tom.walker@gmail.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value.toLowerCase().replace(/\s/g, ''));
                    if (formErrors.email) setFormErrors((p) => ({ ...p, email: '' }));
                  }}
                />
                {formErrors.email && <span className="abp-err-msg">{formErrors.email}</span>}
              </div>
            </div>

            <div className="abp-input-field" style={{ marginTop: '1rem' }}>
              <label className="abp-input-label">
                <FiPhone className="abp-lbl-icon" />
                <span>Phone Number * (10-digit Indian Mobile)</span>
              </label>
              <div className={`abp-phone-group ${formErrors.phone ? 'has-error' : ''}`}>
                <div className="abp-country-pill">
                  <span>IN +91</span>
                </div>
                <input
                  type="tel"
                  maxLength={10}
                  className="abp-phone-input"
                  placeholder="98765 43210"
                  value={phone}
                  onChange={(e) => {
                    const cleaned = e.target.value.replace(/\D/g, '').slice(0, 10);
                    setPhone(cleaned);
                    if (formErrors.phone) setFormErrors((p) => ({ ...p, phone: '' }));
                  }}
                />
              </div>
              {formErrors.phone && <span className="abp-err-msg">{formErrors.phone}</span>}
            </div>

            <div className="abp-input-field" style={{ marginTop: '1rem' }}>
              <label className="abp-input-label">
                <span>Special Requests or Notes (Optional)</span>
              </label>
              <input
                type="text"
                className={`abp-text-input ${formErrors.specialRequests ? 'has-error' : ''}`}
                placeholder="Wheelchair access, group seating requests..."
                value={specialRequests}
                onChange={(e) => {
                  setSpecialRequests(e.target.value);
                  if (formErrors.specialRequests) {
                    setFormErrors((prev) => ({ ...prev, specialRequests: '' }));
                  }
                }}
              />
              {formErrors.specialRequests && (
                <span className="abp-err-msg">{formErrors.specialRequests}</span>
              )}
            </div>
          </section>

          {/* ────────────────────────────────────────────────────────────
              STEP 3: Payment Method (Image 3)
             ──────────────────────────────────────────────────────────── */}
          <section className="abp-step-card">
            <div className="abp-step-header">
              <div className="abp-step-number">3</div>
              <h2 className="abp-step-title">Payment Method</h2>
            </div>

            {/* 4 Method Cards Grid */}
            <div className="abp-methods-grid">
              {/* UPI */}
              <div
                className={`abp-method-card ${paymentMethod === 'upi' ? 'is-active' : ''}`}
                onClick={() => setPaymentMethod('upi')}
                role="button"
                tabIndex={0}
              >
                <div className="abp-mc-top">
                  <div className="abp-mc-title-wrap">
                    <FiZap className="abp-mc-icon orange" />
                    <span className="abp-mc-name">UPI Fast Pay</span>
                  </div>
                  {paymentMethod === 'upi' && <span className="abp-mc-active-dot" />}
                </div>
                <div className="abp-mc-sub">GPay, PhonePe, Paytm, QR</div>
              </div>

              {/* Credit / Debit Card */}
              <div
                className={`abp-method-card ${paymentMethod === 'card' ? 'is-active' : ''}`}
                onClick={() => setPaymentMethod('card')}
                role="button"
                tabIndex={0}
              >
                <div className="abp-mc-top">
                  <div className="abp-mc-title-wrap">
                    <FiCreditCard className="abp-mc-icon blue" />
                    <span className="abp-mc-name">Credit / Debit Card</span>
                  </div>
                  {paymentMethod === 'card' && <span className="abp-mc-active-dot" />}
                </div>
                <div className="abp-mc-sub">Visa, Mastercard, RuPay</div>
              </div>

              {/* Pay at Venue */}
              <div
                className={`abp-method-card ${paymentMethod === 'venue' ? 'is-active' : ''}`}
                onClick={() => setPaymentMethod('venue')}
                role="button"
                tabIndex={0}
              >
                <div className="abp-mc-top">
                  <div className="abp-mc-title-wrap">
                    <FiMapPin className="abp-mc-icon red" />
                    <span className="abp-mc-name">Pay at Venue</span>
                  </div>
                  {paymentMethod === 'venue' && <span className="abp-mc-active-dot" />}
                </div>
                <div className="abp-mc-sub">Cash / Card at counter</div>
              </div>
            </div>

            {paymentMethod !== 'venue' && (
              <div className="abp-nested-payment-box">
                Payment is completed securely with Razorpay after you confirm your booking. Card and UPI details are entered only in the payment gateway.
              </div>
            )}

            {/* Nested Content for UPI (Image 3) */}
            {false && paymentMethod === 'upi' && (
              <div className="abp-nested-payment-box">
                {/* UPI App selector pills */}
                <div className="abp-upi-app-sec">
                  <label className="abp-sec-label">Choose your preferred UPI App:</label>
                  <div className="abp-upi-apps-row">
                    {[
                      { id: 'gpay', name: 'Google Pay', dotColor: '#34a853' },
                      { id: 'phonepe', name: 'PhonePe', dotColor: '#6739b7' },
                      { id: 'paytm', name: 'Paytm', dotColor: '#00b9f5' },
                      { id: 'bhim', name: 'BHIM UPI', dotColor: '#b45309' }
                    ].map((app) => (
                      <button
                        key={app.id}
                        type="button"
                        className={`abp-upi-app-pill ${selectedUpiApp === app.id ? 'is-active' : ''}`}
                        onClick={() => setSelectedUpiApp(app.id)}
                      >
                        <span className="abp-app-dot" style={{ backgroundColor: app.dotColor }} />
                        <span>{app.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* UPI ID input */}
                <div className="abp-form-sec" style={{ marginTop: '1rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <label className="abp-sec-label">
                      Enter your UPI ID / Virtual Payment Address *
                    </label>
                  </div>

                  <div className={`abp-vpa-input-group ${formErrors.vpaId ? 'has-error' : ''}`}>
                    <span className="abp-at-icon">@</span>
                    <input
                      type="text"
                      className="abp-vpa-input"
                      placeholder="e.g. tom@okhdfcbank or 9876543210@paytm"
                      value={vpaId}
                      onChange={(e) => {
                        setVpaId(e.target.value.replace(/\s/g, ''));
                        if (formErrors.vpaId) setFormErrors((p) => ({ ...p, vpaId: '' }));
                      }}
                    />
                  </div>
                  {formErrors.vpaId && <span className="abp-err-msg">{formErrors.vpaId}</span>}

                  {/* Quick Handles */}
                  <div className="abp-quick-handles-row">
                    <span className="abp-qh-label">Quick Handles:</span>
                    <div className="abp-qh-chips">
                      {QUICK_UPI_HANDLES.map((handle) => (
                        <button
                          key={handle}
                          type="button"
                          className="abp-qh-chip"
                          onClick={() => handleQuickHandle(handle)}
                        >
                          {handle}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Security Assurance */}
                  <div className="abp-upi-assurance">
                    <FiShield className="abp-ua-shield" />
                    <span>
                      A collect request of <strong>₹{totalAmount.toLocaleString('en-IN')}</strong> will be approved
                      seamlessly in your UPI App.
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Nested Content for Credit/Debit Card */}
            {false && paymentMethod === 'card' && (
              <div className="abp-nested-payment-box">
                <div className="abp-input-field">
                  <label className="abp-input-label">Card Number *</label>
                  <input
                    type="text"
                    maxLength={19}
                    className={`abp-text-input ${formErrors.cardNumber ? 'has-error' : ''}`}
                    placeholder="4111 2222 3333 4444"
                    value={cardNumber}
                    onChange={(e) => {
                      const val = e.target.value
                        .replace(/\D/g, '')
                        .replace(/(\d{4})/g, '$1 ')
                        .trim();
                      setCardNumber(val);
                    }}
                  />
                  {formErrors.cardNumber && <span className="abp-err-msg">{formErrors.cardNumber}</span>}
                </div>

                <div className="abp-inputs-grid-2" style={{ marginTop: '0.8rem' }}>
                  <div className="abp-input-field">
                    <label className="abp-input-label">Expiry Date *</label>
                    <input
                      type="text"
                      maxLength={5}
                      className={`abp-text-input ${formErrors.cardExpiry ? 'has-error' : ''}`}
                      placeholder="MM/YY"
                      value={cardExpiry}
                      onChange={(e) => {
                        let v = e.target.value.replace(/\D/g, '');
                        if (v.length > 2) v = `${v.slice(0, 2)}/${v.slice(2, 4)}`;
                        setCardExpiry(v);
                      }}
                    />
                  </div>
                  <div className="abp-input-field">
                    <label className="abp-input-label">CVV *</label>
                    <input
                      type="password"
                      maxLength={4}
                      className={`abp-text-input ${formErrors.cardCvv ? 'has-error' : ''}`}
                      placeholder="123"
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, ''))}
                    />
                  </div>
                </div>

                <div className="abp-input-field" style={{ marginTop: '0.8rem' }}>
                  <label className="abp-input-label">Cardholder Name *</label>
                  <input
                    type="text"
                    className="abp-text-input"
                    placeholder="e.g. Tom Walker"
                    value={cardName}
                    onChange={(e) => setCardName(e.target.value)}
                  />
                </div>
              </div>
            )}

            {/* Nested Content for Pay at Venue */}
            {paymentMethod === 'venue' && (
              <div className="abp-nested-payment-box">
                <div className="abp-venue-notice">
                  <FiMapPin className="abp-vn-icon" />
                  <div>
                    <strong>Pay upon Arrival at Venue</strong>
                    <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: '#4b5563' }}>
                      Your tickets will be held under your name & mobile number. Please settle payment via cash or card
                      at the box office reception at least 20 minutes before showtime.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* ────────────────────────────────────────────────────────────
              BOTTOM FULL-WIDTH BOOK TICKET BUTTON (Image 4)
             ──────────────────────────────────────────────────────────── */}
          <div className="abp-bottom-cta-wrap">
            {bookingError && (
              <div style={{ color: '#b91c1c', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px', padding: '0.75rem 1rem', marginBottom: '0.75rem', fontSize: '0.9rem' }}>
                {bookingError}
              </div>
            )}
            <button
              type="button"
              className="abp-main-book-btn"
              onClick={handleBookTicket}
              disabled={isSubmitting || maxSelectableTickets === 0}
            >
              {isSubmitting ? (
                <span>Securing Your Tickets...</span>
              ) : (
                <span>
                  {paymentMethod === 'venue' ? 'Reserve Ticket' : 'Pay Securely'}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* ════════════════════════════════════════════════════════════
            RIGHT COLUMN: Sticky Booking Summary (Image 1)
           ════════════════════════════════════════════════════════════ */}
        <aside className="abp-right-col">
          <div className="abp-summary-box">
            <div className="abp-sb-header">
              <FiFileText className="abp-sb-header-icon" />
              <h2 className="abp-sb-title">Booking Summary</h2>
            </div>

            {/* Event info snapshot box */}
            <div className="abp-sb-event-preview">
              <div className="abp-sb-ep-title">{eventData.title}</div>
              <div className="abp-sb-ep-datetime">
                {selectedDate} • {selectedShowtime}
              </div>
              <div className="abp-sb-ep-venue">{eventData.venue}</div>
            </div>

            {/* Promo Code Input & Apply */}
            <div className="abp-promo-sec">
              <div className="abp-promo-input-row">
                <input
                  type="text"
                  className="abp-promo-input"
                  placeholder="PROMO CODE (E.G. CITY20)"
                  value={promoInput}
                  onChange={(e) => {
                    setPromoInput(e.target.value.toUpperCase());
                    setPromoError('');
                  }}
                />
                <button
                  type="button"
                  className="abp-promo-apply-btn"
                  onClick={() => handleApplyPromo()}
                >
                  Apply
                </button>
              </div>

              {promoError && <div className="abp-promo-err">{promoError}</div>}
              {appliedPromo && (
                <div className="abp-promo-success">
                  <span>✓ {appliedPromo.code} applied ({appliedPromo.label})</span>
                  <button
                    type="button"
                    className="abp-promo-remove"
                    onClick={() => setAppliedPromo(null)}
                  >
                    Remove
                  </button>
                </div>
              )}

              {/* Suggestions */}
              <div className="abp-promo-suggestions">
                <span className="abp-ps-label">Try:</span>
                <button
                  type="button"
                  className="abp-ps-chip"
                  onClick={() => handleApplyPromo('CITY20')}
                >
                  CITY20
                </button>
                <button
                  type="button"
                  className="abp-ps-chip"
                  onClick={() => handleApplyPromo('FESTIVE')}
                >
                  FESTIVE
                </button>
              </div>
            </div>

            {/* Price Breakdown */}
            <div className="abp-price-breakdown">
              <div className="abp-pb-row">
                <span>{ticketTypeLabel} × {ticketCount}</span>
                <span>₹{subtotal.toLocaleString('en-IN')}</span>
              </div>

              {discount > 0 && (
                <div className="abp-pb-row discount">
                  <span>Promo Code Discount ({appliedPromo?.code})</span>
                  <span>-₹{discount.toLocaleString('en-IN')}</span>
                </div>
              )}

              <div className="abp-pb-row">
                <span>Taxes & Service Fee (9% GST)</span>
                <span>₹{taxesAndFees.toLocaleString('en-IN')}</span>
              </div>

              <div className="abp-pb-row">
                <span>Platform Booking Fee</span>
                <span className="abp-free-badge">FREE</span>
              </div>
            </div>

            <div className="abp-sb-divider" />

            {/* Total Amount Row */}
            <div className="abp-total-amount-row">
              <span className="abp-tar-label">Total Amount</span>
              <span className="abp-tar-val">₹{totalAmount.toLocaleString('en-IN')}</span>
            </div>

            {/* Payment via indicator */}
            <div className="abp-payment-via-row">
              <span className="abp-pvr-lbl">Payment via:</span>
              <span className="abp-pvr-val">
                {paymentMethod === 'upi' ? (
                  <>⚡ UPI (Fast Pay)</>
                ) : paymentMethod === 'card' ? (
                  <>💳 Credit / Debit Card</>
                ) : (
                  <>📍 Pay at Venue</>
                )}
              </span>
            </div>

            {/* 100% Refundable Booking Box */}
            <div className="abp-refundable-box">
              <div className="abp-rf-header">
                <FiShield className="abp-rf-shield" />
                <span className="abp-rf-title">100% Refundable Booking</span>
              </div>
              <p className="abp-rf-desc">
                Plans change? Cancel your tickets anytime up to 24 hours prior to the show for a full refund.
              </p>
              <button
                type="button"
                className="abp-rf-link"
                onClick={() => setIsPolicyModalOpen(true)}
              >
                View Cancellation Policy →
              </button>
            </div>

            {/* Trust Badges */}
            <div className="abp-trust-footer">
              <div className="abp-tf-item">
                <FiLock className="abp-tf-icon" />
                <span>256-Bit SSL Encrypted</span>
              </div>
              <div className="abp-tf-item">
                <FiCheckCircle className="abp-tf-icon" />
                <span>Instant Digital E-Tickets</span>
              </div>
            </div>
          </div>
        </aside>
      </main>

      {/* ── Cancellation Policy Modal ── */}
      {isPolicyModalOpen && (
        <div className="abp-modal-overlay" onClick={() => setIsPolicyModalOpen(false)}>
          <div className="abp-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="abp-modal-header">
              <h3>Cancellation Policy</h3>
              <button
                type="button"
                className="abp-modal-close-btn"
                onClick={() => setIsPolicyModalOpen(false)}
                aria-label="Close"
              >
                <FiX />
              </button>
            </div>
            <div className="abp-modal-body">
              <p style={{ color: '#374151', lineHeight: '1.6', marginBottom: '12px' }}>
                <strong>100% Refund:</strong> Cancel up to 24 hours before your scheduled entry time for a full refund with no cancellation charges.
              </p>
              <p style={{ color: '#374151', lineHeight: '1.6', marginBottom: '12px' }}>
                <strong>Instant Processing:</strong> Refunds are automatically initiated back to the original UPI / Card account within 24 to 48 hours.
              </p>
              <p style={{ color: '#374151', lineHeight: '1.6' }}>
                <strong>Free Rescheduling:</strong> Change your event date or showtime free of charge any time prior to the gates opening.
              </p>
            </div>
            <div className="abp-modal-footer">
              <button
                type="button"
                className="abp-modal-confirm-btn"
                onClick={() => setIsPolicyModalOpen(false)}
              >
                Understood
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
