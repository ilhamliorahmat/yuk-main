'use client';

import React, { useEffect, useState } from 'react';
import { Download, Smartphone } from 'lucide-react';
import { useOnlineStatus } from '@/hooks/use-pwa';

export interface ApkMetadata {
  fileName: string;
  versionName: string;
  sizeBytes: number;
  builtAt?: string;
}

type LoadStatus = 'loading' | 'ready' | 'unavailable';

interface ApkDownloadActionProps {
  variant: 'strip' | 'button';
}

const APK_DOWNLOAD_URL = '/downloads/yuk-main.apk';
const APK_META_URL = '/downloads/apk-meta.json';

function formatMegabytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '';
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(1)} MB`;
}

function isLocalAndroidHostRuntime(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.port === '8080';
}

export function ApkDownloadAction({ variant }: ApkDownloadActionProps) {
  const isOnline = useOnlineStatus();
  const [hiddenInHost] = useState<boolean>(() => isLocalAndroidHostRuntime());
  const [status, setStatus] = useState<LoadStatus>('loading');
  const [meta, setMeta] = useState<ApkMetadata | null>(null);

  useEffect(() => {
    if (hiddenInHost || !isOnline) return;
    let cancelled = false;

    void fetch(APK_META_URL, { cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) throw new Error('missing');
        const parsed = (await res.json()) as Partial<ApkMetadata>;
        if (
          typeof parsed.fileName !== 'string' ||
          typeof parsed.sizeBytes !== 'number' ||
          parsed.sizeBytes <= 0
        ) {
          throw new Error('invalid');
        }
        if (!cancelled) {
          setMeta({
            fileName: parsed.fileName,
            versionName: typeof parsed.versionName === 'string' ? parsed.versionName : '1.0.0',
            sizeBytes: parsed.sizeBytes,
            builtAt: typeof parsed.builtAt === 'string' ? parsed.builtAt : undefined,
          });
          setStatus('ready');
        }
      })
      .catch(() => {
        if (!cancelled) {
          setMeta(null);
          setStatus('unavailable');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [hiddenInHost, isOnline]);

  if (hiddenInHost || !isOnline) {
    return null;
  }

  const sizeLabel = meta ? formatMegabytes(meta.sizeBytes) : '';
  const isReady = status === 'ready' && meta !== null;

  if (variant === 'button') {
    if (isReady) {
      return (
        <a
          href={APK_DOWNLOAD_URL}
          download="yuk-main.apk"
          className="min-h-[44px] px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
        >
          <Download className="w-4 h-4 shrink-0" />
          <span>Unduh yuk-main.apk</span>
          {sizeLabel && (
            <span className="text-xs font-mono-tabular text-slate-900/80">
              ({sizeLabel})
            </span>
          )}
        </a>
      );
    }

    return (
      <button
        type="button"
        disabled
        title={
          status === 'loading'
            ? 'Memeriksa ketersediaan berkas yuk-main.apk...'
            : 'Berkas yuk-main.apk belum tersedia di server ini.'
        }
        className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#131A24] border border-slate-800 text-slate-500 text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-not-allowed opacity-70"
      >
        <Smartphone className="w-4 h-4 shrink-0" />
        <span>
          {status === 'loading' ? 'Cek APK Host...' : 'APK Belum Tersedia'}
        </span>
      </button>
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

      {isReady ? (
        <a
          href={APK_DOWNLOAD_URL}
          download="yuk-main.apk"
          className="min-h-[44px] px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
        >
          <Download className="w-4 h-4 shrink-0" />
          <span>Unduh APK</span>
          {sizeLabel && (
            <span className="font-mono-tabular text-slate-900/80">
              ({sizeLabel})
            </span>
          )}
        </a>
      ) : (
        <button
          type="button"
          disabled
          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0B1018] border border-slate-800 text-slate-500 text-xs font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-not-allowed"
        >
          <Download className="w-4 h-4 shrink-0" />
          <span>{status === 'loading' ? 'Memeriksa...' : 'Belum Dipaketkan'}</span>
        </button>
      )}
    </div>
  );
}
