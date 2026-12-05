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
        className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#3D2C2E] hover:bg-[#424C55] text-[#F5EDF0] text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3D2C2E]"
      >
        <Smartphone className="w-4 h-4 shrink-0" />
        <span>Unduh yuk-main.apk</span>
        <ArrowRight className="w-4 h-4 shrink-0" />
      </a>
    );
  }

  return (
    <div className="max-w-xl mx-auto rounded-2xl bg-[#D1CCDC] border border-[#886F68]/45 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left">
      <div className="flex items-start sm:items-center gap-3 min-w-0">
        <div className="w-10 h-10 rounded-xl bg-[#F5EDF0] border border-[#886F68]/35 flex items-center justify-center shrink-0 text-[#3D2C2E]">
          <Smartphone className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[#3D2C2E]">
            Mode Host Wi-Fi Tanpa Internet (Android)
          </p>
          <p className="text-xs text-[#424C55] mt-0.5 leading-relaxed">
            Cukup 1 HP Host yang memasang <span className="font-mono-tabular font-semibold text-[#3D2C2E]">yuk-main.apk</span>. Teman lain tetap bergabung langsung lewat browser HP.
          </p>
        </div>
      </div>

      <a
        href="/download"
        className="min-h-[44px] px-4 py-2 rounded-xl bg-[#3D2C2E] hover:bg-[#424C55] text-[#F5EDF0] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3D2C2E]"
      >
        <span>Unduh APK</span>
        <ArrowRight className="w-4 h-4 shrink-0" />
      </a>
    </div>
  );
}
