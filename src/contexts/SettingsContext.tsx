import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { ResolvedTheme, ThemePreference } from '@/types';
import { readStorage, writeStorage } from '@/utils/storage';

export interface AppSettings {
  theme: ThemePreference;
  /** Show the transparency checkerboard behind previews on checkerboard backgrounds. */
  checkerboard: boolean;
  /** Automatically re-run the optimizer when files or options change. */
  autoOptimize: boolean;
  /** Keep metadata and content of valid files in localStorage for the Recent list. */
  saveRecent: boolean;
}

export const SETTINGS_STORAGE_KEY = 'vf.settings.v1';

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  checkerboard: true,
  autoOptimize: true,
  saveRecent: true,
};

const THEME_COLORS: Record<ResolvedTheme, string> = {
  dark: '#10131B',
  light: '#F5F6FA',
};

function normalizeSettings(raw: unknown): AppSettings {
  if (!raw || typeof raw !== 'object') return DEFAULT_SETTINGS;
  const value = raw as Partial<Record<keyof AppSettings, unknown>>;
  const theme: ThemePreference =
    value.theme === 'light' || value.theme === 'system' || value.theme === 'dark'
      ? value.theme
      : DEFAULT_SETTINGS.theme;
  return {
    theme,
    checkerboard:
      typeof value.checkerboard === 'boolean' ? value.checkerboard : DEFAULT_SETTINGS.checkerboard,
    autoOptimize:
      typeof value.autoOptimize === 'boolean' ? value.autoOptimize : DEFAULT_SETTINGS.autoOptimize,
    saveRecent:
      typeof value.saveRecent === 'boolean' ? value.saveRecent : DEFAULT_SETTINGS.saveRecent,
  };
}

function systemTheme(): ResolvedTheme {
  if (typeof window === 'undefined' || !window.matchMedia) return 'dark';
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

interface SettingsContextValue {
  settings: AppSettings;
  resolvedTheme: ResolvedTheme;
  updateSettings: (patch: Partial<AppSettings>) => void;
  setTheme: (theme: ThemePreference) => void;
  toggleTheme: () => void;
  resetSettings: () => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(() =>
    normalizeSettings(readStorage<unknown>(SETTINGS_STORAGE_KEY, null)),
  );
  const [system, setSystem] = useState<ResolvedTheme>(systemTheme);

  useEffect(() => {
    if (!window.matchMedia) return;
    const query = window.matchMedia('(prefers-color-scheme: light)');
    const listener = (event: MediaQueryListEvent) => setSystem(event.matches ? 'light' : 'dark');
    query.addEventListener('change', listener);
    return () => query.removeEventListener('change', listener);
  }, []);

  const resolvedTheme: ResolvedTheme = settings.theme === 'system' ? system : settings.theme;

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = resolvedTheme;
    root.style.colorScheme = resolvedTheme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', THEME_COLORS[resolvedTheme]);
  }, [resolvedTheme]);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((previous) => {
      const next = normalizeSettings({ ...previous, ...patch });
      writeStorage(SETTINGS_STORAGE_KEY, next);
      return next;
    });
  }, []);

  const setTheme = useCallback(
    (theme: ThemePreference) => {
      updateSettings({ theme });
    },
    [updateSettings],
  );

  const toggleTheme = useCallback(() => {
    updateSettings({ theme: resolvedTheme === 'dark' ? 'light' : 'dark' });
  }, [resolvedTheme, updateSettings]);

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
    writeStorage(SETTINGS_STORAGE_KEY, DEFAULT_SETTINGS);
  }, []);

  const value = useMemo<SettingsContextValue>(
    () => ({ settings, resolvedTheme, updateSettings, setTheme, toggleTheme, resetSettings }),
    [settings, resolvedTheme, updateSettings, setTheme, toggleTheme, resetSettings],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsContextValue {
  const context = useContext(SettingsContext);
  if (!context) throw new Error('useSettings must be used inside SettingsProvider');
  return context;
}
