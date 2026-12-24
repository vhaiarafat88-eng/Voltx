import type { TweakSettings } from './types';

export const DEFAULT_TWEAKS: TweakSettings = {
  theme: 'dark',
  accent: 'blue',
  density: 'comfortable',
  sidebar: 'expanded',
  hideNumbers: false,
  checkRangeHits: true,
  font: 'Plus Jakarta Sans',
};

export function maskDigits(value: string, hideNumbers: boolean): string {
  if (!hideNumbers) return value;
  return value.replace(/\d/g, '•');
}

export function cleanRangeId(range: string): string {
  return range.replace(/X+$/i, '').trim();
}

export function extractOtpCode(message: string): string | null {
  const match = message.match(/\b(\d{4,8})\b/);
  return match ? match[1] : null;
}

export function formatUtcTime(date: Date): string {
  const h = String(date.getUTCHours()).padStart(2, '0');
  const m = String(date.getUTCMinutes()).padStart(2, '0');
  const s = String(date.getUTCSeconds()).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

export function formatTimestamp(ms: number): string {
  if (!ms || Number.isNaN(ms)) return '—';
  const d = new Date(ms);
  const h = String(d.getUTCHours()).padStart(2, '0');
  const m = String(d.getUTCMinutes()).padStart(2, '0');
  const s = String(d.getUTCSeconds()).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

export function formatRelativeTime(ms: number): string {
  if (!ms || Number.isNaN(ms)) return '—';
  const diff = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diff < 60) return `${diff}s ago`;
  const mins = Math.floor(diff / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}
