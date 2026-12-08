<?php
declare(strict_types=1);

require_once __DIR__ . '/engine_common.php';

const YUKMAIN_SERIKAT_RESOURCES = ['kayu', 'batu', 'rempah', 'padi', 'emas'];

const YUKMAIN_SERIKAT_MAX_PIECES = [
    'kampung' => 5,
    'benteng' => 4,
    'jalur'   => 15,
];

function yukmain_serikat_costs(string $kind): array
{
    return match ($kind) {
        'jalur'       => ['kayu' => 1, 'batu' => 1, 'rempah' => 0, 'padi' => 0, 'emas' => 0],
        'kampung'     => ['kayu' => 1, 'batu' => 1, 'rempah' => 1, 'padi' => 1, 'emas' => 0],
        'benteng'     => ['kayu' => 0, 'batu' => 0, 'rempah' => 0, 'padi' => 2, 'emas' => 3],
        'kartu_niaga' => ['kayu' => 0, 'batu' => 0, 'rempah' => 1, 'padi' => 1, 'emas' => 1],
        default       => ['kayu' => 999, 'batu' => 999, 'rempah' => 999, 'padi' => 999, 'emas' => 999],
    };
}

function yukmain_serikat_resource_short_label(string $res): string
{
    return match ($res) {
        'kayu'   => 'Kayu',
        'batu'   => 'Batu',
        'rempah' => 'Rempah',
        'padi'   => 'Padi',
        'emas'   => 'Emas',
        default  => $res,
    };
}

function yukmain_serikat_empty_bundle(): array
{
    return ['kayu' => 0, 'batu' => 0, 'rempah' => 0, 'padi' => 0, 'emas' => 0];
}

function yukmain_serikat_clone_bundle($src): array
{
    $arr = is_array($src) ? $src : [];
    $out = [];
    foreach (YUKMAIN_SERIKAT_RESOURCES as $r) {
        $out[$r] = max(0, (int) floor((float) ($arr[$r] ?? 0)));
    }
    return $out;
}

function yukmain_serikat_total_resources(array $b): int
{
    $sum = 0;
    foreach (YUKMAIN_SERIKAT_RESOURCES as $r) {
        $sum += (int) ($b[$r] ?? 0);
    }
    return $sum;
}

function yukmain_serikat_can_afford(array $have, array $cost): bool
{
    foreach (YUKMAIN_SERIKAT_RESOURCES as $r) {
        if ((int) ($have[$r] ?? 0) < (int) ($cost[$r] ?? 0)) {
            return false;
        }
    }
    return true;
}

function yukmain_serikat_add_bundle(array $base, array $delta): array
{
    $out = yukmain_serikat_clone_bundle($base);
    foreach (YUKMAIN_SERIKAT_RESOURCES as $r) {
        $out[$r] += max(0, (int) floor((float) ($delta[$r] ?? 0)));
    }
    return $out;
}

function yukmain_serikat_sub_bundle(array $base, array $cost): array
{
    $out = yukmain_serikat_clone_bundle($base);
    foreach (YUKMAIN_SERIKAT_RESOURCES as $r) {
        $out[$r] = max(0, $out[$r] - max(0, (int) floor((float) ($cost[$r] ?? 0))));
    }
    return $out;
}

function yukmain_serikat_axial_coords(string $boardSize): array
{
    $coords = [];
    if ($boardSize === 'standar') {
        for ($r = -2; $r <= 2; $r++) {
            $qMin = max(-2, -$r - 2);
            $qMax = min(2, -$r + 2);
            for ($q = $qMin; $q <= $qMax; $q++) {
                $coords[] = ['q' => $q, 'r' => $r];
            }
        }
        return $coords;
    }

    $ranges = [
        -2 => [0, 4],
        -1 => [-1, 4],
        0  => [-2, 4],
        1  => [-2, 3],
        2  => [-2, 2],
    ];
    for ($r = -2; $r <= 2; $r++) {
        [$qMin, $qMax] = $ranges[$r];
        for ($q = $qMin; $q <= $qMax; $q++) {
            $coords[] = ['q' => $q, 'r' => $r];
        }
    }
    return $coords;
}

function yukmain_serikat_topology(string $boardSize): array
{
    static $cache = [];
    $keySize = ($boardSize === 'raya') ? 'raya' : 'standar';
    if (isset($cache[$keySize])) {
        return $cache[$keySize];
    }

    $sqrt3 = sqrt(3.0);
    $axialCoords = yukmain_serikat_axial_coords($keySize);
    $hexByCoordKey = [];
    foreach ($axialCoords as $idx => $c) {
        $hexByCoordKey["{$c['q']},{$c['r']}"] = $idx;
    }

    $cornerOffsets = [
        [0, -2],
        [1, -1],
        [1, 1],
        [0, 2],
        [-1, 1],
        [-1, -1],
    ];

    $vertexPosByKey = [];
    $hexCornerKeys = [];
    foreach ($axialCoords as $c) {
        $hx = 2 * $c['q'] + $c['r'];
        $hy = 3 * $c['r'];
        $keys = [];
        foreach ($cornerOffsets as [$dx, $dy]) {
            $vx = $hx + $dx;
            $vy = $hy + $dy;
            $k = "{$vx},{$vy}";
            $keys[] = $k;
            if (!isset($vertexPosByKey[$k])) {
                $vertexPosByKey[$k] = ['vx' => $vx, 'vy' => $vy];
            }
        }
        $hexCornerKeys[] = $keys;
    }

    $sortedVerts = [];
    foreach ($vertexPosByKey as $k => $pos) {
        $sortedVerts[] = ['key' => $k, 'vx' => $pos['vx'], 'vy' => $pos['vy']];
    }
    usort($sortedVerts, static function (array $a, array $b): int {
        if ($a['vy'] !== $b['vy']) {
            return $a['vy'] <=> $b['vy'];
        }
        return $a['vx'] <=> $b['vx'];
    });

    $vertexIdByKey = [];
    $vertices = [];
    foreach ($sortedVerts as $id => $entry) {
        $vertexIdByKey[$entry['key']] = $id;
        $vertices[$id] = [
            'id'                => $id,
            'vx'                => $entry['vx'],
            'vy'                => $entry['vy'],
            'hexIndices'        => [],
            'adjacentVertexIds' => [],
            'adjacentEdgeIds'   => [],
            'harborKind'        => 'none',
        ];
    }

    $hexCorners = [];
    foreach ($hexCornerKeys as $hexIdx => $keys) {
        $row = [];
        foreach ($keys as $k) {
            $vid = $vertexIdByKey[$k];
            $vertices[$vid]['hexIndices'][] = $hexIdx;
            $row[] = $vid;
        }
        $hexCorners[] = $row;
    }

    $edgeDataByKey = [];
    $hexEdgeKeys = [];
    foreach ($hexCorners as $hexIdx => $corners) {
        $eKeys = [];
        for ($i = 0; $i < 6; $i++) {
            $a = $corners[$i];
            $b = $corners[($i + 1) % 6];
            $vA = min($a, $b);
            $vB = max($a, $b);
            $ek = "{$vA}-{$vB}";
            $eKeys[] = $ek;
            if (isset($edgeDataByKey[$ek])) {
                if (!in_array($hexIdx, $edgeDataByKey[$ek]['hexIndices'], true)) {
                    $edgeDataByKey[$ek]['hexIndices'][] = $hexIdx;
                }
            } else {
                $edgeDataByKey[$ek] = ['vA' => $vA, 'vB' => $vB, 'hexIndices' => [$hexIdx]];
            }
        }
        $hexEdgeKeys[] = $eKeys;
    }

    $sortedEdgeEntries = [];
    foreach ($edgeDataByKey as $ek => $e) {
        $sortedEdgeEntries[] = ['key' => $ek, 'vA' => $e['vA'], 'vB' => $e['vB'], 'hexIndices' => $e['hexIndices']];
    }
    usort($sortedEdgeEntries, static function (array $a, array $b): int {
        if ($a['vA'] !== $b['vA']) {
            return $a['vA'] <=> $b['vA'];
        }
        return $a['vB'] <=> $b['vB'];
    });

    $edgeIdByKey = [];
    $edges = [];
    foreach ($sortedEdgeEntries as $id => $e) {
        $edgeIdByKey[$e['key']] = $id;
        $vA = $e['vA'];
        $vB = $e['vB'];
        $vertices[$vA]['adjacentEdgeIds'][] = $id;
        $vertices[$vB]['adjacentEdgeIds'][] = $id;
        if (!in_array($vB, $vertices[$vA]['adjacentVertexIds'], true)) {
            $vertices[$vA]['adjacentVertexIds'][] = $vB;
        }
        if (!in_array($vA, $vertices[$vB]['adjacentVertexIds'], true)) {
            $vertices[$vB]['adjacentVertexIds'][] = $vA;
        }
        $edges[$id] = [
            'id'         => $id,
            'vA'         => $vA,
            'vB'         => $vB,
            'hexIndices' => $e['hexIndices'],
        ];
    }

    foreach ($vertices as &$v) {
        sort($v['hexIndices']);
        sort($v['adjacentVertexIds']);
        sort($v['adjacentEdgeIds']);
    }
    unset($v);

    $hexEdges = [];
    foreach ($hexEdgeKeys as $keys) {
        $row = [];
        foreach ($keys as $k) {
            $row[] = $edgeIdByKey[$k];
        }
        $hexEdges[] = $row;
    }

    $dirs = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
    $hexNeighbors = [];
    foreach ($axialCoords as $c) {
        $out = [];
        foreach ($dirs as [$dq, $dr]) {
            $nk = ($c['q'] + $dq) . ',' . ($c['r'] + $dr);
            if (isset($hexByCoordKey[$nk])) {
                $out[] = $hexByCoordKey[$nk];
            }
        }
        $hexNeighbors[] = $out;
    }

    $minX = INF;
    $maxX = -INF;
    $minY = INF;
    $maxY = -INF;
    foreach ($vertices as $v) {
        $x = ($sqrt3 / 2.0) * $v['vx'];
        $y = 0.5 * $v['vy'];
        if ($x < $minX) $minX = $x;
        if ($x > $maxX) $maxX = $x;
        if ($y < $minY) $minY = $y;
        if ($y > $maxY) $maxY = $y;
    }
    $cx = ($minX + $maxX) / 2.0;
    $cy = ($minY + $maxY) / 2.0;

    $boundary = [];
    foreach ($edges as $e) {
        if (count($e['hexIndices']) !== 1) {
            continue;
        }
        $va = $vertices[$e['vA']];
        $vb = $vertices[$e['vB']];
        $mx = (($sqrt3 / 2.0) * $va['vx'] + ($sqrt3 / 2.0) * $vb['vx']) / 2.0;
        $my = (0.5 * $va['vy'] + 0.5 * $vb['vy']) / 2.0;
        $boundary[] = [
            'edge'  => $e,
            'angle' => atan2($my - $cy, $mx - $cx),
        ];
    }
    usort($boundary, static fn(array $a, array $b): int => $a['angle'] <=> $b['angle']);

    $harborSpecs = ($keySize === 'standar')
        ? ['umum_3_1', 'kayu', 'umum_3_1', 'batu', 'rempah', 'umum_3_1', 'padi', 'emas', 'umum_3_1']
        : ['umum_3_1', 'kayu', 'umum_3_1', 'batu', 'umum_3_1', 'rempah', 'umum_3_1', 'padi', 'umum_3_1', 'emas', 'umum_3_1'];

    $stride = count($boundary) / count($harborSpecs);
    foreach ($harborSpecs as $idx => $kind) {
        $chosen = $boundary[(int) floor($idx * $stride) % count($boundary)]['edge'];
        $vertices[$chosen['vA']]['harborKind'] = $kind;
        $vertices[$chosen['vB']]['harborKind'] = $kind;
    }

    $topo = [
        'boardSize'    => $keySize,
        'axialCoords'  => $axialCoords,
        'hexCorners'   => $hexCorners,
        'hexEdges'     => $hexEdges,
        'hexNeighbors' => $hexNeighbors,
        'vertices'     => $vertices,
        'edges'        => $edges,
    ];
    $cache[$keySize] = $topo;
    return $topo;
}

