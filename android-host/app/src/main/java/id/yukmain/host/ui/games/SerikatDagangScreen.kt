package id.yukmain.host.ui.games

import android.graphics.Paint
import android.graphics.Typeface
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Anchor
import androidx.compose.material.icons.rounded.Casino
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.DirectionsBoat
import androidx.compose.material.icons.rounded.EmojiEvents
import androidx.compose.material.icons.rounded.Home
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.Remove
import androidx.compose.material.icons.rounded.Security
import androidx.compose.material.icons.rounded.SkipNext
import androidx.compose.material.icons.rounded.Style
import androidx.compose.material.icons.rounded.SwapHoriz
import androidx.compose.material.icons.rounded.Warning
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Fill
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import id.yukmain.host.client.NativeSessionController
import id.yukmain.host.client.NativeSessionUiState
import id.yukmain.host.client.PlayerSecretItem
import id.yukmain.host.client.RoomSnapshot
import id.yukmain.host.client.SerikatBoardTopology
import id.yukmain.host.client.SerikatBuildingSlotItem
import id.yukmain.host.client.SerikatDagangSettingsItem
import id.yukmain.host.client.SerikatDagangStateItem
import id.yukmain.host.client.SerikatDevCardItem
import id.yukmain.host.client.SerikatResourceBundleItem
import id.yukmain.host.client.SerikatVertexTopo
import id.yukmain.host.client.YukMainPhase2bMeta
import id.yukmain.host.ui.LobbyPlayersSection
import id.yukmain.host.ui.StatusBanner
import id.yukmain.host.ui.YukColors
import id.yukmain.host.ui.YukPillTag
import id.yukmain.host.ui.parseHexColor
import org.json.JSONObject
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.sin
import kotlin.math.sqrt

private val SERIKAT_RES_ACCENT = mapOf(
    "kayu" to Color(0xFF16A34A),
    "batu" to Color(0xFF64748B),
    "rempah" to Color(0xFFE11D48),
    "padi" to Color(0xFFD97706),
    "emas" to Color(0xFFF59E0B),
)

private fun bundleCount(b: SerikatResourceBundleItem, res: String): Int = when (res) {
    "kayu" -> b.kayu
    "batu" -> b.batu
    "rempah" -> b.rempah
    "padi" -> b.padi
    "emas" -> b.emas
    else -> 0
}

private fun totalCards(b: SerikatResourceBundleItem): Int =
    b.kayu + b.batu + b.rempah + b.padi + b.emas

private fun canAffordCost(b: SerikatResourceBundleItem, cost: SerikatResourceBundleItem): Boolean =
    b.kayu >= cost.kayu &&
        b.batu >= cost.batu &&
        b.rempah >= cost.rempah &&
        b.padi >= cost.padi &&
        b.emas >= cost.emas

private fun vertexBoardCoords(v: SerikatVertexTopo): Pair<Double, Double> {
    val sqrt3 = sqrt(3.0)
    return ((sqrt3 / 2.0) * v.vx) to (0.5 * v.vy)
}

private fun hexCenterBoardCoords(q: Int, r: Int): Pair<Double, Double> {
    val sqrt3 = sqrt(3.0)
    val hx = 2 * q + r
    val hy = 3 * r
    return ((sqrt3 / 2.0) * hx) to (0.5 * hy)
}

private fun computeLegalSettlementVertices(
    topo: SerikatBoardTopology,
    actorUid: String,
    ownersByVertex: Map<String, SerikatBuildingSlotItem>,
    ownersByEdge: Map<String, String>,
    requireRoad: Boolean,
): Set<Int> {
    val result = LinkedHashSet<Int>()
    for (v in topo.vertices) {
        if (ownersByVertex.containsKey(v.id.toString())) continue
        if (v.adjacentVertexIds.any { ownersByVertex.containsKey(it.toString()) }) continue
        if (requireRoad) {
            val touchesOwnRoad = v.adjacentEdgeIds.any { ownersByEdge[it.toString()] == actorUid }
            if (!touchesOwnRoad) continue
        }
        result.add(v.id)
    }
    return result
}

private fun computeLegalBentengVertices(
    actorUid: String,
    ownersByVertex: Map<String, SerikatBuildingSlotItem>,
): Set<Int> {
    val result = LinkedHashSet<Int>()
    ownersByVertex.forEach { (k, slot) ->
        if (slot.ownerUid == actorUid && slot.kind == "kampung") {
            k.toIntOrNull()?.let { result.add(it) }
        }
    }
    return result
}

private fun computeLegalRoadEdges(
    topo: SerikatBoardTopology,
    actorUid: String,
    ownersByVertex: Map<String, SerikatBuildingSlotItem>,
    ownersByEdge: Map<String, String>,
    mustTouchVertexId: Int? = null,
): Set<Int> {
    val result = LinkedHashSet<Int>()
    for (edge in topo.edges) {
        if (ownersByEdge.containsKey(edge.id.toString())) continue
        if (mustTouchVertexId != null) {
            if (edge.vA == mustTouchVertexId || edge.vB == mustTouchVertexId) {
                result.add(edge.id)
            }
            continue
        }
        val touchesOwnEndpoint = listOf(edge.vA, edge.vB).any { vid ->
            val slot = ownersByVertex[vid.toString()]
            if (slot != null) {
                slot.ownerUid == actorUid
            } else {
                val v = topo.vertices[vid]
                v.adjacentEdgeIds.any { eid -> ownersByEdge[eid.toString()] == actorUid }
            }
        }
        if (touchesOwnEndpoint) {
            result.add(edge.id)
        }
    }
    return result
}

private fun computePlayerTradeRates(
    topo: SerikatBoardTopology,
    actorUid: String,
    ownersByVertex: Map<String, SerikatBuildingSlotItem>,
): Map<String, Int> {
    val rates = HashMap<String, Int>()
    YukMainPhase2bMeta.SERIKAT_RESOURCES.forEach { rates[it] = 4 }
    ownersByVertex.forEach { (vKey, slot) ->
        if (slot.ownerUid != actorUid) return@forEach
        val vid = vKey.toIntOrNull() ?: return@forEach
        val harbor = topo.vertices.getOrNull(vid)?.harborKind ?: "none"
        if (harbor == "umum_3_1") {
            YukMainPhase2bMeta.SERIKAT_RESOURCES.forEach { res ->
                rates[res] = minOf(rates[res] ?: 4, 3)
            }
        } else if (harbor in YukMainPhase2bMeta.SERIKAT_RESOURCES) {
            rates[harbor] = minOf(rates[harbor] ?: 4, 2)
        }
    }
    return rates
}

private fun computeHexStealVictims(
    state: SerikatDagangStateItem,
    hexIndex: Int,
    actorUid: String,
): List<Pair<String, Int>> {
    val hex = state.hexes.getOrNull(hexIndex) ?: return emptyList()
    val seen = LinkedHashSet<String>()
    val victims = ArrayList<Pair<String, Int>>()
    for (vid in hex.vertexIds) {
        val ownerUid = state.ownersByVertex[vid.toString()]?.ownerUid ?: continue
        if (ownerUid == actorUid || !seen.add(ownerUid)) continue
        val player = state.playersByUid[ownerUid] ?: continue
        val cards = totalCards(player.resources)
        if (cards > 0) {
            victims.add(ownerUid to cards)
        }
    }
    return victims
}

private fun terrainColors(terrain: String, isDark: Boolean): Pair<Color, Color> = if (isDark) {
    when (terrain) {
        "kayu" -> Color(0xFF114433) to Color(0xFF34D399)
        "batu" -> Color(0xFF243044) to Color(0xFF94A3B8)
        "rempah" -> Color(0xFF4C172D) to Color(0xFFFB7185)
        "padi" -> Color(0xFF4D360E) to Color(0xFFFBBF24)
        "emas" -> Color(0xFF452C1D) to Color(0xFFF59E0B)
        else -> Color(0xFF0F273B) to Color(0xFF38BDF8)
    }
} else {
    when (terrain) {
        "kayu" -> Color(0xFFA7D7B8) to Color(0xFF166534)
        "batu" -> Color(0xFFC2CDD6) to Color(0xFF424C55)
        "rempah" -> Color(0xFFEBC2CC) to Color(0xFF9F1239)
        "padi" -> Color(0xFFF2DC9F) to Color(0xFF92400E)
        "emas" -> Color(0xFFE5CEBC) to Color(0xFF6E514A)
        else -> Color(0xFFB6CEDB) to Color(0xFF2C5968)
    }
}

private fun terrainShortTag(terrain: String): String = when (terrain) {
    "kayu" -> "KAYU"
    "batu" -> "BATU"
    "rempah" -> "REMPAH"
    "padi" -> "PADI"
    "emas" -> "EMAS"
    else -> "PEROMPAK"
}

