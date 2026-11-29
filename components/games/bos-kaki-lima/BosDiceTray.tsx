'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Ban,
  Dices,
  FastForward,
  Minus,
  Plus,
  RotateCcw,
  Volume2,
  VolumeX,
  X as MultiplyIcon,
} from 'lucide-react';
import type {
  BosDiceVariant,
  BosRollSnapshot,
  BosSpecialDiceFace,
} from '@/lib/games/types';

interface BosDiceTrayProps {
  diceVariant: BosDiceVariant;
  diceCount: 1 | 2;
  enableSpecialDice: boolean;
  lastRoll: BosRollSnapshot | null;
  inBoard?: boolean;
  canRoll?: boolean;
  pendingRethrow?: boolean;
  rollBusy?: boolean;
  onRollDice?: () => void;
  tahananRumahYears?: number;
  compact?: boolean;
}

const VARIANT_SHORT: Record<BosDiceVariant, string> = {
  pasa_1346: 'Pasa 1·3·4·6',
  batang_1234: 'Batang 1–4',
  batang_d6: 'Prisma 1–6',
};

const SPECIAL_META: Record<
  BosSpecialDiceFace,
  { label: string; short: string; color: string; icon: typeof RotateCcw }
> = {
  RETHROW: {
    label: 'Lempar Ulang',
    short: 'RETHROW',
    color: 'border-cyan-400/75 bg-cyan-950/75 text-cyan-200',
    icon: RotateCcw,
  },
  NEXT_PLOT: {
    label: 'Lapak Kosong',
    short: 'NEXT PLOT',
    color: 'border-emerald-400/75 bg-emerald-950/75 text-emerald-200',
    icon: FastForward,
  },
  STOP_MOVE: {
    label: 'Berhenti (0)',
    short: 'STOP',
    color: 'border-rose-400/75 bg-rose-950/80 text-rose-200',
    icon: Ban,
  },
  MULTIPLIER: {
    label: 'Pengali ×',
    short: 'KALI ×',
    color: 'border-amber-400/75 bg-amber-950/75 text-amber-200',
    icon: MultiplyIcon,
  },
  PLUS_3: {
    label: 'Maju +3',
    short: '+3',
    color: 'border-emerald-400/75 bg-emerald-950/75 text-emerald-200',
    icon: Plus,
  },
  MINUS_3: {
    label: 'Mundur -3',
    short: '-3',
    color: 'border-orange-400/75 bg-orange-950/75 text-orange-200',
    icon: Minus,
  },
};

function renderStickPips(val: number, compact = false) {
  const count = Math.max(1, Math.min(6, val));
  return (
    <div className={`flex items-center justify-center ${compact ? 'gap-[2px]' : 'gap-0.5 sm:gap-1'}`}>
      {Array.from({ length: count }).map((_, i) => (
        <span
          key={i}
          className={`${compact ? 'w-1 h-1' : 'w-1 h-1 sm:w-1.5 sm:h-1.5'} rounded-full bg-amber-200`}
        />
      ))}
    </div>
  );
}

function playClackTone(enabled: boolean) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(115, ctx.currentTime + 0.08);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.09);
  } catch {
    // Ignore blocked audio context
  }
}

