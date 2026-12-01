import { describe, expect, it } from 'vitest';
import type { RoomPlayerDoc } from '../../types';
import {
  BOS_BOARD_TILES,
  BOS_CFD_BONUS,
  BOS_NASIB_DECK,
  BOS_REJEKI_DECK,
  BOS_STALL_INDICES,
  BOS_TRANSPORT_INDICES,
} from '../board';
import {
  buildBoardStepPath,
  computeZoomCameraTransform,
  getTileGridCoord,
  getTrackCenterPercent,
} from '../choreography';
import {
  areAll22StallsOwned,
  chooseBosSaktiCard,
  computeMovementRoll,
  createBosKakiLimaMatch,
  getCurrentSaktiTaxPercent,
  getStickDiceFaces,
  manageBosPropertyOrDebt,
  proposeBosTrade,
  resolveBosDetention,
  respondBosTrade,
  rollBosKakiLimaTurn,
  sanitizeBosKakiLimaSettings,
  submitBosPropertyAuctionBid,
  submitBosSaktiAuctionBid,
} from '../engine';

function makePlayers(count = 3): RoomPlayerDoc[] {
  const names = ['Budi', 'Siti', 'Andi', 'Rina'];
  return Array.from({ length: count }, (_, idx) => ({
    uid: `u${idx + 1}`,
    roomId: 'r1',
    displayName: names[idx] ?? `Pemain ${idx + 1}`,
    avatarColor: '#F59E0B',
    isHost: idx === 0,
    score: 0,
    isReady: true,
    joinedAt: idx + 1,
    updatedAt: idx + 1,
  }));
}

