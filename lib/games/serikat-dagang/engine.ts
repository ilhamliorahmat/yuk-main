import type {
  RoomPlayerDoc,
  SerikatBoardSize,
  SerikatDagangSettings,
  SerikatDagangState,
  SerikatDevCard,
  SerikatDevCardType,
  SerikatPlayerState,
  SerikatResourceBundle,
  SerikatResourceId,
  SerikatSetupMode,
} from '../types';
import {
  addResourceBundle,
  buildSerikatBoardHexes,
  buildSerikatDevDeck,
  canAffordBundle,
  cloneResourceBundle,
  computeLongestRouteLength,
  emptyResourceBundle,
  getHarborRateForPlayer,
  getLegalRoadEdges,
  getLegalSettlementVertices,
  getSerikatTopology,
  isEdgeLegalRoad,
  isVertexLegalSettlement,
  SERIKAT_COSTS,
  SERIKAT_DEV_CARD_META,
  SERIKAT_MAX_PIECES,
  SERIKAT_RESOURCES,
  SERIKAT_RESOURCE_META,
  subtractResourceBundle,
  totalResources,
} from './board';

export const DEFAULT_SERIKAT_SETTINGS: SerikatDagangSettings = {
  boardSize: 'auto',
  targetVp: 10,
  setupMode: 'draft',
  friendlyPirate: false,
};

export function sanitizeSerikatDagangSettings(
  raw?: Partial<SerikatDagangSettings> | null,
): SerikatDagangSettings {
  const boardSize: SerikatBoardSize =
    raw?.boardSize === 'standar' || raw?.boardSize === 'raya'
      ? raw.boardSize
      : 'auto';
  const targetVp: 8 | 10 | 12 =
    raw?.targetVp === 8 || raw?.targetVp === 12 ? raw.targetVp : 10;
  const setupMode: SerikatSetupMode =
    raw?.setupMode === 'cepat' ? 'cepat' : 'draft';
  const friendlyPirate = Boolean(raw?.friendlyPirate);
  return {
    boardSize,
    targetVp,
    setupMode,
    friendlyPirate,
  };
}

function appendLog(log: string[], line: string): string[] {
  return [line, ...log].slice(0, 14);
}

function cloneJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function diceWeight(token: number | null): number {
  if (!token) return 0;
  return Math.max(0, 6 - Math.abs(7 - token));
}

export function recalculateAllSerikatStats(state: SerikatDagangState): void {
  const topo = getSerikatTopology(state.activeBoardSize);
  const longestScores: Record<string, number> = {};

  for (const uid of state.turnOrder) {
    const p = state.playersByUid[uid];
    if (!p) continue;
    p.kampungCount = 0;
    p.bentengCount = 0;
    p.jalurCount = 0;
    longestScores[uid] = computeLongestRouteLength(
      topo,
      uid,
      state.ownersByVertex,
      state.ownersByEdge,
    );
    p.longestRouteLength = longestScores[uid];
  }

  for (const slot of Object.values(state.ownersByVertex)) {
    const p = state.playersByUid[slot.ownerUid];
    if (!p) continue;
    if (slot.kind === 'benteng') p.bentengCount += 1;
    else p.kampungCount += 1;
  }

  for (const ownerUid of Object.values(state.ownersByEdge)) {
    const p = state.playersByUid[ownerUid];
    if (p) p.jalurCount += 1;
  }

  // Update Raja Jalur (>= 5, strictly > current holder to steal)
  let currentHolder = state.longestRouteUid;
  if (currentHolder && (longestScores[currentHolder] ?? 0) < 5) {
    currentHolder = null;
  }
  const currentBestLen = currentHolder ? (longestScores[currentHolder] ?? 0) : 4;
  let challengerUid: string | null = null;
  let challengerLen = currentBestLen;
  let tieAtTop = false;
  for (const uid of state.turnOrder) {
    const len = longestScores[uid] ?? 0;
    if (len >= 5 && len > challengerLen) {
      challengerUid = uid;
      challengerLen = len;
      tieAtTop = false;
    } else if (len >= 5 && len === challengerLen && uid !== currentHolder) {
      tieAtTop = true;
    }
  }
  if (challengerUid && (!tieAtTop || currentHolder === null)) {
    state.longestRouteUid = challengerUid;
  } else if (currentHolder === null) {
    // No current holder: give to single player with max >= 5 if unique
    let maxLen = 4;
    let winners: string[] = [];
    for (const uid of state.turnOrder) {
      const len = longestScores[uid] ?? 0;
      if (len > maxLen) {
        maxLen = len;
        winners = [uid];
      } else if (len === maxLen && len >= 5) {
        winners.push(uid);
      }
    }
    state.longestRouteUid = winners.length === 1 ? winners[0] : null;
  } else {
    state.longestRouteUid = currentHolder;
  }

  // Update Armada Terbesar (>= 3, strictly > current holder to steal)
  let fleetHolder = state.largestFleetUid;
  const holderKnights = fleetHolder
    ? (state.playersByUid[fleetHolder]?.knightsPlayed ?? 0)
    : 2;
  if (fleetHolder && holderKnights < 3) fleetHolder = null;
  const req = fleetHolder ? holderKnights : 2;
  for (const uid of state.turnOrder) {
    const kp = state.playersByUid[uid]?.knightsPlayed ?? 0;
    if (kp >= 3 && kp > req) {
      fleetHolder = uid;
      break;
    }
  }
  state.largestFleetUid = fleetHolder;

  for (const uid of state.turnOrder) {
    const p = state.playersByUid[uid];
    if (!p) continue;
    p.hasLongestRoute = state.longestRouteUid === uid;
    p.hasLargestFleet = state.largestFleetUid === uid;
    p.visibleVp =
      p.kampungCount +
      p.bentengCount * 2 +
      (p.hasLongestRoute ? 2 : 0) +
      (p.hasLargestFleet ? 2 : 0);
  }
}

