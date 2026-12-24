import React, { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, Undo2, Clock, ChevronLeft, Hand } from 'lucide-react';
import LevelAdvancePopup from './LevelAdvancePopup.jsx';
import GameModeBar from './GameModeBar.jsx';
import GameFinishCard from './GameFinishCard.jsx';
import { computeTier, fetchGameHint, saveGameRunToDb } from '../../lib/gameApi.js';

// Authentic Capgemini AON Motion Challenge — Direct Hand-Slide Drag & Drop
// Progressive Low -> Medium -> Hard -> Master levels (L1-L5 handcrafted BFS-verified, L6+ infinite solvable!).
const BASE_LEVELS = [
  {
    id: 1,
    name: 'Warm-up Slide',
    rows: 4,
    cols: 3,
    par: 2,
    hole: [1, 2],
    walls: [[0, 0], [0, 1], [0, 2], [3, 0], [3, 2]],
    pieces: [
      { id: 'ball', type: 'ball', r: 1, c: 0, h: 1, w: 1, color: '#9F2B48' },
      { id: 'p1', type: 'block', r: 1, c: 1, h: 2, w: 1, color: '#7E22CE' },
      { id: 'p2', type: 'block', r: 2, c: 2, h: 1, w: 1, color: '#38BDF8' },
    ],
  },
  {
    id: 2,
    name: 'Twin Gates',
    rows: 5,
    cols: 3,
    par: 3,
    hole: [1, 2],
    walls: [[0, 0], [0, 2], [2, 0], [2, 2], [4, 0], [4, 2]],
    pieces: [
      { id: 'ball', type: 'ball', r: 1, c: 0, h: 1, w: 1, color: '#9F2B48' },
      { id: 'p1', type: 'block', r: 1, c: 1, h: 2, w: 1, color: '#7E22CE' },
      { id: 'p2', type: 'block', r: 3, c: 0, h: 1, w: 1, color: '#38BDF8' },
      { id: 'p3', type: 'block', r: 3, c: 1, h: 1, w: 1, color: '#FACC15' },
      { id: 'p4', type: 'block', r: 3, c: 2, h: 1, w: 1, color: '#38BDF8' },
    ],
  },
  {
    id: 3,
    name: 'Vertical Shift',
    rows: 5,
    cols: 4,
    par: 4,
    hole: [1, 3],
    walls: [[0, 0], [0, 3], [4, 0], [4, 3], [2, 0]],
    pieces: [
      { id: 'ball', type: 'ball', r: 1, c: 0, h: 1, w: 1, color: '#9F2B48' },
      { id: 'p1', type: 'block', r: 0, c: 1, h: 2, w: 1, color: '#7E22CE' },
      { id: 'p2', type: 'block', r: 1, c: 2, h: 2, w: 1, color: '#0EA5E9' },
      { id: 'p3', type: 'block', r: 3, c: 1, h: 1, w: 2, color: '#FACC15' },
      { id: 'p4', type: 'block', r: 2, c: 3, h: 1, w: 1, color: '#1E3A8A' },
    ],
  },
  {
    id: 4,
    name: 'Crossroads',
    rows: 5,
    cols: 4,
    par: 5,
    hole: [2, 3],
    walls: [[0, 0], [0, 3], [1, 2], [3, 0], [4, 3]],
    pieces: [
      { id: 'ball', type: 'ball', r: 2, c: 0, h: 1, w: 1, color: '#9F2B48' },
      { id: 'p1', type: 'block', r: 1, c: 1, h: 2, w: 1, color: '#7E22CE' },
      { id: 'p2', type: 'block', r: 2, c: 2, h: 2, w: 1, color: '#38BDF8' },
      { id: 'p3', type: 'block', r: 3, c: 1, h: 1, w: 1, color: '#FACC15' },
      { id: 'p4', type: 'block', r: 4, c: 1, h: 1, w: 2, color: '#1E3A8A' },
      { id: 'p5', type: 'block', r: 0, c: 1, h: 1, w: 1, color: '#10B981' },
    ],
  },
  {
    id: 5,
    name: 'Master Chamber',
    rows: 5,
    cols: 4,
    par: 13,
    hole: [0, 3],
    walls: [[0, 0], [2, 2], [4, 0], [4, 3]],
    pieces: [
      { id: 'ball', type: 'ball', r: 3, c: 0, h: 1, w: 1, color: '#9F2B48' },
      { id: 'p1', type: 'block', r: 1, c: 0, h: 2, w: 1, color: '#7E22CE' },
      { id: 'p2', type: 'block', r: 1, c: 1, h: 1, w: 2, color: '#38BDF8' },
      { id: 'p3', type: 'block', r: 2, c: 1, h: 2, w: 1, color: '#F59E0B' },
      { id: 'p4', type: 'block', r: 0, c: 2, h: 1, w: 1, color: '#10B981' },
      { id: 'p5', type: 'block', r: 1, c: 3, h: 2, w: 1, color: '#1E3A8A' },
      { id: 'p6', type: 'block', r: 3, c: 2, h: 1, w: 1, color: '#06B6D4' },
    ],
  },
];

