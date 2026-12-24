import React, { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import CapgeminiLogo from './CapgeminiLogo.jsx';

const DEFAULT_STEPS = [
  'Connecting to CapPrep AI...',
  'Loading your Capgemini readiness profile...',
  'Almost ready...',
];

export default function LoadingBuffer({
  title = 'CapPrep AI',
  subtitle = 'Preparing your Capgemini Exceller workspace...',
  steps = DEFAULT_STEPS,
  compact = false,
  fullScreen = false,
}) {
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    if (!steps || steps.length <= 1) return;
    const id = setInterval(() => {
      setStepIdx((prev) => (prev + 1) % steps.length);
    }, 1300);
    return () => clearInterval(id);
  }, [steps]);

  const card = (
    <div
      className={`animate-fade-in overflow-hidden rounded-3xl border border-[#DCE3DD] bg-white shadow-card ${
        compact ? 'p-5 sm:p-6' : 'p-7 sm:p-10'
      } ${fullScreen ? 'w-full max-w-sm shadow-2xl' : 'w-full'}`}
    >
      <div className="flex flex-col items-center text-center">
        {/* Branded Capgemini-style Spade Logo with Orbital Loading Ring */}
        <div className="relative flex h-20 w-20 items-center justify-center">
          <span className="absolute inset-0 rounded-full border-4 border-[#E0F2FE]" />
          <span className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-[#0070AD] border-r-[#12ABDB]" />
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-md ring-1 ring-[#E3E7E0]">
            <CapgeminiLogo className="h-9 w-9" />
          </div>
        </div>

        <h3 className="mt-5 text-lg font-extrabold tracking-tight text-obsidian-900">
          {title}
        </h3>
        <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-500">
          {subtitle}
        </p>

        {/* Live Status Pill */}
        <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#CBE0D1] bg-sage-50 px-3.5 py-1.5 text-[11px] font-bold text-sage-700">
          <span className="h-2 w-2 animate-pulse rounded-full bg-mint-500" />
          <span>{steps[stepIdx] || steps[0]}</span>
        </div>

        {steps.length > 1 && (
          <div className="mt-3 flex items-center gap-1.5">
            {steps.map((_, i) => (
              <span
                key={i}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  i === stepIdx ? 'w-5 bg-[#0070AD]' : i < stepIdx ? 'w-1.5 bg-mint-500' : 'w-1.5 bg-slate-200'
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {fullScreen && (
        <div className="mt-5 flex items-center justify-center gap-4 border-t border-[#EDF1EC] pt-4 text-[10px] font-bold text-slate-400">
          <span className="inline-flex items-center gap-1">
            <CheckCircle2 className="h-3 w-3 text-[#0070AD]" /> Exceller Ready
          </span>
          <span className="inline-flex items-center gap-1">
            <CheckCircle2 className="h-3 w-3 text-sage-600" /> Live Analytics
          </span>
        </div>
      )}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-canvas-fresh p-4">
        {card}
      </div>
    );
  }

  return card;
}
