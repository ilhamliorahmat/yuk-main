import type {
  BosActiveAuction,
  BosDiceVariant,
  BosDistrictColor,
  BosKakiLimaSettings,
  BosKakiLimaState,
  BosPawnId,
  BosPlayerState,
  BosPropertyOwnership,
  BosSaktiCard,
  BosSceneCardDef,
  BosSpecialDiceFace,
  RoomPlayerDoc,
} from '../types';
import {
  BOS_BOARD_TILES,
  BOS_CFD_BONUS,
  BOS_DISTRICT_TILE_INDICES,
  BOS_LAPAS_BAIL,
  BOS_NASIB_DECK,
  BOS_REJEKI_DECK,
  BOS_SATPOL_FINE,
  BOS_SCENE_CARD_BY_ID,
  BOS_STALL_INDICES,
  BOS_STARTING_CASH,
  BOS_TRANSPORT_INDICES,
  BOS_UPGRADE_LABELS,
  formatRupiahFull,
} from './board';
import { buildBoardStepPath } from './choreography';
import { isValidBosPawnId, resolveBosPawnId } from './pawns';

export const BOS_SPECIAL_DICE_FACES: BosSpecialDiceFace[] = [
  'RETHROW',
  'NEXT_PLOT',
  'STOP_MOVE',
  'MULTIPLIER',
  'PLUS_3',
  'MINUS_3',
];

export const BOS_DEFAULT_SETTINGS: BosKakiLimaSettings = {
  diceVariant: 'pasa_1346',
  diceCount: 2,
  enableSpecialDice: true,
  saktiTaxMode: 'progressive',
  saktiBaseTaxPercent: 45,
  winCondition: 'last_standing',
  yearCapLimit: 15,
  targetWealthAmount: 25_000_000,
  pawnSelectionByUid: {},
};

export function sanitizeBosKakiLimaSettings(
  raw?: Partial<BosKakiLimaSettings> | null,
): BosKakiLimaSettings {
  const src = raw ?? {};
  const diceVariant: BosDiceVariant =
    src.diceVariant === 'batang_1234' || src.diceVariant === 'batang_d6'
      ? src.diceVariant
      : 'pasa_1346';
  const diceCount: 1 | 2 = src.diceCount === 1 ? 1 : 2;
  const enableSpecialDice =
    typeof src.enableSpecialDice === 'boolean' ? src.enableSpecialDice : true;
  const saktiTaxMode = src.saktiTaxMode === 'fixed' ? 'fixed' : 'progressive';
  const saktiBaseTaxPercent = Math.max(
    0,
    Math.min(95, Math.round(Number(src.saktiBaseTaxPercent ?? 45))),
  );
  const winCondition =
    src.winCondition === 'year_cap' || src.winCondition === 'target_wealth'
      ? src.winCondition
      : 'last_standing';
  const yearCapLimit = Math.max(
    5,
    Math.min(50, Math.round(Number(src.yearCapLimit ?? 15))),
  );
  const targetWealthAmount = Math.max(
    15_000_000,
    Math.min(100_000_000, Math.round(Number(src.targetWealthAmount ?? 25_000_000))),
  );

  const cleanPawns: Record<string, BosPawnId | 'acak'> = {};
  if (src.pawnSelectionByUid && typeof src.pawnSelectionByUid === 'object') {
    for (const [uid, val] of Object.entries(src.pawnSelectionByUid)) {
      if (uid && (val === 'acak' || isValidBosPawnId(val))) {
        cleanPawns[uid] = val;
      }
    }
  }

  return {
    diceVariant,
    diceCount,
    enableSpecialDice,
    saktiTaxMode,
    saktiBaseTaxPercent: Number.isFinite(saktiBaseTaxPercent) ? saktiBaseTaxPercent : 45,
    winCondition,
    yearCapLimit: Number.isFinite(yearCapLimit) ? yearCapLimit : 15,
    targetWealthAmount: Number.isFinite(targetWealthAmount) ? targetWealthAmount : 25_000_000,
    pawnSelectionByUid: cleanPawns,
  };
}

export function getStickDiceFaces(variant: BosDiceVariant): number[] {
  if (variant === 'pasa_1346') return [1, 3, 4, 6];
  if (variant === 'batang_1234') return [1, 2, 3, 4];
  return [1, 2, 3, 4, 5, 6];
}

export function computeMovementRoll(params: {
  d1: number;
  d2: number | null;
  diceCount: 1 | 2;
  enableSpecialDice: boolean;
  specialFace: BosSpecialDiceFace | null;
  tahananRumahActive: boolean;
}): {
  steps: number;
  tahananRumahPenalty: number;
  isTwinRaw: boolean;
  twinValid: boolean;
  grantsRethrow: boolean;
  triggersNextPlot: boolean;
} {
  const { d1, d2, diceCount, enableSpecialDice, specialFace, tahananRumahActive } = params;
  const isTwinRaw = diceCount === 2 && d2 !== null && d1 === d2;
  // Special Dice overrules everything: Twin Dice bonuses are INVALID whenever Special Dice is enabled.
  const twinValid = !enableSpecialDice && isTwinRaw;

  if (enableSpecialDice && specialFace === 'STOP_MOVE') {
    return {
      steps: 0,
      tahananRumahPenalty: 0,
      isTwinRaw,
      twinValid: false,
      grantsRethrow: false,
      triggersNextPlot: false,
    };
  }

  let baseSteps: number;
  if (enableSpecialDice && specialFace === 'MULTIPLIER') {
    baseSteps = diceCount === 2 && d2 !== null ? d1 * d2 : d1 * 2;
  } else {
    baseSteps = d1 + (diceCount === 2 && d2 !== null ? d2 : 0);
  }

  let specialMod = 0;
  if (enableSpecialDice && specialFace === 'PLUS_3') specialMod = 3;
  if (enableSpecialDice && specialFace === 'MINUS_3') specialMod = -3;

  const tahananRumahPenalty = tahananRumahActive ? -3 : 0;
  const steps = baseSteps + specialMod + tahananRumahPenalty;

  return {
    steps,
    tahananRumahPenalty,
    isTwinRaw,
    twinValid,
    grantsRethrow:
      (enableSpecialDice && specialFace === 'RETHROW') || (!enableSpecialDice && twinValid),
    triggersNextPlot: enableSpecialDice && specialFace === 'NEXT_PLOT',
  };
}

export function areAll22StallsOwned(ownersByTile: Record<string, BosPropertyOwnership>): boolean {
  for (const idx of BOS_STALL_INDICES) {
    if (!ownersByTile[String(idx)]) {
      return false;
    }
  }
  return true;
}

export function countOwnedStalls(ownersByTile: Record<string, BosPropertyOwnership>): number {
  let owned = 0;
  for (const idx of BOS_STALL_INDICES) {
    if (ownersByTile[String(idx)]) owned++;
  }
  return owned;
}

export function ownsFullDistrict(
  ownersByTile: Record<string, BosPropertyOwnership>,
  uid: string,
  district: BosDistrictColor,
): boolean {
  const indices = BOS_DISTRICT_TILE_INDICES[district];
  return indices.every((idx) => {
    const own = ownersByTile[String(idx)];
    return Boolean(own && own.ownerUid === uid && !own.mortgaged);
  });
}

export function computeTileRent(
  tileIndex: number,
  ownersByTile: Record<string, BosPropertyOwnership>,
): number {
  const own = ownersByTile[String(tileIndex)];
  if (!own || own.mortgaged) return 0;
  const tile = BOS_BOARD_TILES[tileIndex];
  if (!tile) return 0;

  if (tile.kind === 'stall') {
    const levels = tile.rentsByLevel ?? [tile.baseRent ?? 100_000];
    if (own.level > 0) {
      return levels[Math.min(own.level, levels.length - 1)] ?? levels[0];
    }
    if (tile.district && ownsFullDistrict(ownersByTile, own.ownerUid, tile.district)) {
      return (tile.baseRent ?? 100_000) * 2;
    }
    return tile.baseRent ?? 100_000;
  }

  if (tile.kind === 'transport') {
    let hubCount = 0;
    for (const idx of BOS_TRANSPORT_INDICES) {
      const tOwn = ownersByTile[String(idx)];
      if (tOwn && tOwn.ownerUid === own.ownerUid && !tOwn.mortgaged) {
        hubCount++;
      }
    }
    const base = tile.baseRent ?? 250_000;
    return base * Math.pow(2, Math.max(0, hubCount - 1));
  }

  return 0;
}

export function computePlayerNetWorth(
  state: Pick<BosKakiLimaState, 'playersByUid' | 'ownersByTile'>,
  uid: string,
): number {
  const p = state.playersByUid[uid];
  if (!p || p.isBankrupt) return 0;
  let total = p.cash;
  for (const [key, own] of Object.entries(state.ownersByTile)) {
    if (own.ownerUid !== uid) continue;
    const tile = BOS_BOARD_TILES[Number(key)];
    if (!tile) continue;
    const basePrice = tile.price ?? 0;
    total += own.mortgaged ? Math.floor(basePrice / 2) : basePrice;
    if (own.level > 0 && tile.upgradeCost) {
      total += own.level * tile.upgradeCost;
    }
  }
  return total;
}

export function findNextPlotTileIndex(
  fromPos: number,
  ownersByTile: Record<string, BosPropertyOwnership>,
): number {
  for (let offset = 1; offset <= 40; offset++) {
    const idx = (fromPos + offset) % 40;
    const tile = BOS_BOARD_TILES[idx];
    if (tile && tile.kind === 'stall' && !ownersByTile[String(idx)]) {
      return idx;
    }
  }
  return (fromPos + 1) % 40;
}

export function getCurrentSaktiTaxPercent(state: BosKakiLimaState): number {
  if (state.settings.saktiTaxMode === 'fixed') {
    return Math.min(95, Math.max(0, state.settings.saktiBaseTaxPercent));
  }
  return Math.min(95, state.settings.saktiBaseTaxPercent + state.saktiAuctionCount * 5);
}