function yukmain_serikat_is_vertex_dist2_valid(array $topo, int $vertexId, array $ownersByVertex): bool
{
    if (isset($ownersByVertex[(string) $vertexId])) {
        return false;
    }
    $v = $topo['vertices'][$vertexId] ?? null;
    if (!is_array($v)) {
        return false;
    }
    foreach ($v['adjacentVertexIds'] as $nbId) {
        if (isset($ownersByVertex[(string) $nbId])) {
            return false;
        }
    }
    return true;
}

function yukmain_serikat_is_vertex_legal_settlement(
    array $topo,
    int $vertexId,
    string $uid,
    array $ownersByVertex,
    array $ownersByEdge,
    bool $requireConnectedRoad
): bool {
    if (!yukmain_serikat_is_vertex_dist2_valid($topo, $vertexId, $ownersByVertex)) {
        return false;
    }
    if (!$requireConnectedRoad) {
        return true;
    }
    $v = $topo['vertices'][$vertexId];
    foreach ($v['adjacentEdgeIds'] as $eid) {
        if (($ownersByEdge[(string) $eid] ?? '') === $uid) {
            return true;
        }
    }
    return false;
}

function yukmain_serikat_is_edge_legal_road(
    array $topo,
    int $edgeId,
    string $uid,
    array $ownersByVertex,
    array $ownersByEdge,
    ?int $mustAttachVertexId = null
): bool {
    if (isset($ownersByEdge[(string) $edgeId])) {
        return false;
    }
    $edge = $topo['edges'][$edgeId] ?? null;
    if (!is_array($edge)) {
        return false;
    }
    if ($mustAttachVertexId !== null) {
        return ((int) $edge['vA'] === $mustAttachVertexId) || ((int) $edge['vB'] === $mustAttachVertexId);
    }

    foreach ([(int) $edge['vA'], (int) $edge['vB']] as $endV) {
        $slot = $ownersByVertex[(string) $endV] ?? null;
        if (is_array($slot) && ($slot['ownerUid'] ?? '') === $uid) {
            return true;
        }
        if (is_array($slot) && ($slot['ownerUid'] ?? '') !== $uid) {
            continue;
        }
        foreach ($topo['vertices'][$endV]['adjacentEdgeIds'] as $adjEdgeId) {
            if (($ownersByEdge[(string) $adjEdgeId] ?? '') === $uid) {
                return true;
            }
        }
    }
    return false;
}

function yukmain_serikat_longest_route_length(
    array $topo,
    string $uid,
    array $ownersByVertex,
    array $ownersByEdge
): int {
    $adjByVertex = [];
    $ownedCount = 0;
    foreach ($ownersByEdge as $eidStr => $owner) {
        if ($owner !== $uid) {
            continue;
        }
        $eid = (int) $eidStr;
        $edge = $topo['edges'][$eid] ?? null;
        if (!is_array($edge)) {
            continue;
        }
        $ownedCount++;
        $adjByVertex[(int) $edge['vA']][] = $eid;
        $adjByVertex[(int) $edge['vB']][] = $eid;
    }
    if ($ownedCount === 0) {
        return 0;
    }

    $maxLen = 0;
    $usedEdges = [];

    $dfs = static function (int $vertexId, int $depth) use (&$dfs, &$maxLen, &$usedEdges, $topo, $uid, $ownersByVertex, $adjByVertex): void {
        if ($depth > $maxLen) {
            $maxLen = $depth;
        }
        $slot = $ownersByVertex[(string) $vertexId] ?? null;
        if ($depth > 0 && is_array($slot) && ($slot['ownerUid'] ?? '') !== $uid) {
            return;
        }
        foreach ($adjByVertex[$vertexId] ?? [] as $eid) {
            if (!empty($usedEdges[$eid])) {
                continue;
            }
            $edge = $topo['edges'][$eid];
            $nextV = ((int) $edge['vA'] === $vertexId) ? (int) $edge['vB'] : (int) $edge['vA'];
            $usedEdges[$eid] = true;
            $dfs($nextV, $depth + 1);
            unset($usedEdges[$eid]);
        }
    };

    foreach (array_keys($adjByVertex) as $startV) {
        $dfs((int) $startV, 0);
    }

    return $maxLen;
}

function yukmain_serikat_harbor_rate(array $topo, string $uid, string $resource, array $ownersByVertex): int
{
    $best = 4;
    foreach ($ownersByVertex as $vidStr => $slot) {
        if (($slot['ownerUid'] ?? '') !== $uid) {
            continue;
        }
        $v = $topo['vertices'][(int) $vidStr] ?? null;
        if (!is_array($v)) {
            continue;
        }
        $hk = (string) ($v['harborKind'] ?? 'none');
        if ($hk === $resource) {
            return 2;
        }
        if ($hk === 'umum_3_1') {
            $best = 3;
        }
    }
    return $best;
}

function yukmain_serikat_serialize_state(array $state): array
{
    $mapKeys = [
        'setupLastVertexByUid',
        'setupSettlementRoundByUid',
        'ownersByVertex',
        'ownersByEdge',
        'playersByUid',
    ];
    foreach ($mapKeys as $mk) {
        if (!isset($state[$mk]) || (is_array($state[$mk]) && empty($state[$mk]))) {
            $state[$mk] = new stdClass();
        }
    }
    if (isset($state['revealedSecretVpByUid']) && is_array($state['revealedSecretVpByUid']) && empty($state['revealedSecretVpByUid'])) {
        $state['revealedSecretVpByUid'] = new stdClass();
    }
    if (isset($state['lastRoll']) && is_array($state['lastRoll'])) {
        if (isset($state['lastRoll']['harvestedByUid']) && is_array($state['lastRoll']['harvestedByUid']) && empty($state['lastRoll']['harvestedByUid'])) {
            $state['lastRoll']['harvestedByUid'] = new stdClass();
        }
    }
    return $state;
}

function yukmain_serikat_append_log(array $log, string $line): array
{
    array_unshift($log, $line);
    return array_slice($log, 0, 14);
}

