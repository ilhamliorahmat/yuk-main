'use client';

import { useState } from 'react';
import {
  BookOpen,
  Bot,
  CheckSquare,
  Flame,
  Layers,
  Plus,
  Sparkles,
  Square,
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
      <div className="rounded-2xl bg-[#131A24] border border-slate-800 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-sm font-bold text-white flex items-center gap-2">
            <Layers className="w-4 h-4 text-amber-400" />
            Pilih Mode Dek Permainan
          </h4>
          <span className="text-xs text-slate-400">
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
                className={`min-h-[76px] text-left rounded-xl p-3.5 border transition-colors ${
                  active
                    ? 'bg-amber-500/15 border-amber-400/70 text-white'
                    : 'bg-[#0B1018] border-slate-800 text-slate-400'
                } ${isHost ? 'hover:border-slate-600' : 'cursor-default'}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-white flex items-center gap-1.5">
                    {modeId === 'cepat' ? (
                      <Zap className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                    ) : modeId === 'gila' ? (
                      <Flame className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                    ) : (
                      <Layers className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    )}
                    {meta.label}
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] text-slate-400 leading-snug">
                  {meta.tagline}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Upvote + Ghost Rules */}
      <div className="rounded-2xl bg-[#131A24] border border-slate-800 p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              Golden Upvote (+3 Poin · 1x Per Sesi)
            </h4>
            <p className="text-xs text-slate-400">
              Setiap pemain mendapat 1 kali Golden Upvote bernilai +3 poin sepanjang satu sesi permainan sebelum kembali ke lobi.
            </p>
          </div>
          {isHost ? (
            <button
              type="button"
              onClick={() => void persist({ nextGolden: !settings.allowGoldenUpvote })}
              disabled={saving}
              className={`min-h-[44px] px-4 rounded-xl border text-xs font-bold transition-colors shrink-0 ${
                settings.allowGoldenUpvote
                  ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                  : 'bg-[#0B1018] border-slate-700 text-slate-400'
              }`}
            >
              {settings.allowGoldenUpvote ? 'Aktif' : 'Nonaktif'}
            </button>
          ) : (
            <span className="text-xs font-bold text-amber-300 shrink-0">
              {settings.allowGoldenUpvote ? 'Aktif' : 'Nonaktif'}
            </span>
          )}
        </div>

        <div className="border-t border-slate-800 pt-3 flex items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <Bot className="w-4 h-4 text-sky-400" />
              Kartu Acak Sistem di Meja (3+ Pemain)
            </h4>
            <p className="text-xs text-slate-400">
              Di ruang 2 pemain otomatis aktif. Aktifkan ini agar 3+ pemain tetap kedatangan 1 kartu anonim dari sistem sebagai pengacau.
            </p>
          </div>
          {isHost ? (
            <button
              type="button"
              onClick={() => void persist({ nextGhost: !settings.allowSystemGhost })}
              disabled={saving}
              className={`min-h-[44px] px-4 rounded-xl border text-xs font-bold transition-colors shrink-0 ${
                settings.allowSystemGhost
                  ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                  : 'bg-[#0B1018] border-slate-700 text-slate-400'
              }`}
            >
              {settings.allowSystemGhost ? 'Selalu Aktif' : 'Otomatis 2 Pemain'}
            </button>
          ) : (
            <span className="text-xs font-bold text-sky-300 shrink-0">
              {settings.allowSystemGhost ? 'Selalu Aktif' : 'Otomatis 2 Pemain'}
            </span>
          )}
        </div>
      </div>

      {/* Scenario Pack Selection (210 Built-in Cards) */}
      <div className="rounded-2xl bg-[#131A24] border border-slate-800 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-sm font-bold text-white flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-sky-400" />
            Paket Skenario (60 Soal + 150 Kata Sistem)
          </h4>
          <span className="text-xs text-slate-400 tabular-nums">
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
                className={`min-h-[52px] text-left rounded-xl p-3 border transition-colors ${
                  active
                    ? 'bg-sky-500/15 border-sky-400/60 text-white'
                    : 'bg-[#0B1018] border-slate-800 text-slate-400'
                } ${isHost ? 'hover:border-slate-600' : 'cursor-default'}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold">{pack.label}</span>
                  {active ? (
                    <CheckSquare className="w-4 h-4 text-sky-400 shrink-0" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-600 shrink-0" />
                  )}
                </div>
                <p className="mt-1 text-[11px] text-slate-400 leading-snug">
                  {pack.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Host Custom Prompts & Word Cards */}
      {(isHost || customPrompts.length > 0 || customCards.length > 0) && (
        <div className="rounded-2xl bg-[#131A24] border border-slate-800 p-4 space-y-4">
          {/* Custom Prompt Builder */}
          <div className="space-y-2.5">
            <h4 className="text-sm font-bold text-white">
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
                  className="flex-1 min-h-[44px] rounded-xl bg-[#0B1018] border border-slate-700 px-3 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                />
                <button
                  type="submit"
                  disabled={saving || customPrompts.length >= 30}
                  className="min-h-[44px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-bold text-xs inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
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
                    className="flex items-center justify-between gap-2 rounded-xl bg-[#0B1018] border border-slate-800 px-3 py-2 text-xs"
                  >
                    <span className="text-slate-200 truncate">{p.prompt}</span>
                    {isHost && (
                      <button
                        type="button"
                        onClick={() => handleDeleteCustomPrompt(p.id)}
                        className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/15 shrink-0"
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
          <div className="border-t border-slate-800 pt-3 space-y-2.5">
            <h4 className="text-sm font-bold text-white">
              Kartu Kata Kustom Tongkrongan ({customCards.length}/30)
            </h4>
            {isHost && (
              <form onSubmit={handleAddCustomWord} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={newWordText}
                  onChange={(e) => setNewWordText(e.target.value)}
                  maxLength={60}
                  placeholder="Frasa kata kustom (2–60 karakter, mis. Sandal jepit si Ujang)"
                  className="flex-1 min-h-[44px] rounded-xl bg-[#0B1018] border border-slate-700 px-3 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                />
                <button
                  type="submit"
                  disabled={saving || customCards.length >= 30}
                  className="min-h-[44px] px-4 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 font-bold text-xs inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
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
                    className="flex items-center justify-between gap-2 rounded-xl bg-[#0B1018] border border-slate-800 px-3 py-2 text-xs"
                  >
                    <span className="text-slate-200 truncate">{c.text}</span>
                    {isHost && (
                      <button
                        type="button"
                        onClick={() => handleDeleteCustomWord(c.id)}
                        className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/15 shrink-0"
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
        <p className="text-xs font-semibold text-rose-400 px-1">{error}</p>
      )}
    </div>
  );
}