function shuffleIds(items: string[], rng: () => number = Math.random): string[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function appendLog(log: string[], entry: string): string[] {
  return [entry, ...log].slice(0, 18);
}

function cloneState(state: BosKakiLimaState): BosKakiLimaState {
  return JSON.parse(JSON.stringify(state)) as BosKakiLimaState;
}

function pickFrom<T>(arr: T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length) % arr.length];
}

export function createBosKakiLimaMatch(
  players: RoomPlayerDoc[],
  rawSettings?: Partial<BosKakiLimaSettings> | null,
  rng: () => number = Math.random,
): BosKakiLimaState {
  const activePlayers = players.filter((p) => !p.isBrb);
  if (activePlayers.length < 2) {
    throw new Error('Minimal 2 pemain aktif (tidak BRB) untuk memulai Bos Kaki Lima.');
  }
  const settings = sanitizeBosKakiLimaSettings(rawSettings);
  const turnOrder = shuffleIds(
    activePlayers.slice(0, 8).map((p) => p.uid),
    rng,
  );
  const playersByUid: Record<string, BosPlayerState> = {};

  const capped = activePlayers.slice(0, 8);
  for (let i = 0; i < capped.length; i++) {
    const p = capped[i];
    const selectedPawn = settings.pawnSelectionByUid?.[p.uid];
    playersByUid[p.uid] = {
      uid: p.uid,
      displayName: p.displayName,
      avatarColor: p.avatarColor,
      pawnId: resolveBosPawnId(selectedPawn, i, rng),
      cash: BOS_STARTING_CASH,
      position: 0,
      yearlyEarnings: 0,
      satpolCount: 0,
      doubleStreak: 0,
      detention: null,
      tahananRumahYears: 0,
      kartuSakti: null,
      isBankrupt: false,
      yearsTaken: 0,
    };
  }

  const firstUid = turnOrder[0];
  const firstName = playersByUid[firstUid]?.displayName ?? 'Bos';

  return {
    phase: 'ROLL',
    settings,
    currentYear: 1,
    turnOrder,
    currentTurnIndex: 0,
    currentTurnUid: firstUid,
    currentTurnName: firstName,
    potDanaPatungan: 0,
    saktiAuctionCount: 0,
    pendingRethrow: false,
    pendingNextPlotAfterResolve: false,
    canEndTurnAfterActions: false,
    playersByUid,
    ownersByTile: {},
    nasibDeckIds: shuffleIds(
      BOS_NASIB_DECK.map((c) => c.id),
      rng,
    ),
    rejekiDeckIds: shuffleIds(
      BOS_REJEKI_DECK.map((c) => c.id),
      rng,
    ),
    lastRoll: null,
    lastDrawnCard: null,
    pendingTilePrompt: null,
    activeAuction: null,
    pendingSaktiChoice: null,
    activeSaktiAuction: null,
    pendingDebt: null,
    pendingTrade: null,
    winnerUids: [],
    winnerNames: [],
    winReason: null,
    eventLog: [`Tahun 1 dimulai! ${firstName} mendapat giliran pertama dari CFD Bundaran HI.`],
  };
}

function checkAndApplyWinner(state: BosKakiLimaState): boolean {
  const solventUids = state.turnOrder.filter((uid) => !state.playersByUid[uid]?.isBankrupt);

  if (solventUids.length <= 1) {
    const winUid = solventUids[0] ?? state.turnOrder[0];
    const winName = state.playersByUid[winUid]?.displayName ?? 'Juara';
    state.phase = 'GAME_OVER';
    state.pendingTrade = null;
    state.winnerUids = [winUid];
    state.winnerNames = [winName];
    state.winReason = `${winName} bertahan sebagai satu-satunya Bos Kaki Lima yang tidak bangkrut!`;
    state.eventLog = appendLog(state.eventLog, `MENANG! ${state.winReason}`);
    return true;
  }

  if (state.settings.winCondition === 'target_wealth') {
    const reached = solventUids.filter(
      (uid) => computePlayerNetWorth(state, uid) >= state.settings.targetWealthAmount,
    );
    if (reached.length > 0) {
      reached.sort((a, b) => computePlayerNetWorth(state, b) - computePlayerNetWorth(state, a));
      const topWorth = computePlayerNetWorth(state, reached[0]);
      const winners = reached.filter((u) => computePlayerNetWorth(state, u) === topWorth);
      state.phase = 'GAME_OVER';
      state.pendingTrade = null;
      state.winnerUids = winners;
      state.winnerNames = winners.map((u) => state.playersByUid[u].displayName);
      state.winReason = `${state.winnerNames.join(' & ')} mencapai target kekayaan ${formatRupiahFull(
        state.settings.targetWealthAmount,
      )}!`;
      state.eventLog = appendLog(state.eventLog, `MENANG! ${state.winReason}`);
      return true;
    }
  }

  if (
    state.settings.winCondition === 'year_cap' &&
    state.currentYear > state.settings.yearCapLimit
  ) {
    const ranked = [...solventUids].sort(
      (a, b) => computePlayerNetWorth(state, b) - computePlayerNetWorth(state, a),
    );
    const topWorth = computePlayerNetWorth(state, ranked[0]);
    const winners = ranked.filter((u) => computePlayerNetWorth(state, u) === topWorth);
    state.phase = 'GAME_OVER';
    state.pendingTrade = null;
    state.winnerUids = winners;
    state.winnerNames = winners.map((u) => state.playersByUid[u].displayName);
    state.winReason = `Batas ${state.settings.yearCapLimit} Tahun tercapai! Kekayaan tertinggi (${formatRupiahFull(
      topWorth,
    )}) dimenangkan ${state.winnerNames.join(' & ')}.`;
    state.eventLog = appendLog(state.eventLog, `SELESAI! ${state.winReason}`);
    return true;
  }

  return false;
}

function returnSaktiCardToDeck(state: BosKakiLimaState, card: BosSaktiCard): void {
  if (card.sourceDeck === 'nasib') {
    if (!state.nasibDeckIds.includes(card.id)) {
      state.nasibDeckIds.push(card.id);
    }
  } else if (!state.rejekiDeckIds.includes(card.id)) {
    state.rejekiDeckIds.push(card.id);
  }
}

function creditCash(player: BosPlayerState, amount: number): void {
  if (amount <= 0) return;
  player.cash += amount;
  player.yearlyEarnings += amount;
}

function chargeCashOrEnterDebt(
  state: BosKakiLimaState,
  debtorUid: string,
  amount: number,
  reason: string,
  creditorUid: string | null,
  goesToPatungan: boolean,
  postAction: 'end_turn' | 'next_plot' | 'rethrow' | 'exit_detention',
): boolean {
  if (amount <= 0) return true;
  const debtor = state.playersByUid[debtorUid];
  if (!debtor) return true;

  if (debtor.cash >= amount) {
    debtor.cash -= amount;
    if (goesToPatungan) {
      state.potDanaPatungan += amount;
    }
    if (creditorUid && state.playersByUid[creditorUid]) {
      const creditor = state.playersByUid[creditorUid];
      if (creditor.tahananRumahYears > 0) {
        const halfOwner = Math.floor(amount / 2);
        const halfPot = amount - halfOwner;
        creditCash(creditor, halfOwner);
        state.potDanaPatungan += halfPot;
        state.eventLog = appendLog(
          state.eventLog,
          `${creditor.displayName} (Tahanan Rumah) hanya terima 50% (${formatRupiahFull(
            halfOwner,
          )}); ${formatRupiahFull(halfPot)} masuk ke Dana Patungan!`,
        );
      } else {
        creditCash(creditor, amount);
      }
    }
    return true;
  }

  state.phase = 'BANKRUPTCY_RECOVERY';
  state.pendingDebt = {
    debtorUid,
    amount,
    reason,
    creditorUid,
    goesToPatungan,
    postAction,
  };
  state.eventLog = appendLog(
    state.eventLog,
    `${debtor.displayName} kekurangan dana (${formatRupiahFull(amount)}) untuk ${reason}. Gadai/jual aset atau nyatakan bangkrut!`,
  );
  return false;
}

function applyMasukLapas(
  state: BosKakiLimaState,
  uid: string,
  reason: string,
): void {
  const player = state.playersByUid[uid];
  if (!player) return;
  player.satpolCount = 0;
  player.doubleStreak = 0;
  player.position = 10; // #11 Lapas
  const yearsRemaining = player.kartuSakti?.type === 'cucu_presiden' ? 2 : 3;
  player.detention = {
    type: 'lapas',
    tileIndex: 10,
    yearsRemaining,
    enteredThisYear: true,
  };
  state.pendingRethrow = false;
  state.pendingNextPlotAfterResolve = false;
  state.pendingTilePrompt = null;
  state.eventLog = appendLog(
    state.eventLog,
    `${player.displayName} MASUK LAPAS (#11) selama ${yearsRemaining} Tahun! (${reason} · Hitungan Satpol-PP direset ke 0)`,
  );
}

function applyKetangkepSatpol(
  state: BosKakiLimaState,
  uid: string,
  reason: string,
): void {
  const player = state.playersByUid[uid];
  if (!player) return;

  // Passive effect of Cucu Presiden: clears Satpol-PP automatically & resets satpolCount without consuming card
  if (player.kartuSakti?.type === 'cucu_presiden') {
    player.satpolCount = 0;
    player.doubleStreak = 0;
    state.eventLog = appendLog(
      state.eventLog,
      `Pasif Kartu Sakti Cucu Presiden! ${player.displayName} langsung bebas dari Ketangkep Satpol-PP & pelanggaran direset ke 0!`,
    );
    return;
  }

  if (player.satpolCount >= 3) {
    applyMasukLapas(
      state,
      uid,
      `Pelanggaran Satpol-PP ke-4 (${reason})`,
    );
    return;
  }

  player.satpolCount += 1;
  player.doubleStreak = 0;
  player.position = 30; // #31 Ketangkep Satpol-PP
  player.detention = {
    type: 'satpol',
    tileIndex: 30,
    yearsRemaining: 1,
    enteredThisYear: true,
  };
  state.pendingRethrow = false;
  state.pendingNextPlotAfterResolve = false;
  state.pendingTilePrompt = null;
  state.eventLog = appendLog(
    state.eventLog,
    `${player.displayName} Ketangkep Satpol-PP (#31 · 1 Tahun)! Rekam pelanggaran: ${player.satpolCount}/3.`,
  );
}

