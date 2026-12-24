import {
  Activity,
  BookOpen,
  Inbox,
  LayoutDashboard,
  ListChecks,
  PanelLeftClose,
  PanelLeftOpen,
  PhoneCall,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type { NavPage, SidebarMode } from '../types';

interface SidebarProps {
  activePage: NavPage;
  onNavigate: (page: NavPage) => void;
  sidebarMode: SidebarMode;
  onToggleSidebar: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenTweaks: () => void;
}

interface NavItem {
  id: NavPage;
  label: string;
  icon: typeof LayoutDashboard;
}

const PRIMARY_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'get-number', label: 'Get Number', icon: PhoneCall },
  { id: 'console', label: 'Console', icon: Activity },
  { id: 'success-otp', label: 'Success OTP', icon: Inbox },
  { id: 'access-list', label: 'Access List', icon: ListChecks },
  { id: 'api-docs', label: 'API Docs', icon: BookOpen },
];

export function Sidebar({
  activePage,
  onNavigate,
  sidebarMode,
  onToggleSidebar,
  mobileOpen,
  onCloseMobile,
  onOpenTweaks,
}: SidebarProps) {
  const collapsed = sidebarMode === 'collapsed';

  const navContent = (isMobile: boolean) => {
    const showText = isMobile || !collapsed;
    return (
      <div className="flex h-full flex-col bg-white dark:bg-zinc-950 border-r border-slate-200 dark:border-zinc-800 transition-colors duration-150">
        <div
          className={`flex h-14 shrink-0 items-center border-b border-slate-200 dark:border-zinc-800 ${
            showText ? 'justify-between px-4' : 'justify-center px-2'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              onNavigate('dashboard');
              onCloseMobile();
            }}
            className="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-md"
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md accent-bg text-sm font-bold leading-none">
              V
            </span>
            {showText && (
              <span className="text-[15px] font-bold tracking-tight text-slate-900 dark:text-zinc-100 whitespace-nowrap">
                VOLTX SMS.
              </span>
            )}
          </button>

          {isMobile ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation"
              className="flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            showText && (
              <button
                type="button"
                onClick={onToggleSidebar}
                aria-label="Collapse sidebar"
                className="flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:text-zinc-500 dark:hover:bg-zinc-900 dark:hover:text-zinc-200 transition-colors"
              >
                <PanelLeftClose className="h-4 w-4" />
              </button>
            )
          )}
        </div>

        <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-1">
          {PRIMARY_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onNavigate(item.id);
                  onCloseMobile();
                }}
                title={!showText ? item.label : undefined}
                className={`flex w-full items-center rounded-md text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                  showText ? 'gap-2.5 px-3 py-2' : 'justify-center px-0 py-2.5'
                } ${
                  active
                    ? 'accent-soft-bg accent-text'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {showText && <span className="whitespace-nowrap truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        <div className="shrink-0 border-t border-slate-200 dark:border-zinc-800 p-2.5 space-y-1">
          {!isMobile && !showText && (
            <button
              type="button"
              onClick={onToggleSidebar}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="flex w-full items-center justify-center rounded-md py-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100 transition-colors"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              onOpenTweaks();
              onCloseMobile();
            }}
            title={!showText ? 'Tweaks' : undefined}
            className={`flex w-full items-center rounded-md text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100 transition-colors ${
              showText ? 'gap-2.5 px-3 py-2' : 'justify-center px-0 py-2.5'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4 shrink-0" />
            {showText && <span className="whitespace-nowrap">Tweaks</span>}
          </button>
        </div>
      </div>
    );
  };

  return (
    <>
      <aside
        className={`hidden md:block shrink-0 transition-[width] duration-200 ease-out ${
          collapsed ? 'w-[64px]' : 'w-[240px]'
        }`}
      >
        <div className="sticky top-0 h-screen">{navContent(false)}</div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <button
            type="button"
            aria-label="Close overlay"
            onClick={onCloseMobile}
            className="fixed inset-0 bg-slate-950/40 dark:bg-black/60"
          />
          <div className="relative z-10 h-full w-[256px] max-w-[82vw]">
            {navContent(true)}
          </div>
        </div>
      )}
    </>
  );
}
