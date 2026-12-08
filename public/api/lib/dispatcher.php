<?php
declare(strict_types=1);

require_once __DIR__ . '/rooms.php';
require_once __DIR__ . '/engine_games_social.php';
require_once __DIR__ . '/engine_malam_siluman.php';
require_once __DIR__ . '/engine_ular_tangga.php';
require_once __DIR__ . '/engine_cuma_bercanda.php';
require_once __DIR__ . '/engine_meja_pembohong.php';
require_once __DIR__ . '/engine_bos_kaki_lima.php';
require_once __DIR__ . '/engine_serikat_dagang.php';

function yukmain_owns_seat(string $deviceUid, string $targetUid, array $playersByUid): bool
{
    if ($deviceUid === $targetUid) {
        return true;
    }
    $p = $playersByUid[$targetUid] ?? null;
    return is_array($p) && !empty($p['isNumpang']) && (($p['controllerUid'] ?? '') === $deviceUid);
}

function yukmain_resolve_actor(string $senderDeviceUid, array $payload, array $playersByUid): array
{
    $keys = ['actAsUid', 'actorUid', 'uid', 'voterUid', 'initiatorUid', 'spyUid', 'psychicUid', 'guesserUid'];
    $requestedUid = $senderDeviceUid;
    foreach ($keys as $k) {
        if (isset($payload[$k]) && is_string($payload[$k]) && trim($payload[$k]) !== '') {
            $requestedUid = trim($payload[$k]);
            break;
        }
    }

    if (!yukmain_owns_seat($senderDeviceUid, $requestedUid, $playersByUid)) {
        throw new RuntimeException('Tidak memiliki izin untuk kursi pemain tersebut.', 403);
    }
    $actor = $playersByUid[$requestedUid] ?? null;
    if (!is_array($actor)) {
        throw new RuntimeException('Pemain tidak ditemukan di ruang.', 404);
    }
    return $actor;
}

function yukmain_require_host(string $senderDeviceUid, array $room): void
{
    if (($room['hostUid'] ?? '') !== $senderDeviceUid) {
        throw new RuntimeException('Hanya Host yang dapat melakukan aksi ini.', 403);
    }
}

function yukmain_load_server_state(PDO $tx, string $roomId, string $roundId): ?array
{
    if ($roundId === '') {
        return null;
    }
    $stmt = $tx->prepare(
        'SELECT state_json FROM round_server_states WHERE room_id = ? AND round_id = ? LIMIT 1'
    );
    $stmt->execute([$roomId, $roundId]);
    $row = $stmt->fetch();
    if (!$row) {
        return null;
    }
    $decoded = json_decode((string) $row['state_json'], true);
    return is_array($decoded) ? $decoded : null;
}

function yukmain_save_server_state(PDO $tx, string $roomId, string $roundId, array $state, int $nowMs): void
{
    $stmt = $tx->prepare(
        'INSERT INTO round_server_states (room_id, round_id, state_json, created_at_ms)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE state_json = VALUES(state_json)'
    );
    $stmt->execute([
        $roomId,
        $roundId,
        json_encode($state, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR),
        $nowMs,
    ]);
}

function yukmain_save_round_secrets(PDO $tx, string $roomId, string $roundId, array $secretsByUid, int $nowMs): void
{
    $stmt = $tx->prepare(
        'INSERT INTO round_player_secrets (room_id, round_id, uid, secret_json, created_at_ms)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE secret_json = VALUES(secret_json)'
    );
    foreach ($secretsByUid as $uid => $sec) {
        $sec['createdAt'] = $nowMs;
        $stmt->execute([
            $roomId,
            $roundId,
            (string) $uid,
            json_encode($sec, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR),
            $nowMs,
        ]);
    }
}

function yukmain_load_round_secret(PDO $tx, string $roomId, string $roundId, string $uid): ?array
{
    $stmt = $tx->prepare(
        'SELECT secret_json FROM round_player_secrets WHERE room_id = ? AND round_id = ? AND uid = ? LIMIT 1'
    );
    $stmt->execute([$roomId, $roundId, $uid]);
    $row = $stmt->fetch();
    if (!$row) {
        return null;
    }
    $decoded = json_decode((string) $row['secret_json'], true);
    return is_array($decoded) ? $decoded : null;
}

function yukmain_save_round_secret_single(PDO $tx, string $roomId, string $roundId, string $uid, array $secret, int $nowMs): void
{
    $stmt = $tx->prepare(
        'INSERT INTO round_player_secrets (room_id, round_id, uid, secret_json, created_at_ms)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE secret_json = VALUES(secret_json)'
    );
    $stmt->execute([
        $roomId,
        $roundId,
        $uid,
        json_encode($secret, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR),
        $nowMs,
    ]);
}

function yukmain_save_submission(PDO $tx, string $roomId, string $kind, string $scopeKey, string $uid, $val, int $nowMs): void
{
    $stmt = $tx->prepare(
        'INSERT INTO round_submissions (room_id, kind, scope_key, uid, value_json, updated_at_ms)
         VALUES (?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE value_json = VALUES(value_json), updated_at_ms = VALUES(updated_at_ms)'
    );
    $stmt->execute([
        $roomId,
        $kind,
        $scopeKey,
        $uid,
        json_encode($val, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR),
        $nowMs,
    ]);
}

function yukmain_load_submissions(PDO $tx, string $roomId, string $kind, string $scopeKey): array
{
    $stmt = $tx->prepare(
        'SELECT uid, value_json FROM round_submissions WHERE room_id = ? AND kind = ? AND scope_key = ?'
    );
    $stmt->execute([$roomId, $kind, $scopeKey]);
    $out = [];
    foreach ($stmt->fetchAll() as $row) {
        $out[(string) $row['uid']] = json_decode((string) $row['value_json'], true);
    }
    return $out;
}

function yukmain_apply_score_deltas(PDO $tx, string $roomId, array &$playersByUid, array $deltas, int $nowMs): void
{
    $stmt = $tx->prepare(
        'UPDATE room_players SET score = score + ?, updated_at_ms = ? WHERE room_id = ? AND uid = ?'
    );
    foreach ($deltas as $uid => $delta) {
        $intDelta = (int) $delta;
        if ($intDelta <= 0 || !isset($playersByUid[$uid])) {
            continue;
        }
        $stmt->execute([$intDelta, $nowMs, $roomId, $uid]);
        $playersByUid[$uid]['score'] += $intDelta;
        $playersByUid[$uid]['updatedAt'] = $nowMs;
    }
}

function yukmain_record_completed_game_history(PDO $tx, string $roomId, string $roomCode, array $match, int $nowMs): void
{
    $matchId = 'mh_' . $nowMs . '_' . yukmain_random_hex(4);
    $winnerUids = $match['winnerUids'] ?? [];
    $scoresByUid = $match['scoresByUid'] ?? [];

    $ins = $tx->prepare(
        'INSERT INTO match_history (id, room_id, room_code, game_type, rounds_played, winner_uids_json, scores_json, finished_at_ms)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $ins->execute([
        $matchId,
        $roomId,
        $roomCode,
        (string) $match['gameType'],
        (int) $match['roundsPlayed'],
        json_encode($winnerUids, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR),
        json_encode($scoresByUid, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR),
        $nowMs,
    ]);

    $winnerSet = array_flip($winnerUids);
    $updUser = $tx->prepare(
        'UPDATE users SET games_played = games_played + 1, wins = wins + ?, updated_at_ms = ? WHERE uid = ?'
    );
    foreach (array_keys($scoresByUid) as $uid) {
        $isWin = isset($winnerSet[$uid]) ? 1 : 0;
        $updUser->execute([$isWin, $nowMs, (string) $uid]);
    }
}

