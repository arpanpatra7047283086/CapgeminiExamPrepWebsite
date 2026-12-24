import React, { useEffect, useRef } from 'react';
import { CheckCircle2, XCircle, Loader2, ArrowRight, RotateCcw } from 'lucide-react';

/**
 * Reusable Animated Buffering Popup for automatic level/question transitions across Capgemini games.
 * Shows:
 * - Animated checkmark (or X) + spinning ring
 * - Cleared level number + total levels + score/detail text
 * - Visual stepper dots/pills showing completed, current & upcoming levels
 * - Smooth linear buffering progress bar filling 0% -> 100% before auto-advancing!
 */
export default function LevelAdvancePopup({
  open,
  status = 'correct', // 'correct' | 'wrong'
  title = 'Level Cleared!',
  subtitle = '',
  currentStep = 1, // 1-based level/question just completed
  totalSteps = 5,
  nextStepLabel = null, // e.g. "Level 5"
  durationMs = 1500,
  onAdvance,
  onReplay,
}) {
  const onAdvanceRef = useRef(onAdvance);
  onAdvanceRef.current = onAdvance;

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => {
      if (onAdvanceRef.current) onAdvanceRef.current();
    }, durationMs);
    return () => clearTimeout(timer);
  }, [open, currentStep, durationMs]);

  if (!open) return null;

  const isCorrect = status === 'correct';
  const isFinal = currentStep >= totalSteps;
  const maxPills = Math.min(totalSteps, 8);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#090F0C]/65 p-4 backdrop-blur-sm">
      <div className="animate-pop-in w-full max-w-sm overflow-hidden rounded-3xl border border-white/15 bg-[#0C1410] p-6 text-center text-white shadow-2xl">
        {/* Animated Checkmark + Orbital Spinner Ring */}
        <div className="relative mx-auto flex h-16 w-16 items-center justify-center">
          <span
            className={`absolute inset-0 animate-spin rounded-full border-4 border-white/10 ${
              isCorrect ? 'border-t-mint-400' : 'border-t-rose-400'
            }`}
          />
          <div
            className={`flex h-11 w-11 items-center justify-center rounded-full ${
              isCorrect ? 'bg-mint-400/20 text-mint-400' : 'bg-rose-500/20 text-rose-400'
            }`}
          >
            {isCorrect ? <CheckCircle2 className="h-7 w-7" /> : <XCircle className="h-7 w-7" />}
          </div>
        </div>

        {/* Status Text */}
        <h3 className="mt-4 text-xl font-extrabold tracking-tight text-white">{title}</h3>
        {subtitle && (
          <p className={`mt-1 text-xs font-medium ${isCorrect ? 'text-mint-300' : 'text-rose-200'}`}>
            {subtitle}
          </p>
        )}

        {/* Level Progress Stepper Pills */}
        {totalSteps <= 12 && (
          <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
            {Array.from({ length: maxPills }).map((_, idx) => {
              const num = idx + 1;
              const done = num <= currentStep;
              const isNext = !isFinal && num === currentStep + 1;
              return (
                <span
                  key={num}
                  className={`flex h-7 min-w-[28px] items-center justify-center rounded-lg px-1.5 font-mono text-[10px] font-extrabold transition ${
                    done
                      ? isCorrect
                        ? 'bg-mint-400 text-obsidian-950'
                        : 'bg-rose-500 text-white'
                      : isNext
                        ? 'border border-mint-400/60 bg-mint-400/15 text-mint-300 animate-pulse'
                        : 'bg-white/10 text-slate-400'
                  }`}
                >
                  L{num}
                </span>
              );
            })}
            {totalSteps > maxPills && (
              <span className="font-mono text-[10px] font-bold text-slate-400">
                …/{totalSteps}
              </span>
            )}
          </div>
        )}

        {/* Buffering Message */}
        <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-[11px] font-semibold text-slate-200">
          <Loader2 className={`h-3.5 w-3.5 animate-spin ${isCorrect ? 'text-mint-400' : 'text-rose-400'}`} />
          <span>
            {isFinal
              ? `Finalizing results (${currentStep}/${totalSteps})...`
              : `Level ${currentStep}/${totalSteps} done • Moving to ${nextStepLabel || `Level ${currentStep + 1}`}...`}
          </span>
        </div>

        {/* Animated Linear Buffering Bar */}
        <div className="mt-3.5 h-2 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className={`animate-buffer-fill h-full rounded-full ${
              isCorrect
                ? 'bg-gradient-to-r from-sage-500 via-mint-400 to-emerald-300'
                : 'bg-gradient-to-r from-rose-500 to-amber-400'
            }`}
            style={{ '--buffer-duration': `${durationMs}ms` }}
          />
        </div>

        {/* Optional Quick Actions */}
        <div className="mt-4 flex items-center justify-center gap-2">
          {onReplay && (
            <button
              type="button"
              onClick={onReplay}
              className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-3.5 py-1.5 text-[11px] font-bold text-slate-200 hover:bg-white/10"
            >
              <RotateCcw className="h-3 w-3" />
              Replay
            </button>
          )}
          <button
            type="button"
            onClick={onAdvance}
            className="inline-flex items-center gap-1 rounded-xl bg-white/10 px-4 py-1.5 text-[11px] font-bold text-white hover:bg-white/20"
          >
            {isFinal ? 'View Summary' : 'Go Now'}
            <ArrowRight className="h-3 w-3" />
          </button>
        </div>
      </div>
    </div>
  );
}
