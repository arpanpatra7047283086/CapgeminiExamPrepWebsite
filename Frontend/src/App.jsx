import React, { useEffect, useRef, useState } from 'react';
import {
  Sparkles,
  LayoutDashboard,
  Gamepad2,
  Database,
  KeyRound,
  Server,
  Home,
  LogOut,
  RotateCcw,
  ChevronUp,
  Menu,
  X,
  Lock,
  LogIn,
  UserPlus,
  Crown,
} from 'lucide-react';
import HomePage from './components/HomePage.jsx';
import DashboardOverview from './components/DashboardOverview.jsx';
import ExamArena from './components/ExamArena.jsx';
import PublicLeaderboard from './components/PublicLeaderboard.jsx';
import AuthModal from './components/AuthModal.jsx';
import ApiKeyModal from './components/ApiKeyModal.jsx';
import ClusterSettingsModal from './components/ClusterSettingsModal.jsx';
import RagQuestionBankDrawer from './components/RagQuestionBankDrawer.jsx';
import LoadingBuffer from './components/LoadingBuffer.jsx';
import {
  loadClusterConfig,
  getStoredAuthToken,
  getStoredAuthUser,
  clearAuthSession,
  apiRequest,
} from './lib/roundRobinClient.js';
import {
  loadUserLevels,
  saveUserLevels,
  clearUserLevels,
} from './lib/levelProgress.js';

const SCORES_KEY_PREFIX = 'capprep_scores_v1_';

function parseLocation() {
  const clean = (window.location.pathname || '/').replace(/\/+$/, '') || '/';
  if (clean === '/' || clean === '/home') return { view: 'home', arenaModule: 'aptitude' };
  if (clean === '/leaderboard') return { view: 'leaderboard', arenaModule: 'aptitude' };
  if (clean === '/dashboard') return { view: 'overview', arenaModule: 'aptitude' };
  if (clean === '/arena') return { view: 'arena', arenaModule: 'aptitude' };
  if (clean.startsWith('/arena/')) {
    const mod = clean.slice('/arena/'.length);
    const valid = ['aptitude', 'cognitive', 'ai-coding', 'debugging', 'english', 'adaptive'];
    return { view: 'arena', arenaModule: valid.includes(mod) ? mod : 'aptitude' };
  }
  if (clean.startsWith('/round/')) {
    const mod = clean.slice('/round/'.length);
    const mapped = mod === 'technical' ? 'aptitude' : mod;
    const valid = ['aptitude', 'cognitive', 'ai-coding', 'debugging', 'english', 'adaptive'];
    return { view: 'arena', arenaModule: valid.includes(mapped) ? mapped : 'aptitude' };
  }
  return { view: 'home', arenaModule: 'aptitude' };
}

function loadUserScores(userId) {
  if (!userId) return {};
  try {
    const saved = localStorage.getItem(`${SCORES_KEY_PREFIX}${userId}`);
    return saved ? JSON.parse(saved) : {};
  } catch {
    return {};
  }
}