// Generate endless guaranteed-solvable levels (L6+) by mirroring/re-seeding from BASE_LEVELS!
function getLevel(num) {
  if (num <= BASE_LEVELS.length) return BASE_LEVELS[num - 1];
  const base = BASE_LEVELS[(num - 1) % BASE_LEVELS.length];
  const flipV = Math.floor((num - 1) / BASE_LEVELS.length) % 2 === 1;
  const flipH = (num % 2) === 0;
  return {
    ...base,
    id: num,
    name: `${computeTier(num - 1)} Stage ${num}`,
    hole: [flipV ? base.rows - 1 - base.hole[0] : base.hole[0], flipH ? base.cols - 1 - base.hole[1] : base.hole[1]],
    walls: base.walls.map(([r, c]) => [flipV ? base.rows - 1 - r : r, flipH ? base.cols - 1 - c : c]),
    pieces: base.pieces.map((p) => ({
      ...p,
      r: flipV ? base.rows - p.h - p.r : p.r,
      c: flipH ? base.cols - p.w - p.c : p.c,
    })),
  };
}

const CELL = 76;
const GAP = 7;
const STEP = CELL + GAP;
const PAD = 14;

function clonePieces(list) {
  return list.map((p) => ({ ...p }));
}

function buildOccupancy(level, pieces, ignoreId = null) {
  const blocked = new Set(level.walls.map(([r, c]) => `${r},${c}`));
  for (const p of pieces) {
    if (p.id === ignoreId) continue;
    for (let dr = 0; dr < p.h; dr++) {
      for (let dc = 0; dc < p.w; dc++) blocked.add(`${p.r + dr},${p.c + dc}`);
    }
  }
  return blocked;
}

function canPlaceAt(level, occ, piece, nr, nc) {
  if (nr < 0 || nc < 0 || nr + piece.h > level.rows || nc + piece.w > level.cols) return false;
  for (let rr = 0; rr < piece.h; rr++) {
    for (let cc = 0; cc < piece.w; cc++) {
      if (occ.has(`${nr + rr},${nc + cc}`)) return false;
    }
  }
  return true;
}

function getSlideBounds(level, pieces, piece) {
  const occ = buildOccupancy(level, pieces, piece.id);
  let up = 0;
  let down = 0;
  let left = 0;
  let right = 0;
  while (canPlaceAt(level, occ, piece, piece.r - up - 1, piece.c)) up += 1;
  while (canPlaceAt(level, occ, piece, piece.r + down + 1, piece.c)) down += 1;
  while (canPlaceAt(level, occ, piece, piece.r, piece.c - left - 1)) left += 1;
  while (canPlaceAt(level, occ, piece, piece.r, piece.c + right + 1)) right += 1;
  return { up, down, left, right };
}

function formatTimer(sec) {
  return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
}

