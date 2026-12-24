import React, { useState } from 'react';
import {
  ArrowRight,
  Sparkles,
  CheckCircle2,
  Database,
  Gamepad2,
  Code2,
  Bug,
  Calculator,
  Target,
  ShieldCheck,
  BarChart3,
  KeyRound,
  ChevronDown,
  ChevronUp,
  Layers,
  Clock,
  Cpu,
} from 'lucide-react';
import CapgeminiLogo from './CapgeminiLogo.jsx';

const PATTERN_PREVIEWS = {
  pseudocode: {
    label: 'Pseudocode',
    tag: 'Capgemini Technical • Output Trace',
    title: 'Bitwise XOR & Loop Trace',
    code: `Integer a = 4, b = 7, c = 0
for (i = 1 to 3)
    a = a XOR i
    b = b + (a MOD 2)
    c = c + a
end for
Print(c + b)`,
    note: 'Exact exam style: Trace bitwise ops carefully → Output = 25',
  },
  quant: {
    label: 'Aptitude',
    tag: 'Quantitative • Placement Core',
    title: 'Time & Work / Probability / Ratios',
    code: `Q: A finishes a task in 12 days, B in 18 days.
They work together for 4 days, then A leaves.
In how many more days will B finish the rest?

(A) 6 days   (B) 8 days   (C) 9 days   (D) 10 days`,
    note: 'Step-by-step RAG-verified solution → (B) 8 days',
  },
  games: {
    label: 'Cognitive Game',
    tag: 'Game-Based Aptitude • MindX Style',
    title: 'Switch Challenge & Motion Grid',
    code: `Input Row:   [ ▲ ] [ ● ] [ ■ ] [ ◆ ]
Target Row:  [ ■ ] [ ◆ ] [ ● ] [ ▲ ]

Select operator permutation code:
[ 3 4 2 1 ]   [ 4 3 2 1 ]   [ 3 1 4 2 ]`,
    note: 'Play 5 real interactive mini-games live inside Exam Arena',
  },
  debugging: {
    label: 'Debugging',
    tag: 'Live Code Fix • Automated Tests',
    title: 'Sliding Window Off-By-One Bug',
    code: `for (let right = 0; right < nums.length - 1; right++) {
  sum += nums[right];
  if (sum > k) { sum -= nums[left]; left++; }
  best = Math.max(best, right - left);
}`,
    note: '3 real Capgemini bug patterns tested in live JS VM runner',
  },
  coding: {
    label: 'AI Coding Lab',
    tag: 'Exceller Flagship • Dual Score',
    title: 'Merge Overlapping Maintenance Windows',
    code: `Prompt Score + Code Correctness Score:
"Implement mergeIntervals(intervals) in O(n log n)
without mutating input. Handle empty, single,
and touching endpoints with unit tests."`,
    note: '3-Pane IDE + Live Gemini Assistant + Hidden Test Cases',
  },
};

const WHY_USE_FEATURES = [
  {
    icon: Target,
    title: 'Same-to-Same Capgemini Pattern',
    desc: 'Every question mirrors the actual Capgemini Exceller blueprint — bitwise pseudocode, quantitative/logical/verbal aptitude, MindX-style cognitive games, bug fixing, and AI-assisted coding.',
  },
  {
    icon: Database,
    title: 'RAG Database + GenAI Engine',
    desc: 'Generated questions are grounded in stored Capgemini exam patterns using Retrieval-Augmented Generation (RAG) and automatically saved to your local database with embeddings.',
  },
  {
    icon: BarChart3,
    title: 'Concentration Analytics Dashboard',
    desc: 'See your overall readiness, exact scores per portion, weak topics causing drops, and a crystal-clear daily plan showing precisely where to concentrate next.',
  },
  {
    icon: Gamepad2,
    title: 'Playable Cognitive Mini-Games',
    desc: 'Stop reading static PDFs — practice live Motion Challenge, Switch Challenge, Memory Grid Matrix, Inductive Logic, and Deductive Geo-Sudoku in your browser.',
  },
  {
    icon: Code2,
    title: '3-Pane AI Coding Practice Lab',
    desc: 'Solve real placement problems alongside an integrated AI assistant. Get graded on BOTH code test cases passed AND your prompt engineering discipline.',
  },
  {
    icon: ShieldCheck,
    title: 'Works Offline & With Your API Key',
    desc: 'Start immediately with our seeded Capgemini RAG Question Bank, or paste your Gemini API key inside Settings for infinite fresh RAG-grounded question generation.',
  },
];