@Composable
fun SerikatDagangRoomScreen(
    snapshot: RoomSnapshot,
    myUid: String,
    activeSeatUid: String,
    secret: PlayerSecretItem?,
    uiState: NativeSessionUiState,
    controller: NativeSessionController,
    ownedSeatUids: List<String>,
) {
    val room = snapshot.room
    val isHost = room.hostUid == myUid

    if (room.status == "lobby" || room.serikatDagangState == null) {
        SerikatDagangLobbyView(
            snapshot = snapshot,
            myUid = myUid,
            activeSeatUid = activeSeatUid,
            isHost = isHost,
            uiState = uiState,
            controller = controller,
        )
        return
    }

    val state = room.serikatDagangState
    val topology = remember(state.activeBoardSize) {
        YukMainPhase2bMeta.getSerikatTopology(state.activeBoardSize)
    }
    val myPlayer = state.playersByUid[activeSeatUid]
    val myHand = secret?.serikatHand ?: emptyList()
    val isMyTurn = room.status == "playing" && state.currentTurnUid == activeSeatUid
    val needToDiscard = state.phase == "DISCARD_WAIT" && activeSeatUid in state.pendingDiscardUids

    val attentionSeatUid = remember(state, activeSeatUid, ownedSeatUids) {
        ownedSeatUids.firstOrNull { uid ->
            if (uid == activeSeatUid) return@firstOrNull false
            val needsTurn = state.currentTurnUid == uid &&
                state.phase in setOf("SETUP_PLACE_SETTLEMENT", "SETUP_PLACE_ROAD", "ROLL", "MOVE_PIRATE", "MAIN_ACTIONS")
            val needsDiscard = state.phase == "DISCARD_WAIT" && uid in state.pendingDiscardUids
            val trade = state.pendingTrade
            val needsTrade = trade != null &&
                trade.proposerUid != uid &&
                (trade.targetUid == null || trade.targetUid == uid) &&
                uid !in trade.declinedByUids
            needsTurn || needsDiscard || needsTrade
        }
    }

    var buildMode by remember { mutableStateOf("none") }
    var showBankSheet by remember { mutableStateOf(false) }
    var showBarterSheet by remember { mutableStateOf(false) }
    var showNiagaSheet by remember { mutableStateOf(false) }
    var pirateVictimPicker by remember { mutableStateOf<Pair<Int, List<Pair<String, Int>>>?>(null) }

    val interactionMode = when {
        room.status != "playing" -> "none"
        state.phase == "SETUP_PLACE_SETTLEMENT" && isMyTurn -> "setup_settlement"
        state.phase == "SETUP_PLACE_ROAD" && isMyTurn -> "setup_road"
        state.phase == "MOVE_PIRATE" && isMyTurn -> "move_pirate"
        state.phase == "MAIN_ACTIONS" && isMyTurn -> when (buildMode) {
            "jalur" -> "build_jalur"
            "kampung" -> "build_kampung"
            "benteng" -> "build_benteng"
            else -> "none"
        }
        else -> "none"
    }

    val rates = remember(topology, activeSeatUid, state.ownersByVertex) {
        computePlayerTradeRates(topology, activeSeatUid, state.ownersByVertex)
    }

    val scroll = rememberScrollState()
    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(scroll)
            .padding(14.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        attentionSeatUid?.let { seatUid ->
            val seatName = snapshot.players.firstOrNull { it.uid == seatUid }?.displayName ?: "Kursi Numpang"
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(12.dp))
                    .background(YukColors.Amber.copy(alpha = 0.16f))
                    .border(1.dp, YukColors.Amber, RoundedCornerShape(12.dp))
                    .padding(horizontal = 12.dp, vertical = 10.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
            ) {
                Text(
                    text = "Giliran $seatName menunggu aksi!",
                    color = YukColors.TextPrimary,
                    fontSize = 13.sp,
                    fontWeight = FontWeight.Bold,
                    modifier = Modifier.weight(1f),
                )
                Button(
                    onClick = { controller.selectSeat(seatUid) },
                    modifier = Modifier.height(40.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
                ) {
                    Text("Pindah Kursi", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                }
            }
        }

        // Top Phase & Dice Banner
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(16.dp))
                .background(YukColors.SurfaceCard)
                .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(16.dp))
                .padding(12.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = if (state.phase == "GAME_OVER") {
                            "Ekspedisi Selesai!"
                        } else {
                            "Giliran: ${state.currentTurnName}"
                        },
                        color = YukColors.TextPrimary,
                        fontSize = 15.sp,
                        fontWeight = FontWeight.ExtraBold,
                    )
                    val subtitle = when (state.phase) {
                        "SETUP_PLACE_SETTLEMENT" -> "Ketuk simpul bercahaya di peta untuk Kampung awal."
                        "SETUP_PLACE_ROAD" -> "Ketuk garis di samping Kampung untuk Jalur Perahu awal."
                        "ROLL" -> "Lempar 2 dadu untuk panen serentak pulau Nusantara."
                        "DISCARD_WAIT" -> "Angka 7! Pemain dengan 8+ komoditas wajib membuang separuh."
                        "MOVE_PIRATE" -> "Ketuk heksagon pulau baru untuk memindahkan Bajak Laut."
                        "MAIN_ACTIONS" -> if (state.freeRoadsRemaining > 0) {
                            "Ekspedisi Phinisi aktif: ${state.freeRoadsRemaining} Jalur Perahu gratis tersisa!"
                        } else {
                            "Bangun struktur, tukar Pelabuhan, barter, atau beli Kartu Niaga."
                        }
                        "GAME_OVER" -> "Pemenang: ${state.winnerNames.joinToString(", ")}"
                        else -> "Putaran #${state.turnNumber}"
                    }
                    Text(text = subtitle, color = YukColors.TextMuted, fontSize = 12.sp)
                }
                YukPillTag(
                    text = "Target ${state.settings.targetVp} VP",
                    bgColor = YukColors.Amber.copy(alpha = 0.16f),
                    textColor = YukColors.AmberSoft,
                )
            }

            state.lastRoll?.let { roll ->
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(10.dp))
                        .background(YukColors.BgDeep)
                        .padding(horizontal = 10.dp, vertical = 8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    YukPillTag(
                        text = "${roll.d1} + ${roll.d2} = ${roll.sum}",
                        bgColor = if (roll.sum == 7) YukColors.Rose.copy(alpha = 0.2f) else YukColors.Cyan.copy(alpha = 0.2f),
                        textColor = if (roll.sum == 7) YukColors.Rose else YukColors.Cyan,
                    )
                    Text(
                        text = roll.summary,
                        color = YukColors.TextSecondary,
                        fontSize = 12.sp,
                        maxLines = 2,
                        overflow = TextOverflow.Ellipsis,
                        modifier = Modifier.weight(1f),
                    )
                }
            }
        }

        // Victory Card
        if (state.phase == "GAME_OVER" || room.status == "round_end") {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(16.dp))
                    .background(YukColors.Emerald.copy(alpha = 0.14f))
                    .border(1.dp, YukColors.Emerald, RoundedCornerShape(16.dp))
                    .padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Icon(Icons.Rounded.EmojiEvents, contentDescription = null, tint = YukColors.AmberSoft)
                    Text(
                        text = "Juara Serikat Dagang: ${state.winnerNames.joinToString(", ")}",
                        color = YukColors.TextPrimary,
                        fontSize = 16.sp,
                        fontWeight = FontWeight.ExtraBold,
                    )
                }
                if (isHost) {
                    Button(
                        onClick = { controller.dispatchAction("returnSerikatDagangToLobby") },
                        modifier = Modifier.fillMaxWidth().height(48.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
                    ) {
                        Text("Kembali ke Lobi", fontWeight = FontWeight.Bold)
                    }
                }
            }
        }

        // Pending P2P Trade Banner
        state.pendingTrade?.let { trade ->
            val isProposer = trade.proposerUid == activeSeatUid
            val canRespond = !isProposer &&
                (trade.targetUid == null || trade.targetUid == activeSeatUid) &&
                activeSeatUid !in trade.declinedByUids
            if (isProposer || canRespond) {
                SerikatPendingTradeBanner(
                    tradeOffer = trade.offer,
                    tradeRequest = trade.request,
                    proposerName = trade.proposerName,
                    isProposer = isProposer,
                    canAffordAccept = myPlayer != null && canAffordCost(myPlayer.resources, trade.request),
                    actionPending = uiState.actionPending,
                    onAccept = { controller.dispatchSerikatRespondTrade(activeSeatUid, "accept") },
                    onReject = { controller.dispatchSerikatRespondTrade(activeSeatUid, "reject") },
                    onCancel = { controller.dispatchSerikatRespondTrade(activeSeatUid, "cancel") },
                )
            }
        }

        // Hex Island Board
        SerikatDagangBoardCanvas(
            state = state,
            topology = topology,
            actorUid = activeSeatUid,
            interactionMode = interactionMode,
            onSelectVertex = { vid ->
                if (!uiState.actionPending) {
                    if (interactionMode == "setup_settlement") {
                        controller.dispatchSerikatPlaceInitial(activeSeatUid, vid)
                    } else if (interactionMode == "build_kampung") {
                        controller.dispatchSerikatBuild(activeSeatUid, "kampung", vid)
                        buildMode = "none"
                    } else if (interactionMode == "build_benteng") {
                        controller.dispatchSerikatBuild(activeSeatUid, "benteng", vid)
                        buildMode = "none"
                    }
                }
            },
            onSelectEdge = { eid ->
                if (!uiState.actionPending) {
                    if (interactionMode == "setup_road") {
                        controller.dispatchSerikatPlaceInitial(activeSeatUid, eid)
                    } else if (interactionMode == "build_jalur") {
                        controller.dispatchSerikatBuild(activeSeatUid, "jalur", eid)
                        if (state.freeRoadsRemaining <= 1) buildMode = "none"
                    }
                }
            },
            onSelectHex = { hexIndex ->
                if (!uiState.actionPending && interactionMode == "move_pirate") {
                    val victims = computeHexStealVictims(state, hexIndex, activeSeatUid)
                    if (victims.size > 1) {
                        pirateVictimPicker = hexIndex to victims
                    } else {
                        controller.dispatchSerikatMovePirate(
                            actAsUid = activeSeatUid,
                            hexIndex = hexIndex,
                            victimUid = victims.firstOrNull()?.first,
                        )
                    }
                }
            },
            modifier = Modifier
                .fillMaxWidth()
                .aspectRatio(1.06f),
        )

        // Roll 7 Discard Control
        if (needToDiscard && myPlayer != null) {
            SerikatDiscardPanel(
                resources = myPlayer.resources,
                actionPending = uiState.actionPending,
                onSubmitDiscard = { map -> controller.dispatchSerikatDiscard(activeSeatUid, map) },
            )
        }

        // Active Player Stock + Controls
        if (myPlayer != null && room.status == "playing") {
            SerikatStockStrip(resources = myPlayer.resources, rates = rates)

            if (isMyTurn && state.phase == "ROLL") {
                Button(
                    onClick = { controller.dispatchSerikatRollDice(activeSeatUid) },
                    enabled = !uiState.actionPending,
                    modifier = Modifier.fillMaxWidth().height(50.dp),
                    shape = RoundedCornerShape(12.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
                ) {
                    Icon(Icons.Rounded.Casino, contentDescription = null)
                    Spacer(Modifier.size(8.dp))
                    Text("Lempar 2 Dadu", fontSize = 15.sp, fontWeight = FontWeight.ExtraBold)
                }
            }

            if (isMyTurn && state.phase == "MAIN_ACTIONS") {
                val res = myPlayer.resources
                val canJalur = state.freeRoadsRemaining > 0 || canAffordCost(res, YukMainPhase2bMeta.SERIKAT_COSTS["jalur"]!!)
                val canKampung = state.freeRoadsRemaining == 0 && canAffordCost(res, YukMainPhase2bMeta.SERIKAT_COSTS["kampung"]!!)
                val canBenteng = state.freeRoadsRemaining == 0 && canAffordCost(res, YukMainPhase2bMeta.SERIKAT_COSTS["benteng"]!!)
                val canBuyCard = state.freeRoadsRemaining == 0 &&
                    state.devDeckRemaining > 0 &&
                    canAffordCost(res, YukMainPhase2bMeta.SERIKAT_COSTS["kartu_niaga"]!!)

                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(16.dp))
                        .background(YukColors.SurfaceCard)
                        .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(16.dp))
                        .padding(12.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Text(
                        text = if (state.freeRoadsRemaining > 0) {
                            "Ketuk garis di peta untuk membangun ${state.freeRoadsRemaining} Jalur Perahu gratis"
                        } else {
                            "Aksi Giliran Utama"
                        },
                        color = YukColors.TextPrimary,
                        fontSize = 13.sp,
                        fontWeight = FontWeight.Bold,
                    )

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        val jalurSelected = buildMode == "jalur"
                        Button(
                            onClick = { buildMode = if (jalurSelected) "none" else "jalur" },
                            enabled = canJalur && !uiState.actionPending,
                            modifier = Modifier.weight(1f).height(48.dp),
                            contentPadding = PaddingValues(horizontal = 6.dp),
                            colors = ButtonDefaults.buttonColors(
                                containerColor = if (jalurSelected) YukColors.Cyan else YukColors.SurfaceElevated,
                                contentColor = if (jalurSelected) YukColors.OnCyan else YukColors.TextPrimary,
                            ),
                        ) {
                            Icon(Icons.Rounded.DirectionsBoat, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.size(4.dp))
                            Text(if (state.freeRoadsRemaining > 0) "Jalur Gratis" else "Jalur", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        }

                        val kampungSelected = buildMode == "kampung"
                        Button(
                            onClick = { buildMode = if (kampungSelected) "none" else "kampung" },
                            enabled = canKampung && !uiState.actionPending,
                            modifier = Modifier.weight(1f).height(48.dp),
                            contentPadding = PaddingValues(horizontal = 6.dp),
                            colors = ButtonDefaults.buttonColors(
                                containerColor = if (kampungSelected) YukColors.Emerald else YukColors.SurfaceElevated,
                                contentColor = if (kampungSelected) YukColors.OnEmerald else YukColors.TextPrimary,
                            ),
                        ) {
                            Icon(Icons.Rounded.Home, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.size(4.dp))
                            Text("Kampung", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        }

                        val bentengSelected = buildMode == "benteng"
                        Button(
                            onClick = { buildMode = if (bentengSelected) "none" else "benteng" },
                            enabled = canBenteng && !uiState.actionPending,
                            modifier = Modifier.weight(1f).height(48.dp),
                            contentPadding = PaddingValues(horizontal = 6.dp),
                            colors = ButtonDefaults.buttonColors(
                                containerColor = if (bentengSelected) YukColors.Amber else YukColors.SurfaceElevated,
                                contentColor = if (bentengSelected) YukColors.OnAmber else YukColors.TextPrimary,
                            ),
                        ) {
                            Icon(Icons.Rounded.Security, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.size(4.dp))
                            Text("Benteng", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        }
                    }

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        OutlinedButton(
                            onClick = { showBankSheet = true },
                            enabled = state.freeRoadsRemaining == 0 && !uiState.actionPending,
                            modifier = Modifier.weight(1f).height(46.dp),
                            contentPadding = PaddingValues(horizontal = 6.dp),
                        ) {
                            Icon(Icons.Rounded.Anchor, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.size(4.dp))
                            Text("Pelabuhan", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        }
                        OutlinedButton(
                            onClick = { showBarterSheet = true },
                            enabled = state.freeRoadsRemaining == 0 && state.pendingTrade == null && !uiState.actionPending,
                            modifier = Modifier.weight(1f).height(46.dp),
                            contentPadding = PaddingValues(horizontal = 6.dp),
                        ) {
                            Icon(Icons.Rounded.SwapHoriz, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.size(4.dp))
                            Text("Barter", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        }
                        OutlinedButton(
                            onClick = {
                                if (canBuyCard) {
                                    controller.dispatchSerikatBuyCard(activeSeatUid)
                                } else {
                                    showNiagaSheet = true
                                }
                            },
                            enabled = !uiState.actionPending,
                            modifier = Modifier.weight(1f).height(46.dp),
                            contentPadding = PaddingValues(horizontal = 6.dp),
                        ) {
                            Icon(Icons.Rounded.Style, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.size(4.dp))
                            Text(if (canBuyCard) "Beli Kartu" else "Niaga (${myHand.size})", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        }
                    }

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        OutlinedButton(
                            onClick = { showNiagaSheet = true },
                            modifier = Modifier.weight(1f).height(46.dp),
                        ) {
                            Text("Kartu Niaga (${myHand.size})", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        }
                        Button(
                            onClick = {
                                buildMode = "none"
                                controller.dispatchSerikatEndTurn(activeSeatUid)
                            },
                            enabled = !uiState.actionPending,
                            modifier = Modifier.weight(1f).height(46.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
                        ) {
                            Icon(Icons.Rounded.SkipNext, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.size(4.dp))
                            Text("Akhiri Giliran", fontSize = 12.sp, fontWeight = FontWeight.ExtraBold)
                        }
                    }
                }
            } else {
                // Allow inspecting own Kartu Niaga even off-turn
                OutlinedButton(
                    onClick = { showNiagaSheet = true },
                    modifier = Modifier.fillMaxWidth().height(46.dp),
                ) {
                    Icon(Icons.Rounded.Lock, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.size(6.dp))
                    Text("Lihat Kartu Niaga Saya (${myHand.size})", fontSize = 13.sp, fontWeight = FontWeight.Bold)
                }
            }
        }

        // Players Leaderboard
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(16.dp))
                .background(YukColors.SurfaceCard)
                .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(16.dp))
                .padding(12.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text("Klasemen Nakhoda", color = YukColors.TextPrimary, fontSize = 14.sp, fontWeight = FontWeight.Bold)
                Text("Dek Niaga: ${state.devDeckRemaining}", color = YukColors.TextMuted, fontSize = 12.sp)
            }
            val ordered = state.turnOrder.mapNotNull { state.playersByUid[it] }
                .sortedByDescending { it.visibleVp + (state.revealedSecretVpByUid[it.uid] ?: 0) }
            ordered.forEach { p ->
                val isTurn = state.currentTurnUid == p.uid
                val cards = totalCards(p.resources)
                val revealedSec = state.revealedSecretVpByUid[p.uid] ?: 0
                val displayVp = if (state.phase == "GAME_OVER") p.visibleVp + revealedSec else p.visibleVp
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(10.dp))
                        .background(if (isTurn) YukColors.Amber.copy(alpha = 0.12f) else YukColors.BgDeep)
                        .border(
                            width = 1.dp,
                            color = if (isTurn) YukColors.Amber else YukColors.BorderSubtle,
                            shape = RoundedCornerShape(10.dp),
                        )
                        .padding(horizontal = 10.dp, vertical = 8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Box(
                        modifier = Modifier
                            .size(14.dp)
                            .clip(CircleShape)
                            .background(parseHexColor(p.avatarColor)),
                    )
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = p.displayName,
                            color = YukColors.TextPrimary,
                            fontSize = 13.sp,
                            fontWeight = FontWeight.Bold,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                        )
                        Text(
                            text = "${p.kampungCount}K  ${p.bentengCount}B  ${p.jalurCount}J  |  $cards kartu  |  Jalur ${p.longestRouteLength}",
                            color = YukColors.TextMuted,
                            fontSize = 11.sp,
                        )
                    }
                    if (p.hasLongestRoute) {
                        YukPillTag(text = "Raja Jalur", bgColor = YukColors.Cyan.copy(alpha = 0.18f), textColor = YukColors.Cyan)
                    }
                    if (p.hasLargestFleet) {
                        YukPillTag(text = "Armada", bgColor = YukColors.Rose.copy(alpha = 0.18f), textColor = YukColors.Rose)
                    }
                    Text(
                        text = "$displayVp VP",
                        color = YukColors.AmberSoft,
                        fontSize = 14.sp,
                        fontWeight = FontWeight.ExtraBold,
                    )
                }
            }
        }

        // Event Log
        if (state.eventLog.isNotEmpty()) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(16.dp))
                    .background(YukColors.SurfaceCard)
                    .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(16.dp))
                    .padding(12.dp),
                verticalArrangement = Arrangement.spacedBy(4.dp),
            ) {
                Text("Catatan Pelayaran", color = YukColors.TextPrimary, fontSize = 13.sp, fontWeight = FontWeight.Bold)
                state.eventLog.takeLast(6).reversed().forEach { entry ->
                    Text("- $entry", color = YukColors.TextMuted, fontSize = 12.sp)
                }
            }
        }
    }

    // Pirate Steal Target Dialog
    pirateVictimPicker?.let { (hexIdx, victims) ->
        AlertDialog(
            onDismissRequest = { pirateVictimPicker = null },
            containerColor = YukColors.SurfaceCard,
            title = { Text("Pilih Nakhoda Korban", color = YukColors.TextPrimary, fontWeight = FontWeight.Bold) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(
                        "Bajak Laut merampas 1 komoditas acak dari salah satu pemilik di sekitar pulau ini:",
                        color = YukColors.TextSecondary,
                        fontSize = 13.sp,
                    )
                    victims.forEach { (vUid, cardCount) ->
                        val vName = state.playersByUid[vUid]?.displayName ?: "Nakhoda"
                        Button(
                            onClick = {
                                pirateVictimPicker = null
                                controller.dispatchSerikatMovePirate(activeSeatUid, hexIdx, vUid)
                            },
                            modifier = Modifier.fillMaxWidth().height(46.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = YukColors.SurfaceElevated, contentColor = YukColors.TextPrimary),
                        ) {
                            Text("$vName ($cardCount kartu)", fontWeight = FontWeight.Bold)
                        }
                    }
                }
            },
            confirmButton = {
                TextButton(onClick = { pirateVictimPicker = null }) {
                    Text("Batal", color = YukColors.TextMuted)
                }
            },
        )
    }

    // Bank & Harbor Swap Sheet
    if (showBankSheet && myPlayer != null) {
        SerikatBankTradeSheet(
            resources = myPlayer.resources,
            rates = rates,
            actionPending = uiState.actionPending,
            onSwap = { give, recv ->
                controller.dispatchSerikatBankTrade(activeSeatUid, give, recv)
                showBankSheet = false
            },
            onDismiss = { showBankSheet = false },
        )
    }

    // P2P Barter Proposal Sheet
    if (showBarterSheet && myPlayer != null) {
        SerikatProposeBarterSheet(
            myResources = myPlayer.resources,
            opponents = state.turnOrder.filter { it != activeSeatUid }.mapNotNull { state.playersByUid[it] },
            actionPending = uiState.actionPending,
            onSubmit = { targetUid, offer, req ->
                controller.dispatchSerikatProposeTrade(activeSeatUid, targetUid, offer, req)
                showBarterSheet = false
            },
            onDismiss = { showBarterSheet = false },
        )
    }

    // Secret Kartu Niaga Drawer Sheet
    if (showNiagaSheet) {
        SerikatNiagaCardsSheet(
            hand = myHand,
            turnNumber = state.turnNumber,
            canPlay = isMyTurn && (state.phase == "MAIN_ACTIONS" || state.phase == "ROLL"),
            devCardPlayedThisTurn = state.devCardPlayedThisTurn,
            actionPending = uiState.actionPending,
            onPlayCard = { cardId, r1, r2 ->
                controller.dispatchSerikatPlayCard(activeSeatUid, cardId, r1, r2)
                showNiagaSheet = false
            },
            onDismiss = { showNiagaSheet = false },
        )
    }
}

