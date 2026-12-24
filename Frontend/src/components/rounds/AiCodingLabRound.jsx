import React, { useEffect, useRef, useState } from 'react';
import {
  Sparkles,
  Play,
  Send,
  RefreshCw,
  Clock,
  CheckCircle2,
  XCircle,
  Code2,
  Bot,
  User,
  Wand2,
  CornerDownLeft,
} from 'lucide-react';
import { apiRequest } from '../../lib/roundRobinClient.js';
import CodeEditor from '../CodeEditor.jsx';
import RoutingMetaBadge from '../RoutingMetaBadge.jsx';
import ScoreCard from '../ScoreCard.jsx';
import DifficultySelector from '../DifficultySelector.jsx';
import LoadingBuffer from '../LoadingBuffer.jsx';
import LevelBanner from '../LevelBanner.jsx';

const QUICK_PROMPTS = [
  'Explain the optimal algorithm and edge cases step-by-step before coding.',
  'Implement a clean solution handling empty/single inputs with target Big-O complexity.',
  'Review my current code for hidden bugs, mutation risks, or time-limit edge cases.',
  'Generate 4 tricky boundary test cases I should dry-run.',
];

// Parses fenced code blocks inside assistant markdown replies so users can click "Insert to Editor"
function AssistantMessageBody({ text, onInsertCode }) {
  const parts = [];
  const regex = /```(\w+)?\n([\s\S]*?)```/g;
  let lastIndex = 0;
  let match;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ type: 'text', value: text.slice(lastIndex, match.index) });
    }
    parts.push({ type: 'code', lang: match[1] || 'code', value: match[2].trim() });
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < text.length) {
    parts.push({ type: 'text', value: text.slice(lastIndex) });
  }

  return (
    <div className="space-y-2 text-xs leading-relaxed">
      {parts.map((part, idx) => {
        if (part.type === 'text') {
          return (
            <div key={idx} className="whitespace-pre-wrap">
              {part.value.trim()}
            </div>
          );
        }
        return (
          <div key={idx} className="overflow-hidden rounded-lg border border-slate-700 bg-slate-950">
            <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900 px-2.5 py-1">
              <span className="font-mono text-[10px] uppercase text-sky-300">{part.lang}</span>
              <button
                type="button"
                onClick={() => onInsertCode(part.value)}
                className="inline-flex items-center gap-1 rounded bg-brand-600 px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-brand-500"
              >
                <Code2 className="h-3 w-3" />
                Insert to Editor
              </button>
            </div>
            <pre className="max-h-56 overflow-auto p-2.5 font-mono text-[11px] text-slate-100">
              {part.value}
            </pre>
          </div>
        );
      })}
    </div>
  );
}

