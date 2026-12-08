'use client';

import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/hooks/use-theme';

interface ThemeToggleButtonProps {
  compact?: boolean;
  showLabel?: boolean;
}

export function ThemeToggleButton({
  compact = false,
  showLabel = false,
}: ThemeToggleButtonProps) {
  const { isDark, toggleTheme } = useTheme();
  const label = isDark ? 'Aktifkan Mode Terang' : 'Aktifkan Mode Gelap';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      aria-pressed={isDark}
      title={label}
      className={`${
        compact ? 'min-h-[36px] px-2.5' : 'min-h-[42px] px-3'
      } rounded-xl bg-ym-surface hover:bg-ym-elevated border border-ym-border/45 hover:border-ym-ink/60 text-ym-ink inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ym-cta`}
    >
      {isDark ? (
        <Sun className="w-4 h-4 text-ym-accent shrink-0" />
      ) : (
        <Moon className="w-4 h-4 text-ym-secondary shrink-0" />
      )}
      {showLabel && (
        <span className="text-xs font-semibold">
          {isDark ? 'Terang' : 'Gelap'}
        </span>
      )}
    </button>
  );
}
