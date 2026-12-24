import { useCallback, useEffect, useState } from 'react';
import { fetchConsole, fetchHealth, fetchLiveAccess, fetchSuccessOtp } from './api';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { TweaksDrawer } from './components/TweaksDrawer';
import { AccessListView } from './components/views/AccessListView';
import { ApiDocsView } from './components/views/ApiDocsView';
import { ConsoleView } from './components/views/ConsoleView';
import { DashboardView } from './components/views/DashboardView';
import { GetNumberView } from './components/views/GetNumberView';
import { SuccessOtpView } from './components/views/SuccessOtpView';
import type {
  AllocatedRecord,
  ConsoleHit,
  LiveAccessService,
  NavPage,
  OtpEntry,
  TweakSettings,
} from './types';
import { DEFAULT_TWEAKS, loadJson, saveJson } from './utils';

const TWEAKS_KEY = 'voltx_tweaks_v1';
const HISTORY_KEY = 'voltx_allocated_history_v1';
const DEFAULT_BASE_URL = 'https://voltx-mu.vercel.app';

export default function App() {
  const [activePage, setActivePage] = useState<NavPage>('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [tweaksOpen, setTweaksOpen] = useState(false);
  const [selectedRid, setSelectedRid] = useState('');

  const [tweaks, setTweaks] = useState<TweakSettings>(() => ({
    ...DEFAULT_TWEAKS,
    ...loadJson<Partial<TweakSettings>>(TWEAKS_KEY, {}),
  }));

  const [history, setHistory] = useState<AllocatedRecord[]>(() =>
    loadJson<AllocatedRecord[]>(HISTORY_KEY, [])
  );

  const [configured, setConfigured] = useState<boolean | null>(null);
  const [baseUrl, setBaseUrl] = useState(DEFAULT_BASE_URL);

  const [services, setServices] = useState<LiveAccessService[]>([]);
  const [otps, setOtps] = useState<OtpEntry[]>([]);
  const [hits, setHits] = useState<ConsoleHit[]>([]);

  const [loadingAccess, setLoadingAccess] = useState(false);
  const [loadingOtp, setLoadingOtp] = useState(false);
  const [loadingConsole, setLoadingConsole] = useState(false);

  const [accessError, setAccessError] = useState<string | null>(null);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [consoleError, setConsoleError] = useState<string | null>(null);

  const [autoRefreshOtp, setAutoRefreshOtp] = useState(true);
  const [autoRefreshConsole, setAutoRefreshConsole] = useState(true);

  useEffect(() => {
    const root = document.documentElement;
    if (tweaks.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.setAttribute('data-accent', tweaks.accent);
    root.style.setProperty('--font-sans', `'${tweaks.font}', system-ui, -apple-system, sans-serif`);
    saveJson(TWEAKS_KEY, tweaks);
  }, [tweaks]);

  useEffect(() => {
    saveJson(HISTORY_KEY, history);
  }, [history]);

  const updateTweak = <K extends keyof TweakSettings>(key: K, value: TweakSettings[K]) => {
    setTweaks((prev) => ({ ...prev, [key]: value }));
  };

  const loadLiveAccess = useCallback(async () => {
    setLoadingAccess(true);
    setAccessError(null);
    try {
      const res = await fetchLiveAccess();
      if (res.meta?.code === 200 && res.data) {
        setServices(Array.isArray(res.data.services) ? res.data.services : []);
      } else {
        setAccessError(res.message || 'Failed to load access list.');
      }
    } catch {
      setAccessError('Failed to load access list.');
    } finally {
      setLoadingAccess(false);
    }
  }, []);

  const loadSuccessOtp = useCallback(async () => {
    setLoadingOtp(true);
    setOtpError(null);
    try {
      const res = await fetchSuccessOtp();
      if (res.meta?.code === 200 && res.data) {
        setOtps(Array.isArray(res.data.otps) ? res.data.otps : []);
      } else {
        setOtpError(res.message || 'Failed to load OTPs.');
      }
    } catch {
      setOtpError('Failed to load OTPs.');
    } finally {
      setLoadingOtp(false);
    }
  }, []);

  const loadConsole = useCallback(async () => {
    setLoadingConsole(true);
    setConsoleError(null);
    try {
      const res = await fetchConsole();
      if (res.meta?.code === 200 && res.data) {
        setHits(Array.isArray(res.data.hits) ? res.data.hits : []);
      } else {
        setConsoleError(res.message || 'Failed to load console.');
      }
    } catch {
      setConsoleError('Failed to load console.');
    } finally {
      setLoadingConsole(false);
    }
  }, []);

  const refreshAll = useCallback(() => {
    void loadLiveAccess();
    void loadSuccessOtp();
    void loadConsole();
  }, [loadLiveAccess, loadSuccessOtp, loadConsole]);

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const health = await fetchHealth();
        if (!active) return;
        setConfigured(health.configured);
        if (health.configured) {
          refreshAll();
        }
      } catch {
        if (!active) return;
        setConfigured(false);
      }
    };
    void init();
    return () => {
      active = false;
    };
  }, [refreshAll]);

  useEffect(() => {
    if (!autoRefreshOtp || !configured) return;
    const id = window.setInterval(() => {
      void loadSuccessOtp();
    }, 2000);
    return () => window.clearInterval(id);
  }, [autoRefreshOtp, configured, loadSuccessOtp]);

  useEffect(() => {
    if (!autoRefreshConsole || !configured) return;
    const id = window.setInterval(() => {
      void loadConsole();
    }, 2000);
    return () => window.clearInterval(id);
  }, [autoRefreshConsole, configured, loadConsole]);

  const handleUseRange = (rid: string) => {
    setSelectedRid(rid);
    setActivePage('get-number');
  };

  const handleAddRecord = (record: AllocatedRecord) => {
    setHistory((prev) => [record, ...prev].slice(0, 100));
  };

  const handleClearHistory = () => {
    setHistory([]);
  };

  const compact = tweaks.density === 'compact';
  const dashboardLoading = loadingAccess || loadingOtp || loadingConsole;
  const dashboardError = accessError || otpError || consoleError;

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 transition-colors duration-150">
      <Sidebar
        activePage={activePage}
        onNavigate={(page) => {
          setActivePage(page);
          setSearchQuery('');
        }}
        sidebarMode={tweaks.sidebar}
        onToggleSidebar={() =>
          updateTweak('sidebar', tweaks.sidebar === 'expanded' ? 'collapsed' : 'expanded')
        }
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onOpenTweaks={() => setTweaksOpen(true)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          activePage={activePage}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenApiDocs={() => {
            setActivePage('api-docs');
            setSearchQuery('');
          }}
          onOpenTweaks={() => setTweaksOpen(true)}
        />

        <main className={`flex-1 w-full max-w-[1280px] mx-auto ${compact ? 'p-3.5 lg:p-5' : 'p-4 lg:p-6'}`}>
          {activePage === 'dashboard' && (
            <DashboardView
              configured={configured}
              hideNumbers={tweaks.hideNumbers}
              compact={compact}
              services={services}
              otps={otps}
              hits={hits}
              history={history}
              loading={dashboardLoading}
              error={dashboardError}
              onRefresh={refreshAll}
              onNavigate={setActivePage}
              onQuickGetNumber={handleUseRange}
            />
          )}

          {activePage === 'get-number' && (
            <GetNumberView
              initialRid={selectedRid}
              hideNumbers={tweaks.hideNumbers}
              compact={compact}
              checkRangeHits={tweaks.checkRangeHits}
              services={services}
              history={history}
              searchQuery={searchQuery}
              onAddRecord={handleAddRecord}
              onClearHistory={handleClearHistory}
            />
          )}

          {activePage === 'console' && (
            <ConsoleView
              hits={hits}
              loading={loadingConsole}
              error={consoleError}
              autoRefresh={autoRefreshConsole}
              hideNumbers={tweaks.hideNumbers}
              compact={compact}
              searchQuery={searchQuery}
              onToggleAutoRefresh={() => setAutoRefreshConsole((v) => !v)}
              onRefresh={() => void loadConsole()}
              onUseRange={handleUseRange}
            />
          )}

          {activePage === 'success-otp' && (
            <SuccessOtpView
              otps={otps}
              loading={loadingOtp}
              error={otpError}
              autoRefresh={autoRefreshOtp}
              hideNumbers={tweaks.hideNumbers}
              compact={compact}
              searchQuery={searchQuery}
              onToggleAutoRefresh={() => setAutoRefreshOtp((v) => !v)}
              onRefresh={() => void loadSuccessOtp()}
            />
          )}

          {activePage === 'access-list' && (
            <AccessListView
              services={services}
              loading={loadingAccess}
              error={accessError}
              hideNumbers={tweaks.hideNumbers}
              compact={compact}
              searchQuery={searchQuery}
              onRefresh={() => void loadLiveAccess()}
              onUseRange={handleUseRange}
            />
          )}

          {activePage === 'api-docs' && <ApiDocsView baseUrl={baseUrl} />}
        </main>
      </div>

      <TweaksDrawer
        open={tweaksOpen}
        onClose={() => setTweaksOpen(false)}
        settings={tweaks}
        onChange={updateTweak}
      />
    </div>
  );
}
