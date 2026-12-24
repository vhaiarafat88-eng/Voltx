import {
  forwardVoltxRequest,
  sendJson,
  type ApiRequest,
  type ApiResponse,
} from '../_voltxProxy.js';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'GET') {
    sendJson(res, 405, {
      meta: { code: 405, status: 'method_not_allowed' },
      data: null,
      message: 'Method not allowed',
      rid: '',
    });
    return;
  }

  await forwardVoltxRequest(res, '/success-otp', 'GET');
}