function checkWinnerOnActiveTurn(
  state: SerikatDagangState,
  activeUid: string,
): boolean {
  recalculateAllSerikatStats(state);
  const p = state.playersByUid[activeUid];
  if (!p) return false;
  const totalVp = p.visibleVp + p.secretVpCount;
  if (totalVp < state.settings.targetVp) return false;

  state.phase = 'GAME_OVER';
  state.pendingTrade = null;
  state.freeRoadsRemaining = 0;
  state.winnerUids = [activeUid];
  state.winnerNames = [p.displayName];

  const revealedSecret: Record<string, number> = {};
  for (const uid of state.turnOrder) {
    const ps = state.playersByUid[uid];
    if (ps) revealedSecret[uid] = ps.secretVpCount;
  }
  state.revealedSecretVpByUid = revealedSecret;
  state.eventLog = appendLog(
    state.eventLog,
    `${p.displayName} mencapai ${totalVp} Poin Kejayaan dan memenangkan Serikat Dagang!`,
  );
  return true;
}

function grantStartingHarvestForVertex(
  state: SerikatDagangState,
  uid: string,
  vertexId: number,
): void {
  const topo = getSerikatTopology(state.activeBoardSize);
  const v = topo.vertices[vertexId];
  const p = state.playersByUid[uid];
  if (!v || !p) return;

  for (const hexIdx of v.hexIndices) {
    const hex = state.hexes[hexIdx];
    if (!hex || hex.terrain === 'selat_perompak') continue;
    p.resources[hex.terrain] += 1;
  }
}

export function createSerikatDagangMatch(params: {
  players: RoomPlayerDoc[];
  settings?: Partial<SerikatDagangSettings> | null;
  shuffleFn: <T>(items: T[]) => T[];
}): {
  state: SerikatDagangState;
  devDeck: SerikatDevCardType[];
  handsByUid: Record<string, SerikatDevCard[]>;
} {
  const settings = sanitizeSerikatDagangSettings(params.settings);
  const cappedPlayers = params.players.slice(0, 6);
  const activeBoardSize: 'standar' | 'raya' =
    settings.boardSize === 'standar'
      ? 'standar'
      : settings.boardSize === 'raya'
        ? 'raya'
        : cappedPlayers.length >= 5
          ? 'raya'
          : 'standar';

  const topo = getSerikatTopology(activeBoardSize);
  const { hexes, pirateHexIndex } = buildSerikatBoardHexes(
    activeBoardSize,
    params.shuffleFn,
  );
  const devDeck = buildSerikatDevDeck(params.shuffleFn);
  const orderedPlayers = params.shuffleFn(cappedPlayers);
  const turnOrder = orderedPlayers.map((p) => p.uid);

  const playersByUid: Record<string, SerikatPlayerState> = {};
  const handsByUid: Record<string, SerikatDevCard[]> = {};
  for (const p of orderedPlayers) {
    playersByUid[p.uid] = {
      uid: p.uid,
      displayName: p.displayName,
      avatarColor: p.avatarColor,
      resources: emptyResourceBundle(),
      kampungCount: 0,
      bentengCount: 0,
      jalurCount: 0,
      knightsPlayed: 0,
      devCardCount: 0,
      secretVpCount: 0,
      visibleVp: 0,
      longestRouteLength: 0,
      hasLongestRoute: false,
      hasLargestFleet: false,
    };
    handsByUid[p.uid] = [];
  }

  const setupOrder = [...turnOrder, ...[...turnOrder].reverse()];

  const state: SerikatDagangState = {
    phase: settings.setupMode === 'cepat' ? 'ROLL' : 'SETUP_PLACE_SETTLEMENT',
    activeBoardSize,
    settings,
    turnOrder,
    currentTurnIndex: 0,
    currentTurnUid: turnOrder[0],
    currentTurnName: playersByUid[turnOrder[0]]?.displayName ?? '',
    turnNumber: 1,
    actionSeq: 1,
    setupOrder,
    setupStepIndex: 0,
    setupLastVertexByUid: {},
    setupSettlementRoundByUid: {},
    pirateHexIndex,
    hexes,
    ownersByVertex: {},
    ownersByEdge: {},
    playersByUid,
    pendingDiscardUids: [],
    devDeckRemaining: devDeck.length,
    devCardPlayedThisTurn: false,
    freeRoadsRemaining: 0,
    longestRouteUid: null,
    largestFleetUid: null,
    pendingTrade: null,
    lastRoll: null,
    winnerUids: [],
    winnerNames: [],
    eventLog: [],
  };

  if (settings.setupMode === 'cepat') {
    // Auto-place 2 balanced settlements + 2 roads in snake draft order
    for (let stepIdx = 0; stepIdx < setupOrder.length; stepIdx += 1) {
      const uid = setupOrder[stepIdx];
      const candidates = getLegalSettlementVertices(
        topo,
        uid,
        state.ownersByVertex,
        state.ownersByEdge,
        false,
      );
      if (candidates.length === 0) continue;

      let bestVid = candidates[0];
      let bestScore = -1;
      for (const vid of candidates) {
        const v = topo.vertices[vid];
        let score = 0;
        const distinctResources = new Set<string>();
        for (const hIdx of v.hexIndices) {
          const hx = state.hexes[hIdx];
          if (!hx || hx.terrain === 'selat_perompak') continue;
          score += diceWeight(hx.token);
          distinctResources.add(hx.terrain);
        }
        score += distinctResources.size * 2;
        if (v.harborKind !== 'none') score += 1;
        if (score > bestScore) {
          bestScore = score;
          bestVid = vid;
        }
      }

      state.ownersByVertex[String(bestVid)] = { ownerUid: uid, kind: 'kampung' };
      const roundCount = (state.setupSettlementRoundByUid[uid] ?? 0) + 1;
      state.setupSettlementRoundByUid[uid] = roundCount;
      if (roundCount === 2) {
        grantStartingHarvestForVertex(state, uid, bestVid);
      }
      const adjEdges = getLegalRoadEdges(
        topo,
        uid,
        state.ownersByVertex,
        state.ownersByEdge,
        bestVid,
      );
      if (adjEdges.length > 0) {
        const pickedEdge = adjEdges[0];
        state.ownersByEdge[String(pickedEdge)] = uid;
      }
    }
    state.setupStepIndex = setupOrder.length;
    recalculateAllSerikatStats(state);
    state.eventLog = [
      `Penempatan Cepat selesai! ${state.currentTurnName} melempar dadu pertama (Target ${settings.targetVp} VP).`,
    ];
  } else {
    state.eventLog = [
      `Susun Kepulauan dimulai! ${state.currentTurnName} menempatkan Pos Kampung pertama.`,
    ];
  }

  return { state, devDeck, handsByUid };
}

