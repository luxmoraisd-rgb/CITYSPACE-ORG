import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiArrowRight } from 'react-icons/fi';
import './ReviewBookings.css';

const TABS = [
  { id: 'dining',     label: 'Dining',     route: '/dining' },
  { id: 'events',     label: 'Events',     route: '/events' },
  { id: 'stores',     label: 'Stores',     route: '/stores' },
  { id: 'activities', label: 'Activities', route: '/activities' },
  { id: 'play',       label: 'Play',       route: '/activities' },
];

export default function ReviewBookings() {
  const [activeTab, setActiveTab] = useState('dining');
  const navigate = useNavigate();

  // Check if any bookings are stored in localStorage
  const bookings = useMemo(() => {
    try {
      const stored = localStorage.getItem('cityspace_bookings');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          return parsed.filter((b) => {
            const cat = (b.type || b.category || '').toLowerCase();
            const tab = activeTab.toLowerCase();
            if (cat === tab) return true;
            if (tab === 'stores' && (cat === 'store' || cat === 'stores')) return true;
            if (tab === 'activities' && (cat === 'activity' || cat === 'activities')) return true;
            if (tab === 'play' && (cat === 'play' || cat === 'activity' || cat === 'activities')) return true;
            return false;
          });
        }
      }
    } catch {
      // fallback to empty
    }
    return [];
  }, [activeTab]);

  const activeTabObj = TABS.find((t) => t.id === activeTab) || TABS[0];

  return (
    <div className="rb-page-wrapper">
      {/* ── Top Bar with back navigation ── */}
      <div className="rb-top-bar">
        <button
          className="rb-back-btn"
          onClick={() => navigate(-1)}
          aria-label="Back to Settings"
        >
          <FiArrowLeft />
          <span>Back</span>
        </button>

        <h1 className="rb-top-title">Review your bookings</h1>

        <div className="rb-spacer" />
      </div>

      <main className="rb-main-container">
        {/* ── Segmented Category Capsule Switcher ── */}
        <div className="rb-tabs-capsule" role="tablist" aria-label="Booking categories">
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={isActive}
                className={`rb-tab-btn ${isActive ? 'is-active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* ── Empty State or Bookings Content ── */}
        {bookings.length === 0 ? (
          <div className="rb-empty-state">
            {/* SVG Ticket Illustration matching the exact user screenshot */}
            <div className="rb-illustration-wrap" aria-hidden="true">
              <svg
                className="rb-illustration-svg"
                viewBox="0 0 240 180"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <defs>
                  {/* Soft drop shadow */}
                  <filter id="ticketShadow" x="-10%" y="-10%" width="130%" height="130%">
                    <feDropShadow
                      dx="0"
                      dy="8"
                      stdDeviation="12"
                      floodColor="#8b5cf6"
                      floodOpacity="0.16"
                    />
                  </filter>

                  {/* Gradient for front ticket */}
                  <linearGradient id="frontTicketGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#d8c5fa" />
                    <stop offset="100%" stopColor="#c5adfa" />
                  </linearGradient>

                  {/* Gradient for back ticket */}
                  <linearGradient id="backTicketGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#ffffff" />
                    <stop offset="100%" stopColor="#f3e8ff" />
                  </linearGradient>
                </defs>

                {/* ── Back Ticket (slanted slightly) ── */}
                <g transform="translate(65, 35) rotate(12)">
                  <path
                    d="M 10 0 
                       H 110 
                       A 8 8 0 0 1 118 8 
                       V 25 
                       A 10 10 0 0 0 118 45 
                       V 62 
                       A 8 8 0 0 1 110 70 
                       H 10 
                       A 8 8 0 0 1 2 62 
                       V 45 
                       A 10 10 0 0 0 2 25 
                       V 8 
                       A 8 8 0 0 1 10 0 
                       Z"
                    fill="url(#backTicketGrad)"
                    stroke="#c4b5fd"
                    strokeWidth="2"
                    strokeDasharray="none"
                  />
                  {/* Subtle perforated line inside back ticket */}
                  <line
                    x1="85"
                    y1="6"
                    x2="85"
                    y2="64"
                    stroke="#ddd6fe"
                    strokeWidth="1.5"
                    strokeDasharray="3 3"
                  />
                </g>

                {/* ── Front Ticket (main lavender voucher with star) ── */}
                <g transform="translate(30, 45) rotate(-10)" filter="url(#ticketShadow)">
                  <path
                    d="M 12 0 
                       H 128 
                       A 10 10 0 0 1 138 10 
                       V 28 
                       A 12 12 0 0 0 138 52 
                       V 70 
                       A 10 10 0 0 1 128 80 
                       H 12 
                       A 10 10 0 0 1 2 70 
                       V 52 
                       A 12 12 0 0 0 2 28 
                       V 10 
                       A 10 10 0 0 1 12 0 
                       Z"
                    fill="url(#frontTicketGrad)"
                  />

                  {/* Inner perforated tear line */}
                  <line
                    x1="102"
                    y1="8"
                    x2="102"
                    y2="72"
                    stroke="#ffffff"
                    strokeWidth="2"
                    strokeOpacity="0.45"
                    strokeDasharray="4 4"
                  />

                  {/* White star in the center of the voucher */}
                  <g transform="translate(50, 40) scale(1.1)">
                    <path
                      d="M 0 -16 
                         L 4.5 -4.8 
                         L 16 -3.8 
                         L 7.8 4.2 
                         L 10.2 15.6 
                         L 0 9.8 
                         L -10.2 15.6 
                         L -7.8 4.2 
                         L -16 -3.8 
                         L -4.5 -4.8 
                         Z"
                      fill="#ffffff"
                    />
                  </g>

                  {/* Sparkle 1 (top-right) */}
                  <path
                    d="M 78 18 L 80 22 L 84 24 L 80 26 L 78 30 L 76 26 L 72 24 L 76 22 Z"
                    fill="#ffffff"
                    opacity="0.85"
                  />

                  {/* Sparkle 2 (bottom-left) */}
                  <path
                    d="M 24 54 L 25.5 57 L 28.5 58.5 L 25.5 60 L 24 63 L 22.5 60 L 19.5 58.5 L 22.5 57 Z"
                    fill="#ffffff"
                    opacity="0.75"
                  />
                </g>
              </svg>
            </div>

            {/* Empty state text */}
            <h2 className="rb-empty-title">No bookings yet!</h2>
            <p className="rb-empty-subtitle">
              You haven't made any {activeTabObj.label.toLowerCase()} bookings yet. Explore trending experiences and plan your day out!
            </p>

            {/* CTA to explore the active category */}
            <button
              className="rb-explore-cta"
              onClick={() => navigate(activeTabObj.route)}
            >
              <span>Explore {activeTabObj.label}</span>
              <FiArrowRight />
            </button>
          </div>
        ) : (
          <div className="rb-bookings-list">
            {bookings.map((booking, index) => (
              <div key={booking.id || index} className="rb-booking-card">
                <span className="rb-booking-badge">{activeTabObj.label}</span>
                <h3 className="rb-booking-title">{booking.title || booking.name}</h3>
                <p className="rb-booking-date">
                  📅 {booking.date || 'Upcoming Booking'}
                </p>
                <p className="rb-booking-location">
                  📍 {booking.location || 'Chennai'}
                </p>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
