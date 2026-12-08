import {
  BOS_DEFAULT_SETTINGS,
  buildBosRoomScoreDeltas,
  chooseBosSaktiCard,
  createBosKakiLimaMatch,
  decideBosTile,
  manageBosPropertyOrDebt,
  proposeBosTrade,
  reconcileBosDeparture,
  resolveBosDetention,
  respondBosTrade,
  rollBosKakiLimaTurn,
  sanitizeBosKakiLimaSettings,
  submitBosPropertyAuctionBid,
  submitBosSaktiAuctionBid,
} from '../games/bos-kaki-lima/engine';
import {
  castCumaBercandaUpvote,
  createCumaBercandaRound,
  finalizeCumaBercandaReveal,
  mulliganCumaBercandaSystemCards,
  submitCumaBercandaAnswer,
  transitionCumaBercandaToVoting,
} from '../games/cuma-bercanda/engine';
import {
  defaultCumaBercandaSettings,
  mergeBercandaWordPool,
  sanitizeCumaBercandaSettings,
  sanitizeCustomBercandaCard,
  sanitizeCustomBercandaPrompt,
} from '../games/cuma-bercanda/packs';
import {
  calculateFaktaHariIniScoreDeltas,
  dealFaktaHariIniRound,
  mergeFactPool,
  sanitizeCustomFact,
  selectFaktaPhaseController,
} from '../games/fakta-hari-ini/engine';
import {
  calculateKataKataScoreDeltas,
  dealKataKataRound,
  evaluateKataKataAfterElimination,
  evaluateKataKataLastChanceGuess,
  evaluateKataKataVoteProgress,
  mergeWordPairPool,
  sanitizeCustomWordPair,
} from '../games/kata-kata/engine';
import {
  buildDeadPlayerEntry,
  calculateMalamSilumanScoreDeltas,
  dealMalamSilumanRound,
  DEFAULT_MALAM_SILUMAN_SETTINGS,
  evaluateMalamSilumanVictory,
  resolveMalamSilumanNight,
  sanitizeMalamSilumanSettings,
  tallyMalamSilumanDayVotes,
} from '../games/malam-siluman/engine';
import { MALAM_SILUMAN_ROLES } from '../games/malam-siluman/roles-id';
import { getMejaRankLabel } from '../games/meja-pembohong/decks';
import {
  computeMejaScoreLeaders,
  dealMejaPembohongRound,
  defaultMejaPembohongSettings,
  playMejaCards,
  resolveMejaChallenge,
  sanitizeMejaPembohongSettings,
  startNextMejaSubRound,
} from '../games/meja-pembohong/engine';
import {
  calculatePelukisScoreDeltas,
  dealPelukisGadunganRound,
  evaluatePelukisWordGuess,
  mergeDrawingPromptPool,
  normalizeAndSimplifyPoints,
  sanitizeCustomDrawingPrompt,
  tallyPelukisVotes,
} from '../games/pelukis-gadungan/engine';
import {
  dealSatuFrekuensiRound,
  mergeSpectrumPool,
  sanitizeCustomSpectrum,
  scoreSatuFrekuensiRound,
} from '../games/satu-frekuensi/engine';
import {
  buildSessionRecap,
  evaluateSuitClash,
  filterActivePlayers,
  finalizeCompletedGameRecord,
  getDefaultPacksForGame,
} from '../games/session/engine';
import {
  calculateRoundScoreDeltas,
  dealSpyfallRound,
  evaluateSpyGuess,
  evaluateVoteProgress,
  mergeLocationPool,
  sanitizeCustomLocation,
} from '../games/spyfall/engine';
import type {
  BercandaAnswerCard,
  BosKakiLimaState,
  CompletedGameRecord,
  CumaBercandaVoteKind,
  EliminationEntry,
  GameType,
  MalamSilumanDeadPlayer,
  PlayerSecretDoc,
  PresenceEntry,
  RoomActionName,
  RoomDoc,
  RoomPlayerDoc,
  ServerRoundStateDoc,
  SpyMode,
  SuitPick,
  UlarItemId,
  UlarTanggaState,
  VoteState,
  WerewolfRoleId,
} from '../games/types';
import {
  advanceUlarTurn,
  applyUlarBagItem,
  applyUlarSkill,
  calculateUlarTanggaScoreDeltas,
  createInitialUlarTanggaRound,
  resolveUlarEncounter,
  rollDiceAndMove,
} from '../games/ular-tangga/engine';
import {
  buildSerikatRoomScoreDeltas,
  buildSerikatStructure,
  buySerikatCard,
  createSerikatDagangMatch,
  DEFAULT_SERIKAT_SETTINGS,
  discardSerikatResources,
  endSerikatTurn,
  moveSerikatPirate,
  placeSerikatInitial,
  playSerikatCard,
  proposeSerikatTrade,
  reconcileSerikatDeparture,
  respondSerikatTrade,
  rollSerikatDice,
  sanitizeSerikatDagangSettings,
  tradeSerikatBank,
} from '../games/serikat-dagang/engine';
import {
  getDefaultUlarTanggaSettings,
  getUlarScenarioPack,
  sanitizeUlarTanggaSettings,
} from '../games/ular-tangga/packs';
import type {
  SerikatDagangState,
  SerikatResourceId,
} from '../games/types';

export class BridgeError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = 'BridgeError';
    this.status = status;
  }
}

export interface RoomBridgeInput {
  room: RoomDoc;
  players: RoomPlayerDoc[];
  senderUid: string;
  senderDisplayName?: string;
  action?: RoomActionName | string;
  payload?: Record<string, unknown>;
  serverState?: ServerRoundStateDoc | null;
  actorSecret?: PlayerSecretDoc | null;
  playerSecretsByUid?: Record<string, PlayerSecretDoc>;
  submissionsByUid?: Record<string, unknown>;
  presence?: Record<string, PresenceEntry>;
  nowMs: number;
  randomHex?: string;
}

export interface RoomBridgeOutput {
  ok: true;
  room: RoomDoc;
  deletedRoom?: boolean;
  saveServerState?: ServerRoundStateDoc | null;
  replaceRoundSecrets?: {
    roundId: string;
    secretsByUid: Record<string, PlayerSecretDoc>;
  } | null;
  upsertSecrets?: Record<string, PlayerSecretDoc> | null;
  upsertSubmissions?: Array<{
    kind: string;
    scopeKey: string;
    uid: string;
    value: unknown;
  }> | null;
  scoreDeltas?: Record<string, number> | null;
  resetAllScores?: boolean;
  insertNumpangPlayer?: RoomPlayerDoc | null;
  deletePlayerUids?: string[] | null;
  deleteNumpangControlledByUid?: string | null;
  deletePresenceUid?: string | null;
  updatePlayers?: Array<{
    uid: string;
    isHost?: boolean;
    isReady?: boolean;
    isBrb?: boolean;
  }> | null;
  recordedMatch?: CompletedGameRecord | null;
  systemMessages: string[];
  result: Record<string, unknown>;
}

const ALLOWED_GAME_TYPES: readonly GameType[] = [
  'spyfall',
  'kata_kata',
  'satu_frekuensi',
  'fakta_hari_ini',
  'pelukis_gadungan',
  'malam_siluman',
  'ular_tangga',
  'cuma_bercanda',
  'meja_pembohong',
  'bos_kaki_lima',
  'serikat_dagang',
];

const AVATAR_PALETTE = [
  '#F59E0B',
  '#10B981',
  '#3B82F6',
  '#EC4899',
  '#8B5CF6',
  '#06B6D4',
  '#F43F5E',
  '#84CC16',
];

function avatarColorForUid(uid: string): string {
  let acc = 0;
  for (let i = 0; i < uid.length; i += 1) {
    acc = (acc * 31 + uid.charCodeAt(i)) >>> 0;
  }
  return AVATAR_PALETTE[acc % AVATAR_PALETTE.length] ?? '#F59E0B';
}

function isAllowedGameType(val: string): val is GameType {
  return (ALLOWED_GAME_TYPES as readonly string[]).includes(val);
}

function cloneRoom(room: RoomDoc): RoomDoc {
  return JSON.parse(JSON.stringify(room)) as RoomDoc;
}

function shortHex(salt?: string): string {
  const clean = typeof salt === 'string' && salt.trim() !== '' ? salt.trim() : '';
  if (clean) return clean.slice(0, 8);
  return Math.floor(Math.random() * 0xffffffff)
    .toString(16)
    .padStart(8, '0');
}

function ownsSeat(
  deviceUid: string,
  targetUid: string,
  playersByUid: Map<string, RoomPlayerDoc>,
): boolean {
  if (deviceUid === targetUid) return true;
  const p = playersByUid.get(targetUid);
  return Boolean(p && p.isNumpang && p.controllerUid === deviceUid);
}

function resolveActor(
  senderUid: string,
  payload: Record<string, unknown>,
  playersByUid: Map<string, RoomPlayerDoc>,
): RoomPlayerDoc {
  const keys = [
    'actAsUid',
    'actorUid',
    'uid',
    'voterUid',
    'initiatorUid',
    'spyUid',
    'psychicUid',
    'guesserUid',
  ];
  let requestedUid = senderUid;
  for (const k of keys) {
    const val = payload[k];
    if (typeof val === 'string' && val.trim() !== '') {
      requestedUid = val.trim();
      break;
    }
  }
  if (!ownsSeat(senderUid, requestedUid, playersByUid)) {
    throw new BridgeError('Tidak memiliki izin untuk kursi pemain tersebut.', 403);
  }
  const actor = playersByUid.get(requestedUid);
  if (!actor) {
    throw new BridgeError('Pemain tidak ditemukan di ruang.', 404);
  }
  return actor;
}

function requireHost(senderUid: string, room: RoomDoc): void {
  if (room.hostUid !== senderUid) {
    throw new BridgeError('Hanya Host yang dapat melakukan aksi ini.', 403);
  }
}

function buildPlayersMap(players: RoomPlayerDoc[]): Map<string, RoomPlayerDoc> {
  const map = new Map<string, RoomPlayerDoc>();
  for (const p of players) {
    map.set(p.uid, p);
  }
  return map;
}

function ensureUlarTurnValid(
  room: RoomDoc,
  players: RoomPlayerDoc[],
): UlarTanggaState | null {
  const uts = room.ularTanggaState;
  if (room.status !== 'playing' || !uts || uts.phase === 'reveal') {
    return null;
  }
  const byUid = buildPlayersMap(players);
  const brbSet = new Set<string>();
  for (const p of players) {
    if (p.isBrb) brbSet.add(p.uid);
  }
  const currentInvalid =
    !byUid.has(uts.currentTurnUid) || brbSet.has(uts.currentTurnUid);
  if (!currentInvalid) return null;

  const remainingActive = uts.turnOrder.filter(
    (uid: string) => byUid.has(uid) && !brbSet.has(uid) && Boolean(uts.heroesByUid[uid]),
  ).length;
  if (remainingActive === 0) return null;

  const nextState = advanceUlarTurn(uts, brbSet);
  nextState.eventLog = [
    `Giliran diteruskan ke ${nextState.currentTurnName} karena pemain sebelumnya keluar/BRB.`,
    ...(nextState.eventLog ?? []),
  ].slice(0, 12);
  return nextState;
}

function ensureMejaTurnValid(
  room: RoomDoc,
  players: RoomPlayerDoc[],
  nowMs: number,
): string | null {
  if (room.status !== 'playing' || !room.mejaPembohongState) {
    return null;
  }
  const mp = room.mejaPembohongState;
  if (mp.phase === 'reveal') return null;

  const byUid = buildPlayersMap(players);
  const validLiving = mp.livingUids.filter((uid: string) => {
    const p = byUid.get(uid);
    return Boolean(p && !p.isBrb);
  });

  if (validLiving.length <= 1) {
    const champUid = validLiving[0] ?? mp.livingUids[0] ?? '';
    const champName = mp.participantNamesByUid[champUid] ?? 'Pemain';
    const reason = `Pemain lain keluar/BRB. ${champName} memenangkan Meja Pembohong!`;
    const tableLabel = getMejaRankLabel(mp.deckId, mp.tableRank);

    room.status = 'round_end';
    room.currentMatchRounds = (room.currentMatchRounds ?? 0) + 1;
    room.mejaPembohongState = {
      ...mp,
      phase: 'reveal',
      livingUids: validLiving,
      winnerUids: champUid ? [champUid] : [],
      winnerNames: champUid ? [champName] : [],
      eventLog: [reason, ...(mp.eventLog ?? [])].slice(0, 12),
    };
    room.lastRoundResult = {
      roundNumber: room.roundNumber || 1,
      winnerTeam: 'pembohong',
      reason,
      locationName: `Meja ${tableLabel}`,
      guessedLocation: null,
      spyUids: champUid ? [champUid] : [],
      spyNames: champUid ? [champName] : [],
      resolvedAtMs: nowMs,
      scoresApplied: true,
    };
    room.updatedAt = nowMs;
    return reason;
  }

  if (!validLiving.includes(mp.currentTurnUid)) {
    const nextUid = validLiving[0];
    const nextName = mp.participantNamesByUid[nextUid] ?? 'Pemain';
    const msg = `Giliran diteruskan ke ${nextName} karena pemain sebelumnya keluar/BRB.`;
    room.mejaPembohongState = {
      ...mp,
      livingUids: validLiving,
      currentTurnUid: nextUid,
      currentTurnName: nextName,
      eventLog: [msg, ...(mp.eventLog ?? [])].slice(0, 12),
    };
    room.updatedAt = nowMs;
  }

  return null;
}

function finalizeBosIfGameOver(
  room: RoomDoc,
  bosState: BosKakiLimaState,
  nowMs: number,
  pushSys: (msg: string) => void,
): Record<string, number> | null {
  if (
    bosState.phase !== 'GAME_OVER' ||
    room.lastRoundResult?.scoresApplied
  ) {
    return null;
  }
  const deltas = buildBosRoomScoreDeltas(bosState);
  const reason = bosState.winReason ?? 'Pertandingan Bos Kaki Lima selesai!';
  room.status = 'round_end';
  room.currentMatchRounds = (room.currentMatchRounds ?? 0) + 1;
  room.lastRoundResult = {
    roundNumber: room.roundNumber || 1,
    winnerTeam: 'bos_kaki_lima',
    reason,
    locationName: 'Papan Nusantara Bos Kaki Lima',
    guessedLocation: null,
    spyUids: bosState.winnerUids ?? [],
    spyNames: bosState.winnerNames ?? [],
    resolvedAtMs: nowMs,
    scoresApplied: true,
  };
  pushSys(reason);
  return deltas;
}

function shuffleSerikatItems<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function pickRandomSerikatIndex(len: number): number {
  if (len <= 1) return 0;
  return Math.floor(Math.random() * len);
}

function finalizeSerikatIfGameOver(
  room: RoomDoc,
  serikatState: SerikatDagangState,
  nowMs: number,
  pushSys: (msg: string) => void,
): Record<string, number> | null {
  if (
    serikatState.phase !== 'GAME_OVER' ||
    room.lastRoundResult?.scoresApplied
  ) {
    return null;
  }
  const deltas = buildSerikatRoomScoreDeltas(serikatState);
  const winNames = serikatState.winnerNames ?? [];
  const winLabel = winNames.length > 0 ? winNames.join(', ') : 'Pemenang Serikat Dagang';
  const reason = `${winLabel} memenangkan Serikat Dagang!`;
  room.status = 'round_end';
  room.currentMatchRounds = (room.currentMatchRounds ?? 0) + 1;
  room.lastRoundResult = {
    roundNumber: room.roundNumber || 1,
    winnerTeam: 'serikat_dagang',
    reason,
    locationName: 'Kepulauan Serikat Dagang',
    guessedLocation: null,
    spyUids: serikatState.winnerUids ?? [],
    spyNames: winNames,
    resolvedAtMs: nowMs,
    scoresApplied: true,
  };
  pushSys(reason);
  return deltas;
}

function resolveSpyfallVote(
  room: RoomDoc,
  players: RoomPlayerDoc[],
  serverState: ServerRoundStateDoc | null | undefined,
  activeVote: VoteState,
  nowMs: number,
  pushSys: (msg: string) => void,
): { result: Record<string, unknown>; scoreDeltas?: Record<string, number> } {
  if (!serverState) {
    return { result: { outcome: 'pending' } };
  }
  const active = filterActivePlayers(players);
  const eligible = active
    .map((p) => p.uid)
    .filter((u) => u !== activeVote.targetUid);
  const outcome = evaluateVoteProgress(activeVote.votes, eligible).outcome;

  if (outcome === 'pending') {
    room.status = 'voting';
    room.activeVote = activeVote;
    room.updatedAt = nowMs;
    return { result: { outcome: 'pending' } };
  }

  if (outcome === 'acquitted') {
    room.status = 'playing';
    room.activeVote = null;
    room.updatedAt = nowMs;
    pushSys(
      `Tuduhan terhadap ${activeVote.targetName} tidak mencapai mayoritas (50% + 1). Diskusi lanjut!`,
    );
    return { result: { outcome: 'acquitted' } };
  }

  const isSpy = serverState.spyUids.includes(activeVote.targetUid);
  const winnerTeam = isSpy ? 'warga' : 'mata_mata';
  const deltas = calculateRoundScoreDeltas({
    playerUids: active.map((p) => p.uid),
    spyUids: serverState.spyUids,
    winnerTeam,
    initiatorUid: activeVote.initiatorUid,
    victoryType: isSpy ? 'caught_no_guess' : 'false_accusation',
  });

  const reason = isSpy
    ? `${activeVote.targetName} terbukti Mata-Mata! Warga menang.`
    : `${activeVote.targetName} ternyata Warga! Tim Mata-Mata menang.`;
  room.status = 'round_end';
  room.currentMatchRounds = (room.currentMatchRounds ?? 0) + 1;
  room.activeVote = null;
  room.pendingSpyGuess = null;
  room.lastRoundResult = {
    roundNumber: room.roundNumber,
    winnerTeam,
    reason,
    locationName: serverState.locationName,
    guessedLocation: null,
    spyUids: serverState.spyUids,
    spyNames: serverState.spyNames,
    resolvedAtMs: nowMs,
    scoresApplied: true,
  };
  room.updatedAt = nowMs;
  pushSys(reason);
  return {
    result: { outcome: 'convicted', winnerTeam },
    scoreDeltas: deltas,
  };
}

function resolveKataKataVote(
  room: RoomDoc,
  players: RoomPlayerDoc[],
  serverState: ServerRoundStateDoc | null | undefined,
  activeVote: VoteState,
  nowMs: number,
  pushSys: (msg: string) => void,
): { result: Record<string, unknown>; scoreDeltas?: Record<string, number> } {
  if (!serverState) {
    return { result: { outcome: 'pending' } };
  }
  const eliminatedList = room.eliminatedUids ?? [];
  const eliminatedSet = new Set(eliminatedList);
  const active = filterActivePlayers(players);
  const eligible = active
    .map((p) => p.uid)
    .filter((u) => !eliminatedSet.has(u) && u !== activeVote.targetUid);
  const outcome = evaluateKataKataVoteProgress(activeVote.votes, eligible).outcome;

  if (outcome === 'pending') {
    room.status = 'voting';
    room.activeVote = activeVote;
    room.updatedAt = nowMs;
    return { result: { outcome: 'pending' } };
  }

  if (outcome === 'acquitted') {
    room.status = 'playing';
    room.activeVote = null;
    room.updatedAt = nowMs;
    pushSys(
      `Tuduhan ke ${activeVote.targetName} tidak mencapai mayoritas (50% + 1). Diskusi lanjut!`,
    );
    return { result: { outcome: 'acquitted' } };
  }

  const elimEval = evaluateKataKataAfterElimination({
    allPlayerUids: active.map((p) => p.uid),
    previouslyEliminatedUids: eliminatedList,
    eliminatedUid: activeVote.targetUid,
    spyUids: serverState.spyUids,
  });

  const nextEliminated = [...eliminatedList, activeVote.targetUid];
  const entry: EliminationEntry = {
    uid: activeVote.targetUid,
    displayName: activeVote.targetName,
    wasSpy: elimEval.wasSpy,
    eliminatedAtMs: nowMs,
  };
  const nextLog = [...(room.eliminationLog ?? []), entry];

  if (elimEval.outcome === 'final_spy_last_chance') {
    room.status = 'spy_guess';
    room.eliminatedUids = nextEliminated;
    room.eliminationLog = nextLog;
    room.activeVote = null;
    room.pendingSpyGuess = {
      spyUid: activeVote.targetUid,
      spyName: activeVote.targetName,
      guessedLocation: '',
      submittedAtMs: nowMs,
    };
    room.updatedAt = nowMs;
    pushSys(
      `${activeVote.targetName} adalah Penyusup terakhir! Dia dapat 1 Kesempatan Terakhir menebak Kata Warga!`,
    );
    return { result: { outcome: 'final_spy_last_chance' } };
  }

  if (elimEval.outcome === 'spies_outnumber') {
    const deltas = calculateKataKataScoreDeltas({
      playerUids: active.map((p) => p.uid),
      spyUids: serverState.spyUids,
      winnerTeam: 'mata_mata',
      victoryType: 'spies_outnumber',
    });
    const reason = `${activeVote.targetName} tereliminasi! Jumlah Penyusup menyamai Warga, Tim Penyusup menang!`;
    room.status = 'round_end';
    room.currentMatchRounds = (room.currentMatchRounds ?? 0) + 1;
    room.eliminatedUids = nextEliminated;
    room.eliminationLog = nextLog;
    room.activeVote = null;
    room.pendingSpyGuess = null;
    room.lastRoundResult = {
      roundNumber: room.roundNumber,
      winnerTeam: 'mata_mata',
      reason,
      locationName: serverState.locationName,
      guessedLocation: null,
      citizenWord: serverState.citizenWord,
      spyWord: serverState.spyWord,
      spyUids: serverState.spyUids,
      spyNames: serverState.spyNames,
      resolvedAtMs: nowMs,
      scoresApplied: true,
    };
    room.updatedAt = nowMs;
    pushSys(reason);
    return { result: { outcome: 'spies_outnumber' }, scoreDeltas: deltas };
  }

  room.status = 'playing';
  room.eliminatedUids = nextEliminated;
  room.eliminationLog = nextLog;
  room.activeVote = null;
  room.updatedAt = nowMs;
  pushSys(
    elimEval.wasSpy
      ? `${activeVote.targetName} (Penyusup) tereliminasi! Masih ada Penyusup lain.`
      : `${activeVote.targetName} (Warga) tereliminasi! Permainan berlanjut.`,
  );
  return { result: { outcome: 'continue' } };
}

