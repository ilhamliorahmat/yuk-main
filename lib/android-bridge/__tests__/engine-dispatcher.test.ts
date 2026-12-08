import { describe, expect, it } from 'vitest';
import {
  BridgeError,
  buildDefaultRoomDoc,
  dispatchRoomActionBridge,
  reconcileDepartureBridge,
} from '../engine-dispatcher';
import type { RoomDoc, RoomPlayerDoc } from '../../games/types';

function makePlayers(count: number, roomId = 'rm_test'): RoomPlayerDoc[] {
  return Array.from({ length: count }, (_, idx) => {
    const num = idx + 1;
    const uid = `u_${num}`;
    return {
      uid,
      roomId,
      displayName: `Pemain ${num}`,
      avatarColor: '#F59E0B',
      isHost: num === 1,
      score: 0,
      isReady: num === 1,
      controllerUid: uid,
      isNumpang: false,
      isBrb: false,
      joinedAt: 1000 + num,
      updatedAt: 1000 + num,
    };
  });
}

describe('android-bridge engine dispatcher', () => {
  it('builds default rooms for all supported games', () => {
    const room = buildDefaultRoomDoc({
      roomId: 'rm_1',
      code: 'ABCD12',
      gameType: 'bos_kaki_lima',
      hostUid: 'u_1',
      nowMs: 1_700_000_000_000,
    });
    expect(room.gameType).toBe('bos_kaki_lima');
    expect(room.status).toBe('lobby');
    expect(room.enabledPacks).toEqual(['nusantara_kaki_lima']);
    expect(room.bosKakiLimaSettings?.diceVariant).toBe('pasa_1346');
  });

  it('manages Numpang seats, Ready/BRB state, and host transfer on leaveRoom', () => {
    const players = makePlayers(2);
    const room = buildDefaultRoomDoc({
      roomId: 'rm_test',
      code: 'ROOM99',
      gameType: 'spyfall',
      hostUid: 'u_1',
      nowMs: 1000,
    });

    const addRes = dispatchRoomActionBridge({
      room,
      players,
      senderUid: 'u_1',
      action: 'addNumpangPlayer',
      payload: { guestName: 'Budi Numpang' },
      nowMs: 2000,
      randomHex: 'abcd1234',
    });
    expect(addRes.insertNumpangPlayer?.displayName).toBe('Budi Numpang');
    expect(addRes.insertNumpangPlayer?.controllerUid).toBe('u_1');
    const numpang = addRes.insertNumpangPlayer!;

    const withNumpang = [...players, numpang];
    const brbRes = dispatchRoomActionBridge({
      room: addRes.room,
      players: withNumpang,
      senderUid: 'u_1',
      action: 'togglePlayerBrb',
      payload: { uid: numpang.uid, isBrb: true },
      nowMs: 3000,
    });
    expect(brbRes.updatePlayers?.[0]).toEqual({ uid: numpang.uid, isBrb: true });

    const leaveHost = dispatchRoomActionBridge({
      room: brbRes.room,
      players: withNumpang,
      senderUid: 'u_1',
      action: 'leaveRoom',
      nowMs: 4000,
    });
    expect(leaveHost.deletedRoom).toBe(false);
    expect(leaveHost.room.hostUid).toBe('u_2');
    expect(leaveHost.deleteNumpangControlledByUid).toBe('u_1');
    expect(leaveHost.updatePlayers).toContainEqual({
      uid: 'u_2',
      isHost: true,
      isReady: true,
    });
  });

  it('enforces authorization when non-host triggers host-only action', () => {
    const players = makePlayers(4);
    const room = buildDefaultRoomDoc({
      roomId: 'rm_test',
      code: 'AUTH01',
      gameType: 'spyfall',
      hostUid: 'u_1',
      nowMs: 1000,
    });
    expect(() =>
      dispatchRoomActionBridge({
        room,
        players,
        senderUid: 'u_2',
        action: 'startSpyfallRound',
        nowMs: 2000,
      }),
    ).toThrow(BridgeError);
  });

  it('runs Spyfall round end-to-end (deal -> accuse -> spy guess)', () => {
    const players = makePlayers(4);
    let room: RoomDoc = buildDefaultRoomDoc({
      roomId: 'rm_test',
      code: 'SPY123',
      gameType: 'spyfall',
      hostUid: 'u_1',
      nowMs: 1000,
    });

    const started = dispatchRoomActionBridge({
      room,
      players,
      senderUid: 'u_1',
      action: 'startSpyfallRound',
      nowMs: 2000,
    });
    room = started.room;
    const serverState = started.saveServerState!;
    const spyUid = serverState.spyUids[0];
    expect(room.status).toBe('playing');
    expect(started.replaceRoundSecrets?.secretsByUid[spyUid].isSpy).toBe(true);

    const guess = dispatchRoomActionBridge({
      room,
      players,
      senderUid: spyUid,
      action: 'submitSpyLocationGuess',
      payload: { guessedLocation: serverState.locationName },
      serverState,
      nowMs: 3000,
    });
    expect(guess.room.status).toBe('round_end');
    expect(guess.result.correct).toBe(true);
    expect(guess.scoreDeltas?.[spyUid]).toBe(4);
  });

  it('runs Kata-Kata Hari Ini with blind secret isolation and last-chance guess', () => {
    const players = makePlayers(4);
    const room = buildDefaultRoomDoc({
      roomId: 'rm_test',
      code: 'KATA01',
      gameType: 'kata_kata',
      hostUid: 'u_1',
      nowMs: 1000,
    });

    const started = dispatchRoomActionBridge({
      room,
      players,
      senderUid: 'u_1',
      action: 'startKataKataRound',
      nowMs: 2000,
    });
    const secrets = started.replaceRoundSecrets!.secretsByUid;
    const serverState = started.saveServerState!;
    for (const p of players) {
      expect(secrets[p.uid].isSpy).toBeUndefined();
      expect(typeof secrets[p.uid].secretWord).toBe('string');
    }

    const spyUid = serverState.spyUids[0];
    const nonSpies = players.map((p) => p.uid).filter((u) => u !== spyUid);

    const initVote = dispatchRoomActionBridge({
      room: started.room,
      players,
      senderUid: nonSpies[0],
      action: 'initiateKataKataVote',
      payload: { targetUid: spyUid },
      serverState,
      nowMs: 3000,
    });
    const cast1 = dispatchRoomActionBridge({
      room: initVote.room,
      players,
      senderUid: nonSpies[1],
      action: 'castKataKataVote',
      payload: { vote: 'yes' },
      serverState,
      nowMs: 4000,
    });
    expect(cast1.room.status).toBe('spy_guess');
    expect(cast1.room.pendingSpyGuess?.spyUid).toBe(spyUid);

    const lastChance = dispatchRoomActionBridge({
      room: cast1.room,
      players,
      senderUid: spyUid,
      action: 'submitKataKataLastChanceGuess',
      payload: { guessedWord: serverState.citizenWord },
      serverState,
      nowMs: 5000,
    });
    expect(lastChance.room.status).toBe('round_end');
    expect(lastChance.result.correct).toBe(true);
    expect(lastChance.scoreDeltas?.[spyUid]).toBe(4);
  });

  it('runs Satu Frekuensi and Fakta Hari Ini with strict secret isolation', () => {
    const players = makePlayers(4);

    // Satu Frekuensi
    const sfRoom = buildDefaultRoomDoc({
      roomId: 'rm_test',
      code: 'FREQ01',
      gameType: 'satu_frekuensi',
      hostUid: 'u_1',
      nowMs: 1000,
    });
    const sfStart = dispatchRoomActionBridge({
      room: sfRoom,
      players,
      senderUid: 'u_1',
      action: 'startSatuFrekuensiRound',
      nowMs: 2000,
    });
    const psychicUid = sfStart.room.frequencyState!.psychicUid;
    const guesserUid = players.find((p) => p.uid !== psychicUid)!.uid;
    expect(sfStart.replaceRoundSecrets?.secretsByUid[guesserUid].targetValue).toBeUndefined();
    expect(typeof sfStart.replaceRoundSecrets?.secretsByUid[psychicUid].targetValue).toBe('number');

    const clueRes = dispatchRoomActionBridge({
      room: sfStart.room,
      players,
      senderUid: psychicUid,
      action: 'submitSatuFrekuensiClue',
      payload: { clueText: 'Kopi Panas' },
      serverState: sfStart.saveServerState,
      nowMs: 3000,
    });
    const targetValue = sfStart.saveServerState!.targetValue!;
    const guessRes = dispatchRoomActionBridge({
      room: clueRes.room,
      players,
      senderUid: guesserUid,
      action: 'submitSatuFrekuensiGuess',
      payload: { guessValue: targetValue },
      serverState: sfStart.saveServerState,
      nowMs: 4000,
    });
    const nonPsychicUid = players.find((p) => p.uid !== psychicUid)!.uid;
    expect(() =>
      dispatchRoomActionBridge({
        room: guessRes.room,
        players,
        senderUid: nonPsychicUid,
        action: 'advanceSatuFrekuensiPhase',
        payload: { direction: 'next' },
        serverState: sfStart.saveServerState,
        submissionsByUid: { [guesserUid]: targetValue },
        nowMs: 4500,
      }),
    ).toThrow(BridgeError);

    const revealRes = dispatchRoomActionBridge({
      room: guessRes.room,
      players,
      senderUid: psychicUid,
      action: 'advanceSatuFrekuensiPhase',
      payload: { direction: 'next' },
      serverState: sfStart.saveServerState,
      submissionsByUid: { [guesserUid]: targetValue },
      nowMs: 5000,
    });
    expect(revealRes.room.status).toBe('round_end');
    expect(revealRes.scoreDeltas?.[guesserUid]).toBe(4);

    // Fakta Hari Ini
    const fhiRoom = buildDefaultRoomDoc({
      roomId: 'rm_test',
      code: 'FAKT01',
      gameType: 'fakta_hari_ini',
      hostUid: 'u_1',
      nowMs: 1000,
    });
    const fhiStart = dispatchRoomActionBridge({
      room: fhiRoom,
      players,
      senderUid: 'u_1',
      action: 'startFaktaHariIniRound',
      nowMs: 2000,
    });
    const fGuesser = fhiStart.room.faktaState!.guesserUid;
    expect(fhiStart.replaceRoundSecrets?.secretsByUid[fGuesser].factTwist).toBeUndefined();
    expect(fhiStart.replaceRoundSecrets?.secretsByUid[fGuesser].truthTellerUid).toBeUndefined();

    const fController = fhiStart.room.faktaState!.phaseControllerUid;
    const fAdv = dispatchRoomActionBridge({
      room: fhiStart.room,
      players,
      senderUid: fController,
      action: 'advanceFaktaHariIniPhase',
      payload: { direction: 'next' },
      serverState: fhiStart.saveServerState,
      nowMs: 3000,
    });
    const truthUid = fhiStart.saveServerState!.truthTellerUid!;
    const fGuess = dispatchRoomActionBridge({
      room: fAdv.room,
      players,
      senderUid: fGuesser,
      action: 'submitFaktaHariIniGuess',
      payload: { pickedUid: truthUid },
      serverState: fhiStart.saveServerState,
      nowMs: 4000,
    });
    expect(fGuess.room.status).toBe('round_end');
    expect(fGuess.result.guesserWon).toBe(true);
  });

  it('runs Pelukis Gadungan, Malam Siluman, Ular Tangga RP, Cuma Bercanda, Meja Pembohong, Bos Kaki Lima & Session Recap', () => {
    const players = makePlayers(4);

    // Pelukis Gadungan
    const pgRoom = buildDefaultRoomDoc({
      roomId: 'rm_test',
      code: 'DRAW01',
      gameType: 'pelukis_gadungan',
      hostUid: 'u_1',
      nowMs: 1000,
    });
    pgRoom.pelukisStrokeRounds = 1;
    const pgStart = dispatchRoomActionBridge({
      room: pgRoom,
      players,
      senderUid: 'u_1',
      action: 'startPelukisRound',
      nowMs: 2000,
    });
    let pgCurr = pgStart.room;
    for (const turnUid of pgCurr.lukisanState!.turnOrder) {
      pgCurr = dispatchRoomActionBridge({
        room: pgCurr,
        players,
        senderUid: turnUid,
        action: 'submitPelukisStroke',
        payload: { points: [100, 100, 300, 300] },
        serverState: pgStart.saveServerState,
        nowMs: 2500,
      }).room;
    }
    expect(pgCurr.lukisanState?.phase).toBe('voting');

    // Malam Siluman
    const msRoom = buildDefaultRoomDoc({
      roomId: 'rm_test',
      code: 'WOLF01',
      gameType: 'malam_siluman',
      hostUid: 'u_1',
      nowMs: 1000,
    });
    const msStart = dispatchRoomActionBridge({
      room: msRoom,
      players,
      senderUid: 'u_1',
      action: 'startMalamSilumanRound',
      nowMs: 2000,
    });
    expect(msStart.room.malamSilumanState?.phase).toBe('night');
    const msResolved = dispatchRoomActionBridge({
      room: msStart.room,
      players,
      senderUid: 'u_1',
      action: 'resolveMalamSilumanNight',
      serverState: msStart.saveServerState,
      playerSecretsByUid: msStart.replaceRoundSecrets?.secretsByUid,
      submissionsByUid: {},
      nowMs: 3000,
    });
    expect(msResolved.room.malamSilumanState?.phase).toBe('dawn');

    // Ular Tangga RP
    const utRoom = buildDefaultRoomDoc({
      roomId: 'rm_test',
      code: 'ULAR01',
      gameType: 'ular_tangga',
      hostUid: 'u_1',
      nowMs: 1000,
    });
    const utStart = dispatchRoomActionBridge({
      room: utRoom,
      players,
      senderUid: 'u_1',
      action: 'startUlarTanggaRound',
      nowMs: 2000,
    });
    const firstUtUid = utStart.room.ularTanggaState!.currentTurnUid;
    const utRoll = dispatchRoomActionBridge({
      room: utStart.room,
      players,
      senderUid: firstUtUid,
      action: 'rollUlarTanggaDice',
      serverState: utStart.saveServerState,
      playerSecretsByUid: utStart.replaceRoundSecrets?.secretsByUid,
      nowMs: 3000,
    });
    expect(utRoll.room.ularTanggaState?.lastRoll?.uid).toBe(firstUtUid);

    // Cuma Bercanda
    const cbRoom = buildDefaultRoomDoc({
      roomId: 'rm_test',
      code: 'JOKE01',
      gameType: 'cuma_bercanda',
      hostUid: 'u_1',
      nowMs: 1000,
    });
    const cbStart = dispatchRoomActionBridge({
      room: cbRoom,
      players,
      senderUid: 'u_1',
      action: 'startCumaBercandaRound',
      nowMs: 2000,
    });
    let cbCurr = cbStart.room;
    let cbServer = cbStart.saveServerState!;
    const cbSecrets = { ...cbStart.replaceRoundSecrets!.secretsByUid };
    const cbSubs: Record<string, unknown> = {};
    for (const p of players) {
      const card = cbSecrets[p.uid].bercandaHand![0];
      const subRes = dispatchRoomActionBridge({
        room: cbCurr,
        players,
        senderUid: p.uid,
        action: 'submitCumaBercandaCard',
        payload: {
          cardId: card.id,
          customText: card.kind === 'diy' ? 'Kopi Susu Gula Aren' : '',
        },
        serverState: cbServer,
        playerSecretsByUid: cbSecrets,
        submissionsByUid: cbSubs,
        nowMs: 2500,
      });
      cbCurr = subRes.room;
      if (subRes.saveServerState) cbServer = subRes.saveServerState;
      if (subRes.upsertSecrets) Object.assign(cbSecrets, subRes.upsertSecrets);
      if (subRes.upsertSubmissions) {
        for (const s of subRes.upsertSubmissions) cbSubs[s.uid] = s.value;
      }
    }
    expect(cbCurr.cumaBercandaState?.phase).toBe('voting');

    // Meja Pembohong
    const mpRoom = buildDefaultRoomDoc({
      roomId: 'rm_test',
      code: 'MEJA01',
      gameType: 'meja_pembohong',
      hostUid: 'u_1',
      nowMs: 1000,
    });
    const mpStart = dispatchRoomActionBridge({
      room: mpRoom,
      players,
      senderUid: 'u_1',
      action: 'startMejaPembohongRound',
      nowMs: 2000,
    });
    const mpFirstUid = mpStart.room.mejaPembohongState!.currentTurnUid;
    const mpCard = mpStart.replaceRoundSecrets!.secretsByUid[mpFirstUid].mejaHand![0];
    const mpPlayed = dispatchRoomActionBridge({
      room: mpStart.room,
      players,
      senderUid: mpFirstUid,
      action: 'playMejaPembohongCards',
      payload: { cardIds: [mpCard.id] },
      serverState: mpStart.saveServerState,
      playerSecretsByUid: mpStart.replaceRoundSecrets?.secretsByUid,
      nowMs: 3000,
    });
    expect(mpPlayed.room.mejaPembohongState?.pileCardCount).toBe(1);

    // Bos Kaki Lima + departure reconciliation
    const bosRoom = buildDefaultRoomDoc({
      roomId: 'rm_test',
      code: 'BOS001',
      gameType: 'bos_kaki_lima',
      hostUid: 'u_1',
      nowMs: 1000,
    });
    const bosStart = dispatchRoomActionBridge({
      room: bosRoom,
      players,
      senderUid: 'u_1',
      action: 'startBosKakiLimaRound',
      nowMs: 2000,
    });
    const bosTurnUid = bosStart.room.bosKakiLimaState!.currentTurnUid;
    const bosRolled = dispatchRoomActionBridge({
      room: bosStart.room,
      players,
      senderUid: bosTurnUid,
      action: 'rollBosKakiLimaDice',
      serverState: bosStart.saveServerState,
      nowMs: 3000,
    });
    expect(bosRolled.room.bosKakiLimaState?.lastRoll?.actorUid).toBe(bosTurnUid);

    const depRes = reconcileDepartureBridge({
      room: bosRolled.room,
      players,
      senderUid: 'u_4',
      serverState: bosStart.saveServerState,
      nowMs: 4000,
    });
    expect(depRes.room.bosKakiLimaState?.playersByUid['u_4']?.isBankrupt).toBe(true);

    // Session Switch + Recap + Suit Duel
    const scoredPlayers = players.map((p, i) => ({
      ...p,
      score: i < 2 ? 5 : 1,
    }));
    const lobbySwitch = dispatchRoomActionBridge({
      room: { ...utRoll.room, status: 'round_end', currentMatchRounds: 1 },
      players: scoredPlayers,
      senderUid: 'u_1',
      action: 'switchRoomGameType',
      payload: { nextGameType: 'spyfall' },
      nowMs: 5000,
    });
    expect(lobbySwitch.resetAllScores).toBe(true);
    expect(lobbySwitch.recordedMatch?.winnerUids).toEqual(['u_1', 'u_2']);

    const recapRes = dispatchRoomActionBridge({
      room: lobbySwitch.room,
      players: scoredPlayers,
      senderUid: 'u_1',
      action: 'openSessionRecap',
      nowMs: 6000,
    });
    expect(recapRes.room.activeRecap?.resolvedBy).toBe('suit_duel');
    expect(recapRes.room.activeRecap?.tiebreakerDuel?.duelistUids).toEqual([
      'u_1',
      'u_2',
    ]);

    const duelPick1 = dispatchRoomActionBridge({
      room: recapRes.room,
      players: scoredPlayers,
      senderUid: 'u_1',
      action: 'submitSuitDuelPick',
      payload: { pick: 'batu' },
      nowMs: 7000,
    });
    const duelPick2 = dispatchRoomActionBridge({
      room: duelPick1.room,
      players: scoredPlayers,
      senderUid: 'u_2',
      action: 'submitSuitDuelPick',
      payload: { pick: 'gunting' },
      submissionsByUid: { u_1: 'batu' },
      nowMs: 8000,
    });
    expect(duelPick2.room.activeRecap?.tiebreakerDuel?.winsByUid['u_1']).toBe(1);
    const nextClash = dispatchRoomActionBridge({
      room: duelPick2.room,
      players: scoredPlayers,
      senderUid: 'u_1',
      action: 'advanceSuitDuelClash',
      nowMs: 9000,
    });
    expect(nextClash.room.activeRecap?.tiebreakerDuel?.clashNumber).toBe(2);
  });

  it('supports optional untimed rounds (roundDurationSec = 0) for Spyfall and Kata-Kata', () => {
    const players = makePlayers(4);
    const spyRoom = buildDefaultRoomDoc({
      roomId: 'rm_untimed_1',
      code: 'UNT001',
      gameType: 'spyfall',
      hostUid: 'u_1',
      nowMs: 1000,
    });
    const spyUpdated = dispatchRoomActionBridge({
      room: spyRoom,
      players,
      senderUid: 'u_1',
      action: 'updateSpyfallSettings',
      payload: { roundDurationSec: 0, spyMode: 'single', enabledPacks: ['nusantara'] },
      nowMs: 2000,
    });
    expect(spyUpdated.room.roundDurationSec).toBe(0);

    const spyStarted = dispatchRoomActionBridge({
      room: spyUpdated.room,
      players,
      senderUid: 'u_1',
      action: 'startSpyfallRound',
      nowMs: 3000,
    });
    expect(spyStarted.room.roundEndsAtMs).toBe(0);
    expect(() =>
      dispatchRoomActionBridge({
        room: spyStarted.room,
        players,
        senderUid: 'u_1',
        action: 'resolveRoundTimeout',
        serverState: spyStarted.saveServerState,
        nowMs: 4000,
      }),
    ).toThrow(BridgeError);

    const kataRoom = buildDefaultRoomDoc({
      roomId: 'rm_untimed_2',
      code: 'UNT002',
      gameType: 'kata_kata',
      hostUid: 'u_1',
      nowMs: 1000,
    });
    const kataUpdated = dispatchRoomActionBridge({
      room: kataRoom,
      players,
      senderUid: 'u_1',
      action: 'updateKataKataSettings',
      payload: { roundDurationSec: 0, spyMode: 'single', enabledPacks: ['kuliner'] },
      nowMs: 2000,
    });
    expect(kataUpdated.room.roundDurationSec).toBe(0);

    const kataStarted = dispatchRoomActionBridge({
      room: kataUpdated.room,
      players,
      senderUid: 'u_1',
      action: 'startKataKataRound',
      nowMs: 3000,
    });
    expect(kataStarted.room.roundEndsAtMs).toBe(0);
  });

  it('runs Serikat Dagang lifecycle with secret Kartu Niaga isolation', () => {
    const players = makePlayers(3, 'rm_sd');
    let room: RoomDoc = buildDefaultRoomDoc({
      roomId: 'rm_sd',
      code: 'SDK888',
      gameType: 'serikat_dagang',
      hostUid: 'u_1',
      nowMs: 1000,
    });
    expect(room.gameType).toBe('serikat_dagang');
    expect(room.enabledPacks).toEqual(['kepulauan_nusantara']);

    const upd = dispatchRoomActionBridge({
      room,
      players,
      senderUid: 'u_1',
      action: 'updateSerikatDagangSettings',
      payload: { setupMode: 'cepat', targetVp: 10 },
      nowMs: 1500,
    });
    room = upd.room;
    expect(room.serikatDagangSettings?.setupMode).toBe('cepat');

    const started = dispatchRoomActionBridge({
      room,
      players,
      senderUid: 'u_1',
      action: 'startSerikatDagangRound',
      nowMs: 2000,
    });
    room = started.room;
    let serverState = started.saveServerState!;
    const secrets = { ...(started.replaceRoundSecrets?.secretsByUid ?? {}) };
    expect(room.status).toBe('playing');
    expect(room.serikatDagangState?.phase).toBe('ROLL');

    const turnUid = room.serikatDagangState!.currentTurnUid;
    const rolled = dispatchRoomActionBridge({
      room,
      players,
      senderUid: turnUid,
      action: 'rollSerikatDice',
      serverState,
      playerSecretsByUid: secrets,
      nowMs: 2500,
    });
    room = rolled.room;
    expect(room.serikatDagangState?.lastRoll).not.toBeNull();

    // Force MAIN_ACTIONS & resource stock to test buySerikatCard secret isolation
    room.serikatDagangState!.phase = 'MAIN_ACTIONS';
    room.serikatDagangState!.playersByUid[turnUid].resources = {
      kayu: 0,
      batu: 0,
      rempah: 1,
      padi: 1,
      emas: 1,
    };
    const bought = dispatchRoomActionBridge({
      room,
      players,
      senderUid: turnUid,
      action: 'buySerikatCard',
      serverState,
      actorSecret: secrets[turnUid],
      playerSecretsByUid: secrets,
      nowMs: 3000,
    });
    room = bought.room;
    serverState = bought.saveServerState!;
    expect(bought.upsertSecrets?.[turnUid]?.serikatHand).toHaveLength(1);
    expect(room.serikatDagangState?.playersByUid[turnUid].devCardCount).toBe(1);

    const ended = dispatchRoomActionBridge({
      room,
      players,
      senderUid: turnUid,
      action: 'endSerikatTurn',
      serverState,
      nowMs: 3500,
    });
    expect(ended.room.serikatDagangState?.phase).toBe('ROLL');
    expect(ended.room.serikatDagangState?.turnNumber).toBe(2);
  });
});
