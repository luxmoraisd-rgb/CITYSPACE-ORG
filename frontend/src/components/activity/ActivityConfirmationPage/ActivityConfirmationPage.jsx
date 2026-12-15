import { useState, useMemo, useEffect } from 'react';
import { useLocation, useNavigate, useSearchParams, Link } from 'react-router-dom';
import {
  FiCheck,
  FiCalendar,
  FiClock,
  FiMapPin,
  FiUser,
  FiPrinter,
  FiX,
  FiBookmark,
  FiCompass,
  FiShield,
  FiAlertCircle
} from 'react-icons/fi';
import {
  cancelActivityBooking,
  getActivityBookingById,
  getActivityById,
} from '../../../api/activityApi';
import './ActivityConfirmationPage.css';
import {
  formatIsoOrDisplayDate,
  isPresentOrFutureDateStr,
} from '../../../utils/eventSchedule';

export default function ActivityConfirmationPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const bookingIdParam = searchParams.get('bookingId');

  const [fetchedBooking, setFetchedBooking] = useState(null);
  const [loadingBooking, setLoadingBooking] = useState(
    Boolean(!location.state?.booking && bookingIdParam)
  );
  const [cancelError, setCancelError] = useState('');

  // Scroll to top on load
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  // Load booking from backend when navigated directly with ?bookingId=
  useEffect(() => {
    if (location.state?.booking || !bookingIdParam) {
      setLoadingBooking(false);
      return;
    }
    let active = true;
    setLoadingBooking(true);

    getActivityBookingById(bookingIdParam)
      .then(async (bData) => {
        let actData = null;
        if (bData?.activityId) {
          try {
            actData = await getActivityById(bData.activityId);
          } catch {
            actData = null;
          }
        }
        if (active && bData) {
          const resolvedId = bData.bookingId || bData.id || bookingIdParam;
          const paymentLabel =
            bData.paymentMethod === 'PAY_AT_VENUE'
              ? 'Pay at Venue'
              : bData.paymentMethod === 'CARD'
                ? 'Credit / Debit Card'
                : bData.paymentMethod === 'UPI'
                  ? `UPI (${bData.paymentApp || 'UPI'})`
                  : (bData.paymentMethod || 'Online Payment');

          setFetchedBooking({
            bookingId: resolvedId,
            backendBookingId: resolvedId,
            transactionId: bData.upiId || bData.paymentId || resolvedId,
            title: actData?.title || bData.activityId || 'Activity Booking',
            date: bData.bookingDate || actData?.date || formatIsoOrDisplayDate(bData.createdAt) || '',
            time: bData.slotId || actData?.timings || '',
            ticketType: 'General Access',
            ticketCount: Number(bData.numberOfGuests ?? 1),
            venue: actData?.venue || actData?.location || '',
            attendee: {
              fullName: bData.attendeeName || bData.userName || 'Guest',
              email: bData.attendeeEmail || bData.userEmail || '',
              phone: bData.attendeePhone || '',
            },
            paymentMethod: paymentLabel,
            status: bData.bookingStatus || 'PENDING',
            total: Number(bData.totalAmount ?? actData?.price ?? 0),
          });
        }
      })
      .catch((err) => {
        console.error('Unable to load booking confirmation:', err);
      })
      .finally(() => {
        if (active) setLoadingBooking(false);
      });

    return () => {
      active = false;
    };
  }, [location.state, bookingIdParam]);

  // Resolve booking data from navigation state or backend fetch
  const booking = useMemo(() => {
    const source = location.state?.booking || fetchedBooking;
    if (!source) return null;

    return {
      bookingId: source.bookingId || source.id || '',
      backendBookingId: source.backendBookingId || source.id || source.bookingId || '',
      transactionId: source.transactionId || source.bookingId || '',
      title: source.title || source.name || '',
      date:
        source.date && isPresentOrFutureDateStr(source.date)
          ? formatIsoOrDisplayDate(source.date)
          : (source.date || ''),
      time: source.time || '',
      ticketType: source.ticketType || 'General Access',
      ticketCount: source.ticketCount || 1,
      venue: source.venue || source.location || '',
      attendee: {
        fullName: source.attendee?.fullName || 'Guest',
        email: source.attendee?.email || '',
        phone: source.attendee?.phone || '',
      },
      paymentMethod: source.paymentMethod || 'Online Payment',
      status: source.status || source.paymentStatus || 'CONFIRMED',
      total: Number(source.total ?? source.amount ?? 0),
    };
  }, [location.state, fetchedBooking]);

  // Cancel / Manage Modal State
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [isCancelled, setIsCancelled] = useState(false);

  useEffect(() => {
    if (booking?.status && String(booking.status).toUpperCase() === 'CANCELLED') {
      setIsCancelled(true);
    }
  }, [booking]);

  // Print handler
  const handlePrint = () => {
    window.print();
  };

  // Cancel booking handler
  const handleConfirmCancel = async () => {
    if (!booking) return;
    setCancelError('');
    try {
      await cancelActivityBooking(booking.backendBookingId || booking.bookingId);
      try {
        const stored = localStorage.getItem('cityspace_bookings');
        if (stored) {
          const bookings = JSON.parse(stored);
          const updated = bookings.map((b) =>
            (b.bookingId === booking.bookingId || b.id === booking.bookingId)
              ? { ...b, status: 'Cancelled', paymentStatus: 'Refunded' }
              : b
          );
          localStorage.setItem('cityspace_bookings', JSON.stringify(updated));
        }
      } catch (e) {
        console.error(e);
      }
      setIsCancelled(true);
      setIsCancelModalOpen(false);
    } catch (apiErr) {
      console.error('Activity cancel API error:', apiErr);
      setCancelError(
        apiErr?.response?.data?.message ||
        apiErr?.response?.data?.error ||
        'Unable to cancel booking. Please sign in and try again.'
      );
    }
  };

  if (loadingBooking) {
    return (
      <div className="ac-page-wrapper" style={{ display: 'grid', placeItems: 'center', minHeight: '60vh' }}>
        <p>Loading booking confirmation...</p>
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="ac-page-wrapper" style={{ display: 'grid', placeItems: 'center', minHeight: '60vh' }}>
        <div style={{ textAlign: 'center', padding: '2rem' }}>
          <h2>No Booking Found</h2>
          <p style={{ color: '#64748b', margin: '0.75rem 0 1.25rem' }}>
            Please select an activity and complete a booking to view confirmation details.
          </p>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
            <button type="button" className="ac-btn ac-btn-bookings" onClick={() => navigate('/activities/my-bookings')}>
              Go to My Bookings
            </button>
            <button type="button" className="ac-btn ac-btn-explore" onClick={() => navigate('/activities')}>
              Explore Activities
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="ac-page-wrapper">
      {/* ── Top Bar Navigation ── */}
      <header className="ac-top-bar">
        <nav className="ac-breadcrumb" aria-label="Breadcrumb">
          <Link to="/home" className="ac-bc-link">Home</Link>
          <span className="ac-bc-sep">/</span>
          <Link to="/activities" className="ac-bc-link">Events</Link>
          <span className="ac-bc-sep">/</span>
          <span className="ac-bc-current">Booking Confirmation</span>
        </nav>

      </header>

      {/* ── Main Centered Confirmation Card (Images 1 & 2) ── */}
      <main className="ac-main-card">
        {/* Top Success Header */}
        <section className="ac-header-sec">
          <div className="ac-success-circle">
            <FiCheck className="ac-check-icon" />
          </div>

          <div className="ac-confirmed-pill">
            <FiShield className="ac-shield-icon" />
            <span>Booking Confirmed &amp; Reserved</span>
          </div>

          <h1 className="ac-success-title">Payment Successful &amp; Tickets Confirmed!</h1>

          <p className="ac-success-desc">
            Your digital pass has been generated. Confirmation details and admission pass have been sent to{' '}
            <strong>{booking.attendee.email}</strong>.
          </p>
        </section>

        {/* ── Digital Admission Pass Card (Image 1) ── */}
        <section className="ac-digital-pass-card">
          <div className="ac-pass-left">
            <div className="ac-pass-tag-row">
              <span className="ac-pass-badge">DIGITAL ADMISSION PASS</span>
              <span className="ac-pass-id">Pass ID: {booking.bookingId}</span>
            </div>

            <h2 className="ac-pass-title">{booking.title}</h2>

            <div className="ac-pass-details-list">
              <div className="ac-pass-detail-item">
                <FiCalendar className="ac-pass-icon" />
                <span>{booking.date}</span>
              </div>
              <div className="ac-pass-detail-item">
                <FiClock className="ac-pass-icon" />
                <span>{booking.time}</span>
              </div>
              <div className="ac-pass-detail-item">
                <FiMapPin className="ac-pass-icon" />
                <span>{booking.venue}</span>
              </div>
              <div className="ac-pass-detail-item">
                <FiUser className="ac-pass-icon" />
                <span>
                  Attendee: <strong>{booking.attendee.fullName}</strong> ({booking.ticketCount}{' '}
                  Ticket ({booking.ticketType}))
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* ── 2-Column Table of Booking Details (Image 2) ── */}
        <section className="ac-details-grid-table">
          {/* Row 1 */}
          <div className="ac-grid-cell">
            <span className="ac-cell-label">EXPERIENCE</span>
            <span className="ac-cell-value">{booking.title}</span>
          </div>
          <div className="ac-grid-cell">
            <span className="ac-cell-label">CONFIRMATION ID</span>
            <span className="ac-cell-value">{booking.bookingId}</span>
          </div>

          {/* Row 2 */}
          <div className="ac-grid-cell">
            <span className="ac-cell-label">SCHEDULED DATE</span>
            <span className="ac-cell-value">{booking.date}</span>
          </div>
          <div className="ac-grid-cell">
            <span className="ac-cell-label">SCHEDULED TIME</span>
            <span className="ac-cell-value">{booking.time}</span>
          </div>

          {/* Row 3 */}
          <div className="ac-grid-cell">
            <span className="ac-cell-label">PASSES &amp; TIER</span>
            <span className="ac-cell-value">
              {booking.ticketCount} Ticket ({booking.ticketType})
            </span>
          </div>
          <div className="ac-grid-cell">
            <span className="ac-cell-label">PRIMARY ATTENDEE</span>
            <span className="ac-cell-value">
              {booking.attendee.fullName} ({booking.attendee.email})
            </span>
          </div>

          {/* Row 4 */}
          <div className="ac-grid-cell">
            <span className="ac-cell-label">VENUE LOCATION</span>
            <span className="ac-cell-value">{booking.venue}</span>
          </div>
          <div className="ac-grid-cell">
            <span className="ac-cell-label">PAYMENT METHOD</span>
            <span className="ac-cell-value">{booking.paymentMethod}</span>
          </div>

          {/* Row 5 */}
          <div className="ac-grid-cell">
            <span className="ac-cell-label">TRANSACTION REF</span>
            <span className="ac-cell-value">{booking.transactionId}</span>
          </div>
          <div className="ac-grid-cell">
            <span className="ac-cell-label">STATUS</span>
            <span className={`ac-cell-value ${isCancelled ? 'cancelled' : ''}`}>
              {isCancelled ? 'Cancelled (Refund Processing)' : booking.status}
            </span>
          </div>

          {/* Row 6 */}
          <div className="ac-grid-cell highlight-total">
            <span className="ac-cell-label">TOTAL AMOUNT</span>
            <span className="ac-cell-value total-val">₹{booking.total.toLocaleString('en-IN')}</span>
          </div>
          <div className="ac-grid-cell shaded-empty" />
        </section>

        {/* ── Digital Check-in Alert Box (Image 2) ── */}
        <section className="ac-checkin-alert-box">
          <p className="ac-checkin-text">
            <strong>✓ Digital Check-in:</strong>{' '}
            {booking.time && (booking.time.includes('Full Day') || booking.time.includes('Fixed')) ? (
              <>Your ticket is valid for entry anytime during park operational hours (<strong>{booking.time}</strong>) on <strong>{booking.date}</strong> at <strong>{booking.venue}</strong>.</>
            ) : (
              <>Please arrive at <strong>{booking.venue}</strong> at least 20 minutes before <strong>{booking.time}</strong>.</>
            )}{' '}
            Keep your digital pass or confirmation number <strong>{booking.bookingId}</strong> ready on your mobile screen.
          </p>
        </section>

        {/* ── 4 Action Buttons Row (Image 2) ── */}
        <section className="ac-actions-row">
          {/* Button 1: Go to My Bookings */}
          <button
            type="button"
            className="ac-btn ac-btn-bookings"
            onClick={() => navigate('/activities/my-bookings')}
          >
            <FiBookmark className="ac-btn-icon" />
            <span>Go to My Bookings</span>
          </button>

          {/* Button 2: Print / Save Pass */}
          <button
            type="button"
            className="ac-btn ac-btn-print"
            onClick={handlePrint}
          >
            <FiPrinter className="ac-btn-icon" />
            <span>Print / Save Pass</span>
          </button>

          {/* Button 3: Cancel / Manage */}
          <button
            type="button"
            className="ac-btn ac-btn-cancel"
            onClick={() => setIsCancelModalOpen(true)}
            disabled={isCancelled}
          >
            <FiX className="ac-btn-icon" />
            <span>{isCancelled ? 'Booking Cancelled' : 'Cancel / Manage'}</span>
          </button>

          {/* Button 4: Explore More Events */}
          <button
            type="button"
            className="ac-btn ac-btn-explore"
            onClick={() => navigate('/activities')}
          >
            <FiCompass className="ac-btn-icon" />
            <span>Explore More Events</span>
          </button>
        </section>
      </main>

      {/* ── Cancel / Manage Modal ── */}
      {isCancelModalOpen && (
        <div className="ac-modal-overlay" onClick={() => setIsCancelModalOpen(false)}>
          <div className="ac-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="ac-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <FiAlertCircle style={{ color: '#ef4444', fontSize: '1.4rem' }} />
                <h3>Cancel Ticket &amp; Request Refund</h3>
              </div>
              <button
                type="button"
                className="ac-modal-close"
                onClick={() => setIsCancelModalOpen(false)}
              >
                <FiX />
              </button>
            </div>

            <div className="ac-modal-body">
              <p style={{ color: '#334155', lineHeight: '1.5', margin: '0 0 1rem' }}>
                Are you sure you want to cancel your booking for <strong>{booking.title}</strong>?
              </p>

              <div className="ac-refund-summary-box">
                <div className="ac-rsb-row">
                  <span>Pass ID</span>
                  <strong>{booking.bookingId}</strong>
                </div>
                <div className="ac-rsb-row">
                  <span>Paid Amount</span>
                  <strong>₹{booking.total.toLocaleString('en-IN')}</strong>
                </div>
                <div className="ac-rsb-row">
                  <span>Refund Policy</span>
                  <span style={{ color: '#ffc857', fontWeight: 600 }}>100% Full Refund</span>
                </div>
                <div className="ac-rsb-row highlight">
                  <span>Refund to Original Source</span>
                  <strong style={{ color: '#e5a935' }}>₹{booking.total.toLocaleString('en-IN')}</strong>
                </div>
              </div>

              <p style={{ fontSize: '0.82rem', color: '#64748b', marginTop: '0.85rem' }}>
                Refunds will be processed back to your original payment method ({booking.paymentMethod}) within 24–48 hours.
              </p>
              {cancelError && (
                <p style={{ color: '#b91c1c', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '6px', padding: '0.6rem 0.75rem', marginTop: '0.75rem', fontSize: '0.85rem' }}>
                  {cancelError}
                </p>
              )}
            </div>

            <div className="ac-modal-footer">
              <button
                type="button"
                className="ac-modal-back-btn"
                onClick={() => setIsCancelModalOpen(false)}
              >
                Keep Booking
              </button>
              <button
                type="button"
                className="ac-modal-danger-btn"
                onClick={handleConfirmCancel}
              >
                Confirm Cancellation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
