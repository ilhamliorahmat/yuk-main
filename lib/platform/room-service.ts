'use client';

import { sanitizeMalamSilumanSettings } from '@/lib/games/malam-siluman/engine';
import { sanitizeCumaBercandaSettings } from '@/lib/games/cuma-bercanda/packs';
import { sanitizeMejaPembohongSettings } from '@/lib/games/meja-pembohong/engine';
import { sanitizeUlarTanggaSettings } from '@/lib/games/ular-tangga/packs';
import { sanitizeBosKakiLimaSettings } from '@/lib/games/bos-kaki-lima/engine';
import { sanitizeSerikatDagangSettings } from '@/lib/games/serikat-dagang/engine';
import type {
  BosKakiLimaSettings,
  BosPawnId,
  CumaBercandaSettings,
  CumaBercandaVoteKind,
  CustomBercandaCard,
  CustomBercandaPrompt,
  CustomDrawingPrompt,
  CustomFactItem,
  CustomLocation,
  CustomSpectrum,
  CustomWordPair,
  GameType,
  MalamSilumanSettings,
  MejaPembohongSettings,
  PlayerSecretDoc,
  RoomActionName,
  RoomDoc,
  RoomPlayerDoc,
  SerikatDagangSettings,
  SerikatResourceId,
  SpyMode,
  SuitPick,
  UlarHeroClassId,
  UlarItemId,
  UlarTanggaSettings,
} from '@/lib/games/types';
import { apiFetch, buildPhpApiUrl, notifyRoomMutated } from './api-client';
import { pickAvatarColor } from './user-profile';

export { pickAvatarColor };

interface RoomActionApiResponse {
  ok: boolean;
  result?: Record<string, unknown>;
  systemMessage?: string | null;
}

async function dispatchRoomAction(
  roomId: string,
  action: RoomActionName,
  payload: Record<string, unknown>,
): Promise<RoomActionApiResponse> {
  const res = await apiFetch<RoomActionApiResponse>(buildPhpApiUrl('rooms/action'), {
    method: 'POST',
    body: JSON.stringify({ roomId, action, payload }),
  });
  notifyRoomMutated(roomId);
  return res;
}

export async function createRoom(params: {
  hostUid: string;
  hostName: string;
  avatarColor: string;
  gameType?: GameType;
}): Promise<{ roomId: string; code: string }> {
  return apiFetch<{ roomId: string; code: string }>(buildPhpApiUrl('rooms/create'), {
    method: 'POST',
    body: JSON.stringify({ gameType: params.gameType ?? 'spyfall' }),
  });
}

export async function checkAndResetExpiredRoomSession(
  roomId: string,
  _actorUid: string,
): Promise<{ resetPerformed: boolean; roomData: RoomDoc | null }> {
  const res = await apiFetch<{ resetPerformed: boolean; roomData: RoomDoc | null }>(
    buildPhpApiUrl('rooms/check-reset'),
    {
      method: 'POST',
      body: JSON.stringify({ roomId }),
    },
  );
  if (res.resetPerformed) {
    notifyRoomMutated(roomId);
  }
  return res;
}

export async function joinRoomAsStageDisplay(params: {
  code: string;
}): Promise<{ roomId: string; code: string }> {
  return apiFetch<{ roomId: string; code: string }>(buildPhpApiUrl('rooms/join'), {
    method: 'POST',
    body: JSON.stringify({ code: params.code, stage: true }),
  });
}

export async function joinRoomByCode(params: {
  code: string;
  uid: string;
  displayName: string;
  avatarColor: string;
}): Promise<string> {
  const res = await apiFetch<{ roomId: string; code: string }>(buildPhpApiUrl('rooms/join'), {
    method: 'POST',
    body: JSON.stringify({ code: params.code, stage: false }),
  });
  return res.roomId;
}

