import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiCheckCircle, FiAlertCircle } from 'react-icons/fi';
import './HelpCenter.css';

const CATEGORIES = [
  {
    id: 'Dining',
    label: 'Dining',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {/* Fork */}
        <path d="M7 2v8a2 2 0 0 0 2 2v10" />
        <path d="M4 2v6a2 2 0 0 0 2 2" />
        <path d="M10 2v6a2 2 0 0 1-2 2" />
        {/* Knife */}
        <path d="M16 2v20" />
        <path d="M16 2c2.5 0 4 2 4 6v4h-4" />
      </svg>
    ),
  },
  {
    id: 'Events',
    label: 'Events',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9" />
        <path d="M10 9v6l5-3-5-3z" />
      </svg>
    ),
  },
  {
    id: 'Other',
    label: 'Other',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9" />
        <circle cx="8" cy="12" r="1" fill="currentColor" />
        <circle cx="12" cy="12" r="1" fill="currentColor" />
        <circle cx="16" cy="12" r="1" fill="currentColor" />
      </svg>
    ),
  },
];

export default function HelpCenter() {
  const navigate = useNavigate();

  const [category, setCategory] = useState('Dining');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [message, setMessage] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [status, setStatus] = useState({ type: '', text: '' });

  const handleSubmit = (e) => {
    e.preventDefault();

    // Validation
    if (!fullName.trim() || !email.trim() || !message.trim()) {
      setStatus({
        type: 'error',
        text: 'Please fill in your full name, email address, and issue details.',
      });
      return;
    }

    // Email format check
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(email.trim())) {
      setStatus({
        type: 'error',
        text: 'Please enter a valid email address.',
      });
      return;
    }

    setIsSubmitting(true);
    setStatus({ type: '', text: '' });

    // Store support ticket locally
    const ticket = {
      id: `TICK-${Date.now().toString().slice(-6)}`,
      category,
      fullName: fullName.trim(),
      email: email.trim(),
      mobile: mobile.trim(),
      message: message.trim(),
      createdAt: new Date().toISOString(),
    };

    try {
      const existing = JSON.parse(localStorage.getItem('cityspace_support_tickets') || '[]');
      existing.unshift(ticket);
      localStorage.setItem('cityspace_support_tickets', JSON.stringify(existing));
    } catch {
      // fallback
    }

    // Prepare mailto link to target email
    const supportEmail = 'support@cityspace.in';
    const emailSubject = encodeURIComponent(`[CitySpace Support - ${category}] Ticket #${ticket.id} from ${ticket.fullName}`);
    const emailBody = encodeURIComponent(
      `Hello CitySpace Support Team,\n\n` +
      `Category: ${category}\n` +
      `Ticket ID: ${ticket.id}\n` +
      `User Name: ${ticket.fullName}\n` +
      `User Email: ${ticket.email}\n` +
      `User Mobile: ${ticket.mobile || 'Not provided'}\n\n` +
      `Issue Details:\n${ticket.message}\n\n` +
      `---\nSubmitted via CitySpace Help Center`
    );

    const mailtoLink = `mailto:${supportEmail}?cc=${encodeURIComponent(ticket.email)}&subject=${emailSubject}&body=${emailBody}`;

    setTimeout(() => {
      setIsSubmitting(false);
      setStatus({
        type: 'success',
        text: `Message dispatched successfully! A copy has been addressed to ${ticket.email} and our support desk.`,
      });

      // Trigger mail client
      window.open(mailtoLink, '_blank');

      // Clear input fields
      setFullName('');
      setEmail('');
      setMobile('');
      setMessage('');
    }, 600);
  };

  return (
    <div className="hc-page-wrapper">
      {/* ── Top Bar ── */}
      <header className="hc-top-bar">
        <button
          className="hc-back-btn"
          type="button"
          onClick={() => navigate('/settings')}
          aria-label="Back to Settings"
        >
          <FiArrowLeft />
          <span>Back to Settings</span>
        </button>

        <h1 className="hc-top-title">Help & Support</h1>

        <div className="hc-spacer" />
      </header>

      {/* ── Main Center Container ── */}
      <main className="hc-container">
        <div className="hc-card">
          <h2 className="hc-header-title">Send us a message</h2>

          {/* Status Banners */}
          {status.type === 'success' && (
            <div className="hc-success-banner" role="status">
              <FiCheckCircle size={20} />
              <span>{status.text}</span>
            </div>
          )}

          {status.type === 'error' && (
            <div className="hc-error-banner" role="alert">
              <FiAlertCircle size={20} />
              <span>{status.text}</span>
            </div>
          )}

          <form className="hc-form" onSubmit={handleSubmit}>
            {/* 1. Category Selection */}
            <div className="hc-section-group">
              <label className="hc-group-title">What can we help with?</label>
              <p className="hc-group-subtitle">
                Select the option that best matches your issue.
              </p>

              <div className="hc-categories-grid" role="radiogroup" aria-label="Issue category">
                {CATEGORIES.map((cat) => {
                  const isSelected = category === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      className={`hc-category-btn ${isSelected ? 'is-selected' : ''}`}
                      onClick={() => setCategory(cat.id)}
                    >
                      <span className="hc-category-icon">{cat.icon}</span>
                      <span className="hc-category-label">{cat.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Full Name */}
            <div className="hc-input-block">
              <label className="hc-input-label" htmlFor="fullName">Full name</label>
              <input
                id="fullName"
                className="hc-input"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter your full name"
                required
              />
            </div>

            {/* 3. Email & Mobile (2 columns) */}
            <div className="hc-form-row">
              <div className="hc-input-block">
                <label className="hc-input-label" htmlFor="email">Email address</label>
                <input
                  id="email"
                  className="hc-input"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                />
              </div>

              <div className="hc-input-block">
                <label className="hc-input-label" htmlFor="mobile">Mobile number</label>
                <input
                  id="mobile"
                  className="hc-input"
                  type="tel"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="Enter your mobile number"
                />
              </div>
            </div>

            {/* 4. Issue Description */}
            <div className="hc-input-block">
              <label className="hc-input-label" htmlFor="message">How can we help?</label>
              <textarea
                id="message"
                className="hc-input hc-textarea"
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share a few details about your issue..."
                required
              />
            </div>

            {/* 5. Submit Button */}
            <button
              className="hc-submit-btn"
              type="submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Sending...' : 'Send message'}
            </button>

            {/* Disclaimer */}
            <p className="hc-disclaimer">
              By submitting, you agree to be contacted about this request.
            </p>
          </form>
        </div>
      </main>
    </div>
  );
}
