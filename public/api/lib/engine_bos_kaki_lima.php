<?php
declare(strict_types=1);

require_once __DIR__ . '/engine_common.php';

const YUKMAIN_BOS_STARTING_CASH = 12000000;
const YUKMAIN_BOS_CFD_BONUS = 2000000;
const YUKMAIN_BOS_SATPOL_FINE = 500000;
const YUKMAIN_BOS_LAPAS_BAIL = 1500000;

const YUKMAIN_BOS_UPGRADE_LABELS = [
    'Tenda Sederhana',
    'Gerobak Lampu',
    'Warung Tenda',
    'Ruko Kaki Lima',
    'Pusat Kuliner',
];

const YUKMAIN_BOS_SPECIAL_DICE_FACES = [
    'RETHROW',
    'NEXT_PLOT',
    'STOP_MOVE',
    'MULTIPLIER',
    'PLUS_3',
    'MINUS_3',
];

const YUKMAIN_BOS_DISTRICT_TILE_INDICES = [
    'brown'      => [1, 3],
    'light_blue' => [6, 8, 9],
    'magenta'    => [11, 13, 14],
    'orange'     => [16, 18, 19],
    'red'        => [21, 23, 24],
    'yellow'     => [26, 27, 29],
    'green'      => [31, 32, 34],
    'navy'       => [37, 39],
];

function yukmain_bos_data(): array
{
    $packs = yukmain_packs();
    return is_array($packs['bos_kaki_lima'] ?? null) ? $packs['bos_kaki_lima'] : [];
}

function yukmain_bos_tiles(): array
{
    $tiles = yukmain_bos_data()['tiles'] ?? [];
    return is_array($tiles) ? $tiles : [];
}

function yukmain_bos_stall_indices(): array
{
    $out = [];
    foreach (yukmain_bos_tiles() as $t) {
        if (($t['kind'] ?? '') === 'stall') {
            $out[] = (int) $t['index'];
        }
    }
    return $out;
}

function yukmain_bos_transport_indices(): array
{
    $out = [];
    foreach (yukmain_bos_tiles() as $t) {
        if (($t['kind'] ?? '') === 'transport') {
            $out[] = (int) $t['index'];
        }
    }
    return $out;
}

function yukmain_bos_card_by_id(string $id): ?array
{
    $data = yukmain_bos_data();
    foreach (['nasibDeck', 'rejekiDeck'] as $key) {
        foreach (($data[$key] ?? []) as $card) {
            if (($card['id'] ?? '') === $id) {
                return $card;
            }
        }
    }
    return null;
}

function yukmain_bos_format_rupiah(int $amount): string
{
    $sign = $amount < 0 ? '-' : '';
    $abs = abs($amount);
    return $sign . 'Rp ' . number_format($abs, 0, ',', '.');
}

function yukmain_bos_stick_faces(string $variant): array
{
    if ($variant === 'pasa_1346') return [1, 3, 4, 6];
    if ($variant === 'batang_1234') return [1, 2, 3, 4];
    return [1, 2, 3, 4, 5, 6];
}

function yukmain_bos_append_log(array $log, string $entry): array
{
    array_unshift($log, $entry);
    return array_slice($log, 0, 18);
}

function yukmain_bos_build_step_path(int $fromIndex, int $signedSteps): array
{
    $start = (($fromIndex % 40) + 40) % 40;
    if ($signedSteps === 0) return [];
    $dir = $signedSteps > 0 ? 1 : -1;
    $total = abs($signedSteps);
    $path = [];
    for ($i = 1; $i <= $total; $i++) {
        $path[] = ((($start + $dir * $i) % 40) + 40) % 40;
    }
    return $path;
}

function yukmain_bos_finalize_for_json(array $state): array
{
    $state['ownersByTile'] = empty($state['ownersByTile']) ? new stdClass() : $state['ownersByTile'];
    $state['playersByUid'] = empty($state['playersByUid']) ? new stdClass() : $state['playersByUid'];
    return $state;
}

function yukmain_bos_normalize_state(array $state): array
{
    if (!is_array($state['ownersByTile'] ?? null)) {
        $state['ownersByTile'] = [];
    }
    if (!is_array($state['playersByUid'] ?? null)) {
        $state['playersByUid'] = [];
    }
    if (!array_key_exists('pendingTrade', $state)) {
        $state['pendingTrade'] = null;
    }
    return $state;
}

function yukmain_bos_compute_movement_roll(
    int $d1,
    ?int $d2,
    int $diceCount,
    bool $enableSpecialDice,
    ?string $specialFace,
    bool $tahananRumahActive
): array {
    $isTwinRaw = ($diceCount === 2 && $d2 !== null && $d1 === $d2);
    // Special Dice overrules everything: Twin Dice bonuses are INVALID whenever Special Dice is enabled.
    $twinValid = (!$enableSpecialDice && $isTwinRaw);

    if ($enableSpecialDice && $specialFace === 'STOP_MOVE') {
        return [
            'steps'               => 0,
            'tahananRumahPenalty' => 0,
            'isTwinRaw'           => $isTwinRaw,
            'twinValid'           => false,
            'grantsRethrow'       => false,
            'triggersNextPlot'    => false,
        ];
    }

    if ($enableSpecialDice && $specialFace === 'MULTIPLIER') {
        $baseSteps = ($diceCount === 2 && $d2 !== null) ? ($d1 * $d2) : ($d1 * 2);
    } else {
        $baseSteps = $d1 + (($diceCount === 2 && $d2 !== null) ? $d2 : 0);
    }

    $specialMod = 0;
    if ($enableSpecialDice && $specialFace === 'PLUS_3') $specialMod = 3;
    if ($enableSpecialDice && $specialFace === 'MINUS_3') $specialMod = -3;

    $tahananRumahPenalty = $tahananRumahActive ? -3 : 0;
    $steps = $baseSteps + $specialMod + $tahananRumahPenalty;

    return [
        'steps'               => $steps,
        'tahananRumahPenalty' => $tahananRumahPenalty,
        'isTwinRaw'           => $isTwinRaw,
        'twinValid'           => $twinValid,
        'grantsRethrow'       => ($enableSpecialDice && $specialFace === 'RETHROW') || (!$enableSpecialDice && $twinValid),
        'triggersNextPlot'    => ($enableSpecialDice && $specialFace === 'NEXT_PLOT'),
    ];
}

function yukmain_bos_all_22_stalls_owned(array $ownersByTile): bool
{
    foreach (yukmain_bos_stall_indices() as $idx) {
        if (!isset($ownersByTile[(string) $idx]) && !isset($ownersByTile[$idx])) {
            return false;
        }
    }
    return true;
}

function yukmain_bos_count_owned_stalls(array $ownersByTile): int
{
    $owned = 0;
    foreach (yukmain_bos_stall_indices() as $idx) {
        if (isset($ownersByTile[(string) $idx]) || isset($ownersByTile[$idx])) {
            $owned++;
        }
    }
    return $owned;
}

function yukmain_bos_get_ownership(array $ownersByTile, int $tileIndex): ?array
{
    $own = $ownersByTile[(string) $tileIndex] ?? $ownersByTile[$tileIndex] ?? null;
    return is_array($own) ? $own : null;
}

function yukmain_bos_set_ownership(array &$ownersByTile, int $tileIndex, array $own): void
{
    $ownersByTile[(string) $tileIndex] = $own;
}

function yukmain_bos_unset_ownership(array &$ownersByTile, int $tileIndex): void
{
    unset($ownersByTile[(string) $tileIndex], $ownersByTile[$tileIndex]);
}

function yukmain_bos_owns_full_district(array $ownersByTile, string $uid, string $district): bool
{
    $indices = YUKMAIN_BOS_DISTRICT_TILE_INDICES[$district] ?? [];
    if (empty($indices)) return false;
    foreach ($indices as $idx) {
        $own = yukmain_bos_get_ownership($ownersByTile, (int) $idx);
        if (!$own || ($own['ownerUid'] ?? '') !== $uid || !empty($own['mortgaged'])) {
            return false;
        }
    }
    return true;
}

function yukmain_bos_compute_tile_rent(int $tileIndex, array $ownersByTile): int
{
    $own = yukmain_bos_get_ownership($ownersByTile, $tileIndex);
    if (!$own || !empty($own['mortgaged'])) return 0;
    $tiles = yukmain_bos_tiles();
    $tile = $tiles[$tileIndex] ?? null;
    if (!is_array($tile)) return 0;

    $kind = (string) ($tile['kind'] ?? '');
    if ($kind === 'stall') {
        $baseRent = (int) ($tile['baseRent'] ?? 100000);
        $levels = is_array($tile['rentsByLevel'] ?? null) ? $tile['rentsByLevel'] : [$baseRent];
        $lvl = (int) ($own['level'] ?? 0);
        if ($lvl > 0) {
            $idx = min($lvl, count($levels) - 1);
            return (int) ($levels[$idx] ?? $levels[0]);
        }
        $district = (string) ($tile['district'] ?? '');
        if ($district !== '' && yukmain_bos_owns_full_district($ownersByTile, (string) $own['ownerUid'], $district)) {
            return $baseRent * 2;
        }
        return $baseRent;
    }

    if ($kind === 'transport') {
        $hubCount = 0;
        foreach (yukmain_bos_transport_indices() as $idx) {
            $tOwn = yukmain_bos_get_ownership($ownersByTile, $idx);
            if ($tOwn && ($tOwn['ownerUid'] ?? '') === ($own['ownerUid'] ?? '') && empty($tOwn['mortgaged'])) {
                $hubCount++;
            }
        }
        $base = (int) ($tile['baseRent'] ?? 250000);
        return (int) ($base * pow(2, max(0, $hubCount - 1)));
    }

    return 0;
}

function yukmain_bos_compute_net_worth(array $state, string $uid): int
{
    $p = $state['playersByUid'][$uid] ?? null;
    if (!is_array($p) || !empty($p['isBankrupt'])) return 0;
    $total = (int) ($p['cash'] ?? 0);
    $tiles = yukmain_bos_tiles();
    foreach (($state['ownersByTile'] ?? []) as $key => $own) {
        if (!is_array($own) || ($own['ownerUid'] ?? '') !== $uid) continue;
        $tile = $tiles[(int) $key] ?? null;
        if (!is_array($tile)) continue;
        $basePrice = (int) ($tile['price'] ?? 0);
        $total += !empty($own['mortgaged']) ? intdiv($basePrice, 2) : $basePrice;
        $lvl = (int) ($own['level'] ?? 0);
        $upgradeCost = (int) ($tile['upgradeCost'] ?? 0);
        if ($lvl > 0 && $upgradeCost > 0) {
            $total += $lvl * $upgradeCost;
        }
    }
    return $total;
}

function yukmain_bos_find_next_plot(int $fromPos, array $ownersByTile): int
{
    $tiles = yukmain_bos_tiles();
    for ($offset = 1; $offset <= 40; $offset++) {
        $idx = ($fromPos + $offset) % 40;
        $tile = $tiles[$idx] ?? null;
        if (is_array($tile) && ($tile['kind'] ?? '') === 'stall' && yukmain_bos_get_ownership($ownersByTile, $idx) === null) {
            return $idx;
        }
    }
    return ($fromPos + 1) % 40;
}

function yukmain_bos_current_sakti_tax_percent(array $state): int
{
    $settings = $state['settings'] ?? [];
    $base = max(0, min(95, (int) ($settings['saktiBaseTaxPercent'] ?? 45)));
    if (($settings['saktiTaxMode'] ?? 'progressive') === 'fixed') {
        return $base;
    }
    return min(95, $base + ((int) ($state['saktiAuctionCount'] ?? 0)) * 5);
}

