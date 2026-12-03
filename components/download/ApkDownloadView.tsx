'use client';

import React, { useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileArchive,
  HardDrive,
  QrCode,
  ShieldCheck,
  Smartphone,
  Wifi,
} from 'lucide-react';
import { useOnlineStatus } from '@/hooks/use-pwa';

export interface ApkMetadata {
  fileName: string;
  versionName: string;
  sizeBytes: number;
  builtAt?: string;
  downloadUrl?: string;
}

type LoadStatus = 'loading' | 'ready' | 'unavailable';

const APK_DOWNLOAD_URL = '/downloads/yuk-main.apk';
const APK_META_URL = '/downloads/apk-meta.json';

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

function formatMegabytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '-';
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(1)} MB`;
}

function formatBuiltDate(iso?: string): string | null {
  if (!iso) return null;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(parsed);
}

function resolveDownloadUrl(raw?: string): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('https://') || trimmed.startsWith('/')) {
    return trimmed;
  }
  return undefined;
}

export function ApkDownloadView() {
  const isOnline = useOnlineStatus();
  const isLocalHost = useSyncExternalStore(
    subscribeNoop,
    getIsLocalAndroidHost,
    getServerSnapshotFalse,
  );
  const [status, setStatus] = useState<LoadStatus>('loading');
  const [meta, setMeta] = useState<ApkMetadata | null>(null);
  const [downloadTriggered, setDownloadTriggered] = useState(false);
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle');

  useEffect(() => {
    if (isLocalHost || !isOnline) return;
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
            downloadUrl: resolveDownloadUrl(parsed.downloadUrl),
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
  }, [isLocalHost, isOnline]);

  const sizeLabel = meta ? formatMegabytes(meta.sizeBytes) : null;
  const builtLabel = formatBuiltDate(meta?.builtAt);
  const downloadHref = meta?.downloadUrl ?? APK_DOWNLOAD_URL;
  const isSameOriginDownload = downloadHref.startsWith('/');
  const isReady = !isLocalHost && isOnline && status === 'ready' && meta !== null;

  async function handleCopyDownloadLink() {
    const absoluteUrl =
      downloadHref.startsWith('/') && typeof window !== 'undefined'
        ? `${window.location.origin}${downloadHref}`
        : downloadHref;
    try {
      await navigator.clipboard.writeText(absoluteUrl);
      setCopyStatus('copied');
      window.setTimeout(() => setCopyStatus('idle'), 2500);
    } catch {
      setCopyStatus('failed');
      window.setTimeout(() => setCopyStatus('idle'), 3000);
    }
  }

  return (
    <div className="min-h-screen bg-[#0B1018] text-slate-100 flex flex-col">
      {/* 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-[#0B1018]/90 backdrop-blur-md border-b border-slate-800/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <Link
            href="/"
            className="font-display text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            Yuk Main
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
            <Link
              href="/"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Katalog Game
            </Link>
            <Link
              href="/about"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Tentang Kreator
            </Link>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              href="/"
              className="min-h-[42px] px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-xs sm:text-sm font-semibold text-slate-950 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali ke Hub</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-16 space-y-14">
        {/* Split Download Hero */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 space-y-6"
          >
            <div className="space-y-4">
              <p className="text-xs sm:text-sm font-medium text-amber-300/90 flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>Android Edition</span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span className="font-mono-tabular">id.yukmain.host</span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span>Mode Host &amp; Pemain</span>
              </p>

              <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.12] text-balance">
                Unduh Yuk Main untuk main bareng tanpa kuota internet.
              </h1>

              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
                Satu berkas <span className="font-mono-tabular text-white font-semibold">yuk-main.apk</span> bisa
                dipakai sebagai <strong className="text-white">Mode Host</strong> (menyalakan server lokal dengan 10
                permainan pesta) maupun <strong className="text-white">Mode Pemain</strong> (langsung pindai QR atau
                ketik IP Host dari aplikasi). Teman tanpa aplikasi tetap bebas ikut lewat browser HP.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="rounded-xl bg-[#131A24] border border-slate-800/90 p-4 flex items-start gap-3">
                <Wifi className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-white">Mode Host &amp; Mode Pemain</p>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                    Semua HP Android yang memasang APK ini bisa membuka room sebagai Host atau langsung masuk ke
                    permainan milik Host lain sebagai Pemain.
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-[#131A24] border border-slate-800/90 p-4 flex items-start gap-3">
                <QrCode className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-white">Gabung via QR atau Browser</p>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                    Pemindai QR terpasang langsung di mode Pemain, atau teman satu Wi-Fi/hotspot bisa membuka tautan
                    LAN lewat Chrome dan Safari.
                  </p>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Dedicated APK Download Panel */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, delay: 0.04, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 rounded-2xl bg-[#131A24] border border-slate-800 p-6 space-y-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-xl bg-[#0B1018] border border-slate-800 flex items-center justify-center shrink-0 text-amber-300">
                  <Smartphone className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-lg font-bold text-white truncate">yuk-main.apk</h2>
                  <p className="text-xs text-slate-400 font-mono-tabular truncate">
                    Paket Android Host &amp; Pemain (APK)
                  </p>
                </div>
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-3 text-xs border-y border-slate-800/90 py-4">
              <div className="space-y-1">
                <dt className="text-slate-400 flex items-center gap-1.5">
                  <FileArchive className="w-3.5 h-3.5 text-slate-500" />
                  <span>Versi Paket</span>
                </dt>
                <dd className="font-mono-tabular text-sm font-semibold text-white">
                  {isReady ? `v${meta.versionName}` : status === 'loading' && !isLocalHost && isOnline ? 'Memeriksa...' : 'Belum tersedia'}
                </dd>
              </div>

              <div className="space-y-1">
                <dt className="text-slate-400 flex items-center gap-1.5">
                  <HardDrive className="w-3.5 h-3.5 text-slate-500" />
                  <span>Ukuran Berkas</span>
                </dt>
                <dd className="font-mono-tabular text-sm font-semibold text-white">
                  {isReady && sizeLabel ? sizeLabel : status === 'loading' && !isLocalHost && isOnline ? 'Memeriksa...' : '-'}
                </dd>
              </div>

              <div className="col-span-2 space-y-1 pt-1">
                <dt className="text-slate-400">Waktu Build</dt>
                <dd className="font-mono-tabular text-xs text-slate-200">
                  {isReady && builtLabel ? builtLabel : isLocalHost ? 'Berjalan dari aplikasi Android lokal' : 'Mengikuti build CI/CD terbaru'}
                </dd>
              </div>
            </dl>

            {isLocalHost ? (
              <div className="rounded-xl bg-[#0B1018] border border-emerald-800/60 px-4 py-3 text-xs text-emerald-200 flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  Anda sedang membuka Yuk Main dari sesi Android lokal di jaringan Wi-Fi atau hotspot ini.
                </span>
              </div>
            ) : !isOnline ? (
              <div className="space-y-3">
                <button
                  type="button"
                  disabled
                  className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#0B1018] border border-slate-800 text-slate-500 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-not-allowed"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span>Koneksi Internet Diperlukan</span>
                </button>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Sambungkan perangkat ke internet untuk mengunduh berkas <span className="font-mono-tabular text-slate-200">yuk-main.apk</span>.
                </p>
              </div>
            ) : isReady ? (
              <div className="space-y-3">
                <a
                  href={downloadHref}
                  download={isSameOriginDownload ? 'yuk-main.apk' : undefined}
                  referrerPolicy="no-referrer"
                  onClick={() => setDownloadTriggered(true)}
                  className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span>Unduh yuk-main.apk</span>
                  {sizeLabel && (
                    <span className="font-mono-tabular text-xs text-slate-900/80">
                      ({sizeLabel})
                    </span>
                  )}
                </a>

                <button
                  type="button"
                  onClick={handleCopyDownloadLink}
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#0B1018] hover:bg-slate-900 border border-slate-700/80 text-slate-200 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                >
                  {copyStatus === 'copied' ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span className="text-emerald-300">Tautan Unduhan Disalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 shrink-0 text-slate-400" />
                      <span>
                        {copyStatus === 'failed'
                          ? 'Gagal menyalin, tekan tahan tombol unduh di atas'
                          : 'Salin Tautan Langsung'}
                      </span>
                    </>
                  )}
                </button>

                {downloadTriggered && (
                  <div
                    role="status"
                    className="rounded-xl bg-[#0B1018] border border-emerald-800/60 px-3.5 py-2.5 text-xs text-emerald-200 flex items-start gap-2 leading-relaxed"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>
                      Permintaan unduhan dikirim. Periksa notifikasi atau menu Unduhan di browser Anda.
                    </span>
                  </div>
                )}

                <p className="text-xs text-slate-400 leading-relaxed">
                  Jika Chrome atau aplikasi GitHub membuka halaman luar tanpa mengunduh otomatis, tekan tahan tombol{' '}
                  <strong className="text-slate-200">Unduh yuk-main.apk</strong> lalu pilih{' '}
                  <strong className="text-slate-200">Download link</strong>, atau tempel tautan langsung di tab baru Chrome.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <button
                  type="button"
                  disabled
                  className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#0B1018] border border-slate-800 text-slate-500 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-not-allowed"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span>
                    {status === 'loading' ? 'Memeriksa Ketersediaan APK...' : 'APK Belum Tersedia di Server Ini'}
                  </span>
                </button>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {status === 'loading'
                    ? 'Sedang mengambil metadata paket terbaru dari server.'
                    : 'Berkas yuk-main.apk belum dipaketkan di lingkungan pratinjau ini. Unduhan aktif otomatis setelah pipeline GitHub Actions mempublikasikan rilis terbaru.'}
                </p>
              </div>
            )}
          </motion.div>
        </section>

        {/* Technical Notes & Installation Requirements */}
        <section className="pt-8 border-t border-slate-800/80 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-2xl bg-[#131A24] border border-slate-800/90 p-5 sm:p-6 space-y-3">
            <h2 className="font-display text-lg font-bold text-white">Spesifikasi Teknis Aplikasi</h2>
            <ul className="space-y-2 text-xs sm:text-sm text-slate-300 leading-relaxed">
              <li className="flex items-start gap-2">
                <span className="text-amber-300 font-semibold">•</span>
                <span>
                  <strong className="text-white">Sistem Operasi:</strong> Android 8.0 Oreo (API 26) atau lebih baru.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-amber-300 font-semibold">•</span>
                <span>
                  <strong className="text-white">Arsitektur Ganda:</strong> Mode Host menjalankan server Ktor (HTTP +
                  WebSocket) serta SQLite lokal, sedangkan Mode Pemain terhubung langsung ke IP Host tanpa menjalankan
                  server tambahan.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-amber-300 font-semibold">•</span>
                <span>
                  <strong className="text-white">Pemindai QR Bawaan:</strong> Mode Pemain dilengkapi pemindai QR kamera
                  maupun input alamat IP manual untuk masuk room dengan cepat.
                </span>
              </li>
            </ul>
          </div>

          <div className="rounded-2xl bg-[#131A24] border border-slate-800/90 p-5 sm:p-6 space-y-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-amber-300 shrink-0" />
              <h2 className="font-display text-lg font-bold text-white">Catatan Pemasangan APK</h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Karena didistribusikan langsung di luar Play Store, Android akan meminta izin pemasangan aplikasi dari
              sumber browser Anda saat membuka <span className="font-mono-tabular text-white">yuk-main.apk</span> untuk
              pertama kali. Setelah terpasang, cukup hubungkan semua HP ke Wi-Fi atau hotspot yang sama, lalu pilih{' '}
              <strong className="text-white">Jadi Host</strong> di satu HP dan{' '}
              <strong className="text-white">Gabung sebagai Pemain</strong> di HP lainnya.
            </p>
            <p className="text-xs text-slate-400">
              Dirilis di bawah lisensi non-komersial{' '}
              <Link href="/about#lisensi" className="text-amber-300 hover:text-amber-200 underline underline-offset-4">
                PolyForm Noncommercial 1.0.0
              </Link>
              .
            </p>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-800/80 py-6 px-4 sm:px-6 text-xs text-slate-400">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>Yuk Main · Android Edition</p>
          <div className="flex items-center gap-4">
            <Link href="/" className="hover:text-white transition-colors">
              Beranda
            </Link>
            <Link href="/about" className="hover:text-white transition-colors">
              Tentang Kreator
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
