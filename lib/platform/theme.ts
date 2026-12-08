export type YukThemeMode = 'light' | 'dark';

export const YUK_THEME_STORAGE_KEY = 'yukmain_theme';
export const YUK_THEME_EVENT = 'yukmain:theme-change';
export const YUK_LIGHT_THEME_COLOR = '#F5EDF0';
export const YUK_DARK_THEME_COLOR = '#0F1322';

export function resolveSystemDarkPreference(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function readStoredTheme(): YukThemeMode | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(YUK_THEME_STORAGE_KEY);
    if (raw === 'dark' || raw === 'light') return raw;
    return null;
  } catch {
    return null;
  }
}

export function applyThemeToDocument(mode: YukThemeMode): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const isDark = mode === 'dark';
  root.classList.toggle('dark', isDark);
  root.style.colorScheme = mode;

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute(
      'content',
      isDark ? YUK_DARK_THEME_COLOR : YUK_LIGHT_THEME_COLOR,
    );
  }
}

export function persistAndApplyTheme(mode: YukThemeMode): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(YUK_THEME_STORAGE_KEY, mode);
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }
  applyThemeToDocument(mode);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(YUK_THEME_EVENT));
  }
}

/**
 * Inline pre-paint script injected into <head> to eliminate theme FOUC on static exports.
 */
export const YUK_THEME_PREPAINT_SCRIPT = `
(function(){
  try {
    var stored = localStorage.getItem('${YUK_THEME_STORAGE_KEY}');
    var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    var mode = (stored === 'dark' || stored === 'light') ? stored : (prefersDark ? 'dark' : 'light');
    var root = document.documentElement;
    if (mode === 'dark') {
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
    }
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', mode === 'dark' ? '${YUK_DARK_THEME_COLOR}' : '${YUK_LIGHT_THEME_COLOR}');
  } catch (e) {}
})();
`.trim();
