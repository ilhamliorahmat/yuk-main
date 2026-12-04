package id.yukmain.host.ui.games

import android.graphics.Paint
import android.graphics.Typeface
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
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
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Casino
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.EmojiEvents
import androidx.compose.material.icons.rounded.Gavel
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.Remove
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material.icons.rounded.Shield
import androidx.compose.material.icons.rounded.Storefront
import androidx.compose.material.icons.rounded.SwapHoriz
import androidx.compose.material.icons.rounded.Warning
import androidx.compose.material.icons.rounded.ZoomIn
import androidx.compose.material.icons.rounded.ZoomOut
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import id.yukmain.host.client.BosKakiLimaSettingsItem
import id.yukmain.host.client.BosKakiLimaStateItem
import id.yukmain.host.client.BosPlayerStateItem
import id.yukmain.host.client.BosTileDefItem
import id.yukmain.host.client.GamePackCatalog
import id.yukmain.host.client.NativeSessionController
import id.yukmain.host.client.NativeSessionUiState
import id.yukmain.host.client.RoomSnapshot
import id.yukmain.host.client.YukMainPhase2bMeta
import id.yukmain.host.ui.LobbyPlayersSection
import id.yukmain.host.ui.StatusBanner
import id.yukmain.host.ui.YukColors
import id.yukmain.host.ui.YukPillTag
import id.yukmain.host.ui.parseHexColor
import id.yukmain.host.ui.yukMainTextFieldColors
import kotlinx.coroutines.delay
import org.json.JSONObject
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.sin

private const val BOS_CORNER_WEIGHT = 1.35f
private const val BOS_TOTAL_UNITS = BOS_CORNER_WEIGHT * 2f + 9f // 11.7f

private fun bosTrackBounds(trackIndex: Int): Pair<Float, Float> {
    val safe = trackIndex.coerceIn(0, 10)
    val start = when {
        safe == 0 -> 0f
        safe == 10 -> BOS_CORNER_WEIGHT + 9f
        else -> BOS_CORNER_WEIGHT + (safe - 1)
    }
    val span = if (safe == 0 || safe == 10) BOS_CORNER_WEIGHT else 1f
    return (start / BOS_TOTAL_UNITS) to ((start + span) / BOS_TOTAL_UNITS)
}

private fun bosTileGridColRow(tileIndex: Int): Pair<Int, Int> {
    val idx = ((tileIndex % 40) + 40) % 40
    return when {
        idx <= 10 -> (10 - idx) to 10
        idx <= 20 -> 0 to (10 - (idx - 10))
        idx <= 30 -> (idx - 20) to 0
        else -> 10 to (idx - 30)
    }
}

private fun bosNormToTrack(norm: Float): Int {
    val units = norm.coerceIn(0f, 0.9999f) * BOS_TOTAL_UNITS
    return when {
        units < BOS_CORNER_WEIGHT -> 0
        units >= BOS_CORNER_WEIGHT + 9f -> 10
        else -> 1 + (units - BOS_CORNER_WEIGHT).toInt().coerceIn(0, 8)
    }
}

private fun bosColRowToTileIndex(col: Int, row: Int): Int? = when {
    row == 10 -> 10 - col
    col == 0 -> 10 + (10 - row)
    row == 0 -> 20 + col
    col == 10 -> 30 + row
    else -> null
}

private fun bosTileSurfaceColor(kind: String): Color = when (kind) {
    "cfd" -> Color(0xFF064E3B)
    "lapas" -> Color(0xFF1E293B)
    "parkir_gratis" -> Color(0xFF78350F)
    "satpol_pp" -> Color(0xFF881337)
    "kena_palak", "pajak_penghasilan" -> Color(0xFF4C0519)
    "nasib" -> Color(0xFF3B0764)
    "rejeki" -> Color(0xFF164E63)
    "transport" -> Color(0xFF1E293B)
    else -> Color(0xFF141E2C)
}

private fun bosKindShortLabel(tile: BosTileDefItem): String = when (tile.kind) {
    "cfd" -> "CFD"
    "lapas" -> "LAPAS"
    "parkir_gratis" -> "PARKIR"
    "satpol_pp" -> "SATPOL"
    "kena_palak" -> "PALAK"
    "pajak_penghasilan" -> "PAJAK"
    "nasib" -> "NASIB"
    "rejeki" -> "REJEKI"
    "transport" -> "HUB"
    else -> tile.name.split(" ").firstOrNull()?.take(6).orEmpty()
}

