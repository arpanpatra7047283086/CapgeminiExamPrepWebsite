import React, { useMemo, useRef, useState } from 'react';
import { Copy, Check, RotateCcw, Plus, Minus } from 'lucide-react';

export default function CodeEditor({
  value = '',
  onChange,
  language = 'javascript',
  onReset,
  heightClass = 'h-[420px]',
  readOnly = false,
}) {
  const [fontSize, setFontSize] = useState(13.5);
  const [copied, setCopied] = useState(false);
  const gutterRef = useRef(null);
  const textareaRef = useRef(null);

  const lines = useMemo(() => {
    const count = Math.max(1, String(value || '').split('\n').length);
    return Array.from({ length: count }, (_, i) => i + 1);
  }, [value]);

  const handleScroll = (e) => {
    if (gutterRef.current) {
      gutterRef.current.scrollTop = e.target.scrollTop;
    }
  };

  const handleKeyDown = (e) => {
    if (readOnly) return;
    if (e.key === 'Tab') {
      e.preventDefault();
      const el = e.target;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const next = `${value.slice(0, start)}  ${value.slice(end)}`;
      onChange(next);
      requestAnimationFrame(() => {
        el.selectionStart = el.selectionEnd = start + 2;
      });
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore
    }
  };

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-slate-950 shadow-inner dark:border-slate-800">
      <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/90 px-3 py-1.5 text-xs text-slate-300">
        <div className="flex items-center gap-2">
          <div className="flex gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/80" />
          </div>
          <span className="ml-2 rounded bg-slate-800 px-2 py-0.5 font-mono text-[11px] font-medium uppercase text-sky-300">
            {language}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setFontSize((s) => Math.max(11, s - 1))}
            className="rounded p-1 hover:bg-slate-800"
            title="Decrease font size"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <span className="w-6 text-center font-mono text-[11px] text-slate-400">{fontSize}</span>
          <button
            type="button"
            onClick={() => setFontSize((s) => Math.min(18, s + 1))}
            className="rounded p-1 hover:bg-slate-800"
            title="Increase font size"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="ml-1 flex items-center gap-1 rounded px-2 py-1 text-[11px] hover:bg-slate-800"
          >
            {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
          {onReset && (
            <button
              type="button"
              onClick={onReset}
              className="flex items-center gap-1 rounded px-2 py-1 text-[11px] hover:bg-slate-800"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          )}
        </div>
      </div>

      <div className={`relative flex ${heightClass} min-h-[260px]`}>
        <div
          ref={gutterRef}
          aria-hidden="true"
          className="select-none overflow-hidden border-r border-slate-800 bg-slate-900/50 py-3 pr-3 pl-3 text-right font-mono text-slate-500"
          style={{ fontSize: `${fontSize}px`, lineHeight: 1.6 }}
        >
          {lines.map((n) => (
            <div key={n}>{n}</div>
          ))}
        </div>
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange && onChange(e.target.value)}
          onScroll={handleScroll}
          onKeyDown={handleKeyDown}
          readOnly={readOnly}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          className="w-full resize-none bg-transparent py-3 pl-4 pr-4 font-mono text-slate-100 outline-none selection:bg-sky-500/30"
          style={{ fontSize: `${fontSize}px`, lineHeight: 1.6, tabSize: 2 }}
        />
      </div>
    </div>
  );
}