export async function addNumpangPlayer(params: {
  roomId: string;
  hostDeviceUid: string;
  hostDeviceName: string;
  displayName: string;
  avatarColor: string;
  existingPlayers: RoomPlayerDoc[];
}): Promise<string> {
  const res = await dispatchRoomAction(params.roomId, 'addNumpangPlayer', {
    guestName: params.displayName,
    displayName: params.displayName,
    avatarColor: params.avatarColor,
  });
  return String(res.result?.numpangUid ?? '');
}

export async function removeNumpangPlayer(params: {
  roomId: string;
  seatUid: string;
  seatName: string;
  hostDeviceUid: string;
  hostDeviceName: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'removeNumpangPlayer', {
    numpangUid: params.seatUid,
    seatUid: params.seatUid,
  });
}

export async function togglePlayerBrb(params: {
  roomId: string;
  targetUid: string;
  targetName: string;
  actorUid: string;
  isBrb: boolean;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'togglePlayerBrb', {
    uid: params.targetUid,
    targetUid: params.targetUid,
    isBrb: params.isBrb,
  });
}

export async function leaveRoom(params: {
  room: RoomDoc;
  uid: string;
  displayName: string;
  players: RoomPlayerDoc[];
}): Promise<void> {
  await apiFetch(buildPhpApiUrl('rooms/leave'), {
    method: 'POST',
    body: JSON.stringify({ roomId: params.room.id }),
  });
}

export async function updateSpyfallSettings(params: {
  roomId: string;
  roundDurationSec: number;
  spyMode: SpyMode;
  enabledPacks: string[];
  customLocations: CustomLocation[];
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'updateSpyfallSettings', {
    roundDurationSec: params.roundDurationSec,
    spyMode: params.spyMode,
    enabledPacks: params.enabledPacks,
    customLocations: params.customLocations,
  });
}

export async function updateKataKataSettings(params: {
  roomId: string;
  roundDurationSec: number;
  spyMode: SpyMode;
  enabledPacks: string[];
  customWordPairs: CustomWordPair[];
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'updateKataKataSettings', {
    roundDurationSec: params.roundDurationSec,
    spyMode: params.spyMode,
    enabledPacks: params.enabledPacks,
    customWordPairs: params.customWordPairs,
  });
}

export async function togglePlayerReady(params: {
  roomId: string;
  uid: string;
  isReady: boolean;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'togglePlayerReady', {
    uid: params.uid,
    isReady: params.isReady,
  });
}

// --- Server Game Master Actions: Game #1 (Yang Bener Yang Mana / spyfall) ---

export async function startSpyfallRound(params: {
  roomId: string;
  actorUid: string;
  actorName: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'startSpyfallRound', {});
}

export async function initiateAccusationVote(params: {
  roomId: string;
  initiatorUid: string;
  initiatorName: string;
  targetUid: string;
  targetName?: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'initiateAccusationVote', {
    targetUid: params.targetUid,
    actAsUid: params.initiatorUid,
  });
}

export async function castAccusationVote(params: {
  roomId: string;
  voterUid: string;
  voterName: string;
  choice: 'yes' | 'no';
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'castAccusationVote', {
    choice: params.choice,
    vote: params.choice,
    actAsUid: params.voterUid,
  });
}

export async function cancelActiveVoteOrSpyGuess(params: {
  roomId: string;
  hostUid: string;
  hostName: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'cancelActiveVoteOrSpyGuess', {});
}

export async function submitSpyLocationGuess(params: {
  roomId: string;
  spyUid: string;
  spyName: string;
  guessedLocation: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'submitSpyLocationGuess', {
    guessedLocation: params.guessedLocation,
    actAsUid: params.spyUid,
  });
}

export async function resolveRoundTimeout(params: {
  roomId: string;
  actorUid: string;
  actorName: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'resolveRoundTimeout', {});
}

export async function returnRoomToLobby(params: {
  roomId: string;
  hostUid: string;
  hostName: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'returnRoomToLobby', {});
}

// --- Server Game Master Actions: Game #2 (Kata-Kata Hari Ini / kata_kata) ---

export async function startKataKataRound(params: {
  roomId: string;
  actorUid: string;
  actorName: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'startKataKataRound', {});
}

