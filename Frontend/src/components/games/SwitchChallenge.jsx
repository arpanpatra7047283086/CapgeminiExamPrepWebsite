import React, { useEffect, useRef, useState } from 'react';
import { Clock, ChevronLeft, ArrowDown } from 'lucide-react';
import LevelAdvancePopup from './LevelAdvancePopup.jsx';
import GameModeBar from './GameModeBar.jsx';
import GameFinishCard from './GameFinishCard.jsx';
import { computeTier, fetchGameHint, saveGameRunToDb } from '../../lib/gameApi.js';

const SYMBOLS_POOL = [
  { key: 'circle', char: '●' },
  { key: 'square', char: '■' },
  { key: 'triangle', char: '▲' },
  { key: 'plus', char: '✚' },
  { key: 'cross', char: '×' },
  { key: 'pct', char: '%' },
];

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function applyPerm(input, perm) {
  return perm.map((p) => input[p - 1]);
}

function generateQuestion(qNum) {
  const isSix = qNum >= 8;
  const isDouble = qNum >= 4 && qNum <= 7;
  const len = isSix ? 6 : 4;
  const input = shuffle(SYMBOLS_POOL.slice(0, len));
  const identity = Array.from({ length: len }, (_, i) => i + 1);
  let answerPerm = shuffle(identity);
  if (answerPerm.every((v, i) => v === i + 1)) [answerPerm[0], answerPerm[1]] = [answerPerm[1], answerPerm[0]];

  let knownTopPerm = null;
  let output = null;
  if (isDouble) {
    knownTopPerm = shuffle(identity);
    output = applyPerm(applyPerm(input, knownTopPerm), answerPerm);
  } else {
    output = applyPerm(input, answerPerm);
  }

  const answerStr = answerPerm.join('');
  const distractors = new Set([answerStr]);
  while (distractors.size < 4) distractors.add(shuffle(identity).join(''));
  return { qNum, isDouble, isSix, input, knownTopPerm, output, answerStr, options: shuffle([...distractors]) };
}

function formatTimer(sec) {
  return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
}