function yukmain_serikat_recalculate_stats(array &$state): void
{
    $topo = yukmain_serikat_topology((string) ($state['activeBoardSize'] ?? 'standar'));
    $turnOrder = is_array($state['turnOrder'] ?? null) ? $state['turnOrder'] : [];
    $ownersByVertex = is_array($state['ownersByVertex'] ?? null) ? $state['ownersByVertex'] : [];
    $ownersByEdge = is_array($state['ownersByEdge'] ?? null) ? $state['ownersByEdge'] : [];
    $longestScores = [];

    foreach ($turnOrder as $uid) {
        if (!isset($state['playersByUid'][$uid])) {
            continue;
        }
        $state['playersByUid'][$uid]['kampungCount'] = 0;
        $state['playersByUid'][$uid]['bentengCount'] = 0;
        $state['playersByUid'][$uid]['jalurCount'] = 0;
        $len = yukmain_serikat_longest_route_length($topo, (string) $uid, $ownersByVertex, $ownersByEdge);
        $longestScores[$uid] = $len;
        $state['playersByUid'][$uid]['longestRouteLength'] = $len;
    }

    foreach ($ownersByVertex as $slot) {
        $oUid = (string) ($slot['ownerUid'] ?? '');
        if (!isset($state['playersByUid'][$oUid])) {
            continue;
        }
        if (($slot['kind'] ?? 'kampung') === 'benteng') {
            $state['playersByUid'][$oUid]['bentengCount']++;
        } else {
            $state['playersByUid'][$oUid]['kampungCount']++;
        }
    }

    foreach ($ownersByEdge as $oUid) {
        $oUidStr = (string) $oUid;
        if (isset($state['playersByUid'][$oUidStr])) {
            $state['playersByUid'][$oUidStr]['jalurCount']++;
        }
    }

    $currentHolder = $state['longestRouteUid'] ?? null;
    if (is_string($currentHolder) && ($longestScores[$currentHolder] ?? 0) < 5) {
        $currentHolder = null;
    }
    $currentBestLen = is_string($currentHolder) ? (int) ($longestScores[$currentHolder] ?? 0) : 4;
    $challengerUid = null;
    $challengerLen = $currentBestLen;
    $tieAtTop = false;
    foreach ($turnOrder as $uid) {
        $len = (int) ($longestScores[$uid] ?? 0);
        if ($len >= 5 && $len > $challengerLen) {
            $challengerUid = $uid;
            $challengerLen = $len;
            $tieAtTop = false;
        } elseif ($len >= 5 && $len === $challengerLen && $uid !== $currentHolder) {
            $tieAtTop = true;
        }
    }
    if ($challengerUid !== null && (!$tieAtTop || $currentHolder === null)) {
        $state['longestRouteUid'] = $challengerUid;
    } elseif ($currentHolder === null) {
        $maxLen = 4;
        $winners = [];
        foreach ($turnOrder as $uid) {
            $len = (int) ($longestScores[$uid] ?? 0);
            if ($len > $maxLen) {
                $maxLen = $len;
                $winners = [$uid];
            } elseif ($len === $maxLen && $len >= 5) {
                $winners[] = $uid;
            }
        }
        $state['longestRouteUid'] = (count($winners) === 1) ? $winners[0] : null;
    } else {
        $state['longestRouteUid'] = $currentHolder;
    }

    $fleetHolder = $state['largestFleetUid'] ?? null;
    $holderKnights = is_string($fleetHolder) ? (int) ($state['playersByUid'][$fleetHolder]['knightsPlayed'] ?? 0) : 2;
    if (is_string($fleetHolder) && $holderKnights < 3) {
        $fleetHolder = null;
    }
    $req = is_string($fleetHolder) ? $holderKnights : 2;
    foreach ($turnOrder as $uid) {
        $kp = (int) ($state['playersByUid'][$uid]['knightsPlayed'] ?? 0);
        if ($kp >= 3 && $kp > $req) {
            $fleetHolder = $uid;
            break;
        }
    }
    $state['largestFleetUid'] = $fleetHolder;

    foreach ($turnOrder as $uid) {
        if (!isset($state['playersByUid'][$uid])) {
            continue;
        }
        $p = &$state['playersByUid'][$uid];
        $p['hasLongestRoute'] = (($state['longestRouteUid'] ?? null) === $uid);
        $p['hasLargestFleet'] = (($state['largestFleetUid'] ?? null) === $uid);
        $p['visibleVp'] =
            (int) $p['kampungCount'] +
            ((int) $p['bentengCount'] * 2) +
            ($p['hasLongestRoute'] ? 2 : 0) +
            ($p['hasLargestFleet'] ? 2 : 0);
    }
    unset($p);
}

function yukmain_serikat_check_winner(array &$state, string $activeUid): bool
{
    yukmain_serikat_recalculate_stats($state);
    $p = $state['playersByUid'][$activeUid] ?? null;
    if (!is_array($p)) {
        return false;
    }
    $totalVp = (int) $p['visibleVp'] + (int) $p['secretVpCount'];
    $targetVp = (int) ($state['settings']['targetVp'] ?? 10);
    if ($totalVp < $targetVp) {
        return false;
    }

    $state['phase'] = 'GAME_OVER';
    $state['pendingTrade'] = null;
    $state['freeRoadsRemaining'] = 0;
    $state['winnerUids'] = [$activeUid];
    $state['winnerNames'] = [(string) $p['displayName']];

    $revealedSecret = [];
    foreach ($state['turnOrder'] as $uid) {
        if (isset($state['playersByUid'][$uid])) {
            $revealedSecret[$uid] = (int) $state['playersByUid'][$uid]['secretVpCount'];
        }
    }
    $state['revealedSecretVpByUid'] = $revealedSecret;
    $state['eventLog'] = yukmain_serikat_append_log(
        $state['eventLog'] ?? [],
        "{$p['displayName']} mencapai {$totalVp} Poin Kejayaan dan memenangkan Serikat Dagang!"
    );
    return true;
}

function yukmain_serikat_grant_starting_harvest(array &$state, string $uid, int $vertexId): void
{
    $topo = yukmain_serikat_topology((string) ($state['activeBoardSize'] ?? 'standar'));
    $v = $topo['vertices'][$vertexId] ?? null;
    if (!is_array($v) || !isset($state['playersByUid'][$uid])) {
        return;
    }
    foreach ($v['hexIndices'] as $hexIdx) {
        $hex = $state['hexes'][$hexIdx] ?? null;
        if (!is_array($hex) || ($hex['terrain'] ?? '') === 'selat_perompak') {
            continue;
        }
        $terrain = (string) $hex['terrain'];
        $state['playersByUid'][$uid]['resources'][$terrain] =
            ((int) ($state['playersByUid'][$uid]['resources'][$terrain] ?? 0)) + 1;
    }
}

function yukmain_serikat_dice_weight(?int $token): int
{
    if ($token === null) {
        return 0;
    }
    return max(0, 6 - abs(7 - $token));
}