function advanceToNextPlayer(state: BosKakiLimaState): void {
  const active = state.playersByUid[state.currentTurnUid];
  if (active) {
    active.yearlyEarnings = 0;
    active.yearsTaken += 1;
    if (active.tahananRumahYears > 0) {
      active.tahananRumahYears = Math.max(0, active.tahananRumahYears - 1);
      if (active.tahananRumahYears === 0) {
        state.eventLog = appendLog(
          state.eventLog,
          `Masa Tahanan Rumah ${active.displayName} resmi berakhir.`,
        );
      }
    }
  }

  if (checkAndApplyWinner(state)) return;

  const total = state.turnOrder.length;
  let nextIdx = state.currentTurnIndex;
  let wrapped = false;

  for (let i = 1; i <= total; i++) {
    const candidateIdx = (state.currentTurnIndex + i) % total;
    if (candidateIdx <= state.currentTurnIndex) {
      wrapped = true;
    }
    const candidateUid = state.turnOrder[candidateIdx];
    const candidate = state.playersByUid[candidateUid];
    if (candidate && !candidate.isBankrupt) {
      nextIdx = candidateIdx;
      break;
    }
  }

  if (wrapped) {
    state.currentYear += 1;
    if (checkAndApplyWinner(state)) return;
  }

  state.currentTurnIndex = nextIdx;
  state.currentTurnUid = state.turnOrder[nextIdx];
  const nextPlayer = state.playersByUid[state.currentTurnUid];
  state.currentTurnName = nextPlayer?.displayName ?? 'Pemain';
  state.pendingRethrow = false;
  state.pendingNextPlotAfterResolve = false;
  state.canEndTurnAfterActions = false;
  state.pendingTilePrompt = null;
  state.activeAuction = null;
  state.pendingSaktiChoice = null;
  state.activeSaktiAuction = null;
  state.pendingDebt = null;

  if (nextPlayer?.detention) {
    nextPlayer.detention.enteredThisYear = false;
    state.phase = 'DETENTION_CHOICE';
  } else {
    state.phase = 'ROLL';
  }
}

function continuePostResolutionFlow(
  state: BosKakiLimaState,
  actorUid: string,
  rng: () => number,
): void {
  if (checkAndApplyWinner(state)) return;
  const actor = state.playersByUid[actorUid];
  if (!actor || actor.isBankrupt) {
    advanceToNextPlayer(state);
    return;
  }
  if (actor.detention?.enteredThisYear) {
    advanceToNextPlayer(state);
    return;
  }

  if (state.pendingNextPlotAfterResolve) {
    state.pendingNextPlotAfterResolve = false;
    const nextPlotIdx = findNextPlotTileIndex(actor.position, state.ownersByTile);
    const oldPos = actor.position;
    const crossedCfd = nextPlotIdx < oldPos;
    actor.position = nextPlotIdx;
    let cfdMsg = '';
    if (crossedCfd && actor.tahananRumahYears === 0) {
      creditCash(actor, BOS_CFD_BONUS);
      cfdMsg = ` (+${formatRupiahFull(BOS_CFD_BONUS)} CFD)`;
    }
    const nextTile = BOS_BOARD_TILES[nextPlotIdx];
    state.eventLog = appendLog(
      state.eventLog,
      `Dadu Spesial NEXT PLOT! ${actor.displayName} melompat ke #${nextTile.number} ${nextTile.name}${cfdMsg}.`,
    );
    resolveLandedTile(state, actorUid, rng);
    return;
  }

  if (state.pendingRethrow) {
    state.pendingRethrow = false;
    state.phase = 'ROLL';
    state.eventLog = appendLog(
      state.eventLog,
      `${actor.displayName} mendapat giliran lempar ulang di Tahun ${state.currentYear}!`,
    );
    return;
  }

  advanceToNextPlayer(state);
}

function drawSceneCard(
  state: BosKakiLimaState,
  deck: 'nasib' | 'rejeki',
  rng: () => number,
): BosSceneCardDef {
  const queue = deck === 'nasib' ? state.nasibDeckIds : state.rejekiDeckIds;
  if (queue.length === 0) {
    const sourcePool = (deck === 'nasib' ? BOS_NASIB_DECK : BOS_REJEKI_DECK)
      .filter((c) => {
        if (c.effect !== 'cucu_presiden' && c.effect !== 'tahanan_rumah') return true;
        // Do not respawn a Kartu Sakti currently held by a player
        return !Object.values(state.playersByUid).some((p) => p.kartuSakti?.id === c.id);
      })
      .map((c) => c.id);
    queue.push(...shuffleIds(sourcePool, rng));
  }
  const drawnId = queue.shift() ?? (deck === 'nasib' ? 'nasib_2' : 'rejeki_1');
  const card = BOS_SCENE_CARD_BY_ID[drawnId] ?? BOS_NASIB_DECK[0];
  if (card.effect !== 'cucu_presiden' && card.effect !== 'tahanan_rumah') {
    queue.push(drawnId);
  }
  state.lastDrawnCard = card;
  return card;
}

