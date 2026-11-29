import type {
  BercandaAnswerCard,
  BercandaPromptCard,
  BercandaSentenceEntry,
  CumaBercandaSettings,
  CumaBercandaState,
  CumaBercandaVoteKind,
  CustomBercandaCard,
  CustomBercandaPrompt,
  PlayerSecretDoc,
  RoomPlayerDoc,
  RoundResult,
  ServerRoundStateDoc,
} from '../types';
import { filterActivePlayers } from '../session/engine';
import { castUpvoteBallot, evaluateUpvoteRound, type UpvoteTargetMeta } from '../voting/upvote';
import {
  BERCANDA_PLAY_MODES,
  BUILTIN_BERCANDA_PROMPTS_ID,
  BUILTIN_BERCANDA_WORDS_ID,
  createDiySlotCard,
  mergeBercandaPromptPool,
  mergeBercandaWordPool,
  sanitizeCumaBercandaSettings,
  sanitizeDiyCustomText,
  splitPromptWithAnswer,
} from './packs';

export const BERCANDA_SYSTEM_GHOST_UID = '__system__';
export const BERCANDA_SYSTEM_GHOST_NAME = 'Kartu Acak Sistem';

export interface CumaBercandaRoundSetup {
  roundId: string;
  roundNumber: number;
  cumaBercandaState: CumaBercandaState;
  serverState: ServerRoundStateDoc;
  secretsByUid: Record<string, PlayerSecretDoc>;
}

function defaultShuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function drawNextFromPool<T extends { id: string }>(params: {
  deckIds: string[];
  poolById: Map<string, T>;
  allPoolIds: string[];
  excludedIds: Set<string>;
  fallbackCard: T;
  shuffle: <U>(arr: U[]) => U[];
}): { card: T; nextDeckIds: string[] } {
  let queue = [...params.deckIds];
  while (queue.length > 0) {
    const candidateId = queue.shift()!;
    if (params.excludedIds.has(candidateId)) continue;
    const card = params.poolById.get(candidateId);
    if (card) {
      params.excludedIds.add(candidateId);
      return { card, nextDeckIds: queue };
    }
  }

  const refillIds = params.shuffle(
    params.allPoolIds.filter((id) => !params.excludedIds.has(id)),
  );
  queue = refillIds.length > 0 ? refillIds : params.shuffle([...params.allPoolIds]);

  const fallbackId = queue.shift();
  const card = (fallbackId ? params.poolById.get(fallbackId) : undefined) ?? params.fallbackCard;
  params.excludedIds.add(card.id);
  return { card, nextDeckIds: queue };
}

/**
 * Starts a Cuma Bercanda Word-Card round:
 * - Enforces >= 2 active (non-BRB) players.
 * - Deals 1 public single-blank Sentence Prompt Card (`_____`) displayed on ALL screens.
 * - Deals each active player's hand matching the chosen Playmode:
 *   - `'standar'`: 5 System Word Cards + 3 Blank DIY Cards (8 total)
 *   - `'cepat'`:   5 System Word Cards + 0 DIY (5 total)
 *   - `'gila'`:    0 System + 8 Blank DIY Cards (8 total)
 * - Carries over unplayed System Word Cards from previous rounds in `'standar'`/`'cepat'` and tops up.
 * - Preserves `goldenUsedByUid` across rounds in the same match session.
 */
