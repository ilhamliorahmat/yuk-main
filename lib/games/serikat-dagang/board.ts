import type {
  SerikatBuildingSlot,
  SerikatDevCardType,
  SerikatEdgeDef,
  SerikatHexTile,
  SerikatResourceBundle,
  SerikatResourceId,
  SerikatTerrainId,
  SerikatVertexDef,
} from '../types';

export const SERIKAT_RESOURCES: SerikatResourceId[] = [
  'kayu',
  'batu',
  'rempah',
  'padi',
  'emas',
];

export const SERIKAT_RESOURCE_META: Record<
  SerikatResourceId,
  {
    id: SerikatResourceId;
    label: string;
    shortLabel: string;
    terrainLabel: string;
    lightColorHex: string;
    darkColorHex: string;
  }
> = {
  kayu: {
    id: 'kayu',
    label: 'Kayu Jati',
    shortLabel: 'Kayu',
    terrainLabel: 'Hutan Jati',
    lightColorHex: '#166534',
    darkColorHex: '#10B981',
  },
  batu: {
    id: 'batu',
    label: 'Batu Andesit',
    shortLabel: 'Batu',
    terrainLabel: 'Tambang Batu',
    lightColorHex: '#424C55',
    darkColorHex: '#94A3B8',
  },
  rempah: {
    id: 'rempah',
    label: 'Rempah Pala',
    shortLabel: 'Rempah',
    terrainLabel: 'Kebun Rempah',
    lightColorHex: '#9F1239',
    darkColorHex: '#FB7185',
  },
  padi: {
    id: 'padi',
    label: 'Padi Subak',
    shortLabel: 'Padi',
    terrainLabel: 'Sawah Subak',
    lightColorHex: '#B45309',
    darkColorHex: '#FBBF24',
  },
  emas: {
    id: 'emas',
    label: 'Emas Nusantara',
    shortLabel: 'Emas',
    terrainLabel: 'Teluk Emas',
    lightColorHex: '#6E514A',
    darkColorHex: '#F59E0B',
  },
};

export const SERIKAT_COSTS: Record<
  'jalur' | 'kampung' | 'benteng' | 'kartu_niaga',
  SerikatResourceBundle
> = {
  jalur: { kayu: 1, batu: 1, rempah: 0, padi: 0, emas: 0 },
  kampung: { kayu: 1, batu: 1, rempah: 1, padi: 1, emas: 0 },
  benteng: { kayu: 0, batu: 0, rempah: 0, padi: 2, emas: 3 },
  kartu_niaga: { kayu: 0, batu: 0, rempah: 1, padi: 1, emas: 1 },
};

export const SERIKAT_MAX_PIECES = {
  kampung: 5,
  benteng: 4,
  jalur: 15,
};

export const SERIKAT_DEV_CARD_META: Record<
  SerikatDevCardType,
  { type: SerikatDevCardType; title: string; description: string }
> = {
  kawal_armada: {
    type: 'kawal_armada',
    title: 'Kawal Armada',
    description:
      'Pindahkan Bajak Laut ke pulau lain dan curi 1 kartu acak. 3+ terbuka memberi gelar Armada Terbesar (+2 VP).',
  },
  monopoli: {
    type: 'monopoli',
    title: 'Monopoli Rempah',
    description:
      'Pilih 1 sumber daya, lalu tarik semua stok sumber daya itu dari seluruh lawan.',
  },
  bangun_jalan: {
    type: 'bangun_jalan',
    title: 'Ekspedisi Phinisi',
    description:
      'Bangun hingga 2 Jalur Perahu gratis sekaligus di giliran ini.',
  },
  panen_melimpah: {
    type: 'panen_melimpah',
    title: 'Panen Melimpah',
    description: 'Ambil 2 sumber daya pilihanmu langsung dari Bank.',
  },
  piagam_kejayaan: {
    type: 'piagam_kejayaan',
    title: 'Piagam Kejayaan',
    description:
      'Memberi +1 Poin Kejayaan rahasia yang otomatis dihitung menuju kemenangan.',
  },
};