export function placeSerikatInitial(params: {
  state: SerikatDagangState;
  actorUid: string;
  targetId: number;
}): { state: SerikatDagangState } {
  const { state, actorUid, targetId } = params;
  const topo = getSerikatTopology(state.activeBoardSize);
  const next: SerikatDagangState = cloneJson(state);
  const player = next.playersByUid[actorUid];
  if (!player) {
    throw new Error('Pemain tidak ditemukan di papan Serikat Dagang.');
  }
  if (next.currentTurnUid !== actorUid) {
    throw new Error('Bukan giliranmu menempatkan bangunan awal.');
  }

  if (next.phase === 'SETUP_PLACE_SETTLEMENT') {
    if (
      !isVertexLegalSettlement(
        topo,
        targetId,
        actorUid,
        next.ownersByVertex,
        next.ownersByEdge,
        false,
      )
    ) {
      throw new Error('Titik sudut tidak sah atau melanggar aturan jarak 2 tepi.');
    }
    next.ownersByVertex[String(targetId)] = { ownerUid: actorUid, kind: 'kampung' };
    next.setupLastVertexByUid[actorUid] = targetId;
    const roundCount = (next.setupSettlementRoundByUid[actorUid] ?? 0) + 1;
    next.setupSettlementRoundByUid[actorUid] = roundCount;
    if (roundCount === 2) {
      grantStartingHarvestForVertex(next, actorUid, targetId);
    }
    recalculateAllSerikatStats(next);
    next.phase = 'SETUP_PLACE_ROAD';
    next.actionSeq += 1;
    next.eventLog = appendLog(
      next.eventLog,
      `${player.displayName} mendirikan Pos Kampung awal #${roundCount}. Sekarang sambungkan 1 Jalur Perahu.`,
    );
    return { state: next };
  }

  if (next.phase === 'SETUP_PLACE_ROAD') {
    const anchorVertex = next.setupLastVertexByUid[actorUid];
    if (
      !isEdgeLegalRoad(
        topo,
        targetId,
        actorUid,
        next.ownersByVertex,
        next.ownersByEdge,
        anchorVertex,
      )
    ) {
      throw new Error('Jalur Perahu harus menempel pada Pos Kampung yang baru dipasang.');
    }
    next.ownersByEdge[String(targetId)] = actorUid;
    recalculateAllSerikatStats(next);

    next.setupStepIndex += 1;
    next.actionSeq += 1;
    if (next.setupStepIndex >= next.setupOrder.length) {
      next.phase = 'ROLL';
      next.currentTurnIndex = 0;
      next.currentTurnUid = next.turnOrder[0];
      next.currentTurnName =
        next.playersByUid[next.turnOrder[0]]?.displayName ?? '';
      next.turnNumber = 1;
      next.eventLog = appendLog(
        next.eventLog,
        `Penempatan awal tuntas! Giliran ${next.currentTurnName} melempar 2 dadu.`,
      );
    } else {
      const nextUid = next.setupOrder[next.setupStepIndex];
      next.phase = 'SETUP_PLACE_SETTLEMENT';
      next.currentTurnUid = nextUid;
      next.currentTurnName = next.playersByUid[nextUid]?.displayName ?? '';
      next.eventLog = appendLog(
        next.eventLog,
        `${player.displayName} menempatkan Jalur Perahu. Giliran ${next.currentTurnName} memilih Pos Kampung.`,
      );
    }
    return { state: next };
  }

  throw new Error('Saat ini bukan fase penempatan awal.');
}

export function rollSerikatDice(params: {
  state: SerikatDagangState;
  actorUid: string;
  dicePair: [number, number];
}): { state: SerikatDagangState } {
  const { state, actorUid, dicePair } = params;
  if (state.phase !== 'ROLL') {
    throw new Error('Saat ini bukan fase lempar dadu.');
  }
  if (state.currentTurnUid !== actorUid) {
    throw new Error('Hanya pemain aktif yang boleh melempar dadu.');
  }

  const next: SerikatDagangState = cloneJson(state);
  const d1 = Math.min(6, Math.max(1, Math.floor(dicePair[0])));
  const d2 = Math.min(6, Math.max(1, Math.floor(dicePair[1])));
  const sum = d1 + d2;
  const actor = next.playersByUid[actorUid];
  const actorName = actor?.displayName ?? next.currentTurnName;

  const harvestedByUid: Record<string, Partial<SerikatResourceBundle>> = {};
  let summary = '';

  if (sum === 7) {
    const earlyPeace =
      next.settings.friendlyPirate && next.turnNumber <= next.turnOrder.length * 2;
    if (earlyPeace) {
      next.phase = 'MAIN_ACTIONS';
      summary = `${actorName} melempar 7 (${d1}+${d2}). Masa Damai Awal aktif, Bajak Laut belum menyerang!`;
    } else {
      const mustDiscard: string[] = [];
      for (const uid of next.turnOrder) {
        const p = next.playersByUid[uid];
        if (p && totalResources(p.resources) > 7) {
          mustDiscard.push(uid);
        }
      }
      if (mustDiscard.length > 0) {
        next.pendingDiscardUids = mustDiscard;
        next.phase = 'DISCARD_WAIT';
        summary = `${actorName} melempar 7! ${mustDiscard.length} pemain ber-stok >7 kartu wajib membuang separuh.`;
      } else {
        next.phase = 'MOVE_PIRATE';
        next.pirateReturnPhase = 'MAIN_ACTIONS';
        summary = `${actorName} melempar 7! Pindahkan Bajak Laut ke pulau lawan.`;
      }
    }
  } else {
    for (const hex of next.hexes) {
      if (hex.index === next.pirateHexIndex) continue;
      if (hex.token !== sum || hex.terrain === 'selat_perompak') continue;
      const resId = hex.terrain;
      for (const vid of hex.vertexIds) {
        const slot = next.ownersByVertex[String(vid)];
        if (!slot) continue;
        const p = next.playersByUid[slot.ownerUid];
        if (!p) continue;
        const gain = slot.kind === 'benteng' ? 2 : 1;
        p.resources[resId] += gain;
        const rec = harvestedByUid[slot.ownerUid] ?? {};
        rec[resId] = (rec[resId] ?? 0) + gain;
        harvestedByUid[slot.ownerUid] = rec;
      }
    }
    const harvesters = Object.keys(harvestedByUid).length;
    summary =
      harvesters > 0
        ? `${actorName} melempar ${sum} (${d1}+${d2}). ${harvesters} pemain memanen komoditas!`
        : `${actorName} melempar ${sum} (${d1}+${d2}). Tidak ada pulau yang panen.`;
    next.phase = 'MAIN_ACTIONS';
  }

  next.lastRoll = {
    rollSeq: (next.lastRoll?.rollSeq ?? 0) + 1,
    actorUid,
    actorName,
    d1,
    d2,
    sum,
    harvestedByUid,
    summary,
  };
  next.actionSeq += 1;
  next.eventLog = appendLog(next.eventLog, summary);
  return { state: next };
}