export function createCumaBercandaRound(params: {
  players: RoomPlayerDoc[];
  roundNumber: number;
  enabledPacks: string[];
  customPrompts?: CustomBercandaPrompt[];
  customCards?: CustomBercandaCard[];
  settings?: Partial<CumaBercandaSettings> | null;
  previousHandsByUid?: Record<string, BercandaAnswerCard[]>;
  previousPromptDeckIds?: string[];
  previousWordDeckIds?: string[];
  previousGoldenUsedByUid?: string[];
  roundId?: string;
  shuffle?: <T>(items: T[]) => T[];
}): CumaBercandaRoundSetup {
  const activePlayers = filterActivePlayers(params.players);
  if (activePlayers.length < 2) {
    throw new Error('Cuma Bercanda membutuhkan minimal 2 pemain aktif (tidak BRB)!');
  }

  const shuffle = params.shuffle ?? defaultShuffle;
  const settings = sanitizeCumaBercandaSettings(params.settings);
  const modeMeta = BERCANDA_PLAY_MODES[settings.playMode];
  const roundId = params.roundId ?? `round_${params.roundNumber}_${Date.now()}`;

  // 1. Prompt Deck & Draw 1 Sentence Prompt Card
  const promptPool = mergeBercandaPromptPool(params.enabledPacks, params.customPrompts ?? []);
  const promptPoolById = new Map<string, BercandaPromptCard>(promptPool.map((p) => [p.id, p]));
  const allPromptIds = promptPool.map((p) => p.id);
  const promptExcluded = new Set<string>();
  const initialPromptDeck =
    Array.isArray(params.previousPromptDeckIds) && params.previousPromptDeckIds.length > 0
      ? params.previousPromptDeckIds.filter((id) => promptPoolById.has(id))
      : shuffle(allPromptIds);

  const drawnPrompt = drawNextFromPool({
    deckIds: initialPromptDeck,
    poolById: promptPoolById,
    allPoolIds: allPromptIds,
    excludedIds: promptExcluded,
    fallbackCard: BUILTIN_BERCANDA_PROMPTS_ID[0],
    shuffle,
  });

  // 2. Word Deck & Player Hands (preserve unused System cards, replenish per playMode recipe)
  const wordPool = mergeBercandaWordPool(params.enabledPacks, params.customCards ?? []);
  const wordPoolById = new Map<string, BercandaAnswerCard>(wordPool.map((c) => [c.id, c]));
  const allWordIds = wordPool.map((c) => c.id);
  const excludedWordIds = new Set<string>();
  const handsByUid: Record<string, BercandaAnswerCard[]> = {};

  for (const player of activePlayers) {
    const prevHand = params.previousHandsByUid?.[player.uid] ?? [];
    const survivingSystem: BercandaAnswerCard[] = [];
    for (const c of prevHand) {
      if (
        c.kind === 'system' &&
        wordPoolById.has(c.id) &&
        !excludedWordIds.has(c.id) &&
        survivingSystem.length < modeMeta.systemCount
      ) {
        survivingSystem.push(wordPoolById.get(c.id)!);
        excludedWordIds.add(c.id);
      }
    }
    handsByUid[player.uid] = survivingSystem;
  }

  let wordDeckIds =
    Array.isArray(params.previousWordDeckIds) && params.previousWordDeckIds.length > 0
      ? params.previousWordDeckIds.filter((id) => wordPoolById.has(id) && !excludedWordIds.has(id))
      : shuffle(allWordIds.filter((id) => !excludedWordIds.has(id)));

  for (const player of activePlayers) {
    const hand = handsByUid[player.uid];
    while (hand.length < modeMeta.systemCount) {
      const drawn = drawNextFromPool({
        deckIds: wordDeckIds,
        poolById: wordPoolById,
        allPoolIds: allWordIds,
        excludedIds: excludedWordIds,
        fallbackCard: BUILTIN_BERCANDA_WORDS_ID[0],
        shuffle,
      });
      wordDeckIds = drawn.nextDeckIds;
      hand.push(drawn.card);
    }

    // Append fresh DIY slots for this round per recipe
    for (let i = 0; i < modeMeta.diyCount; i++) {
      hand.push(createDiySlotCard(params.roundNumber, player.uid, i));
    }
  }

  const participantUids = activePlayers.map((p) => p.uid);
  const participantNamesByUid: Record<string, string> = {};
  for (const p of activePlayers) {
    participantNamesByUid[p.uid] = p.displayName;
  }

  const secretsByUid: Record<string, PlayerSecretDoc> = {};
  for (const p of activePlayers) {
    secretsByUid[p.uid] = {
      uid: p.uid,
      roundId,
      gameType: 'cuma_bercanda',
      bercandaHand: handsByUid[p.uid],
      bercandaOwnedEntryId: null,
      bercandaSubmittedCardId: null,
      createdAt: Date.now(),
    };
  }

  const goldenUsedByUid = Array.from(new Set(params.previousGoldenUsedByUid ?? [])).filter(
    (uid) => participantUids.includes(uid) || params.players.some((p) => p.uid === uid),
  );

  const cumaBercandaState: CumaBercandaState = {
    phase: 'picking',
    playMode: settings.playMode,
    allowGoldenUpvote: settings.allowGoldenUpvote,
    allowSystemGhost: settings.allowSystemGhost,
    promptCard: drawnPrompt.card,
    participantUids,
    participantNamesByUid,
    submittedUids: [],
    mulliganUsedUids: [],
    votedUids: [],
    goldenUsedByUid,
    entries: [],
    winnerEntryIds: [],
    votesByUid: {},
  };

  const serverState: ServerRoundStateDoc = {
    roundId,
    roundNumber: params.roundNumber,
    locationName: 'Cuma Bercanda',
    spyUids: [],
    spyNames: [],
    bercandaHandsByUid: handsByUid,
    bercandaPromptDeckIds: drawnPrompt.nextDeckIds,
    bercandaWordDeckIds: wordDeckIds,
    bercandaEntriesMeta: {},
    createdAtMs: Date.now(),
  };

  return {
    roundId,
    roundNumber: params.roundNumber,
    cumaBercandaState,
    serverState,
    secretsByUid,
  };
}

