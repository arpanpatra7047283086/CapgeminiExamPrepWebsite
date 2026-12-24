import React from 'react';
import {
  MessageSquareText,
  Cpu,
  Gamepad2,
  Bug,
  Sparkles,
  Award,
  ArrowRight,
  CheckCircle2,
  Server,
  KeyRound,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import {
  getClearedLevelCount,
  getTotalClearedLevels,
  TOTAL_LEVELS_ALL_ROUNDS,
  LEVEL_ORDER,
  LEVEL_LABELS,
  isLevelAchieved,
  isLevelUnlocked,
} from '../lib/levelProgress.js';
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Tooltip,
} from 'recharts';

export const ROUNDS_META = [
  {
    id: 'english',
    step: 1,
    title: 'English Communication',
    short: 'English',
    subtitle: 'AI-scored grammar, email writing, reading comprehension & voice speaking',
    duration: '15–20 min',
    badge: 'Elimination Gate',
    icon: MessageSquareText,
    accent: 'from-sky-500 to-blue-600',
  },
  {
    id: 'technical',
    step: 2,
    title: 'Technical Module',
    short: 'Technical',
    subtitle: 'Pseudocode tracing, DSA, OOPs, DBMS/SQL, OS & GenAI Prompt Literacy',
    duration: '20 min',
    badge: 'Core CS + AI',
    icon: Cpu,
    accent: 'from-indigo-500 to-violet-600',
  },
  {
    id: 'cognitive',
    step: 3,
    title: 'Cognitive Assessment',
    short: 'Cognitive',
    subtitle: 'Playable Motion Grid, Digit Switch, Inductive Matrix & Deductive Logic games',
    duration: '18 min',
    badge: 'Game-Based',
    icon: Gamepad2,
    accent: 'from-fuchsia-500 to-pink-600',
  },
  {
    id: 'debugging',
    step: 4,
    title: 'Debugging Assessment',
    short: 'Debugging',
    subtitle: 'Spot off-by-one, runtime & logic bugs in real code with automated tests',
    duration: '20 min',
    badge: 'Live IDE Runner',
    icon: Bug,
    accent: 'from-amber-500 to-orange-600',
  },
  {
    id: 'ai-coding',
    step: 5,
    title: 'AI-Assisted Coding Lab',
    short: 'AI Coding',
    subtitle: '3-pane OnlineStudy4U-style lab: IDE + Live Gemini Assistant + Prompt Score',
    duration: '35 min',
    badge: 'Flagship Lab',
    icon: Sparkles,
    accent: 'from-brand-600 to-emerald-500',
  },
  {
    id: 'adaptive',
    step: 6,
    title: 'Additional Technical Assessment',
    short: 'Adaptive R6',
    subtitle: 'Biblo-style AI voice/text panel interview & weak-spot deep-dive + 7-day plan',
    duration: '20 min',
    badge: 'Performance-Based',
    icon: Award,
    accent: 'from-emerald-500 to-teal-600',
  },
];

