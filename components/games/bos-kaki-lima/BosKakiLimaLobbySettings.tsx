'use client';

import React, { useState } from 'react';
import { Check, Dices, Gavel, Percent, Shuffle, SlidersHorizontal, Trophy, UserCheck } from 'lucide-react';
import { formatRupiahShort } from '@/lib/games/bos-kaki-lima/board';
import {
  BOS_DEFAULT_SETTINGS,
  sanitizeBosKakiLimaSettings,
} from '@/lib/games/bos-kaki-lima/engine';
import { BOS_PAWN_ORDER, BOS_PAWNS } from '@/lib/games/bos-kaki-lima/pawns';
import type {
  BosDiceVariant,
  BosKakiLimaSettings,
  BosPawnId,
  BosWinCondition,
} from '@/lib/games/types';
import { selectBosKakiLimaPawn, updateBosKakiLimaSettings } from '@/lib/platform/room-service';
import { BosHeroPawn } from './BosHeroPawn';

interface BosKakiLimaLobbySettingsProps {
  roomId: string;
  isHost: boolean;
  myUid: string;
  myName: string;
  myAvatarColor?: string;
  settings?: BosKakiLimaSettings | null;
}

export function BosKakiLimaLobbySettings({
  roomId,
  isHost,
  myUid,
  myName,
  myAvatarColor = '#F59E0B',
  settings,
}: BosKakiLimaLobbySettingsProps) {
  const current = sanitizeBosKakiLimaSettings(settings ?? BOS_DEFAULT_SETTINGS);
  const mySelectedPawn = current.pawnSelectionByUid?.[myUid] ?? 'acak';
  const [saving, setSaving] = useState(false);

  const applyPatch = async (patch: Partial<BosKakiLimaSettings>) => {
    if (!isHost || saving) return;
    setSaving(true);
    try {
      const { pawnSelectionByUid: _ignoredPawns, ...restCurrent } = current;
      void _ignoredPawns;
      await updateBosKakiLimaSettings({
        roomId,
        settings: { ...restCurrent, ...patch },
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSelectPawn = async (pawnId: BosPawnId | 'acak') => {
    if (saving) return;
    setSaving(true);
    try {
      await selectBosKakiLimaPawn({
        roomId,
        actorUid: myUid,
        pawnId,
      });
    } finally {
      setSaving(false);
    }
  };

  const diceVariants: Array<{ id: BosDiceVariant; label: string; sub: string }> = [
    { id: 'pasa_1346', label: 'Batang Pasa', sub: 'Angka 1·3·4·6' },
    { id: 'batang_1234', label: 'Batang D4', sub: 'Angka 1·2·3·4' },
    { id: 'batang_d6', label: 'Prisma D6', sub: 'Angka 1–6' },
  ];

  const winOptions: Array<{ id: BosWinCondition; label: string }> = [
    { id: 'last_standing', label: 'Last Player Standing' },
    { id: 'year_cap', label: 'Batas Tahun' },
    { id: 'target_wealth', label: 'Target Kekayaan' },
  ];

  return (
    <div className="space-y-4">
      {/* 0. Player Character Pawn Picker (Available to every player + Numpang seats) */}
      <div className="rounded-2xl bg-ym-surface/75 border border-ym-border/50 p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ym-border/40 pb-3">
          <div className="flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-ym-emerald" />
            <div>
              <h2 className="text-sm sm:text-base font-bold text-ym-ink">
                Pilih Karakter Pion ({myName})
              </h2>
              <p className="text-[11px] text-ym-dim">
                Setiap pemain bebas memilih sosok pedagang kaki lima sebelum Tahun 1 dimulai.
              </p>
            </div>
          </div>
          <span className="text-xs font-bold text-ym-emerald">
            {mySelectedPawn === 'acak'
              ? 'Acak Otomatis'
              : BOS_PAWNS[mySelectedPawn]?.name ?? 'Acak'}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSelectPawn('acak')}
            className={`rounded-xl border p-2.5 flex flex-col items-center justify-center gap-1.5 text-center transition-colors min-h-[104px] cursor-pointer disabled:cursor-not-allowed ${
              mySelectedPawn === 'acak'
                ? 'bg-ym-emerald/15 border-ym-emerald text-ym-ink'
                : 'bg-ym-bg dark:bg-ym-elevated border-ym-border/45 text-ym-secondary hover:border-ym-ink'
            }`}
          >
            <div className="w-10 h-10 rounded-full bg-ym-surface border border-ym-border/50 flex items-center justify-center">
              <Shuffle className="w-4 h-4 text-ym-emerald" />
            </div>
            <span className="text-xs font-bold leading-tight">Acak</span>
            <span className="text-[10px] text-ym-dim leading-tight">Pilihan sistem</span>
          </button>

          {BOS_PAWN_ORDER.map((pawnId) => {
            const def = BOS_PAWNS[pawnId];
            const active = mySelectedPawn === pawnId;
            return (
              <button
                key={pawnId}
                type="button"
                disabled={saving}
                onClick={() => void handleSelectPawn(pawnId)}
                className={`relative rounded-xl border p-2 flex flex-col items-center justify-between gap-1 text-center transition-colors min-h-[104px] cursor-pointer disabled:cursor-not-allowed ${
                  active
                    ? 'bg-ym-accent/15 border-ym-ink text-ym-ink'
                    : 'bg-ym-bg dark:bg-ym-elevated border-ym-border/45 text-ym-secondary hover:border-ym-ink'
                }`}
              >
                {active && (
                  <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-ym-cta text-ym-cta-ink flex items-center justify-center">
                    <Check className="w-2.5 h-2.5" />
                  </span>
                )}
                <BosHeroPawn
                  pawnId={pawnId}
                  displayName={myName}
                  avatarColor={myAvatarColor}
                  size="sm"
                  showInitialBadge={false}
                />
                <span className="text-[11px] font-bold leading-tight truncate w-full">
                  {def.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Host Rules Card */}
      <div className="rounded-2xl bg-ym-surface/75 border border-ym-border/50 p-5 space-y-5">
        <div className="flex items-center justify-between border-b border-ym-border/40 pb-3">
          <div>
            <h2 className="text-base font-bold text-ym-ink">Aturan Meja Bos Kaki Lima</h2>
            <p className="text-xs text-ym-dim mt-0.5">
              {isHost
                ? 'Atur jenis dadu batang, Dadu Spesial, pajak lelang Kartu Sakti, dan syarat menang.'
                : 'Hanya Host yang dapat mengubah aturan sebelum Tahun 1 dimulai.'}
            </p>
          </div>
        </div>

        {/* 1. Stick Dice Variant + Dual Dice */}
        <div className="space-y-2.5">
          <label className="flex items-center gap-2 text-xs font-semibold text-ym-ink">
            <Dices className="w-4 h-4 text-ym-accent" />
            <span>Varian Dadu Batang & Jumlah Dadu</span>
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {diceVariants.map((v) => {
              const active = current.diceVariant === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  disabled={!isHost || saving}
                  onClick={() => void applyPatch({ diceVariant: v.id })}
                  className={`p-3 rounded-xl border text-left transition-colors cursor-pointer disabled:cursor-not-allowed ${
                    active
                      ? 'bg-ym-cta border-ym-cta text-ym-cta-ink'
                      : 'bg-ym-bg dark:bg-ym-elevated border-ym-border/45 text-ym-secondary hover:border-ym-ink'
                  } disabled:opacity-70`}
                >
                  <div className="text-sm font-bold">{v.label}</div>
                  <div className={`text-[11px] mt-0.5 ${active ? 'opacity-85' : 'text-ym-dim'}`}>
                    {v.sub}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            {([1, 2] as const).map((cnt) => {
              const active = current.diceCount === cnt;
              return (
                <button
                  key={cnt}
                  type="button"
                  disabled={!isHost || saving}
                  onClick={() => void applyPatch({ diceCount: cnt })}
                  className={`min-h-[42px] px-3 rounded-xl border text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed ${
                    active
                      ? 'bg-ym-cyan-solid border-ym-cyan-solid text-ym-on-cyan'
                      : 'bg-ym-bg dark:bg-ym-elevated border-ym-border/45 text-ym-secondary hover:border-ym-ink'
                  } disabled:opacity-70`}
                >
                  {cnt === 1 ? '1 Dadu Batang' : '2 Dadu Batang (Ganda)'}
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Special 6-Face Dice */}
        <div className="rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/45 p-3.5 flex items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-sm font-bold text-ym-ink">
              <SlidersHorizontal className="w-4 h-4 text-ym-accent" />
              <span>Dadu Spesial 6-Sisi</span>
            </div>
            <p className="text-xs text-ym-dim leading-relaxed">
              Aksi murni (Rethrow, Next Plot, Stop Move, Multiplier, +3, -3). Mengaktifkan dadu ini membatalkan seluruh bonus angka kembar termasuk di tahanan.
            </p>
          </div>
          <button
            type="button"
            disabled={!isHost || saving}
            onClick={() => void applyPatch({ enableSpecialDice: !current.enableSpecialDice })}
            className={`shrink-0 min-h-[40px] px-4 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer disabled:cursor-not-allowed ${
              current.enableSpecialDice
                ? 'bg-ym-emerald-solid text-ym-on-emerald'
                : 'bg-ym-surface text-ym-secondary border border-ym-border/50'
            } disabled:opacity-70`}
          >
            {current.enableSpecialDice ? 'Aktif' : 'Nonaktif'}
          </button>
        </div>

        {/* 3. Kartu Sakti Auction Tax Rate */}
        <div className="space-y-2.5">
          <label className="flex items-center gap-2 text-xs font-semibold text-ym-ink">
            <Percent className="w-4 h-4 text-ym-rose" />
            <span>Pajak Bid War Kartu Sakti (masuk Dana Patungan)</span>
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={!isHost || saving}
              onClick={() => void applyPatch({ saktiTaxMode: 'progressive' })}
              className={`p-3 rounded-xl border text-left transition-colors cursor-pointer disabled:cursor-not-allowed ${
                current.saktiTaxMode === 'progressive'
                  ? 'bg-ym-rose-solid border-ym-rose-solid text-ym-on-rose'
                  : 'bg-ym-bg dark:bg-ym-elevated border-ym-border/45 text-ym-secondary hover:border-ym-ink'
              } disabled:opacity-70`}
            >
              <div className="text-xs font-bold">Progresif (+5% / Lelang)</div>
              <div className={`text-[11px] mt-0.5 ${current.saktiTaxMode === 'progressive' ? 'opacity-85' : 'text-ym-dim'}`}>
                Maksimal 95%
              </div>
            </button>
            <button
              type="button"
              disabled={!isHost || saving}
              onClick={() => void applyPatch({ saktiTaxMode: 'fixed' })}
              className={`p-3 rounded-xl border text-left transition-colors cursor-pointer disabled:cursor-not-allowed ${
                current.saktiTaxMode === 'fixed'
                  ? 'bg-ym-rose-solid border-ym-rose-solid text-ym-on-rose'
                  : 'bg-ym-bg dark:bg-ym-elevated border-ym-border/45 text-ym-secondary hover:border-ym-ink'
              } disabled:opacity-70`}
            >
              <div className="text-xs font-bold">Tarif Tetap</div>
              <div className={`text-[11px] mt-0.5 ${current.saktiTaxMode === 'fixed' ? 'opacity-85' : 'text-ym-dim'}`}>
                Tidak naik per lelang
              </div>
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {[0, 25, 45, 60, 75].map((pct) => (
              <button
                key={pct}
                type="button"
                disabled={!isHost || saving}
                onClick={() => void applyPatch({ saktiBaseTaxPercent: pct })}
                className={`px-3 py-1.5 rounded-lg border text-xs font-mono-tabular font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed ${
                  current.saktiBaseTaxPercent === pct
                    ? 'bg-ym-cta border-ym-cta text-ym-cta-ink'
                    : 'bg-ym-bg dark:bg-ym-elevated border-ym-border/45 text-ym-secondary hover:border-ym-ink'
                } disabled:opacity-70`}
              >
                Awal {pct}%
              </button>
            ))}
          </div>
        </div>

        {/* 4. Win Condition */}
        <div className="space-y-2.5">
          <label className="flex items-center gap-2 text-xs font-semibold text-ym-ink">
            <Trophy className="w-4 h-4 text-ym-accent" />
            <span>Kondisi Kemenangan</span>
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {winOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                disabled={!isHost || saving}
                onClick={() => void applyPatch({ winCondition: opt.id })}
                className={`min-h-[42px] px-3 rounded-xl border text-xs font-bold transition-colors cursor-pointer disabled:cursor-not-allowed ${
                  current.winCondition === opt.id
                    ? 'bg-ym-cta border-ym-cta text-ym-cta-ink'
                    : 'bg-ym-bg dark:bg-ym-elevated border-ym-border/45 text-ym-secondary hover:border-ym-ink'
                } disabled:opacity-70`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {current.winCondition === 'year_cap' && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/45 px-3.5 py-2.5 text-xs">
              <span className="text-ym-secondary font-medium">Batas Maksimal Tahun</span>
              <div className="flex items-center gap-2">
                {[10, 15, 20, 30].map((yr) => (
                  <button
                    key={yr}
                    type="button"
                    disabled={!isHost || saving}
                    onClick={() => void applyPatch({ yearCapLimit: yr })}
                    className={`px-2.5 py-1 rounded-lg font-mono-tabular font-semibold cursor-pointer disabled:cursor-not-allowed transition-colors ${
                      current.yearCapLimit === yr
                        ? 'bg-ym-cta text-ym-cta-ink'
                        : 'bg-ym-surface text-ym-secondary hover:text-ym-ink'
                    }`}
                  >
                    {yr} Thn
                  </button>
                ))}
              </div>
            </div>
          )}

          {current.winCondition === 'target_wealth' && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/45 px-3.5 py-2.5 text-xs">
              <span className="text-ym-secondary font-medium">Target Kekayaan Bersih</span>
              <div className="flex flex-wrap items-center gap-2">
                {[20_000_000, 25_000_000, 35_000_000, 50_000_000].map((val) => (
                  <button
                    key={val}
                    type="button"
                    disabled={!isHost || saving}
                    onClick={() => void applyPatch({ targetWealthAmount: val })}
                    className={`px-2.5 py-1 rounded-lg font-mono-tabular font-semibold cursor-pointer disabled:cursor-not-allowed transition-colors ${
                      current.targetWealthAmount === val
                        ? 'bg-ym-cta text-ym-cta-ink'
                        : 'bg-ym-surface text-ym-secondary hover:text-ym-ink'
                    }`}
                  >
                    {formatRupiahShort(val)}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-start gap-2 text-[11px] text-ym-dim pt-1">
          <Gavel className="w-3.5 h-3.5 text-ym-accent shrink-0 mt-0.5" />
          <span>
            Upgrade bangunan wajib menguasai seluruh lapak dalam satu kawasan kota terlebih dahulu.
          </span>
        </div>
      </div>
    </div>
  );
}
