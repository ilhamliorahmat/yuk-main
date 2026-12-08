import { describe, expect, it } from 'vitest';
import type { RoomPlayerDoc, SerikatDevCard, SerikatDevCardType } from '../../types';
import {
  computeLongestRouteLength,
  getHarborRateForPlayer,
  getLegalRoadEdges,
  getLegalSettlementVertices,
  getSerikatTopology,
  totalResources,
} from '../board';
import {
  buildSerikatStructure,
  buySerikatCard,
  createSerikatDagangMatch,
  endSerikatTurn,
  moveSerikatPirate,
  placeSerikatInitial,
  playSerikatCard,
  proposeSerikatTrade,
  respondSerikatTrade,
  rollSerikatDice,
  discardSerikatResources,
  tradeSerikatBank,
} from '../engine';

function makePlayers(count: number): RoomPlayerDoc[] {
  return Array.from({ length: count }, (_, i) => {
    const num = i + 1;
    const uid = `u_${num}`;
    return {
      uid,
      roomId: 'rm_sd',
      displayName: `Nakhoda ${num}`,
      avatarColor: '#F59E0B',
      isHost: num === 1,
      score: 0,
      isReady: true,
      controllerUid: uid,
      isNumpang: false,
      isBrb: false,
      joinedAt: 1000 + num,
      updatedAt: 1000 + num,
    };
  });
}

const noShuffle = <T,>(items: T[]): T[] => [...items];

