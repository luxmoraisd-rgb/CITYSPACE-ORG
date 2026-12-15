import React, { useState } from "react";
import "./Navigation.css";

const popularCities = [
  { name: "Mumbai", state: "Maharashtra", landmark: "Gateway of India" },
  { name: "Delhi", state: "Delhi NCR", landmark: "India Gate" },
  { name: "Bengaluru", state: "Karnataka", landmark: "Vidhana Soudha" },
  { name: "Hyderabad", state: "Telangana", landmark: "Charminar" },
  { name: "Ahmedabad", state: "Gujarat", landmark: "Atal Bridge" },
  { name: "Chennai", state: "Tamil Nadu", landmark: "Marina & Central" },
  { name: "Kolkata", state: "West Bengal", landmark: "Victoria Memorial" },
  { name: "Pune", state: "Maharashtra", landmark: "Shaniwar Wada" },
  { name: "Jaipur", state: "Rajasthan", landmark: "Hawa Mahal" },
  { name: "Surat", state: "Gujarat", landmark: "Surat Castle" },
  { name: "Lucknow", state: "Uttar Pradesh", landmark: "Rumi Darwaza" },
  { name: "Kochi", state: "Kerala", landmark: "Chinese Fishing Nets" },
  { name: "Chandigarh", state: "Punjab & Haryana", landmark: "Rock Garden" },
  { name: "Goa", state: "Goa", landmark: "Basilica of Bom Jesus" },
  { name: "Varanasi", state: "Uttar Pradesh", landmark: "Ganga Ghats" },
  { name: "Amritsar", state: "Punjab", landmark: "Golden Temple" },
];

