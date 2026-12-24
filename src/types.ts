export interface ApiMeta {
  code: number;
  status: string;
}

export interface ApiEnvelope<T> {
  meta: ApiMeta;
  data: T;
  message: string;
  rid: string;
}

export interface AllocatedNumber {
  full_number: string;
  national_number: string;
  no_plus_number: string;
  country: string;
  operator: string;
}

export interface AllocatedRecord extends AllocatedNumber {
  id: string;
  rid: string;
  allocatedAt: number;
}

export interface LiveAccessService {
  sid: string;
  last_at: number;
  ranges: string[];
}

export interface LiveAccessData {
  cached: boolean;
  services: LiveAccessService[];
}

export interface OtpEntry {
  otp_id: string;
  number: string;
  message: string;
  time: number;
}

export interface SuccessOtpData {
  cached: boolean;
  otps: OtpEntry[];
}

export interface ConsoleHit {
  range: string;
  sid: string;
  message: string;
  time: number;
}

export interface ConsoleData {
  cached: boolean;
  hits: ConsoleHit[];
}

export interface HealthInfo {
  ok: boolean;
  configured: boolean;
  baseUrl: string;
}

export type NavPage =
  | 'dashboard'
  | 'get-number'
  | 'console'
  | 'success-otp'
  | 'access-list'
  | 'api-docs';

export type AccentColor = 'emerald' | 'blue' | 'violet' | 'amber' | 'rose';
export type DensityMode = 'comfortable' | 'compact';
export type SidebarMode = 'expanded' | 'collapsed';
export type FontChoice =
  | 'Plus Jakarta Sans'
  | 'Manrope'
  | 'DM Sans'
  | 'Outfit'
  | 'Public Sans';

export interface TweakSettings {
  theme: 'dark' | 'light';
  accent: AccentColor;
  density: DensityMode;
  sidebar: SidebarMode;
  hideNumbers: boolean;
  checkRangeHits: boolean;
  font: FontChoice;
}
