import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiMail, FiPhone, FiGlobe, FiMapPin, FiStar, FiZap } from 'react-icons/fi';
import './AboutCitySpace.css';

export default function AboutCitySpace() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/termsData.json')
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load data');
        return res.json();
      })
      .then((json) => {
        setData(json.aboutCitySpace);
        setLoading(false);
      })
      .catch((err) => {
        console.error('AboutCitySpace fetch error:', err);
        setError('Unable to load About CitySpace information.');
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <div className="acs-page-wrapper">
        <div className="acs-loading">
          <div className="acs-spinner" />
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="acs-page-wrapper">
        <header className="acs-top-bar">
          <button className="acs-back-btn" onClick={() => navigate(-1)}>
            <FiArrowLeft size={16} /> Back
          </button>
          <h1 className="acs-top-title">About CitySpace</h1>
          <div style={{ width: 72 }} />
        </header>
        <div className="acs-error">{error || 'Something went wrong.'}</div>
      </div>
    );
  }

  return (
    <div className="acs-page-wrapper">
      {/* ── Top Bar ── */}
      <header className="acs-top-bar">
        <button className="acs-back-btn" onClick={() => navigate(-1)}>
          <FiArrowLeft size={16} /> Back
        </button>
        <h1 className="acs-top-title">About CitySpace</h1>
        <div style={{ width: 72 }} />
      </header>

      <div className="acs-content">
        {/* ── App Header ── */}
        <div className="acs-hero">
          <div className="acs-app-icon">
            <FiZap size={32} />
          </div>
          <h2 className="acs-app-name">{data.appName}</h2>
          <span className="acs-version-badge">{data.version}</span>
          <p className="acs-tagline">{data.tagline}</p>
        </div>

        {/* ── Summary & Mission ── */}
        <div className="acs-card">
          <div className="acs-card-icon"><FiStar size={18} /></div>
          <h3 className="acs-card-title">About Us</h3>
          <p className="acs-card-text">{data.summary}</p>
        </div>

        <div className="acs-card">
          <div className="acs-card-icon"><FiZap size={18} /></div>
          <h3 className="acs-card-title">Our Mission</h3>
          <p className="acs-card-text">{data.mission}</p>
        </div>

        {/* ── Features ── */}
        <div className="acs-section">
          <h3 className="acs-section-title">What We Offer</h3>
          <div className="acs-features-list">
            {data.features.map((f, i) => (
              <div key={i} className="acs-feature-item">
                <h4 className="acs-feature-title">{f.title}</h4>
                <p className="acs-feature-desc">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* ── Highlights ── */}
        <div className="acs-section">
          <h3 className="acs-section-title">Platform Highlights</h3>
          <div className="acs-highlights-grid">
            {data.highlights.map((h, i) => (
              <div key={i} className="acs-highlight-card">
                <span className="acs-highlight-stat">{h.stat}</span>
                <span className="acs-highlight-label">{h.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* ── Contact ── */}
        <div className="acs-section">
          <h3 className="acs-section-title">Contact Us</h3>
          <div className="acs-contact-card">
            <div className="acs-contact-row">
              <FiMail size={18} className="acs-contact-icon" />
              <span>{data.contact.email}</span>
            </div>
            <div className="acs-contact-row">
              <FiPhone size={18} className="acs-contact-icon" />
              <span>{data.contact.phone}</span>
            </div>
            <div className="acs-contact-row">
              <FiGlobe size={18} className="acs-contact-icon" />
              <a href={data.contact.website} target="_blank" rel="noopener noreferrer" className="acs-contact-link">
                {data.contact.website}
              </a>
            </div>
            <div className="acs-contact-row">
              <FiMapPin size={18} className="acs-contact-icon" />
              <span>{data.contact.address}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
