'use client';

import React, { useMemo } from 'react';
import { useTheme } from '@/hooks/use-theme';
import {
  getHexCenterSvgCoords,
  getLegalBentengVertices,
  getLegalRoadEdges,
  getLegalSettlementVertices,
  getSerikatTopology,
  getVertexSvgCoords,
  SERIKAT_ISLAND_NAMES,
  SERIKAT_RESOURCE_META,
} from '@/lib/games/serikat-dagang/board';
import type {
  SerikatDagangState,
  SerikatTerrainId,
} from '@/lib/games/types';

export type SerikatBoardInteractionMode =
  | 'none'
  | 'setup_settlement'
  | 'setup_road'
  | 'build_jalur'
  | 'build_kampung'
  | 'build_benteng'
  | 'move_pirate';

interface SerikatDagangBoardProps {
  state: SerikatDagangState;
  actorUid?: string | null;
  interactionMode: SerikatBoardInteractionMode;
  busy?: boolean;
  onSelectVertex?: (vertexId: number) => void;
  onSelectEdge?: (edgeId: number) => void;
  onSelectHex?: (hexIndex: number) => void;
}

const SCALE = 100;

const TERRAIN_PALETTE: Record<
  SerikatTerrainId,
  {
    lightFill: string;
    lightStroke: string;
    darkFill: string;
    darkStroke: string;
    shortTag: string;
  }
> = {
  kayu: {
    lightFill: '#A7D7B8',
    lightStroke: '#166534',
    darkFill: '#114433',
    darkStroke: '#34D399',
    shortTag: 'KAYU',
  },
  batu: {
    lightFill: '#C2CDD6',
    lightStroke: '#424C55',
    darkFill: '#243044',
    darkStroke: '#94A3B8',
    shortTag: 'BATU',
  },
  rempah: {
    lightFill: '#EBC2CC',
    lightStroke: '#9F1239',
    darkFill: '#4C172D',
    darkStroke: '#FB7185',
    shortTag: 'REMPAH',
  },
  padi: {
    lightFill: '#F2DC9F',
    lightStroke: '#92400E',
    darkFill: '#4D360E',
    darkStroke: '#FBBF24',
    shortTag: 'PADI',
  },
  emas: {
    lightFill: '#E5CEBC',
    lightStroke: '#6E514A',
    darkFill: '#452C1D',
    darkStroke: '#F59E0B',
    shortTag: 'EMAS',
  },
  selat_perompak: {
    lightFill: '#B6CEDB',
    lightStroke: '#2C5968',
    darkFill: '#0F273B',
    darkStroke: '#38BDF8',
    shortTag: 'PEROMPAK',
  },
};

function pipCountForToken(token: number | null): number {
  if (!token) return 0;
  return Math.max(0, 6 - Math.abs(7 - token));
}

