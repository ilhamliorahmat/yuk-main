'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, Monitor, QrCode, Smartphone, X } from 'lucide-react';
import { motion } from 'motion/react';
import QRCode from 'qrcode';

interface QrInviteModalProps {
  roomCode: string;
  onClose: () => void;
}

async function copyTextWithFallback(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand fallback
    }
  }
  if (typeof document === 'undefined') return false;
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  textarea.style.pointerEvents = 'none';
  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  } finally {
    document.body.removeChild(textarea);
  }
  return ok;
}

export function QrInviteModal({ roomCode, onClose }: QrInviteModalProps) {
  const [tab, setTab] = useState<'player' | 'stage'>('player');
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const origin =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : '';
  const targetUrl =
    tab === 'player'
      ? `${origin}?room=${encodeURIComponent(roomCode)}`
      : `${origin}?room=${encodeURIComponent(roomCode)}&stage=1`;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !targetUrl) return;

    void QRCode.toCanvas(canvas, targetUrl, {
      width: 240,
      margin: 2,
      color: {
        dark: '#3D2C2E',
        light: '#F5EDF0',
      },
    }).catch(() => {});
  }, [targetUrl]);

  const handleCopy = async () => {
    setCopyError(null);
    const ok = await copyTextWithFallback(targetUrl);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } else {
      setCopyError('Gagal menyalin otomatis. Salin alamat tautan langsung dari browser atau bagikan QR.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#3D2C2E]/50 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 8 }}
        transition={{ duration: 0.18 }}
        className="w-full max-w-md rounded-2xl bg-[#F5EDF0] border border-[#886F68]/45 shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#886F68]/30">
          <div className="flex items-center gap-2.5">
            <QrCode className="w-5 h-5 text-[#3D2C2E]" />
            <h2 id="qr-modal-title" className="font-display text-base font-bold text-[#3D2C2E]">
              Undangan Ruang &amp; Layar Panggung
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#424C55] hover:text-[#3D2C2E] hover:bg-[#D1CCDC] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#D1CCDC] border border-[#886F68]/40">
            <button
              type="button"
              onClick={() => {
                setTab('player');
                setCopyError(null);
              }}
              className={`min-h-[44px] rounded-lg px-3 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                tab === 'player'
                  ? 'bg-[#3D2C2E] text-[#F5EDF0]'
                  : 'text-[#424C55] hover:text-[#3D2C2E]'
              }`}
            >
              <Smartphone className="w-4 h-4" />
              Gabung Pemain
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('stage');
                setCopyError(null);
              }}
              className={`min-h-[44px] rounded-lg px-3 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                tab === 'stage'
                  ? 'bg-[#3D2C2E] text-[#F5EDF0]'
                  : 'text-[#424C55] hover:text-[#3D2C2E]'
              }`}
            >
              <Monitor className="w-4 h-4" />
              Layar Panggung (TV)
            </button>
          </div>

          <div className="flex flex-col items-center gap-3 py-4 rounded-xl bg-[#D1CCDC] border border-[#886F68]/40">
            <div className="p-3 rounded-xl bg-[#F5EDF0] border border-[#886F68]/35">
              <canvas ref={canvasRef} className="block rounded-md" />
            </div>
            <div className="text-center px-4">
              <p className="text-xs text-[#424C55] font-medium">Kode Ruang</p>
              <p className="font-mono-tabular text-2xl font-black tracking-[0.22em] text-[#3D2C2E] mt-0.5">
                {roomCode}
              </p>
              <p className="text-xs text-[#424C55] mt-2 leading-relaxed">
                {tab === 'player'
                  ? 'Scan dari HP teman untuk langsung masuk ke lobi tanpa ketik kode.'
                  : 'Buka tautan ini di TV atau laptop untuk menampilkan papan skor & stage tanpa membocorkan rahasia pemain.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="w-full min-h-[44px] rounded-xl bg-[#3D2C2E] hover:bg-[#424C55] text-[#F5EDF0] font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4" />
                Tautan Disalin!
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                {tab === 'player' ? 'Salin Tautan Gabung' : 'Salin Tautan Layar Panggung'}
              </>
            )}
          </button>

          {copyError && (
            <p role="alert" className="text-xs text-[#9F1239] font-medium text-center">
              {copyError}
            </p>
          )}
        </div>
      </motion.div>
    </div>
  );
}
