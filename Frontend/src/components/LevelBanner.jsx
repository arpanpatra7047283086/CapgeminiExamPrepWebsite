import React from 'react';
import { Lock, CheckCircle2, ArrowRight, Trophy, RotateCcw } from 'lucide-react';
import {
  LEVEL_ORDER,
  LEVEL_LABELS,
  PASS_THRESHOLD,
  getRoundLevelScores,
  isLevelUnlocked,
  isLevelAchieved,
  getClearedLevelCount,
  getNextLevel,
} from '../lib/levelProgress.js';

export default function LevelBanner({
  roundId,
  levelsMap,
  currentLevel,
  lastAttemptScore = null,
  onSelectLevel,
}) {
  const scores = getRoundLevelScores(levelsMap, roundId);
  const cleared = getClearedLevelCount(levelsMap, roundId);
  const nextLvl = getNextLevel(currentLevel);
  const currentPassed = isLevelAchieved(levelsMap, roundId, currentLevel);
  const justPassed = typeof lastAttemptScore === 'number' && lastAttemptScore >= PASS_THRESHOLD;
  const justFailed = typeof lastAttemptScore === 'number' && lastAttemptScore < PASS_THRESHOLD;

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-card dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* 3-Step Progressive Path: Low -> Medium -> Hard */}
        <div className="flex flex-wrap items-center gap-2">
          {LEVEL_ORDER.map((lvl, idx) => {
            const unlocked = isLevelUnlocked(levelsMap, roundId, lvl);
            const achieved = isLevelAchieved(levelsMap, roundId, lvl);
            const isCurrent = currentLevel === lvl;
            const best = scores[lvl];

            return (
              <React.Fragment key={lvl}>
                <button
                  type="button"
                  disabled={!unlocked}
                  onClick={() => unlocked && onSelectLevel && onSelectLevel(lvl)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                    achieved
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                      : isCurrent
                        ? 'border-[#0070AD] bg-sky-50 text-[#0070AD] ring-2 ring-[#0070AD]/15 dark:border-cyan-600 dark:bg-sky-950/50 dark:text-cyan-300'
                        : unlocked
                          ? 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                          : 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 opacity-75 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-500'
                  }`}
                >
                  {achieved ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  ) : !unlocked ? (
                    <Lock className="h-3.5 w-3.5" />
                  ) : (
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-current/15 font-mono text-[10px]">
                      {idx + 1}
                    </span>
                  )}
                  <span>{LEVEL_LABELS[lvl].short}</span>
                  {typeof best === 'number' && (
                    <span className="rounded bg-black/5 px-1 font-mono text-[10px] dark:bg-white/10">
                      {best}%
                    </span>
                  )}
                </button>
                {idx < LEVEL_ORDER.length - 1 && (
                  <ArrowRight className={`h-3.5 w-3.5 ${achieved ? 'text-emerald-500' : 'text-slate-300 dark:text-slate-700'}`} />
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* Right Summary */}
        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-500 dark:text-slate-400">
            Pass ≥ <strong>{PASS_THRESHOLD}%</strong> to unlock next
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 font-mono text-[11px] font-bold text-slate-800 dark:bg-slate-800 dark:text-white">
            <Trophy className={`h-3.5 w-3.5 ${cleared === 3 ? 'text-emerald-500' : 'text-amber-500'}`} />
            {cleared} / 3 Levels
          </span>
        </div>
      </div>

      {/* Dynamic Feedback / Level Up Action Strip */}
      {justPassed && nextLvl && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
          <span className="font-semibold">
            Level {LEVEL_LABELS[currentLevel].num} ({LEVEL_LABELS[currentLevel].short}) Cleared with {lastAttemptScore}%!{' '}
            <strong>Level {LEVEL_LABELS[nextLvl].num} ({LEVEL_LABELS[nextLvl].short}) is now UNLOCKED!</strong>
          </span>
          <button
            type="button"
            onClick={() => onSelectLevel && onSelectLevel(nextLvl)}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700"
          >
            Start {LEVEL_LABELS[nextLvl].short}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {justPassed && !nextLvl && (
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
          <Trophy className="h-4 w-4 text-emerald-600" />
          All 3 Levels (Low → Medium → Hard) Mastered in this Round! Outstanding score: {lastAttemptScore}%.
        </div>
      )}

      {justFailed && !currentPassed && (
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          <RotateCcw className="h-4 w-4 shrink-0 text-amber-600" />
          <span>
            You scored <strong>{lastAttemptScore}%</strong> on {LEVEL_LABELS[currentLevel].short}. Achieve at least{' '}
            <strong>{PASS_THRESHOLD}%</strong> to unlock{' '}
            {nextLvl ? `${LEVEL_LABELS[nextLvl].short} (Level ${LEVEL_LABELS[nextLvl].num})` : 'mastery'}!
          </span>
        </div>
      )}
    </div>
  );
}