function yukmain_serikat_create_match(array $players, $rawSettings): array
{
    $settings = yukmain_sanitize_serikat_dagang_settings($rawSettings);
    $capped = array_slice(array_values($players), 0, 6);
    $activeBoardSize = ($settings['boardSize'] === 'standar')
        ? 'standar'
        : (($settings['boardSize'] === 'raya')
            ? 'raya'
            : (count($capped) >= 5 ? 'raya' : 'standar'));

    $topo = yukmain_serikat_topology($activeBoardSize);
    $terrains = ($activeBoardSize === 'standar')
        ? [
            'kayu', 'kayu', 'kayu', 'kayu',
            'rempah', 'rempah', 'rempah', 'rempah',
            'padi', 'padi', 'padi', 'padi',
            'batu', 'batu', 'batu',
            'emas', 'emas', 'emas',
            'selat_perompak',
        ]
        : [
            'kayu', 'kayu', 'kayu', 'kayu', 'kayu', 'kayu',
            'rempah', 'rempah', 'rempah', 'rempah', 'rempah', 'rempah',
            'padi', 'padi', 'padi', 'padi', 'padi', 'padi',
            'batu', 'batu', 'batu', 'batu', 'batu',
            'emas', 'emas', 'emas', 'emas', 'emas',
            'selat_perompak',
        ];
    $baseTokens = ($activeBoardSize === 'standar')
        ? [2, 3, 3, 4, 4, 5, 5, 6, 6, 8, 8, 9, 9, 10, 10, 11, 11, 12]
        : [2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 5, 6, 6, 6, 8, 8, 8, 9, 9, 9, 10, 10, 10, 11, 11, 11, 12, 12];

    $shuffledTerrains = yukmain_shuffle($terrains);
    $pirateHexIndex = (int) array_search('selat_perompak', $shuffledTerrains, true);

    $bestTokens = yukmain_shuffle($baseTokens);
    for ($attempt = 0; $attempt < 40; $attempt++) {
        $cand = yukmain_shuffle($baseTokens);
        $assigned = [];
        $cIdx = 0;
        foreach ($shuffledTerrains as $h => $tr) {
            $assigned[$h] = ($tr === 'selat_perompak') ? null : $cand[$cIdx++];
        }
        $hotAdjacent = false;
        foreach ($assigned as $h => $tok) {
            if ($tok === 6 || $tok === 8) {
                foreach ($topo['hexNeighbors'][$h] as $n) {
                    if ($assigned[$n] === 6 || $assigned[$n] === 8) {
                        $hotAdjacent = true;
                        break;
                    }
                }
            }
            if ($hotAdjacent) {
                break;
            }
        }
        $bestTokens = $cand;
        if (!$hotAdjacent) {
            break;
        }
    }

    $hexes = [];
    $tCursor = 0;
    foreach ($topo['axialCoords'] as $idx => $coord) {
        $tr = $shuffledTerrains[$idx];
        $tok = ($tr === 'selat_perompak') ? null : $bestTokens[$tCursor++];
        $hexes[] = [
            'index'     => $idx,
            'q'         => $coord['q'],
            'r'         => $coord['r'],
            'terrain'   => $tr,
            'token'     => $tok,
            'vertexIds' => $topo['hexCorners'][$idx],
            'edgeIds'   => $topo['hexEdges'][$idx],
        ];
    }

    $devDeck = yukmain_shuffle(array_merge(
        array_fill(0, 14, 'kawal_armada'),
        array_fill(0, 5, 'piagam_kejayaan'),
        array_fill(0, 2, 'bangun_jalan'),
        array_fill(0, 2, 'panen_melimpah'),
        array_fill(0, 2, 'monopoli')
    ));

    $orderedPlayers = yukmain_shuffle($capped);
    $turnOrder = array_map(static fn(array $p): string => (string) $p['uid'], $orderedPlayers);
    $playersByUid = [];
    $handsByUid = [];
    foreach ($orderedPlayers as $p) {
        $uid = (string) $p['uid'];
        $playersByUid[$uid] = [
            'uid'                => $uid,
            'displayName'        => (string) $p['displayName'],
            'avatarColor'        => (string) $p['avatarColor'],
            'resources'          => yukmain_serikat_empty_bundle(),
            'kampungCount'       => 0,
            'bentengCount'       => 0,
            'jalurCount'         => 0,
            'knightsPlayed'      => 0,
            'devCardCount'       => 0,
            'secretVpCount'      => 0,
            'visibleVp'          => 0,
            'longestRouteLength' => 0,
            'hasLongestRoute'    => false,
            'hasLargestFleet'    => false,
        ];
        $handsByUid[$uid] = [];
    }

    $setupOrder = array_merge($turnOrder, array_reverse($turnOrder));
    $firstUid = $turnOrder[0];
    $firstName = $playersByUid[$firstUid]['displayName'] ?? '';

    $state = [
        'phase'                     => ($settings['setupMode'] === 'cepat') ? 'ROLL' : 'SETUP_PLACE_SETTLEMENT',
        'activeBoardSize'           => $activeBoardSize,
        'settings'                  => $settings,
        'turnOrder'                 => $turnOrder,
        'currentTurnIndex'          => 0,
        'currentTurnUid'            => $firstUid,
        'currentTurnName'           => $firstName,
        'turnNumber'                => 1,
        'setupOrder'                => $setupOrder,
        'setupStepIndex'            => 0,
        'setupLastVertexByUid'      => [],
        'setupSettlementRoundByUid' => [],
        'pirateHexIndex'            => $pirateHexIndex,
        'hexes'                     => $hexes,
        'ownersByVertex'            => [],
        'ownersByEdge'              => [],
        'playersByUid'              => $playersByUid,
        'pendingDiscardUids'        => [],
        'devDeckRemaining'          => count($devDeck),
        'devCardPlayedThisTurn'     => false,
        'freeRoadsRemaining'        => 0,
        'longestRouteUid'           => null,
        'largestFleetUid'           => null,
        'pendingTrade'              => null,
        'lastRoll'                  => null,
        'actionSeq'                 => 1,
        'winnerUids'                => [],
        'winnerNames'               => [],
        'eventLog'                  => [],
    ];

    if ($settings['setupMode'] === 'cepat') {
        foreach ($setupOrder as $uid) {
            $bestVid = null;
            $bestScore = -1;
            foreach ($topo['vertices'] as $v) {
                $vid = (int) $v['id'];
                if (!yukmain_serikat_is_vertex_legal_settlement($topo, $vid, $uid, $state['ownersByVertex'], $state['ownersByEdge'], false)) {
                    continue;
                }
                $score = 0;
                $distinct = [];
                foreach ($v['hexIndices'] as $hIdx) {
                    $hx = $state['hexes'][$hIdx] ?? null;
                    if (!is_array($hx) || $hx['terrain'] === 'selat_perompak') {
                        continue;
                    }
                    $score += yukmain_serikat_dice_weight($hx['token'] !== null ? (int) $hx['token'] : null);
                    $distinct[$hx['terrain']] = true;
                }
                $score += count($distinct) * 2;
                if ($v['harborKind'] !== 'none') {
                    $score += 1;
                }
                if ($score > $bestScore) {
                    $bestScore = $score;
                    $bestVid = $vid;
                }
            }
            if ($bestVid === null) {
                continue;
            }
            $state['ownersByVertex'][(string) $bestVid] = ['ownerUid' => $uid, 'kind' => 'kampung'];
            $roundCount = ((int) ($state['setupSettlementRoundByUid'][$uid] ?? 0)) + 1;
            $state['setupSettlementRoundByUid'][$uid] = $roundCount;
            if ($roundCount === 2) {
                yukmain_serikat_grant_starting_harvest($state, $uid, $bestVid);
            }
            foreach ($topo['edges'] as $e) {
                if (yukmain_serikat_is_edge_legal_road($topo, (int) $e['id'], $uid, $state['ownersByVertex'], $state['ownersByEdge'], $bestVid)) {
                    $state['ownersByEdge'][(string) $e['id']] = $uid;
                    break;
                }
            }
        }
        $state['setupStepIndex'] = count($setupOrder);
        yukmain_serikat_recalculate_stats($state);
        $state['eventLog'] = [
            "Penempatan Cepat selesai! {$firstName} melempar dadu pertama (Target {$settings['targetVp']} VP).",
        ];
    } else {
        $state['eventLog'] = [
            "Susun Kepulauan dimulai! {$firstName} menempatkan Pos Kampung pertama.",
        ];
    }

    return [
        'state'      => yukmain_serikat_serialize_state($state),
        'devDeck'    => $devDeck,
        'handsByUid' => $handsByUid,
    ];
}

function yukmain_serikat_place_initial(array $state, string $actorUid, int $targetId): array
{
    $topo = yukmain_serikat_topology((string) ($state['activeBoardSize'] ?? 'standar'));
    $player = $state['playersByUid'][$actorUid] ?? null;
    if (!is_array($player)) {
        throw new RuntimeException('Pemain tidak ditemukan di papan Serikat Dagang.');
    }
    if (($state['currentTurnUid'] ?? '') !== $actorUid) {
        throw new RuntimeException('Bukan giliranmu menempatkan bangunan awal.');
    }

    $phase = (string) ($state['phase'] ?? '');
    $ownersByVertex = is_array($state['ownersByVertex'] ?? null) ? $state['ownersByVertex'] : [];
    $ownersByEdge = is_array($state['ownersByEdge'] ?? null) ? $state['ownersByEdge'] : [];

    if ($phase === 'SETUP_PLACE_SETTLEMENT') {
        if (!yukmain_serikat_is_vertex_legal_settlement($topo, $targetId, $actorUid, $ownersByVertex, $ownersByEdge, false)) {
            throw new RuntimeException('Titik sudut tidak sah atau melanggar aturan jarak 2 tepi.');
        }
        $state['ownersByVertex'][(string) $targetId] = ['ownerUid' => $actorUid, 'kind' => 'kampung'];
        $state['setupLastVertexByUid'][$actorUid] = $targetId;
        $roundCount = ((int) ($state['setupSettlementRoundByUid'][$actorUid] ?? 0)) + 1;
        $state['setupSettlementRoundByUid'][$actorUid] = $roundCount;
        if ($roundCount === 2) {
            yukmain_serikat_grant_starting_harvest($state, $actorUid, $targetId);
        }
        yukmain_serikat_recalculate_stats($state);
        $state['phase'] = 'SETUP_PLACE_ROAD';
        $state['actionSeq'] = ((int) ($state['actionSeq'] ?? 0)) + 1;
        $state['eventLog'] = yukmain_serikat_append_log(
            $state['eventLog'] ?? [],
            "{$player['displayName']} mendirikan Pos Kampung awal #{$roundCount}. Sekarang sambungkan 1 Jalur Perahu."
        );
        return yukmain_serikat_serialize_state($state);
    }

    if ($phase === 'SETUP_PLACE_ROAD') {
        $anchor = isset($state['setupLastVertexByUid'][$actorUid]) ? (int) $state['setupLastVertexByUid'][$actorUid] : null;
        if (!yukmain_serikat_is_edge_legal_road($topo, $targetId, $actorUid, $ownersByVertex, $ownersByEdge, $anchor)) {
            throw new RuntimeException('Jalur Perahu harus menempel pada Pos Kampung yang baru dipasang.');
        }
        $state['ownersByEdge'][(string) $targetId] = $actorUid;
        yukmain_serikat_recalculate_stats($state);
        $state['setupStepIndex'] = ((int) ($state['setupStepIndex'] ?? 0)) + 1;
        $state['actionSeq'] = ((int) ($state['actionSeq'] ?? 0)) + 1;

        if ($state['setupStepIndex'] >= count($state['setupOrder'])) {
            $state['phase'] = 'ROLL';
            $state['currentTurnIndex'] = 0;
            $firstUid = (string) $state['turnOrder'][0];
            $state['currentTurnUid'] = $firstUid;
            $state['currentTurnName'] = (string) ($state['playersByUid'][$firstUid]['displayName'] ?? '');
            $state['turnNumber'] = 1;
            $state['eventLog'] = yukmain_serikat_append_log(
                $state['eventLog'] ?? [],
                "Penempatan awal tuntas! Giliran {$state['currentTurnName']} melempar 2 dadu."
            );
        } else {
            $nextUid = (string) $state['setupOrder'][$state['setupStepIndex']];
            $state['phase'] = 'SETUP_PLACE_SETTLEMENT';
            $state['currentTurnUid'] = $nextUid;
            $state['currentTurnName'] = (string) ($state['playersByUid'][$nextUid]['displayName'] ?? '');
            $state['eventLog'] = yukmain_serikat_append_log(
                $state['eventLog'] ?? [],
                "{$player['displayName']} menempatkan Jalur Perahu. Giliran {$state['currentTurnName']} memilih Pos Kampung."
            );
        }
        return yukmain_serikat_serialize_state($state);
    }

    throw new RuntimeException('Saat ini bukan fase penempatan awal.');
}