function yukmain_dispatch_room_action(
    PDO $pdo,
    string $roomId,
    array $user,
    string $action,
    array $payload
): array {
    return yukmain_with_tx($pdo, static function (PDO $tx) use ($roomId, $user, $action, $payload): array {
        $now = yukmain_now_ms();
        $senderUid = $user['uid'];

        $stmt = $tx->prepare('SELECT * FROM rooms WHERE id = ? FOR UPDATE');
        $stmt->execute([$roomId]);
        $row = $stmt->fetch();
        if (!$row) {
            throw new RuntimeException('Ruang tidak ditemukan.', 404);
        }

        $room = json_decode((string) $row['room_json'], true);
        if (!is_array($room)) {
            throw new RuntimeException('Data ruang rusak.');
        }

        $players = yukmain_load_room_players($tx, $roomId);
        $playersByUid = [];
        foreach ($players as $p) {
            $playersByUid[$p['uid']] = $p;
        }

        if (!isset($playersByUid[$senderUid])) {
            throw new RuntimeException('Kamu tidak terdaftar di ruang ini.', 403);
        }

        // Keep sender presence fresh
        yukmain_upsert_presence($tx, $roomId, $senderUid, $user['displayName'], false, true, $now);

        $sysMessages = [];
        $pushSys = static function (string $msg) use (&$sysMessages): void {
            $sysMessages[] = mb_substr($msg, 0, 280, 'UTF-8');
        };

        $currentRoundId = (string) ($room['currentRoundId'] ?? '');
        $serverState = yukmain_load_server_state($tx, $roomId, $currentRoundId);
        $result = [];

        switch ($action) {
            // ===================== LOBBY / SEATS / PRESENCE =====================
            case 'addNumpangPlayer': {
                if (($room['status'] ?? 'lobby') !== 'lobby') {
                    throw new RuntimeException('Pemain Numpang hanya bisa ditambahkan saat berada di Lobi.');
                }
                if (count($players) >= 12) {
                    throw new RuntimeException('Ruang sudah penuh (maksimal 12 pemain termasuk Numpang).');
                }
                $ownedCount = 0;
                foreach ($players as $p) {
                    if ($p['isNumpang'] && $p['controllerUid'] === $senderUid) {
                        $ownedCount++;
                    }
                }
                if ($ownedCount >= 2) {
                    throw new RuntimeException('Maksimal 2 kursi Numpang per perangkat.');
                }
                $cleanName = mb_substr(trim((string) ($payload['guestName'] ?? $payload['displayName'] ?? '')), 0, 40, 'UTF-8');
                if (mb_strlen($cleanName, 'UTF-8') < 2) {
                    throw new RuntimeException('Nama pemain Numpang minimal 2 karakter.');
                }
                $numpangUid = 'numpang_' . substr($senderUid, 0, 12) . '_' . base_convert((string) $now, 10, 36) . '_' . yukmain_random_hex(2);
                $rawColor = is_string($payload['avatarColor'] ?? null) ? trim($payload['avatarColor']) : '';
                $color = $rawColor !== '' ? mb_substr($rawColor, 0, 24, 'UTF-8') : yukmain_avatar_color($numpangUid);

                $tx->prepare(
                    'INSERT INTO room_players
                     (room_id, uid, display_name, avatar_color, is_host, score, is_ready, controller_uid, is_numpang, is_brb, joined_at_ms, updated_at_ms)
                     VALUES (?, ?, ?, ?, 0, 0, 1, ?, 1, 0, ?, ?)'
                )->execute([$roomId, $numpangUid, $cleanName, $color, $senderUid, $now, $now]);

                $room['updatedAt'] = $now;
                $pushSys("{$cleanName} ikut main (Numpang di HP {$playersByUid[$senderUid]['displayName']}).");
                $result = ['numpangUid' => $numpangUid];
                break;
            }

            case 'removeNumpangPlayer': {
                $targetUid = (string) ($payload['numpangUid'] ?? $payload['seatUid'] ?? '');
                $target = $playersByUid[$targetUid] ?? null;
                if (!$target || !$target['isNumpang']) {
                    $result = [];
                    break;
                }
                if ($target['controllerUid'] !== $senderUid && $room['hostUid'] !== $senderUid) {
                    throw new RuntimeException('Tidak memiliki izin menghapus kursi Numpang ini.', 403);
                }
                $tx->prepare('DELETE FROM room_players WHERE room_id = ? AND uid = ?')->execute([$roomId, $targetUid]);
                $remaining = yukmain_load_room_players($tx, $roomId);
                if (($room['status'] ?? 'lobby') === 'playing' && !empty($room['bosKakiLimaState'])) {
                    yukmain_bos_reconcile_departure($room, $remaining);
                    $remainingByUid = [];
                    foreach ($remaining as $rp) {
                        $remainingByUid[$rp['uid']] = $rp;
                    }
                    yukmain_finalize_bos_if_game_over($tx, $roomId, $room, $remainingByUid, $room['bosKakiLimaState'], $now, $pushSys);
                }
                if (($room['status'] ?? 'lobby') === 'playing' && !empty($room['serikatDagangState'])) {
                    yukmain_serikat_reconcile_departure($room, $remaining);
                    $remainingByUid = [];
                    foreach ($remaining as $rp) {
                        $remainingByUid[$rp['uid']] = $rp;
                    }
                    yukmain_finalize_serikat_if_game_over($tx, $roomId, $room, $remainingByUid, $room['serikatDagangState'], $now, $pushSys);
                }
                $room['updatedAt'] = $now;
                $pushSys("{$target['displayName']} (Numpang) keluar dari ruang.");
                break;
            }

            case 'togglePlayerBrb': {
                $targetUid = (string) ($payload['uid'] ?? $payload['targetUid'] ?? $senderUid);
                if (!yukmain_owns_seat($senderUid, $targetUid, $playersByUid)) {
                    throw new RuntimeException('Tidak memiliki izin mengubah status BRB kursi ini.', 403);
                }
                $target = $playersByUid[$targetUid] ?? null;
                if (!$target) {
                    throw new RuntimeException('Pemain tidak ditemukan.');
                }
                $nextBrb = !empty($payload['isBrb']);
                $tx->prepare('UPDATE room_players SET is_brb = ?, updated_at_ms = ? WHERE room_id = ? AND uid = ?')
                    ->execute([$nextBrb ? 1 : 0, $now, $roomId, $targetUid]);
                $updatedPlayers = yukmain_load_room_players($tx, $roomId);
                $nextUt = yukmain_ut_ensure_turn_valid($room, $updatedPlayers);
                if ($nextUt !== null) {
                    $room['ularTanggaState'] = $nextUt;
                }
                $mpFailoverMsg = yukmain_mp_ensure_turn_valid($room, $updatedPlayers, $now);
                if ($mpFailoverMsg !== null) {
                    $pushSys($mpFailoverMsg);
                }
                $room['updatedAt'] = $now;
                $pushSys(
                    $nextBrb
                        ? "{$target['displayName']} lagi BRB sebentar (dilewati di ronde baru)."
                        : "{$target['displayName']} sudah balik dan siap ikut ronde berikutnya!"
                );
                yukmain_reconcile_active_vote_after_roster_change($tx, $roomId, $room, $updatedPlayers, $now, $pushSys);
                break;
            }

            case 'togglePlayerReady': {
                $targetUid = (string) ($payload['uid'] ?? $senderUid);
                if (!yukmain_owns_seat($senderUid, $targetUid, $playersByUid)) {
                    throw new RuntimeException('Tidak memiliki izin mengubah status siap.', 403);
                }
                $target = $playersByUid[$targetUid] ?? null;
                if (!$target) {
                    throw new RuntimeException('Pemain tidak ditemukan.');
                }
                $tx->prepare('UPDATE room_players SET is_ready = ?, updated_at_ms = ? WHERE room_id = ? AND uid = ?')
                    ->execute([!empty($payload['isReady']) ? 1 : 0, $now, $roomId, $targetUid]);
                $room['updatedAt'] = $now;
                break;
            }

            case 'leaveRoom': {
                // Redirected gracefully if sent via action route
                $tx->prepare('DELETE FROM room_players WHERE room_id = ? AND (uid = ? OR (is_numpang = 1 AND controller_uid = ?))')
                    ->execute([$roomId, $senderUid, $senderUid]);
                $tx->prepare('DELETE FROM room_presence WHERE room_id = ? AND uid = ?')->execute([$roomId, $senderUid]);
                $remaining = yukmain_load_room_players($tx, $roomId);
                if (empty($remaining)) {
                    $tx->prepare('DELETE FROM rooms WHERE id = ?')->execute([$roomId]);
                    return ['ok' => true, 'result' => ['deleted' => true], 'systemMessage' => null];
                }
                if ($room['hostUid'] === $senderUid) {
                    $nextHost = $remaining[0];
                    foreach ($remaining as $c) {
                        if (!$c['isNumpang']) {
                            $nextHost = $c;
                            break;
                        }
                    }
                    $room['hostUid'] = $nextHost['uid'];
                    $tx->prepare('UPDATE room_players SET is_host = 0 WHERE room_id = ?')->execute([$roomId]);
                    $tx->prepare('UPDATE room_players SET is_host = 1, is_ready = 1, updated_at_ms = ? WHERE room_id = ? AND uid = ?')
                        ->execute([$now, $roomId, $nextHost['uid']]);
                }
                $nextUt = yukmain_ut_ensure_turn_valid($room, $remaining);
                if ($nextUt !== null) {
                    $room['ularTanggaState'] = $nextUt;
                }
                if (($room['status'] ?? 'lobby') === 'playing' && !empty($room['bosKakiLimaState'])) {
                    yukmain_bos_reconcile_departure($room, $remaining);
                    $remainingByUid = [];
                    foreach ($remaining as $rp) {
                        $remainingByUid[$rp['uid']] = $rp;
                    }
                    yukmain_finalize_bos_if_game_over($tx, $roomId, $room, $remainingByUid, $room['bosKakiLimaState'], $now, $pushSys);
                }
                if (($room['status'] ?? 'lobby') === 'playing' && !empty($room['serikatDagangState'])) {
                    yukmain_serikat_reconcile_departure($room, $remaining);
                    $remainingByUid = [];
                    foreach ($remaining as $rp) {
                        $remainingByUid[$rp['uid']] = $rp;
                    }
                    yukmain_finalize_serikat_if_game_over($tx, $roomId, $room, $remainingByUid, $room['serikatDagangState'], $now, $pushSys);
                }
                $room['updatedAt'] = $now;
                $pushSys("{$playersByUid[$senderUid]['displayName']} keluar dari ruang.");
                yukmain_reconcile_active_vote_after_roster_change($tx, $roomId, $room, $remaining, $now, $pushSys);
                break;
            }

            // ===================== SETTINGS =====================
            case 'updateSpyfallSettings': {
                yukmain_require_host($senderUid, $room);
                $duration = min(1200, max(120, (int) round((float) ($payload['roundDurationSec'] ?? 480))));
                $spyMode = in_array($payload['spyMode'] ?? '', ['single', 'double', 'random'], true) ? $payload['spyMode'] : 'single';
                $rawPacks = is_array($payload['enabledPacks'] ?? null) ? array_values(array_map('strval', $payload['enabledPacks'])) : ['nusantara', 'klasik'];
                $customLocs = [];
                if (is_array($payload['customLocations'] ?? null)) {
                    foreach ($payload['customLocations'] as $raw) {
                        $clean = yukmain_sanitize_custom_location($raw);
                        if ($clean !== null) $customLocs[] = $clean;
                        if (count($customLocs) >= 20) break;
                    }
                }
                $room['roundDurationSec'] = $duration;
                $room['spyMode'] = $spyMode;
                $room['enabledPacks'] = !empty($rawPacks) ? array_slice($rawPacks, 0, 10) : ['nusantara'];
                $room['customLocations'] = $customLocs;
                $room['updatedAt'] = $now;
                break;
            }

            case 'updateKataKataSettings': {
                yukmain_require_host($senderUid, $room);
                $duration = min(1200, max(120, (int) round((float) ($payload['roundDurationSec'] ?? 480))));
                $spyMode = in_array($payload['spyMode'] ?? '', ['single', 'double', 'random'], true) ? $payload['spyMode'] : 'single';
                $rawPacks = is_array($payload['enabledPacks'] ?? null) ? array_values(array_map('strval', $payload['enabledPacks'])) : ['kuliner', 'keseharian'];
                $customPairs = [];
                if (is_array($payload['customWordPairs'] ?? null)) {
                    foreach ($payload['customWordPairs'] as $raw) {
                        $clean = yukmain_sanitize_custom_word_pair($raw);
                        if ($clean !== null) $customPairs[] = $clean;
                        if (count($customPairs) >= 30) break;
                    }
                }
                $room['roundDurationSec'] = $duration;
                $room['spyMode'] = $spyMode;
                $room['enabledPacks'] = !empty($rawPacks) ? array_slice($rawPacks, 0, 10) : ['kuliner'];
                $room['customWordPairs'] = $customPairs;
                $room['updatedAt'] = $now;
                break;
            }

            case 'updateSatuFrekuensiSettings': {
                yukmain_require_host($senderUid, $room);
                $rawPacks = is_array($payload['enabledPacks'] ?? null) ? array_values(array_map('strval', $payload['enabledPacks'])) : ['tongkrongan', 'kuliner'];
                $customSpecs = [];
                if (is_array($payload['customSpectrums'] ?? null)) {
                    foreach ($payload['customSpectrums'] as $raw) {
                        $clean = yukmain_sanitize_custom_spectrum($raw);
                        if ($clean !== null) $customSpecs[] = $clean;
                        if (count($customSpecs) >= 25) break;
                    }
                }
                $room['enabledPacks'] = !empty($rawPacks) ? array_slice($rawPacks, 0, 10) : ['tongkrongan'];
                $room['customSpectrums'] = $customSpecs;
                $room['updatedAt'] = $now;
                break;
            }

            case 'updateFaktaHariIniSettings': {
                yukmain_require_host($senderUid, $room);
                $rawPacks = is_array($payload['enabledPacks'] ?? null) ? array_values(array_map('strval', $payload['enabledPacks'])) : ['hukum_sejarah', 'nusantara'];
                $customFacts = [];
                if (is_array($payload['customFacts'] ?? null)) {
                    foreach ($payload['customFacts'] as $raw) {
                        $clean = yukmain_sanitize_custom_fact($raw);
                        if ($clean !== null) $customFacts[] = $clean;
                        if (count($customFacts) >= 30) break;
                    }
                }
                $room['enabledPacks'] = !empty($rawPacks) ? array_slice($rawPacks, 0, 10) : ['hukum_sejarah'];
                $room['customFacts'] = $customFacts;
                $room['updatedAt'] = $now;
                break;
            }

            case 'updatePelukisSettings': {
                yukmain_require_host($senderUid, $room);
                $rawPacks = is_array($payload['enabledPacks'] ?? null) ? array_values(array_map('strval', $payload['enabledPacks'])) : ['kuliner', 'tongkrongan', 'hewan_alam'];
                $spyMode = in_array($payload['spyMode'] ?? '', ['single', 'double', 'random'], true) ? $payload['spyMode'] : 'single';
                $strokeRounds = ((int) ($payload['pelukisStrokeRounds'] ?? 2)) === 1 ? 1 : 2;
                $customPrompts = [];
                if (is_array($payload['customDrawingPrompts'] ?? null)) {
                    foreach ($payload['customDrawingPrompts'] as $raw) {
                        $clean = yukmain_sanitize_custom_drawing_prompt($raw);
                        if ($clean !== null) $customPrompts[] = $clean;
                        if (count($customPrompts) >= 30) break;
                    }
                }
                $room['enabledPacks'] = !empty($rawPacks) ? array_slice($rawPacks, 0, 10) : ['kuliner'];
                $room['spyMode'] = $spyMode;
                $room['pelukisStrokeRounds'] = $strokeRounds;
                $room['customDrawingPrompts'] = $customPrompts;
                $room['updatedAt'] = $now;
                break;
            }

            case 'updateMalamSilumanSettings': {
                yukmain_require_host($senderUid, $room);
                $room['malamSilumanSettings'] = yukmain_sanitize_malam_siluman_settings($payload['settings'] ?? $payload);
                $room['updatedAt'] = $now;
                break;
            }

            // ===================== GAME #1: SPYFALL =====================
            case 'startSpyfallRound': {
                yukmain_require_host($senderUid, $room);
                $active = yukmain_filter_active_players($players);
                if (count($active) < 3) {
                    throw new RuntimeException('Minimal 3 pemain aktif (tidak BRB) dibutuhkan untuk Yang Bener Yang Mana.');
                }
                $pool = yukmain_merge_location_pool($room['enabledPacks'] ?? [], $room['customLocations'] ?? []);
                $nextRound = ((int) ($room['roundNumber'] ?? 0)) + 1;
                $roundId = 'r' . $nextRound . '_' . base_convert((string) $now, 10, 36);
                $dealt = yukmain_deal_spyfall_round(
                    array_column($active, 'uid'),
                    $pool,
                    $serverState['locationName'] ?? null,
                    (string) ($room['spyMode'] ?? 'single'),
                    $roundId
                );

                yukmain_save_round_secrets($tx, $roomId, $roundId, $dealt['secretsByUid'], $now);
                $spyNames = array_map(static fn(string $u): string => $playersByUid[$u]['displayName'] ?? 'Mata-Mata', $dealt['spyUids']);
                yukmain_save_server_state($tx, $roomId, $roundId, [
                    'roundId'      => $roundId,
                    'roundNumber'  => $nextRound,
                    'locationName' => $dealt['location']['name'],
                    'spyUids'      => $dealt['spyUids'],
                    'spyNames'     => $spyNames,
                    'createdAtMs'  => $now,
                ], $now);

                $room['status'] = 'playing';
                $room['roundNumber'] = $nextRound;
                $room['currentRoundId'] = $roundId;
                $room['roundEndsAtMs'] = $now + ((int) ($room['roundDurationSec'] ?? 480)) * 1000;
                $room['firstSpeakerUid'] = $dealt['firstSpeakerUid'];
                $room['selectedLocationNames'] = $dealt['selectedLocationNames'];
                $room['activeVote'] = null;
                $room['pendingSpyGuess'] = null;
                $room['activeRecap'] = null;
                $room['updatedAt'] = $now;

                $firstName = $playersByUid[$dealt['firstSpeakerUid']]['displayName'] ?? 'Pemain';
                $pushSys("Ronde {$nextRound} dimulai! {$firstName} bertanya pertama.");
                $result = ['roundNumber' => $nextRound, 'roundId' => $roundId];
                break;
            }

            case 'initiateAccusationVote': {
                $initiator = yukmain_resolve_actor($senderUid, $payload, $playersByUid);
                if (($room['status'] ?? '') !== 'playing') {
                    throw new RuntimeException('Voting tuduhan hanya bisa dimulai saat ronde berjalan.');
                }
                if (!empty($initiator['isBrb'])) {
                    throw new RuntimeException('Pemain yang sedang BRB tidak bisa mengajukan tuduhan.');
                }
                $targetUid = (string) ($payload['targetUid'] ?? '');
                $target = $playersByUid[$targetUid] ?? null;
                if (!$target || !empty($target['isBrb']) || $target['uid'] === $initiator['uid']) {
                    throw new RuntimeException('Target tuduhan tidak valid.');
                }
                $activeVote = [
                    'initiatorUid'  => $initiator['uid'],
                    'initiatorName' => $initiator['displayName'],
                    'targetUid'     => $target['uid'],
                    'targetName'    => $target['displayName'],
                    'startedAtMs'   => $now,
                    'votes'         => [$initiator['uid'] => 'yes'],
                ];
                $room['status'] = 'voting';
                $room['activeVote'] = $activeVote;
                $room['updatedAt'] = $now;
                $pushSys("{$initiator['displayName']} menuduh {$target['displayName']} sebagai Mata-Mata!");
                $result = yukmain_resolve_spyfall_majority_vote(
                    $tx,
                    $roomId,
                    $room,
                    $players,
                    $playersByUid,
                    $serverState,
                    $activeVote,
                    $now,
                    $pushSys
                );
                break;
            }

            case 'castAccusationVote': {
                $voter = yukmain_resolve_actor($senderUid, $payload, $playersByUid);
                if (($room['status'] ?? '') !== 'voting' || empty($room['activeVote']) || !$serverState) {
                    throw new RuntimeException('Tidak ada voting aktif.');
                }
                if (!empty($voter['isBrb'])) {
                    throw new RuntimeException('Pemain yang sedang BRB tidak bisa ikut voting.');
                }
                $activeVote = $room['activeVote'];
                if ($voter['uid'] === ($activeVote['targetUid'] ?? '')) {
                    throw new RuntimeException('Tertuduh tidak bisa ikut voting.');
                }
                $vote = (($payload['vote'] ?? $payload['choice'] ?? 'yes') === 'no') ? 'no' : 'yes';
                $activeVote['votes'][$voter['uid']] = $vote;

                $result = yukmain_resolve_spyfall_majority_vote(
                    $tx,
                    $roomId,
                    $room,
                    $players,
                    $playersByUid,
                    $serverState,
                    $activeVote,
                    $now,
                    $pushSys
                );
                break;
            }

            case 'cancelActiveVoteOrSpyGuess': {
                yukmain_require_host($senderUid, $room);
                if (in_array($room['status'] ?? '', ['voting', 'spy_guess'], true)) {
                    $room['status'] = 'playing';
                    $room['activeVote'] = null;
                    $room['pendingSpyGuess'] = null;
                    $room['updatedAt'] = $now;
                    $pushSys('Host membatalkan voting / tebakan. Ronde dilanjutkan.');
                }
                break;
            }

            case 'submitSpyLocationGuess': {
                $spy = yukmain_resolve_actor($senderUid, $payload, $playersByUid);
                if (!$serverState || !in_array($spy['uid'], $serverState['spyUids'], true)) {
                    throw new RuntimeException('Hanya Mata-Mata yang dapat menebak lokasi.', 403);
                }
                $guessed = mb_substr(trim((string) ($payload['guessedLocation'] ?? '')), 0, 80, 'UTF-8');
                if ($guessed === '') {
                    throw new RuntimeException('Pilih lokasi terlebih dahulu.');
                }
                $correct = yukmain_eval_spy_guess($guessed, (string) $serverState['locationName']);
                $winnerTeam = $correct ? 'mata_mata' : 'warga';
                $active = yukmain_filter_active_players($players);
                $deltas = yukmain_calculate_spyfall_deltas(
                    array_column($active, 'uid'),
                    $serverState['spyUids'],
                    $winnerTeam,
                    null,
                    $correct ? 'spy_guess_correct' : 'spy_guess_wrong'
                );
                yukmain_apply_score_deltas($tx, $roomId, $playersByUid, $deltas, $now);

                $reason = $correct
                    ? "{$spy['displayName']} menebak lokasi \"{$guessed}\" dengan tepat! Mata-Mata menang."
                    : "{$spy['displayName']} salah menebak \"{$guessed}\" (aslinya: {$serverState['locationName']}). Warga menang!";
                $room['status'] = 'round_end';
                $room['currentMatchRounds'] = ((int) ($room['currentMatchRounds'] ?? 0)) + 1;
                $room['activeVote'] = null;
                $room['pendingSpyGuess'] = null;
                $room['lastRoundResult'] = [
                    'roundNumber'     => $room['roundNumber'],
                    'winnerTeam'      => $winnerTeam,
                    'reason'          => $reason,
                    'locationName'    => $serverState['locationName'],
                    'guessedLocation' => $guessed,
                    'spyUids'         => $serverState['spyUids'],
                    'spyNames'        => $serverState['spyNames'],
                    'resolvedAtMs'    => $now,
                    'scoresApplied'   => true,
                ];
                $room['updatedAt'] = $now;
                $pushSys($reason);
                $result = ['correct' => $correct, 'winnerTeam' => $winnerTeam];
                break;
            }

            case 'resolveRoundTimeout': {
                if (($room['status'] ?? '') !== 'playing' || !$serverState) {
                    break;
                }
                $active = yukmain_filter_active_players($players);
                $deltas = yukmain_calculate_spyfall_deltas(
                    array_column($active, 'uid'),
                    $serverState['spyUids'],
                    'mata_mata',
                    null,
                    'timeout'
                );
                yukmain_apply_score_deltas($tx, $roomId, $playersByUid, $deltas, $now);

                $reason = 'Waktu habis! Mata-Mata berhasil bertahan sampai akhir.';
                $room['status'] = 'round_end';
                $room['currentMatchRounds'] = ((int) ($room['currentMatchRounds'] ?? 0)) + 1;
                $room['activeVote'] = null;
                $room['pendingSpyGuess'] = null;
                $room['lastRoundResult'] = [
                    'roundNumber'     => $room['roundNumber'],
                    'winnerTeam'      => 'mata_mata',
                    'reason'          => $reason,
                    'locationName'    => $serverState['locationName'],
                    'guessedLocation' => null,
                    'spyUids'         => $serverState['spyUids'],
                    'spyNames'        => $serverState['spyNames'],
                    'resolvedAtMs'    => $now,
                    'scoresApplied'   => true,
                ];
                $room['updatedAt'] = $now;
                $pushSys($reason);
                break;
            }

            // ===================== GAME #2: KATA-KATA HARI INI =====================
            case 'startKataKataRound': {
                yukmain_require_host($senderUid, $room);
                $active = yukmain_filter_active_players($players);
                if (count($active) < 3) {
                    throw new RuntimeException('Minimal 3 pemain aktif (tidak BRB) dibutuhkan untuk Kata-Kata Hari Ini.');
                }
                $pool = yukmain_merge_word_pair_pool($room['enabledPacks'] ?? [], $room['customWordPairs'] ?? []);
                $nextRound = ((int) ($room['roundNumber'] ?? 0)) + 1;
                $roundId = 'r' . $nextRound . '_' . base_convert((string) $now, 10, 36);
                $dealt = yukmain_deal_kata_kata_round(
                    array_column($active, 'uid'),
                    $pool,
                    $serverState['citizenWord'] ?? null,
                    (string) ($room['spyMode'] ?? 'single'),
                    $roundId
                );

                yukmain_save_round_secrets($tx, $roomId, $roundId, $dealt['secretsByUid'], $now);
                $spyNames = array_map(static fn(string $u): string => $playersByUid[$u]['displayName'] ?? 'Penyusup', $dealt['spyUids']);
                yukmain_save_server_state($tx, $roomId, $roundId, [
                    'roundId'      => $roundId,
                    'roundNumber'  => $nextRound,
                    'locationName' => $dealt['category'],
                    'citizenWord'  => $dealt['citizenWord'],
                    'spyWord'      => $dealt['spyWord'],
                    'spyUids'      => $dealt['spyUids'],
                    'spyNames'     => $spyNames,
                    'createdAtMs'  => $now,
                ], $now);

                $room['status'] = 'playing';
                $room['roundNumber'] = $nextRound;
                $room['currentRoundId'] = $roundId;
                $room['roundEndsAtMs'] = $now + ((int) ($room['roundDurationSec'] ?? 480)) * 1000;
                $room['firstSpeakerUid'] = $dealt['firstSpeakerUid'];
                $room['eliminatedUids'] = [];
                $room['eliminationLog'] = [];
                $room['activeVote'] = null;
                $room['pendingSpyGuess'] = null;
                $room['activeRecap'] = null;
                $room['updatedAt'] = $now;

                $firstName = $playersByUid[$dealt['firstSpeakerUid']]['displayName'] ?? 'Pemain';
                $pushSys("Ronde {$nextRound} Kata-Kata Hari Ini dimulai! {$firstName} mulai memberi petunjuk.");
                $result = ['roundNumber' => $nextRound, 'roundId' => $roundId];
                break;
            }

            case 'initiateKataKataVote': {
                $initiator = yukmain_resolve_actor($senderUid, $payload, $playersByUid);
                if (($room['status'] ?? '') !== 'playing') {
                    throw new RuntimeException('Voting hanya bisa dimulai saat diskusi berjalan.');
                }
                if (!empty($initiator['isBrb'])) {
                    throw new RuntimeException('Pemain yang sedang BRB tidak bisa mengajukan tuduhan.');
                }
                $eliminated = $room['eliminatedUids'] ?? [];
                if (in_array($initiator['uid'], $eliminated, true)) {
                    throw new RuntimeException('Pemain yang tereliminasi tidak bisa menuduh.');
                }
                $targetUid = (string) ($payload['targetUid'] ?? '');
                $target = $playersByUid[$targetUid] ?? null;
                if (!$target || !empty($target['isBrb']) || in_array($target['uid'], $eliminated, true) || $target['uid'] === $initiator['uid']) {
                    throw new RuntimeException('Target tuduhan tidak valid.');
                }
                $activeVote = [
                    'initiatorUid'  => $initiator['uid'],
                    'initiatorName' => $initiator['displayName'],
                    'targetUid'     => $target['uid'],
                    'targetName'    => $target['displayName'],
                    'startedAtMs'   => $now,
                    'votes'         => [$initiator['uid'] => 'yes'],
                ];
                $room['status'] = 'voting';
                $room['activeVote'] = $activeVote;
                $room['updatedAt'] = $now;
                $pushSys("{$initiator['displayName']} menuduh {$target['displayName']} sebagai Penyusup!");
                $result = yukmain_resolve_kata_kata_majority_vote(
                    $tx,
                    $roomId,
                    $room,
                    $players,
                    $playersByUid,
                    $serverState,
                    $activeVote,
                    $now,
                    $pushSys
                );
                break;
            }

            case 'castKataKataVote': {
                $voter = yukmain_resolve_actor($senderUid, $payload, $playersByUid);
                if (($room['status'] ?? '') !== 'voting' || empty($room['activeVote']) || !$serverState) {
                    throw new RuntimeException('Tidak ada voting aktif.');
                }
                if (!empty($voter['isBrb'])) {
                    throw new RuntimeException('Pemain yang sedang BRB tidak bisa ikut voting.');
                }
                $activeVote = $room['activeVote'];
                if ($voter['uid'] === ($activeVote['targetUid'] ?? '')) {
                    throw new RuntimeException('Tertuduh tidak bisa ikut voting.');
                }
                $eliminatedList = $room['eliminatedUids'] ?? [];
                $eliminatedSet = array_flip($eliminatedList);
                if (isset($eliminatedSet[$voter['uid']])) {
                    throw new RuntimeException('Pemain tereliminasi tidak bisa ikut voting.');
                }
                $vote = (($payload['vote'] ?? $payload['choice'] ?? 'yes') === 'no') ? 'no' : 'yes';
                $activeVote['votes'][$voter['uid']] = $vote;

                $result = yukmain_resolve_kata_kata_majority_vote(
                    $tx,
                    $roomId,
                    $room,
                    $players,
                    $playersByUid,
                    $serverState,
                    $activeVote,
                    $now,
                    $pushSys
                );
                break;
            }

            case 'cancelKataKataVote': {
                yukmain_require_host($senderUid, $room);
                if (($room['status'] ?? '') === 'voting') {
                    $room['status'] = 'playing';
                    $room['activeVote'] = null;
                    $room['updatedAt'] = $now;
                    $pushSys('Host membatalkan voting.');
                }
                break;
            }

            case 'submitKataKataLastChanceGuess': {
                $spy = yukmain_resolve_actor($senderUid, $payload, $playersByUid);
                if (($room['status'] ?? '') !== 'spy_guess' || empty($room['pendingSpyGuess']) || !$serverState || $room['pendingSpyGuess']['spyUid'] !== $spy['uid']) {
                    throw new RuntimeException('Bukan giliranmu menebak Kata Warga.');
                }
                $surrender = !empty($payload['surrender']);
                $guessedWord = $surrender ? '' : mb_substr(trim((string) ($payload['guessedWord'] ?? '')), 0, 60, 'UTF-8');
                if (!$surrender && $guessedWord === '') {
                    throw new RuntimeException('Tulis tebakan Kata Warga terlebih dahulu.');
                }
                $actualCitizen = (string) ($serverState['citizenWord'] ?? '');
                $correct = !$surrender && yukmain_eval_kata_kata_guess($guessedWord, $actualCitizen);
                $winnerTeam = $correct ? 'mata_mata' : 'warga';
                $active = yukmain_filter_active_players($players);
                $deltas = yukmain_calculate_kata_kata_deltas(
                    array_column($active, 'uid'),
                    $serverState['spyUids'],
                    $winnerTeam,
                    $correct ? 'last_chance_correct' : 'last_chance_wrong'
                );
                yukmain_apply_score_deltas($tx, $roomId, $playersByUid, $deltas, $now);

                $reason = $surrender
                    ? "{$spy['displayName']} menyerah menebak Kata Warga ({$actualCitizen}). Warga menang!"
                    : ($correct
                        ? "{$spy['displayName']} menebak Kata Warga \"{$guessedWord}\" dengan TEPAT! Penyusup mencuri kemenangan!"
                        : "{$spy['displayName']} menebak \"{$guessedWord}\" (aslinya: {$actualCitizen}). Warga menang!");
                $room['status'] = 'round_end';
                $room['currentMatchRounds'] = ((int) ($room['currentMatchRounds'] ?? 0)) + 1;
                $room['pendingSpyGuess'] = null;
                $room['activeVote'] = null;
                $room['lastRoundResult'] = [
                    'roundNumber'     => $room['roundNumber'],
                    'winnerTeam'      => $winnerTeam,
                    'reason'          => $reason,
                    'locationName'    => $serverState['locationName'],
                    'guessedLocation' => null,
                    'citizenWord'     => $actualCitizen,
                    'spyWord'         => $serverState['spyWord'],
                    'guessedWord'     => $surrender ? null : $guessedWord,
                    'spyUids'         => $serverState['spyUids'],
                    'spyNames'        => $serverState['spyNames'],
                    'resolvedAtMs'    => $now,
                    'scoresApplied'   => true,
                ];
                $room['updatedAt'] = $now;
                $pushSys($reason);
                $result = ['correct' => $correct, 'winnerTeam' => $winnerTeam];
                break;
            }

            case 'resolveKataKataTimeout': {
                if (($room['status'] ?? '') !== 'playing' || !$serverState) {
                    break;
                }
                $active = yukmain_filter_active_players($players);
                $deltas = yukmain_calculate_kata_kata_deltas(
                    array_column($active, 'uid'),
                    $serverState['spyUids'],
                    'mata_mata',
                    'timeout'
                );
                yukmain_apply_score_deltas($tx, $roomId, $playersByUid, $deltas, $now);

                $reason = 'Waktu habis! Penyusup berhasil menyamar sampai akhir.';
                $room['status'] = 'round_end';
                $room['currentMatchRounds'] = ((int) ($room['currentMatchRounds'] ?? 0)) + 1;
                $room['activeVote'] = null;
                $room['pendingSpyGuess'] = null;
                $room['lastRoundResult'] = [
                    'roundNumber'     => $room['roundNumber'],
                    'winnerTeam'      => 'mata_mata',
                    'reason'          => $reason,
                    'locationName'    => $serverState['locationName'],
                    'guessedLocation' => null,
                    'citizenWord'     => $serverState['citizenWord'],
                    'spyWord'         => $serverState['spyWord'],
                    'spyUids'         => $serverState['spyUids'],
                    'spyNames'        => $serverState['spyNames'],
                    'resolvedAtMs'    => $now,
                    'scoresApplied'   => true,
                ];
                $room['updatedAt'] = $now;
                $pushSys($reason);
                break;
            }

            // ===================== GAME #3: SATU FREKUENSI =====================
            case 'startSatuFrekuensiRound': {
                yukmain_require_host($senderUid, $room);
                $active = yukmain_filter_active_players($players);
                if (count($active) < 2) {
                    throw new RuntimeException('Minimal 2 pemain aktif (tidak BRB) dibutuhkan untuk Satu Frekuensi.');
                }
                $pool = yukmain_merge_spectrum_pool($room['enabledPacks'] ?? [], $room['customSpectrums'] ?? []);
                $nextRound = ((int) ($room['roundNumber'] ?? 0)) + 1;
                $roundId = 'r' . $nextRound . '_' . base_convert((string) $now, 10, 36);
                $prevKey = !empty($room['frequencyState'])
                    ? ($room['frequencyState']['leftLabel'] . '|' . $room['frequencyState']['rightLabel'])
                    : null;

                $dealt = yukmain_deal_satu_frekuensi_round(
                    array_column($active, 'uid'),
                    $pool,
                    $prevKey,
                    $room['frequencyState']['rotationIndex'] ?? null,
                    $roundId
                );

                yukmain_save_round_secrets($tx, $roomId, $roundId, $dealt['secretsByUid'], $now);
                $psychicName = $playersByUid[$dealt['psychicUid']]['displayName'] ?? 'Penerawang';
                yukmain_save_server_state($tx, $roomId, $roundId, [
                    'roundId'      => $roundId,
                    'roundNumber'  => $nextRound,
                    'locationName' => $dealt['spectrum']['leftLabel'] . ' ↔ ' . $dealt['spectrum']['rightLabel'],
                    'spyUids'      => [$dealt['psychicUid']],
                    'spyNames'     => [$psychicName],
                    'targetValue'  => $dealt['targetValue'],
                    'createdAtMs'  => $now,
                ], $now);

                $room['status'] = 'playing';
                $room['roundNumber'] = $nextRound;
                $room['currentRoundId'] = $roundId;
                $room['roundEndsAtMs'] = 0;
                $room['firstSpeakerUid'] = $dealt['psychicUid'];
                $room['frequencyState'] = [
                    'phase'           => 'clue',
                    'psychicUid'      => $dealt['psychicUid'],
                    'psychicName'     => $psychicName,
                    'rotationIndex'   => $dealt['rotationIndex'],
                    'leftLabel'       => $dealt['spectrum']['leftLabel'],
                    'rightLabel'      => $dealt['spectrum']['rightLabel'],
                    'category'        => $dealt['spectrum']['category'],
                    'clueText'        => '',
                    'lockedUids'      => [],
                    'revealedTarget'  => null,
                    'revealedGuesses' => [],
                    'psychicBonus'    => 0,
                ];
                $room['activeRecap'] = null;
                $room['updatedAt'] = $now;

                $pushSys("Ronde {$nextRound} Satu Frekuensi! {$psychicName} menjadi Penerawang.");
                $result = ['roundNumber' => $nextRound, 'roundId' => $roundId];
                break;
            }

            case 'submitSatuFrekuensiClue': {
                $actor = yukmain_resolve_actor($senderUid, $payload, $playersByUid);
                if (empty($room['frequencyState']) || $room['frequencyState']['psychicUid'] !== $actor['uid']) {
                    throw new RuntimeException('Hanya Penerawang yang dapat mengirim petunjuk.');
                }
                $clue = mb_substr(trim((string) ($payload['clueText'] ?? '')), 0, 80, 'UTF-8');
                if ($clue === '') {
                    throw new RuntimeException('Tulis petunjuk terlebih dahulu.');
                }
                $room['frequencyState']['phase'] = 'dialing';
                $room['frequencyState']['clueText'] = $clue;
                $room['updatedAt'] = $now;
                $pushSys("Petunjuk {$actor['displayName']}: \"{$clue}\" — silakan putar dial!");
                break;
            }

            case 'submitSatuFrekuensiGuess': {
                $actor = yukmain_resolve_actor($senderUid, $payload, $playersByUid);
                if (empty($room['frequencyState']) || ($room['frequencyState']['phase'] ?? '') !== 'dialing') {
                    throw new RuntimeException('Fase putar dial belum aktif.');
                }
                if ($actor['uid'] === $room['frequencyState']['psychicUid']) {
                    throw new RuntimeException('Penerawang tidak ikut menebak dial.');
                }
                $val = min(100, max(0, (int) round((float) ($payload['guessValue'] ?? 50))));
                yukmain_save_submission($tx, $roomId, 'freq_guess', $currentRoundId, $actor['uid'], $val, $now);

                $locked = $room['frequencyState']['lockedUids'] ?? [];
                if (!in_array($actor['uid'], $locked, true)) {
                    $locked[] = $actor['uid'];
                }
                $room['frequencyState']['lockedUids'] = $locked;
                $room['updatedAt'] = $now;
                $result = ['value' => $val];
                break;
            }

            case 'advanceSatuFrekuensiPhase': {
                $fs = $room['frequencyState'] ?? null;
                if (!$fs || !$serverState) {
                    throw new RuntimeException('Ronde Satu Frekuensi tidak aktif.');
                }
                $psychicUid = (string) ($fs['psychicUid'] ?? '');
                $psychicPresent = $psychicUid !== '' && isset($playersByUid[$psychicUid]);
                $isAuthorized = yukmain_owns_seat($senderUid, $psychicUid, $playersByUid)
                    || (!$psychicPresent && $senderUid === (string) ($room['hostUid'] ?? ''));
                if (!$isAuthorized) {
                    throw new RuntimeException('Hanya Penerawang yang dapat mengendalikan fase Satu Frekuensi.', 403);
                }
                $dir = (($payload['direction'] ?? 'next') === 'prev') ? 'prev' : 'next';
                if ($dir === 'prev') {
                    if ($fs['phase'] === 'dialing') {
                        $room['frequencyState']['phase'] = 'clue';
                        $room['updatedAt'] = $now;
                    }
                    break;
                }
                if ($fs['phase'] === 'clue') {
                    $room['frequencyState']['phase'] = 'dialing';
                    $room['updatedAt'] = $now;
                    break;
                }
                if ($fs['phase'] === 'dialing') {
                    $targetValue = (int) ($serverState['targetValue'] ?? 50);
                    $active = yukmain_filter_active_players($players);
                    $subs = yukmain_load_submissions($tx, $roomId, 'freq_guess', $currentRoundId);
                    $scored = yukmain_score_satu_frekuensi_round($fs['psychicUid'], $targetValue, $active, $subs);
                    yukmain_apply_score_deltas($tx, $roomId, $playersByUid, $scored['deltas'], $now);

                    $reason = "Target frekuensi berada di angka {$targetValue}! Penerawang dapat +{$scored['psychicBonus']} poin.";
                    $room['status'] = 'round_end';
                    $room['currentMatchRounds'] = ((int) ($room['currentMatchRounds'] ?? 0)) + 1;
                    $room['frequencyState']['phase'] = 'reveal';
                    $room['frequencyState']['revealedTarget'] = $targetValue;
                    $room['frequencyState']['revealedGuesses'] = $scored['revealedGuesses'];
                    $room['frequencyState']['psychicBonus'] = $scored['psychicBonus'];
                    $room['lastRoundResult'] = [
                        'roundNumber'     => $room['roundNumber'],
                        'winnerTeam'      => 'frekuensi',
                        'reason'          => $reason,
                        'locationName'    => $fs['leftLabel'] . ' ↔ ' . $fs['rightLabel'],
                        'guessedLocation' => null,
                        'spyUids'         => [$fs['psychicUid']],
                        'spyNames'        => [$fs['psychicName']],
                        'resolvedAtMs'    => $now,
                        'scoresApplied'   => true,
                    ];
                    $room['updatedAt'] = $now;
                    $pushSys($reason);
                }
                break;
            }

            // ===================== GAME #4: FAKTA HARI INI =====================
            case 'startFaktaHariIniRound': {
                yukmain_require_host($senderUid, $room);
                $active = yukmain_filter_active_players($players);
                if (count($active) < 3) {
                    throw new RuntimeException('Minimal 3 pemain aktif (tidak BRB) dibutuhkan untuk Fakta Hari Ini.');
                }
                $pool = yukmain_merge_fact_pool($room['enabledPacks'] ?? [], $room['customFacts'] ?? []);
                $nextRound = ((int) ($room['roundNumber'] ?? 0)) + 1;
                $roundId = 'r' . $nextRound . '_' . base_convert((string) $now, 10, 36);

                $dealt = yukmain_deal_fakta_round(
                    $active,
                    (string) $room['hostUid'],
                    $pool,
                    $serverState['factTwist'] ?? null,
                    $room['faktaState']['rotationIndex'] ?? null,
                    $roundId
                );

                yukmain_save_round_secrets($tx, $roomId, $roundId, $dealt['secretsByUid'], $now);
                yukmain_save_server_state($tx, $roomId, $roundId, [
                    'roundId'         => $roundId,
                    'roundNumber'     => $nextRound,
                    'locationName'    => $dealt['fact']['category'],
                    'spyUids'         => [$dealt['truthTellerUid']],
                    'spyNames'        => [$dealt['truthTellerName']],
                    'factPrefix'      => $dealt['fact']['prefix'],
                    'factTwist'       => $dealt['fact']['twist'],
                    'factSuffix'      => $dealt['fact']['suffix'] ?? '',
                    'factCategory'    => $dealt['fact']['category'],
                    'truthTellerUid'  => $dealt['truthTellerUid'],
                    'truthTellerName' => $dealt['truthTellerName'],
                    'createdAtMs'     => $now,
                ], $now);

                $room['status'] = 'playing';
                $room['roundNumber'] = $nextRound;
                $room['currentRoundId'] = $roundId;
                $room['roundEndsAtMs'] = 0;
                $room['firstSpeakerUid'] = $dealt['guesserUid'];
                $room['faktaState'] = [
                    'phase'               => 'discussion',
                    'guesserUid'          => $dealt['guesserUid'],
                    'guesserName'         => $dealt['guesserName'],
                    'rotationIndex'       => $dealt['rotationIndex'],
                    'phaseControllerUid'  => $dealt['phaseControllerUid'],
                    'phaseControllerName' => $dealt['phaseControllerName'],
                    'pickedUid'           => null,
                    'pickedName'          => null,
                    'guesserWon'          => null,
                ];
                $room['activeRecap'] = null;
                $room['updatedAt'] = $now;

                $pushSys("Ronde {$nextRound} Fakta Hari Ini! {$dealt['guesserName']} jadi Penebak!");
                $result = ['roundNumber' => $nextRound, 'roundId' => $roundId];
                break;
            }

            case 'advanceFaktaHariIniPhase': {
                $fs = $room['faktaState'] ?? null;
                if (!$fs) {
                    throw new RuntimeException('Ronde Fakta Hari Ini tidak aktif.');
                }
                if (!yukmain_owns_seat($senderUid, (string) $fs['phaseControllerUid'], $playersByUid)) {
                    throw new RuntimeException("Hanya {$fs['phaseControllerName']} yang dapat mengontrol fase ronde ini.", 403);
                }
                $dir = in_array($payload['direction'] ?? '', ['prev', 'back'], true) ? 'prev' : 'next';
                $nextPhase = $dir === 'prev' ? 'discussion' : 'guessing';
                $room['faktaState']['phase'] = $nextPhase;
                $room['updatedAt'] = $now;
                if ($nextPhase === 'guessing') {
                    $pushSys("Saatnya {$fs['guesserName']} memilih siapa Pembawa Fakta Asli!");
                }
                break;
            }

            case 'submitFaktaHariIniGuess': {
                $actor = yukmain_resolve_actor($senderUid, $payload, $playersByUid);
                $fs = $room['faktaState'] ?? null;
                if (!$fs || !$serverState || ($fs['phase'] ?? '') !== 'guessing') {
                    throw new RuntimeException('Fase menebak belum aktif.');
                }
                if ($actor['uid'] !== $fs['guesserUid']) {
                    throw new RuntimeException('Hanya Penebak yang dapat menentukan pilihan.', 403);
                }
                $pickedUid = (string) ($payload['pickedUid'] ?? '');
                $picked = $playersByUid[$pickedUid] ?? null;
                if (!$picked || $picked['uid'] === $fs['guesserUid']) {
                    throw new RuntimeException('Pilihan tidak valid.');
                }

                $active = yukmain_filter_active_players($players);
                $truthUid = (string) ($serverState['truthTellerUid'] ?? '');
                $truthName = (string) ($serverState['truthTellerName'] ?? 'Pembawa Fakta');
                $scored = yukmain_calc_fakta_deltas(array_column($active, 'uid'), $fs['guesserUid'], $truthUid, $picked['uid']);
                yukmain_apply_score_deltas($tx, $roomId, $playersByUid, $scored['deltas'], $now);

                $winnerTeam = $scored['guesserWon'] ? 'penebak' : 'bluffer';
                $reason = $scored['guesserWon']
                    ? "{$fs['guesserName']} menebak TEPAT! {$truthName} adalah Pembawa Fakta (+{$scored['guesserPoints']} poin)."
                    : "{$fs['guesserName']} tertipu oleh {$picked['displayName']}! Pembawa Fakta aslinya {$truthName}. Seluruh Tim Bluffer +1 poin!";

                $room['status'] = 'round_end';
                $room['currentMatchRounds'] = ((int) ($room['currentMatchRounds'] ?? 0)) + 1;
                $room['faktaState'] = array_merge($fs, [
                    'phase'                   => 'reveal',
                    'pickedUid'               => $picked['uid'],
                    'pickedName'              => $picked['displayName'],
                    'guesserWon'              => $scored['guesserWon'],
                    'revealedFactPrefix'      => $serverState['factPrefix'] ?? '',
                    'revealedFactTwist'       => $serverState['factTwist'] ?? '',
                    'revealedFactSuffix'      => $serverState['factSuffix'] ?? '',
                    'revealedCategory'        => $serverState['factCategory'] ?? '',
                    'revealedTruthTellerUid'  => $truthUid,
                    'revealedTruthTellerName' => $truthName,
                    'guesserPoints'           => $scored['guesserPoints'],
                    'blufferPointsEach'       => $scored['blufferPointsEach'],
                ]);
                $room['lastRoundResult'] = [
                    'roundNumber'     => $room['roundNumber'],
                    'winnerTeam'      => $winnerTeam,
                    'reason'          => $reason,
                    'locationName'    => $serverState['factCategory'] ?? 'Fakta Hari Ini',
                    'guessedLocation' => null,
                    'spyUids'         => [$truthUid],
                    'spyNames'        => [$truthName],
                    'resolvedAtMs'    => $now,
                    'scoresApplied'   => true,
                ];
                $room['updatedAt'] = $now;
                $pushSys($reason);
                $result = ['guesserWon' => $scored['guesserWon']];
                break;
            }

            // ===================== GAME #5: PELUKIS GADUNGAN =====================
            case 'startPelukisRound': {
                yukmain_require_host($senderUid, $room);
                $active = yukmain_filter_active_players($players);
                if (count($active) < 3) {
                    throw new RuntimeException('Minimal 3 pemain aktif (tidak BRB) dibutuhkan untuk Pelukis Gadungan.');
                }
                $pool = yukmain_merge_drawing_pool($room['enabledPacks'] ?? [], $room['customDrawingPrompts'] ?? []);
                $nextRound = ((int) ($room['roundNumber'] ?? 0)) + 1;
                $roundId = 'r' . $nextRound . '_' . base_convert((string) $now, 10, 36);
                $totalStrokeRounds = ((int) ($room['pelukisStrokeRounds'] ?? 2)) === 1 ? 1 : 2;

                $dealt = yukmain_deal_pelukis_round(
                    $active,
                    $pool,
                    (string) ($room['spyMode'] ?? 'single'),
                    $serverState['drawingWord'] ?? null,
                    $roundId
                );

                yukmain_save_round_secrets($tx, $roomId, $roundId, $dealt['secretsByUid'], $now);
                yukmain_save_server_state($tx, $roomId, $roundId, [
                    'roundId'         => $roundId,
                    'roundNumber'     => $nextRound,
                    'locationName'    => $dealt['prompt']['category'],
                    'drawingCategory' => $dealt['prompt']['category'],
                    'drawingWord'     => $dealt['prompt']['word'],
                    'spyUids'         => $dealt['gadunganUids'],
                    'spyNames'        => $dealt['gadunganNames'],
                    'createdAtMs'     => $now,
                ], $now);

                $firstTurnUid = $dealt['turnOrder'][0];
                $firstTurnName = $dealt['turnNamesByUid'][$firstTurnUid] ?? 'Pemain';

                $room['status'] = 'playing';
                $room['roundNumber'] = $nextRound;
                $room['currentRoundId'] = $roundId;
                $room['roundEndsAtMs'] = 0;
                $room['firstSpeakerUid'] = $firstTurnUid;
                $room['lukisanState'] = [
                    'phase'             => 'drawing',
                    'category'          => $dealt['prompt']['category'],
                    'totalStrokeRounds' => $totalStrokeRounds,
                    'strokeRound'       => 1,
                    'turnOrder'         => $dealt['turnOrder'],
                    'turnNamesByUid'    => $dealt['turnNamesByUid'],
                    'turnColorsByUid'   => $dealt['turnColorsByUid'],
                    'currentTurnIndex'  => 0,
                    'currentTurnUid'    => $firstTurnUid,
                    'currentTurnName'   => $firstTurnName,
                    'strokes'           => [],
                    'submittedVoteUids' => [],
                    'accusedUid'        => null,
                    'accusedName'       => null,
                ];
                $room['activeRecap'] = null;
                $room['updatedAt'] = $now;

                $pushSys("Ronde {$nextRound} Pelukis Gadungan dimulai! Tema: {$dealt['prompt']['category']}. Giliran pertama: {$firstTurnName}.");
                $result = ['roundNumber' => $nextRound, 'roundId' => $roundId];
                break;
            }

            case 'submitPelukisStroke':
            case 'skipPelukisTurn': {
                $lukisan = $room['lukisanState'] ?? null;
                if (!$lukisan || ($room['status'] ?? '') !== 'playing' || ($lukisan['phase'] ?? '') !== 'drawing') {
                    throw new RuntimeException('Fase menggambar sedang tidak aktif.');
                }
                $isSkip = $action === 'skipPelukisTurn' || ($payload['action'] ?? '') === 'skip';
                if (!$isSkip) {
                    $actor = yukmain_resolve_actor($senderUid, $payload, $playersByUid);
                    if ($actor['uid'] !== $lukisan['currentTurnUid']) {
                        throw new RuntimeException("Sekarang giliran {$lukisan['currentTurnName']} untuk menggambar.");
                    }
                } elseif ($senderUid !== $room['hostUid']) {
                    $actor = yukmain_resolve_actor($senderUid, $payload, $playersByUid);
                    if ($actor['uid'] !== $lukisan['currentTurnUid']) {
                        throw new RuntimeException('Hanya pemain aktif atau Host yang dapat melewati giliran.', 403);
                    }
                }

                $nextStrokes = $lukisan['strokes'] ?? [];
                if (!$isSkip) {
                    $rawPoints = is_array($payload['points'] ?? null) ? $payload['points'] : [];
                    $cleanPoints = yukmain_normalize_points($rawPoints, 10.0, 50);
                    if (count($cleanPoints) < 4) {
                        throw new RuntimeException('Buat minimal 1 tarikan garis pada kanvas sebelum mengirim.');
                    }
                    $turnUid = (string) $lukisan['currentTurnUid'];
                    $nextStrokes[] = [
                        'strokeIndex' => count($nextStrokes) + 1,
                        'strokeRound' => (int) $lukisan['strokeRound'],
                        'uid'         => $turnUid,
                        'displayName' => $lukisan['turnNamesByUid'][$turnUid] ?? $lukisan['currentTurnName'],
                        'color'       => $lukisan['turnColorsByUid'][$turnUid] ?? '#F43F5E',
                        'points'      => $cleanPoints,
                    ];
                }

                $nextIndex = ((int) $lukisan['currentTurnIndex']) + 1;
                $nextPhase = $lukisan['phase'];
                $nextStrokeRound = (int) $lukisan['strokeRound'];
                $nextTurnIndex = $nextIndex;
                $nextTurnUid = '';
                $nextTurnName = '';

                if ($nextIndex < count($lukisan['turnOrder'])) {
                    $nextTurnUid = $lukisan['turnOrder'][$nextIndex];
                    $nextTurnName = $lukisan['turnNamesByUid'][$nextTurnUid] ?? 'Pemain';
                } elseif ($nextStrokeRound < (int) $lukisan['totalStrokeRounds']) {
                    $nextStrokeRound++;
                    $nextTurnIndex = 0;
                    $nextTurnUid = $lukisan['turnOrder'][0];
                    $nextTurnName = $lukisan['turnNamesByUid'][$nextTurnUid] ?? 'Pemain';
                    $pushSys("Putaran #{$nextStrokeRound} dimulai! Giliran {$nextTurnName} menambah 1 goresan.");
                } else {
                    $nextPhase = 'voting';
                    $nextTurnIndex = 0;
                    $pushSys('Semua goresan selesai! Saatnya berdiskusi dan memilih Pelukis Gadungan secara rahasia.');
                }

                $room['lukisanState'] = array_merge($lukisan, [
                    'phase'            => $nextPhase,
                    'strokeRound'      => $nextStrokeRound,
                    'currentTurnIndex' => $nextTurnIndex,
                    'currentTurnUid'   => $nextTurnUid,
                    'currentTurnName'  => $nextTurnName,
                    'strokes'          => $nextStrokes,
                ]);
                $room['updatedAt'] = $now;
                $result = ['phase' => $nextPhase, 'strokeCount' => count($nextStrokes)];
                break;
            }

            case 'castPelukisVote': {
                $actor = yukmain_resolve_actor($senderUid, $payload, $playersByUid);
                $lukisan = $room['lukisanState'] ?? null;
                if (!$lukisan || !$serverState || ($lukisan['phase'] ?? '') !== 'voting') {
                    throw new RuntimeException('Voting Pelukis Gadungan belum aktif.');
                }
                if (!in_array($actor['uid'], $lukisan['turnOrder'], true)) {
                    throw new RuntimeException('Hanya peserta ronde ini yang berhak memilih.');
                }
                $targetUid = (string) ($payload['targetUid'] ?? '');
                if (!in_array($targetUid, $lukisan['turnOrder'], true) || $targetUid === $actor['uid']) {
                    throw new RuntimeException('Pilihan tersangka tidak valid.');
                }

                yukmain_save_submission($tx, $roomId, 'pelukis_vote', $currentRoundId, $actor['uid'], $targetUid, $now);
                $votesByUid = yukmain_load_submissions($tx, $roomId, 'pelukis_vote', $currentRoundId);
                $submitted = array_values(array_filter(
                    $lukisan['turnOrder'],
                    static fn(string $u): bool => isset($votesByUid[$u])
                ));

                if (count($submitted) < count($lukisan['turnOrder'])) {
                    $room['lukisanState']['submittedVoteUids'] = $submitted;
                    $room['updatedAt'] = $now;
                    $result = ['allVoted' => false];
                    break;
                }

                $result = yukmain_finalize_pelukis_vote($tx, $roomId, $room, $players, $playersByUid, $serverState, $votesByUid, $submitted, $now, $pushSys);
                break;
            }

            case 'resolvePelukisVote': {
                yukmain_require_host($senderUid, $room);
                $lukisan = $room['lukisanState'] ?? null;
                if (!$lukisan || !$serverState) {
                    throw new RuntimeException('Ronde Pelukis Gadungan tidak aktif.');
                }
                if (($room['status'] ?? '') === 'round_end' || in_array($lukisan['phase'] ?? '', ['reveal', 'gadungan_guess'], true)) {
                    break;
                }
                if (($lukisan['phase'] ?? '') !== 'voting') {
                    throw new RuntimeException('Voting belum aktif.');
                }
                $votesByUid = yukmain_load_submissions($tx, $roomId, 'pelukis_vote', $currentRoundId);
                $result = yukmain_finalize_pelukis_vote($tx, $roomId, $room, $players, $playersByUid, $serverState, $votesByUid, $lukisan['submittedVoteUids'] ?? [], $now, $pushSys);
                break;
            }

            case 'submitPelukisGuess': {
                $lukisan = $room['lukisanState'] ?? null;
                if (!$lukisan || !$serverState || ($lukisan['phase'] ?? '') !== 'gadungan_guess') {
                    throw new RuntimeException('Tidak ada fase tebakan terakhir Pelukis Gadungan.');
                }
                $surrender = !empty($payload['surrender']);
                $guessedWord = $surrender ? '' : mb_substr(trim((string) ($payload['guessedWord'] ?? '')), 0, 60, 'UTF-8');
                if (!$surrender && $guessedWord === '') {
                    throw new RuntimeException('Ketik tebakan Kata Rahasia terlebih dahulu.');
                }

                $actorName = $lukisan['accusedName'] ?? 'Pelukis Gadungan';
                if (!$surrender || $senderUid !== $room['hostUid']) {
                    $actor = yukmain_resolve_actor($senderUid, $payload, $playersByUid);
                    if ($actor['uid'] !== ($lukisan['accusedUid'] ?? '')) {
                        throw new RuntimeException('Hanya Pelukis Gadungan yang tertangkap yang dapat menebak kata rahasia.', 403);
                    }
                    $actorName = $actor['displayName'];
                }

                $secretWord = (string) ($serverState['drawingWord'] ?? $serverState['locationName']);
                $category = (string) ($serverState['drawingCategory'] ?? $lukisan['category']);
                $isCorrect = !$surrender && yukmain_eval_pelukis_guess($guessedWord, $secretWord);
                $winnerTeam = $isCorrect ? 'gadungan' : 'pelukis';

                $active = yukmain_filter_active_players($players);
                $deltas = yukmain_calc_pelukis_deltas(array_column($active, 'uid'), $serverState['spyUids'], $winnerTeam);
                yukmain_apply_score_deltas($tx, $roomId, $playersByUid, $deltas, $now);

                $reason = $surrender
                    ? "{$actorName} menyerah menebak! Pelukis Asli menangkap Pelukis Gadungan ({$secretWord}) dan meraih +2 poin!"
                    : ($isCorrect
                        ? "{$actorName} menebak \"{$guessedWord}\" dengan TEPAT dan mencuri kemenangan (+3 poin)!"
                        : "Tebakan {$actorName} (\"{$guessedWord}\") meleset! Kata aslinya \"{$secretWord}\". Semua Pelukis Asli +2 poin!");

                $room['status'] = 'round_end';
                $room['currentMatchRounds'] = ((int) ($room['currentMatchRounds'] ?? 0)) + 1;
                $room['lukisanState'] = array_merge($lukisan, [
                    'phase'         => 'reveal',
                    'revealedWord'  => $secretWord,
                    'gadunganUids'  => $serverState['spyUids'],
                    'gadunganNames' => $serverState['spyNames'],
                    'guessedWord'   => $surrender ? null : $guessedWord,
                ]);
                $room['lastRoundResult'] = [
                    'roundNumber'     => $room['roundNumber'],
                    'winnerTeam'      => $winnerTeam,
                    'reason'          => $reason,
                    'locationName'    => $secretWord,
                    'guessedLocation' => $surrender ? null : $guessedWord,
                    'guessedWord'     => $surrender ? null : $guessedWord,
                    'drawingCategory' => $category,
                    'drawingWord'     => $secretWord,
                    'spyUids'         => $serverState['spyUids'],
                    'spyNames'        => $serverState['spyNames'],
                    'resolvedAtMs'    => $now,
                    'scoresApplied'   => true,
                ];
                $room['updatedAt'] = $now;
                $pushSys($reason);
                $result = ['isCorrect' => $isCorrect, 'winnerTeam' => $winnerTeam];
                break;
            }

            // ===================== GAME #6: MALAM SILUMAN =====================
            case 'startMalamSilumanRound': {
                yukmain_require_host($senderUid, $room);
                if (!in_array($room['status'] ?? 'lobby', ['lobby', 'round_end'], true)) {
                    throw new RuntimeException('Ronde sedang berlangsung.');
                }
                $active = yukmain_filter_active_players($players);
                if (count($active) < 4) {
                    throw new RuntimeException('Minimal 4 pemain aktif (tidak sedang BRB) dibutuhkan untuk memulai Malam Siluman.');
                }
                $settings = yukmain_sanitize_malam_siluman_settings($room['malamSilumanSettings'] ?? null);
                $nextRound = ((int) ($room['roundNumber'] ?? 0)) + 1;
                $roundId = 'r' . $nextRound . '_' . base_convert((string) $now, 10, 36);

                $participantUids = array_column($active, 'uid');
                $namesByUid = [];
                foreach ($active as $p) {
                    $namesByUid[$p['uid']] = mb_substr($p['displayName'], 0, 40, 'UTF-8');
                }

                $dealt = yukmain_deal_malam_siluman_round($participantUids, $namesByUid, $settings, $roundId);
                yukmain_save_round_secrets($tx, $roomId, $roundId, $dealt['secretsByUid'], $now);
                yukmain_save_server_state($tx, $roomId, $roundId, [
                    'roundId'               => $roundId,
                    'roundNumber'           => $nextRound,
                    'locationName'          => 'Desa Malam Siluman',
                    'spyUids'               => $dealt['wolfUids'],
                    'spyNames'              => $dealt['wolfNames'],
                    'wolfRolesByUid'        => $dealt['rolesByUid'],
                    'wolfNamesByUid'        => $namesByUid,
                    'lastProtectedByDoctor' => null,
                    'createdAtMs'           => $now,
                ], $now);

                $room['status'] = 'playing';
                $room['roundNumber'] = $nextRound;
                $room['currentRoundId'] = $roundId;
                $room['roundEndsAtMs'] = 0;
                $room['firstSpeakerUid'] = '';
                $room['selectedLocationNames'] = [];
                $room['eliminatedUids'] = [];
                $room['eliminationLog'] = [];
                $room['malamSilumanSettings'] = $settings;
                $room['malamSilumanState'] = [
                    'phase'                 => 'night',
                    'nightNumber'           => 1,
                    'dayNumber'             => 0,
                    'participantUids'       => $participantUids,
                    'participantNamesByUid' => $namesByUid,
                    'livingUids'            => $participantUids,
                    'deadPlayers'           => [],
                    'submittedNightUids'    => [],
                    'submittedVoteUids'     => [],
                    'lastNightSummary'      => null,
                    'lastDaySummary'        => null,
                    'lastHunterSummary'     => null,
                    'pendingHunterUid'      => null,
                    'pendingHunterName'     => null,
                    'hunterTrigger'         => null,
                    'activeDeckComposition' => $dealt['deckComposition'],
                ];
                $room['activeVote'] = null;
                $room['pendingSpyGuess'] = null;
                $room['activeRecap'] = null;
                $room['updatedAt'] = $now;

                $pCount = count($active);
                $wCount = count($dealt['wolfUids']);
                $pushSys("Malam #1 turun di desa ({$pCount} warga, {$wCount} Siluman). Semua pemain hidup silakan kirim aksi malamnya!");
                $result = ['roundNumber' => $nextRound, 'roundId' => $roundId];
                break;
            }

            case 'submitMalamSilumanNightAction': {
                $actor = yukmain_resolve_actor($senderUid, $payload, $playersByUid);
                $ms = $room['malamSilumanState'] ?? null;
                if (!$ms || !$serverState || ($room['status'] ?? '') !== 'playing' || ($ms['phase'] ?? '') !== 'night') {
                    throw new RuntimeException('Fase Malam sedang tidak aktif.');
                }
                if (!in_array($actor['uid'], $ms['livingUids'], true)) {
                    throw new RuntimeException('Hanya pemain yang masih hidup yang dapat beraksi di malam hari.');
                }
                $targetUid = trim((string) ($payload['targetUid'] ?? ''));
                if ($targetUid === '') {
                    throw new RuntimeException('Pilih target atau kirim aksi Ronda Malam terlebih dahulu.');
                }
                $actorRole = $serverState['wolfRolesByUid'][$actor['uid']] ?? 'warga';
                if ($actorRole === 'tabib' && !empty($serverState['lastProtectedByDoctor']) && $targetUid === $serverState['lastProtectedByDoctor']) {
                    throw new RuntimeException('Tabib tidak boleh melindungi orang yang sama 2 malam berturut-turut.');
                }

                $scopeKey = $currentRoundId . '_n' . $ms['nightNumber'];
                yukmain_save_submission($tx, $roomId, 'ms_night', $scopeKey, $actor['uid'], $targetUid, $now);
                $nightTargets = yukmain_load_submissions($tx, $roomId, 'ms_night', $scopeKey);
                $submitted = array_values(array_filter(
                    $ms['livingUids'],
                    static fn(string $u): bool => isset($nightTargets[$u])
                ));

                if (count($submitted) < count($ms['livingUids'])) {
                    $room['malamSilumanState']['submittedNightUids'] = $submitted;
                    $room['updatedAt'] = $now;
                    $result = ['allSubmitted' => false];
                    break;
                }

                $result = yukmain_finalize_ms_night($tx, $roomId, $room, $playersByUid, $serverState, $nightTargets, $submitted, $now, $pushSys);
                break;
            }

            case 'resolveMalamSilumanNight': {
                yukmain_require_host($senderUid, $room);
                $ms = $room['malamSilumanState'] ?? null;
                if (!$ms || !$serverState) {
                    throw new RuntimeException('Ronde Malam Siluman tidak aktif.');
                }
                if (($room['status'] ?? '') !== 'playing' || ($ms['phase'] ?? '') !== 'night') {
                    break;
                }
                $scopeKey = $currentRoundId . '_n' . $ms['nightNumber'];
                $nightTargets = yukmain_load_submissions($tx, $roomId, 'ms_night', $scopeKey);
                $result = yukmain_finalize_ms_night($tx, $roomId, $room, $playersByUid, $serverState, $nightTargets, $ms['submittedNightUids'] ?? [], $now, $pushSys);
                break;
            }

            case 'advanceMalamSilumanDayPhase': {
                yukmain_require_host($senderUid, $room);
                $ms = $room['malamSilumanState'] ?? null;
                if (!$ms || ($room['status'] ?? '') !== 'playing') {
                    throw new RuntimeException('Ronde Malam Siluman sedang tidak berjalan.');
                }
                $nextPhase = (string) ($payload['nextPhase'] ?? '');
                if (!in_array($nextPhase, ['day_discussion', 'day_voting'], true)) {
                    throw new RuntimeException('Transisi fase tidak valid.');
                }
                if ($nextPhase === 'day_discussion' && $ms['phase'] === 'dawn') {
                    $room['malamSilumanState']['phase'] = 'day_discussion';
                    $room['updatedAt'] = $now;
                    $pushSys("Siang #{$ms['dayNumber']} dimulai! Warga desa berdiskusi mencari siapa Siluman.");
                    $result = ['phase' => 'day_discussion'];
                } elseif ($nextPhase === 'day_voting' && in_array($ms['phase'], ['day_discussion', 'dawn'], true)) {
                    $room['malamSilumanState']['phase'] = 'day_voting';
                    $room['malamSilumanState']['submittedVoteUids'] = [];
                    $room['updatedAt'] = $now;
                    $pushSys("Voting Eksekusi Siang #{$ms['dayNumber']} dibuka! Setiap warga hidup memilih secara rahasia.");
                    $result = ['phase' => 'day_voting'];
                }
                break;
            }

            case 'castMalamSilumanVote': {
                $actor = yukmain_resolve_actor($senderUid, $payload, $playersByUid);
                $ms = $room['malamSilumanState'] ?? null;
                if (!$ms || !$serverState || ($room['status'] ?? '') !== 'playing' || ($ms['phase'] ?? '') !== 'day_voting') {
                    throw new RuntimeException('Voting eksekusi sedang tidak aktif.');
                }
                if (!in_array($actor['uid'], $ms['livingUids'], true)) {
                    throw new RuntimeException('Pemain yang sudah gugur tidak memiliki hak suara.');
                }
                $targetUid = trim((string) ($payload['targetUid'] ?? ''));
                if ($targetUid === '') {
                    throw new RuntimeException('Pilih salah satu tersangka atau "Lewati Eksekusi".');
                }
                if ($targetUid === $actor['uid']) {
                    throw new RuntimeException('Kamu tidak dapat memilih dirimu sendiri.');
                }
                if ($targetUid !== 'skip' && !in_array($targetUid, $ms['livingUids'], true)) {
                    throw new RuntimeException('Target yang dipilih tidak valid atau sudah gugur.');
                }

                $scopeKey = $currentRoundId . '_d' . $ms['dayNumber'];
                yukmain_save_submission($tx, $roomId, 'ms_vote', $scopeKey, $actor['uid'], $targetUid, $now);
                $votesByUid = yukmain_load_submissions($tx, $roomId, 'ms_vote', $scopeKey);
                $submitted = array_values(array_filter(
                    $ms['livingUids'],
                    static fn(string $u): bool => isset($votesByUid[$u])
                ));

                if (count($submitted) < count($ms['livingUids'])) {
                    $room['malamSilumanState']['submittedVoteUids'] = $submitted;
                    $room['updatedAt'] = $now;
                    $result = ['allVoted' => false];
                    break;
                }

                $result = yukmain_finalize_ms_vote($tx, $roomId, $room, $playersByUid, $serverState, $votesByUid, $submitted, $now, $pushSys);
                break;
            }

            case 'resolveMalamSilumanVote': {
                yukmain_require_host($senderUid, $room);
                $ms = $room['malamSilumanState'] ?? null;
                if (!$ms || !$serverState) {
                    throw new RuntimeException('Ronde Malam Siluman tidak aktif.');
                }
                if (($room['status'] ?? '') !== 'playing' || ($ms['phase'] ?? '') !== 'day_voting') {
                    break;
                }
                $scopeKey = $currentRoundId . '_d' . $ms['dayNumber'];
                $votesByUid = yukmain_load_submissions($tx, $roomId, 'ms_vote', $scopeKey);
                $result = yukmain_finalize_ms_vote($tx, $roomId, $room, $playersByUid, $serverState, $votesByUid, $ms['submittedVoteUids'] ?? [], $now, $pushSys);
                break;
            }

            case 'submitMalamSilumanHunterShot': {
                $ms = $room['malamSilumanState'] ?? null;
                if (!$ms || !$serverState || ($room['status'] ?? '') !== 'playing' || ($ms['phase'] ?? '') !== 'hunter_revenge' || empty($ms['pendingHunterUid'])) {
                    throw new RuntimeException('Tidak ada fase Tembakan Terakhir Pemburu yang aktif.');
                }
                $skip = !empty($payload['skip']);
                $targetUid = trim((string) ($payload['targetUid'] ?? ''));
                if (!$skip && $targetUid === '') {
                    throw new RuntimeException('Pilih 1 pemain hidup untuk ditembak atau lewati.');
                }
                if (!$skip || $senderUid !== $room['hostUid']) {
                    $actor = yukmain_resolve_actor($senderUid, $payload, $playersByUid);
                    if ($actor['uid'] !== $ms['pendingHunterUid']) {
                        throw new RuntimeException('Hanya Pemburu yang baru gugur yang dapat menembak.', 403);
                    }
                }

                $rolesByUid = $serverState['wolfRolesByUid'] ?? [];
                $namesByUid = $ms['participantNamesByUid'];
                $settings = yukmain_sanitize_malam_siluman_settings($room['malamSilumanSettings'] ?? null);
                $nextLiving = $ms['livingUids'];
                $nextDead = $ms['deadPlayers'];
                $hunterName = $ms['pendingHunterName'] ?? 'Pemburu';

                if (!$skip) {
                    if (!in_array($targetUid, $ms['livingUids'], true)) {
                        throw new RuntimeException('Target tembakan bukan pemain yang masih hidup.');
                    }
                    $targetName = $namesByUid[$targetUid] ?? 'Pemain';
                    $targetRole = $rolesByUid[$targetUid] ?? 'warga';
                    $nextLiving = array_values(array_filter($nextLiving, static fn(string $u): bool => $u !== $targetUid));
                    $nextDead[] = yukmain_build_dead_player(
                        $targetUid,
                        $targetName,
                        'hunter_shot',
                        (int) $ms['dayNumber'],
                        $targetRole,
                        !empty($settings['revealRoleOnDeath'])
                    );
                    $roleMeta = yukmain_ms_role_meta($targetRole);
                    $roleSuffix = !empty($settings['revealRoleOnDeath']) ? " ({$roleMeta['name']})" : '';
                    $hunterSummary = "{$hunterName} menembak {$targetName} dengan Tembakan Terakhir{$roleSuffix}!";
                } else {
                    $hunterSummary = "{$hunterName} menahan Tembakan Terakhirnya.";
                }

                $victory = yukmain_eval_ms_victory($nextLiving, $rolesByUid, $namesByUid);
                if ($victory['winnerTeam'] && $victory['reason']) {
                    $deltas = yukmain_calc_ms_deltas($ms['participantUids'], $nextLiving, $rolesByUid, $victory['winnerTeam'], null);
                    yukmain_apply_score_deltas($tx, $roomId, $playersByUid, $deltas, $now);
                    $reason = "{$hunterSummary} {$victory['reason']}";

                    $room['status'] = 'round_end';
                    $room['currentMatchRounds'] = ((int) ($room['currentMatchRounds'] ?? 0)) + 1;
                    $room['malamSilumanState'] = array_merge($ms, [
                        'phase'              => 'reveal',
                        'livingUids'         => $nextLiving,
                        'deadPlayers'        => $nextDead,
                        'lastHunterSummary'  => $hunterSummary,
                        'pendingHunterUid'   => null,
                        'pendingHunterName'  => null,
                        'hunterTrigger'      => null,
                        'revealedRolesByUid' => $rolesByUid,
                    ]);
                    $room['lastRoundResult'] = [
                        'roundNumber'     => $room['roundNumber'],
                        'winnerTeam'      => $victory['winnerTeam'],
                        'reason'          => $reason,
                        'locationName'    => 'Desa Malam Siluman',
                        'guessedLocation' => null,
                        'spyUids'         => $serverState['spyUids'],
                        'spyNames'        => $serverState['spyNames'],
                        'resolvedAtMs'    => $now,
                        'scoresApplied'   => true,
                    ];
                    $room['updatedAt'] = $now;
                    $pushSys($reason);
                    $result = ['winnerTeam' => $victory['winnerTeam']];
                    break;
                }

                if (($ms['hunterTrigger'] ?? '') === 'night') {
                    $room['malamSilumanState'] = array_merge($ms, [
                        'phase'             => 'day_discussion',
                        'livingUids'        => $nextLiving,
                        'deadPlayers'       => $nextDead,
                        'lastHunterSummary' => $hunterSummary,
                        'pendingHunterUid'  => null,
                        'pendingHunterName' => null,
                        'hunterTrigger'     => null,
                    ]);
                    $room['updatedAt'] = $now;
                    $pushSys("{$hunterSummary} Diskusi Siang #{$ms['dayNumber']} dimulai!");
                    $result = ['phase' => 'day_discussion'];
                    break;
                }

                $nextNight = ((int) $ms['nightNumber']) + 1;
                $room['malamSilumanState'] = array_merge($ms, [
                    'phase'              => 'night',
                    'nightNumber'        => $nextNight,
                    'livingUids'         => $nextLiving,
                    'deadPlayers'        => $nextDead,
                    'submittedNightUids' => [],
                    'submittedVoteUids'  => [],
                    'lastHunterSummary'  => $hunterSummary,
                    'pendingHunterUid'   => null,
                    'pendingHunterName'  => null,
                    'hunterTrigger'      => null,
                ]);
                $room['updatedAt'] = $now;
                $pushSys("{$hunterSummary} Malam #{$nextNight} pun turun...");
                $result = ['phase' => 'night', 'nightNumber' => $nextNight];
                break;
            }

            // ===================== GAME #7: ULAR TANGGA RP =====================
            case 'updateUlarTanggaSettings': {
                yukmain_require_host($senderUid, $room);
                $existing = yukmain_sanitize_ular_tangga_settings($room['ularTanggaSettings'] ?? null);
                $incoming = is_array($payload['settings'] ?? null) ? $payload['settings'] : $payload;
                $existingClasses = is_object($existing['classSelectionByUid'] ?? null)
                    ? []
                    : (is_array($existing['classSelectionByUid'] ?? null) ? $existing['classSelectionByUid'] : []);
                $incomingClasses = is_array($incoming['classSelectionByUid'] ?? null)
                    ? $incoming['classSelectionByUid']
                    : [];
                $merged = array_merge($existing, $incoming, [
                    'classSelectionByUid' => array_merge($existingClasses, $incomingClasses),
                ]);
                $clean = yukmain_sanitize_ular_tangga_settings($merged);
                $room['enabledPacks'] = [$clean['scenarioId']];
                $room['ularTanggaSettings'] = $clean;
                $room['updatedAt'] = $now;
                break;
            }

            case 'selectUlarTanggaClass': {
                if (($room['status'] ?? 'lobby') !== 'lobby') {
                    throw new RuntimeException('Kelas hero hanya bisa dipilih di Lobi sebelum petualangan dimulai.');
                }
                $actor = yukmain_resolve_actor($senderUid, $payload, $playersByUid);
                $rawClass = (string) ($payload['heroClass'] ?? 'acak');
                $allowed = ['acak', 'ksatria', 'pencuri', 'penyihir', 'tabib'];
                $nextClass = in_array($rawClass, $allowed, true) ? $rawClass : 'acak';
                $existing = yukmain_sanitize_ular_tangga_settings($room['ularTanggaSettings'] ?? null);
                $existingClasses = is_object($existing['classSelectionByUid'] ?? null)
                    ? []
                    : (is_array($existing['classSelectionByUid'] ?? null) ? $existing['classSelectionByUid'] : []);
                $existingClasses[$actor['uid']] = $nextClass;
                $existing['classSelectionByUid'] = $existingClasses;
                $room['ularTanggaSettings'] = yukmain_sanitize_ular_tangga_settings($existing);
                $room['updatedAt'] = $now;
                break;
            }

            case 'startUlarTanggaRound': {
                yukmain_require_host($senderUid, $room);
                $settings = yukmain_sanitize_ular_tangga_settings($room['ularTanggaSettings'] ?? null);
                $nextRound = ((int) ($room['roundNumber'] ?? 0)) + 1;
                $roundId = 'r' . $nextRound . '_' . base_convert((string) $now, 10, 36);
                $created = yukmain_ut_create_round($players, $settings, $roundId);

                yukmain_save_round_secrets($tx, $roomId, $roundId, $created['secretsByUid'], $now);
                $scenarioPack = yukmain_ut_scenario_pack((string) $settings['scenarioId']);
                yukmain_save_server_state($tx, $roomId, $roundId, [
                    'roundId'      => $roundId,
                    'roundNumber'  => $nextRound,
                    'locationName' => $scenarioPack['name'],
                    'spyUids'      => [],
                    'spyNames'     => [],
                    'createdAtMs'  => $now,
                ], $now);

                $room['status'] = 'playing';
                $room['roundNumber'] = $nextRound;
                $room['currentRoundId'] = $roundId;
                $room['enabledPacks'] = [$settings['scenarioId']];
                $room['ularTanggaSettings'] = $settings;
                $room['ularTanggaState'] = $created['state'];
                $room['lastRoundResult'] = null;
                $room['updatedAt'] = $now;

                $pushSys($created['state']['eventLog'][0] ?? 'Petualangan Ular Tangga RP dimulai!');
                $result = ['roundId' => $roundId, 'currentTurnUid' => $created['state']['currentTurnUid']];
                break;
            }

            case 'useUlarTanggaSkill': {
                $uts = $room['ularTanggaState'] ?? null;
                if (($room['status'] ?? 'lobby') !== 'playing' || !is_array($uts)) {
                    throw new RuntimeException('Petualangan belum aktif.');
                }
                $actor = yukmain_resolve_actor($senderUid, $payload, $playersByUid);
                $targetUid = is_string($payload['targetUid'] ?? null) && $payload['targetUid'] !== ''
                    ? $payload['targetUid']
                    : null;
                $res = yukmain_ut_apply_skill($uts, $actor['uid'], $targetUid);
                $room['ularTanggaState'] = $res['state'];
                $room['updatedAt'] = $now;
                $pushSys($res['message']);
                $result = ['message' => $res['message']];
                break;
            }

            case 'useUlarTanggaItem': {
                $uts = $room['ularTanggaState'] ?? null;
                if (($room['status'] ?? 'lobby') !== 'playing' || !is_array($uts)) {
                    throw new RuntimeException('Petualangan belum aktif.');
                }
                $actor = yukmain_resolve_actor($senderUid, $payload, $playersByUid);
                $secret = yukmain_load_round_secret($tx, $roomId, $currentRoundId, $actor['uid']) ?? [];
                $actorBag = is_array($secret['ularBag'] ?? null) ? $secret['ularBag'] : [];
                $itemId = (string) ($payload['itemId'] ?? '');
                $targetUid = is_string($payload['targetUid'] ?? null) && $payload['targetUid'] !== ''
                    ? $payload['targetUid']
                    : null;

                $res = yukmain_ut_apply_bag_item($uts, $actor['uid'], $actorBag, $itemId, $targetUid);
                $secret['ularBag'] = $res['nextBag'];
                yukmain_save_round_secret_single($tx, $roomId, $currentRoundId, $actor['uid'], $secret, $now);

                $room['ularTanggaState'] = $res['state'];
                $room['updatedAt'] = $now;
                $pushSys($res['message']);
                $result = ['message' => $res['message']];
                break;
            }

            case 'rollUlarTanggaDice': {
                $uts = $room['ularTanggaState'] ?? null;
                if (($room['status'] ?? 'lobby') !== 'playing' || !is_array($uts)) {
                    throw new RuntimeException('Petualangan belum aktif.');
                }
                $actor = yukmain_resolve_actor($senderUid, $payload, $playersByUid);
                $secret = yukmain_load_round_secret($tx, $roomId, $currentRoundId, $actor['uid']) ?? [];
                $actorBag = is_array($secret['ularBag'] ?? null) ? $secret['ularBag'] : [];

                $brbSet = [];
                foreach ($players as $p) {
                    if (!empty($p['isBrb'])) {
                        $brbSet[$p['uid']] = true;
                    }
                }

                $res = yukmain_ut_roll_dice_and_move($uts, $actor['uid'], $actorBag, $brbSet);
                $secret['ularBag'] = $res['nextBag'];
                yukmain_save_round_secret_single($tx, $roomId, $currentRoundId, $actor['uid'], $secret, $now);

                if (!empty($res['finished'])) {
                    $deltas = yukmain_ut_score_deltas($res['state']);
                    yukmain_apply_score_deltas($tx, $roomId, $playersByUid, $deltas, $now);
                    $scenarioName = yukmain_ut_scenario_pack((string) ($res['state']['scenarioId'] ?? 'menara_nusantara'))['name'];
                    $winUid = (string) ($res['state']['winnerUid'] ?? $actor['uid']);
                    $winName = (string) ($res['state']['winnerName'] ?? $actor['displayName']);
                    $roundResult = [
                        'roundNumber'     => (int) ($room['roundNumber'] ?? 1),
                        'winnerTeam'      => 'petualang',
                        'reason'          => $res['message'],
                        'locationName'    => $scenarioName,
                        'guessedLocation' => null,
                        'spyUids'         => [$winUid],
                        'spyNames'        => [$winName],
                        'resolvedAtMs'    => $now,
                        'scoresApplied'   => true,
                    ];
                    $room['status'] = 'round_end';
                    $room['currentMatchRounds'] = ((int) ($room['currentMatchRounds'] ?? 0)) + 1;
                    $room['ularTanggaState'] = $res['state'];
                    $room['lastRoundResult'] = $roundResult;
                    $room['updatedAt'] = $now;
                    $pushSys($res['message']);
                    $result = ['finished' => true, 'message' => $res['message']];
                    break;
                }

                $room['ularTanggaState'] = $res['state'];
                $room['updatedAt'] = $now;
                $pushSys($res['message']);
                $result = ['finished' => false, 'message' => $res['message']];
                break;
            }

            case 'resolveUlarTanggaEncounter': {
                $uts = $room['ularTanggaState'] ?? null;
                if (($room['status'] ?? 'lobby') !== 'playing' || !is_array($uts)) {
                    throw new RuntimeException('Petualangan belum aktif.');
                }
                $actor = yukmain_resolve_actor($senderUid, $payload, $playersByUid);
                $secret = yukmain_load_round_secret($tx, $roomId, $currentRoundId, $actor['uid']) ?? [];
                $actorBag = is_array($secret['ularBag'] ?? null) ? $secret['ularBag'] : [];

                $brbSet = [];
                foreach ($players as $p) {
                    if (!empty($p['isBrb'])) {
                        $brbSet[$p['uid']] = true;
                    }
                }

                $decision = in_array($payload['decision'] ?? '', ['attack', 'buy', 'skip'], true)
                    ? (string) $payload['decision']
                    : 'skip';
                $buyItemId = is_string($payload['buyItemId'] ?? null) && $payload['buyItemId'] !== ''
                    ? (string) $payload['buyItemId']
                    : null;

                $res = yukmain_ut_resolve_encounter($uts, $actor['uid'], $actorBag, $decision, $buyItemId, $brbSet);
                $secret['ularBag'] = $res['nextBag'];
                yukmain_save_round_secret_single($tx, $roomId, $currentRoundId, $actor['uid'], $secret, $now);

                if (!empty($res['finished'])) {
                    $deltas = yukmain_ut_score_deltas($res['state']);
                    yukmain_apply_score_deltas($tx, $roomId, $playersByUid, $deltas, $now);
                    $scenarioName = yukmain_ut_scenario_pack((string) ($res['state']['scenarioId'] ?? 'menara_nusantara'))['name'];
                    $winUid = (string) ($res['state']['winnerUid'] ?? $actor['uid']);
                    $winName = (string) ($res['state']['winnerName'] ?? $actor['displayName']);
                    $roundResult = [
                        'roundNumber'     => (int) ($room['roundNumber'] ?? 1),
                        'winnerTeam'      => 'petualang',
                        'reason'          => $res['message'],
                        'locationName'    => $scenarioName,
                        'guessedLocation' => null,
                        'spyUids'         => [$winUid],
                        'spyNames'        => [$winName],
                        'resolvedAtMs'    => $now,
                        'scoresApplied'   => true,
                    ];
                    $room['status'] = 'round_end';
                    $room['currentMatchRounds'] = ((int) ($room['currentMatchRounds'] ?? 0)) + 1;
                    $room['ularTanggaState'] = $res['state'];
                    $room['lastRoundResult'] = $roundResult;
                    $room['updatedAt'] = $now;
                    $pushSys($res['message']);
                    $result = ['finished' => true, 'message' => $res['message']];
                    break;
                }

                $room['ularTanggaState'] = $res['state'];
                $room['updatedAt'] = $now;
                $pushSys($res['message']);
                $result = ['finished' => false, 'message' => $res['message']];
                break;
            }

            // ===================== GAME #8: CUMA BERCANDA =====================
            case 'updateCumaBercandaSettings': {
                yukmain_require_host($senderUid, $room);
                $rawPacks = is_array($payload['enabledPacks'] ?? null)
                    ? $payload['enabledPacks']
                    : ['tongkrongan', 'kantor_kampus'];
                $cleanPacks = [];
                foreach ($rawPacks as $pk) {
                    $cleanPacks[] = (string) $pk;
                    if (count($cleanPacks) >= 10) break;
                }
                $customPrompts = $room['customBercandaPrompts'] ?? [];
                if (is_array($payload['customPrompts'] ?? null)) {
                    $customPrompts = [];
                    foreach ($payload['customPrompts'] as $idx => $rawPrompt) {
                        $clean = yukmain_sanitize_custom_bercanda_prompt($rawPrompt, (int) $idx);
                        if ($clean !== null) {
                            $customPrompts[] = $clean;
                        }
                        if (count($customPrompts) >= 30) break;
                    }
                }
                $customCards = [];
                if (is_array($payload['customCards'] ?? null)) {
                    foreach ($payload['customCards'] as $idx => $rawCard) {
                        $clean = yukmain_sanitize_custom_bercanda_card($rawCard, (int) $idx);
                        if ($clean !== null) {
                            $customCards[] = $clean;
                        }
                        if (count($customCards) >= 30) break;
                    }
                }
                $settings = yukmain_sanitize_cuma_bercanda_settings(
                    $payload['settings'] ?? ($room['cumaBercandaSettings'] ?? null)
                );
                $room['enabledPacks'] = !empty($cleanPacks) ? $cleanPacks : ['tongkrongan'];
                $room['customBercandaPrompts'] = $customPrompts;
                $room['customBercandaCards'] = $customCards;
                $room['cumaBercandaSettings'] = $settings;
                $room['updatedAt'] = $now;
                break;
            }

            case 'startCumaBercandaRound': {
                yukmain_require_host($senderUid, $room);
                if (($room['gameType'] ?? '') !== 'cuma_bercanda') {
                    throw new RuntimeException('Ruangan ini bukan permainan Cuma Bercanda.');
                }
                $nextRoundNum = ((int) ($room['roundNumber'] ?? 0)) + 1;
                $roundId = 'r_' . $nextRoundNum . '_' . $now;
                $prevCb = $room['cumaBercandaState'] ?? null;

                $deal = yukmain_create_cuma_bercanda_round(
                    $players,
                    $nextRoundNum,
                    $room['enabledPacks'] ?? ['tongkrongan', 'kantor_kampus'],
                    $room['customBercandaPrompts'] ?? [],
                    $room['customBercandaCards'] ?? [],
                    $room['cumaBercandaSettings'] ?? null,
                    $prevCb ? ($serverState['bercandaHandsByUid'] ?? null) : null,
                    $prevCb ? ($serverState['bercandaPromptDeckIds'] ?? null) : null,
                    $prevCb ? ($serverState['bercandaWordDeckIds'] ?? null) : null,
                    $prevCb ? ($prevCb['goldenUsedByUid'] ?? []) : [],
                    $roundId,
                    $now
                );

                yukmain_save_round_secrets($tx, $roomId, $roundId, $deal['secretsByUid'], $now);
                yukmain_save_server_state($tx, $roomId, $roundId, $deal['serverState'], $now);

                $room['status'] = 'playing';
                $room['roundNumber'] = $nextRoundNum;
                $room['currentRoundId'] = $roundId;
                $room['activeVote'] = null;
                $room['pendingSpyGuess'] = null;
                $room['lastRoundResult'] = null;
                $room['cumaBercandaState'] = $deal['cumaBercandaState'];
                $room['updatedAt'] = $now;

                $pushSys("Ronde #{$nextRoundNum} Cuma Bercanda dimulai! Kartu Soal rumpang terbuka di semua layar—lengkapi dengan kartu kata atau DIY!");
                $result = ['roundId' => $roundId, 'roundNumber' => $nextRoundNum];
                break;
            }

            case 'mulliganCumaBercandaHand': {
                $actor = yukmain_resolve_actor($senderUid, $payload, $playersByUid);
                if (($room['status'] ?? '') !== 'playing' || empty($room['cumaBercandaState'])) {
                    throw new RuntimeException('Tidak ada ronde Cuma Bercanda yang aktif.');
                }
                $cb = $room['cumaBercandaState'];
                $cardIds = is_array($payload['cardIds'] ?? null) ? $payload['cardIds'] : [];
                $actorSecret = yukmain_load_round_secret($tx, $roomId, $currentRoundId, $actor['uid']) ?? [];
                $currentHand = is_array($actorSecret['bercandaHand'] ?? null)
                    ? $actorSecret['bercandaHand']
                    : (is_array($serverState['bercandaHandsByUid'][$actor['uid']] ?? null)
                        ? $serverState['bercandaHandsByUid'][$actor['uid']]
                        : []);

                $res = yukmain_mulligan_bercanda_cards(
                    $cb,
                    $actor['uid'],
                    $cardIds,
                    $currentHand,
                    $room['enabledPacks'] ?? ['tongkrongan', 'kantor_kampus'],
                    $room['customBercandaCards'] ?? [],
                    is_array($serverState['bercandaWordDeckIds'] ?? null) ? $serverState['bercandaWordDeckIds'] : []
                );

                if (is_array($serverState)) {
                    $serverState['bercandaHandsByUid'][$actor['uid']] = $res['nextHand'];
                    $serverState['bercandaWordDeckIds'] = $res['nextWordDeckIds'];
                    yukmain_save_server_state($tx, $roomId, $currentRoundId, $serverState, $now);
                }
                if (!empty($actorSecret)) {
                    $actorSecret['bercandaHand'] = $res['nextHand'];
                    yukmain_save_round_secret_single($tx, $roomId, $currentRoundId, $actor['uid'], $actorSecret, $now);
                }

                $cb['mulliganUsedUids'] = $res['nextMulliganUsedUids'];
                $room['cumaBercandaState'] = $cb;
                $room['updatedAt'] = $now;
                $result = ['swappedCount' => $res['swappedCount']];
                break;
            }

            case 'submitCumaBercandaCard': {
                $actor = yukmain_resolve_actor($senderUid, $payload, $playersByUid);
                if (($room['status'] ?? '') !== 'playing' || empty($room['cumaBercandaState'])) {
                    throw new RuntimeException('Tidak ada ronde Cuma Bercanda yang aktif.');
                }
                $cb = $room['cumaBercandaState'];
                $cardId = (string) ($payload['cardId'] ?? '');
                $customText = (string) ($payload['customText'] ?? '');
                $actorSecret = yukmain_load_round_secret($tx, $roomId, $currentRoundId, $actor['uid']) ?? [];
                $currentHand = is_array($actorSecret['bercandaHand'] ?? null)
                    ? $actorSecret['bercandaHand']
                    : (is_array($serverState['bercandaHandsByUid'][$actor['uid']] ?? null)
                        ? $serverState['bercandaHandsByUid'][$actor['uid']]
                        : []);

                $res = yukmain_submit_bercanda_answer($cb, $actor['uid'], $cardId, $customText, $currentHand);

                if (is_array($serverState)) {
                    $serverState['bercandaHandsByUid'][$actor['uid']] = $res['nextHand'];
                    yukmain_save_server_state($tx, $roomId, $currentRoundId, $serverState, $now);
                }
                if (!empty($actorSecret)) {
                    $actorSecret['bercandaHand'] = $res['nextHand'];
                    $actorSecret['bercandaSubmittedCardId'] = $res['chosenCard']['id'];
                    yukmain_save_round_secret_single($tx, $roomId, $currentRoundId, $actor['uid'], $actorSecret, $now);
                }

                yukmain_save_submission($tx, $roomId, 'bercanda_pick', $currentRoundId, $actor['uid'], $res['chosenCard'], $now);
                $cb['submittedUids'] = $res['nextSubmittedUids'];

                if (!empty($res['allSubmitted'])) {
                    $result = yukmain_enter_cuma_bercanda_voting($tx, $roomId, $currentRoundId, $room, $serverState, $cb, $now, $pushSys);
                    break;
                }

                $room['cumaBercandaState'] = $cb;
                $room['updatedAt'] = $now;
                $result = ['allSubmitted' => false];
                break;
            }

            case 'advanceCumaBercandaToVoting': {
                yukmain_require_host($senderUid, $room);
                if (($room['status'] ?? '') !== 'playing' || empty($room['cumaBercandaState'])) {
                    throw new RuntimeException('Tidak ada ronde Cuma Bercanda yang aktif.');
                }
                $cb = $room['cumaBercandaState'];
                if (($cb['phase'] ?? '') !== 'picking') {
                    throw new RuntimeException('Fase pemilihan kartu sudah berakhir.');
                }
                $result = yukmain_enter_cuma_bercanda_voting($tx, $roomId, $currentRoundId, $room, $serverState, $cb, $now, $pushSys);
                break;
            }

            case 'castCumaBercandaUpvote': {
                $actor = yukmain_resolve_actor($senderUid, $payload, $playersByUid);
                if (($room['status'] ?? '') !== 'playing' || empty($room['cumaBercandaState'])) {
                    throw new RuntimeException('Tidak ada sesi voting Cuma Bercanda yang aktif.');
                }
                $cb = $room['cumaBercandaState'];
                $kind = (string) ($payload['kind'] ?? 'standard');
                $targetEntryId = isset($payload['targetEntryId']) && is_string($payload['targetEntryId']) && $payload['targetEntryId'] !== ''
                    ? $payload['targetEntryId']
                    : null;
                $entriesMeta = is_array($serverState['bercandaEntriesMeta'] ?? null)
                    ? $serverState['bercandaEntriesMeta']
                    : [];

                $castRes = yukmain_cast_bercanda_upvote(
                    $cb,
                    $entriesMeta,
                    $actor['uid'],
                    $actor['displayName'],
                    $kind,
                    $targetEntryId
                );

                if (!empty($castRes['allParticipantsVoted'])) {
                    $result = yukmain_finalize_cuma_bercanda_reveal_php($tx, $roomId, $playersByUid, $room, $serverState, $castRes['nextState'], $now, $pushSys);
                    break;
                }

                $room['cumaBercandaState'] = $castRes['nextState'];
                $room['updatedAt'] = $now;
                $result = ['revealed' => false];
                break;
            }

            case 'revealCumaBercandaRound': {
                yukmain_require_host($senderUid, $room);
                if (($room['status'] ?? '') !== 'playing' || empty($room['cumaBercandaState'])) {
                    throw new RuntimeException('Tidak ada ronde Cuma Bercanda yang aktif.');
                }
                $cb = $room['cumaBercandaState'];
                if (($cb['phase'] ?? '') !== 'voting') {
                    throw new RuntimeException('Buka hasil upvote hanya bisa dilakukan pada fase voting.');
                }
                $result = yukmain_finalize_cuma_bercanda_reveal_php($tx, $roomId, $playersByUid, $room, $serverState, $cb, $now, $pushSys);
                break;
            }

            // ===================== GAME #9: MEJA PEMBOHONG =====================
            case 'updateMejaPembohongSettings': {
                yukmain_require_host($senderUid, $room);
                $settings = yukmain_sanitize_meja_pembohong_settings(
                    $payload['settings'] ?? ($room['mejaPembohongSettings'] ?? null)
                );
                $room['mejaPembohongSettings'] = $settings;
                $room['updatedAt'] = $now;
                break;
            }

            case 'startMejaPembohongRound': {
                yukmain_require_host($senderUid, $room);
                if (($room['gameType'] ?? '') !== 'meja_pembohong') {
                    throw new RuntimeException('Ruang tidak disetel untuk Meja Pembohong.');
                }
                $nextRoundNum = ((int) ($room['roundNumber'] ?? 0)) + 1;
                $roundId = "r_{$now}_{$nextRoundNum}";
                $deal = yukmain_deal_meja_pembohong_round(
                    $roundId,
                    $nextRoundNum,
                    $players,
                    $room['mejaPembohongSettings'] ?? null,
                    $now
                );

                yukmain_save_server_state($tx, $roomId, $roundId, $deal['serverState'], $now);
                yukmain_save_round_secrets($tx, $roomId, $roundId, $deal['playerSecrets'], $now);

                $room['status'] = 'playing';
                $room['roundNumber'] = $nextRoundNum;
                $room['currentRoundId'] = $roundId;
                $room['roundEndsAtMs'] = 0;
                $room['firstSpeakerUid'] = $deal['mejaPembohongState']['currentTurnUid'];
                $room['mejaPembohongState'] = $deal['mejaPembohongState'];
                $room['activeVote'] = null;
                $room['pendingSpyGuess'] = null;
                $room['lastRoundResult'] = null;
                $room['updatedAt'] = $now;

                $deckId = (string) ($deal['mejaPembohongState']['deckId'] ?? 'kartu_remi');
                $rankUpper = mb_strtoupper(yukmain_meja_rank_label($deal['mejaPembohongState']['tableRank'], $deckId), 'UTF-8');
                $pushSys("Meja Pembohong Ronde #{$nextRoundNum} dimulai! Meja: {$rankUpper} · Giliran: {$deal['mejaPembohongState']['currentTurnName']}.");
                $result = ['roundId' => $roundId, 'roundNumber' => $nextRoundNum];
                break;
            }

            case 'playMejaPembohongCards': {
                $actor = yukmain_resolve_actor($senderUid, $payload, $playersByUid);
                $actorUid = $actor['uid'];
                if (($room['status'] ?? '') !== 'playing' || empty($room['mejaPembohongState']) || !is_array($serverState)) {
                    throw new RuntimeException('Tidak ada ronde Meja Pembohong yang aktif.');
                }
                $rawIds = is_array($payload['cardIds'] ?? null) ? $payload['cardIds'] : [];
                $hasExpected = array_key_exists('expectedClaimId', $payload);
                $expectedClaimId = $hasExpected
                    ? ($payload['expectedClaimId'] === null ? null : (string) $payload['expectedClaimId'])
                    : false;
                $claimId = 'cl_' . $now . '_' . yukmain_random_hex(2);
                $res = yukmain_play_meja_cards(
                    $room['mejaPembohongState'],
                    $serverState['mejaHandsByUid'] ?? [],
                    $actorUid,
                    $rawIds,
                    $claimId,
                    $hasExpected,
                    $expectedClaimId === false ? null : $expectedClaimId
                );

                $serverState['mejaHandsByUid'] = $res['nextHandsByUid'];
                $serverState['mejaPendingClaimCards'] = $res['playedCards'];
                yukmain_save_server_state($tx, $roomId, $currentRoundId, $serverState, $now);

                $sec = yukmain_load_round_secret($tx, $roomId, $currentRoundId, $actorUid);
                if (is_array($sec)) {
                    $sec['mejaHand'] = $res['nextHandsByUid'][$actorUid] ?? [];
                    yukmain_save_round_secret_single($tx, $roomId, $currentRoundId, $actorUid, $sec, $now);
                }

                $room['mejaPembohongState'] = $res['nextState'];
                $room['updatedAt'] = $now;
                $result = [
                    'pileCardCount' => $res['nextState']['pileCardCount'],
                    'nextTurnUid'   => $res['nextState']['currentTurnUid'],
                ];
                break;
            }

            case 'callMejaPembohongLiar': {
                $actor = yukmain_resolve_actor($senderUid, $payload, $playersByUid);
                $actorUid = $actor['uid'];
                if (($room['status'] ?? '') !== 'playing' || empty($room['mejaPembohongState']) || !is_array($serverState)) {
                    throw new RuntimeException('Tidak ada ronde Meja Pembohong yang aktif.');
                }

                $scoresByUid = [];
                foreach ($players as $p) {
                    $scoresByUid[$p['uid']] = (int) ($p['score'] ?? 0);
                }
                $expectedClaimId = isset($payload['expectedClaimId']) && $payload['expectedClaimId'] !== null
                    ? (string) $payload['expectedClaimId']
                    : null;

                $res = yukmain_resolve_meja_challenge(
                    $room['mejaPembohongState'],
                    $actorUid,
                    $serverState['mejaPendingClaimCards'] ?? [],
                    $serverState['mejaTrapSlotByUid'] ?? [],
                    $scoresByUid,
                    (int) ($room['roundNumber'] ?? 1),
                    $now,
                    $expectedClaimId
                );

                yukmain_apply_score_deltas($tx, $roomId, $playersByUid, $res['scoreDeltas'], $now);
                $serverState['mejaPendingClaimCards'] = [];
                yukmain_save_server_state($tx, $roomId, $currentRoundId, $serverState, $now);

                if (!empty($res['matchFinished'])) {
                    $room['status'] = 'round_end';
                    $room['currentMatchRounds'] = ((int) ($room['currentMatchRounds'] ?? 0)) + 1;
                    $room['lastRoundResult'] = $res['roundResult'];
                }
                $room['mejaPembohongState'] = $res['nextState'];
                $room['updatedAt'] = $now;
                $pushSys($res['challengeReveal']['summary']);
                $result = [
                    'wasLie'        => $res['challengeReveal']['wasLie'],
                    'hitBullet'     => $res['challengeReveal']['hitBullet'],
                    'matchFinished' => $res['matchFinished'],
                ];
                break;
            }

            case 'nextMejaPembohongSubRound': {
                if (($room['status'] ?? '') !== 'playing' || empty($room['mejaPembohongState']) || !is_array($serverState)) {
                    throw new RuntimeException('Tidak ada ronde Meja Pembohong yang aktif.');
                }
                $mp = $room['mejaPembohongState'];
                $currUid = (string) ($mp['currentTurnUid'] ?? '');
                $canAcceptEmpty =
                    (($mp['phase'] ?? '') === 'playing') &&
                    ((int) ($mp['handCountByUid'][$currUid] ?? 0) === 0) &&
                    ($senderUid === ($room['hostUid'] ?? '') || yukmain_owns_seat($senderUid, $currUid, $playersByUid));

                if (($mp['phase'] ?? '') === 'challenge_reveal') {
                    yukmain_require_host($senderUid, $room);
                } elseif (!$canAcceptEmpty) {
                    throw new RuntimeException('Belum saatnya membagikan tangan kartu baru.');
                }

                $nextSub = yukmain_start_next_meja_sub_round($mp);
                if (!empty($nextSub['matchFinished'])) {
                    $scoresByUid = [];
                    foreach ($players as $p) {
                        $scoresByUid[$p['uid']] = (int) ($p['score'] ?? 0);
                    }
                    $leaders = yukmain_meja_compute_leaders(
                        $mp['participantUids'] ?? [],
                        $mp['participantNamesByUid'] ?? [],
                        $scoresByUid
                    );
                    $champText = !empty($leaders['winnerNames']) ? implode(' & ', $leaders['winnerNames']) : 'Juara';
                    $reason = "Meja Pembohong selesai! Pemenang: {$champText}.";
                    $tableLabel = yukmain_meja_rank_label(
                        (string) ($mp['tableRank'] ?? 'raja'),
                        (string) ($mp['deckId'] ?? 'kartu_remi')
                    );

                    $room['status'] = 'round_end';
                    $room['currentMatchRounds'] = ((int) ($room['currentMatchRounds'] ?? 0)) + 1;
                    $room['mejaPembohongState'] = array_merge($nextSub['nextState'], [
                        'phase'       => 'reveal',
                        'winnerUids'  => $leaders['winnerUids'],
                        'winnerNames' => $leaders['winnerNames'],
                    ]);
                    $room['lastRoundResult'] = [
                        'roundNumber'     => (int) ($room['roundNumber'] ?? 1),
                        'winnerTeam'      => 'pembohong',
                        'reason'          => $reason,
                        'locationName'    => "Meja {$tableLabel}",
                        'guessedLocation' => null,
                        'spyUids'         => $leaders['winnerUids'],
                        'spyNames'        => $leaders['winnerNames'],
                        'resolvedAtMs'    => $now,
                        'scoresApplied'   => true,
                    ];
                    $room['updatedAt'] = $now;
                    $pushSys($reason);
                    $result = ['matchFinished' => true];
                    break;
                }

                $serverState['mejaHandsByUid'] = $nextSub['nextHandsByUid'];
                $serverState['mejaPendingClaimCards'] = [];
                yukmain_save_server_state($tx, $roomId, $currentRoundId, $serverState, $now);

                foreach (($mp['participantUids'] ?? []) as $uid) {
                    $sec = yukmain_load_round_secret($tx, $roomId, $currentRoundId, (string) $uid);
                    if (is_array($sec)) {
                        $sec['mejaHand'] = $nextSub['nextHandsByUid'][$uid] ?? [];
                        yukmain_save_round_secret_single($tx, $roomId, $currentRoundId, (string) $uid, $sec, $now);
                    }
                }

                $room['mejaPembohongState'] = $nextSub['nextState'];
                $room['updatedAt'] = $now;
                $nextDeckId = (string) ($nextSub['nextState']['deckId'] ?? ($mp['deckId'] ?? 'kartu_remi'));
                $rankUpper = mb_strtoupper(yukmain_meja_rank_label($nextSub['nextState']['tableRank'], $nextDeckId), 'UTF-8');
                $pushSys("Tangan #{$nextSub['nextState']['subRoundNumber']} dibuka! Meja: {$rankUpper} · Giliran: {$nextSub['nextState']['currentTurnName']}.");
                $result = [
                    'subRoundNumber' => $nextSub['nextState']['subRoundNumber'],
                    'matchFinished'  => false,
                ];
                break;
            }

            // ===================== GAME #10: BOS KAKI LIMA =====================
            case 'updateBosKakiLimaSettings': {
                yukmain_require_host($senderUid, $room);
                $existing = yukmain_sanitize_bos_kaki_lima_settings($room['bosKakiLimaSettings'] ?? null);
                $incoming = is_array($payload['settings'] ?? null) ? $payload['settings'] : $payload;
                $existingPawns = is_object($existing['pawnSelectionByUid'] ?? null)
                    ? []
                    : (is_array($existing['pawnSelectionByUid'] ?? null) ? $existing['pawnSelectionByUid'] : []);
                $incomingPawns = is_array($incoming['pawnSelectionByUid'] ?? null)
                    ? $incoming['pawnSelectionByUid']
                    : null;
                $merged = array_merge($existing, $incoming, [
                    'pawnSelectionByUid' => $incomingPawns !== null
                        ? array_merge($existingPawns, $incomingPawns)
                        : $existingPawns,
                ]);
                $room['bosKakiLimaSettings'] = yukmain_sanitize_bos_kaki_lima_settings($merged);
                $room['updatedAt'] = $now;
                break;
            }

            case 'selectBosKakiLimaPawn': {
                if (($room['status'] ?? 'lobby') !== 'lobby') {
                    throw new RuntimeException('Karakter pion hanya bisa dipilih di Lobi sebelum Tahun 1 dimulai.');
                }
                $actor = yukmain_resolve_actor($senderUid, $payload, $playersByUid);
                $rawPawn = (string) ($payload['pawnId'] ?? 'acak');
                $allowed = ['acak', 'bakso', 'kopi', 'padang', 'martabak', 'jamu', 'sate'];
                $nextPawn = in_array($rawPawn, $allowed, true) ? $rawPawn : 'acak';
                $existing = yukmain_sanitize_bos_kaki_lima_settings($room['bosKakiLimaSettings'] ?? null);
                $existingPawns = is_object($existing['pawnSelectionByUid'] ?? null)
                    ? []
                    : (is_array($existing['pawnSelectionByUid'] ?? null) ? $existing['pawnSelectionByUid'] : []);
                $existingPawns[$actor['uid']] = $nextPawn;
                $existing['pawnSelectionByUid'] = $existingPawns;
                $room['bosKakiLimaSettings'] = yukmain_sanitize_bos_kaki_lima_settings($existing);
                $room['updatedAt'] = $now;
                break;
            }

            case 'startBosKakiLimaRound': {
                yukmain_require_host($senderUid, $room);
                if (($room['gameType'] ?? '') !== 'bos_kaki_lima') {
                    throw new RuntimeException('Ruang tidak disetel untuk Bos Kaki Lima.');
                }
                $nextRoundNum = ((int) ($room['roundNumber'] ?? 0)) + 1;
                $roundId = "r_{$now}_{$nextRoundNum}";
                $settings = yukmain_sanitize_bos_kaki_lima_settings($room['bosKakiLimaSettings'] ?? null);
                $bosState = yukmain_bos_create_match($players, $settings);

                yukmain_save_server_state($tx, $roomId, $roundId, [
                    'roundId'      => $roundId,
                    'roundNumber'  => $nextRoundNum,
                    'locationName' => 'Papan Nusantara Bos Kaki Lima',
                    'spyUids'      => [],
                    'spyNames'     => [],
                    'createdAtMs'  => $now,
                ], $now);

                $room['status'] = 'playing';
                $room['roundNumber'] = $nextRoundNum;
                $room['currentRoundId'] = $roundId;
                $room['roundEndsAtMs'] = 0;
                $room['firstSpeakerUid'] = $bosState['currentTurnUid'];
                $room['bosKakiLimaSettings'] = $settings;
                $room['bosKakiLimaState'] = $bosState;
                $room['activeVote'] = null;
                $room['pendingSpyGuess'] = null;
                $room['lastRoundResult'] = null;
                $room['updatedAt'] = $now;

                $pushSys("Bos Kaki Lima dimulai! Tahun 1 · Giliran pertama: {$bosState['currentTurnName']}.");
                $result = ['roundId' => $roundId, 'roundNumber' => $nextRoundNum];
                break;
            }

            case 'rollBosKakiLimaDice': {
                $actor = yukmain_resolve_actor($senderUid, $payload, $playersByUid);
                if (($room['status'] ?? '') !== 'playing' || empty($room['bosKakiLimaState'])) {
                    throw new RuntimeException('Permainan Bos Kaki Lima belum dimulai.');
                }
                $nextState = yukmain_bos_roll_turn($room['bosKakiLimaState'], $actor['uid']);
                $room['bosKakiLimaState'] = $nextState;
                $room['updatedAt'] = $now;
                yukmain_finalize_bos_if_game_over($tx, $roomId, $room, $playersByUid, $nextState, $now, $pushSys);
                $result = ['phase' => $nextState['phase'], 'currentYear' => $nextState['currentYear']];
                break;
            }

            case 'decideBosKakiLimaTile': {
                $actor = yukmain_resolve_actor($senderUid, $payload, $playersByUid);
                if (($room['status'] ?? '') !== 'playing' || empty($room['bosKakiLimaState'])) {
                    throw new RuntimeException('Permainan Bos Kaki Lima belum dimulai.');
                }
                $decision = (($payload['decision'] ?? '') === 'buy') ? 'buy' : 'auction';
                $nextState = yukmain_bos_decide_tile($room['bosKakiLimaState'], $actor['uid'], $decision);
                $room['bosKakiLimaState'] = $nextState;
                $room['updatedAt'] = $now;
                yukmain_finalize_bos_if_game_over($tx, $roomId, $room, $playersByUid, $nextState, $now, $pushSys);
                $result = ['phase' => $nextState['phase']];
                break;
            }

            case 'submitBosKakiLimaAuctionBid': {
                $actor = yukmain_resolve_actor($senderUid, $payload, $playersByUid);
                if (($room['status'] ?? '') !== 'playing' || empty($room['bosKakiLimaState'])) {
                    throw new RuntimeException('Permainan Bos Kaki Lima belum dimulai.');
                }
                $bidAction = (($payload['bidAction'] ?? '') === 'bid') ? 'bid' : 'pass';
                $amount = isset($payload['amount']) ? (int) round((float) $payload['amount']) : null;
                $nextState = yukmain_bos_submit_property_auction_bid($room['bosKakiLimaState'], $actor['uid'], $bidAction, $amount);
                $room['bosKakiLimaState'] = $nextState;
                $room['updatedAt'] = $now;
                yukmain_finalize_bos_if_game_over($tx, $roomId, $room, $playersByUid, $nextState, $now, $pushSys);
                $result = ['phase' => $nextState['phase']];
                break;
            }

            case 'resolveBosKakiLimaDetention': {
                $actor = yukmain_resolve_actor($senderUid, $payload, $playersByUid);
                if (($room['status'] ?? '') !== 'playing' || empty($room['bosKakiLimaState'])) {
                    throw new RuntimeException('Permainan Bos Kaki Lima belum dimulai.');
                }
                $allowed = ['skip_year', 'pay_fine', 'use_cucu_presiden', 'use_tahanan_rumah', 'try_double'];
                $choice = in_array($payload['choice'] ?? '', $allowed, true) ? (string) $payload['choice'] : 'skip_year';
                $nextState = yukmain_bos_resolve_detention($room['bosKakiLimaState'], $actor['uid'], $choice);
                $room['bosKakiLimaState'] = $nextState;
                $room['updatedAt'] = $now;
                yukmain_finalize_bos_if_game_over($tx, $roomId, $room, $playersByUid, $nextState, $now, $pushSys);
                $result = ['phase' => $nextState['phase']];
                break;
            }

            case 'chooseBosKakiLimaSakti': {
                $actor = yukmain_resolve_actor($senderUid, $payload, $playersByUid);
                if (($room['status'] ?? '') !== 'playing' || empty($room['bosKakiLimaState'])) {
                    throw new RuntimeException('Permainan Bos Kaki Lima belum dimulai.');
                }
                $keep = (($payload['keep'] ?? '') === 'drawn') ? 'drawn' : 'existing';
                $nextState = yukmain_bos_choose_sakti_card($room['bosKakiLimaState'], $actor['uid'], $keep);
                $room['bosKakiLimaState'] = $nextState;
                $room['updatedAt'] = $now;
                yukmain_finalize_bos_if_game_over($tx, $roomId, $room, $playersByUid, $nextState, $now, $pushSys);
                $result = ['phase' => $nextState['phase']];
                break;
            }

            case 'submitBosKakiLimaSaktiBid': {
                $actor = yukmain_resolve_actor($senderUid, $payload, $playersByUid);
                if (($room['status'] ?? '') !== 'playing' || empty($room['bosKakiLimaState'])) {
                    throw new RuntimeException('Permainan Bos Kaki Lima belum dimulai.');
                }
                $bidAction = (($payload['bidAction'] ?? '') === 'bid') ? 'bid' : 'pass';
                $amount = isset($payload['amount']) ? (int) round((float) $payload['amount']) : null;
                $nextState = yukmain_bos_submit_sakti_auction_bid($room['bosKakiLimaState'], $actor['uid'], $bidAction, $amount);
                $room['bosKakiLimaState'] = $nextState;
                $room['updatedAt'] = $now;
                yukmain_finalize_bos_if_game_over($tx, $roomId, $room, $playersByUid, $nextState, $now, $pushSys);
                $result = ['phase' => $nextState['phase']];
                break;
            }

            case 'manageBosKakiLimaProperty': {
                $actor = yukmain_resolve_actor($senderUid, $payload, $playersByUid);
                if (($room['status'] ?? '') !== 'playing' || empty($room['bosKakiLimaState'])) {
                    throw new RuntimeException('Permainan Bos Kaki Lima belum dimulai.');
                }
                $allowedOps = ['upgrade', 'downgrade', 'mortgage', 'unmortgage', 'settle_debt', 'declare_bankrupt'];
                $op = in_array($payload['op'] ?? '', $allowedOps, true) ? (string) $payload['op'] : '';
                if ($op === '') {
                    throw new RuntimeException('Operasi properti tidak valid.');
                }
                $tileIndex = isset($payload['tileIndex']) ? (int) $payload['tileIndex'] : null;
                $nextState = yukmain_bos_manage_property_or_debt($room['bosKakiLimaState'], $actor['uid'], $op, $tileIndex);
                $room['bosKakiLimaState'] = $nextState;
                $room['updatedAt'] = $now;
                yukmain_finalize_bos_if_game_over($tx, $roomId, $room, $playersByUid, $nextState, $now, $pushSys);
                $result = ['phase' => $nextState['phase']];
                break;
            }

            case 'proposeBosTrade': {
                $actor = yukmain_resolve_actor($senderUid, $payload, $playersByUid);
                if (($room['status'] ?? '') !== 'playing' || empty($room['bosKakiLimaState'])) {
                    throw new RuntimeException('Permainan Bos Kaki Lima belum dimulai.');
                }
                $targetUid = (string) ($payload['targetUid'] ?? '');
                if (!is_numeric($payload['offeredCash'] ?? 0) || !is_numeric($payload['requestedCash'] ?? 0)) {
                    throw new RuntimeException('Nominal kas dagang tidak valid.');
                }
                $offeredCash = (int) round((float) ($payload['offeredCash'] ?? 0));
                $offeredTiles = is_array($payload['offeredTileIndices'] ?? null) ? $payload['offeredTileIndices'] : [];
                $requestedCash = (int) round((float) ($payload['requestedCash'] ?? 0));
                $requestedTiles = is_array($payload['requestedTileIndices'] ?? null) ? $payload['requestedTileIndices'] : [];

                $nextState = yukmain_bos_propose_trade(
                    $room['bosKakiLimaState'],
                    $actor['uid'],
                    $targetUid,
                    $offeredCash,
                    $offeredTiles,
                    $requestedCash,
                    $requestedTiles,
                    $now
                );
                $room['bosKakiLimaState'] = $nextState;
                $room['updatedAt'] = $now;
                $result = ['phase' => $nextState['phase'], 'hasPendingTrade' => !empty($nextState['pendingTrade'])];
                break;
            }

            case 'respondBosTrade': {
                $actor = yukmain_resolve_actor($senderUid, $payload, $playersByUid);
                if (($room['status'] ?? '') !== 'playing' || empty($room['bosKakiLimaState'])) {
                    throw new RuntimeException('Permainan Bos Kaki Lima belum dimulai.');
                }
                $decision = (string) ($payload['decision'] ?? '');
                if (!in_array($decision, ['accept', 'reject', 'cancel'], true)) {
                    throw new RuntimeException('Keputusan dagang tidak valid.');
                }
                $nextState = yukmain_bos_respond_trade(
                    $room['bosKakiLimaState'],
                    $actor['uid'],
                    $decision
                );
                $room['bosKakiLimaState'] = $nextState;
                $room['updatedAt'] = $now;
                yukmain_finalize_bos_if_game_over($tx, $roomId, $room, $playersByUid, $nextState, $now, $pushSys);
                $result = ['phase' => $nextState['phase']];
                break;
            }

            // ===================== GAME #11: SERIKAT DAGANG =====================
            case 'updateSerikatDagangSettings': {
                yukmain_require_host($senderUid, $room);
                $existing = yukmain_sanitize_serikat_dagang_settings($room['serikatDagangSettings'] ?? null);
                $incoming = is_array($payload['settings'] ?? null) ? $payload['settings'] : $payload;
                $room['serikatDagangSettings'] = yukmain_sanitize_serikat_dagang_settings(array_merge($existing, $incoming));
                $room['updatedAt'] = $now;
                break;
            }

            case 'startSerikatDagangRound': {
                yukmain_require_host($senderUid, $room);
                if (($room['gameType'] ?? '') !== 'serikat_dagang') {
                    throw new RuntimeException('Ruang tidak disetel untuk Serikat Dagang.');
                }
                $activePlayers = yukmain_filter_active_players($players);
                if (count($activePlayers) < 2) {
                    throw new RuntimeException('Serikat Dagang membutuhkan minimal 2 pemain aktif.');
                }
                $nextRoundNum = ((int) ($room['roundNumber'] ?? 0)) + 1;
                $roundId = "r_{$now}_{$nextRoundNum}";
                $settings = yukmain_sanitize_serikat_dagang_settings($room['serikatDagangSettings'] ?? null);
                $created = yukmain_serikat_create_match($activePlayers, $settings);
                $serikatState = $created['state'];

                yukmain_save_server_state($tx, $roomId, $roundId, [
                    'roundId'            => $roundId,
                    'roundNumber'        => $nextRoundNum,
                    'locationName'       => 'Kepulauan Serikat Dagang',
                    'spyUids'            => [],
                    'spyNames'           => [],
                    'serikatDevDeck'     => $created['devDeck'],
                    'serikatHandsByUid'  => $created['handsByUid'],
                    'createdAtMs'        => $now,
                ], $now);

                $secretsByUid = [];
                foreach ($serikatState['turnOrder'] as $pUid) {
                    $secretsByUid[$pUid] = [
                        'uid'         => $pUid,
                        'roundId'     => $roundId,
                        'gameType'    => 'serikat_dagang',
                        'serikatHand' => $created['handsByUid'][$pUid] ?? [],
                    ];
                }
                yukmain_save_round_secrets($tx, $roomId, $roundId, $secretsByUid, $now);

                $room['status'] = 'playing';
                $room['roundNumber'] = $nextRoundNum;
                $room['currentRoundId'] = $roundId;
                $room['roundEndsAtMs'] = 0;
                $room['firstSpeakerUid'] = $serikatState['currentTurnUid'];
                $room['serikatDagangSettings'] = $settings;
                $room['serikatDagangState'] = $serikatState;
                $room['activeVote'] = null;
                $room['pendingSpyGuess'] = null;
                $room['lastRoundResult'] = null;
                $room['updatedAt'] = $now;

                $pushSys("Serikat Dagang dimulai! Giliran pertama: {$serikatState['currentTurnName']}.");
                $result = ['roundId' => $roundId, 'roundNumber' => $nextRoundNum];
                break;
            }

            case 'placeSerikatInitial': {
                $actor = yukmain_resolve_actor($senderUid, $payload, $playersByUid);
                if (($room['status'] ?? '') !== 'playing' || empty($room['serikatDagangState'])) {
                    throw new RuntimeException('Permainan Serikat Dagang belum dimulai.');
                }
                $targetId = (int) ($payload['targetId'] ?? -1);
                $nextState = yukmain_serikat_place_initial($room['serikatDagangState'], $actor['uid'], $targetId);
                $room['serikatDagangState'] = $nextState;
                $room['updatedAt'] = $now;
                $result = ['phase' => $nextState['phase'], 'actionSeq' => $nextState['actionSeq']];
                break;
            }

            case 'rollSerikatDice': {
                $actor = yukmain_resolve_actor($senderUid, $payload, $playersByUid);
                if (($room['status'] ?? '') !== 'playing' || empty($room['serikatDagangState'])) {
                    throw new RuntimeException('Permainan Serikat Dagang belum dimulai.');
                }
                $nextState = yukmain_serikat_roll_dice($room['serikatDagangState'], $actor['uid']);
                $room['serikatDagangState'] = $nextState;
                $room['updatedAt'] = $now;
                $result = ['phase' => $nextState['phase'], 'lastRoll' => $nextState['lastRoll']];
                break;
            }

            case 'discardSerikatResources': {
                $actor = yukmain_resolve_actor($senderUid, $payload, $playersByUid);
                if (($room['status'] ?? '') !== 'playing' || empty($room['serikatDagangState'])) {
                    throw new RuntimeException('Permainan Serikat Dagang belum dimulai.');
                }
                $discardRaw = is_array($payload['discard'] ?? null) ? $payload['discard'] : [];
                $nextState = yukmain_serikat_discard_resources($room['serikatDagangState'], $actor['uid'], $discardRaw);
                $room['serikatDagangState'] = $nextState;
                $room['updatedAt'] = $now;
                $result = ['phase' => $nextState['phase']];
                break;
            }

            case 'moveSerikatPirate': {
                $actor = yukmain_resolve_actor($senderUid, $payload, $playersByUid);
                if (($room['status'] ?? '') !== 'playing' || empty($room['serikatDagangState'])) {
                    throw new RuntimeException('Permainan Serikat Dagang belum dimulai.');
                }
                $hexIndex = (int) ($payload['hexIndex'] ?? -1);
                $victimUid = isset($payload['victimUid']) && is_string($payload['victimUid']) && $payload['victimUid'] !== ''
                    ? $payload['victimUid']
                    : null;
                $nextState = yukmain_serikat_move_pirate($room['serikatDagangState'], $actor['uid'], $hexIndex, $victimUid);
                $room['serikatDagangState'] = $nextState;
                $room['updatedAt'] = $now;
                $result = ['phase' => $nextState['phase']];
                break;
            }

            case 'buildSerikatStructure': {
                $actor = yukmain_resolve_actor($senderUid, $payload, $playersByUid);
                if (($room['status'] ?? '') !== 'playing' || empty($room['serikatDagangState'])) {
                    throw new RuntimeException('Permainan Serikat Dagang belum dimulai.');
                }
                $kind = (string) ($payload['kind'] ?? '');
                $targetId = (int) ($payload['targetId'] ?? -1);
                $nextState = yukmain_serikat_build_structure($room['serikatDagangState'], $actor['uid'], $kind, $targetId);
                $room['serikatDagangState'] = $nextState;
                $room['updatedAt'] = $now;
                yukmain_finalize_serikat_if_game_over($tx, $roomId, $room, $playersByUid, $nextState, $now, $pushSys);
                $result = ['phase' => $nextState['phase']];
                break;
            }

            case 'tradeSerikatBank': {
                $actor = yukmain_resolve_actor($senderUid, $payload, $playersByUid);
                if (($room['status'] ?? '') !== 'playing' || empty($room['serikatDagangState'])) {
                    throw new RuntimeException('Permainan Serikat Dagang belum dimulai.');
                }
                $giveRes = (string) ($payload['giveResource'] ?? '');
                $recvRes = (string) ($payload['receiveResource'] ?? '');
                $nextState = yukmain_serikat_trade_bank($room['serikatDagangState'], $actor['uid'], $giveRes, $recvRes);
                $room['serikatDagangState'] = $nextState;
                $room['updatedAt'] = $now;
                $result = ['phase' => $nextState['phase']];
                break;
            }

            case 'proposeSerikatTrade': {
                $actor = yukmain_resolve_actor($senderUid, $payload, $playersByUid);
                if (($room['status'] ?? '') !== 'playing' || empty($room['serikatDagangState'])) {
                    throw new RuntimeException('Permainan Serikat Dagang belum dimulai.');
                }
                $targetUid = isset($payload['targetUid']) && is_string($payload['targetUid']) && $payload['targetUid'] !== ''
                    ? $payload['targetUid']
                    : null;
                $offerRaw = is_array($payload['offer'] ?? null) ? $payload['offer'] : [];
                $reqRaw = is_array($payload['request'] ?? null) ? $payload['request'] : [];
                $nextState = yukmain_serikat_propose_trade($room['serikatDagangState'], $actor['uid'], $targetUid, $offerRaw, $reqRaw, $now);
                $room['serikatDagangState'] = $nextState;
                $room['updatedAt'] = $now;
                $result = ['phase' => $nextState['phase']];
                break;
            }

            case 'respondSerikatTrade': {
                $actor = yukmain_resolve_actor($senderUid, $payload, $playersByUid);
                if (($room['status'] ?? '') !== 'playing' || empty($room['serikatDagangState'])) {
                    throw new RuntimeException('Permainan Serikat Dagang belum dimulai.');
                }
                $decision = (string) ($payload['decision'] ?? '');
                $nextState = yukmain_serikat_respond_trade($room['serikatDagangState'], $actor['uid'], $decision);
                $room['serikatDagangState'] = $nextState;
                $room['updatedAt'] = $now;
                $result = ['phase' => $nextState['phase']];
                break;
            }

            case 'buySerikatCard': {
                $actor = yukmain_resolve_actor($senderUid, $payload, $playersByUid);
                if (($room['status'] ?? '') !== 'playing' || empty($room['serikatDagangState'])) {
                    throw new RuntimeException('Permainan Serikat Dagang belum dimulai.');
                }
                $roundId = (string) ($room['currentRoundId'] ?? '');
                $serverState = yukmain_load_server_state($tx, $roomId, $roundId);
                if (!is_array($serverState)) {
                    throw new RuntimeException('Data ronde rahasia tidak ditemukan.');
                }
                $devDeck = is_array($serverState['serikatDevDeck'] ?? null) ? $serverState['serikatDevDeck'] : [];
                $handsByUid = is_array($serverState['serikatHandsByUid'] ?? null) ? $serverState['serikatHandsByUid'] : [];

                $out = yukmain_serikat_buy_card($room['serikatDagangState'], $devDeck, $handsByUid, $actor['uid']);
                $serverState['serikatDevDeck'] = $out['devDeck'];
                $serverState['serikatHandsByUid'] = $out['handsByUid'];
                yukmain_save_server_state($tx, $roomId, $roundId, $serverState, $now);

                $sec = yukmain_load_round_secret($tx, $roomId, $roundId, $actor['uid']) ?? [
                    'uid'      => $actor['uid'],
                    'roundId'  => $roundId,
                    'gameType' => 'serikat_dagang',
                ];
                $sec['serikatHand'] = $out['handsByUid'][$actor['uid']] ?? [];
                yukmain_save_round_secret_single($tx, $roomId, $roundId, $actor['uid'], $sec, $now);

                $room['serikatDagangState'] = $out['state'];
                $room['updatedAt'] = $now;
                yukmain_finalize_serikat_if_game_over($tx, $roomId, $room, $playersByUid, $out['state'], $now, $pushSys);
                $result = ['phase' => $out['state']['phase'], 'devDeckRemaining' => $out['state']['devDeckRemaining']];
                break;
            }

            case 'playSerikatCard': {
                $actor = yukmain_resolve_actor($senderUid, $payload, $playersByUid);
                if (($room['status'] ?? '') !== 'playing' || empty($room['serikatDagangState'])) {
                    throw new RuntimeException('Permainan Serikat Dagang belum dimulai.');
                }
                $roundId = (string) ($room['currentRoundId'] ?? '');
                $serverState = yukmain_load_server_state($tx, $roomId, $roundId);
                if (!is_array($serverState)) {
                    throw new RuntimeException('Data ronde rahasia tidak ditemukan.');
                }
                $handsByUid = is_array($serverState['serikatHandsByUid'] ?? null) ? $serverState['serikatHandsByUid'] : [];
                $cardId = (string) ($payload['cardId'] ?? '');
                $res = isset($payload['resource']) && is_string($payload['resource']) ? $payload['resource'] : null;
                $res2 = isset($payload['secondResource']) && is_string($payload['secondResource']) ? $payload['secondResource'] : null;

                $out = yukmain_serikat_play_card($room['serikatDagangState'], $handsByUid, $actor['uid'], $cardId, $res, $res2);
                $serverState['serikatHandsByUid'] = $out['handsByUid'];
                yukmain_save_server_state($tx, $roomId, $roundId, $serverState, $now);

                $sec = yukmain_load_round_secret($tx, $roomId, $roundId, $actor['uid']) ?? [
                    'uid'      => $actor['uid'],
                    'roundId'  => $roundId,
                    'gameType' => 'serikat_dagang',
                ];
                $sec['serikatHand'] = $out['handsByUid'][$actor['uid']] ?? [];
                yukmain_save_round_secret_single($tx, $roomId, $roundId, $actor['uid'], $sec, $now);

                $room['serikatDagangState'] = $out['state'];
                $room['updatedAt'] = $now;
                yukmain_finalize_serikat_if_game_over($tx, $roomId, $room, $playersByUid, $out['state'], $now, $pushSys);
                $result = ['phase' => $out['state']['phase']];
                break;
            }

            case 'endSerikatTurn': {
                $actor = yukmain_resolve_actor($senderUid, $payload, $playersByUid);
                if (($room['status'] ?? '') !== 'playing' || empty($room['serikatDagangState'])) {
                    throw new RuntimeException('Permainan Serikat Dagang belum dimulai.');
                }
                $nextState = yukmain_serikat_end_turn($room['serikatDagangState'], $actor['uid']);
                $room['serikatDagangState'] = $nextState;
                $room['updatedAt'] = $now;
                $result = ['phase' => $nextState['phase'], 'turnNumber' => $nextState['turnNumber']];
                break;
            }

            // ===================== RETURN TO LOBBY =====================
            case 'returnRoomToLobby':
            case 'returnKataKataToLobby':
            case 'returnSatuFrekuensiToLobby':
            case 'returnFaktaHariIniToLobby':
            case 'returnPelukisToLobby':
            case 'returnMalamSilumanToLobby':
            case 'returnUlarTanggaToLobby':
            case 'returnCumaBercandaToLobby':
            case 'returnMejaPembohongToLobby':
            case 'returnBosKakiLimaToLobby':
            case 'returnSerikatDagangToLobby': {
                yukmain_require_host($senderUid, $room);
                $room['status'] = 'lobby';
                $room['activeVote'] = null;
                $room['pendingSpyGuess'] = null;
                $room['eliminatedUids'] = [];
                $room['eliminationLog'] = [];
                $room['frequencyState'] = null;
                $room['faktaState'] = null;
                $room['lukisanState'] = null;
                $room['malamSilumanState'] = null;
                $room['ularTanggaState'] = null;
                $room['cumaBercandaState'] = null;
                $room['mejaPembohongState'] = null;
                $room['bosKakiLimaState'] = null;
                $room['serikatDagangState'] = null;
                $room['updatedAt'] = $now;
                break;
            }

            // ===================== SESSION PLATFORM & RECAP =====================
            case 'switchRoomGameType': {
                yukmain_require_host($senderUid, $room);
                if (!in_array($room['status'] ?? 'lobby', ['lobby', 'round_end'], true)) {
                    throw new RuntimeException('Selesaikan atau kembali ke lobi terlebih dahulu sebelum ganti game.');
                }
                $nextGameType = (string) ($payload['nextGameType'] ?? '');
                if (!in_array($nextGameType, YUKMAIN_ALLOWED_GAME_TYPES, true)) {
                    throw new RuntimeException('Jenis permainan tidak valid.');
                }

                $existingCompleted = $room['completedGames'] ?? [];
                $recorded = yukmain_finalize_completed_game_record(
                    count($existingCompleted) + 1,
                    (string) $room['gameType'],
                    (int) ($room['currentMatchRounds'] ?? 0),
                    $players,
                    $now
                );
                if ($recorded !== null) {
                    $existingCompleted[] = $recorded;
                    yukmain_record_completed_game_history($tx, $roomId, (string) $room['code'], $recorded, $now);
                }

                $tx->prepare('UPDATE room_players SET score = 0, updated_at_ms = ? WHERE room_id = ?')->execute([$now, $roomId]);

                $room['gameType'] = $nextGameType;
                $room['status'] = 'lobby';
                $room['roundNumber'] = 0;
                $room['currentMatchRounds'] = 0;
                $room['currentRoundId'] = '';
                $room['roundEndsAtMs'] = 0;
                $room['firstSpeakerUid'] = '';
                $room['enabledPacks'] = yukmain_default_packs_for_game($nextGameType);
                $room['selectedLocationNames'] = [];
                $room['eliminatedUids'] = [];
                $room['eliminationLog'] = [];
                $room['frequencyState'] = null;
                $room['faktaState'] = null;
                $room['lukisanState'] = null;
                $room['malamSilumanState'] = null;
                $room['ularTanggaState'] = null;
                $room['cumaBercandaState'] = null;
                $room['mejaPembohongState'] = null;
                $room['bosKakiLimaState'] = null;
                $room['serikatDagangState'] = null;
                $room['activeVote'] = null;
                $room['pendingSpyGuess'] = null;
                $room['lastRoundResult'] = null;
                $room['completedGames'] = $existingCompleted;
                $room['activeRecap'] = null;
                $room['updatedAt'] = $now;

                $pushSys('Host mengganti permainan di ruang. Skor dimulai dari 0.');
                $result = ['recordedPreviousMatch' => $recorded !== null];
                break;
            }

            case 'openSessionRecap': {
                yukmain_require_host($senderUid, $room);
                if (!in_array($room['status'] ?? 'lobby', ['lobby', 'round_end'], true)) {
                    throw new RuntimeException('Rekap Permainan hanya bisa dibuka di Lobi atau setelah ronde selesai.');
                }
                $completedGames = $room['completedGames'] ?? [];
                $recordedCurrent = yukmain_finalize_completed_game_record(
                    count($completedGames) + 1,
                    (string) $room['gameType'],
                    (int) ($room['currentMatchRounds'] ?? 0),
                    $players,
                    $now
                );
                if ($recordedCurrent !== null) {
                    $completedGames[] = $recordedCurrent;
                    yukmain_record_completed_game_history($tx, $roomId, (string) $room['code'], $recordedCurrent, $now);
                    $tx->prepare('UPDATE room_players SET score = 0, updated_at_ms = ? WHERE room_id = ?')->execute([$now, $roomId]);
                    $players = yukmain_load_room_players($tx, $roomId);
                }

                if (empty($completedGames)) {
                    throw new RuntimeException('Belum ada ronde yang selesai untuk direkap.');
                }

                $recap = yukmain_build_session_recap($completedGames, $players, $now);
                $room['status'] = 'lobby';
                $room['currentMatchRounds'] = 0;
                $room['completedGames'] = $completedGames;
                $room['activeRecap'] = $recap;
                $room['updatedAt'] = $now;
                $pushSys('Rekap Permainan dibuka untuk seluruh layar!');
                $result = ['recapId' => $recap['recapId']];
                break;
            }

            case 'closeSessionRecap': {
                yukmain_require_host($senderUid, $room);
                $room['activeRecap'] = null;
                $room['updatedAt'] = $now;
                break;
            }

            case 'submitSuitDuelPick': {
                $actor = yukmain_resolve_actor($senderUid, $payload, $playersByUid);
                $recap = $room['activeRecap'] ?? null;
                $duel = $recap['tiebreakerDuel'] ?? null;
                if (!$recap || !$duel || ($duel['status'] ?? '') !== 'picking') {
                    throw new RuntimeException('Duel Suit sedang tidak menerima pilihan.');
                }
                if (!in_array($actor['uid'], $duel['duelistUids'], true)) {
                    throw new RuntimeException('Kamu bukan peserta Duel Suit ini.', 403);
                }
                $pick = (string) ($payload['pick'] ?? '');
                if (!in_array($pick, ['batu', 'gunting', 'kertas'], true)) {
                    throw new RuntimeException('Pilihan Suit tidak valid.');
                }

                $scopeKey = $duel['duelId'] . '_c' . $duel['clashNumber'];
                yukmain_save_submission($tx, $roomId, 'suit_pick', $scopeKey, $actor['uid'], $pick, $now);
                $clashPicks = yukmain_load_submissions($tx, $roomId, 'suit_pick', $scopeKey);
                $submitted = array_values(array_filter(
                    $duel['duelistUids'],
                    static fn(string $u): bool => isset($clashPicks[$u])
                ));

                if (count($submitted) < count($duel['duelistUids'])) {
                    $duel['submittedUids'] = $submitted;
                    $recap['tiebreakerDuel'] = $duel;
                    $room['activeRecap'] = $recap;
                    $room['updatedAt'] = $now;
                    $result = ['allSubmitted' => false];
                    break;
                }

                $evaluated = yukmain_evaluate_suit_clash($duel, $clashPicks);
                $finished = ($evaluated['status'] ?? '') === 'finished';
                $recap['tiebreakerDuel'] = $evaluated;
                if ($finished) {
                    $recap['mvpUids'] = $evaluated['championUids'];
                    $recap['mvpNames'] = array_map(
                        static fn(string $u): string => $evaluated['duelistNames'][$u] ?? 'MVP',
                        $evaluated['championUids']
                    );
                    $recap['resolvedBy'] = 'suit_duel';
                }
                $room['activeRecap'] = $recap;
                $room['updatedAt'] = $now;
                $result = ['allSubmitted' => true, 'finished' => $finished];
                break;
            }

            case 'advanceSuitDuelClash': {
                yukmain_require_host($senderUid, $room);
                $recap = $room['activeRecap'] ?? null;
                $duel = $recap['tiebreakerDuel'] ?? null;
                if (!$recap || !$duel || ($duel['status'] ?? '') !== 'clash_reveal') {
                    throw new RuntimeException('Tidak dapat melanjutkan bentrok Suit saat ini.');
                }
                $duel['status'] = 'picking';
                $duel['clashNumber'] = ((int) $duel['clashNumber']) + 1;
                $duel['submittedUids'] = [];
                $duel['lastClash'] = null;
                $recap['tiebreakerDuel'] = $duel;
                $room['activeRecap'] = $recap;
                $room['updatedAt'] = $now;
                break;
            }

            default:
                throw new RuntimeException("Aksi tidak dikenal: {$action}", 400);
        }

        yukmain_save_room_row($tx, $room, null);
        foreach ($sysMessages as $msg) {
            yukmain_insert_and_prune_chat($tx, $roomId, 'system', 'Yuk Main', $msg, 'system');
        }

        return [
            'ok'            => true,
            'result'        => $result,
            'systemMessage' => !empty($sysMessages) ? end($sysMessages) : null,
        ];
    });
}

