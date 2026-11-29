<?php
declare(strict_types=1);

require_once __DIR__ . '/engine_common.php';

const YUKMAIN_BERCANDA_STANDARD_POINTS = 1;
const YUKMAIN_BERCANDA_GOLDEN_POINTS = 3;
const YUKMAIN_BERCANDA_GHOST_UID = '__system__';
const YUKMAIN_BERCANDA_GHOST_NAME = 'Kartu Acak Sistem';

function yukmain_bercanda_mode_recipe(string $playMode): array
{
    if ($playMode === 'cepat') {
        return ['systemCount' => 5, 'diyCount' => 0];
    }
    if ($playMode === 'gila') {
        return ['systemCount' => 0, 'diyCount' => 8];
    }
    return ['systemCount' => 5, 'diyCount' => 3];
}

function yukmain_bercanda_draw_next(array $deckIds, array $poolById, array $allPoolIds, array &$excludedIds): array
{
    while (!empty($deckIds)) {
        $candidateId = (string) array_shift($deckIds);
        if (isset($excludedIds[$candidateId])) {
            continue;
        }
        if (isset($poolById[$candidateId])) {
            $excludedIds[$candidateId] = true;
            return ['card' => $poolById[$candidateId], 'nextDeckIds' => $deckIds];
        }
    }

    $available = array_values(array_filter(
        $allPoolIds,
        static fn(string $id): bool => !isset($excludedIds[$id])
    ));
    $deckIds = !empty($available) ? yukmain_shuffle($available) : yukmain_shuffle($allPoolIds);
    $fallbackId = (string) array_shift($deckIds);
    $card = $poolById[$fallbackId] ?? $poolById[$allPoolIds[0]];
    $excludedIds[$card['id']] = true;
    return ['card' => $card, 'nextDeckIds' => $deckIds];
}

function yukmain_bercanda_split_prompt(string $promptText, string $answerText): array
{
    $idx = strpos($promptText, '_____');
    if ($idx === false) {
        return [
            'before' => trim($promptText) . ' ',
            'blank'  => $answerText,
            'after'  => '',
        ];
    }
    return [
        'before' => substr($promptText, 0, $idx),
        'blank'  => $answerText,
        'after'  => substr($promptText, $idx + 5),
    ];
}

function yukmain_bercanda_create_diy_slot(int $roundNumber, string $uid, int $slotIndex): array
{
    return [
        'id'        => "diy_r{$roundNumber}_{$uid}_" . ($slotIndex + 1),
        'kind'      => 'diy',
        'text'      => '',
        'packId'    => 'diy',
        'packLabel' => 'Kartu Kosong (DIY)',
    ];
}

function yukmain_merge_bercanda_prompt_pool(array $enabledPacks, array $customPrompts = []): array
{
    $packs = yukmain_packs();
    $builtin = $packs['cuma_bercanda']['prompts'] ?? [];
    $packSet = array_flip(!empty($enabledPacks) ? $enabledPacks : ['tongkrongan', 'kantor_kampus']);

    $filtered = array_values(array_filter(
        $builtin,
        static fn(array $c): bool => isset($packSet[(string) ($c['packId'] ?? '')])
    ));

    $custom = [];
    foreach ($customPrompts as $idx => $raw) {
        $clean = yukmain_sanitize_custom_bercanda_prompt($raw, (int) $idx);
        if ($clean !== null) {
            $clean['packId'] = 'custom';
            $clean['packLabel'] = 'Soal Kustom Host';
            $custom[] = $clean;
        }
    }

    $combined = array_merge($filtered, $custom);
    return count($combined) >= 6 ? $combined : array_merge($builtin, $custom);
}

function yukmain_merge_bercanda_word_pool(array $enabledPacks, array $customCards = []): array
{
    $packs = yukmain_packs();
    $builtin = $packs['cuma_bercanda']['words'] ?? [];
    $packSet = array_flip(!empty($enabledPacks) ? $enabledPacks : ['tongkrongan', 'kantor_kampus']);

    $filtered = array_values(array_filter(
        $builtin,
        static fn(array $c): bool => isset($packSet[(string) ($c['packId'] ?? '')])
    ));

    $custom = [];
    foreach ($customCards as $idx => $raw) {
        $clean = yukmain_sanitize_custom_bercanda_card($raw, (int) $idx);
        if ($clean !== null) {
            $custom[] = [
                'id'        => $clean['id'],
                'kind'      => 'system',
                'text'      => $clean['text'],
                'packId'    => 'custom',
                'packLabel' => 'Kata Kustom Host',
            ];
        }
    }

    $combined = array_merge($filtered, $custom);
    return count($combined) >= 20 ? $combined : array_merge($builtin, $custom);
}

