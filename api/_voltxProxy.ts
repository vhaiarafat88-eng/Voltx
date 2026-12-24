import type { IncomingMessage, ServerResponse } from 'http';

const DEFAULT_BASE_URL = 'https://api.2oo9.cloud/MXS47FLFX0U/tnevs/@public/api';
const ALLOWED_HOSTS = new Set(['api.2oo9.cloud']);

export interface ApiRequest extends IncomingMessage {
  body?: unknown;
}

export interface ApiResponse extends ServerResponse {
  status?: (code: number) => ApiResponse;
  json?: (data: unknown) => void;
}

export interface UpstreamEnvelope<T = unknown> {
  meta: {
    code: number;
    status: string;
  };
  data: T;
  message: string;
  rid: string;
}

export function resolveBaseUrl(): string {
  const raw = (process.env.VOLTX_BASE_URL || DEFAULT_BASE_URL).trim().replace(/\/+$/, '');
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' || !ALLOWED_HOSTS.has(parsed.hostname)) {
      return DEFAULT_BASE_URL;
    }
    return raw;
  } catch {
    return DEFAULT_BASE_URL;
  }
}

export function getApiKey(): string {
  return (process.env.VOLTX_API_KEY || '').trim();
}

export function sendJson(res: ApiResponse, statusCode: number, payload: unknown): void {
  if (typeof res.status === 'function') {
    const next = res.status(statusCode);
    if (typeof next?.json === 'function') {
      next.json(payload);
      return;
    }
  }
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

export async function readRequestBody(req: ApiRequest): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    if (Buffer.concat(chunks).length > 16384) {
      break;
    }
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  try {
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return {};
  }
}

export async function forwardVoltxRequest(
  res: ApiResponse,
  endpointPath: '/getnum' | '/liveaccess' | '/success-otp' | '/console',
  method: 'GET' | 'POST',
  body?: Record<string, unknown>
): Promise<void> {
  const apiKey = getApiKey();
  if (!apiKey) {
    const payload: UpstreamEnvelope<null> = {
      meta: { code: 503, status: 'config_missing' },
      data: null,
      message: 'VOLTX_API_KEY is not configured in server secrets.',
      rid: '',
    };
    sendJson(res, 503, payload);
    return;
  }

  const baseUrl = resolveBaseUrl();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);

  try {
    const headers: Record<string, string> = {
      mauthapi: apiKey,
      Accept: 'application/json',
    };
    if (method === 'POST') {
      headers['Content-Type'] = 'application/json';
    }

    const upstream = await fetch(`${baseUrl}${endpointPath}`, {
      method,
      headers,
      body: method === 'POST' ? JSON.stringify(body ?? {}) : undefined,
      signal: controller.signal,
    });

    const text = await upstream.text();
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      const fallback: UpstreamEnvelope<null> = {
        meta: { code: upstream.status || 502, status: 'invalid_response' },
        data: null,
        message: 'Unexpected non-JSON response from upstream API.',
        rid: '',
      };
      sendJson(res, upstream.status >= 400 ? upstream.status : 502, fallback);
      return;
    }

    sendJson(res, upstream.status, parsed);
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'AbortError';
    const payload: UpstreamEnvelope<null> = {
      meta: { code: isTimeout ? 504 : 502, status: isTimeout ? 'timeout' : 'network_error' },
      data: null,
      message: isTimeout ? 'Upstream API timed out.' : 'Failed to reach upstream API.',
      rid: '',
    };
    sendJson(res, isTimeout ? 504 : 502, payload);
  } finally {
    clearTimeout(timer);
  }
}