export default function App() {
  const initialRoute = parseLocation();
  const [view, setView] = useState(initialRoute.view); // 'home' | 'overview' | 'arena'
  const [arenaModule, setArenaModule] = useState(initialRoute.arenaModule);
  const [bootLoading, setBootLoading] = useState(true);
  const [user, setUser] = useState(() => getStoredAuthUser());
  const [authModal, setAuthModal] = useState({ open: false, mode: 'login', reason: '' });
  const [pendingDest, setPendingDest] = useState(null);

  const [scores, setScores] = useState(() => loadUserScores(getStoredAuthUser()?.id));
  const [levelsMap, setLevelsMap] = useState(() => loadUserLevels(getStoredAuthUser()?.id));
  const [analytics, setAnalytics] = useState(null);
  const [ragStats, setRagStats] = useState(null);
  const [aiMode, setAiMode] = useState('demo-fallback');

  const [apiKeyOpen, setApiKeyOpen] = useState(false);
  const [clusterOpen, setClusterOpen] = useState(false);
  const [ragBankOpen, setRagBankOpen] = useState(false);
  const [clusterCfg, setClusterCfg] = useState(loadClusterConfig);

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileRef = useRef(null);

  const refreshBackendData = async () => {
    try {
      const [statsRes, analyticsRes] = await Promise.all([
        apiRequest('/api/rag/stats').catch(() => null),
        getStoredAuthToken() ? apiRequest('/api/analytics/me').catch(() => null) : Promise.resolve(null),
      ]);
      if (statsRes?.ok) {
        setRagStats(statsRes.stats || null);
        setAiMode(statsRes.aiMode || 'demo-fallback');
      }
      if (analyticsRes?.ok) {
        setAnalytics(analyticsRes.analytics || null);
      }
    } catch {
      // keep existing UI state gracefully
    }
  };

  useEffect(() => {
    let active = true;
    const minDelay = new Promise((resolve) => setTimeout(resolve, 420));
    const token = getStoredAuthToken();

    const sessionCheck = token
      ? apiRequest('/api/auth/me')
          .then((res) => {
            if (active && res?.ok && res?.user) {
              setUser(res.user);
              setScores(loadUserScores(res.user.id));
              setLevelsMap(loadUserLevels(res.user.id));
            }
          })
          .catch(() => {})
      : Promise.resolve();

    Promise.all([minDelay, sessionCheck, refreshBackendData()]).finally(() => {
      if (active) setBootLoading(false);
    });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onPop = () => {
      const parsed = parseLocation();
      setView(parsed.view);
      setArenaModule(parsed.arenaModule);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    const handler = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const pushRoute = (nextView, nextArenaMod = arenaModule) => {
    setView(nextView);
    setArenaModule(nextArenaMod);
    const path =
      nextView === 'home'
        ? '/'
        : nextView === 'leaderboard'
          ? '/leaderboard'
          : nextView === 'overview'
            ? '/dashboard'
            : `/arena/${nextArenaMod}`;
    if (window.location.pathname !== path) {
      window.history.pushState({ view: nextView, arenaModule: nextArenaMod }, '', path);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setMobileSidebarOpen(false);
  };

  const openAuth = (mode = 'login', reason = '') => {
    setAuthModal({ open: true, mode, reason });
  };

  const navigateProtected = (targetView, targetArenaMod = arenaModule) => {
    if (!user) {
      setPendingDest({ view: targetView, arenaModule: targetArenaMod });
      openAuth('login', 'Sign in or create an account to open your dashboard and Exam Arena.');
      return;
    }
    pushRoute(targetView, targetArenaMod);
  };

  const handleAuthSuccess = async (signedInUser) => {
    setUser(signedInUser);
    setScores(loadUserScores(signedInUser.id));
    setLevelsMap(loadUserLevels(signedInUser.id));
    setAuthModal({ open: false, mode: 'login', reason: '' });

    const dest = pendingDest || { view: 'overview', arenaModule: 'aptitude' };
    setPendingDest(null);
    pushRoute(dest.view, dest.arenaModule);
    await refreshBackendData();
  };

  const handleLogout = () => {
    apiRequest('/api/auth/logout', { method: 'POST' }).catch(() => {});
    clearAuthSession();
    setUser(null);
    setScores({});
    setLevelsMap({});
    setAnalytics(null);
    setProfileMenuOpen(false);
    pushRoute('home');
  };

  const handleScoreUpdate = (moduleId, score, level = 'Easy', extra = {}) => {
    if (!user?.id) return;
    const clamped = Math.min(100, Math.max(0, Math.round(Number(score) || 0)));

    setScores((prev) => {
      const next = { ...prev, [moduleId]: Math.max(prev[moduleId] || 0, clamped) };
      localStorage.setItem(`${SCORES_KEY_PREFIX}${user.id}`, JSON.stringify(next));
      return next;
    });

    setLevelsMap((prev) => {
      const mappedLevelRound = moduleId === 'aptitude' ? 'technical' : moduleId;
      const prevRound = prev[mappedLevelRound] || {};
      const prevBest = typeof prevRound[level] === 'number' ? prevRound[level] : -1;
      const next = {
        ...prev,
        [mappedLevelRound]: { ...prevRound, [level]: Math.max(prevBest, clamped) },
      };
      saveUserLevels(user.id, next);
      return next;
    });

    // Save attempt to persistent backend database for real concentration analytics
    apiRequest('/api/attempts', {
      method: 'POST',
      body: {
        moduleId,
        subType: extra.subType || 'general',
        topic: extra.topic || extra.subType || moduleId,
        difficulty: level,
        score: clamped,
        correctCount: extra.correctCount || 0,
        totalCount: extra.totalCount || 0,
        timeSpentSec: extra.timeSpentSec || 0,
        weakTopics: extra.weakTopics || [],
        questionId: extra.questionId || null,
      },
    })
      .then((res) => {
        if (res?.ok && res?.analytics) {
          setAnalytics(res.analytics);
          if (res.analytics.dbStats) setRagStats(res.analytics.dbStats);
        }
      })
      .catch(() => {});
  };

  const resetProgress = () => {
    if (!user?.id) return;
    setScores({});
    setLevelsMap({});
    localStorage.removeItem(`${SCORES_KEY_PREFIX}${user.id}`);
    clearUserLevels(user.id);
    setProfileMenuOpen(false);
  };

  const initials = (user?.name || 'C')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const enabledBackendCount = (clusterCfg.backendUrls || []).filter(
    (u) => !(clusterCfg.disabledUrls || []).includes(u)
  ).length;

  if (bootLoading) {
    return (
      <LoadingBuffer
        fullScreen
        title="Loading CapPrep AI..."
        subtitle="Preparing your Capgemini Exceller dashboard & RAG database."
        steps={['Checking session...', 'Loading RAG Question Bank...', 'Ready!']}
      />
    );
  }

  // PUBLIC LANDING PAGE (/)
  if (view === 'home') {
    return (
      <>
        <HomePage
          user={user}
          onOpenAuth={(mode) => openAuth(mode)}
          onEnterDashboard={() => navigateProtected('overview')}
          onOpenLeaderboard={() => pushRoute('leaderboard')}
        />
        <AuthModal
          open={authModal.open}
          initialMode={authModal.mode}
          reasonMessage={authModal.reason}
          onClose={() => setAuthModal((prev) => ({ ...prev, open: false }))}
          onSuccess={handleAuthSuccess}
        />
      </>
    );
  }

  // PUBLIC LEADERBOARD PAGE (/leaderboard) — viewable by ANYONE, logged in or not!
  if (view === 'leaderboard' && !user) {
    return <PublicLeaderboard standalone onBackHome={() => pushRoute('home')} />;
  }

  // AUTH GATE IF VISITING /dashboard OR /arena DIRECTLY WHILE LOGGED OUT
  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas-fresh p-6">
        <div className="w-full max-w-md rounded-3xl border border-[#DCE3DD] bg-white p-8 text-center shadow-card">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-obsidian-900 text-mint-400">
            <Lock className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-xl font-extrabold text-obsidian-900">
            Sign In to Open Your Dashboard
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-slate-600">
            Create a free account or log in to access your Performance Overview, RAG Question Database, Cognitive Games, AI Coding Lab &amp; Debugging Arena.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => openAuth('login')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-obsidian-900 px-5 py-2.5 text-xs font-bold text-mint-400 hover:bg-sage-700 hover:text-white"
            >
              <LogIn className="h-3.5 w-3.5" />
              Login
            </button>
            <button
              type="button"
              onClick={() => openAuth('signup')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4DDD6] bg-white px-5 py-2.5 text-xs font-bold text-obsidian-900 hover:bg-sage-50"
            >
              <UserPlus className="h-3.5 w-3.5" />
              Create Account
            </button>
          </div>
          <button
            type="button"
            onClick={() => pushRoute('home')}
            className="mt-4 text-xs font-semibold text-sage-700 hover:underline"
          >
            ← Back to Home Page
          </button>
        </div>
        <AuthModal
          open={authModal.open}
          initialMode={authModal.mode}
          reasonMessage={authModal.reason}
          onClose={() => setAuthModal((prev) => ({ ...prev, open: false }))}
          onSuccess={handleAuthSuccess}
        />
      </div>
    );
  }

  // AUTHENTICATED DASHBOARD SHELL (Dark Obsidian Left Sidebar + Fresh Light Main Area)
  const SidebarContent = (
    <div className="flex h-full flex-col justify-between bg-obsidian-900 p-4 text-white">
      <div className="space-y-6">
        {/* Brand Block */}
        <button
          type="button"
          onClick={() => pushRoute('home')}
          className="flex w-full items-center gap-3 rounded-2xl px-1.5 py-1 text-left transition hover:bg-white/5"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-obsidian-900 shadow-sm">
            <Sparkles className="h-5 w-5 text-sage-700" />
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-extrabold leading-tight text-white">
              CapPrep AI
            </div>
            <div className="truncate text-[11px] font-medium text-mint-400">
              Capgemini Exceller Lab
            </div>
          </div>
        </button>

        {/* WORKSPACE: 2 Clean Primary Pages */}
        <div>
          <div className="px-2 pb-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Workspace
          </div>
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => pushRoute('overview')}
              className={`flex w-full items-center gap-3 rounded-2xl p-2.5 text-left transition ${
                view === 'overview'
                  ? 'sidebar-pill-active text-obsidian-950'
                  : 'text-slate-200 hover:bg-white/5'
              }`}
            >
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                  view === 'overview' ? 'bg-obsidian-950 text-mint-400' : 'bg-white text-obsidian-900'
                }`}
              >
                <LayoutDashboard className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-xs font-extrabold">Overview &amp; Scores</span>
                <span
                  className={`block truncate text-[10px] font-medium ${
                    view === 'overview' ? 'text-obsidian-900/80' : 'text-slate-400'
                  }`}
                >
                  Performance &amp; focus plan
                </span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => pushRoute('arena', arenaModule)}
              className={`flex w-full items-center gap-3 rounded-2xl p-2.5 text-left transition ${
                view === 'arena'
                  ? 'sidebar-pill-active text-obsidian-950'
                  : 'text-slate-200 hover:bg-white/5'
              }`}
            >
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                  view === 'arena' ? 'bg-obsidian-950 text-mint-400' : 'bg-white text-obsidian-900'
                }`}
              >
                <Gamepad2 className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-xs font-extrabold">Exam Arena &amp; Lab</span>
                <span
                  className={`block truncate text-[10px] font-medium ${
                    view === 'arena' ? 'text-obsidian-900/80' : 'text-slate-400'
                  }`}
                >
                  Games • Aptitude • Code • Debug
                </span>
              </span>
            </button>
          </div>
        </div>

        {/* Tools & RAG Controls */}
        <div className="border-t border-white/10 pt-5">
          <div className="px-2 pb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            RAG &amp; Tools
          </div>
          <div className="space-y-1 text-xs">
            <button
              type="button"
              onClick={() => pushRoute('leaderboard')}
              className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 font-medium transition ${
                view === 'leaderboard'
                  ? 'bg-amber-400/20 text-amber-300 font-bold'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Crown className="h-4 w-4 text-amber-400" />
              Public Leaderboard
            </button>

            <button
              type="button"
              onClick={() => {
                setRagBankOpen(true);
                setMobileSidebarOpen(false);
              }}
              className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 font-medium text-slate-300 transition hover:bg-white/5 hover:text-white"
            >
              <span className="inline-flex items-center gap-2.5">
                <Database className="h-4 w-4 text-mint-400" />
                RAG Question DB
              </span>
              <span className="rounded-md bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-mint-300">
                {ragStats?.totalQuestions ?? 0}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setApiKeyOpen(true);
                setMobileSidebarOpen(false);
              }}
              className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 font-medium text-slate-300 transition hover:bg-white/5 hover:text-white"
            >
              <span className="inline-flex items-center gap-2.5">
                <KeyRound className="h-4 w-4 text-mint-400" />
                API Key &amp; RAG
              </span>
              <span className={`h-2 w-2 rounded-full ${aiMode === 'live-gemini' ? 'bg-mint-400' : 'bg-amber-400'}`} />
            </button>

            <button
              type="button"
              onClick={() => {
                setClusterOpen(true);
                setMobileSidebarOpen(false);
              }}
              className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 font-medium text-slate-300 transition hover:bg-white/5 hover:text-white"
            >
              <span className="inline-flex items-center gap-2.5">
                <Server className="h-4 w-4 text-slate-400" />
                Backend Nodes
              </span>
              <span className="font-mono text-[10px] text-slate-400">{enabledBackendCount}</span>
            </button>

            <button
              type="button"
              onClick={() => pushRoute('home')}
              className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 font-medium text-slate-300 transition hover:bg-white/5 hover:text-white"
            >
              <Home className="h-4 w-4 text-slate-400" />
              Home Page
            </button>
          </div>
        </div>
      </div>

      {/* Bottom User Profile Card */}
      <div className="relative border-t border-white/10 pt-3" ref={profileRef}>
        {profileMenuOpen && (
          <div className="absolute bottom-16 left-0 right-0 overflow-hidden rounded-2xl border border-white/10 bg-obsidian-850 p-1.5 text-xs shadow-2xl">
            <button
              type="button"
              onClick={() => {
                setProfileMenuOpen(false);
                setApiKeyOpen(true);
              }}
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 font-medium text-slate-200 hover:bg-white/10"
            >
              <KeyRound className="h-3.5 w-3.5 text-mint-400" />
              Manage Gemini API Key
            </button>
            <button
              type="button"
              onClick={resetProgress}
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 font-medium text-slate-200 hover:bg-white/10"
            >
              <RotateCcw className="h-3.5 w-3.5 text-amber-400" />
              Reset Local Scores
            </button>
            <div className="my-1 border-t border-white/10" />
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 font-bold text-rose-400 hover:bg-rose-500/15"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => setProfileMenuOpen((v) => !v)}
          className="flex w-full items-center justify-between gap-2.5 rounded-2xl p-2 text-left transition hover:bg-white/5"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-mint-300 text-xs font-extrabold text-obsidian-950">
              {initials}
            </span>
            <div className="min-w-0">
              <div className="truncate text-xs font-bold text-white">{user.name}</div>
              <div className="truncate text-[10px] text-slate-400">{user.email}</div>
            </div>
          </div>
          <ChevronUp className={`h-4 w-4 shrink-0 text-slate-400 transition ${profileMenuOpen ? 'rotate-180' : ''}`} />
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas-fresh text-[#131B17]">
      {/* Mobile Top Bar */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-[#DCE3DD] bg-obsidian-900 px-4 py-3 text-white lg:hidden">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-sage-700">
            <Sparkles className="h-4 w-4" />
          </div>
          <span className="text-sm font-extrabold">CapPrep AI</span>
        </div>
        <button
          type="button"
          onClick={() => setMobileSidebarOpen((v) => !v)}
          className="rounded-lg bg-white/10 p-2 text-white"
        >
          {mobileSidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      <div className="flex min-h-screen">
        {/* Fixed Desktop Left Sidebar */}
        <aside className="sticky top-0 hidden h-screen w-[256px] shrink-0 lg:block">
          {SidebarContent}
        </aside>

        {/* Mobile Drawer Sidebar */}
        {mobileSidebarOpen && (
          <div className="fixed inset-0 z-40 flex lg:hidden">
            <div className="h-full w-[264px] shrink-0 shadow-2xl">{SidebarContent}</div>
            <div
              className="flex-1 bg-obsidian-950/60 backdrop-blur-sm"
              onClick={() => setMobileSidebarOpen(false)}
            />
          </div>
        )}

        {/* Main Clean Workspace Canvas */}
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-8 sm:py-8">
          <div className="mx-auto max-w-[1260px]">
            {view === 'overview' && (
              <DashboardOverview
                user={user}
                scores={scores}
                levelsMap={levelsMap}
                analytics={analytics}
                ragStats={ragStats}
                aiMode={aiMode}
                onRefreshData={refreshBackendData}
                onLaunchArena={(mod) => pushRoute('arena', mod || 'aptitude')}
                onOpenApiKeyModal={() => setApiKeyOpen(true)}
                onOpenRagBank={() => setRagBankOpen(true)}
              />
            )}

            {view === 'leaderboard' && <PublicLeaderboard />}

            {view === 'arena' && (
              <ExamArena
                activeModule={arenaModule}
                onSelectModule={(mod) => pushRoute('arena', mod)}
                scores={scores}
                levelsMap={levelsMap}
                ragStats={ragStats}
                onScoreUpdate={handleScoreUpdate}
                onAttemptSaved={refreshBackendData}
                onOpenRagBank={() => setRagBankOpen(true)}
                onOpenApiKeyModal={() => setApiKeyOpen(true)}
                onViewLeaderboard={() => pushRoute('leaderboard')}
              />
            )}
          </div>
        </main>
      </div>

      {/* Modals & Drawers */}
      <ApiKeyModal
        open={apiKeyOpen}
        onClose={() => setApiKeyOpen(false)}
        onUpdated={refreshBackendData}
      />
      <ClusterSettingsModal
        open={clusterOpen}
        onClose={() => setClusterOpen(false)}
        onConfigChange={(next) => setClusterCfg(next)}
      />
      <RagQuestionBankDrawer
        open={ragBankOpen}
        onClose={() => setRagBankOpen(false)}
        onPracticeModule={(mod) => pushRoute('arena', mod)}
      />
      <AuthModal
        open={authModal.open}
        initialMode={authModal.mode}
        reasonMessage={authModal.reason}
        onClose={() => setAuthModal((prev) => ({ ...prev, open: false }))}
        onSuccess={handleAuthSuccess}
      />
    </div>
  );
}