@Composable
fun BosKakiLimaRoomScreen(
    snapshot: RoomSnapshot,
    myUid: String,
    activeSeatUid: String,
    uiState: NativeSessionUiState,
    controller: NativeSessionController,
    ownedSeatUids: List<String>,
) {
    val room = snapshot.room
    val isHost = room.hostUid == myUid

    if (room.status == "lobby" || room.bosKakiLimaState == null) {
        BosKakiLimaLobbyView(
            snapshot = snapshot,
            myUid = myUid,
            activeSeatUid = activeSeatUid,
            isHost = isHost,
            uiState = uiState,
            controller = controller,
        )
        return
    }

    val state = room.bosKakiLimaState
    val tiles = uiState.packCatalog.bosTiles
    val myPlayer = state.playersByUid[activeSeatUid]
    val isMyTurn = room.status == "playing" && state.currentTurnUid == activeSeatUid

    // Detect if another owned Numpang seat needs immediate attention
    val attentionSeatUid = remember(state, activeSeatUid, ownedSeatUids) {
        ownedSeatUids.firstOrNull { uid ->
            if (uid == activeSeatUid) return@firstOrNull false
            val needsTurn = state.currentTurnUid == uid && state.phase in setOf("ROLL", "LANDED_DECISION", "DETENTION_CHOICE", "SAKTI_CHOICE", "BANKRUPTCY_RECOVERY")
            val needsAuction = state.phase == "PROPERTY_AUCTION" &&
                state.activeAuction != null &&
                uid in state.activeAuction.eligibleUids &&
                uid !in state.activeAuction.passedUids &&
                state.activeAuction.highestBidderUid != uid
            val needsSaktiBid = state.phase == "SAKTI_AUCTION" &&
                state.activeSaktiAuction != null &&
                uid in state.activeSaktiAuction.eligibleBuyerUids &&
                uid !in state.activeSaktiAuction.passedUids &&
                state.activeSaktiAuction.highestBidderUid != uid
            val needsTrade = state.pendingTrade?.targetUid == uid
            needsTurn || needsAuction || needsSaktiBid || needsTrade
        }
    }

    var zoomFollow by remember { mutableStateOf(false) }
    var inspectedTileIndex by remember { mutableStateOf<Int?>(null) }
    var showPropertyManager by remember { mutableStateOf(false) }
    var showTradeBuilder by remember { mutableStateOf(false) }
    var showLogSheet by remember { mutableStateOf(false) }
    var customBidText by remember(state.activeAuction?.tileIndex, state.activeAuction?.highestBid, state.activeSaktiAuction?.highestBid) {
        mutableStateOf("")
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(14.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        // Header Status Card
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(16.dp))
                .background(YukColors.SurfaceCard)
                .border(1.dp, YukColors.BorderStrong, RoundedCornerShape(16.dp))
                .padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = "Tahun ${state.currentYear} | Dana Patungan: ${YukMainPhase2bMeta.formatRupiahShort(state.potDanaPatungan)}",
                        color = YukColors.TextPrimary,
                        fontSize = 14.sp,
                        fontWeight = FontWeight.ExtraBold,
                    )
                    Text(
                        text = "Fase: ${state.phase} | Giliran: ${state.currentTurnName}",
                        color = YukColors.TextMuted,
                        fontSize = 11.sp,
                    )
                }
                YukPillTag(
                    text = when {
                        state.phase == "GAME_OVER" || room.status == "round_end" -> "SELESAI"
                        isMyTurn -> "GILIRANMU"
                        else -> state.currentTurnName
                    },
                    bgColor = when {
                        state.phase == "GAME_OVER" -> Color(0xFF064E3B)
                        isMyTurn -> YukColors.Amber
                        else -> YukColors.SurfaceElevated
                    },
                    textColor = if (isMyTurn && state.phase != "GAME_OVER") YukColors.BgDeep else YukColors.TextPrimary,
                )
            }

            if (attentionSeatUid != null) {
                val seatName = snapshot.players.firstOrNull { it.uid == attentionSeatUid }?.displayName ?: attentionSeatUid
                StatusBanner(
                    text = "Ada giliran, lelang, atau tawaran dagang untuk kursi Numpang: $seatName. Ketuk nama kursi di atas untuk ganti layar.",
                    isError = false,
                )
            }

            state.lastRoll?.let { roll ->
                Text(
                    text = roll.summary,
                    color = YukColors.AmberSoft,
                    fontSize = 12.sp,
                    lineHeight = 16.sp,
                )
            }

            state.lastDrawnCard?.let { card ->
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(10.dp))
                        .background(if (card.deck == "rejeki") Color(0xFF0E293B) else Color(0xFF2D1638))
                        .border(1.dp, if (card.deck == "rejeki") YukColors.Cyan else YukColors.Violet, RoundedCornerShape(10.dp))
                        .padding(10.dp),
                ) {
                    Text(
                        text = "Kartu ${card.deck.uppercase()}: ${card.title}",
                        color = if (card.deck == "rejeki") YukColors.Cyan else YukColors.Violet,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold,
                    )
                    Text(text = card.description, color = YukColors.TextSecondary, fontSize = 11.sp)
                }
            }
        }

        // GAME OVER Card
        if (state.phase == "GAME_OVER" || room.status == "round_end") {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(16.dp))
                    .background(Color(0xFF052E24))
                    .border(1.5.dp, YukColors.Emerald, RoundedCornerShape(16.dp))
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Icon(Icons.Rounded.EmojiEvents, contentDescription = null, tint = YukColors.Amber, modifier = Modifier.size(22.dp))
                    Text(
                        text = "Juara Bos Kaki Lima: ${state.winnerNames.joinToString(" & ").ifEmpty { "Selesai" }}",
                        color = YukColors.EmeraldLight,
                        fontSize = 16.sp,
                        fontWeight = FontWeight.ExtraBold,
                    )
                }
                state.winReason?.let {
                    Text(text = it, color = YukColors.TextPrimary, fontSize = 13.sp)
                }
                if (isHost) {
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        Button(
                            onClick = { controller.dispatchAction("startBosKakiLimaRound") },
                            enabled = !uiState.actionPending,
                            modifier = Modifier
                                .weight(1f)
                                .height(46.dp),
                            shape = RoundedCornerShape(12.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.BgDeep),
                        ) {
                            Icon(Icons.Rounded.Refresh, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(modifier = Modifier.size(6.dp))
                            Text("Main Lagi", fontWeight = FontWeight.Bold)
                        }
                        OutlinedButton(
                            onClick = { controller.dispatchAction("returnBosKakiLimaToLobby") },
                            enabled = !uiState.actionPending,
                            modifier = Modifier
                                .weight(1f)
                                .height(46.dp),
                            shape = RoundedCornerShape(12.dp),
                        ) {
                            Text("Ke Lobi", color = YukColors.TextPrimary, fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }
        }

        // Board Canvas Card
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(16.dp))
                .background(YukColors.SurfaceCard)
                .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(16.dp))
                .padding(10.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = "Papan Nusantara (Ketuk petak 1-40)",
                    color = YukColors.TextMuted,
                    fontSize = 11.sp,
                )
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    OutlinedButton(
                        onClick = { showLogSheet = true },
                        modifier = Modifier.height(32.dp),
                        shape = RoundedCornerShape(8.dp),
                        contentPadding = PaddingValues(horizontal = 8.dp),
                    ) {
                        Text("Log", color = YukColors.TextSecondary, fontSize = 11.sp)
                    }
                    OutlinedButton(
                        onClick = { zoomFollow = !zoomFollow },
                        modifier = Modifier.height(32.dp),
                        shape = RoundedCornerShape(8.dp),
                        contentPadding = PaddingValues(horizontal = 8.dp),
                    ) {
                        Icon(
                            imageVector = if (zoomFollow) Icons.Rounded.ZoomOut else Icons.Rounded.ZoomIn,
                            contentDescription = null,
                            tint = YukColors.Cyan,
                            modifier = Modifier.size(14.dp),
                        )
                        Spacer(modifier = Modifier.size(4.dp))
                        Text(if (zoomFollow) "1x" else "2x", color = YukColors.Cyan, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                    }
                }
            }

            BosKakiLimaBoardCanvas(
                state = state,
                tiles = tiles,
                zoomFollow = zoomFollow,
                onTileTapped = { idx -> inspectedTileIndex = idx },
                modifier = Modifier
                    .fillMaxWidth()
                    .aspectRatio(1f),
            )
        }

        // Pending P2P Trade Banner
        state.pendingTrade?.let { trade ->
            val isProposer = trade.proposerUid == activeSeatUid
            val isTarget = trade.targetUid == activeSeatUid
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(16.dp))
                    .background(Color(0xFF172554))
                    .border(1.5.dp, YukColors.Cyan, RoundedCornerShape(16.dp))
                    .padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Icon(Icons.Rounded.SwapHoriz, contentDescription = null, tint = YukColors.Cyan, modifier = Modifier.size(20.dp))
                    Text(
                        text = "Tawaran Dagang: ${trade.proposerName} <-> ${trade.targetName}",
                        color = Color.White,
                        fontSize = 14.sp,
                        fontWeight = FontWeight.ExtraBold,
                    )
                }
                val offeredNames = trade.offeredTileIndices.mapNotNull { idx -> tiles.getOrNull(idx)?.name ?: "#${idx + 1}" }
                val reqNames = trade.requestedTileIndices.mapNotNull { idx -> tiles.getOrNull(idx)?.name ?: "#${idx + 1}" }
                Text(
                    text = "Menawarkan: ${YukMainPhase2bMeta.formatRupiahShort(trade.offeredCash)} + ${offeredNames.joinToString(", ").ifEmpty { "(tanpa lapak)" }}",
                    color = YukColors.EmeraldLight,
                    fontSize = 12.sp,
                )
                Text(
                    text = "Meminta: ${YukMainPhase2bMeta.formatRupiahShort(trade.requestedCash)} + ${reqNames.joinToString(", ").ifEmpty { "(tanpa lapak)" }}",
                    color = YukColors.AmberSoft,
                    fontSize = 12.sp,
                )
                if (isTarget) {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(
                            onClick = { controller.dispatchBosRespondTrade(activeSeatUid, "accept") },
                            enabled = !uiState.actionPending,
                            modifier = Modifier
                                .weight(1f)
                                .height(44.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = YukColors.Emerald, contentColor = YukColors.BgDeep),
                        ) {
                            Text("Terima Dagang", fontWeight = FontWeight.Bold)
                        }
                        OutlinedButton(
                            onClick = { controller.dispatchBosRespondTrade(activeSeatUid, "reject") },
                            enabled = !uiState.actionPending,
                            modifier = Modifier
                                .weight(1f)
                                .height(44.dp),
                        ) {
                            Text("Tolak", color = YukColors.RoseLight, fontWeight = FontWeight.Bold)
                        }
                    }
                } else if (isProposer) {
                    OutlinedButton(
                        onClick = { controller.dispatchBosRespondTrade(activeSeatUid, "cancel") },
                        enabled = !uiState.actionPending,
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(44.dp),
                    ) {
                        Text("Batalkan Tawaran Saya", color = YukColors.TextSecondary, fontWeight = FontWeight.Bold)
                    }
                }
            }
        }

        // Phase-Specific Action Panel
        if (room.status == "playing" && state.phase != "GAME_OVER") {
            when (state.phase) {
                "ROLL" -> {
                    if (isMyTurn) {
                        Button(
                            onClick = { controller.dispatchBosRoll(activeSeatUid) },
                            enabled = !uiState.actionPending,
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(52.dp),
                            shape = RoundedCornerShape(14.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.BgDeep),
                        ) {
                            Icon(Icons.Rounded.Casino, contentDescription = null, modifier = Modifier.size(20.dp))
                            Spacer(modifier = Modifier.size(8.dp))
                            Text(
                                text = if (state.pendingRethrow) "Lempar Lagi (Bonus Kembar)" else "Lempar Dadu",
                                fontSize = 15.sp,
                                fontWeight = FontWeight.ExtraBold,
                            )
                        }
                    } else {
                        StatusBanner(text = "Menunggu ${state.currentTurnName} melempar dadu...", isError = false)
                    }
                }

                "LANDED_DECISION" -> {
                    val prompt = state.pendingTilePrompt
                    val tile = prompt?.let { p -> tiles.getOrNull(p.tileIndex) }
                    val price = prompt?.price ?: tile?.price ?: 0
                    val canAfford = (myPlayer?.cash ?: 0) >= price
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(16.dp))
                            .background(Color(0xFF172536))
                            .border(1.5.dp, YukColors.Amber, RoundedCornerShape(16.dp))
                            .padding(14.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        Text(
                            text = "Lapak Kosong: ${tile?.name ?: "Lapak #${(prompt?.tileIndex ?: 0) + 1}"}",
                            color = YukColors.AmberSoft,
                            fontSize = 15.sp,
                            fontWeight = FontWeight.ExtraBold,
                        )
                        Text(
                            text = "Harga Beli: ${YukMainPhase2bMeta.formatRupiahFull(price)} | Sewa Dasar: ${YukMainPhase2bMeta.formatRupiahShort(tile?.baseRent ?: 0)}",
                            color = YukColors.TextSecondary,
                            fontSize = 12.sp,
                        )
                        if (isMyTurn) {
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                Button(
                                    onClick = { controller.dispatchBosTileDecision(activeSeatUid, "buy") },
                                    enabled = canAfford && !uiState.actionPending,
                                    modifier = Modifier
                                        .weight(1f)
                                        .height(48.dp),
                                    shape = RoundedCornerShape(12.dp),
                                    colors = ButtonDefaults.buttonColors(containerColor = YukColors.Emerald, contentColor = YukColors.BgDeep),
                                ) {
                                    Text(if (canAfford) "Beli Tunai" else "Kas Kurang", fontWeight = FontWeight.ExtraBold)
                                }
                                OutlinedButton(
                                    onClick = { controller.dispatchBosTileDecision(activeSeatUid, "auction") },
                                    enabled = !uiState.actionPending,
                                    modifier = Modifier
                                        .weight(1f)
                                        .height(48.dp),
                                    shape = RoundedCornerShape(12.dp),
                                ) {
                                    Icon(Icons.Rounded.Gavel, contentDescription = null, tint = YukColors.Amber, modifier = Modifier.size(16.dp))
                                    Spacer(modifier = Modifier.size(4.dp))
                                    Text("Lelang", color = YukColors.AmberSoft, fontWeight = FontWeight.Bold)
                                }
                            }
                        } else {
                            Text("Menunggu keputusan ${state.currentTurnName}...", color = YukColors.TextMuted, fontSize = 12.sp)
                        }
                    }
                }

                "PROPERTY_AUCTION" -> {
                    val auct = state.activeAuction
                    if (auct != null) {
                        val isEligible = activeSeatUid in auct.eligibleUids && activeSeatUid !in auct.passedUids
                        val isHighest = auct.highestBidderUid == activeSeatUid
                        val minBid = auct.minNextBid
                        val canAffordMin = (myPlayer?.cash ?: 0) >= minBid
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(16.dp))
                                .background(Color(0xFF281912))
                                .border(1.5.dp, YukColors.Amber, RoundedCornerShape(16.dp))
                                .padding(14.dp),
                            verticalArrangement = Arrangement.spacedBy(10.dp),
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                            ) {
                                Icon(Icons.Rounded.Gavel, contentDescription = null, tint = YukColors.Amber, modifier = Modifier.size(20.dp))
                                Text(
                                    text = "Lelang Lapak: ${auct.tileName}",
                                    color = YukColors.AmberSoft,
                                    fontSize = 15.sp,
                                    fontWeight = FontWeight.ExtraBold,
                                )
                            }
                            Text(
                                text = "Tawaran Tertinggi: ${YukMainPhase2bMeta.formatRupiahFull(auct.highestBid)} (${auct.highestBidderName ?: "Belum ada"}) | Minimal Berikutnya: ${YukMainPhase2bMeta.formatRupiahShort(minBid)}",
                                color = YukColors.TextPrimary,
                                fontSize = 12.sp,
                            )
                            if (isEligible && !isHighest) {
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Button(
                                        onClick = { controller.dispatchBosAuctionBid(activeSeatUid, "bid", minBid) },
                                        enabled = canAffordMin && !uiState.actionPending,
                                        modifier = Modifier
                                            .weight(1f)
                                            .height(46.dp),
                                        colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.BgDeep),
                                    ) {
                                        Text("Tawar ${YukMainPhase2bMeta.formatRupiahShort(minBid)}", fontWeight = FontWeight.ExtraBold, fontSize = 12.sp)
                                    }
                                    OutlinedButton(
                                        onClick = { controller.dispatchBosAuctionBid(activeSeatUid, "pass") },
                                        enabled = !uiState.actionPending,
                                        modifier = Modifier
                                            .weight(0.7f)
                                            .height(46.dp),
                                    ) {
                                        Text("Mundur", color = YukColors.RoseLight, fontWeight = FontWeight.Bold)
                                    }
                                }
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                ) {
                                    OutlinedTextField(
                                        value = customBidText,
                                        onValueChange = { customBidText = it.filter { ch -> ch.isDigit() }.take(9) },
                                        placeholder = { Text("Nominal custom (Rp)", fontSize = 12.sp) },
                                        singleLine = true,
                                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                        colors = yukMainTextFieldColors(),
                                        modifier = Modifier.weight(1f),
                                    )
                                    val parsedBid = customBidText.toIntOrNull() ?: 0
                                    Button(
                                        onClick = {
                                            controller.dispatchBosAuctionBid(activeSeatUid, "bid", parsedBid)
                                            customBidText = ""
                                        },
                                        enabled = parsedBid >= minBid && (myPlayer?.cash ?: 0) >= parsedBid && !uiState.actionPending,
                                        modifier = Modifier.height(50.dp),
                                        colors = ButtonDefaults.buttonColors(containerColor = YukColors.Cyan, contentColor = YukColors.BgDeep),
                                    ) {
                                        Text("Kirim", fontWeight = FontWeight.Bold)
                                    }
                                }
                            } else if (isHighest) {
                                StatusBanner(text = "Kamu pemegang tawaran tertinggi saat ini. Menunggu peserta lain...", isError = false)
                            } else {
                                Text("Kamu tidak aktif atau sudah mundur dari lelang ini.", color = YukColors.TextMuted, fontSize = 12.sp)
                            }
                        }
                    }
                }

                "DETENTION_CHOICE" -> {
                    val det = state.playersByUid[state.currentTurnUid]?.detention
                    val isLapas = det?.type == "lapas"
                    val fine = if (isLapas) YukMainPhase2bMeta.BOS_LAPAS_BAIL else YukMainPhase2bMeta.BOS_SATPOL_FINE
                    val sakti = state.playersByUid[state.currentTurnUid]?.kartuSakti
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(16.dp))
                            .background(Color(0xFF2B1219))
                            .border(1.5.dp, YukColors.Rose, RoundedCornerShape(16.dp))
                            .padding(14.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        Text(
                            text = if (isLapas) "Penahanan Lapas" else "Razia Satpol-PP",
                            color = YukColors.RoseLight,
                            fontSize = 15.sp,
                            fontWeight = FontWeight.ExtraBold,
                        )
                        Text(
                            text = "Sisa tahanan: ${det?.yearsRemaining ?: 1} tahun. Pilih jalan keluar untuk ${state.currentTurnName}:",
                            color = YukColors.TextSecondary,
                            fontSize = 12.sp,
                        )
                        if (isMyTurn) {
                            val canPay = (myPlayer?.cash ?: 0) >= fine
                            Button(
                                onClick = { controller.dispatchBosDetention(activeSeatUid, "pay_fine") },
                                enabled = canPay && !uiState.actionPending,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(46.dp),
                                colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.BgDeep),
                            ) {
                                Text("Bayar Tebusan (${YukMainPhase2bMeta.formatRupiahShort(fine)})", fontWeight = FontWeight.Bold)
                            }
                            if (!isLapas || (det?.yearsRemaining ?: 0) <= 1) {
                                OutlinedButton(
                                    onClick = { controller.dispatchBosDetention(activeSeatUid, "skip_year") },
                                    enabled = !uiState.actionPending,
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .height(44.dp),
                                ) {
                                    Text("Jalani Masa Tahanan (Lewati Tahun)", color = YukColors.TextPrimary, fontWeight = FontWeight.Bold)
                                }
                            } else {
                                OutlinedButton(
                                    onClick = { controller.dispatchBosDetention(activeSeatUid, "try_double") },
                                    enabled = !uiState.actionPending,
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .height(44.dp),
                                ) {
                                    Text("Coba Lempar Dadu Kembar", color = YukColors.Cyan, fontWeight = FontWeight.Bold)
                                }
                            }
                            if (sakti != null) {
                                val choiceKey = if (sakti.type == "cucu_presiden") "use_cucu_presiden" else "use_tahanan_rumah"
                                Button(
                                    onClick = { controller.dispatchBosDetention(activeSeatUid, choiceKey) },
                                    enabled = !uiState.actionPending,
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .height(46.dp),
                                    colors = ButtonDefaults.buttonColors(containerColor = YukColors.Violet, contentColor = Color.White),
                                ) {
                                    Icon(Icons.Rounded.Shield, contentDescription = null, modifier = Modifier.size(16.dp))
                                    Spacer(modifier = Modifier.size(6.dp))
                                    Text("Pakai Kartu Sakti: ${sakti.title}", fontWeight = FontWeight.Bold)
                                }
                            }
                        } else {
                            Text("Menunggu ${state.currentTurnName} menyelesaikan penahanan...", color = YukColors.TextMuted, fontSize = 12.sp)
                        }
                    }
                }

                "SAKTI_CHOICE" -> {
                    val sc = state.pendingSaktiChoice
                    if (sc != null) {
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(16.dp))
                                .background(Color(0xFF231538))
                                .border(1.5.dp, YukColors.Violet, RoundedCornerShape(16.dp))
                                .padding(14.dp),
                            verticalArrangement = Arrangement.spacedBy(10.dp),
                        ) {
                            Text(
                                text = "Pilih Kartu Sakti (Maks 1 di Tangan)",
                                color = YukColors.Violet,
                                fontSize = 15.sp,
                                fontWeight = FontWeight.ExtraBold,
                            )
                            Text(
                                text = "Kartu yang tidak disimpan akan dilelang ke pemain lain!",
                                color = YukColors.TextSecondary,
                                fontSize = 12.sp,
                            )
                            if (sc.actorUid == activeSeatUid) {
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Button(
                                        onClick = { controller.dispatchBosSaktiChoice(activeSeatUid, "existing") },
                                        enabled = !uiState.actionPending,
                                        modifier = Modifier
                                            .weight(1f)
                                            .height(48.dp),
                                        colors = ButtonDefaults.buttonColors(containerColor = YukColors.SurfaceElevated, contentColor = Color.White),
                                    ) {
                                        Text("Simpan Lama: ${sc.existingCard.title}", fontSize = 11.sp, fontWeight = FontWeight.Bold)
                                    }
                                    Button(
                                        onClick = { controller.dispatchBosSaktiChoice(activeSeatUid, "drawn") },
                                        enabled = !uiState.actionPending,
                                        modifier = Modifier
                                            .weight(1f)
                                            .height(48.dp),
                                        colors = ButtonDefaults.buttonColors(containerColor = YukColors.Violet, contentColor = Color.White),
                                    ) {
                                        Text("Ambil Baru: ${sc.drawnCard.title}", fontSize = 11.sp, fontWeight = FontWeight.Bold)
                                    }
                                }
                            } else {
                                Text("Menunggu ${state.currentTurnName} memilih Kartu Sakti...", color = YukColors.TextMuted, fontSize = 12.sp)
                            }
                        }
                    }
                }

                "SAKTI_AUCTION" -> {
                    val sa = state.activeSaktiAuction
                    if (sa != null) {
                        val isEligible = activeSeatUid in sa.eligibleBuyerUids && activeSeatUid !in sa.passedUids
                        val isHighest = sa.highestBidderUid == activeSeatUid
                        val minBid = max(100_000, sa.highestBid + 100_000)
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(16.dp))
                                .background(Color(0xFF231538))
                                .border(1.5.dp, YukColors.Violet, RoundedCornerShape(16.dp))
                                .padding(14.dp),
                            verticalArrangement = Arrangement.spacedBy(10.dp),
                        ) {
                            Text(
                                text = "Lelang Kartu Sakti: ${sa.card.title} (Pajak ${sa.taxRatePercent}%)",
                                color = YukColors.Violet,
                                fontSize = 14.sp,
                                fontWeight = FontWeight.ExtraBold,
                            )
                            Text(
                                text = "Penjual: ${sa.sellerName} | Tertinggi: ${YukMainPhase2bMeta.formatRupiahShort(sa.highestBid)} (${sa.highestBidderName ?: "-"})",
                                color = YukColors.TextSecondary,
                                fontSize = 12.sp,
                            )
                            if (isEligible && !isHighest) {
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Button(
                                        onClick = { controller.dispatchBosSaktiBid(activeSeatUid, "bid", minBid) },
                                        enabled = (myPlayer?.cash ?: 0) >= minBid && !uiState.actionPending,
                                        modifier = Modifier
                                            .weight(1f)
                                            .height(46.dp),
                                        colors = ButtonDefaults.buttonColors(containerColor = YukColors.Violet, contentColor = Color.White),
                                    ) {
                                        Text("Tawar ${YukMainPhase2bMeta.formatRupiahShort(minBid)}", fontWeight = FontWeight.Bold)
                                    }
                                    OutlinedButton(
                                        onClick = { controller.dispatchBosSaktiBid(activeSeatUid, "pass") },
                                        enabled = !uiState.actionPending,
                                        modifier = Modifier
                                            .weight(0.7f)
                                            .height(46.dp),
                                    ) {
                                        Text("Pass", color = YukColors.RoseLight, fontWeight = FontWeight.Bold)
                                    }
                                }
                            } else if (isHighest) {
                                StatusBanner(text = "Kamu penawar tertinggi Kartu Sakti saat ini.", isError = false)
                            }
                        }
                    }
                }

                "BANKRUPTCY_RECOVERY" -> {
                    val debt = state.pendingDebt
                    if (debt != null) {
                        val isDebtor = debt.debtorUid == activeSeatUid
                        val cash = myPlayer?.cash ?: 0
                        val canSettle = isDebtor && cash >= debt.amount
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(16.dp))
                                .background(Color(0xFF3F1219))
                                .border(1.5.dp, YukColors.Rose, RoundedCornerShape(16.dp))
                                .padding(14.dp),
                            verticalArrangement = Arrangement.spacedBy(10.dp),
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                            ) {
                                Icon(Icons.Rounded.Warning, contentDescription = null, tint = YukColors.RoseLight, modifier = Modifier.size(20.dp))
                                Text(
                                    text = "Pemulihan Hutang: ${YukMainPhase2bMeta.formatRupiahFull(debt.amount)}",
                                    color = YukColors.RoseLight,
                                    fontSize = 15.sp,
                                    fontWeight = FontWeight.ExtraBold,
                                )
                            }
                            Text(text = debt.reason, color = YukColors.TextPrimary, fontSize = 12.sp)
                            if (isDebtor) {
                                Text(
                                    text = "Kas saat ini: ${YukMainPhase2bMeta.formatRupiahFull(cash)}",
                                    color = YukColors.AmberSoft,
                                    fontSize = 12.sp,
                                    fontWeight = FontWeight.Bold,
                                )
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Button(
                                        onClick = { showPropertyManager = true },
                                        modifier = Modifier
                                            .weight(1f)
                                            .height(44.dp),
                                        colors = ButtonDefaults.buttonColors(containerColor = YukColors.SurfaceElevated, contentColor = Color.White),
                                    ) {
                                        Text("Jual / Hipotek", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                                    }
                                    Button(
                                        onClick = { controller.dispatchBosManageProperty(activeSeatUid, "settle_debt") },
                                        enabled = canSettle && !uiState.actionPending,
                                        modifier = Modifier
                                            .weight(1f)
                                            .height(44.dp),
                                        colors = ButtonDefaults.buttonColors(containerColor = YukColors.Emerald, contentColor = YukColors.BgDeep),
                                    ) {
                                        Text("Bayar Hutang", fontSize = 12.sp, fontWeight = FontWeight.ExtraBold)
                                    }
                                }
                                OutlinedButton(
                                    onClick = { controller.dispatchBosManageProperty(activeSeatUid, "declare_bankrupt") },
                                    enabled = !uiState.actionPending,
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .height(42.dp),
                                ) {
                                    Text("Nyatakan Bangkrut", color = YukColors.RoseLight, fontWeight = FontWeight.Bold)
                                }
                            }
                        }
                    }
                }
            }
        }

        // Player Wallet & Quick Portfolio / Trade Dock
        myPlayer?.let { me ->
            val myTilesCount = state.ownersByTile.values.count { it.ownerUid == me.uid }
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(16.dp))
                    .background(YukColors.SurfaceCard)
                    .border(1.dp, YukColors.BorderStrong, RoundedCornerShape(16.dp))
                    .padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column {
                        Text(
                            text = "${me.displayName} | ${YukMainPhase2bMeta.BOS_PAWNS[me.pawnId ?: ""]?.name ?: "Juragan"}",
                            color = YukColors.TextPrimary,
                            fontSize = 14.sp,
                            fontWeight = FontWeight.ExtraBold,
                        )
                        Text(
                            text = "Kas: ${YukMainPhase2bMeta.formatRupiahFull(me.cash)} | $myTilesCount Lapak",
                            color = YukColors.EmeraldLight,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Bold,
                        )
                    }
                    me.kartuSakti?.let { sk ->
                        YukPillTag(sk.title, Color(0xFF3B0764), Color(0xFFE9D5FF))
                    }
                }

                if (room.status == "playing" && !me.isBankrupt && state.phase != "GAME_OVER") {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedButton(
                            onClick = { showPropertyManager = true },
                            modifier = Modifier
                                .weight(1f)
                                .height(44.dp),
                            shape = RoundedCornerShape(10.dp),
                        ) {
                            Icon(Icons.Rounded.Storefront, contentDescription = null, tint = YukColors.Amber, modifier = Modifier.size(16.dp))
                            Spacer(modifier = Modifier.size(6.dp))
                            Text("Kelola Lapak", color = YukColors.TextPrimary, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        }
                        OutlinedButton(
                            onClick = { showTradeBuilder = true },
                            enabled = state.pendingTrade == null && state.phase == "ROLL" && isMyTurn,
                            modifier = Modifier
                                .weight(1f)
                                .height(44.dp),
                            shape = RoundedCornerShape(10.dp),
                        ) {
                            Icon(Icons.Rounded.SwapHoriz, contentDescription = null, tint = YukColors.Cyan, modifier = Modifier.size(16.dp))
                            Spacer(modifier = Modifier.size(6.dp))
                            Text("Dagang P2P", color = YukColors.Cyan, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }
        }

        // All Players Standings
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(16.dp))
                .background(YukColors.SurfaceCard)
                .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(16.dp))
                .padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            Text(
                text = "Klasemen Bos Nusantara (${state.turnOrder.size})",
                color = YukColors.TextPrimary,
                fontSize = 14.sp,
                fontWeight = FontWeight.Bold,
            )
            state.turnOrder.forEach { uid ->
                val p = state.playersByUid[uid] ?: return@forEach
                val ownedCount = state.ownersByTile.values.count { it.ownerUid == uid }
                val active = uid == state.currentTurnUid && state.phase != "GAME_OVER"
                val tileName = tiles.getOrNull(p.position)?.name ?: "#${p.position + 1}"
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(10.dp))
                        .background(YukColors.BgDeep)
                        .border(1.dp, if (active) YukColors.Amber else YukColors.BorderSubtle, RoundedCornerShape(10.dp))
                        .padding(horizontal = 10.dp, vertical = 8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Box(
                        modifier = Modifier
                            .size(12.dp)
                            .clip(CircleShape)
                            .background(parseHexColor(p.avatarColor)),
                    )
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = p.displayName + if (p.isBankrupt) " (Bangkrut)" else "",
                            color = if (p.isBankrupt) YukColors.TextDim else YukColors.TextPrimary,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Bold,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                        )
                        Text(
                            text = "$tileName | $ownedCount lapak" + (if (p.detention != null) " | Tahanan" else ""),
                            color = YukColors.TextMuted,
                            fontSize = 11.sp,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                        )
                    }
                    Text(
                        text = YukMainPhase2bMeta.formatRupiahShort(p.cash),
                        color = if (p.isBankrupt) YukColors.RoseLight else YukColors.EmeraldLight,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.ExtraBold,
                    )
                }
            }
        }
    }

    inspectedTileIndex?.let { idx ->
        val tile = tiles.getOrNull(idx)
        if (tile != null) {
            BosTileInspectorSheet(
                tile = tile,
                state = state,
                activeSeatUid = activeSeatUid,
                canManage = room.status == "playing" && (isMyTurn || state.phase == "BANKRUPTCY_RECOVERY") && !uiState.actionPending,
                onManage = { op ->
                    inspectedTileIndex = null
                    controller.dispatchBosManageProperty(activeSeatUid, op, idx)
                },
                onDismiss = { inspectedTileIndex = null },
            )
        }
    }

    if (showPropertyManager && myPlayer != null) {
        BosPropertyManagerSheet(
            myPlayer = myPlayer,
            state = state,
            tiles = tiles,
            canManage = room.status == "playing" && (isMyTurn || state.phase == "BANKRUPTCY_RECOVERY") && !uiState.actionPending,
            onManage = { op, tileIdx ->
                controller.dispatchBosManageProperty(activeSeatUid, op, tileIdx)
            },
            onDismiss = { showPropertyManager = false },
        )
    }

    if (showTradeBuilder && myPlayer != null) {
        BosTradeBuilderSheet(
            myPlayer = myPlayer,
            state = state,
            tiles = tiles,
            isBusy = uiState.actionPending,
            onPropose = { targetUid, offeredCash, offeredTiles, reqCash, reqTiles ->
                showTradeBuilder = false
                controller.dispatchBosProposeTrade(
                    activeSeatUid,
                    targetUid,
                    offeredCash,
                    offeredTiles,
                    reqCash,
                    reqTiles,
                )
            },
            onDismiss = { showTradeBuilder = false },
        )
    }

    if (showLogSheet) {
        BosEventLogSheet(events = state.eventLog, onDismiss = { showLogSheet = false })
    }
}

