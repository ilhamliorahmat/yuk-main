'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Ban,
  FastForward,
  Minus,
  Plus,
  RotateCcw,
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
  reserveRollSlot?: boolean;
  sfxOn?: boolean;
  reducedMotion?: boolean;
  tahananRumahYears?: number;
}

const VARIANT_SHORT: Record<BosDiceVariant, string> = {
  pasa_1346: 'Pasa 1·3·4·6',
  batang_1234: 'Batang 1–4',
  batang_d6: 'Prisma 1–6',
};

const VARIANT_FACES: Record<BosDiceVariant, readonly number[]> = {
  pasa_1346: [1, 3, 4, 6],
  batang_1234: [1, 2, 3, 4],
  batang_d6: [1, 2, 3, 4, 5, 6],
};

const SPECIAL_FACES: readonly BosSpecialDiceFace[] = [
  'RETHROW',
  'NEXT_PLOT',
  'STOP_MOVE',
  'MULTIPLIER',
  'PLUS_3',
  'MINUS_3',
];

const SPECIAL_META: Record<
  BosSpecialDiceFace,
  { label: string; short: string; color: string; icon: typeof RotateCcw }
> = {
  RETHROW: {
    label: 'Lempar Ulang',
    short: 'RETHROW',
    color: 'border-[#2C5968]/60 bg-[#2C5968]/15 text-[#2C5968]',
    icon: RotateCcw,
  },
  NEXT_PLOT: {
    label: 'Lapak Kosong',
    short: 'NEXT PLOT',
    color: 'border-[#166534]/60 bg-[#166534]/15 text-[#166534]',
    icon: FastForward,
  },
  STOP_MOVE: {
    label: 'Berhenti (0)',
    short: 'STOP',
    color: 'border-[#9F1239]/60 bg-[#9F1239]/15 text-[#9F1239]',
    icon: Ban,
  },
  MULTIPLIER: {
    label: 'Pengali ×',
    short: 'KALI ×',
    color: 'border-[#6E514A]/60 bg-[#6E514A]/15 text-[#6E514A]',
    icon: MultiplyIcon,
  },
  PLUS_3: {
    label: 'Maju +3',
    short: '+3',
    color: 'border-[#166534]/60 bg-[#166534]/15 text-[#166534]',
    icon: Plus,
  },
  MINUS_3: {
    label: 'Mundur -3',
    short: '-3',
    color: 'border-[#9F1239]/60 bg-[#9F1239]/15 text-[#9F1239]',
    icon: Minus,
  },
};

function renderStickPips(val: number) {
  const count = Math.max(1, Math.min(6, val));
  return (
    <div className="flex items-center justify-center gap-[2px] sm:gap-[3px]">
      {Array.from({ length: count }).map((_, i) => (
        <span
          key={i}
          className="w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full bg-[#F5EDF0]"
        />
      ))}
    </div>
  );
}