export async function initiateKataKataVote(params: {
  roomId: string;
  initiatorUid: string;
  initiatorName: string;
  targetUid: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'initiateKataKataVote', {
    targetUid: params.targetUid,
    actAsUid: params.initiatorUid,
  });
}

export async function castKataKataVote(params: {
  roomId: string;
  voterUid: string;
  voterName: string;
  choice: 'yes' | 'no';
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'castKataKataVote', {
    choice: params.choice,
    vote: params.choice,
    actAsUid: params.voterUid,
  });
}

export async function cancelKataKataVote(params: {
  roomId: string;
  hostUid: string;
  hostName: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'cancelKataKataVote', {});
}

export async function submitKataKataLastChanceGuess(params: {
  roomId: string;
  spyUid: string;
  spyName: string;
  guessedWord?: string;
  surrender?: boolean;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'submitKataKataLastChanceGuess', {
    guessedWord: params.guessedWord ?? '',
    surrender: Boolean(params.surrender),
    actAsUid: params.spyUid,
  });
}

export async function resolveKataKataTimeout(params: {
  roomId: string;
  actorUid: string;
  actorName: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'resolveKataKataTimeout', {});
}

export async function returnKataKataToLobby(params: {
  roomId: string;
  hostUid: string;
  hostName: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'returnKataKataToLobby', {});
}

// --- Settings & Actions: Game #3 (Satu Frekuensi / satu_frekuensi) ---

export async function updateSatuFrekuensiSettings(params: {
  roomId: string;
  enabledPacks: string[];
  customSpectrums: CustomSpectrum[];
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'updateSatuFrekuensiSettings', {
    enabledPacks: params.enabledPacks,
    customSpectrums: params.customSpectrums,
  });
}

export async function startSatuFrekuensiRound(params: {
  roomId: string;
  actorUid: string;
  actorName: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'startSatuFrekuensiRound', {});
}

export async function submitSatuFrekuensiClue(params: {
  roomId: string;
  psychicUid: string;
  psychicName: string;
  clueText: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'submitSatuFrekuensiClue', {
    clueText: params.clueText,
    actAsUid: params.psychicUid,
  });
}

export async function submitSatuFrekuensiGuess(params: {
  roomId: string;
  guessValue: number;
  actAsUid?: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'submitSatuFrekuensiGuess', {
    guessValue: params.guessValue,
    ...(params.actAsUid ? { actAsUid: params.actAsUid } : {}),
  });
}

export async function advanceSatuFrekuensiPhase(params: {
  roomId: string;
  actorUid?: string;
  actorName?: string;
  hostUid?: string;
  hostName?: string;
  direction?: 'next' | 'prev';
}): Promise<void> {
  const actAsUid = params.actorUid ?? params.hostUid;
  await dispatchRoomAction(params.roomId, 'advanceSatuFrekuensiPhase', {
    direction: params.direction ?? 'next',
    ...(actAsUid ? { actAsUid } : {}),
  });
}

export async function returnSatuFrekuensiToLobby(params: {
  roomId: string;
  hostUid: string;
  hostName: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'returnSatuFrekuensiToLobby', {});
}

// --- Settings & Actions: Game #4 (Fakta Hari Ini / fakta_hari_ini) ---

export async function updateFaktaHariIniSettings(params: {
  roomId: string;
  enabledPacks: string[];
  customFacts: CustomFactItem[];
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'updateFaktaHariIniSettings', {
    enabledPacks: params.enabledPacks,
    customFacts: params.customFacts,
  });
}

export async function startFaktaHariIniRound(params: {
  roomId: string;
  actorUid: string;
  actorName: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'startFaktaHariIniRound', {});
}

export async function advanceFaktaHariIniPhase(params: {
  roomId: string;
  actorUid: string;
  actorName: string;
  direction?: 'advance' | 'back';
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'advanceFaktaHariIniPhase', {
    direction: params.direction ?? 'advance',
    actAsUid: params.actorUid,
  });
}

