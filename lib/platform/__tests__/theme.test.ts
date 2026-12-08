import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  applyThemeToDocument,
  persistAndApplyTheme,
  readStoredTheme,
  YUK_DARK_THEME_COLOR,
  YUK_LIGHT_THEME_COLOR,
  YUK_THEME_EVENT,
  YUK_THEME_PREPAINT_SCRIPT,
  YUK_THEME_STORAGE_KEY,
} from '../theme';

describe('Yuk Main Dark & Light Theme Support', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('defines all semantic tokens and Kawung backdrop in app/globals.css', () => {
    const css = readFileSync(resolve(process.cwd(), 'app/globals.css'), 'utf8');
    expect(css).toContain('@custom-variant dark (&:where(.dark, .dark *));');
    expect(css).toContain(':root {');
    expect(css).toContain(':root.dark {');
    expect(css).toContain('--ym-bg: #0f1322;');
    expect(css).toContain('--ym-surface: #181e34;');
    expect(css).toContain('--ym-surface-elevated: #222a45;');
    expect(css).toContain('--ym-cta: #f59e0b;');
    expect(css).toContain('.ym-kawung-bg');
    expect(css).toContain('.dark .ym-kawung-bg');
  });

  it('reads stored theme safely and ignores invalid values', () => {
    const store = new Map<string, string>();
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, v);
        },
      },
    });

    expect(readStoredTheme()).toBeNull();
    store.set(YUK_THEME_STORAGE_KEY, 'dark');
    expect(readStoredTheme()).toBe('dark');
    store.set(YUK_THEME_STORAGE_KEY, 'light');
    expect(readStoredTheme()).toBe('light');
    store.set(YUK_THEME_STORAGE_KEY, 'invalid-mode');
    expect(readStoredTheme()).toBeNull();
  });

  it('applies document class, colorScheme, and meta theme-color on toggle', () => {
    const classes = new Set<string>();
    const metaAttrs = new Map<string, string>();
    const store = new Map<string, string>();
    const dispatchEvent = vi.fn();

    const docEl = {
      classList: {
        toggle: (cls: string, force?: boolean) => {
          if (force === undefined) {
            if (classes.has(cls)) classes.delete(cls);
            else classes.add(cls);
          } else if (force) {
            classes.add(cls);
          } else {
            classes.delete(cls);
          }
          return classes.has(cls);
        },
      },
      style: { colorScheme: '' },
    };

    const metaNode = {
      setAttribute: (k: string, v: string) => {
        metaAttrs.set(k, v);
      },
    };

    vi.stubGlobal('document', {
      documentElement: docEl,
      querySelector: (selector: string) =>
        selector === 'meta[name="theme-color"]' ? metaNode : null,
    });
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, v);
        },
      },
      dispatchEvent,
    });
    vi.stubGlobal('Event', class MockEvent {
      type: string;
      constructor(type: string) {
        this.type = type;
      }
    });

    applyThemeToDocument('dark');
    expect(classes.has('dark')).toBe(true);
    expect(docEl.style.colorScheme).toBe('dark');
    expect(metaAttrs.get('content')).toBe(YUK_DARK_THEME_COLOR);

    persistAndApplyTheme('light');
    expect(store.get(YUK_THEME_STORAGE_KEY)).toBe('light');
    expect(classes.has('dark')).toBe(false);
    expect(docEl.style.colorScheme).toBe('light');
    expect(metaAttrs.get('content')).toBe(YUK_LIGHT_THEME_COLOR);
    expect(dispatchEvent).toHaveBeenCalledTimes(1);
    expect((dispatchEvent.mock.calls[0]?.[0] as { type: string }).type).toBe(
      YUK_THEME_EVENT,
    );
  });

  it('includes storage key and both palette colors in pre-paint script', () => {
    expect(YUK_THEME_PREPAINT_SCRIPT).toContain(YUK_THEME_STORAGE_KEY);
    expect(YUK_THEME_PREPAINT_SCRIPT).toContain(YUK_DARK_THEME_COLOR);
    expect(YUK_THEME_PREPAINT_SCRIPT).toContain(YUK_LIGHT_THEME_COLOR);
  });
});
