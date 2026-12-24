import React, { useEffect, useState } from 'react';
import {
  X,
  KeyRound,
  Database,
  CheckCircle2,
  Trash2,
  Sparkles,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { apiRequest } from '../lib/roundRobinClient.js';

export default function ApiKeyModal({ open, onClose, onUpdated }) {
  const [status, setStatus] = useState(null);
  const [dbStats, setDbStats] = useState(null);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [modelInput, setModelInput] = useState('gemini-2.5-flash');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  const loadStatus = async () => {
    setBusy(true);
    try {
      const [cfgRes, statsRes] = await Promise.all([
        apiRequest('/api/config/gemini-status'),
        apiRequest('/api/rag/stats'),
      ]);
      if (cfgRes?.ok) {
        setStatus(cfgRes);
        setModelInput(cfgRes.generationModel || 'gemini-2.5-flash');
      }
      if (statsRes?.ok) setDbStats(statsRes.stats);
    } catch (err) {
      setNotice({ type: 'error', text: err.message || 'Could not reach backend.' });
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (open) {
      setNotice(null);
      loadStatus();
    }
  }, [open]);

  if (!open) return null;

  const handleSave = async (e) => {
    e.preventDefault();
    if (!apiKeyInput.trim() && !modelInput.trim()) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await apiRequest('/api/config/gemini-key', {
        method: 'POST',
        body: {
          apiKey: apiKeyInput.trim() || undefined,
          generationModel: modelInput.trim() || undefined,
        },
      });
      if (!res?.ok) throw new Error(res?.error || 'Failed to save key.');
      setApiKeyInput('');
      setNotice({ type: 'ok', text: res.message || 'Saved! Live RAG GenAI is active.' });
      await loadStatus();
      if (onUpdated) onUpdated();
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const handleClearRuntime = async () => {
    setBusy(true);
    setNotice(null);
    try {
      await apiRequest('/api/config/gemini-key', { method: 'DELETE' });
      setNotice({ type: 'ok', text: 'Runtime keys cleared. Falling back to .env keys or seeded RAG DB.' });
      await loadStatus();
      if (onUpdated) onUpdated();
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian-950/65 p-4 backdrop-blur-sm">
      <div className="animate-fade-in w-full max-w-lg overflow-hidden rounded-3xl border border-[#DCE3DD] bg-white shadow-2xl">
        {/* Header */}
        <div className="relative bg-obsidian-900 px-6 py-5 text-white">
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 rounded-xl p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-mint-400/30 bg-mint-400/10 px-2.5 py-0.5 text-[11px] font-semibold text-mint-400">
            <KeyRound className="h-3 w-3" />
            RAG GenAI API Key Configuration
          </div>
          <h2 className="mt-2 text-lg font-extrabold">Connect Gemini API Key &amp; RAG Database</h2>
          <p className="mt-0.5 text-xs text-slate-300">
            Questions generated via your API key are embedded with <span className="font-mono text-mint-300">gemini-embedding-001</span> and stored permanently in your local database.
          </p>
        </div>

        <div className="space-y-4 p-6">
          {/* Live Status Summary */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl border border-[#DDE7DF] bg-sage-50 p-3">
              <div className="text-[10px] font-bold uppercase text-sage-700">AI Mode</div>
              <div className="mt-1 text-xs font-extrabold text-obsidian-900">
                {status?.aiMode === 'live-gemini' ? 'Live Gemini' : 'Seeded RAG'}
              </div>
              <div className="text-[10px] text-sage-600">{status?.totalActiveKeys || 0} key(s) active</div>
            </div>
            <div className="rounded-2xl border border-[#DDE7DF] bg-sage-50 p-3">
              <div className="text-[10px] font-bold uppercase text-sage-700">Stored Q&apos;s</div>
              <div className="mt-1 font-mono text-sm font-extrabold text-obsidian-900">
                {dbStats?.totalQuestions ?? '—'}
              </div>
              <div className="text-[10px] text-sage-600">{dbStats?.genaiStoredCount ?? 0} GenAI created</div>
            </div>
            <div className="rounded-2xl border border-[#DDE7DF] bg-sage-50 p-3">
              <div className="text-[10px] font-bold uppercase text-sage-700">Embeddings</div>
              <div className="mt-1 font-mono text-sm font-extrabold text-obsidian-900">
                {dbStats?.embeddedCount ?? 0}
              </div>
              <div className="text-[10px] text-sage-600">Vector indexed</div>
            </div>
          </div>

          {notice && (
            <div
              className={`flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
                notice.type === 'ok'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-rose-200 bg-rose-50 text-rose-700'
              }`}
            >
              {notice.type === 'ok' ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <span>{notice.text}</span>
            </div>
          )}

          {/* Add Key Form */}
          <form onSubmit={handleSave} className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Gemini API Key (saved locally on backend, gitignored)
              </label>
              <input
                type="password"
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                placeholder="AIzaSy... (paste your key here)"
                className="w-full rounded-xl border border-[#D8DFD9] bg-[#FAFBF9] px-3.5 py-2.5 font-mono text-xs text-slate-900 outline-none focus:border-sage-600 focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Generation Model
              </label>
              <select
                value={modelInput}
                onChange={(e) => setModelInput(e.target.value)}
                className="w-full rounded-xl border border-[#D8DFD9] bg-[#FAFBF9] px-3 py-2 text-xs text-slate-900 outline-none focus:border-sage-600 focus:bg-white"
              >
                <option value="gemini-2.5-flash">gemini-2.5-flash (Recommended)</option>
                <option value="gemini-2.5-flash-lite">gemini-2.5-flash-lite (Fastest)</option>
                <option value="gemini-2.0-flash">gemini-2.0-flash</option>
                <option value="gemini-1.5-flash">gemini-1.5-flash</option>
              </select>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="submit"
                disabled={busy}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-sage-600 py-2.5 text-xs font-bold text-white transition hover:bg-sage-700 disabled:opacity-60"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Save API Key &amp; Activate RAG
              </button>
              <button
                type="button"
                onClick={loadStatus}
                disabled={busy}
                className="rounded-xl border border-[#D8DFD9] bg-white p-2.5 text-slate-600 hover:bg-sage-50"
                title="Refresh status"
              >
                <RefreshCw className={`h-4 w-4 ${busy ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </form>

          {/* Active Masked Slots */}
          {(status?.slots?.length || 0) > 0 && (
            <div className="space-y-2 rounded-2xl border border-[#E3E7E0] bg-canvas p-3.5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700">
                  <Database className="h-3.5 w-3.5 text-sage-600" />
                  Active Key Slots (Auto-Failover)
                </span>
                {status?.runtimeKeyCount > 0 && (
                  <button
                    type="button"
                    onClick={handleClearRuntime}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:underline"
                  >
                    <Trash2 className="h-3 w-3" />
                    Clear UI Keys
                  </button>
                )}
              </div>
              <div className="space-y-1.5">
                {status.slots.map((s) => (
                  <div
                    key={s.slot}
                    className="flex items-center justify-between rounded-lg bg-white px-3 py-1.5 text-[11px]"
                  >
                    <span className="font-semibold text-slate-700">
                      Slot #{s.slot} • <span className="text-slate-400">{s.label}</span>
                    </span>
                    <span className="font-mono text-sage-700">{s.masked}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