@Composable
internal fun BosKakiLimaBoardCanvas(
    state: BosKakiLimaStateItem,
    tiles: List<BosTileDefItem>,
    zoomFollow: Boolean,
    onTileTapped: ((Int) -> Unit)? = null,
    modifier: Modifier = Modifier,
) {
    // Animate step-by-step pawn movement along lastRoll.pathTiles
    var animActorUid by remember { mutableStateOf<String?>(null) }
    var animTileIdx by remember { mutableIntStateOf(0) }
    LaunchedEffect(state.lastRoll?.rollId) {
        val roll = state.lastRoll ?: return@LaunchedEffect
        val path = roll.pathTiles
        if (path.isEmpty()) return@LaunchedEffect
        animActorUid = roll.actorUid
        for (idx in path) {
            animTileIdx = idx
            delay(130L)
        }
        delay(200L)
        animActorUid = null
    }

    val focusActor = state.playersByUid[state.currentTurnUid]
    val focusTile = if (animActorUid != null) animTileIdx else (focusActor?.position ?: 0)
    val (focusCol, focusRow) = bosTileGridColRow(focusTile)
    val (fc0, fc1) = bosTrackBounds(focusCol)
    val (fr0, fr1) = bosTrackBounds(focusRow)
    val focusXNorm = (fc0 + fc1) * 0.5f
    val focusYNorm = (fr0 + fr1) * 0.5f

    val scaleAnim by animateFloatAsState(
        targetValue = if (zoomFollow) 2.05f else 1.0f,
        animationSpec = tween(320),
        label = "bosZoomScale",
    )

    val labelPaint = remember {
        Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            textAlign = Paint.Align.CENTER
            color = android.graphics.Color.WHITE
        }
    }
    val subPaint = remember {
        Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.NORMAL)
            textAlign = Paint.Align.CENTER
            color = android.graphics.Color.LTGRAY
        }
    }

    Canvas(
        modifier = modifier
            .clip(RoundedCornerShape(14.dp))
            .background(Color(0xFF0B111A))
            .border(1.5.dp, Color(0xFF334155), RoundedCornerShape(14.dp))
            .then(
                if (onTileTapped != null) {
                    Modifier.pointerInput(scaleAnim, focusXNorm, focusYNorm) {
                        detectTapGestures { offset ->
                            val w = size.width.toFloat()
                            val h = size.height.toFloat()
                            if (w <= 0f || h <= 0f) return@detectTapGestures
                            val tx = ((0.5f - focusXNorm) * w * (scaleAnim - 1f)).coerceIn(
                                -(scaleAnim - 1f) * w * 0.5f,
                                (scaleAnim - 1f) * w * 0.5f,
                            )
                            val ty = ((0.5f - focusYNorm) * h * (scaleAnim - 1f)).coerceIn(
                                -(scaleAnim - 1f) * h * 0.5f,
                                (scaleAnim - 1f) * h * 0.5f,
                            )
                            val bx = ((offset.x - w * 0.5f - tx) / scaleAnim + w * 0.5f) / w
                            val by = ((offset.y - h * 0.5f - ty) / scaleAnim + h * 0.5f) / h
                            val col = bosNormToTrack(bx)
                            val row = bosNormToTrack(by)
                            bosColRowToTileIndex(col, row)?.let { idx -> onTileTapped(idx) }
                        }
                    }
                } else Modifier
            ),
    ) {
        val w = size.width
        val h = size.height

        val tx = ((0.5f - focusXNorm) * w * (scaleAnim - 1f)).coerceIn(
            -(scaleAnim - 1f) * w * 0.5f,
            (scaleAnim - 1f) * w * 0.5f,
        )
        val ty = ((0.5f - focusYNorm) * h * (scaleAnim - 1f)).coerceIn(
            -(scaleAnim - 1f) * h * 0.5f,
            (scaleAnim - 1f) * h * 0.5f,
        )

        drawContext.canvas.save()
        drawContext.canvas.translate(w * 0.5f + tx, h * 0.5f + ty)
        drawContext.canvas.scale(scaleAnim, scaleAnim)
        drawContext.canvas.translate(-w * 0.5f, -h * 0.5f)

        // 1. Center Arena
        val (inLeftN, _) = bosTrackBounds(1)
        val (_, inRightN) = bosTrackBounds(9)
        val centerL = inLeftN * w
        val centerR = inRightN * w
        val centerSize = centerR - centerL
        drawRect(
            color = Color(0xFF0F172A),
            topLeft = Offset(centerL, centerL),
            size = Size(centerSize, centerSize),
        )
        drawRect(
            color = Color(0xFF1E293B),
            topLeft = Offset(centerL, centerL),
            size = Size(centerSize, centerSize),
            style = Stroke(width = 2f),
        )

        labelPaint.color = Color(0xFFFBBF24).toArgb()
        labelPaint.textSize = w * 0.036f
        drawContext.canvas.nativeCanvas.drawText(
            "BOS KAKI LIMA",
            w * 0.5f,
            centerL + centerSize * 0.24f,
            labelPaint,
        )
        subPaint.color = Color(0xFF94A3B8).toArgb()
        subPaint.textSize = w * 0.025f
        drawContext.canvas.nativeCanvas.drawText(
            "Tahun ${state.currentYear}",
            w * 0.5f,
            centerL + centerSize * 0.34f,
            subPaint,
        )
        labelPaint.color = Color(0xFF34D399).toArgb()
        labelPaint.textSize = w * 0.032f
        drawContext.canvas.nativeCanvas.drawText(
            "Patungan: ${YukMainPhase2bMeta.formatRupiahShort(state.potDanaPatungan)}",
            w * 0.5f,
            centerL + centerSize * 0.54f,
            labelPaint,
        )
        subPaint.color = Color(0xFFE2E8F0).toArgb()
        subPaint.textSize = w * 0.024f
        drawContext.canvas.nativeCanvas.drawText(
            "Giliran: ${state.currentTurnName.take(16)}",
            w * 0.5f,
            centerL + centerSize * 0.72f,
            subPaint,
        )

        // 2. Draw all 40 Perimeter Tiles
        for (idx in 0 until 40) {
            val tile = tiles.getOrNull(idx)
            val (col, row) = bosTileGridColRow(idx)
            val (x0, x1) = bosTrackBounds(col)
            val (y0, y1) = bosTrackBounds(row)
            val left = x0 * w
            val top = y0 * h
            val cw = (x1 - x0) * w
            val ch = (y1 - y0) * h

            val surface = bosTileSurfaceColor(tile?.kind ?: "stall")
            drawRect(color = surface, topLeft = Offset(left, top), size = Size(cw, ch))

            // District Color Band
            val distHex = tile?.district?.let { YukMainPhase2bMeta.BOS_DISTRICTS[it]?.borderHex }
            if (distHex != null) {
                val dc = parseHexColor(distHex)
                val band = cw.coerceAtMost(ch) * 0.22f
                when {
                    row == 10 -> drawRect(dc, Offset(left, top), Size(cw, band))
                    row == 0 -> drawRect(dc, Offset(left, top + ch - band), Size(cw, band))
                    col == 0 -> drawRect(dc, Offset(left + cw - band, top), Size(band, ch))
                    col == 10 -> drawRect(dc, Offset(left, top), Size(band, ch))
                }
            }

            // Ownership & Upgrades
            val own = state.ownersByTile[idx.toString()]
            if (own != null) {
                val ownerColor = parseHexColor(state.playersByUid[own.ownerUid]?.avatarColor)
                drawCircle(
                    color = if (own.mortgaged) ownerColor.copy(alpha = 0.35f) else ownerColor,
                    radius = cw.coerceAtMost(ch) * 0.14f,
                    center = Offset(left + cw * 0.8f, top + ch * 0.22f),
                )
                if (own.level > 0) {
                    val starR = cw.coerceAtMost(ch) * 0.06f
                    for (lv in 0 until own.level.coerceAtMost(4)) {
                        drawCircle(
                            color = Color(0xFFFBBF24),
                            radius = starR,
                            center = Offset(left + cw * 0.2f + lv * starR * 2.4f, top + ch * 0.82f),
                        )
                    }
                }
                if (own.mortgaged) {
                    drawLine(
                        color = Color(0xFFF43F5E).copy(alpha = 0.7f),
                        start = Offset(left + 3f, top + 3f),
                        end = Offset(left + cw - 3f, top + ch - 3f),
                        strokeWidth = 2.5f,
                    )
                }
            }

            drawRect(
                color = Color(0xFF475569).copy(alpha = 0.65f),
                topLeft = Offset(left, top),
                size = Size(cw, ch),
                style = Stroke(width = 1.2f),
            )

            // Short label
            if (tile != null) {
                labelPaint.color = Color.White.copy(alpha = 0.88f).toArgb()
                labelPaint.textSize = cw.coerceAtMost(ch) * 0.17f
                drawContext.canvas.nativeCanvas.drawText(
                    bosKindShortLabel(tile),
                    left + cw * 0.5f,
                    top + ch * 0.56f,
                    labelPaint,
                )
            }
        }

        // 3. Clustered Active Pawns
        val byTile = LinkedHashMap<Int, MutableList<BosPlayerStateItem>>()
        state.turnOrder.forEach { uid ->
            val p = state.playersByUid[uid] ?: return@forEach
            if (p.isBankrupt) return@forEach
            val pos = if (animActorUid == uid) animTileIdx else p.position
            byTile.getOrPut(pos) { mutableListOf() }.add(p)
        }

        labelPaint.color = android.graphics.Color.WHITE
        byTile.forEach { (tileIdx, group) ->
            val (col, row) = bosTileGridColRow(tileIdx)
            val (x0, x1) = bosTrackBounds(col)
            val (y0, y1) = bosTrackBounds(row)
            val cxBase = ((x0 + x1) * 0.5f) * w
            val cyBase = ((y0 + y1) * 0.5f) * h
            val cellMin = ((x1 - x0) * w).coerceAtMost((y1 - y0) * h)
            val total = group.size

            group.forEachIndexed { i, player ->
                val (dx, dy) = if (total <= 1) 0f to 0f else {
                    val angle = (i.toFloat() / total.toFloat()) * Math.PI * 2.0 - Math.PI / 2.0
                    val rad = cellMin * 0.22f
                    (cos(angle).toFloat() * rad) to (sin(angle).toFloat() * rad)
                }
                val px = cxBase + dx
                val py = cyBase + dy
                val isCurrent = player.uid == state.currentTurnUid
                val colorHex = YukMainPhase2bMeta.BOS_PAWNS[player.pawnId ?: ""]?.accentHex ?: player.avatarColor
                if (isCurrent) {
                    drawCircle(
                        color = Color.White,
                        radius = cellMin * 0.27f,
                        center = Offset(px, py),
                    )
                }
                drawCircle(
                    color = parseHexColor(colorHex),
                    radius = cellMin * 0.22f,
                    center = Offset(px, py),
                )
                labelPaint.textSize = cellMin * 0.22f
                drawContext.canvas.nativeCanvas.drawText(
                    player.displayName.trim().take(1).uppercase().ifEmpty { "B" },
                    px,
                    py + cellMin * 0.08f,
                    labelPaint,
                )
            }
        }

        drawContext.canvas.restore()
    }
}