function yukmain_serikat_roll_dice(array $state, string $actorUid): array
{
    if (($state['phase'] ?? '') !== 'ROLL') {
        throw new RuntimeException('Saat ini bukan fase lempar dadu.');
    }
    if (($state['currentTurnUid'] ?? '') !== $actorUid) {
        throw new RuntimeException('Hanya pemain aktif yang boleh melempar dadu.');
    }

    $d1 = random_int(1, 6);
    $d2 = random_int(1, 6);
    $sum = $d1 + $d2;
    $actor = $state['playersByUid'][$actorUid] ?? [];
    $actorName = (string) ($actor['displayName'] ?? ($state['currentTurnName'] ?? ''));

    $harvestedByUid = [];
    if ($sum === 7) {
        $earlyPeace = !empty($state['settings']['friendlyPirate'])
            && ((int) ($state['turnNumber'] ?? 1)) <= (count($state['turnOrder']) * 2);
        if ($earlyPeace) {
            $state['phase'] = 'MAIN_ACTIONS';
            $summary = "{$actorName} melempar 7 ({$d1}+{$d2}). Masa Damai Awal aktif, Bajak Laut belum menyerang!";
        } else {
            $mustDiscard = [];
            foreach ($state['turnOrder'] as $uid) {
                $res = $state['playersByUid'][$uid]['resources'] ?? [];
                if (yukmain_serikat_total_resources($res) > 7) {
                    $mustDiscard[] = $uid;
                }
            }
            if (!empty($mustDiscard)) {
                $state['pendingDiscardUids'] = $mustDiscard;
                $state['phase'] = 'DISCARD_WAIT';
                $cnt = count($mustDiscard);
                $summary = "{$actorName} melempar 7! {$cnt} pemain ber-stok >7 kartu wajib membuang separuh.";
            } else {
                $state['phase'] = 'MOVE_PIRATE';
                $state['pirateReturnPhase'] = 'MAIN_ACTIONS';
                $summary = "{$actorName} melempar 7! Pindahkan Bajak Laut ke pulau lawan.";
            }
        }
    } else {
        $pirateIdx = (int) ($state['pirateHexIndex'] ?? -1);
        $ownersByVertex = is_array($state['ownersByVertex'] ?? null) ? $state['ownersByVertex'] : [];
        foreach ($state['hexes'] as $hex) {
            if ((int) $hex['index'] === $pirateIdx) {
                continue;
            }
            $tr = (string) ($hex['terrain'] ?? '');
            if (($hex['token'] ?? null) === null || (int) $hex['token'] !== $sum || $tr === 'selat_perompak') {
                continue;
            }
            foreach ($hex['vertexIds'] as $vid) {
                $slot = $ownersByVertex[(string) $vid] ?? null;
                if (!is_array($slot)) {
                    continue;
                }
                $oUid = (string) ($slot['ownerUid'] ?? '');
                if (!isset($state['playersByUid'][$oUid])) {
                    continue;
                }
                $gain = (($slot['kind'] ?? 'kampung') === 'benteng') ? 2 : 1;
                $state['playersByUid'][$oUid]['resources'][$tr] =
                    ((int) ($state['playersByUid'][$oUid]['resources'][$tr] ?? 0)) + $gain;
                $harvestedByUid[$oUid][$tr] = ((int) ($harvestedByUid[$oUid][$tr] ?? 0)) + $gain;
            }
        }
        $harvesters = count($harvestedByUid);
        $summary = ($harvesters > 0)
            ? "{$actorName} melempar {$sum} ({$d1}+{$d2}). {$harvesters} pemain memanen komoditas!"
            : "{$actorName} melempar {$sum} ({$d1}+{$d2}). Tidak ada pulau yang panen.";
        $state['phase'] = 'MAIN_ACTIONS';
    }

    $prevRollSeq = (int) ($state['lastRoll']['rollSeq'] ?? 0);
    $state['lastRoll'] = [
        'rollSeq'        => $prevRollSeq + 1,
        'actorUid'       => $actorUid,
        'actorName'      => $actorName,
        'd1'             => $d1,
        'd2'             => $d2,
        'sum'            => $sum,
        'harvestedByUid' => $harvestedByUid,
        'summary'        => $summary,
    ];
    $state['actionSeq'] = ((int) ($state['actionSeq'] ?? 0)) + 1;
    $state['eventLog'] = yukmain_serikat_append_log($state['eventLog'] ?? [], $summary);
    return yukmain_serikat_serialize_state($state);
}

function yukmain_serikat_discard_resources(array $state, string $actorUid, array $discardRaw): array
{
    if (($state['phase'] ?? '') !== 'DISCARD_WAIT') {
        throw new RuntimeException('Saat ini tidak ada permintaan buang kartu.');
    }
    $pending = is_array($state['pendingDiscardUids'] ?? null) ? $state['pendingDiscardUids'] : [];
    if (!in_array($actorUid, $pending, true)) {
        throw new RuntimeException('Kamu tidak wajib membuang kartu saat ini.');
    }

    $player = &$state['playersByUid'][$actorUid];
    if (!is_array($player)) {
        throw new RuntimeException('Pemain tidak ditemukan.');
    }
    $totalHave = yukmain_serikat_total_resources($player['resources']);
    $required = intdiv($totalHave, 2);
    $normalized = yukmain_serikat_clone_bundle($discardRaw);
    if (yukmain_serikat_total_resources($normalized) !== $required) {
        throw new RuntimeException("Harus membuang tepat {$required} sumber daya.");
    }
    if (!yukmain_serikat_can_afford($player['resources'], $normalized)) {
        throw new RuntimeException('Stok sumber daya tidak cukup untuk dibuang.');
    }

    $player['resources'] = yukmain_serikat_sub_bundle($player['resources'], $normalized);
    unset($player);

    $state['pendingDiscardUids'] = array_values(array_filter(
        $pending,
        static fn(string $u): bool => $u !== $actorUid
    ));
    $state['actionSeq'] = ((int) ($state['actionSeq'] ?? 0)) + 1;
    $disp = (string) ($state['playersByUid'][$actorUid]['displayName'] ?? '');

    if (empty($state['pendingDiscardUids'])) {
        $state['phase'] = 'MOVE_PIRATE';
        $state['pirateReturnPhase'] = 'MAIN_ACTIONS';
        $state['eventLog'] = yukmain_serikat_append_log(
            $state['eventLog'] ?? [],
            "{$disp} membuang {$required} kartu. {$state['currentTurnName']} memindahkan Bajak Laut."
        );
    } else {
        $rem = count($state['pendingDiscardUids']);
        $state['eventLog'] = yukmain_serikat_append_log(
            $state['eventLog'] ?? [],
            "{$disp} membuang {$required} kartu (sisa {$rem} pemain)."
        );
    }
    return yukmain_serikat_serialize_state($state);
}

function yukmain_serikat_move_pirate(array $state, string $actorUid, int $hexIndex, ?string $victimUid = null): array
{
    if (($state['phase'] ?? '') !== 'MOVE_PIRATE') {
        throw new RuntimeException('Saat ini bukan fase pemindahan Bajak Laut.');
    }
    if (($state['currentTurnUid'] ?? '') !== $actorUid) {
        throw new RuntimeException('Hanya pemain aktif yang memindahkan Bajak Laut.');
    }
    $hexes = $state['hexes'] ?? [];
    if ($hexIndex < 0 || $hexIndex >= count($hexes)) {
        throw new RuntimeException('Pulau tujuan Bajak Laut tidak valid.');
    }
    if ($hexIndex === (int) ($state['pirateHexIndex'] ?? -1)) {
        throw new RuntimeException('Bajak Laut harus dipindah ke pulau yang berbeda.');
    }

    $state['pirateHexIndex'] = $hexIndex;
    $targetHex = $hexes[$hexIndex];
    $ownersByVertex = is_array($state['ownersByVertex'] ?? null) ? $state['ownersByVertex'] : [];

    $candidates = [];
    foreach ($targetHex['vertexIds'] as $vid) {
        $slot = $ownersByVertex[(string) $vid] ?? null;
        if (!is_array($slot)) {
            continue;
        }
        $oUid = (string) ($slot['ownerUid'] ?? '');
        if ($oUid === '' || $oUid === $actorUid || in_array($oUid, $candidates, true)) {
            continue;
        }
        $ownerState = $state['playersByUid'][$oUid] ?? null;
        if (!is_array($ownerState) || yukmain_serikat_total_resources($ownerState['resources']) <= 0) {
            continue;
        }
        if (
            !empty($state['settings']['friendlyPirate'])
            && ((int) ($state['turnNumber'] ?? 1)) <= (count($state['turnOrder']) * 2)
            && ((int) ($ownerState['visibleVp'] ?? 0)) <= 2
        ) {
            continue;
        }
        $candidates[] = $oUid;
    }

    $chosenVictim = null;
    if (!empty($candidates)) {
        $chosenVictim = ($victimUid !== null && in_array($victimUid, $candidates, true))
            ? $victimUid
            : $candidates[random_int(0, count($candidates) - 1)];
    }

    $actorName = (string) ($state['playersByUid'][$actorUid]['displayName'] ?? '');
    $heksNo = $hexIndex + 1;
    $summary = "{$actorName} mengarahkan Bajak Laut ke Heks #{$heksNo}.";

    if ($chosenVictim !== null) {
        $pool = [];
        foreach (YUKMAIN_SERIKAT_RESOURCES as $r) {
            $cnt = (int) ($state['playersByUid'][$chosenVictim]['resources'][$r] ?? 0);
            for ($i = 0; $i < $cnt; $i++) {
                $pool[] = $r;
            }
        }
        if (!empty($pool)) {
            $stolen = $pool[random_int(0, count($pool) - 1)];
            $state['playersByUid'][$chosenVictim]['resources'][$stolen]--;
            $state['playersByUid'][$actorUid]['resources'][$stolen]++;
            $victimName = (string) ($state['playersByUid'][$chosenVictim]['displayName'] ?? '');
            $summary = "{$actorName} memblokir Heks #{$heksNo} dan menyita 1 kartu dari {$victimName}!";
        }
    }

    $retPhase = (($state['pirateReturnPhase'] ?? '') === 'ROLL') ? 'ROLL' : 'MAIN_ACTIONS';
    unset($state['pirateReturnPhase']);
    $state['phase'] = $retPhase;
    $state['actionSeq'] = ((int) ($state['actionSeq'] ?? 0)) + 1;
    $state['eventLog'] = yukmain_serikat_append_log($state['eventLog'] ?? [], $summary);
    return yukmain_serikat_serialize_state($state);
}