function resolveLandedTile(
  state: BosKakiLimaState,
  actorUid: string,
  rng: () => number,
): void {
  const actor = state.playersByUid[actorUid];
  const tile = BOS_BOARD_TILES[actor.position];
  if (!actor || !tile) {
    continuePostResolutionFlow(state, actorUid, rng);
    return;
  }

  // Note: Landing directly on #1 CFD already had its passing bonus handled when stepping onto it;
  // #11 Lapas normal landing does nothing.
  if (tile.kind === 'cfd' || tile.kind === 'lapas') {
    if (tile.kind === 'lapas') {
      state.eventLog = appendLog(
        state.eventLog,
        `${actor.displayName} melewati/menengok Lapas (#11) dengan aman.`,
      );
    }
    continuePostResolutionFlow(state, actorUid, rng);
    return;
  }

  if (tile.kind === 'satpol_pp') {
    applyKetangkepSatpol(state, actorUid, 'Mendarat di #31 Ketangkep Satpol-PP');
    continuePostResolutionFlow(state, actorUid, rng);
    return;
  }

  if (tile.kind === 'parkir_gratis') {
    const unlocked = areAll22StallsOwned(state.ownersByTile);
    if (unlocked && state.potDanaPatungan > 0) {
      const pot = state.potDanaPatungan;
      state.potDanaPatungan = 0;
      creditCash(actor, pot);
      state.eventLog = appendLog(
        state.eventLog,
        `${actor.displayName} mengklaim seluruh Dana Patungan sebesar ${formatRupiahFull(
          pot,
        )} di Parkir Gratis Monas!`,
      );
    } else if (!unlocked) {
      const ownedCount = countOwnedStalls(state.ownersByTile);
      state.eventLog = appendLog(
        state.eventLog,
        `${actor.displayName} mendarat di Parkir Gratis Monas (#21), namun Dana Patungan masih terkunci (${ownedCount}/22 lapak terisi).`,
      );
    } else {
      state.eventLog = appendLog(
        state.eventLog,
        `${actor.displayName} mendarat di Parkir Gratis Monas (#21), namun isi Dana Patungan masih Rp 0.`,
      );
    }
    continuePostResolutionFlow(state, actorUid, rng);
    return;
  }

  if (tile.kind === 'kena_palak') {
    const tax = tile.taxAmount ?? 1_000_000;
    const paid = chargeCashOrEnterDebt(
      state,
      actorUid,
      tax,
      tile.name,
      null,
      true,
      state.pendingNextPlotAfterResolve ? 'next_plot' : state.pendingRethrow ? 'rethrow' : 'end_turn',
    );
    if (!paid) return;
    state.eventLog = appendLog(
      state.eventLog,
      `${actor.displayName} ${tile.name} sebesar ${formatRupiahFull(tax)} → masuk Dana Patungan!`,
    );
    continuePostResolutionFlow(state, actorUid, rng);
    return;
  }

  if (tile.kind === 'pajak_penghasilan') {
    const tax = Math.round(actor.yearlyEarnings * 0.05);
    if (tax > 0) {
      const paid = chargeCashOrEnterDebt(
        state,
        actorUid,
        tax,
        `Pajak Penghasilan 5% (dari ${formatRupiahFull(actor.yearlyEarnings)})`,
        null,
        true,
        state.pendingNextPlotAfterResolve ? 'next_plot' : state.pendingRethrow ? 'rethrow' : 'end_turn',
      );
      if (!paid) return;
      state.eventLog = appendLog(
        state.eventLog,
        `${actor.displayName} Bayar Pajak Penghasilan 5% = ${formatRupiahFull(
          tax,
        )} ke Dana Patungan!`,
      );
    } else {
      state.eventLog = appendLog(
        state.eventLog,
        `${actor.displayName} mendarat di Pajak Penghasilan (Pendapatan Tahun ini Rp 0 → Pajak Rp 0).`,
      );
    }
    continuePostResolutionFlow(state, actorUid, rng);
    return;
  }

  if (tile.kind === 'nasib' || tile.kind === 'rejeki') {
    const card = drawSceneCard(state, tile.kind, rng);
    state.eventLog = appendLog(
      state.eventLog,
      `${actor.displayName} menarik ${tile.name}: "${card.title}"`,
    );

    if (card.effect === 'ketangkep_satpol') {
      applyKetangkepSatpol(state, actorUid, card.title);
      continuePostResolutionFlow(state, actorUid, rng);
      return;
    }

    if (card.effect === 'masuk_lapas') {
      applyMasukLapas(state, actorUid, card.title);
      continuePostResolutionFlow(state, actorUid, rng);
      return;
    }

    if (card.effect === 'cucu_presiden' || card.effect === 'tahanan_rumah') {
      const newCard: BosSaktiCard = {
        id: card.id,
        type: card.effect,
        sourceDeck: card.deck,
        title: card.effect === 'cucu_presiden' ? 'Cucu Presiden' : 'Tahanan Rumah',
      };
      if (!actor.kartuSakti) {
        actor.kartuSakti = newCard;
        state.eventLog = appendLog(
          state.eventLog,
          `${actor.displayName} menyimpan Kartu Sakti: ${newCard.title}!`,
        );
        continuePostResolutionFlow(state, actorUid, rng);
        return;
      }
      // Strictly max 1 Kartu Sakti -> must pick 1 to keep and auction the other!
      state.phase = 'SAKTI_CHOICE';
      state.pendingSaktiChoice = {
        actorUid,
        existingCard: actor.kartuSakti,
        drawnCard: newCard,
      };
      return;
    }

    if (card.effect === 'cash_gain') {
      const amt = card.amount ?? 0;
      creditCash(actor, amt);
      continuePostResolutionFlow(state, actorUid, rng);
      return;
    }

    if (card.effect === 'cash_pay_pot') {
      const amt = card.amount ?? 0;
      const paid = chargeCashOrEnterDebt(
        state,
        actorUid,
        amt,
        card.title,
        null,
        true,
        state.pendingNextPlotAfterResolve ? 'next_plot' : state.pendingRethrow ? 'rethrow' : 'end_turn',
      );
      if (!paid) return;
      continuePostResolutionFlow(state, actorUid, rng);
      return;
    }

    if (card.effect === 'collect_all_players') {
      const each = card.amount ?? 250_000;
      let totalCollected = 0;
      for (const otherUid of state.turnOrder) {
        if (otherUid === actorUid) continue;
        const other = state.playersByUid[otherUid];
        if (!other || other.isBankrupt) continue;
        const paid = Math.min(other.cash, each);
        other.cash -= paid;
        totalCollected += paid;
      }
      creditCash(actor, totalCollected);
      continuePostResolutionFlow(state, actorUid, rng);
      return;
    }

    if (card.effect === 'warp_cfd') {
      actor.position = 0;
      if (actor.tahananRumahYears === 0) {
        creditCash(actor, BOS_CFD_BONUS);
      }
      continuePostResolutionFlow(state, actorUid, rng);
      return;
    }

    if (card.effect === 'step_delta') {
      const steps = card.steps ?? 0;
      const newPos = (((actor.position + steps) % 40) + 40) % 40;
      const crossedCfd = steps > 0 && newPos < actor.position;
      actor.position = newPos;
      if (crossedCfd && actor.tahananRumahYears === 0) {
        creditCash(actor, BOS_CFD_BONUS);
      }
      resolveLandedTile(state, actorUid, rng);
      return;
    }

    continuePostResolutionFlow(state, actorUid, rng);
    return;
  }

  if (tile.kind === 'stall' || tile.kind === 'transport') {
    const own = state.ownersByTile[String(tile.index)];
    if (!own) {
      state.phase = 'LANDED_DECISION';
      state.pendingTilePrompt = {
        tileIndex: tile.index,
        kind: 'buy_or_auction',
        price: tile.price ?? 1_000_000,
      };
      return;
    }

    if (own.ownerUid === actorUid || own.mortgaged) {
      continuePostResolutionFlow(state, actorUid, rng);
      return;
    }

    const rent = computeTileRent(tile.index, state.ownersByTile);
    const owner = state.playersByUid[own.ownerUid];
    const ownerName = owner?.displayName ?? 'Pemilik';
    const paid = chargeCashOrEnterDebt(
      state,
      actorUid,
      rent,
      `Beli Jajanan di ${tile.name} milik ${ownerName}`,
      own.ownerUid,
      false,
      state.pendingNextPlotAfterResolve ? 'next_plot' : state.pendingRethrow ? 'rethrow' : 'end_turn',
    );
    if (!paid) return;
    state.eventLog = appendLog(
      state.eventLog,
      `${actor.displayName} Beli Jajanan di ${tile.name} milik ${ownerName} sebesar ${formatRupiahFull(
        rent,
      )}.`,
    );
    continuePostResolutionFlow(state, actorUid, rng);
  }
}

export function rollBosKakiLimaTurn(
  prevState: BosKakiLimaState,
  actorUid: string,
  rng: () => number = Math.random,
): BosKakiLimaState {
  if (prevState.phase !== 'ROLL') {
    throw new Error('Tidak sedang berada pada fase lempar dadu.');
  }
  if (prevState.currentTurnUid !== actorUid) {
    throw new Error('Bukan giliranmu saat ini.');
  }

  const state = cloneState(prevState);
  const actor = state.playersByUid[actorUid];
  const faces = getStickDiceFaces(state.settings.diceVariant);
  const d1 = pickFrom(faces, rng);
  const d2 = state.settings.diceCount === 2 ? pickFrom(faces, rng) : null;
  const specialFace = state.settings.enableSpecialDice
    ? pickFrom(BOS_SPECIAL_DICE_FACES, rng)
    : null;

  const evalRoll = computeMovementRoll({
    d1,
    d2,
    diceCount: state.settings.diceCount,
    enableSpecialDice: state.settings.enableSpecialDice,
    specialFace,
    tahananRumahActive: actor.tahananRumahYears > 0,
  });

  // Classic Kembar streak ONLY when Special Dice is OFF & Dual Dice is ON
  if (evalRoll.twinValid) {
    actor.doubleStreak += 1;
    if (actor.doubleStreak >= 3) {
      state.lastRoll = {
        rollId: `roll_${Date.now()}_${Math.floor(rng() * 10000)}`,
        actorUid,
        actorName: actor.displayName,
        diceVariant: state.settings.diceVariant,
        diceCount: state.settings.diceCount,
        d1,
        d2,
        specialFace,
        tahananRumahPenalty: evalRoll.tahananRumahPenalty,
        netSteps: 0,
        fromPos: actor.position,
        toPos: 30,
        pathTiles: [],
        crossedCfd: false,
        cfdPaid: 0,
        isTwinRaw: evalRoll.isTwinRaw,
        twinValid: true,
        grantsRethrow: false,
        triggersNextPlot: false,
        summary: `Kembar 3x beruntun (${d1} & ${d2}) → Ketangkep Satpol-PP!`,
      };
      applyKetangkepSatpol(state, actorUid, 'Kembar 3x beruntun');
      advanceToNextPlayer(state);
      return state;
    }
  } else {
    actor.doubleStreak = 0;
  }

  const fromPos = actor.position;
  const pathTiles = buildBoardStepPath(fromPos, evalRoll.steps);
  const toPos = pathTiles.length > 0 ? pathTiles[pathTiles.length - 1] : fromPos;
  // Crossing CFD only when moving forward (positive steps) and crossing tile 0 (including landing on 0)
  const crossedCfd = evalRoll.steps > 0 && pathTiles.includes(0);
  let cfdPaid = 0;
  if (crossedCfd && actor.tahananRumahYears === 0) {
    cfdPaid = BOS_CFD_BONUS;
    creditCash(actor, cfdPaid);
  }

  actor.position = toPos;
  state.pendingRethrow = evalRoll.grantsRethrow;
  state.pendingNextPlotAfterResolve = evalRoll.triggersNextPlot;

  const landedTile = BOS_BOARD_TILES[toPos];
  const diceText = d2 !== null ? `${d1} & ${d2}` : `${d1}`;
  const specialText = specialFace ? ` · Spesial: ${specialFace}` : '';
  const summary =
    evalRoll.steps === 0
      ? `${actor.displayName} melempar ${diceText}${specialText} → BERHENTI (0 langkah)`
      : `${actor.displayName} melempar ${diceText}${specialText}${
          evalRoll.tahananRumahPenalty < 0 ? ' · Tahanan Rumah (-3)' : ''
        } → ${evalRoll.steps > 0 ? '+' : ''}${evalRoll.steps} langkah ke #${landedTile.number} ${landedTile.name}${
          cfdPaid > 0 ? ` (+${formatRupiahFull(cfdPaid)} CFD)` : ''
        }`;

  state.lastRoll = {
    rollId: `roll_${Date.now()}_${Math.floor(rng() * 10000)}`,
    actorUid,
    actorName: actor.displayName,
    diceVariant: state.settings.diceVariant,
    diceCount: state.settings.diceCount,
    d1,
    d2,
    specialFace,
    tahananRumahPenalty: evalRoll.tahananRumahPenalty,
    netSteps: evalRoll.steps,
    fromPos,
    toPos,
    pathTiles,
    crossedCfd,
    cfdPaid,
    isTwinRaw: evalRoll.isTwinRaw,
    twinValid: evalRoll.twinValid,
    grantsRethrow: evalRoll.grantsRethrow,
    triggersNextPlot: evalRoll.triggersNextPlot,
    summary,
  };
  state.lastDrawnCard = null;
  state.eventLog = appendLog(state.eventLog, summary);

  if (evalRoll.steps === 0) {
    continuePostResolutionFlow(state, actorUid, rng);
    return state;
  }

  resolveLandedTile(state, actorUid, rng);
  return state;
}

