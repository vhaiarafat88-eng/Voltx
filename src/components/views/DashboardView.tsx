import { ArrowRight, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import type {
  AllocatedRecord,
  ConsoleHit,
  LiveAccessService,
  NavPage,
  OtpEntry,
} from '../../types';
import { extractOtpCode, formatRelativeTime, maskDigits } from '../../utils';
import { CopyButton } from '../CopyButton';

interface DashboardViewProps {
  configured: boolean | null;
  hideNumbers: boolean;
  compact: boolean;
  services: LiveAccessService[];
  otps: OtpEntry[];
  hits: ConsoleHit[];
  history: AllocatedRecord[];
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
  onNavigate: (page: NavPage) => void;
  onQuickGetNumber: (rid: string) => void;
}

export function DashboardView({
  configured,
  hideNumbers,
  compact,
  services,
  otps,
  hits,
  history,
  loading,
  error,
  onRefresh,
  onNavigate,
  onQuickGetNumber,
}: DashboardViewProps) {
  const [quickRid, setQuickRid] = useState('');
  const rowPad = compact ? 'py-2 px-3' : 'py-2.5 px-4';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = quickRid.replace(/X+$/i, '').trim();
    if (!cleaned) return;
    onQuickGetNumber(cleaned);
  };

  return (
    <div className="space-y-5">
      {configured === false && (
        <div className="rounded-lg border border-amber-300 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/30 px-4 py-3 text-xs text-amber-900 dark:text-amber-200">
          Set <span className="font-mono font-semibold">VOLTX_API_KEY</span> in Settings → Secrets to load live data.
        </div>
      )}

      {error && configured !== false && (
        <div className="rounded-lg border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/30 px-4 py-3 text-xs text-red-800 dark:text-red-200">
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 dark:border-zinc-800 rounded-lg bg-white dark:bg-zinc-950 divide-x divide-y lg:divide-y-0 divide-slate-200 dark:divide-zinc-800 overflow-hidden">
        <div className={compact ? 'p-3.5' : 'p-4'}>
          <p className="text-xs text-slate-500 dark:text-zinc-400">Active services</p>
          <p className="mt-1.5 text-2xl font-semibold text-slate-900 dark:text-zinc-100 font-mono tabular-nums no-mask">
            {services.length}
          </p>
        </div>
        <div className={compact ? 'p-3.5' : 'p-4'}>
          <p className="text-xs text-slate-500 dark:text-zinc-400">Success OTPs</p>
          <p className="mt-1.5 text-2xl font-semibold text-slate-900 dark:text-zinc-100 font-mono tabular-nums no-mask">
            {otps.length}
          </p>
        </div>
        <div className={compact ? 'p-3.5' : 'p-4'}>
          <p className="text-xs text-slate-500 dark:text-zinc-400">Console hits</p>
          <p className="mt-1.5 text-2xl font-semibold text-slate-900 dark:text-zinc-100 font-mono tabular-nums no-mask">
            {hits.length}
          </p>
        </div>
        <div className={compact ? 'p-3.5' : 'p-4'}>
          <p className="text-xs text-slate-500 dark:text-zinc-400">Allocated saved</p>
          <p className="mt-1.5 text-2xl font-semibold text-slate-900 dark:text-zinc-100 font-mono tabular-nums no-mask">
            {history.length}
          </p>
        </div>
      </div>

      <section className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
              Quick get number
            </h2>
          </div>
          <div className="flex items-center gap-2">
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

        <form onSubmit={handleSubmit} className="mt-3 flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={quickRid}
            onChange={(e) => setQuickRid(e.target.value)}
            placeholder="Range ID (e.g. 26134)"
            className="h-9 flex-1 rounded-md border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900 px-3 text-sm font-mono text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-slate-400 dark:focus:border-zinc-600 transition-colors"
          />
          <button
            type="submit"
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md accent-bg px-4 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <span>Get Number</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </form>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
        <section className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-zinc-800 px-4 py-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
              Recent OTPs
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('success-otp')}
              className="text-xs font-medium accent-text hover:underline whitespace-nowrap"
            >
              View all
            </button>
          </div>
          {otps.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-slate-500 dark:text-zinc-400">
              {loading ? 'Loading OTPs…' : 'No OTP records yet.'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80">
                  {otps.slice(0, 6).map((item) => {
                    const code = extractOtpCode(item.message);
                    return (
                      <tr
                        key={item.otp_id}
                        className="hover:bg-slate-50 dark:hover:bg-zinc-900/60 transition-colors"
                      >
                        <td className={`${rowPad} font-mono tabular-nums text-slate-900 dark:text-zinc-100 whitespace-nowrap`}>
                          {maskDigits(item.number, hideNumbers)}
                        </td>
                        <td className={`${rowPad} text-slate-600 dark:text-zinc-400 truncate max-w-[200px]`}>
                          {hideNumbers ? maskDigits(item.message, true) : item.message}
                        </td>
                        <td className={`${rowPad} text-right whitespace-nowrap`}>
                          {code ? (
                            <CopyButton value={code} label={maskDigits(code, hideNumbers)} compact />
                          ) : (
                            <span className="text-slate-400 dark:text-zinc-500 font-mono tabular-nums">
                              {formatRelativeTime(item.time)}
                            </span>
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

        <section className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-zinc-800 px-4 py-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
              Live console
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('console')}
              className="text-xs font-medium accent-text hover:underline whitespace-nowrap"
            >
              Open console
            </button>
          </div>
          {hits.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-slate-500 dark:text-zinc-400">
              {loading ? 'Loading feed…' : 'No recent hits.'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80">
                  {hits.slice(0, 6).map((hit, idx) => (
                    <tr
                      key={`${hit.range}-${hit.sid}-${hit.time}-${idx}`}
                      className="hover:bg-slate-50 dark:hover:bg-zinc-900/60 transition-colors"
                    >
                      <td className={`${rowPad} font-medium text-slate-900 dark:text-zinc-100 whitespace-nowrap`}>
                        {hit.sid}
                      </td>
                      <td className={`${rowPad} font-mono tabular-nums text-slate-600 dark:text-zinc-300 whitespace-nowrap`}>
                        {maskDigits(hit.range, hideNumbers)}
                      </td>
                      <td className={`${rowPad} text-right font-mono tabular-nums text-slate-500 dark:text-zinc-400 whitespace-nowrap`}>
                        {formatRelativeTime(hit.time)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