export async function submitFaktaHariIniGuess(params: {
  roomId: string;
  guesserUid: string;
  guesserName: string;
  pickedUid: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'submitFaktaHariIniGuess', {
    pickedUid: params.pickedUid,
    actAsUid: params.guesserUid,
  });
}

export async function returnFaktaHariIniToLobby(params: {
  roomId: string;
  hostUid: string;
  hostName: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'returnFaktaHariIniToLobby', {});
}

// --- Settings & Actions: Game #5 (Pelukis Gadungan / pelukis_gadungan) ---

export async function updatePelukisGadunganSettings(params: {
  roomId: string;
  enabledPacks: string[];
  spyMode: SpyMode;
  pelukisStrokeRounds: 1 | 2;
  customDrawingPrompts: CustomDrawingPrompt[];
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'updatePelukisSettings', {
    enabledPacks: params.enabledPacks,
    spyMode: params.spyMode,
    pelukisStrokeRounds: params.pelukisStrokeRounds,
    customDrawingPrompts: params.customDrawingPrompts,
  });
}

export async function startPelukisRound(params: {
  roomId: string;
  actorUid: string;
  actorName: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'startPelukisRound', {});
}

export async function submitPelukisStroke(params: {
  roomId: string;
  actorUid: string;
  actorName: string;
  points: number[];
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'submitPelukisStroke', {
    action: 'draw',
    points: params.points,
    actAsUid: params.actorUid,
  });
}

export async function skipPelukisTurn(params: {
  roomId: string;
  actorUid: string;
  actorName: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'skipPelukisTurn', {
    action: 'skip',
    actAsUid: params.actorUid,
  });
}

export async function castPelukisVote(params: {
  roomId: string;
  voterUid: string;
  voterName: string;
  targetUid: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'castPelukisVote', {
    targetUid: params.targetUid,
    actAsUid: params.voterUid,
  });
}

export async function resolvePelukisVote(params: {
  roomId: string;
  hostUid: string;
  hostName: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'resolvePelukisVote', {});
}

export async function submitPelukisGuess(params: {
  roomId: string;
  actorUid: string;
  actorName: string;
  guessedWord?: string;
  surrender?: boolean;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'submitPelukisGuess', {
    guessedWord: params.guessedWord ?? '',
    surrender: Boolean(params.surrender),
    actAsUid: params.actorUid,
  });
}

export async function returnPelukisToLobby(params: {
  roomId: string;
  hostUid: string;
  hostName: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'returnPelukisToLobby', {});
}

// --- Settings & Actions: Game #6 (Malam Siluman / malam_siluman) ---

export async function updateMalamSilumanSettings(params: {
  roomId: string;
  settings: MalamSilumanSettings;
}): Promise<void> {
  const clean = sanitizeMalamSilumanSettings(params.settings);
  await dispatchRoomAction(params.roomId, 'updateMalamSilumanSettings', {
    settings: clean,
  });
}

export async function startMalamSilumanRound(params: {
  roomId: string;
  actorUid: string;
  actorName: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'startMalamSilumanRound', {});
}

export async function submitMalamSilumanNightAction(params: {
  roomId: string;
  actorUid: string;
  actorName: string;
  targetUid: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'submitMalamSilumanNightAction', {
    targetUid: params.targetUid,
    actAsUid: params.actorUid,
  });
}

export async function resolveMalamSilumanNight(params: {
  roomId: string;
  hostUid: string;
  hostName: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'resolveMalamSilumanNight', {});
}

export async function advanceMalamSilumanDayPhase(params: {
  roomId: string;
  hostUid: string;
  hostName: string;
  nextPhase: 'day_discussion' | 'day_voting';
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'advanceMalamSilumanDayPhase', {
    nextPhase: params.nextPhase,
  });
}

export async function castMalamSilumanVote(params: {
  roomId: string;
  voterUid: string;
  voterName: string;
  targetUid: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'castMalamSilumanVote', {
    targetUid: params.targetUid,
    actAsUid: params.voterUid,
  });
}

