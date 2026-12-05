import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type UiThemeId = 'editorial' | 'midnight' | 'ivory';

export interface UiThemeOption {
  id: UiThemeId;
  label: string;
  tagline: string;
}

export const UI_THEME_OPTIONS: UiThemeOption[] = [
  {
    id: 'editorial',
    label: 'Editorial Mix',
    tagline: 'Graph paper, tactile folders & coral capsules',
  },
  {
    id: 'midnight',
    label: 'Midnight Bento',
    tagline: 'Obsidian dark studio & violet rings',
  },
  {
    id: 'ivory',
    label: 'Warm Ivory',
    tagline: 'Soft peach ivory & terracotta accents',
  },
];

interface UiThemeContextValue {
  themeId: UiThemeId;
  setThemeId: (id: UiThemeId) => void;
  isDark: boolean;
}

const UiThemeContext = createContext<UiThemeContextValue | null>(null);

export function UiThemeProvider({ children }: { children: ReactNode }) {
  const [themeId, setThemeId] = useState<UiThemeId>('editorial');
  const isDark = themeId === 'midnight';

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
      document.body.className =
        'bg-[#090812] text-slate-100 antialiased selection:bg-violet-500/30 selection:text-violet-100';
    } else if (themeId === 'editorial') {
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
      document.body.className =
        'bg-[#F6F1E7] text-stone-950 antialiased selection:bg-amber-200 selection:text-stone-950';
    } else {
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
      document.body.className =
        'bg-[#FFF6F1] text-stone-950 antialiased selection:bg-orange-200 selection:text-stone-950';
    }
  }, [isDark, themeId]);

  return (
    <UiThemeContext.Provider value={{ themeId, setThemeId, isDark }}>
      {children}
    </UiThemeContext.Provider>
  );
}

export function useUiTheme(): UiThemeContextValue {
  const ctx = useContext(UiThemeContext);
  if (!ctx) {
    throw new Error('useUiTheme must be used within a UiThemeProvider');
  }
  return ctx;
}

export function UiThemeSwitcher() {
  const { themeId, setThemeId, isDark } = useUiTheme();

  return (
    <div
      className={`border-b ${
        isDark
          ? 'border-white/10 bg-[#0D0C17]/80'
          : themeId === 'editorial'
            ? 'border-stone-900/10 bg-[#F6F1E7]/90'
            : 'border-orange-950/10 bg-[#FFF6F1]/90'
      }`}
    >
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-6 lg:px-8">
        <div className={`text-xs font-medium ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
          Interface Style · Choose your preferred learning workspace
        </div>

        <div
          role="group"
          aria-label="Select UI Style"
          className={`flex flex-wrap items-center gap-1 rounded-xl p-1 ${
            isDark
              ? 'bg-white/[0.06] border border-white/10'
              : themeId === 'editorial'
                ? 'bg-stone-900/[0.06] border border-stone-900/10'
                : 'bg-orange-950/[0.05] border border-orange-950/10'
          }`}
        >
          {UI_THEME_OPTIONS.map((opt) => {
            const active = themeId === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => setThemeId(opt.id)}
                className={`rounded-lg px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? isDark
                      ? 'bg-violet-600 text-white'
                      : opt.id === 'editorial'
                        ? 'bg-[#111113] text-white'
                        : 'bg-[#F97316] text-white'
                    : isDark
                      ? 'text-slate-300 hover:text-white'
                      : 'text-stone-700 hover:text-stone-950'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
