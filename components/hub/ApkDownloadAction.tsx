'use client';

import React, { useSyncExternalStore } from 'react';
import Link from 'next/link';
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
      <Link
        href="/download"
        className="min-h-[44px] px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
      >
        <Smartphone className="w-4 h-4 shrink-0" />
        <span>Unduh yuk-main.apk</span>
        <ArrowRight className="w-4 h-4 shrink-0" />
      </Link>
    );
  }

  return (
    <div className="max-w-xl mx-auto rounded-2xl bg-[#131A24] border border-slate-800/90 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left">
      <div className="flex items-start sm:items-center gap-3 min-w-0">
        <div className="w-10 h-10 rounded-xl bg-[#0B1018] border border-slate-800 flex items-center justify-center shrink-0 text-amber-300">
          <Smartphone className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-white">
            Mode Host Wi-Fi Tanpa Internet (Android)
          </p>
          <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
            Cukup 1 HP Host yang memasang <span className="font-mono-tabular text-slate-200">yuk-main.apk</span>. Teman lain tetap bergabung langsung lewat browser HP.
          </p>
        </div>
      </div>

      <Link
        href="/download"
        className="min-h-[44px] px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
      >
        <span>Unduh APK</span>
        <ArrowRight className="w-4 h-4 shrink-0" />
      </Link>
    </div>
  );
}
