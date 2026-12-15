import React from "react";

const TurfFootballGraphic = () => (
  <svg viewBox="0 0 100 100" className="sport-svg" aria-label="Turf Football">
    <defs>
      <linearGradient id="turfGrass" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#fef3c7" />
        <stop offset="50%" stopColor="#ffe099" />
        <stop offset="100%" stopColor="#ffd479" />
      </linearGradient>
      <pattern id="turfGoalNet" width="4" height="4" patternUnits="userSpaceOnUse">
        <path d="M 0 0 L 4 4 M 4 0 L 0 4" fill="none" stroke="#cbd5e1" strokeWidth="0.45" />
      </pattern>
      <radialGradient id="turfSoccerBall" cx="35%" cy="35%" r="65%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="70%" stopColor="#f1f5f9" />
        <stop offset="100%" stopColor="#94a3b8" />
      </radialGradient>
    </defs>

    {/* Green Turf Pitch Surface */}
    <polygon points="18,52 82,52 98,88 2,88" fill="url(#turfGrass)" opacity="0.9" />

    {/* Pitch Markings */}
    {/* Halfway line */}
    <line x1="8" y1="74" x2="92" y2="74" stroke="#ffffff" strokeWidth="1.2" opacity="0.8" />
    {/* Center Circle */}
    <ellipse cx="50" cy="74" rx="16" ry="6" fill="none" stroke="#ffffff" strokeWidth="1.2" opacity="0.8" />
    {/* Center Spot */}
    <circle cx="50" cy="74" r="1.5" fill="#ffffff" />

    {/* White Goal Post & Net in Background */}
    <g id="turf-goal-post">
      {/* Goal Net */}
      <polygon points="32,28 68,28 72,52 28,52" fill="url(#turfGoalNet)" opacity="0.7" />
      <polygon points="28,52 32,28 32,52" fill="url(#turfGoalNet)" opacity="0.4" />
      <polygon points="72,52 68,28 68,52" fill="url(#turfGoalNet)" opacity="0.4" />
      {/* Goal Frame Posts */}
      <polyline points="28,52 28,26 72,26 72,52" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      {/* Depth Supports */}
      <line x1="28" y1="26" x2="33" y2="22" stroke="#e2e8f0" strokeWidth="1.5" />
      <line x1="72" y1="26" x2="67" y2="22" stroke="#e2e8f0" strokeWidth="1.5" />
      <line x1="33" y1="22" x2="67" y2="22" stroke="#e2e8f0" strokeWidth="1.5" />
    </g>

    {/* Soccer Ball on the Pitch */}
    <g transform="translate(50, 74)">
      {/* Ball Shadow */}
      <ellipse cx="0" cy="6" rx="8" ry="2.5" fill="#b45309" opacity="0.4" />
      {/* Ball Sphere */}
      <circle cx="0" cy="0" r="7" fill="url(#turfSoccerBall)" stroke="#334155" strokeWidth="0.6" />
      {/* Central Black Pentagon */}
      <polygon points="0,-2.5 2.5,-0.7 1.5,2.2 -1.5,2.2 -2.5,-0.7" fill="#0f172a" />
      {/* Surrounding Patches */}
      <polygon points="-5.5,-1.5 -3.5,-5.5 -1.8,-4.2 -3,-0.8" fill="#0f172a" />
      <polygon points="5.5,-1.5 3.5,-5.5 1.8,-4.2 3,-0.8" fill="#0f172a" />
      <polygon points="0,6.5 -2.5,4.5 -1.5,3.5 1.5,3.5 2.5,4.5" fill="#0f172a" />
    </g>
  </svg>
);

export default TurfFootballGraphic;
