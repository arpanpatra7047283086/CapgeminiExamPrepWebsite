import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Sparkles,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Target,
  ArrowRight,
  Database,
  TrendingUp,
  Clock,
  Compass,
  Calculator,
  Gamepad2,
  Code2,
  Bug,
  MessageSquareText,
  Award,
  X,
} from 'lucide-react';
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  BarChart,
  Bar,
  AreaChart,
  Area,
  ReferenceLine,
  Legend,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { apiRequest } from '../lib/roundRobinClient.js';
import { getTotalClearedLevels, TOTAL_LEVELS_ALL_ROUNDS } from '../lib/levelProgress.js';

const PORTION_META = [
  { key: 'aptitude', label: 'Aptitude & CS', short: 'Aptitude', arenaTab: 'aptitude', icon: Calculator },
  { key: 'cognitive', label: 'Cognitive Games', short: 'Games', arenaTab: 'cognitive', icon: Gamepad2 },
  { key: 'ai-coding', label: 'AI Coding Lab', short: 'AI Coding', arenaTab: 'ai-coding', icon: Code2 },
  { key: 'debugging', label: 'Debugging IDE', short: 'Debugging', arenaTab: 'debugging', icon: Bug },
  { key: 'english', label: 'English Comm.', short: 'English', arenaTab: 'english', icon: MessageSquareText },
  { key: 'adaptive', label: 'Technical Panel', short: 'Panel R6', arenaTab: 'adaptive', icon: Award },
];

