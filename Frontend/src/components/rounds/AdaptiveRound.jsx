import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  Sparkles,
  RefreshCw,
  Mic,
  MicOff,
  Volume2,
  Send,
  CalendarDays,
  Target,
  Bot,
  User,
} from 'lucide-react';
import { apiRequest } from '../../lib/roundRobinClient.js';
import RoutingMetaBadge from '../RoutingMetaBadge.jsx';
import ScoreCard from '../ScoreCard.jsx';
import DifficultySelector from '../DifficultySelector.jsx';
import LoadingBuffer from '../LoadingBuffer.jsx';
import LevelBanner from '../LevelBanner.jsx';

export default function AdaptiveRound({ scores, levelsMap = {}, onScoreUpdate }) {
  const [difficulty, setDifficulty] = useState('Easy');
  const [lastAttemptScore, setLastAttemptScore] = useState(null);
  const [plan, setPlan] = useState(null);
  const [planMeta, setPlanMeta] = useState(null);
  const [planLb, setPlanLb] = useState(null);
  const [loadingPlan, setLoadingPlan] = useState(false);

  const [challenge, setChallenge] = useState(null);
  const [scenarioAnswer, setScenarioAnswer] = useState('');
  const [evaluating, setEvaluating] = useState(false);
  const [evaluation, setEvaluation] = useState(null);
  const [evalMeta, setEvalMeta] = useState(null);
  const [evalLb, setEvalLb] = useState(null);

  // Biblo-style Conversational Voice/Text Technical Panel Interview
  const [interviewHistory, setInterviewHistory] = useState([]);
  const [turnInput, setTurnInput] = useState('');
  const [turnLoading, setTurnLoading] = useState(false);
  const [turnScores, setTurnScores] = useState([]);
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState(null);
  const recRef = useRef(null);

  const loadAdaptiveSuite = async (diff = difficulty) => {
    setLoadingPlan(true);
    setError(null);
    setEvaluation(null);
    setTurnScores([]);
    try {
      const planRes = await apiRequest('/api/adaptive/plan', {
        method: 'POST',
        body: { scores },
      });
      setPlan(planRes.plan);
      setPlanMeta(planRes.geminiMeta);
      setPlanLb(planRes._lb);

      const weakAreas = planRes.plan?.weakAreas || [];
      const qRes = await apiRequest('/api/questions/generate', {
        method: 'POST',
        body: { moduleId: 'adaptive', difficulty: diff, weakAreas },
      });
      setChallenge(qRes.question);
      setInterviewHistory([
        {
          role: 'assistant',
          content:
            qRes.question?.openingQuestion ||
            'Welcome to your Round 6 Adaptive Technical Panel! Tell me how you would design a resilient multi-backend API with automatic failover.',
          topicTag: 'Panel Opening',
        },
      ]);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingPlan(false);
    }
  };

  useEffect(() => {
    loadAdaptiveSuite();
    return () => {
      if (recRef.current) {
        try {
          recRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const speak = (text) => {
    if (!window.speechSynthesis || !text) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 0.98;
    window.speechSynthesis.speak(u);
  };

  const toggleMic = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      setError('Browser Speech Recognition unavailable — please type your interview answer.');
      return;
    }
    if (recording && recRef.current) {
      recRef.current.stop();
      setRecording(false);
      return;
    }
    const r = new SR();
    r.lang = 'en-US';
    r.continuous = true;
    r.interimResults = true;
    r.onresult = (e) => {
      let t = '';
      for (let i = 0; i < e.results.length; i++) t += `${e.results[i][0].transcript} `;
      setTurnInput(t.trim());
    };
    r.onend = () => setRecording(false);
    recRef.current = r;
    r.start();
    setRecording(true);
  };

  const handleInterviewSend = async () => {
    const msg = turnInput.trim();
    if (!msg || turnLoading) return;
    const nextHist = [...interviewHistory, { role: 'user', content: msg }];
    setInterviewHistory(nextHist);
    setTurnInput('');
    setTurnLoading(true);
    try {
      const res = await apiRequest('/api/interview/turn', {
        method: 'POST',
        body: {
          history: nextHist,
          weakAreas: plan?.weakAreas || [],
          roundScores: scores,
        },
      });
      const turn = res.turn || {};
      const nextTurnScores = typeof turn.turnScore === 'number' ? [...turnScores, turn.turnScore] : turnScores;
      setTurnScores(nextTurnScores);
      setInterviewHistory((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: turn.followUpQuestion || 'Can you walk me through an edge case for that approach?',
          feedback: turn.feedback,
          turnScore: turn.turnScore,
          topicTag: turn.topicTag,
        },
      ]);
      if (nextTurnScores.length > 0 && onScoreUpdate) {
        const avg = Math.round(nextTurnScores.reduce((a, b) => a + b, 0) / nextTurnScores.length);
        setLastAttemptScore(avg);
        onScoreUpdate('adaptive', avg, difficulty);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setTurnLoading(false);
    }
  };

  const handleEvaluateScenario = async () => {
    if (!challenge?.scenarioChallenge) return;
    setEvaluating(true);
    try {
      const res = await apiRequest('/api/evaluate', {
        method: 'POST',
        body: {
          moduleId: 'adaptive',
          payload: {
            question: challenge.scenarioChallenge.prompt,
            answer: scenarioAnswer,
            referenceAnswer: challenge.scenarioChallenge.referenceAnswer,
          },
        },
      });
      setEvaluation(res.evaluation);
      setEvalMeta(res.geminiMeta);
      setEvalLb(res._lb);
      if (onScoreUpdate && typeof res.evaluation?.totalScore === 'number') {
        setLastAttemptScore(res.evaluation.totalScore);
        onScoreUpdate('adaptive', res.evaluation.totalScore, difficulty);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setEvaluating(false);
    }
  };

  const avgPanelScore = turnScores.length
    ? Math.round(turnScores.reduce((a, b) => a + b, 0) / turnScores.length)
    : null;

  return (
    <div className="animate-fade-in space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-card dark:border-slate-800 dark:bg-slate-900">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-bold uppercase text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              Round 6 • Performance-Based
            </span>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Additional Technical Assessment & AI Panel
            </h2>
          </div>
          <div className="mt-1">
            <RoutingMetaBadge meta={planMeta} lb={planLb} />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <DifficultySelector
            value={difficulty}
            roundId="adaptive"
            levelsMap={levelsMap}
            disabled={loadingPlan}
            onChange={(d) => {
              setDifficulty(d);
              setLastAttemptScore(null);
              loadAdaptiveSuite(d);
            }}
          />
          <button
            type="button"
            onClick={() => loadAdaptiveSuite(difficulty)}
            disabled={loadingPlan}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingPlan ? 'animate-spin' : ''}`} />
            Regenerate Panel
          </button>
        </div>
      </div>

      {loadingPlan && (
        <LoadingBuffer
          title={`Personalizing ${difficulty === 'Easy' ? 'Low' : difficulty} Level Round 6 Panel...`}
          subtitle="Analyzing Rounds 1–5 scores to tailor weak-spot technical questions & 7-day roadmap."
          steps={[
            'Computing your Capgemini readiness tier...',
            'Generating targeted architecture scenario...',
            'Preparing Biblo-style AI interviewer...',
          ]}
        />
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
          {error}
        </div>
      )}

      <LevelBanner
        roundId="adaptive"
        levelsMap={levelsMap}
        currentLevel={difficulty}
        lastAttemptScore={lastAttemptScore}
        onSelectLevel={(d) => {
          setDifficulty(d);
          setLastAttemptScore(null);
          loadAdaptiveSuite(d);
        }}
      />

      {/* Adaptive Tier Diagnosis Card */}
      {!loadingPlan && plan && (
        <div className="rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-sky-50 p-5 dark:border-emerald-900/60 dark:from-emerald-950/40 dark:to-slate-900">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                <Award className="h-4 w-4" /> Predicted Capgemini Tier
              </div>
              <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
                {plan.readinessTier}
              </div>
              <p className="max-w-2xl text-xs text-slate-600 dark:text-slate-300">{plan.rationale}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {(plan.weakAreas || []).map((w, i) => (
                <span key={i} className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
                  <Target className="h-3 w-3" /> Focus: {w}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {!loadingPlan && (
      <div className="grid gap-5 xl:grid-cols-12">
        {/* LEFT: Biblo.in-Style Conversational AI Voice Panel Interview */}
        <div className="flex h-[560px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card dark:border-slate-800 dark:bg-slate-900 xl:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                AI Technical Panel Interview (Voice / Text)
              </h3>
              <p className="text-[11px] text-slate-500">
                Adaptive follow-up questioning modeled after Biblo.in technical panels
              </p>
            </div>
            {avgPanelScore !== null && (
              <span className="rounded-full bg-emerald-100 px-3 py-1 font-mono text-xs font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                Panel Avg: {avgPanelScore}/100
              </span>
            )}
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {interviewHistory.map((m, idx) => (
              <div key={idx} className={`flex gap-2.5 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
                <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${m.role === 'user' ? 'bg-slate-900 text-white dark:bg-brand-600' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'}`}>
                  {m.role === 'user' ? <User className="h-3.5 w-3.5" /> : <Bot className="h-3.5 w-3.5" />}
                </div>
                <div className={`max-w-[85%] space-y-1.5 rounded-2xl px-4 py-3 text-xs leading-relaxed ${m.role === 'user' ? 'bg-brand-600 text-white' : 'border border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200'}`}>
                  {m.feedback && (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-2 text-[11px] text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200">
                      <strong>Feedback ({m.turnScore}/100):</strong> {m.feedback}
                    </div>
                  )}
                  <div className="flex items-start justify-between gap-2">
                    <span>{m.content}</span>
                    {m.role === 'assistant' && (
                      <button
                        type="button"
                        onClick={() => speak(m.content)}
                        className="shrink-0 rounded p-1 text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800"
                        title="Read question aloud"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  {m.topicTag && (
                    <span className="inline-block rounded bg-slate-200/70 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                      {m.topicTag}
                    </span>
                  )}
                </div>
              </div>
            ))}
            {turnLoading && (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Sparkles className="h-3.5 w-3.5 animate-spin text-emerald-600" />
                Interviewer analyzing your answer & preparing follow-up...
              </div>
            )}
          </div>

          <div className="border-t border-slate-200 p-3 dark:border-slate-800">
            <div className="flex items-end gap-2">
              <button
                type="button"
                onClick={toggleMic}
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white ${recording ? 'bg-rose-600 animate-pulse' : 'bg-slate-800 hover:bg-slate-700'}`}
                title="Speak answer with microphone"
              >
                {recording ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>
              <textarea
                rows={2}
                value={turnInput}
                onChange={(e) => setTurnInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleInterviewSend();
                  }
                }}
                placeholder="Speak or type your answer to the technical panel..."
                className="flex-1 resize-none rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-950"
              />
              <button
                type="button"
                onClick={handleInterviewSend}
                disabled={turnLoading || !turnInput.trim()}
                className="flex h-10 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                Answer
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT: Scenario Deep-Dive + 7-Day Roadmap */}
        <div className="space-y-5 xl:col-span-5">
          {challenge?.scenarioChallenge && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Targeted Scenario Challenge
              </h3>
              <p className="mt-2 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-700 dark:bg-slate-950 dark:text-slate-300">
                {challenge.scenarioChallenge.prompt}
              </p>
              <textarea
                rows={4}
                value={scenarioAnswer}
                onChange={(e) => setScenarioAnswer(e.target.value)}
                placeholder="Structure your answer addressing all sub-questions, trade-offs, and edge cases..."
                className="mt-3 w-full rounded-xl border border-slate-300 bg-white p-3 text-xs outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-950"
              />
              <div className="mt-3 flex justify-end">
                <button
                  type="button"
                  onClick={handleEvaluateScenario}
                  disabled={evaluating}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-bold text-white hover:bg-brand-700 disabled:opacity-60"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {evaluating ? 'Evaluating...' : 'Grade Scenario Answer'}
                </button>
              </div>
            </div>
          )}

          {evaluation && (
            <ScoreCard
              evaluation={evaluation}
              geminiMeta={evalMeta}
              lb={evalLb}
              title="Round 6 Scenario AI Score"
            />
          )}

          {plan?.sevenDayPlan?.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                <CalendarDays className="h-4 w-4 text-brand-600" />
                Personalized 7-Day Study Roadmap
              </h3>
              <div className="space-y-2">
                {plan.sevenDayPlan.map((d, i) => (
                  <div key={i} className="flex gap-3 rounded-xl bg-slate-50 px-3 py-2 text-xs dark:bg-slate-950/60">
                    <span className="shrink-0 font-mono font-bold text-brand-600 dark:text-brand-400">
                      {d.day}
                    </span>
                    <div>
                      <strong className="text-slate-800 dark:text-white">{d.focus}:</strong>{' '}
                      <span className="text-slate-600 dark:text-slate-300">{d.task}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
      )}
    </div>
  );
}