function yukmain_finalize_pelukis_vote(
    PDO $tx,
    string $roomId,
    array &$room,
    array $players,
    array &$playersByUid,
    array $serverState,
    array $votesByUid,
    array $submittedUids,
    int $now,
    callable $pushSys
): array {
    $lukisan = $room['lukisanState'];
    $tally = yukmain_tally_pelukis_votes($votesByUid, $lukisan['turnOrder'], $serverState['spyUids']);
    $accusedName = $tally['accusedUid']
        ? ($lukisan['turnNamesByUid'][$tally['accusedUid']] ?? 'Pemain')
        : null;

    if ($tally['caughtGadungan'] && $tally['accusedUid']) {
        $room['lukisanState'] = array_merge($lukisan, [
            'phase'             => 'gadungan_guess',
            'submittedVoteUids' => $submittedUids,
            'accusedUid'        => $tally['accusedUid'],
            'accusedName'       => $accusedName,
            'voteTally'         => empty($tally['voteTally']) ? new stdClass() : $tally['voteTally'],
            'votesByUid'        => empty($votesByUid) ? new stdClass() : $votesByUid,
        ]);
        $room['updatedAt'] = $now;
        $pushSys("{$accusedName} tertuduh sebagai Pelukis Gadungan! Dia mendapat 1 Kesempatan Terakhir menebak Kata Rahasia!");
        return ['allVoted' => true, 'caughtGadungan' => true, 'accusedUid' => $tally['accusedUid']];
    }

    $secretWord = (string) ($serverState['drawingWord'] ?? $serverState['locationName']);
    $category = (string) ($serverState['drawingCategory'] ?? $lukisan['category']);
    $active = yukmain_filter_active_players($players);
    $deltas = yukmain_calc_pelukis_deltas(array_column($active, 'uid'), $serverState['spyUids'], 'gadungan');
    yukmain_apply_score_deltas($tx, $roomId, $playersByUid, $deltas, $now);

    $spyLabel = implode(', ', $serverState['spyNames']);
    $reason = ($tally['isTie'] || !$tally['accusedUid'])
        ? "Suara voting seri! Pelukis Gadungan ({$spyLabel}) lolos dan meraih +3 poin!"
        : "Salah tuduh! {$accusedName} ternyata Pelukis Asli! Pelukis Gadungan ({$spyLabel}) menang +3 poin!";

    $room['status'] = 'round_end';
    $room['currentMatchRounds'] = ((int) ($room['currentMatchRounds'] ?? 0)) + 1;
    $room['lukisanState'] = array_merge($lukisan, [
        'phase'             => 'reveal',
        'submittedVoteUids' => $submittedUids,
        'accusedUid'        => $tally['accusedUid'],
        'accusedName'       => $accusedName,
        'voteTally'         => empty($tally['voteTally']) ? new stdClass() : $tally['voteTally'],
        'votesByUid'        => empty($votesByUid) ? new stdClass() : $votesByUid,
        'revealedWord'      => $secretWord,
        'gadunganUids'      => $serverState['spyUids'],
        'gadunganNames'     => $serverState['spyNames'],
    ]);
    $room['lastRoundResult'] = [
        'roundNumber'     => $room['roundNumber'],
        'winnerTeam'      => 'gadungan',
        'reason'          => $reason,
        'locationName'    => $secretWord,
        'guessedLocation' => null,
        'drawingCategory' => $category,
        'drawingWord'     => $secretWord,
        'spyUids'         => $serverState['spyUids'],
        'spyNames'        => $serverState['spyNames'],
        'resolvedAtMs'    => $now,
        'scoresApplied'   => true,
    ];
    $room['updatedAt'] = $now;
    $pushSys($reason);
    return ['allVoted' => true, 'caughtGadungan' => false];
}

