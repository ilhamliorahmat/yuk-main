'use client';

import { useState } from 'react';
import {
  BookOpen,
  Bot,
  CheckSquare,
  Flame,
  Layers,
  Plus,
  Square,
  Star,
  Trash2,
  Zap,
} from 'lucide-react';
import {
  BERCANDA_PACKS,
  BERCANDA_PLAY_MODES,
  defaultCumaBercandaSettings,
  sanitizeCumaBercandaSettings,
  sanitizeCustomBercandaCard,
  sanitizeCustomBercandaPrompt,
} from '@/lib/games/cuma-bercanda/packs';
import type {
  CumaBercandaPlayMode,
  CustomBercandaCard,
  CustomBercandaPrompt,
  RoomDoc,
} from '@/lib/games/types';
import { updateCumaBercandaSettings } from '@/lib/platform/room-service';

interface CumaBercandaLobbySettingsProps {
  room: RoomDoc;
  isHost: boolean;
}

const MODE_ORDER: CumaBercandaPlayMode[] = ['standar', 'cepat', 'gila'];

export function CumaBercandaLobbySettings({
  room,
  isHost,
}: CumaBercandaLobbySettingsProps) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [newPromptText, setNewPromptText] = useState('');
  const [newWordText, setNewWordText] = useState('');

  const enabledPacks =
    room.enabledPacks && room.enabledPacks.length > 0
      ? room.enabledPacks
      : ['tongkrongan', 'kantor_kampus'];
  const customPrompts = room.customBercandaPrompts ?? [];
  const customCards = room.customBercandaCards ?? [];
  const settings = sanitizeCumaBercandaSettings(
    room.cumaBercandaSettings ?? defaultCumaBercandaSettings(),
  );

  const persist = async (params: {
    nextPacks?: string[];
    nextPrompts?: CustomBercandaPrompt[];
    nextCards?: CustomBercandaCard[];
    nextMode?: CumaBercandaPlayMode;
    nextGolden?: boolean;
    nextGhost?: boolean;
  }) => {
    setSaving(true);
    setError(null);
    try {
      await updateCumaBercandaSettings({
        roomId: room.id,
        enabledPacks: params.nextPacks ?? enabledPacks,
        customPrompts: params.nextPrompts ?? customPrompts,
        customCards: params.nextCards ?? customCards,
        settings: {
          playMode: params.nextMode ?? settings.playMode,
          allowGoldenUpvote: params.nextGolden ?? settings.allowGoldenUpvote,
          allowSystemGhost: params.nextGhost ?? settings.allowSystemGhost,
        },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.');
    } finally {
      setSaving(false);
    }
  };

  const togglePack = (packId: string) => {
    if (!isHost || saving) return;
    const exists = enabledPacks.includes(packId);
    const next = exists
      ? enabledPacks.filter((p) => p !== packId)
      : [...enabledPacks, packId];
    if (next.length === 0) return;
    void persist({ nextPacks: next });
  };

  const handleAddCustomPrompt = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isHost || saving) return;
    const created = sanitizeCustomBercandaPrompt(
      { prompt: newPromptText },
      customPrompts.length + 1,
    );
    if (!created) {
      setError('Kalimat soal kustom minimal 8 karakter (gunakan _____ untuk titik kosong).');
      return;
    }
    setNewPromptText('');
    void persist({ nextPrompts: [created, ...customPrompts].slice(0, 30) });
  };

  const handleDeleteCustomPrompt = (id: string) => {
    if (!isHost || saving) return;
    void persist({ nextPrompts: customPrompts.filter((p) => p.id !== id) });
  };

  const handleAddCustomWord = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isHost || saving) return;
    const created = sanitizeCustomBercandaCard(
      { text: newWordText },
      customCards.length + 1,
    );
    if (!created) {
      setError('Kartu kata kustom minimal 2 karakter dan maksimal 60 karakter.');
      return;
    }
    setNewWordText('');
    void persist({ nextCards: [created, ...customCards].slice(0, 30) });
  };

  const handleDeleteCustomWord = (id: string) => {
    if (!isHost || saving) return;
    void persist({ nextCards: customCards.filter((c) => c.id !== id) });
  };

  return (
    <div className="space-y-4">
      {/* Playmode Selector (3 Modes) */}
      <div className="rounded-2xl bg-[#D1CCDC] border border-[#886F68]/45 p-4 space-y-3 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <h4 className="font-display text-sm font-bold text-[#3D2C2E] flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#6E514A]" />
            Pilih Mode Dek Permainan
          </h4>
          <span className="text-xs font-medium text-[#564B4D]">
            {BERCANDA_PLAY_MODES[settings.playMode].totalHandSize} Kartu / Pemain
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          {MODE_ORDER.map((modeId) => {
            const meta = BERCANDA_PLAY_MODES[modeId];
            const active = settings.playMode === modeId;
            return (
              <button
                key={modeId}
                type="button"
                disabled={!isHost || saving}
                onClick={() => void persist({ nextMode: modeId })}
                className={`min-h-[76px] text-left rounded-xl p-3.5 border transition-colors cursor-pointer disabled:cursor-not-allowed ${
                  active
                    ? 'bg-[#F5EDF0] border-[#6E514A] text-[#3D2C2E] ring-1 ring-[#6E514A]/20'
                    : 'bg-[#F5EDF0]/65 border-[#886F68]/40 text-[#424C55] hover:border-[#886F68]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#3D2C2E] flex items-center gap-1.5">
                    {modeId === 'cepat' ? (
                      <Zap className="w-3.5 h-3.5 text-[#2C5968] shrink-0" />
                    ) : modeId === 'gila' ? (
                      <Flame className="w-3.5 h-3.5 text-[#9F1239] shrink-0" />
                    ) : (
                      <Layers className="w-3.5 h-3.5 text-[#6E514A] shrink-0" />
                    )}
                    {meta.label}
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] text-[#424C55] leading-snug">
                  {meta.tagline}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Upvote + Ghost Rules */}
      <div className="rounded-2xl bg-[#D1CCDC] border border-[#886F68]/45 p-4 space-y-3 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h4 className="font-display text-sm font-bold text-[#3D2C2E] flex items-center gap-2">
              <Star className="w-4 h-4 text-[#6E514A]" />
              Golden Upvote (+3 Poin · 1x Per Sesi)
            </h4>
            <p className="text-xs text-[#424C55]">
              Setiap pemain mendapat 1 kali Golden Upvote bernilai +3 poin sepanjang satu sesi permainan sebelum kembali ke lobi.
            </p>
          </div>
          {isHost ? (
            <button
              type="button"
              onClick={() => void persist({ nextGolden: !settings.allowGoldenUpvote })}
              disabled={saving}
              className={`min-h-[44px] px-4 rounded-xl border text-xs font-bold transition-colors shrink-0 cursor-pointer disabled:cursor-not-allowed ${
                settings.allowGoldenUpvote
                  ? 'bg-[#6E514A] border-[#3D2C2E] text-[#F5EDF0]'
                  : 'bg-[#F5EDF0] border-[#886F68]/50 text-[#564B4D]'
              }`}
            >
              {settings.allowGoldenUpvote ? 'Aktif' : 'Nonaktif'}
            </button>
          ) : (
            <span className="text-xs font-bold text-[#6E514A] shrink-0">
              {settings.allowGoldenUpvote ? 'Aktif' : 'Nonaktif'}
            </span>
          )}
        </div>

        <div className="border-t border-[#886F68]/35 pt-3 flex items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h4 className="font-display text-sm font-bold text-[#3D2C2E] flex items-center gap-2">
              <Bot className="w-4 h-4 text-[#2C5968]" />
              Kartu Acak Sistem di Meja (3+ Pemain)
            </h4>
            <p className="text-xs text-[#424C55]">
              Di ruang 2 pemain otomatis aktif. Aktifkan ini agar 3+ pemain tetap kedatangan 1 kartu anonim dari sistem sebagai pengacau.
            </p>
          </div>
          {isHost ? (
            <button
              type="button"
              onClick={() => void persist({ nextGhost: !settings.allowSystemGhost })}
              disabled={saving}
              className={`min-h-[44px] px-4 rounded-xl border text-xs font-bold transition-colors shrink-0 cursor-pointer disabled:cursor-not-allowed ${
                settings.allowSystemGhost
                  ? 'bg-[#2C5968] border-[#3D2C2E] text-[#F5EDF0]'
                  : 'bg-[#F5EDF0] border-[#886F68]/50 text-[#564B4D]'
              }`}
            >
              {settings.allowSystemGhost ? 'Selalu Aktif' : 'Otomatis 2 Pemain'}
            </button>
          ) : (
            <span className="text-xs font-bold text-[#2C5968] shrink-0">
              {settings.allowSystemGhost ? 'Selalu Aktif' : 'Otomatis 2 Pemain'}
            </span>
          )}
        </div>
      </div>

      {/* Scenario Pack Selection */}
      <div className="rounded-2xl bg-[#D1CCDC] border border-[#886F68]/45 p-4 space-y-3 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <h4 className="font-display text-sm font-bold text-[#3D2C2E] flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#2C5968]" />
            Paket Skenario (60 Soal + 150 Kata Sistem)
          </h4>
          <span className="text-xs font-mono-tabular font-semibold text-[#564B4D]">
            {enabledPacks.length} / {BERCANDA_PACKS.length} paket
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {BERCANDA_PACKS.map((pack) => {
            const active = enabledPacks.includes(pack.id);
            return (
              <button
                key={pack.id}
                type="button"
                disabled={!isHost || saving}
                onClick={() => togglePack(pack.id)}
                className={`min-h-[52px] text-left rounded-xl p-3 border transition-colors cursor-pointer disabled:cursor-not-allowed ${
                  active
                    ? 'bg-[#F5EDF0] border-[#2C5968] text-[#3D2C2E] ring-1 ring-[#2C5968]/20'
                    : 'bg-[#F5EDF0]/65 border-[#886F68]/40 text-[#424C55] hover:border-[#886F68]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#3D2C2E]">{pack.label}</span>
                  {active ? (
                    <CheckSquare className="w-4 h-4 text-[#2C5968] shrink-0" />
                  ) : (
                    <Square className="w-4 h-4 text-[#886F68] shrink-0" />
                  )}
                </div>
                <p className="mt-1 text-[11px] text-[#424C55] leading-snug">
                  {pack.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Host Custom Prompts & Word Cards */}
      {(isHost || customPrompts.length > 0 || customCards.length > 0) && (
        <div className="rounded-2xl bg-[#D1CCDC] border border-[#886F68]/45 p-4 space-y-4 shadow-sm">
          {/* Custom Prompt Builder */}
          <div className="space-y-2.5">
            <h4 className="font-display text-sm font-bold text-[#3D2C2E]">
              Kartu Soal Kustom Host ({customPrompts.length}/30)
            </h4>
            {isHost && (
              <form onSubmit={handleAddCustomPrompt} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={newPromptText}
                  onChange={(e) => setNewPromptText(e.target.value)}
                  maxLength={140}
                  placeholder="Contoh: Alasan aku terlambat kerja hari ini adalah _____."
                  className="flex-1 min-h-[44px] rounded-xl bg-[#F5EDF0] border border-[#886F68]/50 px-3 text-xs text-[#3D2C2E] placeholder:text-[#564B4D] focus:outline-none focus:border-[#3D2C2E]"
                />
                <button
                  type="submit"
                  disabled={saving || customPrompts.length >= 30}
                  className="min-h-[44px] px-4 rounded-xl bg-[#6E514A] hover:bg-[#3D2C2E] disabled:opacity-50 text-[#F5EDF0] font-bold text-xs inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  <Plus className="w-4 h-4" /> Tambah Soal
                </button>
              </form>
            )}
            {customPrompts.length > 0 && (
              <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                {customPrompts.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-2 rounded-xl bg-[#F5EDF0] border border-[#886F68]/45 px-3 py-2 text-xs"
                  >
                    <span className="text-[#3D2C2E] font-medium truncate">{p.prompt}</span>
                    {isHost && (
                      <button
                        type="button"
                        onClick={() => handleDeleteCustomPrompt(p.id)}
                        className="p-1.5 rounded-lg text-[#9F1239] hover:bg-[#9F1239]/10 shrink-0 cursor-pointer"
                        title="Hapus soal"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Custom Word Card Builder */}
          <div className="border-t border-[#886F68]/35 pt-3 space-y-2.5">
            <h4 className="font-display text-sm font-bold text-[#3D2C2E]">
              Kartu Kata Kustom Tongkrongan ({customCards.length}/30)
            </h4>
            {isHost && (
              <form onSubmit={handleAddCustomWord} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={newWordText}
                  onChange={(e) => setNewWordText(e.target.value)}
                  maxLength={60}
                  placeholder="Frasa kata kustom (2-60 karakter, mis. Sandal jepit si Ujang)"
                  className="flex-1 min-h-[44px] rounded-xl bg-[#F5EDF0] border border-[#886F68]/50 px-3 text-xs text-[#3D2C2E] placeholder:text-[#564B4D] focus:outline-none focus:border-[#3D2C2E]"
                />
                <button
                  type="submit"
                  disabled={saving || customCards.length >= 30}
                  className="min-h-[44px] px-4 rounded-xl bg-[#2C5968] hover:bg-[#3D2C2E] disabled:opacity-50 text-[#F5EDF0] font-bold text-xs inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  <Plus className="w-4 h-4" /> Tambah Kata
                </button>
              </form>
            )}
            {customCards.length > 0 && (
              <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                {customCards.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between gap-2 rounded-xl bg-[#F5EDF0] border border-[#886F68]/45 px-3 py-2 text-xs"
                  >
                    <span className="text-[#3D2C2E] font-medium truncate">{c.text}</span>
                    {isHost && (
                      <button
                        type="button"
                        onClick={() => handleDeleteCustomWord(c.id)}
                        className="p-1.5 rounded-lg text-[#9F1239] hover:bg-[#9F1239]/10 shrink-0 cursor-pointer"
                        title="Hapus kartu kata"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {error && (
        <p className="text-xs font-semibold text-[#9F1239] px-1">{error}</p>
      )}
    </div>
  );
}