function getGreeting() {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good morning';
  if (hr < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function DashboardOverview({
  user,
  scores = {},
  levelsMap = {},
  analytics = null,
  ragStats = null,
  aiMode = 'demo-fallback',
  onRefreshData,
  onLaunchArena,
  onOpenApiKeyModal,
  onOpenRagBank,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState(null);
  const [ragAnswer, setRagAnswer] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  // Merge backend DB analytics with client-side scores fallback so UI is always accurate
  const portionRows = useMemo(() => {
    const dbMap = {};
    (analytics?.portions || []).forEach((p) => {
      dbMap[p.key] = p;
    });

    return PORTION_META.map((meta) => {
      const db = dbMap[meta.key];
      const localScore =
        meta.key === 'aptitude'
          ? Math.max(
              typeof scores.aptitude === 'number' ? scores.aptitude : -1,
              typeof scores.technical === 'number' ? scores.technical : -1
            )
          : typeof scores[meta.key] === 'number'
            ? scores[meta.key]
            : -1;

      const bestScore =
        typeof db?.bestScore === 'number' && localScore >= 0
          ? Math.max(db.bestScore, localScore)
          : typeof db?.bestScore === 'number'
            ? db.bestScore
            : localScore >= 0
              ? localScore
              : null;

      let status = 'not-started';
      if (bestScore !== null) {
        if (bestScore >= 80) status = 'strong';
        else if (bestScore >= 60) status = 'moderate';
        else status = 'critical';
      }

      return {
        ...meta,
        bestScore,
        avgScore: db?.avgScore ?? (bestScore ?? 0),
        attempts: db?.attempts ?? (bestScore !== null ? 1 : 0),
        lastPracticed: db?.lastPracticed || null,
        status,
      };
    });
  }, [analytics, scores]);

  const started = portionRows.filter((p) => p.bestScore !== null);
  const overallScore = started.length
    ? Math.round(started.reduce((s, p) => s + p.bestScore, 0) / started.length)
    : 0;
  const highestScore = started.length ? Math.max(...started.map((p) => p.bestScore)) : 0;

  const readinessTier =
    overallScore >= 82
      ? 'Exceller SP Track (7.5+ LPA)'
      : overallScore >= 68
        ? 'Senior Analyst (5.75 LPA)'
        : overallScore >= 50
          ? 'Analyst Track (4.25 LPA)'
          : 'Building Baseline';

  const clearedLevels = getTotalClearedLevels(
    levelsMap,
    ['english', 'technical', 'cognitive', 'debugging', 'ai-coding', 'adaptive']
  );

  // Build 3 crisp concentration cards matching the clean right-hand panel aesthetic
  const focusCards = useMemo(() => {
    const sortedWeak = [...started].sort((a, b) => a.bestScore - b.bestScore);
    const unstarted = portionRows.filter((p) => p.bestScore === null);
    const cards = [];

    if (sortedWeak.length > 0) {
      const top = sortedWeak[0];
      cards.push({
        title: top.bestScore < 60 ? `Priority Focus: ${top.label}` : `Push Higher: ${top.label}`,
        body:
          top.bestScore < 60
            ? `Currently at ${top.bestScore}%. Concentrate on ${top.label} drills first to cross the 60% Capgemini cutoff.`
            : `Currently at ${top.bestScore}%. Push past 82% in ${top.label} to qualify comfortably for the Exceller SP tier.`,
        actionLabel: `Practice ${top.short}`,
        targetTab: top.arenaTab,
        tone: top.bestScore < 60 ? 'warn' : 'ok',
      });
    } else {
      cards.push({
        title: 'Start With Aptitude & Pseudocode',
        body: 'Begin your diagnostic baseline in Quantitative, Logical, Verbal, and Bitwise Pseudocode tracing (exact Capgemini exam pattern).',
        actionLabel: 'Open Aptitude',
        targetTab: 'aptitude',
        tone: 'ok',
      });
    }

    if (analytics?.topWeakTopics?.length > 0) {
      const wt = analytics.topWeakTopics.slice(0, 2).map((x) => x.topic).join(' & ');
      cards.push({
        title: 'Most Missed Question Topics',
        body: `You dropped marks most often in ${wt}. Use Exam Arena to generate a targeted RAG question set focused specifically on these.`,
        actionLabel: 'Drill Weak Topics',
        targetTab: 'aptitude',
        tone: 'warn',
      });
    } else if (unstarted.length > 0) {
      const next = unstarted[0];
      cards.push({
        title: `Unlock ${next.label} Score`,
        body: `You haven't attempted ${next.label} yet. Completing all 6 portions unlocks accurate readiness prediction and Round 6 guidance.`,
        actionLabel: `Start ${next.short}`,
        targetTab: next.arenaTab,
        tone: 'ok',
      });
    } else {
      const best = [...started].sort((a, b) => b.bestScore - a.bestScore)[0];
      cards.push({
        title: `Strongest Area: ${best.label}`,
        body: `Great consistency at ${best.bestScore}%! Keep revising weekly with Hard-difficulty RAG sets to stay sharp.`,
        actionLabel: `Try Hard ${best.short}`,
        targetTab: best.arenaTab,
        tone: 'ok',
      });
    }

    cards.push({
      title: 'AI Coding & Prompt Discipline',
      body: 'In Capgemini Exceller drives, the AI-Assisted Coding Lab evaluates both test cases passed AND how clearly you specify edge cases and Big-O complexity.',
      actionLabel: 'Open AI Coding Lab',
      targetTab: 'ai-coding',
      tone: 'ok',
    });

    return cards.slice(0, 3);
  }, [started, portionRows, analytics]);

  const radarData = portionRows.map((p) => ({
    subject: p.short,
    score: p.bestScore ?? 0,
    fullMark: 100,
  }));

  const barData = portionRows.map((p) => ({
    name: p.short,
    best: p.bestScore ?? 0,
    avg: p.attempts > 0 ? p.avgScore : 0,
  }));

  const trendData = useMemo(() => {
    const recent = [...(analytics?.recentAttempts || [])].reverse();
    return recent.slice(-10).map((a, i) => ({
      step: `#${i + 1}`,
      score: a.score,
      label: `${a.moduleId} (${a.difficulty || 'Easy'})`,
    }));
  }, [analytics]);

  const customTooltipStyle = {
    borderRadius: '14px',
    border: '1px solid #DCE3DD',
    boxShadow: '0 8px 24px -8px rgba(12, 20, 16, 0.14)',
    fontSize: '12px',
    padding: '8px 12px',
    backgroundColor: '#FFFFFF',
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      if (onRefreshData) await onRefreshData();
    } finally {
      setTimeout(() => setRefreshing(false), 300);
    }
  };

  const handleDbSearch = async (e) => {
    if (e) e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearching(true);
    setRagAnswer(null);
    try {
      const res = await apiRequest(`/api/rag/questions?q=${encodeURIComponent(searchQuery.trim())}&limit=8`);
      setSearchResults(res?.questions || []);
    } catch {
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const handleRagAsk = async () => {
    const q = searchQuery.trim() || 'Which portion should I concentrate on today for Capgemini Exceller?';
    setSearching(true);
    setSearchResults(null);
    try {
      const res = await apiRequest('/api/rag/ask', {
        method: 'POST',
        body: { query: q },
      });
      setRagAnswer(res);
    } catch (err) {
      setRagAnswer({ answer: err.message || 'Unable to query RAG Coach.', ragSources: [] });
    } finally {
      setSearching(false);
    }
  };

  // Close search popover if query cleared
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults(null);
    }
  }, [searchQuery]);

  return (
    <div className="animate-fade-in space-y-6">
      {/* Greeting Header — clean, spacious, balanced on mobile */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <h1 className="text-2xl font-extrabold tracking-tight text-obsidian-900 sm:text-[34px]">
          {getGreeting()}, <span className="text-sage-600">{user?.name || 'Candidate'}</span>
        </h1>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenApiKeyModal}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#D4DDD6] bg-white px-3.5 py-1.5 text-xs font-bold text-obsidian-900 transition hover:bg-sage-50"
          >
            <span className={`h-2 w-2 rounded-full ${aiMode === 'live-gemini' ? 'bg-mint-500' : 'bg-amber-400'}`} />
            {aiMode === 'live-gemini' ? 'Live AI Active' : 'Standard Bank'}
          </button>
        </div>
      </div>

      {/* Top Search & RAG Bar Card — crisp mobile stacking */}
      <div className="rounded-2xl border border-[#E1E6DF] bg-white p-2.5 shadow-card">
        <form onSubmit={handleDbSearch} className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search topic, pseudocode, or ask AI Coach..."
              className="w-full rounded-xl bg-transparent py-2.5 pl-10 pr-3 text-sm text-obsidian-900 placeholder:text-slate-400 outline-none"
            />
          </div>
          <div className="grid grid-cols-[1fr_1fr_auto] gap-2 sm:flex sm:items-center">
            <button
              type="submit"
              disabled={searching}
              className="rounded-xl bg-sage-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-sage-700 disabled:opacity-60 sm:px-5"
            >
              Search
            </button>
            <button
              type="button"
              onClick={handleRagAsk}
              disabled={searching}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#D4DDD6] bg-white px-3.5 py-2.5 text-xs font-bold text-obsidian-900 transition hover:bg-sage-50 disabled:opacity-60 sm:px-4"
            >
              <Sparkles className="h-3.5 w-3.5 text-sage-600" />
              AI Ask
            </button>
            <button
              type="button"
              onClick={handleRefresh}
              className="rounded-xl border border-[#D4DDD6] bg-white p-2.5 text-slate-600 transition hover:bg-sage-50"
              title="Refresh analytics"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </form>

        {/* Expandable Search Results or RAG Coach Answer */}
        {(searchResults !== null || ragAnswer !== null) && (
          <div className="mt-3 rounded-2xl border border-[#DCE6DF] bg-sage-50/70 p-4">
            <div className="mb-2 flex items-center justify-between">
              <div className="text-xs font-bold text-sage-800">
                {ragAnswer ? 'RAG AI Coach Response' : `Matching Questions in Database (${searchResults?.length || 0})`}
              </div>
              <button
                type="button"
                onClick={() => {
                  setSearchResults(null);
                  setRagAnswer(null);
                }}
                className="rounded-lg p-1 text-slate-500 hover:bg-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {ragAnswer && (
              <div className="space-y-3 text-xs leading-relaxed text-obsidian-900">
                <div className="whitespace-pre-wrap rounded-xl bg-white p-3.5 border border-[#E3EAE4]">
                  {ragAnswer.answer}
                </div>
                {(ragAnswer.ragSources?.length || 0) > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {ragAnswer.ragSources.map((s) => (
                      <span
                        key={s.id}
                        className="inline-flex items-center gap-1 rounded-full border border-[#CBE0D1] bg-white px-2.5 py-1 text-[10px] font-semibold text-sage-700"
                      >
                        <Database className="h-3 w-3" />
                        {s.title}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {searchResults && (
              <div className="grid gap-2 sm:grid-cols-2">
                {searchResults.length === 0 ? (
                  <p className="text-xs text-slate-500">No stored questions matched. Click RAG Ask or generate a fresh set in Exam Arena!</p>
                ) : (
                  searchResults.map((q) => (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => onLaunchArena(q.moduleId === 'technical' ? 'aptitude' : q.moduleId)}
                      className="flex items-start justify-between rounded-xl border border-[#E3EAE4] bg-white p-3 text-left transition hover:border-sage-400"
                    >
                      <div>
                        <div className="text-xs font-bold text-obsidian-900">{q.title}</div>
                        <div className="mt-1 text-[10px] font-medium text-slate-500">
                          {q.moduleId} • {q.subType} • {q.difficulty} • {q.source === 'genai-rag' ? 'GenAI RAG' : 'Seeded'}
                        </div>
                      </div>
                      <ArrowRight className="mt-1 h-3.5 w-3.5 shrink-0 text-sage-600" />
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Main Two-Column Bento Grid: Left Obsidian Hero Card + Right Light Focus Insights Panel */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* LEFT DARK HERO CARD */}
        <section className="flex min-w-0 flex-col justify-between rounded-3xl border border-obsidian-800 bg-obsidian-900 p-5 text-white shadow-elevated sm:p-7 lg:col-span-7">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-mint-400/25 bg-mint-400/10 px-3 py-1 text-[11px] font-bold text-mint-400">
                <span className="h-1.5 w-1.5 rounded-full bg-mint-400" />
                {aiMode === 'live-gemini' ? 'Live RAG Sync' : 'Performance Live'}
              </div>
              <div>
                <div className="flex items-center gap-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
                  <Compass className="h-6 w-6 text-mint-400" />
                  <span>{user?.targetTrack || 'Exceller SP Track'}</span>
                </div>
                <p className="mt-1 text-xs font-medium text-slate-400">{readinessTier}</p>
              </div>
            </div>

            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-obsidian-850 text-mint-400">
              <Target className="h-6 w-6" />
            </div>
          </div>

          {/* Hero Readiness Metric */}
          <div className="my-7 flex flex-wrap items-end gap-6">
            <div className="flex items-baseline gap-1">
              <span className="text-5xl font-extrabold leading-none tracking-tight text-mint-400 sm:text-7xl">
                {overallScore}
              </span>
              <span className="text-xl font-bold text-slate-400 sm:text-2xl">%</span>
            </div>
            <div className="space-y-1 pb-1.5 text-xs text-slate-300">
              <div>
                Levels cleared <strong className="text-white">{clearedLevels}/{TOTAL_LEVELS_ALL_ROUNDS}</strong>
              </div>
              <div>
                Best <strong className="text-white">{highestScore}%</strong> · Attempts <strong className="text-white">{analytics?.totalAttempts ?? started.length}</strong>
              </div>
            </div>
          </div>

          {/* 6 Compact Dark Inner Portion Tiles */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
            {portionRows.map((p) => {
              const Icon = p.icon;
              return (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => onLaunchArena(p.arenaTab)}
                  className="rounded-2xl border border-white/10 bg-white/[0.04] p-3 text-left transition hover:border-mint-400/40 hover:bg-white/[0.08]"
                >
                  <div className="flex items-center gap-1 text-[10px] font-medium text-slate-400">
                    <Icon className="h-3 w-3 text-mint-400" />
                    <span className="truncate">{p.short}</span>
                  </div>
                  <div className="mt-1.5 font-mono text-sm font-extrabold text-white">
                    {p.bestScore !== null ? `${p.bestScore}%` : '—'}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Card Footer */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4 text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-mint-400" />
              Capgemini Exceller • Updated live after every attempt
            </span>
            <button
              type="button"
              onClick={() => onLaunchArena('aptitude')}
              className="font-semibold text-mint-400 hover:underline"
            >
              Open Exam Arena →
            </button>
          </div>
        </section>

        {/* RIGHT LIGHT INSIGHTS PANEL */}
        <section className="flex min-w-0 flex-col justify-between rounded-3xl border border-[#E1E6DF] bg-white p-5 shadow-card sm:p-6 lg:col-span-5">
          <div>
            <div className="text-xs font-bold text-slate-400">Concentration Notes</div>
            <h2 className="mt-1 text-2xl font-extrabold leading-tight tracking-tight text-obsidian-900">
              Where You Should Concentrate Today
            </h2>

            <div className="mt-5 space-y-3">
              {focusCards.map((c) => (
                <div
                  key={c.title}
                  className="rounded-2xl border border-[#DCE6DF] bg-sage-50 p-4 transition hover:border-sage-300"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-extrabold text-sage-800">
                      {c.tone === 'warn' ? (
                        <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-sage-600" />
                      )}
                      <span>{c.title}</span>
                    </div>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{c.body}</p>
                  <button
                    type="button"
                    onClick={() => onLaunchArena(c.targetTab)}
                    className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-sage-700 hover:text-obsidian-900 hover:underline"
                  >
                    {c.actionLabel}
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onLaunchArena('aptitude')}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl border border-[#DCE6DF] bg-[#FAFBF9] py-3 text-xs font-bold text-obsidian-900 transition hover:bg-sage-50"
          >
            <Sparkles className="h-4 w-4 text-sage-600" />
            Open Exam Arena &amp; Practice Now
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </section>
      </div>

      {/* Analytics Charts Row — Perfectly Balanced on Mobile & Desktop */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="min-w-0 rounded-3xl border border-[#E1E6DF] bg-white p-4 shadow-card sm:p-6 lg:col-span-5">
          <div>
            <h3 className="flex items-center gap-2 text-base font-extrabold text-obsidian-900">
              <TrendingUp className="h-4 w-4 text-sage-600" />
              Competency Radar
            </h3>
            <p className="text-xs text-slate-500">All 6 Capgemini exam portions (0–100%)</p>
          </div>
          <div className="mt-3 h-[265px] w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <RadarChart data={radarData} cx="50%" cy="50%" outerRadius="68%">
                <PolarGrid stroke="#DCE3DD" />
                <PolarAngleAxis
                  dataKey="subject"
                  tick={{ fontSize: 11, fill: '#334155', fontWeight: 600 }}
                />
                <PolarRadiusAxis
                  angle={30}
                  domain={[0, 100]}
                  tickCount={5}
                  tick={{ fontSize: 9, fill: '#64748b' }}
                  axisLine={false}
                />
                <Radar
                  name="Best Score %"
                  dataKey="score"
                  stroke="#3B674E"
                  fill="#76EFA9"
                  fillOpacity={0.4}
                  strokeWidth={2.5}
                />
                <Tooltip contentStyle={customTooltipStyle} formatter={(v) => [`${v}%`, 'Best Score']} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="min-w-0 rounded-3xl border border-[#E1E6DF] bg-white p-4 shadow-card sm:p-6 lg:col-span-7">
          <div>
            <h3 className="text-base font-extrabold text-obsidian-900">
              Portion Score vs. Target Cutoff (75%)
            </h3>
            <p className="text-xs text-slate-500">Your best &amp; average scores compared to the Exceller cutoff line</p>
          </div>
          <div className="mt-3 h-[265px] w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart data={barData} margin={{ top: 18, right: 10, left: -18, bottom: 4 }} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ECEFEA" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 10.5, fill: '#334155', fontWeight: 600 }}
                  axisLine={{ stroke: '#E1E6DF' }}
                  tickLine={false}
                  interval={0}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 10, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${v}%`}
                />
                <Tooltip
                  contentStyle={customTooltipStyle}
                  formatter={(v, name) => [`${v}%`, name]}
                />
                <Legend
                  iconType="circle"
                  wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }}
                />
                <ReferenceLine
                  y={75}
                  stroke="#0070AD"
                  strokeDasharray="5 4"
                  strokeWidth={1.8}
                  label={{ value: '75% Target', position: 'insideTopRight', fill: '#0070AD', fontSize: 10, fontWeight: 700 }}
                />
                <Bar dataKey="best" name="Best %" fill="#3B674E" radius={[6, 6, 0, 0]} maxBarSize={28} />
                <Bar dataKey="avg" name="Avg %" fill="#76EFA9" radius={[6, 6, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Attempt Score Trajectory Chart */}
      <div className="min-w-0 rounded-3xl border border-[#E1E6DF] bg-white p-4 shadow-card sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-extrabold text-obsidian-900">Recent Score Progress Trend</h3>
            <p className="text-xs text-slate-500">Live score trajectory across your last 10 saved attempts</p>
          </div>
          {trendData.length > 0 && (
            <span className="rounded-full bg-sage-50 px-3 py-1 font-mono text-[11px] font-bold text-sage-700">
              {trendData.length} attempt{trendData.length === 1 ? '' : 's'}
            </span>
          )}
        </div>
        {trendData.length >= 2 ? (
          <div className="mt-3 h-[210px] w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <AreaChart data={trendData} margin={{ top: 12, right: 12, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="scoreTrendFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#50DB8C" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#50DB8C" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#ECEFEA" vertical={false} />
                <XAxis dataKey="step" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v}%`} />
                <Tooltip
                  contentStyle={customTooltipStyle}
                  formatter={(v, _name, props) => [`${v}%`, props?.payload?.label || 'Score']}
                />
                <ReferenceLine y={75} stroke="#0070AD" strokeDasharray="4 4" strokeWidth={1.5} />
                <Area
                  type="monotone"
                  dataKey="score"
                  stroke="#3B674E"
                  strokeWidth={2.5}
                  fill="url(#scoreTrendFill)"
                  dot={{ r: 4, fill: '#0C1410', stroke: '#76EFA9', strokeWidth: 2 }}
                  activeDot={{ r: 6, fill: '#3B674E' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="mt-3 flex h-[120px] items-center justify-center rounded-2xl border border-dashed border-[#CBD6CE] bg-[#FAFBF9] px-4 text-center text-xs text-slate-500">
            Complete at least <strong className="mx-1 text-obsidian-900">2 attempts</strong> in Exam Arena to unlock your live score progress chart.
          </div>
        )}
      </div>

      {/* Detailed Portion Concentration Table */}
      <section className="overflow-hidden rounded-3xl border border-[#E1E6DF] bg-white shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EDF1EC] px-6 py-4">
          <div>
            <h3 className="text-base font-extrabold text-obsidian-900">Performance &amp; Concentration Breakdown</h3>
            <p className="text-xs text-slate-500">Exact status per exam portion — click any row to jump straight into practice</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-xs">
            <thead className="bg-canvas text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-6 py-3">Portion</th>
                <th className="px-4 py-3">Best Score</th>
                <th className="px-4 py-3">Avg</th>
                <th className="px-4 py-3">Attempts</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-6 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF1EC]">
              {portionRows.map((row) => {
                const Icon = row.icon;
                const badgeCls =
                  row.status === 'strong'
                    ? 'bg-emerald-100 text-emerald-800'
                    : row.status === 'moderate'
                      ? 'bg-amber-100 text-amber-800'
                      : row.status === 'critical'
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-slate-100 text-slate-600';
                const badgeText =
                  row.status === 'strong'
                    ? 'Strong'
                    : row.status === 'moderate'
                      ? 'Focus'
                      : row.status === 'critical'
                        ? 'Critical'
                        : 'Not Started';

                return (
                  <tr key={row.key} className="transition hover:bg-sage-50/40">
                    <td className="px-6 py-3.5 font-bold text-obsidian-900">
                      <span className="inline-flex items-center gap-2.5">
                        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sage-50 text-sage-700">
                          <Icon className="h-4 w-4" />
                        </span>
                        {row.label}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-mono font-bold text-obsidian-900">
                      {row.bestScore !== null ? `${row.bestScore}%` : '—'}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-slate-600">
                      {row.attempts > 0 ? `${row.avgScore}%` : '—'}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-slate-600">{row.attempts}</td>
                    <td className="px-4 py-3.5">
                      <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${badgeCls}`}>
                        {badgeText}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => onLaunchArena(row.arenaTab)}
                        className="inline-flex items-center gap-1 rounded-lg bg-sage-50 px-3 py-1.5 text-[11px] font-bold text-sage-700 transition hover:bg-sage-600 hover:text-white"
                      >
                        Practice
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Recent Attempts History */}
      {(analytics?.recentAttempts?.length || 0) > 0 && (
        <section className="rounded-3xl border border-[#E1E6DF] bg-white p-6 shadow-card">
          <h3 className="flex items-center gap-2 text-base font-extrabold text-obsidian-900">
            <Clock className="h-4 w-4 text-sage-600" />
            Recent Saved Attempts (From Database)
          </h3>
          <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {analytics.recentAttempts.slice(0, 6).map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between rounded-2xl border border-[#E6ECE7] bg-[#FAFBF9] px-4 py-3 text-xs"
              >
                <div className="min-w-0">
                  <div className="truncate font-bold text-obsidian-900 capitalize">
                    {a.moduleId} • {a.subType || 'general'}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {a.difficulty} • {new Date(a.createdAt).toLocaleDateString()}
                  </div>
                </div>
                <span className={`font-mono text-sm font-extrabold ${a.score >= 75 ? 'text-sage-700' : a.score >= 60 ? 'text-amber-600' : 'text-rose-600'}`}>
                  {a.score}%
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
