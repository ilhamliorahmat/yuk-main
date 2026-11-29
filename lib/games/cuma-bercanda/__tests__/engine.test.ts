import { describe, expect, it } from 'vitest';
import type { RoomPlayerDoc } from '../../types';
import {
  BERCANDA_SYSTEM_GHOST_UID,
  castCumaBercandaUpvote,
  createCumaBercandaRound,
  finalizeCumaBercandaReveal,
  mulliganCumaBercandaSystemCards,
  submitCumaBercandaAnswer,
  transitionCumaBercandaToVoting,
} from '../engine';
import {
  BUILTIN_BERCANDA_PROMPTS_ID,
  BUILTIN_BERCANDA_WORDS_ID,
  sanitizeDiyCustomText,
} from '../packs';

function makePlayers(count: number): RoomPlayerDoc[] {
  return Array.from({ length: count }, (_, idx) => ({
    uid: `u${idx + 1}`,
    roomId: 'room_cb',
    displayName: `Pemain ${idx + 1}`,
    avatarColor: '#6366F1',
    isHost: idx === 0,
    score: 0,
    isReady: true,
  }));
}

describe('Cuma Bercanda Word-Card Engine', () => {
  it('ships 60 built-in single-blank prompts and 150 system word cards (210 total) with unique IDs', () => {
    expect(BUILTIN_BERCANDA_PROMPTS_ID).toHaveLength(60);
    expect(BUILTIN_BERCANDA_WORDS_ID).toHaveLength(150);

    const promptIds = new Set(BUILTIN_BERCANDA_PROMPTS_ID.map((p) => p.id));
    const wordIds = new Set(BUILTIN_BERCANDA_WORDS_ID.map((w) => w.id));
    expect(promptIds.size).toBe(60);
    expect(wordIds.size).toBe(150);

    for (const p of BUILTIN_BERCANDA_PROMPTS_ID) {
      expect(p.prompt).toContain('_____');
    }
  });

  it('enforces minimum 2 active players and deals all 3 playmodes (standar 5+3, cepat 5+0, gila 0+8)', () => {
    const twoPlayers = makePlayers(2);
    twoPlayers[1].isBrb = true;

    expect(() =>
      createCumaBercandaRound({
        players: twoPlayers,
        roundNumber: 1,
        enabledPacks: ['tongkrongan'],
      }),
    ).toThrow(/minimal 2 pemain/i);

    twoPlayers[1].isBrb = false;

    const standar = createCumaBercandaRound({
      players: twoPlayers,
      roundNumber: 1,
      enabledPacks: ['tongkrongan'],
      settings: { playMode: 'standar' },
    });
    const u1Standar = standar.secretsByUid.u1.bercandaHand!;
    expect(u1Standar).toHaveLength(8);
    expect(u1Standar.filter((c) => c.kind === 'system')).toHaveLength(5);
    expect(u1Standar.filter((c) => c.kind === 'diy')).toHaveLength(3);
    expect(standar.cumaBercandaState.promptCard.prompt).toContain('_____');

    const cepat = createCumaBercandaRound({
      players: twoPlayers,
      roundNumber: 1,
      enabledPacks: ['kantor_kampus'],
      settings: { playMode: 'cepat' },
    });
    const u1Cepat = cepat.secretsByUid.u1.bercandaHand!;
    expect(u1Cepat).toHaveLength(5);
    expect(u1Cepat.filter((c) => c.kind === 'system')).toHaveLength(5);
    expect(u1Cepat.filter((c) => c.kind === 'diy')).toHaveLength(0);

    const gila = createCumaBercandaRound({
      players: twoPlayers,
      roundNumber: 1,
      enabledPacks: ['absurd_gelap'],
      settings: { playMode: 'gila' },
    });
    const u1Gila = gila.secretsByUid.u1.bercandaHand!;
    expect(u1Gila).toHaveLength(8);
    expect(u1Gila.filter((c) => c.kind === 'system')).toHaveLength(0);
    expect(u1Gila.filter((c) => c.kind === 'diy')).toHaveLength(8);
  });

  it('validates DIY plain text (2..60 chars, strips HTML brackets) and prevents customText spoofing on system cards', () => {
    expect(() => sanitizeDiyCustomText('a')).toThrow(/minimal 2 karakter/i);
    expect(() => sanitizeDiyCustomText('<>')).toThrow(/minimal 2 karakter/i);
    expect(sanitizeDiyCustomText('  <b>ketiduran</b>   di warteg  ')).toBe('bketiduran/b di warteg');
    expect(() => sanitizeDiyCustomText('x'.repeat(61))).toThrow(/maksimal 60 karakter/i);

    const players = makePlayers(3);
    const r1 = createCumaBercandaRound({
      players,
      roundNumber: 1,
      enabledPacks: ['tongkrongan', 'kantor_kampus'],
      settings: { playMode: 'standar' },
    });

    const hand = r1.secretsByUid.u1.bercandaHand!;
    const systemCard = hand.find((c) => c.kind === 'system')!;
    const diyCard = hand.find((c) => c.kind === 'diy')!;

    // Spoofing customText while selecting a system card ID must preserve authoritative system text
    const sysSubmit = submitCumaBercandaAnswer({
      state: r1.cumaBercandaState,
      uid: 'u1',
      cardId: systemCard.id,
      customText: 'teks palsu',
      currentHand: hand,
    });
    expect(sysSubmit.chosenCard.kind).toBe('system');
    expect(sysSubmit.chosenCard.text).toBe(systemCard.text);

    // Submitting a DIY card requires valid customText
    expect(() =>
      submitCumaBercandaAnswer({
        state: r1.cumaBercandaState,
        uid: 'u1',
        cardId: diyCard.id,
        customText: ' ',
        currentHand: hand,
      }),
    ).toThrow(/minimal 2 karakter/i);

    const diySubmit = submitCumaBercandaAnswer({
      state: r1.cumaBercandaState,
      uid: 'u1',
      cardId: diyCard.id,
      customText: 'salah kirim stiker ke dosen',
      currentHand: hand,
    });
    expect(diySubmit.chosenCard.kind).toBe('diy');
    expect(diySubmit.chosenCard.text).toBe('salah kirim stiker ke dosen');
  });

  it('allows 1x System card Mulligan per round in standar/cepat and blocks in gila or after use', () => {
    const players = makePlayers(3);
    const r1 = createCumaBercandaRound({
      players,
      roundNumber: 1,
      enabledPacks: ['tongkrongan', 'kantor_kampus'],
      settings: { playMode: 'standar' },
    });

    const hand = r1.secretsByUid.u1.bercandaHand!;
    const sysIds = hand.filter((c) => c.kind === 'system').slice(0, 2).map((c) => c.id);
    const diyCard = hand.find((c) => c.kind === 'diy')!;

    // Cannot mulligan DIY card
    expect(() =>
      mulliganCumaBercandaSystemCards({
        state: r1.cumaBercandaState,
        uid: 'u1',
        cardIds: [diyCard.id],
        currentHand: hand,
        enabledPacks: ['tongkrongan', 'kantor_kampus'],
        wordDeckIds: r1.serverState.bercandaWordDeckIds,
      }),
    ).toThrow(/Hanya Kartu Sistem/i);

    const swapped = mulliganCumaBercandaSystemCards({
      state: r1.cumaBercandaState,
      uid: 'u1',
      cardIds: sysIds,
      currentHand: hand,
      enabledPacks: ['tongkrongan', 'kantor_kampus'],
      wordDeckIds: r1.serverState.bercandaWordDeckIds,
    });
    expect(swapped.swappedCount).toBe(2);
    expect(swapped.nextHand).toHaveLength(8);
    expect(swapped.nextHand.filter((c) => c.kind === 'system').map((c) => c.id)).not.toContain(sysIds[0]);
    expect(swapped.nextHand.filter((c) => c.kind === 'system').map((c) => c.id)).not.toContain(sysIds[1]);
    expect(swapped.nextMulliganUsedUids).toEqual(['u1']);

    // Second mulligan in same round blocked
    expect(() =>
      mulliganCumaBercandaSystemCards({
        state: { ...r1.cumaBercandaState, mulliganUsedUids: swapped.nextMulliganUsedUids },
        uid: 'u1',
        cardIds: [swapped.nextHand[0].id],
        currentHand: swapped.nextHand,
        enabledPacks: ['tongkrongan', 'kantor_kampus'],
        wordDeckIds: swapped.nextWordDeckIds,
      }),
    ).toThrow(/1x per ronde/i);

    // Gila mode forbids mulligan
    const gila = createCumaBercandaRound({
      players,
      roundNumber: 1,
      enabledPacks: ['tongkrongan'],
      settings: { playMode: 'gila' },
    });
    expect(() =>
      mulliganCumaBercandaSystemCards({
        state: gila.cumaBercandaState,
        uid: 'u1',
        cardIds: [gila.secretsByUid.u1.bercandaHand![0].id],
        currentHand: gila.secretsByUid.u1.bercandaHand!,
        enabledPacks: ['tongkrongan'],
      }),
    ).toThrow(/Mode Gila/i);
  });

  it('injects Kartu Acak Sistem in 2-player games, hides all authorship/kind in voting, and excludes __system__ from player scoreDeltas', () => {
    const players = makePlayers(2);
    const r1 = createCumaBercandaRound({
      players,
      roundNumber: 1,
      enabledPacks: ['tongkrongan'],
      settings: { playMode: 'standar' },
    });

    const u1Hand = r1.secretsByUid.u1.bercandaHand!;
    const u2Hand = r1.secretsByUid.u2.bercandaHand!;
    const u1Diy = u1Hand.find((c) => c.kind === 'diy')!;
    const u2Sys = u2Hand.find((c) => c.kind === 'system')!;

    const sub1 = submitCumaBercandaAnswer({
      state: r1.cumaBercandaState,
      uid: 'u1',
      cardId: u1Diy.id,
      customText: 'utang pinjol atas nama kucing',
      currentHand: u1Hand,
    });
    const sub2 = submitCumaBercandaAnswer({
      state: { ...r1.cumaBercandaState, submittedUids: sub1.nextSubmittedUids },
      uid: 'u2',
      cardId: u2Sys.id,
      currentHand: u2Hand,
    });

    const voting = transitionCumaBercandaToVoting({
      state: { ...r1.cumaBercandaState, submittedUids: sub2.nextSubmittedUids },
      submissionsByUid: { u1: sub1.chosenCard, u2: sub2.chosenCard },
      ghostDeckIds: r1.serverState.bercandaWordDeckIds,
    });

    // 2 players + 1 anonymous System Ghost = 3 entries, all visually identical during voting
    expect(voting.nextState.entries).toHaveLength(3);
    for (const entry of voting.nextState.entries) {
      expect(entry.authorUid).toBeNull();
      expect(entry.authorName).toBeNull();
      expect(entry.answerKind).toBeNull();
      expect(entry.isSystemGhost).toBeUndefined();
      expect(entry.completedParts.blank.length).toBeGreaterThanOrEqual(2);
    }

    const ghostEntry = Object.values(voting.entriesMeta).find(
      (m) => m.authorUid === BERCANDA_SYSTEM_GHOST_UID,
    )!;
    expect(ghostEntry).toBeDefined();

    // Both players vote Golden/Standard for the System Ghost!
    const v1 = castCumaBercandaUpvote({
      state: voting.nextState,
      entriesMeta: voting.entriesMeta,
      voterUid: 'u1',
      voterName: 'Pemain 1',
      kind: 'golden',
      targetEntryId: ghostEntry.entryId,
    });
    const v2 = castCumaBercandaUpvote({
      state: v1.nextState,
      entriesMeta: voting.entriesMeta,
      voterUid: 'u2',
      voterName: 'Pemain 2',
      kind: 'standard',
      targetEntryId: ghostEntry.entryId,
    });
    expect(v2.allParticipantsVoted).toBe(true);

    const revealed = finalizeCumaBercandaReveal({
      state: v2.nextState,
      entriesMeta: voting.entriesMeta,
      roundNumber: 1,
    });

    // Ghost wins +4 totalPoints in reveal display, but scoreDeltas has zero '__system__' entry!
    expect(revealed.nextState.entries[0].entryId).toBe(ghostEntry.entryId);
    expect(revealed.nextState.entries[0].totalPoints).toBe(4);
    expect(revealed.nextState.entries[0].isSystemGhost).toBe(true);
    expect(revealed.scoreDeltas).toEqual({});
    expect(revealed.roundResult.reason).toContain('Kartu Acak Sistem');
  });

  it('carries over unplayed System cards, refreshes DIY slots, and retains spent Golden Upvote in Round 2', () => {
    const players = makePlayers(3);
    const r1 = createCumaBercandaRound({
      players,
      roundNumber: 1,
      enabledPacks: ['tongkrongan', 'kantor_kampus'],
      settings: { playMode: 'standar', allowGoldenUpvote: true },
    });

    const hands: Record<string, typeof r1.secretsByUid.u1.bercandaHand> = {
      u1: r1.secretsByUid.u1.bercandaHand!,
      u2: r1.secretsByUid.u2.bercandaHand!,
      u3: r1.secretsByUid.u3.bercandaHand!,
    };

    // u1 plays a System card; u2 & u3 play DIY cards
    const s1 = submitCumaBercandaAnswer({
      state: r1.cumaBercandaState,
      uid: 'u1',
      cardId: hands.u1!.find((c) => c.kind === 'system')!.id,
      currentHand: hands.u1!,
    });
    const s2 = submitCumaBercandaAnswer({
      state: { ...r1.cumaBercandaState, submittedUids: s1.nextSubmittedUids },
      uid: 'u2',
      cardId: hands.u2!.find((c) => c.kind === 'diy')!.id,
      customText: 'pura-pura ketemu mantan di apotek',
      currentHand: hands.u2!,
    });
    const s3 = submitCumaBercandaAnswer({
      state: { ...r1.cumaBercandaState, submittedUids: s2.nextSubmittedUids },
      uid: 'u3',
      cardId: hands.u3!.find((c) => c.kind === 'diy')!.id,
      customText: 'nyalahin sinyal Wi-Fi tetangga',
      currentHand: hands.u3!,
    });

    const voting = transitionCumaBercandaToVoting({
      state: { ...r1.cumaBercandaState, submittedUids: s3.nextSubmittedUids },
      submissionsByUid: { u1: s1.chosenCard, u2: s2.chosenCard, u3: s3.chosenCard },
    });

    // Self-upvote blocked
    expect(() =>
      castCumaBercandaUpvote({
        state: voting.nextState,
        entriesMeta: voting.entriesMeta,
        voterUid: 'u1',
        voterName: 'Pemain 1',
        kind: 'standard',
        targetEntryId: voting.ownedEntryIdsByUid.u1,
      }),
    ).toThrow(/sendiri/i);

    let voteState = castCumaBercandaUpvote({
      state: voting.nextState,
      entriesMeta: voting.entriesMeta,
      voterUid: 'u1',
      voterName: 'Pemain 1',
      kind: 'golden',
      targetEntryId: voting.ownedEntryIdsByUid.u2,
    }).nextState;
    voteState = castCumaBercandaUpvote({
      state: voteState,
      entriesMeta: voting.entriesMeta,
      voterUid: 'u3',
      voterName: 'Pemain 3',
      kind: 'standard',
      targetEntryId: voting.ownedEntryIdsByUid.u2,
    }).nextState;
    const finalVote = castCumaBercandaUpvote({
      state: voteState,
      entriesMeta: voting.entriesMeta,
      voterUid: 'u2',
      voterName: 'Pemain 2',
      kind: 'skip',
      targetEntryId: null,
    });

    const revealed = finalizeCumaBercandaReveal({
      state: finalVote.nextState,
      entriesMeta: voting.entriesMeta,
      roundNumber: 1,
    });
    expect(revealed.scoreDeltas).toEqual({ u2: 4 });

    const r2 = createCumaBercandaRound({
      players,
      roundNumber: 2,
      enabledPacks: ['tongkrongan', 'kantor_kampus'],
      settings: { playMode: 'standar', allowGoldenUpvote: true },
      previousHandsByUid: { u1: s1.nextHand, u2: s2.nextHand, u3: s3.nextHand },
      previousPromptDeckIds: r1.serverState.bercandaPromptDeckIds,
      previousWordDeckIds: r1.serverState.bercandaWordDeckIds,
      previousGoldenUsedByUid: revealed.nextState.goldenUsedByUid,
    });

    expect(r2.cumaBercandaState.goldenUsedByUid).toEqual(['u1']);
    const u1R2 = r2.secretsByUid.u1.bercandaHand!;
    expect(u1R2).toHaveLength(8);
    expect(u1R2.filter((c) => c.kind === 'system')).toHaveLength(5);
    expect(u1R2.filter((c) => c.kind === 'diy')).toHaveLength(3);
    // Remaining 4 unplayed system cards from Round 1 preserved in order
    const remainingSysR1 = s1.nextHand.filter((c) => c.kind === 'system').map((c) => c.id);
    expect(u1R2.slice(0, 4).map((c) => c.id)).toEqual(remainingSysR1);
  });
});
