import { Play } from 'lucide-react';
import { useState } from 'react';
import { fetchConsole, fetchLiveAccess, fetchSuccessOtp, requestGetNumber } from '../../api';
import { CopyButton } from '../CopyButton';

type EndpointKey = 'getnum' | 'liveaccess' | 'success-otp' | 'console';

interface ApiDocsViewProps {
  baseUrl: string;
}

const ENDPOINTS: {
  key: EndpointKey;
  method: 'POST' | 'GET';
  path: string;
  summary: string;
  notes: string[];
  requestExample?: string;
  responseExample: string;
}[] = [
  {
    key: 'getnum',
    method: 'POST',
    path: '/getnum',
    summary: 'Get one number from a range.',
    notes: [
      'Header: mauthapi: <server secret>',
      'rid = range digits without trailing XXX (e.g. 26134).',
      'Out of stock → meta.code 2946 / status "not_found".',
    ],
    requestExample: '{\n  "rid": "26134"\n}',
    responseExample: `{
  "meta": { "code": 200, "status": "ok" },
  "data": {
    "full_number": "+447404333228",
    "national_number": "7404333228",
    "no_plus_number": "447404333228",
    "country": "United Kingdom",
    "operator": "EE"
  },
  "message": "number allocated",
  "rid": "…"
}`,
  },
  {
    key: 'liveaccess',
    method: 'GET',
    path: '/liveaccess',
    summary: 'Recently-active services and the ranges each one hit.',
    notes: ['Cached 60s.', 'Console-hidden services are excluded.'],
    responseExample: `{
  "meta": { "code": 200, "status": "ok" },
  "data": {
    "cached": true,
    "services": [
      { "sid": "Telegram", "last_at": 1779460000000, "ranges": ["22501XXX", "8801XXX"] }
    ]
  },
  "message": "ok",
  "rid": "…"
}`,
  },
  {
    key: 'success-otp',
    method: 'GET',
    path: '/success-otp',
    summary: 'Your own last 50 successful OTPs.',
    notes: ['Only numbers allocated to you.', 'Cached 5s per user.'],
    responseExample: `{
  "meta": { "code": 200, "status": "ok" },
  "data": {
    "cached": false,
    "otps": [
      {
        "otp_id": "4474043332281779460000000",
        "number": "447404333228",
        "message": "Your code is 123456",
        "time": 1779460000000
      }
    ]
  },
  "message": "ok",
  "rid": "…"
}`,
  },
  {
    key: 'console',
    method: 'GET',
    path: '/console',
    summary: 'Global live feed of recent hits (last 15 minutes).',
    notes: ['Global traffic.', 'Cached 5s.'],
    responseExample: `{
  "meta": { "code": 200, "status": "ok" },
  "data": {
    "cached": false,
    "hits": [
      { "range": "22501XXX", "sid": "WhatsApp", "message": "Your code 998877", "time": 1779460000000 }
    ]
  },
  "message": "ok",
  "rid": "…"
}`,
  },
];

export function ApiDocsView({ baseUrl }: ApiDocsViewProps) {
  const [selected, setSelected] = useState<EndpointKey>('getnum');
  const [ridInput, setRidInput] = useState('26134');
  const [running, setRunning] = useState(false);
  const [output, setOutput] = useState<string>('');

  const runPlayground = async () => {
    setRunning(true);
    setOutput('');
    try {
      let result: unknown;
      if (selected === 'getnum') {
        result = await requestGetNumber(ridInput.trim());
      } else if (selected === 'liveaccess') {
        result = await fetchLiveAccess();
      } else if (selected === 'success-otp') {
        result = await fetchSuccessOtp();
      } else {
        result = await fetchConsole();
      }
      setOutput(JSON.stringify(result, null, 2));
    } catch {
      setOutput(JSON.stringify({ error: 'Request failed.' }, null, 2));
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-5">
      <section className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-4 space-y-2">
        <p className="text-xs font-medium text-slate-500 dark:text-zinc-400">Base path</p>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <code className="rounded-md bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 px-3 py-2 text-xs font-mono text-slate-900 dark:text-zinc-100 break-all">
            {baseUrl}
          </code>
          <CopyButton value={baseUrl} label="Copy" />
        </div>
      </section>

      <section className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-4 space-y-3">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">Playground</h2>
        <div className="flex flex-wrap gap-1.5">
          {ENDPOINTS.map((ep) => {
            const active = selected === ep.key;
            return (
              <button
                key={ep.key}
                type="button"
                onClick={() => setSelected(ep.key)}
                className={`rounded-md border px-2.5 py-1.5 text-xs font-mono transition-colors whitespace-nowrap ${
                  active
                    ? 'accent-soft-bg accent-text accent-border'
                    : 'border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900 text-slate-700 dark:text-zinc-300'
                }`}
              >
                {ep.method} {ep.path}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          {selected === 'getnum' && (
            <input
              type="text"
              value={ridInput}
              onChange={(e) => setRidInput(e.target.value)}
              placeholder="rid (e.g. 26134)"
              aria-label="Playground rid"
              className="h-9 flex-1 rounded-md border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900 px-3 text-xs font-mono text-slate-900 dark:text-zinc-100 focus:outline-none focus:border-slate-400 dark:focus:border-zinc-600"
            />
          )}
          <button
            type="button"
            onClick={() => void runPlayground()}
            disabled={running}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md accent-bg px-4 text-xs font-semibold disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
          >
            <Play className="h-3.5 w-3.5" />
            <span>{running ? 'Running…' : 'Run'}</span>
          </button>
        </div>

        {output && (
          <pre className="max-h-[340px] overflow-auto rounded-md border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900 p-3 text-xs font-mono text-slate-800 dark:text-zinc-200">
            {output}
          </pre>
        )}
      </section>

      <div className="space-y-4">
        {ENDPOINTS.map((ep) => {
          const fullUrl = `${baseUrl}${ep.path}`;
          return (
            <section
              key={ep.key}
              className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-4 space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-xs font-mono font-semibold accent-text shrink-0">
                    {ep.method}
                  </span>
                  <code className="text-xs font-mono text-slate-900 dark:text-zinc-100 truncate">
                    {fullUrl}
                  </code>
                </div>
                <CopyButton value={fullUrl} label="Copy" compact />
              </div>

              <p className="text-xs text-slate-600 dark:text-zinc-300">{ep.summary}</p>

              {ep.requestExample && (
                <div className="space-y-1">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                    Request body
                  </p>
                  <pre className="overflow-auto rounded-md border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900 p-3 text-xs font-mono text-slate-800 dark:text-zinc-200">
                    {ep.requestExample}
                  </pre>
                </div>
              )}

              <div className="space-y-1">
                <p className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                  Response
                </p>
                <pre className="overflow-auto rounded-md border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900 p-3 text-xs font-mono text-slate-800 dark:text-zinc-200">
                  {ep.responseExample}
                </pre>
              </div>

              <ul className="space-y-1 text-xs text-slate-500 dark:text-zinc-400 list-disc pl-4">
                {ep.notes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