export function decideBosTile(
  prevState: BosKakiLimaState,
  actorUid: string,
  decision: 'buy' | 'auction',
  rng: () => number = Math.random,
): BosKakiLimaState {
  if (prevState.phase !== 'LANDED_DECISION' || !prevState.pendingTilePrompt) {
    throw new Error('Tidak ada keputusan pembelian lapak saat ini.');
  }
  if (prevState.currentTurnUid !== actorUid) {
    throw new Error('Bukan giliranmu saat ini.');
  }

  const state = cloneState(prevState);
  const prompt = state.pendingTilePrompt!;
  const actor = state.playersByUid[actorUid];
  const tile = BOS_BOARD_TILES[prompt.tileIndex];

  if (decision === 'buy') {
    if (actor.cash < prompt.price) {
      throw new Error('Uang tunai tidak cukup untuk membeli lapak ini.');
    }
    actor.cash -= prompt.price;
    state.ownersByTile[String(tile.index)] = {
      ownerUid: actorUid,
      level: 0,
      mortgaged: false,
    };
    state.pendingTilePrompt = null;
    state.eventLog = appendLog(
      state.eventLog,
      `${actor.displayName} membeli ${tile.name} seharga ${formatRupiahFull(prompt.price)}!`,
    );
    continuePostResolutionFlow(state, actorUid, rng);
    return state;
  }

  // Open property auction to all active solvent players
  const eligibleUids = state.turnOrder.filter((u) => !state.playersByUid[u]?.isBankrupt);
  if (eligibleUids.length < 2) {
    state.pendingTilePrompt = null;
    continuePostResolutionFlow(state, actorUid, rng);
    return state;
  }

  state.phase = 'PROPERTY_AUCTION';
  state.pendingTilePrompt = null;
  state.activeAuction = {
    tileIndex: tile.index,
    tileName: tile.name,
    minNextBid: 100_000,
    highestBid: 0,
    highestBidderUid: null,
    highestBidderName: null,
    passedUids: [],
    eligibleUids,
  };
  state.eventLog = appendLog(
    state.eventLog,
    `${actor.displayName} melepas ${tile.name} ke Lelang Terbuka!`,
  );
  return state;
}

export function submitBosPropertyAuctionBid(
  prevState: BosKakiLimaState,
  bidderUid: string,
  action: 'bid' | 'pass',
  amount?: number,
  rng: () => number = Math.random,
): BosKakiLimaState {
  if (prevState.phase !== 'PROPERTY_AUCTION' || !prevState.activeAuction) {
    throw new Error('Tidak ada lelang properti yang sedang berlangsung.');
  }
  const state = cloneState(prevState);
  const auc = state.activeAuction!;
  const bidder = state.playersByUid[bidderUid];
  if (!bidder || bidder.isBankrupt || !auc.eligibleUids.includes(bidderUid)) {
    throw new Error('Kamu tidak terdaftar dalam lelang ini.');
  }
  if (auc.passedUids.includes(bidderUid)) {
    throw new Error('Kamu sudah mengundurkan diri dari lelang ini.');
  }

  if (action === 'bid') {
    const bidVal = Math.round(Number(amount ?? 0));
    if (bidVal < auc.minNextBid) {
      throw new Error(`Tawaran minimal ${formatRupiahFull(auc.minNextBid)}.`);
    }
    if (bidVal > bidder.cash) {
      throw new Error('Uang tunai tidak cukup untuk tawaran tersebut.');
    }
    auc.highestBid = bidVal;
    auc.highestBidderUid = bidderUid;
    auc.highestBidderName = bidder.displayName;
    auc.minNextBid = bidVal + 100_000;
    state.eventLog = appendLog(
      state.eventLog,
      `${bidder.displayName} menawar ${auc.tileName} sebesar ${formatRupiahFull(bidVal)}.`,
    );
  } else {
    if (auc.highestBidderUid === bidderUid) {
      throw new Error('Penawar tertinggi saat ini tidak bisa mundur.');
    }
    auc.passedUids.push(bidderUid);
  }

  const remainingContenders = auc.eligibleUids.filter(
    (u) => !auc.passedUids.includes(u) && Boolean(state.playersByUid[u] && !state.playersByUid[u].isBankrupt),
  );
  const settled =
    (auc.highestBidderUid !== null && remainingContenders.length <= 1) ||
    (auc.highestBidderUid === null && remainingContenders.length === 0);

  if (settled) {
    if (auc.highestBidderUid) {
      const winner = state.playersByUid[auc.highestBidderUid];
      winner.cash -= auc.highestBid;
      state.ownersByTile[String(auc.tileIndex)] = {
        ownerUid: winner.uid,
        level: 0,
        mortgaged: false,
      };
      state.eventLog = appendLog(
        state.eventLog,
        `${winner.displayName} memenangkan lelang ${auc.tileName} (${formatRupiahFull(
          auc.highestBid,
        )})!`,
      );
    } else {
      state.eventLog = appendLog(
        state.eventLog,
        `Lelang ${auc.tileName} ditutup tanpa pemenang.`,
      );
    }
    state.activeAuction = null;
    continuePostResolutionFlow(state, state.currentTurnUid, rng);
  }

  return state;
}

export function resolveBosDetention(
  prevState: BosKakiLimaState,
  actorUid: string,
  choice:
    | 'skip_year'
    | 'pay_fine'
    | 'use_cucu_presiden'
    | 'use_tahanan_rumah'
    | 'try_double',
  rng: () => number = Math.random,
): BosKakiLimaState {
  if (prevState.phase !== 'DETENTION_CHOICE') {
    throw new Error('Tidak sedang berada pada pilihan tahanan.');
  }
  if (prevState.currentTurnUid !== actorUid) {
    throw new Error('Bukan giliranmu saat ini.');
  }

  const state = cloneState(prevState);
  const actor = state.playersByUid[actorUid];
  const det = actor.detention;
  if (!det) {
    state.phase = 'ROLL';
    return state;
  }

  // Satpol-PP auto-clear safety net if player acquired Cucu Presiden passively
  if (det.type === 'satpol' && actor.kartuSakti?.type === 'cucu_presiden') {
    actor.detention = null;
    actor.satpolCount = 0;
    state.phase = 'ROLL';
    state.eventLog = appendLog(
      state.eventLog,
      `Pasif Cucu Presiden membebaskan ${actor.displayName} dari Satpol-PP!`,
    );
    return state;
  }

  if (choice === 'try_double') {
    // STRICT RULE: Special Dice invalidates any Twin Dice throw including in jail!
    if (state.settings.enableSpecialDice || state.settings.diceCount !== 2) {
      throw new Error(
        'Lempar Dadu Cari Kembar tidak sah dan tidak dapat dipilih saat Dadu Spesial aktif.',
      );
    }
    const faces = getStickDiceFaces(state.settings.diceVariant);
    const d1 = pickFrom(faces, rng);
    const d2 = pickFrom(faces, rng);
    if (d1 === d2) {
      actor.detention = null;
      state.eventLog = appendLog(
        state.eventLog,
        `${actor.displayName} berhasil melempar Kembar (${d1} & ${d2}) dan bebas dari ${
          det.type === 'lapas' ? 'Lapas' : 'Satpol-PP'
        }!`,
      );
      state.phase = 'ROLL';
      return state;
    }
    det.yearsRemaining = Math.max(0, det.yearsRemaining - 1);
    state.eventLog = appendLog(
      state.eventLog,
      `${actor.displayName} gagal mencari Kembar (${d1} & ${d2}). ${
        det.yearsRemaining === 0
          ? 'Masa tahanan tuntas, bebas mulai Tahun depan!'
          : `Sisa tahanan: ${det.yearsRemaining} Tahun.`
      }`,
    );
    if (det.yearsRemaining === 0) {
      actor.detention = null;
    }
    advanceToNextPlayer(state);
    return state;
  }

  if (choice === 'skip_year') {
    det.yearsRemaining = Math.max(0, det.yearsRemaining - 1);
    if (det.yearsRemaining === 0) {
      actor.detention = null;
      state.eventLog = appendLog(
        state.eventLog,
        `${actor.displayName} menyelesaikan masa tahanan dan bebas penuh mulai Tahun depan!`,
      );
    } else {
      state.eventLog = appendLog(
        state.eventLog,
        `${actor.displayName} memilih menunggu tanpa bayar (Sisa masa hukuman: ${det.yearsRemaining} Tahun).`,
      );
    }
    advanceToNextPlayer(state);
    return state;
  }

  if (choice === 'pay_fine') {
    const fine = det.type === 'lapas' ? BOS_LAPAS_BAIL : BOS_SATPOL_FINE;
    if (actor.cash < fine) {
      throw new Error(`Uang tunai kurang! Butuh ${formatRupiahFull(fine)} untuk tebusan.`);
    }
    actor.cash -= fine;
    state.potDanaPatungan += fine;
    actor.detention = null;
    state.phase = 'ROLL';
    state.eventLog = appendLog(
      state.eventLog,
      `${actor.displayName} membayar tebusan ${formatRupiahFull(fine)} ke Dana Patungan dan bebas!`,
    );
    return state;
  }

  // Kartu Sakti can ONLY be expended for a Lapas scene
  if (det.type !== 'lapas') {
    throw new Error('Kartu Sakti hanya dapat diaktifkan di dalam Lapas (#11).');
  }

  if (choice === 'use_cucu_presiden') {
    if (actor.kartuSakti?.type !== 'cucu_presiden') {
      throw new Error('Kamu tidak memegang Kartu Sakti Cucu Presiden.');
    }
    returnSaktiCardToDeck(state, actor.kartuSakti);
    actor.kartuSakti = null;
    actor.detention = null;
    state.phase = 'ROLL';
    state.eventLog = appendLog(
      state.eventLog,
      `${actor.displayName} menggunakan Kartu Sakti Cucu Presiden untuk langsung keluar dari Lapas!`,
    );
    return state;
  }

  if (choice === 'use_tahanan_rumah') {
    if (actor.kartuSakti?.type !== 'tahanan_rumah') {
      throw new Error('Kamu tidak memegang Kartu Sakti Tahanan Rumah.');
    }
    const paroleYears = Math.max(1, det.yearsRemaining);
    returnSaktiCardToDeck(state, actor.kartuSakti);
    actor.kartuSakti = null;
    actor.detention = null;
    actor.tahananRumahYears = paroleYears;
    state.phase = 'ROLL';
    state.eventLog = appendLog(
      state.eventLog,
      `${actor.displayName} mengaktifkan Tahanan Rumah (${paroleYears} Tahun: -3 langkah, 50% sewa ke Dana Patungan, tanpa bonus CFD)!`,
    );
    return state;
  }

  return state;
}

