'use client';

// Standard <a> links avoid Next.js 15 static-export .txt RSC fallback on static hosts
/* eslint-disable @next/next/no-html-link-for-pages */
import React, { useEffect, useState, useSyncExternalStore } from 'react';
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
  downloadUrl?: string;
  mirrorDownloadUrl?: string;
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
            versionName: typeof parsed.versionName === 'string' ? parsed.versionName : '1.3.4',
            sizeBytes: parsed.sizeBytes,
            downloadUrl: resolveDownloadUrl(parsed.downloadUrl),
            mirrorDownloadUrl: resolveDownloadUrl(parsed.mirrorDownloadUrl),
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
    <div className="min-h-screen bg-[#F5EDF0] text-[#3D2C2E] flex flex-col">
      {/* 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-[#F5EDF0]/95 backdrop-blur-md border-b border-[#886F68]/30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="/"
            className="font-display text-xl font-extrabold tracking-tight text-[#3D2C2E] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Yuk Main
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#424C55]">
            <a
              href="/"
              className="hover:text-[#3D2C2E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Katalog Game
            </a>
            <a
              href="/about"
              className="hover:text-[#3D2C2E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Tentang Kreator
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <a
              href="/"
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#3D2C2E] hover:bg-[#424C55] text-xs sm:text-sm font-semibold text-[#F5EDF0] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali ke Hub</span>
            </a>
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
              <p className="text-xs sm:text-sm font-semibold text-[#424C55] flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="text-[#3D2C2E]">Android Edition</span>
                <span aria-hidden="true" className="text-[#886F68]">·</span>
                <span className="font-mono-tabular">id.yukmain.host</span>
                <span aria-hidden="true" className="text-[#886F68]">·</span>
                <span>Mode Host &amp; Pemain</span>
              </p>

              <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[#3D2C2E] leading-[1.12] text-balance">
                Unduh Yuk Main untuk main bareng tanpa kuota internet.
              </h1>

              <p className="text-sm sm:text-base text-[#424C55] leading-relaxed max-w-2xl">
                Satu berkas ringan <span className="font-mono-tabular text-[#3D2C2E] font-semibold">yuk-main.apk</span> berisi
                kerangka aplikasi ringkas (<strong className="text-[#3D2C2E]">Mode Host</strong> dan{' '}
                <strong className="text-[#3D2C2E]">Mode Pemain</strong>). Saat dibuka pertama kali, aplikasi otomatis mengunduh
                data inti mesin (~73 KB), lalu setiap permainan bisa diunduh satuan sesuai kebutuhan (33 hingga 680 KB per game).
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="rounded-xl bg-[#D1CCDC] border border-[#886F68]/45 p-4 flex items-start gap-3">
                <Wifi className="w-5 h-5 text-[#3D2C2E] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-[#3D2C2E]">Mode Host &amp; Mode Pemain</p>
                  <p className="text-xs text-[#424C55] mt-1 leading-relaxed">
                    Semua HP Android yang memasang APK ini bisa membuka room sebagai Host atau langsung masuk ke
                    permainan milik Host lain sebagai Pemain.
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-[#D1CCDC] border border-[#886F68]/45 p-4 flex items-start gap-3">
                <QrCode className="w-5 h-5 text-[#3D2C2E] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-[#3D2C2E]">Gabung via QR atau Browser</p>
                  <p className="text-xs text-[#424C55] mt-1 leading-relaxed">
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
            className="lg:col-span-5 rounded-2xl bg-[#D1CCDC] border border-[#886F68]/45 p-6 space-y-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-xl bg-[#F5EDF0] border border-[#886F68]/40 flex items-center justify-center shrink-0 text-[#3D2C2E]">
                  <Smartphone className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-lg font-bold text-[#3D2C2E] truncate">yuk-main.apk</h2>
                  <p className="text-xs text-[#424C55] font-mono-tabular truncate">
                    Paket Android Host &amp; Pemain (APK)
                  </p>
                </div>
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-3 text-xs border-y border-[#886F68]/35 py-4">
              <div className="space-y-1">
                <dt className="text-[#424C55] flex items-center gap-1.5">
                  <FileArchive className="w-3.5 h-3.5 text-[#886F68]" />
                  <span>Versi Paket</span>
                </dt>
                <dd className="font-mono-tabular text-sm font-bold text-[#3D2C2E]">
                  {isReady ? `v${meta.versionName}` : status === 'loading' && !isLocalHost && isOnline ? 'Memeriksa...' : 'Belum tersedia'}
                </dd>
              </div>

              <div className="space-y-1">
                <dt className="text-[#424C55] flex items-center gap-1.5">
                  <HardDrive className="w-3.5 h-3.5 text-[#886F68]" />
                  <span>Ukuran Berkas</span>
                </dt>
                <dd className="font-mono-tabular text-sm font-bold text-[#3D2C2E]">
                  {isReady && sizeLabel ? sizeLabel : status === 'loading' && !isLocalHost && isOnline ? 'Memeriksa...' : '-'}
                </dd>
              </div>
            </dl>

            {isLocalHost ? (
              <div className="rounded-xl bg-[#F5EDF0] border border-[#166534]/50 px-4 py-3 text-xs text-[#166534] font-medium flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#166534] shrink-0 mt-0.5" />
                <span>
                  Anda sedang membuka Yuk Main dari sesi Android lokal di jaringan Wi-Fi atau hotspot ini.
                </span>
              </div>
            ) : !isOnline ? (
              <div className="space-y-3">
                <button
                  type="button"
                  disabled
                  className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#F5EDF0]/70 border border-[#886F68]/40 text-[#564B4D] text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-not-allowed"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span>Koneksi Internet Diperlukan</span>
                </button>
                <p className="text-xs text-[#424C55] leading-relaxed">
                  Sambungkan perangkat ke internet untuk mengunduh berkas <span className="font-mono-tabular font-semibold text-[#3D2C2E]">yuk-main.apk</span>.
                </p>
              </div>
            ) : isReady ? (
              <div className="space-y-3">
                <a
                  href={downloadHref}
                  download={isSameOriginDownload ? 'yuk-main.apk' : undefined}
                  referrerPolicy="no-referrer"
                  onClick={() => setDownloadTriggered(true)}
                  className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#3D2C2E] hover:bg-[#424C55] text-[#F5EDF0] text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3D2C2E]"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span>Unduh yuk-main.apk</span>
                  {sizeLabel && (
                    <span className="font-mono-tabular text-xs text-[#D1CCDC]">
                      ({sizeLabel})
                    </span>
                  )}
                </a>

                <button
                  type="button"
                  onClick={handleCopyDownloadLink}
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#F5EDF0] hover:bg-[#E5DDE3] border border-[#886F68]/50 text-[#3D2C2E] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3D2C2E]"
                >
                  {copyStatus === 'copied' ? (
                    <>
                      <Check className="w-4 h-4 text-[#166534] shrink-0" />
                      <span className="text-[#166534]">Tautan Unduhan Disalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 shrink-0 text-[#424C55]" />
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
                    className="rounded-xl bg-[#F5EDF0] border border-[#166534]/50 px-3.5 py-2.5 text-xs text-[#166534] font-medium flex items-start gap-2 leading-relaxed"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#166534] shrink-0 mt-0.5" />
                    <span>
                      Permintaan unduhan dikirim. Periksa notifikasi atau menu Unduhan di browser Anda.
                    </span>
                  </div>
                )}

                {meta?.mirrorDownloadUrl && meta.mirrorDownloadUrl !== downloadHref && (
                  <a
                    href={meta.mirrorDownloadUrl}
                    referrerPolicy="no-referrer"
                    className="block text-center text-xs font-semibold text-[#6E514A] hover:text-[#3D2C2E] underline underline-offset-4 cursor-pointer"
                  >
                    Tautan cadangan (GitHub Release)
                  </a>
                )}

                <p className="text-xs text-[#424C55] leading-relaxed">
                  Jika Chrome atau aplikasi GitHub membuka halaman luar tanpa mengunduh otomatis, tekan tahan tombol{' '}
                  <strong className="text-[#3D2C2E]">Unduh yuk-main.apk</strong> lalu pilih{' '}
                  <strong className="text-[#3D2C2E]">Download link</strong>, atau tempel tautan langsung di tab baru Chrome.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <button
                  type="button"
                  disabled
                  className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#F5EDF0]/70 border border-[#886F68]/40 text-[#564B4D] text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-not-allowed"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span>
                    {status === 'loading' ? 'Memeriksa Ketersediaan APK...' : 'APK Belum Tersedia di Server Ini'}
                  </span>
                </button>
                <p className="text-xs text-[#424C55] leading-relaxed">
                  {status === 'loading'
                    ? 'Sedang mengambil metadata paket terbaru dari server.'
                    : 'Berkas yuk-main.apk belum dipaketkan di lingkungan pratinjau ini. Unduhan aktif otomatis setelah pipeline GitHub Actions mempublikasikan rilis terbaru.'}
                </p>
              </div>
            )}
          </motion.div>
        </section>

        {/* Technical Notes & Installation Requirements */}
        <section className="pt-8 border-t border-[#886F68]/30 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-2xl bg-[#D1CCDC] border border-[#886F68]/45 p-5 sm:p-6 space-y-3">
            <h2 className="font-display text-lg font-bold text-[#3D2C2E]">Spesifikasi Teknis Aplikasi</h2>
            <ul className="space-y-2 text-xs sm:text-sm text-[#424C55] leading-relaxed">
              <li className="flex items-start gap-2">
                <span className="text-[#3D2C2E] font-bold">•</span>
                <span>
                  <strong className="text-[#3D2C2E]">Sistem Operasi:</strong> Android 8.0 Oreo (API 26) atau lebih baru.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-[#3D2C2E] font-bold">•</span>
                <span>
                  <strong className="text-[#3D2C2E]">Arsitektur Ganda:</strong> Mode Host menjalankan server Ktor (HTTP +
                  WebSocket) serta SQLite lokal, sedangkan Mode Pemain terhubung langsung ke IP Host tanpa menjalankan
                  server tambahan.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-[#3D2C2E] font-bold">•</span>
                <span>
                  <strong className="text-[#3D2C2E]">Pemindai QR Bawaan:</strong> Mode Pemain dilengkapi pemindai QR kamera
                  maupun input alamat IP manual untuk masuk room dengan cepat.
                </span>
              </li>
            </ul>
          </div>

          <div className="rounded-2xl bg-[#D1CCDC] border border-[#886F68]/45 p-5 sm:p-6 space-y-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#6E514A] shrink-0" />
              <h2 className="font-display text-lg font-bold text-[#3D2C2E]">Catatan Pemasangan APK</h2>
            </div>
            <p className="text-xs sm:text-sm text-[#424C55] leading-relaxed">
              Karena didistribusikan langsung di luar Play Store, Android akan meminta izin pemasangan aplikasi dari
              sumber browser Anda saat membuka <span className="font-mono-tabular font-semibold text-[#3D2C2E]">yuk-main.apk</span> untuk
              pertama kali. Setelah terpasang, cukup hubungkan semua HP ke Wi-Fi atau hotspot yang sama, lalu pilih{' '}
              <strong className="text-[#3D2C2E]">Jadi Host</strong> di satu HP dan{' '}
              <strong className="text-[#3D2C2E]">Gabung sebagai Pemain</strong> di HP lainnya.
            </p>
            <p className="text-xs text-[#6E514A] font-medium leading-relaxed">
              Memperbarui dari APK uji coba lama sebelum rilis penandatanganan persisten? Copot (uninstall) versi
              lama sekali terlebih dahulu bila Android menolak pembaruan karena konflik paket.
            </p>
            <p className="text-xs text-[#424C55]">
              Dirilis di bawah lisensi non-komersial{' '}
              <a href="/about#lisensi" className="text-[#3D2C2E] font-semibold hover:text-[#424C55] underline decoration-[#886F68] underline-offset-4 cursor-pointer">
                PolyForm Noncommercial 1.0.0
              </a>
              .
            </p>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#886F68]/30 py-6 px-4 sm:px-6 text-xs text-[#424C55]">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="font-medium text-[#3D2C2E]">Yuk Main · Android Edition</p>
          <div className="flex items-center gap-4">
            <a href="/" className="hover:text-[#3D2C2E] transition-colors cursor-pointer">
              Beranda
            </a>
            <a href="/about" className="hover:text-[#3D2C2E] transition-colors cursor-pointer">
              Tentang Kreator
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