function yukmain_create_cuma_bercanda_round(
    array $players,
    int $roundNumber,
    array $enabledPacks,
    array $customPrompts,
    array $customCards,
    $settingsRaw,
    ?array $previousHandsByUid,
    ?array $previousPromptDeckIds,
    ?array $previousWordDeckIds,
    array $previousGoldenUsedByUid,
    string $roundId,
    int $nowMs
): array {
    $active = yukmain_filter_active_players($players);
    if (count($active) < 2) {
        throw new RuntimeException('Cuma Bercanda membutuhkan minimal 2 pemain aktif (tidak BRB)!');
    }

    $settings = yukmain_sanitize_cuma_bercanda_settings($settingsRaw);
    $recipe = yukmain_bercanda_mode_recipe((string) $settings['playMode']);

    // 1. Prompt Deck -> Draw 1 single-blank sentence prompt
    $promptPool = yukmain_merge_bercanda_prompt_pool($enabledPacks, $customPrompts);
    $promptPoolById = [];
    $allPromptIds = [];
    foreach ($promptPool as $p) {
        $pid = (string) $p['id'];
        $promptPoolById[$pid] = $p;
        $allPromptIds[] = $pid;
    }
    $promptExcluded = [];
    if (is_array($previousPromptDeckIds) && !empty($previousPromptDeckIds)) {
        $promptDeckIds = array_values(array_filter(
            array_map('strval', $previousPromptDeckIds),
            static fn(string $id): bool => isset($promptPoolById[$id])
        ));
    } else {
        $promptDeckIds = yukmain_shuffle($allPromptIds);
    }
    $drawnPrompt = yukmain_bercanda_draw_next($promptDeckIds, $promptPoolById, $allPromptIds, $promptExcluded);

    // 2. Word Deck -> Preserve surviving system cards & replenish per mode recipe
    $wordPool = yukmain_merge_bercanda_word_pool($enabledPacks, $customCards);
    $wordPoolById = [];
    $allWordIds = [];
    foreach ($wordPool as $w) {
        $wid = (string) $w['id'];
        $wordPoolById[$wid] = $w;
        $allWordIds[] = $wid;
    }

    $excludedWordIds = [];
    $handsByUid = [];
    foreach ($active as $p) {
        $uid = (string) $p['uid'];
        $prevHand = is_array($previousHandsByUid[$uid] ?? null) ? $previousHandsByUid[$uid] : [];
        $hand = [];
        foreach ($prevHand as $c) {
            if (($c['kind'] ?? '') !== 'system') {
                continue;
            }
            $cid = (string) ($c['id'] ?? '');
            if (
                $cid !== '' &&
                isset($wordPoolById[$cid]) &&
                !isset($excludedWordIds[$cid]) &&
                count($hand) < $recipe['systemCount']
            ) {
                $hand[] = $wordPoolById[$cid];
                $excludedWordIds[$cid] = true;
            }
        }
        $handsByUid[$uid] = $hand;
    }

    if (is_array($previousWordDeckIds) && !empty($previousWordDeckIds)) {
        $wordDeckIds = array_values(array_filter(
            array_map('strval', $previousWordDeckIds),
            static fn(string $id): bool => isset($wordPoolById[$id]) && !isset($excludedWordIds[$id])
        ));
    } else {
        $remainingIds = array_values(array_filter(
            $allWordIds,
            static fn(string $id): bool => !isset($excludedWordIds[$id])
        ));
        $wordDeckIds = yukmain_shuffle($remainingIds);
    }

    foreach ($active as $p) {
        $uid = (string) $p['uid'];
        while (count($handsByUid[$uid]) < $recipe['systemCount']) {
            $drawn = yukmain_bercanda_draw_next($wordDeckIds, $wordPoolById, $allWordIds, $excludedWordIds);
            $wordDeckIds = $drawn['nextDeckIds'];
            $handsByUid[$uid][] = $drawn['card'];
        }
        for ($i = 0; $i < $recipe['diyCount']; $i++) {
            $handsByUid[$uid][] = yukmain_bercanda_create_diy_slot($roundNumber, $uid, $i);
        }
    }

    $participantUids = [];
    $participantNamesByUid = [];
    $secretsByUid = [];
    foreach ($active as $p) {
        $uid = (string) $p['uid'];
        $participantUids[] = $uid;
        $participantNamesByUid[$uid] = (string) $p['displayName'];
        $secretsByUid[$uid] = [
            'uid'                     => $uid,
            'roundId'                 => $roundId,
            'gameType'                => 'cuma_bercanda',
            'bercandaHand'            => $handsByUid[$uid],
            'bercandaOwnedEntryId'    => null,
            'bercandaSubmittedCardId' => null,
            'createdAt'               => $nowMs,
        ];
    }

    $allPlayerUids = array_flip(array_column($players, 'uid'));
    $goldenUsed = [];
    foreach ($previousGoldenUsedByUid as $gUid) {
        $gStr = (string) $gUid;
        if ($gStr !== '' && isset($allPlayerUids[$gStr]) && !in_array($gStr, $goldenUsed, true)) {
            $goldenUsed[] = $gStr;
        }
    }

    $state = [
        'phase'                 => 'picking',
        'playMode'              => (string) $settings['playMode'],
        'allowGoldenUpvote'     => (bool) $settings['allowGoldenUpvote'],
        'allowSystemGhost'      => (bool) $settings['allowSystemGhost'],
        'promptCard'            => $drawnPrompt['card'],
        'participantUids'       => $participantUids,
        'participantNamesByUid' => $participantNamesByUid,
        'submittedUids'         => [],
        'mulliganUsedUids'      => [],
        'votedUids'             => [],
        'goldenUsedByUid'       => $goldenUsed,
        'entries'               => [],
        'winnerEntryIds'        => [],
        'votesByUid'            => new stdClass(),
    ];

    $serverState = [
        'roundId'               => $roundId,
        'roundNumber'           => $roundNumber,
        'locationName'          => 'Cuma Bercanda',
        'spyUids'               => [],
        'spyNames'              => [],
        'bercandaHandsByUid'    => $handsByUid,
        'bercandaPromptDeckIds' => $drawnPrompt['nextDeckIds'],
        'bercandaWordDeckIds'   => $wordDeckIds,
        'bercandaEntriesMeta'   => new stdClass(),
        'createdAtMs'           => $nowMs,
    ];

    return [
        'roundId'           => $roundId,
        'roundNumber'       => $roundNumber,
        'cumaBercandaState' => $state,
        'serverState'       => $serverState,
        'secretsByUid'      => $secretsByUid,
    ];
}