/**
 * 1x per round System Word Card Mulligan (allowed in 'standar' and 'cepat' modes).
 */
export function mulliganCumaBercandaSystemCards(params: {
  state: CumaBercandaState;
  uid: string;
  cardIds: string[];
  currentHand: BercandaAnswerCard[];
  enabledPacks: string[];
  customCards?: CustomBercandaCard[];
  wordDeckIds?: string[];
  shuffle?: <T>(items: T[]) => T[];
}): {
  nextHand: BercandaAnswerCard[];
  nextWordDeckIds: string[];
  nextMulliganUsedUids: string[];
  swappedCount: number;
} {
  if (params.state.phase !== 'picking') {
    throw new Error('Tukar kartu hanya dapat dilakukan saat fase memilih kartu.');
  }
  if (params.state.playMode === 'gila') {
    throw new Error('Mode Gila hanya berisi kartu DIY dan tidak mendukung tukar kartu sistem.');
  }
  if (!params.state.participantUids.includes(params.uid)) {
    throw new Error('Hanya pemain aktif ronde ini yang bisa menukar kartu.');
  }
  if (params.state.submittedUids.includes(params.uid)) {
    throw new Error('Tidak bisa menukar kartu setelah mengirim jawaban.');
  }
  if (params.state.mulliganUsedUids.includes(params.uid)) {
    throw new Error('Jatah Tukar Kartu Sistem (1x per ronde) sudah terpakai.');
  }

  const targetIds = Array.from(new Set(params.cardIds.filter(Boolean)));
  if (targetIds.length === 0) {
    throw new Error('Pilih minimal 1 kartu sistem untuk ditukar.');
  }

  const shuffle = params.shuffle ?? defaultShuffle;
  const wordPool = mergeBercandaWordPool(params.enabledPacks, params.customCards ?? []);
  const wordPoolById = new Map<string, BercandaAnswerCard>(wordPool.map((c) => [c.id, c]));
  const allWordIds = wordPool.map((c) => c.id);

  const handMap = new Map(params.currentHand.map((c) => [c.id, c]));
  for (const tid of targetIds) {
    const card = handMap.get(tid);
    if (!card) {
      throw new Error('Kartu yang dipilih untuk ditukar tidak ditemukan di tanganmu.');
    }
    if (card.kind !== 'system') {
      throw new Error('Hanya Kartu Sistem yang bisa ditukar—Kartu DIY bisa langsung kamu tulis bebas.');
    }
  }

  // Keep existing un-swapped cards and exclude swapped IDs from immediate redraw
  const excludedIds = new Set<string>(params.currentHand.map((c) => c.id));
  let queue = (params.wordDeckIds ?? []).filter(
    (id) => wordPoolById.has(id) && !excludedIds.has(id),
  );

  const swapSet = new Set(targetIds);
  const nextHand: BercandaAnswerCard[] = [];
  for (const card of params.currentHand) {
    if (swapSet.has(card.id)) {
      const drawn = drawNextFromPool({
        deckIds: queue,
        poolById: wordPoolById,
        allPoolIds: allWordIds,
        excludedIds,
        fallbackCard: BUILTIN_BERCANDA_WORDS_ID[0],
        shuffle,
      });
      queue = drawn.nextDeckIds;
      nextHand.push(drawn.card);
    } else {
      nextHand.push(card);
    }
  }

  return {
    nextHand,
    nextWordDeckIds: queue,
    nextMulliganUsedUids: [...params.state.mulliganUsedUids, params.uid],
    swappedCount: targetIds.length,
  };
}