export default function AiCodingLabRound({ levelsMap = {}, onScoreUpdate }) {
  const [problem, setProblem] = useState(null);
  const [language, setLanguage] = useState('javascript');
  const [code, setCode] = useState('');
  const [difficulty, setDifficulty] = useState('Easy');
  const [lastAttemptScore, setLastAttemptScore] = useState(null);
  const [seedIndex, setSeedIndex] = useState(0);
  const [loading, setLoading] = useState(false);

  const [geminiMeta, setGeminiMeta] = useState(null);
  const [lbInfo, setLbInfo] = useState(null);

  // Exam timer
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);

  // Test runner
  const [running, setRunning] = useState(false);
  const [testRun, setTestRun] = useState(null);

  // Right Pane AI Coding Assistant Chat (OnlineStudy4U / Capgemini Real Exam Lab!)
  const [chatHistory, setChatHistory] = useState([]);
  const [promptInput, setPromptInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [promptTips, setPromptTips] = useState([]);
  const [chatMeta, setChatMeta] = useState(null);
  const [chatLb, setChatLb] = useState(null);
  const chatEndRef = useRef(null);

  // Evaluation
  const [evaluating, setEvaluating] = useState(false);
  const [evaluation, setEvaluation] = useState(null);
  const [evalMeta, setEvalMeta] = useState(null);
  const [evalLb, setEvalLb] = useState(null);
  const [error, setError] = useState(null);

  const loadProblem = async (idx = seedIndex, diff = difficulty, lang = language) => {
    setLoading(true);
    setError(null);
    setTestRun(null);
    setEvaluation(null);
    setPromptTips([]);
    try {
      const res = await apiRequest('/api/questions/generate', {
        method: 'POST',
        body: { moduleId: 'ai-coding', difficulty: diff, language: lang, seedIndex: idx },
      });
      const q = res.question;
      setProblem(q);
      setCode(q?.starterCode?.[lang] || q?.starterCode?.javascript || '');
      setSecondsLeft((q?.estimatedMinutes || 25) * 60);
      setGeminiMeta(res.geminiMeta);
      setLbInfo(res._lb);
      setChatHistory([
        {
          role: 'assistant',
          content: `Welcome to the **Capgemini AI-Assisted Coding Lab**! I'm your integrated Gemini coding assistant.\n\n**Tip for a 90+ Prompt Score:** Tell me your target language, input constraints, edge cases (empty/single/duplicates), and desired time/space complexity. Ready when you are!`,
        },
      ]);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProblem(0, difficulty, language);
  }, []);

  useEffect(() => {
    if (!problem || evaluation) return;
    const t = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [problem, evaluation]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory, chatLoading]);

  const handleLanguageChange = (nextLang) => {
    setLanguage(nextLang);
    if (problem?.starterCode?.[nextLang]) {
      setCode(problem.starterCode[nextLang]);
    }
    setTestRun(null);
  };

  const handleSendPrompt = async (customText) => {
    const content = (customText ?? promptInput).trim();
    if (!content || chatLoading || !problem) return;

    const nextMessages = [...chatHistory, { role: 'user', content }];
    setChatHistory(nextMessages);
    setPromptInput('');
    setChatLoading(true);
    setError(null);

    try {
      const res = await apiRequest('/api/assistant/chat', {
        method: 'POST',
        body: {
          problem,
          language,
          currentCode: code,
          messages: nextMessages,
        },
      });
      setChatHistory((prev) => [...prev, { role: 'assistant', content: res.reply }]);
      setPromptTips(res.promptTips || []);
      setChatMeta(res.geminiMeta);
      setChatLb(res._lb);
    } catch (err) {
      setError(err.message);
    } finally {
      setChatLoading(false);
    }
  };

  const handleRunTests = async () => {
    if (!problem) return null;
    setRunning(true);
    setError(null);
    try {
      const res = await apiRequest('/api/code/run', {
        method: 'POST',
        body: {
          language,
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

  const handleSubmitAndScore = async () => {
    if (!problem) return;
    setEvaluating(true);
    setError(null);
    try {
      const latestRun = await handleRunTests();
      const res = await apiRequest('/api/evaluate', {
        method: 'POST',
        body: {
          moduleId: 'ai-coding',
          payload: {
            problemTitle: problem.title,
            problemStatement: problem.statement,
            language,
            code,
            chatHistory,
            idealPrompt: problem.idealPrompt,
            referenceSolution: problem.referenceSolution,
            testSummary: latestRun ? { passed: latestRun.passed, total: latestRun.total } : null,
          },
        },
      });
      setEvaluation(res.evaluation);
      setEvalMeta(res.geminiMeta);
      setEvalLb(res._lb);
      if (onScoreUpdate && typeof res.evaluation?.totalScore === 'number') {
        setLastAttemptScore(res.evaluation.totalScore);
        onScoreUpdate('ai-coding', res.evaluation.totalScore, difficulty);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setEvaluating(false);
    }
  };

  const formatTimer = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  const userPromptCount = chatHistory.filter((m) => m.role === 'user').length;

  return (
    <div className="animate-fade-in space-y-4">
      {/* Top Lab Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-card dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-gradient-to-r from-brand-600 to-emerald-500 px-2.5 py-0.5 text-[11px] font-bold uppercase text-white">
              Round 5 • Flagship Lab
            </span>
            <h2 className="text-base font-bold text-slate-900 dark:text-white sm:text-lg">
              AI-Assisted Coding Lab
            </h2>
          </div>
          <RoutingMetaBadge meta={chatMeta || geminiMeta} lb={chatLb || lbInfo} />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-xs font-bold ${secondsLeft < 180 ? 'border-rose-300 bg-rose-50 text-rose-600' : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'}`}>
            <Clock className="h-3.5 w-3.5" />
            {formatTimer(secondsLeft)}
          </div>
          <select
            value={language}
            onChange={(e) => handleLanguageChange(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="javascript">JavaScript (Native VM)</option>
            <option value="python">Python (AI Runner)</option>
            <option value="java">Java (AI Runner)</option>
            <option value="cpp">C++ (AI Runner)</option>
          </select>
          <DifficultySelector
            value={difficulty}
            roundId="ai-coding"
            levelsMap={levelsMap}
            disabled={loading}
            onChange={(d) => {
              setDifficulty(d);
              setLastAttemptScore(null);
              loadProblem(seedIndex + 1, d, language);
              setSeedIndex((s) => s + 1);
            }}
          />
          <button
            type="button"
            onClick={() => {
              const next = seedIndex + 1;
              setSeedIndex(next);
              loadProblem(next, difficulty, language);
            }}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            New Lab Problem
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
          {error}
        </div>
      )}

      <LevelBanner
        roundId="ai-coding"
        levelsMap={levelsMap}
        currentLevel={difficulty}
        lastAttemptScore={lastAttemptScore}
        onSelectLevel={(d) => {
          setDifficulty(d);
          setLastAttemptScore(null);
          loadProblem(seedIndex + 1, d, language);
          setSeedIndex((s) => s + 1);
        }}
      />

      {/* 3-Pane OnlineStudy4U-Style Coding Lab Workspace */}
      {loading ? (
        <LoadingBuffer
          title={`Launching ${difficulty === 'Easy' ? 'Low' : difficulty} Level AI-Assisted Coding Lab...`}
          subtitle="Setting up problem statement, starter code, automated test suite & Gemini pair-programmer."
          steps={[
            'Connecting to healthy Backend node...',
            'Generating problem & test cases with Gemini...',
            'Initializing 3-pane IDE & Prompt Coach...',
          ]}
        />
      ) : (
        problem && (
          <div className="grid gap-4 xl:grid-cols-12">
            {/* LEFT PANE: Problem Statement + Constraints + Test Results */}
            <div className="flex max-h-[760px] flex-col gap-3 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-card dark:border-slate-800 dark:bg-slate-900 xl:col-span-3">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-[10px] font-bold uppercase text-brand-700 dark:bg-brand-950/50 dark:text-brand-300">
                    {problem.difficulty}
                  </span>
                  <span className="font-mono text-[10px] text-slate-400">
                    fn: {problem.functionName}
                  </span>
                </div>
                <h3 className="mt-2 text-base font-extrabold leading-snug text-slate-900 dark:text-white">
                  {problem.title}
                </h3>
                <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {problem.statement}
                </p>
              </div>

              {problem.constraints?.length > 0 && (
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-950/60">
                  <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                    Constraints
                  </div>
                  <ul className="space-y-1 font-mono text-[11px] text-slate-700 dark:text-slate-300">
                    {problem.constraints.map((c, i) => (
                      <li key={i}>• {c}</li>
                    ))}
                  </ul>
                </div>
              )}

              {problem.examples?.length > 0 && (
                <div className="space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                    Examples
                  </div>
                  {problem.examples.map((ex, i) => (
                    <div key={i} className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 font-mono text-[11px] dark:border-slate-800 dark:bg-slate-950/50">
                      <div><strong className="text-slate-500">In:</strong> {ex.input}</div>
                      <div><strong className="text-slate-500">Out:</strong> <span className="text-emerald-700 dark:text-emerald-400">{ex.output}</span></div>
                      {ex.explanation && (
                        <div className="mt-1 font-sans text-[10px] text-slate-500">{ex.explanation}</div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Live Test Case Panel */}
              <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                    Test Suite ({problem.testCases?.length || 0})
                  </span>
                  {testRun && (
                    <span className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${testRun.passed === testRun.total ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>
                      {testRun.passed}/{testRun.total} Pass
                    </span>
                  )}
                </div>
                <div className="space-y-1.5">
                  {(testRun?.results || problem.testCases || []).map((tc, i) => (
                    <div
                      key={tc.id || i}
                      className={`rounded-lg border px-2.5 py-2 text-[11px] ${
                        tc.passed === true
                          ? 'border-emerald-200 bg-emerald-50/60 dark:border-emerald-900 dark:bg-emerald-950/30'
                          : tc.passed === false
                            ? 'border-rose-200 bg-rose-50/60 dark:border-rose-900 dark:bg-rose-950/30'
                            : 'border-slate-200 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-950/30'
                      }`}
                    >
                      <div className="flex items-center justify-between font-semibold">
                        <span>{tc.label || `Case ${i + 1}`}</span>
                        {tc.passed === true && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />}
                        {tc.passed === false && <XCircle className="h-3.5 w-3.5 text-rose-600" />}
                      </div>
                      {tc.passed === false && (
                        <div className="mt-1 font-mono text-[10px] text-rose-600 dark:text-rose-400">
                          {tc.error ? tc.error : `Got ${JSON.stringify(tc.actual)} (exp ${JSON.stringify(tc.expected)})`}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* CENTER PANE: Code Editor + Action Bar */}
            <div className="flex flex-col gap-3 xl:col-span-5">
              <CodeEditor
                value={code}
                onChange={setCode}
                language={language}
                onReset={() => setCode(problem?.starterCode?.[language] || '')}
                heightClass="h-[540px]"
              />

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-card dark:border-slate-800 dark:bg-slate-900">
                <div className="text-[11px] text-slate-500">
                  Prompts sent: <strong className="font-mono text-slate-800 dark:text-white">{userPromptCount}</strong>
                  {' • '}
                  {language === 'javascript' ? 'Real VM execution' : 'Gemini trace runner'}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleRunTests}
                    disabled={running}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    <Play className="h-3.5 w-3.5 text-emerald-600" />
                    {running ? 'Running...' : 'Run Tests'}
                  </button>
                  <button
                    type="button"
                    onClick={handleSubmitAndScore}
                    disabled={evaluating}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-brand-600 to-emerald-500 px-4 py-2 text-xs font-bold text-white shadow-sm hover:opacity-95 disabled:opacity-60"
                  >
                    {evaluating ? <Sparkles className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                    {evaluating ? 'Scoring Code + Prompts...' : 'Submit & AI Score'}
                  </button>
                </div>
              </div>
            </div>

            {/* RIGHT PANE: Integrated AI Coding Assistant (Prompt-Engineering Scored!) */}
            <div className="flex h-[680px] flex-col overflow-hidden rounded-2xl border border-brand-200 bg-white shadow-card dark:border-brand-900/60 dark:bg-slate-900 xl:col-span-4">
              <div className="flex items-center justify-between border-b border-slate-100 bg-gradient-to-r from-brand-50 to-emerald-50/50 px-4 py-3 dark:border-slate-800 dark:from-brand-950/50 dark:to-slate-900">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">
                    <Bot className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      Gemini AI Pair-Programmer
                    </div>
                    <div className="text-[10px] text-slate-500">
                      Every prompt is evaluated for clarity & rigor
                    </div>
                  </div>
                </div>
                <span className="rounded-full bg-white/80 px-2 py-0.5 font-mono text-[10px] font-semibold text-brand-700 dark:bg-slate-800 dark:text-brand-300">
                  gemini-3.5-flash-lite
                </span>
              </div>

              {/* Quick Prompt Starter Chips */}
              <div className="flex gap-1.5 overflow-x-auto border-b border-slate-100 px-3 py-2 dark:border-slate-800">
                {QUICK_PROMPTS.map((qp, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setPromptInput(qp)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[10px] font-medium text-slate-600 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  >
                    <Wand2 className="h-2.5 w-2.5" />
                    {qp.split(' ').slice(0, 3).join(' ')}...
                  </button>
                ))}
              </div>

              {/* Messages Feed */}
              <div className="flex-1 space-y-3 overflow-y-auto p-3.5">
                {chatHistory.map((m, idx) => (
                  <div
                    key={idx}
                    className={`flex gap-2.5 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}
                  >
                    <div
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                        m.role === 'user'
                          ? 'bg-slate-900 text-white dark:bg-brand-500'
                          : 'bg-brand-100 text-brand-700 dark:bg-brand-950 dark:text-brand-300'
                      }`}
                    >
                      {m.role === 'user' ? <User className="h-3.5 w-3.5" /> : <Sparkles className="h-3.5 w-3.5" />}
                    </div>
                    <div
                      className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 ${
                        m.role === 'user'
                          ? 'bg-brand-600 text-white'
                          : 'border border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-200'
                      }`}
                    >
                      <AssistantMessageBody
                        text={m.content}
                        onInsertCode={(snippet) => setCode(snippet)}
                      />
                    </div>
                  </div>
                ))}
                {chatLoading && (
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <Sparkles className="h-3.5 w-3.5 animate-spin text-brand-600" />
                    Thinking via LoadBalancer → Gemini...
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              {/* Live Prompt Coaching Tip Strip */}
              {promptTips.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 border-t border-amber-100 bg-amber-50/70 px-3 py-1.5 text-[10px] text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
                  <strong>Prompt Coach:</strong>
                  {promptTips.map((t, i) => (
                    <span key={i} className="rounded bg-white/80 px-1.5 py-0.5 font-medium dark:bg-slate-900/60">
                      + {t}
                    </span>
                  ))}
                </div>
              )}

              {/* Prompt Input Box */}
              <div className="border-t border-slate-200 p-3 dark:border-slate-800">
                <div className="flex items-end gap-2">
                  <textarea
                    rows={2}
                    value={promptInput}
                    onChange={(e) => setPromptInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSendPrompt();
                      }
                    }}
                    placeholder="Ask AI with constraints, edge cases & complexity target..."
                    className="flex-1 resize-none rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-950"
                  />
                  <button
                    type="button"
                    onClick={() => handleSendPrompt()}
                    disabled={chatLoading || !promptInput.trim()}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white transition hover:bg-brand-700 disabled:opacity-50"
                    title="Send prompt"
                  >
                    <CornerDownLeft className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )
      )}

      {/* Full Code + Prompt Engineering ScoreCard */}
      {evaluation && (
        <ScoreCard
          evaluation={evaluation}
          geminiMeta={evalMeta}
          lb={evalLb}
          title="AI-Assisted Coding Lab — Combined Code & Prompt Score"
        />
      )}
    </div>
  );
}