@Composable
private fun SerikatDagangLobbyView(
    snapshot: RoomSnapshot,
    myUid: String,
    activeSeatUid: String,
    isHost: Boolean,
    uiState: NativeSessionUiState,
    controller: NativeSessionController,
) {
    val room = snapshot.room
    val settings = room.serikatDagangSettings ?: SerikatDagangSettingsItem()
    val activePlayers = snapshot.players.filter { !it.isBrb }
    val scroll = rememberScrollState()

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(scroll)
            .padding(14.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(16.dp))
                .background(YukColors.SurfaceCard)
                .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(16.dp))
                .padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Text(
                text = "Pengaturan Serikat Dagang",
                color = YukColors.TextPrimary,
                fontSize = 15.sp,
                fontWeight = FontWeight.ExtraBold,
            )

            Text("Ukuran Peta Kepulauan", color = YukColors.TextMuted, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf("auto" to "Otomatis", "standar" to "Standar (19)", "raya" to "Raya (29)").forEach { (id, label) ->
                    val selected = settings.boardSize == id
                    Button(
                        onClick = {
                            if (isHost) {
                                controller.dispatchAction(
                                    "updateSerikatDagangSettings",
                                    JSONObject().put("boardSize", id),
                                )
                            }
                        },
                        enabled = isHost && !uiState.actionPending,
                        modifier = Modifier.weight(1f).height(44.dp),
                        contentPadding = PaddingValues(horizontal = 4.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = if (selected) YukColors.Amber else YukColors.SurfaceElevated,
                            contentColor = if (selected) YukColors.OnAmber else YukColors.TextPrimary,
                        ),
                    ) {
                        Text(label, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                    }
                }
            }

            Text("Target Poin Kejayaan (VP)", color = YukColors.TextMuted, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf(8, 10, 12).forEach { vp ->
                    val selected = settings.targetVp == vp
                    Button(
                        onClick = {
                            if (isHost) {
                                controller.dispatchAction(
                                    "updateSerikatDagangSettings",
                                    JSONObject().put("targetVp", vp),
                                )
                            }
                        },
                        enabled = isHost && !uiState.actionPending,
                        modifier = Modifier.weight(1f).height(44.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = if (selected) YukColors.Cyan else YukColors.SurfaceElevated,
                            contentColor = if (selected) YukColors.OnCyan else YukColors.TextPrimary,
                        ),
                    ) {
                        Text("$vp VP", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                    }
                }
            }

            Text("Penempatan Kampung Awal", color = YukColors.TextMuted, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf("draft" to "Draft Ular", "cepat" to "Cepat Otomatis").forEach { (id, label) ->
                    val selected = settings.setupMode == id
                    Button(
                        onClick = {
                            if (isHost) {
                                controller.dispatchAction(
                                    "updateSerikatDagangSettings",
                                    JSONObject().put("setupMode", id),
                                )
                            }
                        },
                        enabled = isHost && !uiState.actionPending,
                        modifier = Modifier.weight(1f).height(44.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = if (selected) YukColors.Emerald else YukColors.SurfaceElevated,
                            contentColor = if (selected) YukColors.OnEmerald else YukColors.TextPrimary,
                        ),
                    ) {
                        Text(label, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                    }
                }
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text("Perompak Ramah", color = YukColors.TextPrimary, fontSize = 13.sp, fontWeight = FontWeight.Bold)
                    Text("Lindungi pemain dengan <= 2 VP dari rampokan", color = YukColors.TextMuted, fontSize = 11.sp)
                }
                Switch(
                    checked = settings.friendlyPirate,
                    enabled = isHost && !uiState.actionPending,
                    onCheckedChange = { checked ->
                        controller.dispatchAction(
                            "updateSerikatDagangSettings",
                            JSONObject().put("friendlyPirate", checked),
                        )
                    },
                    colors = SwitchDefaults.colors(checkedThumbColor = YukColors.OnAmber, checkedTrackColor = YukColors.Amber),
                )
            }
        }

        LobbyPlayersSection(
            snapshot = snapshot,
            myUid = myUid,
            activeSeatUid = activeSeatUid,
            controller = controller,
        )

        if (isHost) {
            Button(
                onClick = { controller.dispatchAction("startSerikatDagangRound") },
                enabled = activePlayers.size >= 2 && activePlayers.size <= 6 && !uiState.actionPending,
                modifier = Modifier.fillMaxWidth().height(50.dp),
                shape = RoundedCornerShape(14.dp),
                colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
            ) {
                Icon(Icons.Rounded.PlayArrow, contentDescription = null)
                Spacer(Modifier.size(6.dp))
                Text(
                    text = if (activePlayers.size < 2) "Butuh Minimal 2 Pemain Aktif" else "Mulai Ekspedisi Serikat Dagang",
                    fontSize = 14.sp,
                    fontWeight = FontWeight.ExtraBold,
                )
            }
        } else {
            StatusBanner(text = "Menunggu Host memulai ekspedisi Serikat Dagang.", isError = false)
        }
    }
}