/**
 * Validates and locks a player's submitted Word Card or custom DIY Card answer.
 * - Rejects DIY spoofing on `'system'` card IDs.
 * - Enforces 2..60 clean characters on `'diy'` slots.
 */
export function submitCumaBercandaAnswer(params: {
  state: CumaBercandaState;
  uid: string;
  cardId: string;
  customText?: string;
  currentHand: BercandaAnswerCard[];
}): {
  chosenCard: BercandaAnswerCard;
  nextHand: BercandaAnswerCard[];
  nextSubmittedUids: string[];
  allSubmitted: boolean;
} {
  if (params.state.phase !== 'picking') {
    throw new Error('Fase pemilihan kartu sudah ditutup.');
  }
  if (!params.state.participantUids.includes(params.uid)) {
    throw new Error('Hanya pemain aktif ronde ini yang bisa mengirim jawaban.');
  }
  if (params.state.submittedUids.includes(params.uid)) {
    throw new Error('Kamu sudah mengirim jawaban untuk ronde ini.');
  }

  const cardIdx = params.currentHand.findIndex((c) => c.id === params.cardId);
  if (cardIdx < 0) {
    throw new Error('Kartu pilihan tidak ditemukan di tanganmu.');
  }

  const rawCard = params.currentHand[cardIdx];
  let chosenCard: BercandaAnswerCard;
  if (rawCard.kind === 'diy') {
    const cleanText = sanitizeDiyCustomText(params.customText ?? '');
    chosenCard = {
      ...rawCard,
      text: cleanText,
    };
  } else {
    chosenCard = rawCard;
  }

  const nextHand = params.currentHand.filter((_, idx) => idx !== cardIdx);
  const nextSubmittedUids = [...params.state.submittedUids, params.uid];
  const allSubmitted = params.state.participantUids.every((id) =>
    nextSubmittedUids.includes(id),
  );

  return {
    chosenCard,
    nextHand,
    nextSubmittedUids,
    allSubmitted,
  };
}

/**
 * Transitions the `picking` phase into anonymous `voting`:
 * - Shuffles collected submissions so table position never hints at authorship.
 * - Automatically appends 1 anonymous System Ghost Word Card (`__system__`) when
 *   there are < 3 active players OR Host enabled `allowSystemGhost`.
 * - Strips `authorUid`, `authorName`, `answerKind`, and `isSystemGhost` from public
 *   `entries` during `'voting'` so System vs DIY cards are visually indistinguishable!
 */