export default function Dashboard({ scores, levelsMap = {}, clusterSummary, onNavigate, onOpenCluster }) {
  const completedCount = ROUNDS_META.filter((r) => typeof scores[r.id] === 'number').length;
  const totalLevelsCleared = getTotalClearedLevels(
    levelsMap,
    ROUNDS_META.map((r) => r.id)
  );
  const numericScores = ROUNDS_META.map((r) => scores[r.id]).filter((v) => typeof v === 'number');
  const avgScore = numericScores.length
    ? Math.round(numericScores.reduce((a, b) => a + b, 0) / numericScores.length)
    : 0;

  const radarData = ROUNDS_META.map((r) => ({
    subject: r.short,
    score: typeof scores[r.id] === 'number' ? scores[r.id] : 0,
    fullMark: 100,
  }));

  const readinessLabel =
    avgScore >= 82
      ? 'Exceller SP Track (7.5+ LPA)'
      : avgScore >= 68
        ? 'Senior Analyst (5.75 LPA)'
        : avgScore >= 50
          ? 'Analyst Track (4.25 LPA)'
          : 'Building Baseline';

  return (
    <div className="animate-fade-in space-y-6">
      {/* Executive Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-br from-brand-950 via-brand-900 to-slate-900 p-6 text-white shadow-elevated sm:p-8">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-sky-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-emerald-400/15 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/30 bg-sky-500/10 px-3 py-1 text-xs font-semibold text-sky-200">
              <Sparkles className="h-3.5 w-3.5" />
              Capgemini Exceller 2026 • Powered by gemini-3.5-flash-lite & gemini-embedding-001
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              Master Every Capgemini Round with an <span className="text-sky-300">AI Examiner</span>
            </h1>
            <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
              Practice all 6 hiring stages in one unified platform — combining an OnlineStudy4U-style
              3-pane <strong>AI-Assisted Coding Lab</strong> with Biblo.in-style conversational evaluation,
              prompt scoring, Round-Robin multi-backend failover, and automatic 3-key Gemini rotation.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('ai-coding')}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-brand-950 shadow-sm transition hover:bg-sky-50"
              >
                <Sparkles className="h-4 w-4 text-brand-600" />
                Launch AI Coding Lab
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('adaptive')}
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
              >
                Open Adaptive Panel (R6)
              </button>
            </div>
          </div>

          {/* Right KPI Stack */}
          <div className="grid grid-cols-2 gap-3 sm:min-w-[300px]">
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
              <div className="text-xs text-sky-200">Overall Readiness</div>
              <div className="mt-1 text-3xl font-extrabold">{avgScore}%</div>
              <div className="mt-1 text-[11px] font-medium text-emerald-300">{readinessLabel}</div>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
              <div className="text-xs text-sky-200">Levels Cleared</div>
              <div className="mt-1 text-3xl font-extrabold">
                {totalLevelsCleared}
                <span className="text-lg font-medium text-slate-300"> / {TOTAL_LEVELS_ALL_ROUNDS}</span>
              </div>
              <div className="mt-1 text-[11px] text-slate-300">{completedCount}/6 rounds started</div>
            </div>
            <button
              type="button"
              onClick={onOpenCluster}
              className="col-span-2 flex items-center justify-between rounded-2xl border border-white/15 bg-white/5 px-4 py-3 text-left transition hover:bg-white/15"
            >
              <div className="flex items-center gap-3">
                <Server className="h-4 w-4 text-emerald-300" />
                <div>
                  <div className="text-xs font-semibold text-white">
                    {clusterSummary.routingMode === 'loadbalancer' ? 'LoadBalancer → Round-Robin' : 'Direct Frontend Round-Robin'}
                  </div>
                  <div className="text-[11px] text-slate-300">
                    {clusterSummary.backendCount} backend link(s) • Click to manage URLs & 3-key failover
                  </div>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-sky-300" />
            </button>
          </div>
        </div>
      </section>

      {/* 6-Round Blueprint Grid */}
      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              6-Round Capgemini Preparation Blueprint
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Select any module to generate fresh GenAI questions, run tests, and earn an AI rubric score.
            </p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {ROUNDS_META.map((r) => {
            const Icon = r.icon;
            const score = scores[r.id];
            const done = typeof score === 'number';
            return (
              <div
                key={r.id}
                onClick={() => onNavigate(r.id)}
                className="group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-card transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-elevated dark:border-slate-800 dark:bg-slate-900 dark:hover:border-brand-700"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${r.accent} text-white shadow-sm`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        Round {r.step}
                      </span>
                      <span className="rounded-full border border-brand-200 bg-brand-50 px-2.5 py-0.5 text-[10px] font-semibold text-brand-700 dark:border-brand-800 dark:bg-brand-950/40 dark:text-brand-300">
                        {r.badge}
                      </span>
                    </div>
                  </div>

                  <h3 className="mt-4 text-lg font-bold text-slate-900 group-hover:text-brand-700 dark:text-white dark:group-hover:text-brand-300">
                    {r.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {r.subtitle}
                  </p>
                </div>

                <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-3.5 text-xs dark:border-slate-800">
                  {/* Per-round Low -> Medium -> Hard visual pills */}
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1">
                      {LEVEL_ORDER.map((lvl) => {
                        const cleared = isLevelAchieved(levelsMap, r.id, lvl);
                        const unlocked = isLevelUnlocked(levelsMap, r.id, lvl);
                        return (
                          <span
                            key={lvl}
                            className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                              cleared
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : unlocked
                                  ? 'bg-sky-100 text-[#0070AD] dark:bg-sky-950/60 dark:text-cyan-300'
                                  : 'bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500'
                            }`}
                          >
                            {LEVEL_LABELS[lvl].short}{cleared ? ' ✓' : !unlocked ? ' 🔒' : ''}
                          </span>
                        );
                      })}
                    </div>
                    <span className="font-mono text-[11px] font-bold text-slate-700 dark:text-slate-300">
                      {getClearedLevelCount(levelsMap, r.id)}/3 Levels
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {done ? (
                        <span className="inline-flex items-center gap-1 font-bold text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 className="h-4 w-4" />
                          Best: {score}/100
                        </span>
                      ) : (
                        <span className="text-slate-400">Start at Level 1 Low • {r.duration}</span>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1 font-semibold text-brand-600 transition group-hover:translate-x-0.5 dark:text-brand-400">
                      {done ? 'Continue' : 'Start Low'}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom Analytics & Architecture Strip */}
      <section className="grid gap-4 lg:grid-cols-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900 lg:col-span-3">
          <div className="mb-2 flex items-center justify-between">
            <div>
              <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                <TrendingUp className="h-4 w-4 text-brand-600" />
                Competency Radar (Rounds 1–6)
              </h3>
              <p className="text-xs text-slate-500">Live profile updated after every evaluated round</p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="#cbd5e1" strokeOpacity={0.5} />
                <PolarAngleAxis dataKey="subject" tick={{ fontSize: 12, fill: '#64748b' }} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 10 }} />
                <Radar
                  name="Score"
                  dataKey="score"
                  stroke="#0066e0"
                  fill="#2d7ff9"
                  fillOpacity={0.3}
                  strokeWidth={2}
                />
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900 lg:col-span-2">
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              High-Availability AI Architecture
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Built for zero-downtime campus drive practice sessions:
            </p>
            <div className="mt-4 space-y-3 text-xs">
              <div className="flex items-start gap-2.5 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                <Server className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                <div>
                  <div className="font-bold text-slate-800 dark:text-white">Round-Robin Load Balancer</div>
                  <div className="text-slate-500 dark:text-slate-400">
                    Connect multiple backend links (`:5001`, `:5002`, `:5003` or cloud URLs). Unhealthy nodes are skipped automatically.
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-2.5 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <div>
                  <div className="font-bold text-slate-800 dark:text-white">3+ Gemini Key Auto-Failover</div>
                  <div className="text-slate-500 dark:text-slate-400">
                    Key #1 fail → Key #2 runs instantly → Key #2 fail → Key #3 runs. Supports cooldowns & circuit breaking.
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-2.5 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                <Cpu className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                <div>
                  <div className="font-bold text-slate-800 dark:text-white">Dual Gemini Models</div>
                  <div className="font-mono text-[11px] text-slate-600 dark:text-slate-300">
                    gemini-3.5-flash-lite + gemini-embedding-001
                  </div>
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenCluster}
            className="mt-2 w-full rounded-xl border border-brand-200 bg-brand-50 py-2.5 text-xs font-bold text-brand-700 transition hover:bg-brand-100 dark:border-brand-800 dark:bg-brand-950/40 dark:text-brand-300"
          >
            Configure Backend Links & Inspect Health
          </button>
        </div>
      </section>
    </div>
  );
}
