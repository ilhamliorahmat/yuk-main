'use client';

import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '@/hooks/use-pwa';

/**
 * Warm, non-intrusive Indonesian Offline Notice shown whenever `!navigator.onLine`.
 * Explains clearly that Yuk Main requires an active internet connection for Online rooms.
 */
export function OfflineNoticeBanner() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-2xl bg-[#D1CCDC] border border-[#886F68]/50 px-4 py-3.5 flex items-start gap-3 text-left"
    >
      <div className="w-9 h-9 rounded-xl bg-[#F5EDF0] border border-[#886F68]/40 flex items-center justify-center shrink-0 mt-0.5">
        <WifiOff className="w-4 h-4 text-[#6E514A]" />
      </div>
      <div className="space-y-0.5">
        <p className="text-sm font-bold text-[#3D2C2E]">
          Koneksi internet terputus
        </p>
        <p className="text-xs text-[#424C55] leading-relaxed">
          Yuk Main membutuhkan koneksi internet aktif untuk membuat atau bergabung ke ruang permainan Online. Periksa Wi-Fi atau paket datamu, lalu coba lagi.
        </p>
      </div>
    </div>
  );
}
