import { useState, useMemo, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import {
  FiArrowLeft,
  FiMapPin,
  FiStar,
  FiClock,
  FiCalendar,
  FiUsers,
  FiCheckCircle,
  FiShield,
  FiSmartphone,
  FiHeadphones,
  FiExternalLink,
  FiX,
  FiTag
} from 'react-icons/fi';
import './ActivityDetailPage.css';
import { getActivityFullDetails } from '../../../api/activityApi';
import { getActivityTimingMeta, DEFAULT_TIME_SLOTS, hasVipAccess } from '../../../utils/activityTiming';
import ReviewsSection from '../../common/ReviewsSection';
import { isUserLoggedIn, requireAuthForBooking } from '../../../utils/authCheck';

const ActivityDetailPage = () => {
  const { id } = useParams();
  const cleanId = String(id || '').replace(/^activity:/i, '');
  const navigate = useNavigate();
  const location = useLocation();
  const stateActivity = location.state?.activity || location.state?.event || location.state?.experience || null;
  const returnTo = location.state?.returnTo || '/activities';
  const returnToState = { restoreScrollY: location.state?.returnScrollY };
  const [activity, setActivity] = useState(stateActivity || null);
  const [loading, setLoading] = useState(!stateActivity && Boolean(cleanId));
  const [error, setError] = useState(null);
  const [authWarning, setAuthWarning] = useState("");
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (!cleanId) return;
      if (!stateActivity) setLoading(true);
      setError(null);
      try {
        const data = await getActivityFullDetails(cleanId);
        if (!cancelled && data) {
          setActivity((prev) => ({ ...(prev || {}), ...data }));
          return;
        }
      } catch (err) {
        if (!cancelled) {
          console.error(`Error loading activity with ID "${cleanId}":`, err);
          if (!stateActivity) {
            setError(err?.response?.data?.message || 'Activity not found');
          }
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [cleanId, stateActivity]);
  const isVipSupported = useMemo(() => hasVipAccess(activity), [activity]);

  const basePrice = Number(activity?.price ?? 0);
  const vipPrice = Math.round(basePrice * 2.2);

  const ticketOptions = useMemo(() => {
    const rawTiers = Array.isArray(activity?.ticketCategories) ? activity.ticketCategories : [];
    if (rawTiers.length > 0) {
      const mapped = rawTiers.map((item, idx) => ({
        key: String(item.id || `${item.tier}-${idx}`),
        ticketCategoryId: item.id || null,
        name: item.tier || 'General Access',
        price: Number(item.price ?? 0),
        capacity: item.capacity ?? null,
        availableCapacity: item.availableCapacity ?? item.capacity ?? null,
        perks: item.perks || '',
      }));
      const hasBaseTier = mapped.some(
        (t) => t.price === basePrice || t.name.toLowerCase().includes('general')
      );
      if (basePrice > 0 && !hasBaseTier) {
        return [
          {
            key: 'general',
            ticketCategoryId: null,
            name: 'General Access',
            price: basePrice,
            capacity: null,
            availableCapacity: null,
            perks: '',
          },
          ...mapped,
        ];
      }
      return mapped;
    }
    const defaults = [{
      key: 'general',
      ticketCategoryId: null,
      name: 'General Access',
      price: basePrice,
      capacity: null,
      availableCapacity: null,
      perks: '',
    }];
    if (isVipSupported) {
      defaults.push({
        key: 'vip',
        ticketCategoryId: null,
        name: 'VIP Entrance',
        price: vipPrice,
        capacity: null,
        availableCapacity: null,
        perks: '',
      });
    }
    return defaults;
  }, [activity?.ticketCategories, basePrice, vipPrice, isVipSupported]);

  const [ticketType, setTicketType] = useState('general');
  const [ticketCount, setTicketCount] = useState('');

  useEffect(() => {
    if (ticketOptions.length > 0 && !ticketOptions.some((opt) => opt.key === ticketType)) {
      setTicketType(ticketOptions[0].key);
    }
  }, [ticketOptions, ticketType]);

  const selectedOption = useMemo(
    () => ticketOptions.find((opt) => opt.key === ticketType) || ticketOptions[0] || { key: 'general', name: 'General Access', price: basePrice },
    [ticketOptions, ticketType, basePrice]
  );
  const today = useMemo(() => new Date(), []);

  const formatDateISO = (d) => {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };
  const todayIso = useMemo(() => formatDateISO(today), [today]);
  const formatDateDisplay = (dateObj) => {
    return dateObj.toLocaleDateString('en-US', {
      weekday: 'short',
      day: 'numeric',
      month: 'short'
    });
  };
    const upcomingDays = useMemo(() => {
    const days = [];
    for (let i = 0; i < 7; i++) {
      const nextD = new Date(today);
      nextD.setDate(today.getDate() + i);
      days.push({
        iso: formatDateISO(nextD),
        display: formatDateDisplay(nextD),
        label: i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : nextD.toLocaleDateString('en-US', { weekday: 'short' }),
        dateNum: nextD.getDate()
      });
    }
    return days;
  }, [today]);
  const timingMeta = useMemo(() => getActivityTimingMeta(activity), [activity]);
  const [selectedDateISO, setSelectedDateISO] = useState(upcomingDays[0].iso);
  const [selectedTime, setSelectedTime] = useState(
    timingMeta.isFixed ? timingMeta.timings : '08:00 PM'
  );
  const [isDatePickerModalOpen, setIsDatePickerModalOpen] = useState(false);
  const [isPolicyModalOpen, setIsPolicyModalOpen] = useState(false);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedSlotId, setSelectedSlotId] = useState('');
  const closeDatePickerModal = useCallback(() => {
    setIsDatePickerModalOpen(false);
  }, []);

  useEffect(() => {
    if (!isDatePickerModalOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') closeDatePickerModal();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDatePickerModalOpen, closeDatePickerModal]);

  // Lock body scroll when any modal in ActivityDetailPage is open
  useEffect(() => {
    const isAnyModalOpen = Boolean(isDatePickerModalOpen || isPolicyModalOpen);
    if (isAnyModalOpen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [isDatePickerModalOpen, isPolicyModalOpen]);

  const allVendorSlots = useMemo(() => {
    const raw = Array.isArray(activity?.slots) ? activity.slots : [];
    return raw.filter((s) => {
      const status = String(s?.status || 'ACTIVE').toUpperCase();
      const statusOk = status === 'ACTIVE' || status === 'AVAILABLE';
      const seatsOk = s?.availableSeats == null || Number(s.availableSeats) > 0;
      return statusOk && seatsOk;
    });
  }, [activity?.slots]);

  const hasVendorSlots = allVendorSlots.length > 0;
  const showFixedHours = timingMeta.isFixed && !hasVendorSlots;

  const slotCountByDate = useMemo(() => {
    const counts = {};
    allVendorSlots.forEach((s) => {
      if (s.slotDate) counts[s.slotDate] = (counts[s.slotDate] || 0) + 1;
    });
    return counts;
  }, [allVendorSlots]);

  const availableSlotDates = useMemo(
    () => [...new Set(allVendorSlots.map((s) => s.slotDate).filter((d) => d && d >= todayIso))].sort(),
    [allVendorSlots, todayIso]
  );

  useEffect(() => {
    const rawEventIso =
      activity?.eventDate && /^\d{4}-\d{2}-\d{2}/.test(String(activity.eventDate))
        ? String(activity.eventDate).slice(0, 10)
        : '';
    if (hasVendorSlots) {
      if (rawEventIso && rawEventIso >= todayIso && (slotCountByDate[rawEventIso] || 0) > 0) {
        setSelectedDateISO(rawEventIso);
      } else if (availableSlotDates.length > 0) {
        setSelectedDateISO(availableSlotDates[0]);
      }
    } else if (rawEventIso && rawEventIso >= todayIso) {
      setSelectedDateISO(rawEventIso);
    }
    if (showFixedHours) {
      setSelectedTime(timingMeta.timings);
    }
  }, [activity?.id, activity?.eventDate, hasVendorSlots, availableSlotDates, slotCountByDate, showFixedHours, timingMeta.timings, todayIso]);

  const selectedDateDisplay = useMemo(() => {
    try {
      const [year, month, day] = selectedDateISO.split('-');
      const d = new Date(year, month - 1, day);
      return d.toLocaleDateString('en-US', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      });
    } catch {
      return selectedDateISO;
    }
  }, [selectedDateISO]);

  const vendorSlots = useMemo(() => {
    if (!hasVendorSlots) return [];
    return allVendorSlots.filter((s) => s.slotDate === selectedDateISO);
  }, [allVendorSlots, hasVendorSlots, selectedDateISO]);

  const timeSlots = useMemo(() => {
    if (hasVendorSlots) {
      return vendorSlots.map((s) => s.label).filter(Boolean);
    }
    return DEFAULT_TIME_SLOTS;
  }, [hasVendorSlots, vendorSlots]);

  useEffect(() => {
    if (hasVendorSlots) {
      if (vendorSlots.length > 0) {
        const matched = vendorSlots.find((s) => s.slotId && s.slotId === selectedSlotId) || vendorSlots[0];
        setSelectedTime(matched.label);
        setSelectedSlotId(matched.slotId || '');
      } else {
        setSelectedTime('');
        setSelectedSlotId('');
      }
    } else {
      setSelectedSlotId('');
    }
  }, [hasVendorSlots, vendorSlots, selectedSlotId]);

  const selectedSlot = useMemo(
    () => vendorSlots.find((s) => s.slotId === selectedSlotId) || vendorSlots[0] || null,
    [vendorSlots, selectedSlotId]
  );

  const toAvailabilityLimit = (value) => {
    if (value == null || value === '') return null;
    const count = Number(value);
    return Number.isFinite(count) ? Math.max(0, Math.floor(count)) : null;
  };
  const knownAvailabilityLimits = [
    toAvailabilityLimit(selectedOption?.availableCapacity),
    selectedSlot ? toAvailabilityLimit(selectedSlot.availableSeats) : null,
  ].filter((limit) => limit != null);
  const maxSelectableTickets = knownAvailabilityLimits.length > 0
    ? Math.min(...knownAvailabilityLimits)
    : 10;
  const isSelectedTicketSoldOut = toAvailabilityLimit(selectedOption?.availableCapacity) === 0;
  const isSelectedSlotSoldOut = Boolean(
    selectedSlot && toAvailabilityLimit(selectedSlot.availableSeats) === 0
  );
  const isBookingUnavailable = isSelectedTicketSoldOut || isSelectedSlotSoldOut;

useEffect(() => {
  setTicketCount((prev) => {
    if (prev === '') {
      return '';
    }
    return Math.min(Number(prev), maxSelectableTickets);
  });
}, [maxSelectableTickets]);

  const isSlotRequiredButMissing = hasVendorSlots && vendorSlots.length === 0;

  const unitPrice = Number(selectedOption?.price ?? basePrice);
  const subtotal = unitPrice * (Number(ticketCount) || 0);
  const totalAmount = subtotal; // Booking fee is FREE

  if (loading) {
    return (
      <div className="adp-wrapper" style={{ display: 'grid', placeItems: 'center', minHeight: '60vh' }}>
        <p>Loading activity...</p>
      </div>
    );
  }

  if (!activity) {
    return (
      <div className="adp-wrapper" style={{ display: 'grid', placeItems: 'center', minHeight: '60vh' }}>
        <div style={{ textAlign: 'center' }}>
          <h2>Activity Not Found</h2>
          <p style={{ color: '#6b7280', margin: '10px 0 20px' }}>
            {error || 'The activity you are looking for does not exist.'}
          </p>
          <button className="adp-back-btn" onClick={() => navigate(returnTo, { state: returnToState })}>
            <FiArrowLeft /> Back to Activities
          </button>
        </div>
      </div>
    );
  }

  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
    `${activity.venue || activity.title}${activity.location ? `, ${activity.location}` : ''}`
  )}`;

  // Effective time string to pass to booking
  const finalTime = showFixedHours ? `Full Day (${timingMeta.timings})` : selectedTime;

  const buildActivityBooking = () => {
    const bookingId = `CS-2026-${Math.floor(100000 + Math.random() * 900000)}`;
    const taxesAndFees = Math.round(subtotal * 0.09);
    const total = subtotal + taxesAndFees;
    const ticketLabel = selectedOption?.name || 'General Access';
    const selectedTicketCount = Number(ticketCount);

    return {
      id: bookingId,
      bookingId,
      type: 'activity',
      title: activity.title,
      name: activity.title,
      category: activity.category || '',
      venue: activity.venue || activity.location || activity.title,
      location: activity.location || activity.venue || '',
      image: activity.image,
      date: selectedDateDisplay,
      time: finalTime,
      ticketType: ticketLabel,
      ticketCount: selectedTicketCount,
      guestSummary: `${selectedTicketCount} ${selectedTicketCount > 1 ? 'Tickets' : 'Ticket'} (${ticketLabel})`,
      priceDetails: {
        subtotal,
        taxesAndFees,
        total
      },
      subtotal,
      taxesAndFees,
      total,
      amount: total,
      experience: {
        title: activity.title,
        date: selectedDateDisplay,
        time: finalTime,
        location: activity.venue || activity.location || '',
        image: activity.image
      }
    };
  };

  // Navigation handlers
  const handleBookTickets = () => {
    if (isSlotRequiredButMissing) {
      setIsDatePickerModalOpen(true);
      return;
    }
    if (isBookingUnavailable) {
      setAuthWarning('This ticket type or time slot is sold out.');
      return;
    }
    if (!isUserLoggedIn()) {
      setAuthWarning("First sign in, then proceed with booking.");
      requireAuthForBooking(navigate, "Please sign in first to proceed with booking.");
      return;
    }
    setAuthWarning("");
    const booking = buildActivityBooking();
    navigate(activity?.id ? `/activities/book/${activity.id}` : '/activities/book', {
      state: {
        activity,
        ticketType: selectedOption?.name || ticketType,
        selectedTier: selectedOption,
        selectedSlot,
        ticketCount: Number(ticketCount),
        selectedDate: selectedDateDisplay,
        selectedDateISO,
        selectedTime: finalTime,
        selectedSlotId,
        isFixedTiming: showFixedHours,
        basePrice: unitPrice,
        booking
      }
    });
  };

  return (
    <div className="adp-page">
      {/* ── Top Navigation & Breadcrumb (Image 1 top) ── */}
      <div className="adp-top-header">
        <button
          className="adp-back-link"
          onClick={() => navigate(returnTo, { state: returnToState })}
          aria-label="Back to Activities"
        >
          <FiArrowLeft className="adp-back-icon" />
          <span>Back to Activities</span>
        </button>

        <nav className="adp-breadcrumb" aria-label="Breadcrumb">
          <Link to="/home">Home</Link>
          <span className="adp-bc-sep">/</span>
          <Link to={returnTo} state={returnToState}>Activities</Link>
          <span className="adp-bc-sep">/</span>
          <span className="adp-bc-current">{activity.title}</span>
        </nav>
      </div>

      <div className="adp-main-layout">
        { }
        <div className="adp-left-content">
          { }
          <div className="adp-hero-banner">
            <img
              src={(Array.isArray(activity.images) && activity.images[activeImageIdx]) || activity.image}
              alt={activity.title}
              className="adp-banner-img"
            />
            {}
            <div className="adp-banner-badges">
              <span className="adp-badge-category">
                <FiTag className="adp-badge-icon" />
                {activity.category}
              </span>
              <span className="adp-badge-rating">
                <FiStar className="adp-star-icon" />
                Rated {Number(activity.rating || 0).toFixed(1)}
              </span>
            </div>
          </div>
          {Array.isArray(activity.images) && activity.images.length > 1 && (
            <div style={{ display: 'flex', gap: '8px', marginTop: '10px', overflowX: 'auto', paddingBottom: '4px' }}>
              {activity.images.map((imgUrl, idx) => (
                <button
                  key={`${imgUrl}-${idx}`}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  style={{
                    border: idx === activeImageIdx ? '2px solid #6366f1' : '1px solid #e5e7eb',
                    borderRadius: '8px',
                    padding: 0,
                    overflow: 'hidden',
                    width: '72px',
                    height: '52px',
                    flexShrink: 0,
                    cursor: 'pointer',
                    background: '#fff',
                  }}
                >
                  <img src={imgUrl} alt={`${activity.title} ${idx + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </button>
              ))}
            </div>
          )}

          { }
          <div className="adp-title-section">
            <h1 className="adp-main-title">{activity.title}</h1>
            <div className="adp-verified-row">
              <FiCheckCircle className="adp-verified-icon" />
              <span>Verified Organizer • CitySpace Experiences</span>
            </div>
          </div>

          { }
          <div className="adp-info-grid">
            {/* Card 1: DATE & TIME with Interactive Picker */}
            <div className="adp-info-card">
              <div className="adp-icon-wrap">
                <FiCalendar />
              </div>
              <div className="adp-card-body">
                <span className="adp-card-label">{showFixedHours ? timingMeta.detailHeader : 'DATE & TIME'}</span>
                <span className="adp-card-value">
                  {selectedDateDisplay} • {showFixedHours ? timingMeta.timings : (selectedTime || 'Select Slot')}
                </span>
                {showFixedHours && (
                  <span className="adp-fixed-badge-tag">Fixed Operating Hours • Full Day Entry</span>
                )}
                <button
                  type="button"
                  className="adp-change-btn"
                  onClick={() => setIsDatePickerModalOpen(true)}
                >
                  {showFixedHours ? 'Change Visit Date ▾' : 'Choose Date & Time ▾'}
                </button>
              </div>
            </div>

            { }
            <div className="adp-info-card">
              <div className="adp-icon-wrap">
                <FiMapPin />
              </div>
              <div className="adp-card-body">
                <div className="adp-card-label-row">
                  <span className="adp-card-label">VENUE LOCATION</span>
                  <a
                    href={directionsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="adp-directions-link"
                  >
                    Get Directions <FiExternalLink />
                  </a>
                </div>
                <span className="adp-card-value">
                  {activity.venue || activity.title}{activity.location && activity.location !== activity.venue ? ` | ${activity.location}` : ''}
                </span>
                {(activity.meetingPoint || activity.locationType) && (
                  <span className="adp-card-subtext">
                    {[activity.locationType, activity.meetingPoint ? `Meeting Point: ${activity.meetingPoint}` : ''].filter(Boolean).join(' • ')}
                  </span>
                )}
              </div>
            </div>

            {/* Card 3: DURATION & TIMING */}
            <div className="adp-info-card">
              <div className="adp-icon-wrap">
                <FiClock />
              </div>
              <div className="adp-card-body">
                <span className="adp-card-label">DURATION & TIMING</span>
                <span className="adp-card-value">
                  {activity.duration || (timingMeta.isFixed ? 'Full Day Pass' : '2.5 Hours')} • {timingMeta.isFixed ? 'Fixed Hours' : 'Gates open 45m prior'}
                </span>
                <span className="adp-card-subtext">
                  {timingMeta.isFixed ? 'Park Operating Timings: ' : 'Show Timings: '}
                  {activity.timings || '10:00 AM – 8:00 PM'}
                </span>
              </div>
            </div>

            {/* Card 4: AUDIENCE & AGE */}
            <div className="adp-info-card">
              <div className="adp-icon-wrap">
                <FiUsers />
              </div>
              <div className="adp-card-body">
                <span className="adp-card-label">AUDIENCE & AGE</span>
                <span className="adp-card-value">
                  {activity.minParticipants != null || activity.maxParticipants != null
                    ? `${activity.minParticipants ?? 1}–${activity.maxParticipants ?? '∞'} Participants`
                    : 'All Ages • Family Friendly'}
                </span>
                <span className="adp-card-subtext">
                  {(activity.tags && activity.tags.join(' • ')) || 'Kids & Adults Welcome'}
                </span>
              </div>
            </div>
          </div>

          {/* ── 3. About the Event (Image 2) ── */}
          <section className="adp-section-card">
            <h2 className="adp-section-heading">About the Event</h2>
            <p className="adp-about-desc">
              {activity.description ||
                `Celebrate and experience the top attractions at ${activity.title}. Featuring world-class amenities, thrilling highlights, curated dining, and immersive entertainment for all age groups.`}
            </p>
          </section>

          {/* ── 4. What to Expect & Inclusions (Image 3) ── */}
          <section className="adp-section-card">
            <h2 className="adp-section-heading">What to Expect & Inclusions</h2>
            <ul className="adp-inclusions-list">
              {Array.isArray(activity.highlights) && activity.highlights.length > 0 ? (
                activity.highlights.map((highlight, idx) => (
                  <li key={idx} className="adp-inclusion-item">
                    <FiCheckCircle className="adp-check-icon" />
                    <span>{highlight}</span>
                  </li>
                ))
              ) : (
                <>
                  <li className="adp-inclusion-item">
                    <FiCheckCircle className="adp-check-icon" />
                    <span>Full event access with seamless digital entry ticket</span>
                  </li>
                  <li className="adp-inclusion-item">
                    <FiCheckCircle className="adp-check-icon" />
                    <span>Dedicated on-ground staff and medical assistance</span>
                  </li>
                  <li className="adp-inclusion-item">
                    <FiCheckCircle className="adp-check-icon" />
                    <span>High-fidelity acoustic sound & stage illumination</span>
                  </li>
                  <li className="adp-inclusion-item">
                    <FiCheckCircle className="adp-check-icon" />
                    <span>Convenient parking and transit connectivity</span>
                  </li>
                </>
              )}
            </ul>
          </section>

          {/* ── 5. Offers & Deals (from Vendor Dashboard) ── */}
          {Array.isArray(activity.offers) && activity.offers.length > 0 && (
            <section className="adp-section-card">
              <h2 className="adp-section-heading">Offers & Deals</h2>
              <div style={{ display: 'grid', gap: '10px' }}>
                {activity.offers.map((offer, idx) => (
                  <div
                    key={offer.offerId || idx}
                    style={{
                      padding: '12px 14px',
                      borderRadius: '10px',
                      background: '#f5f3ff',
                      border: '1px solid #ddd6fe',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                      <strong style={{ color: '#4c1d95', fontSize: '14px' }}>{offer.offerTitle}</strong>
                      {offer.slotsLeft != null && (
                        <span style={{ fontSize: '12px', fontWeight: 600, color: '#6d28d9' }}>
                          {offer.slotsLeft} slots left
                        </span>
                      )}
                    </div>
                    {offer.description && (
                      <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#4b5563' }}>{offer.description}</p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* ── 6. Important Guidelines & FAQs (Image 4) ── */}
          <section className="adp-section-card">
            <h2 className="adp-section-heading">Important Guidelines & FAQs</h2>
            <ul className="adp-faqs-list">
              {Array.isArray(activity.guidelines) && activity.guidelines.length > 0 ? (
                activity.guidelines.map((item, idx) => <li key={idx}>{item}</li>)
              ) : (
                <>
                  <li>Please arrive at least 30 minutes before showtime to complete security check-in.</li>
                  <li>A valid digital ticket with QR code and government photo ID must be presented at the gate.</li>
                  <li>Professional cameras, outside food, and beverages are not permitted inside the arena.</li>
                  <li>
                    {activity.freeCancellationHours != null
                      ? `Free cancellation available up to ${activity.freeCancellationHours} hours prior (${activity.refundPercentage ?? 100}% refund).`
                      : 'Free cancellation available up to 48 hours prior to event commencement.'}
                  </li>
                </>
              )}
            </ul>
          </section>

          {/* ── 7. Customer Ratings & Reviews (Store Style) ── */}
          <ReviewsSection
            targetId={activity?.id || id}
            targetName={activity?.name || activity?.title || 'Activity'}
            categoryName="Activities"
            allowDelete
            onRatingUpdate={(newAvg, totalCount) => {
              setActivity((prev) => {
                if (!prev || (prev.rating === newAvg && prev.reviewCount === totalCount)) return prev;
                return { ...prev, rating: newAvg, reviewCount: totalCount };
              });
            }}
          />
        </div>

        { }
        <aside className="adp-right-sidebar">
          <div className="adp-booking-box">
            {/* Price Header */}
            <div className="adp-price-header">
              <span className="adp-starting-price-label">STARTING PRICE</span>
              <div className="adp-price-val-row">
                <span className="adp-currency-symbol">₹</span>
                <span className="adp-price-number">{unitPrice}</span>
                <span className="adp-price-unit">/ person</span>
              </div>
              <span className="adp-taxes-tag">Taxes & fees included</span>
            </div>

            { }
            <div className="adp-date-badge-row">
              <div className="adp-date-badge">
                <FiCalendar className="adp-db-icon" />
                <span>
                  {selectedDateDisplay} • {showFixedHours ? `Full Day (${timingMeta.timings})` : (selectedTime || 'No slot selected')}
                </span>
              </div>
              <button
                type="button"
                className="adp-db-edit-btn"
                onClick={() => setIsDatePickerModalOpen(true)}
              >
                Change
              </button>
            </div>

            { }
            <div className="adp-ticket-type-sec">
              <span className="adp-field-label">Choose Ticket Type</span>
              <div className={`adp-ticket-options-row ${ticketOptions.length === 1 ? 'is-single' : ''}`}>
                {ticketOptions.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    className={`adp-ticket-chip ${selectedOption?.key === opt.key ? 'is-selected' : ''}`}
                    onClick={() => setTicketType(opt.key)}
                    disabled={opt.availableCapacity != null && Number(opt.availableCapacity) <= 0}
                  >
                    <span className="adp-chip-name">{opt.name}</span>
                    <span className="adp-chip-price">₹{opt.price}</span>
                    {opt.availableCapacity != null && (
                      <span className="adp-chip-availability">
                        {Number(opt.availableCapacity)} left{opt.capacity != null ? ` of ${opt.capacity}` : ''}
                      </span>
                    )}
                    {opt.perks && <span className="adp-chip-perks">{opt.perks}</span>}
                  </button>
                ))}
              </div>
              {selectedSlot?.availableSeats != null && (
                <div className="adp-selected-slot-availability">
                  Selected slot: {selectedSlot.availableSeats} seats left
                  {selectedSlot.capacity != null ? ` of ${selectedSlot.capacity}` : ''}
                </div>
              )}
            </div>

            {/* Number of Tickets Stepper */}
            <div className="adp-stepper-row">
              <span className="adp-stepper-label">Number of Tickets</span>
              <div className="adp-stepper-ctrl">
                <button
                  type="button"
                  className="adp-step-btn"
                  onClick={() => setTicketCount((prev) => Math.max(1, (Number(prev) || 1) - 1) )}
                  disabled={ticketCount === '' || Number(ticketCount) <= 1}
                  aria-label="Decrease tickets"
                >
                  −
                </button>
                <span className="adp-step-count">{ticketCount}</span>
                <button
                  type="button"
                  className="adp-step-btn"
                   onClick={() => setTicketCount((prev) =>    Math.min(maxSelectableTickets, (Number(prev) || 0) + 1)    )}
                  disabled={ maxSelectableTickets <= 0 ||    Number(ticketCount || 0) >= maxSelectableTickets}
                  aria-label="Increase tickets"
                >
                  +
                </button>
              </div>
            </div>
            <div className="adp-availability-note">
              {isSlotRequiredButMissing
                ? 'Choose an available slot to see the ticket limit.'
                : maxSelectableTickets > 0
                ? `Up to ${maxSelectableTickets} ticket${maxSelectableTickets === 1 ? '' : 's'} available for this ticket and slot.`
                : 'No tickets remain for this ticket type and time slot.'}
            </div>

            {/* Line items Breakdown */}
            <div className="adp-breakdown">
              <div className="adp-breakdown-row">
                <span>
                  {selectedOption?.name || 'General Access'} × {ticketCount}
                </span>
                <span>₹{subtotal}</span>
              </div>
              <div className="adp-breakdown-row">
                <span>Booking Fee</span>
                <span className="adp-fee-free-badge">FREE</span>
              </div>
            </div>

            <div className="adp-divider-line" />

            {/* Total Amount */}
            <div className="adp-total-row">
              <span className="adp-total-label">Total Amount</span>
              <span className="adp-total-price">₹{totalAmount}</span>
            </div>

            {/* Primary Action Button */}
            {authWarning && (
              <div
                style={{
                  padding: "10px 14px",
                  borderRadius: "10px",
                  background: "rgba(239, 68, 68, 0.12)",
                  border: "1px solid rgba(239, 68, 68, 0.35)",
                  color: "#b91c1c",
                  fontSize: "13px",
                  fontWeight: 700,
                  textAlign: "center",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                  marginBottom: "10px",
                }}
              >
                <span>⚠️</span>
                <span>{authWarning}</span>
              </div>
            )}
            <button
              type="button"
              className="adp-primary-book-btn"
              onClick={handleBookTickets}
              disabled={isBookingUnavailable && !isSlotRequiredButMissing}
            >
              {isSlotRequiredButMissing ? 'Select Available Slot' : 'Book Tickets'}
            </button>

            {/* Free cancellation policy note */}
            <div className="adp-policy-row">
              <FiShield className="adp-policy-shield-icon" />
              <span>
                Free cancellation up to {activity.freeCancellationHours ?? 24}h prior ·{' '}
                <button
                  type="button"
                  className="adp-policy-link"
                  onClick={() => setIsPolicyModalOpen(true)}
                >
                  Policy
                </button>
              </span>
            </div>

            {/* Trust Badges */}
            <div className="adp-trust-badges">
              <div className="adp-trust-item">
                <FiCheckCircle className="adp-trust-icon" />
                <span>100% Verified Event</span>
              </div>
              <div className="adp-trust-item">
                <FiSmartphone className="adp-trust-icon" />
                <span>Instant Mobile Tickets</span>
              </div>
              <div className="adp-trust-item">
                <FiHeadphones className="adp-trust-icon" />
                <span>Customer Support 24/7</span>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Date Picker Modal (Portaled to document.body) */}
      {isDatePickerModalOpen &&
        createPortal(
          <div className="adp-modal-overlay" onClick={closeDatePickerModal}>
          <div className="adp-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="adp-modal-header">
              <h3>{showFixedHours ? 'Choose Visit Date' : 'Choose Date & Time Slot'}</h3>
              <button
                type="button"
                className="adp-modal-close"
                onClick={closeDatePickerModal}
                aria-label="Close modal"
              >
                <FiX />
              </button>
            </div>

            <div className="adp-modal-body">
              {/* Quick Select Days */}
              <div className="adp-modal-sec">
                <label className="adp-modal-label">Select Date</label>
                <div className="adp-date-chips-grid">
                  {upcomingDays.map((day) => {
                    const isSelected = selectedDateISO === day.iso;
                    const daySlotCount = slotCountByDate[day.iso] || 0;
                    return (
                      <button
                        key={day.iso}
                        type="button"
                        className={`adp-date-chip ${isSelected ? 'is-active' : ''} ${hasVendorSlots && daySlotCount === 0 ? 'no-slots' : ''}`}
                        onClick={() => setSelectedDateISO(day.iso)}
                      >
                        <span className="adp-dc-day">{day.label}</span>
                        <span className="adp-dc-num">{day.dateNum}</span>
                        {hasVendorSlots && (
                          <span className="adp-dc-slots">
                            {daySlotCount > 0 ? `${daySlotCount} ${daySlotCount === 1 ? 'slot' : 'slots'}` : '—'}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Or Pick from Calendar */}
              <div className="adp-modal-sec">
                <label className="adp-modal-label">Or Pick Custom Date</label>
                <input
                  type="date"
                  className="adp-date-input"
                  min={formatDateISO(today)}
                  value={selectedDateISO}
                  onChange={(e) => setSelectedDateISO(e.target.value)}
                />
              </div>

              {/* Fixed Timing Notice OR Slot Picker */}
              {showFixedHours ? (
                <div className="adp-modal-sec">
                  <label className="adp-modal-label">Operating Timing (Fixed Hours)</label>
                  <div className="adp-fixed-timing-box">
                    <div className="adp-ftb-badge">
                      <FiClock /> Fixed Operating Hours
                    </div>
                    <div className="adp-ftb-title">{timingMeta.timings}</div>
                    <p className="adp-ftb-desc">
                      Theme and water parks operate on fixed daily timings. Your ticket gives you unlimited full-day access on the selected date. Arrive anytime during operating hours.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="adp-modal-sec">
                  <label className="adp-modal-label">Select Time Slot</label>
                  {isSlotRequiredButMissing ? (
                    <div className="adp-no-slots-box">
                      <div>No slots scheduled for {selectedDateDisplay}.</div>
                      {availableSlotDates.length > 0 && (
                        <div className="adp-no-slots-dates">
                          {availableSlotDates.map((iso) => {
                            const [y, m, d] = iso.split('-');
                            const label = formatDateDisplay(new Date(Number(y), Number(m) - 1, Number(d)));
                            return (
                              <button
                                key={iso}
                                type="button"
                                className="adp-quick-slot-date-btn"
                                onClick={() => setSelectedDateISO(iso)}
                              >
                                {label} ({slotCountByDate[iso]} {slotCountByDate[iso] === 1 ? 'slot' : 'slots'})
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="adp-time-slots-grid">
                      {timeSlots.map((slot, idx) => {
                        const matchedVendorSlot = vendorSlots.find((s) => s.label === slot);
                        const isSelected = matchedVendorSlot
                          ? selectedSlotId === matchedVendorSlot.slotId
                          : selectedTime === slot;
                        return (
                          <button
                            key={matchedVendorSlot?.slotId || `${slot}-${idx}`}
                            type="button"
                            className={`adp-time-slot-btn ${isSelected ? 'is-active' : ''}`}
                            onClick={() => {
                              setSelectedTime(slot);
                              setSelectedSlotId(matchedVendorSlot?.slotId || '');
                            }}
                          >
                            <FiClock className="adp-slot-clock-icon" />
                            <span>{slot}</span>
                            {matchedVendorSlot?.availableSeats != null && (
                              <span style={{ fontSize: '11px', opacity: 0.75, marginLeft: '4px' }}>
                                ({matchedVendorSlot.availableSeats} left
                                {matchedVendorSlot.capacity != null ? ` of ${matchedVendorSlot.capacity}` : ''})
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="adp-modal-footer">
              <button
                type="button"
                className="adp-modal-done-btn"
                disabled={isSlotRequiredButMissing}
                onClick={closeDatePickerModal}
              >
                {showFixedHours
                  ? `Confirm Date: ${selectedDateDisplay}`
                  : isSlotRequiredButMissing
                    ? 'Select a date with available slots'
                    : `Confirm: ${selectedDateDisplay} at ${selectedTime}`}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* 
          CANCELLATION POLICY MODAL (Portaled to document.body)
     */}
      {isPolicyModalOpen &&
        createPortal(
          <div className="adp-modal-overlay" onClick={() => setIsPolicyModalOpen(false)}>
          <div className="adp-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="adp-modal-header">
              <h3>Cancellation Policy</h3>
              <button
                type="button"
                className="adp-modal-close"
                onClick={() => setIsPolicyModalOpen(false)}
                aria-label="Close modal"
              >
                <FiX />
              </button>
            </div>
            <div className="adp-modal-body">
              <p style={{ color: '#374151', lineHeight: '1.6', marginBottom: '12px' }}>
                <strong>{activity.refundPercentage ?? 100}% Refund:</strong> Cancel up to {activity.freeCancellationHours ?? 24} hours before your scheduled entry time for a refund{activity.refundPercentage == null || Number(activity.refundPercentage) === 100 ? ' with no cancellation charges' : ''}.
              </p>
              <p style={{ color: '#374151', lineHeight: '1.6', marginBottom: '12px' }}>
                <strong>Instant Refund Processing:</strong> Refunds are automatically initiated back to the original payment method within 24 to 48 hours.
              </p>
              <p style={{ color: '#374151', lineHeight: '1.6' }}>
                <strong>Rescheduling:</strong> You can reschedule your date or time slot free of charge any time before the gates open.
              </p>
            </div>
            <div className="adp-modal-footer">
              <button
                type="button"
                className="adp-modal-done-btn"
                onClick={() => setIsPolicyModalOpen(false)}
              >
                Understood
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
export default ActivityDetailPage;
