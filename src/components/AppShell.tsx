import { useState } from 'react';
import {
  FileBarChart2,
  Home,
  LayoutDashboard,
  MapPin,
  Menu,
  Server,
  UserCircle2,
  Users,
  WifiOff,
  X,
  Download,
} from 'lucide-react';
import type { NavPage, ProfileRecord } from '../types/survey';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface AppShellProps {
  activePage: NavPage;
  onNavigate: (page: NavPage) => void;
  profile: ProfileRecord | null;
  pendingCount: number;
  headerAction?: React.ReactNode;
  children: React.ReactNode;
}

const PRIMARY_NAV: Array<{ id: NavPage; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'residents', label: 'Residents', icon: Users },
  { id: 'households', label: 'Households', icon: Home },
  { id: 'reports', label: 'Reports', icon: FileBarChart2 },
  { id: 'locations', label: 'Locations', icon: MapPin },
];

const SECONDARY_NAV: Array<{ id: NavPage; label: string; icon: typeof Server }> = [
  { id: 'server', label: 'Server', icon: Server },
  { id: 'profile', label: 'Profile', icon: UserCircle2 },
];

const PAGE_TITLES: Record<NavPage, string> = {
  dashboard: 'Dashboard',
  residents: 'Residents',
  households: 'Households',
  reports: 'Reports',
  locations: 'Locations',
  server: 'Server',
  profile: 'Profile',
};

