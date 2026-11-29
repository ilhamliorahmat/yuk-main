import { describe, expect, it } from 'vitest';
import type { RoomPlayerDoc } from '../../types';
import { getMejaRankLabel, MEJA_DECK_LIST, sanitizeMejaDeckId } from '../decks';
import {
  dealMejaPembohongRound,
  isClaimHonest,
  playMejaCards,
  resolveMejaChallenge,
  startNextMejaSubRound,
} from '../engine';

function makePlayer(uid: string, name: string): RoomPlayerDoc {
  return {
    uid,
    roomId: 'room_meja',
    displayName: name,
    avatarColor: '#F59E0B',
    isHost: uid === 'u1',
    score: 0,
    isReady: true,
    isBrb: false,
  };
}

describe('Meja Pembohong Engine (Game #9)', () => {
  it('deals 5 private cards per player with zero card leakage on public state', () => {
    const deal = dealMejaPembohongRound({
      roundId: 'r1',
      roundNumber: 1,
      players: [makePlayer('u1', 'Andi'), makePlayer('u2', 'Budi'), makePlayer('u3', 'Citra')],
      settings: { mode: 'silinder' },
      createdAtMs: 1000,
    });

    expect(deal.mejaPembohongState.deckId).toBe('kartu_remi');
    expect(deal.mejaPembohongState.livingUids).toHaveLength(3);
    expect(deal.mejaPembohongState.handCountByUid.u1).toBe(5);
    expect(deal.mejaPembohongState.handCountByUid.u2).toBe(5);
    expect(deal.mejaPembohongState.handCountByUid.u3).toBe(5);

    // Public state must never expose trap slots or actual hand ranks
    expect(JSON.stringify(deal.mejaPembohongState)).not.toContain('mejaHandsByUid');
    expect(JSON.stringify(deal.mejaPembohongState)).not.toContain('trapSlot');

    expect(deal.playerSecrets.u1.mejaHand).toHaveLength(5);
    expect(deal.playerSecrets.u2.mejaHand).toHaveLength(5);
  });

  it('requires at least 2 active players and skips BRB players', () => {
    const p1 = makePlayer('u1', 'Andi');
    const p2 = { ...makePlayer('u2', 'Budi'), isBrb: true };
    expect(() =>
      dealMejaPembohongRound({
        roundId: 'r1',
        roundNumber: 1,
        players: [p1, p2],
      }),
    ).toThrow(/Minimal 2/i);
  });

  it('treats Joker as wild card for any table rank', () => {
    expect(
      isClaimHonest(
        [
          { id: 'c1', rank: 'raja' },
          { id: 'c2', rank: 'joker' },
        ],
        'raja',
      ),
    ).toBe(true);
    expect(
      isClaimHonest(
        [
          { id: 'c1', rank: 'raja' },
          { id: 'c2', rank: 'as' },
        ],
        'raja',
      ),
    ).toBe(false);
  });

  it('supports all 5 illustrated Indonesian decks with kartu_remi default', () => {
    expect(MEJA_DECK_LIST.map((d) => d.id)).toEqual([
      'kartu_remi',
      'jajanan_pasar',
      'jajanan_sd',
      'kota_indonesia',
      'kerjaan_rumah',
    ]);
    expect(sanitizeMejaDeckId('unknown_deck')).toBe('kartu_remi');
    expect(getMejaRankLabel('jajanan_pasar', 'raja')).toBe('Klepon');
    expect(getMejaRankLabel('jajanan_sd', 'ratu')).toBe('Cimol');
    expect(getMejaRankLabel('kota_indonesia', 'as')).toBe('Yogyakarta');
    expect(getMejaRankLabel('kerjaan_rumah', 'joker')).toBe('Bebas Piket');

    const deal = dealMejaPembohongRound({
      roundId: 'r_sd',
      roundNumber: 1,
      players: [makePlayer('u1', 'Andi'), makePlayer('u2', 'Budi')],
      settings: { mode: 'silinder', deckId: 'jajanan_sd' },
      rng: () => 0.1,
    });
    expect(deal.mejaPembohongState.deckId).toBe('jajanan_sd');
    expect(deal.mejaPembohongState.eventLog[0]).toContain(
      getMejaRankLabel('jajanan_sd', deal.mejaPembohongState.tableRank).toUpperCase(),
    );
    expect(deal.serverState.locationName).toBe(
      `Meja ${getMejaRankLabel('jajanan_sd', deal.mejaPembohongState.tableRank)}`,
    );
  });

  it('eliminates the liar on bullet match and crowns last survivor in silinder mode', () => {
    const deal = dealMejaPembohongRound({
      roundId: 'r1',
      roundNumber: 1,
      players: [makePlayer('u1', 'Andi'), makePlayer('u2', 'Budi')],
      settings: { mode: 'silinder' },
      rng: () => 0.05, // trapSlot = 1 for immediate lethal click test
    });

    const firstUid = deal.mejaPembohongState.currentTurnUid;
    const secondUid = deal.mejaPembohongState.turnOrder.find((u) => u !== firstUid)!;

    // Force a guaranteed lie on firstUid's hand
    const hands = {
      ...deal.serverState.mejaHandsByUid!,
      [firstUid]: [
        {
          id: 'lie_1',
          rank: (deal.mejaPembohongState.tableRank === 'raja' ? 'as' : 'raja') as 'as' | 'raja',
        },
        ...deal.serverState.mejaHandsByUid![firstUid].slice(1),
      ],
    };

    const played = playMejaCards({
      state: deal.mejaPembohongState,
      handsByUid: hands,
      actorUid: firstUid,
      cardIds: ['lie_1'],
      claimId: 'claim_1',
    });

    expect(played.nextState.currentTurnUid).toBe(secondUid);
    expect(played.nextState.pileCardCount).toBe(1);
    expect(played.nextHandsByUid[firstUid]).toHaveLength(4);

    const challenged = resolveMejaChallenge({
      state: played.nextState,
      challengerUid: secondUid,
      pendingClaimCards: played.playedCards,
      trapSlotByUid: deal.serverState.mejaTrapSlotByUid!,
    });

    expect(challenged.challengeReveal.wasLie).toBe(true);
    expect(challenged.challengeReveal.hitBullet).toBe(true);
    expect(challenged.challengeReveal.eliminatedUid).toBe(firstUid);
    expect(challenged.matchFinished).toBe(true);
    expect(challenged.nextState.phase).toBe('reveal');
    expect(challenged.nextState.winnerUids).toEqual([secondUid]);
    expect(challenged.scoreDeltas[secondUid]).toBe(6); // +1 survive +1 duel +4 champion
  });

  it('allows ANY living out-of-turn player to shout BOHONG (Free-For-All) and enforces expectedClaimId atomicity', () => {
    const deal = dealMejaPembohongRound({
      roundId: 'r_ffa',
      roundNumber: 1,
      players: [
        makePlayer('u1', 'Andi'),
        makePlayer('u2', 'Budi'),
        makePlayer('u3', 'Citra'),
        makePlayer('u4', 'Deni'),
      ],
      settings: { mode: 'silinder', deckId: 'kota_indonesia' },
      rng: () => 0.95, // non-lethal shot check unless high step
    });

    const firstUid = deal.mejaPembohongState.currentTurnUid;
    const nextTurnUid = deal.mejaPembohongState.turnOrder[1];
    const thirdOutOfTurnUid = deal.mejaPembohongState.turnOrder[2];
    const fourthEliminatedUid = deal.mejaPembohongState.turnOrder[3];

    const hands = {
      ...deal.serverState.mejaHandsByUid!,
      [firstUid]: [
        {
          id: 'bluff_kota',
          rank: (deal.mejaPembohongState.tableRank === 'raja' ? 'as' : 'raja') as 'as' | 'raja',
        },
        ...deal.serverState.mejaHandsByUid![firstUid].slice(1),
      ],
    };

    const played = playMejaCards({
      state: deal.mejaPembohongState,
      handsByUid: hands,
      actorUid: firstUid,
      cardIds: ['bluff_kota'],
      claimId: 'claim_ffa_1',
      expectedClaimId: null,
    });

    // Current turn is nextTurnUid, NOT thirdOutOfTurnUid
    expect(played.nextState.currentTurnUid).toBe(nextTurnUid);

    // Self-accusation MUST throw
    expect(() =>
      resolveMejaChallenge({
        state: played.nextState,
        challengerUid: firstUid,
        pendingClaimCards: played.playedCards,
        trapSlotByUid: deal.serverState.mejaTrapSlotByUid!,
      }),
    ).toThrow(/sendiri/i);

    // Eliminated player MUST throw
    const stateWithElim = {
      ...played.nextState,
      livingUids: played.nextState.livingUids.filter((u) => u !== fourthEliminatedUid),
      eliminatedUids: [fourthEliminatedUid],
    };
    expect(() =>
      resolveMejaChallenge({
        state: stateWithElim,
        challengerUid: fourthEliminatedUid,
        pendingClaimCards: played.playedCards,
        trapSlotByUid: deal.serverState.mejaTrapSlotByUid!,
      }),
    ).toThrow(/bertahan/i);

    // Stale expectedClaimId race guard MUST throw
    expect(() =>
      resolveMejaChallenge({
        state: played.nextState,
        challengerUid: thirdOutOfTurnUid,
        pendingClaimCards: played.playedCards,
        trapSlotByUid: deal.serverState.mejaTrapSlotByUid!,
        expectedClaimId: 'stale_claim_id',
      }),
    ).toThrow(/berubah/i);

    expect(() =>
      playMejaCards({
        state: played.nextState,
        handsByUid: played.nextHandsByUid,
        actorUid: nextTurnUid,
        cardIds: [played.nextHandsByUid[nextTurnUid][0].id],
        claimId: 'claim_2',
        expectedClaimId: null, // stale! claim_ffa_1 is on the table
      }),
    ).toThrow(/berubah/i);

    // Out-of-turn third player succeeds with matching expectedClaimId!
    const challenged = resolveMejaChallenge({
      state: played.nextState,
      challengerUid: thirdOutOfTurnUid,
      pendingClaimCards: played.playedCards,
      trapSlotByUid: deal.serverState.mejaTrapSlotByUid!,
      expectedClaimId: 'claim_ffa_1',
    });

    expect(challenged.challengeReveal.challengerUid).toBe(thirdOutOfTurnUid);
    expect(challenged.challengeReveal.wasLie).toBe(true);
    expect(challenged.nextState.deckId).toBe('kota_indonesia');
  });

  it('awards +2 points cleanly and runs next sub-round in cepat mode', () => {
    const deal = dealMejaPembohongRound({
      roundId: 'r2',
      roundNumber: 1,
      players: [makePlayer('u1', 'Andi'), makePlayer('u2', 'Budi')],
      settings: { mode: 'cepat' },
      rng: () => 0.1,
    });

    const firstUid = deal.mejaPembohongState.currentTurnUid;
    const secondUid = deal.mejaPembohongState.turnOrder.find((u) => u !== firstUid)!;
    const tableRank = deal.mejaPembohongState.tableRank;

    const hands = {
      ...deal.serverState.mejaHandsByUid!,
      [firstUid]: [{ id: 'truth_1', rank: tableRank }],
    };

    const played = playMejaCards({
      state: deal.mejaPembohongState,
      handsByUid: hands,
      actorUid: firstUid,
      cardIds: ['truth_1'],
      claimId: 'claim_truth',
    });

    const challenged = resolveMejaChallenge({
      state: played.nextState,
      challengerUid: secondUid,
      pendingClaimCards: played.playedCards,
      trapSlotByUid: deal.serverState.mejaTrapSlotByUid!,
    });

    expect(challenged.challengeReveal.wasLie).toBe(false);
    expect(challenged.challengeReveal.winnerUid).toBe(firstUid);
    expect(challenged.scoreDeltas[firstUid]).toBe(2);
    expect(challenged.nextState.phase).toBe('challenge_reveal');

    const sub2 = startNextMejaSubRound({
      state: challenged.nextState,
      trapSlotByUid: deal.serverState.mejaTrapSlotByUid!,
    });
    expect(sub2.matchFinished).toBe(false);
    expect(sub2.nextState.subRoundNumber).toBe(2);
    expect(sub2.nextHandsByUid[firstUid]).toHaveLength(5);
    expect(sub2.nextHandsByUid[secondUid]).toHaveLength(5);
  });
});