export function SerikatDagangBoard({
  state,
  actorUid,
  interactionMode,
  busy = false,
  onSelectVertex,
  onSelectEdge,
  onSelectHex,
}: SerikatDagangBoardProps) {
  const { isDark } = useTheme();
  const topology = useMemo(
    () => getSerikatTopology(state.activeBoardSize),
    [state.activeBoardSize],
  );

  const playerColorByUid = useMemo(() => {
    const map: Record<string, string> = {};
    for (const uid of state.turnOrder) {
      map[uid] = state.playersByUid[uid]?.avatarColor || '#F59E0B';
    }
    return map;
  }, [state.turnOrder, state.playersByUid]);

  const legalVertices = useMemo(() => {
    if (!actorUid) return new Set<number>();
    if (interactionMode === 'setup_settlement') {
      return new Set(
        getLegalSettlementVertices(
          topology,
          actorUid,
          state.ownersByVertex,
          state.ownersByEdge,
          false,
        ),
      );
    }
    if (interactionMode === 'build_kampung') {
      return new Set(
        getLegalSettlementVertices(
          topology,
          actorUid,
          state.ownersByVertex,
          state.ownersByEdge,
          true,
        ),
      );
    }
    if (interactionMode === 'build_benteng') {
      return new Set(
        getLegalBentengVertices(actorUid, state.ownersByVertex),
      );
    }
    return new Set<number>();
  }, [
    actorUid,
    interactionMode,
    topology,
    state.ownersByVertex,
    state.ownersByEdge,
  ]);

  const legalEdges = useMemo(() => {
    if (!actorUid) return new Set<number>();
    if (interactionMode === 'setup_road') {
      const anchor = state.setupLastVertexByUid[actorUid] ?? null;
      return new Set(
        getLegalRoadEdges(
          topology,
          actorUid,
          state.ownersByVertex,
          state.ownersByEdge,
          anchor,
        ),
      );
    }
    if (interactionMode === 'build_jalur') {
      return new Set(
        getLegalRoadEdges(
          topology,
          actorUid,
          state.ownersByVertex,
          state.ownersByEdge,
          null,
        ),
      );
    }
    return new Set<number>();
  }, [
    actorUid,
    interactionMode,
    topology,
    state.ownersByVertex,
    state.ownersByEdge,
    state.setupLastVertexByUid,
  ]);

  const legalHexes = useMemo(() => {
    if (interactionMode !== 'move_pirate') return new Set<number>();
    return new Set(
      state.hexes
        .filter((h) => h.index !== state.pirateHexIndex)
        .map((h) => h.index),
    );
  }, [interactionMode, state.hexes, state.pirateHexIndex]);

  const vb = topology.viewBox;
  const vbStr = `${(vb.minX * SCALE).toFixed(1)} ${(vb.minY * SCALE).toFixed(1)} ${(vb.width * SCALE).toFixed(1)} ${(vb.height * SCALE).toFixed(1)}`;
  const lastRollSum = state.lastRoll?.sum ?? null;

  const seaBg = isDark ? '#0B1A2E' : '#C6DFEC';
  const seaRing = isDark ? 'rgba(56,189,248,0.09)' : 'rgba(44,89,104,0.12)';
  const emptyEdgeStroke = isDark ? 'rgba(148,163,184,0.28)' : 'rgba(61,44,46,0.22)';
  const targetColor = isDark ? '#FBBF24' : '#9F1239';
  const harborBg = isDark ? '#181E34' : '#F5EDF0';
  const harborStroke = isDark ? '#38BDF8' : '#2C5968';

  return (
    <div className="w-full rounded-2xl border border-ym-border/50 bg-ym-surface/75 overflow-hidden shadow-sm">
      <svg
        viewBox={vbStr}
        role="img"
        aria-label="Peta Kepulauan Serikat Dagang"
        className="w-full h-auto block select-none"
      >
        <defs>
          <radialGradient id="serikatSeaGrad" cx="50%" cy="50%" r="72%">
            <stop offset="0%" stopColor={isDark ? '#112945' : '#D9ECF5'} />
            <stop offset="100%" stopColor={seaBg} />
          </radialGradient>
        </defs>

        {/* Sea Backdrop */}
        <rect
          x={vb.minX * SCALE}
          y={vb.minY * SCALE}
          width={vb.width * SCALE}
          height={vb.height * SCALE}
          fill="url(#serikatSeaGrad)"
        />
        <circle
          cx={(vb.minX + vb.width / 2) * SCALE}
          cy={(vb.minY + vb.height / 2) * SCALE}
          r={Math.min(vb.width, vb.height) * 0.44 * SCALE}
          fill="none"
          stroke={seaRing}
          strokeWidth={3}
          strokeDasharray="10 10"
        />

        {/* Coastal Harbors */}
        {topology.harborEdges.map((harbor) => {
          const pA = getVertexSvgCoords(
            topology.vertices[harbor.vA].vx,
            topology.vertices[harbor.vA].vy,
          );
          const pB = getVertexSvgCoords(
            topology.vertices[harbor.vB].vx,
            topology.vertices[harbor.vB].vy,
          );
          const mx = ((pA.x + pB.x) / 2) * SCALE;
          const my = ((pA.y + pB.y) / 2) * SCALE;
          const badgeX = mx + harbor.nx * 56;
          const badgeY = my + harbor.ny * 56;
          const shortHarbor =
            harbor.kind === 'umum_3_1'
              ? '3:1'
              : `2:1 ${SERIKAT_RESOURCE_META[harbor.kind].shortLabel}`;

          return (
            <g key={`harbor_${harbor.edgeId}`}>
              <line
                x1={pA.x * SCALE}
                y1={pA.y * SCALE}
                x2={badgeX}
                y2={badgeY}
                stroke={harborStroke}
                strokeWidth={3}
                strokeDasharray="4 4"
                opacity={0.75}
              />
              <line
                x1={pB.x * SCALE}
                y1={pB.y * SCALE}
                x2={badgeX}
                y2={badgeY}
                stroke={harborStroke}
                strokeWidth={3}
                strokeDasharray="4 4"
                opacity={0.75}
              />
              <rect
                x={badgeX - 34}
                y={badgeY - 14}
                width={68}
                height={28}
                rx={8}
                fill={harborBg}
                stroke={harborStroke}
                strokeWidth={2.5}
              />
              <text
                x={badgeX}
                y={badgeY + 4}
                textAnchor="middle"
                fontSize={12.5}
                fontWeight="800"
                fill={isDark ? '#38BDF8' : '#2C5968'}
              >
                {shortHarbor}
              </text>
            </g>
          );
        })}

        {/* Hex Island Tiles */}
        {state.hexes.map((hex) => {
          const corners = topology.hexCorners[hex.index].map((vid) => {
            const p = getVertexSvgCoords(
              topology.vertices[vid].vx,
              topology.vertices[vid].vy,
            );
            return { x: p.x * SCALE, y: p.y * SCALE };
          });
          const ptsStr = corners
            .map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`)
            .join(' ');
          const centerRaw = getHexCenterSvgCoords(hex.q, hex.r);
          const cx = centerRaw.x * SCALE;
          const cy = centerRaw.y * SCALE;
          const pal = TERRAIN_PALETTE[hex.terrain];
          const isPirate = hex.index === state.pirateHexIndex;
          const isHotRoll =
            !isPirate &&
            lastRollSum !== null &&
            hex.token === lastRollSum &&
            hex.terrain !== 'selat_perompak';
          const isTargetHex = legalHexes.has(hex.index);
          const pips = pipCountForToken(hex.token);
          const isHighProb = hex.token === 6 || hex.token === 8;

          return (
            <g
              key={`hex_${hex.index}`}
              onClick={() => {
                if (!busy && isTargetHex && onSelectHex) {
                  onSelectHex(hex.index);
                }
              }}
              style={{
                cursor: !busy && isTargetHex ? 'pointer' : 'default',
              }}
            >
              <polygon
                points={ptsStr}
                fill={isDark ? pal.darkFill : pal.lightFill}
                stroke={
                  isTargetHex
                    ? targetColor
                    : isHotRoll
                      ? isDark
                        ? '#FBBF24'
                        : '#9F1239'
                      : isDark
                        ? pal.darkStroke
                        : pal.lightStroke
                }
                strokeWidth={isTargetHex || isHotRoll ? 6 : 3}
                opacity={isPirate ? 0.8 : 1}
              />

              {/* Terrain Tag */}
              <text
                x={cx}
                y={cy - 44}
                textAnchor="middle"
                fontSize={12}
                fontWeight="800"
                letterSpacing="0.06em"
                fill={isDark ? '#F1F5F9' : '#3D2C2E'}
                opacity={0.88}
              >
                {pal.shortTag}
              </text>

              {/* Island Name */}
              <text
                x={cx}
                y={cy + 58}
                textAnchor="middle"
                fontSize={12}
                fontWeight="700"
                fill={isDark ? '#CBD5E1' : '#3D2C2E'}
              >
                {SERIKAT_ISLAND_NAMES[hex.index] ?? `Pulau ${hex.index + 1}`}
              </text>

              {/* Token Disc or Perompak Label */}
              {hex.token !== null ? (
                <g>
                  <circle
                    cx={cx}
                    cy={cy + 4}
                    r={27}
                    fill={isDark ? '#0F1322' : '#F5EDF0'}
                    stroke={
                      isHotRoll
                        ? isDark
                          ? '#FBBF24'
                          : '#9F1239'
                        : isDark
                          ? '#64748B'
                          : '#886F68'
                    }
                    strokeWidth={isHotRoll ? 4 : 2.5}
                  />
                  <text
                    x={cx}
                    y={cy + 7}
                    textAnchor="middle"
                    fontSize={22}
                    fontWeight="900"
                    fill={
                      isHighProb
                        ? isDark
                          ? '#FB7185'
                          : '#9F1239'
                        : isDark
                          ? '#F1F5F9'
                          : '#3D2C2E'
                    }
                  >
                    {hex.token}
                  </text>
                  {/* Probability Pips */}
                  {pips > 0 && (
                    <text
                      x={cx}
                      y={cy + 22}
                      textAnchor="middle"
                      fontSize={11}
                      fontWeight="900"
                      fill={
                        isHighProb
                          ? isDark
                            ? '#FB7185'
                            : '#9F1239'
                          : isDark
                            ? '#94A3B8'
                            : '#564B4D'
                      }
                    >
                      {'•'.repeat(pips)}
                    </text>
                  )}
                </g>
              ) : (
                <circle
                  cx={cx}
                  cy={cy + 4}
                  r={24}
                  fill={isDark ? '#181E34' : '#E5DDE3'}
                  stroke={isDark ? '#38BDF8' : '#2C5968'}
                  strokeWidth={2.5}
                />
              )}

              {/* Bajak Laut Marker */}
              {isPirate && (
                <g transform={`translate(${cx}, ${cy + 4})`}>
                  <circle
                    cx={0}
                    cy={0}
                    r={28}
                    fill={isDark ? 'rgba(159,18,57,0.92)' : 'rgba(159,18,57,0.9)'}
                    stroke="#FBBF24"
                    strokeWidth={3.5}
                  />
                  <text
                    x={0}
                    y={-2}
                    textAnchor="middle"
                    fontSize={11}
                    fontWeight="900"
                    fill="#F5EDF0"
                  >
                    BAJAK
                  </text>
                  <text
                    x={0}
                    y={11}
                    textAnchor="middle"
                    fontSize={11}
                    fontWeight="900"
                    fill="#FBBF24"
                  >
                    LAUT
                  </text>
                </g>
              )}

              {/* Clickable Highlight Halo for Move Pirate */}
              {isTargetHex && (
                <circle
                  cx={cx}
                  cy={cy + 4}
                  r={38}
                  fill={isDark ? 'rgba(251,191,36,0.16)' : 'rgba(159,18,57,0.12)'}
                  stroke={targetColor}
                  strokeWidth={3.5}
                  strokeDasharray="6 5"
                />
              )}
            </g>
          );
        })}

        {/* Sea Edges & Player Jalur Perahu */}
        {topology.edges.map((edge) => {
          const pA = getVertexSvgCoords(
            topology.vertices[edge.vA].vx,
            topology.vertices[edge.vA].vy,
          );
          const pB = getVertexSvgCoords(
            topology.vertices[edge.vB].vx,
            topology.vertices[edge.vB].vy,
          );
          const x1 = pA.x * SCALE;
          const y1 = pA.y * SCALE;
          const x2 = pB.x * SCALE;
          const y2 = pB.y * SCALE;
          const ownerUid = state.ownersByEdge[String(edge.id)];
          const isTarget = legalEdges.has(edge.id);

          return (
            <g
              key={`edge_${edge.id}`}
              onClick={() => {
                if (!busy && isTarget && onSelectEdge) {
                  onSelectEdge(edge.id);
                }
              }}
              style={{ cursor: !busy && isTarget ? 'pointer' : 'default' }}
            >
              {ownerUid ? (
                <>
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={isDark ? '#0F1322' : '#3D2C2E'}
                    strokeWidth={15}
                    strokeLinecap="round"
                  />
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={playerColorByUid[ownerUid] ?? '#F59E0B'}
                    strokeWidth={9.5}
                    strokeLinecap="round"
                  />
                </>
              ) : (
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={isTarget ? targetColor : emptyEdgeStroke}
                  strokeWidth={isTarget ? 10 : 3}
                  strokeLinecap="round"
                  strokeDasharray={isTarget ? '8 6' : undefined}
                />
              )}
              {/* Invisible wide hit area for mobile finger tap */}
              {isTarget && (
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="transparent"
                  strokeWidth={38}
                  strokeLinecap="round"
                />
              )}
            </g>
          );
        })}

        {/* Vertices & Player Pos Kampung / Benteng Kota */}
        {topology.vertices.map((vertex) => {
          const p = getVertexSvgCoords(vertex.vx, vertex.vy);
          const x = p.x * SCALE;
          const y = p.y * SCALE;
          const slot = state.ownersByVertex[String(vertex.id)];
          const isTarget = legalVertices.has(vertex.id);

          return (
            <g
              key={`vert_${vertex.id}`}
              transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)})`}
              onClick={() => {
                if (!busy && isTarget && onSelectVertex) {
                  onSelectVertex(vertex.id);
                }
              }}
              style={{ cursor: !busy && isTarget ? 'pointer' : 'default' }}
            >
              {isTarget && (
                <circle
                  cx={0}
                  cy={0}
                  r={22}
                  fill={isDark ? 'rgba(251,191,36,0.28)' : 'rgba(159,18,57,0.18)'}
                  stroke={targetColor}
                  strokeWidth={4}
                />
              )}

              {slot ? (
                slot.kind === 'benteng' ? (
                  <g>
                    {/* Fortress crown polygon */}
                    <polygon
                      points="-16,13 -16,-6 -9,-6 -9,-15 0,-15 0,-6 9,-6 9,-15 16,-15 16,13"
                      fill={playerColorByUid[slot.ownerUid] ?? '#F59E0B'}
                      stroke={isDark ? '#F1F5F9' : '#3D2C2E'}
                      strokeWidth={3.5}
                      strokeLinejoin="round"
                    />
                    <circle
                      cx={0}
                      cy={3}
                      r={4}
                      fill={isDark ? '#0F1322' : '#F5EDF0'}
                    />
                  </g>
                ) : (
                  /* Pos Kampung house polygon */
                  <polygon
                    points="-13,11 -13,-4 0,-15 13,-4 13,11"
                    fill={playerColorByUid[slot.ownerUid] ?? '#F59E0B'}
                    stroke={isDark ? '#F1F5F9' : '#3D2C2E'}
                    strokeWidth={3.2}
                    strokeLinejoin="round"
                  />
                )
              ) : isTarget ? (
                <circle
                  cx={0}
                  cy={0}
                  r={10}
                  fill={targetColor}
                  stroke={isDark ? '#0F1322' : '#F5EDF0'}
                  strokeWidth={2.5}
                />
              ) : (
                <circle
                  cx={0}
                  cy={0}
                  r={4.5}
                  fill={isDark ? '#334155' : '#A69590'}
                  opacity={0.55}
                />
              )}

              {/* Generous invisible hit circle for mobile finger targets */}
              {isTarget && (
                <circle cx={0} cy={0} r={30} fill="transparent" />
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
