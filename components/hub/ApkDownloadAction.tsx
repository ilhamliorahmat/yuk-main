'use client';

import React, { useSyncExternalStore } from 'react';
import { ArrowRight, Smartphone } from 'lucide-react';
import { useOnlineStatus } from '@/hooks/use-pwa';

interface ApkDownloadActionProps {
  variant: 'strip' | 'button';
}

function subscribeNoop(): () => void {
  return () => {};
}

function getIsLocalAndroidHost(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.port === '8080';
}

function getServerSnapshotFalse(): boolean {
  return false;
}

export function ApkDownloadAction({ variant }: ApkDownloadActionProps) {
  const isOnline = useOnlineStatus();
  const hiddenInHost = useSyncExternalStore(
    subscribeNoop,
    getIsLocalAndroidHost,
    getServerSnapshotFalse,
  );

  if (hiddenInHost || !isOnline) {
    return null;
  }

  if (variant === 'button') {
    return (
      <a
        href="/download"
        className="min-h-[44px] px-4 py-2.5 rounded-xl bg-ym-cta hover:bg-ym-cta-hover text-ym-cta-ink text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ym-cta"
      >
        <Smartphone className="w-4 h-4 shrink-0" />
        <span>Unduh yuk-main.apk</span>
        <ArrowRight className="w-4 h-4 shrink-0" />
      </a>
    );
  }

  return (
    <div className="max-w-xl mx-auto rounded-2xl bg-ym-surface border border-ym-border/45 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left">
      <div className="flex items-start sm:items-center gap-3 min-w-0">
        <div className="w-10 h-10 rounded-xl bg-ym-elevated border border-ym-border/35 flex items-center justify-center shrink-0 text-ym-ink">
          <Smartphone className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-ym-ink">
            Mode Host Wi-Fi Tanpa Internet (Android)
          </p>
          <p className="text-xs text-ym-secondary mt-0.5 leading-relaxed">
            Cukup 1 HP Host yang memasang <span className="font-mono-tabular font-semibold text-ym-ink">yuk-main.apk</span>. Teman lain tetap bergabung langsung lewat browser HP.
          </p>
        </div>
      </div>

      <a
        href="/download"
        className="min-h-[44px] px-4 py-2 rounded-xl bg-ym-cta hover:bg-ym-cta-hover text-ym-cta-ink text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ym-cta"
      >
        <span>Unduh APK</span>
        <ArrowRight className="w-4 h-4 shrink-0" />
      </a>
    </div>
  );
}
