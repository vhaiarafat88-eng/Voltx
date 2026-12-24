import { Moon, Sun, X } from 'lucide-react';
import type { AccentColor, FontChoice, TweakSettings } from '../types';

interface TweaksDrawerProps {
  open: boolean;
  onClose: () => void;
  settings: TweakSettings;
  onChange: <K extends keyof TweakSettings>(key: K, value: TweakSettings[K]) => void;
}

const ACCENTS: { id: AccentColor; label: string; color: string }[] = [
  { id: 'emerald', label: 'Emerald', color: '#059669' },
  { id: 'blue', label: 'Blue', color: '#2563eb' },
  { id: 'violet', label: 'Violet', color: '#7c3aed' },
  { id: 'amber', label: 'Amber', color: '#d97706' },
  { id: 'rose', label: 'Rose', color: '#e11d48' },
];

const FONTS: FontChoice[] = [
  'Plus Jakarta Sans',
  'Manrope',
  'DM Sans',
  'Outfit',
  'Public Sans',
];

function SegmentButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 px-2.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap ${
        active
          ? 'bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 border border-slate-200 dark:border-zinc-700'
          : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 border border-transparent'
      }`}
    >
      {children}
    </button>
  );
}

export function TweaksDrawer({ open, onClose, settings, onChange }: TweaksDrawerProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label="Close tweaks"
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/35 dark:bg-black/55"
      />
      <aside className="relative z-10 flex h-full w-[300px] max-w-[90vw] flex-col border-l border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950">
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-slate-200 dark:border-zinc-800 px-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">Tweaks</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          <section className="space-y-2">
            <p className="text-xs font-medium text-slate-500 dark:text-zinc-400">Theme</p>
            <div className="flex gap-1 rounded-md bg-slate-100 dark:bg-zinc-900 p-1">
              <SegmentButton
                active={settings.theme === 'dark'}
                onClick={() => onChange('theme', 'dark')}
              >
                <Moon className="h-3.5 w-3.5" />
                <span>Dark</span>
              </SegmentButton>
              <SegmentButton
                active={settings.theme === 'light'}
                onClick={() => onChange('theme', 'light')}
              >
                <Sun className="h-3.5 w-3.5" />
                <span>Light</span>
              </SegmentButton>
            </div>
          </section>

          <section className="space-y-2">
            <p className="text-xs font-medium text-slate-500 dark:text-zinc-400">Accent color</p>
            <div className="flex items-center gap-2.5">
              {ACCENTS.map((item) => {
                const selected = settings.accent === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onChange('accent', item.id)}
                    aria-label={item.label}
                    title={item.label}
                    style={{ backgroundColor: item.color }}
                    className={`h-7 w-7 rounded-full transition-transform duration-150 ${
                      selected
                        ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-zinc-100 ring-offset-white dark:ring-offset-zinc-950 scale-105'
                        : 'hover:scale-105'
                    }`}
                  />
                );
              })}
            </div>
          </section>

          <section className="space-y-2">
            <p className="text-xs font-medium text-slate-500 dark:text-zinc-400">Density</p>
            <div className="flex gap-1 rounded-md bg-slate-100 dark:bg-zinc-900 p-1">
              <SegmentButton
                active={settings.density === 'comfortable'}
                onClick={() => onChange('density', 'comfortable')}
              >
                Comfortable
              </SegmentButton>
              <SegmentButton
                active={settings.density === 'compact'}
                onClick={() => onChange('density', 'compact')}
              >
                Compact
              </SegmentButton>
            </div>
          </section>

          <section className="space-y-2">
            <p className="text-xs font-medium text-slate-500 dark:text-zinc-400">Sidebar</p>
            <div className="flex gap-1 rounded-md bg-slate-100 dark:bg-zinc-900 p-1">
              <SegmentButton
                active={settings.sidebar === 'expanded'}
                onClick={() => onChange('sidebar', 'expanded')}
              >
                Expanded
              </SegmentButton>
              <SegmentButton
                active={settings.sidebar === 'collapsed'}
                onClick={() => onChange('sidebar', 'collapsed')}
              >
                Collapsed
              </SegmentButton>
            </div>
          </section>

          <section className="space-y-2">
            <p className="text-xs font-medium text-slate-500 dark:text-zinc-400">Privacy</p>
            <div className="flex gap-1 rounded-md bg-slate-100 dark:bg-zinc-900 p-1">
              <SegmentButton
                active={!settings.hideNumbers}
                onClick={() => onChange('hideNumbers', false)}
              >
                Show numbers
              </SegmentButton>
              <SegmentButton
                active={settings.hideNumbers}
                onClick={() => onChange('hideNumbers', true)}
              >
                Hide numbers
              </SegmentButton>
            </div>
          </section>

          <section className="space-y-2">
            <p className="text-xs font-medium text-slate-500 dark:text-zinc-400">
              Already hit on this range
            </p>
            <div className="flex gap-1 rounded-md bg-slate-100 dark:bg-zinc-900 p-1">
              <SegmentButton
                active={settings.checkRangeHits}
                onClick={() => onChange('checkRangeHits', true)}
              >
                On
              </SegmentButton>
              <SegmentButton
                active={!settings.checkRangeHits}
                onClick={() => onChange('checkRangeHits', false)}
              >
                Off
              </SegmentButton>
            </div>
          </section>

          <section className="space-y-2">
            <p className="text-xs font-medium text-slate-500 dark:text-zinc-400">Font</p>
            <div className="space-y-1">
              {FONTS.map((font) => {
                const active = settings.font === font;
                return (
                  <button
                    key={font}
                    type="button"
                    onClick={() => onChange('font', font)}
                    style={{ fontFamily: `'${font}', system-ui, sans-serif` }}
                    className={`flex w-full items-center justify-between rounded-md border px-3 py-2 text-xs font-medium transition-colors ${
                      active
                        ? 'accent-soft-bg accent-text accent-border'
                        : 'border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-900'
                    }`}
                  >
                    <span>{font}</span>
                    {active && <span className="text-[11px]">Active</span>}
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </aside>
    </div>
  );
}