describe('Bos Kaki Lima Board, Decks & Engine Rules', () => {
  it('defines 40 Indonesian location tiles with exact stalls, transport, tax, and 10% Satpol-PP decks', () => {
    expect(BOS_BOARD_TILES).toHaveLength(40);
    expect(BOS_STALL_INDICES).toHaveLength(22);
    expect(BOS_TRANSPORT_INDICES).toHaveLength(4);
    expect(BOS_BOARD_TILES[0].name).toBe('CFD Bundaran HI');
    expect(BOS_BOARD_TILES[10].name).toBe('Lapas');
    expect(BOS_BOARD_TILES[12].kind).toBe('pajak_penghasilan');
    expect(BOS_BOARD_TILES[20].name).toBe('Parkir Gratis Monas');
    expect(BOS_BOARD_TILES[28].kind).toBe('pajak_penghasilan');
    expect(BOS_BOARD_TILES[30].name).toBe('Ketangkep Satpol-PP');

    expect(BOS_NASIB_DECK).toHaveLength(20);
    expect(BOS_REJEKI_DECK).toHaveLength(20);
    expect(BOS_NASIB_DECK.filter((c) => c.effect === 'ketangkep_satpol')).toHaveLength(2);
    expect(BOS_REJEKI_DECK.filter((c) => c.effect === 'ketangkep_satpol')).toHaveLength(2);
    expect(BOS_NASIB_DECK.filter((c) => c.effect === 'cucu_presiden')).toHaveLength(1);
    expect(BOS_NASIB_DECK.filter((c) => c.effect === 'tahanan_rumah')).toHaveLength(1);
    expect(BOS_REJEKI_DECK.filter((c) => c.effect === 'cucu_presiden')).toHaveLength(1);
    expect(BOS_REJEKI_DECK.filter((c) => c.effect === 'tahanan_rumah')).toHaveLength(1);
  });

  it('supports all 3 Long Stick Dice face variants', () => {
    expect(getStickDiceFaces('pasa_1346')).toEqual([1, 3, 4, 6]);
    expect(getStickDiceFaces('batang_1234')).toEqual([1, 2, 3, 4]);
    expect(getStickDiceFaces('batang_d6')).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it('enforces Special Dice supremacy (invalidates all Twin Dice bonuses and stacks Tahanan Rumah -3)', () => {
    // Twin 3 & 3 + STOP_MOVE => 0 steps, no rethrow
    expect(
      computeMovementRoll({
        d1: 3,
        d2: 3,
        diceCount: 2,
        enableSpecialDice: true,
        specialFace: 'STOP_MOVE',
        tahananRumahActive: false,
      }),
    ).toMatchObject({ steps: 0, twinValid: false, grantsRethrow: false });

    // Twin 3 & 3 + RETHROW => single rethrow (twin invalid)
    expect(
      computeMovementRoll({
        d1: 3,
        d2: 3,
        diceCount: 2,
        enableSpecialDice: true,
        specialFace: 'RETHROW',
        tahananRumahActive: false,
      }),
    ).toMatchObject({ steps: 6, twinValid: false, grantsRethrow: true });

    // Twin 3 & 3 + PLUS_3 => 9 steps once, no rethrow
    expect(
      computeMovementRoll({
        d1: 3,
        d2: 3,
        diceCount: 2,
        enableSpecialDice: true,
        specialFace: 'PLUS_3',
        tahananRumahActive: false,
      }),
    ).toMatchObject({ steps: 9, twinValid: false, grantsRethrow: false });

    // 5 & 3 + MULTIPLIER => 15 steps
    expect(
      computeMovementRoll({
        d1: 5,
        d2: 3,
        diceCount: 2,
        enableSpecialDice: true,
        specialFace: 'MULTIPLIER',
        tahananRumahActive: false,
      }),
    ).toMatchObject({ steps: 15, grantsRethrow: false });

    // 1 & 1 + MINUS_3 => -1 step backward
    expect(
      computeMovementRoll({
        d1: 1,
        d2: 1,
        diceCount: 2,
        enableSpecialDice: true,
        specialFace: 'MINUS_3',
        tahananRumahActive: false,
      }),
    ).toMatchObject({ steps: -1, twinValid: false });

    // 1 & 1 + MINUS_3 + Tahanan Rumah (-3) => -4 steps backward!
    expect(
      computeMovementRoll({
        d1: 1,
        d2: 1,
        diceCount: 2,
        enableSpecialDice: true,
        specialFace: 'MINUS_3',
        tahananRumahActive: true,
      }),
    ).toMatchObject({ steps: -4, tahananRumahPenalty: -3 });

    // Classic mode without Special Dice DOES honor Twin Dice
    expect(
      computeMovementRoll({
        d1: 4,
        d2: 4,
        diceCount: 2,
        enableSpecialDice: false,
        specialFace: null,
        tahananRumahActive: false,
      }),
    ).toMatchObject({ steps: 8, twinValid: true, grantsRethrow: true });
  });

  it('blocks backward MINUS_3 steps from granting CFD bonus and locks try_double in detention when Special Dice is active', () => {
    const match = createBosKakiLimaMatch(
      makePlayers(2),
      { diceVariant: 'batang_1234', diceCount: 2, enableSpecialDice: true },
      () => 0,
    );
    const activeUid = match.currentTurnUid;
    match.playersByUid[activeUid].cash = 10_000_000;
    match.playersByUid[activeUid].position = 0;

    // With rng() => 0, batang_1234 picks index 0 -> d1=1, d2=1; special index 5 ('MINUS_3') when we control rng
    let call = 0;
    const seq = [0, 0, 5 / 6 + 0.01]; // d1=1, d2=1, MINUS_3 (index 5)
    const afterRoll = rollBosKakiLimaTurn(match, activeUid, () => seq[call++] ?? 0);
    expect(afterRoll.playersByUid[activeUid].position).toBe(39);
    expect(afterRoll.lastRoll?.cfdPaid).toBe(0);

    // Detention try_double strictly forbidden when Special Dice is ON
    afterRoll.phase = 'DETENTION_CHOICE';
    afterRoll.currentTurnUid = activeUid;
    afterRoll.playersByUid[activeUid].detention = {
      type: 'lapas',
      tileIndex: 10,
      yearsRemaining: 3,
      enteredThisYear: false,
    };
    expect(() => resolveBosDetention(afterRoll, activeUid, 'try_double')).toThrow();

    // Skipping Tahun without paying decrements remaining years without charging cash
    const afterSkip = resolveBosDetention(afterRoll, activeUid, 'skip_year');
    expect(afterSkip.playersByUid[activeUid].detention?.yearsRemaining).toBe(2);
  });

  it('requires all 22 stalls (ignoring transport hubs) to unlock Dana Patungan and enforces 5% Pajak Penghasilan', () => {
    const match = createBosKakiLimaMatch(makePlayers(2), { diceCount: 1, enableSpecialDice: true });
    const [u1, u2] = match.turnOrder;
    match.potDanaPatungan = 3_000_000;

    // Own 21 stalls + all 4 transport hubs -> Dana Patungan still LOCKED
    for (const idx of BOS_TRANSPORT_INDICES) {
      match.ownersByTile[String(idx)] = { ownerUid: u1, level: 0, mortgaged: false };
    }
    for (const idx of BOS_STALL_INDICES.slice(0, 21)) {
      match.ownersByTile[String(idx)] = { ownerUid: u2, level: 0, mortgaged: false };
    }
    expect(areAll22StallsOwned(match.ownersByTile)).toBe(false);

    // Own the 22nd stall -> UNLOCKED even if transport hubs were unowned!
    delete match.ownersByTile[String(BOS_TRANSPORT_INDICES[0])];
    match.ownersByTile[String(BOS_STALL_INDICES[21])] = {
      ownerUid: u1,
      level: 0,
      mortgaged: false,
    };
    expect(areAll22StallsOwned(match.ownersByTile)).toBe(true);

    // Verify 5% Pajak Penghasilan on tile #13 (index 12)
    match.playersByUid[u1].position = 11; // Batagor -> +1 step lands on #13 (index 12)
    match.playersByUid[u1].yearlyEarnings = 2_000_000;
    match.potDanaPatungan = 0;
    const cashBeforeTax = match.playersByUid[u1].cash;
    // diceVariant pasa_1346 index 0 = 1 step; special face index 4 = PLUS_3 -> use batang_1234 + special OFF
    match.settings.diceVariant = 'batang_1234';
    match.settings.enableSpecialDice = false;
    const taxed = rollBosKakiLimaTurn(match, u1, () => 0);
    // 5% of 2,000,000 = 100,000 into Dana Patungan
    expect(taxed.potDanaPatungan).toBe(100_000);
    expect(taxed.playersByUid[u1].cash).toBe(cashBeforeTax - 100_000);
  });

  it('enforces Kartu Sakti 1-card limit, Bid War progressive 45%->95% tax into Dana Patungan, Cucu Presiden passive & 2-year Lapas', () => {
    const match = createBosKakiLimaMatch(makePlayers(3), {
      saktiTaxMode: 'progressive',
      saktiBaseTaxPercent: 45,
    });
    const [u1, u2, u3] = match.turnOrder;
    expect(getCurrentSaktiTaxPercent(match)).toBe(45);

    // Player u1 already holds Cucu Presiden and draws Tahanan Rumah -> forced SAKTI_CHOICE
    match.playersByUid[u1].kartuSakti = {
      id: 'nasib_cucu_1',
      type: 'cucu_presiden',
      sourceDeck: 'nasib',
      title: 'Cucu Presiden',
    };
    match.phase = 'SAKTI_CHOICE';
    match.pendingSaktiChoice = {
      actorUid: u1,
      existingCard: match.playersByUid[u1].kartuSakti!,
      drawnCard: {
        id: 'rejeki_tahanan_1',
        type: 'tahanan_rumah',
        sourceDeck: 'rejeki',
        title: 'Tahanan Rumah',
      },
    };

    const inAuction = chooseBosSaktiCard(match, u1, 'existing');
    expect(inAuction.phase).toBe('SAKTI_AUCTION');
    expect(inAuction.activeSaktiAuction?.taxRatePercent).toBe(45);
    expect(inAuction.activeSaktiAuction?.eligibleBuyerUids).toEqual([u2, u3]);

    const afterBid = submitBosSaktiAuctionBid(inAuction, u2, 'bid', 1_000_000);
    const settled = submitBosSaktiAuctionBid(afterBid, u3, 'pass');
    // 45% of 1,000,000 = 450,000 into Dana Patungan; seller gets 550,000; next auction tax becomes 50%
    expect(settled.potDanaPatungan).toBe(450_000);
    expect(settled.playersByUid[u1].cash).toBe(12_550_000);
    expect(settled.playersByUid[u2].kartuSakti?.type).toBe('tahanan_rumah');
    expect(getCurrentSaktiTaxPercent(settled)).toBe(50);

    // Cucu Presiden passive clears Ketangkep Satpol-PP (#31) & resets satpolCount = 0 without consuming card
    settled.playersByUid[u1].satpolCount = 2;
    settled.playersByUid[u1].position = 29; // #30 -> +1 steps onto #31 Ketangkep Satpol-PP
    settled.phase = 'ROLL';
    settled.currentTurnIndex = 0;
    settled.currentTurnUid = u1;
    settled.settings.diceVariant = 'batang_1234';
    settled.settings.diceCount = 1;
    settled.settings.enableSpecialDice = false;
    const afterSatpol = rollBosKakiLimaTurn(settled, u1, () => 0);
    expect(afterSatpol.playersByUid[u1].satpolCount).toBe(0);
    expect(afterSatpol.playersByUid[u1].detention).toBeNull();
    expect(afterSatpol.playersByUid[u1].kartuSakti?.type).toBe('cucu_presiden');
    expect(afterSatpol.currentTurnUid).toBe(u2);

    // Upgrade requires owning full color district (Jakarta Pusat = indices 1 & 3)
    afterSatpol.currentTurnIndex = 0;
    afterSatpol.currentTurnUid = u1;
    afterSatpol.ownersByTile['1'] = { ownerUid: u1, level: 0, mortgaged: false };
    expect(() => manageBosPropertyOrDebt(afterSatpol, u1, 'upgrade', 1)).toThrow();
    afterSatpol.ownersByTile['3'] = { ownerUid: u1, level: 0, mortgaged: false };
    const upgraded = manageBosPropertyOrDebt(afterSatpol, u1, 'upgrade', 1);
    expect(upgraded.ownersByTile['1'].level).toBe(1);

    // Tahanan Rumah inside Lapas grants parole with 50% rent split to Dana Patungan & no CFD
    upgraded.phase = 'DETENTION_CHOICE';
    upgraded.currentTurnIndex = 1;
    upgraded.currentTurnUid = u2;
    upgraded.playersByUid[u2].detention = {
      type: 'lapas',
      tileIndex: 10,
      yearsRemaining: 3,
      enteredThisYear: false,
    };
    const paroled = resolveBosDetention(upgraded, u2, 'use_tahanan_rumah');
    expect(paroled.playersByUid[u2].tahananRumahYears).toBe(3);
    expect(paroled.playersByUid[u2].detention).toBeNull();
    expect(paroled.phase).toBe('ROLL');

    // Verify 50% rent split when u1 lands on u2's stall while u2 is under Tahanan Rumah
    paroled.ownersByTile['6'] = { ownerUid: u2, level: 0, mortgaged: false }; // Angkringan Tugu baseRent 100,000
    paroled.currentTurnIndex = 0;
    paroled.currentTurnUid = u1;
    paroled.playersByUid[u1].position = 5; // +1 step lands on #7 index 6
    const potBefore = paroled.potDanaPatungan;
    const u2CashBefore = paroled.playersByUid[u2].cash;
    const afterRent = rollBosKakiLimaTurn(paroled, u1, () => 0);
    expect(afterRent.potDanaPatungan).toBe(potBefore + 50_000);
    expect(afterRent.playersByUid[u2].cash).toBe(u2CashBefore + 50_000);
  });

  it('computes symmetric asymmetric-corner (1.35fr) track centers and backward step paths', () => {
    // Corners sit symmetrically at 0.675 / 11.7 and 11.025 / 11.7
    const cfd = getTileGridCoord(0); // col 10, row 10
    const monas = getTileGridCoord(20); // col 0, row 0
    expect(cfd.edge).toBe('corner');
    expect(monas.edge).toBe('corner');
    expect(cfd.xPercent + monas.xPercent).toBeCloseTo(100, 6);
    expect(cfd.yPercent + monas.yPercent).toBeCloseTo(100, 6);
    expect(getTrackCenterPercent(5)).toBeCloseTo(50, 6);

    // Backward steps wrap cleanly around 40 tiles
    expect(buildBoardStepPath(1, -3)).toEqual([0, 39, 38]);
    expect(computeZoomCameraTransform(0, 1)).toEqual({
      txPercent: 0,
      tyPercent: 0,
      scale: 1,
    });
  });

  it('sanitizes and assigns selectable Indonesian street-hawker character pawns', () => {
    const clean = sanitizeBosKakiLimaSettings({
      pawnSelectionByUid: {
        u1: 'martabak',
        u2: 'jamu',
        u3: 'acak',
        u4: 'invalid_pawn' as never,
      },
    });
    expect(clean.pawnSelectionByUid).toEqual({
      u1: 'martabak',
      u2: 'jamu',
      u3: 'acak',
    });

    const match = createBosKakiLimaMatch(makePlayers(3), clean, () => 0);
    expect(match.playersByUid.u1.pawnId).toBe('martabak');
    expect(match.playersByUid.u2.pawnId).toBe('jamu');
    expect(match.playersByUid.u3.pawnId).toBe('bakso');
  });

  it('enforces consensual two-party trades with full validation, reject/cancel, and target_wealth win check', () => {
    const match = createBosKakiLimaMatch(makePlayers(3), {
      winCondition: 'target_wealth',
      targetWealthAmount: 20_000_000,
    });
    const [u1, u2, u3] = match.turnOrder;
    match.ownersByTile['1'] = { ownerUid: u1, level: 0, mortgaged: false };
    match.ownersByTile['3'] = { ownerUid: u2, level: 1, mortgaged: false };
    match.ownersByTile['6'] = { ownerUid: u2, level: 0, mortgaged: true };

    // Rejects negative/NaN cash, self-trade, empty terms, mortgaged/unowned tiles, blocked phases
    expect(() => proposeBosTrade(match, u1, u1, 100_000, [], 0, [])).toThrow();
    expect(() => proposeBosTrade(match, u1, u2, -50_000, [], 0, [])).toThrow();
    expect(() => proposeBosTrade(match, u1, u2, Number.NaN, [1], 0, [])).toThrow();
    expect(() => proposeBosTrade(match, u1, u2, 0, [], 0, [])).toThrow();
    expect(() => proposeBosTrade(match, u1, u2, 0, [1], 0, [6])).toThrow(); // u2's tile 6 is mortgaged
    expect(() => proposeBosTrade(match, u1, u2, 50_000_000, [1], 0, [])).toThrow();

    const blocked = { ...match, phase: 'PROPERTY_AUCTION' as const };
    expect(() => proposeBosTrade(blocked, u1, u2, 100_000, [], 0, [3])).toThrow();

    // Valid proposal sets pendingTrade WITHOUT mutating cash or ownership yet
    const proposed = proposeBosTrade(match, u1, u2, 500_000, [1], 0, [3], 123456);
    expect(proposed.pendingTrade).toMatchObject({
      proposerUid: u1,
      targetUid: u2,
      offeredCash: 500_000,
      offeredTileIndices: [1],
      requestedCash: 0,
      requestedTileIndices: [3],
    });
    expect(proposed.ownersByTile['1'].ownerUid).toBe(u1);
    expect(proposed.ownersByTile['3'].ownerUid).toBe(u2);

    // Concurrent proposal blocked while pendingTrade is active
    expect(() => proposeBosTrade(proposed, u2, u3, 100_000, [], 0, [])).toThrow();

    // Only proposer can cancel; only target can accept/reject
    expect(() => respondBosTrade(proposed, u1, 'accept')).toThrow();
    expect(() => respondBosTrade(proposed, u3, 'reject')).toThrow();
    expect(() => respondBosTrade(proposed, u2, 'cancel')).toThrow();

    // Reject clears pendingTrade cleanly
    const rejected = respondBosTrade(proposed, u2, 'reject');
    expect(rejected.pendingTrade).toBeNull();
    expect(rejected.ownersByTile['1'].ownerUid).toBe(u1);

    // Re-propose where acceptance pushes u2 over target_wealth (20M) -> triggers GAME_OVER
    match.playersByUid[u2].cash = 19_600_000;
    const winOffer = proposeBosTrade(match, u1, u2, 1_000_000, [1], 0, [], 223456);
    const accepted = respondBosTrade(winOffer, u2, 'accept');
    expect(accepted.pendingTrade).toBeNull();
    expect(accepted.ownersByTile['1'].ownerUid).toBe(u2);
    expect(accepted.playersByUid[u2].cash).toBe(20_600_000);
    expect(accepted.phase).toBe('GAME_OVER');
    expect(accepted.winnerUids).toContain(u2);
  });

  it('excludes bankrupt bidders when evaluating auction settlement in property and Sakti auctions', () => {
    const match = createBosKakiLimaMatch(makePlayers(3));
    const [u1, u2, u3] = match.turnOrder;
    match.playersByUid[u3].isBankrupt = true;

    match.phase = 'PROPERTY_AUCTION';
    match.activeAuction = {
      tileIndex: 1,
      tileName: 'Lapak 1',
      minNextBid: 100_000,
      highestBid: 0,
      highestBidderUid: null,
      highestBidderName: null,
      passedUids: [],
      eligibleUids: [u1, u2, u3],
    };
    const afterBid = submitBosPropertyAuctionBid(match, u1, 'bid', 200_000);
    // When u2 passes, bankrupt u3 must NOT stall auction settlement
    const settled = submitBosPropertyAuctionBid(afterBid, u2, 'pass');
    expect(settled.activeAuction).toBeNull();
    expect(settled.ownersByTile['1'].ownerUid).toBe(u1);
  });
});