export function discardSerikatResources(params: {
  state: SerikatDagangState;
  actorUid: string;
  discard: Partial<Record<SerikatResourceId, number>>;
}): { state: SerikatDagangState } {
  const { state, actorUid, discard } = params;
  if (state.phase !== 'DISCARD_WAIT') {
    throw new Error('Saat ini tidak ada permintaan buang kartu.');
  }
  if (!state.pendingDiscardUids.includes(actorUid)) {
    throw new Error('Kamu tidak wajib membuang kartu saat ini.');
  }

  const next: SerikatDagangState = cloneJson(state);
  const player = next.playersByUid[actorUid];
  if (!player) {
    throw new Error('Pemain tidak ditemukan.');
  }

  const totalHave = totalResources(player.resources);
  const required = Math.floor(totalHave / 2);
  const normalized = cloneResourceBundle(discard);
  const discardTotal = totalResources(normalized);
  if (discardTotal !== required) {
    throw new Error(`Harus membuang tepat ${required} sumber daya.`);
  }
  if (!canAffordBundle(player.resources, normalized)) {
    throw new Error('Stok sumber daya tidak cukup untuk dibuang.');
  }

  player.resources = subtractResourceBundle(player.resources, normalized);
  next.pendingDiscardUids = next.pendingDiscardUids.filter((u) => u !== actorUid);
  next.actionSeq += 1;

  if (next.pendingDiscardUids.length === 0) {
    next.phase = 'MOVE_PIRATE';
    next.pirateReturnPhase = 'MAIN_ACTIONS';
    next.eventLog = appendLog(
      next.eventLog,
      `${player.displayName} membuang ${required} kartu. ${next.currentTurnName} memindahkan Bajak Laut.`,
    );
  } else {
    next.eventLog = appendLog(
      next.eventLog,
      `${player.displayName} membuang ${required} kartu (sisa ${next.pendingDiscardUids.length} pemain).`,
    );
  }

  return { state: next };
}

export function moveSerikatPirate(params: {
  state: SerikatDagangState;
  actorUid: string;
  hexIndex: number;
  victimUid?: string | null;
  pickRandomIndexFn: (len: number) => number;
}): { state: SerikatDagangState } {
  const { state, actorUid, hexIndex, victimUid, pickRandomIndexFn } = params;
  if (state.phase !== 'MOVE_PIRATE') {
    throw new Error('Saat ini bukan fase pemindahan Bajak Laut.');
  }
  if (state.currentTurnUid !== actorUid) {
    throw new Error('Hanya pemain aktif yang memindahkan Bajak Laut.');
  }
  if (hexIndex < 0 || hexIndex >= state.hexes.length) {
    throw new Error('Pulau tujuan Bajak Laut tidak valid.');
  }
  if (hexIndex === state.pirateHexIndex) {
    throw new Error('Bajak Laut harus dipindah ke pulau yang berbeda.');
  }

  const next: SerikatDagangState = cloneJson(state);
  const targetHex = next.hexes[hexIndex];
  const actor = next.playersByUid[actorUid];
  next.pirateHexIndex = hexIndex;

  // Identify stealable adjacent owners
  const adjacentOwners = new Set<string>();
  for (const vid of targetHex.vertexIds) {
    const slot = next.ownersByVertex[String(vid)];
    if (!slot || slot.ownerUid === actorUid) continue;
    const ownerState = next.playersByUid[slot.ownerUid];
    if (!ownerState || totalResources(ownerState.resources) <= 0) continue;
    if (
      next.settings.friendlyPirate &&
      next.turnNumber <= next.turnOrder.length * 2 &&
      ownerState.visibleVp <= 2
    ) {
      continue;
    }
    adjacentOwners.add(slot.ownerUid);
  }

  const candidates = Array.from(adjacentOwners);
  let chosenVictimUid: string | null = null;
  if (candidates.length > 0) {
    chosenVictimUid =
      victimUid && candidates.includes(victimUid)
        ? victimUid
        : candidates[pickRandomIndexFn(candidates.length) % candidates.length];
  }

  let stealSummary = `${actor.displayName} mengarahkan Bajak Laut ke Heks #${hexIndex + 1}.`;
  if (chosenVictimUid) {
    const victim = next.playersByUid[chosenVictimUid];
    const pool: SerikatResourceId[] = [];
    for (const r of SERIKAT_RESOURCES) {
      const cnt = victim.resources[r];
      for (let i = 0; i < cnt; i += 1) pool.push(r);
    }
    if (pool.length > 0) {
      const stolen = pool[pickRandomIndexFn(pool.length) % pool.length];
      victim.resources[stolen] -= 1;
      actor.resources[stolen] += 1;
      stealSummary = `${actor.displayName} memblokir Heks #${hexIndex + 1} dan menyita 1 kartu dari ${victim.displayName}!`;
    }
  }

  next.phase = next.pirateReturnPhase === 'ROLL' ? 'ROLL' : 'MAIN_ACTIONS';
  delete next.pirateReturnPhase;
  next.actionSeq += 1;
  next.eventLog = appendLog(next.eventLog, stealSummary);
  return { state: next };
}