function yukmain_bos_create_match(array $players, $rawSettings = null): array
{
    $activePlayers = yukmain_filter_active_players($players);
    if (count($activePlayers) < 2) {
        throw new RuntimeException('Minimal 2 pemain aktif (tidak BRB) untuk memulai Bos Kaki Lima.');
    }
    $capped = array_slice($activePlayers, 0, 8);
    $settings = yukmain_sanitize_bos_kaki_lima_settings($rawSettings);
    $turnOrder = yukmain_shuffle(array_column($capped, 'uid'));

    $pawnPool = ['bakso', 'kopi', 'padang', 'martabak', 'jamu', 'sate'];
    $pawnSelections = is_array($settings['pawnSelectionByUid'] ?? null)
        ? $settings['pawnSelectionByUid']
        : [];

    $playersByUid = [];
    foreach ($capped as $idx => $p) {
        $uid = (string) $p['uid'];
        $chosen = (string) ($pawnSelections[$uid] ?? 'acak');
        if ($chosen !== 'acak' && in_array($chosen, $pawnPool, true)) {
            $resolvedPawn = $chosen;
        } else {
            $resolvedPawn = $pawnPool[random_int(0, count($pawnPool) - 1)];
        }
        $playersByUid[$uid] = [
            'uid'               => $uid,
            'displayName'       => (string) $p['displayName'],
            'avatarColor'       => (string) $p['avatarColor'],
            'pawnId'            => $resolvedPawn,
            'cash'              => YUKMAIN_BOS_STARTING_CASH,
            'position'          => 0,
            'yearlyEarnings'    => 0,
            'satpolCount'       => 0,
            'doubleStreak'      => 0,
            'detention'         => null,
            'tahananRumahYears' => 0,
            'kartuSakti'        => null,
            'isBankrupt'        => false,
            'yearsTaken'        => 0,
        ];
    }

    $data = yukmain_bos_data();
    $nasibIds = yukmain_shuffle(array_column($data['nasibDeck'] ?? [], 'id'));
    $rejekiIds = yukmain_shuffle(array_column($data['rejekiDeck'] ?? [], 'id'));

    $firstUid = (string) $turnOrder[0];
    $firstName = (string) ($playersByUid[$firstUid]['displayName'] ?? 'Bos');

    $state = [
        'phase'                       => 'ROLL',
        'settings'                    => $settings,
        'currentYear'                 => 1,
        'turnOrder'                   => $turnOrder,
        'currentTurnIndex'            => 0,
        'currentTurnUid'              => $firstUid,
        'currentTurnName'             => $firstName,
        'potDanaPatungan'             => 0,
        'saktiAuctionCount'           => 0,
        'pendingRethrow'              => false,
        'pendingNextPlotAfterResolve' => false,
        'canEndTurnAfterActions'      => false,
        'playersByUid'                => $playersByUid,
        'ownersByTile'                => [],
        'nasibDeckIds'                => $nasibIds,
        'rejekiDeckIds'               => $rejekiIds,
        'lastRoll'                    => null,
        'lastDrawnCard'               => null,
        'pendingTilePrompt'           => null,
        'activeAuction'               => null,
        'pendingSaktiChoice'          => null,
        'activeSaktiAuction'          => null,
        'pendingDebt'                 => null,
        'pendingTrade'                => null,
        'winnerUids'                  => [],
        'winnerNames'                 => [],
        'winReason'                   => null,
        'eventLog'                    => ["Tahun 1 dimulai! {$firstName} mendapat giliran pertama dari CFD Bundaran HI."],
    ];

    return yukmain_bos_finalize_for_json($state);
}

function yukmain_bos_check_winner(array &$state): bool
{
    $solventUids = [];
    foreach ($state['turnOrder'] as $uid) {
        if (empty($state['playersByUid'][$uid]['isBankrupt'])) {
            $solventUids[] = (string) $uid;
        }
    }

    if (count($solventUids) <= 1) {
        $winUid = $solventUids[0] ?? (string) $state['turnOrder'][0];
        $winName = (string) ($state['playersByUid'][$winUid]['displayName'] ?? 'Juara');
        $state['phase'] = 'GAME_OVER';
        $state['pendingTrade'] = null;
        $state['winnerUids'] = [$winUid];
        $state['winnerNames'] = [$winName];
        $state['winReason'] = "{$winName} bertahan sebagai satu-satunya Bos Kaki Lima yang tidak bangkrut!";
        $state['eventLog'] = yukmain_bos_append_log($state['eventLog'], "MENANG! {$state['winReason']}");
        return true;
    }

    $settings = $state['settings'] ?? [];
    if (($settings['winCondition'] ?? 'last_standing') === 'target_wealth') {
        $target = (int) ($settings['targetWealthAmount'] ?? 25000000);
        $reached = [];
        foreach ($solventUids as $uid) {
            if (yukmain_bos_compute_net_worth($state, $uid) >= $target) {
                $reached[] = $uid;
            }
        }
        if (!empty($reached)) {
            usort($reached, static fn(string $a, string $b): int => yukmain_bos_compute_net_worth($state, $b) <=> yukmain_bos_compute_net_worth($state, $a));
            $topWorth = yukmain_bos_compute_net_worth($state, $reached[0]);
            $winners = array_values(array_filter($reached, static fn(string $u): bool => yukmain_bos_compute_net_worth($state, $u) === $topWorth));
            $winnerNames = array_map(static fn(string $u): string => (string) $state['playersByUid'][$u]['displayName'], $winners);
            $state['phase'] = 'GAME_OVER';
            $state['pendingTrade'] = null;
            $state['winnerUids'] = $winners;
            $state['winnerNames'] = $winnerNames;
            $state['winReason'] = implode(' & ', $winnerNames) . ' mencapai target kekayaan ' . yukmain_bos_format_rupiah($target) . '!';
            $state['eventLog'] = yukmain_bos_append_log($state['eventLog'], "MENANG! {$state['winReason']}");
            return true;
        }
    }

    if (($settings['winCondition'] ?? 'last_standing') === 'year_cap' && ((int) $state['currentYear']) > ((int) ($settings['yearCapLimit'] ?? 15))) {
        $ranked = $solventUids;
        usort($ranked, static fn(string $a, string $b): int => yukmain_bos_compute_net_worth($state, $b) <=> yukmain_bos_compute_net_worth($state, $a));
        $topWorth = yukmain_bos_compute_net_worth($state, $ranked[0]);
        $winners = array_values(array_filter($ranked, static fn(string $u): bool => yukmain_bos_compute_net_worth($state, $u) === $topWorth));
        $winnerNames = array_map(static fn(string $u): string => (string) $state['playersByUid'][$u]['displayName'], $winners);
        $state['phase'] = 'GAME_OVER';
        $state['pendingTrade'] = null;
        $state['winnerUids'] = $winners;
        $state['winnerNames'] = $winnerNames;
        $cap = (int) ($settings['yearCapLimit'] ?? 15);
        $state['winReason'] = "Batas {$cap} Tahun tercapai! Kekayaan tertinggi (" . yukmain_bos_format_rupiah($topWorth) . ') dimenangkan ' . implode(' & ', $winnerNames) . '.';
        $state['eventLog'] = yukmain_bos_append_log($state['eventLog'], "SELESAI! {$state['winReason']}");
        return true;
    }

    return false;
}

function yukmain_bos_return_sakti_to_deck(array &$state, array $card): void
{
    $id = (string) ($card['id'] ?? '');
    if ($id === '') return;
    if (($card['sourceDeck'] ?? 'nasib') === 'nasib') {
        if (!in_array($id, $state['nasibDeckIds'], true)) {
            $state['nasibDeckIds'][] = $id;
        }
    } elseif (!in_array($id, $state['rejekiDeckIds'], true)) {
        $state['rejekiDeckIds'][] = $id;
    }
}

function yukmain_bos_credit_cash(array &$player, int $amount): void
{
    if ($amount <= 0) return;
    $player['cash'] = ((int) ($player['cash'] ?? 0)) + $amount;
    $player['yearlyEarnings'] = ((int) ($player['yearlyEarnings'] ?? 0)) + $amount;
}

function yukmain_bos_charge_or_debt(
    array &$state,
    string $debtorUid,
    int $amount,
    string $reason,
    ?string $creditorUid,
    bool $goesToPatungan,
    string $postAction
): bool {
    if ($amount <= 0) return true;
    if (!isset($state['playersByUid'][$debtorUid])) return true;

    $debtorCash = (int) ($state['playersByUid'][$debtorUid]['cash'] ?? 0);
    if ($debtorCash >= $amount) {
        $state['playersByUid'][$debtorUid]['cash'] = $debtorCash - $amount;
        if ($goesToPatungan) {
            $state['potDanaPatungan'] = ((int) ($state['potDanaPatungan'] ?? 0)) + $amount;
        }
        if ($creditorUid !== null && isset($state['playersByUid'][$creditorUid])) {
            $creditor = &$state['playersByUid'][$creditorUid];
            if (((int) ($creditor['tahananRumahYears'] ?? 0)) > 0) {
                $halfOwner = intdiv($amount, 2);
                $halfPot = $amount - $halfOwner;
                yukmain_bos_credit_cash($creditor, $halfOwner);
                $state['potDanaPatungan'] = ((int) ($state['potDanaPatungan'] ?? 0)) + $halfPot;
                $state['eventLog'] = yukmain_bos_append_log(
                    $state['eventLog'],
                    "{$creditor['displayName']} (Tahanan Rumah) hanya terima 50% (" . yukmain_bos_format_rupiah($halfOwner) . '); ' . yukmain_bos_format_rupiah($halfPot) . ' masuk ke Dana Patungan!'
                );
            } else {
                yukmain_bos_credit_cash($creditor, $amount);
            }
            unset($creditor);
        }
        return true;
    }

    $state['phase'] = 'BANKRUPTCY_RECOVERY';
    $state['pendingDebt'] = [
        'debtorUid'      => $debtorUid,
        'amount'         => $amount,
        'reason'         => $reason,
        'creditorUid'    => $creditorUid,
        'goesToPatungan' => $goesToPatungan,
        'postAction'     => $postAction,
    ];
    $dName = (string) ($state['playersByUid'][$debtorUid]['displayName'] ?? 'Pemain');
    $state['eventLog'] = yukmain_bos_append_log(
        $state['eventLog'],
        "{$dName} kekurangan dana (" . yukmain_bos_format_rupiah($amount) . ") untuk {$reason}. Gadai/jual aset atau nyatakan bangkrut!"
    );
    return false;
}

function yukmain_bos_apply_masuk_lapas(array &$state, string $uid, string $reason): void
{
    if (!isset($state['playersByUid'][$uid])) return;
    $p = &$state['playersByUid'][$uid];
    $p['satpolCount'] = 0;
    $p['doubleStreak'] = 0;
    $p['position'] = 10; // #11 Lapas
    $yearsRemaining = (($p['kartuSakti']['type'] ?? '') === 'cucu_presiden') ? 2 : 3;
    $p['detention'] = [
        'type'            => 'lapas',
        'tileIndex'       => 10,
        'yearsRemaining'  => $yearsRemaining,
        'enteredThisYear' => true,
    ];
    $state['pendingRethrow'] = false;
    $state['pendingNextPlotAfterResolve'] = false;
    $state['pendingTilePrompt'] = null;
    $state['eventLog'] = yukmain_bos_append_log(
        $state['eventLog'],
        "{$p['displayName']} MASUK LAPAS (#11) selama {$yearsRemaining} Tahun! ({$reason} · Hitungan Satpol-PP direset ke 0)"
    );
    unset($p);
}

function yukmain_bos_apply_ketangkep_satpol(array &$state, string $uid, string $reason): void
{
    if (!isset($state['playersByUid'][$uid])) return;
    $p = &$state['playersByUid'][$uid];

    if (($p['kartuSakti']['type'] ?? '') === 'cucu_presiden') {
        $p['satpolCount'] = 0;
        $p['doubleStreak'] = 0;
        $state['eventLog'] = yukmain_bos_append_log(
            $state['eventLog'],
            "Pasif Kartu Sakti Cucu Presiden! {$p['displayName']} langsung bebas dari Ketangkep Satpol-PP & pelanggaran direset ke 0!"
        );
        unset($p);
        return;
    }

    if (((int) ($p['satpolCount'] ?? 0)) >= 3) {
        unset($p);
        yukmain_bos_apply_masuk_lapas($state, $uid, "Pelanggaran Satpol-PP ke-4 ({$reason})");
        return;
    }

    $p['satpolCount'] = ((int) ($p['satpolCount'] ?? 0)) + 1;
    $p['doubleStreak'] = 0;
    $p['position'] = 30; // #31 Ketangkep Satpol-PP
    $p['detention'] = [
        'type'            => 'satpol',
        'tileIndex'       => 30,
        'yearsRemaining'  => 1,
        'enteredThisYear' => true,
    ];
    $state['pendingRethrow'] = false;
    $state['pendingNextPlotAfterResolve'] = false;
    $state['pendingTilePrompt'] = null;
    $state['eventLog'] = yukmain_bos_append_log(
        $state['eventLog'],
        "{$p['displayName']} Ketangkep Satpol-PP (#31 · 1 Tahun)! Rekam pelanggaran: {$p['satpolCount']}/3."
    );
    unset($p);
}

