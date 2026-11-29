'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Eye, Lock, Maximize2, Minimize2, ShieldAlert, Unlock, ZoomIn } from 'lucide-react';
import {
  BOS_BOARD_TILES,
  BOS_DISTRICT_META,
  formatRupiahShort,
} from '@/lib/games/bos-kaki-lima/board';
import {
  computeZoomCameraTransform,
  getTileGridCoord,
} from '@/lib/games/bos-kaki-lima/choreography';
import { areAll22StallsOwned, countOwnedStalls } from '@/lib/games/bos-kaki-lima/engine';
import type { BosKakiLimaState, BosTileDef } from '@/lib/games/types';

interface BosFullBoardViewportProps {
  state: BosKakiLimaState;
  selectedTileIndex: number | null;
  onSelectTile?: (tileIndex: number) => void;
  stageMode?: boolean;
}

function getTileSurfaceTone(tile: BosTileDef): string {
  switch (tile.kind) {
    case 'cfd':
      return 'bg-emerald-950/75 border-emerald-500/40';
    case 'lapas':
      return 'bg-slate-900/95 border-slate-500/50';
    case 'parkir_gratis':
      return 'bg-amber-950/75 border-amber-500/45';
    case 'satpol_pp':
      return 'bg-rose-950/80 border-rose-500/50';
    case 'kena_palak':
    case 'pajak_penghasilan':
      return 'bg-rose-950/45 border-rose-500/35';
    case 'nasib':
      return 'bg-violet-950/55 border-violet-500/35';
    case 'rejeki':
      return 'bg-cyan-950/55 border-cyan-500/35';
    case 'transport':
      return 'bg-slate-900/90 border-amber-400/35';
    default:
      return 'bg-[#121A26] border-slate-700/75';
  }
}