function yukmain_mulligan_bercanda_cards(
    array $state,
    string $uid,
    array $cardIds,
    array $currentHand,
    array $enabledPacks,
    array $customCards,
    array $wordDeckIds
): array {
    if (($state['phase'] ?? '') !== 'picking') {
        throw new RuntimeException('Tukar kartu hanya dapat dilakukan saat fase memilih kartu.');
    }
    if (($state['playMode'] ?? 'standar') === 'gila') {
        throw new RuntimeException('Mode Gila hanya berisi kartu DIY dan tidak mendukung tukar kartu sistem.');
    }
    $participants = $state['participantUids'] ?? [];
    if (!in_array($uid, $participants, true)) {
        throw new RuntimeException('Hanya pemain aktif ronde ini yang bisa menukar kartu.');
    }
    if (in_array($uid, $state['submittedUids'] ?? [], true)) {
        throw new RuntimeException('Tidak bisa menukar kartu setelah mengirim jawaban.');
    }
    if (in_array($uid, $state['mulliganUsedUids'] ?? [], true)) {
        throw new RuntimeException('Jatah Tukar Kartu Sistem (1x per ronde) sudah terpakai.');
    }

    $targetIds = [];
    foreach ($cardIds as $rawId) {
        $id = (string) $rawId;
        if ($id !== '' && !in_array($id, $targetIds, true)) {
            $targetIds[] = $id;
        }
    }
    if (empty($targetIds)) {
        throw new RuntimeException('Pilih minimal 1 kartu sistem untuk ditukar.');
    }

    $handMap = [];
    $excludedIds = [];
    foreach ($currentHand as $c) {
        $cid = (string) ($c['id'] ?? '');
        if ($cid !== '') {
            $handMap[$cid] = $c;
            $excludedIds[$cid] = true;
        }
    }
    foreach ($targetIds as $tid) {
        if (!isset($handMap[$tid])) {
            throw new RuntimeException('Kartu yang dipilih untuk ditukar tidak ditemukan di tanganmu.');
        }
        if (($handMap[$tid]['kind'] ?? '') !== 'system') {
            throw new RuntimeException('Hanya Kartu Sistem yang bisa ditukar—Kartu DIY bisa langsung kamu tulis bebas.');
        }
    }

    $wordPool = yukmain_merge_bercanda_word_pool($enabledPacks, $customCards);
    $wordPoolById = [];
    $allWordIds = [];
    foreach ($wordPool as $w) {
        $wid = (string) $w['id'];
        $wordPoolById[$wid] = $w;
        $allWordIds[] = $wid;
    }

    $queue = array_values(array_filter(
        array_map('strval', $wordDeckIds),
        static fn(string $id): bool => isset($wordPoolById[$id]) && !isset($excludedIds[$id])
    ));

    $swapSet = array_flip($targetIds);
    $nextHand = [];
    foreach ($currentHand as $c) {
        $cid = (string) ($c['id'] ?? '');
        if (isset($swapSet[$cid])) {
            $drawn = yukmain_bercanda_draw_next($queue, $wordPoolById, $allWordIds, $excludedIds);
            $queue = $drawn['nextDeckIds'];
            $nextHand[] = $drawn['card'];
        } else {
            $nextHand[] = $c;
        }
    }

    $nextMulligan = array_values(array_merge($state['mulliganUsedUids'] ?? [], [$uid]));
    return [
        'nextHand'             => $nextHand,
        'nextWordDeckIds'      => $queue,
        'nextMulliganUsedUids' => $nextMulligan,
        'swappedCount'         => count($targetIds),
    ];
}