export const SERIKAT_ISLAND_NAMES: string[] = [
  'Banda Neira',
  'Ternate',
  'Palembang',
  'Banjarmasin',
  'Cirebon',
  'Makassar',
  'Surabaya',
  'Malaka',
  'Subak Ubud',
  'Samarinda',
  'Tanjung Perak',
  'Ambon',
  'Kupang',
  'Lombok',
  'Belitung',
  'Manado',
  'Bengkulu',
  'Tidore',
  'Sunda Kelapa',
  'Pontianak',
  'Gorontalo',
  'Labuan Bajo',
  'Sorong',
  'Aceh',
  'Semarang',
  'Padang',
  'Madura',
  'Sumbawa',
  'Halmahera',
];

export interface SerikatBoardTopology {
  boardSize: 'standar' | 'raya';
  axialCoords: Array<{ q: number; r: number }>;
  hexCorners: number[][];
  hexEdges: number[][];
  hexNeighbors: number[][];
  vertices: SerikatVertexDef[];
  edges: SerikatEdgeDef[];
  harborEdges: Array<{
    edgeId: number;
    vA: number;
    vB: number;
    kind: 'umum_3_1' | SerikatResourceId;
    label: string;
    nx: number;
    ny: number;
  }>;
  viewBox: { minX: number; minY: number; width: number; height: number };
}

const SQRT3 = Math.sqrt(3);

export function emptyResourceBundle(): SerikatResourceBundle {
  return { kayu: 0, batu: 0, rempah: 0, padi: 0, emas: 0 };
}

export function cloneResourceBundle(
  src?: Partial<Record<SerikatResourceId, number>> | null,
): SerikatResourceBundle {
  return {
    kayu: Math.max(0, Math.floor(src?.kayu ?? 0)),
    batu: Math.max(0, Math.floor(src?.batu ?? 0)),
    rempah: Math.max(0, Math.floor(src?.rempah ?? 0)),
    padi: Math.max(0, Math.floor(src?.padi ?? 0)),
    emas: Math.max(0, Math.floor(src?.emas ?? 0)),
  };
}

export function totalResources(bundle: SerikatResourceBundle): number {
  return bundle.kayu + bundle.batu + bundle.rempah + bundle.padi + bundle.emas;
}

export function canAffordBundle(
  have: SerikatResourceBundle,
  cost: SerikatResourceBundle,
): boolean {
  return SERIKAT_RESOURCES.every((r) => have[r] >= cost[r]);
}

export function addResourceBundle(
  base: SerikatResourceBundle,
  delta: Partial<Record<SerikatResourceId, number>>,
): SerikatResourceBundle {
  return {
    kayu: base.kayu + Math.max(0, Math.floor(delta.kayu ?? 0)),
    batu: base.batu + Math.max(0, Math.floor(delta.batu ?? 0)),
    rempah: base.rempah + Math.max(0, Math.floor(delta.rempah ?? 0)),
    padi: base.padi + Math.max(0, Math.floor(delta.padi ?? 0)),
    emas: base.emas + Math.max(0, Math.floor(delta.emas ?? 0)),
  };
}

export function subtractResourceBundle(
  base: SerikatResourceBundle,
  cost: Partial<Record<SerikatResourceId, number>>,
): SerikatResourceBundle {
  return {
    kayu: Math.max(0, base.kayu - Math.max(0, Math.floor(cost.kayu ?? 0))),
    batu: Math.max(0, base.batu - Math.max(0, Math.floor(cost.batu ?? 0))),
    rempah: Math.max(0, base.rempah - Math.max(0, Math.floor(cost.rempah ?? 0))),
    padi: Math.max(0, base.padi - Math.max(0, Math.floor(cost.padi ?? 0))),
    emas: Math.max(0, base.emas - Math.max(0, Math.floor(cost.emas ?? 0))),
  };
}

export function getVertexSvgCoords(vx: number, vy: number): { x: number; y: number } {
  return {
    x: (SQRT3 / 2) * vx,
    y: 0.5 * vy,
  };
}