function yukmain_finalize_ms_night(
    PDO $tx,
    string $roomId,
    array &$room,
    array &$playersByUid,
    array $serverState,
    array $nightTargets,
    array $submittedNightUids,
    int $now,
    callable $pushSys
): array {
    $ms = $room['malamSilumanState'];
    $roundId = (string) $room['currentRoundId'];
    $rolesByUid = $serverState['wolfRolesByUid'] ?? [];
    $namesByUid = $ms['participantNamesByUid'];
    $settings = yukmain_sanitize_malam_siluman_settings($room['malamSilumanSettings'] ?? null);

    $nightRes = yukmain_resolve_malam_siluman_night(
        (int) $ms['nightNumber'],
        $ms['livingUids'],
        $rolesByUid,
        $namesByUid,
        $nightTargets,
        $serverState['lastProtectedByDoctor'] ?? null
    );

    if (!empty($nightRes['seerPeek'])) {
        $seerUid = $nightRes['seerPeek']['seerUid'];
        $sec = yukmain_load_round_secret($tx, $roomId, $roundId, $seerUid);
        if ($sec !== null) {
            $history = $sec['peekHistory'] ?? [];
            $history[] = $nightRes['seerPeek']['record'];
            $sec['peekHistory'] = $history;
            yukmain_save_round_secret_single($tx, $roomId, $roundId, $seerUid, $sec, $now);
        }
    }

    $nextDocProtected = $nightRes['nextDoctorLastProtectedUid'] ?? null;
    $serverState['lastProtectedByDoctor'] = $nextDocProtected;
    yukmain_save_server_state($tx, $roomId, $roundId, $serverState, $now);

    foreach ($ms['livingUids'] as $u) {
        if (($rolesByUid[$u] ?? '') === 'tabib') {
            $docSec = yukmain_load_round_secret($tx, $roomId, $roundId, $u);
            if ($docSec !== null) {
                $docSec['lastProtectedUid'] = $nextDocProtected;
                yukmain_save_round_secret_single($tx, $roomId, $roundId, $u, $docSec, $now);
            }
            break;
        }
    }

    $elimUid = $nightRes['eliminatedUid'];
    $nextLiving = $elimUid
        ? array_values(array_filter($ms['livingUids'], static fn(string $u): bool => $u !== $elimUid))
        : $ms['livingUids'];
    $nextDead = $ms['deadPlayers'];
    $killedHunter = false;

    if ($elimUid !== null) {
        $vRole = $rolesByUid[$elimUid] ?? 'warga';
        if ($vRole === 'pemburu') {
            $killedHunter = true;
        }
        $nextDead[] = yukmain_build_dead_player(
            $elimUid,
            $namesByUid[$elimUid] ?? 'Pemain',
            'night_kill',
            (int) $ms['nightNumber'],
            $vRole,
            !empty($settings['revealRoleOnDeath'])
        );
    }

    if ($killedHunter && $elimUid !== null && !empty($nextLiving)) {
        $hunterName = $namesByUid[$elimUid] ?? 'Pemburu';
        $room['malamSilumanState'] = array_merge($ms, [
            'phase'              => 'hunter_revenge',
            'dayNumber'          => (int) $ms['nightNumber'],
            'livingUids'         => $nextLiving,
            'deadPlayers'        => $nextDead,
            'submittedNightUids' => $submittedNightUids,
            'submittedVoteUids'  => [],
            'lastNightSummary'   => $nightRes['dawnMessage'],
            'lastHunterSummary'  => null,
            'pendingHunterUid'   => $elimUid,
            'pendingHunterName'  => $hunterName,
            'hunterTrigger'      => 'night',
        ]);
        $room['updatedAt'] = $now;
        $pushSys("{$nightRes['dawnMessage']} {$hunterName} adalah PEMBURU dan langsung membidik Tembakan Terakhir!");
        return ['phase' => 'hunter_revenge'];
    }

    $victory = yukmain_eval_ms_victory($nextLiving, $rolesByUid, $namesByUid);
    if ($victory['winnerTeam'] && $victory['reason']) {
        $deltas = yukmain_calc_ms_deltas($ms['participantUids'], $nextLiving, $rolesByUid, $victory['winnerTeam'], $victory['tumbalWinnerUid']);
        yukmain_apply_score_deltas($tx, $roomId, $playersByUid, $deltas, $now);
        $reason = "{$nightRes['dawnMessage']} {$victory['reason']}";

        $room['status'] = 'round_end';
        $room['currentMatchRounds'] = ((int) ($room['currentMatchRounds'] ?? 0)) + 1;
        $room['malamSilumanState'] = array_merge($ms, [
            'phase'              => 'reveal',
            'dayNumber'          => (int) $ms['nightNumber'],
            'livingUids'         => $nextLiving,
            'deadPlayers'        => $nextDead,
            'submittedNightUids' => $submittedNightUids,
            'submittedVoteUids'  => [],
            'lastNightSummary'   => $nightRes['dawnMessage'],
            'revealedRolesByUid' => $rolesByUid,
        ]);
        $room['lastRoundResult'] = [
            'roundNumber'     => $room['roundNumber'],
            'winnerTeam'      => $victory['winnerTeam'],
            'reason'          => $reason,
            'locationName'    => 'Desa Malam Siluman',
            'guessedLocation' => null,
            'spyUids'         => $serverState['spyUids'],
            'spyNames'        => $serverState['spyNames'],
            'resolvedAtMs'    => $now,
            'scoresApplied'   => true,
        ];
        $room['updatedAt'] = $now;
        $pushSys($reason);
        return ['winnerTeam' => $victory['winnerTeam']];
    }

    $room['malamSilumanState'] = array_merge($ms, [
        'phase'              => 'dawn',
        'dayNumber'          => (int) $ms['nightNumber'],
        'livingUids'         => $nextLiving,
        'deadPlayers'        => $nextDead,
        'submittedNightUids' => $submittedNightUids,
        'submittedVoteUids'  => [],
        'lastNightSummary'   => $nightRes['dawnMessage'],
        'lastHunterSummary'  => null,
        'pendingHunterUid'   => null,
        'pendingHunterName'  => null,
        'hunterTrigger'      => null,
    ]);
    $room['updatedAt'] = $now;
    $pushSys($nightRes['dawnMessage']);
    return ['phase' => 'dawn'];
}