export async function resolveMalamSilumanVote(params: {
  roomId: string;
  hostUid: string;
  hostName: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'resolveMalamSilumanVote', {});
}

export async function submitMalamSilumanHunterShot(params: {
  roomId: string;
  actorUid: string;
  actorName: string;
  targetUid?: string;
  skip?: boolean;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'submitMalamSilumanHunterShot', {
    targetUid: params.targetUid ?? '',
    skip: Boolean(params.skip),
    actAsUid: params.actorUid,
  });
}

export async function returnMalamSilumanToLobby(params: {
  roomId: string;
  hostUid: string;
  hostName: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'returnMalamSilumanToLobby', {});
}

// --- Settings & Actions: Game #7 (Ular Tangga RP / ular_tangga) ---

export async function updateUlarTanggaSettings(params: {
  roomId: string;
  settings: Partial<UlarTanggaSettings>;
}): Promise<void> {
  const clean = sanitizeUlarTanggaSettings(params.settings);
  await dispatchRoomAction(params.roomId, 'updateUlarTanggaSettings', {
    settings: clean,
  });
}

export async function selectUlarTanggaClass(params: {
  roomId: string;
  actorUid: string;
  heroClass: UlarHeroClassId | 'acak';
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'selectUlarTanggaClass', {
    heroClass: params.heroClass,
    actAsUid: params.actorUid,
  });
}

export async function startUlarTanggaRound(params: {
  roomId: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'startUlarTanggaRound', {});
}

export async function activateUlarTanggaSkill(params: {
  roomId: string;
  actorUid: string;
  targetUid?: string | null;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'useUlarTanggaSkill', {
    targetUid: params.targetUid ?? '',
    actAsUid: params.actorUid,
  });
}

export async function activateUlarTanggaItem(params: {
  roomId: string;
  actorUid: string;
  itemId: UlarItemId;
  targetUid?: string | null;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'useUlarTanggaItem', {
    itemId: params.itemId,
    targetUid: params.targetUid ?? '',
    actAsUid: params.actorUid,
  });
}

export async function rollUlarTanggaDice(params: {
  roomId: string;
  actorUid: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'rollUlarTanggaDice', {
    actAsUid: params.actorUid,
  });
}

export async function resolveUlarTanggaEncounter(params: {
  roomId: string;
  actorUid: string;
  decision: 'attack' | 'buy' | 'skip';
  buyItemId?: UlarItemId | null;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'resolveUlarTanggaEncounter', {
    decision: params.decision,
    buyItemId: params.buyItemId ?? '',
    actAsUid: params.actorUid,
  });
}

export async function returnUlarTanggaToLobby(params: {
  roomId: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'returnUlarTanggaToLobby', {});
}

// --- Settings & Actions: Game #8 (Cuma Bercanda / cuma_bercanda) ---

export async function updateCumaBercandaSettings(params: {
  roomId: string;
  enabledPacks: string[];
  customPrompts?: CustomBercandaPrompt[];
  customCards: CustomBercandaCard[];
  settings: Partial<CumaBercandaSettings>;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'updateCumaBercandaSettings', {
    enabledPacks: params.enabledPacks,
    customPrompts: params.customPrompts ?? [],
    customCards: params.customCards,
    settings: sanitizeCumaBercandaSettings(params.settings),
  });
}

export async function startCumaBercandaRound(params: {
  roomId: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'startCumaBercandaRound', {});
}

export async function mulliganCumaBercandaHand(params: {
  roomId: string;
  actorUid: string;
  cardIds: string[];
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'mulliganCumaBercandaHand', {
    cardIds: params.cardIds,
    actAsUid: params.actorUid,
  });
}

export async function submitCumaBercandaCard(params: {
  roomId: string;
  actorUid: string;
  cardId: string;
  customText?: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'submitCumaBercandaCard', {
    cardId: params.cardId,
    ...(params.customText !== undefined ? { customText: params.customText } : {}),
    actAsUid: params.actorUid,
  });
}

