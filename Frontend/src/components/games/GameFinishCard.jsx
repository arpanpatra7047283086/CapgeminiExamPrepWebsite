import React from 'react';
import { Trophy, RotateCcw, Crown, Database } from 'lucide-react';
import WrongAnswersReview from '../WrongAnswersReview.jsx';

export default function GameFinishCard({
  gameTitle,
  mode,
  levelsCleared,
  tier,
  score,
  rankInfo,
  mistakes = [],
  onPlayAgain,
  onBack,
  onViewLeaderboard,
}) {
  return (
    <div className="mx-auto w-full max-w-2xl space-y-5">
      <div className="mx-auto w-full max-w-md rounded-3xl border border-white/15 bg-white p-7 text-center text-obsidian-900 shadow-2xl">
        <Trophy className="mx-auto h-12 w-12 text-amber-500" />
        <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-sage-50 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-sage-700">
          {mode === '1min' ? '1-Minute Speed Sprint Finished' : '6-Minute Exam Complete'}
        </div>
        <h3 className="mt-2 text-2xl font-extrabold">{gameTitle}</h3>

        <div className="mt-4 grid grid-cols-3 gap-2">
          <div className="rounded-2xl bg-sage-50 p-3">
            <div className="text-[10px] font-bold uppercase text-sage-700">Cleared</div>
            <div className="mt-0.5 font-mono text-2xl font-extrabold text-obsidian-900">
              {levelsCleared}
            </div>
          </div>
          <div className="rounded-2xl bg-obsidian-900 p-3 text-white">
            <div className="text-[10px] font-bold uppercase text-mint-400">Max Tier</div>
            <div className="mt-1 text-sm font-extrabold">{tier}</div>
          </div>
          <div className="rounded-2xl bg-amber-50 p-3">
            <div className="text-[10px] font-bold uppercase text-amber-700">Score</div>
            <div className="mt-0.5 font-mono text-2xl font-extrabold text-amber-800">{score}%</div>
          </div>
        </div>

        <div className="mt-4 rounded-2xl border border-[#DCE6DF] bg-[#FAFBF9] p-3 text-xs">
          <div className="flex items-center justify-center gap-1.5 font-bold text-sage-800">
            <Database className="h-3.5 w-3.5 text-sage-600" />
            {rankInfo?.mongo?.connected ? 'Saved to MongoDB Leaderboard' : 'Saved to Leaderboard'}
            {rankInfo?.rank && (
              <span className="ml-1 rounded-full bg-obsidian-900 px-2 py-0.5 font-mono text-[10px] text-mint-400">
                Rank #{rankInfo.rank}
              </span>
            )}
          </div>
          {rankInfo?.topOne && (
            <div className="mt-1 flex items-center justify-center gap-1 text-[11px] text-slate-600">
              <Crown className="h-3.5 w-3.5 text-amber-500" />
              <span>
                Top #1: <strong>{rankInfo.topOne.userName}</strong> ({rankInfo.topOne.levelsCleared} lvls • {rankInfo.topOne.highestTier})
              </span>
            </div>
          )}
        </div>

        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={onPlayAgain}
            className="inline-flex items-center gap-1.5 rounded-xl bg-obsidian-900 px-4 py-2.5 text-xs font-bold text-mint-400 hover:bg-sage-700 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Play Again
          </button>
          {onViewLeaderboard && (
            <button
              type="button"
              onClick={onViewLeaderboard}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-obsidian-950 hover:bg-amber-400"
            >
              <Crown className="h-3.5 w-3.5" />
              Leaderboard
            </button>
          )}
          <button
            type="button"
            onClick={onBack}
            className="rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            All Games
          </button>
        </div>
      </div>

      {/* Full Wrong-Answer Review with Explanations */}
      {mistakes.length > 0 && (
        <WrongAnswersReview
          mistakes={mistakes}
          title={`${gameTitle} — Wrong Answers & Explanations`}
        />
      )}
    </div>
  );
}
