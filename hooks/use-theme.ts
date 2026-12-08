'use client';

import { useCallback, useSyncExternalStore } from 'react';
import {
  applyThemeToDocument,
  persistAndApplyTheme,
  readStoredTheme,
  resolveSystemDarkPreference,
  YUK_THEME_EVENT,
  YUK_THEME_STORAGE_KEY,
  type YukThemeMode,
} from '@/lib/platform/theme';

function subscribeTheme(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};

  const handleStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === YUK_THEME_STORAGE_KEY) {
      const next: YukThemeMode =
        readStoredTheme() ?? (resolveSystemDarkPreference() ? 'dark' : 'light');
      applyThemeToDocument(next);
      callback();
    }
  };

  const handleSystemChange = () => {
    if (readStoredTheme() === null) {
      applyThemeToDocument(resolveSystemDarkPreference() ? 'dark' : 'light');
      callback();
    }
  };

  const mq = window.matchMedia
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : null;

  window.addEventListener('storage', handleStorage);
  window.addEventListener(YUK_THEME_EVENT, callback);
  mq?.addEventListener('change', handleSystemChange);

  return () => {
    window.removeEventListener('storage', handleStorage);
    window.removeEventListener(YUK_THEME_EVENT, callback);
    mq?.removeEventListener('change', handleSystemChange);
  };
}

function getThemeSnapshot(): YukThemeMode {
  if (typeof document === 'undefined') return 'light';
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

function getThemeServerSnapshot(): YukThemeMode {
  return 'light';
}

export function useTheme() {
  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getThemeServerSnapshot,
  );
  const isDark = theme === 'dark';

  const setTheme = useCallback((next: YukThemeMode) => {
    persistAndApplyTheme(next);
  }, []);

  const toggleTheme = useCallback(() => {
    const current = getThemeSnapshot();
    persistAndApplyTheme(current === 'dark' ? 'light' : 'dark');
  }, []);

  return {
    theme,
    isDark,
    setTheme,
    toggleTheme,
  };
}
