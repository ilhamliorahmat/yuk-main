'use client';

import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpRight,
  Box,
  Coins,
  Crown,
  Square,
  Store,
  Swords,
  TriangleAlert,
} from 'lucide-react';
import {
  evaluateUlarSnakePct,
  getChoreographyFromState,
  getSnakeControlPoints,
  getUlarRollSignature,
  getUlarTileCoord,
} from '@/lib/games/ular-tangga/choreography';
import {
  getActiveSnakesForScenario,
  getUlarScenarioPack,
} from '@/lib/games/ular-tangga/packs';
import { useTheme } from '@/hooks/use-theme';
import type { UlarHeroState, UlarTanggaState } from '@/lib/games/types';
import { UlarHeroPawn } from './UlarHeroPawn';

interface UlarTanggaBoardProps {
  state?: UlarTanggaState | null;
  scenarioId?: string;
  boardMode?: 'standar' | 'brutal';
  compact?: boolean;
}

const STORAGE_BOARD_3D_KEY = 'yukmain:ular:board3d';

const LIGHT_ART_STYLES = {
  nusantara: {
    frame: 'border-[#886F68]/55 bg-[#D1CCDC]',
    boardSlab: 'shadow-[0_18px_34px_rgba(61,44,46,0.28),0_8px_0_#6E514A]',
    evenTile: 'bg-[#F5EDF0] border-[#886F68]/40 shadow-[inset_0_-2px_0_rgba(136,111,104,0.22)]',
    oddTile: 'bg-[#E9DFEA] border-[#886F68]/50 shadow-[inset_0_-2px_0_rgba(110,81,74,0.22)]',
    tileNum: 'text-[#3D2C2E]',
    ladderStroke: '#166534',
    ladderRung: '#15803D',
    snakeStroke: '#9F1239',
    snakeGlow: '#F5EDF0',
    finishTile: 'bg-[#3D2C2E] border-[#6E514A] text-[#F5EDF0] shadow-[inset_0_0_16px_rgba(110,81,74,0.45)]',
    legendAccent: 'text-[#3D2C2E]',
  },
  cyber: {
    frame: 'border-[#2C5968]/50 bg-[#D1CCDC]',
    boardSlab: 'shadow-[0_18px_34px_rgba(61,44,46,0.28),0_8px_0_#2C5968]',
    evenTile: 'bg-[#F5EDF0] border-[#2C5968]/35 shadow-[inset_0_-2px_0_rgba(44,89,104,0.2)]',
    oddTile: 'bg-[#DCE5EC] border-[#2C5968]/45 shadow-[inset_0_-2px_0_rgba(44,89,104,0.25)]',
    tileNum: 'text-[#2C5968]',
    ladderStroke: '#2C5968',
    ladderRung: '#0F766E',
    snakeStroke: '#9F1239',
    snakeGlow: '#F5EDF0',
    finishTile: 'bg-[#2C5968] border-[#3D2C2E] text-[#F5EDF0] shadow-[inset_0_0_16px_rgba(44,89,104,0.4)]',
    legendAccent: 'text-[#2C5968]',
  },
  mistis: {
    frame: 'border-[#5B4670]/50 bg-[#D1CCDC]',
    boardSlab: 'shadow-[0_18px_34px_rgba(61,44,46,0.28),0_8px_0_#5B4670]',
    evenTile: 'bg-[#F5EDF0] border-[#5B4670]/35 shadow-[inset_0_-2px_0_rgba(91,70,112,0.22)]',
    oddTile: 'bg-[#E3DAE8] border-[#5B4670]/45 shadow-[inset_0_-2px_0_rgba(91,70,112,0.25)]',
    tileNum: 'text-[#5B4670]',
    ladderStroke: '#6E514A',
    ladderRung: '#92400E',
    snakeStroke: '#9F1239',
    snakeGlow: '#F5EDF0',
    finishTile: 'bg-[#5B4670] border-[#3D2C2E] text-[#F5EDF0] shadow-[inset_0_0_16px_rgba(91,70,112,0.45)]',
    legendAccent: 'text-[#5B4670]',
  },
} as const;

