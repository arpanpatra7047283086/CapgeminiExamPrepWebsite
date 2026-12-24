import React, { useEffect, useRef, useState } from 'react';
import { Clock, ChevronLeft } from 'lucide-react';
import { GameShape } from './GameIcons.jsx';
import LevelAdvancePopup from './LevelAdvancePopup.jsx';
import GameModeBar from './GameModeBar.jsx';
import GameFinishCard from './GameFinishCard.jsx';
import { computeTier, fetchGameHint, saveGameRunToDb } from '../../lib/gameApi.js';

const T = 'triangle';
const C = 'purple-circle';
const S = 'green-square';
const P = 'red-plus';

const TASKS = [
  { ruleHint: 'Main diagonal has 3 IDENTICAL shapes.', examples: [[[T, C, S], [P, T, S], [C, P, T]], [[S, P, C], [T, S, P], [C, T, S]]], options: [[[P, T, C], [S, P, T], [C, S, P]], [[T, C, S], [P, S, T], [C, P, T]], [[C, S, P], [T, P, S], [P, T, C]], [[S, T, P], [C, T, S], [P, C, T]]], correctIdx: 0 },
  { ruleHint: 'All FOUR corners contain the exact same shape.', examples: [[[C, T, C], [P, S, P], [C, T, C]], [[P, S, P], [C, T, C], [P, S, P]]], options: [[[T, C, S], [P, T, C], [S, P, T]], [[S, P, S], [T, C, T], [S, P, S]], [[C, T, P], [S, P, C], [T, S, C]], [[P, T, P], [C, S, T], [T, C, P]]], correctIdx: 1 },
  { ruleHint: 'Every ROW has exactly TWO Red Pluses (✚).', examples: [[[P, P, T], [C, P, P], [P, S, P]], [[P, C, P], [P, P, S], [T, P, P]]], options: [[[P, T, P], [C, P, S], [P, P, T]], [[T, C, S], [P, P, P], [C, T, S]], [[S, P, P], [P, T, P], [P, P, C]], [[P, P, P], [P, C, T], [S, T, P]]], correctIdx: 2 },
  { ruleHint: 'Top row and bottom row are IDENTICAL.', examples: [[[T, C, S], [P, P, P], [T, C, S]], [[C, S, P], [T, T, C], [C, S, P]]], options: [[[P, T, C], [S, C, S], [C, T, P]], [[T, S, C], [P, P, T], [T, C, S]], [[S, P, T], [C, T, P], [T, P, S]], [[P, S, C], [T, C, T], [P, S, C]]], correctIdx: 3 },
  { ruleHint: 'Center row & center column have ALL 3 different shapes.', examples: [[[T, T, S], [T, C, S], [P, S, C]], [[C, P, T], [S, T, C], [T, S, S]]], options: [[[S, T, C], [P, S, P], [C, C, P]], [[T, P, S], [C, T, S], [P, S, T]], [[C, T, S], [T, T, P], [S, P, C]], [[P, C, T], [S, S, C], [T, P, S]]], correctIdx: 1 },
  { ruleHint: 'Exactly 3 Green Squares form an L-shape in the bottom-right.', examples: [[[T, C, P], [P, T, S], [C, S, S]], [[C, P, T], [T, C, S], [P, S, S]]], options: [[[T, P, C], [C, T, S], [T, S, S]], [[S, S, T], [S, C, P], [T, P, C]], [[T, C, S], [P, S, C], [S, T, P]], [[P, T, C], [S, S, S], [C, T, P]]], correctIdx: 0 },
  { ruleHint: 'Border has ONLY Purple Circles & Triangles; center is Red Plus.', examples: [[[C, T, C], [T, P, T], [C, T, C]], [[T, C, T], [C, P, C], [T, C, T]]], options: [[[C, C, T], [T, S, C], [C, T, T]], [[T, T, C], [C, P, S], [T, C, T]], [[C, T, T], [T, P, C], [C, C, T]], [[S, T, C], [T, P, C], [C, T, T]]], correctIdx: 2 },
];

function MiniGrid({ grid, highlight = false, label = null }) {
  return (
    <div className="flex flex-col items-center gap-1.5">
      {label && <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{label}</span>}
      <div className={`grid grid-cols-3 gap-1 rounded-xl border-2 bg-white p-1.5 shadow-sm ${highlight ? 'border-emerald-500' : 'border-slate-300'}`}>
        {grid.flat().map((shape, idx) => (
          <div key={idx} className="flex h-9 w-9 items-center justify-center rounded-md border border-slate-200 bg-slate-50 sm:h-10 sm:w-10">
            <GameShape type={shape} size={28} />
          </div>
        ))}
      </div>
    </div>
  );
}

function formatTimer(sec) {
  return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
}

