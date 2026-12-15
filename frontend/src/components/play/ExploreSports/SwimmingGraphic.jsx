import React from "react";

const SwimmingGraphic = () => (
  <svg viewBox="0 0 100 100" className="sport-svg" aria-label="Swimming">
    <defs>
      {/* Goggle Frame Teal Gradient */}
      <linearGradient id="swimFrame" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#ffc857" />
        <stop offset="50%" stopColor="#e5a935" />
        <stop offset="100%" stopColor="#b45309" />
      </linearGradient>
      {/* Dark Tinted Lens Gradient */}
      <radialGradient id="swimLens" cx="40%" cy="35%" r="65%">
        <stop offset="0%" stopColor="#334155" />
        <stop offset="60%" stopColor="#0f172a" />
        <stop offset="100%" stopColor="#020617" />
      </radialGradient>
      {/* Silicone Strap Gradient */}
      <linearGradient id="swimStrap" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#b45309" />
        <stop offset="50%" stopColor="#ffc857" />
        <stop offset="100%" stopColor="#b45309" />
      </linearGradient>
    </defs>

    {/* Perspective Grid Floor */}
    <g opacity="0.35" stroke="#94a3b8" strokeWidth="0.4">
      <line x1="10" y1="85" x2="90" y2="85" />
      <line x1="20" y1="72" x2="80" y2="72" />
      <line x1="20" y1="72" x2="10" y2="85" />
      <line x1="50" y1="72" x2="50" y2="85" />
      <line x1="80" y1="72" x2="90" y2="85" />
    </g>

    {/* Shadow */}
    <ellipse cx="50" cy="80" rx="32" ry="6" fill="#94a3b8" opacity="0.35" />

    {/* Dual Silicone Head Straps (curving behind goggles) */}
    <path d="M 22 51 C 12 51, 8 46, 12 40 C 20 32, 80 32, 88 40 C 92 46, 88 51, 78 51" fill="none" stroke="url(#swimStrap)" strokeWidth="2.5" strokeLinecap="round" opacity="0.85" />
    <path d="M 22 55 C 10 55, 6 48, 10 43 C 20 36, 80 36, 90 43 C 94 48, 90 55, 78 55" fill="none" stroke="url(#swimStrap)" strokeWidth="2" strokeLinecap="round" opacity="0.85" />

    {/* Left Eyepiece */}
    <g transform="rotate(-6 35 52)">
      {/* Outer Rim */}
      <rect x="22" y="38" width="24" height="26" rx="9" fill="url(#swimFrame)" stroke="#18181b" strokeWidth="1.8" />
      {/* Inner Lens */}
      <rect x="25" y="41" width="18" height="20" rx="6.5" fill="url(#swimLens)" stroke="#92400e" strokeWidth="0.8" />
      {/* Lens Reflection Highlight */}
      <path d="M 27 45 Q 34 43 39 49" fill="none" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" opacity="0.55" />
    </g>

    {/* Right Eyepiece */}
    <g transform="rotate(6 65 52)">
      {/* Outer Rim */}
      <rect x="54" y="38" width="24" height="26" rx="9" fill="url(#swimFrame)" stroke="#18181b" strokeWidth="1.8" />
      {/* Inner Lens */}
      <rect x="57" y="41" width="18" height="20" rx="6.5" fill="url(#swimLens)" stroke="#92400e" strokeWidth="0.8" />
      {/* Lens Reflection Highlight */}
      <path d="M 59 45 Q 66 43 71 49" fill="none" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" opacity="0.55" />
    </g>

    {/* Center Nose Bridge Connector */}
    <path d="M 46 51 C 48 48, 52 48, 54 51" fill="none" stroke="#18181b" strokeWidth="2.8" strokeLinecap="round" />
    <path d="M 46 51 C 48 48, 52 48, 54 51" fill="none" stroke="#ffc857" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

export default SwimmingGraphic;
