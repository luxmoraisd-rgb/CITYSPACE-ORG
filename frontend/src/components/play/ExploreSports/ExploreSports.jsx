import React from "react";
import "./ExploreSports.css";

import BadmintonGraphic from "./BadmintonGraphic";
import SwimmingGraphic from "./SwimmingGraphic";
import PickleballGraphic from "./PickleballGraphic";
import TurfFootballGraphic from "./TurfFootballGraphic";
import TableTennisGraphic from "./TableTennisGraphic";
import BoxCricketGraphic from "./BoxCricketGraphic";
import PadelGraphic from "./PadelGraphic";
import CricketNetsGraphic from "./CricketNetsGraphic";
import TennisGraphic from "./TennisGraphic";
import BasketballGraphic from "./BasketballGraphic";
import SnookerGraphic from "./SnookerGraphic";
import PoolGraphic from "./PoolGraphic";
import VolleyballGraphic from "./VolleyballGraphic";
import FootballGraphic from "./FootballGraphic";
import SquashGraphic from "./SquashGraphic";
import CricketGraphic from "./CricketGraphic";

export {
  BadmintonGraphic,
  SwimmingGraphic,
  PickleballGraphic,
  TurfFootballGraphic,
  TableTennisGraphic,
  BoxCricketGraphic,
  PadelGraphic,
  CricketNetsGraphic,
  TennisGraphic,
  BasketballGraphic,
  SnookerGraphic,
  PoolGraphic,
  VolleyballGraphic,
  FootballGraphic,
  SquashGraphic,
  CricketGraphic,
};

// Sport configuration with vector artwork fallbacks
export const REAL_SPORTS_MAP = {
  badminton: {
    id: "badminton",
    name: "Badminton",
    tagline: "Live Smash",
    image: "",
    fallbackImage: "",
    ballType: "shuttle",
  },
  "turf-football": {
    id: "turf-football",
    name: "Turf Football",
    tagline: "Turf Match",
    image: "",
    fallbackImage: "",
    ballType: "football",
  },
  "box-cricket": {
    id: "box-cricket",
    name: "Box Cricket",
    tagline: "Turf Batting",
    image: "",
    fallbackImage: "",
    ballType: "cricketball",
  },
  pickleball: {
    id: "pickleball",
    name: "Pickleball",
    tagline: "Court Volley",
    image: "",
    fallbackImage: "",
    ballType: "pickleball",
  },
  swimming: {
    id: "swimming",
    name: "Swimming",
    tagline: "Freestyle Lap",
    image: "",
    fallbackImage: "",
    ballType: "water",
  },
  padel: {
    id: "padel",
    name: "Padel",
    tagline: "Glass Smash",
    image: "",
    fallbackImage: "",
    ballType: "padelball",
  },
  "cricket-nets": {
    id: "cricket-nets",
    name: "Cricket Nets",
    tagline: "Net Practice",
    image: "",
    fallbackImage: "",
    ballType: "cricketball",
  },
  tennis: {
    id: "tennis",
    name: "Tennis",
    tagline: "Forehand Ace",
    image: "",
    fallbackImage: "",
    ballType: "tennisball",
  },
  "table-tennis": {
    id: "table-tennis",
    name: "Table Tennis",
    tagline: "Topspin Rally",
    image: "",
    fallbackImage: "",
    ballType: "ttball",
  },
  basketball: {
    id: "basketball",
    name: "Basketball",
    tagline: "Slam Dunk",
    image: "",
    fallbackImage: "",
    ballType: "bball",
  },
  snooker: {
    id: "snooker",
    name: "Snooker",
    tagline: "Cue Shot",
    image: "",
    fallbackImage: "",
    ballType: "snookerball",
  },
  pool: {
    id: "pool",
    name: "Pool",
    tagline: "Break Shot",
    image: "",
    fallbackImage: "",
    ballType: "poolball",
  },
  volleyball: {
    id: "volleyball",
    name: "Volleyball",
    tagline: "High Spike",
    image: "",
    fallbackImage: "",
    ballType: "vball",
  },
  football: {
    id: "football",
    name: "Football",
    tagline: "Goal Strike",
    image: "",
    fallbackImage: "",
    ballType: "football",
  },
  squash: {
    id: "squash",
    name: "Squash",
    tagline: "Wall Return",
    image: "",
    fallbackImage: "",
    ballType: "squashball",
  },
  cricket: {
    id: "cricket",
    name: "Cricket",
    tagline: "Sixer Strike",
    image: "",
    fallbackImage: "",
    ballType: "cricketball",
  },
};

