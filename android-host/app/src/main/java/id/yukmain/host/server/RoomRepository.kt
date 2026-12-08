package id.yukmain.host.server

import android.content.ContentValues
import android.database.sqlite.SQLiteDatabase
import id.yukmain.host.data.ApiHttpException
import id.yukmain.host.data.AuthUser
import id.yukmain.host.data.YukMainDbHelper
import id.yukmain.host.engine.BridgeException
import id.yukmain.host.engine.QuickJsEngineBridge
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.ConcurrentHashMap

data class BotDecisionContext(
    val roomId: String,
    val version: Long,
    val room: JSONObject,
    val players: JSONArray,
    val secretsByUid: JSONObject,
)

class RoomRepository(
    private val dbHelper: YukMainDbHelper,
    private val engineBridge: QuickJsEngineBridge,
    private val wsHub: WsConnectionHub,
) {
    private val roomMutexes = ConcurrentHashMap<String, Mutex>()
    private val lifecycleMutex = Mutex()

    private val _activeRoomCode = MutableStateFlow<String?>(null)
    val activeRoomCode: StateFlow<String?> = _activeRoomCode.asStateFlow()

    private val _onlinePlayerCount = MutableStateFlow(0)
    val onlinePlayerCount: StateFlow<Int> = _onlinePlayerCount.asStateFlow()

    private val _roomEvents = MutableSharedFlow<Pair<String, Long>>(extraBufferCapacity = 64)
    val roomEvents: SharedFlow<Pair<String, Long>> = _roomEvents.asSharedFlow()

    private suspend fun notifyRoomUpdated(roomId: String, version: Long) {
        wsHub.broadcastVersion(roomId, version)
        _roomEvents.tryEmit(roomId to version)
    }

    private fun mutexFor(roomId: String): Mutex =
        roomMutexes.computeIfAbsent(roomId) { Mutex() }

    suspend fun createRoom(user: AuthUser, rawGameType: String): JSONObject {
        val gameType = if (rawGameType in ALLOWED_GAME_TYPES) rawGameType else "spyfall"
        val roomId: String
        val code: String

        lifecycleMutex.withLock {
            val db = dbHelper.writableDatabase
            val nowMs = System.currentTimeMillis()
            code = generateUniqueCodeLocked(db)
            roomId = "rm_${nowMs}_${dbHelper.randomHex(4)}"
            val roomJson = engineBridge.buildDefaultRoom(
                roomId = roomId,
                code = code,
                gameType = gameType,
                hostUid = user.uid,
                nowMs = nowMs,
            )

            db.beginTransaction()
            try {
                db.insertOrThrow(
                    "rooms",
                    null,
                    ContentValues().apply {
                        put("id", roomId)
                        put("code", code)
                        put("game_type", gameType)
                        put("host_uid", user.uid)
                        put("status", "lobby")
                        put("round_number", 0)
                        put("current_round_id", "")
                        put("current_match_rounds", 0)
                        putNull("last_empty_at_ms")
                        put("room_json", roomJson.toString())
                        put("version", 1L)
                        put("created_at_ms", nowMs)
                        put("updated_at_ms", nowMs)
                    }
                )

                val safeName = user.displayName.take(64)
                db.insertOrThrow(
                    "room_players",
                    null,
                    ContentValues().apply {
                        put("room_id", roomId)
                        put("uid", user.uid)
                        put("display_name", safeName)
                        put("avatar_color", user.avatarColor)
                        put("is_host", 1)
                        put("score", 0)
                        put("is_ready", 1)
                        put("controller_uid", user.uid)
                        put("is_numpang", 0)
                        put("is_brb", 0)
                        put("joined_at_ms", nowMs)
                        put("updated_at_ms", nowMs)
                    }
                )

                upsertPresenceLocked(db, roomId, user.uid, safeName, isStage = false, online = true, nowMs = nowMs)
                insertAndPruneChatLocked(
                    db = db,
                    roomId = roomId,
                    senderUid = "system",
                    senderName = "Yuk Main",
                    text = "Ruang $code dibuat oleh ${user.displayName}. Bagikan kode ke temanmu!",
                    type = "system",
                    nowMs = nowMs,
                )
                db.setTransactionSuccessful()
            } finally {
                db.endTransaction()
            }
            refreshTelemetryLocked(db)
        }

        return JSONObject().apply {
            put("roomId", roomId)
            put("code", code)
        }
    }

    suspend fun joinRoom(user: AuthUser, rawCode: String, isStage: Boolean): JSONObject {
        val code = rawCode.trim().uppercase()
        if (!ROOM_CODE_REGEX.matches(code)) {
            throw ApiHttpException(400, "Format kode ruang tidak valid.")
        }

        val resolvedRoomId = lifecycleMutex.withLock {
            val db = dbHelper.readableDatabase
            db.rawQuery("SELECT id FROM rooms WHERE code = ? LIMIT 1", arrayOf(code)).use { c ->
                if (!c.moveToFirst()) {
                    throw ApiHttpException(404, "Ruang dengan kode $code tidak ditemukan.")
                }
                c.getString(0)
            }
        }

        var broadcastVer: Long? = null
        mutexFor(resolvedRoomId).withLock {
            val db = dbHelper.writableDatabase
            val nowMs = System.currentTimeMillis()
            db.beginTransaction()
            try {
                val row = loadRoomRowLocked(db, resolvedRoomId)
                    ?: throw ApiHttpException(404, "Ruang dengan kode $code tidak ditemukan.")

                if (isStage) {
                    val stageKey = "stage_${user.uid}"
                    upsertPresenceLocked(db, resolvedRoomId, stageKey, "Layar Panggung", isStage = true, online = true, nowMs = nowMs)
                    val nextVer = row.version + 1L
                    db.update(
                        "rooms",
                        ContentValues().apply {
                            put("version", nextVer)
                            put("updated_at_ms", nowMs)
                        },
                        "id = ?",
                        arrayOf(resolvedRoomId)
                    )
                    insertAndPruneChatLocked(
                        db = db,
                        roomId = resolvedRoomId,
                        senderUid = "system",
                        senderName = "Yuk Main",
                        text = "Layar Panggung terhubung ke ruang.",
                        type = "system",
                        nowMs = nowMs,
                    )
                    broadcastVer = nextVer
                } else {
                    val resetOutcome = maybeResetExpiredRoomLocked(db, row, user.uid, nowMs)
                    val room = resetOutcome.room
                    val players = loadPlayersJsonLocked(db, resolvedRoomId)
                    val existing = findPlayerInArray(players, user.uid)
                    val safeName = user.displayName.take(64)

                    if (existing != null) {
                        db.update(
                            "room_players",
                            ContentValues().apply {
                                put("display_name", safeName)
                                put("avatar_color", user.avatarColor)
                                put("updated_at_ms", nowMs)
                            },
                            "room_id = ? AND uid = ?",
                            arrayOf(resolvedRoomId, user.uid)
                        )
                    } else {
                        if (room.optString("status", "lobby") != "lobby") {
                            throw ApiHttpException(400, "Permainan sedang berlangsung. Tunggu Host kembali ke lobi.")
                        }
                        if (players.length() >= 12) {
                            throw ApiHttpException(400, "Ruang sudah penuh (maksimal 12 pemain).")
                        }
                        db.insertOrThrow(
                            "room_players",
                            null,
                            ContentValues().apply {
                                put("room_id", resolvedRoomId)
                                put("uid", user.uid)
                                put("display_name", safeName)
                                put("avatar_color", user.avatarColor)
                                put("is_host", 0)
                                put("score", 0)
                                put("is_ready", 0)
                                put("controller_uid", user.uid)
                                put("is_numpang", 0)
                                put("is_brb", 0)
                                put("joined_at_ms", nowMs)
                                put("updated_at_ms", nowMs)
                            }
                        )
                        insertAndPruneChatLocked(
                            db = db,
                            roomId = resolvedRoomId,
                            senderUid = "system",
                            senderName = "Yuk Main",
                            text = "${user.displayName} bergabung ke ruang.",
                            type = "system",
                            nowMs = nowMs,
                        )
                    }

                    upsertPresenceLocked(db, resolvedRoomId, user.uid, safeName, isStage = false, online = true, nowMs = nowMs)
                    room.put("updatedAt", nowMs)
                    broadcastVer = saveRoomRowLocked(db, room, lastEmptyAtMs = null, currentVersion = resetOutcome.version)
                }

                db.setTransactionSuccessful()
                refreshTelemetryLocked(db)
            } finally {
                db.endTransaction()
            }
        }

        broadcastVer?.let { notifyRoomUpdated(resolvedRoomId, it) }
        return JSONObject().apply {
            put("roomId", resolvedRoomId)
            put("code", code)
        }
    }

    suspend fun checkReset(user: AuthUser, roomId: String): JSONObject {
        var resultJson = JSONObject()
        var broadcastVer: Long? = null

        mutexFor(roomId).withLock {
            val db = dbHelper.writableDatabase
            val nowMs = System.currentTimeMillis()
            db.beginTransaction()
            try {
                val row = loadRoomRowLocked(db, roomId)
                if (row == null) {
                    resultJson = JSONObject().apply {
                        put("resetPerformed", false)
                        put("roomData", JSONObject.NULL)
                    }
                } else {
                    val outcome = maybeResetExpiredRoomLocked(db, row, user.uid, nowMs)
                    if (outcome.resetPerformed) {
                        broadcastVer = outcome.version
                    }
                    resultJson = JSONObject().apply {
                        put("resetPerformed", outcome.resetPerformed)
                        put("roomData", outcome.room)
                    }
                }
                db.setTransactionSuccessful()
            } finally {
                db.endTransaction()
            }
        }

        broadcastVer?.let { notifyRoomUpdated(roomId, it) }
        return resultJson
    }

    suspend fun leaveRoom(user: AuthUser, roomId: String): JSONObject {
        var deleted = false
        var broadcastVer: Long? = null

        mutexFor(roomId).withLock {
            val db = dbHelper.writableDatabase
            val nowMs = System.currentTimeMillis()
            val row = loadRoomRowLocked(db, roomId)
            if (row == null) {
                deleted = true
            } else {
                val playersBefore = loadPlayersJsonLocked(db, roomId)
                val leavingPlayer = findPlayerInArray(playersBefore, user.uid)

                db.beginTransaction()
                try {
                    db.delete(
                        "room_players",
                        "room_id = ? AND (uid = ? OR (is_numpang = 1 AND controller_uid = ?))",
                        arrayOf(roomId, user.uid, user.uid)
                    )
                    db.delete(
                        "room_presence",
                        "room_id = ? AND uid = ?",
                        arrayOf(roomId, user.uid)
                    )

                    val remaining = loadPlayersJsonLocked(db, roomId)
                    var hasHumanRemaining = false
                    for (i in 0 until remaining.length()) {
                        val remUid = remaining.getJSONObject(i).optString("uid", "")
                        if (!isBotUid(remUid)) {
                            hasHumanRemaining = true
                            break
                        }
                    }
                    if (!hasHumanRemaining) {
                        db.delete("room_players", "room_id = ?", arrayOf(roomId))
                        db.delete("rooms", "id = ?", arrayOf(roomId))
                        deleted = true
                        db.setTransactionSuccessful()
                    } else {
                        val roundId = row.room.optString("currentRoundId", "")
                        val serverState = if (roundId.isNotEmpty()) loadServerStateLocked(db, roomId, roundId) else null
                        val secretsMap = if (roundId.isNotEmpty()) loadAllRoundSecretsLocked(db, roomId, roundId) else JSONObject()
                        val input = JSONObject().apply {
                            put("room", row.room)
                            put("players", remaining)
                            put("senderUid", user.uid)
                            if (serverState != null) put("serverState", serverState)
                            put("playerSecretsByUid", secretsMap)
                            put("nowMs", nowMs)
                            put("randomHex", dbHelper.randomHex(8))
                        }
                        val diff = try {
                            engineBridge.reconcileDeparture(input)
                        } catch (e: BridgeException) {
                            throw ApiHttpException(e.status, e.message)
                        }

                        val newVer = applyBridgeDiffLocked(
                            db = db,
                            roomId = roomId,
                            roomCode = row.code,
                            currentVersion = row.version,
                            diff = diff,
                            nowMs = nowMs,
                        )
                        val hostTransferredName = extractNewHostName(diff, remaining)
                        if (leavingPlayer != null) {
                            val leaveName = leavingPlayer.optString("displayName", "Pemain")
                            val leaveText = if (hostTransferredName != null) {
                                "$leaveName keluar dari ruang. $hostTransferredName sekarang menjadi Host!"
                            } else {
                                "$leaveName keluar dari ruang."
                            }
                            insertAndPruneChatLocked(
                                db = db,
                                roomId = roomId,
                                senderUid = "system",
                                senderName = "Yuk Main",
                                text = leaveText,
                                type = "system",
                                nowMs = nowMs,
                            )
                        }
                        broadcastVer = newVer
                        db.setTransactionSuccessful()
                    }
                    refreshTelemetryLocked(db)
                } finally {
                    db.endTransaction()
                }
            }
        }

        if (deleted) {
            roomMutexes.remove(roomId)
        }
        broadcastVer?.let { notifyRoomUpdated(roomId, it) }
        return JSONObject().apply {
            put("ok", true)
            put("deleted", deleted)
        }
    }

    suspend fun dispatchAction(
        user: AuthUser,
        roomId: String,
        action: String,
        payload: JSONObject,
    ): JSONObject {
        if (action == "addBotPlayer") {
            return addBotPlayer(user, roomId)
        }
        if (action == "removeBotPlayer") {
            return removeBotPlayer(user, roomId, payload)
        }

        var responseJson = JSONObject()
        var deleted = false
        var broadcastVer: Long? = null

        mutexFor(roomId).withLock {
            val db = dbHelper.writableDatabase
            val nowMs = System.currentTimeMillis()
            val row = loadRoomRowLocked(db, roomId)
                ?: throw ApiHttpException(404, "Ruang tidak ditemukan.")

            val players = loadPlayersJsonLocked(db, roomId)
            val playersForBridge = if (action == "addNumpangPlayer") {
                JSONArray().apply {
                    for (i in 0 until players.length()) {
                        val copy = JSONObject(players.getJSONObject(i).toString())
                        if (isBotUid(copy.optString("uid", ""))) {
                            copy.put("isNumpang", false)
                        }
                        put(copy)
                    }
                }
            } else {
                players
            }
            val presence = loadPresenceMapLocked(db, roomId)
            val roundId = row.room.optString("currentRoundId", "")
            val serverState = if (roundId.isNotEmpty()) loadServerStateLocked(db, roomId, roundId) else null
            val playerSecrets = if (roundId.isNotEmpty()) loadAllRoundSecretsLocked(db, roomId, roundId) else JSONObject()
            val submissions = loadRelevantSubmissionsLocked(db, roomId, row.room, action)
            val actorSecret = playerSecrets.optJSONObject(user.uid)

            val bridgeInput = JSONObject().apply {
                put("room", row.room)
                put("players", playersForBridge)
                put("senderUid", user.uid)
                put("senderDisplayName", user.displayName)
                put("action", action)
                put("payload", payload)
                if (serverState != null) put("serverState", serverState)
                if (actorSecret != null) put("actorSecret", actorSecret)
                put("playerSecretsByUid", playerSecrets)
                put("submissionsByUid", submissions)
                put("presence", presence)
                put("nowMs", nowMs)
                put("randomHex", dbHelper.randomHex(8))
            }

            val diff = try {
                engineBridge.dispatchRoomAction(bridgeInput)
            } catch (e: BridgeException) {
                throw ApiHttpException(e.status, e.message)
            }

            db.beginTransaction()
            try {
                if (diff.optBoolean("deletedRoom", false)) {
                    db.delete("rooms", "id = ?", arrayOf(roomId))
                    deleted = true
                } else {
                    if (action == "switchRoomGameType") {
                        val newGameType = diff.getJSONObject("room").optString("gameType", "")
                        if (newGameType !in BOARD_GAME_TYPES) {
                            val deletedBots = db.delete(
                                "room_players",
                                "room_id = ? AND uid LIKE 'bot_%'",
                                arrayOf(roomId),
                            )
                            if (deletedBots > 0) {
                                insertAndPruneChatLocked(
                                    db = db,
                                    roomId = roomId,
                                    senderUid = "system",
                                    senderName = "Yuk Main",
                                    text = "Bot AI otomatis dilepas karena game diganti ke mode non-papan.",
                                    type = "system",
                                    nowMs = nowMs,
                                )
                            }
                        }
                    }
                    broadcastVer = applyBridgeDiffLocked(
                        db = db,
                        roomId = roomId,
                        roomCode = row.code,
                        currentVersion = row.version,
                        diff = diff,
                        nowMs = nowMs,
                    )
                }
                refreshTelemetryLocked(db)
                db.setTransactionSuccessful()
            } finally {
                db.endTransaction()
            }

            val resultObj = diff.optJSONObject("result") ?: JSONObject()
            responseJson = JSONObject().apply {
                put("ok", true)
                put("result", resultObj)
                if (deleted) {
                    put("deleted", true)
                }
                val keys = resultObj.keys()
                while (keys.hasNext()) {
                    val k = keys.next()
                    put(k, resultObj.get(k))
                }
            }
        }

        if (deleted) {
            roomMutexes.remove(roomId)
        }
        broadcastVer?.let { notifyRoomUpdated(roomId, it) }
        return responseJson
    }

    private suspend fun addBotPlayer(user: AuthUser, roomId: String): JSONObject {
        var broadcastVer: Long? = null
        var botUid = ""
        var botName = ""

        mutexFor(roomId).withLock {
            val db = dbHelper.writableDatabase
            val nowMs = System.currentTimeMillis()
            val row = loadRoomRowLocked(db, roomId)
                ?: throw ApiHttpException(404, "Ruang tidak ditemukan.")

            val room = row.room
            if (room.optString("hostUid", "") != user.uid) {
                throw ApiHttpException(403, "Hanya Host yang bisa menambah Bot AI.")
            }
            if (room.optString("status", "lobby") != "lobby") {
                throw ApiHttpException(400, "Bot AI hanya bisa ditambahkan saat di lobi.")
            }
            val gameType = room.optString("gameType", "")
            if (gameType !in BOARD_GAME_TYPES) {
                throw ApiHttpException(400, "Bot AI hanya tersedia untuk Ular Tangga RP, Bos Kaki Lima, dan Serikat Dagang.")
            }

            val players = loadPlayersJsonLocked(db, roomId)
            val maxAllowed = when (gameType) {
                "bos_kaki_lima" -> 8
                "serikat_dagang" -> 6
                else -> 12
            }
            if (players.length() >= maxAllowed) {
                throw ApiHttpException(400, "Kapasitas pemain ruang sudah penuh (maksimal $maxAllowed).")
            }

            var botCount = 0
            val usedNames = HashSet<String>()
            for (i in 0 until players.length()) {
                val p = players.getJSONObject(i)
                usedNames.add(p.optString("displayName", ""))
                if (isBotUid(p.optString("uid", ""))) {
                    botCount++
                }
            }
            if (botCount >= MAX_BOTS_PER_ROOM) {
                throw ApiHttpException(400, "Maksimal $MAX_BOTS_PER_ROOM Bot AI per ruang.")
            }

            botUid = "bot_${dbHelper.randomHex(4)}"
            botName = BOT_NAME_POOL.firstOrNull { it !in usedNames } ?: "Bot ${botCount + 1}"
            val botColor = BOT_AVATAR_PALETTE[(botCount + usedNames.size) % BOT_AVATAR_PALETTE.size]

            db.beginTransaction()
            try {
                db.insertOrThrow(
                    "room_players",
                    null,
                    ContentValues().apply {
                        put("room_id", roomId)
                        put("uid", botUid)
                        put("display_name", botName)
                        put("avatar_color", botColor)
                        put("is_host", 0)
                        put("score", 0)
                        put("is_ready", 1)
                        put("controller_uid", user.uid)
                        put("is_numpang", 1)
                        put("is_brb", 0)
                        put("joined_at_ms", nowMs)
                        put("updated_at_ms", nowMs)
                    },
                )
                insertAndPruneChatLocked(
                    db = db,
                    roomId = roomId,
                    senderUid = "system",
                    senderName = "Yuk Main",
                    text = "$botName (Bot AI) bergabung ke papan.",
                    type = "system",
                    nowMs = nowMs,
                )
                room.put("updatedAt", nowMs)
                broadcastVer = saveRoomRowLocked(db, room, lastEmptyAtMs = null, currentVersion = row.version)
                refreshTelemetryLocked(db)
                db.setTransactionSuccessful()
            } finally {
                db.endTransaction()
            }
        }

        broadcastVer?.let { notifyRoomUpdated(roomId, it) }
        return JSONObject().apply {
            put("ok", true)
            put("botUid", botUid)
            put("botName", botName)
        }
    }

    private suspend fun removeBotPlayer(user: AuthUser, roomId: String, payload: JSONObject): JSONObject {
        var broadcastVer: Long? = null
        val targetUid = payload.optString("botUid", payload.optString("uid", "")).trim()
        if (!isBotUid(targetUid)) {
            throw ApiHttpException(400, "ID Bot tidak valid.")
        }

        mutexFor(roomId).withLock {
            val db = dbHelper.writableDatabase
            val nowMs = System.currentTimeMillis()
            val row = loadRoomRowLocked(db, roomId)
                ?: throw ApiHttpException(404, "Ruang tidak ditemukan.")

            val room = row.room
            if (room.optString("hostUid", "") != user.uid) {
                throw ApiHttpException(403, "Hanya Host yang bisa menghapus Bot AI.")
            }
            if (room.optString("status", "lobby") != "lobby") {
                throw ApiHttpException(400, "Bot AI hanya bisa dihapus saat di lobi.")
            }

            val players = loadPlayersJsonLocked(db, roomId)
            val botPlayer = findPlayerInArray(players, targetUid) ?: return JSONObject().put("ok", true)
            val botName = botPlayer.optString("displayName", "Bot AI")

            db.beginTransaction()
            try {
                db.delete("room_players", "room_id = ? AND uid = ?", arrayOf(roomId, targetUid))
                insertAndPruneChatLocked(
                    db = db,
                    roomId = roomId,
                    senderUid = "system",
                    senderName = "Yuk Main",
                    text = "$botName (Bot AI) dikeluarkan dari ruang.",
                    type = "system",
                    nowMs = nowMs,
                )
                room.put("updatedAt", nowMs)
                broadcastVer = saveRoomRowLocked(db, room, lastEmptyAtMs = null, currentVersion = row.version)
                refreshTelemetryLocked(db)
                db.setTransactionSuccessful()
            } finally {
                db.endTransaction()
            }
        }

        broadcastVer?.let { notifyRoomUpdated(roomId, it) }
        return JSONObject().put("ok", true)
    }

    fun listActiveBotCandidateRoomIds(): List<String> {
        val ids = ArrayList<String>()
        dbHelper.readableDatabase.rawQuery(
            "SELECT id FROM rooms WHERE status = 'playing' AND game_type IN ('ular_tangga', 'bos_kaki_lima', 'serikat_dagang')",
            null,
        ).use { c ->
            while (c.moveToNext()) {
                ids.add(c.getString(0))
            }
        }
        return ids
    }

    suspend fun loadBotDecisionContext(roomId: String): BotDecisionContext? {
        return mutexFor(roomId).withLock {
            val db = dbHelper.readableDatabase
            val row = loadRoomRowLocked(db, roomId) ?: return@withLock null
            val players = loadPlayersJsonLocked(db, roomId)
            val roundId = row.room.optString("currentRoundId", "")
            val secrets = if (roundId.isNotEmpty()) loadAllRoundSecretsLocked(db, roomId, roundId) else JSONObject()
            BotDecisionContext(
                roomId = roomId,
                version = row.version,
                room = row.room,
                players = players,
                secretsByUid = secrets,
            )
        }
    }

    suspend fun dispatchBotAction(
        roomId: String,
        expectedVersion: Long,
        action: String,
        payload: JSONObject,
    ): Boolean {
        var broadcastVer: Long? = null
        var executed = false

        mutexFor(roomId).withLock {
            val db = dbHelper.writableDatabase
            val nowMs = System.currentTimeMillis()
            val row = loadRoomRowLocked(db, roomId) ?: return@withLock
            if (row.version != expectedVersion) return@withLock
            if (row.room.optString("status", "lobby") != "playing") return@withLock

            val hostUid = row.room.optString("hostUid", "")
            if (hostUid.isEmpty()) return@withLock

            val players = loadPlayersJsonLocked(db, roomId)
            val hostPlayer = findPlayerInArray(players, hostUid) ?: return@withLock
            val hostUser = AuthUser(
                uid = hostUid,
                username = null,
                displayName = hostPlayer.optString("displayName", "Host"),
                avatarColor = hostPlayer.optString("avatarColor", "#F59E0B"),
                isAnonymous = false,
                gamesPlayed = 0,
                wins = 0,
            )

            val presence = loadPresenceMapLocked(db, roomId)
            val roundId = row.room.optString("currentRoundId", "")
            val serverState = if (roundId.isNotEmpty()) loadServerStateLocked(db, roomId, roundId) else null
            val playerSecrets = if (roundId.isNotEmpty()) loadAllRoundSecretsLocked(db, roomId, roundId) else JSONObject()
            val submissions = loadRelevantSubmissionsLocked(db, roomId, row.room, action)
            val actorSecret = playerSecrets.optJSONObject(hostUser.uid)

            val bridgeInput = JSONObject().apply {
                put("room", row.room)
                put("players", players)
                put("senderUid", hostUser.uid)
                put("senderDisplayName", hostUser.displayName)
                put("action", action)
                put("payload", payload)
                if (serverState != null) put("serverState", serverState)
                if (actorSecret != null) put("actorSecret", actorSecret)
                put("playerSecretsByUid", playerSecrets)
                put("submissionsByUid", submissions)
                put("presence", presence)
                put("nowMs", nowMs)
                put("randomHex", dbHelper.randomHex(8))
            }

            val diff = try {
                engineBridge.dispatchRoomAction(bridgeInput)
            } catch (_: Throwable) {
                return@withLock
            }

            db.beginTransaction()
            try {
                if (!diff.optBoolean("deletedRoom", false)) {
                    broadcastVer = applyBridgeDiffLocked(
                        db = db,
                        roomId = roomId,
                        roomCode = row.code,
                        currentVersion = row.version,
                        diff = diff,
                        nowMs = nowMs,
                    )
                    executed = true
                }
                refreshTelemetryLocked(db)
                db.setTransactionSuccessful()
            } finally {
                db.endTransaction()
            }
        }

        broadcastVer?.let { notifyRoomUpdated(roomId, it) }
        return executed
    }

    suspend fun insertChat(user: AuthUser, roomId: String, rawText: String): JSONObject {
        var msgJson = JSONObject()
        var broadcastVer: Long? = null

        mutexFor(roomId).withLock {
            val db = dbHelper.writableDatabase
            val nowMs = System.currentTimeMillis()
            db.beginTransaction()
            try {
                val row = loadRoomRowLocked(db, roomId)
                    ?: throw ApiHttpException(404, "Ruang tidak ditemukan.")
                msgJson = insertAndPruneChatLocked(
                    db = db,
                    roomId = roomId,
                    senderUid = user.uid,
                    senderName = user.displayName,
                    text = rawText,
                    type = "chat",
                    nowMs = nowMs,
                )
                val nextVer = row.version + 1L
                db.update(
                    "rooms",
                    ContentValues().apply {
                        put("version", nextVer)
                        put("updated_at_ms", nowMs)
                    },
                    "id = ?",
                    arrayOf(roomId)
                )
                broadcastVer = nextVer
                db.setTransactionSuccessful()
            } finally {
                db.endTransaction()
            }
        }

        broadcastVer?.let { notifyRoomUpdated(roomId, it) }
        return JSONObject().apply {
            put("ok", true)
            put("message", msgJson)
        }
    }

    suspend fun getSnapshot(
        user: AuthUser,
        roomId: String,
        isStage: Boolean,
        heartbeat: Boolean,
        sinceVersion: Long,
    ): JSONObject {
        var resetVersionBroadcast: Long? = null

        if (heartbeat) {
            mutexFor(roomId).withLock {
                val db = dbHelper.writableDatabase
                val nowMs = System.currentTimeMillis()
                db.beginTransaction()
                try {
                    val row = loadRoomRowLocked(db, roomId)
                    if (row != null) {
                        var allowHeartbeat = true
                        if (!isStage) {
                            db.rawQuery(
                                "SELECT 1 FROM room_players WHERE room_id = ? AND uid = ? LIMIT 1",
                                arrayOf(roomId, user.uid)
                            ).use { c ->
                                allowHeartbeat = c.moveToFirst()
                            }
                        }
                        if (allowHeartbeat) {
                            val resetRes = maybeResetExpiredRoomLocked(db, row, user.uid, nowMs)
                            if (resetRes.resetPerformed) {
                                resetVersionBroadcast = resetRes.version
                            }
                            val presenceUid = if (isStage) "stage_${user.uid}" else user.uid
                            val presenceName = if (isStage) "Layar Panggung" else user.displayName
                            upsertPresenceLocked(db, roomId, presenceUid, presenceName, isStage = isStage, online = true, nowMs = nowMs)

                            db.execSQL(
                                "UPDATE room_presence SET online = 0 WHERE room_id = ? AND online = 1 AND last_seen_ms < ?",
                                arrayOf(roomId, (nowMs - STALE_PRESENCE_MS).toString())
                            )

                            val realOnlineCount = db.rawQuery(
                                "SELECT COUNT(*) FROM room_presence WHERE room_id = ? AND is_stage = 0 AND online = 1",
                                arrayOf(roomId)
                            ).use { c -> if (c.moveToFirst()) c.getInt(0) else 0 }

                            if (realOnlineCount > 0) {
                                db.execSQL(
                                    "UPDATE rooms SET last_empty_at_ms = NULL WHERE id = ? AND last_empty_at_ms IS NOT NULL",
                                    arrayOf(roomId)
                                )
                            } else {
                                db.execSQL(
                                    "UPDATE rooms SET last_empty_at_ms = COALESCE(last_empty_at_ms, ?) WHERE id = ?",
                                    arrayOf(nowMs.toString(), roomId)
                                )
                            }
                            refreshTelemetryLocked(db)
                        }
                    }
                    db.setTransactionSuccessful()
                } finally {
                    db.endTransaction()
                }
            }
        }

        resetVersionBroadcast?.let { notifyRoomUpdated(roomId, it) }

        val db = dbHelper.readableDatabase
        val row = loadRoomRowLocked(db, roomId)
            ?: throw ApiHttpException(404, "Ruang tidak ditemukan.")

        val players = loadPlayersJsonLocked(db, roomId)
        if (!isStage) {
            var isMember = false
            for (i in 0 until players.length()) {
                val p = players.getJSONObject(i)
                val seatUid = p.optString("uid")
                if (!isBotUid(seatUid) &&
                    (seatUid == user.uid || (p.optBoolean("isNumpang") && p.optString("controllerUid") == user.uid))
                ) {
                    isMember = true
                    break
                }
            }
            if (!isMember) {
                throw ApiHttpException(403, "Kamu tidak terdaftar sebagai anggota ruang ini.")
            }
        }

        val presence = loadPresenceMapLocked(db, roomId)
        if (sinceVersion > 0L && row.version == sinceVersion) {
            return JSONObject().apply {
                put("unchanged", true)
                put("version", row.version)
                put("wsSupported", true)
                put("presence", presence)
            }
        }

        val room = row.room
        val currentRoundId = room.optString("currentRoundId", "")
        val status = room.optString("status", "lobby")

        val mySecretsBySeat = JSONObject()
        if (!isStage && status != "lobby" && currentRoundId.isNotEmpty()) {
            val ownedUids = mutableListOf<String>()
            for (i in 0 until players.length()) {
                val p = players.getJSONObject(i)
                val seatUid = p.optString("uid")
                if (!isBotUid(seatUid) &&
                    (seatUid == user.uid || (p.optBoolean("isNumpang") && p.optString("controllerUid") == user.uid))
                ) {
                    ownedUids.add(seatUid)
                }
            }
            if (ownedUids.isNotEmpty()) {
                val placeholders = ownedUids.joinToString(",") { "?" }
                val args = arrayOf(roomId, currentRoundId) + ownedUids.toTypedArray()
                db.rawQuery(
                    "SELECT uid, secret_json FROM round_player_secrets WHERE room_id = ? AND round_id = ? AND uid IN ($placeholders)",
                    args
                ).use { c ->
                    while (c.moveToNext()) {
                        mySecretsBySeat.put(c.getString(0), JSONObject(c.getString(1)))
                    }
                }
            }
        }

        val revealedSecrets = JSONObject()
        if (status == "round_end" && currentRoundId.isNotEmpty()) {
            db.rawQuery(
                "SELECT uid, secret_json FROM round_player_secrets WHERE room_id = ? AND round_id = ?",
                arrayOf(roomId, currentRoundId)
            ).use { c ->
                while (c.moveToNext()) {
                    revealedSecrets.put(c.getString(0), JSONObject(c.getString(1)))
                }
            }
        }

        val messages = loadRecentMessagesLocked(db, roomId)

        return JSONObject().apply {
            put("unchanged", false)
            put("version", row.version)
            put("wsSupported", true)
            put("room", room)
            put("players", players)
            put("mySecretsBySeat", mySecretsBySeat)
            put("revealedSecrets", revealedSecrets)
            put("messages", messages)
            put("presence", presence)
        }
    }

    private fun applyBridgeDiffLocked(
        db: SQLiteDatabase,
        roomId: String,
        roomCode: String,
        currentVersion: Long,
        diff: JSONObject,
        nowMs: Long,
    ): Long {
        val room = diff.getJSONObject("room")

        diff.optJSONArray("updatePlayers")?.let { updates ->
            for (i in 0 until updates.length()) {
                val upd = updates.getJSONObject(i)
                val targetUid = upd.optString("uid", "")
                if (targetUid.isEmpty()) continue
                val cv = ContentValues().apply {
                    put("updated_at_ms", nowMs)
                    if (upd.has("isHost")) put("is_host", if (upd.optBoolean("isHost")) 1 else 0)
                    if (upd.has("isReady")) put("is_ready", if (upd.optBoolean("isReady")) 1 else 0)
                    if (upd.has("isBrb")) put("is_brb", if (upd.optBoolean("isBrb")) 1 else 0)
                }
                db.update("room_players", cv, "room_id = ? AND uid = ?", arrayOf(roomId, targetUid))
            }
        }

        diff.optJSONObject("insertNumpangPlayer")?.let { numpang ->
            db.insertOrThrow(
                "room_players",
                null,
                ContentValues().apply {
                    put("room_id", roomId)
                    put("uid", numpang.getString("uid"))
                    put("display_name", numpang.getString("displayName"))
                    put("avatar_color", numpang.getString("avatarColor"))
                    put("is_host", if (numpang.optBoolean("isHost")) 1 else 0)
                    put("score", numpang.optInt("score", 0))
                    put("is_ready", if (numpang.optBoolean("isReady")) 1 else 0)
                    put("controller_uid", numpang.getString("controllerUid"))
                    put("is_numpang", if (numpang.optBoolean("isNumpang", true)) 1 else 0)
                    put("is_brb", if (numpang.optBoolean("isBrb")) 1 else 0)
                    put("joined_at_ms", numpang.optLong("joinedAt", nowMs))
                    put("updated_at_ms", numpang.optLong("updatedAt", nowMs))
                }
            )
        }

        diff.optString("deleteNumpangControlledByUid", "").takeIf { it.isNotEmpty() }?.let { ownerUid ->
            db.delete(
                "room_players",
                "room_id = ? AND is_numpang = 1 AND controller_uid = ?",
                arrayOf(roomId, ownerUid)
            )
        }

        diff.optJSONArray("deletePlayerUids")?.let { delArr ->
            for (i in 0 until delArr.length()) {
                val uid = delArr.optString(i, "")
                if (uid.isNotEmpty()) {
                    db.delete("room_players", "room_id = ? AND uid = ?", arrayOf(roomId, uid))
                }
            }
        }

        diff.optString("deletePresenceUid", "").takeIf { it.isNotEmpty() }?.let { pUid ->
            db.delete("room_presence", "room_id = ? AND uid = ?", arrayOf(roomId, pUid))
        }

        if (diff.optBoolean("resetAllScores", false)) {
            db.execSQL(
                "UPDATE room_players SET score = 0, is_ready = is_host, updated_at_ms = ? WHERE room_id = ?",
                arrayOf(nowMs.toString(), roomId)
            )
        }

        diff.optJSONObject("scoreDeltas")?.let { deltas ->
            val keys = deltas.keys()
            while (keys.hasNext()) {
                val targetUid = keys.next()
                val delta = deltas.optInt(targetUid, 0)
                if (delta != 0) {
                    db.execSQL(
                        "UPDATE room_players SET score = score + ?, updated_at_ms = ? WHERE room_id = ? AND uid = ?",
                        arrayOf(delta.toString(), nowMs.toString(), roomId, targetUid)
                    )
                }
            }
        }

        diff.optJSONObject("saveServerState")?.let { state ->
            val stateRoundId = state.optString("roundId", room.optString("currentRoundId", ""))
            if (stateRoundId.isNotEmpty()) {
                db.insertWithOnConflict(
                    "round_server_states",
                    null,
                    ContentValues().apply {
                        put("room_id", roomId)
                        put("round_id", stateRoundId)
                        put("state_json", state.toString())
                        put("updated_at_ms", nowMs)
                    },
                    SQLiteDatabase.CONFLICT_REPLACE
                )
            }
        }

        diff.optJSONObject("replaceRoundSecrets")?.let { rep ->
            val secRoundId = rep.optString("roundId", room.optString("currentRoundId", ""))
            val secretsByUid = rep.optJSONObject("secretsByUid")
            if (secRoundId.isNotEmpty() && secretsByUid != null) {
                db.delete("round_player_secrets", "room_id = ? AND round_id = ?", arrayOf(roomId, secRoundId))
                val keys = secretsByUid.keys()
                while (keys.hasNext()) {
                    val uid = keys.next()
                    val sec = secretsByUid.getJSONObject(uid)
                    db.insertWithOnConflict(
                        "round_player_secrets",
                        null,
                        ContentValues().apply {
                            put("room_id", roomId)
                            put("round_id", secRoundId)
                            put("uid", uid)
                            put("secret_json", sec.toString())
                            put("updated_at_ms", nowMs)
                        },
                        SQLiteDatabase.CONFLICT_REPLACE
                    )
                }
            }
        }

        diff.optJSONObject("upsertSecrets")?.let { upserts ->
            val secRoundId = room.optString("currentRoundId", "")
            if (secRoundId.isNotEmpty()) {
                val keys = upserts.keys()
                while (keys.hasNext()) {
                    val uid = keys.next()
                    val sec = upserts.getJSONObject(uid)
                    db.insertWithOnConflict(
                        "round_player_secrets",
                        null,
                        ContentValues().apply {
                            put("room_id", roomId)
                            put("round_id", secRoundId)
                            put("uid", uid)
                            put("secret_json", sec.toString())
                            put("updated_at_ms", nowMs)
                        },
                        SQLiteDatabase.CONFLICT_REPLACE
                    )
                }
            }
        }

        diff.optJSONArray("upsertSubmissions")?.let { subs ->
            val subRoundId = room.optString("currentRoundId", "").ifEmpty { "__recap__" }
            for (i in 0 until subs.length()) {
                val item = subs.getJSONObject(i)
                val kind = item.getString("kind")
                val scopeKey = item.getString("scopeKey")
                val uid = item.getString("uid")
                val rawValue = item.get("value")
                val valueJson = when (rawValue) {
                    is JSONObject -> rawValue.toString()
                    is JSONArray -> rawValue.toString()
                    is String -> JSONObject.quote(rawValue)
                    else -> rawValue.toString()
                }
                db.insertWithOnConflict(
                    "round_submissions",
                    null,
                    ContentValues().apply {
                        put("room_id", roomId)
                        put("round_id", subRoundId)
                        put("kind", kind)
                        put("scope_key", scopeKey)
                        put("uid", uid)
                        put("value_json", valueJson)
                        put("updated_at_ms", nowMs)
                    },
                    SQLiteDatabase.CONFLICT_REPLACE
                )
            }
        }

        diff.optJSONObject("recordedMatch")?.let { match ->
            val matchId = match.optString("matchId", "")
            if (matchId.isNotEmpty()) {
                val winnerUids = match.optJSONArray("winnerUids") ?: JSONArray()
                val scoresByUid = match.optJSONObject("scoresByUid") ?: JSONObject()
                db.insertWithOnConflict(
                    "match_history",
                    null,
                    ContentValues().apply {
                        put("match_id", matchId)
                        put("room_id", roomId)
                        put("room_code", roomCode)
                        put("game_type", match.optString("gameType", "spyfall"))
                        put("rounds_played", match.optInt("roundsPlayed", 1))
                        put("winner_uids_json", winnerUids.toString())
                        put("scores_json", scoresByUid.toString())
                        put("recorded_at_ms", nowMs)
                    },
                    SQLiteDatabase.CONFLICT_IGNORE
                )
                val winnerSet = HashSet<String>()
                for (i in 0 until winnerUids.length()) {
                    winnerSet.add(winnerUids.optString(i, ""))
                }
                val scoreKeys = scoresByUid.keys()
                while (scoreKeys.hasNext()) {
                    val uid = scoreKeys.next()
                    val isWin = if (winnerSet.contains(uid)) 1 else 0
                    db.execSQL(
                        "UPDATE users SET games_played = games_played + 1, wins = wins + ?, updated_at_ms = ? WHERE uid = ?",
                        arrayOf(isWin.toString(), nowMs.toString(), uid)
                    )
                }
            }
        }

        diff.optJSONArray("systemMessages")?.let { sysArr ->
            for (i in 0 until sysArr.length()) {
                val text = sysArr.optString(i, "").trim()
                if (text.isNotEmpty()) {
                    insertAndPruneChatLocked(
                        db = db,
                        roomId = roomId,
                        senderUid = "system",
                        senderName = "Yuk Main",
                        text = text,
                        type = "system",
                        nowMs = nowMs,
                    )
                }
            }
        }

        val presence = loadPresenceMapLocked(db, roomId)
        val anyRealOnline = hasAnyOnlineRealPlayer(presence)
        val lastEmpty = if (anyRealOnline) null else nowMs
        return saveRoomRowLocked(db, room, lastEmptyAtMs = lastEmpty, currentVersion = currentVersion)
    }

    private fun extractNewHostName(diff: JSONObject, remainingPlayers: JSONArray): String? {
        val updates = diff.optJSONArray("updatePlayers") ?: return null
        for (i in 0 until updates.length()) {
            val u = updates.getJSONObject(i)
            if (u.optBoolean("isHost", false)) {
                val newHostUid = u.optString("uid", "")
                val found = findPlayerInArray(remainingPlayers, newHostUid)
                if (found != null) return found.optString("displayName", "Pemain")
            }
        }
        return null
    }

    private fun loadRelevantSubmissionsLocked(
        db: SQLiteDatabase,
        roomId: String,
        room: JSONObject,
        action: String,
    ): JSONObject {
        val roundId = room.optString("currentRoundId", "")
        var kind = ""
        var scopeKey = ""
        var effectiveRoundId = roundId

        when (action) {
            "submitSatuFrekuensiGuess", "advanceSatuFrekuensiPhase" -> {
                kind = "freq_guess"
                scopeKey = roundId
            }
            "castPelukisVote", "resolvePelukisVote" -> {
                kind = "pelukis_vote"
                scopeKey = roundId
            }
            "submitMalamSilumanNightAction", "resolveMalamSilumanNight" -> {
                val nightNum = room.optJSONObject("malamSilumanState")?.optInt("nightNumber", 1) ?: 1
                kind = "ms_night"
                scopeKey = "${roundId}_n$nightNum"
            }
            "castMalamSilumanVote", "resolveMalamSilumanVote" -> {
                val dayNum = room.optJSONObject("malamSilumanState")?.optInt("dayNumber", 1) ?: 1
                kind = "ms_vote"
                scopeKey = "${roundId}_d$dayNum"
            }
            "submitCumaBercandaCard", "advanceCumaBercandaToVoting" -> {
                kind = "bercanda_pick"
                scopeKey = roundId
            }
            "submitSuitDuelPick", "advanceSuitDuelClash" -> {
                val duel = room.optJSONObject("activeRecap")?.optJSONObject("tiebreakerDuel")
                val duelId = duel?.optString("duelId", "") ?: ""
                val clashNum = duel?.optInt("clashNumber", 1) ?: 1
                effectiveRoundId = roundId.ifEmpty { "__recap__" }
                kind = "suit_pick"
                scopeKey = "${duelId}_c$clashNum"
            }
        }

        val map = JSONObject()
        if (kind.isEmpty() || scopeKey.isEmpty() || effectiveRoundId.isEmpty()) {
            return map
        }
        db.rawQuery(
            "SELECT uid, value_json FROM round_submissions WHERE room_id = ? AND round_id = ? AND kind = ? AND scope_key = ?",
            arrayOf(roomId, effectiveRoundId, kind, scopeKey)
        ).use { c ->
            while (c.moveToNext()) {
                val uid = c.getString(0)
                val raw = c.getString(1)
                val wrapped = JSONObject("{\"v\":$raw}").opt("v")
                map.put(uid, wrapped)
            }
        }
        return map
    }

    private fun maybeResetExpiredRoomLocked(
        db: SQLiteDatabase,
        row: RoomRow,
        excludeUid: String,
        nowMs: Long,
    ): ResetCheckResult {
        val lastEmpty = row.lastEmptyAtMs
        val presence = loadPresenceMapLocked(db, row.id)
        if (!shouldAutoResetExpiredRoom(presence, lastEmpty, nowMs, excludeUid)) {
            return ResetCheckResult(resetPerformed = false, version = row.version, room = row.room)
        }

        val room = row.room
        val hasSessionHistory =
            room.optInt("roundNumber", 0) > 0 ||
                room.optInt("currentMatchRounds", 0) > 0 ||
                (room.optJSONArray("completedGames")?.length() ?: 0) > 0 ||
                room.optString("status", "lobby") != "lobby"

        if (!hasSessionHistory) {
            return ResetCheckResult(resetPerformed = false, version = row.version, room = room)
        }

        room.put("status", "lobby")
        room.put("roundNumber", 0)
        room.put("currentMatchRounds", 0)
        room.put("currentRoundId", "")
        room.put("roundEndsAtMs", 0)
        room.put("firstSpeakerUid", "")
        room.put("selectedLocationNames", JSONArray())
        room.put("eliminatedUids", JSONArray())
        room.put("eliminationLog", JSONArray())
        room.put("frequencyState", JSONObject.NULL)
        room.put("faktaState", JSONObject.NULL)
        room.put("lukisanState", JSONObject.NULL)
        room.put("malamSilumanState", JSONObject.NULL)
        room.put("ularTanggaState", JSONObject.NULL)
        room.put("cumaBercandaState", JSONObject.NULL)
        room.put("mejaPembohongState", JSONObject.NULL)
        room.put("bosKakiLimaState", JSONObject.NULL)
        room.put("activeVote", JSONObject.NULL)
        room.put("pendingSpyGuess", JSONObject.NULL)
        room.put("lastRoundResult", JSONObject.NULL)
        room.put("completedGames", JSONArray())
        room.put("activeRecap", JSONObject.NULL)
        room.put("lastEmptyAtMs", JSONObject.NULL)
        room.put("updatedAt", nowMs)

        val nextVersion = saveRoomRowLocked(db, room, lastEmptyAtMs = null, currentVersion = row.version)

        db.execSQL(
            "UPDATE room_players SET score = 0, is_ready = is_host, updated_at_ms = ? WHERE room_id = ?",
            arrayOf(nowMs.toString(), row.id)
        )
        db.delete("round_server_states", "room_id = ?", arrayOf(row.id))
        db.delete("round_player_secrets", "room_id = ?", arrayOf(row.id))
        db.delete("round_submissions", "room_id = ?", arrayOf(row.id))

        insertAndPruneChatLocked(
            db = db,
            roomId = row.id,
            senderUid = "system",
            senderName = "Yuk Main",
            text = "Ruang sempat kosong > 15 detik, statistik sesi & skor direset otomatis.",
            type = "system",
            nowMs = nowMs,
        )

        return ResetCheckResult(resetPerformed = true, version = nextVersion, room = room)
    }

    private fun shouldAutoResetExpiredRoom(
        presence: JSONObject,
        lastEmptyAtMs: Long?,
        nowMs: Long,
        excludeUid: String?,
    ): Boolean {
        if (lastEmptyAtMs == null || lastEmptyAtMs <= 0L) return false
        if (nowMs - lastEmptyAtMs < EMPTY_ROOM_GRACE_MS) return false
        val keys = presence.keys()
        while (keys.hasNext()) {
            val uid = keys.next()
            if (uid == excludeUid) continue
            val entry = presence.optJSONObject(uid) ?: continue
            if (entry.optBoolean("isStage", false)) continue
            if (entry.optBoolean("online", false) && (nowMs - entry.optLong("lastSeen", 0L)) < STALE_PRESENCE_MS) {
                return false
            }
        }
        return true
    }

    private fun hasAnyOnlineRealPlayer(presence: JSONObject): Boolean {
        val keys = presence.keys()
        while (keys.hasNext()) {
            val entry = presence.optJSONObject(keys.next()) ?: continue
            if (!entry.optBoolean("isStage", false) && entry.optBoolean("online", false)) {
                return true
            }
        }
        return false
    }

    private fun generateUniqueCodeLocked(db: SQLiteDatabase): String {
        for (i in 0 until 16) {
            val candidate = buildString(6) {
                repeat(6) {
                    val idx = (dbHelper.randomHex(1).toInt(16)) % ROOM_CODE_CHARS.length
                    append(ROOM_CODE_CHARS[idx])
                }
            }
            db.rawQuery("SELECT 1 FROM rooms WHERE code = ? LIMIT 1", arrayOf(candidate)).use { c ->
                if (!c.moveToFirst()) return candidate
            }
        }
        throw ApiHttpException(500, "Gagal membuat kode ruang unik. Silakan coba lagi.")
    }

    private fun saveRoomRowLocked(
        db: SQLiteDatabase,
        room: JSONObject,
        lastEmptyAtMs: Long?,
        currentVersion: Long,
    ): Long {
        if (lastEmptyAtMs == null) {
            room.put("lastEmptyAtMs", JSONObject.NULL)
        } else {
            room.put("lastEmptyAtMs", lastEmptyAtMs)
        }
        val nextVersion = currentVersion + 1L
        val nowMs = room.optLong("updatedAt", System.currentTimeMillis())
        db.update(
            "rooms",
            ContentValues().apply {
                put("game_type", room.optString("gameType", "spyfall"))
                put("host_uid", room.optString("hostUid", ""))
                put("status", room.optString("status", "lobby"))
                put("round_number", room.optInt("roundNumber", 0))
                put("current_round_id", room.optString("currentRoundId", ""))
                put("current_match_rounds", room.optInt("currentMatchRounds", 0))
                if (lastEmptyAtMs == null) putNull("last_empty_at_ms") else put("last_empty_at_ms", lastEmptyAtMs)
                put("room_json", room.toString())
                put("version", nextVersion)
                put("updated_at_ms", nowMs)
            },
            "id = ?",
            arrayOf(room.getString("id"))
        )
        return nextVersion
    }

    private fun loadRoomRowLocked(db: SQLiteDatabase, roomId: String): RoomRow? {
        db.rawQuery(
            "SELECT id, code, last_empty_at_ms, room_json, version FROM rooms WHERE id = ? LIMIT 1",
            arrayOf(roomId)
        ).use { c ->
            if (!c.moveToFirst()) return null
            val lastEmpty = if (c.isNull(2)) null else c.getLong(2)
            return RoomRow(
                id = c.getString(0),
                code = c.getString(1),
                lastEmptyAtMs = lastEmpty,
                room = JSONObject(c.getString(3)),
                version = c.getLong(4),
            )
        }
    }

    private fun loadPlayersJsonLocked(db: SQLiteDatabase, roomId: String): JSONArray {
        val arr = JSONArray()
        db.rawQuery(
            """
            SELECT room_id, uid, display_name, avatar_color, is_host, score, is_ready, controller_uid, is_numpang, is_brb, joined_at_ms, updated_at_ms
            FROM room_players
            WHERE room_id = ?
            ORDER BY joined_at_ms ASC, uid ASC
            """.trimIndent(),
            arrayOf(roomId)
        ).use { c ->
            while (c.moveToNext()) {
                arr.put(JSONObject().apply {
                    put("roomId", c.getString(0))
                    put("uid", c.getString(1))
                    put("displayName", c.getString(2))
                    put("avatarColor", c.getString(3))
                    put("isHost", c.getInt(4) != 0)
                    put("score", c.getInt(5))
                    put("isReady", c.getInt(6) != 0)
                    put("controllerUid", c.getString(7))
                    put("isNumpang", c.getInt(8) != 0)
                    put("isBrb", c.getInt(9) != 0)
                    put("joinedAt", c.getLong(10))
                    put("updatedAt", c.getLong(11))
                })
            }
        }
        return arr
    }

    private fun findPlayerInArray(players: JSONArray, uid: String): JSONObject? {
        for (i in 0 until players.length()) {
            val p = players.getJSONObject(i)
            if (p.optString("uid") == uid) return p
        }
        return null
    }

    private fun loadPresenceMapLocked(db: SQLiteDatabase, roomId: String): JSONObject {
        val map = JSONObject()
        db.rawQuery(
            "SELECT uid, display_name, is_stage, online, last_seen_ms FROM room_presence WHERE room_id = ?",
            arrayOf(roomId)
        ).use { c ->
            while (c.moveToNext()) {
                val uid = c.getString(0)
                map.put(uid, JSONObject().apply {
                    put("uid", uid)
                    put("displayName", c.getString(1))
                    put("isStage", c.getInt(2) != 0)
                    put("online", c.getInt(3) != 0)
                    put("lastSeen", c.getLong(4))
                })
            }
        }
        return map
    }

    private fun loadServerStateLocked(db: SQLiteDatabase, roomId: String, roundId: String): JSONObject? {
        db.rawQuery(
            "SELECT state_json FROM round_server_states WHERE room_id = ? AND round_id = ? LIMIT 1",
            arrayOf(roomId, roundId)
        ).use { c ->
            return if (c.moveToFirst()) JSONObject(c.getString(0)) else null
        }
    }

    private fun loadAllRoundSecretsLocked(db: SQLiteDatabase, roomId: String, roundId: String): JSONObject {
        val map = JSONObject()
        db.rawQuery(
            "SELECT uid, secret_json FROM round_player_secrets WHERE room_id = ? AND round_id = ?",
            arrayOf(roomId, roundId)
        ).use { c ->
            while (c.moveToNext()) {
                map.put(c.getString(0), JSONObject(c.getString(1)))
            }
        }
        return map
    }

    private fun loadRecentMessagesLocked(db: SQLiteDatabase, roomId: String): JSONArray {
        val list = mutableListOf<JSONObject>()
        db.rawQuery(
            "SELECT msg_uid, sender_uid, sender_name, text, type, created_at_ms FROM room_messages WHERE room_id = ? ORDER BY id DESC LIMIT 100",
            arrayOf(roomId)
        ).use { c ->
            while (c.moveToNext()) {
                list.add(JSONObject().apply {
                    put("id", c.getString(0))
                    put("senderUid", c.getString(1))
                    put("senderName", c.getString(2))
                    put("text", c.getString(3))
                    put("type", c.getString(4))
                    put("createdAt", c.getLong(5))
                })
            }
        }
        val arr = JSONArray()
        for (item in list.asReversed()) {
            arr.put(item)
        }
        return arr
    }

    private fun upsertPresenceLocked(
        db: SQLiteDatabase,
        roomId: String,
        uid: String,
        displayName: String,
        isStage: Boolean,
        online: Boolean,
        nowMs: Long,
    ) {
        db.insertWithOnConflict(
            "room_presence",
            null,
            ContentValues().apply {
                put("room_id", roomId)
                put("uid", uid)
                put("display_name", displayName.take(64))
                put("is_stage", if (isStage) 1 else 0)
                put("online", if (online) 1 else 0)
                put("last_seen_ms", nowMs)
            },
            SQLiteDatabase.CONFLICT_REPLACE
        )
    }

    private fun insertAndPruneChatLocked(
        db: SQLiteDatabase,
        roomId: String,
        senderUid: String,
        senderName: String,
        text: String,
        type: String,
        nowMs: Long,
    ): JSONObject {
        val cleanText = text.trim().take(500)
        if (cleanText.isEmpty()) {
            throw ApiHttpException(400, "Pesan tidak boleh kosong.")
        }
        val cleanName = senderName.trim().take(64).ifEmpty { "Pemain" }
        val safeType = if (type == "system") "system" else "chat"

        if (safeType == "chat") {
            db.rawQuery(
                "SELECT 1 FROM room_players WHERE room_id = ? AND uid = ? LIMIT 1",
                arrayOf(roomId, senderUid)
            ).use { c ->
                if (!c.moveToFirst()) {
                    throw ApiHttpException(403, "Hanya pemain di ruang ini yang dapat mengirim pesan.")
                }
            }
            val recentCnt = db.rawQuery(
                "SELECT COUNT(*) FROM room_messages WHERE room_id = ? AND sender_uid = ? AND type = 'chat' AND created_at_ms > ?",
                arrayOf(roomId, senderUid, (nowMs - 5000L).toString())
            ).use { c -> if (c.moveToFirst()) c.getInt(0) else 0 }
            if (recentCnt >= 8) {
                throw ApiHttpException(429, "Terlalu banyak pesan dalam waktu singkat. Tunggu beberapa detik.")
            }
        }

        val prefix = if (safeType == "system") "sys_" else "msg_"
        val msgUid = "$prefix${nowMs}_${dbHelper.randomHex(3)}"
        db.insertOrThrow(
            "room_messages",
            null,
            ContentValues().apply {
                put("room_id", roomId)
                put("msg_uid", msgUid)
                put("sender_uid", senderUid)
                put("sender_name", cleanName)
                put("text", cleanText)
                put("type", safeType)
                put("created_at_ms", nowMs)
            }
        )

        db.execSQL(
            """
            DELETE FROM room_messages
            WHERE room_id = ?
              AND id NOT IN (
                SELECT id FROM room_messages WHERE room_id = ? ORDER BY id DESC LIMIT 150
              )
            """.trimIndent(),
            arrayOf(roomId, roomId)
        )

        return JSONObject().apply {
            put("id", msgUid)
            put("senderUid", senderUid)
            put("senderName", cleanName)
            put("text", cleanText)
            put("type", safeType)
            put("createdAt", nowMs)
        }
    }

    private fun refreshTelemetryLocked(db: SQLiteDatabase) {
        val latestCode = db.rawQuery(
            "SELECT code FROM rooms ORDER BY updated_at_ms DESC LIMIT 1",
            null
        ).use { c -> if (c.moveToFirst()) c.getString(0) else null }

        val onlineCount = db.rawQuery(
            "SELECT COUNT(*) FROM room_presence WHERE is_stage = 0 AND online = 1",
            null
        ).use { c -> if (c.moveToFirst()) c.getInt(0) else 0 }

        _activeRoomCode.value = latestCode
        _onlinePlayerCount.value = onlineCount
    }

    private data class RoomRow(
        val id: String,
        val code: String,
        val lastEmptyAtMs: Long?,
        val room: JSONObject,
        val version: Long,
    )

    private data class ResetCheckResult(
        val resetPerformed: Boolean,
        val version: Long,
        val room: JSONObject,
    )

    companion object {
        private const val EMPTY_ROOM_GRACE_MS = 15_000L
        private const val STALE_PRESENCE_MS = 25_000L
        private const val ROOM_CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
        private val ROOM_CODE_REGEX = Regex("^[A-Z0-9]{4,10}$")

        private const val MAX_BOTS_PER_ROOM = 3

        fun isBotUid(uid: String): Boolean = uid.startsWith("bot_")

        private val BOARD_GAME_TYPES = setOf("ular_tangga", "bos_kaki_lima", "serikat_dagang")

        private val BOT_NAME_POOL = listOf(
            "Juragan Budi",
            "Mbak Sari",
            "Bang Jago",
            "Neng Rara",
            "Koh Hendra",
            "Cak Eko",
            "Pak RT",
            "Bu Lurah",
        )

        private val BOT_AVATAR_PALETTE = listOf(
            "#06B6D4",
            "#10B981",
            "#8B5CF6",
            "#EC4899",
            "#F59E0B",
            "#3B82F6",
        )

        private val ALLOWED_GAME_TYPES = setOf(
            "spyfall",
            "kata_kata",
            "satu_frekuensi",
            "fakta_hari_ini",
            "pelukis_gadungan",
            "malam_siluman",
            "ular_tangga",
            "cuma_bercanda",
            "meja_pembohong",
            "bos_kaki_lima",
            "serikat_dagang",
        )
    }
}
