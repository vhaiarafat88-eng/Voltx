import { getApiKey, resolveBaseUrl, sendJson, type ApiRequest, type ApiResponse } from './_voltxProxy.js';

export default function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'GET') {
    sendJson(res, 405, { ok: false, message: 'Method not allowed' });
    return;
  }
  sendJson(res, 200, {
    ok: true,
    configured: Boolean(getApiKey()),
    baseUrl: resolveBaseUrl(),
  });
}