function yukmain_submit_bercanda_answer(
    array $state,
    string $uid,
    string $cardId,
    string $customText,
    array $currentHand
): array {
    if (($state['phase'] ?? '') !== 'picking') {
        throw new RuntimeException('Fase pemilihan kartu sudah ditutup.');
    }
    $participants = $state['participantUids'] ?? [];
    if (!in_array($uid, $participants, true)) {
        throw new RuntimeException('Hanya pemain aktif ronde ini yang bisa mengirim jawaban.');
    }
    $submitted = $state['submittedUids'] ?? [];
    if (in_array($uid, $submitted, true)) {
        throw new RuntimeException('Kamu sudah mengirim jawaban untuk ronde ini.');
    }

    $chosenCard = null;
    $nextHand = [];
    foreach ($currentHand as $c) {
        if ($chosenCard === null && (string) ($c['id'] ?? '') === $cardId) {
            $chosenCard = $c;
        } else {
            $nextHand[] = $c;
        }
    }

    if ($chosenCard === null) {
        throw new RuntimeException('Kartu pilihan tidak ditemukan di tanganmu.');
    }

    if (($chosenCard['kind'] ?? 'system') === 'diy') {
        $chosenCard['text'] = yukmain_sanitize_bercanda_diy_text($customText);
    }

    $nextSubmitted = array_values(array_merge($submitted, [$uid]));
    $submittedSet = array_flip($nextSubmitted);
    $allSubmitted = true;
    foreach ($participants as $pUid) {
        if (!isset($submittedSet[(string) $pUid])) {
            $allSubmitted = false;
            break;
        }
    }

    return [
        'chosenCard'        => $chosenCard,
        'nextHand'          => $nextHand,
        'nextSubmittedUids' => $nextSubmitted,
        'allSubmitted'      => $allSubmitted,
    ];
}