export default function MotionChallenge({ onBack, onCompleteScore, onViewLeaderboard }) {
  const [mode, setMode] = useState('1min'); // '1min' | '6min'
  const totalSec = mode === '1min' ? 60 : 360;

  const [levelNum, setLevelNum] = useState(1);
  const level = useMemo(() => getLevel(levelNum), [levelNum]);
  const [pieces, setPieces] = useState(() => clonePieces(getLevel(1).pieces));
  const [history, setHistory] = useState([]);
  const [moves, setMoves] = useState(0);
  const [won, setWon] = useState(false);
  const [levelsCleared, setLevelsCleared] = useState(0);
  const [effScores, setEffScores] = useState([]);
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [finished, setFinished] = useState(false);
  const [rankInfo, setRankInfo] = useState(null);
  const [hintText, setHintText] = useState('');
  const [hintLoading, setHintLoading] = useState(false);
  const [mistakes, setMistakes] = useState([]);

  const [drag, setDrag] = useState(null);
  const dragRef = useRef(null);
  const savedRef = useRef(false);

  const finishAndSave = async (clearedCount, scoreArr) => {
    if (savedRef.current) return;
    savedRef.current = true;
    const avg = scoreArr.length ? Math.round(scoreArr.reduce((a, b) => a + b, 0) / scoreArr.length) : 0;
    const res = await saveGameRunToDb({
      gameId: 'motion',
      mode,
      levelsCleared: clearedCount,
      highestLevel: clearedCount + 1,
      score: avg,
      bestStreak: clearedCount,
      durationSec: totalSec,
    });
    setRankInfo(res);
    if (onCompleteScore) onCompleteScore(avg, { subType: `motion-${mode}`, correctCount: clearedCount, totalCount: Math.max(1, clearedCount) });
  };

  useEffect(() => {
    if (finished || won) return;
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
  }, [finished, won]);

  useEffect(() => {
    if (finished && !savedRef.current) {
      finishAndSave(levelsCleared, effScores);
    }
  }, [finished]);

  const loadLevel = (num) => {
    const lv = getLevel(num);
    setLevelNum(num);
    setPieces(clonePieces(lv.pieces));
    setHistory([]);
    setMoves(0);
    setWon(false);
    setDrag(null);
    setHintText('');
    dragRef.current = null;
  };

  const resetSession = (nextMode = mode) => {
    savedRef.current = false;
    setMode(nextMode);
    setFinished(false);
    setLevelsCleared(0);
    setEffScores([]);
    setRankInfo(null);
    setMistakes([]);
    setSecondsLeft(nextMode === '1min' ? 60 : 360);
    loadLevel(1);
  };

  const commitSlide = (pieceId, dr, dc) => {
    if (dr === 0 && dc === 0) return;
    const prevSnapshot = clonePieces(pieces);
    const next = pieces.map((p) => (p.id === pieceId ? { ...p, r: p.r + dr, c: p.c + dc } : p));
    const nextMoves = moves + 1;
    setHistory((h) => [...h, prevSnapshot]);
    setPieces(next);
    setMoves(nextMoves);

    const ball = next.find((p) => p.type === 'ball');
    if (ball && ball.r === level.hole[0] && ball.c === level.hole[1]) {
      const eff = Math.max(40, Math.min(100, Math.round((level.par / Math.max(level.par, nextMoves)) * 100)));
      const nextCleared = levelsCleared + 1;
      setLevelsCleared(nextCleared);
      setEffScores((prev) => [...prev, eff]);
      if (nextMoves > level.par) {
        setMistakes((prev) => [
          ...prev,
          {
            label: `Level ${levelNum}`,
            topic: 'Motion • Efficiency Tip',
            question: `${level.name} (${level.rows}×${level.cols} sliding puzzle) took extra slides.`,
            yourAnswer: `${nextMoves} moves`,
            correctAnswer: `${level.par} optimal moves`,
            explanation: `This chamber is solvable in ${level.par} straight-line slides. Moving blockers all the way to the wall in a single drag instead of step-by-step cuts move count significantly.`,
          },
        ]);
      }
      setWon(true);
    }
  };

  const handlePointerDown = (e, piece) => {
    if (won || finished) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const bounds = getSlideBounds(level, pieces, piece);
    const state = { id: piece.id, pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, dx: 0, dy: 0, axis: null, bounds };
    dragRef.current = state;
    setDrag(state);
  };

  const handlePointerMove = (e) => {
    const cur = dragRef.current;
    if (!cur || cur.pointerId !== e.pointerId) return;
    e.preventDefault();
    const rawDx = e.clientX - cur.startX;
    const rawDy = e.clientY - cur.startY;
    let axis = cur.axis;
    if (!axis && (Math.abs(rawDx) > 6 || Math.abs(rawDy) > 6)) {
      const canX = cur.bounds.left > 0 || cur.bounds.right > 0;
      const canY = cur.bounds.up > 0 || cur.bounds.down > 0;
      if (Math.abs(rawDx) >= Math.abs(rawDy) && canX) axis = 'x';
      else if (canY) axis = 'y';
      else if (canX) axis = 'x';
    }
    let dx = 0;
    let dy = 0;
    if (axis === 'x') dx = Math.max(-cur.bounds.left * STEP, Math.min(cur.bounds.right * STEP, rawDx));
    else if (axis === 'y') dy = Math.max(-cur.bounds.up * STEP, Math.min(cur.bounds.down * STEP, rawDy));
    const updated = { ...cur, axis, dx, dy };
    dragRef.current = updated;
    setDrag(updated);
  };

  const handlePointerUp = (e) => {
    const cur = dragRef.current;
    if (!cur || cur.pointerId !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    let dr = 0;
    let dc = 0;
    if (cur.axis === 'x' && Math.abs(cur.dx) > STEP * 0.25) {
      dc = Math.round(cur.dx / STEP) || (cur.dx > 0 ? 1 : -1);
      dc = Math.max(-cur.bounds.left, Math.min(cur.bounds.right, dc));
    } else if (cur.axis === 'y' && Math.abs(cur.dy) > STEP * 0.25) {
      dr = Math.round(cur.dy / STEP) || (cur.dy > 0 ? 1 : -1);
      dr = Math.max(-cur.bounds.up, Math.min(cur.bounds.down, dr));
    }
    dragRef.current = null;
    setDrag(null);
    if (dr !== 0 || dc !== 0) commitSlide(cur.id, dr, dc);
  };

  const handleUndo = () => {
    if (!history.length || won) return;
    setPieces(history[history.length - 1]);
    setHistory((h) => h.slice(0, -1));
    setMoves((m) => Math.max(0, m - 1));
  };

  const handleHint = async () => {
    setHintLoading(true);
    const tip = await fetchGameHint({
      gameId: 'motion',
      level: levelNum,
      tier: computeTier(levelsCleared),
      context: `Moves ${moves}, Optimal ${level.par}, Grid ${level.rows}x${level.cols}`,
    });
    setHintText(tip);
    setHintLoading(false);
  };

  const wallSet = useMemo(() => new Set(level.walls.map(([r, c]) => `${r},${c}`)), [level]);
  const boardW = level.cols * CELL + (level.cols - 1) * GAP;
  const boardH = level.rows * CELL + (level.rows - 1) * GAP;
  const tier = computeTier(levelsCleared);
  const avgScore = effScores.length ? Math.round(effScores.reduce((a, b) => a + b, 0) / effScores.length) : 0;

  return (
    <div className="animate-fade-in overflow-hidden rounded-3xl border border-[#2D3035] bg-[#1E1F23] text-white shadow-elevated">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#141518] px-5 py-3.5">
        <div className="flex items-center gap-3">
          <button type="button" onClick={onBack} className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-white/10">
            <ChevronLeft className="h-3.5 w-3.5" />
            Games
          </button>
          <div>
            <div className="text-sm font-extrabold tracking-tight">Motion Challenge (Endless Sprint)</div>
            <div className="text-[11px] text-slate-400">Level {levelNum} • {level.name}</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <div className="rounded-xl bg-white/5 px-3 py-1.5">
            <span className="text-slate-400">Moves:</span> <strong className="font-mono text-white">{moves}</strong>
            <span className="mx-1.5 text-slate-600">|</span>
            <span className="text-slate-400">Optimal:</span> <strong className="font-mono text-mint-400">{level.par}</strong>
          </div>
          <div className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 font-mono font-bold ${secondsLeft <= 15 ? 'bg-rose-500/25 text-rose-200 animate-pulse' : 'bg-white/10 text-white'}`}>
            <Clock className="h-3.5 w-3.5 text-mint-400" />
            {formatTimer(secondsLeft)}
          </div>
        </div>
      </div>

      <GameModeBar
        mode={mode}
        onModeChange={resetSession}
        tier={tier}
        levelsCleared={levelsCleared}
        onAskHint={handleHint}
        hintText={hintText}
        hintLoading={hintLoading}
        dark
      />

      <div className="h-1 w-full bg-white/5">
        <div className={`h-full transition-all duration-1000 ${secondsLeft <= 15 ? 'bg-rose-400' : 'bg-mint-400'}`} style={{ width: `${(secondsLeft / totalSec) * 100}%` }} />
      </div>

      <div className="flex flex-col items-center gap-6 p-6 sm:p-9">
        {finished ? (
          <GameFinishCard
            gameTitle="Motion Challenge"
            mode={mode}
            levelsCleared={levelsCleared}
            tier={tier}
            score={avgScore}
            rankInfo={rankInfo}
            mistakes={mistakes}
            onPlayAgain={() => resetSession(mode)}
            onBack={onBack}
            onViewLeaderboard={onViewLeaderboard}
          />
        ) : (
          <>
            <div className="inline-flex items-center gap-2 rounded-full border border-mint-400/25 bg-mint-400/10 px-4 py-1.5 text-xs font-semibold text-mint-300">
              <Hand className="h-3.5 w-3.5" />
              Hand-drag any block to guide the Red Ball into the Black Hole
            </div>

            <div className="w-full max-w-full overflow-x-auto pb-2">
              <div
                className="relative mx-auto select-none rounded-3xl border-4 border-[#3F3F46] bg-[#2B2C32] shadow-2xl touch-none"
                style={{ width: boardW + PAD * 2, height: boardH + PAD * 2, padding: PAD }}
              >
              <div
                className="grid"
                style={{ gridTemplateColumns: `repeat(${level.cols}, ${CELL}px)`, gridTemplateRows: `repeat(${level.rows}, ${CELL}px)`, gap: `${GAP}px` }}
              >
                {Array.from({ length: level.rows * level.cols }).map((_, idx) => {
                  const r = Math.floor(idx / level.cols);
                  const c = idx % level.cols;
                  const isWall = wallSet.has(`${r},${c}`);
                  const isHole = r === level.hole[0] && c === level.hole[1];
                  return (
                    <div key={idx} className={`relative flex items-center justify-center rounded-xl ${isWall ? 'bg-[#D4D4D8] shadow-inner' : 'bg-[#3A3B43]'}`}>
                      {isWall && (
                        <svg viewBox="0 0 40 40" className="h-full w-full p-2.5 text-[#9CA3AF]">
                          <path d="M8 8l24 24M32 8L8 32" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
                        </svg>
                      )}
                      {isHole && <div className="h-14 w-14 rounded-full border-4 border-zinc-600 bg-black shadow-[inset_0_4px_12px_rgba(0,0,0,0.9)]" />}
                    </div>
                  );
                })}
              </div>

              {pieces.map((p) => {
                const isDragging = drag?.id === p.id;
                const left = PAD + p.c * STEP + (isDragging ? drag.dx : 0);
                const top = PAD + p.r * STEP + (isDragging ? drag.dy : 0);
                const width = p.w * CELL + (p.w - 1) * GAP;
                const height = p.h * CELL + (p.h - 1) * GAP;
                return (
                  <div
                    key={p.id}
                    role="button"
                    tabIndex={0}
                    onPointerDown={(e) => handlePointerDown(e, p)}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerUp}
                    style={{
                      left, top, width, height,
                      transition: isDragging ? 'none' : 'left 160ms cubic-bezier(.22,.8,.36,1), top 160ms cubic-bezier(.22,.8,.36,1)',
                      touchAction: 'none',
                    }}
                    className={`absolute flex items-center justify-center ${p.type === 'ball' ? 'rounded-full z-20' : 'rounded-xl z-10'} ${isDragging ? 'cursor-grabbing scale-[1.04] ring-4 ring-white/80 shadow-2xl' : 'cursor-grab hover:brightness-110'}`}
                  >
                    {p.type === 'ball' ? (
                      <span className="flex h-[62px] w-[62px] items-center justify-center rounded-full shadow-xl" style={{ background: 'radial-gradient(circle at 34% 28%, #EB6B88, #881D36 72%)' }}>
                        <span className="h-4 w-4 -translate-x-2 -translate-y-2 rounded-full bg-white/40" />
                      </span>
                    ) : (
                      <span className="flex h-full w-full items-center justify-center rounded-xl border-2 border-white/25 shadow-md" style={{ backgroundColor: p.color }}>
                        <span className="grid grid-cols-2 gap-1 opacity-45">
                          <span className="h-1.5 w-1.5 rounded-full bg-white" />
                          <span className="h-1.5 w-1.5 rounded-full bg-white" />
                          <span className="h-1.5 w-1.5 rounded-full bg-white" />
                          <span className="h-1.5 w-1.5 rounded-full bg-white" />
                        </span>
                      </span>
                    )}
                  </div>
                );
              })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button type="button" onClick={handleUndo} disabled={history.length === 0} className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-bold hover:bg-white/10 disabled:opacity-35">
                <Undo2 className="h-3.5 w-3.5" /> Undo
              </button>
              <button type="button" onClick={() => loadLevel(levelNum)} className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-bold hover:bg-white/10">
                <RotateCcw className="h-3.5 w-3.5" /> Reset Level
              </button>
              <button type="button" onClick={() => setFinished(true)} className="rounded-xl border border-mint-400/30 bg-mint-400/10 px-4 py-2 text-xs font-bold text-mint-300 hover:bg-mint-400/20">
                Finish &amp; Save Rank
              </button>
            </div>
          </>
        )}
      </div>

      <LevelAdvancePopup
        open={won && !finished}
        status="correct"
        title={`Level ${levelNum} Cleared!`}
        subtitle={`Solved in ${moves} move${moves === 1 ? '' : 's'} (Optimal: ${level.par}) • Tier: ${tier}`}
        currentStep={levelNum}
        totalSteps={Math.max(levelNum + 1, 5)}
        nextStepLabel={`Level ${levelNum + 1} (${computeTier(levelsCleared)})`}
        durationMs={1150}
        onAdvance={() => loadLevel(levelNum + 1)}
      />
    </div>
  );
}
