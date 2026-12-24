import {
  forwardVoltxRequest,
  readRequestBody,
  sendJson,
  type ApiRequest,
  type ApiResponse,
  type UpstreamEnvelope,
} from '../_voltxProxy.js';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    sendJson(res, 405, {
      meta: { code: 405, status: 'method_not_allowed' },
      data: null,
      message: 'Method not allowed',
      rid: '',
    });
    return;
  }

  const body = await readRequestBody(req);
  const rawRid = typeof body?.rid === 'string' ? body.rid.trim() : '';
  if (!rawRid || rawRid.length > 64 || !/^[a-zA-Z0-9_-]+$/.test(rawRid)) {
    const payload: UpstreamEnvelope<null> = {
      meta: { code: 400, status: 'bad_request' },
      data: null,
      message: 'Enter a valid range ID (digits without XXX, or search-picker range_id).',
      rid: '',
    };
    sendJson(res, 400, payload);
    return;
  }

  await forwardVoltxRequest(res, '/getnum', 'POST', { rid: rawRid });
}
