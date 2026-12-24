import React, { useEffect, useRef, useState } from 'react';
import {
  Sparkles,
  RefreshCw,
  Mic,
  MicOff,
  Volume2,
  Send,
  CheckCircle2,
  XCircle,
  BookOpen,
} from 'lucide-react';
import { apiRequest } from '../../lib/roundRobinClient.js';
import RoutingMetaBadge from '../RoutingMetaBadge.jsx';
import ScoreCard from '../ScoreCard.jsx';
import DifficultySelector from '../DifficultySelector.jsx';
import LoadingBuffer from '../LoadingBuffer.jsx';
import LevelBanner from '../LevelBanner.jsx';

export default function EnglishRound({ levelsMap = {}, onScoreUpdate }) {
  const [question, setQuestion] = useState(null);
  const [geminiMeta, setGeminiMeta] = useState(null);
  const [lbInfo, setLbInfo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [difficulty, setDifficulty] = useState('Easy');
  const [lastAttemptScore, setLastAttemptScore] = useState(null);
  const [seedIndex, setSeedIndex] = useState(0);

  const [answers, setAnswers] = useState({});
  const [writtenAnswer, setWrittenAnswer] = useState('');
  const [spokenTranscript, setSpokenTranscript] = useState('');
  const [recording, setRecording] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [evaluation, setEvaluation] = useState(null);
  const [evalMeta, setEvalMeta] = useState(null);
  const [evalLb, setEvalLb] = useState(null);
  const [error, setError] = useState(null);

  const recognitionRef = useRef(null);

  const loadQuestion = async (idx = seedIndex, diff = difficulty) => {
    setLoading(true);
    setError(null);
    setEvaluation(null);
    setAnswers({});
    setWrittenAnswer('');
    setSpokenTranscript('');
    try {
      const res = await apiRequest('/api/questions/generate', {
        method: 'POST',
        body: { moduleId: 'english', difficulty: diff, seedIndex: idx },
      });
      setQuestion(res.question);
      setGeminiMeta(res.geminiMeta);
      setLbInfo(res._lb);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuestion(0, difficulty);
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const toggleVoice = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError('Speech Recognition is not supported in this browser; please type your spoken response below.');
      return;
    }
    if (recording && recognitionRef.current) {
      recognitionRef.current.stop();
      setRecording(false);
      return;
    }
    const rec = new SpeechRecognition();
    rec.lang = 'en-US';
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (event) => {
      let text = '';
      for (let i = 0; i < event.results.length; i++) {
        text += `${event.results[i][0].transcript} `;
      }
      setSpokenTranscript(text.trim());
    };
    rec.onerror = () => setRecording(false);
    rec.onend = () => setRecording(false);
    recognitionRef.current = rec;
    rec.start();
    setRecording(true);
  };

  const speakPrompt = (text) => {
    if (!window.speechSynthesis || !text) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 0.98;
    window.speechSynthesis.speak(utter);
  };

  const grammarItems = question?.grammarItems || [];
  const grammarCorrect = grammarItems.filter((g) => answers[g.id] === g.correctIndex).length;
  const wordCount = writtenAnswer.trim() ? writtenAnswer.trim().split(/\s+/).length : 0;

  const handleEvaluate = async () => {
    if (!question) return;
    setEvaluating(true);
    setError(null);
    try {
      const res = await apiRequest('/api/evaluate', {
        method: 'POST',
        body: {
          moduleId: 'english',
          payload: {
            scenario: question.scenario,
            speakingPrompt: question.speakingPrompt,
            writtenAnswer,
            spokenTranscript,
            grammarCorrect,
            grammarTotal: grammarItems.length,
            referenceAnswer: question.referenceAnswer,
          },
        },
      });
      setEvaluation(res.evaluation);
      setEvalMeta(res.geminiMeta);
      setEvalLb(res._lb);
      if (onScoreUpdate && typeof res.evaluation?.totalScore === 'number') {
        setLastAttemptScore(res.evaluation.totalScore);
        onScoreUpdate('english', res.evaluation.totalScore, difficulty);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setEvaluating(false);
    }
  };

  return (
    <div className="animate-fade-in space-y-5">
      {/* Header Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-card dark:border-slate-800 dark:bg-slate-900">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-sky-100 px-2 py-0.5 text-[11px] font-bold uppercase text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
              Round 1
            </span>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              English Communication Test
            </h2>
          </div>
          <div className="mt-1">
            <RoutingMetaBadge meta={geminiMeta} lb={lbInfo} />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <DifficultySelector
            value={difficulty}
            roundId="english"
            levelsMap={levelsMap}
            disabled={loading}
            onChange={(d) => {
              setDifficulty(d);
              setLastAttemptScore(null);
              loadQuestion(seedIndex + 1, d);
              setSeedIndex((s) => s + 1);
            }}
          />
          <button
            type="button"
            onClick={() => {
              const next = seedIndex + 1;
              setSeedIndex(next);
              loadQuestion(next, difficulty);
            }}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-brand-700 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            New AI Prompt
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
          {error}
        </div>
      )}

      <LevelBanner
        roundId="english"
        levelsMap={levelsMap}
        currentLevel={difficulty}
        lastAttemptScore={lastAttemptScore}
        onSelectLevel={(d) => {
          setDifficulty(d);
          setLastAttemptScore(null);
          loadQuestion(seedIndex + 1, d);
          setSeedIndex((s) => s + 1);
        }}
      />

      {loading ? (
        <LoadingBuffer
          title={`Generating ${difficulty === 'Easy' ? 'Low' : difficulty} Level English Set...`}
          subtitle="Crafting reading passage, grammar MCQs, business email scenario & speaking prompt."
          steps={[
            'Routing through Round-Robin LoadBalancer...',
            'Selecting healthy Gemini API key slot...',
            'Building Capgemini English Communication rubric...',
          ]}
        />
      ) : (
        question && (
          <div className="grid gap-5 xl:grid-cols-12">
            {/* Left: Reading + Grammar */}
            <div className="space-y-5 xl:col-span-6">
              {question.passage && (
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900">
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                      <BookOpen className="h-4 w-4 text-sky-600" />
                      Reading Passage
                    </h3>
                    <button
                      type="button"
                      onClick={() => speakPrompt(question.passage)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                    >
                      <Volume2 className="h-3.5 w-3.5" /> Listen
                    </button>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                    {question.passage}
                  </p>
                </div>
              )}

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Grammar & Comprehension ({grammarItems.length} MCQs)
                  </h3>
                  {evaluation && (
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                      {grammarCorrect}/{grammarItems.length} Correct
                    </span>
                  )}
                </div>

                <div className="space-y-4">
                  {grammarItems.map((item, idx) => {
                    const picked = answers[item.id];
                    const showCheck = Boolean(evaluation);
                    return (
                      <div key={item.id} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/40">
                        <p className="mb-2.5 text-xs font-semibold text-slate-800 dark:text-slate-100">
                          {idx + 1}. {item.question}
                        </p>
                        <div className="grid gap-1.5">
                          {item.options.map((opt, oi) => {
                            const selected = picked === oi;
                            const isCorrect = oi === item.correctIndex;
                            let cls = 'border-slate-200 bg-white text-slate-700 hover:border-brand-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200';
                            if (showCheck && isCorrect) {
                              cls = 'border-emerald-400 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-200';
                            } else if (showCheck && selected && !isCorrect) {
                              cls = 'border-rose-400 bg-rose-50 text-rose-800 dark:border-rose-700 dark:bg-rose-950/50 dark:text-rose-200';
                            } else if (selected) {
                              cls = 'border-brand-500 bg-brand-50 text-brand-800 ring-1 ring-brand-500/30 dark:bg-brand-950/40 dark:text-brand-200';
                            }
                            return (
                              <button
                                key={oi}
                                type="button"
                                onClick={() => setAnswers((prev) => ({ ...prev, [item.id]: oi }))}
                                className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition ${cls}`}
                              >
                                <span>{opt}</span>
                                {showCheck && isCorrect && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />}
                                {showCheck && selected && !isCorrect && <XCircle className="h-3.5 w-3.5 shrink-0 text-rose-600" />}
                              </button>
                            );
                          })}
                        </div>
                        {showCheck && item.explanation && (
                          <p className="mt-2 text-[11px] text-slate-600 dark:text-slate-400">
                            <strong>Tip:</strong> {item.explanation}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right: Writing + Voice Speaking */}
            <div className="space-y-5 xl:col-span-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900">
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {question.title || 'Written Communication Task'}
                  </h3>
                  <span className="font-mono text-xs text-slate-500">{wordCount} words</span>
                </div>
                <p className="mb-3 rounded-xl border border-sky-100 bg-sky-50/70 p-3 text-xs leading-relaxed text-sky-950 dark:border-sky-900/50 dark:bg-sky-950/30 dark:text-sky-100">
                  {question.scenario}
                </p>
                <textarea
                  value={writtenAnswer}
                  onChange={(e) => setWrittenAnswer(e.target.value)}
                  rows={6}
                  placeholder="Write your polished, professional response here (aim for 80–130 words)..."
                  className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-950"
                />
              </div>

              {/* Biblo-style Spoken Evaluation */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Spoken Communication (Voice / Text)
                  </h3>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => speakPrompt(question.speakingPrompt)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                    >
                      <Volume2 className="h-3.5 w-3.5" /> Hear Question
                    </button>
                    <button
                      type="button"
                      onClick={toggleVoice}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white transition ${
                        recording ? 'bg-rose-600 animate-pulse' : 'bg-slate-900 hover:bg-slate-800 dark:bg-brand-600'
                      }`}
                    >
                      {recording ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                      {recording ? 'Stop Recording' : 'Start Speaking'}
                    </button>
                  </div>
                </div>
                <p className="mb-2 text-xs text-slate-600 dark:text-slate-400">
                  {question.speakingPrompt}
                </p>
                <textarea
                  value={spokenTranscript}
                  onChange={(e) => setSpokenTranscript(e.target.value)}
                  rows={3}
                  placeholder="Click Start Speaking (browser mic) or type what you would say aloud..."
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3 text-xs outline-none focus:border-brand-500 focus:bg-white dark:border-slate-700 dark:bg-slate-950"
                />

                <div className="mt-4 flex justify-end">
                  <button
                    type="button"
                    onClick={handleEvaluate}
                    disabled={evaluating}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-sky-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:opacity-95 disabled:opacity-60"
                  >
                    {evaluating ? <Sparkles className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                    {evaluating ? 'AI Grading Response...' : 'Submit & AI Evaluate'}
                  </button>
                </div>
              </div>

              {evaluation && (
                <ScoreCard
                  evaluation={evaluation}
                  geminiMeta={evalMeta}
                  lb={evalLb}
                  title="English Communication AI Score"
                />
              )}
            </div>
          </div>
        )
      )}
    </div>
  );
}