@Composable
fun SerikatDagangBoardCanvas(
    state: SerikatDagangStateItem,
    topology: SerikatBoardTopology,
    actorUid: String?,
    interactionMode: String,
    onSelectVertex: ((Int) -> Unit)?,
    onSelectEdge: ((Int) -> Unit)?,
    onSelectHex: ((Int) -> Unit)?,
    modifier: Modifier = Modifier,
) {
    val isDark = YukColors.isDark
    val oceanBg = if (isDark) Color(0xFF0B192C) else Color(0xFFDBEAFE)
    val oceanBorder = YukColors.BorderStrong

    val legalVertices = remember(topology, actorUid, interactionMode, state.ownersByVertex, state.ownersByEdge) {
        if (actorUid == null) emptySet()
        else when (interactionMode) {
            "setup_settlement" -> computeLegalSettlementVertices(topology, actorUid, state.ownersByVertex, state.ownersByEdge, false)
            "build_kampung" -> computeLegalSettlementVertices(topology, actorUid, state.ownersByVertex, state.ownersByEdge, true)
            "build_benteng" -> computeLegalBentengVertices(actorUid, state.ownersByVertex)
            else -> emptySet()
        }
    }

    val legalEdges = remember(topology, actorUid, interactionMode, state.ownersByVertex, state.ownersByEdge, state.setupLastVertexByUid) {
        if (actorUid == null) emptySet()
        else when (interactionMode) {
            "setup_road" -> {
                val mustV = state.setupLastVertexByUid[actorUid]
                if (mustV != null) computeLegalRoadEdges(topology, actorUid, state.ownersByVertex, state.ownersByEdge, mustV)
                else emptySet()
            }
            "build_jalur" -> computeLegalRoadEdges(topology, actorUid, state.ownersByVertex, state.ownersByEdge, null)
            else -> emptySet()
        }
    }

    val latestState by rememberUpdatedState(state)
    val latestTopo by rememberUpdatedState(topology)
    val latestMode by rememberUpdatedState(interactionMode)
    val latestLegalVertices by rememberUpdatedState(legalVertices)
    val latestLegalEdges by rememberUpdatedState(legalEdges)
    val latestOnVertex by rememberUpdatedState(onSelectVertex)
    val latestOnEdge by rememberUpdatedState(onSelectEdge)
    val latestOnHex by rememberUpdatedState(onSelectHex)

    BoxWithConstraints(
        modifier = modifier
            .clip(RoundedCornerShape(16.dp))
            .background(oceanBg)
            .border(1.dp, oceanBorder, RoundedCornerShape(16.dp)),
    ) {
        Canvas(
            modifier = Modifier
                .fillMaxSize()
                .pointerInput(Unit) {
                    detectTapGestures { offset ->
                        val w = size.width.toFloat()
                        val h = size.height.toFloat()
                        val topo = latestTopo
                        val scale = minOf(w / topo.width.toFloat(), h / topo.height.toFloat())
                        val offX = (w - topo.width.toFloat() * scale) * 0.5f - topo.minX.toFloat() * scale
                        val offY = (h - topo.height.toFloat() * scale) * 0.5f - topo.minY.toFloat() * scale

                        fun toScreen(bx: Double, by: Double): Offset =
                            Offset(offX + bx.toFloat() * scale, offY + by.toFloat() * scale)

                        val mode = latestMode
                        if (mode in setOf("setup_settlement", "build_kampung", "build_benteng") && latestOnVertex != null) {
                            var bestId: Int? = null
                            var bestDist = Float.MAX_VALUE
                            for (vid in latestLegalVertices) {
                                val v = topo.vertices[vid]
                                val (bx, by) = vertexBoardCoords(v)
                                val p = toScreen(bx, by)
                                val d = hypot(offset.x - p.x, offset.y - p.y)
                                if (d < bestDist) {
                                    bestDist = d
                                    bestId = vid
                                }
                            }
                            if (bestId != null && bestDist <= 0.65f * scale) {
                                latestOnVertex?.invoke(bestId)
                            }
                        } else if (mode in setOf("setup_road", "build_jalur") && latestOnEdge != null) {
                            var bestId: Int? = null
                            var bestDist = Float.MAX_VALUE
                            for (eid in latestLegalEdges) {
                                val edge = topo.edges[eid]
                                val (ax, ay) = vertexBoardCoords(topo.vertices[edge.vA])
                                val (bx, by) = vertexBoardCoords(topo.vertices[edge.vB])
                                val mid = toScreen((ax + bx) * 0.5, (ay + by) * 0.5)
                                val d = hypot(offset.x - mid.x, offset.y - mid.y)
                                if (d < bestDist) {
                                    bestDist = d
                                    bestId = eid
                                }
                            }
                            if (bestId != null && bestDist <= 0.62f * scale) {
                                latestOnEdge?.invoke(bestId)
                            }
                        } else if (mode == "move_pirate" && latestOnHex != null) {
                            var bestIdx: Int? = null
                            var bestDist = Float.MAX_VALUE
                            latestState.hexes.forEach { hex ->
                                if (hex.index == latestState.pirateHexIndex) return@forEach
                                val (bx, by) = hexCenterBoardCoords(hex.q, hex.r)
                                val p = toScreen(bx, by)
                                val d = hypot(offset.x - p.x, offset.y - p.y)
                                if (d < bestDist) {
                                    bestDist = d
                                    bestIdx = hex.index
                                }
                            }
                            if (bestIdx != null && bestDist <= 1.05f * scale) {
                                latestOnHex?.invoke(bestIdx)
                            }
                        }
                    }
                },
        ) {
            val w = size.width
            val h = size.height
            val scale = minOf(w / topology.width.toFloat(), h / topology.height.toFloat())
            val offX = (w - topology.width.toFloat() * scale) * 0.5f - topology.minX.toFloat() * scale
            val offY = (h - topology.height.toFloat() * scale) * 0.5f - topology.minY.toFloat() * scale

            fun sx(bx: Double): Float = offX + bx.toFloat() * scale
            fun sy(by: Double): Float = offY + by.toFloat() * scale

            val textPaint = Paint().apply {
                isAntiAlias = true
                textAlign = Paint.Align.CENTER
                typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            }

            // 1. Harbors
            for (harbor in topology.harbors) {
                val (ax, ay) = vertexBoardCoords(topology.vertices[harbor.vA])
                val (bx, by) = vertexBoardCoords(topology.vertices[harbor.vB])
                val mx = (ax + bx) * 0.5 + harbor.nx * 0.65
                val my = (ay + by) * 0.5 + harbor.ny * 0.65
                val pM = Offset(sx(mx), sy(my))
                val dockColor = if (isDark) Color(0xFF94A3B8) else Color(0xFF64748B)
                drawLine(dockColor, Offset(sx(ax), sy(ay)), pM, strokeWidth = 2.2f)
                drawLine(dockColor, Offset(sx(bx), sy(by)), pM, strokeWidth = 2.2f)
                val badgeBg = if (harbor.kind == "umum_3_1") {
                    if (isDark) Color(0xFF1E293B) else Color(0xFFFFFFFF)
                } else {
                    SERIKAT_RES_ACCENT[harbor.kind] ?: Color(0xFFF59E0B)
                }
                drawCircle(badgeBg, radius = 0.25f * scale, center = pM)
                drawCircle(dockColor, radius = 0.25f * scale, center = pM, style = Stroke(width = 1.6f))
                textPaint.color = if (harbor.kind == "umum_3_1") {
                    if (isDark) Color.White.toArgb() else Color(0xFF0F172A).toArgb()
                } else Color.White.toArgb()
                textPaint.textSize = (0.17f * scale).coerceAtLeast(16f)
                drawContext.canvas.nativeCanvas.drawText(
                    if (harbor.kind == "umum_3_1") "3:1" else "2:1",
                    pM.x,
                    pM.y + textPaint.textSize * 0.36f,
                    textPaint,
                )
            }

            // 2. Hex Tiles
            state.hexes.forEach { hex ->
                val corners = hex.vertexIds.map { vid ->
                    val (bx, by) = vertexBoardCoords(topology.vertices[vid])
                    Offset(sx(bx), sy(by))
                }
                if (corners.size == 6) {
                    val path = Path().apply {
                        moveTo(corners[0].x, corners[0].y)
                        for (i in 1 until 6) lineTo(corners[i].x, corners[i].y)
                        close()
                    }
                    val (fillC, strokeC) = terrainColors(hex.terrain, isDark)
                    drawPath(path, color = fillC, style = Fill)
                    drawPath(path, color = strokeC, style = Stroke(width = 2.4f))

                    val (cxB, cyB) = hexCenterBoardCoords(hex.q, hex.r)
                    val cx = sx(cxB)
                    val cy = sy(cyB)

                    if (interactionMode == "move_pirate" && hex.index != state.pirateHexIndex) {
                        drawCircle(
                            color = Color(0xFFE11D48).copy(alpha = 0.28f),
                            radius = 0.56f * scale,
                            center = Offset(cx, cy),
                        )
                    }

                    // Terrain short tag
                    textPaint.color = strokeC.toArgb()
                    textPaint.textSize = (0.16f * scale).coerceAtLeast(14f)
                    drawContext.canvas.nativeCanvas.drawText(
                        terrainShortTag(hex.terrain),
                        cx,
                        cy - 0.34f * scale,
                        textPaint,
                    )

                    // Number token or pirate ring
                    val hasPirate = hex.index == state.pirateHexIndex
                    if (hex.token != null) {
                        val isHot = hex.token == 6 || hex.token == 8
                        drawCircle(
                            color = if (isDark) Color(0xFF0F172A) else Color(0xFFFFFBEB),
                            radius = 0.30f * scale,
                            center = Offset(cx, cy + 0.06f * scale),
                        )
                        drawCircle(
                            color = if (isHot) Color(0xFFDC2626) else strokeC,
                            radius = 0.30f * scale,
                            center = Offset(cx, cy + 0.06f * scale),
                            style = Stroke(width = if (isHot) 2.8f else 1.8f),
                        )
                        textPaint.color = if (isHot) Color(0xFFEF4444).toArgb() else {
                            if (isDark) Color.White.toArgb() else Color(0xFF0F172A).toArgb()
                        }
                        textPaint.textSize = (0.28f * scale).coerceAtLeast(18f)
                        drawContext.canvas.nativeCanvas.drawText(
                            hex.token.toString(),
                            cx,
                            cy + 0.16f * scale,
                            textPaint,
                        )
                    }

                    if (hasPirate) {
                        drawCircle(
                            color = Color(0xFF1E293B),
                            radius = 0.26f * scale,
                            center = Offset(cx, cy + if (hex.token != null) 0.44f * scale else 0.06f * scale),
                        )
                        drawCircle(
                            color = Color(0xFFF43F5E),
                            radius = 0.26f * scale,
                            center = Offset(cx, cy + if (hex.token != null) 0.44f * scale else 0.06f * scale),
                            style = Stroke(width = 2.6f),
                        )
                        textPaint.color = Color.White.toArgb()
                        textPaint.textSize = (0.16f * scale).coerceAtLeast(14f)
                        drawContext.canvas.nativeCanvas.drawText(
                            "PIR",
                            cx,
                            cy + if (hex.token != null) 0.50f * scale else 0.12f * scale,
                            textPaint,
                        )
                    }
                }
            }

            // 3. Roads (Edges)
            state.ownersByEdge.forEach { (edgeKey, ownerUid) ->
                val eid = edgeKey.toIntOrNull() ?: return@forEach
                val edge = topology.edges.getOrNull(eid) ?: return@forEach
                val (ax, ay) = vertexBoardCoords(topology.vertices[edge.vA])
                val (bx, by) = vertexBoardCoords(topology.vertices[edge.vB])
                val pA = Offset(sx(ax), sy(ay))
                val pB = Offset(sx(bx), sy(by))
                val pColor = parseHexColor(state.playersByUid[ownerUid]?.avatarColor)
                drawLine(Color.Black.copy(alpha = 0.45f), pA, pB, strokeWidth = 10f, cap = StrokeCap.Round)
                drawLine(pColor, pA, pB, strokeWidth = 6.5f, cap = StrokeCap.Round)
            }

            // Legal Edge Highlights
            legalEdges.forEach { eid ->
                val edge = topology.edges[eid]
                val (ax, ay) = vertexBoardCoords(topology.vertices[edge.vA])
                val (bx, by) = vertexBoardCoords(topology.vertices[edge.vB])
                val pA = Offset(sx(ax), sy(ay))
                val pB = Offset(sx(bx), sy(by))
                val mid = Offset((pA.x + pB.x) * 0.5f, (pA.y + pB.y) * 0.5f)
                drawLine(Color(0xFF38BDF8).copy(alpha = 0.7f), pA, pB, strokeWidth = 8f, cap = StrokeCap.Round)
                drawCircle(Color(0xFF38BDF8), radius = 0.16f * scale, center = mid)
            }

            // 4. Settlements & Cities (Vertices)
            state.ownersByVertex.forEach { (vKey, slot) ->
                val vid = vKey.toIntOrNull() ?: return@forEach
                val v = topology.vertices.getOrNull(vid) ?: return@forEach
                val (vx, vy) = vertexBoardCoords(v)
                val center = Offset(sx(vx), sy(vy))
                val pColor = parseHexColor(state.playersByUid[slot.ownerUid]?.avatarColor)
                if (slot.kind == "benteng") {
                    drawCircle(pColor, radius = 0.24f * scale, center = center)
                    drawCircle(Color.White, radius = 0.24f * scale, center = center, style = Stroke(width = 3f))
                    drawCircle(Color(0xFFFBBF24), radius = 0.09f * scale, center = center)
                } else {
                    drawCircle(pColor, radius = 0.17f * scale, center = center)
                    drawCircle(Color.White, radius = 0.17f * scale, center = center, style = Stroke(width = 2.2f))
                }
            }

            // Legal Vertex Highlights
            legalVertices.forEach { vid ->
                val (vx, vy) = vertexBoardCoords(topology.vertices[vid])
                val center = Offset(sx(vx), sy(vy))
                drawCircle(Color(0xFFFBBF24).copy(alpha = 0.35f), radius = 0.26f * scale, center = center)
                drawCircle(Color(0xFFFBBF24), radius = 0.16f * scale, center = center)
                drawCircle(Color(0xFF0F172A), radius = 0.16f * scale, center = center, style = Stroke(width = 2f))
            }
        }
    }
}