function yukmain_finalize_ms_vote(
    PDO $tx,
    string $roomId,
    array &$room,
    array &$playersByUid,
    array $serverState,
    array $votesByUid,
    array $submittedVoteUids,
    int $now,
    callable $pushSys
): array {
    $ms = $room['malamSilumanState'];
    $rolesByUid = $serverState['wolfRolesByUid'] ?? [];
    $namesByUid = $ms['participantNamesByUid'];
    $settings = yukmain_sanitize_malam_siluman_settings($room['malamSilumanSettings'] ?? null);

    $tally = yukmain_tally_ms_day_votes($votesByUid, $ms['livingUids'], $rolesByUid);
    $tallyMap = empty($tally['voteTally']) ? new stdClass() : $tally['voteTally'];

    if (!$tally['executedUid']) {
        $reason = $tally['isTie']
            ? "Suara voting Siang #{$ms['dayNumber']} seri! Tidak ada warga yang dieksekusi."
            : "Desa sepakat melewati eksekusi Siang #{$ms['dayNumber']}. Tidak ada yang dihukum.";
        $nextNight = ((int) $ms['nightNumber']) + 1;
        $room['malamSilumanState'] = array_merge($ms, [
            'phase'              => 'night',
            'nightNumber'        => $nextNight,
            'submittedNightUids' => [],
            'submittedVoteUids'  => $submittedVoteUids,
            'lastDaySummary'     => $reason,
            'lastHunterSummary'  => null,
            'lastVoteTally'      => $tallyMap,
        ]);
        $room['updatedAt'] = $now;
        $pushSys("{$reason} Malam #{$nextNight} segera tiba...");
        return ['phase' => 'night', 'nightNumber' => $nextNight];
    }

    $execUid = $tally['executedUid'];
    $execName = $namesByUid[$execUid] ?? 'Pemain';
    $execRole = $rolesByUid[$execUid] ?? 'warga';
    $nextLiving = array_values(array_filter($ms['livingUids'], static fn(string $u): bool => $u !== $execUid));
    $nextDead = $ms['deadPlayers'];
    $nextDead[] = yukmain_build_dead_player(
        $execUid,
        $execName,
        'day_vote',
        (int) $ms['dayNumber'],
        $execRole,
        !empty($settings['revealRoleOnDeath'])
    );
    $roleMeta = yukmain_ms_role_meta($execRole);
    $roleSuffix = !empty($settings['revealRoleOnDeath']) ? " (ternyata {$roleMeta['name']})" : '';
    $daySummary = "{$execName} dieksekusi oleh keputusan voting desa pada Siang #{$ms['dayNumber']}{$roleSuffix}.";

    $victory = yukmain_eval_ms_victory($nextLiving, $rolesByUid, $namesByUid, $execUid);
    if ($victory['winnerTeam'] === 'tumbal' && $victory['reason']) {
        $deltas = yukmain_calc_ms_deltas($ms['participantUids'], $nextLiving, $rolesByUid, 'tumbal', $victory['tumbalWinnerUid']);
        yukmain_apply_score_deltas($tx, $roomId, $playersByUid, $deltas, $now);

        $room['status'] = 'round_end';
        $room['currentMatchRounds'] = ((int) ($room['currentMatchRounds'] ?? 0)) + 1;
        $room['malamSilumanState'] = array_merge($ms, [
            'phase'              => 'reveal',
            'livingUids'         => $nextLiving,
            'deadPlayers'        => $nextDead,
            'submittedNightUids' => [],
            'submittedVoteUids'  => $submittedVoteUids,
            'lastDaySummary'     => $daySummary,
            'lastVoteTally'      => $tallyMap,
            'revealedRolesByUid' => $rolesByUid,
        ]);
        $room['lastRoundResult'] = [
            'roundNumber'     => $room['roundNumber'],
            'winnerTeam'      => 'tumbal',
            'reason'          => $victory['reason'],
            'locationName'    => 'Desa Malam Siluman',
            'guessedLocation' => null,
            'spyUids'         => $serverState['spyUids'],
            'spyNames'        => $serverState['spyNames'],
            'resolvedAtMs'    => $now,
            'scoresApplied'   => true,
        ];
        $room['updatedAt'] = $now;
        $pushSys($victory['reason']);
        return ['winnerTeam' => 'tumbal'];
    }

    if ($execRole === 'pemburu' && !empty($nextLiving)) {
        $room['malamSilumanState'] = array_merge($ms, [
            'phase'              => 'hunter_revenge',
            'livingUids'         => $nextLiving,
            'deadPlayers'        => $nextDead,
            'submittedNightUids' => [],
            'submittedVoteUids'  => $submittedVoteUids,
            'lastDaySummary'     => $daySummary,
            'lastHunterSummary'  => null,
            'lastVoteTally'      => $tallyMap,
            'pendingHunterUid'   => $execUid,
            'pendingHunterName'  => $execName,
            'hunterTrigger'      => 'day',
        ]);
        $room['updatedAt'] = $now;
        $pushSys("{$daySummary} Sebagai PEMBURU, {$execName} berhak melepaskan Tembakan Terakhir!");
        return ['phase' => 'hunter_revenge'];
    }

    if ($victory['winnerTeam'] && $victory['reason']) {
        $deltas = yukmain_calc_ms_deltas($ms['participantUids'], $nextLiving, $rolesByUid, $victory['winnerTeam'], null);
        yukmain_apply_score_deltas($tx, $roomId, $playersByUid, $deltas, $now);
        $reason = "{$daySummary} {$victory['reason']}";

        $room['status'] = 'round_end';
        $room['currentMatchRounds'] = ((int) ($room['currentMatchRounds'] ?? 0)) + 1;
        $room['malamSilumanState'] = array_merge($ms, [
            'phase'              => 'reveal',
            'livingUids'         => $nextLiving,
            'deadPlayers'        => $nextDead,
            'submittedNightUids' => [],
            'submittedVoteUids'  => $submittedVoteUids,
            'lastDaySummary'     => $daySummary,
            'lastVoteTally'      => $tallyMap,
            'revealedRolesByUid' => $rolesByUid,
        ]);
        $room['lastRoundResult'] = [
            'roundNumber'     => $room['roundNumber'],
            'winnerTeam'      => $victory['winnerTeam'],
            'reason'          => $reason,
            'locationName'    => 'Desa Malam Siluman',
            'guessedLocation' => null,
            'spyUids'         => $serverState['spyUids'],
            'spyNames'        => $serverState['spyNames'],
            'resolvedAtMs'    => $now,
            'scoresApplied'   => true,
        ];
        $room['updatedAt'] = $now;
        $pushSys($reason);
        return ['winnerTeam' => $victory['winnerTeam']];
    }

    $nextNight = ((int) $ms['nightNumber']) + 1;
    $room['malamSilumanState'] = array_merge($ms, [
        'phase'              => 'night',
        'nightNumber'        => $nextNight,
        'livingUids'         => $nextLiving,
        'deadPlayers'        => $nextDead,
        'submittedNightUids' => [],
        'submittedVoteUids'  => $submittedVoteUids,
        'lastDaySummary'     => $daySummary,
        'lastHunterSummary'  => null,
        'lastVoteTally'      => $tallyMap,
    ]);
    $room['updatedAt'] = $now;
    $pushSys("{$daySummary} Malam #{$nextNight} pun turun kembali...");
    return ['phase' => 'night', 'nightNumber' => $nextNight];
}

