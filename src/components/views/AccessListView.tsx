import { RefreshCw } from 'lucide-react';
import { useMemo } from 'react';
import type { LiveAccessService } from '../../types';
import { cleanRangeId, formatRelativeTime, maskDigits } from '../../utils';

interface AccessListViewProps {
  services: LiveAccessService[];
  loading: boolean;
  error: string | null;
  hideNumbers: boolean;
  compact: boolean;
  searchQuery: string;
  onRefresh: () => void;
  onUseRange: (rid: string) => void;
}

export function AccessListView({
  services,
  loading,
  error,
  hideNumbers,
  compact,
  searchQuery,
  onRefresh,
  onUseRange,
}: AccessListViewProps) {
  const rowPad = compact ? 'py-2.5 px-3' : 'py-3 px-4';

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return services;
    return services.filter(
      (svc) =>
        svc.sid.toLowerCase().includes(q) ||
        svc.ranges.some((r) => r.toLowerCase().includes(q))
    );
  }, [services, searchQuery]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-500 dark:text-zinc-400">
          {filtered.length} services · cached 60s
        </p>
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

      {error && (
        <div className="rounded-md border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/30 px-4 py-2.5 text-xs text-red-800 dark:text-red-200">
          {error}
        </div>
      )}

      <section className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="px-4 py-12 text-center text-xs text-slate-500 dark:text-zinc-400">
            {loading ? 'Loading access list…' : 'No active services match.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-zinc-800 text-slate-500 dark:text-zinc-400">
                  <th className={`${rowPad} font-medium`}>Service</th>
                  <th className={`${rowPad} font-medium`}>Ranges</th>
                  <th className={`${rowPad} font-medium text-right`}>Last active</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80">
                {filtered.map((svc) => (
                  <tr
                    key={svc.sid}
                    className="hover:bg-slate-50 dark:hover:bg-zinc-900/60 transition-colors"
                  >
                    <td className={`${rowPad} font-medium text-slate-900 dark:text-zinc-100 whitespace-nowrap align-top`}>
                      {svc.sid}
                    </td>
                    <td className={`${rowPad}`}>
                      <div className="flex flex-wrap gap-1.5">
                        {svc.ranges.map((range) => (
                          <button
                            key={range}
                            type="button"
                            onClick={() => onUseRange(cleanRangeId(range))}
                            className="rounded-md border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900 px-2 py-1 font-mono tabular-nums text-[11px] text-slate-700 dark:text-zinc-200 hover:accent-border hover:accent-text transition-colors"
                          >
                            {maskDigits(range, hideNumbers)}
                          </button>
                        ))}
                      </div>
                    </td>
                    <td className={`${rowPad} text-right font-mono tabular-nums text-slate-500 dark:text-zinc-400 whitespace-nowrap align-top`}>
                      {formatRelativeTime(svc.last_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
