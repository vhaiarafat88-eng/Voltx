import { RefreshCw } from 'lucide-react';
import { useMemo } from 'react';
import type { OtpEntry } from '../../types';
import { extractOtpCode, formatRelativeTime, formatTimestamp, maskDigits } from '../../utils';
import { CopyButton } from '../CopyButton';

interface SuccessOtpViewProps {
  otps: OtpEntry[];
  loading: boolean;
  error: string | null;
  autoRefresh: boolean;
  hideNumbers: boolean;
  compact: boolean;
  searchQuery: string;
  onToggleAutoRefresh: () => void;
  onRefresh: () => void;
}

export function SuccessOtpView({
  otps,
  loading,
  error,
  autoRefresh,
  hideNumbers,
  compact,
  searchQuery,
  onToggleAutoRefresh,
  onRefresh,
}: SuccessOtpViewProps) {
  const rowPad = compact ? 'py-2 px-3' : 'py-2.5 px-4';

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return otps;
    return otps.filter(
      (o) =>
        o.number.toLowerCase().includes(q) ||
        o.message.toLowerCase().includes(q) ||
        o.otp_id.toLowerCase().includes(q)
    );
  }, [otps, searchQuery]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-500 dark:text-zinc-400">
          {filtered.length} OTPs · last 50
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
            {loading ? 'Loading OTPs…' : 'No OTPs found.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-zinc-800 text-slate-500 dark:text-zinc-400">
                  <th className={`${rowPad} font-medium`}>Number</th>
                  <th className={`${rowPad} font-medium`}>Message</th>
                  <th className={`${rowPad} font-medium`}>Code</th>
                  <th className={`${rowPad} font-medium`}>Time</th>
                  <th className={`${rowPad} font-medium text-right`}>Copy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80">
                {filtered.map((item) => {
                  const code = extractOtpCode(item.message);
                  return (
                    <tr
                      key={item.otp_id}
                      className="hover:bg-slate-50 dark:hover:bg-zinc-900/60 transition-colors"
                    >
                      <td className={`${rowPad} font-mono tabular-nums text-slate-900 dark:text-zinc-100 whitespace-nowrap`}>
                        {maskDigits(item.number, hideNumbers)}
                      </td>
                      <td className={`${rowPad} text-slate-600 dark:text-zinc-300 max-w-[400px] truncate`}>
                        {hideNumbers ? maskDigits(item.message, true) : item.message}
                      </td>
                      <td className={`${rowPad} font-mono tabular-nums font-semibold text-slate-900 dark:text-zinc-100 whitespace-nowrap`}>
                        {code ? maskDigits(code, hideNumbers) : '—'}
                      </td>
                      <td className={`${rowPad} font-mono tabular-nums text-slate-500 dark:text-zinc-400 whitespace-nowrap`}>
                        {formatTimestamp(item.time)} · {formatRelativeTime(item.time)}
                      </td>
                      <td className={`${rowPad} text-right whitespace-nowrap`}>
                        <div className="inline-flex items-center gap-1.5">
                          {code && <CopyButton value={code} label="Code" compact />}
                          <CopyButton value={item.number} label="Num" compact />
                        </div>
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
