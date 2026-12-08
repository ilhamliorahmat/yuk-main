'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Brush, Check, Play, RotateCcw, Undo2 } from 'lucide-react';
import { motion } from 'motion/react';
import type { LukisanStroke } from '@/lib/games/types';

interface PelukisCanvasProps {
  strokes: LukisanStroke[];
  interactive?: boolean;
  inkColor?: string;
  onSubmitStroke?: (points: number[]) => Promise<void> | void;
  busy?: boolean;
  turnOrder?: string[];
  turnNamesByUid?: Record<string, string>;
  turnColorsByUid?: Record<string, string>;
  allowReplay?: boolean;
  autoPlayReplay?: boolean;
  caption?: string;
}

function toPolylinePoints(flat: number[]): string {
  const coords: string[] = [];
  for (let i = 0; i + 1 < flat.length; i += 2) {
    coords.push(`${flat[i]},${flat[i + 1]}`);
  }
  return coords.join(' ');
}

export function PelukisCanvas({
  strokes,
  interactive = false,
  inkColor = '#9F1239',
  onSubmitStroke,
  busy = false,
  turnOrder = [],
  turnNamesByUid = {},
  turnColorsByUid = {},
  allowReplay = false,
  autoPlayReplay = false,
  caption,
}: PelukisCanvasProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const isDrawingRef = useRef(false);
  const activePointerIdRef = useRef<number | null>(null);
  const [draftState, setDraftState] = useState<{ strokeCount: number; points: number[] }>({
    strokeCount: -1,
    points: [],
  });
  const [replayCount, setReplayCount] = useState<number | null>(() =>
    autoPlayReplay && strokes.length > 0 ? 0 : null,
  );

  const draftPoints =
    interactive && draftState.strokeCount === strokes.length ? draftState.points : [];

  useEffect(() => {
    if (!interactive) {
      isDrawingRef.current = false;
      activePointerIdRef.current = null;
    }
  }, [interactive]);

  useEffect(() => {
    if (replayCount === null) return;
    if (replayCount >= strokes.length) {
      const doneTimer = window.setTimeout(() => setReplayCount(null), 500);
      return () => window.clearTimeout(doneTimer);
    }
    const stepTimer = window.setTimeout(() => {
      setReplayCount((prev) => (prev === null ? null : prev + 1));
    }, 450);
    return () => window.clearTimeout(stepTimer);
  }, [replayCount, strokes.length]);

  const visibleStrokes = useMemo(() => {
    if (replayCount === null) return strokes;
    return strokes.slice(0, replayCount);
  }, [strokes, replayCount]);

  const strokeCountsByUid = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const s of strokes) {
      counts[s.uid] = (counts[s.uid] ?? 0) + 1;
    }
    return counts;
  }, [strokes]);

  const getNormalizedPoint = (clientX: number, clientY: number): [number, number] | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const x = Math.max(0, Math.min(1000, Math.round(((clientX - rect.left) / rect.width) * 1000)));
    const y = Math.max(0, Math.min(1000, Math.round(((clientY - rect.top) / rect.height) * 1000)));
    return [x, y];
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!interactive || busy) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const pt = getNormalizedPoint(e.clientX, e.clientY);
    if (!pt) return;

    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore pointer capture error in synthetic/unsupported environments
    }
    isDrawingRef.current = true;
    activePointerIdRef.current = e.pointerId;
    setDraftState({ strokeCount: strokes.length, points: [pt[0], pt[1]] });
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!interactive || !isDrawingRef.current) return;
    if (activePointerIdRef.current !== null && e.pointerId !== activePointerIdRef.current) return;
    const pt = getNormalizedPoint(e.clientX, e.clientY);
    if (!pt) return;

    setDraftState((prev) => {
      const current = prev.strokeCount === strokes.length ? prev.points : [];
      if (current.length < 2) {
        return { strokeCount: strokes.length, points: [pt[0], pt[1]] };
      }
      const lastX = current[current.length - 2];
      const lastY = current[current.length - 1];
      if (Math.hypot(pt[0] - lastX, pt[1] - lastY) < 4) {
        return prev;
      }
      return { strokeCount: strokes.length, points: [...current, pt[0], pt[1]] };
    });
  };

  const finishPointerStroke = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isDrawingRef.current) return;
    if (activePointerIdRef.current !== null && e.pointerId !== activePointerIdRef.current) return;
    isDrawingRef.current = false;
    activePointerIdRef.current = null;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release errors
    }
  };

  const handleClearDraft = () => {
    setDraftState({ strokeCount: strokes.length, points: [] });
  };

  const handleSendDraft = async () => {
    if (!onSubmitStroke || draftPoints.length < 4 || busy) return;
    const toSend = [...draftPoints];
    await onSubmitStroke(toSend);
    setDraftState({ strokeCount: strokes.length, points: [] });
  };

  const hasDraft = draftPoints.length >= 4;
  const isReplaying = replayCount !== null;

  return (
    <div className="space-y-3">
      {/* Warm Sketchpad Canvas Board (preserve #FBF6F8 drawing paper in both modes) */}
      <div className="relative rounded-2xl bg-[#FBF6F8] border-2 border-ym-border/70 overflow-hidden shadow-sm">
        <svg
          ref={svgRef}
          viewBox="0 0 1000 1000"
          role="img"
          aria-label="Kanvas bersama Pelukis Gadungan"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishPointerStroke}
          onPointerCancel={finishPointerStroke}
          className={`w-full aspect-square block touch-none select-none ${
            interactive && !busy ? 'cursor-crosshair' : 'cursor-default'
          }`}
        >
          <defs>
            <pattern
              id="pelukis-grid"
              width="250"
              height="250"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 250 0 L 0 0 0 250"
                fill="none"
                stroke="rgba(136, 111, 104, 0.16)"
                strokeWidth="2"
              />
            </pattern>
          </defs>
          <rect x="0" y="0" width="1000" height="1000" fill="url(#pelukis-grid)" />

          {/* Committed Strokes with subtle dark contour so bright inks stay crisp on paper */}
          {visibleStrokes.map((stroke) => {
            const pts = toPolylinePoints(stroke.points);
            return (
              <g key={`${stroke.strokeIndex}-${stroke.uid}`}>
                <motion.polyline
                  initial={isReplaying ? { opacity: 0, pathLength: 0.15 } : false}
                  animate={{ opacity: 0.28, pathLength: 1 }}
                  transition={{ duration: 0.35, ease: 'easeOut' }}
                  points={pts}
                  fill="none"
                  stroke="#3D2C2E"
                  strokeWidth={16}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <motion.polyline
                  initial={isReplaying ? { opacity: 0, pathLength: 0.15 } : false}
                  animate={{ opacity: 1, pathLength: 1 }}
                  transition={{ duration: 0.35, ease: 'easeOut' }}
                  points={pts}
                  fill="none"
                  stroke={stroke.color || '#3D2C2E'}
                  strokeWidth={12}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            );
          })}

          {/* Local Unsent Draft Stroke */}
          {interactive && draftPoints.length >= 2 && (
            <g>
              <polyline
                points={toPolylinePoints(
                  draftPoints.length === 2
                    ? [
                        draftPoints[0],
                        draftPoints[1],
                        Math.min(1000, draftPoints[0] + 2),
                        Math.min(1000, draftPoints[1] + 2),
                      ]
                    : draftPoints,
                )}
                fill="none"
                stroke="#3D2C2E"
                strokeWidth={16}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeOpacity={0.28}
              />
              <polyline
                points={toPolylinePoints(
                  draftPoints.length === 2
                    ? [
                        draftPoints[0],
                        draftPoints[1],
                        Math.min(1000, draftPoints[0] + 2),
                        Math.min(1000, draftPoints[1] + 2),
                      ]
                    : draftPoints,
                )}
                fill="none"
                stroke={inkColor}
                strokeWidth={12.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeOpacity={0.95}
              />
            </g>
          )}
        </svg>

        {visibleStrokes.length === 0 && draftPoints.length === 0 && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
            <Brush className="w-8 h-8 text-[#886F68] mb-2" />
            <p className="text-xs sm:text-sm font-semibold text-[#564B4D]">
              {interactive
                ? 'Tarik 1 garis kontinu dengan jarimu di atas kanvas ini'
                : 'Kanvas masih kosong. Menunggu goresan pertama...'}
            </p>
          </div>
        )}

        {interactive && (
          <div className="pointer-events-none absolute top-3 left-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-ym-surface/95 border border-ym-border/60 text-xs font-bold text-ym-ink">
            <span
              className="w-3 h-3 rounded-full shrink-0 border border-ym-border/50"
              style={{ backgroundColor: inkColor }}
            />
            <span>Warna Tintamu</span>
          </div>
        )}

        {isReplaying && (
          <div className="pointer-events-none absolute top-3 right-3 px-3 py-1.5 rounded-xl bg-ym-accent-solid border border-ym-border/40 text-xs font-bold text-ym-on-accent tabular-nums">
            Replay {Math.min(replayCount, strokes.length)} / {strokes.length}
          </div>
        )}
      </div>

      {caption && <p className="text-xs text-ym-secondary leading-relaxed">{caption}</p>}

      {interactive && (
        <div className="flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            disabled={busy || draftPoints.length === 0}
            onClick={handleClearDraft}
            className="min-h-[44px] px-4 rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/60 hover:border-ym-ink text-ym-ink font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Undo2 className="w-4 h-4" />
            <span>Ulangi Garis</span>
          </button>

          <button
            type="button"
            disabled={busy || !hasDraft}
            onClick={() => void handleSendDraft()}
            className="flex-1 min-h-[44px] px-4 rounded-xl bg-ym-emerald-solid hover:opacity-90 text-ym-on-emerald font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-opacity cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Check className="w-4 h-4" />
            <span>{busy ? 'Mengirim Goresan...' : 'Kirim Garis'}</span>
          </button>
        </div>
      )}

      {allowReplay && strokes.length > 0 && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setReplayCount(isReplaying ? null : 0)}
            className="min-h-[40px] px-3.5 rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/60 hover:border-ym-ink text-xs font-bold text-ym-accent inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            {isReplaying ? (
              <>
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Tampilkan Semua ({strokes.length})</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                <span>Putar Ulang Goresan ({strokes.length})</span>
              </>
            )}
          </button>
        </div>
      )}

      {turnOrder.length > 0 && (
        <div className="flex flex-wrap gap-2 pt-1">
          {turnOrder.map((uid) => {
            const color = turnColorsByUid[uid] ?? '#64748B';
            const name = turnNamesByUid[uid] ?? 'Pemain';
            const count = strokeCountsByUid[uid] ?? 0;
            return (
              <div
                key={uid}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-ym-bg dark:bg-ym-elevated border border-ym-border/45 text-xs text-ym-ink"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0 border border-ym-border/40"
                  style={{ backgroundColor: color }}
                />
                <span className="font-semibold truncate max-w-[110px]">{name}</span>
                <span className="text-[11px] font-mono-tabular text-ym-dim">({count})</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
