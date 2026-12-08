'use client';

import React, { useMemo, useSyncExternalStore } from 'react';
import { Coffee, Flame, Lock, Store, Utensils } from 'lucide-react';
import { getBosPawnArtworkUrl } from '@/lib/games/bos-kaki-lima/pawn-art';
import type { BosPawnId } from '@/lib/games/types';

const subscribeNoop = () => () => {};
const getClientTrue = () => true;
const getServerFalse = () => false;

export interface BosHeroPawnProps {
  pawnId?: BosPawnId;
  displayName?: string;
  avatarColor?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  isTurn?: boolean;
  tiltedBoard?: boolean;
  hopping?: boolean;
  hopStepKey?: number;
  detained?: boolean;
  tahananRumah?: boolean;
  showInitialBadge?: boolean;
  title?: string;
  tiltAngleDeg?: number;
}

const SIZE_PRESETS = {
  xs: {
    box: 'w-7 h-8 sm:w-9 sm:h-10',
    pedestal: 'w-6 h-2 sm:w-8 sm:h-2.5',
    shadow: 'w-6 h-1.5',
    badge: 'text-[8px] w-3.5 h-3.5',
  },
  sm: {
    box: 'w-9 h-10 sm:w-11 sm:h-12',
    pedestal: 'w-8 h-2.5 sm:w-10 sm:h-2.5',
    shadow: 'w-8 h-2',
    badge: 'text-[9px] w-4 h-4',
  },
  md: {
    box: 'w-12 h-13',
    pedestal: 'w-10 h-3',
    shadow: 'w-9 h-2',
    badge: 'text-[9px] w-4 h-4',
  },
  lg: {
    box: 'w-14 h-15',
    pedestal: 'w-12 h-3',
    shadow: 'w-11 h-2.5',
    badge: 'text-[10px] w-5 h-5',
  },
} as const;

function FallbackPawnIcon({ pawnId }: { pawnId: BosPawnId }) {
  if (pawnId === 'kopi') return <Coffee className="w-3.5 h-3.5 text-white" />;
  if (pawnId === 'sate') return <Flame className="w-3.5 h-3.5 text-white" />;
  if (pawnId === 'padang' || pawnId === 'bakso') {
    return <Utensils className="w-3.5 h-3.5 text-white" />;
  }
  return <Store className="w-3.5 h-3.5 text-white" />;
}

export function BosHeroPawn({
  pawnId = 'bakso',
  displayName = '',
  avatarColor = '#F59E0B',
  size = 'sm',
  isTurn = false,
  tiltedBoard = false,
  hopping = false,
  hopStepKey = 0,
  detained = false,
  tahananRumah = false,
  showInitialBadge = true,
  title,
  tiltAngleDeg = 19,
}: BosHeroPawnProps) {
  const isClient = useSyncExternalStore(subscribeNoop, getClientTrue, getServerFalse);
  const artUrl = useMemo(() => {
    if (!isClient) return '';
    return getBosPawnArtworkUrl(pawnId, avatarColor);
  }, [isClient, pawnId, avatarColor]);

  const preset = SIZE_PRESETS[size];
  const initial = displayName.trim().slice(0, 1).toUpperCase();
  const hopClass = hopping
    ? hopStepKey % 2 === 0
      ? 'bos-hop-even'
      : 'bos-hop-odd'
    : isTurn
      ? 'bos-idle-bob'
      : '';

  return (
    <div
      title={title}
      className={`relative inline-flex flex-col items-center justify-end select-none ${preset.box}`}
      style={{
        transformStyle: tiltedBoard ? 'preserve-3d' : undefined,
        transform: tiltedBoard ? `rotateX(-${tiltAngleDeg}deg) translate3d(0, -3px, 0)` : undefined,
        transition: 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1)',
      }}
    >
      {/* Grounded contact shadow (pure transform + opacity, zero blur for mobile GPU speed) */}
      <span
        key={hopping ? `sh-${hopStepKey}` : 'sh-idle'}
        aria-hidden="true"
        className={`absolute bottom-0 rounded-full bg-[#3D2C2E]/35 dark:bg-black/50 ${preset.shadow} ${
          hopping ? 'bos-shadow-hop' : 'opacity-75'
        }`}
      />

      {/* Active turn beacon ring on pedestal */}
      {isTurn && (
        <span
          aria-hidden="true"
          className="absolute -bottom-0.5 w-8 h-3 sm:w-10 sm:h-3.5 rounded-full ring-2 ring-ym-ink pointer-events-none"
        />
      )}

      {/* Detailed character standee figure with goofy hop animation */}
      <div
        key={hopping ? `hop-${hopStepKey}` : 'idle'}
        className={`relative z-10 w-full h-[88%] flex items-end justify-center will-change-transform ${hopClass}`}
      >
        {artUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={artUrl}
            alt={displayName ? `Pion ${displayName}` : `Pion ${pawnId}`}
            referrerPolicy="no-referrer"
            draggable={false}
            className="w-full h-full object-contain"
          />
        ) : (
          <div
            className="w-6 h-6 rounded-full border border-ym-ink/40 flex items-center justify-center"
            style={{ backgroundColor: avatarColor }}
          >
            <FallbackPawnIcon pawnId={pawnId} />
          </div>
        )}
      </div>

      {/* Tactile wooden/brass pedestal base */}
      <div
        className={`relative z-0 -mt-1.5 rounded-full border border-[#6E514A] bg-gradient-to-b from-[#8E5A34] to-[#4F2D15] flex items-center justify-center ${preset.pedestal}`}
      >
        <span
          aria-hidden="true"
          className="w-[74%] h-[45%] rounded-full opacity-95"
          style={{ backgroundColor: avatarColor }}
        />
      </div>

      {/* Initial badge for instant multi-player recognition */}
      {showInitialBadge && initial && (
        <span
          className={`absolute -top-0.5 -right-0.5 z-20 rounded-full border border-ym-bg font-black text-white flex items-center justify-center shadow-sm ${preset.badge}`}
          style={{ backgroundColor: avatarColor }}
        >
          {initial}
        </span>
      )}

      {/* Compact Detention / Tahanan Rumah badge */}
      {detained && (
        <span
          aria-hidden="true"
          className="absolute -top-0.5 -left-0.5 z-20 rounded-full bg-ym-rose-solid border border-ym-bg p-0.5 shadow-sm"
        >
          <Lock className="w-2.5 h-2.5 text-ym-on-rose" />
        </span>
      )}
      {!detained && tahananRumah && (
        <span
          aria-hidden="true"
          className="absolute -top-0.5 -left-0.5 z-20 rounded-full bg-ym-accent-solid border border-ym-bg px-1 text-[7px] font-bold text-ym-on-accent shadow-sm"
        >
          -3
        </span>
      )}
    </div>
  );
}