function yukmain_resolve_spyfall_majority_vote(
    PDO $tx,
    string $roomId,
    array &$room,
    array $players,
    array $playersByUid,
    ?array $serverState,
    array $activeVote,
    int $now,
    callable $pushSys
): array {
    if (!$serverState) {
        return ['outcome' => 'pending'];
    }
    $active = yukmain_filter_active_players($players);
    $eligible = array_values(array_filter(
        array_column($active, 'uid'),
        static fn(string $u): bool => $u !== ($activeVote['targetUid'] ?? '')
    ));
    $outcome = yukmain_evaluate_vote_progress($activeVote['votes'] ?? [], $eligible);

    if ($outcome === 'pending') {
        $room['status'] = 'voting';
        $room['activeVote'] = $activeVote;
        $room['updatedAt'] = $now;
        return ['outcome' => 'pending'];
    }

    if ($outcome === 'acquitted') {
        $room['status'] = 'playing';
        $room['activeVote'] = null;
        $room['updatedAt'] = $now;
        $pushSys("Tuduhan terhadap {$activeVote['targetName']} tidak mencapai mayoritas (50% + 1). Diskusi lanjut!");
        return ['outcome' => 'acquitted'];
    }

    $isSpy = in_array($activeVote['targetUid'], $serverState['spyUids'], true);
    $winnerTeam = $isSpy ? 'warga' : 'mata_mata';
    $deltas = yukmain_calculate_spyfall_deltas(
        array_column($active, 'uid'),
        $serverState['spyUids'],
        $winnerTeam,
        $activeVote['initiatorUid'],
        $isSpy ? 'caught_no_guess' : 'false_accusation'
    );
    yukmain_apply_score_deltas($tx, $roomId, $playersByUid, $deltas, $now);

    $reason = $isSpy
        ? "{$activeVote['targetName']} terbukti Mata-Mata! Warga menang."
        : "{$activeVote['targetName']} ternyata Warga! Tim Mata-Mata menang.";
    $room['status'] = 'round_end';
    $room['currentMatchRounds'] = ((int) ($room['currentMatchRounds'] ?? 0)) + 1;
    $room['activeVote'] = null;
    $room['pendingSpyGuess'] = null;
    $room['lastRoundResult'] = [
        'roundNumber'     => $room['roundNumber'],
        'winnerTeam'      => $winnerTeam,
        'reason'          => $reason,
        'locationName'    => $serverState['locationName'],
        'guessedLocation' => null,
        'spyUids'         => $serverState['spyUids'],
        'spyNames'        => $serverState['spyNames'],
        'resolvedAtMs'    => $now,
        'scoresApplied'   => true,
    ];
    $room['updatedAt'] = $now;
    $pushSys($reason);
    return ['outcome' => 'convicted', 'winnerTeam' => $winnerTeam];
}