export function buildSerikatStructure(params: {
  state: SerikatDagangState;
  actorUid: string;
  kind: 'jalur' | 'kampung' | 'benteng';
  targetId: number;
}): { state: SerikatDagangState; finished: boolean } {
  const { state, actorUid, kind, targetId } = params;
  if (state.phase !== 'MAIN_ACTIONS') {
    throw new Error('Bangunan hanya dapat dibuat di fase Aksi Utama.');
  }
  if (state.currentTurnUid !== actorUid) {
    throw new Error('Bukan giliranmu membangun.');
  }

  const topo = getSerikatTopology(state.activeBoardSize);
  const next: SerikatDagangState = cloneJson(state);
  const player = next.playersByUid[actorUid];
  if (!player) {
    throw new Error('Pemain tidak ditemukan.');
  }

  if (kind === 'jalur') {
    if (player.jalurCount >= SERIKAT_MAX_PIECES.jalur) {
      throw new Error('Batas maksimal 15 Jalur Perahu sudah terpakai.');
    }
    if (
      !isEdgeLegalRoad(
        topo,
        targetId,
        actorUid,
        next.ownersByVertex,
        next.ownersByEdge,
        null,
      )
    ) {
      throw new Error('Posisi Jalur Perahu harus tersambung ke jalur atau pos milikmu.');
    }
    if (next.freeRoadsRemaining > 0) {
      next.freeRoadsRemaining -= 1;
    } else {
      if (!canAffordBundle(player.resources, SERIKAT_COSTS.jalur)) {
        throw new Error('Stok tidak cukup (butuh 1 Kayu + 1 Batu).');
      }
      player.resources = subtractResourceBundle(player.resources, SERIKAT_COSTS.jalur);
    }
    next.ownersByEdge[String(targetId)] = actorUid;
    next.eventLog = appendLog(
      next.eventLog,
      `${player.displayName} membangun Jalur Perahu baru.`,
    );
  } else if (kind === 'kampung') {
    if (player.kampungCount >= SERIKAT_MAX_PIECES.kampung) {
      throw new Error('Batas maksimal 5 Pos Kampung aktif sudah terpakai (upgrade ke Benteng dulu).');
    }
    if (
      !isVertexLegalSettlement(
        topo,
        targetId,
        actorUid,
        next.ownersByVertex,
        next.ownersByEdge,
        true,
      )
    ) {
      throw new Error('Titik Pos Kampung harus terhubung jalur milikmu dan berjarak minimal 2 tepi dari bangunan lain.');
    }
    if (!canAffordBundle(player.resources, SERIKAT_COSTS.kampung)) {
      throw new Error('Stok tidak cukup (butuh 1 Kayu, 1 Batu, 1 Rempah, 1 Padi).');
    }
    player.resources = subtractResourceBundle(player.resources, SERIKAT_COSTS.kampung);
    next.ownersByVertex[String(targetId)] = { ownerUid: actorUid, kind: 'kampung' };
    next.eventLog = appendLog(
      next.eventLog,
      `${player.displayName} mendirikan Pos Kampung baru (+1 VP).`,
    );
  } else {
    if (player.bentengCount >= SERIKAT_MAX_PIECES.benteng) {
      throw new Error('Batas maksimal 4 Benteng Kota sudah terpakai.');
    }
    const existing = next.ownersByVertex[String(targetId)];
    if (!existing || existing.ownerUid !== actorUid || existing.kind !== 'kampung') {
      throw new Error('Pilih Pos Kampung milikmu untuk di-upgrade menjadi Benteng Kota.');
    }
    if (!canAffordBundle(player.resources, SERIKAT_COSTS.benteng)) {
      throw new Error('Stok tidak cukup (butuh 2 Padi + 3 Emas).');
    }
    player.resources = subtractResourceBundle(player.resources, SERIKAT_COSTS.benteng);
    next.ownersByVertex[String(targetId)] = { ownerUid: actorUid, kind: 'benteng' };
    next.eventLog = appendLog(
      next.eventLog,
      `${player.displayName} meningkatkan Pos Kampung menjadi Benteng Kota (2x panen, +1 VP).`,
    );
  }

  next.actionSeq += 1;
  const finished = checkWinnerOnActiveTurn(next, actorUid);
  return { state: next, finished };
}

export function tradeSerikatBank(params: {
  state: SerikatDagangState;
  actorUid: string;
  giveResource: SerikatResourceId;
  receiveResource: SerikatResourceId;
}): { state: SerikatDagangState } {
  const { state, actorUid, giveResource, receiveResource } = params;
  if (state.phase !== 'MAIN_ACTIONS') {
    throw new Error('Perdagangan Pelabuhan hanya tersedia di fase Aksi Utama.');
  }
  if (state.currentTurnUid !== actorUid) {
    throw new Error('Hanya pemain aktif yang dapat menukar ke Bank/Pelabuhan.');
  }
  if (giveResource === receiveResource) {
    throw new Error('Komoditas yang ditukar dan diterima harus berbeda.');
  }

  const topo = getSerikatTopology(state.activeBoardSize);
  const next: SerikatDagangState = cloneJson(state);
  const player = next.playersByUid[actorUid];
  if (!player) {
    throw new Error('Pemain tidak ditemukan.');
  }

  const rate = getHarborRateForPlayer(topo, actorUid, giveResource, next.ownersByVertex);
  if (player.resources[giveResource] < rate) {
    throw new Error(
      `Butuh ${rate} ${SERIKAT_RESOURCE_META[giveResource].shortLabel} untuk menukar 1 ${SERIKAT_RESOURCE_META[receiveResource].shortLabel}.`,
    );
  }

  player.resources[giveResource] -= rate;
  player.resources[receiveResource] += 1;
  next.actionSeq += 1;
  next.eventLog = appendLog(
    next.eventLog,
    `${player.displayName} menukar ${rate} ${SERIKAT_RESOURCE_META[giveResource].shortLabel} -> 1 ${SERIKAT_RESOURCE_META[receiveResource].shortLabel} di Pelabuhan.`,
  );
  return { state: next };
}

