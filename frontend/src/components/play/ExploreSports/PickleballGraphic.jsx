import React from "react";

const PickleballGraphic = () => (
  <svg viewBox="0 0 100 100" className="sport-svg" aria-label="Pickleball">
    <defs>
      <linearGradient id="pbPaddle" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#475569" />
        <stop offset="60%" stopColor="#334155" />
        <stop offset="100%" stopColor="#1e293b" />
      </linearGradient>
      <radialGradient id="pbBall" cx="35%" cy="35%" r="65%">
        <stop offset="0%" stopColor="#fef08a" />
        <stop offset="50%" stopColor="#facc15" />
        <stop offset="100%" stopColor="#ca8a04" />
      </radialGradient>
    </defs>
    {/* Floor Grid */}
    <g opacity="0.35" stroke="#94a3b8" strokeWidth="0.4">
      <line x1="10" y1="85" x2="90" y2="85" />
      <line x1="20" y1="72" x2="80" y2="72" />
      <line x1="20" y1="72" x2="10" y2="85" />
      <line x1="50" y1="72" x2="50" y2="85" />
      <line x1="80" y1="72" x2="90" y2="85" />
    </g>
    {/* Shadow */}
    <ellipse cx="48" cy="80" rx="20" ry="5" fill="#94a3b8" opacity="0.3" />
    {/* Pickleball Paddle */}
    <g transform="rotate(32 46 54)">
      {/* Paddle Face with rounded corners */}
      <rect x="29" y="16" width="28" height="36" rx="8" fill="url(#pbPaddle)" stroke="#0f172a" strokeWidth="2.5" />
      {/* Edge Guard */}
      <rect x="31" y="18" width="24" height="32" rx="6" fill="none" stroke="#64748b" strokeWidth="0.8" opacity="0.6" />
      {/* Throat / Neck */}
      <polygon points="38,50 48,50 45,55 41,55" fill="#1e293b" />
      {/* Handle */}
      <rect x="40" y="54" width="6" height="24" rx="2.5" fill="#facc15" stroke="#ca8a04" strokeWidth="0.8" />
      <line x1="40" y1="60" x2="46" y2="62" stroke="#a16207" strokeWidth="0.8" />
      <line x1="40" y1="66" x2="46" y2="68" stroke="#a16207" strokeWidth="0.8" />
      <line x1="40" y1="72" x2="46" y2="74" stroke="#a16207" strokeWidth="0.8" />
    </g>
    {/* Yellow Wiffle Ball */}
    <g transform="translate(68, 48)">
      <circle cx="0" cy="0" r="8" fill="url(#pbBall)" stroke="#ca8a04" strokeWidth="0.6" />
      {/* Distinct Wiffle Holes */}
      <circle cx="-3" cy="-3" r="1.1" fill="#78350f" />
      <circle cx="3" cy="-3" r="1.1" fill="#78350f" />
      <circle cx="0" cy="0" r="1.1" fill="#78350f" />
      <circle cx="-3" cy="3" r="1.1" fill="#78350f" />
      <circle cx="3" cy="3" r="1.1" fill="#78350f" />
      <circle cx="0" cy="-4.8" r="0.9" fill="#78350f" />
      <circle cx="0" cy="4.8" r="0.9" fill="#78350f" />
    </g>
  </svg>
);

export default PickleballGraphic;
