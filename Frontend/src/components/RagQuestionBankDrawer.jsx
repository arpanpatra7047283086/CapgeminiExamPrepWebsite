import React, { useEffect, useState } from 'react';
import { X, Database, Search, Sparkles, ArrowRight } from 'lucide-react';
import { apiRequest } from '../lib/roundRobinClient.js';

export default function RagQuestionBankDrawer({ open, onClose, onPracticeModule }) {
  const [query, setQuery] = useState('');
  const [moduleFilter, setModuleFilter] = useState('all');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [questions, setQuestions] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);

  const loadQuestions = async (q = query, mod = moduleFilter, src = sourceFilter) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        q: q.trim(),
        moduleId: mod,
        source: src,
        limit: '50',
      });
      const res = await apiRequest(`/api/rag/questions?${params.toString()}`);
      setQuestions(res?.questions || []);
      setStats(res?.stats || null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) loadQuestions();
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-obsidian-950/60 backdrop-blur-sm">
      <div className="animate-fade-in flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between bg-obsidian-900 px-6 py-5 text-white">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-mint-400">
              <Database className="h-3.5 w-3.5" />
              Persistent RAG Question Database
            </div>
            <h2 className="mt-1 text-lg font-extrabold">Stored Capgemini Pattern Library</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Stats Strip */}
        <div className="grid grid-cols-3 gap-2 border-b border-[#E3E7E0] bg-canvas px-6 py-3 text-xs">
          <div>
            <span className="text-slate-500">Total Stored:</span>{' '}
            <strong className="font-mono text-obsidian-900">{stats?.totalQuestions ?? 0}</strong>
          </div>
          <div>
            <span className="text-slate-500">GenAI Created:</span>{' '}
            <strong className="font-mono text-sage-700">{stats?.genaiStoredCount ?? 0}</strong>
          </div>
          <div>
            <span className="text-slate-500">Embedded:</span>{' '}
            <strong className="font-mono text-obsidian-900">{stats?.embeddedCount ?? 0}</strong>
          </div>
        </div>

        {/* Filter Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadQuestions();
          }}
          className="flex flex-wrap items-center gap-2 border-b border-[#E3E7E0] px-6 py-3"
        >
          <div className="relative min-w-[180px] flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search topic, SQL, XOR, window..."
              className="w-full rounded-xl border border-[#D8DFD9] bg-[#FAFBF9] py-2 pl-9 pr-3 text-xs outline-none focus:border-sage-600"
            />
          </div>
          <select
            value={moduleFilter}
            onChange={(e) => {
              setModuleFilter(e.target.value);
              loadQuestions(query, e.target.value, sourceFilter);
            }}
            className="rounded-xl border border-[#D8DFD9] bg-white px-2.5 py-2 text-xs"
          >
            <option value="all">All Modules</option>
            <option value="aptitude">Aptitude &amp; CS</option>
            <option value="debugging">Debugging</option>
            <option value="ai-coding">AI Coding</option>
            <option value="english">English</option>
            <option value="adaptive">Adaptive R6</option>
          </select>
          <select
            value={sourceFilter}
            onChange={(e) => {
              setSourceFilter(e.target.value);
              loadQuestions(query, moduleFilter, e.target.value);
            }}
            className="rounded-xl border border-[#D8DFD9] bg-white px-2.5 py-2 text-xs"
          >
            <option value="all">All Sources</option>
            <option value="genai-rag">GenAI Stored</option>
            <option value="seeded-pattern">Seeded Pattern</option>
          </select>
          <button
            type="submit"
            className="rounded-xl bg-sage-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-sage-700"
          >
            Filter
          </button>
        </form>

        {/* Question Cards List */}
        <div className="flex-1 space-y-2.5 overflow-y-auto p-6">
          {loading ? (
            <div className="space-y-2.5">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="skeleton-shimmer h-20 rounded-2xl" />
              ))}
            </div>
          ) : questions.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#CBD6CE] p-10 text-center text-xs text-slate-500">
              No matching questions found in the database.
            </div>
          ) : (
            questions.map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-3 rounded-2xl border border-[#E3E7E0] bg-[#FAFBF9] p-4 transition hover:border-sage-400 hover:bg-white"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-sage-100 px-2 py-0.5 text-[10px] font-bold uppercase text-sage-800">
                      {item.moduleId}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                      {item.subType}
                    </span>
                    <span className="rounded-full bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-500 border border-[#E3E7E0]">
                      {item.difficulty}
                    </span>
                    {item.source === 'genai-rag' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-obsidian-900 px-2 py-0.5 text-[10px] font-bold text-mint-400">
                        <Sparkles className="h-2.5 w-2.5" />
                        GenAI RAG
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5 text-sm font-bold text-obsidian-900">{item.title}</div>
                  <div className="mt-0.5 text-[11px] text-slate-500">
                    {item.questionCount} question(s) • Served {item.timesServed}x • ID: <span className="font-mono">{item.id}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onPracticeModule(item.moduleId === 'technical' ? 'aptitude' : item.moduleId);
                    onClose();
                  }}
                  className="shrink-0 inline-flex items-center gap-1 rounded-xl bg-sage-600 px-3 py-2 text-[11px] font-bold text-white hover:bg-sage-700"
                >
                  Open
                  <ArrowRight className="h-3 w-3" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