function yukmain_bos_advance_to_next_player(array &$state): void
{
    $currUid = (string) ($state['currentTurnUid'] ?? '');
    if (isset($state['playersByUid'][$currUid])) {
        $active = &$state['playersByUid'][$currUid];
        $active['yearlyEarnings'] = 0;
        $active['yearsTaken'] = ((int) ($active['yearsTaken'] ?? 0)) + 1;
        if (((int) ($active['tahananRumahYears'] ?? 0)) > 0) {
            $active['tahananRumahYears'] = max(0, ((int) $active['tahananRumahYears']) - 1);
            if ($active['tahananRumahYears'] === 0) {
                $state['eventLog'] = yukmain_bos_append_log(
                    $state['eventLog'],
                    "Masa Tahanan Rumah {$active['displayName']} resmi berakhir."
                );
            }
        }
        unset($active);
    }

    if (yukmain_bos_check_winner($state)) return;

    $total = count($state['turnOrder']);
    $currIdx = (int) ($state['currentTurnIndex'] ?? 0);
    $nextIdx = $currIdx;
    $wrapped = false;

    for ($i = 1; $i <= $total; $i++) {
        $candidateIdx = ($currIdx + $i) % $total;
        if ($candidateIdx <= $currIdx) {
            $wrapped = true;
        }
        $candidateUid = (string) $state['turnOrder'][$candidateIdx];
        $candidate = $state['playersByUid'][$candidateUid] ?? null;
        if (is_array($candidate) && empty($candidate['isBankrupt'])) {
            $nextIdx = $candidateIdx;
            break;
        }
    }

    if ($wrapped) {
        $state['currentYear'] = ((int) ($state['currentYear'] ?? 1)) + 1;
        if (yukmain_bos_check_winner($state)) return;
    }

    $state['currentTurnIndex'] = $nextIdx;
    $nextUid = (string) $state['turnOrder'][$nextIdx];
    $state['currentTurnUid'] = $nextUid;
    $state['currentTurnName'] = (string) ($state['playersByUid'][$nextUid]['displayName'] ?? 'Pemain');
    $state['pendingRethrow'] = false;
    $state['pendingNextPlotAfterResolve'] = false;
    $state['canEndTurnAfterActions'] = false;
    $state['pendingTilePrompt'] = null;
    $state['activeAuction'] = null;
    $state['pendingSaktiChoice'] = null;
    $state['activeSaktiAuction'] = null;
    $state['pendingDebt'] = null;

    if (!empty($state['playersByUid'][$nextUid]['detention'])) {
        $state['playersByUid'][$nextUid]['detention']['enteredThisYear'] = false;
        $state['phase'] = 'DETENTION_CHOICE';
    } else {
        $state['phase'] = 'ROLL';
    }
}

function yukmain_bos_continue_post_resolution(array &$state, string $actorUid): void
{
    if (yukmain_bos_check_winner($state)) return;
    $actor = $state['playersByUid'][$actorUid] ?? null;
    if (!is_array($actor) || !empty($actor['isBankrupt'])) {
        yukmain_bos_advance_to_next_player($state);
        return;
    }
    if (!empty($actor['detention']['enteredThisYear'])) {
        yukmain_bos_advance_to_next_player($state);
        return;
    }

    if (!empty($state['pendingNextPlotAfterResolve'])) {
        $state['pendingNextPlotAfterResolve'] = false;
        $oldPos = (int) ($actor['position'] ?? 0);
        $nextPlotIdx = yukmain_bos_find_next_plot($oldPos, $state['ownersByTile']);
        $crossedCfd = ($nextPlotIdx < $oldPos);
        $state['playersByUid'][$actorUid]['position'] = $nextPlotIdx;
        $cfdMsg = '';
        if ($crossedCfd && ((int) ($state['playersByUid'][$actorUid]['tahananRumahYears'] ?? 0)) === 0) {
            yukmain_bos_credit_cash($state['playersByUid'][$actorUid], YUKMAIN_BOS_CFD_BONUS);
            $cfdMsg = ' (+' . yukmain_bos_format_rupiah(YUKMAIN_BOS_CFD_BONUS) . ' CFD)';
        }
        $nextTile = yukmain_bos_tiles()[$nextPlotIdx];
        $state['eventLog'] = yukmain_bos_append_log(
            $state['eventLog'],
            "Dadu Spesial NEXT PLOT! {$actor['displayName']} melompat ke #{$nextTile['number']} {$nextTile['name']}{$cfdMsg}."
        );
        yukmain_bos_resolve_landed_tile($state, $actorUid);
        return;
    }

    if (!empty($state['pendingRethrow'])) {
        $state['pendingRethrow'] = false;
        $state['phase'] = 'ROLL';
        $state['eventLog'] = yukmain_bos_append_log(
            $state['eventLog'],
            "{$actor['displayName']} mendapat giliran lempar ulang di Tahun {$state['currentYear']}!"
        );
        return;
    }

    yukmain_bos_advance_to_next_player($state);
}

function yukmain_bos_draw_scene_card(array &$state, string $deck): array
{
    $data = yukmain_bos_data();
    $deckKey = $deck === 'nasib' ? 'nasibDeck' : 'rejekiDeck';
    $queueKey = $deck === 'nasib' ? 'nasibDeckIds' : 'rejekiDeckIds';

    if (empty($state[$queueKey])) {
        $heldSaktiIds = [];
        foreach (($state['playersByUid'] ?? []) as $p) {
            if (!empty($p['kartuSakti']['id'])) {
                $heldSaktiIds[$p['kartuSakti']['id']] = true;
            }
        }
        $pool = [];
        foreach (($data[$deckKey] ?? []) as $c) {
            $eff = (string) ($c['effect'] ?? '');
            if (($eff === 'cucu_presiden' || $eff === 'tahanan_rumah') && isset($heldSaktiIds[$c['id']])) {
                continue;
            }
            $pool[] = (string) $c['id'];
        }
        $state[$queueKey] = yukmain_shuffle($pool);
    }

    $drawnId = array_shift($state[$queueKey]) ?? ($deck === 'nasib' ? 'nasib_2' : 'rejeki_1');
    $card = yukmain_bos_card_by_id((string) $drawnId) ?? ($data[$deckKey][0] ?? [
        'id'          => 'fallback',
        'deck'        => $deck,
        'title'       => 'Angin Segar',
        'description' => 'Semangat dagang hari ini!',
        'effect'      => 'cash_gain',
        'amount'      => 500000,
    ]);
    $eff = (string) ($card['effect'] ?? '');
    if ($eff !== 'cucu_presiden' && $eff !== 'tahanan_rumah') {
        $state[$queueKey][] = $drawnId;
    }
    $state['lastDrawnCard'] = $card;
    return $card;
}

function yukmain_bos_resolve_landed_tile(array &$state, string $actorUid): void
{
    $actor = $state['playersByUid'][$actorUid] ?? null;
    $tiles = yukmain_bos_tiles();
    $tile = is_array($actor) ? ($tiles[(int) ($actor['position'] ?? 0)] ?? null) : null;
    if (!is_array($actor) || !is_array($tile)) {
        yukmain_bos_continue_post_resolution($state, $actorUid);
        return;
    }

    $kind = (string) ($tile['kind'] ?? '');
    $postAction = !empty($state['pendingNextPlotAfterResolve'])
        ? 'next_plot'
        : (!empty($state['pendingRethrow']) ? 'rethrow' : 'end_turn');

    if ($kind === 'cfd' || $kind === 'lapas') {
        if ($kind === 'lapas') {
            $state['eventLog'] = yukmain_bos_append_log(
                $state['eventLog'],
                "{$actor['displayName']} melewati/menengok Lapas (#11) dengan aman."
            );
        }
        yukmain_bos_continue_post_resolution($state, $actorUid);
        return;
    }

    if ($kind === 'satpol_pp') {
        yukmain_bos_apply_ketangkep_satpol($state, $actorUid, 'Mendarat di #31 Ketangkep Satpol-PP');
        yukmain_bos_continue_post_resolution($state, $actorUid);
        return;
    }

    if ($kind === 'parkir_gratis') {
        $unlocked = yukmain_bos_all_22_stalls_owned($state['ownersByTile']);
        $pot = (int) ($state['potDanaPatungan'] ?? 0);
        if ($unlocked && $pot > 0) {
            $state['potDanaPatungan'] = 0;
            yukmain_bos_credit_cash($state['playersByUid'][$actorUid], $pot);
            $state['eventLog'] = yukmain_bos_append_log(
                $state['eventLog'],
                "{$actor['displayName']} mengklaim seluruh Dana Patungan sebesar " . yukmain_bos_format_rupiah($pot) . ' di Parkir Gratis Monas!'
            );
        } elseif (!$unlocked) {
            $ownedCount = yukmain_bos_count_owned_stalls($state['ownersByTile']);
            $state['eventLog'] = yukmain_bos_append_log(
                $state['eventLog'],
                "{$actor['displayName']} mendarat di Parkir Gratis Monas (#21), namun Dana Patungan masih terkunci ({$ownedCount}/22 lapak terisi)."
            );
        } else {
            $state['eventLog'] = yukmain_bos_append_log(
                $state['eventLog'],
                "{$actor['displayName']} mendarat di Parkir Gratis Monas (#21), namun isi Dana Patungan masih Rp 0."
            );
        }
        yukmain_bos_continue_post_resolution($state, $actorUid);
        return;
    }

    if ($kind === 'kena_palak') {
        $tax = (int) ($tile['taxAmount'] ?? 1000000);
        $paid = yukmain_bos_charge_or_debt($state, $actorUid, $tax, (string) $tile['name'], null, true, $postAction);
        if (!$paid) return;
        $state['eventLog'] = yukmain_bos_append_log(
            $state['eventLog'],
            "{$actor['displayName']} {$tile['name']} sebesar " . yukmain_bos_format_rupiah($tax) . ' → masuk Dana Patungan!'
        );
        yukmain_bos_continue_post_resolution($state, $actorUid);
        return;
    }

    if ($kind === 'pajak_penghasilan') {
        $yearly = (int) ($actor['yearlyEarnings'] ?? 0);
        $tax = (int) round($yearly * 0.05);
        if ($tax > 0) {
            $reason = 'Pajak Penghasilan 5% (dari ' . yukmain_bos_format_rupiah($yearly) . ')';
            $paid = yukmain_bos_charge_or_debt($state, $actorUid, $tax, $reason, null, true, $postAction);
            if (!$paid) return;
            $state['eventLog'] = yukmain_bos_append_log(
                $state['eventLog'],
                "{$actor['displayName']} Bayar Pajak Penghasilan 5% = " . yukmain_bos_format_rupiah($tax) . ' ke Dana Patungan!'
            );
        } else {
            $state['eventLog'] = yukmain_bos_append_log(
                $state['eventLog'],
                "{$actor['displayName']} mendarat di Pajak Penghasilan (Pendapatan Tahun ini Rp 0 → Pajak Rp 0)."
            );
        }
        yukmain_bos_continue_post_resolution($state, $actorUid);
        return;
    }

    if ($kind === 'nasib' || $kind === 'rejeki') {
        $card = yukmain_bos_draw_scene_card($state, $kind);
        $state['eventLog'] = yukmain_bos_append_log(
            $state['eventLog'],
            "{$actor['displayName']} menarik {$tile['name']}: \"{$card['title']}\""
        );

        $eff = (string) ($card['effect'] ?? '');
        if ($eff === 'ketangkep_satpol') {
            yukmain_bos_apply_ketangkep_satpol($state, $actorUid, (string) $card['title']);
            yukmain_bos_continue_post_resolution($state, $actorUid);
            return;
        }
        if ($eff === 'masuk_lapas') {
            yukmain_bos_apply_masuk_lapas($state, $actorUid, (string) $card['title']);
            yukmain_bos_continue_post_resolution($state, $actorUid);
            return;
        }
        if ($eff === 'cucu_presiden' || $eff === 'tahanan_rumah') {
            $newCard = [
                'id'         => (string) $card['id'],
                'type'       => $eff,
                'sourceDeck' => (string) $card['deck'],
                'title'      => $eff === 'cucu_presiden' ? 'Cucu Presiden' : 'Tahanan Rumah',
            ];
            $existingCard = $state['playersByUid'][$actorUid]['kartuSakti'] ?? null;
            if (!is_array($existingCard)) {
                $state['playersByUid'][$actorUid]['kartuSakti'] = $newCard;
                $state['eventLog'] = yukmain_bos_append_log(
                    $state['eventLog'],
                    "{$actor['displayName']} menyimpan Kartu Sakti: {$newCard['title']}!"
                );
                yukmain_bos_continue_post_resolution($state, $actorUid);
                return;
            }
            $state['phase'] = 'SAKTI_CHOICE';
            $state['pendingSaktiChoice'] = [
                'actorUid'     => $actorUid,
                'existingCard' => $existingCard,
                'drawnCard'    => $newCard,
            ];
            return;
        }
        if ($eff === 'cash_gain') {
            yukmain_bos_credit_cash($state['playersByUid'][$actorUid], (int) ($card['amount'] ?? 0));
            yukmain_bos_continue_post_resolution($state, $actorUid);
            return;
        }
        if ($eff === 'cash_pay_pot') {
            $amt = (int) ($card['amount'] ?? 0);
            $paid = yukmain_bos_charge_or_debt($state, $actorUid, $amt, (string) $card['title'], null, true, $postAction);
            if (!$paid) return;
            yukmain_bos_continue_post_resolution($state, $actorUid);
            return;
        }
        if ($eff === 'collect_all_players') {
            $each = (int) ($card['amount'] ?? 250000);
            $totalCollected = 0;
            foreach ($state['turnOrder'] as $otherUid) {
                if ($otherUid === $actorUid) continue;
                if (!isset($state['playersByUid'][$otherUid]) || !empty($state['playersByUid'][$otherUid]['isBankrupt'])) continue;
                $paid = min((int) $state['playersByUid'][$otherUid]['cash'], $each);
                $state['playersByUid'][$otherUid]['cash'] -= $paid;
                $totalCollected += $paid;
            }
            yukmain_bos_credit_cash($state['playersByUid'][$actorUid], $totalCollected);
            yukmain_bos_continue_post_resolution($state, $actorUid);
            return;
        }
        if ($eff === 'warp_cfd') {
            $state['playersByUid'][$actorUid]['position'] = 0;
            if (((int) ($state['playersByUid'][$actorUid]['tahananRumahYears'] ?? 0)) === 0) {
                yukmain_bos_credit_cash($state['playersByUid'][$actorUid], YUKMAIN_BOS_CFD_BONUS);
            }
            yukmain_bos_continue_post_resolution($state, $actorUid);
            return;
        }
        if ($eff === 'step_delta') {
            $steps = (int) ($card['steps'] ?? 0);
            $oldPos = (int) ($state['playersByUid'][$actorUid]['position'] ?? 0);
            $newPos = ((($oldPos + $steps) % 40) + 40) % 40;
            $crossedCfd = ($steps > 0 && $newPos < $oldPos);
            $state['playersByUid'][$actorUid]['position'] = $newPos;
            if ($crossedCfd && ((int) ($state['playersByUid'][$actorUid]['tahananRumahYears'] ?? 0)) === 0) {
                yukmain_bos_credit_cash($state['playersByUid'][$actorUid], YUKMAIN_BOS_CFD_BONUS);
            }
            yukmain_bos_resolve_landed_tile($state, $actorUid);
            return;
        }

        yukmain_bos_continue_post_resolution($state, $actorUid);
        return;
    }

    if ($kind === 'stall' || $kind === 'transport') {
        $tileIdx = (int) $tile['index'];
        $own = yukmain_bos_get_ownership($state['ownersByTile'], $tileIdx);
        if (!$own) {
            $state['phase'] = 'LANDED_DECISION';
            $state['pendingTilePrompt'] = [
                'tileIndex' => $tileIdx,
                'kind'      => 'buy_or_auction',
                'price'     => (int) ($tile['price'] ?? 1000000),
            ];
            return;
        }
        if (($own['ownerUid'] ?? '') === $actorUid || !empty($own['mortgaged'])) {
            yukmain_bos_continue_post_resolution($state, $actorUid);
            return;
        }

        $rent = yukmain_bos_compute_tile_rent($tileIdx, $state['ownersByTile']);
        $ownerUid = (string) $own['ownerUid'];
        $ownerName = (string) ($state['playersByUid'][$ownerUid]['displayName'] ?? 'Pemilik');
        $paid = yukmain_bos_charge_or_debt(
            $state,
            $actorUid,
            $rent,
            "Beli Jajanan di {$tile['name']} milik {$ownerName}",
            $ownerUid,
            false,
            $postAction
        );
        if (!$paid) return;
        $state['eventLog'] = yukmain_bos_append_log(
            $state['eventLog'],
            "{$actor['displayName']} Beli Jajanan di {$tile['name']} milik {$ownerName} sebesar " . yukmain_bos_format_rupiah($rent) . '.'
        );
        yukmain_bos_continue_post_resolution($state, $actorUid);
    }
}