function reconcileActiveVoteAfterRosterChange(
  room: RoomDoc,
  players: RoomPlayerDoc[],
  serverState: ServerRoundStateDoc | null | undefined,
  nowMs: number,
  pushSys: (msg: string) => void,
): Record<string, number> | null {
  if (room.status !== 'voting' || !room.activeVote) {
    return null;
  }
  const activeVote = room.activeVote;
  const byUid = buildPlayersMap(players);
  const target = byUid.get(activeVote.targetUid);
  if (!target || target.isBrb) {
    room.status = 'playing';
    room.activeVote = null;
    room.updatedAt = nowMs;
    pushSys(
      `Voting terhadap ${activeVote.targetName} dibatalkan karena tertuduh keluar atau BRB.`,
    );
    return null;
  }
  if (!serverState) return null;

  if (room.gameType === 'spyfall') {
    return resolveSpyfallVote(room, players, serverState, activeVote, nowMs, pushSys)
      .scoreDeltas ?? null;
  }
  if (room.gameType === 'kata_kata') {
    return resolveKataKataVote(room, players, serverState, activeVote, nowMs, pushSys)
      .scoreDeltas ?? null;
  }
  return null;
}

function finalizePelukisVote(
  room: RoomDoc,
  players: RoomPlayerDoc[],
  serverState: ServerRoundStateDoc,
  votesByUid: Record<string, string>,
  submittedUids: string[],
  nowMs: number,
  pushSys: (msg: string) => void,
): { result: Record<string, unknown>; scoreDeltas?: Record<string, number> } {
  const lukisan = room.lukisanState!;
  const tally = tallyPelukisVotes({
    votesByUid,
    eligibleVoterUids: lukisan.turnOrder,
    gadunganUids: serverState.spyUids,
  });
  const accusedName = tally.accusedUid
    ? (lukisan.turnNamesByUid[tally.accusedUid] ?? 'Pemain')
    : null;

  if (tally.caughtGadungan && tally.accusedUid) {
    room.lukisanState = {
      ...lukisan,
      phase: 'gadungan_guess',
      submittedVoteUids: submittedUids,
      accusedUid: tally.accusedUid,
      accusedName,
      voteTally: tally.voteTally,
      votesByUid,
    };
    room.updatedAt = nowMs;
    pushSys(
      `${accusedName} tertuduh sebagai Pelukis Gadungan! Dia mendapat 1 Kesempatan Terakhir menebak Kata Rahasia!`,
    );
    return {
      result: {
        allVoted: true,
        caughtGadungan: true,
        accusedUid: tally.accusedUid,
      },
    };
  }

  const secretWord = serverState.drawingWord ?? serverState.locationName;
  const category = serverState.drawingCategory ?? lukisan.category;
  const active = filterActivePlayers(players);
  const deltas = calculatePelukisScoreDeltas({
    playerUids: active.map((p) => p.uid),
    gadunganUids: serverState.spyUids,
    winnerTeam: 'gadungan',
  });

  const spyLabel = serverState.spyNames.join(', ');
  const reason =
    tally.isTie || !tally.accusedUid
      ? `Suara voting seri! Pelukis Gadungan (${spyLabel}) lolos dan meraih +3 poin!`
      : `Salah tuduh! ${accusedName} ternyata Pelukis Asli! Pelukis Gadungan (${spyLabel}) menang +3 poin!`;

  room.status = 'round_end';
  room.currentMatchRounds = (room.currentMatchRounds ?? 0) + 1;
  room.lukisanState = {
    ...lukisan,
    phase: 'reveal',
    submittedVoteUids: submittedUids,
    accusedUid: tally.accusedUid,
    accusedName,
    voteTally: tally.voteTally,
    votesByUid,
    revealedWord: secretWord,
    gadunganUids: serverState.spyUids,
    gadunganNames: serverState.spyNames,
  };
  room.lastRoundResult = {
    roundNumber: room.roundNumber,
    winnerTeam: 'gadungan',
    reason,
    locationName: secretWord,
    guessedLocation: null,
    drawingCategory: category,
    drawingWord: secretWord,
    spyUids: serverState.spyUids,
    spyNames: serverState.spyNames,
    resolvedAtMs: nowMs,
    scoresApplied: true,
  };
  room.updatedAt = nowMs;
  pushSys(reason);
  return {
    result: { allVoted: true, caughtGadungan: false },
    scoreDeltas: deltas,
  };
}

function finalizeMalamSilumanNight(
  room: RoomDoc,
  serverState: ServerRoundStateDoc,
  playerSecretsByUid: Record<string, PlayerSecretDoc>,
  nightTargets: Record<string, string>,
  submittedNightUids: string[],
  nowMs: number,
  pushSys: (msg: string) => void,
): {
  result: Record<string, unknown>;
  saveServerState: ServerRoundStateDoc;
  upsertSecrets: Record<string, PlayerSecretDoc>;
  scoreDeltas?: Record<string, number>;
} {
  const ms = room.malamSilumanState!;
  const rolesByUid = serverState.wolfRolesByUid ?? {};
  const namesByUid = ms.participantNamesByUid;
  const settings = sanitizeMalamSilumanSettings(room.malamSilumanSettings);

  const nightRes = resolveMalamSilumanNight({
    nightNumber: ms.nightNumber,
    livingUids: ms.livingUids,
    rolesByUid,
    namesByUid,
    nightTargetsByUid: nightTargets,
    previousDoctorProtectedUid: serverState.lastProtectedByDoctor ?? null,
    seed: room.currentRoundId,
  });

  const upsertSecrets: Record<string, PlayerSecretDoc> = {};
  if (nightRes.seerPeek) {
    const seerUid = nightRes.seerPeek.seerUid;
    const seerSec = playerSecretsByUid[seerUid];
    if (seerSec) {
      upsertSecrets[seerUid] = {
        ...seerSec,
        peekHistory: [...(seerSec.peekHistory ?? []), nightRes.seerPeek.record],
      };
    }
  }

  const nextServerState: ServerRoundStateDoc = {
    ...serverState,
    lastProtectedByDoctor: nightRes.nextDoctorLastProtectedUid ?? null,
  };

  for (const u of ms.livingUids) {
    if (rolesByUid[u] === 'tabib') {
      const docSec = upsertSecrets[u] ?? playerSecretsByUid[u];
      if (docSec) {
        upsertSecrets[u] = {
          ...docSec,
          lastProtectedUid: nightRes.nextDoctorLastProtectedUid ?? null,
        };
      }
      break;
    }
  }

  const elimUid = nightRes.eliminatedUid;
  const nextLiving = elimUid
    ? ms.livingUids.filter((u: string) => u !== elimUid)
    : [...ms.livingUids];
  const nextDead: MalamSilumanDeadPlayer[] = [...ms.deadPlayers];
  let killedHunter = false;

  if (elimUid) {
    const vRole: WerewolfRoleId = rolesByUid[elimUid] ?? 'warga';
    if (vRole === 'pemburu') killedHunter = true;
    nextDead.push(
      buildDeadPlayerEntry({
        uid: elimUid,
        displayName: namesByUid[elimUid] ?? 'Pemain',
        cause: 'night_kill',
        dayOrNightNumber: ms.nightNumber,
        role: vRole,
        revealRoleOnDeath: settings.revealRoleOnDeath,
      }),
    );
  }

  if (killedHunter && elimUid && nextLiving.length > 0) {
    const hunterName = namesByUid[elimUid] ?? 'Pemburu';
    room.malamSilumanState = {
      ...ms,
      phase: 'hunter_revenge',
      dayNumber: ms.nightNumber,
      livingUids: nextLiving,
      deadPlayers: nextDead,
      submittedNightUids,
      submittedVoteUids: [],
      lastNightSummary: nightRes.dawnMessage,
      lastHunterSummary: null,
      pendingHunterUid: elimUid,
      pendingHunterName: hunterName,
      hunterTrigger: 'night',
    };
    room.updatedAt = nowMs;
    pushSys(
      `${nightRes.dawnMessage} ${hunterName} adalah PEMBURU dan langsung membidik Tembakan Terakhir!`,
    );
    return {
      result: { phase: 'hunter_revenge' },
      saveServerState: nextServerState,
      upsertSecrets,
    };
  }

  const victory = evaluateMalamSilumanVictory({
    livingUids: nextLiving,
    rolesByUid,
    namesByUid,
  });

  if (victory.winnerTeam && victory.reason) {
    const deltas = calculateMalamSilumanScoreDeltas({
      participantUids: ms.participantUids,
      livingUids: nextLiving,
      rolesByUid,
      winnerTeam: victory.winnerTeam,
      tumbalWinnerUid: victory.tumbalWinnerUid,
    });
    const reason = `${nightRes.dawnMessage} ${victory.reason}`;
    room.status = 'round_end';
    room.currentMatchRounds = (room.currentMatchRounds ?? 0) + 1;
    room.malamSilumanState = {
      ...ms,
      phase: 'reveal',
      dayNumber: ms.nightNumber,
      livingUids: nextLiving,
      deadPlayers: nextDead,
      submittedNightUids,
      submittedVoteUids: [],
      lastNightSummary: nightRes.dawnMessage,
      revealedRolesByUid: rolesByUid,
    };
    room.lastRoundResult = {
      roundNumber: room.roundNumber,
      winnerTeam: victory.winnerTeam,
      reason,
      locationName: 'Desa Malam Siluman',
      guessedLocation: null,
      spyUids: serverState.spyUids,
      spyNames: serverState.spyNames,
      resolvedAtMs: nowMs,
      scoresApplied: true,
    };
    room.updatedAt = nowMs;
    pushSys(reason);
    return {
      result: { winnerTeam: victory.winnerTeam },
      saveServerState: nextServerState,
      upsertSecrets,
      scoreDeltas: deltas,
    };
  }

  room.malamSilumanState = {
    ...ms,
    phase: 'dawn',
    dayNumber: ms.nightNumber,
    livingUids: nextLiving,
    deadPlayers: nextDead,
    submittedNightUids,
    submittedVoteUids: [],
    lastNightSummary: nightRes.dawnMessage,
    lastHunterSummary: null,
    pendingHunterUid: null,
    pendingHunterName: null,
    hunterTrigger: null,
  };
  room.updatedAt = nowMs;
  pushSys(nightRes.dawnMessage);
  return {
    result: { phase: 'dawn' },
    saveServerState: nextServerState,
    upsertSecrets,
  };
}

function finalizeMalamSilumanVote(
  room: RoomDoc,
  serverState: ServerRoundStateDoc,
  votesByUid: Record<string, string>,
  submittedVoteUids: string[],
  nowMs: number,
  pushSys: (msg: string) => void,
): { result: Record<string, unknown>; scoreDeltas?: Record<string, number> } {
  const ms = room.malamSilumanState!;
  const rolesByUid = serverState.wolfRolesByUid ?? {};
  const namesByUid = ms.participantNamesByUid;
  const settings = sanitizeMalamSilumanSettings(room.malamSilumanSettings);

  const tally = tallyMalamSilumanDayVotes({
    votesByUid,
    livingUids: ms.livingUids,
    rolesByUid,
  });

  if (!tally.executedUid) {
    const reason = tally.isTie
      ? `Suara voting Siang #${ms.dayNumber} seri! Tidak ada warga yang dieksekusi.`
      : `Desa sepakat melewati eksekusi Siang #${ms.dayNumber}. Tidak ada yang dihukum.`;
    const nextNight = ms.nightNumber + 1;
    room.malamSilumanState = {
      ...ms,
      phase: 'night',
      nightNumber: nextNight,
      submittedNightUids: [],
      submittedVoteUids,
      lastDaySummary: reason,
      lastHunterSummary: null,
      lastVoteTally: tally.voteTally,
    };
    room.updatedAt = nowMs;
    pushSys(`${reason} Malam #${nextNight} segera tiba...`);
    return { result: { phase: 'night', nightNumber: nextNight } };
  }

  const execUid = tally.executedUid;
  const execName = namesByUid[execUid] ?? 'Pemain';
  const execRole: WerewolfRoleId = rolesByUid[execUid] ?? 'warga';
  const nextLiving = ms.livingUids.filter((u: string) => u !== execUid);
  const nextDead = [
    ...ms.deadPlayers,
    buildDeadPlayerEntry({
      uid: execUid,
      displayName: execName,
      cause: 'day_vote',
      dayOrNightNumber: ms.dayNumber,
      role: execRole,
      revealRoleOnDeath: settings.revealRoleOnDeath,
    }),
  ];
  const roleMeta = MALAM_SILUMAN_ROLES[execRole as WerewolfRoleId] ?? MALAM_SILUMAN_ROLES.warga;
  const roleSuffix = settings.revealRoleOnDeath ? ` (ternyata ${roleMeta.name})` : '';
  const daySummary = `${execName} dieksekusi oleh keputusan voting desa pada Siang #${ms.dayNumber}${roleSuffix}.`;

  const victory = evaluateMalamSilumanVictory({
    livingUids: nextLiving,
    rolesByUid,
    namesByUid,
    dayExecutedUid: execUid,
  });

  if (victory.winnerTeam === 'tumbal' && victory.reason) {
    const deltas = calculateMalamSilumanScoreDeltas({
      participantUids: ms.participantUids,
      livingUids: nextLiving,
      rolesByUid,
      winnerTeam: 'tumbal',
      tumbalWinnerUid: victory.tumbalWinnerUid,
    });
    room.status = 'round_end';
    room.currentMatchRounds = (room.currentMatchRounds ?? 0) + 1;
    room.malamSilumanState = {
      ...ms,
      phase: 'reveal',
      livingUids: nextLiving,
      deadPlayers: nextDead,
      submittedNightUids: [],
      submittedVoteUids,
      lastDaySummary: daySummary,
      lastVoteTally: tally.voteTally,
      revealedRolesByUid: rolesByUid,
    };
    room.lastRoundResult = {
      roundNumber: room.roundNumber,
      winnerTeam: 'tumbal',
      reason: victory.reason,
      locationName: 'Desa Malam Siluman',
      guessedLocation: null,
      spyUids: serverState.spyUids,
      spyNames: serverState.spyNames,
      resolvedAtMs: nowMs,
      scoresApplied: true,
    };
    room.updatedAt = nowMs;
    pushSys(victory.reason);
    return { result: { winnerTeam: 'tumbal' }, scoreDeltas: deltas };
  }

  if (execRole === 'pemburu' && nextLiving.length > 0) {
    room.malamSilumanState = {
      ...ms,
      phase: 'hunter_revenge',
      livingUids: nextLiving,
      deadPlayers: nextDead,
      submittedNightUids: [],
      submittedVoteUids,
      lastDaySummary: daySummary,
      lastHunterSummary: null,
      lastVoteTally: tally.voteTally,
      pendingHunterUid: execUid,
      pendingHunterName: execName,
      hunterTrigger: 'day',
    };
    room.updatedAt = nowMs;
    pushSys(
      `${daySummary} Sebagai PEMBURU, ${execName} berhak melepaskan Tembakan Terakhir!`,
    );
    return { result: { phase: 'hunter_revenge' } };
  }

  if (victory.winnerTeam && victory.reason) {
    const deltas = calculateMalamSilumanScoreDeltas({
      participantUids: ms.participantUids,
      livingUids: nextLiving,
      rolesByUid,
      winnerTeam: victory.winnerTeam,
    });
    const reason = `${daySummary} ${victory.reason}`;
    room.status = 'round_end';
    room.currentMatchRounds = (room.currentMatchRounds ?? 0) + 1;
    room.malamSilumanState = {
      ...ms,
      phase: 'reveal',
      livingUids: nextLiving,
      deadPlayers: nextDead,
      submittedNightUids: [],
      submittedVoteUids,
      lastDaySummary: daySummary,
      lastVoteTally: tally.voteTally,
      revealedRolesByUid: rolesByUid,
    };
    room.lastRoundResult = {
      roundNumber: room.roundNumber,
      winnerTeam: victory.winnerTeam,
      reason,
      locationName: 'Desa Malam Siluman',
      guessedLocation: null,
      spyUids: serverState.spyUids,
      spyNames: serverState.spyNames,
      resolvedAtMs: nowMs,
      scoresApplied: true,
    };
    room.updatedAt = nowMs;
    pushSys(reason);
    return { result: { winnerTeam: victory.winnerTeam }, scoreDeltas: deltas };
  }

  const nextNight = ms.nightNumber + 1;
  room.malamSilumanState = {
    ...ms,
    phase: 'night',
    nightNumber: nextNight,
    livingUids: nextLiving,
    deadPlayers: nextDead,
    submittedNightUids: [],
    submittedVoteUids,
    lastDaySummary: daySummary,
    lastHunterSummary: null,
    lastVoteTally: tally.voteTally,
  };
  room.updatedAt = nowMs;
  pushSys(`${daySummary} Malam #${nextNight} pun turun kembali...`);
  return { result: { phase: 'night', nightNumber: nextNight } };
}

function enterCumaBercandaVoting(
  room: RoomDoc,
  serverState: ServerRoundStateDoc | null | undefined,
  playerSecretsByUid: Record<string, PlayerSecretDoc>,
  submissionsByUid: Record<string, unknown>,
  nowMs: number,
  pushSys: (msg: string) => void,
): {
  result: Record<string, unknown>;
  saveServerState: ServerRoundStateDoc | null;
  upsertSecrets: Record<string, PlayerSecretDoc>;
} {
  const cb = room.cumaBercandaState!;
  const cleanSubs: Record<string, BercandaAnswerCard> = {};
  for (const [uid, card] of Object.entries(submissionsByUid)) {
    if (card && typeof card === 'object') {
      cleanSubs[uid] = card as BercandaAnswerCard;
    }
  }
  const ghostPool = mergeBercandaWordPool(
    room.enabledPacks ?? ['tongkrongan', 'kantor_kampus'],
    room.customBercandaCards ?? [],
  );
  const ghostDeckIds = Array.isArray(serverState?.bercandaWordDeckIds)
    ? serverState.bercandaWordDeckIds
    : [];

  const trans = transitionCumaBercandaToVoting({
    state: cb,
    submissionsByUid: cleanSubs,
    ghostPool,
    ghostDeckIds,
  });

  let nextServerState: ServerRoundStateDoc | null = serverState ? { ...serverState } : null;
  if (nextServerState) {
    nextServerState.bercandaEntriesMeta = trans.entriesMeta;
    if (trans.nextWordDeckIds) {
      nextServerState.bercandaWordDeckIds = trans.nextWordDeckIds;
    }
  }

  const upsertSecrets: Record<string, PlayerSecretDoc> = {};
  for (const [uid, entryId] of Object.entries(trans.ownedEntryIdsByUid)) {
    const sec = playerSecretsByUid[uid];
    if (sec) {
      upsertSecrets[uid] = { ...sec, bercandaOwnedEntryId: entryId };
    }
  }

  room.cumaBercandaState = trans.nextState;
  room.updatedAt = nowMs;
  const count = trans.nextState.entries.length;
  pushSys(
    `Semua ${count} kalimat lengkap siap di meja! Saatnya voting upvote secara anonim.`,
  );
  return {
    result: { phase: 'voting', entryCount: count },
    saveServerState: nextServerState,
    upsertSecrets,
  };
}

function finalizeCumaBercandaRevealState(
  room: RoomDoc,
  serverState: ServerRoundStateDoc | null | undefined,
  cb: NonNullable<RoomDoc['cumaBercandaState']>,
  nowMs: number,
  pushSys: (msg: string) => void,
): { result: Record<string, unknown>; scoreDeltas: Record<string, number> } {
  const entriesMeta = serverState?.bercandaEntriesMeta ?? {};
  const rev = finalizeCumaBercandaReveal({
    state: cb,
    entriesMeta,
    roundNumber: room.roundNumber || 1,
    resolvedAtMs: nowMs,
  });

  room.status = 'round_end';
  room.currentMatchRounds = (room.currentMatchRounds ?? 0) + 1;
  room.cumaBercandaState = rev.nextState;
  room.lastRoundResult = rev.roundResult;
  room.updatedAt = nowMs;

  pushSys(rev.roundResult.reason);
  return {
    result: {
      revealed: true,
      winnerEntryIds: rev.nextState.winnerEntryIds,
    },
    scoreDeltas: rev.scoreDeltas,
  };
}

export function buildDefaultRoomDoc(params: {
  roomId: string;
  code: string;
  gameType: string;
  hostUid: string;
  nowMs: number;
}): RoomDoc {
  const safeGameType: GameType = isAllowedGameType(params.gameType)
    ? params.gameType
    : 'spyfall';
  return {
    id: params.roomId,
    code: params.code,
    gameType: safeGameType,
    hostUid: params.hostUid,
    status: 'lobby',
    roundNumber: 0,
    currentMatchRounds: 0,
    currentRoundId: '',
    roundDurationSec: 480,
    roundEndsAtMs: 0,
    firstSpeakerUid: '',
    spyMode: 'single',
    enabledPacks: getDefaultPacksForGame(safeGameType),
    selectedLocationNames: [],
    customLocations: [],
    customWordPairs: [],
    customSpectrums: [],
    customFacts: [],
    customDrawingPrompts: [],
    customBercandaCards: [],
    customBercandaPrompts: [],
    pelukisStrokeRounds: 2,
    malamSilumanSettings: {
      wolfCountMode: DEFAULT_MALAM_SILUMAN_SETTINGS.wolfCountMode,
      revealRoleOnDeath: DEFAULT_MALAM_SILUMAN_SETTINGS.revealRoleOnDeath,
      enabledRoles: { ...DEFAULT_MALAM_SILUMAN_SETTINGS.enabledRoles },
    },
    ularTanggaSettings: getDefaultUlarTanggaSettings(),
    cumaBercandaSettings: defaultCumaBercandaSettings(),
    mejaPembohongSettings: defaultMejaPembohongSettings(),
    bosKakiLimaSettings: {
      ...BOS_DEFAULT_SETTINGS,
      pawnSelectionByUid: {},
    },
    serikatDagangSettings: { ...DEFAULT_SERIKAT_SETTINGS },
    eliminatedUids: [],
    eliminationLog: [],
    frequencyState: null,
    faktaState: null,
    lukisanState: null,
    malamSilumanState: null,
    ularTanggaState: null,
    cumaBercandaState: null,
    mejaPembohongState: null,
    bosKakiLimaState: null,
    serikatDagangState: null,
    activeVote: null,
    pendingSpyGuess: null,
    lastRoundResult: null,
    completedGames: [],
    activeRecap: null,
    lastEmptyAtMs: null,
    createdAt: params.nowMs,
    updatedAt: params.nowMs,
  };
}