export function transitionCumaBercandaToVoting(params: {
  state: CumaBercandaState;
  submissionsByUid: Record<string, BercandaAnswerCard>;
  ghostPool?: BercandaAnswerCard[];
  ghostDeckIds?: string[];
  shuffle?: <T>(items: T[]) => T[];
}): {
  nextState: CumaBercandaState;
  entriesMeta: Record<
    string,
    { entryId: string; authorUid: string; authorName: string; answerCard: BercandaAnswerCard }
  >;
  ownedEntryIdsByUid: Record<string, string>;
  nextWordDeckIds?: string[];
} {
  const { state, submissionsByUid } = params;
  const shuffle = params.shuffle ?? defaultShuffle;

  const submittedPairs: Array<{ uid: string; name: string; card: BercandaAnswerCard }> =
    Object.entries(submissionsByUid)
      .filter(([uid]) => state.participantUids.includes(uid))
      .map(([uid, card]) => ({
        uid,
        name: state.participantNamesByUid[uid] ?? 'Pemain',
        card,
      }));

  if (submittedPairs.length === 0) {
    throw new Error('Belum ada pemain yang mengirim kartu jawaban!');
  }

  const shouldInjectGhost =
    state.participantUids.length < 3 || Boolean(state.allowSystemGhost);
  let nextWordDeckIds: string[] | undefined = params.ghostDeckIds
    ? [...params.ghostDeckIds]
    : undefined;

  if (shouldInjectGhost) {
    const usedTexts = new Set(submittedPairs.map((p) => p.card.text.toLowerCase()));
    const pool =
      params.ghostPool && params.ghostPool.length > 0
        ? params.ghostPool
        : BUILTIN_BERCANDA_WORDS_ID;
    const poolById = new Map(pool.map((c) => [c.id, c]));
    const allIds = pool.map((c) => c.id);
    const excluded = new Set<string>(
      submittedPairs.map((p) => p.card.id),
    );

    const candidateQueue =
      nextWordDeckIds && nextWordDeckIds.length > 0 ? nextWordDeckIds : shuffle([...allIds]);
    let drawn = drawNextFromPool({
      deckIds: candidateQueue,
      poolById,
      allPoolIds: allIds,
      excludedIds: excluded,
      fallbackCard: BUILTIN_BERCANDA_WORDS_ID[0],
      shuffle,
    });
    if (usedTexts.has(drawn.card.text.toLowerCase())) {
      const alt = pool.find((c) => !usedTexts.has(c.text.toLowerCase()));
      if (alt) {
        drawn = { card: alt, nextDeckIds: drawn.nextDeckIds };
      }
    }
    nextWordDeckIds = drawn.nextDeckIds;
    submittedPairs.push({
      uid: BERCANDA_SYSTEM_GHOST_UID,
      name: BERCANDA_SYSTEM_GHOST_NAME,
      card: {
        ...drawn.card,
        kind: 'system',
      },
    });
  }

  const shuffledPairs = shuffle(submittedPairs);
  const entries: BercandaSentenceEntry[] = [];
  const entriesMeta: Record<
    string,
    { entryId: string; authorUid: string; authorName: string; answerCard: BercandaAnswerCard }
  > = {};
  const ownedEntryIdsByUid: Record<string, string> = {};

  shuffledPairs.forEach((item, index) => {
    const entryId = `sentence_${index + 1}`;
    const completedParts = splitPromptWithAnswer(state.promptCard.prompt, item.card.text);
    entries.push({
      entryId,
      answerText: item.card.text,
      completedParts,
      answerKind: null,
      authorUid: null,
      authorName: null,
      standardVoterUids: [],
      goldenVoterUids: [],
      totalPoints: 0,
    });
    entriesMeta[entryId] = {
      entryId,
      authorUid: item.uid,
      authorName: item.name,
      answerCard: item.card,
    };
    if (item.uid !== BERCANDA_SYSTEM_GHOST_UID) {
      ownedEntryIdsByUid[item.uid] = entryId;
    }
  });

  const nextState: CumaBercandaState = {
    ...state,
    phase: 'voting',
    entries,
    votedUids: [],
    winnerEntryIds: [],
    votesByUid: {},
  };

  return {
    nextState,
    entriesMeta,
    ownedEntryIdsByUid,
    ...(nextWordDeckIds ? { nextWordDeckIds } : {}),
  };
}

/**
 * Records a player's upvote (+1 standard, +3 once-per-session golden, or skip)
 * during `voting` phase via the reusable upvote module.
 */
export function castCumaBercandaUpvote(params: {
  state: CumaBercandaState;
  entriesMeta: Record<string, UpvoteTargetMeta>;
  voterUid: string;
  voterName: string;
  kind: CumaBercandaVoteKind;
  targetEntryId: string | null;
}): {
  nextState: CumaBercandaState;
  allParticipantsVoted: boolean;
} {
  if (params.state.phase !== 'voting') {
    throw new Error('Voting upvote hanya dibuka saat semua kalimat siap dinilai.');
  }

  const result = castUpvoteBallot({
    voterUid: params.voterUid,
    voterName: params.voterName,
    kind: params.kind,
    targetEntryId: params.targetEntryId,
    participantUids: params.state.participantUids,
    entriesById: params.entriesMeta,
    votesByUid: params.state.votesByUid ?? {},
    goldenUsedByUid: params.state.goldenUsedByUid,
    allowGoldenUpvote: params.state.allowGoldenUpvote,
  });

  const nextState: CumaBercandaState = {
    ...params.state,
    votedUids: Object.keys(result.nextVotesByUid),
    goldenUsedByUid: result.nextGoldenUsedByUid,
    votesByUid: result.nextVotesByUid,
  };

  return {
    nextState,
    allParticipantsVoted: result.allParticipantsVoted,
  };
}

