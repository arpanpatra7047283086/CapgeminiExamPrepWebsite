import React from 'react';
import { Shield, Gauge, Flame, Lock, CheckCircle2, Trophy } from 'lucide-react';
import {
  LEVEL_ORDER,
  PASS_THRESHOLD,
  LEVEL_LABELS,
  getRoundLevelScores,
  isLevelUnlocked,
  isLevelAchieved,
  getClearedLevelCount,
} from '../lib/levelProgress.js';

const META = {
  Easy: {
    icon: Shield,
    activeCls: 'bg-emerald-600 text-white shadow-sm',
  },
  Medium: {
    icon: Gauge,
    activeCls: 'bg-amber-500 text-white shadow-sm',
  },
  Hard: {
    icon: Flame,
    activeCls: 'bg-rose-600 text-white shadow-sm',
  },
};

export default function DifficultySelector({
  value = 'Easy',
  onChange,
  disabled = false,
  roundId = null,
  levelsMap = null,
}) {
  const trackProgression = Boolean(roundId && levelsMap);
  const scores = trackProgression ? getRoundLevelScores(levelsMap, roundId) : {};
  const clearedCount = trackProgression ? getClearedLevelCount(levelsMap, roundId) : 0;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Level Pills: L1 Low -> L2 Medium -> L3 Hard */}
      <div
        className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-100/90 p-1 dark:border-slate-700 dark:bg-slate-800/80"
        role="group"
        aria-label="Progressive level selector"
      >
        {LEVEL_ORDER.map((lvl, idx) => {
          const meta = META[lvl];
          const Icon = meta.icon;
          const active = value === lvl;
          const unlocked = trackProgression ? isLevelUnlocked(levelsMap, roundId, lvl) : true;
          const achieved = trackProgression ? isLevelAchieved(levelsMap, roundId, lvl) : false;
          const best = scores[lvl];
          const prevLabel = idx > 0 ? LEVEL_LABELS[LEVEL_ORDER[idx - 1]].short : '';

          const title = !unlocked
            ? `Locked — score ≥ ${PASS_THRESHOLD}% in ${prevLabel} (Level ${idx}) to unlock`
            : achieved
              ? `Level ${idx + 1} ${LEVEL_LABELS[lvl].short} Cleared (${best}%)`
              : `Level ${idx + 1} ${LEVEL_LABELS[lvl].short} — achieve ≥ ${PASS_THRESHOLD}% to advance`;

          return (
            <button
              key={lvl}
              type="button"
              disabled={disabled || !unlocked}
              onClick={() => unlocked && onChange && onChange(lvl)}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                !unlocked
                  ? 'cursor-not-allowed text-slate-400 opacity-65 dark:text-slate-500'
                  : active
                    ? meta.activeCls
                    : 'text-slate-700 hover:bg-white/80 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-700/70'
              }`}
              title={title}
            >
              {!unlocked ? (
                <Lock className="h-3 w-3" />
              ) : achieved ? (
                <CheckCircle2 className={`h-3 w-3 ${active ? 'text-white' : 'text-emerald-600 dark:text-emerald-400'}`} />
              ) : (
                <Icon className="h-3 w-3" />
              )}
              <span>
                L{idx + 1} {LEVEL_LABELS[lvl].short}
              </span>
              {typeof best === 'number' && (
                <span
                  className={`rounded px-1 font-mono text-[9px] ${
                    active ? 'bg-white/25 text-white' : 'bg-slate-200/80 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                  }`}
                >
                  {best}%
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Live Level Progress Counter Pill */}
      {trackProgression && (
        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-mono text-[11px] font-bold ${
            clearedCount === 3
              ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
              : 'border-sky-200 bg-sky-50 text-[#0070AD] dark:border-sky-900 dark:bg-sky-950/50 dark:text-cyan-300'
          }`}
          title={`Pass each level with ≥ ${PASS_THRESHOLD}% to unlock the next level`}
        >
          <Trophy className="h-3 w-3" />
          {clearedCount === 3 ? '3/3 Mastered' : `Cleared ${clearedCount}/3`}
        </span>
      )}
    </div>
  );
}