export function getHexCenterSvgCoords(q: number, r: number): { x: number; y: number } {
  return {
    x: (SQRT3 / 2) * (2 * q + r),
    y: 0.5 * (3 * r),
  };
}

function axialCoordsForBoard(boardSize: 'standar' | 'raya'): Array<{ q: number; r: number }> {
  const coords: Array<{ q: number; r: number }> = [];
  if (boardSize === 'standar') {
    for (let r = -2; r <= 2; r += 1) {
      const qMin = Math.max(-2, -r - 2);
      const qMax = Math.min(2, -r + 2);
      for (let q = qMin; q <= qMax; q += 1) {
        coords.push({ q, r });
      }
    }
    return coords;
  }

  // 29-hex Nusantara Raya archipelago (rows: 5, 6, 7, 6, 5)
  const ranges: Record<number, [number, number]> = {
    [-2]: [0, 4],
    [-1]: [-1, 4],
    [0]: [-2, 4],
    [1]: [-2, 3],
    [2]: [-2, 2],
  };
  for (let r = -2; r <= 2; r += 1) {
    const [qMin, qMax] = ranges[r];
    for (let q = qMin; q <= qMax; q += 1) {
      coords.push({ q, r });
    }
  }
  return coords;
}

const TOPOLOGY_CACHE: Partial<Record<'standar' | 'raya', SerikatBoardTopology>> = {};