export async function advanceCumaBercandaToVoting(params: {
  roomId: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'advanceCumaBercandaToVoting', {});
}

export async function castCumaBercandaUpvoteAction(params: {
  roomId: string;
  actorUid: string;
  kind: CumaBercandaVoteKind;
  targetEntryId?: string | null;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'castCumaBercandaUpvote', {
    kind: params.kind,
    targetEntryId: params.targetEntryId ?? null,
    actAsUid: params.actorUid,
  });
}

export async function revealCumaBercandaRound(params: {
  roomId: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'revealCumaBercandaRound', {});
}

export async function returnCumaBercandaToLobby(params: {
  roomId: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'returnCumaBercandaToLobby', {});
}

// --- Settings & Actions: Game #9 (Meja Pembohong / meja_pembohong) ---

export async function updateMejaPembohongSettings(params: {
  roomId: string;
  settings: Partial<MejaPembohongSettings>;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'updateMejaPembohongSettings', {
    settings: sanitizeMejaPembohongSettings(params.settings),
  });
}

export async function startMejaPembohongRound(params: {
  roomId: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'startMejaPembohongRound', {});
}

export async function playMejaPembohongCards(params: {
  roomId: string;
  actorUid: string;
  cardIds: string[];
  expectedClaimId?: string | null;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'playMejaPembohongCards', {
    cardIds: params.cardIds,
    actAsUid: params.actorUid,
    ...(params.expectedClaimId !== undefined
      ? { expectedClaimId: params.expectedClaimId }
      : {}),
  });
}

export async function callMejaPembohongLiar(params: {
  roomId: string;
  actorUid: string;
  expectedClaimId?: string | null;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'callMejaPembohongLiar', {
    actAsUid: params.actorUid,
    ...(params.expectedClaimId !== undefined
      ? { expectedClaimId: params.expectedClaimId }
      : {}),
  });
}

export async function nextMejaPembohongSubRound(params: {
  roomId: string;
  actorUid?: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'nextMejaPembohongSubRound', {
    ...(params.actorUid ? { actAsUid: params.actorUid } : {}),
  });
}

export async function returnMejaPembohongToLobby(params: {
  roomId: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'returnMejaPembohongToLobby', {});
}

// --- Settings & Actions: Game #10 (Bos Kaki Lima / bos_kaki_lima) ---

export async function updateBosKakiLimaSettings(params: {
  roomId: string;
  settings: Partial<BosKakiLimaSettings>;
}): Promise<void> {
  const { pawnSelectionByUid, ...rest } = params.settings;
  const sanitized = sanitizeBosKakiLimaSettings(rest);
  const patch: Record<string, unknown> = {
    diceVariant: sanitized.diceVariant,
    diceCount: sanitized.diceCount,
    enableSpecialDice: sanitized.enableSpecialDice,
    saktiTaxMode: sanitized.saktiTaxMode,
    saktiBaseTaxPercent: sanitized.saktiBaseTaxPercent,
    winCondition: sanitized.winCondition,
    yearCapLimit: sanitized.yearCapLimit,
    targetWealthAmount: sanitized.targetWealthAmount,
  };
  if (pawnSelectionByUid !== undefined) {
    patch.pawnSelectionByUid = sanitizeBosKakiLimaSettings({
      pawnSelectionByUid,
    }).pawnSelectionByUid;
  }
  await dispatchRoomAction(params.roomId, 'updateBosKakiLimaSettings', {
    settings: patch,
  });
}

export async function selectBosKakiLimaPawn(params: {
  roomId: string;
  actorUid: string;
  pawnId: BosPawnId | 'acak';
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'selectBosKakiLimaPawn', {
    pawnId: params.pawnId,
    actAsUid: params.actorUid,
  });
}

export async function startBosKakiLimaRound(params: {
  roomId: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'startBosKakiLimaRound', {});
}

export async function rollBosKakiLimaDice(params: {
  roomId: string;
  actorUid: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'rollBosKakiLimaDice', {
    actAsUid: params.actorUid,
  });
}

