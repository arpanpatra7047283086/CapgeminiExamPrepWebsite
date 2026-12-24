import React from 'react';
import { Sparkles, Zap, Timer } from 'lucide-react';
import { getTierColorClasses } from '../../lib/gameApi.js';

export default function GameModeBar({
  mode,
  onModeChange,
  tier,
  levelsCleared,
  onAskHint,
  hintText,
  hintLoading,
  dark = true,
}) {
  const tierCls = getTierColorClasses(tier);
  return (
    <div className={`flex flex-wrap items-center justify-between gap-2.5 border-b px-5 py-2.5 text-xs ${dark ? 'border-white/10 bg-black/20 text-slate-200' : 'border-slate-200 bg-slate-50/90 text-slate-700'}`}>
      <div className="flex flex-wrap items-center gap-2">
        {/* 1-Min Sprint vs 6-Min Full Mode */}
        <div className={`inline-flex rounded-xl p-0.5 ${dark ? 'bg-white/10' : 'bg-slate-200/80'}`}>
          <button
            type="button"
            onClick={() => onModeChange('1min')}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
              mode === '1min'
                ? 'bg-mint-400 text-obsidian-950 shadow-sm'
                : dark ? 'text-slate-300 hover:text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Zap className="h-3 w-3" />
            1-Min Sprint
          </button>
          <button
            type="button"
            onClick={() => onModeChange('6min')}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
              mode === '6min'
                ? 'bg-white text-obsidian-950 shadow-sm'
                : dark ? 'text-slate-300 hover:text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Timer className="h-3 w-3" />
            6-Min Exam
          </button>
        </div>

        {/* Live Progressive Tier Badge */}
        <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-extrabold uppercase ${dark ? tierCls : 'border-sage-300 bg-sage-100 text-sage-800'}`}>
          Tier: {tier}
        </span>

        <span className={`text-[11px] font-semibold ${dark ? 'text-slate-300' : 'text-slate-600'}`}>
          Cleared: <strong className={dark ? 'text-mint-400' : 'text-sage-700'}>{levelsCleared}</strong>
        </span>
      </div>

      {/* Gemini AI Coach Hint Trigger */}
      <div className="flex items-center gap-2">
        {hintText && (
          <span className={`max-w-[340px] truncate rounded-lg px-2.5 py-1 text-[11px] ${dark ? 'bg-mint-400/15 text-mint-200' : 'bg-sage-100 text-sage-900'}`} title={hintText}>
            {hintText}
          </span>
        )}
        <button
          type="button"
          onClick={onAskHint}
          disabled={hintLoading}
          className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1 text-[11px] font-bold transition disabled:opacity-50 ${
            dark
              ? 'border-mint-400/35 bg-mint-400/10 text-mint-300 hover:bg-mint-400/20'
              : 'border-sage-300 bg-white text-sage-700 hover:bg-sage-50'
          }`}
        >
          <Sparkles className={`h-3 w-3 ${hintLoading ? 'animate-spin' : ''}`} />
          {hintLoading ? 'Thinking...' : 'Gemini Hint'}
        </button>
      </div>
    </div>
  );
}
