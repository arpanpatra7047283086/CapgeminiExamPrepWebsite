import React, { useEffect, useState } from 'react';
import {
  RefreshCw,
  Clock,
  CheckCircle2,
  XCircle,
  Send,
  Database,
  Sparkles,
  AlertCircle,
} from 'lucide-react';
import { apiRequest } from '../../lib/roundRobinClient.js';
import DifficultySelector from '../DifficultySelector.jsx';
import LoadingBuffer from '../LoadingBuffer.jsx';
import WrongAnswersReview from '../WrongAnswersReview.jsx';

const SUB_TABS = [
  { id: 'all', label: 'Full Mixed Mock' },
  { id: 'pyq-swe', label: 'Previous Year (PYQ)' },
  { id: 'future-swe', label: 'Future SWE (2026–27)' },
  { id: 'quantitative', label: 'Quantitative' },
  { id: 'logical', label: 'Logical Reasoning' },
  { id: 'verbal', label: 'Verbal Ability' },
  { id: 'pseudocode', label: 'Pseudocode Trace' },
  { id: 'cs-core', label: 'Core CS & AI' },
];

export default function AptitudeRound({ levelsMap = {}, onScoreUpdate, onAttemptSaved }) {
  const [subType, setSubType] = useState('all');
  const [difficulty, setDifficulty] = useState('Easy');
  const [setData, setSetData] = useState(null);
  const [ragMeta, setRagMeta] = useState(null);
  const [geminiMeta, setGeminiMeta] = useState(null);
  const [loading, setLoading] = useState(false);
  const [seedIndex, setSeedIndex] = useState(0);

  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(600);
  const [startTs, setStartTs] = useState(Date.now());
  const [error, setError] = useState(null);

  const fetchSet = async (nextSub = subType, nextDiff = difficulty, nextSeed = seedIndex) => {
    setLoading(true);
    setError(null);
    setAnswers({});
    setSubmitted(false);
    setStartTs(Date.now());
    try {
      const res = await apiRequest('/api/questions/generate', {
        method: 'POST',
        body: {
          moduleId: 'aptitude',
          subType: nextSub,
          difficulty: nextDiff,
          seedIndex: nextSeed,
        },
      });
      setSetData(res.question);
      setSecondsLeft(res.question?.durationSec || 600);
      setRagMeta(res.ragMeta || null);
      setGeminiMeta(res.geminiMeta || null);
    } catch (err) {
      setError(err.message || 'Failed to load question set.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSet('all', difficulty, 0);
  }, []);

  useEffect(() => {
    if (submitted || !setData) return;
    const t = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [submitted, setData]);

  const questions = setData?.questions || [];
  const answeredCount = questions.filter((q) => typeof answers[q.id] === 'number').length;
  const correctCount = questions.filter((q) => answers[q.id] === q.correctIndex).length;
  const scorePct = questions.length ? Math.round((correctCount / questions.length) * 100) : 0;

  const formatTime = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  const handleSubmit = () => {
    setSubmitted(true);
    const weakTopics = [];
    const missedTopicSet = new Set();
    questions.forEach((q) => {
      if (answers[q.id] !== q.correctIndex && q.topic) {
        missedTopicSet.add(q.topic);
      }
    });
    missedTopicSet.forEach((t) => weakTopics.push(t));

    if (onScoreUpdate) {
      onScoreUpdate('aptitude', scorePct, difficulty, {
        subType,
        correctCount,
        totalCount: questions.length,
        weakTopics,
        questionId: ragMeta?.questionDbId || setData?.id || null,
        timeSpentSec: Math.round((Date.now() - startTs) / 1000),
      });
    }
    if (onAttemptSaved) onAttemptSaved();
  };

  // Group accuracy by topic on submit
  const topicBreakdown = {};
  if (submitted) {
    questions.forEach((q) => {
      const k = q.topic || 'General';
      if (!topicBreakdown[k]) topicBreakdown[k] = { ok: 0, total: 0 };
      topicBreakdown[k].total += 1;
      if (answers[q.id] === q.correctIndex) topicBreakdown[k].ok += 1;
    });
  }

  return (
    <div className="animate-fade-in space-y-5">
      {/* Header Control Bar */}
      <div className="rounded-3xl border border-[#E1E6DF] bg-white p-5 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-obsidian-900 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-mint-400">
                Capgemini Exam Pattern
              </span>
              <h2 className="text-lg font-extrabold text-obsidian-900">
                Aptitude, Reasoning &amp; Pseudocode
              </h2>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
              {ragMeta && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#CBE0D1] bg-sage-50 px-2.5 py-0.5 font-semibold text-sage-700">
                  <Database className="h-3 w-3" />
                  RAG DB: {ragMeta.dbTotalCount} stored • {ragMeta.retrievalMode}
                </span>
              )}
              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold ${geminiMeta?.aiMode === 'live-gemini' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-700 border border-amber-200'}`}>
                <Sparkles className="h-3 w-3" />
                {geminiMeta?.aiMode === 'live-gemini' ? 'Live Gemini Generated & Stored' : 'Seeded Pattern DB'}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 font-mono text-xs font-bold ${secondsLeft < 60 ? 'border-rose-300 bg-rose-50 text-rose-600' : 'border-[#D8DFD9] bg-canvas text-obsidian-900'}`}>
              <Clock className="h-3.5 w-3.5 text-sage-600" />
              {formatTime(secondsLeft)}
            </div>
            <DifficultySelector
              value={difficulty}
              roundId="technical"
              levelsMap={levelsMap}
              onChange={(lvl) => {
                setDifficulty(lvl);
                fetchSet(subType, lvl, seedIndex + 1);
                setSeedIndex((s) => s + 1);
              }}
            />
            <button
              type="button"
              onClick={() => {
                const next = seedIndex + 1;
                setSeedIndex(next);
                fetchSet(subType, difficulty, next);
              }}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sage-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-sage-700 disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              New RAG Set
            </button>
          </div>
        </div>

        {/* Sub-type Tabs */}
        <div className="mt-4 flex flex-wrap gap-1.5 border-t border-[#EDF1EC] pt-3.5">
          {SUB_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setSubType(t.id);
                setSeedIndex(0);
                fetchSet(t.id, difficulty, 0);
              }}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                subType === t.id
                  ? 'bg-obsidian-900 text-mint-400 shadow-sm'
                  : 'bg-canvas text-slate-600 hover:bg-sage-50 hover:text-sage-800'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <LoadingBuffer
          compact
          title="Retrieving RAG pattern & generating set..."
          subtitle="Matching Capgemini exam patterns from your database."
          steps={['Querying local RAG index...', 'Grounding exact exam format...', 'Ready!']}
        />
      ) : (
        <>
          {/* Result Banner After Submit */}
          {submitted && (
            <div className="rounded-3xl border border-obsidian-800 bg-obsidian-900 p-6 text-white shadow-elevated">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-mint-400">
                    Attempt Saved to Database
                  </div>
                  <h3 className="mt-1 text-2xl font-extrabold">
                    Score: <span className="text-mint-400">{scorePct}%</span> ({correctCount}/{questions.length} Correct)
                  </h3>
                  <p className="mt-1 text-xs text-slate-300">
                    {scorePct >= 75
                      ? 'Strong performance — Exceller SP cutoff cleared!'
                      : scorePct >= 60
                        ? 'Cutoff cleared! Review explanations below to push past 80%.'
                        : 'Below 60% cutoff — concentrate on the missed topics highlighted below.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const next = seedIndex + 1;
                    setSeedIndex(next);
                    fetchSet(subType, difficulty, next);
                  }}
                  className="rounded-xl bg-mint-400 px-5 py-2.5 text-xs font-bold text-obsidian-950 transition hover:bg-mint-300"
                >
                  Practice Another Set →
                </button>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {Object.entries(topicBreakdown).map(([tp, st]) => (
                  <span
                    key={tp}
                    className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                      st.ok === st.total
                        ? 'bg-emerald-500/20 text-mint-300'
                        : 'bg-rose-500/20 text-rose-200'
                    }`}
                  >
                    {tp}: {st.ok}/{st.total}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Dedicated Wrong Answers Review with Full Step-by-Step Explanations + AI Deep Dive */}
          {submitted && (() => {
            const wrongList = questions
              .map((q, idx) => ({ q, idx }))
              .filter(({ q }) => answers[q.id] !== q.correctIndex)
              .map(({ q, idx }) => ({
                label: `Q${idx + 1}`,
                topic: q.topic || subType,
                question: q.question,
                code: q.code || '',
                yourAnswer:
                  typeof answers[q.id] === 'number'
                    ? `${String.fromCharCode(65 + answers[q.id])}. ${q.options?.[answers[q.id]] || ''}`
                    : 'Skipped / Not answered',
                correctAnswer: `${String.fromCharCode(65 + q.correctIndex)}. ${q.options?.[q.correctIndex] || ''}`,
                explanation: q.explanation || '',
              }));
            return wrongList.length > 0 ? (
              <WrongAnswersReview
                mistakes={wrongList}
                title="Wrong Answers — Full Step-by-Step Explanations"
              />
            ) : (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-center text-xs font-bold text-emerald-800">
                Perfect score! 0 wrong answers in this set.
              </div>
            );
          })()}

          {/* Question Cards */}
          <div className="space-y-4">
            {questions.map((q, idx) => {
              const chosen = answers[q.id];
              const isCorrect = chosen === q.correctIndex;
              return (
                <div
                  key={q.id}
                  className="rounded-3xl border border-[#E1E6DF] bg-white p-5 shadow-card"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sage-50 font-mono text-xs font-extrabold text-sage-800">
                        {idx + 1}
                      </span>
                      <span className="rounded-full bg-sage-50 px-2.5 py-0.5 text-[10px] font-bold uppercase text-sage-700">
                        {q.topic || subType}
                      </span>
                      <span className="rounded-full border border-[#E3E7E0] px-2 py-0.5 font-mono text-[10px] text-slate-500">
                        {q.difficulty || difficulty}
                      </span>
                    </div>
                    {submitted && (
                      <span className={`inline-flex items-center gap-1 text-xs font-bold ${isCorrect ? 'text-sage-700' : 'text-rose-600'}`}>
                        {isCorrect ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                        {isCorrect ? 'Correct' : 'Incorrect'}
                      </span>
                    )}
                  </div>

                  <p className="mt-3 text-sm font-bold leading-relaxed text-obsidian-900 whitespace-pre-wrap">
                    {q.question}
                  </p>

                  {q.code && (
                    <pre className="mt-3 overflow-x-auto rounded-2xl border border-obsidian-800 bg-obsidian-900 p-4 font-mono text-xs leading-relaxed text-emerald-100">
                      {q.code}
                    </pre>
                  )}

                  <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                    {(q.options || []).map((opt, optIdx) => {
                      const selected = chosen === optIdx;
                      let cls = 'border-[#E1E6DF] bg-[#FAFBF9] text-obsidian-900 hover:border-sage-400 hover:bg-sage-50/50';
                      if (submitted) {
                        if (optIdx === q.correctIndex) {
                          cls = 'border-emerald-500 bg-emerald-50 text-emerald-900 font-bold';
                        } else if (selected && optIdx !== q.correctIndex) {
                          cls = 'border-rose-400 bg-rose-50 text-rose-800';
                        }
                      } else if (selected) {
                        cls = 'border-obsidian-900 bg-obsidian-900 text-mint-400 font-bold';
                      }

                      return (
                        <button
                          key={optIdx}
                          type="button"
                          disabled={submitted}
                          onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                          className={`flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-left text-xs transition ${cls}`}
                        >
                          <span className="font-mono font-bold opacity-75">
                            {String.fromCharCode(65 + optIdx)}.
                          </span>
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>

                  {submitted && q.explanation && (
                    <div className="mt-3 rounded-2xl border border-[#DCE6DF] bg-sage-50 px-4 py-3 text-xs leading-relaxed text-slate-700">
                      <strong className="text-sage-800">Explanation:</strong> {q.explanation}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Sticky Submit Bar */}
          {questions.length > 0 && !submitted && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DCE6DF] bg-white px-5 py-4 shadow-card">
              <div className="text-xs font-semibold text-slate-600">
                Answered <strong className="text-obsidian-900">{answeredCount}</strong> / {questions.length} questions
              </div>
              <button
                type="button"
                onClick={handleSubmit}
                className="inline-flex items-center gap-2 rounded-xl bg-obsidian-900 px-6 py-2.5 text-xs font-bold text-mint-400 transition hover:bg-sage-700 hover:text-white"
              >
                <Send className="h-3.5 w-3.5" />
                Submit &amp; Save Score to DB
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
