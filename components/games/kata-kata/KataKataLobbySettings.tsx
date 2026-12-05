'use client';

import React, { useState } from 'react';
import { Plus, Settings2, Trash2 } from 'lucide-react';
import { mergeWordPairPool, sanitizeCustomWordPair } from '@/lib/games/kata-kata/engine';
import { WORD_PACKS } from '@/lib/games/kata-kata/words-id';
import type { CustomWordPair, RoomDoc, SpyMode } from '@/lib/games/types';
import { updateKataKataSettings } from '@/lib/platform/room-service';

interface KataKataLobbySettingsProps {
  room: RoomDoc;
  isHost: boolean;
}

const DURATION_OPTIONS = [
  { label: '4 Menit', sec: 240 },
  { label: '6 Menit', sec: 360 },
  { label: '8 Menit', sec: 480 },
  { label: '10 Menit', sec: 600 },
];

const SPY_MODE_OPTIONS: { id: SpyMode; label: string; hint: string }[] = [
  { id: 'single', label: '1 Penyusup', hint: 'Klasik untuk 3 sampai 8 pemain' },
  { id: 'double', label: '2 Penyusup', hint: 'Aktif otomatis jika minimal 5 pemain' },
  { id: 'random', label: 'Acak (1-2)', hint: 'Jumlah penyusup rahasia (minimal 5 pemain bisa 2)' },
];

