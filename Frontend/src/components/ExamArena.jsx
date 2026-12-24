import React from 'react';
import {
  Calculator,
  Gamepad2,
  Code2,
  Bug,
  MessageSquareText,
  Award,
  Database,
  KeyRound,
} from 'lucide-react';
import AptitudeRound from './rounds/AptitudeRound.jsx';
import CognitiveRound from './rounds/CognitiveRound.jsx';
import AiCodingLabRound from './rounds/AiCodingLabRound.jsx';
import DebuggingRound from './rounds/DebuggingRound.jsx';
import EnglishRound from './rounds/EnglishRound.jsx';
import AdaptiveRound from './rounds/AdaptiveRound.jsx';

const PRIMARY_FEATURES = [
  {
    id: 'aptitude',
    title: 'Aptitude & CS',
    subtitle: 'Quant, Logical, Verbal & Pseudocode',
    icon: Calculator,
  },
  {
    id: 'cognitive',
    title: 'Cognitive Games',
    subtitle: 'Motion, Switch, Matrix & Memory',
    icon: Gamepad2,
  },
  {
    id: 'ai-coding',
    title: 'AI Coding Practice',
    subtitle: '3-Pane IDE + Prompt Score',
    icon: Code2,
  },
  {
    id: 'debugging',
    title: 'Debugging Lab',
    subtitle: 'Fix Real Bugs + Live Tests',
    icon: Bug,
  },
];

const EXTRA_MODULES = [
  { id: 'english', label: 'English Communication', icon: MessageSquareText },
  { id: 'adaptive', label: 'Technical Panel (R6)', icon: Award },
];

export default function ExamArena({
  activeModule,
  onSelectModule,
  scores,
  levelsMap,
  ragStats,
  onScoreUpdate,
  onAttemptSaved,
  onOpenRagBank,
  onOpenApiKeyModal,
  onViewLeaderboard,
}) {
  return (
    <div className="animate-fade-in space-y-5">
      {/* Arena Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-sage-600">
            Dashboard Page 2 • Exam Simulator
          </div>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-obsidian-900">
            Capgemini Exam Arena &amp; Lab
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenRagBank}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4DDD6] bg-white px-3.5 py-2 text-xs font-bold text-obsidian-900 transition hover:bg-sage-50"
          >
            <Database className="h-3.5 w-3.5 text-sage-600" />
            RAG DB ({ragStats?.totalQuestions ?? 0})
          </button>
          <button
            type="button"
            onClick={onOpenApiKeyModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-obsidian-900 px-3.5 py-2 text-xs font-bold text-mint-400 transition hover:bg-sage-700 hover:text-white"
          >
            <KeyRound className="h-3.5 w-3.5" />
            API Key &amp; RAG
          </button>
        </div>
      </div>

      {/* 4 Flagship Feature Cards (Game, Aptitude, AI Coding Practice, Debugging) */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {PRIMARY_FEATURES.map((feat) => {
          const Icon = feat.icon;
          const active = activeModule === feat.id;
          const best = scores?.[feat.id];
          return (
            <button
              key={feat.id}
              type="button"
              onClick={() => onSelectModule(feat.id)}
              className={`group flex items-start justify-between rounded-2xl border p-4 text-left transition ${
                active
                  ? 'border-obsidian-800 bg-obsidian-900 text-white shadow-elevated'
                  : 'border-[#E1E6DF] bg-white text-obsidian-900 shadow-card hover:border-sage-400 hover:bg-sage-50/40'
              }`}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition ${
                    active ? 'bg-mint-400 text-obsidian-950' : 'bg-sage-50 text-sage-700 group-hover:bg-sage-100'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-extrabold">{feat.title}</div>
                  <div className={`mt-0.5 text-[11px] ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                    {feat.subtitle}
                  </div>
                </div>
              </div>
              {typeof best === 'number' && (
                <span
                  className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                    active ? 'bg-mint-400/20 text-mint-300' : 'bg-sage-50 text-sage-700'
                  }`}
                >
                  {best}%
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Extra Round Strip (English & Technical Panel R6) */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Additional Rounds:
        </span>
        {EXTRA_MODULES.map((m) => {
          const Icon = m.icon;
          const active = activeModule === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => onSelectModule(m.id)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                active
                  ? 'border-obsidian-900 bg-obsidian-900 text-mint-400'
                  : 'border-[#DCE3DD] bg-white text-slate-700 hover:bg-sage-50'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {m.label}
              {typeof scores?.[m.id] === 'number' && (
                <span className="font-mono text-[10px] opacity-80">({scores[m.id]}%)</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Active Feature Workspace */}
      <div>
        {activeModule === 'aptitude' && (
          <AptitudeRound
            levelsMap={levelsMap}
            onScoreUpdate={onScoreUpdate}
            onAttemptSaved={onAttemptSaved}
          />
        )}
        {activeModule === 'cognitive' && (
          <CognitiveRound
            levelsMap={levelsMap}
            onScoreUpdate={onScoreUpdate}
            onViewLeaderboard={onViewLeaderboard}
          />
        )}
        {activeModule === 'ai-coding' && (
          <AiCodingLabRound levelsMap={levelsMap} onScoreUpdate={onScoreUpdate} />
        )}
        {activeModule === 'debugging' && (
          <DebuggingRound levelsMap={levelsMap} onScoreUpdate={onScoreUpdate} />
        )}
        {activeModule === 'english' && (
          <EnglishRound levelsMap={levelsMap} onScoreUpdate={onScoreUpdate} />
        )}
        {activeModule === 'adaptive' && (
          <AdaptiveRound scores={scores} levelsMap={levelsMap} onScoreUpdate={onScoreUpdate} />
        )}
      </div>
    </div>
  );
}