function yukmain_bos_roll_turn(array $prevState, string $actorUid): array
{
    $state = yukmain_bos_normalize_state($prevState);
    if (($state['phase'] ?? '') !== 'ROLL') {
        throw new RuntimeException('Tidak sedang berada pada fase lempar dadu.');
    }
    if (($state['currentTurnUid'] ?? '') !== $actorUid) {
        throw new RuntimeException('Bukan giliranmu saat ini.');
    }

    $settings = $state['settings'] ?? [];
    $variant = (string) ($settings['diceVariant'] ?? 'pasa_1346');
    $diceCount = ((int) ($settings['diceCount'] ?? 2)) === 1 ? 1 : 2;
    $enableSpecial = !empty($settings['enableSpecialDice']);

    $faces = yukmain_bos_stick_faces($variant);
    $d1 = $faces[random_int(0, count($faces) - 1)];
    $d2 = $diceCount === 2 ? $faces[random_int(0, count($faces) - 1)] : null;
    $specialFace = $enableSpecial
        ? YUKMAIN_BOS_SPECIAL_DICE_FACES[random_int(0, count(YUKMAIN_BOS_SPECIAL_DICE_FACES) - 1)]
        : null;

    $actor = &$state['playersByUid'][$actorUid];
    $tahananActive = ((int) ($actor['tahananRumahYears'] ?? 0)) > 0;
    $eval = yukmain_bos_compute_movement_roll($d1, $d2, $diceCount, $enableSpecial, $specialFace, $tahananActive);

    $nowMs = (int) round(microtime(true) * 1000);
    $rollId = 'roll_' . $nowMs . '_' . random_int(0, 9999);

    if ($eval['twinValid']) {
        $actor['doubleStreak'] = ((int) ($actor['doubleStreak'] ?? 0)) + 1;
        if ($actor['doubleStreak'] >= 3) {
            $state['lastRoll'] = [
                'rollId'              => $rollId,
                'actorUid'            => $actorUid,
                'actorName'           => $actor['displayName'],
                'diceVariant'         => $variant,
                'diceCount'           => $diceCount,
                'd1'                  => $d1,
                'd2'                  => $d2,
                'specialFace'         => $specialFace,
                'tahananRumahPenalty' => $eval['tahananRumahPenalty'],
                'netSteps'            => 0,
                'fromPos'             => (int) $actor['position'],
                'toPos'               => 30,
                'pathTiles'           => [],
                'crossedCfd'          => false,
                'cfdPaid'             => 0,
                'isTwinRaw'           => $eval['isTwinRaw'],
                'twinValid'           => true,
                'grantsRethrow'       => false,
                'triggersNextPlot'    => false,
                'summary'             => "Kembar 3x beruntun ({$d1} & {$d2}) → Ketangkep Satpol-PP!",
            ];
            unset($actor);
            yukmain_bos_apply_ketangkep_satpol($state, $actorUid, 'Kembar 3x beruntun');
            yukmain_bos_advance_to_next_player($state);
            return yukmain_bos_finalize_for_json($state);
        }
    } else {
        $actor['doubleStreak'] = 0;
    }

    $fromPos = (int) ($actor['position'] ?? 0);
    $pathTiles = yukmain_bos_build_step_path($fromPos, $eval['steps']);
    $toPos = !empty($pathTiles) ? (int) end($pathTiles) : $fromPos;
    $crossedCfd = ($eval['steps'] > 0 && in_array(0, $pathTiles, true));
    $cfdPaid = 0;
    if ($crossedCfd && ((int) ($actor['tahananRumahYears'] ?? 0)) === 0) {
        $cfdPaid = YUKMAIN_BOS_CFD_BONUS;
        yukmain_bos_credit_cash($actor, $cfdPaid);
    }

    $actor['position'] = $toPos;
    $actorName = (string) $actor['displayName'];
    unset($actor);

    $state['pendingRethrow'] = $eval['grantsRethrow'];
    $state['pendingNextPlotAfterResolve'] = $eval['triggersNextPlot'];

    $landedTile = yukmain_bos_tiles()[$toPos];
    $diceText = $d2 !== null ? "{$d1} & {$d2}" : "{$d1}";
    $specialText = $specialFace !== null ? " · Spesial: {$specialFace}" : '';
    if ($eval['steps'] === 0) {
        $summary = "{$actorName} melempar {$diceText}{$specialText} → BERHENTI (0 langkah)";
    } else {
        $penText = $eval['tahananRumahPenalty'] < 0 ? ' · Tahanan Rumah (-3)' : '';
        $stepSign = $eval['steps'] > 0 ? '+' : '';
        $cfdText = $cfdPaid > 0 ? ' (+' . yukmain_bos_format_rupiah($cfdPaid) . ' CFD)' : '';
        $summary = "{$actorName} melempar {$diceText}{$specialText}{$penText} → {$stepSign}{$eval['steps']} langkah ke #{$landedTile['number']} {$landedTile['name']}{$cfdText}";
    }

    $state['lastRoll'] = [
        'rollId'              => $rollId,
        'actorUid'            => $actorUid,
        'actorName'           => $actorName,
        'diceVariant'         => $variant,
        'diceCount'           => $diceCount,
        'd1'                  => $d1,
        'd2'                  => $d2,
        'specialFace'         => $specialFace,
        'tahananRumahPenalty' => $eval['tahananRumahPenalty'],
        'netSteps'            => $eval['steps'],
        'fromPos'             => $fromPos,
        'toPos'               => $toPos,
        'pathTiles'           => $pathTiles,
        'crossedCfd'          => $crossedCfd,
        'cfdPaid'             => $cfdPaid,
        'isTwinRaw'           => $eval['isTwinRaw'],
        'twinValid'           => $eval['twinValid'],
        'grantsRethrow'       => $eval['grantsRethrow'],
        'triggersNextPlot'    => $eval['triggersNextPlot'],
        'summary'             => $summary,
    ];
    $state['lastDrawnCard'] = null;
    $state['eventLog'] = yukmain_bos_append_log($state['eventLog'], $summary);

    if ($eval['steps'] === 0) {
        yukmain_bos_continue_post_resolution($state, $actorUid);
        return yukmain_bos_finalize_for_json($state);
    }

    yukmain_bos_resolve_landed_tile($state, $actorUid);
    return yukmain_bos_finalize_for_json($state);
}

function yukmain_bos_decide_tile(array $prevState, string $actorUid, string $decision): array
{
    $state = yukmain_bos_normalize_state($prevState);
    if (($state['phase'] ?? '') !== 'LANDED_DECISION' || empty($state['pendingTilePrompt'])) {
        throw new RuntimeException('Tidak ada keputusan pembelian lapak saat ini.');
    }
    if (($state['currentTurnUid'] ?? '') !== $actorUid) {
        throw new RuntimeException('Bukan giliranmu saat ini.');
    }

    $prompt = $state['pendingTilePrompt'];
    $tileIdx = (int) $prompt['tileIndex'];
    $tile = yukmain_bos_tiles()[$tileIdx];
    $actor = &$state['playersByUid'][$actorUid];

    if ($decision === 'buy') {
        $price = (int) $prompt['price'];
        if (((int) $actor['cash']) < $price) {
            throw new RuntimeException('Uang tunai tidak cukup untuk membeli lapak ini.');
        }
        $actor['cash'] -= $price;
        $actorName = (string) $actor['displayName'];
        unset($actor);
        yukmain_bos_set_ownership($state['ownersByTile'], $tileIdx, [
            'ownerUid'  => $actorUid,
            'level'     => 0,
            'mortgaged' => false,
        ]);
        $state['pendingTilePrompt'] = null;
        $state['eventLog'] = yukmain_bos_append_log(
            $state['eventLog'],
            "{$actorName} membeli {$tile['name']} seharga " . yukmain_bos_format_rupiah($price) . '!'
        );
        yukmain_bos_continue_post_resolution($state, $actorUid);
        return yukmain_bos_finalize_for_json($state);
    }

    $actorName = (string) $actor['displayName'];
    unset($actor);

    $eligibleUids = [];
    foreach ($state['turnOrder'] as $u) {
        if (empty($state['playersByUid'][$u]['isBankrupt'])) {
            $eligibleUids[] = (string) $u;
        }
    }
    if (count($eligibleUids) < 2) {
        $state['pendingTilePrompt'] = null;
        yukmain_bos_continue_post_resolution($state, $actorUid);
        return yukmain_bos_finalize_for_json($state);
    }

    $state['phase'] = 'PROPERTY_AUCTION';
    $state['pendingTilePrompt'] = null;
    $state['activeAuction'] = [
        'tileIndex'         => $tileIdx,
        'tileName'          => (string) $tile['name'],
        'minNextBid'        => 100000,
        'highestBid'        => 0,
        'highestBidderUid'  => null,
        'highestBidderName' => null,
        'passedUids'        => [],
        'eligibleUids'      => $eligibleUids,
    ];
    $state['eventLog'] = yukmain_bos_append_log(
        $state['eventLog'],
        "{$actorName} melepas {$tile['name']} ke Lelang Terbuka!"
    );
    return yukmain_bos_finalize_for_json($state);
}

