'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Ban,
  FastForward,
  Minus,
  Plus,
  RotateCcw,
  Volume2,
  VolumeX,
  X as MultiplyIcon,
} from 'lucide-react';
import { motion } from 'motion/react';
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
  compact?: boolean;
}

const VARIANT_LABEL: Record<BosDiceVariant, string> = {
  pasa_1346: 'Dadu Batang Pasa (1·3·4·6)',
  batang_1234: 'Dadu Batang D4 (1·2·3·4)',
  batang_d6: 'Dadu Prisma D6 (1–6)',
};

const SPECIAL_META: Record<
  BosSpecialDiceFace,
  { label: string; short: string; color: string; icon: typeof RotateCcw }
> = {
  RETHROW: {
    label: 'Lempar Ulang',
    short: 'RETHROW',
    color: 'border-cyan-400/70 bg-cyan-950/60 text-cyan-200',
    icon: RotateCcw,
  },
  NEXT_PLOT: {
    label: 'Lapak Kosong Berikutnya',
    short: 'NEXT PLOT',
    color: 'border-emerald-400/70 bg-emerald-950/60 text-emerald-200',
    icon: FastForward,
  },
  STOP_MOVE: {
    label: 'Berhenti (0 Langkah)',
    short: 'STOP',
    color: 'border-rose-400/70 bg-rose-950/70 text-rose-200',
    icon: Ban,
  },
  MULTIPLIER: {
    label: 'Pengali Langkah',
    short: 'KALI ×',
    color: 'border-amber-400/70 bg-amber-950/60 text-amber-200',
    icon: MultiplyIcon,
  },
  PLUS_3: {
    label: 'Tambah +3 Langkah',
    short: '+3',
    color: 'border-emerald-400/70 bg-emerald-950/60 text-emerald-200',
    icon: Plus,
  },
  MINUS_3: {
    label: 'Mundur -3 Langkah',
    short: '-3',
    color: 'border-orange-400/70 bg-orange-950/60 text-orange-200',
    icon: Minus,
  },
};

function renderStickPips(val: number) {
  const count = Math.max(1, Math.min(6, val));
  return (
    <div className="flex items-center justify-center gap-1">
      {Array.from({ length: count }).map((_, i) => (
        <span
          key={i}
          className="w-1.5 h-1.5 rounded-full bg-amber-200 shadow-[0_0_4px_rgba(251,191,36,0.6)]"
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
    osc.frequency.setValueAtTime(220, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(110, ctx.currentTime + 0.08);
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

  return (
    <div className="rounded-xl bg-[#0D141F] border border-slate-800/90 p-3 space-y-2.5">
      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
        <span className="truncate font-medium text-slate-300">
          {VARIANT_LABEL[diceVariant]} · {diceCount} Batang
        </span>
        {!compact && (
          <button
            type="button"
            onClick={() => setSfxOn((v) => !v)}
            aria-label={sfxOn ? 'Matikan suara dadu' : 'Nyalakan suara dadu'}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors shrink-0"
          >
            {sfxOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>
        )}
      </div>

      {/* Long Stick Dice + Optional 6-Face Special Cube */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Long Stick Die #1 */}
        <motion.div
          key={`d1-${lastRoll?.rollId ?? 'idle'}`}
          initial={{ rotateX: -35, scale: 0.94, opacity: 0.7 }}
          animate={{ rotateX: 0, scale: 1, opacity: 1 }}
          transition={{ duration: 0.18 }}
          className="h-11 min-w-[92px] px-3 rounded-lg bg-gradient-to-r from-[#5C3A21] via-[#7C4D2B] to-[#5C3A21] border border-amber-500/45 shadow-inner flex items-center justify-between gap-2"
        >
          <span className="text-[10px] font-semibold text-amber-200/80 uppercase">B1</span>
          {d1 !== null ? renderStickPips(d1) : <span className="text-xs text-amber-200/50">—</span>}
          <span className="font-mono-tabular text-sm font-bold text-white">
            {d1 !== null ? d1 : '?'}
          </span>
        </motion.div>

        {/* Optional Long Stick Die #2 */}
        {diceCount === 2 && (
          <motion.div
            key={`d2-${lastRoll?.rollId ?? 'idle'}`}
            initial={{ rotateX: 35, scale: 0.94, opacity: 0.7 }}
            animate={{ rotateX: 0, scale: 1, opacity: 1 }}
            transition={{ duration: 0.2 }}
            className="h-11 min-w-[92px] px-3 rounded-lg bg-gradient-to-r from-[#5C3A21] via-[#7C4D2B] to-[#5C3A21] border border-amber-500/45 shadow-inner flex items-center justify-between gap-2"
          >
            <span className="text-[10px] font-semibold text-amber-200/80 uppercase">B2</span>
            {d2 !== null ? renderStickPips(d2) : <span className="text-xs text-amber-200/50">—</span>}
            <span className="font-mono-tabular text-sm font-bold text-white">
              {d2 !== null ? d2 : '?'}
            </span>
          </motion.div>
        )}

        {/* Optional 6-Face Special Cube (Action Faces Only, No 1-6) */}
        {enableSpecialDice && (
          <motion.div
            key={`sp-${lastRoll?.rollId ?? 'idle'}`}
            initial={{ rotateY: 45, scale: 0.92, opacity: 0.7 }}
            animate={{ rotateY: 0, scale: 1, opacity: 1 }}
            transition={{ duration: 0.2 }}
            className={`h-11 min-w-[110px] px-2.5 rounded-lg border flex items-center justify-center gap-1.5 ${
              spMeta
                ? spMeta.color
                : 'border-slate-700 bg-slate-900/80 text-slate-400'
            }`}
          >
            <SpIcon className="w-3.5 h-3.5 shrink-0" />
            <span className="font-mono-tabular text-xs font-bold whitespace-nowrap">
              {spMeta ? spMeta.short : 'SPESIAL'}
            </span>
          </motion.div>
        )}
      </div>

      <p className="text-[11px] text-slate-400 leading-snug">
        {enableSpecialDice
          ? 'Dadu Spesial Aktif: seluruh aturan angka kembar dibatalkan (termasuk di tahanan).'
          : diceCount === 2
            ? 'Mode Klasik 2 Dadu: angka kembar memberi lempar ulang (3x kembar = Satpol-PP).'
            : 'Mode 1 Dadu Batang tanpa Dadu Spesial.'}
      </p>
    </div>
  );
}