export function reconcileDepartureBridge(
  input: Omit<RoomBridgeInput, 'action' | 'payload'>,
): RoomBridgeOutput {
  const now = input.nowMs;
  const senderUid = input.senderUid;
  const room = cloneRoom(input.room);
  const systemMessages: string[] = [];
  const pushSys = (msg: string) => {
    systemMessages.push(msg.slice(0, 280));
  };

  const leavingPlayer = input.players.find((p) => p.uid === senderUid) ?? null;
  const remaining = input.players.filter(
    (p) => p.uid !== senderUid && !(p.isNumpang && p.controllerUid === senderUid),
  );

  if (remaining.length === 0) {
    return {
      ok: true,
      room,
      deletedRoom: true,
      deleteNumpangControlledByUid: senderUid,
      deletePlayerUids: [senderUid],
      deletePresenceUid: senderUid,
      systemMessages,
      result: { deleted: true },
    };
  }

  const updatePlayers: NonNullable<RoomBridgeOutput['updatePlayers']> = [];
  let hostTransferredTo: string | null = null;
  if (room.hostUid === senderUid) {
    const nextHost = remaining.find((c) => !c.isNumpang) ?? remaining[0];
    room.hostUid = nextHost.uid;
    for (const rp of remaining) {
      if (rp.uid === nextHost.uid) {
        updatePlayers.push({ uid: rp.uid, isHost: true, isReady: true });
      } else if (rp.isHost) {
        updatePlayers.push({ uid: rp.uid, isHost: false });
      }
    }
    hostTransferredTo = nextHost.displayName;
  }

  if (room.status === 'playing' && room.faktaState) {
    const fs = room.faktaState;
    const remainingUids = remaining.map((p) => p.uid);
    if (!remainingUids.includes(fs.phaseControllerUid)) {
      const active = filterActivePlayers(remaining);
      const poolPlayers = active.length > 0 ? active : remaining;
      const byUid: Record<string, string> = {};
      for (const p of poolPlayers) {
        byUid[p.uid] = p.controllerUid || p.uid;
      }
      const nextCtrlUid = selectFaktaPhaseController({
        playerUids: poolPlayers.map((p) => p.uid),
        hostUid: room.hostUid,
        guesserUid: fs.guesserUid,
        controllerByUid: byUid,
      });
      const nextCtrl = poolPlayers.find((p) => p.uid === nextCtrlUid) ?? poolPlayers[0];
      room.faktaState = {
        ...fs,
        phaseControllerUid: nextCtrl.uid,
        phaseControllerName: nextCtrl.displayName,
      };
    }
  }

  const nextUt = ensureUlarTurnValid(room, remaining);
  if (nextUt) room.ularTanggaState = nextUt;

  const mpMsg = ensureMejaTurnValid(room, remaining, now);
  if (mpMsg) pushSys(mpMsg);

  let scoreDeltas: Record<string, number> | null = null;
  if (room.status === 'playing' && room.bosKakiLimaState) {
    const dep = reconcileBosDeparture(
      room.bosKakiLimaState,
      remaining.map((p) => p.uid),
    );
    room.bosKakiLimaState = dep.nextState;
    if (dep.summary) pushSys(dep.summary);
    scoreDeltas = finalizeBosIfGameOver(room, dep.nextState, now, pushSys);
  }
  if (room.status === 'playing' && room.serikatDagangState) {
    const departedList = input.players.filter(
      (p) => p.uid === senderUid || (p.isNumpang && p.controllerUid === senderUid),
    );
    let sdState = room.serikatDagangState;
    for (const dp of departedList) {
      const res = reconcileSerikatDeparture({ state: sdState, departedUid: dp.uid });
      sdState = res.state;
    }
    room.serikatDagangState = sdState;
    const sdDeltas = finalizeSerikatIfGameOver(room, sdState, now, pushSys);
    if (sdDeltas) scoreDeltas = sdDeltas;
  }

  const voteDeltas = reconcileActiveVoteAfterRosterChange(
    room,
    remaining,
    input.serverState,
    now,
    pushSys,
  );
  if (voteDeltas) {
    scoreDeltas = voteDeltas;
  }

  if (leavingPlayer) {
    let msg = `${leavingPlayer.displayName} keluar dari ruang.`;
    if (hostTransferredTo) {
      msg += ` ${hostTransferredTo} sekarang menjadi Host!`;
    }
    pushSys(msg);
  }

  room.updatedAt = now;
  return {
    ok: true,
    room,
    deletedRoom: false,
    scoreDeltas,
    deleteNumpangControlledByUid: senderUid,
    deletePlayerUids: [senderUid],
    deletePresenceUid: senderUid,
    updatePlayers: updatePlayers.length > 0 ? updatePlayers : null,
    systemMessages,
    result: { deleted: false },
  };
}