@Composable
private fun SerikatStockStrip(
    resources: SerikatResourceBundleItem,
    rates: Map<String, Int>,
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(14.dp))
            .background(YukColors.SurfaceCard)
            .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(14.dp))
            .padding(horizontal = 8.dp, vertical = 10.dp),
        horizontalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        YukMainPhase2bMeta.SERIKAT_RESOURCES.forEach { res ->
            val count = bundleCount(resources, res)
            val rate = rates[res] ?: 4
            val accent = SERIKAT_RES_ACCENT[res] ?: YukColors.Amber
            Column(
                modifier = Modifier
                    .weight(1f)
                    .clip(RoundedCornerShape(10.dp))
                    .background(accent.copy(alpha = if (YukColors.isDark) 0.18f else 0.12f))
                    .border(1.dp, accent.copy(alpha = 0.45f), RoundedCornerShape(10.dp))
                    .padding(vertical = 6.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Text(
                    text = YukMainPhase2bMeta.SERIKAT_RESOURCE_LABELS[res] ?: res,
                    color = YukColors.TextMuted,
                    fontSize = 10.sp,
                    fontWeight = FontWeight.SemiBold,
                )
                Text(
                    text = count.toString(),
                    color = YukColors.TextPrimary,
                    fontSize = 17.sp,
                    fontWeight = FontWeight.ExtraBold,
                )
                Text(
                    text = "$rate:1",
                    color = YukColors.TextDim,
                    fontSize = 10.sp,
                )
            }
        }
    }
}

