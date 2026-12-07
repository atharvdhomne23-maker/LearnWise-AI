import {
  BarChart3,
  BookOpen,
  Code2,
  Cpu,
  FlaskConical,
  Home,
  Menu,
  RotateCcw,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { useUiTheme } from '../context/UiThemeContext';

export type AppPage = 'overview' | 'study-hub' | 'code-lab' | 'learning-os' | 'analytics' | 'tech';

interface TopBarProps {
  currentPage: AppPage;
  onNavigate: (page: AppPage) => void;
  onStartLearning: () => void;
  isCreatingSession?: boolean;
}

export function TopBar({
  currentPage,
  onNavigate,
  onStartLearning,
  isCreatingSession = false,
}: TopBarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { themeId, isDark } = useUiTheme();

  const navItems: Array<{ id: AppPage; label: string }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'study-hub', label: 'Study Hub' },
    { id: 'code-lab', label: 'Code Lab' },
    { id: 'learning-os', label: 'Learning OS' },
    { id: 'analytics', label: 'Analytics' },
    { id: 'tech', label: 'Tech' },
  ];

  const handleNavClick = (page: AppPage) => {
    onNavigate(page);
    setMobileMenuOpen(false);
  };

  const headerSurface = isDark
    ? 'border-white/10 bg-[#0D0C17]/95'
    : themeId === 'editorial'
      ? 'border-indigo-950/10 bg-[#FAF9FD]/95'
      : 'border-orange-950/10 bg-[#FFF6F1]/95';

  const brandText = isDark ? 'text-white' : 'text-stone-950';

  const activeNavClass = isDark
    ? 'border-violet-400 text-white'
    : themeId === 'editorial'
      ? 'border-violet-600 text-stone-950'
      : 'border-[#F97316] text-stone-950';

  const inactiveNavClass = isDark
    ? 'border-transparent text-slate-400 hover:text-slate-100 hover:border-white/20'
    : 'border-transparent text-stone-600 hover:text-stone-950 hover:border-stone-400';

  const ctaButtonClass = isDark
    ? 'bg-violet-600 text-white hover:bg-violet-500 focus-visible:outline-violet-400'
    : themeId === 'editorial'
      ? 'bg-violet-600 text-white hover:bg-violet-700 focus-visible:outline-violet-600'
      : 'bg-[#F97316] text-white hover:bg-orange-600 focus-visible:outline-orange-600';

  return (
    <header className={`sticky top-0 z-30 border-b backdrop-blur-xs ${headerSurface}`}>
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick('overview')}
          className={`font-display text-lg font-bold tracking-tight whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 ${brandText}`}
        >
          LearnWise AI
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6">
          {navItems.map((item) => {
            const isActive = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`text-sm font-medium whitespace-nowrap shrink-0 pb-0.5 border-b-2 transition-colors ${
                  isActive ? activeNavClass : inactiveNavClass
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary CTA + mobile menu toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            disabled={isCreatingSession}
            onClick={() => {
              setMobileMenuOpen(false);
              onStartLearning();
            }}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-60 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 ${ctaButtonClass}`}
          >
            {isCreatingSession ? 'Starting...' : 'Start Learning'}
          </button>

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className={`inline-flex md:hidden items-center justify-center rounded-lg border p-2 min-h-10 min-w-10 ${
              isDark
                ? 'border-white/10 bg-white/5 text-slate-200 hover:bg-white/10'
                : 'border-stone-900/15 bg-white text-stone-800 hover:bg-stone-100'
            }`}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className={`border-t px-4 py-3 md:hidden ${
            isDark
              ? 'border-white/10 bg-[#121020]'
              : 'border-stone-900/10 bg-white'
          }`}
        >
          <div className="flex flex-col gap-1">
            {navItems.map((item) => {
              const isActive = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm font-medium ${
                    isDark
                      ? isActive
                        ? 'bg-violet-600/20 text-white'
                        : 'text-slate-300 hover:bg-white/5'
                      : isActive
                        ? 'bg-violet-600 text-white'
                        : 'text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}

interface SidebarRailProps {
  currentPage: AppPage;
  onNavigate: (page: AppPage) => void;
  onRestartOrStart: () => void;
}

export function SidebarRail({
  currentPage,
  onNavigate,
  onRestartOrStart,
}: SidebarRailProps) {
  const { themeId, isDark } = useUiTheme();
  const items: Array<{
    id: AppPage;
    label: string;
    Icon: typeof Home;
  }> = [
    { id: 'overview', label: 'Overview', Icon: Home },
    { id: 'study-hub', label: 'Study Hub', Icon: BookOpen },
    { id: 'code-lab', label: 'Code Lab', Icon: Code2 },
    { id: 'learning-os', label: 'Learning OS', Icon: Cpu },
    { id: 'analytics', label: 'Analytics', Icon: BarChart3 },
    { id: 'tech', label: 'Tech Lab', Icon: FlaskConical },
  ];

  const railClass = isDark
    ? 'border-white/10 bg-[#0D0C17]'
    : themeId === 'editorial'
      ? 'border-stone-900/10 bg-[#F4F2FA]'
      : 'border-orange-950/10 bg-[#FFF0E8]';

  return (
    <aside
      aria-label="Workspace navigation rail"
      className={`hidden lg:flex w-16 shrink-0 flex-col items-center justify-between border-r py-6 ${railClass}`}
    >
      <div className="flex flex-col items-center gap-3">
        {items.map(({ id, label, Icon }) => {
          const isActive = currentPage === id;
          return (
            <button
              key={id}
              type="button"
              title={label}
              aria-label={label}
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onNavigate(id)}
              className={`flex h-10 w-10 items-center justify-center rounded-xl transition-colors ${
                isDark
                  ? isActive
                    ? 'bg-violet-600 text-white'
                    : 'text-slate-400 hover:bg-white/10 hover:text-white'
                  : isActive
                    ? themeId === 'editorial'
                      ? 'bg-violet-600 text-white'
                      : 'bg-[#F97316] text-white'
                    : 'text-stone-600 hover:bg-stone-900/10 hover:text-stone-950'
              }`}
            >
              <Icon className="h-4.5 w-4.5" />
            </button>
          );
        })}
      </div>

      <button
        type="button"
        title="Start Fresh Practice Run"
        aria-label="Start Fresh Practice Run"
        onClick={onRestartOrStart}
        className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-colors ${
          isDark
            ? 'border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10 hover:text-white'
            : 'border-stone-900/15 bg-white text-stone-700 hover:bg-stone-100 hover:text-stone-950'
        }`}
      >
        <RotateCcw className="h-4 w-4" />
      </button>
    </aside>
  );
}
