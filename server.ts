import dotenv from 'dotenv';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DEFAULT_BASE_URL = 'https://api.2oo9.cloud/MXS47FLFX0U/tnevs/@public/api';
const ALLOWED_HOSTS = new Set(['api.2oo9.cloud']);

function resolveBaseUrl(): string {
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

const BASE_URL = resolveBaseUrl();
const PORT = Number(process.env.PORT) || 3000;

interface UpstreamEnvelope<T = unknown> {
  meta: {
    code: number;
    status: string;
  };
  data: T;
  message: string;
  rid: string;
}

function getApiKey(): string {
  return (process.env.VOLTX_API_KEY || '').trim();
}

async function forwardRequest(
  res: Response,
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
    res.status(503).json(payload);
    return;
  }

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

    const upstream = await fetch(`${BASE_URL}${endpointPath}`, {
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
      res.status(upstream.status >= 400 ? upstream.status : 502).json(fallback);
      return;
    }

    res.status(upstream.status).json(parsed);
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'AbortError';
    const payload: UpstreamEnvelope<null> = {
      meta: { code: isTimeout ? 504 : 502, status: isTimeout ? 'timeout' : 'network_error' },
      data: null,
      message: isTimeout ? 'Upstream API timed out.' : 'Failed to reach upstream API.',
      rid: '',
    };
    res.status(isTimeout ? 504 : 502).json(payload);
  } finally {
    clearTimeout(timer);
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      configured: Boolean(getApiKey()),
      baseUrl: BASE_URL,
    });
  });

  app.post('/api/voltx/getnum', async (req: Request, res: Response) => {
    const rawRid = typeof req.body?.rid === 'string' ? req.body.rid.trim() : '';
    if (!rawRid || rawRid.length > 64 || !/^[a-zA-Z0-9_-]+$/.test(rawRid)) {
      const payload: UpstreamEnvelope<null> = {
        meta: { code: 400, status: 'bad_request' },
        data: null,
        message: 'Enter a valid range ID (digits without XXX, or search-picker range_id).',
        rid: '',
      };
      res.status(400).json(payload);
      return;
    }
    await forwardRequest(res, '/getnum', 'POST', { rid: rawRid });
  });

  app.get('/api/voltx/liveaccess', async (_req: Request, res: Response) => {
    await forwardRequest(res, '/liveaccess', 'GET');
  });

  app.get('/api/voltx/success-otp', async (_req: Request, res: Response) => {
    await forwardRequest(res, '/success-otp', 'GET');
  });

  app.get('/api/voltx/console', async (_req: Request, res: Response) => {
    await forwardRequest(res, '/console', 'GET');
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VOLTX SMS server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