export function KataKataLobbySettings({ room, isHost }: KataKataLobbySettingsProps) {
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [citizenWord, setCitizenWord] = useState('');
  const [spyWord, setSpyWord] = useState('');
  const [category, setCategory] = useState('Kustom');

  const customWordPairs = room.customWordPairs ?? [];
  const activePool = mergeWordPairPool(room.enabledPacks, customWordPairs);

  const persistUpdate = async (patch: {
    roundDurationSec?: number;
    spyMode?: SpyMode;
    enabledPacks?: string[];
    customWordPairs?: CustomWordPair[];
  }) => {
    if (!isHost) return;
    setSaving(true);
    setFeedback(null);
    try {
      await updateKataKataSettings({
        roomId: room.id,
        roundDurationSec: patch.roundDurationSec ?? room.roundDurationSec,
        spyMode: patch.spyMode ?? room.spyMode,
        enabledPacks: patch.enabledPacks ?? room.enabledPacks,
        customWordPairs: patch.customWordPairs ?? customWordPairs,
      });
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePack = (packId: string) => {
    if (!isHost) return;
    const exists = room.enabledPacks.includes(packId);
    const next = exists
      ? room.enabledPacks.filter((p) => p !== packId)
      : [...room.enabledPacks, packId];

    if (next.length === 0 && customWordPairs.length === 0) {
      setFeedback('Minimal 1 paket kata atau 1 pasangan kata kustom harus aktif.');
      return;
    }
    void persistUpdate({ enabledPacks: next.length > 0 ? next : room.enabledPacks });
  };

  const handleAddCustomPair = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isHost) return;
    setFeedback(null);

    const sanitized = sanitizeCustomWordPair({
      citizenWord,
      spyWord,
      category,
    });

    if (!sanitized) {
      setFeedback('Isi Kata Warga dan Kata Penyusup yang berbeda satu sama lain.');
      return;
    }

    if (customWordPairs.length >= 30) {
      setFeedback('Maksimal 30 pasangan kata kustom per ruang.');
      return;
    }

    await persistUpdate({ customWordPairs: [...customWordPairs, sanitized] });
    setCitizenWord('');
    setSpyWord('');
  };

  const handleRemoveCustomPair = (id: string) => {
    if (!isHost) return;
    const next = customWordPairs.filter((pair) => pair.id !== id);
    void persistUpdate({ customWordPairs: next });
  };

  return (
    <section className="bg-[#D1CCDC] border border-[#886F68]/45 rounded-2xl p-5 space-y-6 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Settings2 className="w-5 h-5 text-[#6E514A] shrink-0" />
          <div>
            <h2 className="font-display text-base font-bold text-[#3D2C2E]">
              Pengaturan Kata-Kata Hari Ini
            </h2>
            <p className="text-xs text-[#424C55]">
              {isHost
                ? 'Atur durasi, mode Multi-Spy, paket kata, atau tambah pasangan kata kustom.'
                : 'Hanya Host yang dapat mengubah pengaturan permainan.'}
            </p>
          </div>
        </div>
        <span className="text-xs text-[#564B4D] font-mono-tabular whitespace-nowrap shrink-0 font-semibold">
          {activePool.length} Pasang Kata
        </span>
      </div>

      {feedback && (
        <div className="rounded-xl bg-[#9F1239]/10 border border-[#9F1239]/40 px-3.5 py-2.5 text-xs font-medium text-[#9F1239]">
          {feedback}
        </div>
      )}

      {/* Duration & Multi-Spy Mode */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="space-y-2">
          <p className="text-xs font-semibold text-[#3D2C2E]">Durasi Ronde</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {DURATION_OPTIONS.map((opt) => {
              const active = room.roundDurationSec === opt.sec;
              return (
                <button
                  key={opt.sec}
                  type="button"
                  disabled={!isHost || saving}
                  onClick={() => void persistUpdate({ roundDurationSec: opt.sec })}
                  className={`min-h-[44px] px-3 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed ${
                    active
                      ? 'bg-[#6E514A] border-[#6E514A] text-[#F5EDF0]'
                      : 'bg-[#F5EDF0] border-[#886F68]/45 text-[#3D2C2E] hover:border-[#3D2C2E]'
                  } disabled:opacity-60`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold text-[#3D2C2E]">Mode Multi-Spy (Penyusup)</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {SPY_MODE_OPTIONS.map((opt) => {
              const active = room.spyMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={!isHost || saving}
                  onClick={() => void persistUpdate({ spyMode: opt.id })}
                  title={opt.hint}
                  className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold border text-left transition-colors cursor-pointer disabled:cursor-not-allowed ${
                    active
                      ? 'bg-[#6E514A] border-[#6E514A] text-[#F5EDF0]'
                      : 'bg-[#F5EDF0] border-[#886F68]/45 text-[#3D2C2E] hover:border-[#3D2C2E]'
                  } disabled:opacity-60`}
                >
                  <span className="block truncate">{opt.label}</span>
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-[#564B4D]">
            Mode 2 Penyusup otomatis aktif saat pemain berjumlah minimal 5 orang.
          </p>
        </div>
      </div>

      {/* Built-in Word Packs */}
      <div className="space-y-2.5">
        <p className="text-xs font-semibold text-[#3D2C2E]">Paket Kata Indonesia</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {WORD_PACKS.map((pack) => {
            const active = room.enabledPacks.includes(pack.id);
            return (
              <button
                key={pack.id}
                type="button"
                disabled={!isHost || saving}
                onClick={() => handleTogglePack(pack.id)}
                className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer disabled:cursor-not-allowed ${
                  active
                    ? 'bg-[#F5EDF0] border-[#166534] text-[#3D2C2E] ring-1 ring-[#166534]/25'
                    : 'bg-[#F5EDF0]/65 border-[#886F68]/40 text-[#564B4D] hover:border-[#886F68]'
                } disabled:opacity-60`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#3D2C2E]">{pack.label}</span>
                  <span
                    className={`text-[11px] font-bold ${
                      active ? 'text-[#166534]' : 'text-[#564B4D]'
                    }`}
                  >
                    {active ? 'Aktif' : 'Nonaktif'}
                  </span>
                </div>
                <p className="text-xs text-[#424C55] mt-1 leading-snug">{pack.description}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom Word-Pair Builder */}
      <div className="pt-4 border-t border-[#886F68]/35 space-y-4">
        <div>
          <h3 className="text-sm font-bold text-[#3D2C2E]">Pembuat Pasangan Kata Kustom</h3>
          <p className="text-xs text-[#424C55] mt-0.5">
            Buat pasangan dua kata mirip versi tongkronganmu. Server akan mengacak secara adil kata mana yang menjadi milik Warga.
          </p>
        </div>

        {isHost && (
          <form onSubmit={handleAddCustomPair} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                maxLength={60}
                value={citizenWord}
                onChange={(e) => setCitizenWord(e.target.value)}
                placeholder="Kata A (mis. Nasi Padang)"
                className="min-h-[44px] px-3.5 rounded-xl bg-[#F5EDF0] border border-[#886F68]/50 text-sm text-[#3D2C2E] placeholder:text-[#564B4D] focus:outline-none focus:border-[#3D2C2E]"
              />
              <input
                type="text"
                maxLength={60}
                value={spyWord}
                onChange={(e) => setSpyWord(e.target.value)}
                placeholder="Kata B (mis. Warteg)"
                className="min-h-[44px] px-3.5 rounded-xl bg-[#F5EDF0] border border-[#886F68]/50 text-sm text-[#3D2C2E] placeholder:text-[#564B4D] focus:outline-none focus:border-[#3D2C2E]"
              />
              <input
                type="text"
                maxLength={32}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Kategori"
                className="min-h-[44px] px-3.5 rounded-xl bg-[#F5EDF0] border border-[#886F68]/50 text-sm text-[#3D2C2E] placeholder:text-[#564B4D] focus:outline-none focus:border-[#3D2C2E]"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-4 rounded-xl bg-[#3D2C2E] hover:bg-[#424C55] text-[#F5EDF0] font-semibold text-xs inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Pasangan Kata</span>
            </button>
          </form>
        )}

        {customWordPairs.length > 0 && (
          <div className="divide-y divide-[#886F68]/30 rounded-xl bg-[#F5EDF0] border border-[#886F68]/45">
            {customWordPairs.map((pair) => (
              <div key={pair.id} className="p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-[#3D2C2E]">
                    <span>{pair.citizenWord}</span>
                    <span className="text-xs text-[#564B4D]">↔</span>
                    <span>{pair.spyWord}</span>
                    <span className="text-xs font-normal text-[#564B4D]">· {pair.category}</span>
                  </div>
                </div>
                {isHost && (
                  <button
                    type="button"
                    onClick={() => handleRemoveCustomPair(pair.id)}
                    aria-label={`Hapus pasangan ${pair.citizenWord} dan ${pair.spyWord}`}
                    className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-[#564B4D] hover:text-[#9F1239] hover:bg-[#9F1239]/10 shrink-0 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
