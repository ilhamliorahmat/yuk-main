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
    <section className="bg-[#D1CCDC] border border-[#886F68]/45 rounded-2xl p-5 space-y-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-[#2C5968] shrink-0" />
          <h2 className="font-display text-sm font-bold text-[#3D2C2E]">
            Pengaturan Satu Frekuensi
          </h2>
        </div>
        <span className="text-xs font-medium text-[#564B4D]">Waktu Bebas · Kontrol Penerawang</span>
      </div>

      {errorMsg && (
        <div className="rounded-xl bg-[#9F1239]/10 border border-[#9F1239]/40 px-3.5 py-2.5 text-xs font-medium text-[#9F1239]">
          {errorMsg}
        </div>
      )}

      {/* Spectrum Packs */}
      <div className="space-y-2.5">
        <p className="text-xs font-semibold text-[#3D2C2E]">Paket Spektrum Indonesia</p>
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
                    ? 'bg-[#F5EDF0] border-[#2C5968] text-[#3D2C2E] ring-1 ring-[#2C5968]/20'
                    : 'bg-[#F5EDF0]/65 border-[#886F68]/40 text-[#424C55] hover:border-[#886F68]'
                } disabled:opacity-75`}
              >
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[#3D2C2E] flex items-center gap-2">
                    <span>{pack.label}</span>
                    <span className="text-xs font-mono-tabular font-normal text-[#564B4D]">
                      ({count} spektrum)
                    </span>
                  </div>
                  <p className="text-xs text-[#424C55] mt-0.5 leading-relaxed">
                    {pack.description}
                  </p>
                </div>
                <span
                  className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${
                    active
                      ? 'bg-[#2C5968] border-[#2C5968] text-[#F5EDF0]'
                      : 'border-[#886F68]/60 bg-[#D1CCDC]'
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
      <div className="space-y-3 pt-4 border-t border-[#886F68]/35">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold text-[#3D2C2E]">Spektrum Kustom Ruang Ini</p>
          <span className="text-xs font-mono-tabular font-semibold text-[#564B4D]">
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
                className="min-h-[42px] px-3.5 rounded-xl bg-[#F5EDF0] border border-[#886F68]/50 text-xs text-[#3D2C2E] placeholder:text-[#564B4D] focus:outline-none focus:border-[#3D2C2E]"
              />
              <input
                type="text"
                maxLength={42}
                value={rightLabel}
                onChange={(e) => setRightLabel(e.target.value)}
                placeholder="Kutub Kanan (mis. Anak Nongkrong)"
                className="min-h-[42px] px-3.5 rounded-xl bg-[#F5EDF0] border border-[#886F68]/50 text-xs text-[#3D2C2E] placeholder:text-[#564B4D] focus:outline-none focus:border-[#3D2C2E]"
              />
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                maxLength={32}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Kategori (opsional)"
                className="flex-1 min-h-[42px] px-3.5 rounded-xl bg-[#F5EDF0] border border-[#886F68]/50 text-xs text-[#3D2C2E] placeholder:text-[#564B4D] focus:outline-none focus:border-[#3D2C2E]"
              />
              <button
                type="submit"
                disabled={busy || !leftLabel.trim() || !rightLabel.trim()}
                className="min-h-[42px] px-4 rounded-xl bg-[#2C5968] hover:bg-[#3D2C2E] text-[#F5EDF0] font-semibold text-xs inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah</span>
              </button>
            </div>
          </form>
        )}

        {customSpectrums.length > 0 ? (
          <div className="divide-y divide-[#886F68]/30 rounded-xl bg-[#F5EDF0] border border-[#886F68]/45 max-h-44 overflow-y-auto">
            {customSpectrums.map((item) => (
              <div
                key={item.id}
                className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="text-[#3D2C2E] font-bold truncate">
                    {item.leftLabel} ↔ {item.rightLabel}
                  </p>
                  <p className="text-[11px] text-[#564B4D]">{item.category}</p>
                </div>
                {isHost && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleRemoveCustom(item.id)}
                    aria-label={`Hapus spektrum ${item.leftLabel}`}
                    className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-[#564B4D] hover:text-[#9F1239] hover:bg-[#9F1239]/10 transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-[#564B4D]">
            Belum ada spektrum kustom. Host dapat menambahkan topik khas tongkronganmu sendiri.
          </p>
        )}
      </div>
    </section>
  );
}
