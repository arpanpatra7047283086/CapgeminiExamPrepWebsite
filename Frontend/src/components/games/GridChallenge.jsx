import React, { useEffect, useRef, useState } from 'react';
import { Clock, ChevronLeft, CheckCircle2, XCircle } from 'lucide-react';
import LevelAdvancePopup from './LevelAdvancePopup.jsx';
import GameModeBar from './GameModeBar.jsx';
import GameFinishCard from './GameFinishCard.jsx';
import { computeTier, fetchGameHint, saveGameRunToDb } from '../../lib/gameApi.js';

const BASE_PATTERNS = [
  [[[0, 2], [1, 0]], [[1, 0], [2, 2]]],
  [[[0, 0], [2, 0]], [[2, 0], [2, 2]]],
  [[[0, 1], [1, 0]], [[1, 0], [2, 1]], [[2, 1], [1, 2]]],
  [[[0, 0], [1, 1]], [[1, 1], [0, 2]], [[1, 1], [2, 1]]],
  [[[0, 2], [1, 1]], [[1, 1], [2, 0]], [[0, 0], [1, 0]]],
  [[[0, 0], [2, 2]], [[2, 0], [1, 1]]],
];

function rotate90(segs) {
  return segs.map(([[r1, c1], [r2, c2]]) => [[c1, 2 - r1], [c2, 2 - r2]]);
}
function mirrorH(segs) {
  return segs.map(([[r1, c1], [r2, c2]]) => [[r1, 2 - c1], [r2, 2 - c2]]);
}
function makeDistractor() {
  const base = BASE_PATTERNS[Math.floor(Math.random() * BASE_PATTERNS.length)];
  const same = Math.random() >= 0.45;
  return { left: base, right: same ? rotate90(base) : mirrorH(rotate90(base)), isMatch: same };
}
function pickUniqueDots(count) {
  const pool = [...Array(25).keys()];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}
function dotCountForLevel(lv) {
  if (lv <= 2) return 2;
  if (lv <= 4) return 3;
  if (lv <= 7) return 4;
  return 5;
}
function formatTimer(sec) {
  return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
}
function DotGridSvg({ segments, size = 104 }) {
  const pad = 18;
  const step = (size - pad * 2) / 2;
  const pt = (r, c) => [pad + c * step, pad + r * step];
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="rounded-2xl border-2 border-sky-200 bg-white shadow-sm">
      {segments.map(([[r1, c1], [r2, c2]], i) => {
        const [x1, y1] = pt(r1, c1);
        const [x2, y2] = pt(r2, c2);
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#0F172A" strokeWidth="4" strokeLinecap="round" />;
      })}
      {[0, 1, 2].map((r) => [0, 1, 2].map((c) => {
        const [x, y] = pt(r, c);
        return <circle key={`${r}-${c}`} cx={x} cy={y} r="4" fill="#334155" />;
      }))}
    </svg>
  );
}

