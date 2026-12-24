import type {
  AllocatedNumber,
  ApiEnvelope,
  ConsoleData,
  HealthInfo,
  LiveAccessData,
  SuccessOtpData,
} from './types';

async function readJson<T>(res: Response): Promise<ApiEnvelope<T>> {
  try {
    return (await res.json()) as ApiEnvelope<T>;
  } catch {
    return {
      meta: { code: res.status || 500, status: 'parse_error' },
      data: null as T,
      message: 'Failed to parse server response.',
      rid: '',
    };
  }
}

export async function fetchHealth(): Promise<HealthInfo> {
  const res = await fetch('/api/health');
  if (!res.ok) {
    return {
      ok: false,
      configured: false,
      baseUrl: 'https://api.2oo9.cloud/MXS47FLFX0U/tnevs/@public/api',
    };
  }
  return (await res.json()) as HealthInfo;
}

export async function requestGetNumber(
  rid: string
): Promise<ApiEnvelope<AllocatedNumber | null>> {
  const res = await fetch('/api/voltx/getnum', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ rid }),
  });
  return readJson<AllocatedNumber | null>(res);
}

export async function fetchLiveAccess(): Promise<ApiEnvelope<LiveAccessData | null>> {
  const res = await fetch('/api/voltx/liveaccess');
  return readJson<LiveAccessData | null>(res);
}

export async function fetchSuccessOtp(): Promise<ApiEnvelope<SuccessOtpData | null>> {
  const res = await fetch('/api/voltx/success-otp');
  return readJson<SuccessOtpData | null>(res);
}

export async function fetchConsole(): Promise<ApiEnvelope<ConsoleData | null>> {
  const res = await fetch('/api/voltx/console');
  return readJson<ConsoleData | null>(res);
}