const DARK_ART_STYLES = {
  nusantara: {
    frame: 'border-[#64748B]/55 bg-[#181E34]',
    boardSlab: 'shadow-[0_18px_34px_rgba(0,0,0,0.55),0_8px_0_#78350F]',
    evenTile: 'bg-[#1E253D] border-[#64748B]/40 shadow-[inset_0_-2px_0_rgba(15,19,34,0.45)]',
    oddTile: 'bg-[#282D44] border-[#64748B]/55 shadow-[inset_0_-2px_0_rgba(15,19,34,0.5)]',
    tileNum: 'text-[#F1F5F9]',
    ladderStroke: '#34D399',
    ladderRung: '#10B981',
    snakeStroke: '#FB7185',
    snakeGlow: '#0F1322',
    finishTile: 'bg-[#423215] border-[#F59E0B] text-[#FDE68A] shadow-[inset_0_0_16px_rgba(245,158,11,0.3)]',
    legendAccent: 'text-[#FBBF24]',
  },
  cyber: {
    frame: 'border-[#38BDF8]/45 bg-[#181E34]',
    boardSlab: 'shadow-[0_18px_34px_rgba(0,0,0,0.55),0_8px_0_#0E7490]',
    evenTile: 'bg-[#152036] border-[#38BDF8]/35 shadow-[inset_0_-2px_0_rgba(15,19,34,0.45)]',
    oddTile: 'bg-[#192A45] border-[#38BDF8]/50 shadow-[inset_0_-2px_0_rgba(15,19,34,0.5)]',
    tileNum: 'text-[#BAE6FD]',
    ladderStroke: '#38BDF8',
    ladderRung: '#22D3EE',
    snakeStroke: '#FB7185',
    snakeGlow: '#0F1322',
    finishTile: 'bg-[#0E3A4D] border-[#38BDF8] text-[#E0F2FE] shadow-[inset_0_0_16px_rgba(56,189,248,0.3)]',
    legendAccent: 'text-[#38BDF8]',
  },
  mistis: {
    frame: 'border-[#C4B5FD]/45 bg-[#181E34]',
    boardSlab: 'shadow-[0_18px_34px_rgba(0,0,0,0.55),0_8px_0_#5B21B6]',
    evenTile: 'bg-[#1D1B36] border-[#C4B5FD]/35 shadow-[inset_0_-2px_0_rgba(15,19,34,0.45)]',
    oddTile: 'bg-[#292247] border-[#C4B5FD]/50 shadow-[inset_0_-2px_0_rgba(15,19,34,0.5)]',
    tileNum: 'text-[#EDE9FE]',
    ladderStroke: '#FBBF24',
    ladderRung: '#F59E0B',
    snakeStroke: '#FB7185',
    snakeGlow: '#0F1322',
    finishTile: 'bg-[#3B285C] border-[#C4B5FD] text-[#F5F3FF] shadow-[inset_0_0_16px_rgba(196,181,253,0.3)]',
    legendAccent: 'text-[#C4B5FD]',
  },
} as const;

interface AnimatedTokenPose {
  leftPct: number;
  topPct: number;
  hopping: boolean;
}

function getClusterOffset(idx: number, total: number): { dx: number; dy: number } {
  if (total <= 1) return { dx: 0, dy: 0 };
  if (total === 2) return idx === 0 ? { dx: -10, dy: 2 } : { dx: 10, dy: -2 };
  const angle = (idx / total) * Math.PI * 2 - Math.PI / 2;
  const radius = total <= 4 ? 12 : 15;
  return {
    dx: Math.round(Math.cos(angle) * radius),
    dy: Math.round(Math.sin(angle) * radius * 0.7),
  };
}

const BOARD_3D_EVENT = 'yukmain:ular-board3d-change';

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

interface ActiveChoreoVisual {
  sig: string;
  poseByUid: Record<string, AnimatedTokenPose>;
  highlightTile: number | null;
  callout: {
    key: string;
    leftPct: number;
    topPct: number;
    text: string;
  } | null;
}

