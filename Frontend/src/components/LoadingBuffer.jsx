import React, { useEffect, useState } from 'react';
import { Sparkles, Database, CheckCircle2 } from 'lucide-react';

const DEFAULT_STEPS = [
  'Connecting to backend RAG database...',
  'Retrieving Capgemini exam patterns...',
  'Preparing your workspace...',
];

export default function LoadingBuffer({
  title = 'Preparing Your Assessment...',
  subtitle = 'Hang tight while we load your workspace.',
  steps = DEFAULT_STEPS,
  compact = false,
  fullScreen = false,
}) {
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    if (!steps || steps.length <= 1) return;
    const id = setInterval(() => {
      setStepIdx((prev) => (prev + 1) % steps.length);
    }, 1400);
    return () => clearInterval(id);
  }, [steps]);

  const card = (
    <div
      className={`animate-fade-in overflow-hidden rounded-3xl border border-[#DCE3DD] bg-white shadow-card ${
        compact ? 'p-6' : 'p-8 sm:p-10'
      } ${fullScreen ? 'w-full max-w-md shadow-2xl' : 'w-full'}`}
    >
      <div className="flex flex-col items-center text-center">
        <div className="relative flex h-16 w-16 items-center justify-center">
          <span className="absolute inset-0 rounded-full border-4 border-sage-100" />
          <span className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-obsidian-900 border-r-mint-400" />
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-obsidian-900 text-mint-400 shadow-sm">
            <Sparkles className="h-5 w-5 animate-pulse" />
          </div>
        </div>

        <h3 className="mt-5 text-base font-extrabold text-obsidian-900 sm:text-lg">
          {title}
        </h3>
        <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-500">
          {subtitle}
        </p>

        <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#CBE0D1] bg-sage-50 px-3.5 py-1.5 text-[11px] font-bold text-sage-700">
          <Database className="h-3.5 w-3.5 animate-pulse" />
          <span>{steps[stepIdx] || steps[0]}</span>
        </div>

        {steps.length > 1 && (
          <div className="mt-3 flex items-center gap-1.5">
            {steps.map((_, i) => (
              <span
                key={i}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  i === stepIdx ? 'w-5 bg-sage-600' : i < stepIdx ? 'w-1.5 bg-mint-500' : 'w-1.5 bg-slate-200'
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {fullScreen && (
        <div className="mt-5 flex items-center justify-center gap-4 border-t border-[#EDF1EC] pt-4 text-[10px] font-bold text-slate-400">
          <span className="inline-flex items-center gap-1">
            <CheckCircle2 className="h-3 w-3 text-sage-600" /> RAG Question DB
          </span>
          <span className="inline-flex items-center gap-1">
            <CheckCircle2 className="h-3 w-3 text-sage-600" /> Gemini API Ready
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
