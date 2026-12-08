'use client';

import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import {
  ArrowLeftRight,
  Box,
  Eye,
  Lock,
  Maximize2,
  Minimize2,
  ShieldAlert,
  Square,
  Unlock,
  Volume2,
  VolumeX,
  ZoomIn,
} from 'lucide-react';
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
import { resolveBosPawnId } from '@/lib/games/bos-kaki-lima/pawns';
import type { BosKakiLimaState, BosTileDef } from '@/lib/games/types';
import { proposeBosTrade } from '@/lib/platform/room-service';
import { BosDiceTray } from './BosDiceTray';
import { BosHeroPawn } from './BosHeroPawn';
import { BosTradeModal } from './BosTradeModal';
import { BosUnifiedBoardHud } from './BosUnifiedBoardHud';

interface BosFullBoardViewportProps {
  state: BosKakiLimaState;
  selectedTileIndex: number | null;
  onSelectTile?: (tileIndex: number) => void;
  onCloseTileInspector?: () => void;
  stageMode?: boolean;
  roomId?: string;
  myUid?: string;
  isHost?: boolean;
  isMyTurn?: boolean;
  rollBusy?: boolean;
  onRollDice?: () => void;
  onRunAction?: (fn: () => Promise<void>) => Promise<void>;
  myTahananRumahYears?: number;
}

const STORAGE_BOARD_3D_KEY = 'yukmain:bos:board3d';
const BOARD_3D_EVENT = 'yukmain:bos-board3d-change';

function subscribeBoard3D(callback: () => void) {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('storage', callback);
  window.addEventListener(BOARD_3D_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(BOARD_3D_EVENT, callback);
  };
}

function getBoard3DSnapshot() {
  if (typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(STORAGE_BOARD_3D_KEY) !== '0';
  } catch {
    return true;
  }
}

function subscribeReducedMotion(callback: () => void) {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {};
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  mq.addEventListener('change', callback);
  return () => mq.removeEventListener('change', callback);
}

function getReducedMotionSnapshot() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const getTrueSnapshot = () => true;
const getFalseSnapshot = () => false;

function getTileSurfaceTone(tile: BosTileDef): string {
  switch (tile.kind) {
    case 'cfd':
      return 'bg-[#166534]/15 dark:bg-[#14352B] border-[#166534]/65 dark:border-[#34D399]/60';
    case 'lapas':
      return 'bg-[#D1CCDC] dark:bg-[#282E42] border-[#424C55]/65 dark:border-[#64748B]';
    case 'parkir_gratis':
      return 'bg-[#6E514A]/15 dark:bg-[#382C1E] border-[#6E514A]/65 dark:border-[#F59E0B]/60';
    case 'satpol_pp':
      return 'bg-[#9F1239]/15 dark:bg-[#3E1E2C] border-[#9F1239]/70 dark:border-[#FB7185]/70';
    case 'kena_palak':
    case 'pajak_penghasilan':
      return 'bg-[#9F1239]/10 dark:bg-[#37222D] border-[#9F1239]/45 dark:border-[#FB7185]/45';
    case 'nasib':
      return 'bg-[#5B4670]/15 dark:bg-[#2B2145] border-[#5B4670]/50 dark:border-[#C4B5FD]/55';
    case 'rejeki':
      return 'bg-[#2C5968]/15 dark:bg-[#172F46] border-[#2C5968]/50 dark:border-[#38BDF8]/55';
    case 'transport':
      return 'bg-[#D1CCDC]/90 dark:bg-[#1E2942] border-[#6E514A]/65 dark:border-[#38BDF8]/55';
    default:
      return 'bg-ym-bg dark:bg-ym-elevated border-ym-border/60';
  }
}

