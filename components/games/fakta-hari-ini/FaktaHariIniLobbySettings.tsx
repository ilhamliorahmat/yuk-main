'use client';

import React, { useState } from 'react';
import { Check, Plus, Sliders, Trash2 } from 'lucide-react';
import {
  parseParentheticalFactText,
  sanitizeCustomFact,
} from '@/lib/games/fakta-hari-ini/engine';
import { BUILTIN_FACTS_ID, FACT_PACKS } from '@/lib/games/fakta-hari-ini/facts-id';
import type { CustomFactItem, RoomDoc } from '@/lib/games/types';
import { updateFaktaHariIniSettings } from '@/lib/platform/room-service';

interface FaktaHariIniLobbySettingsProps {
  room: RoomDoc;
  isHost: boolean;
}

export function FaktaHariIniLobbySettings({
  room,
  isHost,
}: FaktaHariIniLobbySettingsProps) {
  const [busy, setBusy] = useState(false);
  const [factText, setFactText] = useState('');
  const [category, setCategory] = useState('Kustom');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const enabledPacks = room.enabledPacks ?? ['hukum_sejarah', 'nusantara'];
  const customFacts = room.customFacts ?? [];

  const saveSettings = async (nextPacks: string[], nextCustom: CustomFactItem[]) => {
    setBusy(true);
    setErrorMsg(null);
    try {
      await updateFaktaHariIniSettings({
        roomId: room.id,
        enabledPacks: nextPacks,
        customFacts: nextCustom,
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
    if (next.length === 0 && customFacts.length === 0) {
      setErrorMsg('Minimal 1 paket fakta harus aktif.');
      return;
    }
    void saveSettings(next, customFacts);
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isHost || busy) return;
    const parsed = parseParentheticalFactText(factText);
    if (!parsed) {
      setErrorMsg(
        'Tulis fakta dengan bagian inti di dalam tanda kurung, contoh: Di Swiss dilarang pelihara 1 marmut karena (hewan sosial yang gampang kesepian).',
      );
      return;
    }
    const sanitized = sanitizeCustomFact({ ...parsed, category });
    if (!sanitized) {
      setErrorMsg('Format fakta tidak valid.');
      return;
    }
    if (customFacts.length >= 30) {
      setErrorMsg('Maksimal 30 fakta kustom per ruang.');
      return;
    }
    const nextCustom = [...customFacts, sanitized];
    setFactText('');
    void saveSettings(enabledPacks, nextCustom);
  };

  const handleRemoveCustom = (id: string) => {
    if (!isHost || busy) return;
    const nextCustom = customFacts.filter((item) => item.id !== id);
    void saveSettings(enabledPacks, nextCustom);
  };

  return (
    <section className="bg-ym-surface border border-ym-border/45 rounded-2xl p-5 space-y-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-ym-violet shrink-0" />
          <h2 className="font-display text-sm font-bold text-ym-ink">
            Pengaturan Fakta Hari Ini
          </h2>
        </div>
        <span className="text-xs font-medium text-ym-dim">Waktu Bebas · Kontrol Fase</span>
      </div>

      {errorMsg && (
        <div className="rounded-xl bg-ym-rose/10 border border-ym-rose/40 px-3.5 py-2.5 text-xs font-medium text-ym-rose leading-relaxed">
          {errorMsg}
        </div>
      )}

      {/* Fact Packs */}
      <div className="space-y-2.5">
        <p className="text-xs font-semibold text-ym-ink">Paket Fakta Unik</p>
        <div className="space-y-2">
          {FACT_PACKS.map((pack) => {
            const active = enabledPacks.includes(pack.id);
            const count = BUILTIN_FACTS_ID.filter((f) => f.packId === pack.id).length;
            return (
              <button
                key={pack.id}
                type="button"
                disabled={!isHost || busy}
                onClick={() => togglePack(pack.id)}
                className={`w-full text-left rounded-xl border p-3.5 flex items-start justify-between gap-3 transition-colors cursor-pointer disabled:cursor-not-allowed ${
                  active
                    ? 'bg-ym-bg dark:bg-ym-elevated border-ym-violet text-ym-ink ring-1 ring-ym-violet/20'
                    : 'bg-ym-bg/65 dark:bg-ym-elevated/55 border-ym-border/40 text-ym-secondary hover:border-ym-border'
                } disabled:opacity-75`}
              >
                <div className="min-w-0">
                  <div className="text-sm font-bold text-ym-ink flex items-center gap-2">
                    <span>{pack.label}</span>
                    <span className="text-xs font-mono-tabular font-normal text-ym-dim">
                      ({count} fakta)
                    </span>
                  </div>
                  <p className="text-xs text-ym-secondary mt-0.5 leading-relaxed">
                    {pack.description}
                  </p>
                </div>
                <span
                  className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${
                    active
                      ? 'bg-ym-violet-solid border-ym-violet-solid text-ym-on-violet'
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

      {/* Custom Fact Builder */}
      <div className="space-y-3 pt-4 border-t border-ym-border/35">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold text-ym-ink">Fakta Kustom Ruang Ini</p>
          <span className="text-xs font-mono-tabular font-semibold text-ym-dim">
            {customFacts.length}/30
          </span>
        </div>

        {isHost && (
          <form onSubmit={handleAddCustom} className="space-y-2.5">
            <textarea
              rows={2}
              maxLength={420}
              value={factText}
              onChange={(e) => setFactText(e.target.value)}
              placeholder="Contoh: Di Swiss dilarang pelihara satu marmut karena (marmut bisa kesepian jika sendirian)."
              className="w-full p-3 rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/50 text-xs text-ym-ink placeholder:text-ym-dim focus:outline-none focus:border-ym-ink resize-none"
            />
            <p className="text-[11px] text-ym-dim">
              Letakkan bagian yang akan jadi ruang kreativitas Tim Bluffer di dalam tanda kurung{' '}
              <span className="text-ym-violet font-bold">(seperti ini)</span>.
            </p>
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
                disabled={busy || !factText.trim()}
                className="min-h-[42px] px-4 rounded-xl bg-ym-violet-solid hover:opacity-90 text-ym-on-violet font-semibold text-xs inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-opacity cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah</span>
              </button>
            </div>
          </form>
        )}

        {customFacts.length > 0 ? (
          <div className="divide-y divide-ym-border/30 rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/45 max-h-48 overflow-y-auto">
            {customFacts.map((item) => (
              <div
                key={item.id}
                className="px-3.5 py-2.5 flex items-start justify-between gap-2 text-xs"
              >
                <div className="min-w-0 leading-relaxed">
                  <p className="text-ym-ink font-medium">
                    {item.prefix}
                    <span className="text-ym-violet font-bold">({item.twist})</span>
                    {item.suffix}
                  </p>
                  <p className="text-[11px] text-ym-dim mt-0.5">{item.category}</p>
                </div>
                {isHost && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleRemoveCustom(item.id)}
                    aria-label="Hapus fakta kustom"
                    className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-ym-dim hover:text-ym-rose hover:bg-ym-rose/10 shrink-0 transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-ym-dim">
            Belum ada fakta kustom. Host dapat menambahkan fakta nyeleneh buatan sendiri.
          </p>
        )}
      </div>
    </section>
  );
}