export function getSerikatTopology(boardSize: 'standar' | 'raya'): SerikatBoardTopology {
  const cached = TOPOLOGY_CACHE[boardSize];
  if (cached) return cached;

  const axialCoords = axialCoordsForBoard(boardSize);
  const hexByCoordKey = new Map<string, number>();
  axialCoords.forEach((c, idx) => hexByCoordKey.set(`${c.q},${c.r}`, idx));

  // Clockwise corner offsets starting at top vertex (vx, vy integer lattice)
  const CORNER_OFFSETS: Array<[number, number]> = [
    [0, -2],
    [1, -1],
    [1, 1],
    [0, 2],
    [-1, 1],
    [-1, -1],
  ];

  const vertexPosByKey = new Map<string, { vx: number; vy: number }>();
  const hexCornerKeys: string[][] = [];

  for (const { q, r } of axialCoords) {
    const hx = 2 * q + r;
    const hy = 3 * r;
    const keys: string[] = [];
    for (const [dx, dy] of CORNER_OFFSETS) {
      const vx = hx + dx;
      const vy = hy + dy;
      const key = `${vx},${vy}`;
      keys.push(key);
      if (!vertexPosByKey.has(key)) {
        vertexPosByKey.set(key, { vx, vy });
      }
    }
    hexCornerKeys.push(keys);
  }

  const sortedVertEntries = Array.from(vertexPosByKey.entries()).sort((a, b) => {
    if (a[1].vy !== b[1].vy) return a[1].vy - b[1].vy;
    return a[1].vx - b[1].vx;
  });

  const vertexIdByKey = new Map<string, number>();
  const vertices: SerikatVertexDef[] = sortedVertEntries.map(([key, pos], id) => {
    vertexIdByKey.set(key, id);
    return {
      id,
      vx: pos.vx,
      vy: pos.vy,
      hexIndices: [],
      adjacentVertexIds: [],
      adjacentEdgeIds: [],
      harborKind: 'none',
    };
  });

  const hexCorners: number[][] = hexCornerKeys.map((keys, hexIdx) =>
    keys.map((key) => {
      const vid = vertexIdByKey.get(key)!;
      vertices[vid].hexIndices.push(hexIdx);
      return vid;
    }),
  );

  const edgeDataByKey = new Map<string, { vA: number; vB: number; hexIndices: number[] }>();
  const hexEdgeKeys: string[][] = [];

  hexCorners.forEach((corners, hexIdx) => {
    const eKeys: string[] = [];
    for (let i = 0; i < 6; i += 1) {
      const a = corners[i];
      const b = corners[(i + 1) % 6];
      const vA = Math.min(a, b);
      const vB = Math.max(a, b);
      const ek = `${vA}-${vB}`;
      eKeys.push(ek);
      const existing = edgeDataByKey.get(ek);
      if (existing) {
        if (!existing.hexIndices.includes(hexIdx)) existing.hexIndices.push(hexIdx);
      } else {
        edgeDataByKey.set(ek, { vA, vB, hexIndices: [hexIdx] });
      }
    }
    hexEdgeKeys.push(eKeys);
  });

  const sortedEdgeEntries = Array.from(edgeDataByKey.entries()).sort((a, b) => {
    if (a[1].vA !== b[1].vA) return a[1].vA - b[1].vA;
    return a[1].vB - b[1].vB;
  });

  const edgeIdByKey = new Map<string, number>();
  const edges: SerikatEdgeDef[] = sortedEdgeEntries.map(([ek, e], id) => {
    edgeIdByKey.set(ek, id);
    vertices[e.vA].adjacentEdgeIds.push(id);
    vertices[e.vB].adjacentEdgeIds.push(id);
    if (!vertices[e.vA].adjacentVertexIds.includes(e.vB)) {
      vertices[e.vA].adjacentVertexIds.push(e.vB);
    }
    if (!vertices[e.vB].adjacentVertexIds.includes(e.vA)) {
      vertices[e.vB].adjacentVertexIds.push(e.vA);
    }
    return {
      id,
      vA: e.vA,
      vB: e.vB,
      hexIndices: e.hexIndices,
    };
  });

  vertices.forEach((v) => {
    v.hexIndices.sort((a, b) => a - b);
    v.adjacentVertexIds.sort((a, b) => a - b);
    v.adjacentEdgeIds.sort((a, b) => a - b);
  });

  const hexEdges: number[][] = hexEdgeKeys.map((keys) =>
    keys.map((k) => edgeIdByKey.get(k)!),
  );

  const DIRS: Array<[number, number]> = [
    [1, 0],
    [1, -1],
    [0, -1],
    [-1, 0],
    [-1, 1],
    [0, 1],
  ];
  const hexNeighbors: number[][] = axialCoords.map(({ q, r }) => {
    const out: number[] = [];
    for (const [dq, dr] of DIRS) {
      const nIdx = hexByCoordKey.get(`${q + dq},${r + dr}`);
      if (nIdx !== undefined) out.push(nIdx);
    }
    return out;
  });

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const v of vertices) {
    const { x, y } = getVertexSvgCoords(v.vx, v.vy);
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;

  const boundary = edges
    .filter((e) => e.hexIndices.length === 1)
    .map((e) => {
      const p1 = getVertexSvgCoords(vertices[e.vA].vx, vertices[e.vA].vy);
      const p2 = getVertexSvgCoords(vertices[e.vB].vx, vertices[e.vB].vy);
      const mx = (p1.x + p2.x) / 2;
      const my = (p1.y + p2.y) / 2;
      const hc = axialCoords[e.hexIndices[0]];
      const hCenter = getHexCenterSvgCoords(hc.q, hc.r);
      const dx = mx - hCenter.x;
      const dy = my - hCenter.y;
      const len = Math.hypot(dx, dy) || 1;
      return {
        edge: e,
        angle: Math.atan2(my - cy, mx - cx),
        nx: Number((dx / len).toFixed(4)),
        ny: Number((dy / len).toFixed(4)),
      };
    })
    .sort((a, b) => a.angle - b.angle);

  const harborSpecs: Array<{ kind: 'umum_3_1' | SerikatResourceId; label: string }> =
    boardSize === 'standar'
      ? [
          { kind: 'umum_3_1', label: '3:1' },
          { kind: 'kayu', label: '2:1 Kayu' },
          { kind: 'umum_3_1', label: '3:1' },
          { kind: 'batu', label: '2:1 Batu' },
          { kind: 'rempah', label: '2:1 Rempah' },
          { kind: 'umum_3_1', label: '3:1' },
          { kind: 'padi', label: '2:1 Padi' },
          { kind: 'emas', label: '2:1 Emas' },
          { kind: 'umum_3_1', label: '3:1' },
        ]
      : [
          { kind: 'umum_3_1', label: '3:1' },
          { kind: 'kayu', label: '2:1 Kayu' },
          { kind: 'umum_3_1', label: '3:1' },
          { kind: 'batu', label: '2:1 Batu' },
          { kind: 'umum_3_1', label: '3:1' },
          { kind: 'rempah', label: '2:1 Rempah' },
          { kind: 'umum_3_1', label: '3:1' },
          { kind: 'padi', label: '2:1 Padi' },
          { kind: 'umum_3_1', label: '3:1' },
          { kind: 'emas', label: '2:1 Emas' },
          { kind: 'umum_3_1', label: '3:1' },
        ];

  const harborEdges: SerikatBoardTopology['harborEdges'] = [];
  const stride = boundary.length / harborSpecs.length;
  harborSpecs.forEach((spec, idx) => {
    const chosen = boundary[Math.floor(idx * stride) % boundary.length];
    vertices[chosen.edge.vA].harborKind = spec.kind;
    vertices[chosen.edge.vB].harborKind = spec.kind;
    harborEdges.push({
      edgeId: chosen.edge.id,
      vA: chosen.edge.vA,
      vB: chosen.edge.vB,
      kind: spec.kind,
      label: spec.label,
      nx: chosen.nx,
      ny: chosen.ny,
    });
  });

  const pad = 1.2;
  const topology: SerikatBoardTopology = {
    boardSize,
    axialCoords,
    hexCorners,
    hexEdges,
    hexNeighbors,
    vertices,
    edges,
    harborEdges,
    viewBox: {
      minX: Number((minX - pad).toFixed(3)),
      minY: Number((minY - pad).toFixed(3)),
      width: Number((maxX - minX + pad * 2).toFixed(3)),
      height: Number((maxY - minY + pad * 2).toFixed(3)),
    },
  };

  TOPOLOGY_CACHE[boardSize] = topology;
  return topology;
}