export default function SwitchChallenge({ onBack, onCompleteScore, onViewLeaderboard }) {
  const [mode, setMode] = useState('1min');
  const totalSec = mode === '1min' ? 60 : 360;

  const [levelNum, setLevelNum] = useState(1);
  const [question, setQuestion] = useState(() => generateQuestion(1));
  const [cleared, setCleared] = useState(0);
  const [attempted, setAttempted] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [feedback, setFeedback] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [finished, setFinished] = useState(false);
  const [rankInfo, setRankInfo] = useState(null);
  const [hintText, setHintText] = useState('');
  const [hintLoading, setHintLoading] = useState(false);
  const [mistakes, setMistakes] = useState([]);
  const savedRef = useRef(false);

  const finishAndSave = async () => {
    if (savedRef.current) return;
    savedRef.current = true;
    const acc = attempted > 0 ? Math.round((cleared / attempted) * 100) : 0;
    const res = await saveGameRunToDb({
      gameId: 'switch',
      mode,
      levelsCleared: cleared,
      highestLevel: levelNum,
      score: acc,
      bestStreak,
      durationSec: totalSec,
    });
    setRankInfo(res);
    if (onCompleteScore) onCompleteScore(acc, { subType: `switch-${mode}`, correctCount: cleared, totalCount: Math.max(1, attempted) });
  };

  useEffect(() => {
    if (finished || feedback) return;
    const t = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          setFinished(true);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [finished, feedback]);

  useEffect(() => {
    if (finished && !savedRef.current) finishAndSave();
  }, [finished]);

  const resetSession = (nextMode = mode) => {
    savedRef.current = false;
    setMode(nextMode);
    setLevelNum(1);
    setQuestion(generateQuestion(1));
    setCleared(0);
    setAttempted(0);
    setStreak(0);
    setBestStreak(0);
    setFeedback(null);
    setFinished(false);
    setRankInfo(null);
    setHintText('');
    setMistakes([]);
    setSecondsLeft(nextMode === '1min' ? 60 : 360);
  };

  const handleChoose = (opt) => {
    if (feedback || finished) return;
    const ok = opt === question.answerStr;
    setAttempted((a) => a + 1);
    if (ok) {
      setCleared((c) => c + 1);
      const ns = streak + 1;
      setStreak(ns);
      setBestStreak((b) => Math.max(b, ns));
    } else {
      setStreak(0);
      const inputStr = question.input.map((s, i) => `${i + 1}:${s.char}`).join('  ');
      const outputStr = question.output.map((s) => s.char).join('  ');
      setMistakes((prev) => [
        ...prev,
        {
          label: `Level ${levelNum}`,
          topic: question.isDouble ? 'Switch • Double Layer' : question.isSix ? 'Switch • 6-Symbol' : 'Switch • Operator Code',
          question: `Input: [${inputStr}] → Output: [${outputStr}]`,
          yourAnswer: opt,
          correctAnswer: question.answerStr,
          explanation: `Each digit in "${question.answerStr}" tells which input position moves to that output slot${question.isDouble ? ` after applying Layer 1 code "${question.knownTopPerm?.join('')}"` : ''}.`,
        },
      ]);
    }
    setFeedback({ chosen: opt, ok });
  };

  const advance = () => {
    setFeedback(null);
    setHintText('');
    const nextNum = levelNum + 1;
    setLevelNum(nextNum);
    setQuestion(generateQuestion(nextNum));
  };

  const handleHint = async () => {
    setHintLoading(true);
    const tip = await fetchGameHint({ gameId: 'switch', level: levelNum, tier: computeTier(cleared), context: question.isDouble ? 'double layer switch' : 'single switch' });
    setHintText(tip);
    setHintLoading(false);
  };

  const tier = computeTier(cleared);
  const acc = attempted > 0 ? Math.round((cleared / attempted) * 100) : 0;

  return (
    <div className="animate-fade-in overflow-hidden rounded-3xl border border-sky-700/40 bg-gradient-to-b from-[#0369A1] to-[#0284C7] text-white shadow-elevated">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 bg-[#0C4A6E] px-5 py-3.5">
        <div className="flex items-center gap-3">
          <button type="button" onClick={onBack} className="inline-flex items-center gap-1 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold hover:bg-white/20">
            <ChevronLeft className="h-3.5 w-3.5" /> Games
          </button>
          <div>
            <div className="text-sm font-extrabold">Switch Challenge (Endless Sprint)</div>
            <div className="text-[11px] text-sky-200">Level {levelNum} {question.isDouble ? '• Double Switch' : question.isSix ? '• 6-Symbol' : '• Single Switch'}</div>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs">
          {streak >= 2 && <span className="rounded-xl bg-emerald-400/20 px-2.5 py-1.5 font-bold text-emerald-200">🔥 {streak}</span>}
          <span className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-mono font-bold ${secondsLeft <= 15 ? 'bg-rose-500/40 text-white animate-pulse' : 'bg-black/25'}`}>
            <Clock className="h-3.5 w-3.5 text-sky-200" /> {formatTimer(secondsLeft)}
          </span>
        </div>
      </div>

      <GameModeBar mode={mode} onModeChange={resetSession} tier={tier} levelsCleared={cleared} onAskHint={handleHint} hintText={hintText} hintLoading={hintLoading} dark />

      <div className="h-1 w-full bg-white/15">
        <div className={`h-full transition-all duration-1000 ${secondsLeft <= 15 ? 'bg-rose-300' : 'bg-emerald-300'}`} style={{ width: `${(secondsLeft / totalSec) * 100}%` }} />
      </div>

      <div className="flex flex-col items-center px-4 py-8 sm:px-8">
        {finished ? (
          <GameFinishCard gameTitle="Switch Challenge" mode={mode} levelsCleared={cleared} tier={tier} score={acc} rankInfo={rankInfo} mistakes={mistakes} onPlayAgain={() => resetSession(mode)} onBack={onBack} onViewLeaderboard={onViewLeaderboard} />
        ) : (
          <div className="w-full max-w-2xl space-y-5 text-center">
            <div className="flex justify-center gap-2.5 sm:gap-3.5">
              {question.input.map((sym, idx) => (
                <div key={`in-${idx}`} className="flex flex-col items-center gap-1">
                  <span className="font-mono text-[11px] font-bold text-sky-200">{idx + 1}</span>
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-2xl font-black text-emerald-600 shadow-lg sm:h-16 sm:w-16 sm:text-3xl">
                    {sym.char}
                  </div>
                </div>
              ))}
            </div>

            {question.isDouble && question.knownTopPerm && (
              <div className="flex flex-col items-center gap-1">
                <ArrowDown className="h-5 w-5 text-emerald-300" />
                <div className="rounded-full bg-white px-6 py-1.5 font-mono text-sm font-extrabold tracking-[0.28em] text-slate-900 shadow-md">
                  {question.knownTopPerm.join('')}
                </div>
                <span className="text-[10px] font-bold uppercase text-sky-200">Layer 1 Known → Hidden Intermediate</span>
              </div>
            )}

            <div className="flex flex-col items-center gap-3 py-1">
              <div className="grid w-full max-w-lg grid-cols-2 gap-3 sm:grid-cols-4">
                {question.options.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    disabled={Boolean(feedback)}
                    onClick={() => handleChoose(opt)}
                    className="rounded-2xl border-2 border-red-500 bg-white px-4 py-3 font-mono text-lg font-extrabold tracking-[0.2em] text-red-700 shadow-md transition hover:-translate-y-0.5 hover:bg-red-50"
                  >
                    {opt}
                  </button>
                ))}
              </div>
              <ArrowDown className="h-5 w-5 text-emerald-300" />
            </div>

            <div className="flex justify-center gap-2.5 sm:gap-3.5">
              {question.output.map((sym, idx) => (
                <div key={`out-${idx}`} className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-2xl font-black text-emerald-600 shadow-lg sm:h-16 sm:w-16 sm:text-3xl">
                  {sym.char}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <LevelAdvancePopup
        open={Boolean(feedback) && !finished}
        status={feedback?.ok ? 'correct' : 'wrong'}
        title={feedback?.ok ? `Correct! (${question.answerStr})` : `Code Was ${question.answerStr}`}
        subtitle={`Cleared: ${cleared} • Tier: ${tier}`}
        currentStep={levelNum}
        totalSteps={Math.max(levelNum + 1, 5)}
        nextStepLabel={`Level ${levelNum + 1}`}
        durationMs={750}
        onAdvance={advance}
      />
    </div>
  );
}