function yukmain_bos_submit_property_auction_bid(
    array $prevState,
    string $bidderUid,
    string $action,
    ?int $amount = null
): array {
    $state = yukmain_bos_normalize_state($prevState);
    if (($state['phase'] ?? '') !== 'PROPERTY_AUCTION' || empty($state['activeAuction'])) {
        throw new RuntimeException('Tidak ada lelang properti yang sedang berlangsung.');
    }

    $auc = &$state['activeAuction'];
    $bidder = $state['playersByUid'][$bidderUid] ?? null;
    if (!is_array($bidder) || !empty($bidder['isBankrupt']) || !in_array($bidderUid, $auc['eligibleUids'], true)) {
        throw new RuntimeException('Kamu tidak terdaftar dalam lelang ini.');
    }
    if (in_array($bidderUid, $auc['passedUids'], true)) {
        throw new RuntimeException('Kamu sudah mengundurkan diri dari lelang ini.');
    }

    if ($action === 'bid') {
        $bidVal = (int) ($amount ?? 0);
        if ($bidVal < ((int) $auc['minNextBid'])) {
            throw new RuntimeException('Tawaran minimal ' . yukmain_bos_format_rupiah((int) $auc['minNextBid']) . '.');
        }
        if ($bidVal > ((int) $bidder['cash'])) {
            throw new RuntimeException('Uang tunai tidak cukup untuk tawaran tersebut.');
        }
        $auc['highestBid'] = $bidVal;
        $auc['highestBidderUid'] = $bidderUid;
        $auc['highestBidderName'] = (string) $bidder['displayName'];
        $auc['minNextBid'] = $bidVal + 100000;
        $state['eventLog'] = yukmain_bos_append_log(
            $state['eventLog'],
            "{$bidder['displayName']} menawar {$auc['tileName']} sebesar " . yukmain_bos_format_rupiah($bidVal) . '.'
        );
    } else {
        if (($auc['highestBidderUid'] ?? null) === $bidderUid) {
            throw new RuntimeException('Penawar tertinggi saat ini tidak bisa mundur.');
        }
        $auc['passedUids'][] = $bidderUid;
    }

    $remaining = array_values(array_filter(
        array_diff($auc['eligibleUids'], $auc['passedUids']),
        static fn(string $u): bool => isset($state['playersByUid'][$u]) && empty($state['playersByUid'][$u]['isBankrupt'])
    ));
    $settled = ($auc['highestBidderUid'] !== null && count($remaining) <= 1) ||
        ($auc['highestBidderUid'] === null && empty($remaining));

    if ($settled) {
        if ($auc['highestBidderUid'] !== null) {
            $winUid = (string) $auc['highestBidderUid'];
            $winBid = (int) $auc['highestBid'];
            $tIdx = (int) $auc['tileIndex'];
            $tName = (string) $auc['tileName'];
            $wName = (string) $state['playersByUid'][$winUid]['displayName'];
            $state['playersByUid'][$winUid]['cash'] -= $winBid;
            yukmain_bos_set_ownership($state['ownersByTile'], $tIdx, [
                'ownerUid'  => $winUid,
                'level'     => 0,
                'mortgaged' => false,
            ]);
            $state['eventLog'] = yukmain_bos_append_log(
                $state['eventLog'],
                "{$wName} memenangkan lelang {$tName} (" . yukmain_bos_format_rupiah($winBid) . ')!'
            );
        } else {
            $state['eventLog'] = yukmain_bos_append_log(
                $state['eventLog'],
                "Lelang {$auc['tileName']} ditutup tanpa pemenang."
            );
        }
        unset($auc);
        $state['activeAuction'] = null;
        yukmain_bos_continue_post_resolution($state, (string) $state['currentTurnUid']);
    } else {
        unset($auc);
    }

    return yukmain_bos_finalize_for_json($state);
}

function yukmain_bos_resolve_detention(array $prevState, string $actorUid, string $choice): array
{
    $state = yukmain_bos_normalize_state($prevState);
    if (($state['phase'] ?? '') !== 'DETENTION_CHOICE') {
        throw new RuntimeException('Tidak sedang berada pada pilihan tahanan.');
    }
    if (($state['currentTurnUid'] ?? '') !== $actorUid) {
        throw new RuntimeException('Bukan giliranmu saat ini.');
    }

    $actor = &$state['playersByUid'][$actorUid];
    $det = $actor['detention'] ?? null;
    if (!is_array($det)) {
        unset($actor);
        $state['phase'] = 'ROLL';
        return yukmain_bos_finalize_for_json($state);
    }

    if (($det['type'] ?? '') === 'satpol' && (($actor['kartuSakti']['type'] ?? '') === 'cucu_presiden')) {
        $actor['detention'] = null;
        $actor['satpolCount'] = 0;
        $state['phase'] = 'ROLL';
        $state['eventLog'] = yukmain_bos_append_log(
            $state['eventLog'],
            "Pasif Cucu Presiden membebaskan {$actor['displayName']} dari Satpol-PP!"
        );
        unset($actor);
        return yukmain_bos_finalize_for_json($state);
    }

    $settings = $state['settings'] ?? [];
    if ($choice === 'try_double') {
        // STRICT RULE: Special Dice invalidates any Twin Dice throw including in jail!
        if (!empty($settings['enableSpecialDice']) || ((int) ($settings['diceCount'] ?? 2)) !== 2) {
            throw new RuntimeException('Lempar Dadu Cari Kembar tidak sah dan tidak dapat dipilih saat Dadu Spesial aktif.');
        }
        $faces = yukmain_bos_stick_faces((string) ($settings['diceVariant'] ?? 'pasa_1346'));
        $d1 = $faces[random_int(0, count($faces) - 1)];
        $d2 = $faces[random_int(0, count($faces) - 1)];
        if ($d1 === $d2) {
            $typeLabel = (($det['type'] ?? '') === 'lapas') ? 'Lapas' : 'Satpol-PP';
            $actor['detention'] = null;
            $state['phase'] = 'ROLL';
            $state['eventLog'] = yukmain_bos_append_log(
                $state['eventLog'],
                "{$actor['displayName']} berhasil melempar Kembar ({$d1} & {$d2}) dan bebas dari {$typeLabel}!"
            );
            unset($actor);
            return yukmain_bos_finalize_for_json($state);
        }
        $rem = max(0, ((int) $det['yearsRemaining']) - 1);
        $actor['detention']['yearsRemaining'] = $rem;
        $statusMsg = $rem === 0
            ? 'Masa tahanan tuntas, bebas mulai Tahun depan!'
            : "Sisa tahanan: {$rem} Tahun.";
        $state['eventLog'] = yukmain_bos_append_log(
            $state['eventLog'],
            "{$actor['displayName']} gagal mencari Kembar ({$d1} & {$d2}). {$statusMsg}"
        );
        if ($rem === 0) {
            $actor['detention'] = null;
        }
        unset($actor);
        yukmain_bos_advance_to_next_player($state);
        return yukmain_bos_finalize_for_json($state);
    }

    if ($choice === 'skip_year') {
        $rem = max(0, ((int) $det['yearsRemaining']) - 1);
        $actor['detention']['yearsRemaining'] = $rem;
        if ($rem === 0) {
            $actor['detention'] = null;
            $state['eventLog'] = yukmain_bos_append_log(
                $state['eventLog'],
                "{$actor['displayName']} menyelesaikan masa tahanan dan bebas penuh mulai Tahun depan!"
            );
        } else {
            $state['eventLog'] = yukmain_bos_append_log(
                $state['eventLog'],
                "{$actor['displayName']} memilih menunggu tanpa bayar (Sisa masa hukuman: {$rem} Tahun)."
            );
        }
        unset($actor);
        yukmain_bos_advance_to_next_player($state);
        return yukmain_bos_finalize_for_json($state);
    }

    if ($choice === 'pay_fine') {
        $fine = (($det['type'] ?? '') === 'lapas') ? YUKMAIN_BOS_LAPAS_BAIL : YUKMAIN_BOS_SATPOL_FINE;
        if (((int) $actor['cash']) < $fine) {
            throw new RuntimeException('Uang tunai kurang! Butuh ' . yukmain_bos_format_rupiah($fine) . ' untuk tebusan.');
        }
        $actor['cash'] -= $fine;
        $state['potDanaPatungan'] = ((int) ($state['potDanaPatungan'] ?? 0)) + $fine;
        $actor['detention'] = null;
        $state['phase'] = 'ROLL';
        $state['eventLog'] = yukmain_bos_append_log(
            $state['eventLog'],
            "{$actor['displayName']} membayar tebusan " . yukmain_bos_format_rupiah($fine) . ' ke Dana Patungan dan bebas!'
        );
        unset($actor);
        return yukmain_bos_finalize_for_json($state);
    }

    if (($det['type'] ?? '') !== 'lapas') {
        throw new RuntimeException('Kartu Sakti hanya dapat diaktifkan di dalam Lapas (#11).');
    }

    if ($choice === 'use_cucu_presiden') {
        if (($actor['kartuSakti']['type'] ?? '') !== 'cucu_presiden') {
            throw new RuntimeException('Kamu tidak memegang Kartu Sakti Cucu Presiden.');
        }
        $card = $actor['kartuSakti'];
        $actor['kartuSakti'] = null;
        $actor['detention'] = null;
        $state['phase'] = 'ROLL';
        $state['eventLog'] = yukmain_bos_append_log(
            $state['eventLog'],
            "{$actor['displayName']} menggunakan Kartu Sakti Cucu Presiden untuk langsung keluar dari Lapas!"
        );
        unset($actor);
        yukmain_bos_return_sakti_to_deck($state, $card);
        return yukmain_bos_finalize_for_json($state);
    }

    if ($choice === 'use_tahanan_rumah') {
        if (($actor['kartuSakti']['type'] ?? '') !== 'tahanan_rumah') {
            throw new RuntimeException('Kamu tidak memegang Kartu Sakti Tahanan Rumah.');
        }
        $paroleYears = max(1, (int) $det['yearsRemaining']);
        $card = $actor['kartuSakti'];
        $actor['kartuSakti'] = null;
        $actor['detention'] = null;
        $actor['tahananRumahYears'] = $paroleYears;
        $state['phase'] = 'ROLL';
        $state['eventLog'] = yukmain_bos_append_log(
            $state['eventLog'],
            "{$actor['displayName']} mengaktifkan Tahanan Rumah ({$paroleYears} Tahun: -3 langkah, 50% sewa ke Dana Patungan, tanpa bonus CFD)!"
        );
        unset($actor);
        yukmain_bos_return_sakti_to_deck($state, $card);
        return yukmain_bos_finalize_for_json($state);
    }

    unset($actor);
    return yukmain_bos_finalize_for_json($state);
}

function yukmain_bos_choose_sakti_card(array $prevState, string $actorUid, string $keep): array
{
    $state = yukmain_bos_normalize_state($prevState);
    if (($state['phase'] ?? '') !== 'SAKTI_CHOICE' || empty($state['pendingSaktiChoice'])) {
        throw new RuntimeException('Tidak ada pilihan Kartu Sakti saat ini.');
    }
    if (($state['pendingSaktiChoice']['actorUid'] ?? '') !== $actorUid) {
        throw new RuntimeException('Bukan giliranmu memilih Kartu Sakti.');
    }

    $choice = $state['pendingSaktiChoice'];
    $keptCard = $keep === 'existing' ? $choice['existingCard'] : $choice['drawnCard'];
    $soldCard = $keep === 'existing' ? $choice['drawnCard'] : $choice['existingCard'];

    $actor = &$state['playersByUid'][$actorUid];
    $actor['kartuSakti'] = $keptCard;
    $actorName = (string) $actor['displayName'];
    unset($actor);
    $state['pendingSaktiChoice'] = null;

    $eligibleBuyers = [];
    foreach ($state['turnOrder'] as $uid) {
        $p = $state['playersByUid'][$uid] ?? null;
        if ($uid !== $actorUid && is_array($p) && empty($p['isBankrupt']) && ($p['kartuSakti'] ?? null) === null) {
            $eligibleBuyers[] = (string) $uid;
        }
    }

    if (empty($eligibleBuyers)) {
        yukmain_bos_return_sakti_to_deck($state, $soldCard);
        $state['eventLog'] = yukmain_bos_append_log(
            $state['eventLog'],
            "{$actorName} menyimpan {$keptCard['title']}. Tidak ada pemain lain yang bisa membeli {$soldCard['title']} (semua sudah punya 1 Kartu Sakti)."
        );
        yukmain_bos_continue_post_resolution($state, $actorUid);
        return yukmain_bos_finalize_for_json($state);
    }

    $taxRate = yukmain_bos_current_sakti_tax_percent($state);
    $state['phase'] = 'SAKTI_AUCTION';
    $state['activeSaktiAuction'] = [
        'sellerUid'         => $actorUid,
        'sellerName'        => $actorName,
        'card'              => $soldCard,
        'taxRatePercent'    => $taxRate,
        'highestBid'        => 0,
        'highestBidderUid'  => null,
        'highestBidderName' => null,
        'passedUids'        => [],
        'eligibleBuyerUids' => $eligibleBuyers,
    ];
    $state['eventLog'] = yukmain_bos_append_log(
        $state['eventLog'],
        "{$actorName} mempertahankan {$keptCard['title']} dan melempar {$soldCard['title']} ke Bid War (Pajak Dana Patungan: {$taxRate}%)!"
    );
    return yukmain_bos_finalize_for_json($state);
}