export function proposeSerikatTrade(params: {
  state: SerikatDagangState;
  actorUid: string;
  targetUid: string | null;
  offer: Partial<Record<SerikatResourceId, number>>;
  request: Partial<Record<SerikatResourceId, number>>;
  nowMs: number;
}): { state: SerikatDagangState } {
  const { state, actorUid, targetUid, offer, request, nowMs } = params;
  if (state.phase !== 'MAIN_ACTIONS') {
    throw new Error('Barter hanya dapat diajukan saat fase Aksi Utama.');
  }
  if (state.currentTurnUid !== actorUid) {
    throw new Error('Hanya pemain aktif yang dapat mengajukan tawaran barter.');
  }

  const next: SerikatDagangState = cloneJson(state);
  const proposer = next.playersByUid[actorUid];
  if (!proposer) {
    throw new Error('Pemain tidak ditemukan.');
  }

  if (targetUid !== null) {
    if (targetUid === actorUid || !next.playersByUid[targetUid]) {
      throw new Error('Target lawan barter tidak valid.');
    }
  }

  const cleanOffer = cloneResourceBundle(offer);
  const cleanRequest = cloneResourceBundle(request);
  if (totalResources(cleanOffer) <= 0 || totalResources(cleanRequest) <= 0) {
    throw new Error('Tawaran dan permintaan barter masing-masing harus minimal 1 komoditas.');
  }
  if (!canAffordBundle(proposer.resources, cleanOffer)) {
    throw new Error('Stok sumber dayamu tidak mencukupi untuk tawaran tersebut.');
  }

  const hasOverlap = SERIKAT_RESOURCES.some(
    (r) => cleanOffer[r] > 0 && cleanRequest[r] > 0,
  );
  if (hasOverlap) {
    throw new Error('Tidak perlu menawarkan dan meminta komoditas yang sama.');
  }

  next.pendingTrade = {
    tradeId: `tr_${next.turnNumber}_${nowMs}_${actorUid.slice(0, 6)}`,
    proposerUid: actorUid,
    proposerName: proposer.displayName,
    targetUid,
    offer: cleanOffer,
    request: cleanRequest,
    declinedByUids: [],
    createdAtMs: nowMs,
  };
  next.actionSeq += 1;
  next.eventLog = appendLog(
    next.eventLog,
    `${proposer.displayName} membuka tawaran barter meja${targetUid ? ` untuk ${next.playersByUid[targetUid]?.displayName}` : ''}.`,
  );
  return { state: next };
}

export function respondSerikatTrade(params: {
  state: SerikatDagangState;
  actorUid: string;
  decision: 'accept' | 'reject' | 'cancel';
}): { state: SerikatDagangState } {
  const { state, actorUid, decision } = params;
  if (!state.pendingTrade) {
    throw new Error('Tidak ada tawaran barter yang aktif.');
  }

  const next: SerikatDagangState = cloneJson(state);
  const trade = next.pendingTrade!;

  if (decision === 'cancel') {
    if (actorUid !== trade.proposerUid) {
      throw new Error('Hanya pengaju barter yang bisa membatalkan tawaran.');
    }
    next.pendingTrade = null;
    next.actionSeq += 1;
    next.eventLog = appendLog(next.eventLog, `${trade.proposerName} membatalkan tawaran barter.`);
    return { state: next };
  }

  if (actorUid === trade.proposerUid) {
    throw new Error('Pengaju barter tidak bisa menerima atau menolak tawarannya sendiri.');
  }
  if (trade.targetUid !== null && trade.targetUid !== actorUid) {
    throw new Error('Tawaran barter ini ditujukan khusus untuk pemain lain.');
  }

  const responder = next.playersByUid[actorUid];
  const proposer = next.playersByUid[trade.proposerUid];
  if (!responder || !proposer) {
    throw new Error('Peserta barter tidak ditemukan.');
  }

  if (decision === 'reject') {
    if (!trade.declinedByUids.includes(actorUid)) {
      trade.declinedByUids.push(actorUid);
    }
    const eligibleTargets = next.turnOrder.filter(
      (u) => u !== trade.proposerUid && (trade.targetUid === null || trade.targetUid === u),
    );
    const allDeclined = eligibleTargets.every((u) => trade.declinedByUids.includes(u));
    if (allDeclined || trade.targetUid === actorUid) {
      next.pendingTrade = null;
    }
    next.actionSeq += 1;
    next.eventLog = appendLog(next.eventLog, `${responder.displayName} menolak tawaran barter.`);
    return { state: next };
  }

  // accept
  if (!canAffordBundle(proposer.resources, trade.offer)) {
    next.pendingTrade = null;
    throw new Error('Stok pengaju sudah tidak mencukupi untuk tawaran ini.');
  }
  if (!canAffordBundle(responder.resources, trade.request)) {
    throw new Error('Stok komoditasmu belum cukup untuk menerima barter ini.');
  }

  proposer.resources = subtractResourceBundle(proposer.resources, trade.offer);
  proposer.resources = addResourceBundle(proposer.resources, trade.request);
  responder.resources = subtractResourceBundle(responder.resources, trade.request);
  responder.resources = addResourceBundle(responder.resources, trade.offer);
  next.pendingTrade = null;
  next.actionSeq += 1;
  next.eventLog = appendLog(
    next.eventLog,
    `${responder.displayName} menyepakati barter dengan ${proposer.displayName}!`,
  );
  return { state: next };
}

