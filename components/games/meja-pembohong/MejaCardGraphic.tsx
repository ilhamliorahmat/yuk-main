'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { Crown, Diamond, MapPin, ShieldCheck, Spade, Star, Utensils, Wrench } from 'lucide-react';
import type { MejaCardDeckId, MejaCardRank } from '@/lib/games/types';
import { getMejaCardFace, sanitizeMejaDeckId, type MejaCardTone } from '@/lib/games/meja-pembohong/decks';
import { getMejaCardArtwork, MEJA_CARD_BACK_ARTWORK } from './meja-card-artworks';

interface MejaCardGraphicProps {
  deckId?: MejaCardDeckId | null;
  rank?: MejaCardRank;
  faceDown?: boolean;
  selected?: boolean;
  disabled?: boolean;
  compact?: boolean;
  matchedTableRank?: MejaCardRank;
  onClick?: () => void;
}

const TONE_THEME: Record<
  MejaCardTone,
  {
    shellBg: string;
    outerBorder: string;
    innerBorder: string;
    cornerText: string;
    artRing: string;
    scrimBg: string;
    labelText: string;
    dotBg: string;
    isDarkVelvet?: boolean;
  }
> = {
  crimson: {
    shellBg: 'bg-gradient-to-b from-[#FFFDF7] via-[#F9F0DB] to-[#EFE0BE]',
    outerBorder: 'border-amber-500/80',
    innerBorder: 'border-rose-700/30',
    cornerText: 'text-rose-800',
    artRing: 'border-amber-600/45 bg-rose-950/10',
    scrimBg: 'from-rose-950/95 via-rose-950/80 to-transparent',
    labelText: 'text-amber-100',
    dotBg: 'bg-amber-600/40',
  },
  rose: {
    shellBg: 'bg-gradient-to-b from-[#FFFDF8] via-[#FBEEF2] to-[#F3DAE2]',
    outerBorder: 'border-rose-400/85',
    innerBorder: 'border-rose-500/30',
    cornerText: 'text-rose-700',
    artRing: 'border-rose-400/50 bg-rose-950/10',
    scrimBg: 'from-rose-950/95 via-rose-950/80 to-transparent',
    labelText: 'text-rose-50',
    dotBg: 'bg-rose-500/40',
  },
  obsidian: {
    shellBg: 'bg-gradient-to-b from-[#FAF7EF] via-[#F2ECE0] to-[#E4DAC7]',
    outerBorder: 'border-amber-500/75',
    innerBorder: 'border-slate-700/30',
    cornerText: 'text-slate-900',
    artRing: 'border-slate-700/40 bg-slate-900/10',
    scrimBg: 'from-slate-950/95 via-slate-900/85 to-transparent',
    labelText: 'text-amber-100',
    dotBg: 'bg-slate-700/40',
  },
  joker: {
    shellBg: 'bg-gradient-to-b from-[#271642] via-[#1B102E] to-[#120A21]',
    outerBorder: 'border-amber-400/90',
    innerBorder: 'border-amber-300/35',
    cornerText: 'text-amber-300',
    artRing: 'border-amber-400/50 bg-violet-950/40',
    scrimBg: 'from-[#100720]/95 via-[#180C2E]/85 to-transparent',
    labelText: 'text-amber-200',
    dotBg: 'bg-amber-300/45',
    isDarkVelvet: true,
  },
  emerald: {
    shellBg: 'bg-gradient-to-b from-[#FCFBF4] via-[#ECF5EC] to-[#DCEAD9]',
    outerBorder: 'border-emerald-600/80',
    innerBorder: 'border-emerald-700/30',
    cornerText: 'text-emerald-900',
    artRing: 'border-emerald-600/45 bg-emerald-950/10',
    scrimBg: 'from-emerald-950/95 via-emerald-950/80 to-transparent',
    labelText: 'text-emerald-50',
    dotBg: 'bg-emerald-600/40',
  },
  amber: {
    shellBg: 'bg-gradient-to-b from-[#FFFDF5] via-[#FBF1DA] to-[#F1DFBA]',
    outerBorder: 'border-amber-500/85',
    innerBorder: 'border-amber-700/30',
    cornerText: 'text-amber-900',
    artRing: 'border-amber-600/45 bg-amber-950/10',
    scrimBg: 'from-[#2B1907]/95 via-[#3B230B]/80 to-transparent',
    labelText: 'text-amber-50',
    dotBg: 'bg-amber-600/40',
  },
  copper: {
    shellBg: 'bg-gradient-to-b from-[#FFFBF6] via-[#F7EAE0] to-[#ECD5C3]',
    outerBorder: 'border-orange-500/80',
    innerBorder: 'border-orange-800/30',
    cornerText: 'text-orange-900',
    artRing: 'border-orange-600/45 bg-orange-950/10',
    scrimBg: 'from-[#361708]/95 via-[#431E0C]/80 to-transparent',
    labelText: 'text-orange-50',
    dotBg: 'bg-orange-600/40',
  },
  saffron: {
    shellBg: 'bg-gradient-to-b from-[#FFFDF3] via-[#FDF4D7] to-[#F6E4B0]',
    outerBorder: 'border-yellow-500/85',
    innerBorder: 'border-amber-700/30',
    cornerText: 'text-amber-900',
    artRing: 'border-amber-500/50 bg-amber-950/10',
    scrimBg: 'from-[#2A1B05]/95 via-[#3C2708]/80 to-transparent',
    labelText: 'text-amber-50',
    dotBg: 'bg-amber-600/40',
  },
  chili: {
    shellBg: 'bg-gradient-to-b from-[#FFF9F6] via-[#FDEBE5] to-[#F6D3C7]',
    outerBorder: 'border-red-500/80',
    innerBorder: 'border-red-700/30',
    cornerText: 'text-red-800',
    artRing: 'border-red-500/45 bg-red-950/10',
    scrimBg: 'from-red-950/95 via-red-950/80 to-transparent',
    labelText: 'text-rose-50',
    dotBg: 'bg-red-500/40',
  },
  sky: {
    shellBg: 'bg-gradient-to-b from-[#F8FCFF] via-[#E8F4FD] to-[#D4E9F9]',
    outerBorder: 'border-sky-500/80',
    innerBorder: 'border-sky-700/30',
    cornerText: 'text-sky-900',
    artRing: 'border-sky-500/45 bg-sky-950/10',
    scrimBg: 'from-sky-950/95 via-sky-950/80 to-transparent',
    labelText: 'text-sky-50',
    dotBg: 'bg-sky-600/40',
  },
  indigo: {
    shellBg: 'bg-gradient-to-b from-[#1B224A] via-[#131836] to-[#0C1026]',
    outerBorder: 'border-amber-400/90',
    innerBorder: 'border-indigo-300/35',
    cornerText: 'text-amber-300',
    artRing: 'border-amber-400/50 bg-indigo-950/40',
    scrimBg: 'from-[#090D21]/95 via-[#111738]/85 to-transparent',
    labelText: 'text-amber-100',
    dotBg: 'bg-amber-300/45',
    isDarkVelvet: true,
  },
  slate: {
    shellBg: 'bg-gradient-to-b from-[#FAFBFD] via-[#EDF1F6] to-[#DDE4EE]',
    outerBorder: 'border-slate-500/80',
    innerBorder: 'border-slate-600/30',
    cornerText: 'text-slate-900',
    artRing: 'border-slate-500/45 bg-slate-900/10',
    scrimBg: 'from-slate-950/95 via-slate-900/80 to-transparent',
    labelText: 'text-slate-50',
    dotBg: 'bg-slate-600/40',
  },
};

