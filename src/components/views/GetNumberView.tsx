import { RotateCcw, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { requestGetNumber } from '../../api';
import type { AllocatedRecord, LiveAccessService } from '../../types';
import { cleanRangeId, formatTimestamp, maskDigits } from '../../utils';
import { CopyButton } from '../CopyButton';

interface GetNumberViewProps {
  initialRid: string;
  hideNumbers: boolean;
  compact: boolean;
  checkRangeHits: boolean;
  services: LiveAccessService[];
  history: AllocatedRecord[];
  searchQuery: string;
  onAddRecord: (record: AllocatedRecord) => void;
  onClearHistory: () => void;
}

export function GetNumberView({
  initialRid,
  hideNumbers,
  compact,
  checkRangeHits,
  services,
  history,
  searchQuery,
  onAddRecord,
  onClearHistory,
}: GetNumberViewProps) {
  const [rid, setRid] = useState(initialRid);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastStatus, setLastStatus] = useState<string | null>(null);
  const [latest, setLatest] = useState<AllocatedRecord | null>(history[0] ?? null);

  useEffect(() => {
    if (initialRid) {
      setRid(initialRid);
    }
  }, [initialRid]);

  const matchedServices = useMemo(() => {
    if (!checkRangeHits) return [];
    const cleaned = cleanRangeId(rid);
    if (cleaned.length < 3) return [];
    return services.filter((svc) =>
      svc.ranges.some((r) => cleanRangeId(r).startsWith(cleaned) || cleaned.startsWith(cleanRangeId(r)))
    );
  }, [checkRangeHits, rid, services]);

  const filteredHistory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return history;
    return history.filter(
      (item) =>
        item.full_number.toLowerCase().includes(q) ||
        item.country.toLowerCase().includes(q) ||
        item.operator.toLowerCase().includes(q) ||
        item.rid.toLowerCase().includes(q)
    );
  }, [history, searchQuery]);

  const allocate = async (targetRid: string) => {
    const cleaned = cleanRangeId(targetRid);
    if (!cleaned) {
      setError('Enter a valid range ID.');
      return;
    }

    setLoading(true);
    setError(null);
    setLastStatus(null);

    try {
      const res = await requestGetNumber(cleaned);
      if (res.meta?.code === 200 && res.data) {
        const record: AllocatedRecord = {
          ...res.data,
          id: `${res.data.no_plus_number}-${Date.now()}`,
          rid: cleaned,
          allocatedAt: Date.now(),
        };
        setLatest(record);
        setLastStatus(res.message || 'Number allocated');
        onAddRecord(record);
      } else {
        setError(`${res.message || 'Allocation failed'} (${res.meta?.code ?? 'error'})`);
      }
    } catch {
      setError('Request failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void allocate(rid);
  };

  const rowPad = compact ? 'py-2 px-3' : 'py-2.5 px-4';

  return (
    <div className="space-y-5">
      <section className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-4 sm:p-5">
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={rid}
              onChange={(e) => setRid(e.target.value)}
              placeholder="Enter rid (e.g. 26134)"
              aria-label="Range ID"
              className="h-10 flex-1 rounded-md border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900 px-3.5 text-sm font-mono text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-slate-400 dark:focus:border-zinc-600 transition-colors"
            />
            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-10 items-center justify-center rounded-md accent-bg px-5 text-sm font-semibold disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
            >
              {loading ? 'Getting…' : 'Get Number'}
            </button>
            {latest && (
              <button
                type="button"
                disabled={loading}
                onClick={() => void allocate(latest.rid)}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-md border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 text-sm font-medium text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Retry</span>
              </button>
            )}
          </div>

          {checkRangeHits && matchedServices.length > 0 && (
            <div className="text-xs text-slate-600 dark:text-zinc-400">
              <span>Already hit: </span>
              <span className="text-slate-900 dark:text-zinc-100 font-medium">
                {matchedServices.map((s) => s.sid).join(' · ')}
              </span>
            </div>
          )}

          {error && (
            <div className="rounded-md border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/30 px-3 py-2 text-xs text-red-800 dark:text-red-200">
              {error}
            </div>
          )}
          {lastStatus && !error && (
            <div className="text-xs text-emerald-700 dark:text-emerald-400">{lastStatus}</div>
          )}
        </form>

        {latest && (
          <div className="mt-5 border-t border-slate-200 dark:border-zinc-800 pt-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs text-slate-500 dark:text-zinc-400">
                  {latest.country} · {latest.operator} · RID {latest.rid}
                </p>
                <p className="mt-1 text-2xl font-semibold font-mono tabular-nums tracking-tight text-slate-900 dark:text-zinc-100">
                  {maskDigits(latest.full_number, hideNumbers)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <CopyButton value={latest.full_number} label="Full" />
                <CopyButton value={latest.national_number} label="National" />
                <CopyButton value={latest.no_plus_number} label="No +" />
              </div>
            </div>
          </div>
        )}
      </section>

      <section className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-zinc-800 px-4 py-3">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
            Allocated history
          </h2>
          {history.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-red-600 dark:text-zinc-400 dark:hover:text-red-400 transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear</span>
            </button>
          )}
        </div>

        {filteredHistory.length === 0 ? (
          <div className="px-4 py-10 text-center text-xs text-slate-500 dark:text-zinc-400">
            No allocated numbers saved yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-zinc-800 text-slate-500 dark:text-zinc-400">
                  <th className={`${rowPad} font-medium`}>Number</th>
                  <th className={`${rowPad} font-medium`}>Country</th>
                  <th className={`${rowPad} font-medium`}>Operator</th>
                  <th className={`${rowPad} font-medium`}>RID</th>
                  <th className={`${rowPad} font-medium`}>Time</th>
                  <th className={`${rowPad} font-medium text-right`}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80">
                {filteredHistory.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-50 dark:hover:bg-zinc-900/60 transition-colors"
                  >
                    <td className={`${rowPad} font-mono tabular-nums text-slate-900 dark:text-zinc-100 whitespace-nowrap`}>
                      {maskDigits(item.full_number, hideNumbers)}
                    </td>
                    <td className={`${rowPad} text-slate-600 dark:text-zinc-300 whitespace-nowrap`}>
                      {item.country}
                    </td>
                    <td className={`${rowPad} text-slate-600 dark:text-zinc-300 whitespace-nowrap`}>
                      {item.operator}
                    </td>
                    <td className={`${rowPad} font-mono tabular-nums text-slate-500 dark:text-zinc-400 whitespace-nowrap`}>
                      {item.rid}
                    </td>
                    <td className={`${rowPad} font-mono tabular-nums text-slate-500 dark:text-zinc-400 whitespace-nowrap`}>
                      {formatTimestamp(item.allocatedAt)}
                    </td>
                    <td className={`${rowPad} text-right whitespace-nowrap`}>
                      <div className="inline-flex items-center gap-1.5">
                        <CopyButton value={item.full_number} compact />
                        <button
                          type="button"
                          onClick={() => void allocate(item.rid)}
                          disabled={loading}
                          className="h-7 rounded-md border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2 text-[11px] font-medium text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors"
                        >
                          Retry
                        </button>
                      </div>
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