const EXAM_BLUEPRINT = [
  { num: '01', name: 'Aptitude & Reasoning', format: 'Quant + Logical + Verbal', detail: 'Time & Work, Profit/Loss, Probability, Number Series, Syllogisms, Blood Relations, Error Spotting & Para Jumbles.', icon: Calculator },
  { num: '02', name: 'Pseudocode & Core CS', format: 'Bitwise + SQL + DSA', detail: 'XOR/shift output traces, nested loops, recursion, Big-O complexity, SQL GROUP BY/HAVING, OOPs, OS, HTTP & AI literacy.', icon: Cpu },
  { num: '03', name: 'Game-Based Aptitude', format: '5 Live Mini-Games', detail: 'Motion Grid pathfinding, Switch operator permutations, Memory Grid recall, Inductive Matrix & Deductive Geo-Sudoku.', icon: Gamepad2 },
  { num: '04', name: 'AI-Assisted Coding Lab', format: '3-Pane IDE + AI Chat', detail: 'Intervals, hash maps, sliding window & log analytics graded on hidden tests + prompt quality + embedding similarity.', icon: Code2 },
  { num: '05', name: 'Debugging Assessment', format: 'Live Bug Fix Runner', detail: 'Spot off-by-one loop bounds, LIFO/FIFO swaps, binary search errors, and missing boundary guards under automated tests.', icon: Bug },
  { num: '06', name: 'English & Technical Panel', format: 'SVAR + Adaptive R6', detail: 'Business email writing, grammar, spoken voice evaluation, and a conversational technical interview targeting weak spots.', icon: Layers },
];

const HIRING_TRACKS = [
  {
    name: 'Analyst Track',
    pkg: '~4.25 LPA',
    badge: 'Foundation',
    points: ['Clear Aptitude, Logical & Verbal cutoffs', 'Pass Pseudocode tracing basics', 'Strong English communication & cognitive games'],
  },
  {
    name: 'Senior Analyst Track',
    pkg: '~5.75 LPA',
    badge: 'Target Core',
    featured: true,
    points: ['High accuracy in Debugging IDE', 'Solid DSA, SQL & OOPs fundamentals', 'Clean coding solution handling edge cases'],
  },
  {
    name: 'Exceller SP Track',
    pkg: '~7.5+ LPA',
    badge: 'Top Package',
    points: ['High dual score in AI-Assisted Coding Lab', 'Optimal O(n log n) / O(n) hidden test passes', 'Confident Round 6 adaptive technical deep-dive'],
  },
];

const FAQS = [
  {
    q: 'How does the RAG GenAI database work when I practice?',
    a: 'When you request a fresh question set, our backend retrieves the most relevant stored Capgemini pattern questions from the local database (using TF-IDF + gemini-embedding-001 vector search), injects them into the Gemini prompt as grounding context, generates a brand-new set in the exact same exam style, and saves that new question back into the database.',
  },
  {
    q: 'Do I need a Gemini API key to start?',
    a: 'No! You can create an account and start practicing right away using our seeded Capgemini RAG database. Whenever you want infinite fresh AI-generated questions, click "AI Key & RAG" inside the dashboard sidebar and paste your Gemini API key.',
  },
  {
    q: 'How does the dashboard decide which portion I should concentrate on?',
    a: 'Every submitted attempt is stored in the backend database with topic tags, difficulty, and score. Your Dashboard Overview automatically ranks your lowest-scoring portions and frequently missed topics so you always know exactly what to drill next.',
  },
  {
    q: 'Is this affiliated with Capgemini SE?',
    a: 'No — CapPrep AI is an independent preparation platform built for students preparing for Capgemini Exceller recruitment patterns.',
  },
];