export default function InductiveChallenge({ onBack, onCompleteScore, onViewLeaderboard }) {
  const [mode, setMode] = useState('1min');
  const totalSec = mode === '1min' ? 60 : 360;

  const [levelNum, setLevelNum] = useState(1);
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

  const task = TASKS[(levelNum - 1) % TASKS.length];

  const finishAndSave = async () => {
    if (savedRef.current) return;
    savedRef.current = true;
    const acc = attempted > 0 ? Math.round((cleared / attempted) * 100) : 0;
    const res = await saveGameRunToDb({
      gameId: 'inductive',
      mode,
      levelsCleared: cleared,
      highestLevel: levelNum,
      score: acc,
      bestStreak,
      durationSec: totalSec,
    });
    setRankInfo(res);
    if (onCompleteScore) onCompleteScore(acc, { subType: `inductive-${mode}`, correctCount: cleared, totalCount: Math.max(1, attempted) });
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

  const chooseOption = (optIdx) => {
    if (feedback || finished) return;
    const ok = optIdx === task.correctIdx;
    setAttempted((a) => a + 1);
    if (ok) {
      setCleared((c) => c + 1);
      const ns = streak + 1;
      setStreak(ns);
      setBestStreak((b) => Math.max(b, ns));
    } else {
      setStreak(0);
      setMistakes((prev) => [
        ...prev,
        {
          label: `Level ${levelNum}`,
          topic: 'Inductive • Rule Logic',
          question: 'Identify the candidate 3×3 grid obeying the same hidden rule as the 2 example grids.',
          yourAnswer: `Option ${String.fromCharCode(65 + optIdx)}`,
          correctAnswer: `Option ${String.fromCharCode(65 + task.correctIdx)}`,
          explanation: `Hidden Rule: ${task.ruleHint} Compare diagonals, corners, and shape counts across both examples to spot this quickly.`,
        },
      ]);
    }
    setFeedback({ chosen: optIdx, ok });
  };

  const advance = () => {
    setFeedback(null);
    setHintText('');
    setLevelNum((n) => n + 1);
  };

  const handleHint = async () => {
    setHintLoading(true);
    const tip = await fetchGameHint({ gameId: 'inductive', level: levelNum, tier: computeTier(cleared), context: '3x3 colored shape matrix rule' });
    setHintText(tip);
    setHintLoading(false);
  };

  const tier = computeTier(cleared);
  const acc = attempted > 0 ? Math.round((cleared / attempted) * 100) : 0;

  return (
    <div className="animate-fade-in overflow-hidden rounded-3xl border border-slate-300 bg-[#E5E7EB] text-slate-900 shadow-elevated">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-300 bg-white px-5 py-3.5">
        <div className="flex items-center gap-3">
          <button type="button" onClick={onBack} className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100">
            <ChevronLeft className="h-3.5 w-3.5" /> Games
          </button>
          <div>
            <div className="text-sm font-extrabold text-slate-900">Inductive Challenge (Endless Sprint)</div>
            <div className="text-[11px] text-slate-500">Level {levelNum} • Discover the Hidden Visual Rule</div>
          </div>
        </div>
        <span className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-mono text-xs font-bold text-white ${secondsLeft <= 15 ? 'bg-rose-600 animate-pulse' : 'bg-slate-900'}`}>
          <Clock className="h-3.5 w-3.5 text-emerald-300" /> {formatTimer(secondsLeft)}
        </span>
      </div>

      <GameModeBar mode={mode} onModeChange={resetSession} tier={tier} levelsCleared={cleared} onAskHint={handleHint} hintText={hintText} hintLoading={hintLoading} dark={false} />

      <div className="flex flex-col items-center p-6 sm:p-8">
        {finished ? (
          <GameFinishCard gameTitle="Inductive Challenge" mode={mode} levelsCleared={cleared} tier={tier} score={acc} rankInfo={rankInfo} mistakes={mistakes} onPlayAgain={() => resetSession(mode)} onBack={onBack} onViewLeaderboard={onViewLeaderboard} />
        ) : (
          <div className="w-full max-w-3xl space-y-6">
            <div className="rounded-3xl border border-slate-300 bg-white/95 p-5 text-center shadow-sm">
              <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">These 2 Grids Follow the Same Rule</div>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-6">
                {task.examples.map((ex, i) => <MiniGrid key={i} grid={ex} highlight label={`Example ${i + 1}`} />)}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {task.options.map((opt, optIdx) => (
                <button
                  key={optIdx}
                  type="button"
                  disabled={Boolean(feedback)}
                  onClick={() => chooseOption(optIdx)}
                  className="flex flex-col items-center gap-2 rounded-2xl border-2 border-slate-300 bg-white p-3 shadow-sm transition hover:-translate-y-0.5 hover:border-slate-900"
                >
                  <MiniGrid grid={opt} />
                  <span className="font-mono text-[11px] font-bold text-slate-600">Option {String.fromCharCode(65 + optIdx)}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <LevelAdvancePopup
        open={Boolean(feedback) && !finished}
        status={feedback?.ok ? 'correct' : 'wrong'}
        title={feedback?.ok ? 'Rule Matched!' : 'Rule Missed'}
        subtitle={task.ruleHint}
        currentStep={levelNum}
        totalSteps={Math.max(levelNum + 1, 5)}
        nextStepLabel={`Level ${levelNum + 1}`}
        durationMs={1250}
        onAdvance={advance}
      />
    </div>
  );
}