function yukmain_transition_bercanda_to_voting(
    array $state,
    array $submissionsByUid,
    array $ghostPool = [],
    array $ghostDeckIds = []
): array {
    $participantsSet = array_flip($state['participantUids'] ?? []);
    $names = $state['participantNamesByUid'] ?? [];
    $pairs = [];
    foreach ($submissionsByUid as $uid => $card) {
        $uStr = (string) $uid;
        if (isset($participantsSet[$uStr]) && is_array($card)) {
            $pairs[] = [
                'uid'  => $uStr,
                'name' => (string) ($names[$uStr] ?? 'Pemain'),
                'card' => $card,
            ];
        }
    }
    if (empty($pairs)) {
        throw new RuntimeException('Belum ada pemain yang mengirim kartu jawaban!');
    }

    $shouldInjectGhost = count($state['participantUids'] ?? []) < 3 || !empty($state['allowSystemGhost']);
    $nextWordDeckIds = $ghostDeckIds;
    if ($shouldInjectGhost) {
        $pool = !empty($ghostPool) ? $ghostPool : yukmain_merge_bercanda_word_pool(['tongkrongan', 'kantor_kampus', 'absurd_gelap']);
        $poolById = [];
        $allIds = [];
        foreach ($pool as $w) {
            $wid = (string) $w['id'];
            $poolById[$wid] = $w;
            $allIds[] = $wid;
        }
        $excluded = [];
        $usedTexts = [];
        foreach ($pairs as $item) {
            $excluded[(string) ($item['card']['id'] ?? '')] = true;
            $usedTexts[mb_strtolower((string) ($item['card']['text'] ?? ''), 'UTF-8')] = true;
        }
        $queue = !empty($nextWordDeckIds) ? array_map('strval', $nextWordDeckIds) : yukmain_shuffle($allIds);
        $drawn = yukmain_bercanda_draw_next($queue, $poolById, $allIds, $excluded);
        $ghostCard = $drawn['card'];
        if (isset($usedTexts[mb_strtolower((string) ($ghostCard['text'] ?? ''), 'UTF-8')])) {
            foreach ($pool as $alt) {
                if (!isset($usedTexts[mb_strtolower((string) ($alt['text'] ?? ''), 'UTF-8')])) {
                    $ghostCard = $alt;
                    break;
                }
            }
        }
        $ghostCard['kind'] = 'system';
        $nextWordDeckIds = $drawn['nextDeckIds'];
        $pairs[] = [
            'uid'  => YUKMAIN_BERCANDA_GHOST_UID,
            'name' => YUKMAIN_BERCANDA_GHOST_NAME,
            'card' => $ghostCard,
        ];
    }

    $shuffled = yukmain_shuffle($pairs);
    $entries = [];
    $entriesMeta = [];
    $ownedEntryIdsByUid = [];
    $promptText = (string) ($state['promptCard']['prompt'] ?? '_____');

    foreach ($shuffled as $index => $item) {
        $entryId = 'sentence_' . ($index + 1);
        $uid = $item['uid'];
        $card = $item['card'];
        $answerText = (string) ($card['text'] ?? '');
        $entries[] = [
            'entryId'           => $entryId,
            'answerText'        => $answerText,
            'completedParts'    => yukmain_bercanda_split_prompt($promptText, $answerText),
            'answerKind'        => null,
            'authorUid'         => null,
            'authorName'        => null,
            'standardVoterUids' => [],
            'goldenVoterUids'   => [],
            'totalPoints'       => 0,
        ];
        $entriesMeta[$entryId] = [
            'entryId'    => $entryId,
            'authorUid'  => $uid,
            'authorName' => $item['name'],
            'answerCard' => $card,
        ];
        if ($uid !== YUKMAIN_BERCANDA_GHOST_UID) {
            $ownedEntryIdsByUid[$uid] = $entryId;
        }
    }

    $nextState = $state;
    $nextState['phase'] = 'voting';
    $nextState['entries'] = $entries;
    $nextState['votedUids'] = [];
    $nextState['winnerEntryIds'] = [];
    $nextState['votesByUid'] = new stdClass();

    return [
        'nextState'          => $nextState,
        'entriesMeta'        => $entriesMeta,
        'ownedEntryIdsByUid' => $ownedEntryIdsByUid,
        'nextWordDeckIds'    => $nextWordDeckIds,
    ];
}

