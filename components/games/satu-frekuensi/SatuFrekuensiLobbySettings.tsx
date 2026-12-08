'use client';

import React, { useState } from 'react';
import { Check, Plus, Sliders, Trash2 } from 'lucide-react';
import { sanitizeCustomSpectrum } from '@/lib/games/satu-frekuensi/engine';
import { BUILTIN_SPECTRUMS_ID, SPECTRUM_PACKS } from '@/lib/games/satu-frekuensi/spectrums-id';
import type { CustomSpectrum, RoomDoc } from '@/lib/games/types';
import { updateSatuFrekuensiSettings } from '@/lib/platform/room-service';

interface SatuFrekuensiLobbySettingsProps {
  room: RoomDoc;
  isHost: boolean;
}

export function SatuFrekuensiLobbySettings({
  room,
  isHost,
}: SatuFrekuensiLobbySettingsProps) {
  const [busy, setBusy] = useState(false);
  const [leftLabel, setLeftLabel] = useState('');
  const [rightLabel, setRightLabel] = useState('');
  const [category, setCategory] = useState('Kustom');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const enabledPacks = room.enabledPacks ?? ['tongkrongan', 'kuliner'];
  const customSpectrums = room.customSpectrums ?? [];

  const saveSettings = async (nextPacks: string[], nextCustom: CustomSpectrum[]) => {
    setBusy(true);
    setErrorMsg(null);
    try {
      await updateSatuFrekuensiSettings({
        roomId: room.id,
        enabledPacks: nextPacks,
        customSpectrums: nextCustom,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.');
    } finally {
      setBusy(false);
    }
  };

  const togglePack = (packId: string) => {
    if (!isHost || busy) return;
    const exists = enabledPacks.includes(packId);
    const next = exists
      ? enabledPacks.filter((id) => id !== packId)
      : [...enabledPacks, packId];
    if (next.length === 0 && customSpectrums.length === 0) {
      setErrorMsg('Minimal 1 paket spektrum harus aktif.');
      return;
    }
    void saveSettings(next, customSpectrums);
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isHost || busy) return;
    const sanitized = sanitizeCustomSpectrum({ leftLabel, rightLabel, category });
    if (!sanitized) {
      setErrorMsg('Isi kedua kutub spektrum dengan teks berbeda.');
      return;
    }
    if (customSpectrums.length >= 25) {
      setErrorMsg('Maksimal 25 spektrum kustom per ruang.');
      return;
    }
    const nextCustom = [...customSpectrums, sanitized];
    setLeftLabel('');
    setRightLabel('');
    void saveSettings(enabledPacks, nextCustom);
  };

  const handleRemoveCustom = (id: string) => {
    if (!isHost || busy) return;
    const nextCustom = customSpectrums.filter((item) => item.id !== id);
    void saveSettings(enabledPacks, nextCustom);
  };

  return (
    <section className="bg-ym-surface border border-ym-border/45 rounded-2xl p-5 space-y-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-ym-cyan shrink-0" />
          <h2 className="font-display text-sm font-bold text-ym-ink">
            Pengaturan Satu Frekuensi
          </h2>
        </div>
        <span className="text-xs font-medium text-ym-dim">Waktu Bebas · Kontrol Penerawang</span>
      </div>

      {errorMsg && (
        <div className="rounded-xl bg-ym-rose/10 border border-ym-rose/40 px-3.5 py-2.5 text-xs font-medium text-ym-rose">
          {errorMsg}
        </div>
      )}

      {/* Spectrum Packs */}
      <div className="space-y-2.5">
        <p className="text-xs font-semibold text-ym-ink">Paket Spektrum Indonesia</p>
        <div className="space-y-2">
          {SPECTRUM_PACKS.map((pack) => {
            const active = enabledPacks.includes(pack.id);
            const count = BUILTIN_SPECTRUMS_ID.filter((s) => s.packId === pack.id).length;
            return (
              <button
                key={pack.id}
                type="button"
                disabled={!isHost || busy}
                onClick={() => togglePack(pack.id)}
                className={`w-full text-left rounded-xl border p-3.5 flex items-start justify-between gap-3 transition-colors cursor-pointer disabled:cursor-not-allowed ${
                  active
                    ? 'bg-ym-bg dark:bg-ym-elevated border-ym-cyan text-ym-ink ring-1 ring-ym-cyan/20'
                    : 'bg-ym-bg/65 dark:bg-ym-elevated/60 border-ym-border/40 text-ym-secondary hover:border-ym-border'
                } disabled:opacity-75`}
              >
                <div className="min-w-0">
                  <div className="text-sm font-bold text-ym-ink flex items-center gap-2">
                    <span>{pack.label}</span>
                    <span className="text-xs font-mono-tabular font-normal text-ym-dim">
                      ({count} spektrum)
                    </span>
                  </div>
                  <p className="text-xs text-ym-secondary mt-0.5 leading-relaxed">
                    {pack.description}
                  </p>
                </div>
                <span
                  className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${
                    active
                      ? 'bg-ym-cyan-solid border-ym-cyan-solid text-ym-on-cyan'
                      : 'border-ym-border/60 bg-ym-surface'
                  }`}
                >
                  {active && <Check className="w-3.5 h-3.5" />}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom Spectrum Builder */}
      <div className="space-y-3 pt-4 border-t border-ym-border/35">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold text-ym-ink">Spektrum Kustom Ruang Ini</p>
          <span className="text-xs font-mono-tabular font-semibold text-ym-dim">
            {customSpectrums.length}/25
          </span>
        </div>

        {isHost && (
          <form onSubmit={handleAddCustom} className="space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                maxLength={42}
                value={leftLabel}
                onChange={(e) => setLeftLabel(e.target.value)}
                placeholder="Kutub Kiri (mis. Anak Rumahan)"
                className="min-h-[42px] px-3.5 rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/50 text-xs text-ym-ink placeholder:text-ym-dim focus:outline-none focus:border-ym-ink"
              />
              <input
                type="text"
                maxLength={42}
                value={rightLabel}
                onChange={(e) => setRightLabel(e.target.value)}
                placeholder="Kutub Kanan (mis. Anak Nongkrong)"
                className="min-h-[42px] px-3.5 rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/50 text-xs text-ym-ink placeholder:text-ym-dim focus:outline-none focus:border-ym-ink"
              />
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                maxLength={32}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Kategori (opsional)"
                className="flex-1 min-h-[42px] px-3.5 rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/50 text-xs text-ym-ink placeholder:text-ym-dim focus:outline-none focus:border-ym-ink"
              />
              <button
                type="submit"
                disabled={busy || !leftLabel.trim() || !rightLabel.trim()}
                className="min-h-[42px] px-4 rounded-xl bg-ym-cyan-solid hover:opacity-90 text-ym-on-cyan font-semibold text-xs inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-opacity cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah</span>
              </button>
            </div>
          </form>
        )}

        {customSpectrums.length > 0 ? (
          <div className="divide-y divide-ym-border/30 rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/45 max-h-44 overflow-y-auto">
            {customSpectrums.map((item) => (
              <div
                key={item.id}
                className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="text-ym-ink font-bold truncate">
                    {item.leftLabel} ↔ {item.rightLabel}
                  </p>
                  <p className="text-[11px] text-ym-dim">{item.category}</p>
                </div>
                {isHost && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleRemoveCustom(item.id)}
                    aria-label={`Hapus spektrum ${item.leftLabel}`}
                    className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-ym-dim hover:text-ym-rose hover:bg-ym-rose/10 transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-ym-dim">
            Belum ada spektrum kustom. Host dapat menambahkan topik khas tongkronganmu sendiri.
          </p>
        )}
      </div>
    </section>
  );
}