/**
 * Reveals sentence authors & card types (`system` vs `diy` + System Ghost),
 * tallies all upvotes, strips `'__system__'` from player `scoreDeltas`,
 * and builds the RoundResult banner.
 */
export function finalizeCumaBercandaReveal(params: {
  state: CumaBercandaState;
  entriesMeta: Record<
    string,
    { entryId: string; authorUid: string; authorName: string; answerCard: BercandaAnswerCard }
  >;
  roundNumber: number;
  resolvedAtMs?: number;
}): {
  nextState: CumaBercandaState;
  scoreDeltas: Record<string, number>;
  roundResult: RoundResult;
} {
  const entriesList = Object.values(params.entriesMeta);
  const summary = evaluateUpvoteRound({
    entries: entriesList.map((e) => ({ entryId: e.entryId, authorUid: e.authorUid })),
    votesByUid: params.state.votesByUid ?? {},
  });

  // Never credit virtual '__system__' ghost to real player scoreboards
  const playerScoreDeltas: Record<string, number> = {};
  for (const [uid, delta] of Object.entries(summary.scoreDeltas)) {
    if (uid !== BERCANDA_SYSTEM_GHOST_UID && delta > 0) {
      playerScoreDeltas[uid] = delta;
    }
  }

  const revealedEntries: BercandaSentenceEntry[] = params.state.entries
    .map((entry) => {
      const meta = params.entriesMeta[entry.entryId];
      const tally = summary.entryTallies[entry.entryId];
      const isGhost = meta?.authorUid === BERCANDA_SYSTEM_GHOST_UID;
      return {
        entryId: entry.entryId,
        answerText: entry.answerText,
        completedParts: entry.completedParts,
        answerKind: meta?.answerCard.kind ?? 'system',
        isSystemGhost: isGhost,
        authorUid: meta?.authorUid ?? null,
        authorName: meta?.authorName ?? 'Pemain',
        standardVoterUids: tally?.standardVoterUids ?? [],
        goldenVoterUids: tally?.goldenVoterUids ?? [],
        totalPoints: tally?.totalPoints ?? 0,
      };
    })
    .sort((a, b) => b.totalPoints - a.totalPoints);

  const realWinnerUids = summary.winnerAuthorUids.filter(
    (uid) => uid !== BERCANDA_SYSTEM_GHOST_UID,
  );
  const systemWon = summary.winnerAuthorUids.includes(BERCANDA_SYSTEM_GHOST_UID);
  const winnerDisplayNames = summary.winnerAuthorUids.map((uid) =>
    uid === BERCANDA_SYSTEM_GHOST_UID
      ? BERCANDA_SYSTEM_GHOST_NAME
      : (params.state.participantNamesByUid[uid] ?? 'Pemain'),
  );

  let reason = 'Ronde selesai tanpa ada poin upvote yang masuk.';
  if (summary.maxPoints > 0 && winnerDisplayNames.length > 0) {
    if (systemWon && realWinnerUids.length === 0) {
      reason = `${BERCANDA_SYSTEM_GHOST_NAME} mencuri mahkota ronde ini dengan +${summary.maxPoints} poin upvote!`;
    } else {
      reason = `${winnerDisplayNames.join(' & ')} mencetak kalimat terlucu dengan +${summary.maxPoints} poin upvote!`;
    }
  }

  const nextState: CumaBercandaState = {
    ...params.state,
    phase: 'reveal',
    entries: revealedEntries,
    winnerEntryIds: summary.winnerEntryIds,
  };

  const promptSnippet = params.state.promptCard.prompt.replace(/\s+/g, ' ').slice(0, 40);
  const roundResult: RoundResult = {
    roundNumber: params.roundNumber,
    winnerTeam: 'komikus',
    reason,
    locationName: `${promptSnippet}…`,
    guessedLocation: null,
    spyUids: realWinnerUids,
    spyNames: winnerDisplayNames,
    resolvedAtMs: params.resolvedAtMs ?? Date.now(),
    scoresApplied: true,
  };

  return {
    nextState,
    scoreDeltas: playerScoreDeltas,
    roundResult,
  };
}
