import React, { useState } from 'react';
import { Trophy, Clock, Play, Crown } from 'lucide-react';
import {
  DeductiveIcon,
  SwitchIcon,
  GridIcon,
  InductiveIcon,
  MotionIcon,
} from '../games/GameIcons.jsx';
import DeductiveChallenge from '../games/DeductiveChallenge.jsx';
import SwitchChallenge from '../games/SwitchChallenge.jsx';
import GridChallenge from '../games/GridChallenge.jsx';
import InductiveChallenge from '../games/InductiveChallenge.jsx';
import MotionChallenge from '../games/MotionChallenge.jsx';

// Authentic Capgemini Cognitive Ability Games Hub
// Inspired by technicalhub.io/capgemini/ — clean 3+2 app-icon grid with green "Play" buttons
// Each game opens a full interactive AON/Cut-E-accurate simulator with 6:00 exam timer.

const GAMES_CATALOG = [
  {
    id: 'deductive',
    title: 'Deductive Challenge',
    tag: 'Geo-Sudoku • 6 min',
    desc: '4×4 & 5×5 shape matrix — find the missing "?" symbol where every row & column is unique.',
    Icon: DeductiveIcon,
  },
  {
    id: 'switch',
    title: 'Switch Challenge',
    tag: 'Funnel Code • 6 min',
    desc: 'Single, double-layer & 6-symbol switch codes transforming top input shapes to output.',
    Icon: SwitchIcon,
  },
  {
    id: 'grid',
    title: 'Grid Challenge',
    tag: 'Dual-Task • 6 min',
    desc: 'Memorize flashing orange dot sequences while solving rapid 3×3 rotated dot-grid checks.',
    Icon: GridIcon,
  },
  {
    id: 'inductive',
    title: 'Inductive Challenge',
    tag: 'Rule Logic • 6 min',
    desc: 'Deduce the hidden visual rule from example 3×3 grids and pick the matching option.',
    Icon: InductiveIcon,
  },
  {
    id: 'motion',
    title: 'Motion Challenge',
    tag: 'Block Slide • 6 min',
    desc: 'Slide colored blocks around X barriers to route the red ball into the black hole in min moves.',
    Icon: MotionIcon,
  },
];