function yukmain_bos_submit_sakti_auction_bid(
    array $prevState,
    string $bidderUid,
    string $action,
    ?int $amount = null
): array {
    $state = yukmain_bos_normalize_state($prevState);
    if (($state['phase'] ?? '') !== 'SAKTI_AUCTION' || empty($state['activeSaktiAuction'])) {
        throw new RuntimeException('Tidak ada Bid War Kartu Sakti saat ini.');
    }

    $auc = &$state['activeSaktiAuction'];
    $bidder = $state['playersByUid'][$bidderUid] ?? null;
    if (!is_array($bidder) || !empty($bidder['isBankrupt']) || !in_array($bidderUid, $auc['eligibleBuyerUids'], true)) {
        throw new RuntimeException('Kamu tidak memenuhi syarat untuk menawar Kartu Sakti ini.');
    }
    if (in_array($bidderUid, $auc['passedUids'], true)) {
        throw new RuntimeException('Kamu sudah lewat dalam Bid War ini.');
    }

    if ($action === 'bid') {
        $minBid = ((int) $auc['highestBid']) > 0 ? (((int) $auc['highestBid']) + 100000) : 200000;
        $bidVal = (int) ($amount ?? 0);
        if ($bidVal < $minBid) {
            throw new RuntimeException('Tawaran minimal ' . yukmain_bos_format_rupiah($minBid) . '.');
        }
        if ($bidVal > ((int) $bidder['cash'])) {
            throw new RuntimeException('Uang tunai tidak cukup untuk tawaran ini.');
        }
        $auc['highestBid'] = $bidVal;
        $auc['highestBidderUid'] = $bidderUid;
        $auc['highestBidderName'] = (string) $bidder['displayName'];
        $state['eventLog'] = yukmain_bos_append_log(
            $state['eventLog'],
            "{$bidder['displayName']} menawar Kartu Sakti {$auc['card']['title']} seharga " . yukmain_bos_format_rupiah($bidVal) . '.'
        );
    } else {
        if (($auc['highestBidderUid'] ?? null) === $bidderUid) {
            throw new RuntimeException('Penawar tertinggi tidak bisa mundur.');
        }
        $auc['passedUids'][] = $bidderUid;
    }

    $remaining = array_values(array_filter(
        array_diff($auc['eligibleBuyerUids'], $auc['passedUids']),
        static fn(string $u): bool => isset($state['playersByUid'][$u]) && empty($state['playersByUid'][$u]['isBankrupt'])
    ));
    $settled = ($auc['highestBidderUid'] !== null && count($remaining) <= 1) ||
        ($auc['highestBidderUid'] === null && empty($remaining));

    if ($settled) {
        if ($auc['highestBidderUid'] !== null) {
            $winUid = (string) $auc['highestBidderUid'];
            $sellerUid = (string) $auc['sellerUid'];
            $winBid = (int) $auc['highestBid'];
            $taxRate = (int) $auc['taxRatePercent'];
            $taxAmount = (int) round(($winBid * $taxRate) / 100);
            $sellerNet = $winBid - $taxAmount;

            $state['playersByUid'][$winUid]['cash'] -= $winBid;
            $state['playersByUid'][$winUid]['kartuSakti'] = $auc['card'];
            $state['potDanaPatungan'] = ((int) ($state['potDanaPatungan'] ?? 0)) + $taxAmount;
            $sellerName = 'Penjual';
            if (isset($state['playersByUid'][$sellerUid])) {
                yukmain_bos_credit_cash($state['playersByUid'][$sellerUid], $sellerNet);
                $sellerName = (string) $state['playersByUid'][$sellerUid]['displayName'];
            }
            $state['saktiAuctionCount'] = ((int) ($state['saktiAuctionCount'] ?? 0)) + 1;
            $wName = (string) $state['playersByUid'][$winUid]['displayName'];
            $state['eventLog'] = yukmain_bos_append_log(
                $state['eventLog'],
                "{$wName} membeli {$auc['card']['title']} seharga " . yukmain_bos_format_rupiah($winBid) . "! Pajak {$taxRate}% (" . yukmain_bos_format_rupiah($taxAmount) . ") masuk Dana Patungan, {$sellerName} terima " . yukmain_bos_format_rupiah($sellerNet) . '.'
            );
        } else {
            yukmain_bos_return_sakti_to_deck($state, $auc['card']);
            $state['eventLog'] = yukmain_bos_append_log(
                $state['eventLog'],
                "Bid War {$auc['card']['title']} berakhir tanpa pembeli; kartu kembali ke dek."
            );
        }
        unset($auc);
        $state['activeSaktiAuction'] = null;
        yukmain_bos_continue_post_resolution($state, (string) $state['currentTurnUid']);
    } else {
        unset($auc);
    }

    return yukmain_bos_finalize_for_json($state);
}

function yukmain_bos_manage_property_or_debt(
    array $prevState,
    string $actorUid,
    string $op,
    ?int $tileIndex = null
): array {
    $state = yukmain_bos_normalize_state($prevState);
    if (!isset($state['playersByUid'][$actorUid]) || !empty($state['playersByUid'][$actorUid]['isBankrupt'])) {
        throw new RuntimeException('Pemain tidak aktif.');
    }

    if ($op === 'settle_debt') {
        if (($state['phase'] ?? '') !== 'BANKRUPTCY_RECOVERY' || empty($state['pendingDebt'])) {
            throw new RuntimeException('Tidak ada tagihan tertunda.');
        }
        $debt = $state['pendingDebt'];
        if (($debt['debtorUid'] ?? '') !== $actorUid) {
            throw new RuntimeException('Bukan tagihan milikmu.');
        }
        $debtAmount = (int) $debt['amount'];
        if (((int) $state['playersByUid'][$actorUid]['cash']) < $debtAmount) {
            throw new RuntimeException('Uang tunai masih belum cukup untuk melunasi tagihan.');
        }
        $state['pendingDebt'] = null;
        yukmain_bos_charge_or_debt(
            $state,
            (string) $debt['debtorUid'],
            $debtAmount,
            (string) $debt['reason'],
            $debt['creditorUid'] ?? null,
            !empty($debt['goesToPatungan']),
            (string) ($debt['postAction'] ?? 'end_turn')
        );
        $aName = (string) $state['playersByUid'][$actorUid]['displayName'];
        $state['eventLog'] = yukmain_bos_append_log(
            $state['eventLog'],
            "{$aName} melunasi tagihan " . yukmain_bos_format_rupiah($debtAmount) . '.'
        );
        if (($debt['postAction'] ?? '') === 'next_plot') {
            $state['pendingNextPlotAfterResolve'] = true;
        } elseif (($debt['postAction'] ?? '') === 'rethrow') {
            $state['pendingRethrow'] = true;
        }
        yukmain_bos_continue_post_resolution($state, (string) $state['currentTurnUid']);
        return yukmain_bos_finalize_for_json($state);
    }

    if ($op === 'declare_bankrupt') {
        if (($state['phase'] ?? '') !== 'BANKRUPTCY_RECOVERY' || empty($state['pendingDebt'])) {
            throw new RuntimeException('Tidak dalam kondisi tagihan bangkrut.');
        }
        $debt = $state['pendingDebt'];
        if (($debt['debtorUid'] ?? '') !== $actorUid) {
            throw new RuntimeException('Bukan tagihan milikmu.');
        }
        $actor = &$state['playersByUid'][$actorUid];
        $residualCash = max(0, (int) $actor['cash']);
        $actor['cash'] = 0;
        $actor['isBankrupt'] = true;
        $actor['detention'] = null;
        $actor['tahananRumahYears'] = 0;
        $sakti = $actor['kartuSakti'] ?? null;
        $actor['kartuSakti'] = null;
        $actorName = (string) $actor['displayName'];
        unset($actor);

        if (is_array($sakti)) {
            yukmain_bos_return_sakti_to_deck($state, $sakti);
        }

        $creditorUid = $debt['creditorUid'] ?? null;
        if ($residualCash > 0) {
            if (!empty($debt['goesToPatungan'])) {
                $state['potDanaPatungan'] = ((int) ($state['potDanaPatungan'] ?? 0)) + $residualCash;
            } elseif ($creditorUid !== null && isset($state['playersByUid'][$creditorUid])) {
                yukmain_bos_credit_cash($state['playersByUid'][$creditorUid], $residualCash);
            }
        }

        $validCreditor = $creditorUid !== null &&
            isset($state['playersByUid'][$creditorUid]) &&
            empty($state['playersByUid'][$creditorUid]['isBankrupt']);

        foreach (array_keys($state['ownersByTile']) as $k) {
            $own = $state['ownersByTile'][$k];
            if (!is_array($own) || ($own['ownerUid'] ?? '') !== $actorUid) continue;
            if ($validCreditor) {
                $state['ownersByTile'][(string) $k] = [
                    'ownerUid'  => (string) $creditorUid,
                    'level'     => 0,
                    'mortgaged' => !empty($own['mortgaged']),
                ];
            } else {
                unset($state['ownersByTile'][$k]);
            }
        }

        $state['pendingDebt'] = null;
        $pt = $state['pendingTrade'] ?? null;
        if (is_array($pt) && (($pt['proposerUid'] ?? '') === $actorUid || ($pt['targetUid'] ?? '') === $actorUid)) {
            $state['pendingTrade'] = null;
        }
        $state['eventLog'] = yukmain_bos_append_log(
            $state['eventLog'],
            "{$actorName} dinyatakan BANGKRUT karena gagal membayar {$debt['reason']}!"
        );
        if (!yukmain_bos_check_winner($state)) {
            yukmain_bos_advance_to_next_player($state);
        }
        return yukmain_bos_finalize_for_json($state);
    }

    if ($tileIndex === null) {
        throw new RuntimeException('Pilih petak properti terlebih dahulu.');
    }
    $tiles = yukmain_bos_tiles();
    $tile = $tiles[$tileIndex] ?? null;
    $own = yukmain_bos_get_ownership($state['ownersByTile'], $tileIndex);
    if (!is_array($tile) || !is_array($own) || ($own['ownerUid'] ?? '') !== $actorUid) {
        throw new RuntimeException('Kamu tidak memiliki petak ini.');
    }

    if ($op === 'upgrade') {
        if (($state['currentTurnUid'] ?? '') !== $actorUid || ($state['phase'] ?? '') === 'GAME_OVER') {
            throw new RuntimeException('Upgrade hanya bisa dilakukan pada giliranmu.');
        }
        $district = (string) ($tile['district'] ?? '');
        $upgradeCost = (int) ($tile['upgradeCost'] ?? 0);
        if (($tile['kind'] ?? '') !== 'stall' || $district === '' || $upgradeCost <= 0) {
            throw new RuntimeException('Petak ini tidak bisa di-upgrade.');
        }
        if (!yukmain_bos_owns_full_district($state['ownersByTile'], $actorUid, $district)) {
            $dLabel = (string) ($tile['districtLabel'] ?? $district);
            throw new RuntimeException("Harus memiliki seluruh lapak di kawasan {$dLabel} terlebih dahulu sebelum upgrade!");
        }
        $lvl = (int) ($own['level'] ?? 0);
        if ($lvl >= 4) {
            throw new RuntimeException('Lapak sudah mencapai level tertinggi (Pusat Kuliner).');
        }
        if (((int) $state['playersByUid'][$actorUid]['cash']) < $upgradeCost) {
            throw new RuntimeException('Uang tunai tidak cukup untuk upgrade lapak.');
        }
        $state['playersByUid'][$actorUid]['cash'] -= $upgradeCost;
        $nextLvl = $lvl + 1;
        $own['level'] = $nextLvl;
        yukmain_bos_set_ownership($state['ownersByTile'], $tileIndex, $own);
        $label = YUKMAIN_BOS_UPGRADE_LABELS[$nextLvl] ?? "Level {$nextLvl}";
        $aName = (string) $state['playersByUid'][$actorUid]['displayName'];
        $state['eventLog'] = yukmain_bos_append_log(
            $state['eventLog'],
            "{$aName} meng-upgrade {$tile['name']} menjadi {$label}!"
        );
        return yukmain_bos_finalize_for_json($state);
    }

    if ($op === 'downgrade') {
        $lvl = (int) ($own['level'] ?? 0);
        $upgradeCost = (int) ($tile['upgradeCost'] ?? 0);
        if ($lvl <= 0 || $upgradeCost <= 0) {
            throw new RuntimeException('Tidak ada bangunan untuk dijual.');
        }
        $own['level'] = $lvl - 1;
        yukmain_bos_set_ownership($state['ownersByTile'], $tileIndex, $own);
        $refund = intdiv($upgradeCost, 2);
        $state['playersByUid'][$actorUid]['cash'] += $refund;
        $aName = (string) $state['playersByUid'][$actorUid]['displayName'];
        $state['eventLog'] = yukmain_bos_append_log(
            $state['eventLog'],
            "{$aName} menjual 1 level bangunan di {$tile['name']} (+" . yukmain_bos_format_rupiah($refund) . ').'
        );
        return yukmain_bos_finalize_for_json($state);
    }

    if ($op === 'mortgage') {
        if (!empty($own['mortgaged'])) {
            throw new RuntimeException('Petak ini sudah digadaikan.');
        }
        if (((int) ($own['level'] ?? 0)) > 0) {
            throw new RuntimeException('Jual dulu semua upgrade di lapak ini sebelum menggadai.');
        }
        $mortgageVal = intdiv((int) ($tile['price'] ?? 0), 2);
        $own['mortgaged'] = true;
        yukmain_bos_set_ownership($state['ownersByTile'], $tileIndex, $own);
        $state['playersByUid'][$actorUid]['cash'] += $mortgageVal;
        $aName = (string) $state['playersByUid'][$actorUid]['displayName'];
        $state['eventLog'] = yukmain_bos_append_log(
            $state['eventLog'],
            "{$aName} menggadai {$tile['name']} (+" . yukmain_bos_format_rupiah($mortgageVal) . ').'
        );
        return yukmain_bos_finalize_for_json($state);
    }

    if ($op === 'unmortgage') {
        if (empty($own['mortgaged'])) {
            throw new RuntimeException('Petak ini tidak sedang digadaikan.');
        }
        $redeemCost = (int) round((((int) ($tile['price'] ?? 0)) / 2) * 1.1);
        if (((int) $state['playersByUid'][$actorUid]['cash']) < $redeemCost) {
            throw new RuntimeException('Butuh ' . yukmain_bos_format_rupiah($redeemCost) . ' untuk menebus gadai.');
        }
        $state['playersByUid'][$actorUid]['cash'] -= $redeemCost;
        $own['mortgaged'] = false;
        yukmain_bos_set_ownership($state['ownersByTile'], $tileIndex, $own);
        $aName = (string) $state['playersByUid'][$actorUid]['displayName'];
        $state['eventLog'] = yukmain_bos_append_log(
            $state['eventLog'],
            "{$aName} menebus gadai {$tile['name']} (" . yukmain_bos_format_rupiah($redeemCost) . ').'
        );
        return yukmain_bos_finalize_for_json($state);
    }

    return yukmain_bos_finalize_for_json($state);
}