export function AppShell({
  activePage,
  onNavigate,
  profile,
  pendingCount,
  headerAction,
  children,
}: AppShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const isOnline = useOnlineStatus();
  const { isInstallable, install } = usePWAInstall();

  const handleSelect = (page: NavPage) => {
    onNavigate(page);
    setDrawerOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#111827] lg:flex">
      {/* Desktop / Tablet Persistent Navigation Rail */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:fixed lg:inset-y-0 lg:left-0 bg-white border-r border-[#E2E6EC] z-30">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-[#E2E6EC]">
          <img
            src="/src/assets/images/barangay_seal_emblem_1797699197507.jpg"
            alt="BIS Field Survey emblem"
            referrerPolicy="no-referrer"
            className="w-9 h-9 rounded-xl object-cover shrink-0 bg-[#0F5C5E]"
          />
          <span className="font-display font-bold text-[15px] tracking-tight text-[#111827] whitespace-nowrap truncate">
            BIS Field Survey
          </span>
        </div>

        <nav className="flex-1 px-3 py-4 flex flex-col overflow-y-auto" aria-label="Main navigation">
          <div className="space-y-1">
            {PRIMARY_NAV.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`w-full min-h-[44px] px-3 rounded-xl flex items-center justify-between text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-[#EEF5F5] text-[#0F5C5E] font-semibold'
                      : 'text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827]'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={isActive ? 2.2 : 1.85} />
                    {item.label}
                  </span>
                  {item.id === 'reports' && pendingCount > 0 && (
                    <span className="font-mono-data text-[12px] text-[#B45309] font-semibold">
                      {pendingCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="my-4 border-t border-[#E2E6EC]" role="separator" />

          <div className="space-y-1">
            {SECONDARY_NAV.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`w-full min-h-[44px] px-3 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-[#EEF5F5] text-[#0F5C5E] font-semibold'
                      : 'text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827]'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={isActive ? 2.2 : 1.85} />
                  {item.label}
                </button>
              );
            })}
          </div>
        </nav>

        <div className="p-4 border-t border-[#E2E6EC] space-y-3">
          {isInstallable && (
            <button
              type="button"
              onClick={install}
              className="w-full min-h-[40px] px-3 rounded-xl bg-[#0F5C5E] text-white text-xs font-semibold flex items-center justify-center gap-2 hover:bg-[#0B4648] transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Install Android App
            </button>
          )}
          <div className="flex items-center justify-between text-xs text-[#6B7280]">
            <span className="truncate font-medium text-[#374151]">
              {profile?.name || 'Enumerator'}
            </span>
            <span className="whitespace-nowrap shrink-0">
              {isOnline ? 'SQLite ready' : 'Offline'}
            </span>
          </div>
        </div>
      </aside>

      {/* Mobile Slide-Over Drawer (Android Navigation Drawer) */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40 transition-opacity"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[82vw] bg-white h-full flex flex-col shadow-xl z-10 pt-safe pb-safe">
            <div className="h-16 px-4 flex items-center justify-between border-b border-[#E2E6EC]">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src="/src/assets/images/barangay_seal_emblem_1797699197507.jpg"
                  alt="BIS Field Survey emblem"
                  referrerPolicy="no-referrer"
                  className="w-9 h-9 rounded-xl object-cover shrink-0 bg-[#0F5C5E]"
                />
                <div className="min-w-0">
                  <div className="font-display font-bold text-sm text-[#111827] truncate">
                    BIS Field Survey
                  </div>
                  <div className="text-xs text-[#6B7280] truncate">
                    {profile?.name || 'Field Enumerator'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-[#4B5563] hover:bg-[#F3F4F6]"
                aria-label="Close navigation menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 p-3 overflow-y-auto" aria-label="Mobile navigation drawer">
              <div className="space-y-1">
                {PRIMARY_NAV.map((item) => {
                  const Icon = item.icon;
                  const isActive = activePage === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelect(item.id)}
                      className={`w-full min-h-[48px] px-3.5 rounded-xl flex items-center justify-between text-sm font-medium transition-colors whitespace-nowrap ${
                        isActive
                          ? 'bg-[#EEF5F5] text-[#0F5C5E] font-semibold'
                          : 'text-[#374151] active:bg-[#F3F4F6]'
                      }`}
                    >
                      <span className="flex items-center gap-3.5">
                        <Icon className="w-5 h-5 shrink-0" strokeWidth={isActive ? 2.2 : 1.85} />
                        {item.label}
                      </span>
                      {item.id === 'reports' && pendingCount > 0 && (
                        <span className="font-mono-data text-xs font-semibold text-[#B45309]">
                          {pendingCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="my-4 border-t border-[#E2E6EC]" role="separator" />

              <div className="space-y-1">
                {SECONDARY_NAV.map((item) => {
                  const Icon = item.icon;
                  const isActive = activePage === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelect(item.id)}
                      className={`w-full min-h-[48px] px-3.5 rounded-xl flex items-center gap-3.5 text-sm font-medium transition-colors whitespace-nowrap ${
                        isActive
                          ? 'bg-[#EEF5F5] text-[#0F5C5E] font-semibold'
                          : 'text-[#374151] active:bg-[#F3F4F6]'
                      }`}
                    >
                      <Icon className="w-5 h-5 shrink-0" strokeWidth={isActive ? 2.2 : 1.85} />
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </nav>

            <div className="p-4 border-t border-[#E2E6EC] space-y-2">
              {isInstallable && (
                <button
                  type="button"
                  onClick={install}
                  className="w-full min-h-[44px] px-4 rounded-xl bg-[#0F5C5E] text-white text-sm font-semibold flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  Install on Android
                </button>
              )}
              <p className="text-xs text-[#6B7280] text-center">
                {isOnline ? 'Local SQLite active · Sync ready' : 'Offline mode · Saved locally'}
              </p>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
        {/* Top App Bar (compact 56px on mobile, clean single-row on desktop) */}
        <header className="sticky top-0 z-20 h-14 lg:h-16 bg-white/95 backdrop-blur-sm border-b border-[#E2E6EC] px-3 sm:px-6 flex items-center justify-between gap-4 pt-safe">
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden min-w-[44px] min-h-[44px] -ml-1 rounded-xl flex items-center justify-center text-[#111827] active:bg-[#F3F4F6]"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-display font-bold text-[17px] lg:text-[20px] tracking-tight text-[#111827] truncate">
              {PAGE_TITLES[activePage]}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!isOnline && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B45309] whitespace-nowrap">
                <WifiOff className="w-3.5 h-3.5" />
                Offline
              </span>
            )}
            {headerAction}
          </div>
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-5 lg:py-7 pb-24 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Android Bottom Navigation Bar (5 Primary Pages) */}
      <nav
        aria-label="Primary bottom navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E2E6EC] pb-safe"
      >
        <div className="grid grid-cols-5 h-16">
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`relative flex flex-col items-center justify-center min-h-[48px] transition-colors active:bg-[#F3F4F6] ${
                  isActive ? 'text-[#0F5C5E]' : 'text-[#6B7280]'
                }`}
              >
                <span
                  className={`flex items-center justify-center w-12 h-7 rounded-full transition-colors ${
                    isActive ? 'bg-[#EEF5F5]' : ''
                  }`}
                >
                  <Icon className="w-[20px] h-[20px]" strokeWidth={isActive ? 2.25 : 1.75} />
                </span>
                <span className={`text-[11px] leading-tight mt-0.5 truncate max-w-full px-0.5 ${isActive ? 'font-semibold' : 'font-medium'}`}>
                  {item.label}
                </span>
                {item.id === 'reports' && pendingCount > 0 && (
                  <span className="absolute top-1.5 right-3 font-mono-data text-[10px] font-bold text-[#B45309]">
                    {pendingCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
