/**
 * Board grid coordinates & camera choreography helpers for the 11x11 (40-tile) board.
 *
 * Grid tracks use asymmetric proportions:
 *   - Corner tracks (index 0 & 10): 1.35fr
 *   - Edge tracks (index 1..9): 1fr
 *   - Total track units = 1.35 + 9 + 1.35 = 11.7
 *
 * Tile #1 (index 0) sits at bottom-right (col 10, row 10):
 *  - Bottom row (right -> left): index 0..10  (cols 10..0, row 10)
 *  - Left col   (bottom -> top): index 11..20 (col 0, rows 9..0)
 *  - Top row    (left -> right): index 21..30 (cols 1..10, row 0)
 *  - Right col  (top -> bottom): index 31..39 (col 10, rows 1..9)
 */

export const BOS_CORNER_TRACK_WEIGHT = 1.35;
export const BOS_TOTAL_TRACK_UNITS = BOS_CORNER_TRACK_WEIGHT * 2 + 9; // 11.7

export function getTrackCenterPercent(trackIndex: number): number {
  const safe = Math.max(0, Math.min(10, trackIndex));
  let centerUnits: number;
  if (safe === 0) {
    centerUnits = BOS_CORNER_TRACK_WEIGHT / 2;
  } else if (safe === 10) {
    centerUnits = BOS_CORNER_TRACK_WEIGHT + 9 + BOS_CORNER_TRACK_WEIGHT / 2;
  } else {
    centerUnits = BOS_CORNER_TRACK_WEIGHT + (safe - 1) + 0.5;
  }
  return (centerUnits / BOS_TOTAL_TRACK_UNITS) * 100;
}

export interface TileGridCoord {
  index: number;
  col: number; // 0..10
  row: number; // 0..10
  edge: 'corner' | 'bottom' | 'left' | 'top' | 'right';
  /** Center X in board percentage (0..100) */
  xPercent: number;
  /** Center Y in board percentage (0..100) */
  yPercent: number;
}

export function getTileGridCoord(tileIndex: number): TileGridCoord {
  const idx = ((tileIndex % 40) + 40) % 40;
  let col = 10;
  let row = 10;
  let edge: TileGridCoord['edge'] = 'corner';

  if (idx <= 10) {
    col = 10 - idx;
    row = 10;
    edge = idx === 0 || idx === 10 ? 'corner' : 'bottom';
  } else if (idx <= 20) {
    col = 0;
    row = 10 - (idx - 10);
    edge = idx === 20 ? 'corner' : 'left';
  } else if (idx <= 30) {
    col = idx - 20;
    row = 0;
    edge = idx === 30 ? 'corner' : 'top';
  } else {
    col = 10;
    row = idx - 30;
    edge = 'right';
  }

  return {
    index: idx,
    col,
    row,
    edge,
    xPercent: getTrackCenterPercent(col),
    yPercent: getTrackCenterPercent(row),
  };
}

/**
 * Generates step-by-step tile path between `from` and `from + steps` (supports negative backward steps).
 */
export function buildBoardStepPath(fromIndex: number, signedSteps: number): number[] {
  const start = ((fromIndex % 40) + 40) % 40;
  if (signedSteps === 0) return [];
  const dir = signedSteps > 0 ? 1 : -1;
  const total = Math.abs(signedSteps);
  const path: number[] = [];
  for (let i = 1; i <= total; i++) {
    path.push((((start + dir * i) % 40) + 40) % 40);
  }
  return path;
}

/**
 * Computes clamped GPU camera translation (%) so zoomed board stays framed nicely inside viewport.
 */
export function computeZoomCameraTransform(
  focusTileIndex: number,
  zoom: number,
): { txPercent: number; tyPercent: number; scale: number } {
  if (zoom <= 1.02) {
    return { txPercent: 0, tyPercent: 0, scale: 1 };
  }
  const { xPercent, yPercent } = getTileGridCoord(focusTileIndex);
  // Target point offset from center (50, 50)
  const rawTx = (50 - xPercent) * (zoom - 0.15);
  const rawTy = (50 - yPercent) * (zoom - 0.15);
  const maxOffset = ((zoom - 1) / zoom) * 50 * zoom;
  return {
    txPercent: Math.max(-maxOffset, Math.min(maxOffset, rawTx)),
    tyPercent: Math.max(-maxOffset, Math.min(maxOffset, rawTy)),
    scale: zoom,
  };
}

