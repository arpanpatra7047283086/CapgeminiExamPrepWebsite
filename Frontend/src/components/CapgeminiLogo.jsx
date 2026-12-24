import React from 'react';

/**
 * Crisp Capgemini-inspired stylized Spade emblem logo (vector SVG).
 * Signature Capgemini electric cyan-to-deep-blue gradient (#12ABDB -> #0070AD).
 */
export default function CapgeminiLogo({ className = 'h-7 w-7' }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="CapPrep Logo"
    >
      <defs>
        <linearGradient id="capSpadeGrad" x1="12" y1="8" x2="54" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#12ABDB" />
          <stop offset="55%" stopColor="#0070AD" />
          <stop offset="100%" stopColor="#004C8C" />
        </linearGradient>
        <linearGradient id="capSpadeHighlight" x1="16" y1="12" x2="42" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7DE2FF" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#12ABDB" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Main stylized flowing spade curve */}
      <path
        d="M32 6C28.5 14 10 24.5 10 38.2C10 46.8 16.5 52 24.3 52C27.9 52 30.8 50.3 32 47.7C33.2 50.3 36.1 52 39.7 52C47.5 52 54 46.8 54 38.2C54 24.5 35.5 14 32 6Z"
        fill="url(#capSpadeGrad)"
      />

      {/* Signature inner negative-space swoosh cutout */}
      <path
        d="M32 16C26 24.5 19.5 31.5 22 39.2C23.5 43.8 28 45.2 31.6 42.6C29.4 40 28.8 36 30.8 32C32.7 28.2 36.6 26.2 40.5 26.5C37.4 22.8 34.4 19.4 32 16Z"
        fill="url(#capSpadeHighlight)"
      />

      {/* Crisp centered spade stem */}
      <path
        d="M32 44.5C31.2 49.6 28.8 54.4 24.5 58H39.5C35.2 54.4 32.8 49.6 32 44.5Z"
        fill="url(#capSpadeGrad)"
      />
    </svg>
  );
}