export function chooseBosSaktiCard(
  prevState: BosKakiLimaState,
  actorUid: string,
  keep: 'existing' | 'drawn',
  rng: () => number = Math.random,
): BosKakiLimaState {
  if (prevState.phase !== 'SAKTI_CHOICE' || !prevState.pendingSaktiChoice) {
    throw new Error('Tidak ada pilihan Kartu Sakti saat ini.');
  }
  if (prevState.pendingSaktiChoice.actorUid !== actorUid) {
    throw new Error('Bukan giliranmu memilih Kartu Sakti.');
  }

  const state = cloneState(prevState);
  const actor = state.playersByUid[actorUid];
  const { existingCard, drawnCard } = state.pendingSaktiChoice!;
  const keptCard = keep === 'existing' ? existingCard : drawnCard;
  const soldCard = keep === 'existing' ? drawnCard : existingCard;

  actor.kartuSakti = keptCard;
  state.pendingSaktiChoice = null;

  const eligibleBuyers = state.turnOrder.filter((uid) => {
    const p = state.playersByUid[uid];
    return uid !== actorUid && Boolean(p && !p.isBankrupt && p.kartuSakti === null);
  });

  if (eligibleBuyers.length === 0) {
    returnSaktiCardToDeck(state, soldCard);
    state.eventLog = appendLog(
      state.eventLog,
      `${actor.displayName} menyimpan ${keptCard.title}. Tidak ada pemain lain yang bisa membeli ${soldCard.title} (semua sudah punya 1 Kartu Sakti).`,
    );
    continuePostResolutionFlow(state, actorUid, rng);
    return state;
  }

  const taxRate = getCurrentSaktiTaxPercent(state);
  state.phase = 'SAKTI_AUCTION';
  state.activeSaktiAuction = {
    sellerUid: actorUid,
    sellerName: actor.displayName,
    card: soldCard,
    taxRatePercent: taxRate,
    highestBid: 0,
    highestBidderUid: null,
    highestBidderName: null,
    passedUids: [],
    eligibleBuyerUids: eligibleBuyers,
  };
  state.eventLog = appendLog(
    state.eventLog,
    `${actor.displayName} mempertahankan ${keptCard.title} dan melempar ${soldCard.title} ke Bid War (Pajak Dana Patungan: ${taxRate}%)!`,
  );
  return state;
}

export function submitBosSaktiAuctionBid(
  prevState: BosKakiLimaState,
  bidderUid: string,
  action: 'bid' | 'pass',
  amount?: number,
  rng: () => number = Math.random,
): BosKakiLimaState {
  if (prevState.phase !== 'SAKTI_AUCTION' || !prevState.activeSaktiAuction) {
    throw new Error('Tidak ada Bid War Kartu Sakti saat ini.');
  }
  const state = cloneState(prevState);
  const auc = state.activeSaktiAuction!;
  const bidder = state.playersByUid[bidderUid];

  if (!bidder || bidder.isBankrupt || !auc.eligibleBuyerUids.includes(bidderUid)) {
    throw new Error('Kamu tidak memenuhi syarat untuk menawar Kartu Sakti ini.');
  }
  if (auc.passedUids.includes(bidderUid)) {
    throw new Error('Kamu sudah lewat dalam Bid War ini.');
  }

  if (action === 'bid') {
    const minBid = auc.highestBid > 0 ? auc.highestBid + 100_000 : 200_000;
    const bidVal = Math.round(Number(amount ?? 0));
    if (bidVal < minBid) {
      throw new Error(`Tawaran minimal ${formatRupiahFull(minBid)}.`);
    }
    if (bidVal > bidder.cash) {
      throw new Error('Uang tunai tidak cukup untuk tawaran ini.');
    }
    auc.highestBid = bidVal;
    auc.highestBidderUid = bidderUid;
    auc.highestBidderName = bidder.displayName;
    state.eventLog = appendLog(
      state.eventLog,
      `${bidder.displayName} menawar Kartu Sakti ${auc.card.title} seharga ${formatRupiahFull(
        bidVal,
      )}.`,
    );
  } else {
    if (auc.highestBidderUid === bidderUid) {
      throw new Error('Penawar tertinggi tidak bisa mundur.');
    }
    auc.passedUids.push(bidderUid);
  }

  const remaining = auc.eligibleBuyerUids.filter(
    (u) => !auc.passedUids.includes(u) && Boolean(state.playersByUid[u] && !state.playersByUid[u].isBankrupt),
  );
  const settled =
    (auc.highestBidderUid !== null && remaining.length <= 1) ||
    (auc.highestBidderUid === null && remaining.length === 0);

  if (settled) {
    if (auc.highestBidderUid) {
      const winner = state.playersByUid[auc.highestBidderUid];
      const seller = state.playersByUid[auc.sellerUid];
      const taxAmount = Math.round((auc.highestBid * auc.taxRatePercent) / 100);
      const sellerNet = auc.highestBid - taxAmount;

      winner.cash -= auc.highestBid;
      winner.kartuSakti = auc.card;
      state.potDanaPatungan += taxAmount;
      if (seller) {
        creditCash(seller, sellerNet);
      }
      state.saktiAuctionCount += 1;
      state.eventLog = appendLog(
        state.eventLog,
        `${winner.displayName} membeli ${auc.card.title} seharga ${formatRupiahFull(
          auc.highestBid,
        )}! Pajak ${auc.taxRatePercent}% (${formatRupiahFull(
          taxAmount,
        )}) masuk Dana Patungan, ${seller?.displayName ?? 'Penjual'} terima ${formatRupiahFull(
          sellerNet,
        )}.`,
      );
    } else {
      returnSaktiCardToDeck(state, auc.card);
      state.eventLog = appendLog(
        state.eventLog,
        `Bid War ${auc.card.title} berakhir tanpa pembeli; kartu kembali ke dek.`,
      );
    }
    state.activeSaktiAuction = null;
    continuePostResolutionFlow(state, state.currentTurnUid, rng);
  }

  return state;
}

export function manageBosPropertyOrDebt(
  prevState: BosKakiLimaState,
  actorUid: string,
  op: 'upgrade' | 'downgrade' | 'mortgage' | 'unmortgage' | 'settle_debt' | 'declare_bankrupt',
  tileIndex?: number,
  rng: () => number = Math.random,
): BosKakiLimaState {
  const state = cloneState(prevState);
  const actor = state.playersByUid[actorUid];
  if (!actor || actor.isBankrupt) {
    throw new Error('Pemain tidak aktif.');
  }

  if (op === 'settle_debt') {
    if (state.phase !== 'BANKRUPTCY_RECOVERY' || !state.pendingDebt) {
      throw new Error('Tidak ada tagihan tertunda.');
    }
    const debt = state.pendingDebt;
    if (debt.debtorUid !== actorUid) {
      throw new Error('Bukan tagihan milikmu.');
    }
    if (actor.cash < debt.amount) {
      throw new Error('Uang tunai masih belum cukup untuk melunasi tagihan.');
    }
    state.pendingDebt = null;
    chargeCashOrEnterDebt(
      state,
      debt.debtorUid,
      debt.amount,
      debt.reason,
      debt.creditorUid,
      debt.goesToPatungan,
      debt.postAction,
    );
    state.eventLog = appendLog(
      state.eventLog,
      `${actor.displayName} melunasi tagihan ${formatRupiahFull(debt.amount)}.`,
    );
    if (debt.postAction === 'next_plot') {
      state.pendingNextPlotAfterResolve = true;
    } else if (debt.postAction === 'rethrow') {
      state.pendingRethrow = true;
    }
    continuePostResolutionFlow(state, state.currentTurnUid, rng);
    return state;
  }

  if (op === 'declare_bankrupt') {
    if (state.phase !== 'BANKRUPTCY_RECOVERY' || !state.pendingDebt) {
      throw new Error('Tidak dalam kondisi tagihan bangkrut.');
    }
    const debt = state.pendingDebt;
    if (debt.debtorUid !== actorUid) {
      throw new Error('Bukan tagihan milikmu.');
    }
    const residualCash = Math.max(0, actor.cash);
    actor.cash = 0;
    actor.isBankrupt = true;
    actor.detention = null;
    actor.tahananRumahYears = 0;
    if (actor.kartuSakti) {
      returnSaktiCardToDeck(state, actor.kartuSakti);
      actor.kartuSakti = null;
    }

    if (residualCash > 0) {
      if (debt.goesToPatungan) {
        state.potDanaPatungan += residualCash;
      } else if (debt.creditorUid && state.playersByUid[debt.creditorUid]) {
        creditCash(state.playersByUid[debt.creditorUid], residualCash);
      }
    }

    for (const [k, own] of Object.entries(state.ownersByTile)) {
      if (own.ownerUid !== actorUid) continue;
      if (debt.creditorUid && state.playersByUid[debt.creditorUid] && !state.playersByUid[debt.creditorUid].isBankrupt) {
        state.ownersByTile[k] = {
          ownerUid: debt.creditorUid,
          level: 0,
          mortgaged: own.mortgaged,
        };
      } else {
        delete state.ownersByTile[k];
      }
    }

    state.pendingDebt = null;
    if (
      state.pendingTrade &&
      (state.pendingTrade.proposerUid === actorUid || state.pendingTrade.targetUid === actorUid)
    ) {
      state.pendingTrade = null;
    }
    state.eventLog = appendLog(
      state.eventLog,
      `${actor.displayName} dinyatakan BANGKRUT karena gagal membayar ${debt.reason}!`,
    );
    if (!checkAndApplyWinner(state)) {
      advanceToNextPlayer(state);
    }
    return state;
  }

  if (tileIndex === undefined) {
    throw new Error('Pilih petak properti terlebih dahulu.');
  }
  const tile = BOS_BOARD_TILES[tileIndex];
  const own = state.ownersByTile[String(tileIndex)];
  if (!tile || !own || own.ownerUid !== actorUid) {
    throw new Error('Kamu tidak memiliki petak ini.');
  }

  if (op === 'upgrade') {
    if (state.currentTurnUid !== actorUid || state.phase === 'GAME_OVER') {
      throw new Error('Upgrade hanya bisa dilakukan pada giliranmu.');
    }
    if (tile.kind !== 'stall' || !tile.district || !tile.upgradeCost) {
      throw new Error('Petak ini tidak bisa di-upgrade.');
    }
    if (!ownsFullDistrict(state.ownersByTile, actorUid, tile.district)) {
      throw new Error(
        `Harus memiliki seluruh lapak di kawasan ${tile.districtLabel} terlebih dahulu sebelum upgrade!`,
      );
    }
    if (own.level >= 4) {
      throw new Error('Lapak sudah mencapai level tertinggi (Pusat Kuliner).');
    }
    if (actor.cash < tile.upgradeCost) {
      throw new Error('Uang tunai tidak cukup untuk upgrade lapak.');
    }
    actor.cash -= tile.upgradeCost;
    own.level += 1;
    state.eventLog = appendLog(
      state.eventLog,
      `${actor.displayName} meng-upgrade ${tile.name} menjadi ${BOS_UPGRADE_LABELS[own.level]}!`,
    );
    return state;
  }

  if (op === 'downgrade') {
    if (own.level <= 0 || !tile.upgradeCost) {
      throw new Error('Tidak ada bangunan untuk dijual.');
    }
    own.level -= 1;
    const refund = Math.floor(tile.upgradeCost / 2);
    actor.cash += refund;
    state.eventLog = appendLog(
      state.eventLog,
      `${actor.displayName} menjual 1 level bangunan di ${tile.name} (+${formatRupiahFull(
        refund,
      )}).`,
    );
    return state;
  }

  if (op === 'mortgage') {
    if (own.mortgaged) {
      throw new Error('Petak ini sudah digadaikan.');
    }
    if (own.level > 0) {
      throw new Error('Jual dulu semua upgrade di lapak ini sebelum menggadai.');
    }
    const mortgageVal = Math.floor((tile.price ?? 0) / 2);
    own.mortgaged = true;
    actor.cash += mortgageVal;
    state.eventLog = appendLog(
      state.eventLog,
      `${actor.displayName} menggadai ${tile.name} (+${formatRupiahFull(mortgageVal)}).`,
    );
    return state;
  }

  if (op === 'unmortgage') {
    if (!own.mortgaged) {
      throw new Error('Petak ini tidak sedang digadaikan.');
    }
    const redeemCost = Math.round(((tile.price ?? 0) / 2) * 1.1);
    if (actor.cash < redeemCost) {
      throw new Error(`Butuh ${formatRupiahFull(redeemCost)} untuk menebus gadai.`);
    }
    actor.cash -= redeemCost;
    own.mortgaged = false;
    state.eventLog = appendLog(
      state.eventLog,
      `${actor.displayName} menebus gadai ${tile.name} (${formatRupiahFull(redeemCost)}).`,
    );
    return state;
  }

  return state;
}