export function buySerikatCard(params: {
  state: SerikatDagangState;
  devDeck: SerikatDevCardType[];
  handsByUid: Record<string, SerikatDevCard[]>;
  actorUid: string;
}): {
  state: SerikatDagangState;
  devDeck: SerikatDevCardType[];
  handsByUid: Record<string, SerikatDevCard[]>;
  finished: boolean;
} {
  const { state, actorUid } = params;
  if (state.phase !== 'MAIN_ACTIONS') {
    throw new Error('Kartu Niaga hanya dapat dibeli di fase Aksi Utama.');
  }
  if (state.currentTurnUid !== actorUid) {
    throw new Error('Bukan giliranmu membeli Kartu Niaga.');
  }
  if (params.devDeck.length === 0) {
    throw new Error('Tumpukan Kartu Niaga di Bank sudah habis.');
  }

  const next: SerikatDagangState = cloneJson(state);
  const nextDeck = [...params.devDeck];
  const nextHands = cloneJson(params.handsByUid);
  const player = next.playersByUid[actorUid];
  if (!player) {
    throw new Error('Pemain tidak ditemukan.');
  }
  if (!canAffordBundle(player.resources, SERIKAT_COSTS.kartu_niaga)) {
    throw new Error('Stok tidak cukup (butuh 1 Rempah + 1 Padi + 1 Emas).');
  }

  player.resources = subtractResourceBundle(player.resources, SERIKAT_COSTS.kartu_niaga);
  const cardType = nextDeck.shift()!;
  const newCard: SerikatDevCard = {
    id: `sd_${next.turnNumber}_${next.actionSeq}_${nextDeck.length}`,
    type: cardType,
    boughtTurn: next.turnNumber,
  };
  const hand = nextHands[actorUid] ?? [];
  hand.push(newCard);
  nextHands[actorUid] = hand;

  player.devCardCount = hand.length;
  if (cardType === 'piagam_kejayaan') {
    player.secretVpCount += 1;
  }
  next.devDeckRemaining = nextDeck.length;
  next.actionSeq += 1;
  next.eventLog = appendLog(
    next.eventLog,
    `${player.displayName} membeli 1 Kartu Niaga rahasia.`,
  );

  const finished = checkWinnerOnActiveTurn(next, actorUid);
  return { state: next, devDeck: nextDeck, handsByUid: nextHands, finished };
}

export function playSerikatCard(params: {
  state: SerikatDagangState;
  handsByUid: Record<string, SerikatDevCard[]>;
  actorUid: string;
  cardId: string;
  resource?: SerikatResourceId;
  secondResource?: SerikatResourceId;
}): {
  state: SerikatDagangState;
  handsByUid: Record<string, SerikatDevCard[]>;
  finished: boolean;
} {
  const { state, actorUid, cardId, resource, secondResource } = params;
  if (state.currentTurnUid !== actorUid) {
    throw new Error('Hanya pemain aktif yang bisa memainkan Kartu Niaga.');
  }
  if (state.phase !== 'ROLL' && state.phase !== 'MAIN_ACTIONS') {
    throw new Error('Kartu Niaga tidak dapat dimainkan di fase ini.');
  }
  if (state.devCardPlayedThisTurn) {
    throw new Error('Maksimal 1 Kartu Niaga per giliran.');
  }

  const next: SerikatDagangState = cloneJson(state);
  const nextHands = cloneJson(params.handsByUid);
  const player = next.playersByUid[actorUid];
  const hand = nextHands[actorUid] ?? [];
  const cardIndex = hand.findIndex((c) => c.id === cardId);
  if (!player || cardIndex < 0) {
    throw new Error('Kartu Niaga tidak ditemukan di tanganmu.');
  }

  const card = hand[cardIndex];
  if (card.type === 'piagam_kejayaan') {
    throw new Error('Piagam Kejayaan bersifat pasif dan langsung dihitung saat mencapai target VP.');
  }
  if (card.boughtTurn === next.turnNumber) {
    throw new Error('Kartu Niaga yang baru dibeli baru bisa dipakai pada giliran berikutnya.');
  }
  if (state.phase === 'ROLL' && card.type !== 'kawal_armada') {
    throw new Error('Sebelum melempar dadu, hanya Kartu Kawal Armada yang dapat dimainkan.');
  }

  hand.splice(cardIndex, 1);
  nextHands[actorUid] = hand;
  player.devCardCount = hand.length;
  next.devCardPlayedThisTurn = true;
  next.actionSeq += 1;

  if (card.type === 'kawal_armada') {
    player.knightsPlayed += 1;
    const prevPhase: 'ROLL' | 'MAIN_ACTIONS' =
      state.phase === 'ROLL' ? 'ROLL' : 'MAIN_ACTIONS';
    next.eventLog = appendLog(
      next.eventLog,
      `${player.displayName} mengerahkan ${SERIKAT_DEV_CARD_META.kawal_armada.title}! Pilih pulau baru untuk Bajak Laut.`,
    );
    const finished = checkWinnerOnActiveTurn(next, actorUid);
    if (!finished) {
      next.pirateReturnPhase = prevPhase;
      next.phase = 'MOVE_PIRATE';
    }
    return { state: next, handsByUid: nextHands, finished };
  }

  if (card.type === 'bangun_jalan') {
    const remainingCapacity = Math.max(0, SERIKAT_MAX_PIECES.jalur - player.jalurCount);
    next.freeRoadsRemaining += Math.min(2, remainingCapacity);
    next.eventLog = appendLog(
      next.eventLog,
      `${player.displayName} memainkan Ekspedisi Phinisi (hingga ${next.freeRoadsRemaining} Jalur Perahu gratis)!`,
    );
    return { state: next, handsByUid: nextHands, finished: false };
  }

  if (card.type === 'panen_melimpah') {
    if (!resource || !SERIKAT_RESOURCES.includes(resource)) {
      throw new Error('Pilih komoditas pertama untuk Panen Melimpah.');
    }
    const r2 =
      secondResource && SERIKAT_RESOURCES.includes(secondResource)
        ? secondResource
        : resource;
    player.resources[resource] += 1;
    player.resources[r2] += 1;
    next.eventLog = appendLog(
      next.eventLog,
      `${player.displayName} memainkan Panen Melimpah (+1 ${SERIKAT_RESOURCE_META[resource].shortLabel}, +1 ${SERIKAT_RESOURCE_META[r2].shortLabel}).`,
    );
    return { state: next, handsByUid: nextHands, finished: false };
  }

  // monopoli
  if (!resource || !SERIKAT_RESOURCES.includes(resource)) {
    throw new Error('Pilih jenis komoditas untuk Monopoli Rempah.');
  }
  let collected = 0;
  for (const uid of next.turnOrder) {
    if (uid === actorUid) continue;
    const rival = next.playersByUid[uid];
    if (!rival) continue;
    const amt = rival.resources[resource];
    if (amt > 0) {
      rival.resources[resource] = 0;
      collected += amt;
    }
  }
  player.resources[resource] += collected;
  next.eventLog = appendLog(
    next.eventLog,
    `${player.displayName} memonopoli ${SERIKAT_RESOURCE_META[resource].shortLabel} dan menarik ${collected} kartu dari lawan!`,
  );
  return { state: next, handsByUid: nextHands, finished: false };
}