describe('Serikat Dagang board & engine', () => {
  it('builds standar (19 hex, 9 harbors) and raya (29 hex, 11 harbors) topologies', () => {
    const std = getSerikatTopology('standar');
    expect(std.axialCoords).toHaveLength(19);
    expect(std.harborEdges).toHaveLength(9);

    const raya = getSerikatTopology('raya');
    expect(raya.axialCoords).toHaveLength(29);
    expect(raya.harborEdges).toHaveLength(11);
  });

  it('runs snake draft setup, enforces distance-2 rule, and supports cepat auto-setup', () => {
    const players = makePlayers(3);
    const { state: draftInit } = createSerikatDagangMatch({
      players,
      settings: { boardSize: 'standar', setupMode: 'draft', targetVp: 10 },
      shuffleFn: noShuffle,
    });
    expect(draftInit.phase).toBe('SETUP_PLACE_SETTLEMENT');
    expect(draftInit.setupOrder).toEqual(['u_1', 'u_2', 'u_3', 'u_3', 'u_2', 'u_1']);

    const topo = getSerikatTopology('standar');
    let state = draftInit;
    const firstVertex = topo.vertices[10].id;
    const adjVertex = topo.vertices[10].adjacentVertexIds[0];

    state = placeSerikatInitial({ state, actorUid: 'u_1', targetId: firstVertex }).state;
    expect(state.phase).toBe('SETUP_PLACE_ROAD');

    const road1 = getLegalRoadEdges(
      topo,
      'u_1',
      state.ownersByVertex,
      state.ownersByEdge,
      firstVertex,
    )[0];
    state = placeSerikatInitial({ state, actorUid: 'u_1', targetId: road1 }).state;
    expect(state.phase).toBe('SETUP_PLACE_SETTLEMENT');
    expect(state.currentTurnUid).toBe('u_2');

    // Distance-2 rule rejects vertex adjacent to firstVertex
    expect(() =>
      placeSerikatInitial({ state, actorUid: 'u_2', targetId: adjVertex }),
    ).toThrow();

    // Finish remaining snake draft steps cleanly
    while (state.phase !== 'ROLL') {
      const uid = state.currentTurnUid;
      if (state.phase === 'SETUP_PLACE_SETTLEMENT') {
        const vid = getLegalSettlementVertices(
          topo,
          uid,
          state.ownersByVertex,
          state.ownersByEdge,
          false,
        )[0];
        state = placeSerikatInitial({ state, actorUid: uid, targetId: vid }).state;
      } else if (state.phase === 'SETUP_PLACE_ROAD') {
        const anchor = state.setupLastVertexByUid[uid];
        const eid = getLegalRoadEdges(
          topo,
          uid,
          state.ownersByVertex,
          state.ownersByEdge,
          anchor,
        )[0];
        state = placeSerikatInitial({ state, actorUid: uid, targetId: eid }).state;
      }
    }
    expect(state.phase).toBe('ROLL');
    expect(state.currentTurnUid).toBe('u_1');

    // Cek mode cepat auto-setup
    const { state: fast } = createSerikatDagangMatch({
      players,
      settings: { boardSize: 'standar', setupMode: 'cepat', targetVp: 8 },
      shuffleFn: noShuffle,
    });
    expect(fast.phase).toBe('ROLL');
    for (const uid of fast.turnOrder) {
      expect(fast.playersByUid[uid].kampungCount).toBe(2);
      expect(fast.playersByUid[uid].jalurCount).toBe(2);
      expect(fast.playersByUid[uid].visibleVp).toBe(2);
    }
  });

  it('harvests 1x for kampung, 2x for benteng, blocks pirate hex, and handles roll 7 discard & steal', () => {
    const players = makePlayers(2);
    const { state: init } = createSerikatDagangMatch({
      players,
      settings: { boardSize: 'standar', setupMode: 'cepat', friendlyPirate: false },
      shuffleFn: noShuffle,
    });
    let state = structuredClone(init);

    // Find a resource hex not occupied by pirate
    const prodHex = state.hexes.find(
      (h) => h.index !== state.pirateHexIndex && h.terrain !== 'selat_perompak' && h.token !== null,
    )!;
    const vid = prodHex.vertexIds[0];
    state.ownersByVertex = {
      [String(vid)]: { ownerUid: 'u_2', kind: 'benteng' },
    };
    const resId = prodHex.terrain as Exclude<typeof prodHex.terrain, 'selat_perompak'>;
    const beforeAmt = state.playersByUid.u_2.resources[resId];

    // Roll token number (say token 8 -> [4,4] or any d1+d2 == token)
    const tok = prodHex.token!;
    const d1 = Math.min(6, Math.max(1, tok - 1));
    const d2 = tok - d1;
    state = rollSerikatDice({ state, actorUid: state.currentTurnUid, dicePair: [d1, d2] }).state;
    expect(state.playersByUid.u_2.resources[resId]).toBe(beforeAmt + 2);
    expect(state.phase).toBe('MAIN_ACTIONS');

    // Pirate blocking stops harvest
    state.phase = 'ROLL';
    state.pirateHexIndex = prodHex.index;
    const blockedBefore = state.playersByUid.u_2.resources[resId];
    state = rollSerikatDice({ state, actorUid: state.currentTurnUid, dicePair: [d1, d2] }).state;
    expect(state.playersByUid.u_2.resources[resId]).toBe(blockedBefore);

    // Roll 7 with u_2 having 8 cards triggers DISCARD_WAIT -> discard 4 -> MOVE_PIRATE -> steal
    state.phase = 'ROLL';
    state.playersByUid.u_1.resources = { kayu: 0, batu: 0, rempah: 0, padi: 0, emas: 0 };
    state.playersByUid.u_2.resources = { kayu: 4, batu: 4, rempah: 0, padi: 0, emas: 0 };
    state = rollSerikatDice({ state, actorUid: state.currentTurnUid, dicePair: [3, 4] }).state;
    expect(state.phase).toBe('DISCARD_WAIT');
    expect(state.pendingDiscardUids).toEqual(['u_2']);

    state = discardSerikatResources({
      state,
      actorUid: 'u_2',
      discard: { kayu: 2, batu: 2 },
    }).state;
    expect(totalResources(state.playersByUid.u_2.resources)).toBe(4);
    expect(state.phase).toBe('MOVE_PIRATE');

    const destHex = state.hexes.find((h) => h.index !== state.pirateHexIndex)!;
    state.ownersByVertex[String(destHex.vertexIds[0])] = { ownerUid: 'u_2', kind: 'kampung' };
    state = moveSerikatPirate({
      state,
      actorUid: state.currentTurnUid,
      hexIndex: destHex.index,
      victimUid: 'u_2',
      pickRandomIndexFn: () => 0,
    }).state;
    expect(state.phase).toBe('MAIN_ACTIONS');
    expect(totalResources(state.playersByUid.u_1.resources)).toBe(1);
    expect(totalResources(state.playersByUid.u_2.resources)).toBe(3);
  });

  it('splits longest route DFS at enemy settlements and applies 2:1 / 3:1 / 4:1 harbor rates & barter', () => {
    const topo = getSerikatTopology('standar');
    // Build a chain of 6 edges for u_1 along contiguous vertices
    const chainVertices: number[] = [topo.edges[0].vA, topo.edges[0].vB];
    const chainEdges: number[] = [topo.edges[0].id];
    while (chainEdges.length < 6) {
      const tip = chainVertices[chainVertices.length - 1];
      const nextEdge = topo.vertices[tip].adjacentEdgeIds
        .map((eid) => topo.edges[eid])
        .find((e) => !chainEdges.includes(e.id));
      if (!nextEdge) break;
      const otherV = nextEdge.vA === tip ? nextEdge.vB : nextEdge.vA;
      chainEdges.push(nextEdge.id);
      chainVertices.push(otherV);
    }
    const ownersByEdge: Record<string, string> = {};
    for (const eid of chainEdges) ownersByEdge[String(eid)] = 'u_1';

    expect(
      computeLongestRouteLength(topo, 'u_1', {}, ownersByEdge),
    ).toBe(chainEdges.length);

    // Enemy settlement at middle vertex breaks the 6-edge route into 3 + 3
    const midVertex = chainVertices[3];
    const splitLen = computeLongestRouteLength(
      topo,
      'u_1',
      { [String(midVertex)]: { ownerUid: 'u_2', kind: 'kampung' } },
      ownersByEdge,
    );
    expect(splitLen).toBeLessThan(chainEdges.length);

    // Harbor rate checks
    const specHarbor = topo.harborEdges.find((h) => h.kind === 'kayu')!;
    const genHarbor = topo.harborEdges.find((h) => h.kind === 'umum_3_1')!;
    expect(getHarborRateForPlayer(topo, 'u_1', 'kayu', {})).toBe(4);
    expect(
      getHarborRateForPlayer(
        topo,
        'u_1',
        'kayu',
        { [String(genHarbor.vA)]: { ownerUid: 'u_1', kind: 'kampung' } },
      ),
    ).toBe(3);
    expect(
      getHarborRateForPlayer(
        topo,
        'u_1',
        'kayu',
        { [String(specHarbor.vA)]: { ownerUid: 'u_1', kind: 'kampung' } },
      ),
    ).toBe(2);

    // Bank trade + P2P barter + cancel
    const players = makePlayers(2);
    const { state: init } = createSerikatDagangMatch({
      players,
      settings: { boardSize: 'standar', setupMode: 'cepat' },
      shuffleFn: noShuffle,
    });
    let state = init;
    state.phase = 'MAIN_ACTIONS';
    state.ownersByVertex[String(specHarbor.vA)] = { ownerUid: 'u_1', kind: 'kampung' };
    state.playersByUid.u_1.resources = { kayu: 2, batu: 1, rempah: 0, padi: 0, emas: 0 };
    state.playersByUid.u_2.resources = { kayu: 0, batu: 0, rempah: 0, padi: 2, emas: 0 };

    state = tradeSerikatBank({
      state,
      actorUid: 'u_1',
      giveResource: 'kayu',
      receiveResource: 'emas',
    }).state;
    expect(state.playersByUid.u_1.resources.kayu).toBe(0);
    expect(state.playersByUid.u_1.resources.emas).toBe(1);

    state = proposeSerikatTrade({
      state,
      actorUid: 'u_1',
      targetUid: 'u_2',
      offer: { batu: 1 },
      request: { padi: 1 },
      nowMs: 5000,
    }).state;
    expect(state.pendingTrade).not.toBeNull();

    state = respondSerikatTrade({ state, actorUid: 'u_2', decision: 'accept' }).state;
    expect(state.pendingTrade).toBeNull();
    expect(state.playersByUid.u_1.resources.padi).toBe(1);
    expect(state.playersByUid.u_2.resources.batu).toBe(1);
  });

  it('enforces Kartu Niaga boughtTurn lock, 3-knight Armada Terbesar (+2 VP), and secret Piagam Kejayaan win', () => {
    const players = makePlayers(2);
    const { state: init, handsByUid } = createSerikatDagangMatch({
      players,
      settings: { boardSize: 'standar', setupMode: 'cepat', targetVp: 8 },
      shuffleFn: noShuffle,
    });
    let state = init;
    let hands: Record<string, SerikatDevCard[]> = handsByUid;
    let deck: SerikatDevCardType[] = ['monopoli', 'piagam_kejayaan'];

    state.phase = 'MAIN_ACTIONS';
    state.playersByUid.u_1.resources = { kayu: 1, batu: 1, rempah: 2, padi: 3, emas: 4 };
    state.playersByUid.u_2.resources = { kayu: 3, batu: 0, rempah: 0, padi: 0, emas: 0 };

    const bought = buySerikatCard({
      state,
      devDeck: deck,
      handsByUid: hands,
      actorUid: 'u_1',
    });
    state = bought.state;
    deck = bought.devDeck;
    hands = bought.handsByUid;
    const purchasedCard = hands.u_1[hands.u_1.length - 1];
    expect(purchasedCard.type).toBe('monopoli');

    // Cannot play card bought on the same turn
    expect(() =>
      playSerikatCard({
        state,
        handsByUid: hands,
        actorUid: 'u_1',
        cardId: purchasedCard.id,
        resource: 'kayu',
      }),
    ).toThrow();

    // Advance turn twice back to u_1
    state = endSerikatTurn({ state, actorUid: 'u_1' }).state;
    state = rollSerikatDice({ state, actorUid: 'u_2', dicePair: [1, 2] }).state;
    state = endSerikatTurn({ state, actorUid: 'u_2' }).state;
    state = rollSerikatDice({ state, actorUid: 'u_1', dicePair: [2, 3] }).state;

    // Now monopoli works
    const afterMono = playSerikatCard({
      state,
      handsByUid: hands,
      actorUid: 'u_1',
      cardId: purchasedCard.id,
      resource: 'kayu',
    });
    state = afterMono.state;
    hands = afterMono.handsByUid;
    expect(state.playersByUid.u_1.resources.kayu).toBeGreaterThanOrEqual(4);
    expect(state.playersByUid.u_2.resources.kayu).toBe(0);

    // Give u_1 2 played knights + 1 in hand from earlier turn + visible VP at 5 + secret VP -> hit 8
    state.playersByUid.u_1.knightsPlayed = 2;
    state.devCardPlayedThisTurn = false;
    hands.u_1.push({ id: 'k_3', type: 'kawal_armada', boughtTurn: 1 });
    state.turnNumber = 3;
    // Also place 1 extra kampung vertex legally connected so u_1 has 3+2+... or let Armada + secret push >= 8
    // Add 3 visible kampung + 1 benteng = 5 base VP + 2 Armada = 7 visible VP
    const topo = getSerikatTopology('standar');
    const freeV = getLegalSettlementVertices(topo, 'u_1', state.ownersByVertex, state.ownersByEdge, false)[0];
    state.ownersByVertex[String(freeV)] = { ownerUid: 'u_1', kind: 'benteng' };
    // Play 3rd kawal_armada -> Armada Terbesar (+2 VP)
    const afterKnight = playSerikatCard({
      state,
      handsByUid: hands,
      actorUid: 'u_1',
      cardId: 'k_3',
    });
    state = afterKnight.state;
    hands = afterKnight.handsByUid;
    expect(state.playersByUid.u_1.hasLargestFleet).toBe(true);
    expect(state.playersByUid.u_1.visibleVp).toBe(6);

    // Next move pirate returns to MAIN_ACTIONS, then buy piagam_kejayaan (+1 secret) & upgrade benteng -> win >= 8
    const someHex = state.hexes.find((h) => h.index !== state.pirateHexIndex)!;
    state = moveSerikatPirate({
      state,
      actorUid: 'u_1',
      hexIndex: someHex.index,
      pickRandomIndexFn: () => 0,
    }).state;
    state.playersByUid.u_1.resources = { kayu: 2, batu: 2, rempah: 2, padi: 4, emas: 5 };

    const afterBuyVp = buySerikatCard({
      state,
      devDeck: ['piagam_kejayaan'],
      handsByUid: hands,
      actorUid: 'u_1',
    });
    state = afterBuyVp.state;
    expect(state.playersByUid.u_1.secretVpCount).toBe(1);

    const ownKampungVid = Number(
      Object.entries(state.ownersByVertex).find(
        ([, slot]) => slot.ownerUid === 'u_1' && slot.kind === 'kampung',
      )![0],
    );
    const built = buildSerikatStructure({
      state,
      actorUid: 'u_1',
      kind: 'benteng',
      targetId: ownKampungVid,
    });
    expect(built.finished).toBe(true);
    expect(built.state.phase).toBe('GAME_OVER');
    expect(built.state.winnerUids).toEqual(['u_1']);
    expect(built.state.revealedSecretVpByUid?.u_1).toBe(1);
  });
});