function CityLandmarkVector({ name }) {
  switch (name) {
    case "Jaipur":
      return (
        <svg viewBox="0 0 64 64" className="city-svg-badge" aria-label="Hawa Mahal, Jaipur">
          <rect width="64" height="64" rx="32" fill="#fff1f2" />
          <path d="M 16 52 L 48 52 L 46 22 L 32 12 L 18 22 Z" fill="#f43f5e" />
          <line x1="32" y1="9" x2="32" y2="12" stroke="#be123c" strokeWidth="2" strokeLinecap="round" />
          <circle cx="32" cy="8.5" r="1.5" fill="#f59e0b" />
          <ellipse cx="32" cy="18" rx="2.8" ry="3.2" fill="#ffffff" />
          <ellipse cx="26" cy="26" rx="2.5" ry="3" fill="#ffffff" />
          <ellipse cx="32" cy="26" rx="2.5" ry="3" fill="#ffffff" />
          <ellipse cx="38" cy="26" rx="2.5" ry="3" fill="#ffffff" />
          <ellipse cx="22" cy="34" rx="2.3" ry="3" fill="#ffffff" />
          <ellipse cx="28.5" cy="34" rx="2.3" ry="3" fill="#ffffff" />
          <ellipse cx="35.5" cy="34" rx="2.3" ry="3" fill="#ffffff" />
          <ellipse cx="42" cy="34" rx="2.3" ry="3" fill="#ffffff" />
          <ellipse cx="20" cy="42" rx="2.2" ry="3" fill="#ffffff" />
          <ellipse cx="26" cy="42" rx="2.2" ry="3" fill="#ffffff" />
          <ellipse cx="32" cy="42" rx="2.2" ry="3" fill="#ffffff" />
          <ellipse cx="38" cy="42" rx="2.2" ry="3" fill="#ffffff" />
          <ellipse cx="44" cy="42" rx="2.2" ry="3" fill="#ffffff" />
          <path d="M 28 52 A 4 5 0 0 1 36 52 Z" fill="#9f1239" />
        </svg>
      );
    case "Ahmedabad":
      return (
        <svg viewBox="0 0 64 64" className="city-svg-badge" aria-label="Atal Bridge, Ahmedabad">
          <rect width="64" height="64" rx="32" fill="#ecfeff" />
          <path d="M 8 48 Q 20 44, 32 48 T 56 48" stroke="#06b6d4" strokeWidth="2" fill="none" />
          <path d="M 12 53 Q 24 49, 36 53 T 52 53" stroke="#38bdf8" strokeWidth="1.5" fill="none" />
          <path d="M 10 44 C 18 19, 46 19, 54 44" stroke="#0891b2" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M 14 42 C 22 27, 42 27, 50 42" stroke="#0e7490" strokeWidth="2" fill="none" />
          <line x1="22" y1="28" x2="32" y2="42" stroke="#06b6d4" strokeWidth="1.8" />
          <line x1="42" y1="28" x2="32" y2="42" stroke="#06b6d4" strokeWidth="1.8" />
          <line x1="32" y1="22" x2="22" y2="42" stroke="#06b6d4" strokeWidth="1.8" />
          <line x1="32" y1="22" x2="42" y2="42" stroke="#06b6d4" strokeWidth="1.8" />
          <line x1="8" y1="43" x2="56" y2="43" stroke="#155e75" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="32" cy="18" r="2" fill="#f59e0b" />
        </svg>
      );
    case "Chennai":
      return (
        <svg viewBox="0 0 64 64" className="city-svg-badge" aria-label="Chennai Central">
          <rect width="64" height="64" rx="32" fill="#fef2f2" />
          <path d="M 14 52 L 50 52 L 48 34 L 16 34 Z" fill="#dc2626" />
          <rect x="26" y="16" width="12" height="36" fill="#b91c1c" />
          <polygon points="24,16 32,8 40,16" fill="#991b1b" />
          <circle cx="32" cy="24" r="3.5" fill="#ffffff" stroke="#7f1d1d" strokeWidth="1" />
          <line x1="32" y1="24" x2="32" y2="22" stroke="#111" strokeWidth="0.8" />
          <line x1="32" y1="24" x2="33.5" y2="24" stroke="#111" strokeWidth="0.8" />
          <path d="M 28 32 A 2 2 0 0 1 32 32 V 36 H 28 Z" fill="#ffffff" />
          <path d="M 32 32 A 2 2 0 0 1 36 32 V 36 H 32 Z" fill="#ffffff" />
          <path d="M 18 42 A 2.5 3 0 0 1 23 42 V 46 H 18 Z" fill="#ffffff" />
          <path d="M 41 42 A 2.5 3 0 0 1 46 42 V 46 H 41 Z" fill="#ffffff" />
          <path d="M 29 46 A 3 4 0 0 1 35 46 V 52 H 29 Z" fill="#7f1d1d" />
        </svg>
      );
    case "Mumbai":
      return (
        <svg viewBox="0 0 64 64" className="city-svg-badge" aria-label="Gateway of India">
          <rect width="64" height="64" rx="32" fill="#fffbeb" />
          <path d="M 14 52 L 50 52 L 48 24 L 16 24 Z" fill="#d97706" />
          <ellipse cx="32" cy="20" rx="9" ry="7" fill="#b45309" />
          <line x1="32" y1="13" x2="32" y2="10" stroke="#78350f" strokeWidth="1.5" />
          <circle cx="32" cy="9.5" r="1" fill="#f59e0b" />
          <rect x="15" y="16" width="3.5" height="12" fill="#92400e" rx="1" />
          <rect x="45.5" y="16" width="3.5" height="12" fill="#92400e" rx="1" />
          <path d="M 25 52 V 36 A 7 7 0 0 1 39 36 V 52 Z" fill="#78350f" />
          <path d="M 17 52 V 42 A 2.5 3 0 0 1 22 42 V 52 Z" fill="#78350f" />
          <path d="M 42 52 V 42 A 2.5 3 0 0 1 47 42 V 52 Z" fill="#78350f" />
        </svg>
      );
    case "Delhi":
      return (
        <svg viewBox="0 0 64 64" className="city-svg-badge" aria-label="India Gate">
          <rect width="64" height="64" rx="32" fill="#fff7ed" />
          <rect x="18" y="18" width="8" height="34" fill="#ea580c" />
          <rect x="38" y="18" width="8" height="34" fill="#ea580c" />
          <rect x="15" y="14" width="34" height="7" fill="#c2410c" rx="1" />
          <rect x="17" y="10" width="30" height="4" fill="#9a3412" rx="0.5" />
          <path d="M 26 52 V 34 A 6 6 0 0 1 38 34 V 52 Z" fill="#7c2d12" />
          <ellipse cx="32" cy="49" rx="2" ry="1" fill="#111" />
          <path d="M 32 46 Q 30 43, 32 41 Q 34 43, 32 46" fill="#f59e0b" />
        </svg>
      );
    case "Bengaluru":
      return (
        <svg viewBox="0 0 64 64" className="city-svg-badge" aria-label="Vidhana Soudha">
          <rect width="64" height="64" rx="32" fill="#eef2ff" />
          <rect x="14" y="32" width="36" height="20" fill="#4f46e5" />
          <path d="M 24 32 C 24 20, 40 20, 40 32 Z" fill="#3730a3" />
          <circle cx="32" cy="18" r="3" fill="#6366f1" />
          <line x1="32" y1="15" x2="32" y2="10" stroke="#312e81" strokeWidth="1.5" />
          <circle cx="32" cy="9.5" r="1.5" fill="#f59e0b" />
          <line x1="20" y1="36" x2="20" y2="48" stroke="#c7d2fe" strokeWidth="1.5" />
          <line x1="24" y1="36" x2="24" y2="48" stroke="#c7d2fe" strokeWidth="1.5" />
          <line x1="40" y1="36" x2="40" y2="48" stroke="#c7d2fe" strokeWidth="1.5" />
          <line x1="44" y1="36" x2="44" y2="48" stroke="#c7d2fe" strokeWidth="1.5" />
          <path d="M 29 52 V 42 A 3 3 0 0 1 35 42 V 52 Z" fill="#1e1b4b" />
        </svg>
      );
    case "Hyderabad":
      return (
        <svg viewBox="0 0 64 64" className="city-svg-badge" aria-label="Charminar">
          <rect width="64" height="64" rx="32" fill="#faf5ff" />
          <rect x="20" y="24" width="24" height="28" fill="#9333ea" />
          <rect x="15" y="10" width="4" height="42" fill="#7e22ce" rx="1" />
          <rect x="45" y="10" width="4" height="42" fill="#7e22ce" rx="1" />
          <circle cx="17" cy="9" r="2" fill="#f59e0b" />
          <circle cx="47" cy="9" r="2" fill="#f59e0b" />
          <rect x="13" y="22" width="38" height="3" fill="#6b21a8" />
          <path d="M 25 52 V 38 Q 32 30, 39 38 V 52 Z" fill="#581c87" />
          <ellipse cx="28" cy="28" rx="1.5" ry="2" fill="#e9d5ff" />
          <ellipse cx="32" cy="28" rx="1.5" ry="2" fill="#e9d5ff" />
          <ellipse cx="36" cy="28" rx="1.5" ry="2" fill="#e9d5ff" />
        </svg>
      );
    case "Kolkata":
      return (
        <svg viewBox="0 0 64 64" className="city-svg-badge" aria-label="Howrah Bridge">
          <rect width="64" height="64" rx="32" fill="#f0f9ff" />
          <path d="M 8 50 Q 20 46, 32 50 T 56 50" stroke="#38bdf8" strokeWidth="2" fill="none" />
          <polygon points="16,46 20,16 23,16 25,46" fill="#0284c7" />
          <polygon points="39,46 41,16 44,16 48,46" fill="#0284c7" />
          <line x1="21.5" y1="16" x2="42.5" y2="16" stroke="#0369a1" strokeWidth="2" />
          <line x1="21.5" y1="16" x2="32" y2="42" stroke="#0284c7" strokeWidth="1.5" />
          <line x1="42.5" y1="16" x2="32" y2="42" stroke="#0284c7" strokeWidth="1.5" />
          <line x1="10" y1="42" x2="54" y2="42" stroke="#075985" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case "Kochi":
      return (
        <svg viewBox="0 0 64 64" className="city-svg-badge" aria-label="Chinese Fishing Nets">
          <rect width="64" height="64" rx="32" fill="#fff8e6" />
          <path d="M 8 50 Q 20 46, 32 50 T 56 50" stroke="#ffc857" strokeWidth="2" fill="none" />
          <line x1="16" y1="48" x2="44" y2="20" stroke="#b45309" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="28" y1="48" x2="44" y2="20" stroke="#b45309" strokeWidth="2" />
          <line x1="44" y1="20" x2="56" y2="34" stroke="#e5a935" strokeWidth="2" />
          <line x1="44" y1="20" x2="48" y2="42" stroke="#e5a935" strokeWidth="2" />
          <path d="M 44 20 Q 54 36, 42 44 Q 34 38, 44 20" fill="rgba(255, 200, 87, 0.25)" stroke="#e5a935" strokeWidth="1.2" />
          <circle cx="18" cy="46" r="3" fill="#78350f" />
        </svg>
      );
    case "Amritsar":
      return (
        <svg viewBox="0 0 64 64" className="city-svg-badge" aria-label="Golden Temple">
          <rect width="64" height="64" rx="32" fill="#fefce8" />
          <path d="M 8 50 Q 20 46, 32 50 T 56 50" stroke="#38bdf8" strokeWidth="2" fill="none" />
          <rect x="20" y="32" width="24" height="16" fill="#ca8a04" rx="1" />
          <path d="M 24 32 C 24 20, 40 20, 40 32 Z" fill="#eab308" />
          <circle cx="32" cy="18" r="2.5" fill="#facc15" />
          <line x1="32" y1="16" x2="32" y2="10" stroke="#a16207" strokeWidth="1.5" />
          <polygon points="32,9 35,11 32,13" fill="#f59e0b" />
          <path d="M 28 48 V 40 A 4 4 0 0 1 36 40 V 48 Z" fill="#713f12" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 64 64" className="city-svg-badge" aria-label={name}>
          <rect width="64" height="64" rx="32" fill="#f3f4f6" />
          <circle cx="32" cy="28" r="10" fill="#6847ff" />
          <path d="M 22 52 C 22 42, 42 42, 42 52 Z" fill="#4f46e5" />
        </svg>
      );
  }
}

function LocationModal({ onClose, onSelectCity, onUseCurrentLocation }) {
  const [search, setSearch] = useState("");
  const [imgErrors, setImgErrors] = useState({});

  const normalizedSearch = search.trim().toLowerCase();
  const displayedCities = normalizedSearch
    ? popularCities.filter(
        (c) =>
          c.name.toLowerCase().includes(normalizedSearch) ||
          c.state?.toLowerCase().includes(normalizedSearch) ||
          c.landmark?.toLowerCase().includes(normalizedSearch)
      )
    : popularCities;

  const handleCitySelect = (city) => {
    onSelectCity?.(city);
    onClose?.();
  };

  const handleUseCurrentLocation = () => {
    onUseCurrentLocation?.();
    onClose?.();
  };

  return (
    <div className="location-overlay" onClick={onClose}>
      <div
        className="location-modal"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <h2>Select Location</h2>

        {/* Search */}
        <div className="location-search">
          <span className="search-icon">⌕</span>
          <input
            type="text"
            placeholder="Search city, area or locality"
            aria-label="Search city, area or locality"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && normalizedSearch) {
                event.preventDefault();
                handleCitySelect(search.trim());
              }
            }}
          />
        </div>
        {normalizedSearch && (
          <button
            className="location-address-choice"
            type="button"
            onClick={() => handleCitySelect(search.trim())}
          >
            Use this address: <strong>{search.trim()}</strong>
          </button>
        )}

        {/* Current Location */}
        <button
          className="current-location"
          type="button"
          onClick={handleUseCurrentLocation}
        >
          <span className="location-target">
            <svg
              className="location-target-svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="7" />
              <circle cx="12" cy="12" r="2.5" fill="currentColor" />
              <line x1="12" y1="1" x2="12" y2="4" />
              <line x1="12" y1="20" x2="12" y2="23" />
              <line x1="1" y1="12" x2="4" y2="12" />
              <line x1="20" y1="12" x2="23" y2="12" />
            </svg>
          </span>
          <span className="current-location-text">Use Current Location</span>
        </button>

        {/* Popular Cities */}
        <section className="popular-section">
          <h3>Popular Cities</h3>

          <div className="popular-cities">
            {displayedCities.map((city) => (
              <button
                className="city-card"
                key={city.name}
                onClick={() => handleCitySelect(city.name)}
                title={`${city.name} (${city.state}) - ${city.landmark}`}
                type="button"
              >
                <div className="city-icon">
                  {!city.image || imgErrors[city.name] ? (
                    <CityLandmarkVector name={city.name} />
                  ) : (
                    <img
                      src={city.image}
                      alt={`${city.name} - ${city.landmark}`}
                      className="city-landmark-img"
                      loading="lazy"
                      onError={() => {
                        setImgErrors((prev) => ({ ...prev, [city.name]: true }));
                      }}
                    />
                  )}
                </div>
                <span className="city-name-text">{city.name}</span>
                <span className="city-landmark-sub">{city.landmark}</span>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

export default LocationModal;