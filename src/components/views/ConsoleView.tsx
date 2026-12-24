import { RefreshCw } from 'lucide-react';
import { useMemo } from 'react';
import type { ConsoleHit } from '../../types';
import { cleanRangeId, extractOtpCode, formatRelativeTime, formatTimestamp, maskDigits } from '../../utils';
import { CopyButton } from '../CopyButton';

interface ConsoleViewProps {
  hits: ConsoleHit[];
  loading: boolean;
  error: string | null;
  autoRefresh: boolean;
  hideNumbers: boolean;
  compact: boolean;
  searchQuery: string;
  onToggleAutoRefresh: () => void;
  onRefresh: () => void;
  onUseRange: (rid: string) => void;
}

export function ConsoleView({
  hits,
  loading,
  error,
  autoRefresh,
  hideNumbers,
  compact,
  searchQuery,
  onToggleAutoRefresh,
  onRefresh,
  onUseRange,
}: ConsoleViewProps) {
  const rowPad = compact ? 'py-2 px-3' : 'py-2.5 px-4';

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return hits;
    return hits.filter(
      (h) =>
        h.sid.toLowerCase().includes(q) ||
        h.range.toLowerCase().includes(q) ||
        h.message.toLowerCase().includes(q)
    );
  }, [hits, searchQuery]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-500 dark:text-zinc-400">
          {filtered.length} hits · last 15 min
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleAutoRefresh}
            className={`h-8 rounded-md border px-3 text-xs font-medium transition-colors whitespace-nowrap ${
              autoRefresh
                ? 'accent-soft-bg accent-text accent-border'
                : 'border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-slate-600 dark:text-zinc-300'
            }`}
          >
            Auto 2s: {autoRefresh ? 'On' : 'Off'}
          </button>
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 text-xs font-medium text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800 disabled:opacity-60 transition-colors whitespace-nowrap"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/30 px-4 py-2.5 text-xs text-red-800 dark:text-red-200">
          {error}
        </div>
      )}

      <section className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="px-4 py-12 text-center text-xs text-slate-500 dark:text-zinc-400">
            {loading ? 'Loading console feed…' : 'No console hits match.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-zinc-800 text-slate-500 dark:text-zinc-400">
                  <th className={`${rowPad} font-medium`}>Service</th>
                  <th className={`${rowPad} font-medium`}>Range</th>
                  <th className={`${rowPad} font-medium`}>Message</th>
                  <th className={`${rowPad} font-medium`}>Time</th>
                  <th className={`${rowPad} font-medium text-right`}>Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80">
                {filtered.map((hit, idx) => {
                  const code = extractOtpCode(hit.message);
                  return (
                    <tr
                      key={`${hit.range}-${hit.sid}-${hit.time}-${idx}`}
                      className="hover:bg-slate-50 dark:hover:bg-zinc-900/60 transition-colors"
                    >
                      <td className={`${rowPad} font-medium text-slate-900 dark:text-zinc-100 whitespace-nowrap`}>
                        {hit.sid}
                      </td>
                      <td className={`${rowPad} whitespace-nowrap`}>
                        <button
                          type="button"
                          onClick={() => onUseRange(cleanRangeId(hit.range))}
                          className="font-mono tabular-nums accent-text hover:underline"
                        >
                          {maskDigits(hit.range, hideNumbers)}
                        </button>
                      </td>
                      <td className={`${rowPad} text-slate-600 dark:text-zinc-300 max-w-[380px] truncate`}>
                        {hideNumbers ? maskDigits(hit.message, true) : hit.message}
                      </td>
                      <td className={`${rowPad} font-mono tabular-nums text-slate-500 dark:text-zinc-400 whitespace-nowrap`}>
                        {formatTimestamp(hit.time)} · {formatRelativeTime(hit.time)}
                      </td>
                      <td className={`${rowPad} text-right whitespace-nowrap`}>
                        {code ? (
                          <CopyButton value={code} label={maskDigits(code, hideNumbers)} compact />
                        ) : (
                          <CopyButton value={hit.message} compact />
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