export function buildSerikatBoardHexes(
  boardSize: 'standar' | 'raya',
  shuffleFn: <T>(items: T[]) => T[],
): { hexes: SerikatHexTile[]; pirateHexIndex: number } {
  const topo = getSerikatTopology(boardSize);
  const terrains: SerikatTerrainId[] =
    boardSize === 'standar'
      ? [
          'kayu', 'kayu', 'kayu', 'kayu',
          'rempah', 'rempah', 'rempah', 'rempah',
          'padi', 'padi', 'padi', 'padi',
          'batu', 'batu', 'batu',
          'emas', 'emas', 'emas',
          'selat_perompak',
        ]
      : [
          'kayu', 'kayu', 'kayu', 'kayu', 'kayu', 'kayu',
          'rempah', 'rempah', 'rempah', 'rempah', 'rempah', 'rempah',
          'padi', 'padi', 'padi', 'padi', 'padi', 'padi',
          'batu', 'batu', 'batu', 'batu', 'batu',
          'emas', 'emas', 'emas', 'emas', 'emas',
          'selat_perompak',
        ];

  const baseTokens: number[] =
    boardSize === 'standar'
      ? [2, 3, 3, 4, 4, 5, 5, 6, 6, 8, 8, 9, 9, 10, 10, 11, 11, 12]
      : [2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 5, 6, 6, 6, 8, 8, 8, 9, 9, 9, 10, 10, 10, 11, 11, 11, 12, 12];

  const shuffledTerrains = shuffleFn(terrains);
  const pirateHexIndex = shuffledTerrains.indexOf('selat_perompak');

  let bestTokens = shuffleFn(baseTokens);
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const candidate = shuffleFn(baseTokens);
    const assigned: Array<number | null> = [];
    let cIdx = 0;
    for (let h = 0; h < shuffledTerrains.length; h += 1) {
      assigned.push(
        shuffledTerrains[h] === 'selat_perompak' ? null : candidate[cIdx++],
      );
    }
    let hotAdjacent = false;
    for (let h = 0; h < assigned.length; h += 1) {
      if (assigned[h] === 6 || assigned[h] === 8) {
        if (
          topo.hexNeighbors[h].some((n) => assigned[n] === 6 || assigned[n] === 8)
        ) {
          hotAdjacent = true;
          break;
        }
      }
    }
    bestTokens = candidate;
    if (!hotAdjacent) break;
  }

  let tCursor = 0;
  const hexes: SerikatHexTile[] = topo.axialCoords.map((coord, idx) => {
    const terrain = shuffledTerrains[idx];
    const token = terrain === 'selat_perompak' ? null : bestTokens[tCursor++];
    return {
      index: idx,
      q: coord.q,
      r: coord.r,
      terrain,
      token,
      vertexIds: topo.hexCorners[idx],
      edgeIds: topo.hexEdges[idx],
    };
  });

  return { hexes, pirateHexIndex };
}

