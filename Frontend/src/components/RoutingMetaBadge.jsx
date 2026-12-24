import React from 'react';
import { Server, KeyRound, Zap, AlertCircle, Sparkles } from 'lucide-react';

export default function RoutingMetaBadge({ meta, lb }) {
  if (!meta && !lb) return null;
  const isFallback = meta?.aiMode === 'demo-fallback';
  const nodeLabel = lb?.selectedNodeId || meta?.backendId || 'backend';
  const keySlot = meta?.keySlotUsed;
  const failoverCount = (lb?.failoverCount || 0) + (meta?.failoverOccurred ? 1 : 0);

  return (
    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
      <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 font-mono text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
        <Server className="h-3 w-3 text-brand-600 dark:text-brand-400" />
        {nodeLabel}
      </span>

      {isFallback ? (
        <span
          className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 font-medium text-amber-700 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-300"
          title={meta?.fallbackReason || 'Add 3 Gemini API keys in Backend/.env for live AI'}
        >
          <AlertCircle className="h-3 w-3" />
          Demo Fallback (Add 3 Keys)
        </span>
      ) : (
        <>
          {keySlot && (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono font-medium text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-300">
              <KeyRound className="h-3 w-3" />
              Key #{keySlot}
            </span>
          )}
          <span className="inline-flex items-center gap-1 rounded-full border border-brand-200 bg-brand-50 px-2 py-0.5 font-mono text-brand-700 dark:border-brand-800/70 dark:bg-brand-950/40 dark:text-brand-300">
            <Sparkles className="h-3 w-3" />
            {meta?.generationModel || 'gemini-3.5-flash-lite'}
          </span>
        </>
      )}

      {failoverCount > 0 && (
        <span className="inline-flex items-center gap-1 rounded-full border border-orange-200 bg-orange-50 px-2 py-0.5 font-medium text-orange-700 dark:border-orange-800/70 dark:bg-orange-950/40 dark:text-orange-300">
          {failoverCount} Failover{failoverCount > 1 ? 's' : ''}
        </span>
      )}

      {(lb?.latencyMs || meta?.totalLatencyMs) > 0 && (
        <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
          <Zap className="h-3 w-3" />
          {lb?.latencyMs || meta?.totalLatencyMs}ms
        </span>
      )}
    </div>
  );
}
