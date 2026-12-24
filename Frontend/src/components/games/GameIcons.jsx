import React from 'react';

// Crisp authentic SVG app icons modeled after real Capgemini Cognitive Ability Games

export function DeductiveIcon({ className = 'w-28 h-28' }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
      <rect x="4" y="4" width="112" height="112" rx="22" fill="#0B2E6B" stroke="#E5EBF5" strokeWidth="4" />
      <rect x="18" y="18" width="84" height="84" rx="8" fill="#FFFFFF" />
      {/* 4x4 grid lines */}
      {[39, 60, 81].map((p) => (
        <g key={p}>
          <line x1={p} y1="18" x2={p} y2="102" stroke="#CBD5E1" strokeWidth="1.5" />
          <line x1="18" y1={p} x2="102" y2={p} stroke="#CBD5E1" strokeWidth="1.5" />
        </g>
      ))}
      {/* Navy triangle R1C4 */}
      <polygon points="91.5,22 98,35 85,35" fill="#1E3A8A" />
      {/* Blue plus R2C1 */}
      <path d="M28.5 43v13M22 49.5h13" stroke="#2563EB" strokeWidth="4" strokeLinecap="round" />
      {/* Red square R2C3 */}
      <rect x="64" y="43" width="13" height="13" rx="2" fill="#DC2626" />
      {/* Green circle R4C2 */}
      <circle cx="49.5" cy="91.5" r="7" fill="#16A34A" />
      {/* Question mark R4C3 */}
      <text x="70.5" y="96.5" textAnchor="middle" fill="#334155" fontSize="15" fontWeight="800" fontFamily="sans-serif">?</text>
    </svg>
  );
}

export function SwitchIcon({ className = 'w-28 h-28' }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
      <rect x="4" y="4" width="112" height="112" rx="22" fill="#0284C7" stroke="#E0F2FE" strokeWidth="4" />
      {/* Top 4 green/white symbol boxes */}
      {[
        { x: 14, sym: '●' },
        { x: 38, sym: '■' },
        { x: 62, sym: '✚' },
        { x: 86, sym: '▲' },
      ].map((b) => (
        <g key={b.x}>
          <rect x={b.x} y="18" width="20" height="20" rx="4" fill="#FFFFFF" />
          <text x={b.x + 10} y="32" textAnchor="middle" fill="#16A34A" fontSize="12" fontWeight="900">{b.sym}</text>
        </g>
      ))}
      {/* Funnel code pill */}
      <rect x="30" y="46" width="60" height="14" rx="7" fill="#FFFFFF" />
      <text x="60" y="56.5" textAnchor="middle" fill="#0F172A" fontSize="9.5" fontWeight="800" fontFamily="monospace">4 2 1 3</text>
      {/* Vertical green double arrow */}
      <path d="M60 62v18M54 68l6-6 6 6M54 74l6 6 6-6" stroke="#86EFAC" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {/* Small red-outline chips */}
      <rect x="14" y="65" width="32" height="12" rx="3" fill="#FFF" stroke="#EF4444" strokeWidth="1.5" />
      <text x="30" y="74" textAnchor="middle" fill="#B91C1C" fontSize="7.5" fontWeight="800" fontFamily="monospace">3142</text>
      <rect x="74" y="65" width="32" height="12" rx="3" fill="#FFF" stroke="#EF4444" strokeWidth="1.5" />
      <text x="90" y="74" textAnchor="middle" fill="#B91C1C" fontSize="7.5" fontWeight="800" fontFamily="monospace">2413</text>
      {/* Bottom 4 symbol boxes */}
      {[
        { x: 14, sym: '▲' },
        { x: 38, sym: '■' },
        { x: 62, sym: '●' },
        { x: 86, sym: '✚' },
      ].map((b) => (
        <g key={b.x}>
          <rect x={b.x} y="86" width="20" height="20" rx="4" fill="#FFFFFF" />
          <text x={b.x + 10} y="100" textAnchor="middle" fill="#16A34A" fontSize="12" fontWeight="900">{b.sym}</text>
        </g>
      ))}
    </svg>
  );
}

export function GridIcon({ className = 'w-28 h-28' }) {
  const miniDots = (ox, oy, line) => (
    <g>
      <rect x={ox} y={oy} width="28" height="28" rx="4" fill="#FFFFFF" stroke="#93C5FD" strokeWidth="1.2" />
      {[6, 14, 22].map((dx) =>
        [6, 14, 22].map((dy) => (
          <circle key={`${dx}-${dy}`} cx={ox + dx} cy={oy + dy} r="1.5" fill="#1E293B" />
        ))
      )}
      <path d={line} stroke="#0F172A" strokeWidth="2" strokeLinecap="round" fill="none" />
    </g>
  );
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
      <rect x="4" y="4" width="112" height="112" rx="22" fill="#E0F2FE" stroke="#FFFFFF" strokeWidth="4" />
      <text x="60" y="25" textAnchor="middle" fill="#0F172A" fontSize="10.5" fontWeight="800" fontFamily="sans-serif">Correct?</text>
      {miniDots(18, 32, 'M24 54L32 38L40 46')}
      <text x="60" y="51" textAnchor="middle" fill="#0F172A" fontSize="14" fontWeight="800">−</text>
      {miniDots(74, 32, 'M80 54L96 38')}
      <text x="60" y="72" textAnchor="middle" fill="#0F172A" fontSize="14" fontWeight="800">=</text>
      {miniDots(46, 76, 'M60 82L60 98')}
    </svg>
  );
}