export function buildSerikatDevDeck(
  shuffleFn: <T>(items: T[]) => T[],
): SerikatDevCardType[] {
  const pool: SerikatDevCardType[] = [
    ...Array<SerikatDevCardType>(14).fill('kawal_armada'),
    ...Array<SerikatDevCardType>(5).fill('piagam_kejayaan'),
    ...Array<SerikatDevCardType>(2).fill('bangun_jalan'),
    ...Array<SerikatDevCardType>(2).fill('panen_melimpah'),
    ...Array<SerikatDevCardType>(2).fill('monopoli'),
  ];
  return shuffleFn(pool);
}

export function isVertexDistanceTwoValid(
  topo: SerikatBoardTopology,
  vertexId: number,
  ownersByVertex: Record<string, SerikatBuildingSlot>,
): boolean {
  if (ownersByVertex[String(vertexId)]) return false;
  const v = topo.vertices[vertexId];
  if (!v) return false;
  return v.adjacentVertexIds.every((nbId) => !ownersByVertex[String(nbId)]);
}

export function isVertexLegalSettlement(
  topo: SerikatBoardTopology,
  vertexId: number,
  uid: string,
  ownersByVertex: Record<string, SerikatBuildingSlot>,
  ownersByEdge: Record<string, string>,
  requireConnectedRoad: boolean,
): boolean {
  if (!isVertexDistanceTwoValid(topo, vertexId, ownersByVertex)) return false;
  if (!requireConnectedRoad) return true;
  const v = topo.vertices[vertexId];
  return v.adjacentEdgeIds.some((eid) => ownersByEdge[String(eid)] === uid);
}

export function isEdgeLegalRoad(
  topo: SerikatBoardTopology,
  edgeId: number,
  uid: string,
  ownersByVertex: Record<string, SerikatBuildingSlot>,
  ownersByEdge: Record<string, string>,
  mustAttachToVertexId?: number | null,
): boolean {
  if (ownersByEdge[String(edgeId)]) return false;
  const edge = topo.edges[edgeId];
  if (!edge) return false;

  if (mustAttachToVertexId !== undefined && mustAttachToVertexId !== null) {
    return edge.vA === mustAttachToVertexId || edge.vB === mustAttachToVertexId;
  }

  for (const endV of [edge.vA, edge.vB]) {
    const slot = ownersByVertex[String(endV)];
    if (slot?.ownerUid === uid) return true;
    if (slot && slot.ownerUid !== uid) continue;
    const vg = topo.vertices[endV];
    if (vg.adjacentEdgeIds.some((adjEdgeId) => ownersByEdge[String(adjEdgeId)] === uid)) {
      return true;
    }
  }
  return false;
}

export function getLegalSettlementVertices(
  topo: SerikatBoardTopology,
  uid: string,
  ownersByVertex: Record<string, SerikatBuildingSlot>,
  ownersByEdge: Record<string, string>,
  requireConnectedRoad: boolean,
): number[] {
  const out: number[] = [];
  for (const v of topo.vertices) {
    if (
      isVertexLegalSettlement(
        topo,
        v.id,
        uid,
        ownersByVertex,
        ownersByEdge,
        requireConnectedRoad,
      )
    ) {
      out.push(v.id);
    }
  }
  return out;
}