function playClackTone(enabled: boolean, pitchStart = 250, volume = 0.07) {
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
    osc.frequency.setValueAtTime(pitchStart, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(110, ctx.currentTime + 0.07);
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.08);
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 150);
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
  reserveRollSlot = false,
  sfxOn = true,
  reducedMotion = false,
  tahananRumahYears = 0,
}: BosDiceTrayProps) {
  const [scramble, setScramble] = useState<{
    rollId: string;
    d1: number;
    d2: number;
    special: BosSpecialDiceFace;
  } | null>(null);
  const prevRollIdRef = useRef<string | null>(null);

  useEffect(() => {
    const rollId = lastRoll?.rollId ?? null;
    if (!rollId || rollId === prevRollIdRef.current) {
      return;
    }
    prevRollIdRef.current = rollId;

    if (reducedMotion) {
      playClackTone(sfxOn, 240, 0.06);
      return;
    }

    const faces = VARIANT_FACES[diceVariant];
    const timers: number[] = [];
    let cancelled = false;
    const tickTimes = [0, 75, 150, 225, 300];

    tickTimes.forEach((delay, step) => {
      timers.push(
        window.setTimeout(() => {
          if (cancelled) return;
          setScramble({
            rollId,
            d1: faces[(step * 2 + 1) % faces.length],
            d2: faces[(step * 3 + 2) % faces.length],
            special: SPECIAL_FACES[(step + 2) % SPECIAL_FACES.length],
          });
        }, delay),
      );
    });

    // Snap cleanly to actual server values right after first table impact
    timers.push(
      window.setTimeout(() => {
        if (!cancelled) setScramble(null);
      }, 375),
    );

    // Double wooden table impact SFX synced with the two CSS bounces
    timers.push(
      window.setTimeout(() => {
        if (!cancelled) playClackTone(sfxOn, 265, 0.075);
      }, 185),
    );
    timers.push(
      window.setTimeout(() => {
        if (!cancelled) playClackTone(sfxOn, 320, 0.045);
      }, 345),
    );

    return () => {
      cancelled = true;
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [lastRoll?.rollId, diceVariant, sfxOn, reducedMotion]);

  const activeScramble =
    scramble && lastRoll?.rollId === scramble.rollId ? scramble : null;

  const d1 = activeScramble ? activeScramble.d1 : (lastRoll?.d1 ?? null);
  const d2 =
    diceCount === 2
      ? activeScramble
        ? activeScramble.d2
        : (lastRoll?.d2 ?? null)
      : null;
  const sp = enableSpecialDice
    ? activeScramble
      ? activeScramble.special
      : (lastRoll?.specialFace ?? null)
    : null;
  const spMeta = sp ? SPECIAL_META[sp] : null;
  const SpIcon = spMeta?.icon ?? RotateCcw;
  const rollKey = lastRoll?.rollId ?? 'idle';

  return (
    <div
      className={`w-full rounded-xl border ${
        inBoard
          ? 'bg-[#D1CCDC]/80 border-[#886F68]/70 px-2 py-1.5 sm:px-3.5 sm:py-2.5'
          : 'bg-[#D1CCDC]/75 border-[#886F68]/60 p-3'
      } space-y-1.5 sm:space-y-2`}
    >
      <div className="flex items-center justify-between gap-1.5 text-[8.5px] sm:text-[11px] text-[#564B4D]">
        <span className="truncate font-bold text-[#3D2C2E]">
          {VARIANT_SHORT[diceVariant]} · {diceCount} Batang
        </span>
        {tahananRumahYears > 0 ? (
          <span className="truncate font-semibold text-[#6E514A]">
            Tahanan Rumah ({tahananRumahYears} Thn)
          </span>
        ) : (
          <span className="truncate text-[#564B4D] font-medium">
            {activeScramble ? 'Melempar...' : lastRoll ? `Total ${lastRoll.netSteps} Petak` : 'Meja Dadu'}
          </span>
        )}
      </div>

      {/* Felt/Wood Dice Throw Arena inside Monas Courtyard */}
      <div className="rounded-lg bg-[#F5EDF0]/90 border border-[#886F68]/55 px-2 py-2 sm:px-3 sm:py-3 flex flex-wrap items-center justify-center gap-2 sm:gap-3">
        {/* Stick Die #1 */}
        <div className="relative flex flex-col items-center">
          <div
            key={`s1-${rollKey}`}
            className={`${lastRoll ? 'bos-dice-shadow-toss' : ''} absolute -bottom-1 w-[82%] h-1.5 rounded-full bg-[#3D2C2E]/30 pointer-events-none`}
          />
          <div
            key={`d1-${rollKey}`}
            className={`${lastRoll ? 'bos-dice-toss-a' : ''} relative h-7 sm:h-9 min-w-[58px] sm:min-w-[80px] px-2 sm:px-2.5 rounded-md bg-gradient-to-b from-[#8E5A34] via-[#6F4222] to-[#4F2D15] border border-[#3D2C2E]/70 shadow-[inset_0_1px_0_rgba(255,235,190,0.3)] flex items-center justify-between gap-1 sm:gap-1.5 will-change-transform`}
          >
            <span className="text-[8px] sm:text-[10px] font-semibold text-[#F5EDF0]/85">B1</span>
            {d1 !== null ? renderStickPips(d1) : <span className="text-[10px] text-[#F5EDF0]/60">-</span>}
            <span className="font-mono-tabular text-[11px] sm:text-sm font-bold text-[#F5EDF0]">
              {d1 !== null ? d1 : '?'}
            </span>
          </div>
        </div>

        {/* Optional Stick Die #2 */}
        {diceCount === 2 && (
          <div className="relative flex flex-col items-center">
            <div
              key={`s2-${rollKey}`}
              className={`${lastRoll ? 'bos-dice-shadow-toss' : ''} absolute -bottom-1 w-[82%] h-1.5 rounded-full bg-[#3D2C2E]/30 pointer-events-none`}
            />
            <div
              key={`d2-${rollKey}`}
              className={`${lastRoll ? 'bos-dice-toss-b' : ''} relative h-7 sm:h-9 min-w-[58px] sm:min-w-[80px] px-2 sm:px-2.5 rounded-md bg-gradient-to-b from-[#8E5A34] via-[#6F4222] to-[#4F2D15] border border-[#3D2C2E]/70 shadow-[inset_0_1px_0_rgba(255,235,190,0.3)] flex items-center justify-between gap-1 sm:gap-1.5 will-change-transform`}
            >
              <span className="text-[8px] sm:text-[10px] font-semibold text-[#F5EDF0]/85">B2</span>
              {d2 !== null ? renderStickPips(d2) : <span className="text-[10px] text-[#F5EDF0]/60">-</span>}
              <span className="font-mono-tabular text-[11px] sm:text-sm font-bold text-[#F5EDF0]">
                {d2 !== null ? d2 : '?'}
              </span>
            </div>
          </div>
        )}

        {/* Optional 6-Face Special Cube */}
        {enableSpecialDice && (
          <div className="relative flex flex-col items-center">
            <div
              key={`ssp-${rollKey}`}
              className={`${lastRoll ? 'bos-dice-shadow-toss' : ''} absolute -bottom-1 w-[82%] h-1.5 rounded-full bg-[#3D2C2E]/30 pointer-events-none`}
            />
            <div
              key={`sp-${rollKey}`}
              className={`${lastRoll ? 'bos-dice-cube-toss' : ''} relative h-7 sm:h-9 min-w-[66px] sm:min-w-[94px] px-2 sm:px-2.5 rounded-md border flex items-center justify-center gap-1 will-change-transform ${
                spMeta
                  ? spMeta.color
                  : 'border-[#886F68]/60 bg-[#D1CCDC]/75 text-[#564B4D]'
              }`}
            >
              <SpIcon className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
              <span className="font-mono-tabular text-[9px] sm:text-xs font-bold whitespace-nowrap">
                {spMeta ? spMeta.short : 'SPESIAL'}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Reserved slot for flat Layer-2 Lempar Dadu button when it's your turn */}
      {reserveRollSlot && <div className="h-8 sm:h-10" aria-hidden="true" />}
    </div>
  );
}
