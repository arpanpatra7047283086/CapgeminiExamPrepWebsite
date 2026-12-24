import React, { useState } from 'react';
import { CheckCircle2, AlertTriangle, Sparkles, ChevronDown, ChevronUp, Cpu } from 'lucide-react';
import RoutingMetaBadge from './RoutingMetaBadge.jsx';

export default function ScoreCard({ evaluation, geminiMeta, lb, title = 'AI Evaluation Report' }) {
  const [showModel, setShowModel] = useState(false);
  if (!evaluation) return null;

  const score = Number(evaluation.totalScore || 0);
  const color =
    score >= 80
      ? { stroke: '#10b981', text: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-950/30', border: 'border-emerald-200 dark:border-emerald-800/70' }
      : score >= 60
        ? { stroke: '#f59e0b', text: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-50 dark:bg-amber-950/30', border: 'border-amber-200 dark:border-amber-800/70' }
        : { stroke: '#ef4444', text: 'text-rose-600 dark:text-rose-400', bg: 'bg-rose-50 dark:bg-rose-950/30', border: 'border-rose-200 dark:border-rose-800/70' };

  const circumference = 2 * Math.PI * 42;
  const dashOffset = circumference - (Math.min(100, Math.max(0, score)) / 100) * circumference;

  const breakdownEntries = Object.entries(evaluation.breakdown || {});

  const prettyLabel = (k) =>
    k
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, (s) => s.toUpperCase());

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-brand-600 dark:text-brand-400" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">{title}</h3>
        </div>
        <RoutingMetaBadge meta={geminiMeta} lb={lb} />
      </div>

      <div className="p-5">
        <div className="flex flex-col items-center gap-6 sm:flex-row">
          {/* Circular Score Ring */}
          <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
            <svg className="h-28 w-28 -rotate-90" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="42" strokeWidth="8" className="fill-none stroke-slate-100 dark:stroke-slate-800" />
              <circle
                cx="50"
                cy="50"
                r="42"
                strokeWidth="8"
                strokeLinecap="round"
                stroke={color.stroke}
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="fill-none transition-all duration-700"
              />
            </svg>
            <div className="absolute text-center">
              <div className={`text-2xl font-extrabold ${color.text}`}>{score}</div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">/ 100</div>
            </div>
          </div>

          <div className="w-full flex-1 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`rounded-full border px-3 py-0.5 text-xs font-bold ${color.bg} ${color.border} ${color.text}`}>
                {evaluation.verdict || 'Evaluated'}
              </span>
              {typeof evaluation.semanticSimilarity === 'number' && (
                <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-300">
                  <Cpu className="h-3 w-3" />
                  Embedding Match: {evaluation.semanticSimilarity}%
                </span>
              )}
              {evaluation.complexityAnalysis && (
                <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 font-mono text-[11px] text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {evaluation.complexityAnalysis}
                </span>
              )}
            </div>

            {breakdownEntries.length > 0 && (
              <div className="grid gap-2.5 sm:grid-cols-2">
                {breakdownEntries.map(([k, v]) => (
                  <div key={k}>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="font-medium text-slate-600 dark:text-slate-300">{prettyLabel(k)}</span>
                      <span className="font-mono font-semibold text-slate-900 dark:text-white">{v}%</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-brand-500 to-emerald-500 transition-all duration-500"
                        style={{ width: `${Math.min(100, Math.max(0, Number(v) || 0))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {evaluation.promptFeedback && (
          <div className="mt-4 rounded-xl border border-brand-200 bg-brand-50/70 p-3.5 text-xs text-brand-900 dark:border-brand-900/60 dark:bg-brand-950/30 dark:text-brand-200">
            <strong className="mr-1.5">Prompt Engineering Feedback:</strong>
            {evaluation.promptFeedback}
          </div>
        )}

        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {evaluation.strengths?.length > 0 && (
            <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-3.5 dark:border-emerald-900/50 dark:bg-emerald-950/20">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4" /> Strengths
              </div>
              <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300">
                {evaluation.strengths.map((s, i) => (
                  <li key={i}>• {s}</li>
                ))}
              </ul>
            </div>
          )}

          {evaluation.improvements?.length > 0 && (
            <div className="rounded-xl border border-amber-100 bg-amber-50/50 p-3.5 dark:border-amber-900/50 dark:bg-amber-950/20">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-amber-700 dark:text-amber-300">
                <AlertTriangle className="h-4 w-4" /> Actionable Improvements
              </div>
              <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300">
                {evaluation.improvements.map((s, i) => (
                  <li key={i}>• {s}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {evaluation.modelAnswer && (
          <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setShowModel((v) => !v)}
              className="flex items-center gap-1.5 text-xs font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400"
            >
              {showModel ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              {showModel ? 'Hide High-Scoring Model Answer' : 'View High-Scoring Model Answer'}
            </button>
            {showModel && (
              <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200">
                {evaluation.modelAnswer}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
