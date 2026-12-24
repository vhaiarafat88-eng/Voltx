import { BookOpen, Menu, Search, SlidersHorizontal } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { NavPage } from '../types';
import { formatUtcTime } from '../utils';

interface TopBarProps {
  activePage: NavPage;
  searchQuery: string;
  onSearchChange: (val: string) => void;
  onOpenMobileMenu: () => void;
  onOpenApiDocs: () => void;
  onOpenTweaks: () => void;
}

const PAGE_TITLES: Record<NavPage, string> = {
  dashboard: 'Dashboard',
  'get-number': 'Get Number',
  console: 'Console',
  'success-otp': 'Success OTP',
  'access-list': 'Access List',
  'api-docs': 'API Docs',
};

export function TopBar({
  activePage,
  searchQuery,
  onSearchChange,
  onOpenMobileMenu,
  onOpenApiDocs,
  onOpenTweaks,
}: TopBarProps) {
  const [clock, setClock] = useState(() => formatUtcTime(new Date()));

  useEffect(() => {
    const id = window.setInterval(() => {
      setClock(formatUtcTime(new Date()));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const docsActive = activePage === 'api-docs';

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-4 lg:px-6 transition-colors duration-150">
      <div className="flex items-center gap-3 min-w-0 shrink-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation"
          className="flex md:hidden h-9 w-9 items-center justify-center rounded-md border border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-900 transition-colors"
        >
          <Menu className="h-4 w-4" />
        </button>
        <h1 className="text-[15px] font-semibold tracking-tight text-slate-900 dark:text-zinc-100 whitespace-nowrap truncate">
          {PAGE_TITLES[activePage]}
        </h1>
      </div>

      <div className="flex items-center gap-2.5 min-w-0 flex-1 justify-end">
        <div className="relative hidden sm:block w-full max-w-[260px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400 dark:text-zinc-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search"
            aria-label="Search"
            className="h-8 w-full rounded-md border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900 pl-8 pr-3 text-xs text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-slate-400 dark:focus:border-zinc-600 transition-colors"
          />
        </div>

        <div className="hidden lg:flex items-center gap-1.5 text-xs text-slate-500 dark:text-zinc-400 font-mono tabular-nums whitespace-nowrap shrink-0 no-mask">
          <span className="text-slate-900 dark:text-zinc-100 font-medium">{clock}</span>
          <span aria-hidden="true">·</span>
          <span>UTC+0</span>
        </div>

        <button
          type="button"
          onClick={onOpenApiDocs}
          className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
            docsActive
              ? 'accent-soft-bg accent-text accent-border'
              : 'border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800'
          }`}
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span>API Docs</span>
        </button>

        <button
          type="button"
          onClick={onOpenTweaks}
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 text-xs font-medium text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>Tweaks</span>
        </button>
      </div>
    </header>
  );
}