@Composable
private fun SerikatDiscardPanel(
    resources: SerikatResourceBundleItem,
    actionPending: Boolean,
    onSubmitDiscard: (Map<String, Int>) -> Unit,
) {
    val total = totalCards(resources)
    val required = total / 2
    val counts = remember(resources) {
        mutableStateMapOf(
            "kayu" to 0,
            "batu" to 0,
            "rempah" to 0,
            "padi" to 0,
            "emas" to 0,
        )
    }
    val selectedSum = counts.values.sum()

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(16.dp))
            .background(YukColors.Rose.copy(alpha = 0.14f))
            .border(1.dp, YukColors.Rose, RoundedCornerShape(16.dp))
            .padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        Text(
            text = "Serangan Bajak Laut! Pilih $required komoditas untuk dibuang ($selectedSum/$required)",
            color = YukColors.TextPrimary,
            fontSize = 13.sp,
            fontWeight = FontWeight.Bold,
        )
        YukMainPhase2bMeta.SERIKAT_RESOURCES.forEach { res ->
            val maxOwn = bundleCount(resources, res)
            val cur = counts[res] ?: 0
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = "${YukMainPhase2bMeta.SERIKAT_RESOURCE_LABELS[res]} (punya $maxOwn)",
                    color = YukColors.TextSecondary,
                    fontSize = 13.sp,
                    fontWeight = FontWeight.SemiBold,
                )
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    IconButton(
                        onClick = { if (cur > 0) counts[res] = cur - 1 },
                        enabled = cur > 0,
                        modifier = Modifier.size(40.dp),
                    ) {
                        Icon(Icons.Rounded.Remove, contentDescription = "Kurangi", tint = YukColors.TextPrimary)
                    }
                    Text(cur.toString(), color = YukColors.TextPrimary, fontSize = 14.sp, fontWeight = FontWeight.Bold)
                    IconButton(
                        onClick = { if (cur < maxOwn && selectedSum < required) counts[res] = cur + 1 },
                        enabled = cur < maxOwn && selectedSum < required,
                        modifier = Modifier.size(40.dp),
                    ) {
                        Icon(Icons.Rounded.Add, contentDescription = "Tambah", tint = YukColors.TextPrimary)
                    }
                }
            }
        }
        Button(
            onClick = { onSubmitDiscard(counts.toMap()) },
            enabled = selectedSum == required && !actionPending,
            modifier = Modifier.fillMaxWidth().height(46.dp),
            colors = ButtonDefaults.buttonColors(containerColor = YukColors.Rose, contentColor = YukColors.OnRose),
        ) {
            Text("Buang $required Komoditas", fontWeight = FontWeight.Bold)
        }
    }
}