function yukmain_bos_build_score_deltas(array $state): array
{
    $solvent = [];
    foreach ($state['turnOrder'] as $uid) {
        if (empty($state['playersByUid'][$uid]['isBankrupt'])) {
            $solvent[] = (string) $uid;
        }
    }
    usort($solvent, static fn(string $a, string $b): int => yukmain_bos_compute_net_worth($state, $b) <=> yukmain_bos_compute_net_worth($state, $a));

    $winSet = array_flip($state['winnerUids'] ?? []);
    $runnerUp = $solvent[1] ?? null;
    $deltas = [];
    foreach ($state['turnOrder'] as $uid) {
        $uid = (string) $uid;
        if (isset($winSet[$uid])) {
            $deltas[$uid] = 4;
        } elseif ($runnerUp === $uid) {
            $deltas[$uid] = 2;
        } else {
            $deltas[$uid] = 1;
        }
    }
    return $deltas;
}

function yukmain_bos_reconcile_departure(array &$room, array $remainingPlayers): ?string
{
    if (($room['gameType'] ?? '') !== 'bos_kaki_lima' || empty($room['bosKakiLimaState'])) {
        return null;
    }
    $state = yukmain_bos_normalize_state($room['bosKakiLimaState']);
    if (($state['phase'] ?? '') === 'GAME_OVER') {
        return null;
    }

    $presentSet = array_flip(array_column($remainingPlayers, 'uid'));
    $departedNames = [];
    $departedUids = [];
    $currTurnDeparted = false;
    $debtorDeparted = false;

    foreach ($state['turnOrder'] as $uid) {
        $uid = (string) $uid;
        if (isset($presentSet[$uid])) continue;
        $p = $state['playersByUid'][$uid] ?? null;
        if (!is_array($p) || !empty($p['isBankrupt'])) continue;

        $departedUids[] = $uid;
        $departedNames[] = (string) $p['displayName'];
        $state['playersByUid'][$uid]['isBankrupt'] = true;
        $state['playersByUid'][$uid]['cash'] = 0;
        $state['playersByUid'][$uid]['detention'] = null;
        $state['playersByUid'][$uid]['tahananRumahYears'] = 0;
        if (!empty($state['playersByUid'][$uid]['kartuSakti'])) {
            yukmain_bos_return_sakti_to_deck($state, $state['playersByUid'][$uid]['kartuSakti']);
            $state['playersByUid'][$uid]['kartuSakti'] = null;
        }

        // If debtor left during BANKRUPTCY_RECOVERY, honor creditor tile transfer if creditor is active
        $debt = $state['pendingDebt'] ?? null;
        $creditorTransferUid = null;
        if (($state['phase'] ?? '') === 'BANKRUPTCY_RECOVERY' && is_array($debt) && ($debt['debtorUid'] ?? '') === $uid) {
            $debtorDeparted = true;
            $candCreditor = $debt['creditorUid'] ?? null;
            if (is_string($candCreditor) && isset($presentSet[$candCreditor]) &&
                isset($state['playersByUid'][$candCreditor]) && empty($state['playersByUid'][$candCreditor]['isBankrupt'])) {
                $creditorTransferUid = $candCreditor;
            }
            $state['pendingDebt'] = null;
        }

        foreach (array_keys($state['ownersByTile']) as $k) {
            $own = $state['ownersByTile'][$k];
            if (!is_array($own) || ($own['ownerUid'] ?? '') !== $uid) continue;
            if ($creditorTransferUid !== null) {
                $state['ownersByTile'][(string) $k] = [
                    'ownerUid'  => $creditorTransferUid,
                    'level'     => 0,
                    'mortgaged' => !empty($own['mortgaged']),
                ];
            } else {
                unset($state['ownersByTile'][$k]);
            }
        }

        if (($state['currentTurnUid'] ?? '') === $uid) {
            $currTurnDeparted = true;
        }
    }

    if (empty($departedNames)) {
        return null;
    }

    // If creditor left during someone else's BANKRUPTCY_RECOVERY, redirect debt to Dana Patungan
    if (($state['phase'] ?? '') === 'BANKRUPTCY_RECOVERY' && !empty($state['pendingDebt'])) {
        $cUid = $state['pendingDebt']['creditorUid'] ?? null;
        if (is_string($cUid) && in_array($cUid, $departedUids, true)) {
            $state['pendingDebt']['creditorUid'] = null;
            $state['pendingDebt']['goesToPatungan'] = true;
        }
    }

    // Cancel pending trade if either participant departed
    if (!empty($state['pendingTrade'])) {
        $pt = $state['pendingTrade'];
        if (in_array($pt['proposerUid'] ?? '', $departedUids, true) || in_array($pt['targetUid'] ?? '', $departedUids, true)) {
            $state['pendingTrade'] = null;
        }
    }

    // Return orphaned drawn Kartu Sakti if actor left during SAKTI_CHOICE
    if (($state['phase'] ?? '') === 'SAKTI_CHOICE' && !empty($state['pendingSaktiChoice'])) {
        $scActor = (string) ($state['pendingSaktiChoice']['actorUid'] ?? '');
        if (in_array($scActor, $departedUids, true)) {
            if (!empty($state['pendingSaktiChoice']['drawnCard']) && is_array($state['pendingSaktiChoice']['drawnCard'])) {
                yukmain_bos_return_sakti_to_deck($state, $state['pendingSaktiChoice']['drawnCard']);
            }
            $state['pendingSaktiChoice'] = null;
        }
    }

    $namesList = implode(', ', $departedNames);
    $state['eventLog'] = yukmain_bos_append_log(
        $state['eventLog'],
        "{$namesList} keluar dari ruang dan dinyatakan mundur (aset dikembalikan ke pasar)."
    );

    $gameOver = yukmain_bos_check_winner($state);

    // Prune departed bidders from PROPERTY_AUCTION and settle if needed
    if (!$gameOver && ($state['phase'] ?? '') === 'PROPERTY_AUCTION' && !empty($state['activeAuction'])) {
        $auc = &$state['activeAuction'];
        $auc['eligibleUids'] = array_values(array_filter(
            $auc['eligibleUids'] ?? [],
            static fn(string $u): bool => isset($state['playersByUid'][$u]) && empty($state['playersByUid'][$u]['isBankrupt'])
        ));
        $auc['passedUids'] = array_values(array_intersect($auc['passedUids'] ?? [], $auc['eligibleUids']));
        $hbUid = $auc['highestBidderUid'] ?? null;
        if (is_string($hbUid) && (!isset($state['playersByUid'][$hbUid]) || !empty($state['playersByUid'][$hbUid]['isBankrupt']))) {
            $auc['highestBidderUid'] = null;
            $auc['highestBidderName'] = null;
            $auc['highestBid'] = 0;
            $auc['minNextBid'] = 100000;
        }
        $remaining = array_values(array_diff($auc['eligibleUids'], $auc['passedUids']));
        $settled = empty($auc['eligibleUids']) ||
            ($auc['highestBidderUid'] !== null && count($remaining) <= 1) ||
            ($auc['highestBidderUid'] === null && empty($remaining));
        if ($settled) {
            if ($auc['highestBidderUid'] !== null) {
                $winUid = (string) $auc['highestBidderUid'];
                $winBid = (int) $auc['highestBid'];
                $tIdx = (int) $auc['tileIndex'];
                $tName = (string) $auc['tileName'];
                $wName = (string) $state['playersByUid'][$winUid]['displayName'];
                $state['playersByUid'][$winUid]['cash'] -= $winBid;
                yukmain_bos_set_ownership($state['ownersByTile'], $tIdx, [
                    'ownerUid'  => $winUid,
                    'level'     => 0,
                    'mortgaged' => false,
                ]);
                $state['eventLog'] = yukmain_bos_append_log(
                    $state['eventLog'],
                    "{$wName} memenangkan lelang {$tName} (" . yukmain_bos_format_rupiah($winBid) . ')!'
                );
            } else {
                $state['eventLog'] = yukmain_bos_append_log(
                    $state['eventLog'],
                    "Lelang {$auc['tileName']} ditutup tanpa pemenang."
                );
            }
            unset($auc);
            $state['activeAuction'] = null;
            if (!$currTurnDeparted) {
                yukmain_bos_continue_post_resolution($state, (string) $state['currentTurnUid']);
            }
        } else {
            unset($auc);
        }
        $gameOver = (($state['phase'] ?? '') === 'GAME_OVER');
    }

    // Prune departed buyers from SAKTI_AUCTION and settle if needed
    if (!$gameOver && ($state['phase'] ?? '') === 'SAKTI_AUCTION' && !empty($state['activeSaktiAuction'])) {
        $auc = &$state['activeSaktiAuction'];
        $auc['eligibleBuyerUids'] = array_values(array_filter(
            $auc['eligibleBuyerUids'] ?? [],
            static fn(string $u): bool => isset($state['playersByUid'][$u]) && empty($state['playersByUid'][$u]['isBankrupt'])
        ));
        $auc['passedUids'] = array_values(array_intersect($auc['passedUids'] ?? [], $auc['eligibleBuyerUids']));
        $hbUid = $auc['highestBidderUid'] ?? null;
        if (is_string($hbUid) && (!isset($state['playersByUid'][$hbUid]) || !empty($state['playersByUid'][$hbUid]['isBankrupt']))) {
            $auc['highestBidderUid'] = null;
            $auc['highestBidderName'] = null;
            $auc['highestBid'] = 0;
        }
        $remaining = array_values(array_diff($auc['eligibleBuyerUids'], $auc['passedUids']));
        $settled = empty($auc['eligibleBuyerUids']) ||
            ($auc['highestBidderUid'] !== null && count($remaining) <= 1) ||
            ($auc['highestBidderUid'] === null && empty($remaining));
        if ($settled) {
            if ($auc['highestBidderUid'] !== null) {
                $winUid = (string) $auc['highestBidderUid'];
                $sellerUid = (string) $auc['sellerUid'];
                $winBid = (int) $auc['highestBid'];
                $taxRate = (int) $auc['taxRatePercent'];
                $taxAmount = (int) round(($winBid * $taxRate) / 100);
                $sellerNet = $winBid - $taxAmount;
                $state['playersByUid'][$winUid]['cash'] -= $winBid;
                $state['playersByUid'][$winUid]['kartuSakti'] = $auc['card'];
                $state['potDanaPatungan'] = ((int) ($state['potDanaPatungan'] ?? 0)) + $taxAmount;
                $sellerName = 'Penjual';
                if (isset($state['playersByUid'][$sellerUid]) && empty($state['playersByUid'][$sellerUid]['isBankrupt'])) {
                    yukmain_bos_credit_cash($state['playersByUid'][$sellerUid], $sellerNet);
                    $sellerName = (string) $state['playersByUid'][$sellerUid]['displayName'];
                }
                $state['saktiAuctionCount'] = ((int) ($state['saktiAuctionCount'] ?? 0)) + 1;
                $wName = (string) $state['playersByUid'][$winUid]['displayName'];
                $state['eventLog'] = yukmain_bos_append_log(
                    $state['eventLog'],
                    "{$wName} membeli {$auc['card']['title']} seharga " . yukmain_bos_format_rupiah($winBid) . "! Pajak {$taxRate}% (" . yukmain_bos_format_rupiah($taxAmount) . ") masuk Dana Patungan, {$sellerName} terima " . yukmain_bos_format_rupiah($sellerNet) . '.'
                );
            } else {
                yukmain_bos_return_sakti_to_deck($state, $auc['card']);
                $state['eventLog'] = yukmain_bos_append_log(
                    $state['eventLog'],
                    "Bid War {$auc['card']['title']} berakhir tanpa pembeli; kartu kembali ke dek."
                );
            }
            unset($auc);
            $state['activeSaktiAuction'] = null;
            if (!$currTurnDeparted) {
                yukmain_bos_continue_post_resolution($state, (string) $state['currentTurnUid']);
            }
        } else {
            unset($auc);
        }
        $gameOver = (($state['phase'] ?? '') === 'GAME_OVER');
    }

    if (!$gameOver && ($currTurnDeparted || $debtorDeparted)) {
        yukmain_bos_advance_to_next_player($state);
    }

    $room['bosKakiLimaState'] = yukmain_bos_finalize_for_json($state);
    return "{$namesList} meninggalkan papan Bos Kaki Lima.";
}