export function dispatchRoomActionBridge(
  input: RoomBridgeInput,
): RoomBridgeOutput {
  const now = input.nowMs;
  const senderUid = input.senderUid;
  const action = String(input.action ?? '') as RoomActionName;
  const payload = input.payload ?? {};
  const room = cloneRoom(input.room);
  const players = input.players.map((p) => ({ ...p }));
  const playersByUid = buildPlayersMap(players);
  const playerSecretsByUid = { ...(input.playerSecretsByUid ?? {}) };
  if (input.actorSecret) {
    playerSecretsByUid[input.actorSecret.uid] = input.actorSecret;
  }

  if (!playersByUid.has(senderUid)) {
    throw new BridgeError('Kamu tidak terdaftar di ruang ini.', 403);
  }

  const systemMessages: string[] = [];
  const pushSys = (msg: string) => {
    systemMessages.push(msg.slice(0, 280));
  };

  let saveServerState: ServerRoundStateDoc | null | undefined;
  let replaceRoundSecrets: RoomBridgeOutput['replaceRoundSecrets'];
  let upsertSecrets: Record<string, PlayerSecretDoc> | null | undefined;
  let upsertSubmissions: RoomBridgeOutput['upsertSubmissions'];
  let scoreDeltas: Record<string, number> | null | undefined;
  let resetAllScores = false;
  let insertNumpangPlayer: RoomPlayerDoc | null | undefined;
  let deletePlayerUids: string[] | null | undefined;
  let updatePlayers: NonNullable<RoomBridgeOutput['updatePlayers']> = [];
  let recordedMatch: CompletedGameRecord | null | undefined;
  let result: Record<string, unknown> = {};

  const serverState = input.serverState ?? null;
  const currentRoundId = room.currentRoundId || '';
  const submissions = { ...(input.submissionsByUid ?? {}) };

  switch (action) {
    // ===================== LOBBY / SEATS / PRESENCE =====================
    case 'addNumpangPlayer': {
      if (room.status !== 'lobby') {
        throw new BridgeError('Pemain Numpang hanya bisa ditambahkan saat berada di Lobi.');
      }
      if (players.length >= 12) {
        throw new BridgeError('Ruang sudah penuh (maksimal 12 pemain termasuk Numpang).');
      }
      const ownedCount = players.filter(
        (p) => p.isNumpang && p.controllerUid === senderUid,
      ).length;
      if (ownedCount >= 2) {
        throw new BridgeError('Maksimal 2 kursi Numpang per perangkat.');
      }
      const rawName = String(
        payload.guestName ?? payload.displayName ?? '',
      )
        .trim()
        .slice(0, 40);
      if (rawName.length < 2) {
        throw new BridgeError('Nama pemain Numpang minimal 2 karakter.');
      }
      const numpangUid = `numpang_${senderUid.slice(0, 12)}_${now.toString(36)}_${shortHex(input.randomHex).slice(0, 4)}`;
      const rawColor =
        typeof payload.avatarColor === 'string' && payload.avatarColor.trim() !== ''
          ? payload.avatarColor.trim().slice(0, 24)
          : avatarColorForUid(numpangUid);

      insertNumpangPlayer = {
        uid: numpangUid,
        roomId: room.id,
        displayName: rawName,
        avatarColor: rawColor,
        isHost: false,
        score: 0,
        isReady: true,
        controllerUid: senderUid,
        isNumpang: true,
        isBrb: false,
        joinedAt: now,
        updatedAt: now,
      };
      room.updatedAt = now;
      const hostName = playersByUid.get(senderUid)?.displayName ?? 'Pemain';
      pushSys(`${rawName} ikut main (Numpang di HP ${hostName}).`);
      result = { numpangUid };
      break;
    }

    case 'removeNumpangPlayer': {
      const targetUid = String(payload.numpangUid ?? payload.seatUid ?? '');
      const target = playersByUid.get(targetUid);
      if (!target || !target.isNumpang) {
        result = {};
        break;
      }
      if (target.controllerUid !== senderUid && room.hostUid !== senderUid) {
        throw new BridgeError('Tidak memiliki izin menghapus kursi Numpang ini.', 403);
      }
      deletePlayerUids = [targetUid];
      const remaining = players.filter((p) => p.uid !== targetUid);
      if (room.status === 'playing' && room.bosKakiLimaState) {
        const dep = reconcileBosDeparture(
          room.bosKakiLimaState,
          remaining.map((p) => p.uid),
        );
        room.bosKakiLimaState = dep.nextState;
        if (dep.summary) pushSys(dep.summary);
        scoreDeltas = finalizeBosIfGameOver(room, dep.nextState, now, pushSys);
      }
      if (room.status === 'playing' && room.serikatDagangState) {
        const res = reconcileSerikatDeparture({
          state: room.serikatDagangState,
          departedUid: targetUid,
        });
        room.serikatDagangState = res.state;
        const sdDeltas = finalizeSerikatIfGameOver(room, res.state, now, pushSys);
        if (sdDeltas) scoreDeltas = sdDeltas;
      }
      room.updatedAt = now;
      pushSys(`${target.displayName} (Numpang) keluar dari ruang.`);
      break;
    }

    case 'togglePlayerBrb': {
      const targetUid = String(payload.uid ?? payload.targetUid ?? senderUid);
      if (!ownsSeat(senderUid, targetUid, playersByUid)) {
        throw new BridgeError('Tidak memiliki izin mengubah status BRB kursi ini.', 403);
      }
      const target = playersByUid.get(targetUid);
      if (!target) {
        throw new BridgeError('Pemain tidak ditemukan.');
      }
      const nextBrb = Boolean(payload.isBrb);
      updatePlayers.push({ uid: targetUid, isBrb: nextBrb });
      const updatedPlayers = players.map((p) =>
        p.uid === targetUid ? { ...p, isBrb: nextBrb, updatedAt: now } : p,
      );
      const nextUt = ensureUlarTurnValid(room, updatedPlayers);
      if (nextUt) room.ularTanggaState = nextUt;
      const mpFailoverMsg = ensureMejaTurnValid(room, updatedPlayers, now);
      if (mpFailoverMsg) pushSys(mpFailoverMsg);
      room.updatedAt = now;
      pushSys(
        nextBrb
          ? `${target.displayName} lagi BRB sebentar (dilewati di ronde baru).`
          : `${target.displayName} sudah balik dan siap ikut ronde berikutnya!`,
      );
      scoreDeltas = reconcileActiveVoteAfterRosterChange(
        room,
        updatedPlayers,
        serverState,
        now,
        pushSys,
      );
      break;
    }

    case 'togglePlayerReady': {
      const targetUid = String(payload.uid ?? senderUid);
      if (!ownsSeat(senderUid, targetUid, playersByUid)) {
        throw new BridgeError('Tidak memiliki izin mengubah status siap.', 403);
      }
      if (!playersByUid.has(targetUid)) {
        throw new BridgeError('Pemain tidak ditemukan.');
      }
      updatePlayers.push({ uid: targetUid, isReady: Boolean(payload.isReady) });
      room.updatedAt = now;
      break;
    }

    case 'leaveRoom': {
      return reconcileDepartureBridge({
        room: input.room,
        players: input.players,
        senderUid: input.senderUid,
        senderDisplayName: input.senderDisplayName,
        serverState: input.serverState,
        presence: input.presence,
        nowMs: input.nowMs,
        randomHex: input.randomHex,
      });
    }

    // ===================== SETTINGS =====================
    case 'updateSpyfallSettings': {
      requireHost(senderUid, room);
      const rawDur = Number(payload.roundDurationSec ?? 480);
      const duration =
        Number.isFinite(rawDur) && rawDur === 0
          ? 0
          : Math.min(1200, Math.max(120, Math.round(rawDur)));
      const spyMode: SpyMode =
        payload.spyMode === 'double' || payload.spyMode === 'random'
          ? payload.spyMode
          : 'single';
      const rawPacks = Array.isArray(payload.enabledPacks)
        ? payload.enabledPacks.map(String)
        : ['nusantara', 'klasik'];
      const customLocs = Array.isArray(payload.customLocations)
        ? payload.customLocations
            .map((raw) =>
              raw && typeof raw === 'object'
                ? sanitizeCustomLocation(raw as { id?: string; name: string; category?: string; roles: string[] })
                : null,
            )
            .filter((x): x is NonNullable<typeof x> => x !== null)
            .slice(0, 20)
        : [];
      room.roundDurationSec = Number.isFinite(duration) ? duration : 480;
      room.spyMode = spyMode;
      room.enabledPacks = rawPacks.length > 0 ? rawPacks.slice(0, 10) : ['nusantara'];
      room.customLocations = customLocs;
      room.updatedAt = now;
      break;
    }

    case 'updateKataKataSettings': {
      requireHost(senderUid, room);
      const rawDur = Number(payload.roundDurationSec ?? 480);
      const duration =
        Number.isFinite(rawDur) && rawDur === 0
          ? 0
          : Math.min(1200, Math.max(120, Math.round(rawDur)));
      const spyMode: SpyMode =
        payload.spyMode === 'double' || payload.spyMode === 'random'
          ? payload.spyMode
          : 'single';
      const rawPacks = Array.isArray(payload.enabledPacks)
        ? payload.enabledPacks.map(String)
        : ['kuliner', 'keseharian'];
      const customPairs = Array.isArray(payload.customWordPairs)
        ? payload.customWordPairs
            .map((raw) =>
              raw && typeof raw === 'object'
                ? sanitizeCustomWordPair(raw as { id?: string; citizenWord: string; spyWord: string; category?: string })
                : null,
            )
            .filter((x): x is NonNullable<typeof x> => x !== null)
            .slice(0, 30)
        : [];
      room.roundDurationSec = Number.isFinite(duration) ? duration : 480;
      room.spyMode = spyMode;
      room.enabledPacks = rawPacks.length > 0 ? rawPacks.slice(0, 10) : ['kuliner'];
      room.customWordPairs = customPairs;
      room.updatedAt = now;
      break;
    }

    case 'updateSatuFrekuensiSettings': {
      requireHost(senderUid, room);
      const rawPacks = Array.isArray(payload.enabledPacks)
        ? payload.enabledPacks.map(String)
        : ['tongkrongan', 'kuliner'];
      const customSpecs = Array.isArray(payload.customSpectrums)
        ? payload.customSpectrums
            .map((raw) =>
              raw && typeof raw === 'object'
                ? sanitizeCustomSpectrum(raw as { id?: string; leftLabel: string; rightLabel: string; category?: string })
                : null,
            )
            .filter((x): x is NonNullable<typeof x> => x !== null)
            .slice(0, 25)
        : [];
      room.enabledPacks = rawPacks.length > 0 ? rawPacks.slice(0, 10) : ['tongkrongan'];
      room.customSpectrums = customSpecs;
      room.updatedAt = now;
      break;
    }

    case 'updateFaktaHariIniSettings': {
      requireHost(senderUid, room);
      const rawPacks = Array.isArray(payload.enabledPacks)
        ? payload.enabledPacks.map(String)
        : ['hukum_sejarah', 'nusantara'];
      const customFacts = Array.isArray(payload.customFacts)
        ? payload.customFacts
            .map((raw) =>
              raw && typeof raw === 'object'
                ? sanitizeCustomFact(raw as { id?: string; prefix: string; twist: string; suffix?: string; category?: string })
                : null,
            )
            .filter((x): x is NonNullable<typeof x> => x !== null)
            .slice(0, 30)
        : [];
      room.enabledPacks = rawPacks.length > 0 ? rawPacks.slice(0, 10) : ['hukum_sejarah'];
      room.customFacts = customFacts;
      room.updatedAt = now;
      break;
    }

    case 'updatePelukisSettings': {
      requireHost(senderUid, room);
      const rawPacks = Array.isArray(payload.enabledPacks)
        ? payload.enabledPacks.map(String)
        : ['kuliner', 'tongkrongan', 'hewan_alam'];
      const spyMode: SpyMode =
        payload.spyMode === 'double' || payload.spyMode === 'random'
          ? payload.spyMode
          : 'single';
      const strokeRounds: 1 | 2 = Number(payload.pelukisStrokeRounds ?? 2) === 1 ? 1 : 2;
      const customPrompts = Array.isArray(payload.customDrawingPrompts)
        ? payload.customDrawingPrompts
            .map((raw) =>
              raw && typeof raw === 'object'
                ? sanitizeCustomDrawingPrompt(raw as { id?: string; category: string; word: string })
                : null,
            )
            .filter((x): x is NonNullable<typeof x> => x !== null)
            .slice(0, 30)
        : [];
      room.enabledPacks = rawPacks.length > 0 ? rawPacks.slice(0, 10) : ['kuliner'];
      room.spyMode = spyMode;
      room.pelukisStrokeRounds = strokeRounds;
      room.customDrawingPrompts = customPrompts;
      room.updatedAt = now;
      break;
    }

    case 'updateMalamSilumanSettings': {
      requireHost(senderUid, room);
      room.malamSilumanSettings = sanitizeMalamSilumanSettings(
        payload.settings ?? payload,
      );
      room.updatedAt = now;
      break;
    }

    // ===================== GAME #1: SPYFALL =====================
    case 'startSpyfallRound': {
      requireHost(senderUid, room);
      const active = filterActivePlayers(players);
      if (active.length < 3) {
        throw new BridgeError(
          'Minimal 3 pemain aktif (tidak BRB) dibutuhkan untuk Yang Bener Yang Mana.',
        );
      }
      const pool = mergeLocationPool(room.enabledPacks ?? [], room.customLocations ?? []);
      const nextRound = (room.roundNumber ?? 0) + 1;
      const roundId = `r${nextRound}_${now.toString(36)}`;
      const dealt = dealSpyfallRound({
        playerUids: active.map((p) => p.uid),
        pool,
        previousLocationName: serverState?.locationName ?? null,
        spyMode: room.spyMode ?? 'single',
        roundId,
      });

      const spyNames = dealt.spyUids.map(
        (u) => playersByUid.get(u)?.displayName ?? 'Mata-Mata',
      );
      const fullSecrets: Record<string, PlayerSecretDoc> = {};
      for (const [uid, sec] of Object.entries(dealt.secretsByUid)) {
        fullSecrets[uid] = { ...sec, createdAt: now };
      }

      replaceRoundSecrets = { roundId, secretsByUid: fullSecrets };
      saveServerState = {
        roundId,
        roundNumber: nextRound,
        locationName: dealt.location.name,
        spyUids: dealt.spyUids,
        spyNames,
        createdAtMs: now,
      };

      room.status = 'playing';
      room.roundNumber = nextRound;
      room.currentRoundId = roundId;
      const configuredDurSec =
        typeof room.roundDurationSec === 'number' && Number.isFinite(room.roundDurationSec)
          ? room.roundDurationSec
          : 480;
      room.roundEndsAtMs = configuredDurSec > 0 ? now + configuredDurSec * 1000 : 0;
      room.firstSpeakerUid = dealt.firstSpeakerUid;
      room.selectedLocationNames = dealt.selectedLocationNames;
      room.activeVote = null;
      room.pendingSpyGuess = null;
      room.activeRecap = null;
      room.updatedAt = now;

      const firstName = playersByUid.get(dealt.firstSpeakerUid)?.displayName ?? 'Pemain';
      pushSys(`Ronde ${nextRound} dimulai! ${firstName} bertanya pertama.`);
      result = { roundNumber: nextRound, roundId };
      break;
    }

    case 'initiateAccusationVote': {
      const initiator = resolveActor(senderUid, payload, playersByUid);
      if (room.status !== 'playing') {
        throw new BridgeError('Voting tuduhan hanya bisa dimulai saat ronde berjalan.');
      }
      if (initiator.isBrb) {
        throw new BridgeError('Pemain yang sedang BRB tidak bisa mengajukan tuduhan.');
      }
      const targetUid = String(payload.targetUid ?? '');
      const target = playersByUid.get(targetUid);
      if (!target || target.isBrb || target.uid === initiator.uid) {
        throw new BridgeError('Target tuduhan tidak valid.');
      }
      const activeVote: VoteState = {
        initiatorUid: initiator.uid,
        initiatorName: initiator.displayName,
        targetUid: target.uid,
        targetName: target.displayName,
        startedAtMs: now,
        votes: { [initiator.uid]: 'yes' },
      };
      room.status = 'voting';
      room.activeVote = activeVote;
      room.updatedAt = now;
      pushSys(`${initiator.displayName} menuduh ${target.displayName} sebagai Mata-Mata!`);
      const voteOutcome = resolveSpyfallVote(
        room,
        players,
        serverState,
        activeVote,
        now,
        pushSys,
      );
      result = voteOutcome.result;
      scoreDeltas = voteOutcome.scoreDeltas;
      break;
    }

    case 'castAccusationVote': {
      const voter = resolveActor(senderUid, payload, playersByUid);
      if (room.status !== 'voting' || !room.activeVote || !serverState) {
        throw new BridgeError('Tidak ada voting aktif.');
      }
      if (voter.isBrb) {
        throw new BridgeError('Pemain yang sedang BRB tidak bisa ikut voting.');
      }
      if (voter.uid === room.activeVote.targetUid) {
        throw new BridgeError('Tertuduh tidak bisa ikut voting.');
      }
      const choice: 'yes' | 'no' =
        (payload.vote ?? payload.choice ?? 'yes') === 'no' ? 'no' : 'yes';
      const activeVote: VoteState = {
        ...room.activeVote,
        votes: { ...room.activeVote.votes, [voter.uid]: choice },
      };
      const voteOutcome = resolveSpyfallVote(
        room,
        players,
        serverState,
        activeVote,
        now,
        pushSys,
      );
      result = voteOutcome.result;
      scoreDeltas = voteOutcome.scoreDeltas;
      break;
    }

    case 'cancelActiveVoteOrSpyGuess': {
      requireHost(senderUid, room);
      if (room.status === 'voting' || room.status === 'spy_guess') {
        room.status = 'playing';
        room.activeVote = null;
        room.pendingSpyGuess = null;
        room.updatedAt = now;
        pushSys('Host membatalkan voting / tebakan. Ronde dilanjutkan.');
      }
      break;
    }

    case 'submitSpyLocationGuess': {
      const spy = resolveActor(senderUid, payload, playersByUid);
      if (!serverState || !serverState.spyUids.includes(spy.uid)) {
        throw new BridgeError('Hanya Mata-Mata yang dapat menebak lokasi.', 403);
      }
      const guessed = String(payload.guessedLocation ?? '').trim().slice(0, 80);
      if (!guessed) {
        throw new BridgeError('Pilih lokasi terlebih dahulu.');
      }
      const correct = evaluateSpyGuess(guessed, serverState.locationName);
      const winnerTeam = correct ? 'mata_mata' : 'warga';
      const active = filterActivePlayers(players);
      scoreDeltas = calculateRoundScoreDeltas({
        playerUids: active.map((p) => p.uid),
        spyUids: serverState.spyUids,
        winnerTeam,
        initiatorUid: null,
        victoryType: correct ? 'spy_guess_correct' : 'spy_guess_wrong',
      });
      const reason = correct
        ? `${spy.displayName} menebak lokasi "${guessed}" dengan tepat! Mata-Mata menang.`
        : `${spy.displayName} salah menebak "${guessed}" (aslinya: ${serverState.locationName}). Warga menang!`;
      room.status = 'round_end';
      room.currentMatchRounds = (room.currentMatchRounds ?? 0) + 1;
      room.activeVote = null;
      room.pendingSpyGuess = null;
      room.lastRoundResult = {
        roundNumber: room.roundNumber,
        winnerTeam,
        reason,
        locationName: serverState.locationName,
        guessedLocation: guessed,
        spyUids: serverState.spyUids,
        spyNames: serverState.spyNames,
        resolvedAtMs: now,
        scoresApplied: true,
      };
      room.updatedAt = now;
      pushSys(reason);
      result = { correct, winnerTeam };
      break;
    }

    case 'resolveRoundTimeout': {
      if (room.status !== 'playing' || !serverState) break;
      if ((room.roundEndsAtMs ?? 0) <= 0) {
        throw new BridgeError('Ronde ini berjalan tanpa batas waktu.');
      }
      const active = filterActivePlayers(players);
      scoreDeltas = calculateRoundScoreDeltas({
        playerUids: active.map((p) => p.uid),
        spyUids: serverState.spyUids,
        winnerTeam: 'mata_mata',
        initiatorUid: null,
        victoryType: 'timeout',
      });
      const reason = 'Waktu habis! Mata-Mata berhasil bertahan sampai akhir.';
      room.status = 'round_end';
      room.currentMatchRounds = (room.currentMatchRounds ?? 0) + 1;
      room.activeVote = null;
      room.pendingSpyGuess = null;
      room.lastRoundResult = {
        roundNumber: room.roundNumber,
        winnerTeam: 'mata_mata',
        reason,
        locationName: serverState.locationName,
        guessedLocation: null,
        spyUids: serverState.spyUids,
        spyNames: serverState.spyNames,
        resolvedAtMs: now,
        scoresApplied: true,
      };
      room.updatedAt = now;
      pushSys(reason);
      break;
    }

    // ===================== GAME #2: KATA-KATA HARI INI =====================
    case 'startKataKataRound': {
      requireHost(senderUid, room);
      const active = filterActivePlayers(players);
      if (active.length < 3) {
        throw new BridgeError(
          'Minimal 3 pemain aktif (tidak BRB) dibutuhkan untuk Kata-Kata Hari Ini.',
        );
      }
      const pool = mergeWordPairPool(
        room.enabledPacks ?? [],
        room.customWordPairs ?? [],
      );
      const nextRound = (room.roundNumber ?? 0) + 1;
      const roundId = `r${nextRound}_${now.toString(36)}`;
      const dealt = dealKataKataRound({
        playerUids: active.map((p) => p.uid),
        pool,
        previousCitizenWord: serverState?.citizenWord ?? null,
        spyMode: room.spyMode ?? 'single',
        roundId,
      });

      const spyNames = dealt.spyUids.map(
        (u) => playersByUid.get(u)?.displayName ?? 'Penyusup',
      );
      const fullSecrets: Record<string, PlayerSecretDoc> = {};
      for (const [uid, sec] of Object.entries(dealt.secretsByUid)) {
        fullSecrets[uid] = { ...sec, createdAt: now };
      }

      replaceRoundSecrets = { roundId, secretsByUid: fullSecrets };
      saveServerState = {
        roundId,
        roundNumber: nextRound,
        locationName: dealt.category,
        citizenWord: dealt.citizenWord,
        spyWord: dealt.spyWord,
        spyUids: dealt.spyUids,
        spyNames,
        createdAtMs: now,
      };

      room.status = 'playing';
      room.roundNumber = nextRound;
      room.currentRoundId = roundId;
      const configuredKataDurSec =
        typeof room.roundDurationSec === 'number' && Number.isFinite(room.roundDurationSec)
          ? room.roundDurationSec
          : 480;
      room.roundEndsAtMs = configuredKataDurSec > 0 ? now + configuredKataDurSec * 1000 : 0;
      room.firstSpeakerUid = dealt.firstSpeakerUid;
      room.eliminatedUids = [];
      room.eliminationLog = [];
      room.activeVote = null;
      room.pendingSpyGuess = null;
      room.activeRecap = null;
      room.updatedAt = now;

      const firstName = playersByUid.get(dealt.firstSpeakerUid)?.displayName ?? 'Pemain';
      pushSys(
        `Ronde ${nextRound} Kata-Kata Hari Ini dimulai! ${firstName} mulai memberi petunjuk.`,
      );
      result = { roundNumber: nextRound, roundId };
      break;
    }

    case 'initiateKataKataVote': {
      const initiator = resolveActor(senderUid, payload, playersByUid);
      if (room.status !== 'playing') {
        throw new BridgeError('Voting hanya bisa dimulai saat diskusi berjalan.');
      }
      if (initiator.isBrb) {
        throw new BridgeError('Pemain yang sedang BRB tidak bisa mengajukan tuduhan.');
      }
      const eliminated = room.eliminatedUids ?? [];
      if (eliminated.includes(initiator.uid)) {
        throw new BridgeError('Pemain yang tereliminasi tidak bisa menuduh.');
      }
      const targetUid = String(payload.targetUid ?? '');
      const target = playersByUid.get(targetUid);
      if (
        !target ||
        target.isBrb ||
        eliminated.includes(target.uid) ||
        target.uid === initiator.uid
      ) {
        throw new BridgeError('Target tuduhan tidak valid.');
      }
      const activeVote: VoteState = {
        initiatorUid: initiator.uid,
        initiatorName: initiator.displayName,
        targetUid: target.uid,
        targetName: target.displayName,
        startedAtMs: now,
        votes: { [initiator.uid]: 'yes' },
      };
      room.status = 'voting';
      room.activeVote = activeVote;
      room.updatedAt = now;
      pushSys(`${initiator.displayName} menuduh ${target.displayName} sebagai Penyusup!`);
      const voteOutcome = resolveKataKataVote(
        room,
        players,
        serverState,
        activeVote,
        now,
        pushSys,
      );
      result = voteOutcome.result;
      scoreDeltas = voteOutcome.scoreDeltas;
      break;
    }

    case 'castKataKataVote': {
      const voter = resolveActor(senderUid, payload, playersByUid);
      if (room.status !== 'voting' || !room.activeVote || !serverState) {
        throw new BridgeError('Tidak ada voting aktif.');
      }
      if (voter.isBrb) {
        throw new BridgeError('Pemain yang sedang BRB tidak bisa ikut voting.');
      }
      if (voter.uid === room.activeVote.targetUid) {
        throw new BridgeError('Tertuduh tidak bisa ikut voting.');
      }
      if ((room.eliminatedUids ?? []).includes(voter.uid)) {
        throw new BridgeError('Pemain tereliminasi tidak bisa ikut voting.');
      }
      const choice: 'yes' | 'no' =
        (payload.vote ?? payload.choice ?? 'yes') === 'no' ? 'no' : 'yes';
      const activeVote: VoteState = {
        ...room.activeVote,
        votes: { ...room.activeVote.votes, [voter.uid]: choice },
      };
      const voteOutcome = resolveKataKataVote(
        room,
        players,
        serverState,
        activeVote,
        now,
        pushSys,
      );
      result = voteOutcome.result;
      scoreDeltas = voteOutcome.scoreDeltas;
      break;
    }

    case 'cancelKataKataVote': {
      requireHost(senderUid, room);
      if (room.status === 'voting') {
        room.status = 'playing';
        room.activeVote = null;
        room.updatedAt = now;
        pushSys('Host membatalkan voting.');
      }
      break;
    }

    case 'submitKataKataLastChanceGuess': {
      const spy = resolveActor(senderUid, payload, playersByUid);
      if (
        room.status !== 'spy_guess' ||
        !room.pendingSpyGuess ||
        !serverState ||
        room.pendingSpyGuess.spyUid !== spy.uid
      ) {
        throw new BridgeError('Bukan giliranmu menebak Kata Warga.');
      }
      const surrender = Boolean(payload.surrender);
      const guessedWord = surrender
        ? ''
        : String(payload.guessedWord ?? '').trim().slice(0, 60);
      if (!surrender && !guessedWord) {
        throw new BridgeError('Tulis tebakan Kata Warga terlebih dahulu.');
      }
      const actualCitizen = serverState.citizenWord ?? '';
      const correct =
        !surrender && evaluateKataKataLastChanceGuess(guessedWord, actualCitizen);
      const winnerTeam = correct ? 'mata_mata' : 'warga';
      const active = filterActivePlayers(players);
      scoreDeltas = calculateKataKataScoreDeltas({
        playerUids: active.map((p) => p.uid),
        spyUids: serverState.spyUids,
        winnerTeam,
        victoryType: correct ? 'last_chance_correct' : 'last_chance_wrong',
      });
      const reason = surrender
        ? `${spy.displayName} menyerah menebak Kata Warga (${actualCitizen}). Warga menang!`
        : correct
          ? `${spy.displayName} menebak Kata Warga "${guessedWord}" dengan TEPAT! Penyusup mencuri kemenangan!`
          : `${spy.displayName} menebak "${guessedWord}" (aslinya: ${actualCitizen}). Warga menang!`;

      room.status = 'round_end';
      room.currentMatchRounds = (room.currentMatchRounds ?? 0) + 1;
      room.pendingSpyGuess = null;
      room.activeVote = null;
      room.lastRoundResult = {
        roundNumber: room.roundNumber,
        winnerTeam,
        reason,
        locationName: serverState.locationName,
        guessedLocation: null,
        citizenWord: actualCitizen,
        spyWord: serverState.spyWord,
        guessedWord: surrender ? null : guessedWord,
        spyUids: serverState.spyUids,
        spyNames: serverState.spyNames,
        resolvedAtMs: now,
        scoresApplied: true,
      };
      room.updatedAt = now;
      pushSys(reason);
      result = { correct, winnerTeam };
      break;
    }

    case 'resolveKataKataTimeout': {
      if (room.status !== 'playing' || !serverState) break;
      if ((room.roundEndsAtMs ?? 0) <= 0) {
        throw new BridgeError('Ronde ini berjalan tanpa batas waktu.');
      }
      const active = filterActivePlayers(players);
      scoreDeltas = calculateKataKataScoreDeltas({
        playerUids: active.map((p) => p.uid),
        spyUids: serverState.spyUids,
        winnerTeam: 'mata_mata',
        victoryType: 'timeout',
      });
      const reason = 'Waktu habis! Penyusup berhasil menyamar sampai akhir.';
      room.status = 'round_end';
      room.currentMatchRounds = (room.currentMatchRounds ?? 0) + 1;
      room.activeVote = null;
      room.pendingSpyGuess = null;
      room.lastRoundResult = {
        roundNumber: room.roundNumber,
        winnerTeam: 'mata_mata',
        reason,
        locationName: serverState.locationName,
        guessedLocation: null,
        citizenWord: serverState.citizenWord,
        spyWord: serverState.spyWord,
        spyUids: serverState.spyUids,
        spyNames: serverState.spyNames,
        resolvedAtMs: now,
        scoresApplied: true,
      };
      room.updatedAt = now;
      pushSys(reason);
      break;
    }

    // ===================== GAME #3: SATU FREKUENSI =====================
    case 'startSatuFrekuensiRound': {
      requireHost(senderUid, room);
      const active = filterActivePlayers(players);
      if (active.length < 2) {
        throw new BridgeError(
          'Minimal 2 pemain aktif (tidak BRB) dibutuhkan untuk Satu Frekuensi.',
        );
      }
      const pool = mergeSpectrumPool(
        room.enabledPacks ?? [],
        room.customSpectrums ?? [],
      );
      const nextRound = (room.roundNumber ?? 0) + 1;
      const roundId = `r${nextRound}_${now.toString(36)}`;
      const prevKey = room.frequencyState
        ? `${room.frequencyState.leftLabel}|${room.frequencyState.rightLabel}`
        : null;

      const dealt = dealSatuFrekuensiRound({
        playerUids: active.map((p) => p.uid),
        pool,
        previousSpectrumKey: prevKey,
        previousRotationIndex: room.frequencyState?.rotationIndex ?? null,
        roundId,
      });

      const psychicName =
        playersByUid.get(dealt.psychicUid)?.displayName ?? 'Penerawang';
      const fullSecrets: Record<string, PlayerSecretDoc> = {};
      for (const [uid, sec] of Object.entries(dealt.secretsByUid)) {
        fullSecrets[uid] = { ...sec, createdAt: now };
      }

      replaceRoundSecrets = { roundId, secretsByUid: fullSecrets };
      saveServerState = {
        roundId,
        roundNumber: nextRound,
        locationName: `${dealt.spectrum.leftLabel} - ${dealt.spectrum.rightLabel}`,
        spyUids: [dealt.psychicUid],
        spyNames: [psychicName],
        targetValue: dealt.targetValue,
        createdAtMs: now,
      };

      room.status = 'playing';
      room.roundNumber = nextRound;
      room.currentRoundId = roundId;
      room.roundEndsAtMs = 0;
      room.firstSpeakerUid = dealt.psychicUid;
      room.frequencyState = {
        phase: 'clue',
        psychicUid: dealt.psychicUid,
        psychicName,
        rotationIndex: dealt.rotationIndex,
        leftLabel: dealt.spectrum.leftLabel,
        rightLabel: dealt.spectrum.rightLabel,
        category: dealt.spectrum.category,
        clueText: '',
        lockedUids: [],
        revealedTarget: null,
        revealedGuesses: [],
        psychicBonus: 0,
      };
      room.activeRecap = null;
      room.updatedAt = now;

      pushSys(`Ronde ${nextRound} Satu Frekuensi! ${psychicName} menjadi Penerawang.`);
      result = { roundNumber: nextRound, roundId };
      break;
    }

    case 'submitSatuFrekuensiClue': {
      const actor = resolveActor(senderUid, payload, playersByUid);
      if (!room.frequencyState || room.frequencyState.psychicUid !== actor.uid) {
        throw new BridgeError('Hanya Penerawang yang dapat mengirim petunjuk.');
      }
      const clue = String(payload.clueText ?? '').trim().slice(0, 80);
      if (!clue) {
        throw new BridgeError('Tulis petunjuk terlebih dahulu.');
      }
      room.frequencyState.phase = 'dialing';
      room.frequencyState.clueText = clue;
      room.updatedAt = now;
      pushSys(`Petunjuk ${actor.displayName}: "${clue}" - silakan putar dial!`);
      break;
    }

    case 'submitSatuFrekuensiGuess': {
      const actor = resolveActor(senderUid, payload, playersByUid);
      if (!room.frequencyState || room.frequencyState.phase !== 'dialing') {
        throw new BridgeError('Fase putar dial belum aktif.');
      }
      if (actor.uid === room.frequencyState.psychicUid) {
        throw new BridgeError('Penerawang tidak ikut menebak dial.');
      }
      const val = Math.min(
        100,
        Math.max(0, Math.round(Number(payload.guessValue ?? 50))),
      );
      upsertSubmissions = [
        {
          kind: 'freq_guess',
          scopeKey: currentRoundId,
          uid: actor.uid,
          value: val,
        },
      ];
      if (!room.frequencyState.lockedUids.includes(actor.uid)) {
        room.frequencyState.lockedUids = [...room.frequencyState.lockedUids, actor.uid];
      }
      room.updatedAt = now;
      result = { value: val };
      break;
    }

    case 'advanceSatuFrekuensiPhase': {
      const fs = room.frequencyState;
      if (!fs || !serverState) {
        throw new BridgeError('Ronde Satu Frekuensi tidak aktif.');
      }
      const psychicPresent = players.some((p) => p.uid === fs.psychicUid);
      const isAuthorized =
        ownsSeat(senderUid, fs.psychicUid, playersByUid) ||
        (!psychicPresent && senderUid === room.hostUid);
      if (!isAuthorized) {
        throw new BridgeError(
          'Hanya Penerawang yang dapat mengendalikan fase Satu Frekuensi.',
          403,
        );
      }
      const dir = payload.direction === 'prev' ? 'prev' : 'next';
      if (dir === 'prev') {
        if (fs.phase === 'dialing') {
          fs.phase = 'clue';
          room.updatedAt = now;
        }
        break;
      }
      if (fs.phase === 'clue') {
        fs.phase = 'dialing';
        room.updatedAt = now;
        break;
      }
      if (fs.phase === 'dialing') {
        const targetValue = serverState.targetValue ?? 50;
        const active = filterActivePlayers(players);
        const numericSubs: Record<string, number> = {};
        for (const [u, rawVal] of Object.entries(submissions)) {
          if (typeof rawVal === 'number' && Number.isFinite(rawVal)) {
            numericSubs[u] = rawVal;
          }
        }
        const scored = scoreSatuFrekuensiRound({
          psychicUid: fs.psychicUid,
          targetValue,
          players: active,
          submissionsByUid: numericSubs,
        });
        scoreDeltas = scored.deltas;
        const reason = `Target frekuensi berada di angka ${targetValue}! Penerawang dapat +${scored.psychicBonus} poin.`;
        room.status = 'round_end';
        room.currentMatchRounds = (room.currentMatchRounds ?? 0) + 1;
        fs.phase = 'reveal';
        fs.revealedTarget = targetValue;
        fs.revealedGuesses = scored.revealedGuesses;
        fs.psychicBonus = scored.psychicBonus;
        room.lastRoundResult = {
          roundNumber: room.roundNumber,
          winnerTeam: 'frekuensi',
          reason,
          locationName: `${fs.leftLabel} - ${fs.rightLabel}`,
          guessedLocation: null,
          spyUids: [fs.psychicUid],
          spyNames: [fs.psychicName],
          resolvedAtMs: now,
          scoresApplied: true,
        };
        room.updatedAt = now;
        pushSys(reason);
      }
      break;
    }

    // ===================== GAME #4: FAKTA HARI INI =====================
    case 'startFaktaHariIniRound': {
      requireHost(senderUid, room);
      const active = filterActivePlayers(players);
      if (active.length < 3) {
        throw new BridgeError(
          'Minimal 3 pemain aktif (tidak BRB) dibutuhkan untuk Fakta Hari Ini.',
        );
      }
      const pool = mergeFactPool(room.enabledPacks ?? [], room.customFacts ?? []);
      const nextRound = (room.roundNumber ?? 0) + 1;
      const roundId = `r${nextRound}_${now.toString(36)}`;
      const dealt = dealFaktaHariIniRound({
        players: active,
        hostUid: room.hostUid,
        pool,
        previousFactTwist: serverState?.factTwist ?? null,
        previousRotationIndex: room.faktaState?.rotationIndex ?? null,
        roundId,
      });

      const fullSecrets: Record<string, PlayerSecretDoc> = {};
      for (const [uid, sec] of Object.entries(dealt.secretsByUid)) {
        fullSecrets[uid] = { ...sec, createdAt: now };
      }
      replaceRoundSecrets = { roundId, secretsByUid: fullSecrets };
      saveServerState = {
        roundId,
        roundNumber: nextRound,
        locationName: dealt.fact.category,
        spyUids: [dealt.truthTellerUid],
        spyNames: [dealt.truthTellerName],
        factPrefix: dealt.fact.prefix,
        factTwist: dealt.fact.twist,
        factSuffix: dealt.fact.suffix ?? '',
        factCategory: dealt.fact.category,
        truthTellerUid: dealt.truthTellerUid,
        truthTellerName: dealt.truthTellerName,
        createdAtMs: now,
      };

      room.status = 'playing';
      room.roundNumber = nextRound;
      room.currentRoundId = roundId;
      room.roundEndsAtMs = 0;
      room.firstSpeakerUid = dealt.guesserUid;
      room.faktaState = {
        phase: 'discussion',
        guesserUid: dealt.guesserUid,
        guesserName: dealt.guesserName,
        rotationIndex: dealt.rotationIndex,
        phaseControllerUid: dealt.phaseControllerUid,
        phaseControllerName: dealt.phaseControllerName,
        pickedUid: null,
        pickedName: null,
        guesserWon: null,
      };
      room.activeRecap = null;
      room.updatedAt = now;
      pushSys(`Ronde ${nextRound} Fakta Hari Ini! ${dealt.guesserName} jadi Penebak!`);
      result = { roundNumber: nextRound, roundId };
      break;
    }

    case 'advanceFaktaHariIniPhase': {
      const fs = room.faktaState;
      if (!fs) {
        throw new BridgeError('Ronde Fakta Hari Ini tidak aktif.');
      }
      if (!ownsSeat(senderUid, fs.phaseControllerUid, playersByUid)) {
        throw new BridgeError(
          `Hanya ${fs.phaseControllerName} yang dapat mengontrol fase ronde ini.`,
          403,
        );
      }
      const dir =
        payload.direction === 'prev' || payload.direction === 'back' ? 'prev' : 'next';
      const nextPhase = dir === 'prev' ? 'discussion' : 'guessing';
      fs.phase = nextPhase;
      room.updatedAt = now;
      if (nextPhase === 'guessing') {
        pushSys(`Saatnya ${fs.guesserName} memilih siapa Pembawa Fakta Asli!`);
      }
      break;
    }

    case 'submitFaktaHariIniGuess': {
      const actor = resolveActor(senderUid, payload, playersByUid);
      const fs = room.faktaState;
      if (!fs || !serverState || fs.phase !== 'guessing') {
        throw new BridgeError('Fase menebak belum aktif.');
      }
      if (actor.uid !== fs.guesserUid) {
        throw new BridgeError('Hanya Penebak yang dapat menentukan pilihan.', 403);
      }
      const pickedUid = String(payload.pickedUid ?? '');
      const picked = playersByUid.get(pickedUid);
      if (!picked || picked.uid === fs.guesserUid) {
        throw new BridgeError('Pilihan tidak valid.');
      }
      const active = filterActivePlayers(players);
      const truthUid = serverState.truthTellerUid ?? '';
      const truthName = serverState.truthTellerName ?? 'Pembawa Fakta';
      const scored = calculateFaktaHariIniScoreDeltas({
        playerUids: active.map((p) => p.uid),
        guesserUid: fs.guesserUid,
        truthTellerUid: truthUid,
        pickedUid: picked.uid,
      });
      scoreDeltas = scored.deltas;

      const winnerTeam = scored.guesserWon ? 'penebak' : 'bluffer';
      const reason = scored.guesserWon
        ? `${fs.guesserName} menebak TEPAT! ${truthName} adalah Pembawa Fakta (+${scored.guesserPoints} poin).`
        : `${fs.guesserName} tertipu oleh ${picked.displayName}! Pembawa Fakta aslinya ${truthName}. Seluruh Tim Bluffer +1 poin!`;

      room.status = 'round_end';
      room.currentMatchRounds = (room.currentMatchRounds ?? 0) + 1;
      room.faktaState = {
        ...fs,
        phase: 'reveal',
        pickedUid: picked.uid,
        pickedName: picked.displayName,
        guesserWon: scored.guesserWon,
        revealedFactPrefix: serverState.factPrefix ?? '',
        revealedFactTwist: serverState.factTwist ?? '',
        revealedFactSuffix: serverState.factSuffix ?? '',
        revealedCategory: serverState.factCategory ?? '',
        revealedTruthTellerUid: truthUid,
        revealedTruthTellerName: truthName,
        guesserPoints: scored.guesserPoints,
        blufferPointsEach: scored.blufferPointsEach,
      };
      room.lastRoundResult = {
        roundNumber: room.roundNumber,
        winnerTeam,
        reason,
        locationName: serverState.factCategory ?? 'Fakta Hari Ini',
        guessedLocation: null,
        spyUids: [truthUid],
        spyNames: [truthName],
        resolvedAtMs: now,
        scoresApplied: true,
      };
      room.updatedAt = now;
      pushSys(reason);
      result = { guesserWon: scored.guesserWon };
      break;
    }

    // ===================== GAME #5: PELUKIS GADUNGAN =====================
    case 'startPelukisRound': {
      requireHost(senderUid, room);
      const active = filterActivePlayers(players);
      if (active.length < 3) {
        throw new BridgeError(
          'Minimal 3 pemain aktif (tidak BRB) dibutuhkan untuk Pelukis Gadungan.',
        );
      }
      const pool = mergeDrawingPromptPool(
        room.enabledPacks ?? [],
        room.customDrawingPrompts ?? [],
      );
      const nextRound = (room.roundNumber ?? 0) + 1;
      const roundId = `r${nextRound}_${now.toString(36)}`;
      const totalStrokeRounds: 1 | 2 = room.pelukisStrokeRounds === 1 ? 1 : 2;

      const dealt = dealPelukisGadunganRound({
        players: active,
        pool,
        spyMode: room.spyMode ?? 'single',
        previousWord: serverState?.drawingWord ?? null,
        roundId,
      });

      const fullSecrets: Record<string, PlayerSecretDoc> = {};
      for (const [uid, sec] of Object.entries(dealt.secretsByUid)) {
        fullSecrets[uid] = { ...sec, createdAt: now };
      }
      replaceRoundSecrets = { roundId, secretsByUid: fullSecrets };
      saveServerState = {
        roundId,
        roundNumber: nextRound,
        locationName: dealt.prompt.category,
        drawingCategory: dealt.prompt.category,
        drawingWord: dealt.prompt.word,
        spyUids: dealt.gadunganUids,
        spyNames: dealt.gadunganNames,
        createdAtMs: now,
      };

      const firstTurnUid = dealt.turnOrder[0];
      const firstTurnName = dealt.turnNamesByUid[firstTurnUid] ?? 'Pemain';

      room.status = 'playing';
      room.roundNumber = nextRound;
      room.currentRoundId = roundId;
      room.roundEndsAtMs = 0;
      room.firstSpeakerUid = firstTurnUid;
      room.lukisanState = {
        phase: 'drawing',
        category: dealt.prompt.category,
        totalStrokeRounds,
        strokeRound: 1,
        turnOrder: dealt.turnOrder,
        turnNamesByUid: dealt.turnNamesByUid,
        turnColorsByUid: dealt.turnColorsByUid,
        currentTurnIndex: 0,
        currentTurnUid: firstTurnUid,
        currentTurnName: firstTurnName,
        strokes: [],
        submittedVoteUids: [],
        accusedUid: null,
        accusedName: null,
      };
      room.activeRecap = null;
      room.updatedAt = now;
      pushSys(
        `Ronde ${nextRound} Pelukis Gadungan dimulai! Tema: ${dealt.prompt.category}. Giliran pertama: ${firstTurnName}.`,
      );
      result = { roundNumber: nextRound, roundId };
      break;
    }

    case 'submitPelukisStroke':
    case 'skipPelukisTurn': {
      const lukisan = room.lukisanState;
      if (!lukisan || room.status !== 'playing' || lukisan.phase !== 'drawing') {
        throw new BridgeError('Fase menggambar sedang tidak aktif.');
      }
      const isSkip = action === 'skipPelukisTurn' || payload.action === 'skip';
      if (!isSkip) {
        const actor = resolveActor(senderUid, payload, playersByUid);
        if (actor.uid !== lukisan.currentTurnUid) {
          throw new BridgeError(
            `Sekarang giliran ${lukisan.currentTurnName} untuk menggambar.`,
          );
        }
      } else if (senderUid !== room.hostUid) {
        const actor = resolveActor(senderUid, payload, playersByUid);
        if (actor.uid !== lukisan.currentTurnUid) {
          throw new BridgeError(
            'Hanya pemain aktif atau Host yang dapat melewati giliran.',
            403,
          );
        }
      }

      const nextStrokes = [...(lukisan.strokes ?? [])];
      if (!isSkip) {
        const rawPoints = Array.isArray(payload.points)
          ? payload.points.map(Number)
          : [];
        const cleanPoints = normalizeAndSimplifyPoints(rawPoints, 10, 50);
        if (cleanPoints.length < 4) {
          throw new BridgeError(
            'Buat minimal 1 tarikan garis pada kanvas sebelum mengirim.',
          );
        }
        const turnUid = lukisan.currentTurnUid;
        nextStrokes.push({
          strokeIndex: nextStrokes.length + 1,
          strokeRound: lukisan.strokeRound,
          uid: turnUid,
          displayName: lukisan.turnNamesByUid[turnUid] ?? lukisan.currentTurnName,
          color: lukisan.turnColorsByUid[turnUid] ?? '#F43F5E',
          points: cleanPoints,
        });
      }

      const nextIndex = lukisan.currentTurnIndex + 1;
      let nextPhase: 'drawing' | 'voting' | 'gadungan_guess' | 'reveal' = lukisan.phase;
      let nextStrokeRound = lukisan.strokeRound;
      let nextTurnIndex = nextIndex;
      let nextTurnUid = '';
      let nextTurnName = '';

      if (nextIndex < lukisan.turnOrder.length) {
        nextTurnUid = lukisan.turnOrder[nextIndex];
        nextTurnName = lukisan.turnNamesByUid[nextTurnUid] ?? 'Pemain';
      } else if (nextStrokeRound < lukisan.totalStrokeRounds) {
        nextStrokeRound += 1;
        nextTurnIndex = 0;
        nextTurnUid = lukisan.turnOrder[0];
        nextTurnName = lukisan.turnNamesByUid[nextTurnUid] ?? 'Pemain';
        pushSys(
          `Putaran #${nextStrokeRound} dimulai! Giliran ${nextTurnName} menambah 1 goresan.`,
        );
      } else {
        nextPhase = 'voting';
        nextTurnIndex = 0;
        pushSys(
          'Semua goresan selesai! Saatnya berdiskusi dan memilih Pelukis Gadungan secara rahasia.',
        );
      }

      room.lukisanState = {
        ...lukisan,
        phase: nextPhase,
        strokeRound: nextStrokeRound,
        currentTurnIndex: nextTurnIndex,
        currentTurnUid: nextTurnUid,
        currentTurnName: nextTurnName,
        strokes: nextStrokes,
      };
      room.updatedAt = now;
      result = { phase: nextPhase, strokeCount: nextStrokes.length };
      break;
    }

    case 'castPelukisVote': {
      const actor = resolveActor(senderUid, payload, playersByUid);
      const lukisan = room.lukisanState;
      if (!lukisan || !serverState || lukisan.phase !== 'voting') {
        throw new BridgeError('Voting Pelukis Gadungan belum aktif.');
      }
      if (!lukisan.turnOrder.includes(actor.uid)) {
        throw new BridgeError('Hanya peserta ronde ini yang berhak memilih.');
      }
      const targetUid = String(payload.targetUid ?? '');
      if (!lukisan.turnOrder.includes(targetUid) || targetUid === actor.uid) {
        throw new BridgeError('Pilihan tersangka tidak valid.');
      }

      upsertSubmissions = [
        {
          kind: 'pelukis_vote',
          scopeKey: currentRoundId,
          uid: actor.uid,
          value: targetUid,
        },
      ];
      submissions[actor.uid] = targetUid;
      const votesMap: Record<string, string> = {};
      for (const [u, v] of Object.entries(submissions)) {
        if (typeof v === 'string') votesMap[u] = v;
      }
      const submitted = lukisan.turnOrder.filter((u: string) => u in votesMap);

      if (submitted.length < lukisan.turnOrder.length) {
        room.lukisanState = { ...lukisan, submittedVoteUids: submitted };
        room.updatedAt = now;
        result = { allVoted: false };
        break;
      }

      const fin = finalizePelukisVote(
        room,
        players,
        serverState,
        votesMap,
        submitted,
        now,
        pushSys,
      );
      result = fin.result;
      scoreDeltas = fin.scoreDeltas;
      break;
    }

    case 'resolvePelukisVote': {
      requireHost(senderUid, room);
      const lukisan = room.lukisanState;
      if (!lukisan || !serverState) {
        throw new BridgeError('Ronde Pelukis Gadungan tidak aktif.');
      }
      if (
        room.status === 'round_end' ||
        lukisan.phase === 'reveal' ||
        lukisan.phase === 'gadungan_guess'
      ) {
        break;
      }
      if (lukisan.phase !== 'voting') {
        throw new BridgeError('Voting belum aktif.');
      }
      const votesMap: Record<string, string> = {};
      for (const [u, v] of Object.entries(submissions)) {
        if (typeof v === 'string') votesMap[u] = v;
      }
      const fin = finalizePelukisVote(
        room,
        players,
        serverState,
        votesMap,
        lukisan.submittedVoteUids ?? [],
        now,
        pushSys,
      );
      result = fin.result;
      scoreDeltas = fin.scoreDeltas;
      break;
    }

    case 'submitPelukisGuess': {
      const lukisan = room.lukisanState;
      if (!lukisan || !serverState || lukisan.phase !== 'gadungan_guess') {
        throw new BridgeError('Tidak ada fase tebakan terakhir Pelukis Gadungan.');
      }
      const surrender = Boolean(payload.surrender);
      const guessedWord = surrender
        ? ''
        : String(payload.guessedWord ?? '').trim().slice(0, 60);
      if (!surrender && !guessedWord) {
        throw new BridgeError('Ketik tebakan Kata Rahasia terlebih dahulu.');
      }
      let actorName = lukisan.accusedName ?? 'Pelukis Gadungan';
      if (!surrender || senderUid !== room.hostUid) {
        const actor = resolveActor(senderUid, payload, playersByUid);
        if (actor.uid !== lukisan.accusedUid) {
          throw new BridgeError(
            'Hanya Pelukis Gadungan yang tertangkap yang dapat menebak kata rahasia.',
            403,
          );
        }
        actorName = actor.displayName;
      }
      const secretWord = serverState.drawingWord ?? serverState.locationName;
      const category = serverState.drawingCategory ?? lukisan.category;
      const isCorrect =
        !surrender && evaluatePelukisWordGuess(guessedWord, secretWord);
      const winnerTeam = isCorrect ? 'gadungan' : 'pelukis';
      const active = filterActivePlayers(players);
      scoreDeltas = calculatePelukisScoreDeltas({
        playerUids: active.map((p) => p.uid),
        gadunganUids: serverState.spyUids,
        winnerTeam,
      });

      const reason = surrender
        ? `${actorName} menyerah menebak! Pelukis Asli menangkap Pelukis Gadungan (${secretWord}) dan meraih +2 poin!`
        : isCorrect
          ? `${actorName} menebak "${guessedWord}" dengan TEPAT dan mencuri kemenangan (+3 poin)!`
          : `Tebakan ${actorName} ("${guessedWord}") meleset! Kata aslinya "${secretWord}". Semua Pelukis Asli +2 poin!`;

      room.status = 'round_end';
      room.currentMatchRounds = (room.currentMatchRounds ?? 0) + 1;
      room.lukisanState = {
        ...lukisan,
        phase: 'reveal',
        revealedWord: secretWord,
        gadunganUids: serverState.spyUids,
        gadunganNames: serverState.spyNames,
        guessedWord: surrender ? null : guessedWord,
      };
      room.lastRoundResult = {
        roundNumber: room.roundNumber,
        winnerTeam,
        reason,
        locationName: secretWord,
        guessedLocation: surrender ? null : guessedWord,
        guessedWord: surrender ? null : guessedWord,
        drawingCategory: category,
        drawingWord: secretWord,
        spyUids: serverState.spyUids,
        spyNames: serverState.spyNames,
        resolvedAtMs: now,
        scoresApplied: true,
      };
      room.updatedAt = now;
      pushSys(reason);
      result = { isCorrect, winnerTeam };
      break;
    }

    // ===================== GAME #6: MALAM SILUMAN =====================
    case 'startMalamSilumanRound': {
      requireHost(senderUid, room);
      if (room.status !== 'lobby' && room.status !== 'round_end') {
        throw new BridgeError('Ronde sedang berlangsung.');
      }
      const active = filterActivePlayers(players);
      if (active.length < 4) {
        throw new BridgeError(
          'Minimal 4 pemain aktif (tidak sedang BRB) dibutuhkan untuk memulai Malam Siluman.',
        );
      }
      const settings = sanitizeMalamSilumanSettings(room.malamSilumanSettings);
      const nextRound = (room.roundNumber ?? 0) + 1;
      const roundId = `r${nextRound}_${now.toString(36)}`;
      const participantUids = active.map((p) => p.uid);
      const namesByUid: Record<string, string> = {};
      for (const p of active) {
        namesByUid[p.uid] = p.displayName.slice(0, 40);
      }

      const dealt = dealMalamSilumanRound({
        playerUids: participantUids,
        playerNamesByUid: namesByUid,
        settings,
        roundId,
      });

      const fullSecrets: Record<string, PlayerSecretDoc> = {};
      for (const [uid, sec] of Object.entries(dealt.secretsByUid)) {
        fullSecrets[uid] = { ...sec, createdAt: now };
      }
      replaceRoundSecrets = { roundId, secretsByUid: fullSecrets };
      saveServerState = {
        roundId,
        roundNumber: nextRound,
        locationName: 'Desa Malam Siluman',
        spyUids: dealt.wolfUids,
        spyNames: dealt.wolfNames,
        wolfRolesByUid: dealt.rolesByUid,
        wolfNamesByUid: namesByUid,
        lastProtectedByDoctor: null,
        createdAtMs: now,
      };

      room.status = 'playing';
      room.roundNumber = nextRound;
      room.currentRoundId = roundId;
      room.roundEndsAtMs = 0;
      room.firstSpeakerUid = '';
      room.selectedLocationNames = [];
      room.eliminatedUids = [];
      room.eliminationLog = [];
      room.malamSilumanSettings = settings;
      room.malamSilumanState = {
        phase: 'night',
        nightNumber: 1,
        dayNumber: 0,
        participantUids,
        participantNamesByUid: namesByUid,
        livingUids: [...participantUids],
        deadPlayers: [],
        submittedNightUids: [],
        submittedVoteUids: [],
        lastNightSummary: null,
        lastDaySummary: null,
        lastHunterSummary: null,
        pendingHunterUid: null,
        pendingHunterName: null,
        hunterTrigger: null,
        activeDeckComposition: dealt.deckComposition,
      };
      room.activeVote = null;
      room.pendingSpyGuess = null;
      room.activeRecap = null;
      room.updatedAt = now;
      pushSys(
        `Malam #1 turun di desa (${active.length} warga, ${dealt.wolfUids.length} Siluman). Semua pemain hidup silakan kirim aksi malamnya!`,
      );
      result = { roundNumber: nextRound, roundId };
      break;
    }

    case 'submitMalamSilumanNightAction': {
      const actor = resolveActor(senderUid, payload, playersByUid);
      const ms = room.malamSilumanState;
      if (!ms || !serverState || room.status !== 'playing' || ms.phase !== 'night') {
        throw new BridgeError('Fase Malam sedang tidak aktif.');
      }
      if (!ms.livingUids.includes(actor.uid)) {
        throw new BridgeError(
          'Hanya pemain yang masih hidup yang dapat beraksi di malam hari.',
        );
      }
      const targetUid = String(payload.targetUid ?? '').trim();
      if (!targetUid) {
        throw new BridgeError(
          'Pilih target atau kirim aksi Ronda Malam terlebih dahulu.',
        );
      }
      const actorRole = serverState.wolfRolesByUid?.[actor.uid] ?? 'warga';
      if (
        actorRole === 'tabib' &&
        serverState.lastProtectedByDoctor &&
        targetUid === serverState.lastProtectedByDoctor
      ) {
        throw new BridgeError(
          'Tabib tidak boleh melindungi orang yang sama 2 malam berturut-turut.',
        );
      }

      const scopeKey = `${currentRoundId}_n${ms.nightNumber}`;
      upsertSubmissions = [
        { kind: 'ms_night', scopeKey, uid: actor.uid, value: targetUid },
      ];
      submissions[actor.uid] = targetUid;
      const nightTargets: Record<string, string> = {};
      for (const [u, v] of Object.entries(submissions)) {
        if (typeof v === 'string') nightTargets[u] = v;
      }
      const submitted = ms.livingUids.filter((u: string) => u in nightTargets);

      if (submitted.length < ms.livingUids.length) {
        ms.submittedNightUids = submitted;
        room.updatedAt = now;
        result = { allSubmitted: false };
        break;
      }

      const fin = finalizeMalamSilumanNight(
        room,
        serverState,
        playerSecretsByUid,
        nightTargets,
        submitted,
        now,
        pushSys,
      );
      result = fin.result;
      saveServerState = fin.saveServerState;
      upsertSecrets = fin.upsertSecrets;
      scoreDeltas = fin.scoreDeltas;
      break;
    }

    case 'resolveMalamSilumanNight': {
      requireHost(senderUid, room);
      const ms = room.malamSilumanState;
      if (!ms || !serverState) {
        throw new BridgeError('Ronde Malam Siluman tidak aktif.');
      }
      if (room.status !== 'playing' || ms.phase !== 'night') break;
      const nightTargets: Record<string, string> = {};
      for (const [u, v] of Object.entries(submissions)) {
        if (typeof v === 'string') nightTargets[u] = v;
      }
      const fin = finalizeMalamSilumanNight(
        room,
        serverState,
        playerSecretsByUid,
        nightTargets,
        ms.submittedNightUids ?? [],
        now,
        pushSys,
      );
      result = fin.result;
      saveServerState = fin.saveServerState;
      upsertSecrets = fin.upsertSecrets;
      scoreDeltas = fin.scoreDeltas;
      break;
    }

    case 'advanceMalamSilumanDayPhase': {
      requireHost(senderUid, room);
      const ms = room.malamSilumanState;
      if (!ms || room.status !== 'playing') {
        throw new BridgeError('Ronde Malam Siluman sedang tidak berjalan.');
      }
      const nextPhase = String(payload.nextPhase ?? '');
      if (nextPhase !== 'day_discussion' && nextPhase !== 'day_voting') {
        throw new BridgeError('Transisi fase tidak valid.');
      }
      if (nextPhase === 'day_discussion' && ms.phase === 'dawn') {
        ms.phase = 'day_discussion';
        room.updatedAt = now;
        pushSys(`Siang #${ms.dayNumber} dimulai! Warga desa berdiskusi mencari siapa Siluman.`);
        result = { phase: 'day_discussion' };
      } else if (
        nextPhase === 'day_voting' &&
        (ms.phase === 'day_discussion' || ms.phase === 'dawn')
      ) {
        ms.phase = 'day_voting';
        ms.submittedVoteUids = [];
        room.updatedAt = now;
        pushSys(
          `Voting Eksekusi Siang #${ms.dayNumber} dibuka! Setiap warga hidup memilih secara rahasia.`,
        );
        result = { phase: 'day_voting' };
      }
      break;
    }

    case 'castMalamSilumanVote': {
      const actor = resolveActor(senderUid, payload, playersByUid);
      const ms = room.malamSilumanState;
      if (!ms || !serverState || room.status !== 'playing' || ms.phase !== 'day_voting') {
        throw new BridgeError('Voting eksekusi sedang tidak aktif.');
      }
      if (!ms.livingUids.includes(actor.uid)) {
        throw new BridgeError('Pemain yang sudah gugur tidak memiliki hak suara.');
      }
      const targetUid = String(payload.targetUid ?? '').trim();
      if (!targetUid) {
        throw new BridgeError('Pilih salah satu tersangka atau "Lewati Eksekusi".');
      }
      if (targetUid === actor.uid) {
        throw new BridgeError('Kamu tidak dapat memilih dirimu sendiri.');
      }
      if (targetUid !== 'skip' && !ms.livingUids.includes(targetUid)) {
        throw new BridgeError('Target yang dipilih tidak valid atau sudah gugur.');
      }

      const scopeKey = `${currentRoundId}_d${ms.dayNumber}`;
      upsertSubmissions = [
        { kind: 'ms_vote', scopeKey, uid: actor.uid, value: targetUid },
      ];
      submissions[actor.uid] = targetUid;
      const votesMap: Record<string, string> = {};
      for (const [u, v] of Object.entries(submissions)) {
        if (typeof v === 'string') votesMap[u] = v;
      }
      const submitted = ms.livingUids.filter((u: string) => u in votesMap);

      if (submitted.length < ms.livingUids.length) {
        ms.submittedVoteUids = submitted;
        room.updatedAt = now;
        result = { allVoted: false };
        break;
      }

      const fin = finalizeMalamSilumanVote(
        room,
        serverState,
        votesMap,
        submitted,
        now,
        pushSys,
      );
      result = fin.result;
      scoreDeltas = fin.scoreDeltas;
      break;
    }

    case 'resolveMalamSilumanVote': {
      requireHost(senderUid, room);
      const ms = room.malamSilumanState;
      if (!ms || !serverState) {
        throw new BridgeError('Ronde Malam Siluman tidak aktif.');
      }
      if (room.status !== 'playing' || ms.phase !== 'day_voting') break;
      const votesMap: Record<string, string> = {};
      for (const [u, v] of Object.entries(submissions)) {
        if (typeof v === 'string') votesMap[u] = v;
      }
      const fin = finalizeMalamSilumanVote(
        room,
        serverState,
        votesMap,
        ms.submittedVoteUids ?? [],
        now,
        pushSys,
      );
      result = fin.result;
      scoreDeltas = fin.scoreDeltas;
      break;
    }

    case 'submitMalamSilumanHunterShot': {
      const ms = room.malamSilumanState;
      if (
        !ms ||
        !serverState ||
        room.status !== 'playing' ||
        ms.phase !== 'hunter_revenge' ||
        !ms.pendingHunterUid
      ) {
        throw new BridgeError('Tidak ada fase Tembakan Terakhir Pemburu yang aktif.');
      }
      const skip = Boolean(payload.skip);
      const targetUid = String(payload.targetUid ?? '').trim();
      if (!skip && !targetUid) {
        throw new BridgeError('Pilih 1 pemain hidup untuk ditembak atau lewati.');
      }
      if (!skip || senderUid !== room.hostUid) {
        const actor = resolveActor(senderUid, payload, playersByUid);
        if (actor.uid !== ms.pendingHunterUid) {
          throw new BridgeError('Hanya Pemburu yang baru gugur yang dapat menembak.', 403);
        }
      }

      const rolesByUid = serverState.wolfRolesByUid ?? {};
      const namesByUid = ms.participantNamesByUid;
      const settings = sanitizeMalamSilumanSettings(room.malamSilumanSettings);
      let nextLiving = [...ms.livingUids];
      const nextDead = [...ms.deadPlayers];
      const hunterName = ms.pendingHunterName ?? 'Pemburu';
      let hunterSummary = `${hunterName} menahan Tembakan Terakhirnya.`;

      if (!skip) {
        if (!ms.livingUids.includes(targetUid)) {
          throw new BridgeError('Target tembakan bukan pemain yang masih hidup.');
        }
        const targetName = namesByUid[targetUid] ?? 'Pemain';
        const targetRole: WerewolfRoleId = rolesByUid[targetUid] ?? 'warga';
        nextLiving = nextLiving.filter((u) => u !== targetUid);
        nextDead.push(
          buildDeadPlayerEntry({
            uid: targetUid,
            displayName: targetName,
            cause: 'hunter_shot',
            dayOrNightNumber: ms.dayNumber,
            role: targetRole,
            revealRoleOnDeath: settings.revealRoleOnDeath,
          }),
        );
        const roleSuffix = settings.revealRoleOnDeath
          ? ` (${(MALAM_SILUMAN_ROLES[targetRole as WerewolfRoleId] ?? MALAM_SILUMAN_ROLES.warga).name})`
          : '';
        hunterSummary = `${hunterName} menembak ${targetName} dengan Tembakan Terakhir${roleSuffix}!`;
      }

      const victory = evaluateMalamSilumanVictory({
        livingUids: nextLiving,
        rolesByUid,
        namesByUid,
      });

      if (victory.winnerTeam && victory.reason) {
        scoreDeltas = calculateMalamSilumanScoreDeltas({
          participantUids: ms.participantUids,
          livingUids: nextLiving,
          rolesByUid,
          winnerTeam: victory.winnerTeam,
        });
        const reason = `${hunterSummary} ${victory.reason}`;
        room.status = 'round_end';
        room.currentMatchRounds = (room.currentMatchRounds ?? 0) + 1;
        room.malamSilumanState = {
          ...ms,
          phase: 'reveal',
          livingUids: nextLiving,
          deadPlayers: nextDead,
          lastHunterSummary: hunterSummary,
          pendingHunterUid: null,
          pendingHunterName: null,
          hunterTrigger: null,
          revealedRolesByUid: rolesByUid,
        };
        room.lastRoundResult = {
          roundNumber: room.roundNumber,
          winnerTeam: victory.winnerTeam,
          reason,
          locationName: 'Desa Malam Siluman',
          guessedLocation: null,
          spyUids: serverState.spyUids,
          spyNames: serverState.spyNames,
          resolvedAtMs: now,
          scoresApplied: true,
        };
        room.updatedAt = now;
        pushSys(reason);
        result = { winnerTeam: victory.winnerTeam };
        break;
      }

      if (ms.hunterTrigger === 'night') {
        room.malamSilumanState = {
          ...ms,
          phase: 'day_discussion',
          livingUids: nextLiving,
          deadPlayers: nextDead,
          lastHunterSummary: hunterSummary,
          pendingHunterUid: null,
          pendingHunterName: null,
          hunterTrigger: null,
        };
        room.updatedAt = now;
        pushSys(`${hunterSummary} Diskusi Siang #${ms.dayNumber} dimulai!`);
        result = { phase: 'day_discussion' };
        break;
      }

      const nextNight = ms.nightNumber + 1;
      room.malamSilumanState = {
        ...ms,
        phase: 'night',
        nightNumber: nextNight,
        livingUids: nextLiving,
        deadPlayers: nextDead,
        submittedNightUids: [],
        submittedVoteUids: [],
        lastHunterSummary: hunterSummary,
        pendingHunterUid: null,
        pendingHunterName: null,
        hunterTrigger: null,
      };
      room.updatedAt = now;
      pushSys(`${hunterSummary} Malam #${nextNight} pun turun...`);
      result = { phase: 'night', nightNumber: nextNight };
      break;
    }

    // ===================== GAME #7: ULAR TANGGA RP =====================
    case 'updateUlarTanggaSettings': {
      requireHost(senderUid, room);
      const existing = sanitizeUlarTanggaSettings(room.ularTanggaSettings);
      const incoming =
        payload.settings && typeof payload.settings === 'object'
          ? (payload.settings as Record<string, unknown>)
          : payload;
      const incomingClasses =
        incoming.classSelectionByUid && typeof incoming.classSelectionByUid === 'object'
          ? (incoming.classSelectionByUid as Record<string, 'acak' | 'ksatria' | 'pencuri' | 'penyihir' | 'tabib'>)
          : {};
      const clean = sanitizeUlarTanggaSettings({
        ...existing,
        ...incoming,
        classSelectionByUid: {
          ...existing.classSelectionByUid,
          ...incomingClasses,
        },
      });
      room.enabledPacks = [clean.scenarioId];
      room.ularTanggaSettings = clean;
      room.updatedAt = now;
      break;
    }

    case 'selectUlarTanggaClass': {
      if (room.status !== 'lobby') {
        throw new BridgeError(
          'Kelas hero hanya bisa dipilih di Lobi sebelum petualangan dimulai.',
        );
      }
      const actor = resolveActor(senderUid, payload, playersByUid);
      const rawClass = String(payload.heroClass ?? 'acak');
      const allowed = ['acak', 'ksatria', 'pencuri', 'penyihir', 'tabib'] as const;
      const nextClass = (allowed as readonly string[]).includes(rawClass)
        ? (rawClass as (typeof allowed)[number])
        : 'acak';
      const existing = sanitizeUlarTanggaSettings(room.ularTanggaSettings);
      room.ularTanggaSettings = sanitizeUlarTanggaSettings({
        ...existing,
        classSelectionByUid: {
          ...existing.classSelectionByUid,
          [actor.uid]: nextClass,
        },
      });
      room.updatedAt = now;
      break;
    }

    case 'startUlarTanggaRound': {
      requireHost(senderUid, room);
      const settings = sanitizeUlarTanggaSettings(room.ularTanggaSettings);
      const nextRound = (room.roundNumber ?? 0) + 1;
      const roundId = `r${nextRound}_${now.toString(36)}`;
      const created = createInitialUlarTanggaRound({
        players,
        settings,
        roundId,
      });

      const fullSecrets: Record<string, PlayerSecretDoc> = {};
      for (const [uid, sec] of Object.entries(created.secretsByUid)) {
        fullSecrets[uid] = { ...sec, createdAt: now };
      }
      replaceRoundSecrets = { roundId, secretsByUid: fullSecrets };
      const scenarioPack = getUlarScenarioPack(settings.scenarioId);
      saveServerState = {
        roundId,
        roundNumber: nextRound,
        locationName: scenarioPack.name,
        spyUids: [],
        spyNames: [],
        createdAtMs: now,
      };

      room.status = 'playing';
      room.roundNumber = nextRound;
      room.currentRoundId = roundId;
      room.enabledPacks = [settings.scenarioId];
      room.ularTanggaSettings = settings;
      room.ularTanggaState = created.state;
      room.lastRoundResult = null;
      room.updatedAt = now;
      pushSys(
        created.state.eventLog[0] ?? 'Petualangan Ular Tangga RP dimulai!',
      );
      result = { roundId, currentTurnUid: created.state.currentTurnUid };
      break;
    }

    case 'useUlarTanggaSkill': {
      const uts = room.ularTanggaState;
      if (room.status !== 'playing' || !uts) {
        throw new BridgeError('Petualangan belum aktif.');
      }
      const actor = resolveActor(senderUid, payload, playersByUid);
      const targetUid =
        typeof payload.targetUid === 'string' && payload.targetUid !== ''
          ? payload.targetUid
          : null;
      const res = applyUlarSkill({
        state: uts,
        actorUid: actor.uid,
        targetUid,
      });
      room.ularTanggaState = res.state;
      room.updatedAt = now;
      pushSys(res.message);
      result = { message: res.message };
      break;
    }

    case 'useUlarTanggaItem': {
      const uts = room.ularTanggaState;
      if (room.status !== 'playing' || !uts) {
        throw new BridgeError('Petualangan belum aktif.');
      }
      const actor = resolveActor(senderUid, payload, playersByUid);
      const sec = playerSecretsByUid[actor.uid] ?? {
        uid: actor.uid,
        roundId: currentRoundId,
        gameType: 'ular_tangga',
        ularBag: [],
      };
      const actorBag = Array.isArray(sec.ularBag) ? sec.ularBag : [];
      const itemId = String(payload.itemId ?? '') as UlarItemId;
      const targetUid =
        typeof payload.targetUid === 'string' && payload.targetUid !== ''
          ? payload.targetUid
          : null;

      const res = applyUlarBagItem({
        state: uts,
        actorUid: actor.uid,
        actorBag,
        itemId,
        targetUid,
      });
      upsertSecrets = {
        [actor.uid]: { ...sec, ularBag: res.nextBag },
      };
      room.ularTanggaState = res.state;
      room.updatedAt = now;
      pushSys(res.message);
      result = { message: res.message };
      break;
    }

    case 'rollUlarTanggaDice': {
      const uts = room.ularTanggaState;
      if (room.status !== 'playing' || !uts) {
        throw new BridgeError('Petualangan belum aktif.');
      }
      const actor = resolveActor(senderUid, payload, playersByUid);
      const sec = playerSecretsByUid[actor.uid] ?? {
        uid: actor.uid,
        roundId: currentRoundId,
        gameType: 'ular_tangga',
        ularBag: [],
      };
      const actorBag = Array.isArray(sec.ularBag) ? sec.ularBag : [];
      const brbSet = new Set(players.filter((p) => p.isBrb).map((p) => p.uid));

      const res = rollDiceAndMove({
        state: uts,
        actorUid: actor.uid,
        actorBag,
        activeBrbUids: brbSet,
      });
      upsertSecrets = {
        [actor.uid]: { ...sec, ularBag: res.nextBag },
      };

      if (res.finished) {
        scoreDeltas = calculateUlarTanggaScoreDeltas(res.state);
        const scenarioName = getUlarScenarioPack(res.state.scenarioId).name;
        const winUid = res.state.winnerUid ?? actor.uid;
        const winName = res.state.winnerName ?? actor.displayName;
        room.status = 'round_end';
        room.currentMatchRounds = (room.currentMatchRounds ?? 0) + 1;
        room.ularTanggaState = res.state;
        room.lastRoundResult = {
          roundNumber: room.roundNumber || 1,
          winnerTeam: 'petualang',
          reason: res.message,
          locationName: scenarioName,
          guessedLocation: null,
          spyUids: [winUid],
          spyNames: [winName],
          resolvedAtMs: now,
          scoresApplied: true,
        };
        room.updatedAt = now;
        pushSys(res.message);
        result = { finished: true, message: res.message };
        break;
      }

      room.ularTanggaState = res.state;
      room.updatedAt = now;
      pushSys(res.message);
      result = { finished: false, message: res.message };
      break;
    }

    case 'resolveUlarTanggaEncounter': {
      const uts = room.ularTanggaState;
      if (room.status !== 'playing' || !uts) {
        throw new BridgeError('Petualangan belum aktif.');
      }
      const actor = resolveActor(senderUid, payload, playersByUid);
      const sec = playerSecretsByUid[actor.uid] ?? {
        uid: actor.uid,
        roundId: currentRoundId,
        gameType: 'ular_tangga',
        ularBag: [],
      };
      const actorBag = Array.isArray(sec.ularBag) ? sec.ularBag : [];
      const brbSet = new Set(players.filter((p) => p.isBrb).map((p) => p.uid));
      const decision: 'attack' | 'buy' | 'skip' =
        payload.decision === 'attack' || payload.decision === 'buy'
          ? payload.decision
          : 'skip';
      const buyItemId =
        typeof payload.buyItemId === 'string' && payload.buyItemId !== ''
          ? (payload.buyItemId as UlarItemId)
          : null;

      const res = resolveUlarEncounter({
        state: uts,
        actorUid: actor.uid,
        actorBag,
        decision,
        buyItemId,
        activeBrbUids: brbSet,
      });
      upsertSecrets = {
        [actor.uid]: { ...sec, ularBag: res.nextBag },
      };

      if (res.finished) {
        scoreDeltas = calculateUlarTanggaScoreDeltas(res.state);
        const scenarioName = getUlarScenarioPack(res.state.scenarioId).name;
        const winUid = res.state.winnerUid ?? actor.uid;
        const winName = res.state.winnerName ?? actor.displayName;
        room.status = 'round_end';
        room.currentMatchRounds = (room.currentMatchRounds ?? 0) + 1;
        room.ularTanggaState = res.state;
        room.lastRoundResult = {
          roundNumber: room.roundNumber || 1,
          winnerTeam: 'petualang',
          reason: res.message,
          locationName: scenarioName,
          guessedLocation: null,
          spyUids: [winUid],
          spyNames: [winName],
          resolvedAtMs: now,
          scoresApplied: true,
        };
        room.updatedAt = now;
        pushSys(res.message);
        result = { finished: true, message: res.message };
        break;
      }

      room.ularTanggaState = res.state;
      room.updatedAt = now;
      pushSys(res.message);
      result = { finished: false, message: res.message };
      break;
    }

    // ===================== GAME #8: CUMA BERCANDA =====================
    case 'updateCumaBercandaSettings': {
      requireHost(senderUid, room);
      const rawPacks = Array.isArray(payload.enabledPacks)
        ? payload.enabledPacks.map(String).slice(0, 10)
        : ['tongkrongan', 'kantor_kampus'];
      let customPrompts = room.customBercandaPrompts ?? [];
      if (Array.isArray(payload.customPrompts)) {
        customPrompts = payload.customPrompts
          .map((raw, idx) =>
            sanitizeCustomBercandaPrompt(raw as { id?: string; prompt?: string }, idx),
          )
          .filter((x): x is NonNullable<typeof x> => x !== null)
          .slice(0, 30);
      }
      const customCards = Array.isArray(payload.customCards)
        ? payload.customCards
            .map((raw, idx) =>
              sanitizeCustomBercandaCard(raw as { id?: string; text?: string }, idx),
            )
            .filter((x): x is NonNullable<typeof x> => x !== null)
            .slice(0, 30)
        : [];
      room.enabledPacks = rawPacks.length > 0 ? rawPacks : ['tongkrongan'];
      room.customBercandaPrompts = customPrompts;
      room.customBercandaCards = customCards;
      room.cumaBercandaSettings = sanitizeCumaBercandaSettings(
        (payload.settings ?? room.cumaBercandaSettings) as Parameters<typeof sanitizeCumaBercandaSettings>[0],
      );
      room.updatedAt = now;
      break;
    }

    case 'startCumaBercandaRound': {
      requireHost(senderUid, room);
      if (room.gameType !== 'cuma_bercanda') {
        throw new BridgeError('Ruangan ini bukan permainan Cuma Bercanda.');
      }
      const nextRoundNum = (room.roundNumber ?? 0) + 1;
      const roundId = `r_${nextRoundNum}_${now}`;
      const prevCb = room.cumaBercandaState ?? null;

      const deal = createCumaBercandaRound({
        players,
        roundNumber: nextRoundNum,
        enabledPacks: room.enabledPacks ?? ['tongkrongan', 'kantor_kampus'],
        customPrompts: room.customBercandaPrompts ?? [],
        customCards: room.customBercandaCards ?? [],
        settings: room.cumaBercandaSettings ?? null,
        previousHandsByUid: prevCb ? serverState?.bercandaHandsByUid : undefined,
        previousPromptDeckIds: prevCb ? serverState?.bercandaPromptDeckIds : undefined,
        previousWordDeckIds: prevCb ? serverState?.bercandaWordDeckIds : undefined,
        previousGoldenUsedByUid: prevCb ? prevCb.goldenUsedByUid : [],
        roundId,
      });

      const fullSecrets: Record<string, PlayerSecretDoc> = {};
      for (const [uid, sec] of Object.entries(deal.secretsByUid)) {
        fullSecrets[uid] = { ...sec, createdAt: now };
      }
      replaceRoundSecrets = { roundId, secretsByUid: fullSecrets };
      saveServerState = { ...deal.serverState, createdAtMs: now };

      room.status = 'playing';
      room.roundNumber = nextRoundNum;
      room.currentRoundId = roundId;
      room.activeVote = null;
      room.pendingSpyGuess = null;
      room.lastRoundResult = null;
      room.cumaBercandaState = deal.cumaBercandaState;
      room.updatedAt = now;
      pushSys(
        `Ronde #${nextRoundNum} Cuma Bercanda dimulai! Kartu Soal rumpang terbuka di semua layar: lengkapi dengan kartu kata atau DIY!`,
      );
      result = { roundId, roundNumber: nextRoundNum };
      break;
    }

    case 'mulliganCumaBercandaHand': {
      const actor = resolveActor(senderUid, payload, playersByUid);
      if (room.status !== 'playing' || !room.cumaBercandaState) {
        throw new BridgeError('Tidak ada ronde Cuma Bercanda yang aktif.');
      }
      const cb = room.cumaBercandaState;
      const cardIds = Array.isArray(payload.cardIds) ? payload.cardIds.map(String) : [];
      const actorSec = playerSecretsByUid[actor.uid];
      const currentHand =
        actorSec?.bercandaHand ??
        serverState?.bercandaHandsByUid?.[actor.uid] ??
        [];
      const res = mulliganCumaBercandaSystemCards({
        state: cb,
        uid: actor.uid,
        cardIds,
        currentHand,
        enabledPacks: room.enabledPacks ?? ['tongkrongan', 'kantor_kampus'],
        customCards: room.customBercandaCards ?? [],
        wordDeckIds: serverState?.bercandaWordDeckIds ?? [],
      });

      if (serverState) {
        saveServerState = {
          ...serverState,
          bercandaHandsByUid: {
            ...(serverState.bercandaHandsByUid ?? {}),
            [actor.uid]: res.nextHand,
          },
          bercandaWordDeckIds: res.nextWordDeckIds,
        };
      }
      if (actorSec) {
        upsertSecrets = {
          [actor.uid]: { ...actorSec, bercandaHand: res.nextHand },
        };
      }
      cb.mulliganUsedUids = res.nextMulliganUsedUids;
      room.updatedAt = now;
      result = { swappedCount: res.swappedCount };
      break;
    }

    case 'submitCumaBercandaCard': {
      const actor = resolveActor(senderUid, payload, playersByUid);
      if (room.status !== 'playing' || !room.cumaBercandaState) {
        throw new BridgeError('Tidak ada ronde Cuma Bercanda yang aktif.');
      }
      const cb = room.cumaBercandaState;
      const cardId = String(payload.cardId ?? '');
      const customText = String(payload.customText ?? '');
      const actorSec = playerSecretsByUid[actor.uid];
      const currentHand =
        actorSec?.bercandaHand ??
        serverState?.bercandaHandsByUid?.[actor.uid] ??
        [];

      const res = submitCumaBercandaAnswer({
        state: cb,
        uid: actor.uid,
        cardId,
        customText,
        currentHand,
      });

      const nextServerState: ServerRoundStateDoc | null = serverState
        ? {
            ...serverState,
            bercandaHandsByUid: {
              ...(serverState.bercandaHandsByUid ?? {}),
              [actor.uid]: res.nextHand,
            },
          }
        : null;
      if (nextServerState) {
        saveServerState = nextServerState;
      }

      const nextSecretsMap = { ...playerSecretsByUid };
      if (actorSec) {
        const updatedSec: PlayerSecretDoc = {
          ...actorSec,
          bercandaHand: res.nextHand,
          bercandaSubmittedCardId: res.chosenCard.id,
        };
        nextSecretsMap[actor.uid] = updatedSec;
        upsertSecrets = { [actor.uid]: updatedSec };
      }

      upsertSubmissions = [
        {
          kind: 'bercanda_pick',
          scopeKey: currentRoundId,
          uid: actor.uid,
          value: res.chosenCard,
        },
      ];
      submissions[actor.uid] = res.chosenCard;
      cb.submittedUids = res.nextSubmittedUids;

      if (res.allSubmitted) {
        const votingRes = enterCumaBercandaVoting(
          room,
          nextServerState,
          nextSecretsMap,
          submissions,
          now,
          pushSys,
        );
        result = votingRes.result;
        if (votingRes.saveServerState) saveServerState = votingRes.saveServerState;
        upsertSecrets = {
          ...(upsertSecrets ?? {}),
          ...votingRes.upsertSecrets,
        };
        break;
      }

      room.updatedAt = now;
      result = { allSubmitted: false };
      break;
    }

    case 'advanceCumaBercandaToVoting': {
      requireHost(senderUid, room);
      if (room.status !== 'playing' || !room.cumaBercandaState) {
        throw new BridgeError('Tidak ada ronde Cuma Bercanda yang aktif.');
      }
      if (room.cumaBercandaState.phase !== 'picking') {
        throw new BridgeError('Fase pemilihan kartu sudah berakhir.');
      }
      const votingRes = enterCumaBercandaVoting(
        room,
        serverState,
        playerSecretsByUid,
        submissions,
        now,
        pushSys,
      );
      result = votingRes.result;
      saveServerState = votingRes.saveServerState;
      upsertSecrets = votingRes.upsertSecrets;
      break;
    }

    case 'castCumaBercandaUpvote': {
      const actor = resolveActor(senderUid, payload, playersByUid);
      if (room.status !== 'playing' || !room.cumaBercandaState) {
        throw new BridgeError('Tidak ada sesi voting Cuma Bercanda yang aktif.');
      }
      const cb = room.cumaBercandaState;
      const kind = String(payload.kind ?? 'standard') as CumaBercandaVoteKind;
      const targetEntryId =
        typeof payload.targetEntryId === 'string' && payload.targetEntryId !== ''
          ? payload.targetEntryId
          : null;
      const entriesMeta = serverState?.bercandaEntriesMeta ?? {};

      const castRes = castCumaBercandaUpvote({
        state: cb,
        entriesMeta,
        voterUid: actor.uid,
        voterName: actor.displayName,
        kind,
        targetEntryId,
      });

      if (castRes.allParticipantsVoted) {
        const rev = finalizeCumaBercandaRevealState(
          room,
          serverState,
          castRes.nextState,
          now,
          pushSys,
        );
        result = rev.result;
        scoreDeltas = rev.scoreDeltas;
        break;
      }

      room.cumaBercandaState = castRes.nextState;
      room.updatedAt = now;
      result = { revealed: false };
      break;
    }

    case 'revealCumaBercandaRound': {
      requireHost(senderUid, room);
      if (room.status !== 'playing' || !room.cumaBercandaState) {
        throw new BridgeError('Tidak ada ronde Cuma Bercanda yang aktif.');
      }
      if (room.cumaBercandaState.phase !== 'voting') {
        throw new BridgeError('Buka hasil upvote hanya bisa dilakukan pada fase voting.');
      }
      const rev = finalizeCumaBercandaRevealState(
        room,
        serverState,
        room.cumaBercandaState,
        now,
        pushSys,
      );
      result = rev.result;
      scoreDeltas = rev.scoreDeltas;
      break;
    }

    // ===================== GAME #9: MEJA PEMBOHONG =====================
    case 'updateMejaPembohongSettings': {
      requireHost(senderUid, room);
      room.mejaPembohongSettings = sanitizeMejaPembohongSettings(
        payload.settings ?? room.mejaPembohongSettings,
      );
      room.updatedAt = now;
      break;
    }

    case 'startMejaPembohongRound': {
      requireHost(senderUid, room);
      if (room.gameType !== 'meja_pembohong') {
        throw new BridgeError('Ruang tidak disetel untuk Meja Pembohong.');
      }
      const nextRoundNum = (room.roundNumber ?? 0) + 1;
      const roundId = `r_${now}_${nextRoundNum}`;
      const deal = dealMejaPembohongRound({
        roundId,
        roundNumber: nextRoundNum,
        players,
        settings: room.mejaPembohongSettings ?? null,
        createdAtMs: now,
      });

      saveServerState = deal.serverState;
      replaceRoundSecrets = { roundId, secretsByUid: deal.playerSecrets };
      room.status = 'playing';
      room.roundNumber = nextRoundNum;
      room.currentRoundId = roundId;
      room.roundEndsAtMs = 0;
      room.firstSpeakerUid = deal.mejaPembohongState.currentTurnUid;
      room.mejaPembohongState = deal.mejaPembohongState;
      room.activeVote = null;
      room.pendingSpyGuess = null;
      room.lastRoundResult = null;
      room.updatedAt = now;

      const rankUpper = getMejaRankLabel(
        deal.mejaPembohongState.deckId,
        deal.mejaPembohongState.tableRank,
      ).toUpperCase();
      pushSys(
        `Meja Pembohong Ronde #${nextRoundNum} dimulai! Meja: ${rankUpper} · Giliran: ${deal.mejaPembohongState.currentTurnName}.`,
      );
      result = { roundId, roundNumber: nextRoundNum };
      break;
    }

    case 'playMejaPembohongCards': {
      const actor = resolveActor(senderUid, payload, playersByUid);
      if (room.status !== 'playing' || !room.mejaPembohongState || !serverState) {
        throw new BridgeError('Tidak ada ronde Meja Pembohong yang aktif.');
      }
      const rawIds = Array.isArray(payload.cardIds) ? payload.cardIds.map(String) : [];
      const hasExpected = Object.prototype.hasOwnProperty.call(
        payload,
        'expectedClaimId',
      );
      const expectedClaimId = hasExpected
        ? payload.expectedClaimId === null
          ? null
          : String(payload.expectedClaimId)
        : undefined;
      const claimId = `cl_${now}_${shortHex(input.randomHex).slice(0, 4)}`;

      const res = playMejaCards({
        state: room.mejaPembohongState,
        handsByUid: serverState.mejaHandsByUid ?? {},
        actorUid: actor.uid,
        cardIds: rawIds,
        claimId,
        expectedClaimId,
      });

      saveServerState = {
        ...serverState,
        mejaHandsByUid: res.nextHandsByUid,
        mejaPendingClaimCards: res.playedCards,
      };
      const actorSec = playerSecretsByUid[actor.uid];
      if (actorSec) {
        upsertSecrets = {
          [actor.uid]: {
            ...actorSec,
            mejaHand: res.nextHandsByUid[actor.uid] ?? [],
          },
        };
      }
      room.mejaPembohongState = res.nextState;
      room.updatedAt = now;
      result = {
        pileCardCount: res.nextState.pileCardCount,
        nextTurnUid: res.nextState.currentTurnUid,
      };
      break;
    }

    case 'callMejaPembohongLiar': {
      const actor = resolveActor(senderUid, payload, playersByUid);
      if (room.status !== 'playing' || !room.mejaPembohongState || !serverState) {
        throw new BridgeError('Tidak ada ronde Meja Pembohong yang aktif.');
      }
      const scoresByUid: Record<string, number> = {};
      for (const p of players) {
        scoresByUid[p.uid] = p.score ?? 0;
      }
      const expectedClaimId =
        payload.expectedClaimId !== undefined && payload.expectedClaimId !== null
          ? String(payload.expectedClaimId)
          : null;

      const res = resolveMejaChallenge({
        state: room.mejaPembohongState,
        challengerUid: actor.uid,
        pendingClaimCards: serverState.mejaPendingClaimCards ?? [],
        trapSlotByUid: serverState.mejaTrapSlotByUid ?? {},
        playerScoresByUid: scoresByUid,
        expectedClaimId,
      });

      scoreDeltas = res.scoreDeltas;
      saveServerState = { ...serverState, mejaPendingClaimCards: [] };

      if (res.matchFinished && res.roundResult) {
        room.status = 'round_end';
        room.currentMatchRounds = (room.currentMatchRounds ?? 0) + 1;
        room.lastRoundResult = {
          ...res.roundResult,
          roundNumber: room.roundNumber || 1,
          resolvedAtMs: now,
        };
      }
      room.mejaPembohongState = res.nextState;
      room.updatedAt = now;
      pushSys(res.challengeReveal.summary);
      result = {
        wasLie: res.challengeReveal.wasLie,
        hitBullet: res.challengeReveal.hitBullet,
        matchFinished: res.matchFinished,
      };
      break;
    }

    case 'nextMejaPembohongSubRound': {
      if (room.status !== 'playing' || !room.mejaPembohongState || !serverState) {
        throw new BridgeError('Tidak ada ronde Meja Pembohong yang aktif.');
      }
      const mp = room.mejaPembohongState;
      const currUid = mp.currentTurnUid;
      const canAcceptEmpty =
        mp.phase === 'playing' &&
        (mp.handCountByUid[currUid] ?? 0) === 0 &&
        (senderUid === room.hostUid || ownsSeat(senderUid, currUid, playersByUid));

      if (mp.phase === 'challenge_reveal') {
        requireHost(senderUid, room);
      } else if (!canAcceptEmpty) {
        throw new BridgeError('Belum saatnya membagikan tangan kartu baru.');
      }

      const nextSub = startNextMejaSubRound({
        state: mp,
        trapSlotByUid: serverState.mejaTrapSlotByUid ?? {},
      });

      if (nextSub.matchFinished) {
        const scoresByUid: Record<string, number> = {};
        for (const p of players) {
          scoresByUid[p.uid] = p.score ?? 0;
        }
        const leaders = computeMejaScoreLeaders({
          participantUids: mp.participantUids,
          participantNamesByUid: mp.participantNamesByUid,
          playerScoresByUid: scoresByUid,
        });
        const champText =
          leaders.winnerNames.length > 0 ? leaders.winnerNames.join(' & ') : 'Juara';
        const reason = `Meja Pembohong selesai! Pemenang: ${champText}.`;
        const tableLabel = getMejaRankLabel(mp.deckId, mp.tableRank);

        room.status = 'round_end';
        room.currentMatchRounds = (room.currentMatchRounds ?? 0) + 1;
        room.mejaPembohongState = {
          ...nextSub.nextState,
          phase: 'reveal',
          winnerUids: leaders.winnerUids,
          winnerNames: leaders.winnerNames,
        };
        room.lastRoundResult = {
          roundNumber: room.roundNumber || 1,
          winnerTeam: 'pembohong',
          reason,
          locationName: `Meja ${tableLabel}`,
          guessedLocation: null,
          spyUids: leaders.winnerUids,
          spyNames: leaders.winnerNames,
          resolvedAtMs: now,
          scoresApplied: true,
        };
        room.updatedAt = now;
        pushSys(reason);
        result = { matchFinished: true };
        break;
      }

      saveServerState = {
        ...serverState,
        mejaHandsByUid: nextSub.nextHandsByUid,
        mejaPendingClaimCards: [],
      };
      const secUpdates: Record<string, PlayerSecretDoc> = {};
      for (const uid of mp.participantUids) {
        const sec = playerSecretsByUid[uid];
        if (sec) {
          secUpdates[uid] = { ...sec, mejaHand: nextSub.nextHandsByUid[uid] ?? [] };
        }
      }
      upsertSecrets = secUpdates;
      room.mejaPembohongState = nextSub.nextState;
      room.updatedAt = now;
      const rankUpper = getMejaRankLabel(
        nextSub.nextState.deckId,
        nextSub.nextState.tableRank,
      ).toUpperCase();
      pushSys(
        `Tangan #${nextSub.nextState.subRoundNumber} dibuka! Meja: ${rankUpper} · Giliran: ${nextSub.nextState.currentTurnName}.`,
      );
      result = {
        subRoundNumber: nextSub.nextState.subRoundNumber,
        matchFinished: false,
      };
      break;
    }

    // ===================== GAME #10: BOS KAKI LIMA =====================
    case 'updateBosKakiLimaSettings': {
      requireHost(senderUid, room);
      const existing = sanitizeBosKakiLimaSettings(room.bosKakiLimaSettings);
      const incoming =
        payload.settings && typeof payload.settings === 'object'
          ? (payload.settings as Record<string, unknown>)
          : payload;
      const incomingPawns =
        incoming.pawnSelectionByUid && typeof incoming.pawnSelectionByUid === 'object'
          ? (incoming.pawnSelectionByUid as Record<string, 'acak' | 'bakso' | 'kopi' | 'padang' | 'martabak' | 'jamu' | 'sate'>)
          : null;
      room.bosKakiLimaSettings = sanitizeBosKakiLimaSettings({
        ...existing,
        ...incoming,
        pawnSelectionByUid: incomingPawns
          ? { ...(existing.pawnSelectionByUid ?? {}), ...incomingPawns }
          : existing.pawnSelectionByUid,
      });
      room.updatedAt = now;
      break;
    }

    case 'selectBosKakiLimaPawn': {
      if (room.status !== 'lobby') {
        throw new BridgeError(
          'Karakter pion hanya bisa dipilih di Lobi sebelum Tahun 1 dimulai.',
        );
      }
      const actor = resolveActor(senderUid, payload, playersByUid);
      const rawPawn = String(payload.pawnId ?? 'acak');
      const allowed = ['acak', 'bakso', 'kopi', 'padang', 'martabak', 'jamu', 'sate'] as const;
      const nextPawn = (allowed as readonly string[]).includes(rawPawn)
        ? (rawPawn as (typeof allowed)[number])
        : 'acak';
      const existing = sanitizeBosKakiLimaSettings(room.bosKakiLimaSettings);
      room.bosKakiLimaSettings = sanitizeBosKakiLimaSettings({
        ...existing,
        pawnSelectionByUid: {
          ...(existing.pawnSelectionByUid ?? {}),
          [actor.uid]: nextPawn,
        },
      });
      room.updatedAt = now;
      break;
    }

    case 'startBosKakiLimaRound': {
      requireHost(senderUid, room);
      if (room.gameType !== 'bos_kaki_lima') {
        throw new BridgeError('Ruang tidak disetel untuk Bos Kaki Lima.');
      }
      const nextRoundNum = (room.roundNumber ?? 0) + 1;
      const roundId = `r_${now}_${nextRoundNum}`;
      const settings = sanitizeBosKakiLimaSettings(room.bosKakiLimaSettings);
      const bosState = createBosKakiLimaMatch(players, settings);

      saveServerState = {
        roundId,
        roundNumber: nextRoundNum,
        locationName: 'Papan Nusantara Bos Kaki Lima',
        spyUids: [],
        spyNames: [],
        createdAtMs: now,
      };
      room.status = 'playing';
      room.roundNumber = nextRoundNum;
      room.currentRoundId = roundId;
      room.roundEndsAtMs = 0;
      room.firstSpeakerUid = bosState.currentTurnUid;
      room.bosKakiLimaSettings = settings;
      room.bosKakiLimaState = bosState;
      room.activeVote = null;
      room.pendingSpyGuess = null;
      room.lastRoundResult = null;
      room.updatedAt = now;
      pushSys(
        `Bos Kaki Lima dimulai! Tahun 1 · Giliran pertama: ${bosState.currentTurnName}.`,
      );
      result = { roundId, roundNumber: nextRoundNum };
      break;
    }

    case 'rollBosKakiLimaDice': {
      const actor = resolveActor(senderUid, payload, playersByUid);
      if (room.status !== 'playing' || !room.bosKakiLimaState) {
        throw new BridgeError('Permainan Bos Kaki Lima belum dimulai.');
      }
      const nextState = rollBosKakiLimaTurn(room.bosKakiLimaState, actor.uid);
      room.bosKakiLimaState = nextState;
      room.updatedAt = now;
      scoreDeltas = finalizeBosIfGameOver(room, nextState, now, pushSys);
      result = { phase: nextState.phase, currentYear: nextState.currentYear };
      break;
    }

    case 'decideBosKakiLimaTile': {
      const actor = resolveActor(senderUid, payload, playersByUid);
      if (room.status !== 'playing' || !room.bosKakiLimaState) {
        throw new BridgeError('Permainan Bos Kaki Lima belum dimulai.');
      }
      const decision = payload.decision === 'buy' ? 'buy' : 'auction';
      const nextState = decideBosTile(room.bosKakiLimaState, actor.uid, decision);
      room.bosKakiLimaState = nextState;
      room.updatedAt = now;
      scoreDeltas = finalizeBosIfGameOver(room, nextState, now, pushSys);
      result = { phase: nextState.phase };
      break;
    }

    case 'submitBosKakiLimaAuctionBid': {
      const actor = resolveActor(senderUid, payload, playersByUid);
      if (room.status !== 'playing' || !room.bosKakiLimaState) {
        throw new BridgeError('Permainan Bos Kaki Lima belum dimulai.');
      }
      const bidAction = payload.bidAction === 'bid' ? 'bid' : 'pass';
      const amount =
        payload.amount !== undefined && payload.amount !== null
          ? Math.round(Number(payload.amount))
          : undefined;
      const nextState = submitBosPropertyAuctionBid(
        room.bosKakiLimaState,
        actor.uid,
        bidAction,
        amount,
      );
      room.bosKakiLimaState = nextState;
      room.updatedAt = now;
      scoreDeltas = finalizeBosIfGameOver(room, nextState, now, pushSys);
      result = { phase: nextState.phase };
      break;
    }

    case 'resolveBosKakiLimaDetention': {
      const actor = resolveActor(senderUid, payload, playersByUid);
      if (room.status !== 'playing' || !room.bosKakiLimaState) {
        throw new BridgeError('Permainan Bos Kaki Lima belum dimulai.');
      }
      const allowed = [
        'skip_year',
        'pay_fine',
        'use_cucu_presiden',
        'use_tahanan_rumah',
        'try_double',
      ] as const;
      const choice = (allowed as readonly string[]).includes(String(payload.choice ?? ''))
        ? (String(payload.choice) as (typeof allowed)[number])
        : 'skip_year';
      const nextState = resolveBosDetention(room.bosKakiLimaState, actor.uid, choice);
      room.bosKakiLimaState = nextState;
      room.updatedAt = now;
      scoreDeltas = finalizeBosIfGameOver(room, nextState, now, pushSys);
      result = { phase: nextState.phase };
      break;
    }

    case 'chooseBosKakiLimaSakti': {
      const actor = resolveActor(senderUid, payload, playersByUid);
      if (room.status !== 'playing' || !room.bosKakiLimaState) {
        throw new BridgeError('Permainan Bos Kaki Lima belum dimulai.');
      }
      const keep = payload.keep === 'drawn' ? 'drawn' : 'existing';
      const nextState = chooseBosSaktiCard(room.bosKakiLimaState, actor.uid, keep);
      room.bosKakiLimaState = nextState;
      room.updatedAt = now;
      scoreDeltas = finalizeBosIfGameOver(room, nextState, now, pushSys);
      result = { phase: nextState.phase };
      break;
    }

    case 'submitBosKakiLimaSaktiBid': {
      const actor = resolveActor(senderUid, payload, playersByUid);
      if (room.status !== 'playing' || !room.bosKakiLimaState) {
        throw new BridgeError('Permainan Bos Kaki Lima belum dimulai.');
      }
      const bidAction = payload.bidAction === 'bid' ? 'bid' : 'pass';
      const amount =
        payload.amount !== undefined && payload.amount !== null
          ? Math.round(Number(payload.amount))
          : undefined;
      const nextState = submitBosSaktiAuctionBid(
        room.bosKakiLimaState,
        actor.uid,
        bidAction,
        amount,
      );
      room.bosKakiLimaState = nextState;
      room.updatedAt = now;
      scoreDeltas = finalizeBosIfGameOver(room, nextState, now, pushSys);
      result = { phase: nextState.phase };
      break;
    }

    case 'manageBosKakiLimaProperty': {
      const actor = resolveActor(senderUid, payload, playersByUid);
      if (room.status !== 'playing' || !room.bosKakiLimaState) {
        throw new BridgeError('Permainan Bos Kaki Lima belum dimulai.');
      }
      const allowedOps = [
        'upgrade',
        'downgrade',
        'mortgage',
        'unmortgage',
        'settle_debt',
        'declare_bankrupt',
      ] as const;
      const rawOp = String(payload.op ?? '');
      if (!(allowedOps as readonly string[]).includes(rawOp)) {
        throw new BridgeError('Operasi properti tidak valid.');
      }
      const op = rawOp as (typeof allowedOps)[number];
      const tileIndex =
        payload.tileIndex !== undefined && payload.tileIndex !== null
          ? Number(payload.tileIndex)
          : undefined;
      const nextState = manageBosPropertyOrDebt(
        room.bosKakiLimaState,
        actor.uid,
        op,
        tileIndex,
      );
      room.bosKakiLimaState = nextState;
      room.updatedAt = now;
      scoreDeltas = finalizeBosIfGameOver(room, nextState, now, pushSys);
      result = { phase: nextState.phase };
      break;
    }

    case 'proposeBosTrade': {
      const actor = resolveActor(senderUid, payload, playersByUid);
      if (room.status !== 'playing' || !room.bosKakiLimaState) {
        throw new BridgeError('Permainan Bos Kaki Lima belum dimulai.');
      }
      const targetUid = String(payload.targetUid ?? '');
      const offeredCash = Math.round(Number(payload.offeredCash ?? 0));
      const requestedCash = Math.round(Number(payload.requestedCash ?? 0));
      if (!Number.isFinite(offeredCash) || !Number.isFinite(requestedCash)) {
        throw new BridgeError('Nominal kas dagang tidak valid.');
      }
      const offeredTiles = Array.isArray(payload.offeredTileIndices)
        ? payload.offeredTileIndices.map(Number)
        : [];
      const requestedTiles = Array.isArray(payload.requestedTileIndices)
        ? payload.requestedTileIndices.map(Number)
        : [];
      const nextState = proposeBosTrade(
        room.bosKakiLimaState,
        actor.uid,
        targetUid,
        offeredCash,
        offeredTiles,
        requestedCash,
        requestedTiles,
        now,
      );
      room.bosKakiLimaState = nextState;
      room.updatedAt = now;
      result = {
        phase: nextState.phase,
        hasPendingTrade: Boolean(nextState.pendingTrade),
      };
      break;
    }

    case 'respondBosTrade': {
      const actor = resolveActor(senderUid, payload, playersByUid);
      if (room.status !== 'playing' || !room.bosKakiLimaState) {
        throw new BridgeError('Permainan Bos Kaki Lima belum dimulai.');
      }
      const decision = String(payload.decision ?? '');
      if (decision !== 'accept' && decision !== 'reject' && decision !== 'cancel') {
        throw new BridgeError('Keputusan dagang tidak valid.');
      }
      const nextState = respondBosTrade(
        room.bosKakiLimaState,
        actor.uid,
        decision,
      );
      room.bosKakiLimaState = nextState;
      room.updatedAt = now;
      scoreDeltas = finalizeBosIfGameOver(room, nextState, now, pushSys);
      result = { phase: nextState.phase };
      break;
    }

    // ===================== GAME #11: SERIKAT DAGANG =====================
    case 'updateSerikatDagangSettings': {
      requireHost(senderUid, room);
      const existing = sanitizeSerikatDagangSettings(room.serikatDagangSettings);
      const incoming =
        payload.settings && typeof payload.settings === 'object'
          ? (payload.settings as Record<string, unknown>)
          : payload;
      room.serikatDagangSettings = sanitizeSerikatDagangSettings({
        ...existing,
        ...incoming,
      });
      room.updatedAt = now;
      break;
    }

    case 'startSerikatDagangRound': {
      requireHost(senderUid, room);
      if (room.gameType !== 'serikat_dagang') {
        throw new BridgeError('Ruang tidak disetel untuk Serikat Dagang.');
      }
      const activePlayers = filterActivePlayers(players);
      if (activePlayers.length < 2) {
        throw new BridgeError('Serikat Dagang membutuhkan minimal 2 pemain aktif.');
      }
      const nextRoundNum = (room.roundNumber ?? 0) + 1;
      const roundId = `r_${now}_${nextRoundNum}`;
      const settings = sanitizeSerikatDagangSettings(room.serikatDagangSettings);
      const created = createSerikatDagangMatch({
        players: activePlayers,
        settings,
        shuffleFn: shuffleSerikatItems,
      });
      const serikatState = created.state;

      saveServerState = {
        roundId,
        roundNumber: nextRoundNum,
        locationName: 'Kepulauan Serikat Dagang',
        spyUids: [],
        spyNames: [],
        serikatDevDeck: created.devDeck,
        serikatHandsByUid: created.handsByUid,
        createdAtMs: now,
      };
      const secretsByUid: Record<string, PlayerSecretDoc> = {};
      for (const pUid of serikatState.turnOrder) {
        secretsByUid[pUid] = {
          uid: pUid,
          roundId,
          gameType: 'serikat_dagang',
          serikatHand: created.handsByUid[pUid] ?? [],
        };
      }
      replaceRoundSecrets = { roundId, secretsByUid };

      room.status = 'playing';
      room.roundNumber = nextRoundNum;
      room.currentRoundId = roundId;
      room.roundEndsAtMs = 0;
      room.firstSpeakerUid = serikatState.currentTurnUid;
      room.serikatDagangSettings = settings;
      room.serikatDagangState = serikatState;
      room.activeVote = null;
      room.pendingSpyGuess = null;
      room.lastRoundResult = null;
      room.updatedAt = now;
      pushSys(
        `Serikat Dagang dimulai! Giliran pertama: ${serikatState.currentTurnName}.`,
      );
      result = { roundId, roundNumber: nextRoundNum };
      break;
    }

    case 'placeSerikatInitial': {
      const actor = resolveActor(senderUid, payload, playersByUid);
      if (room.status !== 'playing' || !room.serikatDagangState) {
        throw new BridgeError('Permainan Serikat Dagang belum dimulai.');
      }
      const targetId = Math.round(Number(payload.targetId ?? -1));
      const { state: nextState } = placeSerikatInitial({
        state: room.serikatDagangState,
        actorUid: actor.uid,
        targetId,
      });
      room.serikatDagangState = nextState;
      room.updatedAt = now;
      result = { phase: nextState.phase, actionSeq: nextState.actionSeq };
      break;
    }

    case 'rollSerikatDice': {
      const actor = resolveActor(senderUid, payload, playersByUid);
      if (room.status !== 'playing' || !room.serikatDagangState) {
        throw new BridgeError('Permainan Serikat Dagang belum dimulai.');
      }
      const d1 = Math.floor(Math.random() * 6) + 1;
      const d2 = Math.floor(Math.random() * 6) + 1;
      const { state: nextState } = rollSerikatDice({
        state: room.serikatDagangState,
        actorUid: actor.uid,
        dicePair: [d1, d2],
      });
      room.serikatDagangState = nextState;
      room.updatedAt = now;
      result = { phase: nextState.phase, lastRoll: nextState.lastRoll };
      break;
    }

    case 'discardSerikatResources': {
      const actor = resolveActor(senderUid, payload, playersByUid);
      if (room.status !== 'playing' || !room.serikatDagangState) {
        throw new BridgeError('Permainan Serikat Dagang belum dimulai.');
      }
      const discardRaw =
        payload.discard && typeof payload.discard === 'object'
          ? (payload.discard as Partial<Record<SerikatResourceId, number>>)
          : {};
      const { state: nextState } = discardSerikatResources({
        state: room.serikatDagangState,
        actorUid: actor.uid,
        discard: discardRaw,
      });
      room.serikatDagangState = nextState;
      room.updatedAt = now;
      result = { phase: nextState.phase };
      break;
    }

    case 'moveSerikatPirate': {
      const actor = resolveActor(senderUid, payload, playersByUid);
      if (room.status !== 'playing' || !room.serikatDagangState) {
        throw new BridgeError('Permainan Serikat Dagang belum dimulai.');
      }
      const hexIndex = Math.round(Number(payload.hexIndex ?? -1));
      const victimUid =
        typeof payload.victimUid === 'string' && payload.victimUid !== ''
          ? payload.victimUid
          : null;
      const { state: nextState } = moveSerikatPirate({
        state: room.serikatDagangState,
        actorUid: actor.uid,
        hexIndex,
        victimUid,
        pickRandomIndexFn: pickRandomSerikatIndex,
      });
      room.serikatDagangState = nextState;
      room.updatedAt = now;
      result = { phase: nextState.phase };
      break;
    }

    case 'buildSerikatStructure': {
      const actor = resolveActor(senderUid, payload, playersByUid);
      if (room.status !== 'playing' || !room.serikatDagangState) {
        throw new BridgeError('Permainan Serikat Dagang belum dimulai.');
      }
      const rawKind = String(payload.kind ?? '');
      if (rawKind !== 'jalur' && rawKind !== 'kampung' && rawKind !== 'benteng') {
        throw new BridgeError('Jenis bangunan tidak valid.');
      }
      const targetId = Math.round(Number(payload.targetId ?? -1));
      const { state: nextState } = buildSerikatStructure({
        state: room.serikatDagangState,
        actorUid: actor.uid,
        kind: rawKind,
        targetId,
      });
      room.serikatDagangState = nextState;
      room.updatedAt = now;
      scoreDeltas = finalizeSerikatIfGameOver(room, nextState, now, pushSys);
      result = { phase: nextState.phase };
      break;
    }

    case 'tradeSerikatBank': {
      const actor = resolveActor(senderUid, payload, playersByUid);
      if (room.status !== 'playing' || !room.serikatDagangState) {
        throw new BridgeError('Permainan Serikat Dagang belum dimulai.');
      }
      const giveRes = String(payload.giveResource ?? '') as SerikatResourceId;
      const recvRes = String(payload.receiveResource ?? '') as SerikatResourceId;
      const { state: nextState } = tradeSerikatBank({
        state: room.serikatDagangState,
        actorUid: actor.uid,
        giveResource: giveRes,
        receiveResource: recvRes,
      });
      room.serikatDagangState = nextState;
      room.updatedAt = now;
      result = { phase: nextState.phase };
      break;
    }

    case 'proposeSerikatTrade': {
      const actor = resolveActor(senderUid, payload, playersByUid);
      if (room.status !== 'playing' || !room.serikatDagangState) {
        throw new BridgeError('Permainan Serikat Dagang belum dimulai.');
      }
      const targetUid =
        typeof payload.targetUid === 'string' && payload.targetUid !== ''
          ? payload.targetUid
          : null;
      const offerRaw =
        payload.offer && typeof payload.offer === 'object'
          ? (payload.offer as Partial<Record<SerikatResourceId, number>>)
          : {};
      const reqRaw =
        payload.request && typeof payload.request === 'object'
          ? (payload.request as Partial<Record<SerikatResourceId, number>>)
          : {};
      const { state: nextState } = proposeSerikatTrade({
        state: room.serikatDagangState,
        actorUid: actor.uid,
        targetUid,
        offer: offerRaw,
        request: reqRaw,
        nowMs: now,
      });
      room.serikatDagangState = nextState;
      room.updatedAt = now;
      result = { phase: nextState.phase };
      break;
    }

    case 'respondSerikatTrade': {
      const actor = resolveActor(senderUid, payload, playersByUid);
      if (room.status !== 'playing' || !room.serikatDagangState) {
        throw new BridgeError('Permainan Serikat Dagang belum dimulai.');
      }
      const rawDecision = String(payload.decision ?? '');
      if (rawDecision !== 'accept' && rawDecision !== 'reject' && rawDecision !== 'cancel') {
        throw new BridgeError('Keputusan barter tidak valid.');
      }
      const { state: nextState } = respondSerikatTrade({
        state: room.serikatDagangState,
        actorUid: actor.uid,
        decision: rawDecision,
      });
      room.serikatDagangState = nextState;
      room.updatedAt = now;
      result = { phase: nextState.phase };
      break;
    }

    case 'buySerikatCard': {
      const actor = resolveActor(senderUid, payload, playersByUid);
      if (room.status !== 'playing' || !room.serikatDagangState || !serverState) {
        throw new BridgeError('Permainan Serikat Dagang belum dimulai.');
      }
      const out = buySerikatCard({
        state: room.serikatDagangState,
        devDeck: serverState.serikatDevDeck ?? [],
        handsByUid: serverState.serikatHandsByUid ?? {},
        actorUid: actor.uid,
      });
      saveServerState = {
        ...serverState,
        serikatDevDeck: out.devDeck,
        serikatHandsByUid: out.handsByUid,
      };
      const existingSec = playerSecretsByUid[actor.uid];
      upsertSecrets = {
        [actor.uid]: {
          ...(existingSec ?? { uid: actor.uid, roundId: currentRoundId, gameType: 'serikat_dagang' }),
          gameType: 'serikat_dagang',
          serikatHand: out.handsByUid[actor.uid] ?? [],
        },
      };
      room.serikatDagangState = out.state;
      room.updatedAt = now;
      scoreDeltas = finalizeSerikatIfGameOver(room, out.state, now, pushSys);
      result = { phase: out.state.phase, devDeckRemaining: out.state.devDeckRemaining };
      break;
    }

    case 'playSerikatCard': {
      const actor = resolveActor(senderUid, payload, playersByUid);
      if (room.status !== 'playing' || !room.serikatDagangState || !serverState) {
        throw new BridgeError('Permainan Serikat Dagang belum dimulai.');
      }
      const cardId = String(payload.cardId ?? '');
      const res =
        typeof payload.resource === 'string' && payload.resource !== ''
          ? (payload.resource as SerikatResourceId)
          : undefined;
      const res2 =
        typeof payload.secondResource === 'string' && payload.secondResource !== ''
          ? (payload.secondResource as SerikatResourceId)
          : undefined;
      const out = playSerikatCard({
        state: room.serikatDagangState,
        handsByUid: serverState.serikatHandsByUid ?? {},
        actorUid: actor.uid,
        cardId,
        resource: res,
        secondResource: res2,
      });
      saveServerState = {
        ...serverState,
        serikatHandsByUid: out.handsByUid,
      };
      const existingSec = playerSecretsByUid[actor.uid];
      upsertSecrets = {
        [actor.uid]: {
          ...(existingSec ?? { uid: actor.uid, roundId: currentRoundId, gameType: 'serikat_dagang' }),
          gameType: 'serikat_dagang',
          serikatHand: out.handsByUid[actor.uid] ?? [],
        },
      };
      room.serikatDagangState = out.state;
      room.updatedAt = now;
      scoreDeltas = finalizeSerikatIfGameOver(room, out.state, now, pushSys);
      result = { phase: out.state.phase };
      break;
    }

    case 'endSerikatTurn': {
      const actor = resolveActor(senderUid, payload, playersByUid);
      if (room.status !== 'playing' || !room.serikatDagangState) {
        throw new BridgeError('Permainan Serikat Dagang belum dimulai.');
      }
      const { state: nextState } = endSerikatTurn({
        state: room.serikatDagangState,
        actorUid: actor.uid,
      });
      room.serikatDagangState = nextState;
      room.updatedAt = now;
      result = { phase: nextState.phase, turnNumber: nextState.turnNumber };
      break;
    }

    // ===================== RETURN TO LOBBY =====================
    case 'returnRoomToLobby':
    case 'returnKataKataToLobby':
    case 'returnSatuFrekuensiToLobby':
    case 'returnFaktaHariIniToLobby':
    case 'returnPelukisToLobby':
    case 'returnMalamSilumanToLobby':
    case 'returnUlarTanggaToLobby':
    case 'returnCumaBercandaToLobby':
    case 'returnMejaPembohongToLobby':
    case 'returnBosKakiLimaToLobby':
    case 'returnSerikatDagangToLobby': {
      requireHost(senderUid, room);
      room.status = 'lobby';
      room.activeVote = null;
      room.pendingSpyGuess = null;
      room.eliminatedUids = [];
      room.eliminationLog = [];
      room.frequencyState = null;
      room.faktaState = null;
      room.lukisanState = null;
      room.malamSilumanState = null;
      room.ularTanggaState = null;
      room.cumaBercandaState = null;
      room.mejaPembohongState = null;
      room.bosKakiLimaState = null;
      room.serikatDagangState = null;
      room.updatedAt = now;
      break;
    }

    // ===================== SESSION PLATFORM & RECAP =====================
    case 'switchRoomGameType': {
      requireHost(senderUid, room);
      if (room.status !== 'lobby' && room.status !== 'round_end') {
        throw new BridgeError(
          'Selesaikan atau kembali ke lobi terlebih dahulu sebelum ganti game.',
        );
      }
      const rawNextGame = String(payload.nextGameType ?? '');
      if (!isAllowedGameType(rawNextGame)) {
        throw new BridgeError('Jenis permainan tidak valid.');
      }

      const existingCompleted = [...(room.completedGames ?? [])];
      const rec = finalizeCompletedGameRecord({
        matchIndex: existingCompleted.length + 1,
        gameType: room.gameType,
        roundsPlayed: room.currentMatchRounds ?? 0,
        players,
        finishedAtMs: now,
      });
      if (rec) {
        existingCompleted.push(rec);
        recordedMatch = rec;
      }

      const nextGameType: GameType = rawNextGame;
      resetAllScores = true;
      room.gameType = nextGameType;
      room.status = 'lobby';
      room.roundNumber = 0;
      room.currentMatchRounds = 0;
      room.currentRoundId = '';
      room.roundEndsAtMs = 0;
      room.firstSpeakerUid = '';
      room.enabledPacks = getDefaultPacksForGame(nextGameType);
      room.selectedLocationNames = [];
      room.eliminatedUids = [];
      room.eliminationLog = [];
      room.frequencyState = null;
      room.faktaState = null;
      room.lukisanState = null;
      room.malamSilumanState = null;
      room.ularTanggaState = null;
      room.cumaBercandaState = null;
      room.mejaPembohongState = null;
      room.bosKakiLimaState = null;
      room.serikatDagangState = null;
      room.activeVote = null;
      room.pendingSpyGuess = null;
      room.lastRoundResult = null;
      room.completedGames = existingCompleted;
      room.activeRecap = null;
      room.updatedAt = now;
      pushSys('Host mengganti permainan di ruang. Skor dimulai dari 0.');
      result = { recordedPreviousMatch: rec !== null };
      break;
    }

    case 'openSessionRecap': {
      requireHost(senderUid, room);
      if (room.status !== 'lobby' && room.status !== 'round_end') {
        throw new BridgeError(
          'Rekap Permainan hanya bisa dibuka di Lobi atau setelah ronde selesai.',
        );
      }
      const completedGames = [...(room.completedGames ?? [])];
      const recCurrent = finalizeCompletedGameRecord({
        matchIndex: completedGames.length + 1,
        gameType: room.gameType,
        roundsPlayed: room.currentMatchRounds ?? 0,
        players,
        finishedAtMs: now,
      });
      if (recCurrent) {
        completedGames.push(recCurrent);
        recordedMatch = recCurrent;
        resetAllScores = true;
      }
      if (completedGames.length === 0) {
        throw new BridgeError('Belum ada ronde yang selesai untuk direkap.');
      }

      const recap = buildSessionRecap({
        completedGames,
        players,
        generatedAtMs: now,
      });
      room.status = 'lobby';
      room.currentMatchRounds = 0;
      room.completedGames = completedGames;
      room.activeRecap = recap;
      room.updatedAt = now;
      pushSys('Rekap Permainan dibuka untuk seluruh layar!');
      result = { recapId: recap.recapId };
      break;
    }

    case 'closeSessionRecap': {
      requireHost(senderUid, room);
      room.activeRecap = null;
      room.updatedAt = now;
      break;
    }

    case 'submitSuitDuelPick': {
      const actor = resolveActor(senderUid, payload, playersByUid);
      const recap = room.activeRecap;
      const duel = recap?.tiebreakerDuel;
      if (!recap || !duel || duel.status !== 'picking') {
        throw new BridgeError('Duel Suit sedang tidak menerima pilihan.');
      }
      if (!duel.duelistUids.includes(actor.uid)) {
        throw new BridgeError('Kamu bukan peserta Duel Suit ini.', 403);
      }
      const rawPick = String(payload.pick ?? '');
      if (rawPick !== 'batu' && rawPick !== 'gunting' && rawPick !== 'kertas') {
        throw new BridgeError('Pilihan Suit tidak valid.');
      }
      const pick = rawPick as SuitPick;
      const scopeKey = `${duel.duelId}_c${duel.clashNumber}`;
      upsertSubmissions = [
        { kind: 'suit_pick', scopeKey, uid: actor.uid, value: pick },
      ];
      submissions[actor.uid] = pick;
      const picksMap: Record<string, SuitPick> = {};
      for (const [u, v] of Object.entries(submissions)) {
        if (v === 'batu' || v === 'gunting' || v === 'kertas') {
          picksMap[u] = v;
        }
      }
      const submitted = duel.duelistUids.filter((u: string) => u in picksMap);

      if (submitted.length < duel.duelistUids.length) {
        recap.tiebreakerDuel = { ...duel, submittedUids: submitted };
        room.updatedAt = now;
        result = { allSubmitted: false };
        break;
      }

      const evaluated = evaluateSuitClash({ duel, picksByUid: picksMap });
      const finished = evaluated.status === 'finished';
      recap.tiebreakerDuel = evaluated;
      if (finished) {
        recap.mvpUids = evaluated.championUids;
        recap.mvpNames = evaluated.championUids.map(
          (u) => evaluated.duelistNames[u] ?? 'MVP',
        );
        recap.resolvedBy = 'suit_duel';
      }
      room.updatedAt = now;
      result = { allSubmitted: true, finished };
      break;
    }

    case 'advanceSuitDuelClash': {
      requireHost(senderUid, room);
      const recap = room.activeRecap;
      const duel = recap?.tiebreakerDuel;
      if (!recap || !duel || duel.status !== 'clash_reveal') {
        throw new BridgeError('Tidak dapat melanjutkan bentrok Suit saat ini.');
      }
      recap.tiebreakerDuel = {
        ...duel,
        status: 'picking',
        clashNumber: duel.clashNumber + 1,
        submittedUids: [],
        lastClash: null,
      };
      room.updatedAt = now;
      break;
    }

    default:
      throw new BridgeError(`Aksi tidak dikenal: ${action}`, 400);
  }

  return {
    ok: true,
    room,
    saveServerState: saveServerState ?? null,
    replaceRoundSecrets: replaceRoundSecrets ?? null,
    upsertSecrets: upsertSecrets ?? null,
    upsertSubmissions: upsertSubmissions ?? null,
    scoreDeltas: scoreDeltas ?? null,
    resetAllScores,
    insertNumpangPlayer: insertNumpangPlayer ?? null,
    deletePlayerUids: deletePlayerUids ?? null,
    updatePlayers: updatePlayers.length > 0 ? updatePlayers : null,
    recordedMatch: recordedMatch ?? null,
    systemMessages,
    result,
  };
}