function yukmain_serikat_build_structure(array $state, string $actorUid, string $kind, int $targetId): array
{
    if (($state['phase'] ?? '') !== 'MAIN_ACTIONS') {
        throw new RuntimeException('Bangunan hanya dapat dibuat di fase Aksi Utama.');
    }
    if (($state['currentTurnUid'] ?? '') !== $actorUid) {
        throw new RuntimeException('Bukan giliranmu membangun.');
    }

    $topo = yukmain_serikat_topology((string) ($state['activeBoardSize'] ?? 'standar'));
    $player = &$state['playersByUid'][$actorUid];
    if (!is_array($player)) {
        throw new RuntimeException('Pemain tidak ditemukan.');
    }

    $ownersByVertex = is_array($state['ownersByVertex'] ?? null) ? $state['ownersByVertex'] : [];
    $ownersByEdge = is_array($state['ownersByEdge'] ?? null) ? $state['ownersByEdge'] : [];
    $disp = (string) $player['displayName'];

    if ($kind === 'jalur') {
        if ((int) $player['jalurCount'] >= YUKMAIN_SERIKAT_MAX_PIECES['jalur']) {
            throw new RuntimeException('Batas maksimal 15 Jalur Perahu sudah terpakai.');
        }
        if (!yukmain_serikat_is_edge_legal_road($topo, $targetId, $actorUid, $ownersByVertex, $ownersByEdge, null)) {
            throw new RuntimeException('Posisi Jalur Perahu harus tersambung ke jalur atau pos milikmu.');
        }
        if ((int) ($state['freeRoadsRemaining'] ?? 0) > 0) {
            $state['freeRoadsRemaining'] = ((int) $state['freeRoadsRemaining']) - 1;
        } else {
            $cost = yukmain_serikat_costs('jalur');
            if (!yukmain_serikat_can_afford($player['resources'], $cost)) {
                throw new RuntimeException('Stok tidak cukup (butuh 1 Kayu + 1 Batu).');
            }
            $player['resources'] = yukmain_serikat_sub_bundle($player['resources'], $cost);
        }
        $state['ownersByEdge'][(string) $targetId] = $actorUid;
        $state['eventLog'] = yukmain_serikat_append_log($state['eventLog'] ?? [], "{$disp} membangun Jalur Perahu baru.");
    } elseif ($kind === 'kampung') {
        if ((int) $player['kampungCount'] >= YUKMAIN_SERIKAT_MAX_PIECES['kampung']) {
            throw new RuntimeException('Batas maksimal 5 Pos Kampung aktif sudah terpakai (upgrade ke Benteng dulu).');
        }
        if (!yukmain_serikat_is_vertex_legal_settlement($topo, $targetId, $actorUid, $ownersByVertex, $ownersByEdge, true)) {
            throw new RuntimeException('Titik Pos Kampung harus terhubung jalur milikmu dan berjarak minimal 2 tepi dari bangunan lain.');
        }
        $cost = yukmain_serikat_costs('kampung');
        if (!yukmain_serikat_can_afford($player['resources'], $cost)) {
            throw new RuntimeException('Stok tidak cukup (butuh 1 Kayu, 1 Batu, 1 Rempah, 1 Padi).');
        }
        $player['resources'] = yukmain_serikat_sub_bundle($player['resources'], $cost);
        $state['ownersByVertex'][(string) $targetId] = ['ownerUid' => $actorUid, 'kind' => 'kampung'];
        $state['eventLog'] = yukmain_serikat_append_log($state['eventLog'] ?? [], "{$disp} mendirikan Pos Kampung baru (+1 VP).");
    } elseif ($kind === 'benteng') {
        if ((int) $player['bentengCount'] >= YUKMAIN_SERIKAT_MAX_PIECES['benteng']) {
            throw new RuntimeException('Batas maksimal 4 Benteng Kota sudah terpakai.');
        }
        $existing = $ownersByVertex[(string) $targetId] ?? null;
        if (!is_array($existing) || ($existing['ownerUid'] ?? '') !== $actorUid || ($existing['kind'] ?? '') !== 'kampung') {
            throw new RuntimeException('Pilih Pos Kampung milikmu untuk di-upgrade menjadi Benteng Kota.');
        }
        $cost = yukmain_serikat_costs('benteng');
        if (!yukmain_serikat_can_afford($player['resources'], $cost)) {
            throw new RuntimeException('Stok tidak cukup (butuh 2 Padi + 3 Emas).');
        }
        $player['resources'] = yukmain_serikat_sub_bundle($player['resources'], $cost);
        $state['ownersByVertex'][(string) $targetId] = ['ownerUid' => $actorUid, 'kind' => 'benteng'];
        $state['eventLog'] = yukmain_serikat_append_log($state['eventLog'] ?? [], "{$disp} meningkatkan Pos Kampung menjadi Benteng Kota (2x panen, +1 VP).");
    } else {
        throw new RuntimeException('Jenis bangunan tidak dikenal.');
    }
    unset($player);

    $state['actionSeq'] = ((int) ($state['actionSeq'] ?? 0)) + 1;
    yukmain_serikat_check_winner($state, $actorUid);
    return yukmain_serikat_serialize_state($state);
}

function yukmain_serikat_trade_bank(array $state, string $actorUid, string $giveResource, string $receiveResource): array
{
    if (($state['phase'] ?? '') !== 'MAIN_ACTIONS') {
        throw new RuntimeException('Perdagangan Pelabuhan hanya tersedia di fase Aksi Utama.');
    }
    if (($state['currentTurnUid'] ?? '') !== $actorUid) {
        throw new RuntimeException('Hanya pemain aktif yang dapat menukar ke Bank/Pelabuhan.');
    }
    if (!in_array($giveResource, YUKMAIN_SERIKAT_RESOURCES, true) || !in_array($receiveResource, YUKMAIN_SERIKAT_RESOURCES, true)) {
        throw new RuntimeException('Jenis komoditas tidak valid.');
    }
    if ($giveResource === $receiveResource) {
        throw new RuntimeException('Komoditas yang ditukar dan diterima harus berbeda.');
    }

    $topo = yukmain_serikat_topology((string) ($state['activeBoardSize'] ?? 'standar'));
    $ownersByVertex = is_array($state['ownersByVertex'] ?? null) ? $state['ownersByVertex'] : [];
    $rate = yukmain_serikat_harbor_rate($topo, $actorUid, $giveResource, $ownersByVertex);
    $have = (int) ($state['playersByUid'][$actorUid]['resources'][$giveResource] ?? 0);
    if ($have < $rate) {
        $gLabel = yukmain_serikat_resource_short_label($giveResource);
        $rLabel = yukmain_serikat_resource_short_label($receiveResource);
        throw new RuntimeException("Butuh {$rate} {$gLabel} untuk menukar 1 {$rLabel}.");
    }

    $state['playersByUid'][$actorUid]['resources'][$giveResource] -= $rate;
    $state['playersByUid'][$actorUid]['resources'][$receiveResource] =
        ((int) ($state['playersByUid'][$actorUid]['resources'][$receiveResource] ?? 0)) + 1;
    $state['actionSeq'] = ((int) ($state['actionSeq'] ?? 0)) + 1;
    $disp = (string) ($state['playersByUid'][$actorUid]['displayName'] ?? '');
    $gLabel = yukmain_serikat_resource_short_label($giveResource);
    $rLabel = yukmain_serikat_resource_short_label($receiveResource);
    $state['eventLog'] = yukmain_serikat_append_log(
        $state['eventLog'] ?? [],
        "{$disp} menukar {$rate} {$gLabel} -> 1 {$rLabel} di Pelabuhan."
    );
    return yukmain_serikat_serialize_state($state);
}

function yukmain_serikat_propose_trade(
    array $state,
    string $actorUid,
    ?string $targetUid,
    array $offerRaw,
    array $requestRaw,
    int $nowMs
): array {
    if (($state['phase'] ?? '') !== 'MAIN_ACTIONS') {
        throw new RuntimeException('Barter hanya dapat diajukan saat fase Aksi Utama.');
    }
    if (($state['currentTurnUid'] ?? '') !== $actorUid) {
        throw new RuntimeException('Hanya pemain aktif yang dapat mengajukan tawaran barter.');
    }
    $proposer = $state['playersByUid'][$actorUid] ?? null;
    if (!is_array($proposer)) {
        throw new RuntimeException('Pemain tidak ditemukan.');
    }
    if ($targetUid !== null) {
        if ($targetUid === $actorUid || !isset($state['playersByUid'][$targetUid])) {
            throw new RuntimeException('Target lawan barter tidak valid.');
        }
    }

    $offer = yukmain_serikat_clone_bundle($offerRaw);
    $request = yukmain_serikat_clone_bundle($requestRaw);
    if (yukmain_serikat_total_resources($offer) <= 0 || yukmain_serikat_total_resources($request) <= 0) {
        throw new RuntimeException('Tawaran dan permintaan barter masing-masing harus minimal 1 komoditas.');
    }
    if (!yukmain_serikat_can_afford($proposer['resources'], $offer)) {
        throw new RuntimeException('Stok sumber dayamu tidak mencukupi untuk tawaran tersebut.');
    }
    foreach (YUKMAIN_SERIKAT_RESOURCES as $r) {
        if ($offer[$r] > 0 && $request[$r] > 0) {
            throw new RuntimeException('Tidak perlu menawarkan dan meminta komoditas yang sama.');
        }
    }

    $turn = (int) ($state['turnNumber'] ?? 1);
    $state['pendingTrade'] = [
        'tradeId'        => "tr_{$turn}_{$nowMs}_" . substr($actorUid, 0, 6),
        'proposerUid'    => $actorUid,
        'proposerName'   => (string) $proposer['displayName'],
        'targetUid'      => $targetUid,
        'offer'          => $offer,
        'request'        => $request,
        'declinedByUids' => [],
        'createdAtMs'    => $nowMs,
    ];
    $state['actionSeq'] = ((int) ($state['actionSeq'] ?? 0)) + 1;
    $suffix = ($targetUid !== null) ? (' untuk ' . ($state['playersByUid'][$targetUid]['displayName'] ?? '')) : '';
    $state['eventLog'] = yukmain_serikat_append_log(
        $state['eventLog'] ?? [],
        "{$proposer['displayName']} membuka tawaran barter meja{$suffix}."
    );
    return yukmain_serikat_serialize_state($state);
}