const TRADE_BLOCKED_PHASES = new Set<BosKakiLimaState['phase']>([
  'GAME_OVER',
  'BANKRUPTCY_RECOVERY',
  'PROPERTY_AUCTION',
  'SAKTI_AUCTION',
]);

function sanitizeTradeTileList(raw: number[]): number[] {
  const seen = new Set<number>();
  const out: number[] = [];
  for (const val of raw) {
    const idx = Math.trunc(Number(val));
    if (!Number.isInteger(idx) || idx < 0 || idx >= BOS_BOARD_TILES.length) {
      throw new Error('Indeks lapak tidak valid.');
    }
    if (!seen.has(idx)) {
      seen.add(idx);
      out.push(idx);
    }
  }
  return out;
}

export function proposeBosTrade(
  prevState: BosKakiLimaState,
  actorUid: string,
  targetUid: string,
  offeredCash: number,
  offeredTileIndices: number[],
  requestedCash: number,
  requestedTileIndices: number[],
  nowMs: number = Date.now(),
): BosKakiLimaState {
  if (TRADE_BLOCKED_PHASES.has(prevState.phase)) {
    throw new Error('Transaksi dagang tidak dapat diajukan pada fase ini.');
  }
  if (prevState.pendingTrade) {
    throw new Error('Masih ada tawaran dagang yang menunggu persetujuan.');
  }
  if (!actorUid || !targetUid || actorUid === targetUid) {
    throw new Error('Pilih pemain rekan dagang lain yang valid.');
  }
  if (
    !Number.isFinite(offeredCash) ||
    !Number.isFinite(requestedCash) ||
    offeredCash < 0 ||
    requestedCash < 0
  ) {
    throw new Error('Nominal kas dagang tidak boleh negatif.');
  }

  const cleanOfferedCash = Math.round(offeredCash);
  const cleanRequestedCash = Math.round(requestedCash);
  const cleanOfferedTiles = sanitizeTradeTileList(offeredTileIndices);
  const cleanRequestedTiles = sanitizeTradeTileList(requestedTileIndices);

  if (
    cleanOfferedCash === 0 &&
    cleanRequestedCash === 0 &&
    cleanOfferedTiles.length === 0 &&
    cleanRequestedTiles.length === 0
  ) {
    throw new Error('Tawaran dagang tidak boleh kosong.');
  }

  const state = cloneState(prevState);
  const actor = state.playersByUid[actorUid];
  const target = state.playersByUid[targetUid];
  if (!actor || actor.isBankrupt || !target || target.isBankrupt) {
    throw new Error('Pemain tidak aktif.');
  }
  if (actor.cash < cleanOfferedCash) {
    throw new Error('Uang tunai kamu tidak cukup.');
  }
  if (target.cash < cleanRequestedCash) {
    throw new Error('Uang tunai rekan dagang tidak cukup.');
  }
  for (const idx of cleanOfferedTiles) {
    const own = state.ownersByTile[String(idx)];
    if (!own || own.ownerUid !== actorUid || own.mortgaged) {
      throw new Error('Lapak yang ditawarkan tidak valid atau sedang digadai.');
    }
  }
  for (const idx of cleanRequestedTiles) {
    const own = state.ownersByTile[String(idx)];
    if (!own || own.ownerUid !== targetUid || own.mortgaged) {
      throw new Error('Lapak yang diminta tidak valid atau sedang digadai.');
    }
  }

  state.pendingTrade = {
    tradeId: `trade_${nowMs}_${Math.floor(Math.random() * 10000)}`,
    proposerUid: actorUid,
    proposerName: actor.displayName,
    targetUid,
    targetName: target.displayName,
    offeredCash: cleanOfferedCash,
    offeredTileIndices: cleanOfferedTiles,
    requestedCash: cleanRequestedCash,
    requestedTileIndices: cleanRequestedTiles,
    createdAtMs: nowMs,
  };
  state.eventLog = appendLog(
    state.eventLog,
    `${actor.displayName} mengirim tawaran dagang ke ${target.displayName}.`,
  );
  return state;
}

export function respondBosTrade(
  prevState: BosKakiLimaState,
  responderUid: string,
  decision: 'accept' | 'reject' | 'cancel',
): BosKakiLimaState {
  const offer = prevState.pendingTrade;
  if (!offer) {
    throw new Error('Tidak ada tawaran dagang yang aktif.');
  }

  const state = cloneState(prevState);
  const currentOffer = state.pendingTrade!;

  if (decision === 'cancel') {
    if (currentOffer.proposerUid !== responderUid) {
      throw new Error('Hanya pengirim tawaran yang bisa membatalkan.');
    }
    state.pendingTrade = null;
    state.eventLog = appendLog(
      state.eventLog,
      `${currentOffer.proposerName} membatalkan tawaran dagang ke ${currentOffer.targetName}.`,
    );
    return state;
  }

  if (currentOffer.targetUid !== responderUid) {
    throw new Error('Hanya penerima tawaran yang dapat merespons dagang ini.');
  }

  if (decision === 'reject') {
    state.pendingTrade = null;
    state.eventLog = appendLog(
      state.eventLog,
      `${currentOffer.targetName} menolak tawaran dagang dari ${currentOffer.proposerName}.`,
    );
    return state;
  }

  if (TRADE_BLOCKED_PHASES.has(state.phase)) {
    throw new Error('Tawaran dagang tidak dapat diselesaikan pada fase ini.');
  }

  const actor = state.playersByUid[currentOffer.proposerUid];
  const target = state.playersByUid[currentOffer.targetUid];
  if (!actor || actor.isBankrupt || !target || target.isBankrupt) {
    state.pendingTrade = null;
    throw new Error('Salah satu peserta dagang sudah tidak aktif.');
  }
  if (
    currentOffer.offeredCash < 0 ||
    currentOffer.requestedCash < 0 ||
    actor.cash < currentOffer.offeredCash ||
    target.cash < currentOffer.requestedCash
  ) {
    throw new Error('Saldo kas salah satu pemain tidak lagi mencukupi untuk transaksi ini.');
  }

  for (const idx of currentOffer.offeredTileIndices) {
    const own = state.ownersByTile[String(idx)];
    if (!own || own.ownerUid !== currentOffer.proposerUid || own.mortgaged) {
      throw new Error('Salah satu lapak yang ditawarkan sudah berpindah atau digadai.');
    }
  }
  for (const idx of currentOffer.requestedTileIndices) {
    const own = state.ownersByTile[String(idx)];
    if (!own || own.ownerUid !== currentOffer.targetUid || own.mortgaged) {
      throw new Error('Salah satu lapak yang diminta sudah berpindah atau digadai.');
    }
  }

  actor.cash -= currentOffer.offeredCash;
  target.cash += currentOffer.offeredCash;

  target.cash -= currentOffer.requestedCash;
  actor.cash += currentOffer.requestedCash;

  for (const idx of currentOffer.offeredTileIndices) {
    const own = state.ownersByTile[String(idx)];
    if (own) {
      state.ownersByTile[String(idx)] = {
        ownerUid: currentOffer.targetUid,
        level: own.level,
        mortgaged: own.mortgaged,
      };
    }
  }

  for (const idx of currentOffer.requestedTileIndices) {
    const own = state.ownersByTile[String(idx)];
    if (own) {
      state.ownersByTile[String(idx)] = {
        ownerUid: currentOffer.proposerUid,
        level: own.level,
        mortgaged: own.mortgaged,
      };
    }
  }

  state.pendingTrade = null;
  state.eventLog = appendLog(
    state.eventLog,
    `${actor.displayName} dan ${target.displayName} menyepakati transaksi dagang bursa!`,
  );
  checkAndApplyWinner(state);
  return state;
}