export async function decideBosKakiLimaTile(params: {
  roomId: string;
  actorUid: string;
  decision: 'buy' | 'auction';
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'decideBosKakiLimaTile', {
    decision: params.decision,
    actAsUid: params.actorUid,
  });
}

export async function submitBosKakiLimaAuctionBid(params: {
  roomId: string;
  actorUid: string;
  action: 'bid' | 'pass';
  amount?: number;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'submitBosKakiLimaAuctionBid', {
    bidAction: params.action,
    ...(params.amount !== undefined ? { amount: params.amount } : {}),
    actAsUid: params.actorUid,
  });
}

export async function resolveBosKakiLimaDetention(params: {
  roomId: string;
  actorUid: string;
  choice:
    | 'skip_year'
    | 'pay_fine'
    | 'use_cucu_presiden'
    | 'use_tahanan_rumah'
    | 'try_double';
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'resolveBosKakiLimaDetention', {
    choice: params.choice,
    actAsUid: params.actorUid,
  });
}

export async function chooseBosKakiLimaSakti(params: {
  roomId: string;
  actorUid: string;
  keep: 'existing' | 'drawn';
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'chooseBosKakiLimaSakti', {
    keep: params.keep,
    actAsUid: params.actorUid,
  });
}

export async function submitBosKakiLimaSaktiBid(params: {
  roomId: string;
  actorUid: string;
  action: 'bid' | 'pass';
  amount?: number;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'submitBosKakiLimaSaktiBid', {
    bidAction: params.action,
    ...(params.amount !== undefined ? { amount: params.amount } : {}),
    actAsUid: params.actorUid,
  });
}

export async function manageBosKakiLimaProperty(params: {
  roomId: string;
  actorUid: string;
  op: 'upgrade' | 'downgrade' | 'mortgage' | 'unmortgage' | 'settle_debt' | 'declare_bankrupt';
  tileIndex?: number;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'manageBosKakiLimaProperty', {
    op: params.op,
    ...(params.tileIndex !== undefined ? { tileIndex: params.tileIndex } : {}),
    actAsUid: params.actorUid,
  });
}

export async function proposeBosTrade(params: {
  roomId: string;
  actorUid: string;
  targetUid: string;
  offeredCash: number;
  offeredTileIndices: number[];
  requestedCash: number;
  requestedTileIndices: number[];
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'proposeBosTrade', {
    targetUid: params.targetUid,
    offeredCash: params.offeredCash,
    offeredTileIndices: params.offeredTileIndices,
    requestedCash: params.requestedCash,
    requestedTileIndices: params.requestedTileIndices,
    actAsUid: params.actorUid,
  });
}

export async function respondBosTrade(params: {
  roomId: string;
  actorUid: string;
  decision: 'accept' | 'reject' | 'cancel';
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'respondBosTrade', {
    decision: params.decision,
    actAsUid: params.actorUid,
  });
}

export async function returnBosKakiLimaToLobby(params: {
  roomId: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'returnBosKakiLimaToLobby', {});
}

// --- Settings & Actions: Game #11 (Serikat Dagang / serikat_dagang) ---

export async function updateSerikatDagangSettings(params: {
  roomId: string;
  settings: Partial<SerikatDagangSettings>;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'updateSerikatDagangSettings', {
    settings: sanitizeSerikatDagangSettings(params.settings),
  });
}

export async function startSerikatDagangRound(params: {
  roomId: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'startSerikatDagangRound', {});
}

export async function placeSerikatInitial(params: {
  roomId: string;
  actorUid: string;
  targetId: number;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'placeSerikatInitial', {
    targetId: params.targetId,
    actAsUid: params.actorUid,
  });
}

export async function rollSerikatDice(params: {
  roomId: string;
  actorUid: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'rollSerikatDice', {
    actAsUid: params.actorUid,
  });
}

export async function discardSerikatResources(params: {
  roomId: string;
  actorUid: string;
  discard: Partial<Record<SerikatResourceId, number>>;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'discardSerikatResources', {
    discard: params.discard,
    actAsUid: params.actorUid,
  });
}