export function BosFullBoardViewport({
  state,
  selectedTileIndex,
  onSelectTile,
  stageMode = false,
}: BosFullBoardViewportProps) {
  const [cameraMode, setCameraMode] = useState<'auto' | 'overview'>(
    stageMode ? 'overview' : 'auto',
  );
  const [isDragging, setIsDragging] = useState(false);
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [animOverride, setAnimOverride] = useState<{
    rollId: string;
    uid: string;
    pos: number;
  } | null>(null);

  const dragRef = useRef<{ dragging: boolean; lastX: number; lastY: number }>({
    dragging: false,
    lastX: 0,
    lastY: 0,
  });
  const lastRollIdRef = useRef<string | null>(null);

  // Step-by-step piece + camera movement choreography whenever a new roll lands
  useEffect(() => {
    const roll = state.lastRoll;
    if (!roll || roll.rollId === lastRollIdRef.current) {
      return;
    }
    lastRollIdRef.current = roll.rollId;
    const path = roll.pathTiles;
    if (path.length === 0) {
      return;
    }

    let stepIdx = 0;
    const timer = window.setInterval(() => {
      if (stepIdx < path.length) {
        const tile = path[stepIdx];
        stepIdx++;
        setAnimOverride({ rollId: roll.rollId, uid: roll.actorUid, pos: tile });
      } else {
        window.clearInterval(timer);
        setAnimOverride(null);
      }
    }, 145);

    return () => window.clearInterval(timer);
  }, [state.lastRoll]);

  const currentRollId = state.lastRoll?.rollId ?? null;
  const activeFocusUid = state.currentTurnUid;
  const focusTile =
    animOverride && animOverride.rollId === currentRollId && animOverride.uid === activeFocusUid
      ? animOverride.pos
      : (state.playersByUid[activeFocusUid]?.position ?? 0);

  const cam = useMemo(() => {
    if (cameraMode === 'overview') {
      return { txPercent: 0, tyPercent: 0, scale: 1 };
    }
    return computeZoomCameraTransform(focusTile, 2.05);
  }, [cameraMode, focusTile]);

  const ownedStalls = countOwnedStalls(state.ownersByTile);
  const patunganUnlocked = areAll22StallsOwned(state.ownersByTile);

  const { turnOrder, playersByUid } = state;
  const playersByTile = useMemo(() => {
    const map: Record<number, BosKakiLimaState['playersByUid'][string][]> = {};
    for (const uid of turnOrder) {
      const p = playersByUid[uid];
      if (!p || p.isBankrupt) continue;
      const pos =
        animOverride && animOverride.rollId === currentRollId && animOverride.uid === uid
          ? animOverride.pos
          : p.position;
      if (!map[pos]) map[pos] = [];
      map[pos].push(p);
    }
    return map;
  }, [turnOrder, playersByUid, animOverride, currentRollId]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (cameraMode === 'overview') return;
    dragRef.current = { dragging: true, lastX: e.clientX, lastY: e.clientY };
    setIsDragging(true);
  };
  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.dragging) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
    setPanOffset((prev) => ({
      x: Math.max(-180, Math.min(180, prev.x + dx)),
      y: Math.max(-180, Math.min(180, prev.y + dy)),
    }));
  };
  const handlePointerUp = () => {
    if (!dragRef.current.dragging) return;
    dragRef.current.dragging = false;
    setIsDragging(false);
  };

  const activeFocusTileDef = BOS_BOARD_TILES[focusTile];

  return (
    <div className="space-y-2">
      {/* Camera Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2 text-xs text-slate-300">
          <Eye className="w-3.5 h-3.5 text-amber-400" />
          <span>
            Fokus:{' '}
            <strong className="text-white">
              #{activeFocusTileDef.number} {activeFocusTileDef.name}
            </strong>
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setCameraMode('overview');
              setPanOffset({ x: 0, y: 0 });
            }}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors ${
              cameraMode === 'overview'
                ? 'bg-amber-400 text-slate-950'
                : 'bg-[#121A26] border border-slate-700 text-slate-300 hover:text-white'
            }`}
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>Papan Penuh (1×)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setCameraMode('auto');
              setPanOffset({ x: 0, y: 0 });
            }}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors ${
              cameraMode === 'auto'
                ? 'bg-amber-400 text-slate-950'
                : 'bg-[#121A26] border border-slate-700 text-slate-300 hover:text-white'
            }`}
          >
            <ZoomIn className="w-3.5 h-3.5" />
            <span>Kamera Ikuti (2×)</span>
          </button>
          {cameraMode === 'auto' && (panOffset.x !== 0 || panOffset.y !== 0) && (
            <button
              type="button"
              onClick={() => setPanOffset({ x: 0, y: 0 })}
              className="px-2 py-1.5 rounded-lg bg-[#121A26] border border-slate-700 text-xs text-amber-300 hover:text-white"
            >
              <Minimize2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Clipped 1:1 Board Viewport */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className={`relative w-full aspect-square rounded-2xl bg-[#070B12] border border-slate-800 overflow-hidden select-none ${
          cameraMode === 'auto' ? 'cursor-grab active:cursor-grabbing' : ''
        }`}
      >
        <div
          style={{
            transform: `translate3d(${panOffset.x}px, ${panOffset.y}px, 0) translate(${cam.txPercent}%, ${cam.tyPercent}%) scale(${cam.scale})`,
            transformOrigin: '50% 50%',
            transition: isDragging
              ? 'none'
              : 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
          className="w-full h-full p-1.5"
        >
          {/* 11x11 Full Board Grid */}
          <div className="relative w-full h-full grid grid-cols-11 grid-rows-11 gap-[2px] bg-[#090E16]">
            {BOS_BOARD_TILES.map((tile) => {
              const coord = getTileGridCoord(tile.index);
              const own = state.ownersByTile[String(tile.index)];
              const owner = own ? state.playersByUid[own.ownerUid] : null;
              const district = tile.district ? BOS_DISTRICT_META[tile.district] : null;
              const occupants = playersByTile[tile.index] ?? [];
              const isSelected = selectedTileIndex === tile.index;
              const isFocus = focusTile === tile.index;

              return (
                <button
                  key={tile.index}
                  type="button"
                  onClick={() => onSelectTile?.(tile.index)}
                  style={{
                    gridColumnStart: coord.col + 1,
                    gridRowStart: coord.row + 1,
                  }}
                  title={`#${tile.number} ${tile.name} (${tile.city})`}
                  className={`relative flex flex-col justify-between p-[2px] sm:p-1 text-left rounded-[3px] border overflow-hidden transition-opacity ${getTileSurfaceTone(
                    tile,
                  )} ${
                    isSelected
                      ? 'ring-2 ring-cyan-400 z-10'
                      : isFocus
                        ? 'ring-2 ring-amber-400 z-10'
                        : 'hover:brightness-125'
                  } ${own?.mortgaged ? 'opacity-55' : ''}`}
                >
                  {/* District Color Band */}
                  {district && (
                    <div
                      style={{ backgroundColor: district.headerBg }}
                      className="h-1 sm:h-1.5 w-full rounded-[1px] shrink-0"
                    />
                  )}

                  {/* Tile Number & Name */}
                  <div className="min-w-0 flex-1 flex flex-col justify-center leading-none mt-0.5">
                    <span className="text-[6px] sm:text-[7px] font-mono-tabular text-slate-400">
                      #{tile.number}
                    </span>
                    <span className="text-[6px] sm:text-[8px] font-semibold text-slate-100 line-clamp-2 leading-[1.08] mt-[1px]">
                      {tile.name}
                    </span>
                  </div>

                  {/* Price / Upgrade Level / Owner Dot */}
                  <div className="flex items-center justify-between gap-0.5 mt-0.5">
                    {tile.price ? (
                      <span className="text-[5.5px] sm:text-[7px] font-mono-tabular text-amber-300/90 truncate">
                        {formatRupiahShort(tile.price).replace('Rp ', '')}
                      </span>
                    ) : (
                      <span className="text-[5.5px] sm:text-[7px] text-slate-500 truncate">
                        {tile.city}
                      </span>
                    )}

                    {owner && (
                      <span
                        style={{ backgroundColor: owner.avatarColor }}
                        className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full border border-white/80 shrink-0 flex items-center justify-center text-[5px] font-bold text-slate-950"
                      >
                        {own && own.level > 0 ? own.level : ''}
                      </span>
                    )}
                  </div>

                  {/* Player Pawns on Tile */}
                  {occupants.length > 0 && (
                    <div className="absolute inset-x-0.5 bottom-0.5 flex flex-wrap items-center justify-center gap-0.5 pointer-events-none">
                      {occupants.map((occ) => (
                        <span
                          key={occ.uid}
                          style={{ backgroundColor: occ.avatarColor }}
                          className={`w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 rounded-full border-2 ${
                            occ.uid === state.currentTurnUid
                              ? 'border-white scale-110 shadow-[0_0_8px_rgba(255,255,255,0.8)]'
                              : 'border-slate-950'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </button>
              );
            })}

            {/* Monas Center Board Field: Dana Patungan, Tahun & Turn Feed */}
            <div
              style={{
                gridColumnStart: 2,
                gridColumnEnd: 11,
                gridRowStart: 2,
                gridRowEnd: 11,
              }}
              className="rounded-xl bg-[#0D1420] border border-slate-800/90 p-3 sm:p-5 flex flex-col items-center justify-between text-center overflow-hidden"
            >
              <div className="space-y-0.5">
                <p className="text-[9px] sm:text-xs font-semibold text-amber-400 tracking-wide">
                  Tahun Ke-{state.currentYear} · Bos Kaki Lima Nusantara
                </p>
                <p className="text-[9px] sm:text-xs text-slate-400">
                  Giliran:{' '}
                  <strong className="text-white">{state.currentTurnName}</strong>
                </p>
              </div>

              {/* Center Pot: Dana Patungan */}
              <div className="w-full max-w-[260px] rounded-xl bg-[#131C2B] border border-amber-500/35 px-3 py-2.5 sm:py-3.5 space-y-1">
                <div className="flex items-center justify-center gap-1.5 text-[10px] sm:text-xs font-semibold text-amber-300">
                  {patunganUnlocked ? (
                    <Unlock className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-slate-400" />
                  )}
                  <span>Pot Dana Patungan (#21)</span>
                </div>
                <p className="font-mono-tabular text-sm sm:text-xl font-bold text-white">
                  {formatRupiahShort(state.potDanaPatungan)}
                </p>
                <p className="text-[9px] sm:text-[11px] text-slate-400">
                  {patunganUnlocked
                    ? 'Terbuka! Semua 22 lapak terjual'
                    : `Terkunci (${ownedStalls}/22 lapak terisi)`}
                </p>
              </div>

              {/* Latest Action Ticker & Satpol Note */}
              <div className="w-full max-w-[300px] space-y-1">
                {state.eventLog[0] && (
                  <p className="text-[9px] sm:text-xs text-slate-300 line-clamp-2 leading-snug">
                    {state.eventLog[0]}
                  </p>
                )}
                <div className="flex items-center justify-center gap-2 text-[9px] sm:text-[10px] text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <ShieldAlert className="w-3 h-3 text-rose-400" />
                    <span>#31 Satpol-PP (1 Thn)</span>
                  </span>
                  <span>·</span>
                  <span>#11 Lapas (3 Thn)</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