export function getLegalRoadEdges(
  topo: SerikatBoardTopology,
  uid: string,
  ownersByVertex: Record<string, SerikatBuildingSlot>,
  ownersByEdge: Record<string, string>,
  mustAttachToVertexId?: number | null,
): number[] {
  const out: number[] = [];
  for (const e of topo.edges) {
    if (
      isEdgeLegalRoad(
        topo,
        e.id,
        uid,
        ownersByVertex,
        ownersByEdge,
        mustAttachToVertexId,
      )
    ) {
      out.push(e.id);
    }
  }
  return out;
}

export function getLegalBentengVertices(
  uid: string,
  ownersByVertex: Record<string, SerikatBuildingSlot>,
): number[] {
  const out: number[] = [];
  for (const [vidStr, slot] of Object.entries(ownersByVertex)) {
    if (slot.ownerUid === uid && slot.kind === 'kampung') {
      out.push(Number(vidStr));
    }
  }
  return out.sort((a, b) => a - b);
}

export function computeLongestRouteLength(
  topo: SerikatBoardTopology,
  uid: string,
  ownersByVertex: Record<string, SerikatBuildingSlot>,
  ownersByEdge: Record<string, string>,
): number {
  const ownedEdges: number[] = [];
  for (const [eidStr, owner] of Object.entries(ownersByEdge)) {
    if (owner === uid) ownedEdges.push(Number(eidStr));
  }
  if (ownedEdges.length === 0) return 0;

  const adjByVertex = new Map<number, number[]>();
  for (const eid of ownedEdges) {
    const edge = topo.edges[eid];
    if (!edge) continue;
    const listA = adjByVertex.get(edge.vA) ?? [];
    listA.push(eid);
    adjByVertex.set(edge.vA, listA);
    const listB = adjByVertex.get(edge.vB) ?? [];
    listB.push(eid);
    adjByVertex.set(edge.vB, listB);
  }

  let maxLen = 0;
  const usedEdges = new Set<number>();

  const dfs = (vertexId: number, depth: number) => {
    if (depth > maxLen) maxLen = depth;
    const slot = ownersByVertex[String(vertexId)];
    if (depth > 0 && slot && slot.ownerUid !== uid) {
      return;
    }
    const candidateEdges = adjByVertex.get(vertexId) ?? [];
    for (const eid of candidateEdges) {
      if (usedEdges.has(eid)) continue;
      const edge = topo.edges[eid];
      const nextVertex = edge.vA === vertexId ? edge.vB : edge.vA;
      usedEdges.add(eid);
      dfs(nextVertex, depth + 1);
      usedEdges.delete(eid);
    }
  };

  for (const startVertex of adjByVertex.keys()) {
    dfs(startVertex, 0);
  }
  return maxLen;
}

export function getHarborRateForPlayer(
  topo: SerikatBoardTopology,
  uid: string,
  resource: SerikatResourceId,
  ownersByVertex: Record<string, SerikatBuildingSlot>,
): 2 | 3 | 4 {
  let best: 2 | 3 | 4 = 4;
  for (const [vidStr, slot] of Object.entries(ownersByVertex)) {
    if (slot.ownerUid !== uid) continue;
    const v = topo.vertices[Number(vidStr)];
    if (!v || v.harborKind === 'none') continue;
    if (v.harborKind === resource) return 2;
    if (v.harborKind === 'umum_3_1') best = 3;
  }
  return best;
}

export function getHarborSummaryForPlayer(
  topo: SerikatBoardTopology,
  uid: string,
  ownersByVertex: Record<string, SerikatBuildingSlot>,
): { hasGeneral31: boolean; specialists: SerikatResourceId[] } {
  let hasGeneral31 = false;
  const specialistSet = new Set<SerikatResourceId>();
  for (const [vidStr, slot] of Object.entries(ownersByVertex)) {
    if (slot.ownerUid !== uid) continue;
    const v = topo.vertices[Number(vidStr)];
    if (!v || v.harborKind === 'none') continue;
    if (v.harborKind === 'umum_3_1') hasGeneral31 = true;
    else specialistSet.add(v.harborKind);
  }
  return {
    hasGeneral31,
    specialists: Array.from(specialistSet),
  };
}
