import React, { useEffect, useState } from 'react';
import {
  Play,
  Send,
  RefreshCw,
  Lightbulb,
  CheckCircle2,
  XCircle,
  Eye,
  Bug,
} from 'lucide-react';
import { apiRequest } from '../../lib/roundRobinClient.js';
import CodeEditor from '../CodeEditor.jsx';
import RoutingMetaBadge from '../RoutingMetaBadge.jsx';
import ScoreCard from '../ScoreCard.jsx';
import DifficultySelector from '../DifficultySelector.jsx';
import LoadingBuffer from '../LoadingBuffer.jsx';
import LevelBanner from '../LevelBanner.jsx';

export default function DebuggingRound({ levelsMap = {}, onScoreUpdate }) {
  const [problem, setProblem] = useState(null);
  const [code, setCode] = useState('');
  const [geminiMeta, setGeminiMeta] = useState(null);
  const [lbInfo, setLbInfo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [difficulty, setDifficulty] = useState('Easy');
  const [lastAttemptScore, setLastAttemptScore] = useState(null);
  const [seedIndex, setSeedIndex] = useState(0);

  const [running, setRunning] = useState(false);
  const [testRun, setTestRun] = useState(null);
  const [showHints, setShowHints] = useState(false);
  const [showSolution, setShowSolution] = useState(false);

  const [evaluating, setEvaluating] = useState(false);
  const [evaluation, setEvaluation] = useState(null);
  const [evalMeta, setEvalMeta] = useState(null);
  const [evalLb, setEvalLb] = useState(null);
  const [error, setError] = useState(null);

  const loadProblem = async (idx = seedIndex, diff = difficulty) => {
    setLoading(true);
    setError(null);
    setTestRun(null);
    setEvaluation(null);
    setShowHints(false);
    setShowSolution(false);
    try {
      const res = await apiRequest('/api/questions/generate', {
        method: 'POST',
        body: { moduleId: 'debugging', difficulty: diff, seedIndex: idx },
      });
      setProblem(res.question);
      setCode(res.question?.buggyCode || '');
      setGeminiMeta(res.geminiMeta);
      setLbInfo(res._lb);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProblem(0, difficulty);
  }, []);

  const handleRunTests = async () => {
    if (!problem) return null;
    setRunning(true);
    setError(null);
    try {
      const res = await apiRequest('/api/code/run', {
        method: 'POST',
        body: {
          language: problem.language || 'javascript',
          code,
          functionName: problem.functionName,
          testCases: problem.testCases || [],
          problemTitle: problem.title,
        },
      });
      setTestRun(res);
      return res;
    } catch (err) {
      setError(err.message);
      return null;
    } finally {
      setRunning(false);
    }
  };

  const handleSubmit = async () => {
    if (!problem) return;
    setEvaluating(true);
    try {
      const latestRun = await handleRunTests();
      const res = await apiRequest('/api/evaluate', {
        method: 'POST',
        body: {
          moduleId: 'debugging',
          payload: {
            problemTitle: problem.title,
            buggyCode: problem.buggyCode,
            code,
            testSummary: latestRun ? { passed: latestRun.passed, total: latestRun.total } : null,
          },
        },
      });
      setEvaluation(res.evaluation);
      setEvalMeta(res.geminiMeta);
      setEvalLb(res._lb);
      if (onScoreUpdate && typeof res.evaluation?.totalScore === 'number') {
        setLastAttemptScore(res.evaluation.totalScore);
        onScoreUpdate('debugging', res.evaluation.totalScore, difficulty);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setEvaluating(false);
    }
  };

  return (
    <div className="animate-fade-in space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-card dark:border-slate-800 dark:bg-slate-900">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold uppercase text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
              Round 4
            </span>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Debugging Assessment IDE
            </h2>
          </div>
          <div className="mt-1">
            <RoutingMetaBadge meta={geminiMeta} lb={lbInfo} />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <DifficultySelector
            value={difficulty}
            roundId="debugging"
            levelsMap={levelsMap}
            disabled={loading}
            onChange={(d) => {
              setDifficulty(d);
              setLastAttemptScore(null);
              loadProblem(seedIndex + 1, d);
              setSeedIndex((s) => s + 1);
            }}
          />
          <button
            type="button"
            onClick={() => {
              const next = seedIndex + 1;
              setSeedIndex(next);
              loadProblem(next, difficulty);
            }}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            New Buggy Snippet
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
          {error}
        </div>
      )}

      <LevelBanner
        roundId="debugging"
        levelsMap={levelsMap}
        currentLevel={difficulty}
        lastAttemptScore={lastAttemptScore}
        onSelectLevel={(d) => {
          setDifficulty(d);
          setLastAttemptScore(null);
          loadProblem(seedIndex + 1, d);
          setSeedIndex((s) => s + 1);
        }}
      />

      {loading ? (
        <LoadingBuffer
          title={`Building ${difficulty === 'Easy' ? 'Low' : difficulty} Level Debugging Challenge...`}
          subtitle="Planting realistic bugs & preparing automated test cases for the IDE."
          steps={[
            'Routing via Round-Robin LoadBalancer...',
            'Injecting realistic Capgemini bug patterns...',
            'Initializing sandboxed Node VM test runner...',
          ]}
        />
      ) : (
        problem && (
          <div className="grid gap-5 xl:grid-cols-12">
            {/* Left Problem + Tests */}
            <div className="space-y-4 xl:col-span-5">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900">
                <div className="mb-2 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-600 dark:text-amber-400">
                    <Bug className="h-4 w-4" />
                    Find & Fix the Bugs
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {problem.difficulty}
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">{problem.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {problem.description}
                </p>

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setShowHints((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                  >
                    <Lightbulb className="h-3.5 w-3.5" />
                    {showHints ? 'Hide Hints' : 'Show Hints'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowSolution((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    {showSolution ? 'Hide Fix Explanation' : 'Reveal Bugs & Fix'}
                  </button>
                </div>

                {showHints && problem.hints?.length > 0 && (
                  <ul className="mt-3 space-y-1.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
                    {problem.hints.map((h, i) => (
                      <li key={i}>
                        <strong>Hint {i + 1}:</strong> {h}
                      </li>
                    ))}
                  </ul>
                )}

                {showSolution && (
                  <div className="mt-3 space-y-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs dark:border-emerald-900/60 dark:bg-emerald-950/30">
                    <div className="font-bold text-emerald-800 dark:text-emerald-300">Root Causes:</div>
                    <ul className="list-disc space-y-1 pl-4 text-slate-700 dark:text-slate-200">
                      {(problem.bugsExplanation || []).map((b, i) => (
                        <li key={i}>{b}</li>
                      ))}
                    </ul>
                    {problem.fixedCode && (
                      <button
                        type="button"
                        onClick={() => setCode(problem.fixedCode)}
                        className="mt-1 rounded-lg bg-emerald-600 px-3 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                      >
                        Load Fixed Reference Code
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Test Case Results */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card dark:border-slate-800 dark:bg-slate-900">
                <div className="mb-2.5 flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Automated Test Cases
                  </h4>
                  {testRun && (
                    <span className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold ${testRun.passed === testRun.total ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>
                      {testRun.passed}/{testRun.total} Passed
                    </span>
                  )}
                </div>

                <div className="space-y-2">
                  {(testRun?.results || problem.testCases || []).map((tc, i) => (
                    <div
                      key={tc.id || i}
                      className={`rounded-xl border px-3 py-2 text-xs ${
                        tc.passed === true
                          ? 'border-emerald-200 bg-emerald-50/60 dark:border-emerald-900 dark:bg-emerald-950/30'
                          : tc.passed === false
                            ? 'border-rose-200 bg-rose-50/60 dark:border-rose-900 dark:bg-rose-950/30'
                            : 'border-slate-200 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-950/40'
                      }`}
                    >
                      <div className="flex items-center justify-between font-semibold">
                        <span>{tc.label || `Case ${i + 1}`}</span>
                        {tc.passed === true && <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
                        {tc.passed === false && <XCircle className="h-4 w-4 text-rose-600" />}
                      </div>
                      <div className="mt-1 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                        Input: {tc.hidden ? '[Hidden]' : tc.input} | Expected: {tc.hidden ? '[Hidden]' : JSON.stringify(tc.expected)}
                      </div>
                      {tc.passed === false && tc.actual !== undefined && (
                        <div className="mt-0.5 font-mono text-[11px] text-rose-600 dark:text-rose-400">
                          Actual: {JSON.stringify(tc.actual)} {tc.error ? `(${tc.error})` : ''}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Editor + Score */}
            <div className="space-y-4 xl:col-span-7">
              <CodeEditor
                value={code}
                onChange={setCode}
                language={problem.language || 'javascript'}
                onReset={() => setCode(problem.buggyCode || '')}
                heightClass="h-[390px]"
              />

              <div className="flex flex-wrap items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={handleRunTests}
                  disabled={running}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <Play className="h-4 w-4 text-emerald-600" />
                  {running ? 'Running...' : 'Run Tests'}
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={evaluating}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:opacity-95 disabled:opacity-60"
                >
                  <Send className="h-4 w-4" />
                  {evaluating ? 'AI Evaluating Fix...' : 'Submit & AI Score'}
                </button>
              </div>

              {evaluation && (
                <ScoreCard
                  evaluation={evaluation}
                  geminiMeta={evalMeta}
                  lb={evalLb}
                  title="Debugging Assessment AI Score"
                />
              )}
            </div>
          </div>
        )
      )}
    </div>
  );
}