export const SPORTS_DATA = Object.values(REAL_SPORTS_MAP);

export const GRAPHICS_MAP = {
  badminton: BadmintonGraphic,
  swimming: SwimmingGraphic,
  pickleball: PickleballGraphic,
  "turf-football": TurfFootballGraphic,
  "table-tennis": TableTennisGraphic,
  "box-cricket": BoxCricketGraphic,
  padel: PadelGraphic,
  "cricket-nets": CricketNetsGraphic,
  tennis: TennisGraphic,
  basketball: BasketballGraphic,
  snooker: SnookerGraphic,
  pool: PoolGraphic,
  volleyball: VolleyballGraphic,
  football: FootballGraphic,
  squash: SquashGraphic,
  cricket: CricketGraphic,
};

// Animated micro equipment elements
function renderActionBall(type) {
  switch (type) {
    case "shuttle":
      return (
        <svg viewBox="0 0 24 24" className="ball-svg ball-shuttle" aria-hidden="true">
          <path d="M6 18 L18 6" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
          <path d="M14 6 L18 6 L18 10 Z" fill="#ffffff" />
          <circle cx="7" cy="17" r="3" fill="#cbd5e1" />
        </svg>
      );
    case "football":
      return (
        <svg viewBox="0 0 24 24" className="ball-svg ball-football" aria-hidden="true">
          <circle cx="12" cy="12" r="10" fill="#ffffff" stroke="#0f172a" strokeWidth="1.5" />
          <polygon points="12,7 16,10 14.5,15 9.5,15 8,10" fill="#0f172a" />
        </svg>
      );
    case "bball":
      return (
        <svg viewBox="0 0 24 24" className="ball-svg ball-bball" aria-hidden="true">
          <circle cx="12" cy="12" r="10" fill="#ea580c" stroke="#7c2d12" strokeWidth="1.2" />
          <line x1="2" y1="12" x2="22" y2="12" stroke="#7c2d12" strokeWidth="1.2" />
          <line x1="12" y1="2" x2="12" y2="22" stroke="#7c2d12" strokeWidth="1.2" />
        </svg>
      );
    case "tennisball":
    case "padelball":
      return (
        <svg viewBox="0 0 24 24" className="ball-svg ball-tennis" aria-hidden="true">
          <circle cx="12" cy="12" r="10" fill="#ffc857" stroke="#b45309" strokeWidth="1.2" />
          <path d="M 4 8 Q 12 12 4 16" stroke="#ffffff" strokeWidth="1.4" fill="none" />
        </svg>
      );
    case "cricketball":
      return (
        <svg viewBox="0 0 24 24" className="ball-svg ball-cricket" aria-hidden="true">
          <circle cx="12" cy="12" r="10" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1.2" />
          <line x1="12" y1="2" x2="12" y2="22" stroke="#ffffff" strokeWidth="1.2" strokeDasharray="1.5,1.5" />
        </svg>
      );
    case "water":
      return (
        <div className="water-splash-rings" aria-hidden="true">
          <span className="ring ring-1"></span>
          <span className="ring ring-2"></span>
        </div>
      );
    case "poolball":
      return (
        <svg viewBox="0 0 24 24" className="ball-svg ball-pool" aria-hidden="true">
          <circle cx="12" cy="12" r="10" fill="#0f172a" stroke="#475569" strokeWidth="1.2" />
          <circle cx="12" cy="12" r="4.5" fill="#ffffff" />
          <text x="12" y="14.5" fontSize="6.5" fontWeight="bold" textAnchor="middle" fill="#000000">8</text>
        </svg>
      );
    case "snookerball":
      return (
        <svg viewBox="0 0 24 24" className="ball-svg ball-snooker" aria-hidden="true">
          <circle cx="12" cy="12" r="10" fill="#ef4444" stroke="#991b1b" strokeWidth="1.2" />
        </svg>
      );
    case "vball":
      return (
        <svg viewBox="0 0 24 24" className="ball-svg ball-vball" aria-hidden="true">
          <circle cx="12" cy="12" r="10" fill="#ffffff" stroke="#0284c7" strokeWidth="1.2" />
          <path d="M 12 2 Q 12 12 2 12" stroke="#0284c7" strokeWidth="1.2" fill="#38bdf8" opacity="0.7" />
        </svg>
      );
    case "ttball":
      return (
        <svg viewBox="0 0 24 24" className="ball-svg ball-tt" aria-hidden="true">
          <circle cx="12" cy="12" r="8" fill="#f97316" stroke="#c2410c" strokeWidth="1.2" />
        </svg>
      );
    case "pickleball":
      return (
        <svg viewBox="0 0 24 24" className="ball-svg ball-pickle" aria-hidden="true">
          <circle cx="12" cy="12" r="10" fill="#ffc857" stroke="#b45309" strokeWidth="1.2" />
          <circle cx="9" cy="9" r="1.5" fill="#27272a" />
          <circle cx="15" cy="9" r="1.5" fill="#27272a" />
        </svg>
      );
    case "squashball":
      return (
        <svg viewBox="0 0 24 24" className="ball-svg ball-squash" aria-hidden="true">
          <circle cx="12" cy="12" r="9" fill="#18181b" stroke="#52525b" strokeWidth="1.2" />
          <circle cx="10" cy="11" r="1" fill="#eab308" />
        </svg>
      );
    default:
      return null;
  }
}

