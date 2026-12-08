'use client';

import React, { useState } from 'react';
import { Anchor, Compass, Map as MapIcon, ShieldCheck, Trophy } from 'lucide-react';
import {
  DEFAULT_SERIKAT_SETTINGS,
  sanitizeSerikatDagangSettings,
} from '@/lib/games/serikat-dagang/engine';
import type {
  SerikatBoardSize,
  SerikatDagangSettings,
  SerikatSetupMode,
} from '@/lib/games/types';
import { updateSerikatDagangSettings } from '@/lib/platform/room-service';

interface SerikatDagangLobbySettingsProps {
  roomId: string;
  isHost: boolean;
  playerCount: number;
  settings?: SerikatDagangSettings | null;
}

export function SerikatDagangLobbySettings({
  roomId,
  isHost,
  playerCount,
  settings,
}: SerikatDagangLobbySettingsProps) {
  const current = sanitizeSerikatDagangSettings(settings ?? DEFAULT_SERIKAT_SETTINGS);
  const [saving, setSaving] = useState(false);

  const resolvedAutoLabel =
    playerCount >= 5 ? 'Otomatis: Nusantara Raya (29 Heks)' : 'Otomatis: Standar (19 Heks)';

  const applyPatch = async (patch: Partial<SerikatDagangSettings>) => {
    if (!isHost || saving) return;
    setSaving(true);
    try {
      await updateSerikatDagangSettings({
        roomId,
        settings: { ...current, ...patch },
      });
    } finally {
      setSaving(false);
    }
  };

  const boardOptions: Array<{ id: SerikatBoardSize; label: string; sub: string }> = [
    { id: 'auto', label: 'Otomatis', sub: resolvedAutoLabel },
    { id: 'standar', label: 'Kepulauan Standar', sub: '19 Heks (2 sampai 4 pemain)' },
    { id: 'raya', label: 'Nusantara Raya', sub: '29 Heks (hingga 6 pemain)' },
  ];

  const setupOptions: Array<{ id: SerikatSetupMode; label: string; sub: string }> = [
    {
      id: 'draft',
      label: 'Penempatan Ular',
      sub: 'Pilih 2 Pos Kampung dan 2 Jalur Perahu secara bergiliran',
    },
    {
      id: 'cepat',
      label: 'Penempatan Cepat',
      sub: 'Sistem menempatkan posisi awal seimbang, langsung lempar dadu',
    },
  ];

  return (
    <div className="rounded-2xl bg-ym-surface/80 border border-ym-border/50 p-5 space-y-5">
      <div className="flex items-center justify-between border-b border-ym-border/40 pb-3">
        <div className="flex items-center gap-2.5">
          <Compass className="w-5 h-5 text-ym-accent" />
          <div>
            <h2 className="text-base font-bold text-ym-ink">Aturan Meja Serikat Dagang</h2>
            <p className="text-xs text-ym-dim mt-0.5">
              {isHost
                ? 'Atur ukuran kepulauan, target Poin Kejayaan, dan mode susunan awal.'
                : 'Hanya Host yang dapat mengubah aturan sebelum pelayaran dimulai.'}
            </p>
          </div>
        </div>
      </div>

      {/* 1. Board Size */}
      <div className="space-y-2.5">
        <label className="flex items-center gap-2 text-xs font-semibold text-ym-ink">
          <MapIcon className="w-4 h-4 text-ym-emerald" />
          <span>Ukuran Peta Kepulauan</span>
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {boardOptions.map((opt) => {
            const active = current.boardSize === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                disabled={!isHost || saving}
                onClick={() => void applyPatch({ boardSize: opt.id })}
                className={`min-h-[44px] p-3 rounded-xl border text-left transition-colors cursor-pointer disabled:cursor-not-allowed ${
                  active
                    ? 'bg-ym-cta border-ym-cta text-ym-cta-ink'
                    : 'bg-ym-bg dark:bg-ym-elevated border-ym-border/45 text-ym-secondary hover:border-ym-ink'
                } disabled:opacity-75`}
              >
                <div className="text-sm font-bold">{opt.label}</div>
                <div className={`text-[11px] mt-0.5 ${active ? 'opacity-85' : 'text-ym-dim'}`}>
                  {opt.sub}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Target VP */}
      <div className="space-y-2.5">
        <label className="flex items-center gap-2 text-xs font-semibold text-ym-ink">
          <Trophy className="w-4 h-4 text-ym-accent" />
          <span>Target Poin Kejayaan (VP)</span>
        </label>
        <div className="grid grid-cols-3 gap-2">
          {([8, 10, 12] as const).map((vp) => {
            const active = current.targetVp === vp;
            return (
              <button
                key={vp}
                type="button"
                disabled={!isHost || saving}
                onClick={() => void applyPatch({ targetVp: vp })}
                className={`min-h-[44px] px-3 py-2.5 rounded-xl border text-center transition-colors cursor-pointer disabled:cursor-not-allowed ${
                  active
                    ? 'bg-ym-emerald-solid border-ym-emerald-solid text-ym-on-emerald'
                    : 'bg-ym-bg dark:bg-ym-elevated border-ym-border/45 text-ym-secondary hover:border-ym-ink'
                } disabled:opacity-75`}
              >
                <div className="font-mono-tabular text-base font-black">{vp} VP</div>
                <div className={`text-[10px] ${active ? 'opacity-90' : 'text-ym-dim'}`}>
                  {vp === 8 ? 'Cepat' : vp === 10 ? 'Klasik' : 'Ekspansi'}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Setup Mode */}
      <div className="space-y-2.5">
        <label className="flex items-center gap-2 text-xs font-semibold text-ym-ink">
          <Anchor className="w-4 h-4 text-ym-cyan" />
          <span>Mode Penempatan Awal</span>
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {setupOptions.map((opt) => {
            const active = current.setupMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                disabled={!isHost || saving}
                onClick={() => void applyPatch({ setupMode: opt.id })}
                className={`min-h-[44px] p-3 rounded-xl border text-left transition-colors cursor-pointer disabled:cursor-not-allowed ${
                  active
                    ? 'bg-ym-cyan-solid border-ym-cyan-solid text-ym-on-cyan'
                    : 'bg-ym-bg dark:bg-ym-elevated border-ym-border/45 text-ym-secondary hover:border-ym-ink'
                } disabled:opacity-75`}
              >
                <div className="text-sm font-bold">{opt.label}</div>
                <div className={`text-[11px] mt-0.5 ${active ? 'opacity-90' : 'text-ym-dim'}`}>
                  {opt.sub}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Friendly Pirate */}
      <div className="rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/45 p-3.5 flex items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-sm font-bold text-ym-ink">
            <ShieldCheck className="w-4 h-4 text-ym-emerald" />
            <span>Masa Damai Awal (Bajak Laut Ramah)</span>
          </div>
          <p className="text-xs text-ym-dim leading-relaxed">
            Selama 2 putaran meja pertama, lemparan 7 tidak memicu pemblokiran pulau dan tidak menyita pemain dengan maksimal 2 VP terlihat.
          </p>
        </div>
        <button
          type="button"
          disabled={!isHost || saving}
          onClick={() => void applyPatch({ friendlyPirate: !current.friendlyPirate })}
          className={`shrink-0 min-h-[44px] px-4 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer disabled:cursor-not-allowed ${
            current.friendlyPirate
              ? 'bg-ym-emerald-solid text-ym-on-emerald'
              : 'bg-ym-surface text-ym-secondary border border-ym-border/50'
          } disabled:opacity-75`}
        >
          {current.friendlyPirate ? 'Aktif' : 'Nonaktif'}
        </button>
      </div>
    </div>
  );
}
