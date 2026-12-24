import React, { useEffect, useRef, useState } from 'react';
import { Clock, ChevronLeft } from 'lucide-react';
import { GameShape } from './GameIcons.jsx';
import LevelAdvancePopup from './LevelAdvancePopup.jsx';
import GameModeBar from './GameModeBar.jsx';
import GameFinishCard from './GameFinishCard.jsx';
import { computeTier, fetchGameHint, saveGameRunToDb } from '../../lib/gameApi.js';

const SHAPES_4 = ['triangle', 'plus', 'square', 'circle'];
const SHAPES_5 = ['triangle', 'plus', 'square', 'circle', 'star'];

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function makeLatinSquare(size, shapes) {
  const base = [];
  for (let r = 0; r < size; r++) {
    const row = [];
    for (let c = 0; c < size; c++) row.push(shapes[(r + c) % size]);
    base.push(row);
  }
  const rp = shuffle([...Array(size).keys()]);
  const cp = shuffle([...Array(size).keys()]);
  return rp.map((r) => cp.map((c) => base[r][c]));
}

function generatePuzzle(num) {
  const size = num >= 6 ? 5 : 4;
  const shapes = size === 5 ? SHAPES_5 : SHAPES_4;
  const solution = makeLatinSquare(size, shapes);
  const targetR = Math.floor(Math.random() * size);
  const targetC = Math.floor(Math.random() * size);
  const answer = solution[targetR][targetC];
  const grid = solution.map((row) => [...row]);
  grid[targetR][targetC] = '?';

  const hideBudget = size === 5 ? 6 : num >= 4 ? 4 : 3;
  const candidates = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) if (r !== targetR && c !== targetC) candidates.push([r, c]);
  }
  shuffle(candidates).slice(0, hideBudget).forEach(([r, c]) => { grid[r][c] = null; });
  return { num, size, shapes, grid, target: [targetR, targetC], answer };
}

function formatTimer(sec) {
  return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
}