export function UlarTanggaBoard({
  state,
  scenarioId,
  boardMode,
  compact = false,
}: UlarTanggaBoardProps) {
  const { isDark } = useTheme();
  const effectiveScenarioId = state?.scenarioId ?? scenarioId ?? 'menara_nusantara';
  const effectiveMode = state?.boardMode ?? boardMode ?? 'standar';
  const pack = getUlarScenarioPack(effectiveScenarioId);
  const snakes = useMemo(
    () => getActiveSnakesForScenario(pack, effectiveMode),
    [pack, effectiveMode],
  );
  const theme = (isDark ? DARK_ART_STYLES : LIGHT_ART_STYLES)[pack.artStyle];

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
  const is3D = !compact && stored3D;

  const handleToggle3D = () => {
    const next = !stored3D;
    try {
      window.localStorage.setItem(STORAGE_BOARD_3D_KEY, next ? '1' : '0');
      window.dispatchEvent(new Event(BOARD_3D_EVENT));
    } catch {
      // Ignore storage errors
    }
  };

  // Hop-by-hop & slide choreography state keyed by roll signature
  const [choreoVisual, setChoreoVisual] = useState<ActiveChoreoVisual>({
    sig: '',
    poseByUid: {},
    highlightTile: null,
    callout: null,
  });

  const lastChoreoSigRef = useRef<string>('');
  const latestStateRef = useRef<UlarTanggaState | null | undefined>(state);
  useEffect(() => {
    latestStateRef.current = state;
  }, [state]);

  const rollSig = getUlarRollSignature(state);

  useEffect(() => {
    if (!rollSig) {
      lastChoreoSigRef.current = '';
      return;
    }
    if (reducedMotion) {
      lastChoreoSigRef.current = rollSig;
      return;
    }
    if (lastChoreoSigRef.current === rollSig) return;

    const currentState = latestStateRef.current;
    if (!currentState || !currentState.lastRoll) return;
    lastChoreoSigRef.current = rollSig;

    const choreo = getChoreographyFromState(currentState);
    if (!choreo || choreo.hopTiles.length === 0) return;

    let cancelled = false;
    const timers: number[] = [];
    let rafId = 0;

    const actorUid = choreo.actorUid;
    const hopStepMs = choreo.hopTiles.length > 6 ? 95 : 120;

    choreo.hopTiles.forEach((tile, idx) => {
      const t = window.setTimeout(() => {
        if (cancelled) return;
        const coord = getUlarTileCoord(tile);
        setChoreoVisual({
          sig: rollSig,
          highlightTile: tile,
          callout: null,
          poseByUid: {
            [actorUid]: {
              leftPct: coord.leftPct,
              topPct: coord.topPct,
              hopping: true,
            },
          },
        });
      }, idx * hopStepMs);
      timers.push(t);
    });

    const hopsEndMs = choreo.hopTiles.length * hopStepMs + 60;

    if (choreo.slideKind !== 'none') {
      const slideStartTimer = window.setTimeout(() => {
        if (cancelled) return;
        const startCoord = getUlarTileCoord(choreo.slideFrom);
        const endCoord = getUlarTileCoord(choreo.slideTo);
        const slideDuration = choreo.slideKind === 'ladder' ? 480 : 620;
        const startTime = performance.now();
        const slideCallout = choreo.calloutText
          ? {
              key: `${rollSig}-slide`,
              leftPct: startCoord.leftPct,
              topPct: Math.max(8, startCoord.topPct - 6),
              text: choreo.calloutText,
            }
          : null;

        const stepSlide = (now: number) => {
          if (cancelled) return;
          const rawT = Math.min(1, (now - startTime) / slideDuration);
          const ease = 1 - Math.pow(1 - rawT, 2.5);
          const pos =
            choreo.slideKind === 'snake' && choreo.snakeIndex >= 0
              ? evaluateUlarSnakePct(
                  choreo.slideFrom,
                  choreo.slideTo,
                  choreo.snakeIndex,
                  ease,
                )
              : {
                  leftPct:
                    startCoord.leftPct + (endCoord.leftPct - startCoord.leftPct) * ease,
                  topPct:
                    startCoord.topPct + (endCoord.topPct - startCoord.topPct) * ease,
                };

          setChoreoVisual({
            sig: rollSig,
            highlightTile: rawT < 1 ? null : choreo.finalTile,
            callout: slideCallout,
            poseByUid:
              rawT < 1
                ? {
                    [actorUid]: {
                      leftPct: pos.leftPct,
                      topPct: pos.topPct,
                      hopping: choreo.slideKind === 'ladder',
                    },
                  }
                : {},
          });

          if (rawT < 1) {
            rafId = window.requestAnimationFrame(stepSlide);
          }
        };
        rafId = window.requestAnimationFrame(stepSlide);
      }, hopsEndMs);
      timers.push(slideStartTimer);
    } else {
      const finishTimer = window.setTimeout(() => {
        if (cancelled) return;
        const finalCoord = getUlarTileCoord(choreo.finalTile);
        setChoreoVisual({
          sig: rollSig,
          highlightTile: choreo.finalTile,
          poseByUid: {},
          callout: choreo.calloutText
            ? {
                key: `${rollSig}-done`,
                leftPct: finalCoord.leftPct,
                topPct: Math.max(8, finalCoord.topPct - 6),
                text: choreo.calloutText,
              }
            : null,
        });
      }, hopsEndMs);
      timers.push(finishTimer);
    }

    const clearCalloutTimer = window.setTimeout(() => {
      if (cancelled) return;
      setChoreoVisual((prev) =>
        prev.sig === rollSig ? { ...prev, callout: null } : prev,
      );
    }, hopsEndMs + 1600);
    timers.push(clearCalloutTimer);

    return () => {
      cancelled = true;
      timers.forEach((id) => window.clearTimeout(id));
      window.cancelAnimationFrame(rafId);
    };
  }, [rollSig, reducedMotion]);

  const animatedPoseByUid = useMemo(
    () => (!reducedMotion && rollSig && choreoVisual.sig === rollSig ? choreoVisual.poseByUid : {}),
    [reducedMotion, rollSig, choreoVisual],
  );
  const activeTileHighlight =
    rollSig && choreoVisual.sig === rollSig
      ? choreoVisual.highlightTile
      : state?.lastRoll?.toTile ?? null;
  const callout =
    rollSig && choreoVisual.sig === rollSig ? choreoVisual.callout : null;

  const chestSet = useMemo(() => new Set(pack.chestTiles), [pack.chestTiles]);
  const monsterSet = useMemo(() => new Set(pack.monsterTiles), [pack.monsterTiles]);
  const shopSet = useMemo(() => new Set(pack.shopTiles), [pack.shopTiles]);
  const ladderFromMap = useMemo(
    () => new Map(pack.ladders.map((l) => [l.from, l.to])),
    [pack.ladders],
  );
  const snakeFromMap = useMemo(
    () => new Map(snakes.map((s) => [s.from, s.to])),
    [snakes],
  );

  // Ordered top-left (row 0, col 0) -> bottom-right (row 9, col 9)
  const cells = useMemo(() => {
    const grid = [];
    for (let r = 0; r < 10; r++) {
      const rowFromBottom = 9 - r;
      for (let c = 0; c < 10; c++) {
        const offsetInRow = rowFromBottom % 2 === 0 ? c : 9 - c;
        const tile = rowFromBottom * 10 + offsetInRow + 1;
        grid.push(getUlarTileCoord(tile));
      }
    }
    return grid;
  }, []);

  // Group non-animating heroes per tile so crowded squares cluster cleanly
  const { staticGroups, animatingHeroes } = useMemo(() => {
    const map = new Map<number, UlarHeroState[]>();
    const animList: Array<{ hero: UlarHeroState; pose: AnimatedTokenPose }> = [];
    if (!state) return { staticGroups: map, animatingHeroes: animList };
    for (const hero of Object.values(state.heroesByUid)) {
      const animPose = animatedPoseByUid[hero.uid];
      if (animPose) {
        animList.push({ hero, pose: animPose });
      } else {
        const list = map.get(hero.tile) ?? [];
        list.push(hero);
        map.set(hero.tile, list);
      }
    }
    return { staticGroups: map, animatingHeroes: animList };
  }, [state, animatedPoseByUid]);

  const monsterShakeKey =
    state?.phase === 'encounter' && state.activeEncounter?.type === 'monster'
      ? `monster-${state.turnNumber}-${state.activeEncounter.tile}`
      : 'calm';

  const [selectedTile, setSelectedTile] = useState<number | null>(null);

  const effective3D = is3D && !reducedMotion;

  const selectedTileInfo = useMemo(() => {
    if (compact || selectedTile === null) return null;
    const tile = selectedTile;
    const ladderDest = ladderFromMap.get(tile);
    const snakeIndex = snakes.findIndex((s) => s.from === tile);
    const snakeDest = snakeIndex >= 0 ? snakes[snakeIndex].to : undefined;
    const isChest = chestSet.has(tile);
    const isMonster = monsterSet.has(tile);
    const isShop = shopSet.has(tile);
    const heroesHere = state
      ? Object.values(state.heroesByUid).filter((h) => h.tile === tile)
      : [];

    let badge = 'Petak Biasa';
    let badgeColor = 'text-ym-secondary';
    let detail = 'Petak aman untuk berhenti sebelum giliran berikutnya.';

    if (tile === 100) {
      badge = 'Puncak Juara';
      badgeColor = 'text-ym-accent';
      detail = 'Petualang pertama yang menapak tepat di Petak 100 memenangkan ronde.';
    } else if (tile === 1) {
      badge = 'Titik Awal';
      badgeColor = 'text-ym-emerald';
      detail = 'Semua petualang memulai pendakian dari petak ini.';
    } else if (ladderDest !== undefined) {
      badge = pack.ladderLabel;
      badgeColor = 'text-ym-emerald';
      detail = `Naik cepat ke Petak ${ladderDest} (+5 HP & bonus kelas Tabib jika ada).`;
    } else if (snakeDest !== undefined) {
      badge = `${pack.snakeLabel}${snakeIndex >= pack.snakesStandard.length ? ' (Brutal)' : ''}`;
      badgeColor = 'text-ym-rose';
      detail = `Terseret turun ke Petak ${snakeDest} (-2 HP, dapat ditangkis Perisai).`;
    } else if (isChest) {
      badge = 'Peti Harta';
      badgeColor = 'text-ym-accent';
      detail = 'Beri tambahan Koin acak atau peluang mendapat item rahasia.';
    } else if (isMonster) {
      badge = 'Sarang Monster';
      badgeColor = 'text-ym-rose';
      const activeHere =
        state?.phase === 'encounter' &&
        state.activeEncounter?.type === 'monster' &&
        state.activeEncounter.tile === tile
          ? state.activeEncounter
          : null;
      detail = activeHere
        ? `Hadangan aktif: ${activeHere.monsterName} (Power ${activeHere.monsterPower}, Damage ${activeHere.monsterDamage} HP, +${activeHere.monsterRewardGold}G).`
        : `Memicu duel lawan penjaga skenario: ${pack.monsters
            .map((m) => `${m.name} (P${m.power})`)
            .join(', ')}.`;
    } else if (isShop) {
      badge = pack.merchantLabel;
      badgeColor = 'text-ym-cyan';
      detail = 'Kesempatan membeli 1 item taktis ke Tas Rahasia (maks. 3 slot).';
    }

    return {
      tile,
      badge,
      badgeColor,
      detail,
      jumpDest: ladderDest ?? snakeDest ?? null,
      jumpKind: ladderDest !== undefined ? ('ladder' as const) : snakeDest !== undefined ? ('snake' as const) : null,
      heroesHere,
    };
  }, [compact, selectedTile, ladderFromMap, snakes, chestSet, monsterSet, shopSet, state, pack]);

  return (
    <div className={`rounded-2xl border p-2.5 sm:p-3.5 space-y-2.5 ${theme.frame}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
        <div className="flex items-center gap-2 min-w-0">
          <p className={`text-[11px] font-bold truncate ${theme.legendAccent}`}>
            {pack.name}
          </p>
          {!compact && (
            <button
              type="button"
              onClick={handleToggle3D}
              className={`min-h-[28px] px-2 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                effective3D
                  ? 'bg-ym-cta border-ym-cta text-ym-cta-ink'
                  : 'bg-ym-bg dark:bg-ym-elevated border-ym-border/50 text-ym-ink hover:border-ym-ink'
              }`}
            >
              {effective3D ? <Box className="w-3 h-3" /> : <Square className="w-3 h-3" />}
              <span>{effective3D ? '3D' : '2D'}</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[10px] sm:text-[11px] text-ym-ink font-medium">
          <span className="inline-flex items-center gap-1" title={pack.ladderLabel}>
            <ArrowUpRight className="w-3 h-3 text-ym-emerald" />
            <span>Tangga</span>
          </span>
          <span className="inline-flex items-center gap-1" title={pack.snakeLabel}>
            <TriangleAlert className="w-3 h-3 text-ym-rose" />
            <span>Ular</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <Coins className="w-3 h-3 text-ym-accent" />
            <span>Peti</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <Swords className="w-3 h-3 text-ym-rose" />
            <span>Monster</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <Store className="w-3 h-3 text-ym-cyan" />
            <span>Kedai</span>
          </span>
        </div>
      </div>

      {/* 3D Perspective Tabletop Wrapper */}
      <div
        className="w-full flex justify-center overflow-visible py-0.5"
        style={{
          perspective: effective3D ? '1150px' : 'none',
        }}
      >
        <motion.div
          key={monsterShakeKey}
          initial={monsterShakeKey === 'calm' ? false : { x: 0 }}
          animate={
            monsterShakeKey === 'calm'
              ? { x: 0 }
              : { x: [0, -6, 6, -4, 4, 0] }
          }
          transition={{ duration: 0.36 }}
          className={`relative w-full aspect-square max-w-[590px] mx-auto select-none rounded-xl transition-transform duration-500 ${
            effective3D ? theme.boardSlab : ''
          }`}
          style={{
            transformStyle: effective3D ? 'preserve-3d' : 'flat',
            transform: effective3D ? 'rotateX(18deg) scale(0.96)' : 'rotateX(0deg) scale(1)',
          }}
        >
          {/* Base Grid */}
          <div className="grid grid-cols-10 grid-rows-10 w-full h-full gap-[2px] sm:gap-[3px]">
            {cells.map((cell) => {
              const isFinish = cell.tile === 100;
              const isStart = cell.tile === 1;
              const isChest = chestSet.has(cell.tile);
              const isMonster = monsterSet.has(cell.tile);
              const isShop = shopSet.has(cell.tile);
              const ladderDest = ladderFromMap.get(cell.tile);
              const snakeDest = snakeFromMap.get(cell.tile);
              const isHighlighted = activeTileHighlight === cell.tile;
              const isSelected = !compact && selectedTile === cell.tile;
              const isLinkedDest =
                !compact && selectedTileInfo?.jumpDest === cell.tile;
              const tileClass = isFinish
                ? theme.finishTile
                : (cell.rowFromTop + cell.col) % 2 === 0
                  ? theme.evenTile
                  : theme.oddTile;

              const highlightRing = isSelected
                ? 'ring-2 ring-ym-ink brightness-95 z-10'
                : isLinkedDest
                  ? selectedTileInfo?.jumpKind === 'ladder'
                    ? 'ring-2 ring-ym-emerald z-10'
                    : 'ring-2 ring-ym-rose z-10'
                  : isHighlighted
                    ? 'ring-2 ring-ym-accent z-10'
                    : '';

              const inner = (
                <>
                  <span
                    className={`font-mono-tabular leading-none font-bold ${
                      compact ? 'text-[8px] sm:text-[10px]' : 'text-[9px] sm:text-[11px]'
                    } ${isFinish ? 'text-current font-black' : theme.tileNum}`}
                  >
                    {cell.tile}
                  </span>

                  <div className="flex items-end justify-end">
                    {isFinish && <Crown className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-current" />}
                    {isStart && !isFinish && (
                      <span className="text-[7px] sm:text-[9px] font-bold text-ym-emerald">
                        Start
                      </span>
                    )}
                    {isChest && <Coins className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-ym-accent" />}
                    {isMonster && <Swords className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-ym-rose" />}
                    {isShop && <Store className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-ym-cyan" />}
                    {ladderDest && (
                      <span className="text-[7px] sm:text-[9px] font-mono-tabular font-bold text-ym-emerald">
                        ↑{ladderDest}
                      </span>
                    )}
                    {snakeDest && (
                      <span className="text-[7px] sm:text-[9px] font-mono-tabular font-bold text-ym-rose">
                        ↓{snakeDest}
                      </span>
                    )}
                  </div>
                </>
              );

              if (compact) {
                return (
                  <div
                    key={cell.tile}
                    className={`relative rounded-[4px] sm:rounded-md border p-0.5 sm:p-1 flex flex-col justify-between overflow-hidden transition-colors duration-200 ${tileClass} ${highlightRing}`}
                  >
                    {inner}
                  </div>
                );
              }

              return (
                <button
                  key={cell.tile}
                  type="button"
                  onClick={() =>
                    setSelectedTile((prev) => (prev === cell.tile ? null : cell.tile))
                  }
                  aria-label={`Periksa Petak ${cell.tile}`}
                  className={`relative text-left rounded-[4px] sm:rounded-md border p-0.5 sm:p-1 flex flex-col justify-between overflow-hidden transition-colors duration-150 hover:brightness-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-ym-ink cursor-pointer ${tileClass} ${highlightRing}`}
                >
                  {inner}
                </button>
              );
            })}
          </div>

          {/* Vector Ladders & Snakes Overlay (slightly elevated in 3D Meja mode) */}
          <svg
            viewBox="0 0 1000 1000"
            className="pointer-events-none absolute inset-0 w-full h-full"
            style={{
              transform: effective3D ? 'translateZ(6px)' : undefined,
            }}
            aria-hidden="true"
          >
            {/* Ladders */}
            {pack.ladders.map((ladder) => {
              const a = getUlarTileCoord(ladder.from);
              const b = getUlarTileCoord(ladder.to);
              const dx = b.cx - a.cx;
              const dy = b.cy - a.cy;
              const len = Math.hypot(dx, dy) || 1;
              const nx = (-dy / len) * 10;
              const ny = (dx / len) * 10;
              const steps = Math.max(4, Math.floor(len / 44));

              return (
                <g key={`ladder-${ladder.from}-${ladder.to}`} opacity={0.82}>
                  <line
                    x1={a.cx - nx}
                    y1={a.cy - ny}
                    x2={b.cx - nx}
                    y2={b.cy - ny}
                    stroke={theme.ladderStroke}
                    strokeWidth={4.5}
                    strokeLinecap="round"
                  />
                  <line
                    x1={a.cx + nx}
                    y1={a.cy + ny}
                    x2={b.cx + nx}
                    y2={b.cy + ny}
                    stroke={theme.ladderStroke}
                    strokeWidth={4.5}
                    strokeLinecap="round"
                  />
                  {Array.from({ length: steps - 1 }).map((_, idx) => {
                    const t = (idx + 1) / steps;
                    const rx = a.cx + dx * t;
                    const ry = a.cy + dy * t;
                    return (
                      <line
                        key={idx}
                        x1={rx - nx}
                        y1={ry - ny}
                        x2={rx + nx}
                        y2={ry + ny}
                        stroke={theme.ladderRung}
                        strokeWidth={3}
                        strokeLinecap="round"
                      />
                    );
                  })}
                </g>
              );
            })}

            {/* Snakes */}
            {snakes.map((snake, idx) => {
              const { head, tail, c1x, c1y, c2x, c2y } = getSnakeControlPoints(
                snake.from,
                snake.to,
                idx,
              );
              const mx = (head.cx + tail.cx) / 2;
              const my = (head.cy + tail.cy) / 2;
              const d = `M ${head.cx} ${head.cy} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${tail.cx} ${tail.cy}`;

              return (
                <g key={`snake-${snake.from}-${snake.to}`} opacity={0.86}>
                  <path
                    d={d}
                    fill="none"
                    stroke={theme.snakeGlow}
                    strokeWidth={11}
                    strokeLinecap="round"
                  />
                  <path
                    d={d}
                    fill="none"
                    stroke={theme.snakeStroke}
                    strokeWidth={5.5}
                    strokeLinecap="round"
                    strokeDasharray={idx >= pack.snakesStandard.length ? '10 6' : undefined}
                  />
                  <circle
                    cx={head.cx}
                    cy={head.cy}
                    r={10}
                    fill={theme.snakeStroke}
                    stroke={isDark ? '#0F1322' : '#F5EDF0'}
                    strokeWidth={2.5}
                  />
                  <circle cx={mx} cy={my} r={2} fill="#FFF1F2" opacity={0.65} />
                </g>
              );
            })}
          </svg>

          {/* Live Upright Role-Detailed Hero Standee Pawns */}
          {state && (
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                transformStyle: effective3D ? 'preserve-3d' : 'flat',
                transform: effective3D ? 'translateZ(10px)' : undefined,
              }}
            >
              {/* Static / Clustered Pawns */}
              {Array.from(staticGroups.entries()).map(([tile, heroes]) => {
                const coord = getUlarTileCoord(tile);
                return heroes.map((hero, idx) => {
                  const isTurn =
                    state.phase !== 'reveal' && state.currentTurnUid === hero.uid;
                  const offset = getClusterOffset(idx, heroes.length);
                  return (
                    <div
                      key={hero.uid}
                      style={{
                        left: `${coord.leftPct}%`,
                        top: `${coord.topPct}%`,
                        transform: `translate(calc(-50% + ${offset.dx}px), calc(-62% + ${offset.dy}px))`,
                        transformStyle: effective3D ? 'preserve-3d' : 'flat',
                      }}
                      className={`absolute transition-all duration-200 ${
                        isTurn ? 'z-30' : 'z-10'
                      }`}
                    >
                      <UlarHeroPawn
                        heroClass={hero.heroClass}
                        displayName={hero.displayName}
                        avatarColor={hero.avatarColor}
                        artStyle={pack.artStyle}
                        size="xs"
                        isTurn={isTurn}
                        shielded={hero.shielded}
                        bonusSteps={hero.bonusSteps}
                        tiltedBoard={effective3D}
                        title={`${hero.displayName} (Petak ${hero.tile} · HP ${hero.hp}/${hero.maxHp})`}
                      />
                    </div>
                  );
                });
              })}

              {/* Actively Hopping / Sliding Pawns */}
              {animatingHeroes.map(({ hero, pose }) => (
                <div
                  key={`anim-${hero.uid}`}
                  style={{
                    left: `${pose.leftPct}%`,
                    top: `${pose.topPct}%`,
                    transform: 'translate(-50%, -68%)',
                    transformStyle: effective3D ? 'preserve-3d' : 'flat',
                  }}
                  className="absolute z-40 transition-[left,top] duration-100 ease-out"
                >
                  <UlarHeroPawn
                    heroClass={hero.heroClass}
                    displayName={hero.displayName}
                    avatarColor={hero.avatarColor}
                    artStyle={pack.artStyle}
                    size="xs"
                    isTurn
                    shielded={hero.shielded}
                    bonusSteps={hero.bonusSteps}
                    tiltedBoard={effective3D}
                    hopping={pose.hopping}
                  />
                </div>
              ))}

              {/* Event Callout Pop */}
              <AnimatePresence>
                {callout && (
                  <motion.div
                    key={callout.key}
                    initial={{ opacity: 0, y: 8, scale: 0.9 }}
                    animate={{ opacity: 1, y: -12, scale: 1 }}
                    exit={{ opacity: 0, y: -22 }}
                    transition={{ duration: 0.25 }}
                    style={{
                      left: `${callout.leftPct}%`,
                      top: `${callout.topPct}%`,
                      transform: 'translate(-50%, -100%)',
                    }}
                    className="absolute z-50 px-2.5 py-1 rounded-lg bg-ym-cta border border-ym-border text-[11px] font-black text-ym-cta-ink whitespace-nowrap shadow-xl"
                  >
                    {callout.text}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </motion.div>
      </div>

      {/* Interactive Tile Inspector */}
      {selectedTileInfo && (
        <div className="rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/50 px-3 py-2.5 flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-mono-tabular font-black text-ym-ink">
                Petak {selectedTileInfo.tile}
              </span>
              <span className={`font-bold ${selectedTileInfo.badgeColor}`}>
                · {selectedTileInfo.badge}
              </span>
            </div>
            <p className="text-[11px] sm:text-xs text-ym-secondary leading-snug">
              {selectedTileInfo.detail}
            </p>
            {selectedTileInfo.heroesHere.length > 0 && (
              <p className="text-[11px] text-ym-accent font-semibold font-mono-tabular">
                Di petak ini:{' '}
                {selectedTileInfo.heroesHere
                  .map((h) => `${h.displayName} (${h.hp} HP · ${h.gold}G)`)
                  .join(', ')}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => setSelectedTile(null)}
            className="text-[11px] font-semibold text-ym-ink hover:bg-ym-surface px-2.5 py-1 rounded-lg border border-ym-border/50 bg-ym-surface/60 shrink-0 cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}
    </div>
  );
}