function getClusterOffset(idx: number, total: number): { dxPct: number; dyPct: number } {
  if (total <= 1) return { dxPct: 0, dyPct: 0 };
  if (total === 2) {
    return idx === 0 ? { dxPct: -1.4, dyPct: 0.4 } : { dxPct: 1.4, dyPct: -0.4 };
  }
  const angle = (idx / total) * Math.PI * 2 - Math.PI / 2;
  const rx = total <= 4 ? 1.75 : 2.15;
  const ry = total <= 4 ? 1.35 : 1.65;
  return {
    dxPct: Math.cos(angle) * rx,
    dyPct: Math.sin(angle) * ry,
  };
}

export function BosFullBoardViewport({
  state,
  selectedTileIndex,
  onSelectTile,
  onCloseTileInspector,
  stageMode = false,
  roomId = '',
  myUid = '',
  isHost = false,
  isMyTurn = false,
  rollBusy = false,
  onRollDice,
  onRunAction,
  myTahananRumahYears = 0,
}: BosFullBoardViewportProps) {
  const [cameraMode, setCameraMode] = useState<'auto' | 'overview'>('overview');
  const [isDragging, setIsDragging] = useState(false);
  const [sfxOn, setSfxOn] = useState(true);
  const [tradeModalOpen, setTradeModalOpen] = useState(false);
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [animState, setAnimState] = useState<{
    rollId: string;
    uid: string;
    pos: number;
    stepNum: number;
    diceRolling: boolean;
  } | null>(null);
  const [completedRollId, setCompletedRollId] = useState<string | null>(null);

  const stored3D = useSyncExternalStore(
    subscribeBoard3D,
    getBoard3DSnapshot,
    getTrueSnapshot,
  );
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getFalseSnapshot,
  );
  const is3D = stored3D;

  const handleToggle3D = () => {
    const next = !stored3D;
    try {
      window.localStorage.setItem(STORAGE_BOARD_3D_KEY, next ? '1' : '0');
      window.dispatchEvent(new Event(BOARD_3D_EVENT));
    } catch {
      // Ignore storage errors
    }
  };

  const dragRef = useRef<{ dragging: boolean; lastX: number; lastY: number }>({
    dragging: false,
    lastX: 0,
    lastY: 0,
  });
  const lastRollIdRef = useRef<string | null>(null);

  // Synchronized in-board dice tumble -> goofy step-by-step pawn hops
  useEffect(() => {
    const roll = state.lastRoll;
    if (!roll || roll.rollId === lastRollIdRef.current) {
      return;
    }
    lastRollIdRef.current = roll.rollId;
    if (reducedMotion) {
      return;
    }

    const path = roll.pathTiles;
    const timers: number[] = [];
    let cancelled = false;

    // 1) Keep pawn at fromPos while dice tumble in the center arena
    timers.push(
      window.setTimeout(() => {
        if (cancelled) return;
        setAnimState({
          rollId: roll.rollId,
          uid: roll.actorUid,
          pos: roll.fromPos,
          stepNum: 0,
          diceRolling: true,
        });
      }, 0),
    );

    if (path.length === 0) {
      timers.push(
        window.setTimeout(() => {
          if (!cancelled) {
            setAnimState(null);
            setCompletedRollId(roll.rollId);
          }
        }, 580),
      );
      return () => {
        cancelled = true;
        timers.forEach((id) => window.clearTimeout(id));
      };
    }

    const diceSettleMs = 560;
    const stepMs = path.length > 8 ? 145 : 175;

    path.forEach((tile, idx) => {
      const t = window.setTimeout(() => {
        if (cancelled) return;
        setAnimState({
          rollId: roll.rollId,
          uid: roll.actorUid,
          pos: tile,
          stepNum: idx + 1,
          diceRolling: false,
        });
      }, diceSettleMs + idx * stepMs);
      timers.push(t);
    });

    const endTimer = window.setTimeout(() => {
      if (!cancelled) {
        setAnimState(null);
        setCompletedRollId(roll.rollId);
      }
    }, diceSettleMs + path.length * stepMs + 220);
    timers.push(endTimer);

    return () => {
      cancelled = true;
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [state.lastRoll, reducedMotion]);

  const roll = state.lastRoll;
  const activeAnim = useMemo(() => {
    const currentRollId = roll?.rollId ?? null;
    if (animState && animState.rollId === currentRollId) {
      return animState;
    }
    if (roll && !reducedMotion && completedRollId !== roll.rollId) {
      return {
        rollId: roll.rollId,
        uid: roll.actorUid,
        pos: roll.fromPos,
        stepNum: 0,
        diceRolling: true,
      };
    }
    return null;
  }, [animState, roll, reducedMotion, completedRollId]);
  const activeFocusUid = activeAnim ? activeAnim.uid : state.currentTurnUid;
  const focusTile = activeAnim
    ? activeAnim.pos
    : (state.playersByUid[activeFocusUid]?.position ?? 0);

  const cam = useMemo(() => {
    if (cameraMode === 'overview') {
      return { txPercent: 0, tyPercent: 0, scale: 1 };
    }
    if (activeAnim?.diceRolling) {
      return { txPercent: 0, tyPercent: 0, scale: 1.08 };
    }
    if (activeAnim) {
      return computeZoomCameraTransform(focusTile, 1.82);
    }
    if (state.phase === 'ROLL') {
      return { txPercent: 0, tyPercent: 0, scale: 1.08 };
    }
    return computeZoomCameraTransform(focusTile, 1.82);
  }, [cameraMode, focusTile, activeAnim, state.phase]);

  const ownedStalls = countOwnedStalls(state.ownersByTile);
  const patunganUnlocked = areAll22StallsOwned(state.ownersByTile);

  const { turnOrder, playersByUid } = state;

  // Group living pawns per tile for clean cluster offsets on the GPU overlay
  const pawnOverlays = useMemo(() => {
    const grouped: Record<number, BosKakiLimaState['playersByUid'][string][]> = {};
    const orderIndexByUid: Record<string, number> = {};

    turnOrder.forEach((uid, i) => {
      orderIndexByUid[uid] = i;
      const p = playersByUid[uid];
      if (!p || p.isBankrupt) return;
      const pos =
        activeAnim && activeAnim.uid === uid ? activeAnim.pos : p.position;
      if (!grouped[pos]) grouped[pos] = [];
      grouped[pos].push(p);
    });

    const result: Array<{
      player: BosKakiLimaState['playersByUid'][string];
      pawnId: ReturnType<typeof resolveBosPawnId>;
      xPercent: number;
      yPercent: number;
      isHopping: boolean;
      hopStepKey: number;
      isTurn: boolean;
      zIndex: number;
    }> = [];

    for (const [posStr, list] of Object.entries(grouped)) {
      const pos = Number(posStr);
      const base = getTileGridCoord(pos);
      list.forEach((player, idx) => {
        const offset = getClusterOffset(idx, list.length);
        const isHopping =
          Boolean(activeAnim && activeAnim.uid === player.uid && activeAnim.stepNum > 0);
        const isTurn =
          player.uid === state.currentTurnUid && state.phase !== 'GAME_OVER';
        result.push({
          player,
          pawnId: player.pawnId ?? resolveBosPawnId(undefined, orderIndexByUid[player.uid] ?? 0),
          xPercent: base.xPercent + offset.dxPct,
          yPercent: base.yPercent + offset.dyPct,
          isHopping,
          hopStepKey: isHopping && activeAnim ? activeAnim.stepNum : 0,
          isTurn,
          zIndex: isHopping ? 45 : isTurn ? 35 : 22 + idx,
        });
      });
    }

    return result;
  }, [turnOrder, playersByUid, activeAnim, state.currentTurnUid, state.phase]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (cameraMode === 'overview') return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, input, a, [data-no-pan="true"]')) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is unsupported
    }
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
  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.dragging) return;
    dragRef.current.dragging = false;
    setIsDragging(false);
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore pointer capture release errors
    }
  };

  const activeFocusTileDef = BOS_BOARD_TILES[focusTile];
  const tiltDeg = is3D ? (cameraMode === 'auto' ? 12 : 19) : 0;

  const myPlayer = myUid ? (state.playersByUid[myUid] ?? null) : null;
  const activeSolventCount = Object.values(state.playersByUid).filter(
    (p) => !p.isBankrupt,
  ).length;
  const canOpenTrade = Boolean(
    !stageMode &&
      roomId &&
      myUid &&
      state.phase !== 'GAME_OVER' &&
      state.phase !== 'BANKRUPTCY_RECOVERY' &&
      state.phase !== 'PROPERTY_AUCTION' &&
      state.phase !== 'SAKTI_AUCTION' &&
      myPlayer &&
      !myPlayer.isBankrupt &&
      activeSolventCount >= 2 &&
      !state.pendingTrade,
  );

  const handleProposeTrade = async (params: {
    targetUid: string;
    offeredCash: number;
    offeredTileIndices: number[];
    requestedCash: number;
    requestedTileIndices: number[];
  }) => {
    await proposeBosTrade({
      roomId,
      actorUid: myUid,
      ...params,
    });
  };

  return (
    <div className="space-y-2.5">
      {/* Camera + 2D/3D + Trade Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2 text-xs text-ym-secondary min-w-0">
          <Eye className="w-3.5 h-3.5 text-ym-accent shrink-0" />
          <span className="truncate">
            Fokus:{' '}
            <strong className="text-ym-ink">
              #{activeFocusTileDef.number} {activeFocusTileDef.name}
            </strong>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {canOpenTrade && (
            <button
              type="button"
              disabled={rollBusy}
              onClick={() => setTradeModalOpen(true)}
              className="px-2.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap bg-ym-accent-solid hover:opacity-90 disabled:opacity-45 text-ym-on-accent cursor-pointer disabled:cursor-not-allowed transition-all"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>Tukar Lapak/Kas</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setSfxOn((v) => !v)}
            aria-pressed={sfxOn}
            title={sfxOn ? 'Matikan suara dadu' : 'Nyalakan suara dadu'}
            className="px-2 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center justify-center bg-ym-bg dark:bg-ym-elevated border border-ym-border/55 text-ym-secondary hover:text-ym-ink cursor-pointer transition-colors"
          >
            {sfxOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={handleToggle3D}
            aria-pressed={is3D}
            title={is3D ? 'Beralih ke Papan 2D Datar' : 'Beralih ke Papan 3D Ringan'}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap border cursor-pointer transition-colors ${
              is3D
                ? 'bg-ym-emerald-solid border-ym-emerald-solid text-ym-on-emerald'
                : 'bg-ym-bg dark:bg-ym-elevated border-ym-border/55 text-ym-secondary hover:text-ym-ink'
            }`}
          >
            {is3D ? <Box className="w-3.5 h-3.5" /> : <Square className="w-3.5 h-3.5" />}
            <span>{is3D ? '3D' : '2D'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setCameraMode('overview');
              setPanOffset({ x: 0, y: 0 });
            }}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors ${
              cameraMode === 'overview'
                ? 'bg-ym-cta text-ym-cta-ink'
                : 'bg-ym-bg dark:bg-ym-elevated border border-ym-border/55 text-ym-secondary hover:text-ym-ink'
            }`}
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>Papan Penuh</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setCameraMode('auto');
              setPanOffset({ x: 0, y: 0 });
            }}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors ${
              cameraMode === 'auto'
                ? 'bg-ym-cta text-ym-cta-ink'
                : 'bg-ym-bg dark:bg-ym-elevated border border-ym-border/55 text-ym-secondary hover:text-ym-ink'
            }`}
          >
            <ZoomIn className="w-3.5 h-3.5" />
            <span>Ikuti Pion</span>
          </button>

          {cameraMode === 'auto' && (panOffset.x !== 0 || panOffset.y !== 0) && (
            <button
              type="button"
              onClick={() => setPanOffset({ x: 0, y: 0 })}
              className="px-2 py-1.5 rounded-lg bg-ym-bg dark:bg-ym-elevated border border-ym-border/55 text-xs text-ym-ink hover:bg-ym-surface cursor-pointer"
              aria-label="Reset posisi kamera"
            >
              <Minimize2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {tradeModalOpen && canOpenTrade && (
        <BosTradeModal
          open
          onClose={() => setTradeModalOpen(false)}
          state={state}
          myUid={myUid}
          onProposeTrade={handleProposeTrade}
        />
      )}

      {/* Dual-Plane Board Viewport: Layer 1 (Board + 3D Slab + Pawns) & Layer 2 (Flat Un-Tilted HUD) */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className={`relative w-full aspect-square rounded-2xl bg-ym-surface/65 border border-ym-border/60 overflow-hidden select-none ${
          cameraMode === 'auto' ? 'touch-none cursor-grab active:cursor-grabbing' : ''
        }`}
      >
        {/* LAYER 1: Camera Pan/Zoom + Isolated Perspective 3D Slab */}
        <div
          style={{
            transform: `translate3d(${panOffset.x}px, ${panOffset.y}px, 0) translate(${cam.txPercent}%, ${cam.tyPercent}%) scale(${cam.scale})`,
            transformOrigin: '50% 50%',
            transition: isDragging
              ? 'none'
              : 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
          className={`absolute inset-0 z-10 ${is3D ? 'p-2 sm:p-4 pb-3 sm:pb-5' : 'p-1.5 sm:p-2.5'}`}
        >
          <div
            style={{ perspective: is3D ? '1200px' : undefined }}
            className="w-full h-full"
          >
            {/* Positive-Z 3D Tabletop Slab (all points strictly z > 0 for clean Brave/Chromium clicks) */}
            <div
              style={{
                transform: is3D
                  ? `translate3d(0, 0, 120px) rotateX(${tiltDeg}deg) scale(${cameraMode === 'auto' ? 0.85 : 0.83})`
                  : undefined,
                transformOrigin: '50% 50%',
                transformStyle: is3D ? 'preserve-3d' : undefined,
                transition: 'transform 320ms cubic-bezier(0.16, 1, 0.3, 1)',
              }}
              className={`relative w-full h-full rounded-2xl p-2 sm:p-3 bg-[#E9DFEA] dark:bg-[#181E34] border-2 border-ym-border ${
                is3D
                  ? 'shadow-[0_18px_36px_rgba(61,44,46,0.28),0_10px_0_#6E514A] dark:shadow-[0_18px_36px_rgba(0,0,0,0.55),0_10px_0_#0F172A]'
                  : 'shadow-xl'
              }`}
            >
              {/* Asymmetric 11x11 Full Board Grid (Corners 1.35fr, Edges 1fr) */}
              <div
                style={{
                  gridTemplateColumns: '1.35fr repeat(9, 1fr) 1.35fr',
                  gridTemplateRows: '1.35fr repeat(9, 1fr) 1.35fr',
                }}
                className="relative w-full h-full grid gap-[3px] sm:gap-[4px] bg-ym-surface"
              >
              {BOS_BOARD_TILES.map((tile) => {
                const coord = getTileGridCoord(tile.index);
                const own = state.ownersByTile[String(tile.index)];
                const owner = own ? state.playersByUid[own.ownerUid] : null;
                const district = tile.district ? BOS_DISTRICT_META[tile.district] : null;
                const isSelected = selectedTileIndex === tile.index;
                const isFocus = focusTile === tile.index;
                const isCorner = coord.edge === 'corner';

                const tileBgStyle = district
                  ? {
                      borderColor: district.borderHex,
                    }
                  : {};

                return (
                  <button
                    key={tile.index}
                    type="button"
                    onClick={() => onSelectTile?.(tile.index)}
                    style={{
                      gridColumnStart: coord.col + 1,
                      gridRowStart: coord.row + 1,
                      ...tileBgStyle,
                    }}
                    title={`${tile.name} (${tile.city})`}
                    className={`relative flex flex-col justify-between p-1.5 sm:p-2 text-left rounded-lg border-2 overflow-hidden transition-all cursor-pointer ${
                      district ? 'bg-ym-bg dark:bg-ym-elevated' : getTileSurfaceTone(tile)
                    } ${
                      isSelected
                        ? 'ring-4 ring-ym-cyan z-20 scale-[1.03]'
                        : isFocus
                          ? 'ring-4 ring-ym-accent z-20 scale-[1.03]'
                          : 'hover:brightness-95 hover:z-10'
                    } ${own?.mortgaged ? 'opacity-55' : ''}`}
                  >
                    {/* Top colored district ribbon for tactile board clarity */}
                    {district && (
                      <span
                        aria-hidden="true"
                        style={{ backgroundColor: district.borderHex }}
                        className="absolute inset-x-0 top-0 h-1 sm:h-1.5"
                      />
                    )}

                    {/* Upgrade level indicators (mini stalls) */}
                    {own && own.level > 0 && (
                      <div className="absolute top-1.5 right-1 flex items-center gap-0.5 bg-ym-cta px-1 py-0.5 rounded border border-ym-border z-10">
                        {Array.from({ length: Math.min(4, own.level) }).map((_, lvlIdx) => (
                          <span
                            key={lvlIdx}
                            className="w-1.5 h-1.5 rounded-[1px] bg-ym-cta-ink"
                          />
                        ))}
                      </div>
                    )}

                    {/* District Area Label watermark */}
                    {district && (
                      <span
                        className="mt-0.5 text-[6.5px] sm:text-[8px] font-bold uppercase tracking-wider text-ym-secondary truncate"
                      >
                        {district.label}
                      </span>
                    )}

                    {/* Readable Name */}
                    <div className={`min-w-0 flex-1 flex flex-col justify-center leading-snug ${district ? 'mt-0.5' : 'mt-1.5'}`}>
                      <span
                        className={`font-bold text-ym-ink line-clamp-2 leading-[1.15] ${
                          isCorner
                            ? 'text-[10px] sm:text-[14px]'
                            : 'text-[9px] sm:text-[12px]'
                        }`}
                      >
                        {tile.name}
                      </span>
                    </div>

                    {/* Bottom Price & Owner Marker */}
                    <div className="flex items-center justify-between gap-1 mt-1 pt-1 border-t border-ym-border/30">
                      {tile.price ? (
                        <span className="text-[8px] sm:text-[11px] font-mono-tabular font-extrabold text-ym-accent truncate">
                          {formatRupiahShort(tile.price).replace('Rp ', '')}
                        </span>
                      ) : (
                        <span className="text-[8px] sm:text-[10px] text-ym-secondary truncate font-semibold">
                          {tile.city}
                        </span>
                      )}

                      {owner && (
                        <span
                          style={{ backgroundColor: owner.avatarColor }}
                          className="w-3.5 h-3.5 sm:w-5 sm:h-5 rounded-full border-2 border-ym-ink shrink-0 flex items-center justify-center text-[8px] font-black text-white shadow-sm"
                        >
                          {own && own.level > 0 ? own.level : ''}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}

              {/* Monas Center Board Arena: In-Board Dice Throw + Dana Patungan + Turn Status */}
              <div
                style={{
                  gridColumnStart: 2,
                  gridColumnEnd: 11,
                  gridRowStart: 2,
                  gridRowEnd: 11,
                }}
                className="rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/60 p-2 sm:p-4 flex flex-col items-center justify-between text-center overflow-hidden"
              >
                {/* Header: Year & Active Bos */}
                <div className="space-y-0.5 w-full">
                  <p className="text-[9px] sm:text-xs font-bold text-ym-accent tracking-wide">
                    Tahun Ke-{state.currentYear} · Papan Nusantara
                  </p>
                  <p className="text-[9px] sm:text-xs text-ym-secondary truncate">
                    Giliran:{' '}
                    <strong className="text-ym-ink">{state.currentTurnName}</strong>
                  </p>
                </div>

                {/* IN-BOARD DICE THROW ARENA */}
                <div className="w-full max-w-[330px] my-auto py-1">
                  <BosDiceTray
                    diceVariant={state.settings.diceVariant}
                    diceCount={state.settings.diceCount}
                    enableSpecialDice={state.settings.enableSpecialDice}
                    lastRoll={state.lastRoll}
                    inBoard
                    reserveRollSlot={!stageMode && state.phase === 'ROLL' && isMyTurn && activeAnim === null}
                    sfxOn={sfxOn}
                    reducedMotion={reducedMotion}
                    tahananRumahYears={myTahananRumahYears}
                  />
                </div>

                {/* Bottom Pot Badge + Latest Action Ticker */}
                <div className="w-full max-w-[330px] space-y-1 sm:space-y-1.5">
                  <div className="rounded-lg bg-ym-surface/80 border border-ym-border/60 px-2.5 py-1.5 sm:px-3 sm:py-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-[9px] sm:text-[11px] font-semibold text-ym-accent min-w-0">
                      {patunganUnlocked ? (
                        <Unlock className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-ym-emerald shrink-0" />
                      ) : (
                        <Lock className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-ym-dim shrink-0" />
                      )}
                      <span className="truncate">
                        Dana Patungan ({patunganUnlocked ? 'Terbuka' : `${ownedStalls}/22`})
                      </span>
                    </div>
                    <span className="font-mono-tabular text-[11px] sm:text-sm font-black text-ym-ink shrink-0">
                      {formatRupiahShort(state.potDanaPatungan)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[8.5px] sm:text-[10.5px] text-ym-dim px-0.5">
                    <span className="truncate text-ym-secondary font-medium">
                      {state.eventLog[0] ?? 'Selamat berjualan di Papan Nusantara!'}
                    </span>
                    <span className="inline-flex items-center gap-1 text-ym-rose font-semibold shrink-0">
                      <ShieldAlert className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                      <span>#31</span>
                    </span>
                  </div>
                </div>
              </div>

              {/* GPU-Composited Character Standee Pawn Overlay Layer */}
              <div
                aria-hidden="true"
                style={{ transformStyle: is3D ? 'preserve-3d' : undefined }}
                className="absolute inset-0 pointer-events-none z-20"
              >
                {pawnOverlays.map((item) => (
                  <div
                    key={item.player.uid}
                    style={{
                      left: `${item.xPercent}%`,
                      top: `${item.yPercent}%`,
                      zIndex: item.zIndex,
                      transform: 'translate3d(-50%, -62%, 0)',
                      transformStyle: is3D ? 'preserve-3d' : undefined,
                      transition:
                        'left 155ms cubic-bezier(0.22, 1, 0.36, 1), top 155ms cubic-bezier(0.22, 1, 0.36, 1)',
                    }}
                    className="absolute will-change-transform"
                  >
                    <BosHeroPawn
                      pawnId={item.pawnId}
                      displayName={item.player.displayName}
                      avatarColor={item.player.avatarColor}
                      size="xs"
                      isTurn={item.isTurn}
                      tiltedBoard={is3D}
                      tiltAngleDeg={tiltDeg}
                      hopping={item.isHopping}
                      hopStepKey={item.hopStepKey}
                      detained={Boolean(item.player.detention)}
                      tahananRumah={item.player.tahananRumahYears > 0}
                    />
                  </div>
                ))}
              </div>
              </div>
            </div>
          </div>
        </div>

        {/* LAYER 2: Flat Un-Tilted Interactive In-Board HUD (z-30, 100% clickable in Brave/Chromium) */}
        <BosUnifiedBoardHud
          roomId={roomId}
          state={state}
          myUid={myUid}
          isHost={isHost}
          isMyTurn={isMyTurn}
          busy={rollBusy}
          stageMode={stageMode}
          selectedTileIndex={selectedTileIndex}
          isAnimating={activeAnim !== null}
          onCloseTileInspector={onCloseTileInspector}
          onRollDice={onRollDice}
          onRunAction={onRunAction}
        />
      </div>
    </div>
  );
}