function yukmain_resolve_kata_kata_majority_vote(
    PDO $tx,
    string $roomId,
    array &$room,
    array $players,
    array $playersByUid,
    ?array $serverState,
    array $activeVote,
    int $now,
    callable $pushSys
): array {
    if (!$serverState) {
        return ['outcome' => 'pending'];
    }
    $eliminatedList = $room['eliminatedUids'] ?? [];
    $eliminatedSet = array_flip($eliminatedList);
    $active = yukmain_filter_active_players($players);
    $eligible = [];
    foreach ($active as $p) {
        if (!isset($eliminatedSet[$p['uid']]) && $p['uid'] !== ($activeVote['targetUid'] ?? '')) {
            $eligible[] = $p['uid'];
        }
    }
    $outcome = yukmain_evaluate_vote_progress($activeVote['votes'] ?? [], $eligible);
    if ($outcome === 'pending') {
        $room['status'] = 'voting';
        $room['activeVote'] = $activeVote;
        $room['updatedAt'] = $now;
        return ['outcome' => 'pending'];
    }
    if ($outcome === 'acquitted') {
        $room['status'] = 'playing';
        $room['activeVote'] = null;
        $room['updatedAt'] = $now;
        $pushSys("Tuduhan ke {$activeVote['targetName']} tidak mencapai mayoritas (50% + 1). Diskusi lanjut!");
        return ['outcome' => 'acquitted'];
    }

    $elimEval = yukmain_eval_kata_kata_elimination(
        array_column($active, 'uid'),
        $eliminatedList,
        $activeVote['targetUid'],
        $serverState['spyUids']
    );
    $nextEliminated = array_merge($eliminatedList, [$activeVote['targetUid']]);
    $nextLog = array_merge($room['eliminationLog'] ?? [], [[
        'uid'            => $activeVote['targetUid'],
        'displayName'    => $activeVote['targetName'],
        'wasSpy'         => $elimEval['wasSpy'],
        'eliminatedAtMs' => $now,
    ]]);

    if ($elimEval['outcome'] === 'final_spy_last_chance') {
        $room['status'] = 'spy_guess';
        $room['eliminatedUids'] = $nextEliminated;
        $room['eliminationLog'] = $nextLog;
        $room['activeVote'] = null;
        $room['pendingSpyGuess'] = [
            'spyUid'          => $activeVote['targetUid'],
            'spyName'         => $activeVote['targetName'],
            'guessedLocation' => '',
            'submittedAtMs'   => $now,
        ];
        $room['updatedAt'] = $now;
        $pushSys("{$activeVote['targetName']} adalah Penyusup terakhir! Dia dapat 1 Kesempatan Terakhir menebak Kata Warga!");
        return ['outcome' => 'final_spy_last_chance'];
    }

    if ($elimEval['outcome'] === 'spies_outnumber') {
        $deltas = yukmain_calculate_kata_kata_deltas(
            array_column($active, 'uid'),
            $serverState['spyUids'],
            'mata_mata',
            'spies_outnumber'
        );
        yukmain_apply_score_deltas($tx, $roomId, $playersByUid, $deltas, $now);

        $reason = "{$activeVote['targetName']} tereliminasi! Jumlah Penyusup menyamai Warga — Tim Penyusup menang!";
        $room['status'] = 'round_end';
        $room['currentMatchRounds'] = ((int) ($room['currentMatchRounds'] ?? 0)) + 1;
        $room['eliminatedUids'] = $nextEliminated;
        $room['eliminationLog'] = $nextLog;
        $room['activeVote'] = null;
        $room['pendingSpyGuess'] = null;
        $room['lastRoundResult'] = [
            'roundNumber'     => $room['roundNumber'],
            'winnerTeam'      => 'mata_mata',
            'reason'          => $reason,
            'locationName'    => $serverState['locationName'],
            'guessedLocation' => null,
            'citizenWord'     => $serverState['citizenWord'],
            'spyWord'         => $serverState['spyWord'],
            'spyUids'         => $serverState['spyUids'],
            'spyNames'        => $serverState['spyNames'],
            'resolvedAtMs'    => $now,
            'scoresApplied'   => true,
        ];
        $room['updatedAt'] = $now;
        $pushSys($reason);
        return ['outcome' => 'spies_outnumber'];
    }

    $room['status'] = 'playing';
    $room['eliminatedUids'] = $nextEliminated;
    $room['eliminationLog'] = $nextLog;
    $room['activeVote'] = null;
    $room['updatedAt'] = $now;
    $pushSys(
        $elimEval['wasSpy']
            ? "{$activeVote['targetName']} (Penyusup) tereliminasi! Masih ada Penyusup lain."
            : "{$activeVote['targetName']} (Warga) tereliminasi! Permainan berlanjut."
    );
    return ['outcome' => 'continue'];
}