export default function GridChallenge({ onBack, onCompleteScore, onViewLeaderboard }) {
  const [mode, setMode] = useState('1min');
  const totalSec = mode === '1min' ? 60 : 360;

  const [levelNum, setLevelNum] = useState(1);
  const [phase, setPhase] = useState('intro');
  const [sequence, setSequence] = useState([]);
  const [stepIdx, setStepIdx] = useState(0);
  const [distractor, setDistractor] = useState(() => makeDistractor());
  const [recallOrder, setRecallOrder] = useState([]);
  const [distCorrect, setDistCorrect] = useState(0);
  const [distTotal, setDistTotal] = useState(0);
  const [cleared, setCleared] = useState(0);
  const [roundScores, setRoundScores] = useState([]);
  const [latestPct, setLatestPct] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [distFeedback, setDistFeedback] = useState(null);
  const [rankInfo, setRankInfo] = useState(null);
  const [hintText, setHintText] = useState('');
  const [hintLoading, setHintLoading] = useState(false);
  const [mistakes, setMistakes] = useState([]);
  const savedRef = useRef(false);

  const finishAndSave = async () => {
    if (savedRef.current) return;
    savedRef.current = true;
    const memAvg = roundScores.length ? Math.round(roundScores.reduce((a, b) => a + b, 0) / roundScores.length) : 0;
    const distPct = distTotal > 0 ? Math.round((distCorrect / distTotal) * 100) : memAvg;
    const composite = Math.round(memAvg * 0.7 + distPct * 0.3);
    const res = await saveGameRunToDb({
      gameId: 'grid',
      mode,
      levelsCleared: cleared,
      highestLevel: levelNum,
      score: composite,
      bestStreak: cleared,
      durationSec: totalSec,
    });
    setRankInfo(res);
    if (onCompleteScore) onCompleteScore(composite, { subType: `grid-${mode}`, correctCount: cleared, totalCount: Math.max(1, roundScores.length) });
  };

  useEffect(() => {
    if (phase === 'finished' || phase === 'intro' || phase === 'round-result') return;
    const t = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          setPhase('finished');
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [phase]);

  useEffect(() => {
    if (phase === 'finished' && !savedRef.current) finishAndSave();
  }, [phase]);

  const startRound = (num = levelNum) => {
    const seq = pickUniqueDots(dotCountForLevel(num));
    setLevelNum(num);
    setSequence(seq);
    setStepIdx(0);
    setRecallOrder([]);
    setDistFeedback(null);
    setHintText('');
    setPhase('show-dot');
    setTimeout(() => {
      setDistractor(makeDistractor());
      setPhase('distractor');
    }, num <= 3 ? 950 : 800);
  };

  const resetSession = (nextMode = mode) => {
    savedRef.current = false;
    setMode(nextMode);
    setLevelNum(1);
    setCleared(0);
    setRoundScores([]);
    setDistCorrect(0);
    setDistTotal(0);
    setRankInfo(null);
    setHintText('');
    setMistakes([]);
    setSecondsLeft(nextMode === '1min' ? 60 : 360);
    setPhase('intro');
  };

  const handleDistractorAnswer = (answerYes) => {
    if (distFeedback !== null) return;
    const ok = answerYes === distractor.isMatch;
    setDistCorrect((c) => c + (ok ? 1 : 0));
    setDistTotal((t) => t + 1);
    setDistFeedback(ok);

    setTimeout(() => {
      setDistFeedback(null);
      const nextStep = stepIdx + 1;
      if (nextStep < sequence.length) {
        setStepIdx(nextStep);
        setPhase('show-dot');
        setTimeout(() => {
          setDistractor(makeDistractor());
          setPhase('distractor');
        }, levelNum <= 3 ? 950 : 800);
      } else {
        setPhase('recall');
      }
    }, 350);
  };

  const handleRecallClick = (cellIdx) => {
    if (phase !== 'recall' || recallOrder.includes(cellIdx)) return;
    const next = [...recallOrder, cellIdx];
    setRecallOrder(next);
    if (next.length === sequence.length) {
      let hits = 0;
      for (let i = 0; i < sequence.length; i++) if (next[i] === sequence[i]) hits += 1;
      const pct = Math.round((hits / sequence.length) * 100);
      setLatestPct(pct);
      setRoundScores((prev) => [...prev, pct]);
      if (hits === sequence.length) {
        setCleared((c) => c + 1);
      } else {
        const fmt = (arr) => arr.map((i) => `(R${Math.floor(i / 5) + 1}C${(i % 5) + 1})`).join(' → ');
        setMistakes((prev) => [
          ...prev,
          {
            label: `Level ${levelNum}`,
            topic: 'Grid • Working Memory Sequence',
            question: `Recall all ${sequence.length} orange dot positions in exact order.`,
            yourAnswer: fmt(next),
            correctAnswer: fmt(sequence),
            explanation: `You matched ${hits}/${sequence.length} positions in exact order. Try verbalizing row-column coordinates quietly during the symmetry distractor check to protect working memory.`,
          },
        ]);
      }
      setPhase('round-result');
    }
  };

  const handleHint = async () => {
    setHintLoading(true);
    const tip = await fetchGameHint({ gameId: 'grid', level: levelNum, tier: computeTier(cleared), context: `${dotCountForLevel(levelNum)} dots dual-task` });
    setHintText(tip);
    setHintLoading(false);
  };

  const tier = computeTier(cleared);
  const memAvg = roundScores.length ? Math.round(roundScores.reduce((a, b) => a + b, 0) / roundScores.length) : 0;

  return (
    <div className="animate-fade-in overflow-hidden rounded-3xl border border-sky-200 bg-[#E0F2FE] text-slate-900 shadow-elevated">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sky-200 bg-white/90 px-5 py-3.5">
        <div className="flex items-center gap-3">
          <button type="button" onClick={onBack} className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100">
            <ChevronLeft className="h-3.5 w-3.5" /> Games
          </button>
          <div>
            <div className="text-sm font-extrabold text-slate-900">Grid Challenge (Endless Dual-Task)</div>
            <div className="text-[11px] text-slate-500">Level {levelNum} • {dotCountForLevel(levelNum)} Dots</div>
          </div>
        </div>
        <span className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-mono text-xs font-bold text-white ${secondsLeft <= 15 && phase !== 'intro' ? 'bg-rose-600 animate-pulse' : 'bg-slate-900'}`}>
          <Clock className="h-3.5 w-3.5 text-sky-300" /> {formatTimer(secondsLeft)}
        </span>
      </div>

      <GameModeBar mode={mode} onModeChange={resetSession} tier={tier} levelsCleared={cleared} onAskHint={handleHint} hintText={hintText} hintLoading={hintLoading} dark={false} />

      <div className="flex min-h-[420px] flex-col items-center justify-center p-6 sm:p-10">
        {phase === 'intro' && (
          <div className="max-w-md space-y-4 rounded-3xl bg-white p-7 text-center shadow-xl">
            <div className="inline-flex rounded-full bg-sky-100 px-3 py-1 text-[11px] font-bold uppercase text-sky-700">
              {mode === '1min' ? '1-Min Speed Sprint' : '6-Min Exam Mode'}
            </div>
            <h3 className="text-2xl font-extrabold text-slate-900">Grid Challenge Ready?</h3>
            <p className="text-xs leading-relaxed text-slate-600">
              Memorize the <strong>orange dot</strong> → answer the <strong>Correct?</strong> rotation check → recall every dot in <strong>exact order</strong>. Clears climb Low → Medium → Hard → Master!
            </p>
            <button type="button" onClick={() => startRound(1)} className="w-full rounded-xl bg-sky-600 py-3 text-sm font-bold text-white hover:bg-sky-700">
              Start Level 1 →
            </button>
          </div>
        )}

        {phase === 'show-dot' && (
          <div className="space-y-4 text-center">
            <div className="inline-flex rounded-full bg-amber-100 px-4 py-1 text-xs font-extrabold text-amber-800">
              Memorize Dot #{stepIdx + 1} of {sequence.length}
            </div>
            <div className="mx-auto grid grid-cols-5 gap-3 rounded-3xl border border-sky-200 bg-white p-6 shadow-xl">
              {Array.from({ length: 25 }).map((_, idx) => {
                const active = idx === sequence[stepIdx];
                return (
                  <div key={idx} className={`flex h-11 w-11 items-center justify-center rounded-full sm:h-12 sm:w-12 ${active ? 'scale-110 bg-orange-500 ring-4 ring-orange-200 shadow-lg' : 'bg-slate-200'}`}>
                    {!active && <span className="h-2.5 w-2.5 rounded-full bg-slate-400/60" />}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {phase === 'distractor' && (
          <div className="space-y-5 rounded-3xl bg-white p-7 text-center shadow-xl">
            <div className="text-sm font-extrabold text-slate-900">Correct? <span className="font-normal text-slate-500">(90° rotation?)</span></div>
            <div className="flex items-center justify-center gap-5">
              <DotGridSvg segments={distractor.left} />
              <span className="text-xl font-black text-slate-400">≈</span>
              <DotGridSvg segments={distractor.right} />
            </div>
            {distFeedback !== null ? (
              <div className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold ${distFeedback ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                {distFeedback ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                {distFeedback ? 'Correct!' : 'Oops!'}
              </div>
            ) : (
              <div className="flex justify-center gap-4">
                <button type="button" onClick={() => handleDistractorAnswer(true)} className="rounded-xl bg-emerald-600 px-8 py-2.5 text-sm font-bold text-white hover:bg-emerald-700">Yes</button>
                <button type="button" onClick={() => handleDistractorAnswer(false)} className="rounded-xl bg-rose-600 px-8 py-2.5 text-sm font-bold text-white hover:bg-rose-700">No</button>
              </div>
            )}
          </div>
        )}

        {phase === 'recall' && (
          <div className="space-y-4 text-center">
            <div className="inline-flex rounded-full bg-slate-900 px-4 py-1.5 text-xs font-bold text-white">
              Click {sequence.length} dots in order ({recallOrder.length}/{sequence.length})
            </div>
            <div className="mx-auto grid grid-cols-5 gap-3 rounded-3xl border border-sky-200 bg-white p-6 shadow-xl">
              {Array.from({ length: 25 }).map((_, idx) => {
                const orderNum = recallOrder.indexOf(idx);
                const selected = orderNum !== -1;
                return (
                  <button key={idx} type="button" onClick={() => handleRecallClick(idx)} className={`flex h-11 w-11 items-center justify-center rounded-full font-mono text-sm font-extrabold sm:h-12 sm:w-12 ${selected ? 'bg-sky-600 text-white ring-4 ring-sky-200' : 'bg-slate-200 hover:bg-sky-200'}`}>
                    {selected ? orderNum + 1 : <span className="h-2.5 w-2.5 rounded-full bg-slate-400/60" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {phase === 'round-result' && (
          <LevelAdvancePopup
            open
            status={latestPct === 100 ? 'correct' : 'wrong'}
            title={latestPct === 100 ? `Level ${levelNum} Cleared!` : `Recall: ${latestPct}%`}
            subtitle={`Cleared: ${cleared} • Tier: ${tier}`}
            currentStep={levelNum}
            totalSteps={Math.max(levelNum + 1, 5)}
            nextStepLabel={`Level ${levelNum + 1} (${dotCountForLevel(levelNum + 1)} dots)`}
            durationMs={1050}
            onAdvance={() => startRound(levelNum + 1)}
          />
        )}

        {phase === 'finished' && (
          <GameFinishCard gameTitle="Grid Challenge" mode={mode} levelsCleared={cleared} tier={tier} score={memAvg} rankInfo={rankInfo} mistakes={mistakes} onPlayAgain={() => resetSession(mode)} onBack={onBack} onViewLeaderboard={onViewLeaderboard} />
        )}
      </div>
    </div>
  );
}
