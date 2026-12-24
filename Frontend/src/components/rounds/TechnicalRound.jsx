import React, { useEffect, useState } from 'react';
import { RefreshCw, Clock, CheckCircle2, XCircle, Send } from 'lucide-react';
import { apiRequest } from '../../lib/roundRobinClient.js';
import RoutingMetaBadge from '../RoutingMetaBadge.jsx';
import DifficultySelector from '../DifficultySelector.jsx';
import LoadingBuffer from '../LoadingBuffer.jsx';
import LevelBanner from '../LevelBanner.jsx';

export default function TechnicalRound({ levelsMap = {}, onScoreUpdate }) {
  const [setData, setSetData] = useState(null);
  const [geminiMeta, setGeminiMeta] = useState(null);
  const [lbInfo, setLbInfo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [difficulty, setDifficulty] = useState('Easy');
  const [lastAttemptScore, setLastAttemptScore] = useState(null);
  const [topic, setTopic] = useState('');
  const [seedIndex, setSeedIndex] = useState(0);

  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(600);
  const [error, setError] = useState(null);

  const fetchSet = async (idx = seedIndex, diff = difficulty, tp = topic) => {
    setLoading(true);
    setError(null);
    setAnswers({});
    setSubmitted(false);
    try {
      const res = await apiRequest('/api/questions/generate', {
        method: 'POST',
        body: { moduleId: 'technical', difficulty: diff, topic: tp, seedIndex: idx },
      });
      setSetData(res.question);
      setSecondsLeft(res.question?.durationSec || 600);
      setGeminiMeta(res.geminiMeta);
      setLbInfo(res._lb);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSet(0, difficulty, topic);
  }, []);

  useEffect(() => {
    if (submitted || !setData) return;
    const t = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [submitted, setData]);

  const questions = setData?.questions || [];
  const correctCount = questions.filter((q) => answers[q.id] === q.correctIndex).length;
  const scorePct = questions.length ? Math.round((correctCount / questions.length) * 100) : 0;

  const formatTime = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  const handleSubmit = () => {
    setSubmitted(true);
    setLastAttemptScore(scorePct);
    if (onScoreUpdate) {
      onScoreUpdate('technical', scorePct, difficulty);
    }
  };

  // Topic breakdown after submission
  const topicStats = {};
  if (submitted) {
    for (const q of questions) {
      const t = q.topic || 'General';
      if (!topicStats[t]) topicStats[t] = { ok: 0, total: 0 };
      topicStats[t].total += 1;
      if (answers[q.id] === q.correctIndex) topicStats[t].ok += 1;
    }
  }

  return (
    <div className="animate-fade-in space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-card dark:border-slate-800 dark:bg-slate-900">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-indigo-100 px-2 py-0.5 text-[11px] font-bold uppercase text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
              Round 2
            </span>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Technical Module & Pseudocode
            </h2>
          </div>
          <div className="mt-1">
            <RoutingMetaBadge meta={geminiMeta} lb={lbInfo} />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-xs font-bold ${secondsLeft < 60 ? 'border-rose-300 bg-rose-50 text-rose-600' : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'}`}>
            <Clock className="h-3.5 w-3.5" />
            {formatTime(secondsLeft)}
          </div>
          <select
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="">All Topics (Mixed)</option>
            <option value="Pseudocode tracing">Pseudocode Tracing</option>
            <option value="Data Structures & Algorithms">DSA</option>
            <option value="DBMS & SQL Queries">DBMS & SQL</option>
            <option value="OOPs Concepts">OOPs</option>
            <option value="GenAI & Prompt Engineering">AI Literacy</option>
          </select>
          <DifficultySelector
            value={difficulty}
            roundId="technical"
            levelsMap={levelsMap}
            disabled={loading}
            onChange={(d) => {
              setDifficulty(d);
              setLastAttemptScore(null);
              fetchSet(seedIndex + 1, d, topic);
              setSeedIndex((s) => s + 1);
            }}
          />
          <button
            type="button"
            onClick={() => {
              const next = seedIndex + 1;
              setSeedIndex(next);
              fetchSet(next, difficulty, topic);
            }}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            New Set
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
          {error}
        </div>
      )}

      <LevelBanner
        roundId="technical"
        levelsMap={levelsMap}
        currentLevel={difficulty}
        lastAttemptScore={lastAttemptScore}
        onSelectLevel={(d) => {
          setDifficulty(d);
          setLastAttemptScore(null);
          fetchSet(seedIndex + 1, d, topic);
          setSeedIndex((s) => s + 1);
        }}
      />

      {/* Score Summary Banner */}
      {submitted && (
        <div className="rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50 to-sky-50 p-5 dark:border-indigo-900 dark:from-indigo-950/40 dark:to-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                Technical Module Score
              </div>
              <div className="mt-1 text-3xl font-extrabold text-slate-900 dark:text-white">
                {scorePct}%{' '}
                <span className="text-base font-medium text-slate-500">
                  ({correctCount}/{questions.length} Correct)
                </span>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {Object.entries(topicStats).map(([t, st]) => (
                <div key={t} className="rounded-xl border border-white bg-white/80 px-3 py-2 text-xs shadow-sm dark:border-slate-700 dark:bg-slate-800">
                  <div className="font-semibold text-slate-700 dark:text-slate-200">{t}</div>
                  <div className={`font-mono font-bold ${st.ok === st.total ? 'text-emerald-600' : 'text-amber-600'}`}>
                    {st.ok}/{st.total}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Question Cards */}
      {loading ? (
        <LoadingBuffer
          title={`Generating ${difficulty === 'Easy' ? 'Low' : difficulty} Level Technical Set...`}
          subtitle="Creating pseudocode output traces, DSA, SQL, OOPs & GenAI literacy questions."
          steps={[
            'Routing through LoadBalancer...',
            'Calling gemini-3.5-flash-lite with 3-key failover...',
            'Checking duplicates via gemini-embedding-001...',
          ]}
        />
      ) : (
        <div className="space-y-4">
          {questions.map((q, idx) => {
            const picked = answers[q.id];
            return (
              <div
                key={q.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white dark:bg-brand-600">
                      {idx + 1}
                    </span>
                    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                      {q.topic}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {q.difficulty}
                    </span>
                  </div>
                  {submitted && (
                    picked === q.correctIndex ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600">
                        <CheckCircle2 className="h-4 w-4" /> Correct
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-600">
                        <XCircle className="h-4 w-4" /> Incorrect
                      </span>
                    )
                  )}
                </div>

                <p className="text-sm font-semibold text-slate-900 dark:text-white">{q.question}</p>

                {q.code && q.code.trim() !== '' && (
                  <pre className="mt-3 overflow-x-auto rounded-xl border border-slate-800 bg-slate-950 p-3.5 font-mono text-xs leading-relaxed text-sky-200">
                    {q.code}
                  </pre>
                )}

                <div className="mt-3.5 grid gap-2 sm:grid-cols-2">
                  {q.options.map((opt, oi) => {
                    const selected = picked === oi;
                    const isRight = oi === q.correctIndex;
                    let cls =
                      'border-slate-200 bg-slate-50/70 text-slate-700 hover:border-brand-400 hover:bg-brand-50/40 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-200';
                    if (submitted && isRight) {
                      cls = 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-200';
                    } else if (submitted && selected && !isRight) {
                      cls = 'border-rose-500 bg-rose-50 text-rose-800 dark:border-rose-700 dark:bg-rose-950/50 dark:text-rose-200';
                    } else if (selected) {
                      cls = 'border-brand-600 bg-brand-50 text-brand-900 ring-2 ring-brand-500/20 dark:bg-brand-950/50 dark:text-brand-100';
                    }
                    return (
                      <button
                        key={oi}
                        type="button"
                        disabled={submitted}
                        onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: oi }))}
                        className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition ${cls}`}
                      >
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-current/20 font-mono text-[10px] font-bold">
                          {String.fromCharCode(65 + oi)}
                        </span>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>

                {submitted && q.explanation && (
                  <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200">
                    <strong className="text-brand-700 dark:text-brand-300">Explanation: </strong>
                    {q.explanation}
                  </div>
                )}
              </div>
            );
          })}

          {!submitted && questions.length > 0 && (
            <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-card dark:border-slate-800 dark:bg-slate-900">
              <div className="text-xs text-slate-500">
                Answered <strong>{Object.keys(answers).length}</strong> / {questions.length} questions
              </div>
              <button
                type="button"
                onClick={handleSubmit}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-brand-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:opacity-95"
              >
                <Send className="h-4 w-4" />
                Submit & Grade Technical Round
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