function yukmain_cast_bercanda_upvote(
    array $state,
    array $entriesMeta,
    string $voterUid,
    string $voterName,
    string $kind,
    ?string $targetEntryId
): array {
    if (($state['phase'] ?? '') !== 'voting') {
        throw new RuntimeException('Voting upvote hanya dibuka saat semua kalimat siap dinilai.');
    }

    $participants = $state['participantUids'] ?? [];
    if (!in_array($voterUid, $participants, true)) {
        throw new RuntimeException('Hanya pemain aktif ronde ini yang dapat memberi upvote.');
    }

    $rawVotes = $state['votesByUid'] ?? [];
    $votesByUid = is_array($rawVotes) ? $rawVotes : [];
    if (isset($votesByUid[$voterUid])) {
        throw new RuntimeException('Kamu sudah mengirim keputusan upvote untuk ronde ini.');
    }

    $goldenUsed = array_values($state['goldenUsedByUid'] ?? []);
    $allowGolden = !empty($state['allowGoldenUpvote']);
    $points = 0;
    $resolvedEntryId = null;

    if ($kind === 'skip') {
        $points = 0;
        $resolvedEntryId = null;
    } else {
        if (!$targetEntryId || !isset($entriesMeta[$targetEntryId])) {
            throw new RuntimeException('Kalimat yang dipilih untuk di-upvote tidak ditemukan.');
        }
        $target = $entriesMeta[$targetEntryId];
        if ((string) ($target['authorUid'] ?? '') === $voterUid) {
            throw new RuntimeException('Dilarang meng-upvote kalimat milik sendiri!');
        }
        if ($kind === 'golden') {
            if (!$allowGolden) {
                throw new RuntimeException('Golden Upvote sedang dinonaktifkan oleh Host.');
            }
            if (in_array($voterUid, $goldenUsed, true)) {
                throw new RuntimeException('Golden Upvote hanya dapat dipakai 1 kali per seluruh sesi permainan.');
            }
            $points = YUKMAIN_BERCANDA_GOLDEN_POINTS;
            $goldenUsed[] = $voterUid;
        } elseif ($kind === 'standard') {
            $points = YUKMAIN_BERCANDA_STANDARD_POINTS;
        } else {
            throw new RuntimeException('Jenis upvote tidak dikenali.');
        }
        $resolvedEntryId = $targetEntryId;
    }

    $votesByUid[$voterUid] = [
        'voterUid'      => $voterUid,
        'voterName'     => $voterName,
        'targetEntryId' => $resolvedEntryId,
        'kind'          => $kind,
        'points'        => $points,
    ];

    $nextState = $state;
    $nextState['votedUids'] = array_keys($votesByUid);
    $nextState['goldenUsedByUid'] = $goldenUsed;
    $nextState['votesByUid'] = $votesByUid;

    $allVoted = true;
    foreach ($participants as $pUid) {
        if (!isset($votesByUid[(string) $pUid])) {
            $allVoted = false;
            break;
        }
    }

    return [
        'nextState'            => $nextState,
        'allParticipantsVoted' => $allVoted,
    ];
}