function yukmain_bos_trade_blocked_phase(string $phase): bool
{
    return in_array($phase, ['GAME_OVER', 'BANKRUPTCY_RECOVERY', 'PROPERTY_AUCTION', 'SAKTI_AUCTION'], true);
}

function yukmain_bos_sanitize_trade_tiles(array $rawTiles): array
{
    $seen = [];
    $out = [];
    $tileCount = count(yukmain_bos_tiles());
    foreach ($rawTiles as $val) {
        if (!is_numeric($val)) {
            throw new RuntimeException('Indeks lapak tidak valid.');
        }
        $idx = (int) $val;
        if ((float) $val !== (float) $idx || $idx < 0 || $idx >= $tileCount) {
            throw new RuntimeException('Indeks lapak tidak valid.');
        }
        if (!isset($seen[$idx])) {
            $seen[$idx] = true;
            $out[] = $idx;
        }
    }
    return $out;
}

function yukmain_bos_propose_trade(
    array $prevState,
    string $actorUid,
    string $targetUid,
    int $offeredCash,
    array $offeredTileIndices,
    int $requestedCash,
    array $requestedTileIndices,
    int $nowMs = 0
): array {
    $state = yukmain_bos_normalize_state($prevState);
    if (yukmain_bos_trade_blocked_phase((string) ($state['phase'] ?? ''))) {
        throw new RuntimeException('Transaksi dagang tidak dapat diajukan pada fase ini.');
    }
    if (!empty($state['pendingTrade'])) {
        throw new RuntimeException('Masih ada tawaran dagang yang menunggu persetujuan.');
    }
    if ($actorUid === '' || $targetUid === '' || $actorUid === $targetUid) {
        throw new RuntimeException('Pilih pemain rekan dagang lain yang valid.');
    }
    if ($offeredCash < 0 || $requestedCash < 0) {
        throw new RuntimeException('Nominal kas dagang tidak boleh negatif.');
    }

    $cleanOfferedTiles = yukmain_bos_sanitize_trade_tiles($offeredTileIndices);
    $cleanRequestedTiles = yukmain_bos_sanitize_trade_tiles($requestedTileIndices);

    if ($offeredCash === 0 && $requestedCash === 0 && empty($cleanOfferedTiles) && empty($cleanRequestedTiles)) {
        throw new RuntimeException('Tawaran dagang tidak boleh kosong.');
    }

    if (!isset($state['playersByUid'][$actorUid]) || !empty($state['playersByUid'][$actorUid]['isBankrupt']) ||
        !isset($state['playersByUid'][$targetUid]) || !empty($state['playersByUid'][$targetUid]['isBankrupt'])) {
        throw new RuntimeException('Pemain tidak aktif.');
    }

    $actor = $state['playersByUid'][$actorUid];
    $target = $state['playersByUid'][$targetUid];

    if ((int) $actor['cash'] < $offeredCash) {
        throw new RuntimeException('Uang tunai kamu tidak cukup.');
    }
    if ((int) $target['cash'] < $requestedCash) {
        throw new RuntimeException('Uang tunai rekan dagang tidak cukup.');
    }

    foreach ($cleanOfferedTiles as $idx) {
        $own = yukmain_bos_get_ownership($state['ownersByTile'], $idx);
        if (!is_array($own) || ($own['ownerUid'] ?? '') !== $actorUid || !empty($own['mortgaged'])) {
            throw new RuntimeException('Lapak yang ditawarkan tidak valid atau sedang digadai.');
        }
    }
    foreach ($cleanRequestedTiles as $idx) {
        $own = yukmain_bos_get_ownership($state['ownersByTile'], $idx);
        if (!is_array($own) || ($own['ownerUid'] ?? '') !== $targetUid || !empty($own['mortgaged'])) {
            throw new RuntimeException('Lapak yang diminta tidak valid atau sedang digadai.');
        }
    }

    $ts = $nowMs > 0 ? $nowMs : (int) round(microtime(true) * 1000);
    $aName = (string) $actor['displayName'];
    $tName = (string) $target['displayName'];

    $state['pendingTrade'] = [
        'tradeId'              => 'trade_' . $ts . '_' . random_int(1000, 9999),
        'proposerUid'          => $actorUid,
        'proposerName'         => $aName,
        'targetUid'            => $targetUid,
        'targetName'           => $tName,
        'offeredCash'          => $offeredCash,
        'offeredTileIndices'   => $cleanOfferedTiles,
        'requestedCash'        => $requestedCash,
        'requestedTileIndices' => $cleanRequestedTiles,
        'createdAtMs'          => $ts,
    ];
    $state['eventLog'] = yukmain_bos_append_log(
        $state['eventLog'],
        "{$aName} mengirim tawaran dagang ke {$tName}."
    );

    return yukmain_bos_finalize_for_json($state);
}

function yukmain_bos_respond_trade(
    array $prevState,
    string $responderUid,
    string $decision
): array {
    $state = yukmain_bos_normalize_state($prevState);
    $offer = $state['pendingTrade'] ?? null;
    if (!is_array($offer)) {
        throw new RuntimeException('Tidak ada tawaran dagang yang aktif.');
    }

    $proposerUid = (string) ($offer['proposerUid'] ?? '');
    $targetUid = (string) ($offer['targetUid'] ?? '');
    $proposerName = (string) ($offer['proposerName'] ?? 'Pengirim');
    $targetName = (string) ($offer['targetName'] ?? 'Penerima');

    if ($decision === 'cancel') {
        if ($proposerUid !== $responderUid) {
            throw new RuntimeException('Hanya pengirim tawaran yang bisa membatalkan.');
        }
        $state['pendingTrade'] = null;
        $state['eventLog'] = yukmain_bos_append_log(
            $state['eventLog'],
            "{$proposerName} membatalkan tawaran dagang ke {$targetName}."
        );
        return yukmain_bos_finalize_for_json($state);
    }

    if ($targetUid !== $responderUid) {
        throw new RuntimeException('Hanya penerima tawaran yang dapat merespons dagang ini.');
    }

    if ($decision === 'reject') {
        $state['pendingTrade'] = null;
        $state['eventLog'] = yukmain_bos_append_log(
            $state['eventLog'],
            "{$targetName} menolak tawaran dagang dari {$proposerName}."
        );
        return yukmain_bos_finalize_for_json($state);
    }

    if ($decision !== 'accept') {
        throw new RuntimeException('Keputusan dagang tidak valid.');
    }
    if (yukmain_bos_trade_blocked_phase((string) ($state['phase'] ?? ''))) {
        throw new RuntimeException('Tawaran dagang tidak dapat diselesaikan pada fase ini.');
    }

    $actor = &$state['playersByUid'][$proposerUid];
    $target = &$state['playersByUid'][$targetUid];
    if (!is_array($actor) || !empty($actor['isBankrupt']) || !is_array($target) || !empty($target['isBankrupt'])) {
        unset($actor, $target);
        throw new RuntimeException('Salah satu peserta dagang sudah tidak aktif.');
    }

    $offeredCash = (int) ($offer['offeredCash'] ?? 0);
    $requestedCash = (int) ($offer['requestedCash'] ?? 0);
    $offeredTiles = is_array($offer['offeredTileIndices'] ?? null) ? $offer['offeredTileIndices'] : [];
    $requestedTiles = is_array($offer['requestedTileIndices'] ?? null) ? $offer['requestedTileIndices'] : [];

    if ($offeredCash < 0 || $requestedCash < 0 || (int) $actor['cash'] < $offeredCash || (int) $target['cash'] < $requestedCash) {
        unset($actor, $target);
        throw new RuntimeException('Saldo kas salah satu pemain tidak lagi mencukupi untuk transaksi ini.');
    }

    foreach ($offeredTiles as $idx) {
        $own = yukmain_bos_get_ownership($state['ownersByTile'], (int) $idx);
        if (!is_array($own) || ($own['ownerUid'] ?? '') !== $proposerUid || !empty($own['mortgaged'])) {
            unset($actor, $target);
            throw new RuntimeException('Salah satu lapak yang ditawarkan sudah berpindah atau digadai.');
        }
    }
    foreach ($requestedTiles as $idx) {
        $own = yukmain_bos_get_ownership($state['ownersByTile'], (int) $idx);
        if (!is_array($own) || ($own['ownerUid'] ?? '') !== $targetUid || !empty($own['mortgaged'])) {
            unset($actor, $target);
            throw new RuntimeException('Salah satu lapak yang diminta sudah berpindah atau digadai.');
        }
    }

    $actor['cash'] -= $offeredCash;
    $target['cash'] += $offeredCash;
    $target['cash'] -= $requestedCash;
    $actor['cash'] += $requestedCash;

    $aName = (string) $actor['displayName'];
    $tName = (string) $target['displayName'];
    unset($actor, $target);

    foreach ($offeredTiles as $idx) {
        $own = yukmain_bos_get_ownership($state['ownersByTile'], (int) $idx);
        if (is_array($own)) {
            $own['ownerUid'] = $targetUid;
            yukmain_bos_set_ownership($state['ownersByTile'], (int) $idx, $own);
        }
    }
    foreach ($requestedTiles as $idx) {
        $own = yukmain_bos_get_ownership($state['ownersByTile'], (int) $idx);
        if (is_array($own)) {
            $own['ownerUid'] = $proposerUid;
            yukmain_bos_set_ownership($state['ownersByTile'], (int) $idx, $own);
        }
    }

    $state['pendingTrade'] = null;
    $state['eventLog'] = yukmain_bos_append_log(
        $state['eventLog'],
        "{$aName} dan {$tName} menyepakati transaksi dagang bursa!"
    );
    yukmain_bos_check_winner($state);

    return yukmain_bos_finalize_for_json($state);
}
