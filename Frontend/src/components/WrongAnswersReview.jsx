import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, XCircle, Sparkles, ChevronDown, ChevronUp } from 'lucide-react';
import { apiRequest } from '../lib/roundRobinClient.js';

/**
 * Reusable Wrong-Answer Full Explanation Review Panel
 * Used after submitting Aptitude, PYQ, Future SWE, AND all Cognitive Games!
 */
export default function WrongAnswersReview({ mistakes = [], title = 'Wrong Answers & Full Explanations' }) {
  const [aiNotes, setAiNotes] = useState({});
  const [loadingIdx, setLoadingIdx] = useState(null);
  const [expanded, setExpanded] = useState(true);

  if (!mistakes || mistakes.length === 0) return null;

  const askDeepExplain = async (idx, item) => {
    setLoadingIdx(idx);
    try {
      const res = await apiRequest('/api/questions/explain', {
        method: 'POST',
        body: {
          topic: item.topic || item.label || 'Capgemini Exam',
          question: item.question || item.prompt || '',
          yourAnswer: item.yourAnswer || 'Skipped',
          correctAnswer: item.correctAnswer || '',
          baseExplanation: item.explanation || '',
        },
      });
      setAiNotes((prev) => ({
        ...prev,
        [idx]: res?.explanation || item.explanation || 'Review the highlighted rule carefully.',
      }));
    } catch {
      setAiNotes((prev) => ({
        ...prev,
        [idx]: item.explanation || 'Could not reach AI tutor right now — review the solution above.',
      }));
    } finally {
      setLoadingIdx(null);
    }
  };

  return (
    <div className="overflow-hidden rounded-3xl border border-rose-200 bg-white text-left text-obsidian-900 shadow-card">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-center justify-between bg-rose-50 px-5 py-4 text-left transition hover:bg-rose-100/70"
      >
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-600 text-white">
            <AlertTriangle className="h-4 w-4" />
          </span>
          <div>
            <div className="text-sm font-extrabold text-rose-900">
              {title} ({mistakes.length})
            </div>
            <div className="text-[11px] font-medium text-rose-700">
              Learn from every mistake — compare your answer, exact solution &amp; AI tip
            </div>
          </div>
        </div>
        {expanded ? <ChevronUp className="h-4 w-4 text-rose-700" /> : <ChevronDown className="h-4 w-4 text-rose-700" />}
      </button>

      {expanded && (
        <div className="divide-y divide-[#EDF1EC] p-4 sm:p-5">
          {mistakes.map((m, idx) => (
            <div key={idx} className="space-y-2.5 py-4 first:pt-1 last:pb-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-lg bg-slate-900 px-2 py-0.5 font-mono text-[10px] font-bold text-mint-400">
                    {m.label || `Q${idx + 1}`}
                  </span>
                  {m.topic && (
                    <span className="rounded-full bg-sage-50 px-2.5 py-0.5 text-[10px] font-bold uppercase text-sage-700">
                      {m.topic}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  disabled={loadingIdx === idx}
                  onClick={() => askDeepExplain(idx, m)}
                  className="inline-flex items-center gap-1 rounded-full border border-[#CBE0D1] bg-sage-50 px-3 py-1 text-[10px] font-bold text-sage-800 transition hover:bg-sage-600 hover:text-white disabled:opacity-50"
                >
                  <Sparkles className={`h-3 w-3 ${loadingIdx === idx ? 'animate-spin' : ''}`} />
                  {loadingIdx === idx ? 'Explaining...' : 'Explain Deeper (AI)'}
                </button>
              </div>

              <div className="text-xs font-bold leading-relaxed text-obsidian-900 whitespace-pre-wrap">
                {m.question || m.prompt}
              </div>

              {m.code && (
                <pre className="overflow-x-auto rounded-xl bg-obsidian-900 p-3 font-mono text-[11px] text-emerald-100">
                  {m.code}
                </pre>
              )}

              <div className="grid gap-2 sm:grid-cols-2 text-xs">
                <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-rose-800">
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  <div>
                    <span className="block text-[10px] font-bold uppercase opacity-75">Your Answer</span>
                    <span className="font-semibold">{m.yourAnswer || 'Skipped / Not answered'}</span>
                  </div>
                </div>
                <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-emerald-900">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <div>
                    <span className="block text-[10px] font-bold uppercase opacity-75">Correct Answer</span>
                    <span className="font-semibold">{m.correctAnswer}</span>
                  </div>
                </div>
              </div>

              {m.explanation && (
                <div className="rounded-xl border border-[#DCE6DF] bg-sage-50/80 px-3.5 py-2.5 text-xs leading-relaxed text-slate-700">
                  <strong className="text-sage-800">Full Explanation:</strong> {m.explanation}
                </div>
              )}

              {aiNotes[idx] && (
                <div className="whitespace-pre-wrap rounded-xl border border-obsidian-700 bg-obsidian-900 px-3.5 py-3 text-xs leading-relaxed text-emerald-50">
                  <div className="mb-1 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-mint-400">
                    <Sparkles className="h-3 w-3" /> Senior SWE AI Mentor
                  </div>
                  <div>{aiNotes[idx]}</div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