function yukmain_finalize_bercanda_reveal(array $state, array $entriesMeta, int $roundNumber, int $nowMs): array
{
    $rawVotes = $state['votesByUid'] ?? [];
    $votesByUid = is_array($rawVotes) ? $rawVotes : [];

    $tallies = [];
    foreach ($entriesMeta as $entryId => $meta) {
        $tallies[$entryId] = [
            'entryId'           => (string) $entryId,
            'authorUid'         => (string) ($meta['authorUid'] ?? ''),
            'standardVoterUids' => [],
            'goldenVoterUids'   => [],
            'totalPoints'       => 0,
        ];
    }

    $playerScoreDeltas = [];
    foreach ($votesByUid as $vote) {
        $kind = (string) ($vote['kind'] ?? 'skip');
        $targetEntryId = $vote['targetEntryId'] ?? null;
        $voterUid = (string) ($vote['voterUid'] ?? '');
        if ($kind === 'skip' || !$targetEntryId || !isset($tallies[$targetEntryId])) {
            continue;
        }
        $authorUid = $tallies[$targetEntryId]['authorUid'];
        if ($authorUid === $voterUid) {
            continue;
        }
        $pts = ($kind === 'golden') ? YUKMAIN_BERCANDA_GOLDEN_POINTS : YUKMAIN_BERCANDA_STANDARD_POINTS;
        if ($kind === 'golden') {
            $tallies[$targetEntryId]['goldenVoterUids'][] = $voterUid;
        } else {
            $tallies[$targetEntryId]['standardVoterUids'][] = $voterUid;
        }
        $tallies[$targetEntryId]['totalPoints'] += $pts;
        if ($authorUid !== YUKMAIN_BERCANDA_GHOST_UID && $authorUid !== '') {
            $playerScoreDeltas[$authorUid] = ($playerScoreDeltas[$authorUid] ?? 0) + $pts;
        }
    }

    $maxPoints = 0;
    foreach ($tallies as $t) {
        if ($t['totalPoints'] > $maxPoints) {
            $maxPoints = $t['totalPoints'];
        }
    }

    $winnerEntryIds = [];
    $winnerAuthorUids = [];
    if ($maxPoints > 0) {
        foreach ($tallies as $t) {
            if ($t['totalPoints'] === $maxPoints) {
                $winnerEntryIds[] = $t['entryId'];
                if (!in_array($t['authorUid'], $winnerAuthorUids, true)) {
                    $winnerAuthorUids[] = $t['authorUid'];
                }
            }
        }
    }

    $revealedEntries = [];
    foreach (($state['entries'] ?? []) as $entry) {
        $entryId = (string) $entry['entryId'];
        $meta = $entriesMeta[$entryId] ?? [];
        $t = $tallies[$entryId] ?? [
            'standardVoterUids' => [],
            'goldenVoterUids'   => [],
            'totalPoints'       => 0,
        ];
        $authorUid = $meta['authorUid'] ?? null;
        $revealedEntries[] = [
            'entryId'           => $entryId,
            'answerText'        => (string) ($entry['answerText'] ?? ''),
            'completedParts'    => $entry['completedParts'] ?? ['before' => '', 'blank' => '', 'after' => ''],
            'answerKind'        => (string) ($meta['answerCard']['kind'] ?? 'system'),
            'isSystemGhost'     => $authorUid === YUKMAIN_BERCANDA_GHOST_UID,
            'authorUid'         => $authorUid,
            'authorName'        => $meta['authorName'] ?? 'Pemain',
            'standardVoterUids' => $t['standardVoterUids'],
            'goldenVoterUids'   => $t['goldenVoterUids'],
            'totalPoints'       => $t['totalPoints'],
        ];
    }

    usort($revealedEntries, static fn(array $a, array $b): int => $b['totalPoints'] <=> $a['totalPoints']);

    $namesByUid = $state['participantNamesByUid'] ?? [];
    $realWinnerUids = array_values(array_filter(
        $winnerAuthorUids,
        static fn(string $u): bool => $u !== YUKMAIN_BERCANDA_GHOST_UID
    ));
    $systemWon = in_array(YUKMAIN_BERCANDA_GHOST_UID, $winnerAuthorUids, true);
    $winnerDisplayNames = array_map(
        static fn(string $u): string => $u === YUKMAIN_BERCANDA_GHOST_UID
            ? YUKMAIN_BERCANDA_GHOST_NAME
            : (string) ($namesByUid[$u] ?? 'Pemain'),
        $winnerAuthorUids
    );

    $reason = 'Ronde selesai tanpa ada poin upvote yang masuk.';
    if ($maxPoints > 0 && !empty($winnerDisplayNames)) {
        if ($systemWon && empty($realWinnerUids)) {
            $reason = YUKMAIN_BERCANDA_GHOST_NAME . " mencuri mahkota ronde ini dengan +{$maxPoints} poin upvote!";
        } else {
            $reason = implode(' & ', $winnerDisplayNames) . " mencetak kalimat terlucu dengan +{$maxPoints} poin upvote!";
        }
    }

    $nextState = $state;
    $nextState['phase'] = 'reveal';
    $nextState['entries'] = $revealedEntries;
    $nextState['winnerEntryIds'] = $winnerEntryIds;

    $promptSnippet = mb_substr(
        trim((string) preg_replace('/\s+/u', ' ', (string) ($state['promptCard']['prompt'] ?? 'Cuma Bercanda'))),
        0,
        40,
        'UTF-8'
    );
    $roundResult = [
        'roundNumber'     => $roundNumber,
        'winnerTeam'      => 'komikus',
        'reason'          => $reason,
        'locationName'    => "{$promptSnippet}…",
        'guessedLocation' => null,
        'spyUids'         => $realWinnerUids,
        'spyNames'        => $winnerDisplayNames,
        'resolvedAtMs'    => $nowMs,
        'scoresApplied'   => true,
    ];

    return [
        'nextState'   => $nextState,
        'scoreDeltas' => $playerScoreDeltas,
        'roundResult' => $roundResult,
    ];
}