export function endSerikatTurn(params: {
  state: SerikatDagangState;
  actorUid: string;
}): { state: SerikatDagangState } {
  const { state, actorUid } = params;
  if (state.phase !== 'MAIN_ACTIONS') {
    throw new Error('Giliran hanya bisa diakhiri pada fase Aksi Utama.');
  }
  if (state.currentTurnUid !== actorUid) {
    throw new Error('Bukan giliranmu saat ini.');
  }

  const next: SerikatDagangState = cloneJson(state);
  next.pendingTrade = null;
  next.freeRoadsRemaining = 0;
  next.devCardPlayedThisTurn = false;
  next.currentTurnIndex = (next.currentTurnIndex + 1) % next.turnOrder.length;
  next.currentTurnUid = next.turnOrder[next.currentTurnIndex];
  next.currentTurnName = next.playersByUid[next.currentTurnUid]?.displayName ?? '';
  next.turnNumber += 1;
  next.phase = 'ROLL';
  next.actionSeq += 1;
  next.eventLog = appendLog(
    next.eventLog,
    `Giliran ${next.currentTurnName} (Putaran #${next.turnNumber}) melempar dadu.`,
  );
  return { state: next };
}

export function reconcileSerikatDeparture(params: {
  state: SerikatDagangState;
  departedUid: string;
}): { state: SerikatDagangState; finished: boolean } {
  const { state, departedUid } = params;
  if (!state.turnOrder.includes(departedUid) || state.phase === 'GAME_OVER') {
    return { state, finished: false };
  }

  const next: SerikatDagangState = cloneJson(state);
  const departedName =
    next.playersByUid[departedUid]?.displayName ?? 'Pemain';
  next.turnOrder = next.turnOrder.filter((u) => u !== departedUid);
  next.setupOrder = next.setupOrder.filter((u) => u !== departedUid);
  next.pendingDiscardUids = next.pendingDiscardUids.filter((u) => u !== departedUid);
  if (
    next.pendingTrade &&
    (next.pendingTrade.proposerUid === departedUid ||
      next.pendingTrade.targetUid === departedUid)
  ) {
    next.pendingTrade = null;
  }

  if (next.turnOrder.length < 2) {
    const survivorUid = next.turnOrder[0] ?? '';
    const survivor = next.playersByUid[survivorUid];
    next.phase = 'GAME_OVER';
    next.winnerUids = survivorUid ? [survivorUid] : [];
    next.winnerNames = survivor ? [survivor.displayName] : [];
    next.actionSeq += 1;
    next.eventLog = appendLog(
      next.eventLog,
      `${departedName} meninggalkan meja. ${survivor?.displayName ?? 'Pemain tersisa'} menang!`,
    );
    return { state: next, finished: true };
  }

  if (next.phase === 'DISCARD_WAIT' && next.pendingDiscardUids.length === 0) {
    next.phase = 'MOVE_PIRATE';
    next.pirateReturnPhase = 'MAIN_ACTIONS';
  }

  if (next.currentTurnUid === departedUid) {
    next.currentTurnIndex = next.currentTurnIndex % next.turnOrder.length;
    next.currentTurnUid = next.turnOrder[next.currentTurnIndex];
    next.currentTurnName =
      next.playersByUid[next.currentTurnUid]?.displayName ?? '';
    if (
      next.phase === 'MOVE_PIRATE' ||
      next.phase === 'MAIN_ACTIONS' ||
      next.phase === 'ROLL'
    ) {
      next.phase = 'ROLL';
      next.freeRoadsRemaining = 0;
      next.devCardPlayedThisTurn = false;
    }
  } else {
    const idx = next.turnOrder.indexOf(next.currentTurnUid);
    if (idx >= 0) next.currentTurnIndex = idx;
  }

  if (
    (next.phase === 'SETUP_PLACE_SETTLEMENT' || next.phase === 'SETUP_PLACE_ROAD') &&
    next.currentTurnUid === departedUid
  ) {
    if (next.setupStepIndex >= next.setupOrder.length) {
      next.phase = 'ROLL';
      next.currentTurnIndex = 0;
      next.currentTurnUid = next.turnOrder[0];
      next.currentTurnName =
        next.playersByUid[next.turnOrder[0]]?.displayName ?? '';
    } else {
      const uid = next.setupOrder[next.setupStepIndex];
      next.phase = 'SETUP_PLACE_SETTLEMENT';
      next.currentTurnUid = uid;
      next.currentTurnName = next.playersByUid[uid]?.displayName ?? '';
    }
  }

  next.actionSeq += 1;
  next.eventLog = appendLog(
    next.eventLog,
    `${departedName} meninggalkan permainan Serikat Dagang.`,
  );
  return { state: next, finished: false };
}

export function buildSerikatRoomScoreDeltas(
  state: SerikatDagangState,
): Record<string, number> {
  const deltas: Record<string, number> = {};
  const winSet = new Set(state.winnerUids);
  for (const uid of state.turnOrder) {
    deltas[uid] = winSet.has(uid) ? 5 : 1;
  }
  return deltas;
}
