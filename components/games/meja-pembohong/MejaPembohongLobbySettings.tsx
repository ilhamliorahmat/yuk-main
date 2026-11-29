'use client';

import React, { useState } from 'react';
import { Flame, Palette, ShieldAlert, Zap } from 'lucide-react';
import type { MejaCardDeckId, MejaPembohongMode, RoomDoc } from '@/lib/games/types';
import { getMejaDeckMeta, MEJA_DECK_LIST, sanitizeMejaDeckId } from '@/lib/games/meja-pembohong/decks';
import { defaultMejaPembohongSettings } from '@/lib/games/meja-pembohong/engine';
import { updateMejaPembohongSettings } from '@/lib/platform/room-service';
import { MejaCardGraphic } from './MejaCardGraphic';

interface MejaPembohongLobbySettingsProps {
  room: RoomDoc;
  isHost: boolean;
}

export function MejaPembohongLobbySettings({
  room,
  isHost,
}: MejaPembohongLobbySettingsProps) {
  const settings = room.mejaPembohongSettings ?? defaultMejaPembohongSettings();
  const activeDeckId = sanitizeMejaDeckId(settings.deckId);
  const activeDeck = getMejaDeckMeta(activeDeckId);
  const [saving, setSaving] = useState(false);

  const handleModeChange = async (mode: MejaPembohongMode) => {
    if (!isHost || saving || settings.mode === mode) return;
    setSaving(true);
    try {
      await updateMejaPembohongSettings({
        roomId: room.id,
        settings: { ...settings, mode, deckId: activeDeckId },
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeckChange = async (deckId: MejaCardDeckId) => {
    if (!isHost || saving || activeDeckId === deckId) return;
    setSaving(true);
    try {
      await updateMejaPembohongSettings({
        roomId: room.id,
        settings: { ...settings, deckId },
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-2xl bg-[#131A24] border border-slate-800 p-5 space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Flame className="w-4 h-4 text-rose-400" />
            Aturan Meja Pembohong
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            {isHost
              ? 'Pilih mode taruhan dan tema dek kartu berilustrasi sebelum memulai.'
              : 'Menunggu Host memilih mode dan dek kartu.'}
          </p>
        </div>
      </div>

      {/* Game Mode Selector */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          disabled={!isHost || saving}
          onClick={() => void handleModeChange('silinder')}
          className={`text-left rounded-xl p-4 border transition-all min-h-[88px] ${
            settings.mode === 'silinder'
              ? 'bg-rose-500/15 border-rose-400/70 ring-1 ring-rose-400/30'
              : 'bg-[#0B1018] border-slate-800 hover:border-slate-700'
          } disabled:opacity-75`}
        >
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <ShieldAlert className="w-4 h-4 text-rose-400" />
            <span>Silinder 1/6 (Klasik)</span>
          </div>
          <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
            Yang gagal gertak atau salah tuduh menarik pelatuk silinder 1/6. Bertahan hingga pemain terakhir (+4 poin juara)!
          </p>
        </button>

        <button
          type="button"
          disabled={!isHost || saving}
          onClick={() => void handleModeChange('cepat')}
          className={`text-left rounded-xl p-4 border transition-all min-h-[88px] ${
            settings.mode === 'cepat'
              ? 'bg-amber-500/15 border-amber-400/70 ring-1 ring-amber-400/30'
              : 'bg-[#0B1018] border-slate-800 hover:border-slate-700'
          } disabled:opacity-75`}
        >
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <Zap className="w-4 h-4 text-amber-400" />
            <span>Skor Cepat (5 Tangan)</span>
          </div>
          <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
            Tanpa eliminasi! Setiap duel BOHONG berhadiah +2 poin langsung selama 5 tangan. Poin tertinggi menang!
          </p>
        </button>
      </div>

      {/* 5-Deck Illustrated Theme Picker */}
      <div className="space-y-3 pt-1 border-t border-slate-800/80">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
            <Palette className="w-3.5 h-3.5" />
            Dek Kartu Berilustrasi (5 Pilihan)
          </h4>
          <span className="text-[11px] text-slate-400">
            Aktif: <strong className="text-white">{activeDeck.title}</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {MEJA_DECK_LIST.map((deck) => {
            const isSelected = deck.id === activeDeckId;
            return (
              <button
                key={deck.id}
                type="button"
                disabled={!isHost || saving}
                onClick={() => void handleDeckChange(deck.id)}
                className={`text-left rounded-xl p-3 border transition-all flex items-center gap-3 ${
                  isSelected
                    ? 'bg-emerald-500/15 border-emerald-400/75 ring-1 ring-emerald-400/30'
                    : 'bg-[#0B1018] border-slate-800 hover:border-slate-700'
                } disabled:opacity-75`}
              >
                <div className="flex -space-x-7 shrink-0 py-0.5 pointer-events-none">
                  <div className="-rotate-6">
                    <MejaCardGraphic deckId={deck.id} rank="raja" compact />
                  </div>
                  <div className="rotate-6 translate-y-0.5">
                    <MejaCardGraphic deckId={deck.id} rank="joker" compact />
                  </div>
                </div>
                <div className="min-w-0 space-y-1">
                  <p className="text-xs font-extrabold text-white leading-tight">
                    {deck.title}
                  </p>
                  <p className="text-[11px] text-slate-400 leading-snug line-clamp-2">
                    {deck.cards.raja.label} · {deck.cards.ratu.label} · {deck.cards.as.label} ·{' '}
                    <span className="text-amber-300 font-semibold">{deck.cards.joker.label}</span>
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Deck Full Card Preview Strip */}
      <div className="rounded-xl bg-[#0B1018] border border-slate-800/90 p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <p className="font-semibold text-white">Pratinjau 4 Kartu Dek Terpilih:</p>
          <p className="text-slate-400">
            5 kartu/tangan · Kartu <strong className="text-amber-300">Wild ({activeDeck.cards.joker.label})</strong> selalu cocok di meja mana pun
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3">
          <MejaCardGraphic deckId={activeDeck.id} rank="raja" compact />
          <MejaCardGraphic deckId={activeDeck.id} rank="ratu" compact />
          <MejaCardGraphic deckId={activeDeck.id} rank="as" compact />
          <MejaCardGraphic deckId={activeDeck.id} rank="joker" compact />
          <MejaCardGraphic faceDown compact />
        </div>
      </div>
    </div>
  );
}
