package id.yukmain.host.client

import android.content.Context
import id.yukmain.host.BuildConfig
import id.yukmain.host.data.PackManager
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.collectLatest
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import org.json.JSONArray
import org.json.JSONObject
import java.io.Closeable
import java.util.concurrent.ConcurrentHashMap

data class NativeSessionUiState(
    val isConnectingServer: Boolean = true,
    val serverReachable: Boolean = false,
    val connectionError: String? = null,
    val user: ClientAuthUser? = null,
    val authPending: Boolean = false,
    val authError: String? = null,
    val activeRoomId: String? = null,
    val isStageMode: Boolean = false,
    val snapshot: RoomSnapshot? = null,
    val activeSeatUid: String? = null,
    val actionPending: Boolean = false,
    val bannerError: String? = null,
    val bannerInfo: String? = null,
    val packCatalog: GamePackCatalog = GamePackCatalog(),
)

class NativeSessionController(
    context: Context,
    baseUrl: String,
    private val initialRoomCode: String? = null,
    private val initialIsStage: Boolean = false,
) : Closeable {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val packManager = PackManager.getInstance(context)
    private val api = NativeSessionClient(context, baseUrl)
    private val isLocalHostServer = baseUrl.contains("127.0.0.1") || baseUrl.contains("localhost")
    private val attemptedRoomPackSync = ConcurrentHashMap.newKeySet<String>()

    private val _state = MutableStateFlow(
        NativeSessionUiState(
            packCatalog = packManager.loadMergedPackCatalog(),
        )
    )
    val state: StateFlow<NativeSessionUiState> = _state.asStateFlow()

    private var syncJob: Job? = null
    private var wsJob: Job? = null
    private var lastSyncedVersion: Long = 0L
    private var pendingAutoJoinCode: String? = initialRoomCode?.trim()?.uppercase()?.takeIf { it.isNotEmpty() }
    private var pendingAutoStage: Boolean = initialIsStage

    init {
        if (!isLocalHostServer) {
            packManager.setLanMirror("${api.baseUrl}/packs")
        }
        scope.launch {
            packManager.state.collectLatest {
                _state.value = _state.value.copy(
                    packCatalog = packManager.loadMergedPackCatalog(),
                )
            }
        }
        bootstrap()
    }

    fun bootstrap() {
        scope.launch {
            _state.value = _state.value.copy(
                isConnectingServer = true,
                connectionError = null,
                authError = null,
            )

            var healthy = false
            for (attempt in 1..10) {
                if (api.healthCheck()) {
                    healthy = true
                    break
                }
                delay(250L)
            }

            if (!healthy) {
                _state.value = _state.value.copy(
                    isConnectingServer = false,
                    serverReachable = false,
                    connectionError = "Tidak dapat terhubung ke Host (${api.baseUrl}). Pastikan HP berada di Wi-Fi / Hotspot yang sama.",
                )
                return@launch
            }

            val me = runCatching { api.fetchMe() }.getOrNull()
            _state.value = _state.value.copy(
                isConnectingServer = false,
                serverReachable = true,
                user = me,
            )

            val autoCode = pendingAutoJoinCode
            if (me != null && !autoCode.isNullOrEmpty() && _state.value.activeRoomId == null) {
                pendingAutoJoinCode = null
                joinRoomInternal(autoCode, pendingAutoStage)
            }
        }
    }

    fun clearBanners() {
        _state.value = _state.value.copy(bannerError = null, bannerInfo = null, authError = null)
    }

    fun guestLogin(nickname: String) {
        scope.launch {
            _state.value = _state.value.copy(authPending = true, authError = null)
            try {
                val user = api.guestLogin(nickname.trim())
                _state.value = _state.value.copy(authPending = false, user = user, authError = null)
                val autoCode = pendingAutoJoinCode
                if (!autoCode.isNullOrEmpty()) {
                    pendingAutoJoinCode = null
                    joinRoomInternal(autoCode, pendingAutoStage)
                }
            } catch (t: Throwable) {
                _state.value = _state.value.copy(
                    authPending = false,
                    authError = t.message ?: "Gagal masuk sebagai tamu.",
                )
            }
        }
    }

    fun login(username: String, password: String) {
        scope.launch {
            _state.value = _state.value.copy(authPending = true, authError = null)
            try {
                val user = api.login(username.trim(), password)
                _state.value = _state.value.copy(authPending = false, user = user, authError = null)
                val autoCode = pendingAutoJoinCode
                if (!autoCode.isNullOrEmpty()) {
                    pendingAutoJoinCode = null
                    joinRoomInternal(autoCode, pendingAutoStage)
                }
            } catch (t: Throwable) {
                _state.value = _state.value.copy(
                    authPending = false,
                    authError = t.message ?: "Gagal masuk ke akun.",
                )
            }
        }
    }

    fun register(username: String, password: String, displayName: String) {
        scope.launch {
            _state.value = _state.value.copy(authPending = true, authError = null)
            try {
                val user = api.register(username.trim(), password, displayName.trim())
                _state.value = _state.value.copy(authPending = false, user = user, authError = null)
                val autoCode = pendingAutoJoinCode
                if (!autoCode.isNullOrEmpty()) {
                    pendingAutoJoinCode = null
                    joinRoomInternal(autoCode, pendingAutoStage)
                }
            } catch (t: Throwable) {
                _state.value = _state.value.copy(
                    authPending = false,
                    authError = t.message ?: "Gagal mendaftar akun.",
                )
            }
        }
    }

    fun updateDisplayName(newName: String) {
        scope.launch {
            _state.value = _state.value.copy(authPending = true, authError = null)
            try {
                val updated = api.updateDisplayName(newName.trim())
                _state.value = _state.value.copy(
                    authPending = false,
                    user = updated,
                    bannerInfo = "Nama tampilan diperbarui.",
                )
            } catch (t: Throwable) {
                _state.value = _state.value.copy(
                    authPending = false,
                    bannerError = t.message ?: "Gagal memperbarui nama.",
                )
            }
        }
    }

    fun logout() {
        scope.launch {
            stopRoomSync()
            _state.value.activeRoomId?.let { rid ->
                runCatching { api.leaveRoom(rid) }
            }
            api.logout()
            _state.value = _state.value.copy(
                user = null,
                activeRoomId = null,
                isStageMode = false,
                snapshot = null,
                activeSeatUid = null,
            )
        }
    }

    fun createRoom(gameType: String) {
        if (gameType !in GameCatalog.NATIVE_PLAYABLE_IDS) {
            _state.value = _state.value.copy(
                bannerInfo = "Jenis permainan belum tersedia di katalog native v${BuildConfig.VERSION_NAME}.",
            )
            return
        }
        scope.launch {
            _state.value = _state.value.copy(actionPending = true, bannerError = null, bannerInfo = null)
            try {
                if (!packManager.isGamePackReady(gameType)) {
                    val gameTitle = GameCatalog.getGame(gameType).title
                    _state.value = _state.value.copy(bannerInfo = "Mengunduh paket $gameTitle...")
                    val downloaded = packManager.downloadGamePack(gameType)
                    if (!downloaded) {
                        val err = packManager.state.value.games[gameType]?.error
                            ?: "Gagal mengunduh paket $gameTitle."
                        _state.value = _state.value.copy(
                            actionPending = false,
                            bannerInfo = null,
                            bannerError = err,
                        )
                        return@launch
                    }
                    _state.value = _state.value.copy(bannerInfo = null)
                }
                val (roomId, _) = api.createRoom(gameType)
                startRoomSync(roomId = roomId, isStage = false)
                _state.value = _state.value.copy(actionPending = false)
            } catch (t: Throwable) {
                _state.value = _state.value.copy(
                    actionPending = false,
                    bannerInfo = null,
                    bannerError = t.message ?: "Gagal membuat ruang.",
                )
            }
        }
    }

    fun joinRoom(code: String, isStage: Boolean = false) {
        val clean = code.trim().uppercase()
        if (clean.length < 4) {
            _state.value = _state.value.copy(bannerError = "Masukkan kode ruang yang valid (4-10 huruf/angka).")
            return
        }
        scope.launch {
            joinRoomInternal(clean, isStage)
        }
    }

    private suspend fun joinRoomInternal(code: String, isStage: Boolean) {
        _state.value = _state.value.copy(actionPending = true, bannerError = null)
        try {
            val (roomId, _) = api.joinRoom(code, isStage)
            startRoomSync(roomId = roomId, isStage = isStage)
            _state.value = _state.value.copy(actionPending = false)
        } catch (t: Throwable) {
            _state.value = _state.value.copy(
                actionPending = false,
                bannerError = t.message ?: "Gagal bergabung ke ruang $code.",
            )
        }
    }

    fun leaveRoom() {
        val rid = _state.value.activeRoomId ?: return
        scope.launch {
            stopRoomSync()
            runCatching { api.leaveRoom(rid) }
            _state.value = _state.value.copy(
                activeRoomId = null,
                isStageMode = false,
                snapshot = null,
                activeSeatUid = null,
                bannerError = null,
            )
        }
    }

    fun selectSeat(uid: String) {
        _state.value = _state.value.copy(activeSeatUid = uid)
    }

    fun switchGameType(nextGameType: String) {
        if (nextGameType !in GameCatalog.NATIVE_PLAYABLE_IDS) {
            _state.value = _state.value.copy(
                bannerInfo = "Jenis permainan belum tersedia di katalog native v${BuildConfig.VERSION_NAME}.",
            )
            return
        }
        if (!packManager.isGamePackReady(nextGameType)) {
            scope.launch {
                val gameTitle = GameCatalog.getGame(nextGameType).title
                _state.value = _state.value.copy(actionPending = true, bannerInfo = "Mengunduh paket $gameTitle...")
                val ok = packManager.downloadGamePack(nextGameType)
                if (!ok) {
                    val err = packManager.state.value.games[nextGameType]?.error
                        ?: "Paket $gameTitle belum diunduh."
                    _state.value = _state.value.copy(
                        actionPending = false,
                        bannerInfo = null,
                        bannerError = err,
                    )
                    return@launch
                }
                _state.value = _state.value.copy(actionPending = false, bannerInfo = null)
                dispatchAction("switchRoomGameType", JSONObject().put("nextGameType", nextGameType))
            }
            return
        }
        dispatchAction("switchRoomGameType", JSONObject().put("nextGameType", nextGameType))
    }

    fun sendChat(text: String) {
        val rid = _state.value.activeRoomId ?: return
        val clean = text.trim()
        if (clean.isEmpty()) return
        scope.launch {
            try {
                api.sendChat(rid, clean)
                pullSnapshotNow(heartbeat = false)
            } catch (t: Throwable) {
                _state.value = _state.value.copy(bannerError = t.message ?: "Gagal mengirim pesan.")
            }
        }
    }

    fun dispatchAction(
        action: String,
        payload: JSONObject = JSONObject(),
        onSuccess: (() -> Unit)? = null,
    ) {
        val rid = _state.value.activeRoomId ?: return
        scope.launch {
            _state.value = _state.value.copy(actionPending = true, bannerError = null)
            try {
                api.dispatchAction(rid, action, payload)
                pullSnapshotNow(heartbeat = false)
                _state.value = _state.value.copy(actionPending = false)
                onSuccess?.invoke()
            } catch (t: Throwable) {
                _state.value = _state.value.copy(
                    actionPending = false,
                    bannerError = t.message ?: "Aksi gagal dijalankan.",
                )
            }
        }
    }

    fun refreshNow() {
        if (_state.value.activeRoomId != null) {
            scope.launch { pullSnapshotNow(heartbeat = true) }
        } else {
            bootstrap()
        }
    }

    private fun startRoomSync(roomId: String, isStage: Boolean) {
        stopRoomSync()
        lastSyncedVersion = 0L
        _state.value = _state.value.copy(
            activeRoomId = roomId,
            isStageMode = isStage,
            activeSeatUid = _state.value.user?.uid,
            bannerError = null,
        )

        syncJob = scope.launch {
            var pollCount = 0
            while (isActive) {
                val doHeartbeat = pollCount % 2 == 0
                pullSnapshotNow(heartbeat = doHeartbeat)
                pollCount++
                delay(2_200L)
            }
        }

        wsJob = scope.launch {
            while (isActive) {
                api.observeRoomUpdates(roomId) { pushedVersion ->
                    if (pushedVersion > lastSyncedVersion) {
                        pullSnapshotNow(heartbeat = false)
                    }
                }
                delay(1_500L)
            }
        }
    }

    private suspend fun pullSnapshotNow(heartbeat: Boolean) {
        val rid = _state.value.activeRoomId ?: return
        val isStage = _state.value.isStageMode
        try {
            when (val res = api.fetchSnapshot(rid, isStage, heartbeat, lastSyncedVersion)) {
                is SnapshotPollResult.Updated -> {
                    lastSyncedVersion = res.snapshot.version
                    val myUid = _state.value.user?.uid
                    val currentSeat = _state.value.activeSeatUid
                    val ownedSeats = res.snapshot.players.filter {
                        !it.isBot && (it.uid == myUid || (it.isNumpang && it.controllerUid == myUid))
                    }
                    val resolvedSeat = if (currentSeat != null && ownedSeats.any { it.uid == currentSeat }) {
                        currentSeat
                    } else {
                        myUid
                    }
                    _state.value = _state.value.copy(
                        snapshot = res.snapshot,
                        activeSeatUid = resolvedSeat,
                        connectionError = null,
                    )
                    val activeGameType = res.snapshot.room.gameType
                    if (!packManager.isGamePackReady(activeGameType) && attemptedRoomPackSync.add(activeGameType)) {
                        scope.launch {
                            packManager.downloadGamePack(activeGameType)
                        }
                    }
                }

                is SnapshotPollResult.Unchanged -> {
                    val existing = _state.value.snapshot
                    if (existing != null) {
                        _state.value = _state.value.copy(
                            snapshot = existing.copy(
                                version = res.version,
                                presence = res.presence,
                            ),
                            connectionError = null,
                        )
                    }
                }
            }
        } catch (ce: CancellationException) {
            throw ce
        } catch (apiErr: ClientApiException) {
            if (apiErr.status == 403 || apiErr.status == 404) {
                stopRoomSync()
                _state.value = _state.value.copy(
                    activeRoomId = null,
                    isStageMode = false,
                    snapshot = null,
                    bannerError = apiErr.message,
                )
            } else if (apiErr.status == 401) {
                stopRoomSync()
                _state.value = _state.value.copy(
                    user = null,
                    activeRoomId = null,
                    snapshot = null,
                    authError = apiErr.message,
                )
            } else if (apiErr.status == 0) {
                _state.value = _state.value.copy(bannerError = apiErr.message)
            }
        }
    }

    private fun stopRoomSync() {
        syncJob?.cancel()
        syncJob = null
        wsJob?.cancel()
        wsJob = null
    }

    override fun close() {
        stopRoomSync()
        if (!isLocalHostServer) {
            packManager.setLanMirror(null)
        }
        api.close()
        scope.cancel()
    }

    fun dispatchUlarSkill(actAsUid: String, targetUid: String? = null) {
        dispatchAction(
            "useUlarTanggaSkill",
            JSONObject()
                .put("actAsUid", actAsUid)
                .apply { if (!targetUid.isNullOrBlank()) put("targetUid", targetUid) },
        )
    }

    fun dispatchUlarItem(actAsUid: String, itemId: String, targetUid: String? = null) {
        dispatchAction(
            "useUlarTanggaItem",
            JSONObject()
                .put("actAsUid", actAsUid)
                .put("itemId", itemId)
                .apply { if (!targetUid.isNullOrBlank()) put("targetUid", targetUid) },
        )
    }

    fun dispatchUlarRoll(actAsUid: String) {
        dispatchAction("rollUlarTanggaDice", JSONObject().put("actAsUid", actAsUid))
    }

    fun dispatchUlarEncounter(actAsUid: String, decision: String, buyItemId: String? = null) {
        dispatchAction(
            "resolveUlarTanggaEncounter",
            JSONObject()
                .put("actAsUid", actAsUid)
                .put("decision", decision)
                .apply { if (!buyItemId.isNullOrBlank()) put("buyItemId", buyItemId) },
        )
    }

    fun dispatchBosRoll(actAsUid: String) {
        dispatchAction("rollBosKakiLimaDice", JSONObject().put("actAsUid", actAsUid))
    }

    fun dispatchBosTileDecision(actAsUid: String, decision: String) {
        dispatchAction(
            "decideBosKakiLimaTile",
            JSONObject().put("actAsUid", actAsUid).put("decision", decision),
        )
    }

    fun dispatchBosAuctionBid(actAsUid: String, bidAction: String, amount: Int? = null) {
        dispatchAction(
            "submitBosKakiLimaAuctionBid",
            JSONObject()
                .put("actAsUid", actAsUid)
                .put("bidAction", bidAction)
                .apply { if (amount != null) put("amount", amount) },
        )
    }

    fun dispatchBosDetention(actAsUid: String, choice: String) {
        dispatchAction(
            "resolveBosKakiLimaDetention",
            JSONObject().put("actAsUid", actAsUid).put("choice", choice),
        )
    }

    fun dispatchBosSaktiChoice(actAsUid: String, keep: String) {
        dispatchAction(
            "chooseBosKakiLimaSakti",
            JSONObject().put("actAsUid", actAsUid).put("keep", keep),
        )
    }

    fun dispatchBosSaktiBid(actAsUid: String, bidAction: String, amount: Int? = null) {
        dispatchAction(
            "submitBosKakiLimaSaktiBid",
            JSONObject()
                .put("actAsUid", actAsUid)
                .put("bidAction", bidAction)
                .apply { if (amount != null) put("amount", amount) },
        )
    }

    fun dispatchBosManageProperty(actAsUid: String, op: String, tileIndex: Int? = null) {
        dispatchAction(
            "manageBosKakiLimaProperty",
            JSONObject()
                .put("actAsUid", actAsUid)
                .put("op", op)
                .apply { if (tileIndex != null) put("tileIndex", tileIndex) },
        )
    }

    fun dispatchBosProposeTrade(
        actAsUid: String,
        targetUid: String,
        offeredCash: Int,
        offeredTileIndices: List<Int>,
        requestedCash: Int,
        requestedTileIndices: List<Int>,
    ) {
        dispatchAction(
            "proposeBosTrade",
            JSONObject()
                .put("actAsUid", actAsUid)
                .put("targetUid", targetUid)
                .put("offeredCash", offeredCash)
                .put("offeredTileIndices", JSONArray().apply { offeredTileIndices.forEach { put(it) } })
                .put("requestedCash", requestedCash)
                .put("requestedTileIndices", JSONArray().apply { requestedTileIndices.forEach { put(it) } }),
        )
    }

    fun dispatchBosRespondTrade(actAsUid: String, decision: String) {
        dispatchAction(
            "respondBosTrade",
            JSONObject().put("actAsUid", actAsUid).put("decision", decision),
        )
    }

    fun dispatchSerikatPlaceInitial(actAsUid: String, targetId: Int) {
        dispatchAction(
            "placeSerikatInitial",
            JSONObject().put("actAsUid", actAsUid).put("targetId", targetId),
        )
    }

    fun dispatchSerikatRollDice(actAsUid: String) {
        dispatchAction("rollSerikatDice", JSONObject().put("actAsUid", actAsUid))
    }

    fun dispatchSerikatDiscard(actAsUid: String, discard: Map<String, Int>) {
        val obj = JSONObject()
        discard.forEach { (k, v) -> obj.put(k, v) }
        dispatchAction(
            "discardSerikatResources",
            JSONObject().put("actAsUid", actAsUid).put("discard", obj),
        )
    }

    fun dispatchSerikatMovePirate(actAsUid: String, hexIndex: Int, victimUid: String? = null) {
        dispatchAction(
            "moveSerikatPirate",
            JSONObject()
                .put("actAsUid", actAsUid)
                .put("hexIndex", hexIndex)
                .apply { if (!victimUid.isNullOrBlank()) put("victimUid", victimUid) },
        )
    }

    fun dispatchSerikatBuild(actAsUid: String, kind: String, targetId: Int) {
        dispatchAction(
            "buildSerikatStructure",
            JSONObject()
                .put("actAsUid", actAsUid)
                .put("kind", kind)
                .put("targetId", targetId),
        )
    }

    fun dispatchSerikatBankTrade(actAsUid: String, giveResource: String, receiveResource: String) {
        dispatchAction(
            "tradeSerikatBank",
            JSONObject()
                .put("actAsUid", actAsUid)
                .put("giveResource", giveResource)
                .put("receiveResource", receiveResource),
        )
    }

    fun dispatchSerikatProposeTrade(
        actAsUid: String,
        targetUid: String?,
        offer: Map<String, Int>,
        request: Map<String, Int>,
    ) {
        val offerObj = JSONObject().apply { offer.forEach { (k, v) -> put(k, v) } }
        val reqObj = JSONObject().apply { request.forEach { (k, v) -> put(k, v) } }
        dispatchAction(
            "proposeSerikatTrade",
            JSONObject()
                .put("actAsUid", actAsUid)
                .apply {
                    if (targetUid.isNullOrBlank()) put("targetUid", JSONObject.NULL) else put("targetUid", targetUid)
                }
                .put("offer", offerObj)
                .put("request", reqObj),
        )
    }

    fun dispatchSerikatRespondTrade(actAsUid: String, decision: String) {
        dispatchAction(
            "respondSerikatTrade",
            JSONObject().put("actAsUid", actAsUid).put("decision", decision),
        )
    }

    fun dispatchSerikatBuyCard(actAsUid: String) {
        dispatchAction("buySerikatCard", JSONObject().put("actAsUid", actAsUid))
    }

    fun dispatchSerikatPlayCard(
        actAsUid: String,
        cardId: String,
        resource: String? = null,
        secondResource: String? = null,
    ) {
        dispatchAction(
            "playSerikatCard",
            JSONObject()
                .put("actAsUid", actAsUid)
                .put("cardId", cardId)
                .apply {
                    if (!resource.isNullOrBlank()) put("resource", resource)
                    if (!secondResource.isNullOrBlank()) put("secondResource", secondResource)
                },
        )
    }

    fun dispatchSerikatEndTurn(actAsUid: String) {
        dispatchAction("endSerikatTurn", JSONObject().put("actAsUid", actAsUid))
    }

    companion object {
        fun stringArray(items: List<String>): JSONArray = JSONArray().apply {
            items.forEach { put(it) }
        }
    }
}