function yukmain_serikat_respond_trade(array $state, string $actorUid, string $decision): array
{
    $trade = $state['pendingTrade'] ?? null;
    if (!is_array($trade)) {
        throw new RuntimeException('Tidak ada tawaran barter yang aktif.');
    }

    $proposerUid = (string) $trade['proposerUid'];
    $proposerName = (string) $trade['proposerName'];
    $targetUid = $trade['targetUid'] ?? null;

    if ($decision === 'cancel') {
        if ($actorUid !== $proposerUid) {
            throw new RuntimeException('Hanya pengaju barter yang bisa membatalkan tawaran.');
        }
        $state['pendingTrade'] = null;
        $state['actionSeq'] = ((int) ($state['actionSeq'] ?? 0)) + 1;
        $state['eventLog'] = yukmain_serikat_append_log($state['eventLog'] ?? [], "{$proposerName} membatalkan tawaran barter.");
        return yukmain_serikat_serialize_state($state);
    }

    if ($actorUid === $proposerUid) {
        throw new RuntimeException('Pengaju barter tidak bisa menerima atau menolak tawarannya sendiri.');
    }
    if ($targetUid !== null && $targetUid !== $actorUid) {
        throw new RuntimeException('Tawaran barter ini ditujukan khusus untuk pemain lain.');
    }

    $responder = &$state['playersByUid'][$actorUid];
    $proposer = &$state['playersByUid'][$proposerUid];
    if (!is_array($responder) || !is_array($proposer)) {
        throw new RuntimeException('Peserta barter tidak ditemukan.');
    }

    if ($decision === 'reject') {
        $declined = is_array($trade['declinedByUids'] ?? null) ? $trade['declinedByUids'] : [];
        if (!in_array($actorUid, $declined, true)) {
            $declined[] = $actorUid;
        }
        $trade['declinedByUids'] = $declined;
        $eligible = array_values(array_filter(
            $state['turnOrder'],
            static fn(string $u): bool => $u !== $proposerUid && ($targetUid === null || $targetUid === $u)
        ));
        $allDeclined = empty(array_diff($eligible, $declined));
        $state['pendingTrade'] = ($allDeclined || $targetUid === $actorUid) ? null : $trade;
        $state['actionSeq'] = ((int) ($state['actionSeq'] ?? 0)) + 1;
        $state['eventLog'] = yukmain_serikat_append_log($state['eventLog'] ?? [], "{$responder['displayName']} menolak tawaran barter.");
        unset($responder, $proposer);
        return yukmain_serikat_serialize_state($state);
    }

    if ($decision !== 'accept') {
        throw new RuntimeException('Keputusan barter tidak valid.');
    }
    if (!yukmain_serikat_can_afford($proposer['resources'], $trade['offer'])) {
        $state['pendingTrade'] = null;
        throw new RuntimeException('Stok pengaju sudah tidak mencukupi untuk tawaran ini.');
    }
    if (!yukmain_serikat_can_afford($responder['resources'], $trade['request'])) {
        throw new RuntimeException('Stok komoditasmu belum cukup untuk menerima barter ini.');
    }

    $proposer['resources'] = yukmain_serikat_add_bundle(
        yukmain_serikat_sub_bundle($proposer['resources'], $trade['offer']),
        $trade['request']
    );
    $responder['resources'] = yukmain_serikat_add_bundle(
        yukmain_serikat_sub_bundle($responder['resources'], $trade['request']),
        $trade['offer']
    );
    $respName = (string) $responder['displayName'];
    unset($responder, $proposer);

    $state['pendingTrade'] = null;
    $state['actionSeq'] = ((int) ($state['actionSeq'] ?? 0)) + 1;
    $state['eventLog'] = yukmain_serikat_append_log($state['eventLog'] ?? [], "{$respName} menyepakati barter dengan {$proposerName}!");
    return yukmain_serikat_serialize_state($state);
}

function yukmain_serikat_buy_card(array $state, array $devDeck, array $handsByUid, string $actorUid): array
{
    if (($state['phase'] ?? '') !== 'MAIN_ACTIONS') {
        throw new RuntimeException('Kartu Niaga hanya dapat dibeli di fase Aksi Utama.');
    }
    if (($state['currentTurnUid'] ?? '') !== $actorUid) {
        throw new RuntimeException('Bukan giliranmu membeli Kartu Niaga.');
    }
    if (empty($devDeck)) {
        throw new RuntimeException('Tumpukan Kartu Niaga di Bank sudah habis.');
    }

    $player = &$state['playersByUid'][$actorUid];
    if (!is_array($player)) {
        throw new RuntimeException('Pemain tidak ditemukan.');
    }
    $cost = yukmain_serikat_costs('kartu_niaga');
    if (!yukmain_serikat_can_afford($player['resources'], $cost)) {
        throw new RuntimeException('Stok tidak cukup (butuh 1 Rempah + 1 Padi + 1 Emas).');
    }

    $player['resources'] = yukmain_serikat_sub_bundle($player['resources'], $cost);
    $cardType = (string) array_shift($devDeck);
    $turn = (int) ($state['turnNumber'] ?? 1);
    $seq = (int) ($state['actionSeq'] ?? 1);
    $card = [
        'id'         => "sd_{$turn}_{$seq}_" . count($devDeck),
        'type'       => $cardType,
        'boughtTurn' => $turn,
    ];
    $hand = is_array($handsByUid[$actorUid] ?? null) ? $handsByUid[$actorUid] : [];
    $hand[] = $card;
    $handsByUid[$actorUid] = $hand;

    $player['devCardCount'] = count($hand);
    if ($cardType === 'piagam_kejayaan') {
        $player['secretVpCount'] = ((int) $player['secretVpCount']) + 1;
    }
    $disp = (string) $player['displayName'];
    unset($player);

    $state['devDeckRemaining'] = count($devDeck);
    $state['actionSeq'] = $seq + 1;
    $state['eventLog'] = yukmain_serikat_append_log($state['eventLog'] ?? [], "{$disp} membeli 1 Kartu Niaga rahasia.");
    yukmain_serikat_check_winner($state, $actorUid);

    return [
        'state'      => yukmain_serikat_serialize_state($state),
        'devDeck'    => $devDeck,
        'handsByUid' => $handsByUid,
    ];
}