@Composable
private fun SerikatPendingTradeBanner(
    tradeOffer: SerikatResourceBundleItem,
    tradeRequest: SerikatResourceBundleItem,
    proposerName: String,
    isProposer: Boolean,
    canAffordAccept: Boolean,
    actionPending: Boolean,
    onAccept: () -> Unit,
    onReject: () -> Unit,
    onCancel: () -> Unit,
) {
    fun summarize(b: SerikatResourceBundleItem): String =
        YukMainPhase2bMeta.SERIKAT_RESOURCES.mapNotNull { r ->
            val n = bundleCount(b, r)
            if (n > 0) "${n} ${YukMainPhase2bMeta.SERIKAT_RESOURCE_LABELS[r]}" else null
        }.joinToString(", ").ifEmpty { "0 kartu" }

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(14.dp))
            .background(YukColors.Cyan.copy(alpha = 0.12f))
            .border(1.dp, YukColors.Cyan, RoundedCornerShape(14.dp))
            .padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        Text(
            text = if (isProposer) "Tawaran Barter Kamu Terkirim" else "Tawaran Barter dari $proposerName",
            color = YukColors.TextPrimary,
            fontSize = 13.sp,
            fontWeight = FontWeight.ExtraBold,
        )
        Text(
            text = "Menawarkan: ${summarize(tradeOffer)}  |  Meminta: ${summarize(tradeRequest)}",
            color = YukColors.TextSecondary,
            fontSize = 12.sp,
        )
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            if (isProposer) {
                OutlinedButton(
                    onClick = onCancel,
                    enabled = !actionPending,
                    modifier = Modifier.fillMaxWidth().height(44.dp),
                ) {
                    Text("Batalkan Tawaran", fontWeight = FontWeight.Bold)
                }
            } else {
                Button(
                    onClick = onAccept,
                    enabled = canAffordAccept && !actionPending,
                    modifier = Modifier.weight(1f).height(44.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = YukColors.Emerald, contentColor = YukColors.OnEmerald),
                ) {
                    Icon(Icons.Rounded.Check, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.size(4.dp))
                    Text("Terima", fontWeight = FontWeight.Bold)
                }
                OutlinedButton(
                    onClick = onReject,
                    enabled = !actionPending,
                    modifier = Modifier.weight(1f).height(44.dp),
                ) {
                    Icon(Icons.Rounded.Close, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.size(4.dp))
                    Text("Tolak", fontWeight = FontWeight.Bold)
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun SerikatBankTradeSheet(
    resources: SerikatResourceBundleItem,
    rates: Map<String, Int>,
    actionPending: Boolean,
    onSwap: (String, String) -> Unit,
    onDismiss: () -> Unit,
) {
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    var giveRes by remember {
        mutableStateOf(
            YukMainPhase2bMeta.SERIKAT_RESOURCES.firstOrNull { bundleCount(resources, it) >= (rates[it] ?: 4) } ?: "kayu",
        )
    }
    var recvRes by remember {
        mutableStateOf(YukMainPhase2bMeta.SERIKAT_RESOURCES.first { it != giveRes })
    }
    val rate = rates[giveRes] ?: 4
    val canTrade = bundleCount(resources, giveRes) >= rate && giveRes != recvRes

    ModalBottomSheet(
        onDismissRequest = onDismiss,
        sheetState = sheetState,
        containerColor = YukColors.SurfaceCard,
    ) {
        Column(
            modifier = Modifier.fillMaxWidth().padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Text("Tukar di Pelabuhan / Bank", color = YukColors.TextPrimary, fontSize = 16.sp, fontWeight = FontWeight.ExtraBold)
            Text("Pilih komoditas yang diberikan:", color = YukColors.TextMuted, fontSize = 12.sp)
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                YukMainPhase2bMeta.SERIKAT_RESOURCES.forEach { res ->
                    val rRate = rates[res] ?: 4
                    val sel = giveRes == res
                    Button(
                        onClick = {
                            giveRes = res
                            if (recvRes == res) {
                                recvRes = YukMainPhase2bMeta.SERIKAT_RESOURCES.first { it != res }
                            }
                        },
                        modifier = Modifier.weight(1f).height(46.dp),
                        contentPadding = PaddingValues(horizontal = 2.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = if (sel) YukColors.Amber else YukColors.SurfaceElevated,
                            contentColor = if (sel) YukColors.OnAmber else YukColors.TextPrimary,
                        ),
                    ) {
                        Text("${YukMainPhase2bMeta.SERIKAT_RESOURCE_LABELS[res]?.take(3)} $rRate:1", fontSize = 10.sp, fontWeight = FontWeight.Bold)
                    }
                }
            }
            Text("Pilih 1 komoditas yang diterima:", color = YukColors.TextMuted, fontSize = 12.sp)
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                YukMainPhase2bMeta.SERIKAT_RESOURCES.forEach { res ->
                    val sel = recvRes == res
                    Button(
                        onClick = { recvRes = res },
                        enabled = res != giveRes,
                        modifier = Modifier.weight(1f).height(46.dp),
                        contentPadding = PaddingValues(horizontal = 2.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = if (sel) YukColors.Emerald else YukColors.SurfaceElevated,
                            contentColor = if (sel) YukColors.OnEmerald else YukColors.TextPrimary,
                        ),
                    ) {
                        Text(YukMainPhase2bMeta.SERIKAT_RESOURCE_LABELS[res] ?: res, fontSize = 10.sp, fontWeight = FontWeight.Bold)
                    }
                }
            }
            Button(
                onClick = { onSwap(giveRes, recvRes) },
                enabled = canTrade && !actionPending,
                modifier = Modifier.fillMaxWidth().height(48.dp),
                colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
            ) {
                Text("Tukar $rate ${YukMainPhase2bMeta.SERIKAT_RESOURCE_LABELS[giveRes]} -> 1 ${YukMainPhase2bMeta.SERIKAT_RESOURCE_LABELS[recvRes]}", fontWeight = FontWeight.Bold)
            }
            Spacer(Modifier.height(12.dp))
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun SerikatProposeBarterSheet(
    myResources: SerikatResourceBundleItem,
    opponents: List<id.yukmain.host.client.SerikatPlayerStateItem>,
    actionPending: Boolean,
    onSubmit: (String?, Map<String, Int>, Map<String, Int>) -> Unit,
    onDismiss: () -> Unit,
) {
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    var targetUid by remember { mutableStateOf<String?>(null) }
    val offerMap = remember { mutableStateMapOf("kayu" to 0, "batu" to 0, "rempah" to 0, "padi" to 0, "emas" to 0) }
    val reqMap = remember { mutableStateMapOf("kayu" to 0, "batu" to 0, "rempah" to 0, "padi" to 0, "emas" to 0) }
    val offerTotal = offerMap.values.sum()
    val reqTotal = reqMap.values.sum()

    ModalBottomSheet(
        onDismissRequest = onDismiss,
        sheetState = sheetState,
        containerColor = YukColors.SurfaceCard,
    ) {
        Column(
            modifier = Modifier.fillMaxWidth().verticalScroll(rememberScrollState()).padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Text("Ajukan Barter Pemain", color = YukColors.TextPrimary, fontSize = 16.sp, fontWeight = FontWeight.ExtraBold)
            Text("Tujuan:", color = YukColors.TextMuted, fontSize = 12.sp)
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                Button(
                    onClick = { targetUid = null },
                    modifier = Modifier.height(40.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = if (targetUid == null) YukColors.Cyan else YukColors.SurfaceElevated,
                        contentColor = if (targetUid == null) YukColors.OnCyan else YukColors.TextPrimary,
                    ),
                ) {
                    Text("Semua", fontSize = 11.sp, fontWeight = FontWeight.Bold)
                }
                opponents.take(3).forEach { op ->
                    val sel = targetUid == op.uid
                    Button(
                        onClick = { targetUid = op.uid },
                        modifier = Modifier.weight(1f).height(40.dp),
                        contentPadding = PaddingValues(horizontal = 4.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = if (sel) YukColors.Cyan else YukColors.SurfaceElevated,
                            contentColor = if (sel) YukColors.OnCyan else YukColors.TextPrimary,
                        ),
                    ) {
                        Text(op.displayName, fontSize = 11.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    }
                }
            }

            HorizontalDivider(color = YukColors.BorderSubtle)
            Text("Kamu Memberi ($offerTotal)", color = YukColors.TextPrimary, fontSize = 13.sp, fontWeight = FontWeight.Bold)
            YukMainPhase2bMeta.SERIKAT_RESOURCES.forEach { res ->
                val maxOwn = bundleCount(myResources, res)
                val cur = offerMap[res] ?: 0
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                    Text("${YukMainPhase2bMeta.SERIKAT_RESOURCE_LABELS[res]} (stok $maxOwn)", color = YukColors.TextSecondary, fontSize = 12.sp)
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        IconButton(onClick = { if (cur > 0) offerMap[res] = cur - 1 }, enabled = cur > 0) {
                            Icon(Icons.Rounded.Remove, contentDescription = null, tint = YukColors.TextPrimary)
                        }
                        Text(cur.toString(), color = YukColors.TextPrimary, fontWeight = FontWeight.Bold)
                        IconButton(onClick = { if (cur < maxOwn) offerMap[res] = cur + 1 }, enabled = cur < maxOwn) {
                            Icon(Icons.Rounded.Add, contentDescription = null, tint = YukColors.TextPrimary)
                        }
                    }
                }
            }

            HorizontalDivider(color = YukColors.BorderSubtle)
            Text("Kamu Meminta ($reqTotal)", color = YukColors.TextPrimary, fontSize = 13.sp, fontWeight = FontWeight.Bold)
            YukMainPhase2bMeta.SERIKAT_RESOURCES.forEach { res ->
                val cur = reqMap[res] ?: 0
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                    Text(YukMainPhase2bMeta.SERIKAT_RESOURCE_LABELS[res] ?: res, color = YukColors.TextSecondary, fontSize = 12.sp)
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        IconButton(onClick = { if (cur > 0) reqMap[res] = cur - 1 }, enabled = cur > 0) {
                            Icon(Icons.Rounded.Remove, contentDescription = null, tint = YukColors.TextPrimary)
                        }
                        Text(cur.toString(), color = YukColors.TextPrimary, fontWeight = FontWeight.Bold)
                        IconButton(onClick = { if (cur < 6) reqMap[res] = cur + 1 }, enabled = cur < 6) {
                            Icon(Icons.Rounded.Add, contentDescription = null, tint = YukColors.TextPrimary)
                        }
                    }
                }
            }

            Button(
                onClick = { onSubmit(targetUid, offerMap.toMap(), reqMap.toMap()) },
                enabled = offerTotal > 0 && reqTotal > 0 && !actionPending,
                modifier = Modifier.fillMaxWidth().height(48.dp),
                colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
            ) {
                Text("Kirim Tawaran Barter", fontWeight = FontWeight.ExtraBold)
            }
            Spacer(Modifier.height(12.dp))
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun SerikatNiagaCardsSheet(
    hand: List<SerikatDevCardItem>,
    turnNumber: Int,
    canPlay: Boolean,
    devCardPlayedThisTurn: Boolean,
    actionPending: Boolean,
    onPlayCard: (String, String?, String?) -> Unit,
    onDismiss: () -> Unit,
) {
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    var selectedRes1 by remember { mutableStateOf("kayu") }
    var selectedRes2 by remember { mutableStateOf("padi") }

    ModalBottomSheet(
        onDismissRequest = onDismiss,
        sheetState = sheetState,
        containerColor = YukColors.SurfaceCard,
    ) {
        Column(
            modifier = Modifier.fillMaxWidth().verticalScroll(rememberScrollState()).padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Text("Kartu Niaga Rahasia", color = YukColors.TextPrimary, fontSize = 16.sp, fontWeight = FontWeight.ExtraBold)
            if (hand.isEmpty()) {
                Text("Belum ada Kartu Niaga di tangan.", color = YukColors.TextMuted, fontSize = 13.sp)
            } else {
                Text("Pilihan komoditas untuk Monopoli / Panen Melimpah:", color = YukColors.TextMuted, fontSize = 11.sp)
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                    YukMainPhase2bMeta.SERIKAT_RESOURCES.forEach { res ->
                        val sel = selectedRes1 == res
                        Button(
                            onClick = { selectedRes1 = res },
                            modifier = Modifier.weight(1f).height(38.dp),
                            contentPadding = PaddingValues(horizontal = 2.dp),
                            colors = ButtonDefaults.buttonColors(
                                containerColor = if (sel) YukColors.Cyan else YukColors.SurfaceElevated,
                                contentColor = if (sel) YukColors.OnCyan else YukColors.TextPrimary,
                            ),
                        ) {
                            Text(YukMainPhase2bMeta.SERIKAT_RESOURCE_LABELS[res] ?: res, fontSize = 10.sp)
                        }
                    }
                }
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                    YukMainPhase2bMeta.SERIKAT_RESOURCES.forEach { res ->
                        val sel = selectedRes2 == res
                        Button(
                            onClick = { selectedRes2 = res },
                            modifier = Modifier.weight(1f).height(38.dp),
                            contentPadding = PaddingValues(horizontal = 2.dp),
                            colors = ButtonDefaults.buttonColors(
                                containerColor = if (sel) YukColors.Emerald else YukColors.SurfaceElevated,
                                contentColor = if (sel) YukColors.OnEmerald else YukColors.TextPrimary,
                            ),
                        ) {
                            Text(YukMainPhase2bMeta.SERIKAT_RESOURCE_LABELS[res] ?: res, fontSize = 10.sp)
                        }
                    }
                }

                hand.forEach { card ->
                    val meta = YukMainPhase2bMeta.SERIKAT_DEV_META[card.type]
                    val isVp = card.type == "piagam_kejayaan"
                    val isSameTurnLocked = card.boughtTurn >= turnNumber
                    val enabledPlay = canPlay && !isVp && !devCardPlayedThisTurn && !isSameTurnLocked && !actionPending

                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(12.dp))
                            .background(YukColors.BgDeep)
                            .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(12.dp))
                            .padding(12.dp),
                        verticalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        Text(meta?.first ?: card.type, color = YukColors.TextPrimary, fontSize = 14.sp, fontWeight = FontWeight.Bold)
                        Text(meta?.second ?: "", color = YukColors.TextMuted, fontSize = 12.sp)
                        if (!isVp) {
                            Button(
                                onClick = {
                                    when (card.type) {
                                        "monopoli" -> onPlayCard(card.id, selectedRes1, null)
                                        "panen_melimpah" -> onPlayCard(card.id, selectedRes1, selectedRes2)
                                        else -> onPlayCard(card.id, null, null)
                                    }
                                },
                                enabled = enabledPlay,
                                modifier = Modifier.fillMaxWidth().height(42.dp),
                                colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
                            ) {
                                val label = when {
                                    isSameTurnLocked -> "Menunggu Giliran Berikutnya"
                                    devCardPlayedThisTurn -> "Sudah Pakai Kartu Giliran Ini"
                                    else -> "Aktifkan Kartu"
                                }
                                Text(label, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                            }
                        } else {
                            YukPillTag(text = "Otomatis +1 VP Rahasia", bgColor = YukColors.Amber.copy(alpha = 0.16f), textColor = YukColors.AmberSoft)
                        }
                    }
                }
            }
            Spacer(Modifier.height(12.dp))
        }
    }
}
