import React, { useEffect, useState } from 'react';
import {
  Crown,
  Trophy,
  Search,
  RefreshCw,
  Database,
  Flame,
  Users,
  Zap,
  ArrowLeft,
} from 'lucide-react';
import { fetchPublicLeaderboard } from '../lib/gameApi.js';

const GAMES = [
  { id: 'all', label: 'All Games' },
  { id: 'motion', label: 'Motion' },
  { id: 'switch', label: 'Switch' },
  { id: 'grid', label: 'Grid' },
  { id: 'inductive', label: 'Inductive' },
  { id: 'deductive', label: 'Deductive' },
];

const TIER_BADGE = {
  Master: 'bg-purple-100 text-purple-800 border-purple-200',
  Hard: 'bg-rose-100 text-rose-800 border-rose-200',
  Medium: 'bg-amber-100 text-amber-800 border-amber-200',
  Low: 'bg-emerald-100 text-emerald-800 border-emerald-200',
};

export default function PublicLeaderboard({ standalone = false, onBackHome = null }) {
  const [gameFilter, setGameFilter] = useState('all');
  const [modeFilter, setModeFilter] = useState('1min');
  const [viewTab, setViewTab] = useState('players'); // 'players' | 'runs'
  const [searchQ, setSearchQ] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  const loadBoard = async (g = gameFilter, m = modeFilter, q = searchQ) => {
    setLoading(true);
    try {
      const res = await fetchPublicLeaderboard({ gameId: g, mode: m, q });
      if (res?.ok) setData(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBoard(gameFilter, modeFilter, '');
  }, [gameFilter, modeFilter]);

  const champions = data?.championsByGame || {};
  const topOverall = data?.topOverall || null;

  const content = (
    <div className="animate-fade-in space-y-6">
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-obsidian-800 bg-obsidian-900 p-6 text-white shadow-elevated sm:p-7">
        <div className="space-y-1.5">
          {standalone && onBackHome && (
            <button
              type="button"
              onClick={onBackHome}
              className="mb-2 inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold text-slate-200 hover:bg-white/20"
            >
              <ArrowLeft className="h-3 w-3" /> Back to Home
            </button>
          )}
          <div className="inline-flex items-center gap-2 rounded-full border border-mint-400/30 bg-mint-400/10 px-3 py-1 text-[11px] font-bold text-mint-400">
            <Users className="h-3.5 w-3.5" />
            Public Community Portion • Live Rankings
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            Capgemini Gaming Leaderboard
          </h1>
          <p className="text-xs text-slate-300">
            Check any player&apos;s gaming level, 1-minute speed-sprint clears, highest streak, and Top #1 champion across all 5 games.
          </p>
        </div>

        <div className="flex flex-col items-end gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-semibold">
            <Database className="h-3.5 w-3.5 text-mint-400" />
            <span>
              {data?.mongo?.connected
                ? `MongoDB Connected (${data.mongo.database})`
                : 'Local Fallback DB'}
            </span>
          </div>
          <div className="flex items-center gap-3 font-mono text-xs text-slate-300">
            <span>Players: <strong className="text-white">{data?.totalPlayers ?? 0}</strong></span>
            <span>•</span>
            <span>Runs: <strong className="text-mint-400">{data?.totalRunsRecorded ?? 0}</strong></span>
          </div>
        </div>
      </div>

      {/* Top #1 Overall Champion Spotlight */}
      {topOverall && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-amber-300/70 bg-gradient-to-r from-amber-50 via-white to-sage-50 p-6 shadow-card">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500 text-obsidian-950 shadow-md">
              <Crown className="h-8 w-8" />
            </div>
            <div>
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-amber-700">
                #1 Overall Champion
              </div>
              <div className="text-2xl font-extrabold text-obsidian-900">{topOverall.userName}</div>
              {topOverall.college && <div className="text-xs text-slate-500">{topOverall.college}</div>}
            </div>
          </div>

          <div className="flex flex-wrap gap-3 text-center">
            <div className="rounded-2xl border border-amber-200 bg-white px-4 py-2.5">
              <div className="text-[10px] font-bold uppercase text-slate-500">Best Run</div>
              <div className="font-mono text-xl font-extrabold text-obsidian-900">{topOverall.bestLevelsInOneRun} lvls</div>
            </div>
            <div className="rounded-2xl border border-amber-200 bg-white px-4 py-2.5">
              <div className="text-[10px] font-bold uppercase text-slate-500">Top Tier</div>
              <div className="mt-0.5 text-sm font-extrabold text-sage-700">{topOverall.highestTier}</div>
            </div>
            <div className="rounded-2xl border border-amber-200 bg-white px-4 py-2.5">
              <div className="text-[10px] font-bold uppercase text-slate-500">Best Streak</div>
              <div className="inline-flex items-center gap-1 font-mono text-xl font-extrabold text-rose-600">
                <Flame className="h-4 w-4" />
                {topOverall.bestStreak}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Per-Game Top #1 Champions Strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {['deductive', 'switch', 'grid', 'inductive', 'motion'].map((gid) => {
          const champ = champions[gid];
          return (
            <div
              key={gid}
              className="rounded-2xl border border-[#E1E6DF] bg-white p-4 shadow-card"
            >
              <div className="flex items-center justify-between text-[11px] font-extrabold uppercase text-sage-700">
                <span>{gid}</span>
                <Crown className="h-3.5 w-3.5 text-amber-500" />
              </div>
              {champ ? (
                <div className="mt-2">
                  <div className="truncate text-sm font-extrabold text-obsidian-900">{champ.userName}</div>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
                    <span className="font-mono font-bold text-sage-700">{champ.levelsCleared} lvls</span>
                    <span className={`rounded-full border px-2 py-0.5 text-[9px] font-bold ${TIER_BADGE[champ.highestTier] || TIER_BADGE.Low}`}>
                      {champ.highestTier}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="mt-2 text-xs text-slate-400">No record yet — be #1!</div>
              )}
            </div>
          );
        })}
      </div>

      {/* Controls: Search + Mode + View Toggle + Game Filters */}
      <div className="space-y-3 rounded-3xl border border-[#E1E6DF] bg-white p-5 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadBoard(gameFilter, modeFilter, searchQ);
            }}
            className="flex min-w-[240px] flex-1 items-center gap-2"
          >
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
                placeholder="Search any player name or college..."
                className="w-full rounded-xl border border-[#D8DFD9] bg-[#FAFBF9] py-2 pl-9 pr-3 text-xs outline-none focus:border-sage-600 focus:bg-white"
              />
            </div>
            <button type="submit" className="rounded-xl bg-sage-600 px-4 py-2 text-xs font-bold text-white hover:bg-sage-700">
              Search
            </button>
            <button
              type="button"
              onClick={() => loadBoard(gameFilter, modeFilter, searchQ)}
              className="rounded-xl border border-[#D8DFD9] p-2 text-slate-600 hover:bg-sage-50"
              title="Refresh leaderboard"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="inline-flex rounded-xl bg-canvas p-1">
              {[
                { id: '1min', label: '1-Min Sprint', icon: Zap },
                { id: '6min', label: '6-Min Exam', icon: Trophy },
                { id: 'all', label: 'All Modes' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setModeFilter(m.id)}
                  className={`rounded-lg px-3 py-1 font-bold transition ${
                    modeFilter === m.id ? 'bg-obsidian-900 text-mint-400' : 'text-slate-600 hover:text-obsidian-900'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="inline-flex rounded-xl bg-canvas p-1">
              <button
                type="button"
                onClick={() => setViewTab('players')}
                className={`rounded-lg px-3 py-1 font-bold ${viewTab === 'players' ? 'bg-white text-sage-700 shadow-sm' : 'text-slate-500'}`}
              >
                All Players Matrix
              </button>
              <button
                type="button"
                onClick={() => setViewTab('runs')}
                className={`rounded-lg px-3 py-1 font-bold ${viewTab === 'runs' ? 'bg-white text-sage-700 shadow-sm' : 'text-slate-500'}`}
              >
                Top Runs
              </button>
            </div>
          </div>
        </div>

        {/* Game filter tabs (for Top Runs) */}
        {viewTab === 'runs' && (
          <div className="flex flex-wrap gap-1.5 border-t border-[#EDF1EC] pt-3">
            {GAMES.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setGameFilter(g.id)}
                className={`rounded-full px-3.5 py-1 text-xs font-bold transition ${
                  gameFilter === g.id ? 'bg-obsidian-900 text-mint-400' : 'bg-canvas text-slate-600 hover:bg-sage-50'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>
        )}

        {/* Table Body */}
        <div className="overflow-x-auto">
          {viewTab === 'players' ? (
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead className="bg-canvas text-[10px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Rank</th>
                  <th className="px-4 py-3">Player</th>
                  <th className="px-3 py-3 text-center">Top Tier</th>
                  <th className="px-3 py-3 text-center">Best Run</th>
                  <th className="px-3 py-3 text-center">Motion</th>
                  <th className="px-3 py-3 text-center">Switch</th>
                  <th className="px-3 py-3 text-center">Grid</th>
                  <th className="px-3 py-3 text-center">Inductive</th>
                  <th className="px-3 py-3 text-center">Deductive</th>
                  <th className="px-3 py-3 text-center">Best Streak</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF1EC]">
                {(data?.players || []).length === 0 ? (
                  <tr>
                    <td colSpan={10} className="px-4 py-10 text-center text-slate-400">
                      No game runs recorded yet! Play a 1-Minute Speed Sprint to claim Rank #1 in MongoDB.
                    </td>
                  </tr>
                ) : (
                  (data?.players || []).map((p) => (
                    <tr key={p.userId || p.rank} className="hover:bg-sage-50/50">
                      <td className="px-4 py-3 font-mono font-extrabold text-obsidian-900">
                        {p.rank === 1 ? '🥇 #1' : p.rank === 2 ? '🥈 #2' : p.rank === 3 ? '🥉 #3' : `#${p.rank}`}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-obsidian-900">{p.userName}</div>
                        {p.college && <div className="text-[10px] text-slate-400">{p.college}</div>}
                      </td>
                      <td className="px-3 py-3 text-center">
                        <span className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold ${TIER_BADGE[p.highestTier] || TIER_BADGE.Low}`}>
                          {p.highestTier}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-center font-mono font-extrabold text-sage-700">{p.bestLevelsInOneRun}</td>
                      {['motion', 'switch', 'grid', 'inductive', 'deductive'].map((gid) => (
                        <td key={gid} className="px-3 py-3 text-center font-mono text-slate-600">
                          {p.byGame?.[gid] ? `${p.byGame[gid].levelsCleared} lv` : '—'}
                        </td>
                      ))}
                      <td className="px-3 py-3 text-center font-mono font-bold text-rose-600">
                        {p.bestStreak}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full min-w-[600px] text-left text-xs">
              <thead className="bg-canvas text-[10px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Rank</th>
                  <th className="px-4 py-3">Player</th>
                  <th className="px-3 py-3">Game</th>
                  <th className="px-3 py-3 text-center">Mode</th>
                  <th className="px-3 py-3 text-center">Levels Cleared</th>
                  <th className="px-3 py-3 text-center">Tier</th>
                  <th className="px-3 py-3 text-center">Score</th>
                  <th className="px-3 py-3 text-center">Streak</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF1EC]">
                {(data?.rankings || []).length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-slate-400">
                      No runs found for this filter yet.
                    </td>
                  </tr>
                ) : (
                  (data?.rankings || []).map((r) => (
                    <tr key={r.runId} className="hover:bg-sage-50/50">
                      <td className="px-4 py-3 font-mono font-extrabold text-obsidian-900">
                        {r.rank === 1 ? '🥇 #1' : r.rank === 2 ? '🥈 #2' : r.rank === 3 ? '🥉 #3' : `#${r.rank}`}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-obsidian-900">{r.userName}</div>
                        {r.college && <div className="text-[10px] text-slate-400">{r.college}</div>}
                      </td>
                      <td className="px-3 py-3 font-bold uppercase text-sage-700">{r.gameId}</td>
                      <td className="px-3 py-3 text-center font-mono text-slate-500">{r.mode}</td>
                      <td className="px-3 py-3 text-center font-mono text-sm font-extrabold text-obsidian-900">{r.levelsCleared}</td>
                      <td className="px-3 py-3 text-center">
                        <span className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold ${TIER_BADGE[r.highestTier] || TIER_BADGE.Low}`}>
                          {r.highestTier}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-center font-mono text-slate-700">{r.score}%</td>
                      <td className="px-3 py-3 text-center font-mono font-bold text-rose-600">{r.bestStreak}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );

  if (standalone) {
    return (
      <div className="min-h-screen bg-canvas-fresh px-4 py-8 sm:px-6">
        <div className="mx-auto max-w-6xl">{content}</div>
      </div>
    );
  }
  return content;
}