function yukmain_serikat_play_card(
    array $state,
    array $handsByUid,
    string $actorUid,
    string $cardId,
    ?string $resource = null,
    ?string $secondResource = null
): array {
    if (($state['currentTurnUid'] ?? '') !== $actorUid) {
        throw new RuntimeException('Hanya pemain aktif yang bisa memainkan Kartu Niaga.');
    }
    $phase = (string) ($state['phase'] ?? '');
    if ($phase !== 'ROLL' && $phase !== 'MAIN_ACTIONS') {
        throw new RuntimeException('Kartu Niaga tidak dapat dimainkan di fase ini.');
    }
    if (!empty($state['devCardPlayedThisTurn'])) {
        throw new RuntimeException('Maksimal 1 Kartu Niaga per giliran.');
    }

    $hand = is_array($handsByUid[$actorUid] ?? null) ? $handsByUid[$actorUid] : [];
    $cardIdx = null;
    foreach ($hand as $idx => $c) {
        if (($c['id'] ?? '') === $cardId) {
            $cardIdx = $idx;
            break;
        }
    }
    if ($cardIdx === null) {
        throw new RuntimeException('Kartu Niaga tidak ditemukan di tanganmu.');
    }
    $card = $hand[$cardIdx];
    $cardType = (string) ($card['type'] ?? '');
    if ($cardType === 'piagam_kejayaan') {
        throw new RuntimeException('Piagam Kejayaan bersifat pasif dan langsung dihitung saat mencapai target VP.');
    }
    if ((int) ($card['boughtTurn'] ?? 0) === (int) ($state['turnNumber'] ?? 1)) {
        throw new RuntimeException('Kartu Niaga yang baru dibeli baru bisa dipakai pada giliran berikutnya.');
    }
    if ($phase === 'ROLL' && $cardType !== 'kawal_armada') {
        throw new RuntimeException('Sebelum melempar dadu, hanya Kartu Kawal Armada yang dapat dimainkan.');
    }

    array_splice($hand, $cardIdx, 1);
    $handsByUid[$actorUid] = $hand;
    $state['playersByUid'][$actorUid]['devCardCount'] = count($hand);
    $state['devCardPlayedThisTurn'] = true;
    $state['actionSeq'] = ((int) ($state['actionSeq'] ?? 0)) + 1;
    $disp = (string) ($state['playersByUid'][$actorUid]['displayName'] ?? '');

    if ($cardType === 'kawal_armada') {
        $state['playersByUid'][$actorUid]['knightsPlayed'] =
            ((int) ($state['playersByUid'][$actorUid]['knightsPlayed'] ?? 0)) + 1;
        $prevPhase = ($phase === 'ROLL') ? 'ROLL' : 'MAIN_ACTIONS';
        $state['eventLog'] = yukmain_serikat_append_log(
            $state['eventLog'] ?? [],
            "{$disp} mengerahkan Kawal Armada! Pilih pulau baru untuk Bajak Laut."
        );
        $won = yukmain_serikat_check_winner($state, $actorUid);
        if (!$won) {
            $state['pirateReturnPhase'] = $prevPhase;
            $state['phase'] = 'MOVE_PIRATE';
        }
        return [
            'state'      => yukmain_serikat_serialize_state($state),
            'handsByUid' => $handsByUid,
        ];
    }

    if ($cardType === 'bangun_jalan') {
        $rem = max(0, YUKMAIN_SERIKAT_MAX_PIECES['jalur'] - (int) ($state['playersByUid'][$actorUid]['jalurCount'] ?? 0));
        $state['freeRoadsRemaining'] = ((int) ($state['freeRoadsRemaining'] ?? 0)) + min(2, $rem);
        $state['eventLog'] = yukmain_serikat_append_log(
            $state['eventLog'] ?? [],
            "{$disp} memainkan Ekspedisi Phinisi (hingga {$state['freeRoadsRemaining']} Jalur Perahu gratis)!"
        );
        return [
            'state'      => yukmain_serikat_serialize_state($state),
            'handsByUid' => $handsByUid,
        ];
    }

    if ($cardType === 'panen_melimpah') {
        if ($resource === null || !in_array($resource, YUKMAIN_SERIKAT_RESOURCES, true)) {
            throw new RuntimeException('Pilih komoditas pertama untuk Panen Melimpah.');
        }
        $r2 = ($secondResource !== null && in_array($secondResource, YUKMAIN_SERIKAT_RESOURCES, true))
            ? $secondResource
            : $resource;
        $state['playersByUid'][$actorUid]['resources'][$resource]++;
        $state['playersByUid'][$actorUid]['resources'][$r2]++;
        $l1 = yukmain_serikat_resource_short_label($resource);
        $l2 = yukmain_serikat_resource_short_label($r2);
        $state['eventLog'] = yukmain_serikat_append_log(
            $state['eventLog'] ?? [],
            "{$disp} memainkan Panen Melimpah (+1 {$l1}, +1 {$l2})."
        );
        return [
            'state'      => yukmain_serikat_serialize_state($state),
            'handsByUid' => $handsByUid,
        ];
    }

    // monopoli
    if ($resource === null || !in_array($resource, YUKMAIN_SERIKAT_RESOURCES, true)) {
        throw new RuntimeException('Pilih jenis komoditas untuk Monopoli Rempah.');
    }
    $collected = 0;
    foreach ($state['turnOrder'] as $uid) {
        if ($uid === $actorUid) {
            continue;
        }
        $amt = (int) ($state['playersByUid'][$uid]['resources'][$resource] ?? 0);
        if ($amt > 0) {
            $state['playersByUid'][$uid]['resources'][$resource] = 0;
            $collected += $amt;
        }
    }
    $state['playersByUid'][$actorUid]['resources'][$resource] += $collected;
    $label = yukmain_serikat_resource_short_label($resource);
    $state['eventLog'] = yukmain_serikat_append_log(
        $state['eventLog'] ?? [],
        "{$disp} memonopoli {$label} dan menarik {$collected} kartu dari lawan!"
    );
    return [
        'state'      => yukmain_serikat_serialize_state($state),
        'handsByUid' => $handsByUid,
    ];
}

function yukmain_serikat_end_turn(array $state, string $actorUid): array
{
    if (($state['phase'] ?? '') !== 'MAIN_ACTIONS') {
        throw new RuntimeException('Giliran hanya bisa diakhiri pada fase Aksi Utama.');
    }
    if (($state['currentTurnUid'] ?? '') !== $actorUid) {
        throw new RuntimeException('Bukan giliranmu saat ini.');
    }

    $order = $state['turnOrder'];
    $nextIdx = (((int) ($state['currentTurnIndex'] ?? 0)) + 1) % count($order);
    $nextUid = (string) $order[$nextIdx];
    $nextName = (string) ($state['playersByUid'][$nextUid]['displayName'] ?? '');
    $nextTurn = ((int) ($state['turnNumber'] ?? 1)) + 1;

    $state['pendingTrade'] = null;
    $state['freeRoadsRemaining'] = 0;
    $state['devCardPlayedThisTurn'] = false;
    $state['currentTurnIndex'] = $nextIdx;
    $state['currentTurnUid'] = $nextUid;
    $state['currentTurnName'] = $nextName;
    $state['turnNumber'] = $nextTurn;
    $state['phase'] = 'ROLL';
    $state['actionSeq'] = ((int) ($state['actionSeq'] ?? 0)) + 1;
    $state['eventLog'] = yukmain_serikat_append_log(
        $state['eventLog'] ?? [],
        "Giliran {$nextName} (Putaran #{$nextTurn}) melempar dadu."
    );
    return yukmain_serikat_serialize_state($state);
}

function yukmain_serikat_reconcile_departure(array &$room, array $remainingPlayers): void
{
    if (($room['gameType'] ?? '') !== 'serikat_dagang' || empty($room['serikatDagangState'])) {
        return;
    }
    $state = $room['serikatDagangState'];
    if (($state['phase'] ?? '') === 'GAME_OVER') {
        return;
    }
    $activeUids = array_map(static fn(array $p): string => (string) $p['uid'], $remainingPlayers);
    $missing = array_values(array_diff($state['turnOrder'] ?? [], $activeUids));
    if (empty($missing)) {
        return;
    }

    foreach ($missing as $departedUid) {
        $departedName = (string) ($state['playersByUid'][$departedUid]['displayName'] ?? 'Pemain');
        $state['turnOrder'] = array_values(array_filter($state['turnOrder'] ?? [], static fn(string $u): bool => $u !== $departedUid));
        $state['setupOrder'] = array_values(array_filter($state['setupOrder'] ?? [], static fn(string $u): bool => $u !== $departedUid));
        $state['pendingDiscardUids'] = array_values(array_filter($state['pendingDiscardUids'] ?? [], static fn(string $u): bool => $u !== $departedUid));

        if (!empty($state['pendingTrade']) && (($state['pendingTrade']['proposerUid'] ?? '') === $departedUid || ($state['pendingTrade']['targetUid'] ?? '') === $departedUid)) {
            $state['pendingTrade'] = null;
        }

        if (count($state['turnOrder']) < 2) {
            $survUid = $state['turnOrder'][0] ?? '';
            $survName = $survUid !== '' ? (string) ($state['playersByUid'][$survUid]['displayName'] ?? '') : '';
            $state['phase'] = 'GAME_OVER';
            $state['winnerUids'] = $survUid !== '' ? [$survUid] : [];
            $state['winnerNames'] = $survName !== '' ? [$survName] : [];
            $state['actionSeq'] = ((int) ($state['actionSeq'] ?? 0)) + 1;
            $state['eventLog'] = yukmain_serikat_append_log($state['eventLog'] ?? [], "{$departedName} meninggalkan meja. {$survName} menang!");
            break;
        }

        if (($state['phase'] ?? '') === 'DISCARD_WAIT' && empty($state['pendingDiscardUids'])) {
            $state['phase'] = 'MOVE_PIRATE';
            $state['pirateReturnPhase'] = 'MAIN_ACTIONS';
        }

        if (($state['currentTurnUid'] ?? '') === $departedUid) {
            $nextIdx = ((int) ($state['currentTurnIndex'] ?? 0)) % count($state['turnOrder']);
            $nextUid = (string) $state['turnOrder'][$nextIdx];
            $state['currentTurnIndex'] = $nextIdx;
            $state['currentTurnUid'] = $nextUid;
            $state['currentTurnName'] = (string) ($state['playersByUid'][$nextUid]['displayName'] ?? '');
            if (in_array($state['phase'] ?? '', ['MOVE_PIRATE', 'MAIN_ACTIONS', 'ROLL'], true)) {
                $state['phase'] = 'ROLL';
                $state['freeRoadsRemaining'] = 0;
                $state['devCardPlayedThisTurn'] = false;
            } elseif (in_array($state['phase'] ?? '', ['SETUP_PLACE_SETTLEMENT', 'SETUP_PLACE_ROAD'], true)) {
                if ((int) ($state['setupStepIndex'] ?? 0) >= count($state['setupOrder'])) {
                    $state['phase'] = 'ROLL';
                    $state['currentTurnIndex'] = 0;
                    $state['currentTurnUid'] = (string) $state['turnOrder'][0];
                    $state['currentTurnName'] = (string) ($state['playersByUid'][$state['currentTurnUid']]['displayName'] ?? '');
                } else {
                    $su = (string) $state['setupOrder'][$state['setupStepIndex']];
                    $state['phase'] = 'SETUP_PLACE_SETTLEMENT';
                    $state['currentTurnUid'] = $su;
                    $state['currentTurnName'] = (string) ($state['playersByUid'][$su]['displayName'] ?? '');
                }
            }
        } else {
            $foundIdx = array_search($state['currentTurnUid'] ?? '', $state['turnOrder'], true);
            if ($foundIdx !== false) {
                $state['currentTurnIndex'] = $foundIdx;
            }
        }

        $state['actionSeq'] = ((int) ($state['actionSeq'] ?? 0)) + 1;
        $state['eventLog'] = yukmain_serikat_append_log($state['eventLog'] ?? [], "{$departedName} meninggalkan permainan Serikat Dagang.");
    }

    $room['serikatDagangState'] = yukmain_serikat_serialize_state($state);
}

function yukmain_serikat_build_score_deltas(array $state): array
{
    $deltas = [];
    $winners = $state['winnerUids'] ?? [];
    foreach ($state['turnOrder'] ?? [] as $uid) {
        $deltas[(string) $uid] = in_array($uid, $winners, true) ? 5 : 1;
    }
    return $deltas;
}
