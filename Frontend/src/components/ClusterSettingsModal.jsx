import React, { useEffect, useState } from 'react';
import {
  X,
  Server,
  Plus,
  Trash2,
  RefreshCw,
  CheckCircle2,
  XCircle,
  KeyRound,
  Activity,
  ArrowRightLeft,
  UploadCloud,
  Power,
} from 'lucide-react';
import {
  loadClusterConfig,
  saveClusterConfig,
  normalizeUrl,
  probeBackendDirect,
  fetchLbStatus,
  syncBackendsToLb,
  getTraceHistory,
} from '../lib/roundRobinClient.js';

export default function ClusterSettingsModal({ open, onClose, onConfigChange }) {
  const [cfg, setCfg] = useState(loadClusterConfig);
  const [newUrl, setNewUrl] = useState('');
  const [probing, setProbing] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [notice, setNotice] = useState(null);
  const [nodeHealth, setNodeHealth] = useState({});
  const [lbState, setLbState] = useState(null);
  const [traces, setTraces] = useState(getTraceHistory());

  const showNotice = (type, text) => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 4000);
  };

  const runHealthProbe = async (currentCfg = cfg) => {
    setProbing(true);
    try {
      const [lbRes, ...nodeResults] = await Promise.all([
        fetchLbStatus(currentCfg.loadBalancerUrl),
        ...currentCfg.backendUrls.map((u) => probeBackendDirect(u)),
      ]);
      setLbState(lbRes);
      const map = {};
      nodeResults.forEach((r) => {
        map[r.url] = r;
      });
      setNodeHealth(map);
      setTraces(getTraceHistory());
    } finally {
      setProbing(false);
    }
  };

  useEffect(() => {
    if (open) {
      const fresh = loadClusterConfig();
      setCfg(fresh);
      setTraces(getTraceHistory());
      runHealthProbe(fresh);
    }
  }, [open]);

  if (!open) return null;

  const updateAndPersist = (next) => {
    setCfg(next);
    saveClusterConfig(next);
    if (onConfigChange) onConfigChange(next);
  };

  const handleAddUrl = async (e) => {
    e.preventDefault();
    const clean = normalizeUrl(newUrl);
    if (!clean) return;
    if (cfg.backendUrls.includes(clean)) {
      showNotice('warn', 'That backend URL is already in your pool.');
      return;
    }
    const next = { ...cfg, backendUrls: [...cfg.backendUrls, clean] };
    updateAndPersist(next);
    setNewUrl('');
    const result = await probeBackendDirect(clean);
    setNodeHealth((prev) => ({ ...prev, [clean]: result }));
    showNotice('ok', `Added ${clean} (${result.status}).`);
  };

  const handleRemoveUrl = (url) => {
    if (cfg.backendUrls.length <= 1) {
      showNotice('warn', 'Keep at least one backend URL in the pool.');
      return;
    }
    const next = {
      ...cfg,
      backendUrls: cfg.backendUrls.filter((u) => u !== url),
      disabledUrls: cfg.disabledUrls.filter((u) => u !== url),
    };
    updateAndPersist(next);
  };

  const handleToggleEnabled = (url) => {
    const isDisabled = cfg.disabledUrls.includes(url);
    const next = {
      ...cfg,
      disabledUrls: isDisabled
        ? cfg.disabledUrls.filter((u) => u !== url)
        : [...cfg.disabledUrls, url],
    };
    updateAndPersist(next);
  };

  const handleSyncToLb = async () => {
    const enabled = cfg.backendUrls.filter((u) => !cfg.disabledUrls.includes(u));
    if (enabled.length === 0) {
      showNotice('warn', 'Enable at least one backend URL before syncing.');
      return;
    }
    setSyncing(true);
    try {
      await syncBackendsToLb(cfg.loadBalancerUrl, enabled);
      showNotice('ok', `Synced ${enabled.length} backend URL(s) to LoadBalancer successfully!`);
      await runHealthProbe(cfg);
    } catch (err) {
      showNotice('error', `Sync failed: ${err.message}`);
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
              <ArrowRightLeft className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Multi-Backend Round-Robin & Load Balancer
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Add multiple Backend links, sync to LoadBalancer, and inspect Gemini 3-key failover health
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          {notice && (
            <div
              className={`rounded-xl border px-4 py-2.5 text-sm font-medium ${
                notice.type === 'ok'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : notice.type === 'error'
                    ? 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300'
                    : 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
              }`}
            >
              {notice.text}
            </div>
          )}

          {/* Routing Mode Selector */}
          <div className="grid gap-3 md:grid-cols-2">
            <button
              type="button"
              onClick={() => updateAndPersist({ ...cfg, routingMode: 'loadbalancer' })}
              className={`rounded-xl border p-4 text-left transition ${
                cfg.routingMode === 'loadbalancer'
                  ? 'border-brand-500 bg-brand-50/70 ring-2 ring-brand-500/20 dark:bg-brand-950/30'
                  : 'border-slate-200 hover:border-slate-300 dark:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-900 dark:text-white">
                  LoadBalancer Proxy Mode
                </span>
                <span className="rounded-full bg-brand-600 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                  Recommended
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Frontend → LoadBalancer (:4000) → Round-Robin across all healthy backend nodes with automatic failover.
              </p>
            </button>

            <button
              type="button"
              onClick={() => updateAndPersist({ ...cfg, routingMode: 'direct-rr' })}
              className={`rounded-xl border p-4 text-left transition ${
                cfg.routingMode === 'direct-rr'
                  ? 'border-brand-500 bg-brand-50/70 ring-2 ring-brand-500/20 dark:bg-brand-950/30'
                  : 'border-slate-200 hover:border-slate-300 dark:border-slate-700'
              }`}
            >
              <div className="font-semibold text-slate-900 dark:text-white">
                Direct Frontend Round-Robin
              </div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Browser directly rotates requests across every enabled backend URL below (skips offline nodes automatically).
              </p>
            </button>
          </div>

          {/* LoadBalancer URL Bar */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-950/50">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="min-w-[260px] flex-1">
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                  LoadBalancer Endpoint URL
                </label>
                <input
                  type="text"
                  value={cfg.loadBalancerUrl}
                  onChange={(e) => updateAndPersist({ ...cfg, loadBalancerUrl: e.target.value })}
                  placeholder="http://localhost:4000"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSyncToLb}
                  disabled={syncing}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:opacity-60"
                >
                  <UploadCloud className="h-4 w-4" />
                  {syncing ? 'Syncing...' : 'Sync Pool to LB'}
                </button>
                <button
                  type="button"
                  onClick={() => runHealthProbe(cfg)}
                  disabled={probing}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <RefreshCw className={`h-4 w-4 ${probing ? 'animate-spin' : ''}`} />
                  Probe All
                </button>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-4 text-xs">
              <span className="inline-flex items-center gap-1.5">
                {lbState?.ok ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                ) : (
                  <XCircle className="h-4 w-4 text-rose-500" />
                )}
                <strong>LB Status:</strong>{' '}
                {lbState?.ok
                  ? `Online (${lbState.latencyMs}ms) • ${lbState.data?.healthyCount}/${lbState.data?.totalCount} nodes healthy • ${lbState.data?.stats?.totalProxied || 0} proxied`
                  : lbState?.error || 'Not probed yet'}
              </span>
            </div>
          </div>

          {/* Add Backend URL Form */}
          <div>
            <h3 className="mb-2 text-sm font-bold text-slate-900 dark:text-white">
              Backend Nodes Pool ({cfg.backendUrls.length} configured)
            </h3>
            <form onSubmit={handleAddUrl} className="mb-3 flex gap-2">
              <input
                type="text"
                value={newUrl}
                onChange={(e) => setNewUrl(e.target.value)}
                placeholder="https://my-backend-4.onrender.com or http://localhost:5004"
                className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-900"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900"
              >
                <Plus className="h-4 w-4" />
                Add Backend
              </button>
            </form>

            {/* Backend Cards */}
            <div className="space-y-2.5">
              {cfg.backendUrls.map((url, idx) => {
                const probe = nodeHealth[normalizeUrl(url)];
                const isDisabled = cfg.disabledUrls.includes(url);
                const keys = probe?.health?.geminiKeys;
                return (
                  <div
                    key={url}
                    className={`rounded-xl border p-3.5 transition ${
                      isDisabled
                        ? 'border-slate-200 bg-slate-50 opacity-60 dark:border-slate-800 dark:bg-slate-950/30'
                        : probe?.status === 'healthy'
                          ? 'border-emerald-200 bg-emerald-50/30 dark:border-emerald-900/60 dark:bg-emerald-950/20'
                          : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 font-mono text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          #{idx + 1}
                        </span>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-sm font-semibold text-slate-900 dark:text-white">
                              {url}
                            </span>
                            {probe?.status === 'healthy' ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                Healthy • {probe.latencyMs}ms
                              </span>
                            ) : probe?.status === 'offline' ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-700 dark:bg-rose-900/40 dark:text-rose-300">
                                <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                                Offline
                              </span>
                            ) : (
                              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-500 dark:bg-slate-800">
                                Unknown
                              </span>
                            )}
                          </div>
                          {probe?.health && (
                            <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
                              <span className="inline-flex items-center gap-1">
                                <Server className="h-3 w-3" /> {probe.health.nodeId}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <KeyRound className="h-3 w-3" />
                                {keys?.configuredCount || 0} Gemini key(s) ({keys?.aiMode || 'demo-fallback'})
                              </span>
                              <span className="font-mono">
                                {probe.health.models?.generation} • {probe.health.models?.embedding}
                              </span>
                              <span>Req: {probe.health.requestsServed}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleToggleEnabled(url)}
                          className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                            isDisabled
                              ? 'border-slate-300 bg-white text-slate-600'
                              : 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                          }`}
                          title={isDisabled ? 'Enable node' : 'Disable node'}
                        >
                          <Power className="inline h-3.5 w-3.5 mr-1" />
                          {isDisabled ? 'Disabled' : 'Active'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveUrl(url)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                          title="Remove backend"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {/* Gemini 3-Key Failover Slots */}
                    {keys?.slots?.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-slate-200/70 pt-2.5 dark:border-slate-800">
                        {keys.slots.map((s) => (
                          <div
                            key={s.slot}
                            className={`rounded-md border px-2 py-1 font-mono text-[10px] ${
                              s.status === 'cooldown' || s.status === 'rate-limited'
                                ? 'border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
                                : s.status === 'error'
                                  ? 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300'
                                  : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                            }`}
                          >
                            Key #{s.slot} ({s.masked}) • {s.status} • {s.successes} ok / {s.failures} fail
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Live Round-Robin Routing Trace */}
          <div>
            <h3 className="mb-2 flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
              <Activity className="h-4 w-4 text-brand-600" />
              Live Round-Robin Routing Trace
            </h3>
            <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200 bg-slate-950 p-3 font-mono text-[11px] text-slate-300 dark:border-slate-800">
              {traces.length === 0 ? (
                <div className="text-slate-500">
                  No requests routed yet. Generate a question or run AI chat to watch Round-Robin rotation live!
                </div>
              ) : (
                traces.map((t) => (
                  <div key={t.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/70 py-1.5 last:border-0">
                    <div className="flex items-center gap-2">
                      <span className="text-slate-500">{t.time}</span>
                      <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${t.ok ? 'bg-emerald-900/50 text-emerald-300' : 'bg-rose-900/50 text-rose-300'}`}>
                        {t.mode}
                      </span>
                      <span className="text-sky-300">{t.method} {t.path}</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-400">
                      <span className="text-white">{t.backend}</span>
                      {t.keySlot && <span className="text-amber-300">Key #{t.keySlot}</span>}
                      <span>{t.latencyMs}ms</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