export async function moveSerikatPirate(params: {
  roomId: string;
  actorUid: string;
  hexIndex: number;
  victimUid?: string | null;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'moveSerikatPirate', {
    hexIndex: params.hexIndex,
    ...(params.victimUid ? { victimUid: params.victimUid } : {}),
    actAsUid: params.actorUid,
  });
}

export async function buildSerikatStructure(params: {
  roomId: string;
  actorUid: string;
  kind: 'jalur' | 'kampung' | 'benteng';
  targetId: number;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'buildSerikatStructure', {
    kind: params.kind,
    targetId: params.targetId,
    actAsUid: params.actorUid,
  });
}

export async function tradeSerikatBank(params: {
  roomId: string;
  actorUid: string;
  giveResource: SerikatResourceId;
  receiveResource: SerikatResourceId;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'tradeSerikatBank', {
    giveResource: params.giveResource,
    receiveResource: params.receiveResource,
    actAsUid: params.actorUid,
  });
}

export async function proposeSerikatTrade(params: {
  roomId: string;
  actorUid: string;
  targetUid: string | null;
  offer: Partial<Record<SerikatResourceId, number>>;
  request: Partial<Record<SerikatResourceId, number>>;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'proposeSerikatTrade', {
    targetUid: params.targetUid,
    offer: params.offer,
    request: params.request,
    actAsUid: params.actorUid,
  });
}

export async function respondSerikatTrade(params: {
  roomId: string;
  actorUid: string;
  decision: 'accept' | 'reject' | 'cancel';
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'respondSerikatTrade', {
    decision: params.decision,
    actAsUid: params.actorUid,
  });
}

export async function buySerikatCard(params: {
  roomId: string;
  actorUid: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'buySerikatCard', {
    actAsUid: params.actorUid,
  });
}

export async function playSerikatCard(params: {
  roomId: string;
  actorUid: string;
  cardId: string;
  resource?: SerikatResourceId;
  secondResource?: SerikatResourceId;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'playSerikatCard', {
    cardId: params.cardId,
    ...(params.resource ? { resource: params.resource } : {}),
    ...(params.secondResource ? { secondResource: params.secondResource } : {}),
    actAsUid: params.actorUid,
  });
}

export async function endSerikatTurn(params: {
  roomId: string;
  actorUid: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'endSerikatTurn', {
    actAsUid: params.actorUid,
  });
}

export async function returnSerikatDagangToLobby(params: {
  roomId: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'returnSerikatDagangToLobby', {});
}

// --- Session & Cross-Game Actions (v3.1.0) ---

export async function switchRoomGameType(params: {
  roomId: string;
  hostUid: string;
  hostName: string;
  nextGameType: GameType;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'switchRoomGameType', {
    nextGameType: params.nextGameType,
  });
}

export async function openSessionRecap(params: {
  roomId: string;
  hostUid: string;
  hostName: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'openSessionRecap', {});
}

export async function closeSessionRecap(params: {
  roomId: string;
  hostUid: string;
  hostName: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'closeSessionRecap', {});
}

export async function submitSuitDuelPick(params: {
  roomId: string;
  actorUid: string;
  actorName: string;
  pick: SuitPick;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'submitSuitDuelPick', {
    pick: params.pick,
    actAsUid: params.actorUid,
  });
}

export async function advanceSuitDuelClash(params: {
  roomId: string;
  hostUid: string;
  hostName: string;
}): Promise<void> {
  await dispatchRoomAction(params.roomId, 'advanceSuitDuelClash', {});
}

export async function fetchAllRoundSecrets(
  roomId: string,
  _roundId: string,
  _playerUids: string[],
): Promise<Record<string, PlayerSecretDoc>> {
  const snap = await apiFetch<{ revealedSecrets?: Record<string, PlayerSecretDoc> }>(
    buildPhpApiUrl('rooms/snapshot', { roomId }),
  );
  return snap.revealedSecrets ?? {};
}