export function buildBosRoomScoreDeltas(state: BosKakiLimaState): Record<string, number> {
  const solvent = state.turnOrder
    .filter((uid) => !state.playersByUid[uid]?.isBankrupt)
    .sort((a, b) => computePlayerNetWorth(state, b) - computePlayerNetWorth(state, a));
  const deltas: Record<string, number> = {};
  const winSet = new Set(state.winnerUids);
  for (const uid of state.turnOrder) {
    if (winSet.has(uid)) {
      deltas[uid] = 4;
    } else if (solvent[1] === uid) {
      deltas[uid] = 2;
    } else {
      deltas[uid] = 1;
    }
  }
  return deltas;
}

export function reconcileBosDeparture(
  prevState: BosKakiLimaState,
  remainingPlayerUids: readonly string[],
  rng: () => number = Math.random,
): { nextState: BosKakiLimaState; summary: string | null } {
  if (prevState.phase === 'GAME_OVER') {
    return { nextState: prevState, summary: null };
  }

  const state = cloneState(prevState);
  const presentSet = new Set(remainingPlayerUids);
  const departedUids: string[] = [];
  const departedNames: string[] = [];
  let currTurnDeparted = false;
  let debtorDeparted = false;

  for (const uid of state.turnOrder) {
    if (presentSet.has(uid)) continue;
    const p = state.playersByUid[uid];
    if (!p || p.isBankrupt) continue;

    departedUids.push(uid);
    departedNames.push(p.displayName);
    p.isBankrupt = true;
    p.cash = 0;
    p.detention = null;
    p.tahananRumahYears = 0;
    if (p.kartuSakti) {
      returnSaktiCardToDeck(state, p.kartuSakti);
      p.kartuSakti = null;
    }

    let creditorTransferUid: string | null = null;
    if (state.phase === 'BANKRUPTCY_RECOVERY' && state.pendingDebt?.debtorUid === uid) {
      debtorDeparted = true;
      const candCreditor = state.pendingDebt.creditorUid;
      if (
        candCreditor &&
        presentSet.has(candCreditor) &&
        state.playersByUid[candCreditor] &&
        !state.playersByUid[candCreditor].isBankrupt
      ) {
        creditorTransferUid = candCreditor;
      }
      state.pendingDebt = null;
    }

    for (const [k, own] of Object.entries(state.ownersByTile)) {
      if (own.ownerUid !== uid) continue;
      if (creditorTransferUid) {
        state.ownersByTile[k] = {
          ownerUid: creditorTransferUid,
          level: 0,
          mortgaged: own.mortgaged,
        };
      } else {
        delete state.ownersByTile[k];
      }
    }

    if (state.currentTurnUid === uid) {
      currTurnDeparted = true;
    }
  }

  if (departedNames.length === 0) {
    return { nextState: prevState, summary: null };
  }

  if (state.phase === 'BANKRUPTCY_RECOVERY' && state.pendingDebt?.creditorUid) {
    if (departedUids.includes(state.pendingDebt.creditorUid)) {
      state.pendingDebt.creditorUid = null;
      state.pendingDebt.goesToPatungan = true;
    }
  }

  if (state.pendingTrade) {
    if (
      departedUids.includes(state.pendingTrade.proposerUid) ||
      departedUids.includes(state.pendingTrade.targetUid)
    ) {
      state.pendingTrade = null;
    }
  }

  if (state.phase === 'SAKTI_CHOICE' && state.pendingSaktiChoice) {
    if (departedUids.includes(state.pendingSaktiChoice.actorUid)) {
      if (state.pendingSaktiChoice.drawnCard) {
        returnSaktiCardToDeck(state, state.pendingSaktiChoice.drawnCard);
      }
      state.pendingSaktiChoice = null;
    }
  }

  const namesList = departedNames.join(', ');
  state.eventLog = appendLog(
    state.eventLog,
    `${namesList} keluar dari ruang dan dinyatakan mundur (aset dikembalikan ke pasar).`,
  );

  let gameOver = checkAndApplyWinner(state);

  if (!gameOver && state.phase === 'PROPERTY_AUCTION' && state.activeAuction) {
    const auc = state.activeAuction;
    auc.eligibleUids = auc.eligibleUids.filter(
      (u) => state.playersByUid[u] && !state.playersByUid[u].isBankrupt,
    );
    auc.passedUids = auc.passedUids.filter((u) => auc.eligibleUids.includes(u));
    if (
      auc.highestBidderUid &&
      (!state.playersByUid[auc.highestBidderUid] || state.playersByUid[auc.highestBidderUid].isBankrupt)
    ) {
      auc.highestBidderUid = null;
      auc.highestBidderName = null;
      auc.highestBid = 0;
      auc.minNextBid = 100_000;
    }
    const remaining = auc.eligibleUids.filter((u) => !auc.passedUids.includes(u));
    const settled =
      auc.eligibleUids.length === 0 ||
      (auc.highestBidderUid !== null && remaining.length <= 1) ||
      (auc.highestBidderUid === null && remaining.length === 0);
    if (settled) {
      if (auc.highestBidderUid) {
        const winUid = auc.highestBidderUid;
        const winPlayer = state.playersByUid[winUid];
        winPlayer.cash -= auc.highestBid;
        state.ownersByTile[String(auc.tileIndex)] = {
          ownerUid: winUid,
          level: 0,
          mortgaged: false,
        };
        state.eventLog = appendLog(
          state.eventLog,
          `${winPlayer.displayName} memenangkan lelang ${auc.tileName} (${formatRupiahFull(auc.highestBid)})!`,
        );
      } else {
        state.eventLog = appendLog(
          state.eventLog,
          `Lelang ${auc.tileName} ditutup tanpa pemenang.`,
        );
      }
      state.activeAuction = null;
      if (!currTurnDeparted) {
        continuePostResolutionFlow(state, state.currentTurnUid, rng);
      }
    }
    gameOver = (state.phase as string) === 'GAME_OVER';
  }

  if (!gameOver && state.phase === 'SAKTI_AUCTION' && state.activeSaktiAuction) {
    const auc = state.activeSaktiAuction;
    auc.eligibleBuyerUids = auc.eligibleBuyerUids.filter(
      (u) => state.playersByUid[u] && !state.playersByUid[u].isBankrupt,
    );
    auc.passedUids = auc.passedUids.filter((u) => auc.eligibleBuyerUids.includes(u));
    if (
      auc.highestBidderUid &&
      (!state.playersByUid[auc.highestBidderUid] || state.playersByUid[auc.highestBidderUid].isBankrupt)
    ) {
      auc.highestBidderUid = null;
      auc.highestBidderName = null;
      auc.highestBid = 0;
    }
    const remaining = auc.eligibleBuyerUids.filter((u) => !auc.passedUids.includes(u));
    const settled =
      auc.eligibleBuyerUids.length === 0 ||
      (auc.highestBidderUid !== null && remaining.length <= 1) ||
      (auc.highestBidderUid === null && remaining.length === 0);
    if (settled) {
      if (auc.highestBidderUid) {
        const winUid = auc.highestBidderUid;
        const winPlayer = state.playersByUid[winUid];
        const winBid = auc.highestBid;
        const taxAmount = Math.round((winBid * auc.taxRatePercent) / 100);
        const sellerNet = winBid - taxAmount;
        winPlayer.cash -= winBid;
        winPlayer.kartuSakti = auc.card;
        state.potDanaPatungan += taxAmount;
        const seller = state.playersByUid[auc.sellerUid];
        let sellerName = 'Penjual';
        if (seller && !seller.isBankrupt) {
          creditCash(seller, sellerNet);
          sellerName = seller.displayName;
        }
        state.saktiAuctionCount += 1;
        state.eventLog = appendLog(
          state.eventLog,
          `${winPlayer.displayName} membeli ${auc.card.title} seharga ${formatRupiahFull(winBid)}! Pajak ${auc.taxRatePercent}% (${formatRupiahFull(taxAmount)}) masuk Dana Patungan, ${sellerName} terima ${formatRupiahFull(sellerNet)}.`,
        );
      } else {
        returnSaktiCardToDeck(state, auc.card);
        state.eventLog = appendLog(
          state.eventLog,
          `Bid War ${auc.card.title} berakhir tanpa pembeli; kartu kembali ke dek.`,
        );
      }
      state.activeSaktiAuction = null;
      if (!currTurnDeparted) {
        continuePostResolutionFlow(state, state.currentTurnUid, rng);
      }
    }
    gameOver = (state.phase as string) === 'GAME_OVER';
  }

  if (!gameOver && (currTurnDeparted || debtorDeparted)) {
    advanceToNextPlayer(state);
  }

  return {
    nextState: state,
    summary: `${namesList} meninggalkan papan Bos Kaki Lima.`,
  };
}