function yukmain_reconcile_active_vote_after_roster_change(
    PDO $tx,
    string $roomId,
    array &$room,
    array $players,
    int $now,
    callable $pushSys
): void {
    if (($room['status'] ?? 'lobby') !== 'voting' || empty($room['activeVote'])) {
        return;
    }
    $activeVote = $room['activeVote'];
    $playersByUid = [];
    foreach ($players as $p) {
        $playersByUid[$p['uid']] = $p;
    }
    $targetUid = (string) ($activeVote['targetUid'] ?? '');
    $target = $playersByUid[$targetUid] ?? null;
    if (!$target || !empty($target['isBrb'])) {
        $room['status'] = 'playing';
        $room['activeVote'] = null;
        $room['updatedAt'] = $now;
        $pushSys("Voting terhadap {$activeVote['targetName']} dibatalkan karena tertuduh keluar atau BRB.");
        return;
    }

    $serverState = null;
    if (!empty($room['currentRoundId'])) {
        $serverState = yukmain_load_server_state($tx, $roomId, (string) $room['currentRoundId']);
    }
    if (!$serverState) {
        return;
    }

    if (($room['gameType'] ?? '') === 'spyfall') {
        yukmain_resolve_spyfall_majority_vote(
            $tx,
            $roomId,
            $room,
            $players,
            $playersByUid,
            $serverState,
            $activeVote,
            $now,
            $pushSys
        );
    } elseif (($room['gameType'] ?? '') === 'kata_kata') {
        yukmain_resolve_kata_kata_majority_vote(
            $tx,
            $roomId,
            $room,
            $players,
            $playersByUid,
            $serverState,
            $activeVote,
            $now,
            $pushSys
        );
    }
}

function yukmain_enter_cuma_bercanda_voting(
    PDO $tx,
    string $roomId,
    string $roundId,
    array &$room,
    ?array &$serverState,
    array $cb,
    int $now,
    callable $pushSys
): array {
    $submissionsByUid = yukmain_load_submissions($tx, $roomId, 'bercanda_pick', $roundId);
    $ghostPool = yukmain_merge_bercanda_word_pool(
        $room['enabledPacks'] ?? ['tongkrongan', 'kantor_kampus'],
        $room['customBercandaCards'] ?? []
    );
    $ghostDeckIds = is_array($serverState['bercandaWordDeckIds'] ?? null)
        ? $serverState['bercandaWordDeckIds']
        : [];

    $trans = yukmain_transition_bercanda_to_voting($cb, $submissionsByUid, $ghostPool, $ghostDeckIds);

    if (is_array($serverState)) {
        $serverState['bercandaEntriesMeta'] = $trans['entriesMeta'];
        if (!empty($trans['nextWordDeckIds'])) {
            $serverState['bercandaWordDeckIds'] = $trans['nextWordDeckIds'];
        }
        yukmain_save_server_state($tx, $roomId, $roundId, $serverState, $now);
    }

    foreach ($trans['ownedEntryIdsByUid'] as $uid => $entryId) {
        $sec = yukmain_load_round_secret($tx, $roomId, $roundId, (string) $uid);
        if (is_array($sec)) {
            $sec['bercandaOwnedEntryId'] = $entryId;
            yukmain_save_round_secret_single($tx, $roomId, $roundId, (string) $uid, $sec, $now);
        }
    }

    $room['cumaBercandaState'] = $trans['nextState'];
    $room['updatedAt'] = $now;
    $count = count($trans['nextState']['entries']);
    $pushSys("Semua {$count} kalimat lengkap siap di meja! Saatnya voting upvote secara anonim.");
    return ['phase' => 'voting', 'entryCount' => $count];
}

function yukmain_finalize_cuma_bercanda_reveal_php(
    PDO $tx,
    string $roomId,
    array &$playersByUid,
    array &$room,
    ?array $serverState,
    array $cb,
    int $now,
    callable $pushSys
): array {
    $entriesMeta = is_array($serverState['bercandaEntriesMeta'] ?? null)
        ? $serverState['bercandaEntriesMeta']
        : [];
    $rev = yukmain_finalize_bercanda_reveal(
        $cb,
        $entriesMeta,
        (int) ($room['roundNumber'] ?? 1),
        $now
    );

    yukmain_apply_score_deltas($tx, $roomId, $playersByUid, $rev['scoreDeltas'], $now);

    $room['status'] = 'round_end';
    $room['currentMatchRounds'] = ((int) ($room['currentMatchRounds'] ?? 0)) + 1;
    $room['cumaBercandaState'] = $rev['nextState'];
    $room['lastRoundResult'] = $rev['roundResult'];
    $room['updatedAt'] = $now;

    $pushSys((string) $rev['roundResult']['reason']);
    return [
        'revealed'       => true,
        'winnerEntryIds' => $rev['nextState']['winnerEntryIds'],
    ];
}

function yukmain_finalize_bos_if_game_over(
    PDO $tx,
    string $roomId,
    array &$room,
    array &$playersByUid,
    array $bosState,
    int $now,
    callable $pushSys
): void {
    if (($bosState['phase'] ?? '') !== 'GAME_OVER' || !empty($room['lastRoundResult']['scoresApplied'])) {
        return;
    }
    $deltas = yukmain_bos_build_score_deltas($bosState);
    yukmain_apply_score_deltas($tx, $roomId, $playersByUid, $deltas, $now);

    $reason = (string) ($bosState['winReason'] ?? 'Pertandingan Bos Kaki Lima selesai!');
    $room['status'] = 'round_end';
    $room['currentMatchRounds'] = ((int) ($room['currentMatchRounds'] ?? 0)) + 1;
    $room['lastRoundResult'] = [
        'roundNumber'     => (int) ($room['roundNumber'] ?? 1),
        'winnerTeam'      => 'bos_kaki_lima',
        'reason'          => $reason,
        'locationName'    => 'Papan Nusantara Bos Kaki Lima',
        'guessedLocation' => null,
        'spyUids'         => $bosState['winnerUids'] ?? [],
        'spyNames'        => $bosState['winnerNames'] ?? [],
        'resolvedAtMs'    => $now,
        'scoresApplied'   => true,
    ];
    $pushSys($reason);
}

function yukmain_finalize_serikat_if_game_over(
    PDO $tx,
    string $roomId,
    array &$room,
    array &$playersByUid,
    array $serikatState,
    int $now,
    callable $pushSys
): void {
    if (($serikatState['phase'] ?? '') !== 'GAME_OVER' || !empty($room['lastRoundResult']['scoresApplied'])) {
        return;
    }
    $deltas = yukmain_serikat_build_score_deltas($serikatState);
    yukmain_apply_score_deltas($tx, $roomId, $playersByUid, $deltas, $now);

    $winnerNames = is_array($serikatState['winnerNames'] ?? null) ? $serikatState['winnerNames'] : [];
    $winLabel = !empty($winnerNames) ? implode(', ', $winnerNames) : 'Pemenang Serikat Dagang';
    $reason = "{$winLabel} memenangkan Serikat Dagang!";
    $room['status'] = 'round_end';
    $room['currentMatchRounds'] = ((int) ($room['currentMatchRounds'] ?? 0)) + 1;
    $room['lastRoundResult'] = [
        'roundNumber'     => (int) ($room['roundNumber'] ?? 1),
        'winnerTeam'      => 'serikat_dagang',
        'reason'          => $reason,
        'locationName'    => 'Kepulauan Serikat Dagang',
        'guessedLocation' => null,
        'spyUids'         => $serikatState['winnerUids'] ?? [],
        'spyNames'        => $winnerNames,
        'resolvedAtMs'    => $now,
        'scoresApplied'   => true,
    ];
    $pushSys($reason);
}