export default function CognitiveRound({ onScoreUpdate, onViewLeaderboard }) {
  const [activeGame, setActiveGame] = useState(null); // null = Hub, else game id
  const [gameScores, setGameScores] = useState(() => {
    try {
      const saved = localStorage.getItem('capprep_cognitive_games_v2');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const handleGameScore = (gameId, scorePct, extra = {}) => {
    const clamped = Math.min(100, Math.max(0, Math.round(Number(scorePct) || 0)));
    setGameScores((prev) => {
      const next = { ...prev, [gameId]: Math.max(prev[gameId] || 0, clamped) };
      try {
        localStorage.setItem('capprep_cognitive_games_v2', JSON.stringify(next));
      } catch {
        // ignore
      }
      const vals = Object.values(next).filter((v) => typeof v === 'number');
      const avg = vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : clamped;
      if (onScoreUpdate) {
        onScoreUpdate('cognitive', avg, 'Medium', {
          subType: extra.subType || `${gameId}-challenge`,
          topic: GAMES_CATALOG.find((g) => g.id === gameId)?.title || gameId,
          correctCount: extra.correctCount || 0,
          totalCount: extra.totalCount || 0,
        });
      }
      return next;
    });
  };

  // Active Full Game View
  if (activeGame === 'deductive') {
    return (
      <DeductiveChallenge
        onBack={() => setActiveGame(null)}
        onCompleteScore={(s, extra) => handleGameScore('deductive', s, extra)}
        onViewLeaderboard={onViewLeaderboard}
      />
    );
  }
  if (activeGame === 'switch') {
    return (
      <SwitchChallenge
        onBack={() => setActiveGame(null)}
        onCompleteScore={(s, extra) => handleGameScore('switch', s, extra)}
        onViewLeaderboard={onViewLeaderboard}
      />
    );
  }
  if (activeGame === 'grid') {
    return (
      <GridChallenge
        onBack={() => setActiveGame(null)}
        onCompleteScore={(s, extra) => handleGameScore('grid', s, extra)}
        onViewLeaderboard={onViewLeaderboard}
      />
    );
  }
  if (activeGame === 'inductive') {
    return (
      <InductiveChallenge
        onBack={() => setActiveGame(null)}
        onCompleteScore={(s, extra) => handleGameScore('inductive', s, extra)}
        onViewLeaderboard={onViewLeaderboard}
      />
    );
  }
  if (activeGame === 'motion') {
    return (
      <MotionChallenge
        onBack={() => setActiveGame(null)}
        onCompleteScore={(s, extra) => handleGameScore('motion', s, extra)}
        onViewLeaderboard={onViewLeaderboard}
      />
    );
  }

  // Hub View (3 + 2 Card Launcher modeled after technicalhub.io/capgemini/)
  const vals = Object.values(gameScores).filter((v) => typeof v === 'number');
  const overallAvg = vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : 0;

  return (
    <div className="animate-fade-in overflow-hidden rounded-3xl border border-[#E1E6DF] bg-white shadow-card">
      {/* Dark Charcoal Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-obsidian-900 px-6 py-6 text-white sm:px-8">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-mint-400/30 bg-mint-400/10 px-3 py-1 text-[11px] font-bold text-mint-400">
            <Clock className="h-3 w-3" />
            Real AON / Cut-E Exam Format
          </div>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
            Capgemini Cognitive Ability Games
          </h2>
          <p className="mt-1 text-xs text-slate-300">
            Click <strong>Play</strong> on any challenge below to launch the timed interactive game board.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {onViewLeaderboard && (
            <button
              type="button"
              onClick={onViewLeaderboard}
              className="inline-flex items-center gap-1.5 rounded-2xl bg-amber-500 px-4 py-3 text-xs font-extrabold text-obsidian-950 shadow-sm transition hover:bg-amber-400"
            >
              <Crown className="h-4 w-4" />
              Public Leaderboard
            </button>
          )}
          <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-2.5 text-center">
            <div className="text-[10px] font-semibold uppercase text-slate-400">Cleared</div>
            <div className="font-mono text-lg font-extrabold text-white">
              {vals.length}<span className="text-sm text-slate-400">/5</span>
            </div>
          </div>
          <div className="rounded-2xl border border-mint-400/30 bg-mint-400/10 px-4 py-2.5 text-center">
            <div className="text-[10px] font-semibold uppercase text-mint-300">Avg Score</div>
            <div className="flex items-center gap-1 font-mono text-lg font-extrabold text-mint-400">
              <Trophy className="h-4 w-4" />
              {overallAvg}%
            </div>
          </div>
        </div>
      </div>

      {/* Centered 3-Column (Row 1: 3 cards, Row 2: 2 cards) Launcher Grid */}
      <div className="bg-gradient-to-b from-[#FAFBF9] to-[#F1F4EF] px-6 py-9 sm:px-10">
        <div className="mx-auto grid max-w-4xl gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {GAMES_CATALOG.map((game) => {
            const Icon = game.Icon;
            const best = gameScores[game.id];
            return (
              <div
                key={game.id}
                onClick={() => setActiveGame(game.id)}
                className="group relative flex cursor-pointer flex-col items-center rounded-3xl border border-[#DCE3DD] bg-white p-6 text-center shadow-card transition hover:-translate-y-1 hover:border-sage-400 hover:shadow-elevated"
              >
                {typeof best === 'number' && (
                  <span className="absolute right-4 top-4 rounded-full bg-sage-50 px-2.5 py-0.5 font-mono text-[11px] font-extrabold text-sage-700 border border-[#CBE0D1]">
                    Best: {best}%
                  </span>
                )}

                <div className="mt-1 transition duration-200 group-hover:scale-105">
                  <Icon className="h-32 w-32 drop-shadow-md" />
                </div>

                <h3 className="mt-4 text-base font-extrabold text-obsidian-900">
                  {game.title}
                </h3>
                <div className="mt-1 text-[11px] font-bold text-sage-600">{game.tag}</div>
                <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-500">
                  {game.desc}
                </p>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveGame(game.id);
                  }}
                  className="mt-5 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#28A745] px-8 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#218838]"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Play
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