export default function HomePage({ user, onOpenAuth, onEnterDashboard, onOpenLeaderboard }) {
  const [previewKey, setPreviewKey] = useState('pseudocode');
  const [openFaq, setOpenFaq] = useState(0);
  const preview = PATTERN_PREVIEWS[previewKey];

  return (
    <div className="min-h-screen bg-canvas-fresh text-[#131B17]">
      {/* Clean Minimal Navbar */}
      <header className="sticky top-0 z-40 border-b border-[#E3E7E0]/90 bg-[#F5F6F2]/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3.5 py-3 sm:px-6 sm:py-3.5">
          <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#DCE3DD] bg-white shadow-sm sm:h-10 sm:w-10">
              <CapgeminiLogo className="h-6 w-6 sm:h-7 sm:w-7" />
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-extrabold leading-none tracking-tight text-obsidian-900 sm:text-base">
                CapPrep <span className="text-[#0070AD]">AI</span>
              </div>
              <div className="mt-0.5 hidden truncate text-[10px] font-semibold uppercase tracking-wider text-slate-500 sm:block">
                Capgemini Exceller Simulator
              </div>
            </div>
          </div>

          <nav className="hidden items-center gap-6 text-xs font-semibold text-slate-600 md:flex">
            <a href="#why-use" className="transition hover:text-sage-700">Why CapPrep</a>
            <a href="#exam-pattern" className="transition hover:text-sage-700">Exam Pattern</a>
            <a href="#tracks" className="transition hover:text-sage-700">Hiring Tracks</a>
            <a href="#faq" className="transition hover:text-sage-700">FAQ</a>
            {onOpenLeaderboard && (
              <button
                type="button"
                onClick={onOpenLeaderboard}
                className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-amber-800 transition hover:bg-amber-100"
              >
                🏆 Leaderboard
              </button>
            )}
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {user ? (
              <button
                type="button"
                onClick={onEnterDashboard}
                className="inline-flex items-center gap-1.5 rounded-xl bg-obsidian-900 px-3 py-2 text-xs font-bold text-white transition hover:bg-sage-700 sm:px-4"
              >
                Dashboard
                <ArrowRight className="h-3.5 w-3.5 text-mint-400" />
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onOpenAuth('login')}
                  className="rounded-xl border border-[#D4DDD6] bg-white px-3 py-2 text-xs font-bold text-obsidian-900 transition hover:bg-sage-50 sm:px-4"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('signup')}
                  className="inline-flex items-center gap-1 rounded-xl bg-sage-600 px-3 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-sage-700 sm:gap-1.5 sm:px-4"
                >
                  <span>Sign Up</span>
                  <ArrowRight className="hidden h-3.5 w-3.5 sm:inline" />
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-14 px-3.5 py-7 sm:space-y-20 sm:px-6 sm:py-14">
        {/* HERO SECTION */}
        <section className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="min-w-0 space-y-5 lg:col-span-7 lg:space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#CBE0D1] bg-sage-50 px-3 py-1.5 text-[11px] font-bold text-sage-700 sm:px-3.5 sm:text-xs">
              <span className="h-2 w-2 shrink-0 rounded-full bg-mint-500" />
              <span>Exact Capgemini Exceller Pattern • AI Powered</span>
            </div>

            <h1 className="text-[32px] font-extrabold leading-[1.1] tracking-tight text-obsidian-900 sm:text-5xl lg:text-[54px]">
              Practice Capgemini <span className="text-sage-600">the exact way</span> it tests you.
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
              One clean, focused preparation workspace combining{' '}
              <strong className="text-obsidian-900">Aptitude &amp; Pseudocode</strong>,{' '}
              <strong className="text-obsidian-900">5 Playable Cognitive Games</strong>,{' '}
              <strong className="text-obsidian-900">AI-Assisted Coding Lab</strong>, and{' '}
              <strong className="text-obsidian-900">Live Debugging</strong> — backed by a persistent{' '}
              <strong className="text-obsidian-900">RAG Question Database</strong> that tracks where you need to concentrate.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => (user ? onEnterDashboard() : onOpenAuth('signup'))}
                className="inline-flex items-center gap-2 rounded-xl bg-obsidian-900 px-6 py-3.5 text-sm font-bold text-white shadow-elevated transition hover:bg-sage-700"
              >
                {user ? 'Go to My Dashboard' : 'Start Free — Create Account'}
                <ArrowRight className="h-4 w-4 text-mint-400" />
              </button>
              <a
                href="#exam-pattern"
                className="inline-flex items-center gap-2 rounded-xl border border-[#D4DDD6] bg-white px-5 py-3.5 text-sm font-bold text-obsidian-900 transition hover:bg-sage-50"
              >
                Explore Exam Pattern
              </a>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-3 sm:grid-cols-4">
              {[
                { val: '6 Sections', lbl: 'Complete Exam Scope' },
                { val: '5 Games', lbl: 'Interactive Cognitive' },
                { val: 'RAG + DB', lbl: 'Questions Auto-Saved' },
                { val: 'Focus AI', lbl: 'Weak-Spot Insights' },
              ].map((stat) => (
                <div
                  key={stat.val}
                  className="rounded-2xl border border-[#E3E7E0] bg-white px-3.5 py-3 shadow-card"
                >
                  <div className="text-base font-extrabold text-obsidian-900">{stat.val}</div>
                  <div className="mt-0.5 text-[11px] font-medium text-slate-500">{stat.lbl}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Live Obsidian Preview Card (Echoing the Dashboard's Crisp Dark Card Style) */}
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-3xl border border-obsidian-700 bg-obsidian-900 p-5 text-white shadow-elevated">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-mint-400/15 px-3 py-1 text-[11px] font-bold text-mint-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-mint-400" />
                  Live Question Preview
                </div>
                <span className="text-[11px] font-medium text-slate-400">Same-to-Same Pattern</span>
              </div>

              <div className="mt-4 flex gap-1.5 overflow-x-auto pb-1">
                {Object.entries(PATTERN_PREVIEWS).map(([key, item]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setPreviewKey(key)}
                    className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
                      previewKey === key
                        ? 'bg-mint-400 text-obsidian-950'
                        : 'bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="mt-4 rounded-2xl border border-white/10 bg-obsidian-850 p-4">
                <div className="text-[10px] font-bold uppercase tracking-wider text-mint-400">
                  {preview.tag}
                </div>
                <div className="mt-1 text-sm font-bold text-white">{preview.title}</div>
                <pre className="mt-3 overflow-x-auto rounded-xl bg-obsidian-950/90 p-3.5 font-mono text-[11.5px] leading-relaxed text-emerald-100">
                  {preview.code}
                </pre>
                <div className="mt-3 flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2 text-[11px] text-slate-200">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-mint-400" />
                  <span>{preview.note}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => (user ? onEnterDashboard() : onOpenAuth('signup'))}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-sage-600 py-3 text-xs font-bold text-white transition hover:bg-mint-400 hover:text-obsidian-950"
              >
                Practice Full {preview.label} Set Inside Arena
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </section>

        {/* WHY USE THIS WEBSITE */}
        <section id="why-use" className="space-y-8 scroll-mt-24">
          <div className="flex flex-col items-start justify-between gap-3 md:flex-row md:items-end">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-sage-600">
                Why Candidates Choose CapPrep AI
              </div>
              <h2 className="mt-1.5 text-3xl font-extrabold tracking-tight text-obsidian-900">
                Built Specifically to Remove Guesswork
              </h2>
            </div>
            <p className="max-w-md text-sm text-slate-600">
              Random YouTube playlists don&apos;t tell you where you lose marks. CapPrep AI simulates the exam, stores every RAG question, and coaches your exact weak spots.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {WHY_USE_FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="rounded-3xl border border-[#E3E7E0] bg-white p-6 shadow-card transition hover:-translate-y-0.5 hover:border-sage-300"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sage-50 text-sage-700">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-extrabold text-obsidian-900">{f.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* EXAM BLUEPRINT */}
        <section id="exam-pattern" className="space-y-8 scroll-mt-24">
          <div className="text-center">
            <div className="text-xs font-bold uppercase tracking-wider text-sage-600">
              Complete Syllabus Coverage
            </div>
            <h2 className="mt-1.5 text-3xl font-extrabold tracking-tight text-obsidian-900">
              All Real Capgemini Assessment Portions
            </h2>
            <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-600">
              Sign in once to unlock your two-part workspace: <strong>Overview &amp; Score Analytics</strong> on page one, and the full <strong>Exam Arena &amp; Lab</strong> on page two.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {EXAM_BLUEPRINT.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.num}
                  className="flex flex-col justify-between rounded-3xl border border-[#E3E7E0] bg-white p-6 shadow-card"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-obsidian-900 text-mint-400">
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="font-mono text-xs font-extrabold text-sage-600">
                        SECTION {item.num}
                      </span>
                    </div>
                    <h3 className="mt-4 text-lg font-extrabold text-obsidian-900">{item.name}</h3>
                    <div className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-sage-50 px-2.5 py-0.5 text-[11px] font-bold text-sage-700">
                      <Clock className="h-3 w-3" />
                      {item.format}
                    </div>
                    <p className="mt-3 text-xs leading-relaxed text-slate-600">{item.detail}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* HIRING TRACKS */}
        <section id="tracks" className="space-y-8 scroll-mt-24">
          <div className="text-center">
            <div className="text-xs font-bold uppercase tracking-wider text-sage-600">
              Role Readiness Benchmarks
            </div>
            <h2 className="mt-1.5 text-3xl font-extrabold tracking-tight text-obsidian-900">
              Target Your Capgemini Hiring Track
            </h2>
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            {HIRING_TRACKS.map((t) => (
              <div
                key={t.name}
                className={`rounded-3xl border p-7 ${
                  t.featured
                    ? 'border-obsidian-800 bg-obsidian-900 text-white shadow-elevated'
                    : 'border-[#E3E7E0] bg-white text-obsidian-900 shadow-card'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-lg font-extrabold">{t.name}</span>
                  <span
                    className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase ${
                      t.featured ? 'bg-mint-400 text-obsidian-950' : 'bg-sage-50 text-sage-700'
                    }`}
                  >
                    {t.badge}
                  </span>
                </div>
                <div className={`mt-2 font-mono text-3xl font-extrabold ${t.featured ? 'text-mint-400' : 'text-sage-600'}`}>
                  {t.pkg}
                </div>
                <ul className="mt-5 space-y-3 text-xs">
                  {t.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2.5">
                      <CheckCircle2 className={`mt-0.5 h-4 w-4 shrink-0 ${t.featured ? 'text-mint-400' : 'text-sage-600'}`} />
                      <span className={t.featured ? 'text-slate-200' : 'text-slate-600'}>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* RAG ARCHITECTURE CALLOUT */}
        <section className="flex flex-col items-start justify-between gap-6 rounded-3xl border border-[#CBE0D1] bg-sage-50 p-7 sm:p-9 lg:flex-row lg:items-center">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sage-700">
              <KeyRound className="h-4 w-4" />
              RAG GenAI Pipeline + Persistent Question Database
            </div>
            <h3 className="text-2xl font-extrabold text-obsidian-900">
              Every Question You Practice Is Stored, Indexed &amp; Searchable
            </h3>
            <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">
              Connect your Gemini API key once inside the dashboard. New Aptitude, Pseudocode, Debugging, and Coding problems are generated using Retrieval-Augmented Generation grounded in real Capgemini exam patterns — and saved automatically for review.
            </p>
          </div>
          <button
            type="button"
            onClick={() => (user ? onEnterDashboard() : onOpenAuth('signup'))}
            className="shrink-0 rounded-xl bg-obsidian-900 px-6 py-3.5 text-xs font-bold text-white transition hover:bg-sage-700"
          >
            Create Free Account &amp; Explore
          </button>
        </section>

        {/* FAQ */}
        <section id="faq" className="mx-auto max-w-3xl space-y-4 scroll-mt-24">
          <h2 className="text-center text-3xl font-extrabold tracking-tight text-obsidian-900">
            Frequently Asked Questions
          </h2>
          <div className="space-y-2.5 pt-2">
            {FAQS.map((f, i) => {
              const open = openFaq === i;
              return (
                <div
                  key={f.q}
                  className="overflow-hidden rounded-2xl border border-[#E3E7E0] bg-white shadow-card"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(open ? -1 : i)}
                    className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-bold text-obsidian-900"
                  >
                    <span>{f.q}</span>
                    {open ? (
                      <ChevronUp className="h-4 w-4 shrink-0 text-sage-600" />
                    ) : (
                      <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                    )}
                  </button>
                  {open && (
                    <div className="border-t border-[#EDF1EC] px-5 py-3.5 text-xs leading-relaxed text-slate-600">
                      {f.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="mt-10 border-t border-[#E3E7E0] bg-white py-7">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 text-xs text-slate-500 sm:px-6">
          <div>
            <strong className="text-obsidian-900">CapPrep AI</strong> — Independent Capgemini Exceller preparation simulator (not affiliated with Capgemini SE).
          </div>
          <div className="font-mono text-[11px] text-sage-700">
            RAG Database • Gemini API Key Ready • Real Exam Patterns
          </div>
        </div>
      </footer>
    </div>
  );
}