export function BosDiceTray({
  diceVariant,
  diceCount,
  enableSpecialDice,
  lastRoll,
  inBoard = true,
  canRoll = false,
  pendingRethrow = false,
  rollBusy = false,
  onRollDice,
  tahananRumahYears = 0,
  compact = false,
}: BosDiceTrayProps) {
  const [sfxOn, setSfxOn] = useState(true);
  const prevRollIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (lastRoll?.rollId && lastRoll.rollId !== prevRollIdRef.current) {
      prevRollIdRef.current = lastRoll.rollId;
      playClackTone(sfxOn);
    }
  }, [lastRoll?.rollId, sfxOn]);

  const d1 = lastRoll?.d1 ?? null;
  const d2 = diceCount === 2 ? (lastRoll?.d2 ?? null) : null;
  const sp = enableSpecialDice ? (lastRoll?.specialFace ?? null) : null;
  const spMeta = sp ? SPECIAL_META[sp] : null;
  const SpIcon = spMeta?.icon ?? RotateCcw;
  const rollKey = lastRoll?.rollId ?? 'idle';

  return (
    <div
      className={`w-full rounded-xl border ${
        inBoard
          ? 'bg-[#101A28]/95 border-amber-500/35 px-2 py-2 sm:px-3.5 sm:py-3'
          : 'bg-[#0D141F] border-slate-800/90 p-3'
      } space-y-1.5 sm:space-y-2.5`}
    >
      <div className="flex items-center justify-between gap-1.5 text-[9px] sm:text-[11px] text-slate-400">
        <span className="truncate font-semibold text-amber-200/90">
          {VARIANT_SHORT[diceVariant]} · {diceCount} Batang
        </span>
        {!compact && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setSfxOn((v) => !v);
            }}
            aria-label={sfxOn ? 'Matikan suara dadu' : 'Nyalakan suara dadu'}
            className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors shrink-0"
          >
            {sfxOn ? <Volume2 className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> : <VolumeX className="w-3 h-3 sm:w-3.5 sm:h-3.5" />}
          </button>
        )}
      </div>

      {/* Felt/Wood Dice Throw Arena inside the board */}
      <div className="rounded-lg bg-[#080F18] border border-slate-800/90 px-2 py-1.5 sm:px-3 sm:py-2.5 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2.5">
        {/* Stick Die #1 */}
        <div
          key={`d1-${rollKey}`}
          className={`${lastRoll ? 'bos-dice-tumble-a' : ''} h-7 sm:h-10 min-w-[58px] sm:min-w-[82px] px-2 sm:px-2.5 rounded-md bg-gradient-to-r from-[#5C3A21] via-[#7C4D2B] to-[#5C3A21] border border-amber-500/50 flex items-center justify-between gap-1 sm:gap-1.5 will-change-transform`}
        >
          <span className="text-[8px] sm:text-[10px] font-semibold text-amber-200/80">B1</span>
          {d1 !== null ? renderStickPips(d1, true) : <span className="text-[10px] text-amber-200/40">—</span>}
          <span className="font-mono-tabular text-[11px] sm:text-sm font-bold text-white">
            {d1 !== null ? d1 : '?'}
          </span>
        </div>

        {/* Optional Stick Die #2 */}
        {diceCount === 2 && (
          <div
            key={`d2-${rollKey}`}
            className={`${lastRoll ? 'bos-dice-tumble-b' : ''} h-7 sm:h-10 min-w-[58px] sm:min-w-[82px] px-2 sm:px-2.5 rounded-md bg-gradient-to-r from-[#5C3A21] via-[#7C4D2B] to-[#5C3A21] border border-amber-500/50 flex items-center justify-between gap-1 sm:gap-1.5 will-change-transform`}
          >
            <span className="text-[8px] sm:text-[10px] font-semibold text-amber-200/80">B2</span>
            {d2 !== null ? renderStickPips(d2, true) : <span className="text-[10px] text-amber-200/40">—</span>}
            <span className="font-mono-tabular text-[11px] sm:text-sm font-bold text-white">
              {d2 !== null ? d2 : '?'}
            </span>
          </div>
        )}

        {/* Optional 6-Face Special Cube */}
        {enableSpecialDice && (
          <div
            key={`sp-${rollKey}`}
            className={`${lastRoll ? 'bos-dice-cube-tumble' : ''} h-7 sm:h-10 min-w-[66px] sm:min-w-[96px] px-2 sm:px-2.5 rounded-md border flex items-center justify-center gap-1 will-change-transform ${
              spMeta
                ? spMeta.color
                : 'border-slate-700 bg-slate-900/90 text-slate-400'
            }`}
          >
            <SpIcon className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
            <span className="font-mono-tabular text-[9px] sm:text-xs font-bold whitespace-nowrap">
              {spMeta ? spMeta.short : 'SPESIAL'}
            </span>
          </div>
        )}
      </div>

      {/* Direct In-Board Roll Action when it's your turn */}
      {canRoll && onRollDice && (
        <div className="space-y-1">
          {tahananRumahYears > 0 && (
            <p className="text-[8px] sm:text-[10px] font-semibold text-amber-300">
              Tahanan Rumah ({tahananRumahYears} Thn): Langkah -3
            </p>
          )}
          <button
            type="button"
            disabled={rollBusy}
            onClick={(e) => {
              e.stopPropagation();
              onRollDice();
            }}
            className="w-full min-h-[32px] sm:min-h-[40px] px-3 rounded-lg bg-amber-400 hover:bg-amber-300 active:scale-[0.98] disabled:opacity-45 text-slate-950 font-black text-[10px] sm:text-xs inline-flex items-center justify-center gap-1.5 transition-all"
          >
            <Dices className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span>{pendingRethrow ? 'Lempar Ulang!' : 'Lempar Dadu di Meja'}</span>
          </button>
        </div>
      )}
    </div>
  );
}