function FallbackEmblem({
  deckId,
  rank,
  className,
}: {
  deckId: MejaCardDeckId;
  rank: MejaCardRank;
  className: string;
}) {
  if (rank === 'joker') return <Star className={className} />;
  if (deckId === 'jajanan_pasar' || deckId === 'jajanan_sd') {
    return <Utensils className={className} />;
  }
  if (deckId === 'kota_indonesia') return <MapPin className={className} />;
  if (deckId === 'kerjaan_rumah') return <Wrench className={className} />;
  if (rank === 'raja') return <Crown className={className} />;
  if (rank === 'ratu') return <Diamond className={className} />;
  return <Spade className={className} />;
}

export function MejaCardGraphic({
  deckId,
  rank = 'raja',
  faceDown = false,
  selected = false,
  disabled = false,
  compact = false,
  matchedTableRank,
  onClick,
}: MejaCardGraphicProps) {
  const [backImgFailed, setBackImgFailed] = useState(false);
  const [faceImgFailed, setFaceImgFailed] = useState(false);

  const cleanDeckId = sanitizeMejaDeckId(deckId);
  const sizeClass = compact
    ? 'w-[70px] h-[102px] rounded-xl'
    : 'w-[92px] h-[132px] sm:w-[104px] sm:h-[148px] rounded-2xl';

  if (faceDown) {
    return (
      <div
        className={`${sizeClass} relative border-2 border-amber-400/75 bg-[#260D14] shadow-lg overflow-hidden select-none flex items-center justify-center shrink-0`}
      >
        {!backImgFailed ? (
          <Image
            src={MEJA_CARD_BACK_ARTWORK}
            alt="Kartu tertutup Meja Pembohong"
            fill
            referrerPolicy="no-referrer"
            sizes={compact ? '72px' : '110px'}
            className="object-cover"
            onError={() => setBackImgFailed(true)}
          />
        ) : (
          <div
            className="absolute inset-1.5 rounded-lg border border-amber-400/45 flex items-center justify-center"
            style={{
              backgroundImage:
                'repeating-linear-gradient(45deg, rgba(245,158,11,0.14) 0px, rgba(245,158,11,0.14) 4px, transparent 4px, transparent 10px)',
            }}
          >
            <span className="text-xs font-black tracking-widest text-amber-300">YM</span>
          </div>
        )}
        <div className="pointer-events-none absolute inset-[3px] rounded-[inherit] border border-amber-300/40" />
      </div>
    );
  }

  const face = getMejaCardFace(cleanDeckId, rank);
  const theme = TONE_THEME[face.tone];
  const artwork = getMejaCardArtwork(cleanDeckId, rank);
  const isWild = rank === 'joker';
  const isValidForTable =
    matchedTableRank !== undefined && (rank === matchedTableRank || isWild);

  const interactiveClasses = onClick
    ? `cursor-pointer transition-all duration-150 ${
        selected
          ? '-translate-y-3 ring-4 ring-ym-emerald shadow-xl'
          : 'hover:-translate-y-1.5 hover:shadow-xl'
      } disabled:opacity-55 disabled:cursor-not-allowed disabled:hover:translate-y-0`
    : '';

  const content = (
    <>
      {/* Ornate Inner Double-Filigree Border + Corner Pip Dots */}
      <div
        className={`pointer-events-none absolute inset-[3px] rounded-[inherit] border ${theme.innerBorder}`}
      />
      <span className={`pointer-events-none absolute top-1.5 right-1.5 w-1 h-1 rounded-full ${theme.dotBg}`} />
      <span className={`pointer-events-none absolute bottom-1.5 left-1.5 w-1 h-1 rounded-full ${theme.dotBg}`} />

      {/* Top Mirrored Corner Index + Table-Match Signal */}
      <div className="relative z-10 flex items-center justify-between w-full leading-none px-0.5">
        <span
          className={`font-mono font-black tracking-tighter ${
            compact ? 'text-[10px]' : 'text-xs'
          } ${theme.cornerText}`}
        >
          {face.shortCode}
        </span>

        {isValidForTable && (
          <span
            className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full bg-ym-emerald-solid text-ym-on-emerald shadow-sm"
            title={isWild ? 'Kartu Wild: Cocok di semua meja!' : 'Cocok dengan meja'}
          >
            <ShieldCheck className="w-2.5 h-2.5 stroke-[2.6]" />
          </span>
        )}
      </div>

      {/* Central Framed Illustration Window + Contrast Scrim Nameplate */}
      <div
        className={`relative z-10 flex-1 w-full my-1 rounded-lg overflow-hidden border ${theme.artRing} shadow-inner`}
      >
        {!faceImgFailed ? (
          <Image
            src={artwork}
            alt={face.label}
            fill
            referrerPolicy="no-referrer"
            sizes={compact ? '72px' : '112px'}
            className="object-cover"
            onError={() => setFaceImgFailed(true)}
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-900/15">
            <FallbackEmblem
              deckId={cleanDeckId}
              rank={rank}
              className={`${compact ? 'w-5 h-5' : 'w-7 h-7'} ${theme.cornerText}`}
            />
          </div>
        )}

        {/* Bottom Scrim & Card Name */}
        <div
          className={`absolute inset-x-0 bottom-0 bg-gradient-to-t ${theme.scrimBg} pt-3.5 pb-1 px-1 text-center`}
        >
          <span
            className={`block font-black tracking-tight leading-none truncate ${
              compact ? 'text-[8.5px]' : 'text-[10px] sm:text-[11px]'
            } ${theme.labelText}`}
          >
            {face.label}
          </span>
        </div>
      </div>

      {/* Bottom Rotated-180 Mirrored Corner Index */}
      <div className="relative z-10 flex items-center justify-between w-full leading-none px-0.5">
        <span
          className={`text-[8px] font-bold ${
            isWild
              ? theme.isDarkVelvet
                ? 'text-amber-300'
                : 'text-[#6E514A]'
              : theme.isDarkVelvet
                ? 'text-slate-300'
                : 'text-[#564B4D]'
          }`}
        >
          {isWild ? 'Wild' : ''}
        </span>
        <span
          className={`font-mono font-black tracking-tighter rotate-180 ${
            compact ? 'text-[10px]' : 'text-xs'
          } ${theme.cornerText}`}
        >
          {face.shortCode}
        </span>
      </div>
    </>
  );

  const baseClass = `${sizeClass} relative ${theme.shellBg} border-2 ${theme.outerBorder} ${
    compact ? 'p-1.5' : 'p-2'
  } flex flex-col justify-between shadow-lg select-none shrink-0 overflow-hidden ${interactiveClasses}`;

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-pressed={selected}
        className={baseClass}
      >
        {content}
      </button>
    );
  }

  return <div className={baseClass}>{content}</div>;
}

export function MejaChamberIndicator({
  shotsTaken,
  eliminated,
  compact = false,
}: {
  shotsTaken: number;
  eliminated: boolean;
  compact?: boolean;
}) {
  const safeShots = Math.max(0, Math.min(6, shotsTaken));
  const dotSize = compact ? 'w-2 h-2' : 'w-3 h-3';

  return (
    <div
      className="inline-flex items-center gap-1"
      title={`Silinder: ${safeShots}/6 tembakan`}
    >
      {Array.from({ length: 6 }, (_, idx) => {
        const spent = idx < safeShots;
        const lethalSlot = eliminated && idx === safeShots - 1;
        return (
          <span
            key={idx}
            className={`${dotSize} rounded-full border ${
              lethalSlot
                ? 'bg-ym-rose-solid border-ym-ink'
                : spent
                  ? 'bg-ym-accent-solid border-ym-ink'
                  : 'bg-ym-surface border-ym-border'
            }`}
          />
        );
      })}
      <span className="ml-1 font-mono text-[11px] font-bold text-ym-ink tabular-nums">
        {safeShots}/6
      </span>
    </div>
  );
}

