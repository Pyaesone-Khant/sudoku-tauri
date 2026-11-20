import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { applyThemeToDocument, type ResolvedTheme } from '../theme/theme';

/** Supported appearance modes matching macOS desktop conventions. */
export type ThemePreference = 'system' | 'light' | 'dark';

interface StoredPreferences {
  theme: ThemePreference;
  muted: boolean;
  highlightPeers: boolean;
  highlightSameDigit: boolean;
  showMistakeAlerts: boolean;
}

const DEFAULT_PREFERENCES: StoredPreferences = {
  theme: 'system',
  muted: false,
  highlightPeers: true,
  highlightSameDigit: true,
  showMistakeAlerts: true,
};

const STORAGE_KEY = 'sudoku.preferences.v1';

function loadStoredPreferences(): StoredPreferences {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return DEFAULT_PREFERENCES;
    }
    const parsed = JSON.parse(raw) as Partial<StoredPreferences>;
    const theme: ThemePreference =
      parsed.theme === 'light' || parsed.theme === 'dark' || parsed.theme === 'system'
        ? parsed.theme
        : 'system';
    return {
      theme,
      muted: Boolean(parsed.muted),
      highlightPeers: parsed.highlightPeers ?? true,
      highlightSameDigit: parsed.highlightSameDigit ?? true,
      showMistakeAlerts: parsed.showMistakeAlerts ?? true,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

interface PreferencesContextValue {
  theme: ThemePreference;
  resolvedTheme: 'light' | 'dark';
  muted: boolean;
  highlightPeers: boolean;
  highlightSameDigit: boolean;
  showMistakeAlerts: boolean;
  setTheme: (theme: ThemePreference) => void;
  toggleMuted: () => void;
  toggleHighlightPeers: () => void;
  toggleHighlightSameDigit: () => void;
  toggleShowMistakeAlerts: () => void;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

/**
 * Manages appearance preference (`system` / `light` / `dark`) and synthesized audio mute state.
 */
export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<StoredPreferences>(loadStoredPreferences);
  const [systemDark, setSystemDark] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) {
      return false;
    }
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) {
      return;
    }
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const resolvedTheme: ResolvedTheme =
    prefs.theme === 'system' ? (systemDark ? 'dark' : 'light') : prefs.theme;

  useEffect(() => {
    applyThemeToDocument(resolvedTheme);
  }, [resolvedTheme]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage quota errors in restricted environments.
    }
  }, [prefs]);

  const setTheme = useCallback((theme: ThemePreference) => {
    setPrefs((prev) => ({ ...prev, theme }));
  }, []);

  const toggleMuted = useCallback(() => {
    setPrefs((prev) => ({ ...prev, muted: !prev.muted }));
  }, []);

  const toggleHighlightPeers = useCallback(() => {
    setPrefs((prev) => ({ ...prev, highlightPeers: !prev.highlightPeers }));
  }, []);

  const toggleHighlightSameDigit = useCallback(() => {
    setPrefs((prev) => ({ ...prev, highlightSameDigit: !prev.highlightSameDigit }));
  }, []);

  const toggleShowMistakeAlerts = useCallback(() => {
    setPrefs((prev) => ({ ...prev, showMistakeAlerts: !prev.showMistakeAlerts }));
  }, []);

  const value = useMemo<PreferencesContextValue>(
    () => ({
      theme: prefs.theme,
      resolvedTheme,
      muted: prefs.muted,
      highlightPeers: prefs.highlightPeers,
      highlightSameDigit: prefs.highlightSameDigit,
      showMistakeAlerts: prefs.showMistakeAlerts,
      setTheme,
      toggleMuted,
      toggleHighlightPeers,
      toggleHighlightSameDigit,
      toggleShowMistakeAlerts,
    }),
    [
      prefs.highlightPeers,
      prefs.highlightSameDigit,
      prefs.muted,
      prefs.showMistakeAlerts,
      prefs.theme,
      resolvedTheme,
      setTheme,
      toggleHighlightPeers,
      toggleHighlightSameDigit,
      toggleMuted,
      toggleShowMistakeAlerts,
    ],
  );

  return <PreferencesContext value={value}>{children}</PreferencesContext>;
}

/** Reads appearance and sound preferences from `PreferencesProvider`. */
export function usePreferences(): PreferencesContextValue {
  const ctx = use(PreferencesContext);
  if (!ctx) {
    throw new Error('usePreferences must be used within PreferencesProvider');
  }
  return ctx;
}