export function InductiveIcon({ className = 'w-28 h-28' }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
      <rect x="4" y="4" width="112" height="112" rx="22" fill="#D1D5DB" stroke="#F8FAFC" strokeWidth="4" />
      <rect x="18" y="18" width="84" height="84" rx="8" fill="#FFFFFF" stroke="#64748B" strokeWidth="2" />
      {[46, 74].map((p) => (
        <g key={p}>
          <line x1={p} y1="18" x2={p} y2="102" stroke="#64748B" strokeWidth="1.5" />
          <line x1="18" y1={p} x2="102" y2={p} stroke="#64748B" strokeWidth="1.5" />
        </g>
      ))}
      <polygon points="32,24 41,40 23,40" fill="#1E3A8A" />
      <circle cx="60" cy="32" r="8" fill="#9333EA" />
      <rect x="80" y="24" width="16" height="16" rx="2" fill="#16A34A" />
      <path d="M32 52v16M24 60h16" stroke="#DC2626" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M60 52v16M52 60h16" stroke="#DC2626" strokeWidth="4.5" strokeLinecap="round" />
      <rect x="80" y="52" width="16" height="16" rx="2" fill="#16A34A" />
      <circle cx="32" cy="88" r="8" fill="#9333EA" />
      <rect x="52" y="80" width="16" height="16" rx="2" fill="#16A34A" />
      <path d="M88 80v16M80 88h16" stroke="#DC2626" strokeWidth="4.5" strokeLinecap="round" />
    </svg>
  );
}

export function MotionIcon({ className = 'w-28 h-28' }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
      <rect x="4" y="4" width="112" height="112" rx="22" fill="#27272A" stroke="#F4F4F5" strokeWidth="4" />
      {/* 3x5 board frame */}
      <rect x="30" y="14" width="60" height="92" rx="6" fill="#3F3F46" />
      {/* X barrier tiles row 1 */}
      {[33, 51, 69].map((x) => (
        <g key={`t-${x}`}>
          <rect x={x} y="17" width="16" height="16" rx="2" fill="#D4D4D8" />
          <path d={`M${x + 3} 20l10 10M${x + 13} 20l-10 10`} stroke="#A1A1AA" strokeWidth="2" />
        </g>
      ))}
      {/* Maroon ball */}
      <circle cx="41" cy="43" r="8" fill="#9F3B4D" />
      {/* Purple vertical 2x1 block */}
      <rect x="51" y="35" width="16" height="34" rx="3" fill="#7E22CE" />
      {/* Black target hole */}
      <circle cx="77" cy="43" r="8" fill="#09090B" />
      {/* Row 3 barriers */}
      <rect x="33" y="53" width="16" height="16" rx="2" fill="#D4D4D8" />
      <rect x="69" y="53" width="16" height="16" rx="2" fill="#D4D4D8" />
      {/* Cyan 1x1 + 1x1, yellow, dark blue */}
      <rect x="33" y="71" width="16" height="16" rx="2" fill="#38BDF8" />
      <rect x="51" y="71" width="16" height="16" rx="2" fill="#38BDF8" />
      <rect x="69" y="71" width="16" height="16" rx="2" fill="#FACC15" />
      <rect x="33" y="89" width="16" height="14" rx="2" fill="#D4D4D8" />
      <rect x="51" y="89" width="16" height="14" rx="2" fill="#1E3A8A" />
      <rect x="69" y="89" width="16" height="14" rx="2" fill="#D4D4D8" />
    </svg>
  );
}

// Crisp colored SVG shape renderer used across Deductive & Inductive games
export function GameShape({ type, size = 34 }) {
  const half = size / 2;
  const pad = size * 0.16;
  switch (type) {
    case 'triangle':
      return (
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <polygon points={`${half},${pad} ${size - pad},${size - pad} ${pad},${size - pad}`} fill="#1E3A8A" />
        </svg>
      );
    case 'circle':
      return (
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <circle cx={half} cy={half} r={size * 0.34} fill="#16A34A" />
        </svg>
      );
    case 'square':
      return (
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <rect x={pad} y={pad} width={size - pad * 2} height={size - pad * 2} rx={size * 0.1} fill="#DC2626" />
        </svg>
      );
    case 'plus':
      return (
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <path
            d={`M${half} ${pad}v${size - pad * 2}M${pad} ${half}h${size - pad * 2}`}
            stroke="#2563EB"
            strokeWidth={Math.max(4, size * 0.17)}
            strokeLinecap="round"
          />
        </svg>
      );
    case 'star':
      return (
        <svg width={size} height={size} viewBox="0 0 40 40">
          <polygon
            points="20,4 24.8,14.2 36,15.4 27.6,23.1 29.9,34.2 20,28.6 10.1,34.2 12.4,23.1 4,15.4 15.2,14.2"
            fill="#F59E0B"
          />
        </svg>
      );
    case 'purple-circle':
      return (
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <circle cx={half} cy={half} r={size * 0.34} fill="#9333EA" />
        </svg>
      );
    case 'green-square':
      return (
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <rect x={pad} y={pad} width={size - pad * 2} height={size - pad * 2} rx={size * 0.1} fill="#16A34A" />
        </svg>
      );
    case 'red-plus':
      return (
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <path
            d={`M${half} ${pad}v${size - pad * 2}M${pad} ${half}h${size - pad * 2}`}
            stroke="#DC2626"
            strokeWidth={Math.max(4, size * 0.17)}
            strokeLinecap="round"
          />
        </svg>
      );
    default:
      return null;
  }
}