@Composable
private fun BosKakiLimaLobbyView(
    snapshot: RoomSnapshot,
    myUid: String,
    activeSeatUid: String,
    isHost: Boolean,
    uiState: NativeSessionUiState,
    controller: NativeSessionController,
) {
    val room = snapshot.room
    val settings = room.bosKakiLimaSettings ?: BosKakiLimaSettingsItem()
    val myPawn = settings.pawnSelectionByUid[activeSeatUid] ?: "acak"
    val canStart = snapshot.players.size >= 2

    fun updateSettings(patch: JSONObject) {
        if (!isHost || uiState.actionPending) return
        controller.dispatchAction("updateBosKakiLimaSettings", patch)
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(14.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        // Host Rules & Dice Config
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(16.dp))
                .background(YukColors.SurfaceCard)
                .border(1.dp, YukColors.BorderStrong, RoundedCornerShape(16.dp))
                .padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Icon(Icons.Rounded.Settings, contentDescription = null, tint = YukColors.Amber, modifier = Modifier.size(18.dp))
                Text("Pengaturan Bos Kaki Lima", color = YukColors.TextPrimary, fontSize = 15.sp, fontWeight = FontWeight.ExtraBold)
            }

            Text("Varian Dadu Nusantara", color = YukColors.TextSecondary, fontSize = 12.sp, fontWeight = FontWeight.Bold)
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                listOf(
                    "pasa_1346" to "Pasa 1-3-4-6",
                    "batang_1234" to "Batang 1-4",
                    "batang_d6" to "Dadu D6",
                ).forEach { (id, label) ->
                    val active = settings.diceVariant == id
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .clip(RoundedCornerShape(10.dp))
                            .background(if (active) YukColors.Amber else YukColors.BgDeep)
                            .border(1.dp, if (active) YukColors.Amber else YukColors.BorderStrong, RoundedCornerShape(10.dp))
                            .clickable(enabled = isHost && !uiState.actionPending) {
                                updateSettings(JSONObject().put("diceVariant", id))
                            }
                            .padding(vertical = 9.dp),
                        contentAlignment = Alignment.Center,
                    ) {
                        Text(
                            text = label,
                            color = if (active) YukColors.BgDeep else YukColors.TextSecondary,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold,
                        )
                    }
                }
            }

            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf(1 to "1 Dadu", 2 to "2 Dadu").forEach { (count, label) ->
                    val active = settings.diceCount == count
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .clip(RoundedCornerShape(10.dp))
                            .background(if (active) YukColors.Cyan else YukColors.BgDeep)
                            .border(1.dp, if (active) YukColors.Cyan else YukColors.BorderStrong, RoundedCornerShape(10.dp))
                            .clickable(enabled = isHost && !uiState.actionPending) {
                                updateSettings(JSONObject().put("diceCount", count))
                            }
                            .padding(vertical = 9.dp),
                        contentAlignment = Alignment.Center,
                    ) {
                        Text(
                            text = label,
                            color = if (active) YukColors.BgDeep else YukColors.TextSecondary,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Bold,
                        )
                    }
                }
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text("Aktifkan Dadu Spesial", color = YukColors.TextPrimary, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                    Text("Tambahkan sisi efek (+3, -3, Kali 2, Next Plot, Lempar Ulang)", color = YukColors.TextMuted, fontSize = 11.sp)
                }
                Switch(
                    checked = settings.enableSpecialDice,
                    onCheckedChange = { updateSettings(JSONObject().put("enableSpecialDice", it)) },
                    enabled = isHost && !uiState.actionPending,
                    colors = SwitchDefaults.colors(checkedThumbColor = YukColors.BgDeep, checkedTrackColor = YukColors.Amber),
                )
            }

            Text("Syarat Kemenangan", color = YukColors.TextSecondary, fontSize = 12.sp, fontWeight = FontWeight.Bold)
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                listOf(
                    "last_standing" to "Terakhir Bertahan",
                    "year_cap" to "Batas ${settings.yearCapLimit} Thn",
                    "target_wealth" to "Target ${YukMainPhase2bMeta.formatRupiahShort(settings.targetWealthAmount)}",
                ).forEach { (cond, label) ->
                    val active = settings.winCondition == cond
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .clip(RoundedCornerShape(10.dp))
                            .background(if (active) YukColors.Violet else YukColors.BgDeep)
                            .border(1.dp, if (active) YukColors.Violet else YukColors.BorderStrong, RoundedCornerShape(10.dp))
                            .clickable(enabled = isHost && !uiState.actionPending) {
                                updateSettings(JSONObject().put("winCondition", cond))
                            }
                            .padding(vertical = 9.dp, horizontal = 4.dp),
                        contentAlignment = Alignment.Center,
                    ) {
                        Text(
                            text = label,
                            color = if (active) Color.White else YukColors.TextSecondary,
                            fontSize = 10.sp,
                            fontWeight = FontWeight.Bold,
                            maxLines = 1,
                        )
                    }
                }
            }
        }

        // Pawn Picker
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(16.dp))
                .background(YukColors.SurfaceCard)
                .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(16.dp))
                .padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            Text("Pilih Pion Kuliner Kursi Aktif", color = YukColors.TextPrimary, fontSize = 14.sp, fontWeight = FontWeight.Bold)
            val pawnOptions = listOf("acak") + YukMainPhase2bMeta.BOS_PAWN_ORDER
            pawnOptions.forEach { pid ->
                val selected = myPawn == pid
                val meta = YukMainPhase2bMeta.BOS_PAWNS[pid]
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(10.dp))
                        .background(if (selected) Color(0xFF1E293B) else YukColors.BgDeep)
                        .border(1.dp, if (selected) YukColors.Cyan else YukColors.BorderSubtle, RoundedCornerShape(10.dp))
                        .clickable(enabled = !uiState.actionPending) {
                            controller.dispatchAction(
                                "selectBosKakiLimaPawn",
                                JSONObject().put("actAsUid", activeSeatUid).put("pawnId", pid),
                            )
                        }
                        .padding(horizontal = 12.dp, vertical = 8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    Box(
                        modifier = Modifier
                            .size(14.dp)
                            .clip(CircleShape)
                            .background(parseHexColor(meta?.accentHex ?: "#F59E0B")),
                    )
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = meta?.name ?: "Acak Otomatis",
                            color = YukColors.TextPrimary,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Bold,
                        )
                        Text(
                            text = meta?.tagline ?: "Sistem memilihkan pion unik otomatis saat mulai.",
                            color = YukColors.TextMuted,
                            fontSize = 11.sp,
                        )
                    }
                    if (selected) {
                        Icon(Icons.Rounded.Check, contentDescription = null, tint = YukColors.Cyan, modifier = Modifier.size(18.dp))
                    }
                }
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
                onClick = { controller.dispatchAction("startBosKakiLimaRound") },
                enabled = canStart && !uiState.actionPending,
                modifier = Modifier
                    .fillMaxWidth()
                    .height(52.dp),
                shape = RoundedCornerShape(14.dp),
                colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.BgDeep),
            ) {
                Icon(Icons.Rounded.PlayArrow, contentDescription = null, modifier = Modifier.size(20.dp))
                Spacer(modifier = Modifier.size(6.dp))
                Text(
                    text = if (canStart) "Mulai Bos Kaki Lima" else "Minimal 2 Pemain di Ruang",
                    fontSize = 15.sp,
                    fontWeight = FontWeight.ExtraBold,
                )
            }
        } else {
            StatusBanner(text = "Menunggu Host memulai permainan Bos Kaki Lima...", isError = false)
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun BosTileInspectorSheet(
    tile: BosTileDefItem,
    state: BosKakiLimaStateItem,
    activeSeatUid: String,
    canManage: Boolean,
    onManage: (String) -> Unit,
    onDismiss: () -> Unit,
) {
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    val own = state.ownersByTile[tile.index.toString()]
    val ownerName = own?.let { state.playersByUid[it.ownerUid]?.displayName ?: it.ownerUid }
    val currentRent = YukMainPhase2bMeta.computeTileRent(tile, state.ownersByTile)
    val isMine = own?.ownerUid == activeSeatUid
    val myCash = state.playersByUid[activeSeatUid]?.cash ?: 0

    ModalBottomSheet(
        onDismissRequest = onDismiss,
        sheetState = sheetState,
        containerColor = YukColors.SurfaceCard,
        contentColor = YukColors.TextPrimary,
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 18.dp)
                .padding(bottom = 26.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Text("#${tile.number} ${tile.name}", fontSize = 18.sp, fontWeight = FontWeight.ExtraBold)
            Text(
                text = "${tile.city}${tile.districtLabel?.let { " | Distrik $it" }.orEmpty()}",
                color = YukColors.TextMuted,
                fontSize = 12.sp,
            )

            if (tile.kind == "stall" || tile.kind == "transport") {
                Text(
                    text = "Harga Beli: ${YukMainPhase2bMeta.formatRupiahFull(tile.price ?: 0)}",
                    color = YukColors.AmberSoft,
                    fontSize = 13.sp,
                    fontWeight = FontWeight.Bold,
                )
                Text(
                    text = if (own != null) {
                        val lvName = if (tile.kind == "stall") YukMainPhase2bMeta.BOS_UPGRADE_LABELS[own.level.coerceIn(0, 4)] else "Hub Transportasi"
                        "Pemilik: $ownerName ($lvName${if (own.mortgaged) ", HIPOTEK" else ""}) | Sewa: ${YukMainPhase2bMeta.formatRupiahFull(currentRent)}"
                    } else {
                        "Belum dimiliki siapa pun."
                    },
                    color = YukColors.TextSecondary,
                    fontSize = 12.sp,
                )
                if (tile.rentsByLevel.isNotEmpty()) {
                    tile.rentsByLevel.forEachIndexed { lv, r ->
                        Text(
                            text = "Lv $lv (${YukMainPhase2bMeta.BOS_UPGRADE_LABELS.getOrElse(lv) { "Level $lv" }}): ${YukMainPhase2bMeta.formatRupiahShort(r)}",
                            color = if (own?.level == lv && !own.mortgaged) YukColors.EmeraldLight else YukColors.TextMuted,
                            fontSize = 11.sp,
                        )
                    }
                }

                if (isMine && canManage && own != null) {
                    val upgCost = tile.upgradeCost ?: 0
                    val unmortCost = (((tile.price ?: 0) * 0.55)).toInt()
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        if (tile.kind == "stall" && !own.mortgaged && own.level < 4) {
                            Button(
                                onClick = { onManage("upgrade") },
                                enabled = myCash >= upgCost,
                                modifier = Modifier
                                    .weight(1f)
                                    .height(42.dp),
                                colors = ButtonDefaults.buttonColors(containerColor = YukColors.Emerald, contentColor = YukColors.BgDeep),
                            ) {
                                Text("Upgrade (${YukMainPhase2bMeta.formatRupiahShort(upgCost)})", fontSize = 11.sp, fontWeight = FontWeight.Bold)
                            }
                        }
                        if (own.level > 0) {
                            OutlinedButton(
                                onClick = { onManage("downgrade") },
                                modifier = Modifier
                                    .weight(1f)
                                    .height(42.dp),
                            ) {
                                Text("Jual Level", fontSize = 11.sp, color = YukColors.AmberSoft)
                            }
                        }
                    }
                    if (!own.mortgaged && own.level == 0) {
                        OutlinedButton(
                            onClick = { onManage("mortgage") },
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(42.dp),
                        ) {
                            Text("Hipotek (+${YukMainPhase2bMeta.formatRupiahShort((tile.price ?: 0) / 2)})", color = YukColors.RoseLight, fontWeight = FontWeight.Bold)
                        }
                    } else if (own.mortgaged) {
                        Button(
                            onClick = { onManage("unmortgage") },
                            enabled = myCash >= unmortCost,
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(42.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = YukColors.Cyan, contentColor = YukColors.BgDeep),
                        ) {
                            Text("Tebus Hipotek (${YukMainPhase2bMeta.formatRupiahShort(unmortCost)})", fontWeight = FontWeight.Bold)
                        }
                    }
                }
            } else {
                Text(
                    text = "Petak khusus papan: ${tile.name}",
                    color = YukColors.Cyan,
                    fontSize = 13.sp,
                )
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun BosPropertyManagerSheet(
    myPlayer: BosPlayerStateItem,
    state: BosKakiLimaStateItem,
    tiles: List<BosTileDefItem>,
    canManage: Boolean,
    onManage: (String, Int) -> Unit,
    onDismiss: () -> Unit,
) {
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    val myEntries = state.ownersByTile.entries
        .filter { it.value.ownerUid == myPlayer.uid }
        .sortedBy { it.key.toIntOrNull() ?: 99 }

    ModalBottomSheet(
        onDismissRequest = onDismiss,
        sheetState = sheetState,
        containerColor = YukColors.SurfaceCard,
        contentColor = YukColors.TextPrimary,
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 18.dp)
                .padding(bottom = 26.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text("Portofolio Lapak (${myEntries.size})", fontSize = 17.sp, fontWeight = FontWeight.ExtraBold)
                IconButton(onClick = onDismiss) {
                    Icon(Icons.Rounded.Close, contentDescription = "Tutup", tint = YukColors.TextMuted)
                }
            }

            if (myEntries.isEmpty()) {
                Text("Kamu belum memiliki lapak atau hub transportasi.", color = YukColors.TextMuted, fontSize = 13.sp)
            } else {
                myEntries.forEach { (idxStr, own) ->
                    val idx = idxStr.toIntOrNull() ?: return@forEach
                    val tile = tiles.getOrNull(idx) ?: return@forEach
                    val unmortCost = (((tile.price ?: 0) * 0.55)).toInt()
                    val fullDist = tile.district != null && YukMainPhase2bMeta.ownsFullDistrict(state.ownersByTile, myPlayer.uid, tile.district)
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(12.dp))
                            .background(YukColors.BgDeep)
                            .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(12.dp))
                            .padding(12.dp),
                        verticalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        Text(
                            text = "#${tile.number} ${tile.name}" + if (own.mortgaged) " (HIPOTEK)" else "",
                            color = YukColors.TextPrimary,
                            fontSize = 13.sp,
                            fontWeight = FontWeight.Bold,
                        )
                        Text(
                            text = if (tile.kind == "stall") {
                                "Level ${own.level}/4 (${YukMainPhase2bMeta.BOS_UPGRADE_LABELS.getOrElse(own.level) { "" }})${if (fullDist) " | Monopoli Distrik!" else ""}"
                            } else {
                                "Hub Transportasi"
                            },
                            color = YukColors.TextMuted,
                            fontSize = 11.sp,
                        )
                        if (canManage) {
                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                if (tile.kind == "stall" && !own.mortgaged && own.level < 4) {
                                    Button(
                                        onClick = { onManage("upgrade", idx) },
                                        enabled = myPlayer.cash >= (tile.upgradeCost ?: 0),
                                        modifier = Modifier.height(34.dp),
                                        contentPadding = PaddingValues(horizontal = 8.dp),
                                        colors = ButtonDefaults.buttonColors(containerColor = YukColors.Emerald, contentColor = YukColors.BgDeep),
                                    ) {
                                        Icon(Icons.Rounded.Add, contentDescription = null, modifier = Modifier.size(14.dp))
                                        Text("Up (${YukMainPhase2bMeta.formatRupiahShort(tile.upgradeCost ?: 0)})", fontSize = 10.sp, fontWeight = FontWeight.Bold)
                                    }
                                }
                                if (own.level > 0) {
                                    OutlinedButton(
                                        onClick = { onManage("downgrade", idx) },
                                        modifier = Modifier.height(34.dp),
                                        contentPadding = PaddingValues(horizontal = 8.dp),
                                    ) {
                                        Icon(Icons.Rounded.Remove, contentDescription = null, modifier = Modifier.size(14.dp))
                                        Text("Turun", fontSize = 10.sp, color = YukColors.AmberSoft)
                                    }
                                }
                                if (!own.mortgaged && own.level == 0) {
                                    OutlinedButton(
                                        onClick = { onManage("mortgage", idx) },
                                        modifier = Modifier.height(34.dp),
                                        contentPadding = PaddingValues(horizontal = 8.dp),
                                    ) {
                                        Icon(Icons.Rounded.Lock, contentDescription = null, modifier = Modifier.size(14.dp))
                                        Text("Hipotek", fontSize = 10.sp, color = YukColors.RoseLight)
                                    }
                                } else if (own.mortgaged) {
                                    Button(
                                        onClick = { onManage("unmortgage", idx) },
                                        enabled = myPlayer.cash >= unmortCost,
                                        modifier = Modifier.height(34.dp),
                                        contentPadding = PaddingValues(horizontal = 8.dp),
                                        colors = ButtonDefaults.buttonColors(containerColor = YukColors.Cyan, contentColor = YukColors.BgDeep),
                                    ) {
                                        Text("Tebus (${YukMainPhase2bMeta.formatRupiahShort(unmortCost)})", fontSize = 10.sp, fontWeight = FontWeight.Bold)
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun BosTradeBuilderSheet(
    myPlayer: BosPlayerStateItem,
    state: BosKakiLimaStateItem,
    tiles: List<BosTileDefItem>,
    isBusy: Boolean,
    onPropose: (targetUid: String, offeredCash: Int, offeredTiles: List<Int>, requestedCash: Int, requestedTiles: List<Int>) -> Unit,
    onDismiss: () -> Unit,
) {
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    val targets = state.turnOrder
        .filter { it != myPlayer.uid }
        .mapNotNull { state.playersByUid[it] }
        .filter { !it.isBankrupt }
    var targetUid by remember { mutableStateOf(targets.firstOrNull()?.uid.orEmpty()) }
    var offeredCashStr by remember { mutableStateOf("0") }
    var reqCashStr by remember { mutableStateOf("0") }
    val offeredTiles = remember { mutableStateListOf<Int>() }
    val reqTiles = remember { mutableStateListOf<Int>() }

    val myTileIndices = state.ownersByTile.entries
        .filter { it.value.ownerUid == myPlayer.uid && it.value.level == 0 }
        .mapNotNull { it.key.toIntOrNull() }
    val targetTileIndices = state.ownersByTile.entries
        .filter { it.value.ownerUid == targetUid && it.value.level == 0 }
        .mapNotNull { it.key.toIntOrNull() }

    ModalBottomSheet(
        onDismissRequest = onDismiss,
        sheetState = sheetState,
        containerColor = YukColors.SurfaceCard,
        contentColor = YukColors.TextPrimary,
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 18.dp)
                .padding(bottom = 26.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Text("Buat Tawaran Dagang P2P", fontSize = 17.sp, fontWeight = FontWeight.ExtraBold)
            if (targets.isEmpty()) {
                Text("Tidak ada pemain aktif lain untuk berdagang.", color = YukColors.TextMuted, fontSize = 13.sp)
            } else {
                Text("Pilih Partner Dagang:", color = YukColors.TextSecondary, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    targets.forEach { t ->
                        val active = targetUid == t.uid
                        Box(
                            modifier = Modifier
                                .clip(RoundedCornerShape(8.dp))
                                .background(if (active) YukColors.Cyan else YukColors.BgDeep)
                                .border(1.dp, if (active) YukColors.Cyan else YukColors.BorderStrong, RoundedCornerShape(8.dp))
                                .clickable {
                                    targetUid = t.uid
                                    reqTiles.clear()
                                }
                                .padding(horizontal = 10.dp, vertical = 7.dp),
                        ) {
                            Text(
                                text = t.displayName,
                                color = if (active) YukColors.BgDeep else YukColors.TextSecondary,
                                fontSize = 12.sp,
                                fontWeight = FontWeight.Bold,
                            )
                        }
                    }
                }

                OutlinedTextField(
                    value = offeredCashStr,
                    onValueChange = { offeredCashStr = it.filter { c -> c.isDigit() }.take(9) },
                    label = { Text("Kas yang Kamu Tawarkan (Rp)") },
                    singleLine = true,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    colors = yukMainTextFieldColors(),
                    modifier = Modifier.fillMaxWidth(),
                )
                if (myTileIndices.isNotEmpty()) {
                    Text("Lapak Milikmu yang Ditawarkan (Lv 0):", color = YukColors.TextMuted, fontSize = 11.sp)
                    myTileIndices.forEach { idx ->
                        val picked = idx in offeredTiles
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(8.dp))
                                .background(if (picked) Color(0xFF064E3B) else YukColors.BgDeep)
                                .clickable { if (picked) offeredTiles.remove(idx) else offeredTiles.add(idx) }
                                .padding(horizontal = 10.dp, vertical = 7.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                        ) {
                            Text(tiles.getOrNull(idx)?.name ?: "#${idx + 1}", fontSize = 12.sp, color = YukColors.TextPrimary)
                            Text(if (picked) "Dipilih ✓" else "Pilih", fontSize = 11.sp, color = YukColors.EmeraldLight)
                        }
                    }
                }

                OutlinedTextField(
                    value = reqCashStr,
                    onValueChange = { reqCashStr = it.filter { c -> c.isDigit() }.take(9) },
                    label = { Text("Kas yang Kamu Minta (Rp)") },
                    singleLine = true,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    colors = yukMainTextFieldColors(),
                    modifier = Modifier.fillMaxWidth(),
                )
                if (targetTileIndices.isNotEmpty()) {
                    Text("Lapak Target yang Diminta (Lv 0):", color = YukColors.TextMuted, fontSize = 11.sp)
                    targetTileIndices.forEach { idx ->
                        val picked = idx in reqTiles
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(8.dp))
                                .background(if (picked) Color(0xFF422006) else YukColors.BgDeep)
                                .clickable { if (picked) reqTiles.remove(idx) else reqTiles.add(idx) }
                                .padding(horizontal = 10.dp, vertical = 7.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                        ) {
                            Text(tiles.getOrNull(idx)?.name ?: "#${idx + 1}", fontSize = 12.sp, color = YukColors.TextPrimary)
                            Text(if (picked) "Diminta ✓" else "Minta", fontSize = 11.sp, color = YukColors.AmberSoft)
                        }
                    }
                }

                val oCash = offeredCashStr.toIntOrNull() ?: 0
                val rCash = reqCashStr.toIntOrNull() ?: 0
                val valid = targetUid.isNotBlank() &&
                    oCash in 0..myPlayer.cash &&
                    (oCash > 0 || offeredTiles.isNotEmpty() || rCash > 0 || reqTiles.isNotEmpty())

                Button(
                    onClick = { onPropose(targetUid, oCash, offeredTiles.toList(), rCash, reqTiles.toList()) },
                    enabled = valid && !isBusy,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(48.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.BgDeep),
                ) {
                    Text("Kirim Tawaran Dagang", fontWeight = FontWeight.ExtraBold)
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun BosEventLogSheet(
    events: List<String>,
    onDismiss: () -> Unit,
) {
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    ModalBottomSheet(
        onDismissRequest = onDismiss,
        sheetState = sheetState,
        containerColor = YukColors.SurfaceCard,
        contentColor = YukColors.TextPrimary,
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 18.dp)
                .padding(bottom = 26.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            Text("Catatan Ekonomi Bos", fontSize = 17.sp, fontWeight = FontWeight.ExtraBold)
            if (events.isEmpty()) {
                Text("Belum ada kejadian.", color = YukColors.TextMuted, fontSize = 13.sp)
            } else {
                events.reversed().forEach { line ->
                    Text(
                        text = line,
                        color = YukColors.TextSecondary,
                        fontSize = 12.sp,
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(8.dp))
                            .background(YukColors.BgDeep)
                            .padding(horizontal = 10.dp, vertical = 7.dp),
                    )
                }
            }
        }
    }
}