export default function DeductiveChallenge({ onBack, onCompleteScore, onViewLeaderboard }) {
  const [mode, setMode] = useState('1min');
  const totalSec = mode === '1min' ? 60 : 360;

  const [levelNum, setLevelNum] = useState(1);
  const [puzzle, setPuzzle] = useState(() => generatePuzzle(1));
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
      gameId: 'deductive',
      mode,
      levelsCleared: cleared,
      highestLevel: levelNum,
      score: acc,
      bestStreak,
      durationSec: totalSec,
    });
    setRankInfo(res);
    if (onCompleteScore) onCompleteScore(acc, { subType: `deductive-${mode}`, correctCount: cleared, totalCount: Math.max(1, attempted) });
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
    setPuzzle(generatePuzzle(1));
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

  const handleAnswer = (sym) => {
    if (feedback || finished) return;
    const ok = sym === puzzle.answer;
    setAttempted((a) => a + 1);
    if (ok) {
      setCleared((c) => c + 1);
      const ns = streak + 1;
      setStreak(ns);
      setBestStreak((b) => Math.max(b, ns));
    } else {
      setStreak(0);
      const rowItems = puzzle.grid[puzzle.target[0]].filter((x) => x && x !== '?').join(', ');
      const colItems = puzzle.grid.map((r) => r[puzzle.target[1]]).filter((x) => x && x !== '?').join(', ');
      setMistakes((prev) => [
        ...prev,
        {
          label: `Level ${levelNum}`,
          topic: `Deductive • ${puzzle.size}×${puzzle.size} Geo-Sudoku`,
          question: `Target cell at Row ${puzzle.target[0] + 1}, Column ${puzzle.target[1] + 1}.`,
          yourAnswer: sym,
          correctAnswer: puzzle.answer,
          explanation: `Row ${puzzle.target[0] + 1} already contains [${rowItems || 'none'}] and Column ${puzzle.target[1] + 1} already contains [${colItems || 'none'}]. Every row and column must hold all ${puzzle.size} shapes (${puzzle.shapes.join(', ')}) once, leaving "${puzzle.answer}" as the only valid shape.`,
        },
      ]);
    }
    setFeedback({ ok, picked: sym });
  };

  const advance = () => {
    setFeedback(null);
    setHintText('');
    const nextNum = levelNum + 1;
    setLevelNum(nextNum);
    setPuzzle(generatePuzzle(nextNum));
  };

  useEffect(() => {
    const onKey = (e) => {
      if (feedback || finished) return;
      const idx = Number(e.key) - 1;
      if (idx >= 0 && idx < puzzle.shapes.length) handleAnswer(puzzle.shapes[idx]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [puzzle, feedback, finished, streak, cleared, attempted]);

  const handleHint = async () => {
    setHintLoading(true);
    const tip = await fetchGameHint({ gameId: 'deductive', level: levelNum, tier: computeTier(cleared), context: `${puzzle.size}x${puzzle.size} Geo-Sudoku` });
    setHintText(tip);
    setHintLoading(false);
  };

  const tier = computeTier(cleared);
  const acc = attempted > 0 ? Math.round((cleared / attempted) * 100) : 0;

  return (
    <div className="animate-fade-in overflow-hidden rounded-3xl border border-[#1E3A8A]/40 bg-[#0B2E6B] text-white shadow-elevated">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 bg-[#07204D] px-5 py-3.5">
        <div className="flex items-center gap-3">
          <button type="button" onClick={onBack} className="inline-flex items-center gap-1 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold hover:bg-white/20">
            <ChevronLeft className="h-3.5 w-3.5" /> Games
          </button>
          <div>
            <div className="text-sm font-extrabold">Deductive Challenge (Endless Geo-Sudoku)</div>
            <div className="text-[11px] text-blue-200">Level {levelNum} • {puzzle.size}×{puzzle.size} Matrix</div>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs">
          {streak >= 2 && <span className="rounded-xl bg-amber-400/20 px-2.5 py-1.5 font-bold text-amber-200">🔥 {streak}</span>}
          <span className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-mono font-bold ${secondsLeft <= 15 ? 'bg-rose-500/40 animate-pulse' : 'bg-black/30'}`}>
            <Clock className="h-3.5 w-3.5 text-blue-300" /> {formatTimer(secondsLeft)}
          </span>
        </div>
      </div>

      <GameModeBar mode={mode} onModeChange={resetSession} tier={tier} levelsCleared={cleared} onAskHint={handleHint} hintText={hintText} hintLoading={hintLoading} dark />

      <div className="h-1 w-full bg-white/10">
        <div className={`h-full transition-all duration-1000 ${secondsLeft <= 15 ? 'bg-rose-400' : 'bg-emerald-400'}`} style={{ width: `${(secondsLeft / totalSec) * 100}%` }} />
      </div>

      <div className="flex flex-col items-center justify-center px-4 py-8 sm:px-8">
        {finished ? (
          <GameFinishCard gameTitle="Deductive Challenge" mode={mode} levelsCleared={cleared} tier={tier} score={acc} rankInfo={rankInfo} mistakes={mistakes} onPlayAgain={() => resetSession(mode)} onBack={onBack} onViewLeaderboard={onViewLeaderboard} />
        ) : (
          <div className="space-y-6 text-center">
            <div
              className="mx-auto grid w-fit gap-2 rounded-2xl border-4 border-white/25 bg-[#E2E8F0] p-3 shadow-2xl"
              style={{ gridTemplateColumns: `repeat(${puzzle.size}, minmax(0, 1fr))` }}
            >
              {puzzle.grid.flatMap((row, r) =>
                row.map((cell, c) => {
                  const isTarget = r === puzzle.target[0] && c === puzzle.target[1];
                  const inCross = r === puzzle.target[0] || c === puzzle.target[1];
                  return (
                    <div key={`${r}-${c}`} className={`flex h-14 w-14 items-center justify-center rounded-xl sm:h-16 sm:w-16 ${isTarget ? 'bg-amber-50 ring-4 ring-amber-400 animate-pulse' : inCross ? 'bg-blue-50/90' : 'bg-white shadow-sm'}`}>
                      {isTarget ? <span className="text-3xl font-black text-slate-700">?</span> : cell ? <GameShape type={cell} size={38} /> : null}
                    </div>
                  );
                })
              )}
            </div>

            <div className="flex flex-wrap justify-center gap-3">
              {puzzle.shapes.map((sym, i) => (
                <button
                  key={sym}
                  type="button"
                  disabled={Boolean(feedback)}
                  onClick={() => handleAnswer(sym)}
                  className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-white shadow-lg transition hover:-translate-y-0.5 hover:ring-4 hover:ring-mint-400/60"
                >
                  <GameShape type={sym} size={36} />
                  <span className="absolute -bottom-2 rounded-full bg-slate-900 px-1.5 font-mono text-[9px] font-bold text-white">{i + 1}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <LevelAdvancePopup
        open={Boolean(feedback) && !finished}
        status={feedback?.ok ? 'correct' : 'wrong'}
        title={feedback?.ok ? 'Correct!' : 'Missed!'}
        subtitle={`Cleared: ${cleared} • Tier: ${tier}`}
        currentStep={levelNum}
        totalSteps={Math.max(levelNum + 1, 5)}
        nextStepLabel={`Level ${levelNum + 1}`}
        durationMs={650}
        onAdvance={advance}
      />
    </div>
  );
}