export default function ExploreSports({ sports, selectedSport, onSelectSport }) {
  const sportsList = Array.isArray(sports) ? sports : [];

  if (sportsList.length === 0) {
    return null;
  }

  const renderCard = (item, uniqueKey, index) => {
    const id = item.id;
    const name = item.name;
    const cfg = REAL_SPORTS_MAP[id] || {
      id,
      name,
      tagline: "Live Action",
      image: "",
      fallbackImage: "",
      ballType: "football",
    };

    const isSelected = selectedSport === id;
    const customImage = item.image || cfg.image;
    const delaySec = ((index % 8) * 0.25).toFixed(2);

    return (
      <button
        key={uniqueKey}
        type="button"
        className={`sport-card ${isSelected ? "selected" : ""}`}
        onClick={() => onSelectSport(isSelected ? null : id)}
        aria-label={`Select ${name} - ${cfg.tagline}`}
        style={{
          "--action-delay": `${delaySec}s`,
        }}
      >
        {/* Header Bar: Crisp White Title with Active Status Dot */}
        <div className="sport-header-bar">
          <span className="sport-name">{name}</span>
          <span className="sport-live-indicator" title="Live gameplay action"></span>
        </div>

        {/* Real-time Natural Gameplay Action Viewport */}
        <div className="sport-action-stage">
          {/* Subtle Ambient Stadium Spotlight */}
          <div className="action-stadium-aura"></div>

          {/* Backend Athlete Image or Fallback Vector Graphic */}
          {customImage && (
            <img
              src={customImage}
              alt={`${name} gameplay action`}
              className="sport-action-img"
              loading="lazy"
              onError={(e) => {
                if (cfg.fallbackImage && e.target.src !== cfg.fallbackImage) {
                  e.target.src = cfg.fallbackImage;
                } else {
                  e.target.style.display = "none";
                  if (e.target.nextSibling) {
                    e.target.nextSibling.style.display = "flex";
                  }
                }
              }}
            />
          )}

          {/* Fallback Graphic */}
          <div
            className="sport-fallback-graphic"
            style={{ display: customImage ? "none" : "flex" }}
          >
            {React.createElement(GRAPHICS_MAP[id] || BadmintonGraphic)}
          </div>

          {/* Dynamic Floating Action Equipment */}
          <div className={`action-ball-container action-ball-${cfg.ballType}`}>
            {renderActionBall(cfg.ballType)}
          </div>

          {/* Action Tagline Badge */}
          <div className="sport-action-pill">
            <span className="sport-action-pill-text">{cfg.tagline}</span>
          </div>

          {/* Bottom Contrast Vignette */}
          <div className="action-stage-vignette"></div>
        </div>

        {/* Subtle Broadcast Light Sweep */}
        <div className="card-broadcast-sheen"></div>
      </button>
    );
  };

  return (
    <section className="explore-sports-section">
      <div className="explore-sports-header">
        <div className="explore-sports-title-wrap">
          <h2 className="explore-sports-title">Explore Sports</h2>
        </div>
        {selectedSport && (
          <button
            type="button"
            className="clear-sport-filter"
            onClick={() => onSelectSport(null)}
          >
            Show All Sports ✕
          </button>
        )}
      </div>

      <div className="sports-marquee-container single-line">
        <div className="sports-marquee-row row-single">
          <div className="sports-marquee-track">
            {[...sportsList, ...sportsList, ...sportsList].map((item, idx) =>
              renderCard(item, `sport-${item.id}-${idx}`, idx)
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
