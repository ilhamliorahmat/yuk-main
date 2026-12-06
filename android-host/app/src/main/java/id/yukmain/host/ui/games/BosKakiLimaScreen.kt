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
import androidx.compose.foundation.interaction.MutableInteractionSource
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
import androidx.compose.material.icons.rounded.SportsEsports
import androidx.compose.material.icons.rounded.Storefront
import androidx.compose.material.icons.rounded.SwapHoriz
import androidx.compose.material.icons.rounded.Visibility
import androidx.compose.material.icons.rounded.VisibilityOff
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
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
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
import id.yukmain.host.ui.LocalYukColors
import id.yukmain.host.ui.StatusBanner
import id.yukmain.host.ui.YukColors
import id.yukmain.host.ui.YukPillTag
import id.yukmain.host.ui.parseHexColor
import id.yukmain.host.ui.yukMainTextFieldColors
import kotlinx.coroutines.delay
import org.json.JSONObject
import kotlin.math.PI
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

private fun bosTileCenterNorm(tileIndex: Int): Offset {
    val (col, row) = bosTileGridColRow(tileIndex)
    val (x0, x1) = bosTrackBounds(col)
    val (y0, y1) = bosTrackBounds(row)
    return Offset((x0 + x1) * 0.5f, (y0 + y1) * 0.5f)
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

private fun bosTileSurfaceColor(kind: String, isDark: Boolean): Color = if (isDark) {
    when (kind) {
        "cfd" -> Color(0xFF14352B)
        "lapas" -> Color(0xFF282E42)
        "parkir_gratis" -> Color(0xFF382C1E)
        "satpol_pp" -> Color(0xFF3E1E2C)
        "kena_palak", "pajak_penghasilan" -> Color(0xFF37222D)
        "nasib" -> Color(0xFF2B2145)
        "rejeki" -> Color(0xFF172F46)
        "transport" -> Color(0xFF1E2942)
        else -> Color(0xFF222A45)
    }
} else {
    when (kind) {
        "cfd" -> Color(0xFFD1FAE5)
        "lapas" -> Color(0xFFE2E8F0)
        "parkir_gratis" -> Color(0xFFFEF3C7)
        "satpol_pp" -> Color(0xFFFFE4E6)
        "kena_palak", "pajak_penghasilan" -> Color(0xFFFEE2E2)
        "nasib" -> Color(0xFFEDE9FE)
        "rejeki" -> Color(0xFFE0F2FE)
        "transport" -> Color(0xFFF1F5F9)
        else -> Color(0xFFFFFFFF)
    }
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

    // Detect if another owned Oper HP seat needs immediate attention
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
    var isBoardAnimating by remember { mutableStateOf(false) }
    var isOverlayMinimized by remember { mutableStateOf(false) }
    var dismissedCardKey by remember { mutableStateOf<String?>(null) }
    var customBidText by remember(state.activeAuction?.tileIndex, state.activeAuction?.highestBid, state.activeSaktiAuction?.highestBid) {
        mutableStateOf("")
    }

    val modalKey = "${room.status}|${state.phase}|${state.currentTurnUid}|${state.pendingTrade?.tradeId}|${state.activeAuction?.tileIndex}|${state.activeSaktiAuction?.sellerUid}|${state.pendingDebt?.debtorUid}"
    LaunchedEffect(modalKey) {
        isOverlayMinimized = false
    }

    val currentCardKey = state.lastDrawnCard?.let { "${it.id}:${state.lastRoll?.rollId.orEmpty()}:${state.currentTurnUid}" }
    val showDrawnCardToast = state.lastDrawnCard != null && currentCardKey != dismissedCardKey

    val hasModalPhase = (state.phase == "GAME_OVER" || room.status == "round_end") ||
        state.pendingTrade != null ||
        (room.status == "playing" && state.phase in setOf(
            "LANDED_DECISION",
            "PROPERTY_AUCTION",
            "DETENTION_CHOICE",
            "SAKTI_CHOICE",
            "SAKTI_AUCTION",
            "BANKRUPTCY_RECOVERY",
        ))

    val phaseReadable = when {
        state.phase == "GAME_OVER" || room.status == "round_end" -> "Selesai"
        state.phase == "ROLL" -> "Lempar Dadu"
        state.phase == "LANDED_DECISION" -> "Beli / Lelang"
        state.phase == "PROPERTY_AUCTION" -> "Lelang Lapak"
        state.phase == "DETENTION_CHOICE" -> "Penahanan"
        state.phase == "SAKTI_CHOICE" -> "Pilih Kartu Sakti"
        state.phase == "SAKTI_AUCTION" -> "Lelang Sakti"
        state.phase == "BANKRUPTCY_RECOVERY" -> "Tutup Hutang"
        else -> state.phase
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 12.dp, vertical = 10.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        // Slim 1-Row Status Strip + Oper HP Alert
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(14.dp))
                .background(YukColors.SurfaceCard)
                .border(1.dp, YukColors.BorderStrong, RoundedCornerShape(14.dp))
                .padding(horizontal = 12.dp, vertical = 9.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = "Thn ${state.currentYear} · Patungan ${YukMainPhase2bMeta.formatRupiahShort(state.potDanaPatungan)}",
                        color = YukColors.TextPrimary,
                        fontSize = 13.sp,
                        fontWeight = FontWeight.ExtraBold,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                    Text(
                        text = "$phaseReadable · ${state.currentTurnName}",
                        color = YukColors.TextMuted,
                        fontSize = 11.sp,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
                YukPillTag(
                    text = when {
                        state.phase == "GAME_OVER" || room.status == "round_end" -> "SELESAI"
                        isMyTurn -> "GILIRANMU"
                        else -> state.currentTurnName
                    },
                    bgColor = when {
                        state.phase == "GAME_OVER" || room.status == "round_end" -> YukColors.Emerald.copy(alpha = 0.14f)
                        isMyTurn -> YukColors.Amber
                        else -> YukColors.SurfaceElevated
                    },
                    textColor = when {
                        state.phase == "GAME_OVER" || room.status == "round_end" -> YukColors.Emerald
                        isMyTurn -> YukColors.OnAmber
                        else -> YukColors.TextPrimary
                    },
                )
            }

            if (attentionSeatUid != null) {
                val seatName = snapshot.players.firstOrNull { it.uid == attentionSeatUid }?.displayName ?: attentionSeatUid
                StatusBanner(
                    text = "Aksi menunggu kursi Oper HP: $seatName. Ketuk nama kursi di atas.",
                    isError = false,
                )
            }
        }

        // Board Viewport Card with Dual-Plane In-Board Courtyard HUD
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(16.dp))
                .background(YukColors.SurfaceCard)
                .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(16.dp))
                .padding(8.dp),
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
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                    modifier = Modifier.weight(1f),
                )
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    if (hasModalPhase && isOverlayMinimized && !zoomFollow && !isBoardAnimating) {
                        OutlinedButton(
                            onClick = { isOverlayMinimized = false },
                            modifier = Modifier.height(30.dp),
                            shape = RoundedCornerShape(8.dp),
                            contentPadding = PaddingValues(horizontal = 8.dp),
                        ) {
                            Icon(Icons.Rounded.Visibility, contentDescription = null, tint = YukColors.Amber, modifier = Modifier.size(13.dp))
                            Spacer(modifier = Modifier.size(3.dp))
                            Text("Buka Aksi", color = YukColors.AmberSoft, fontSize = 10.sp, fontWeight = FontWeight.Bold)
                        }
                    }
                    OutlinedButton(
                        onClick = { showLogSheet = true },
                        modifier = Modifier.height(30.dp),
                        shape = RoundedCornerShape(8.dp),
                        contentPadding = PaddingValues(horizontal = 8.dp),
                    ) {
                        Text("Log", color = YukColors.TextSecondary, fontSize = 11.sp)
                    }
                    OutlinedButton(
                        onClick = { zoomFollow = !zoomFollow },
                        modifier = Modifier.height(30.dp),
                        shape = RoundedCornerShape(8.dp),
                        contentPadding = PaddingValues(horizontal = 8.dp),
                    ) {
                        Icon(
                            imageVector = if (zoomFollow) Icons.Rounded.ZoomOut else Icons.Rounded.ZoomIn,
                            contentDescription = null,
                            tint = YukColors.Cyan,
                            modifier = Modifier.size(14.dp),
                        )
                        Spacer(modifier = Modifier.size(3.dp))
                        Text(if (zoomFollow) "1x" else "2x", color = YukColors.Cyan, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                    }
                }
            }

            // Board Canvas + Inner Monas Courtyard Overlay (~76% safe zone inside perimeter tiles)
            BoxWithConstraints(
                modifier = Modifier
                    .fillMaxWidth()
                    .aspectRatio(1f),
            ) {
                val courtyardPad = maxWidth * 0.122f

                BosKakiLimaBoardCanvas(
                    state = state,
                    tiles = tiles,
                    zoomFollow = zoomFollow,
                    onTileTapped = { idx -> inspectedTileIndex = idx },
                    onAnimationActiveChanged = { active -> isBoardAnimating = active },
                    modifier = Modifier.fillMaxSize(),
                )

                // Plane A / Plane B Courtyard HUD (auto-hides during 2x zoom so board stays crystal clear)
                if (!zoomFollow) {
                    Box(
                        modifier = Modifier
                            .fillMaxSize()
                            .padding(courtyardPad),
                        contentAlignment = Alignment.Center,
                    ) {
                        if (isBoardAnimating) {
                            // While 3D dice land & pawn hops, showcase compact 3D dice tray unobstructed
                            BosDice3DArena(
                                diceVariant = state.settings.diceVariant,
                                diceCount = state.settings.diceCount,
                                enableSpecialDice = state.settings.enableSpecialDice,
                                lastRoll = state.lastRoll,
                                tahananRumahYears = myPlayer?.tahananRumahYears ?: 0,
                                compact = true,
                            )
                        } else if (hasModalPhase && !isOverlayMinimized) {
                            // Plane B: Interactive Modal Card bounded inside Monas courtyard with Intip Papan toggle
                            val absorbSource = remember { MutableInteractionSource() }
                            val accentBorder = when {
                                state.phase == "GAME_OVER" || room.status == "round_end" -> YukColors.Emerald
                                state.pendingTrade != null -> YukColors.Cyan
                                state.phase == "DETENTION_CHOICE" || state.phase == "BANKRUPTCY_RECOVERY" -> YukColors.Rose
                                state.phase == "SAKTI_CHOICE" || state.phase == "SAKTI_AUCTION" -> YukColors.Violet
                                else -> YukColors.Amber
                            }
                            Column(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clip(RoundedCornerShape(14.dp))
                                    .background(YukColors.SurfaceCard.copy(alpha = 0.96f))
                                    .border(1.5.dp, accentBorder, RoundedCornerShape(14.dp))
                                    .clickable(interactionSource = absorbSource, indication = null) {}
                                    .padding(10.dp),
                                verticalArrangement = Arrangement.spacedBy(8.dp),
                            ) {
                                // Top bar with phase title + Intip Papan minimize toggle
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically,
                                ) {
                                    Text(
                                        text = when {
                                            state.phase == "GAME_OVER" || room.status == "round_end" -> "Permainan Selesai"
                                            state.pendingTrade != null -> "Tawaran Dagang P2P"
                                            else -> phaseReadable
                                        },
                                        color = accentBorder,
                                        fontSize = 12.sp,
                                        fontWeight = FontWeight.ExtraBold,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis,
                                        modifier = Modifier.weight(1f),
                                    )
                                    Row(
                                        modifier = Modifier
                                            .clip(RoundedCornerShape(7.dp))
                                            .background(YukColors.BgDeep)
                                            .border(1.dp, YukColors.BorderStrong, RoundedCornerShape(7.dp))
                                            .clickable { isOverlayMinimized = true }
                                            .padding(horizontal = 7.dp, vertical = 4.dp),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(4.dp),
                                    ) {
                                        Icon(Icons.Rounded.VisibilityOff, contentDescription = null, tint = YukColors.TextSecondary, modifier = Modifier.size(12.dp))
                                        Text("Intip Papan", color = YukColors.TextSecondary, fontSize = 10.sp, fontWeight = FontWeight.Bold)
                                    }
                                }

                                // Inner scrollable phase body so custom bid / buttons never clip inside courtyard
                                Column(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .verticalScroll(rememberScrollState()),
                                    verticalArrangement = Arrangement.spacedBy(7.dp),
                                ) {
                                    if (state.phase == "GAME_OVER" || room.status == "round_end") {
                                        Row(
                                            verticalAlignment = Alignment.CenterVertically,
                                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                                        ) {
                                            Icon(Icons.Rounded.EmojiEvents, contentDescription = null, tint = YukColors.Amber, modifier = Modifier.size(20.dp))
                                            Text(
                                                text = "Juara: ${state.winnerNames.joinToString(" & ").ifEmpty { "Selesai" }}",
                                                color = YukColors.Emerald,
                                                fontSize = 14.sp,
                                                fontWeight = FontWeight.ExtraBold,
                                            )
                                        }
                                        state.winReason?.let {
                                            Text(text = it, color = YukColors.TextPrimary, fontSize = 11.sp, lineHeight = 15.sp)
                                        }
                                        if (isHost) {
                                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                                Button(
                                                    onClick = { controller.dispatchAction("startBosKakiLimaRound") },
                                                    enabled = !uiState.actionPending,
                                                    modifier = Modifier
                                                        .weight(1f)
                                                        .height(44.dp),
                                                    shape = RoundedCornerShape(10.dp),
                                                    contentPadding = PaddingValues(horizontal = 8.dp),
                                                    colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
                                                ) {
                                                    Icon(Icons.Rounded.Refresh, contentDescription = null, modifier = Modifier.size(14.dp))
                                                    Spacer(modifier = Modifier.size(4.dp))
                                                    Text("Main Lagi", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                                                }
                                                OutlinedButton(
                                                    onClick = { controller.dispatchAction("returnBosKakiLimaToLobby") },
                                                    enabled = !uiState.actionPending,
                                                    modifier = Modifier
                                                        .weight(1f)
                                                        .height(44.dp),
                                                    shape = RoundedCornerShape(10.dp),
                                                    contentPadding = PaddingValues(horizontal = 8.dp),
                                                ) {
                                                    Text("Ke Lobi", color = YukColors.TextPrimary, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                                                }
                                            }
                                        }
                                    } else if (state.pendingTrade != null) {
                                        val trade = state.pendingTrade
                                        val isProposer = trade.proposerUid == activeSeatUid
                                        val isTarget = trade.targetUid == activeSeatUid
                                        Text(
                                            text = "${trade.proposerName} <-> ${trade.targetName}",
                                            color = YukColors.TextPrimary,
                                            fontSize = 13.sp,
                                            fontWeight = FontWeight.ExtraBold,
                                        )
                                        val offeredNames = trade.offeredTileIndices.mapNotNull { idx -> tiles.getOrNull(idx)?.name ?: "#${idx + 1}" }
                                        val reqNames = trade.requestedTileIndices.mapNotNull { idx -> tiles.getOrNull(idx)?.name ?: "#${idx + 1}" }
                                        Text(
                                            text = "Tawar: ${YukMainPhase2bMeta.formatRupiahShort(trade.offeredCash)} + ${offeredNames.joinToString(", ").ifEmpty { "(tanpa lapak)" }}",
                                            color = YukColors.Emerald,
                                            fontSize = 11.sp,
                                        )
                                        Text(
                                            text = "Minta: ${YukMainPhase2bMeta.formatRupiahShort(trade.requestedCash)} + ${reqNames.joinToString(", ").ifEmpty { "(tanpa lapak)" }}",
                                            color = YukColors.AmberSoft,
                                            fontSize = 11.sp,
                                        )
                                        if (isTarget) {
                                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                                Button(
                                                    onClick = { controller.dispatchBosRespondTrade(activeSeatUid, "accept") },
                                                    enabled = !uiState.actionPending,
                                                    modifier = Modifier
                                                        .weight(1f)
                                                        .height(44.dp),
                                                    shape = RoundedCornerShape(10.dp),
                                                    colors = ButtonDefaults.buttonColors(containerColor = YukColors.Emerald, contentColor = YukColors.OnEmerald),
                                                ) {
                                                    Text("Terima", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                                                }
                                                OutlinedButton(
                                                    onClick = { controller.dispatchBosRespondTrade(activeSeatUid, "reject") },
                                                    enabled = !uiState.actionPending,
                                                    modifier = Modifier
                                                        .weight(1f)
                                                        .height(44.dp),
                                                    shape = RoundedCornerShape(10.dp),
                                                ) {
                                                    Text("Tolak", color = YukColors.Rose, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                                                }
                                            }
                                        } else if (isProposer) {
                                            OutlinedButton(
                                                onClick = { controller.dispatchBosRespondTrade(activeSeatUid, "cancel") },
                                                enabled = !uiState.actionPending,
                                                modifier = Modifier
                                                    .fillMaxWidth()
                                                    .height(44.dp),
                                                shape = RoundedCornerShape(10.dp),
                                            ) {
                                                Text("Batalkan Tawaran", color = YukColors.TextSecondary, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                                            }
                                        } else {
                                            Text("Menunggu keputusan ${trade.targetName}...", color = YukColors.TextMuted, fontSize = 11.sp)
                                        }
                                    } else {
                                        when (state.phase) {
                                            "LANDED_DECISION" -> {
                                                val prompt = state.pendingTilePrompt
                                                val tile = prompt?.let { p -> tiles.getOrNull(p.tileIndex) }
                                                val price = prompt?.price ?: tile?.price ?: 0
                                                val canAfford = (myPlayer?.cash ?: 0) >= price
                                                Text(
                                                    text = tile?.name ?: "Lapak #${(prompt?.tileIndex ?: 0) + 1}",
                                                    color = YukColors.AmberSoft,
                                                    fontSize = 14.sp,
                                                    fontWeight = FontWeight.ExtraBold,
                                                )
                                                Text(
                                                    text = "Harga: ${YukMainPhase2bMeta.formatRupiahFull(price)} · Sewa ${YukMainPhase2bMeta.formatRupiahShort(tile?.baseRent ?: 0)}",
                                                    color = YukColors.TextSecondary,
                                                    fontSize = 11.sp,
                                                )
                                                if (isMyTurn) {
                                                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                                        Button(
                                                            onClick = { controller.dispatchBosTileDecision(activeSeatUid, "buy") },
                                                            enabled = canAfford && !uiState.actionPending,
                                                            modifier = Modifier
                                                                .weight(1f)
                                                                .height(44.dp),
                                                            shape = RoundedCornerShape(10.dp),
                                                            contentPadding = PaddingValues(horizontal = 6.dp),
                                                            colors = ButtonDefaults.buttonColors(containerColor = YukColors.Emerald, contentColor = YukColors.OnEmerald),
                                                        ) {
                                                            Text(if (canAfford) "Beli Tunai" else "Kas Kurang", fontSize = 12.sp, fontWeight = FontWeight.ExtraBold)
                                                        }
                                                        OutlinedButton(
                                                            onClick = { controller.dispatchBosTileDecision(activeSeatUid, "auction") },
                                                            enabled = !uiState.actionPending,
                                                            modifier = Modifier
                                                                .weight(0.85f)
                                                                .height(44.dp),
                                                            shape = RoundedCornerShape(10.dp),
                                                            contentPadding = PaddingValues(horizontal = 6.dp),
                                                        ) {
                                                            Icon(Icons.Rounded.Gavel, contentDescription = null, tint = YukColors.Amber, modifier = Modifier.size(14.dp))
                                                            Spacer(modifier = Modifier.size(3.dp))
                                                            Text("Lelang", color = YukColors.AmberSoft, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                                                        }
                                                    }
                                                } else {
                                                    Text("Menunggu keputusan ${state.currentTurnName}...", color = YukColors.TextMuted, fontSize = 11.sp)
                                                }
                                            }

                                            "PROPERTY_AUCTION" -> {
                                                val auct = state.activeAuction
                                                if (auct != null) {
                                                    val isEligible = activeSeatUid in auct.eligibleUids && activeSeatUid !in auct.passedUids
                                                    val isHighest = auct.highestBidderUid == activeSeatUid
                                                    val minBid = auct.minNextBid
                                                    val canAffordMin = (myPlayer?.cash ?: 0) >= minBid
                                                    Text(
                                                        text = auct.tileName,
                                                        color = YukColors.AmberSoft,
                                                        fontSize = 13.sp,
                                                        fontWeight = FontWeight.ExtraBold,
                                                    )
                                                    Text(
                                                        text = "Tertinggi: ${YukMainPhase2bMeta.formatRupiahShort(auct.highestBid)} (${auct.highestBidderName ?: "-"}) · Min ${YukMainPhase2bMeta.formatRupiahShort(minBid)}",
                                                        color = YukColors.TextPrimary,
                                                        fontSize = 11.sp,
                                                    )
                                                    if (isEligible && !isHighest) {
                                                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                                            Button(
                                                                onClick = { controller.dispatchBosAuctionBid(activeSeatUid, "bid", minBid) },
                                                                enabled = canAffordMin && !uiState.actionPending,
                                                                modifier = Modifier
                                                                    .weight(1f)
                                                                    .height(44.dp),
                                                                shape = RoundedCornerShape(10.dp),
                                                                contentPadding = PaddingValues(horizontal = 6.dp),
                                                                colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
                                                            ) {
                                                                Text("Tawar ${YukMainPhase2bMeta.formatRupiahShort(minBid)}", fontWeight = FontWeight.ExtraBold, fontSize = 11.sp, maxLines = 1)
                                                            }
                                                            OutlinedButton(
                                                                onClick = { controller.dispatchBosAuctionBid(activeSeatUid, "pass") },
                                                                enabled = !uiState.actionPending,
                                                                modifier = Modifier
                                                                    .weight(0.65f)
                                                                    .height(44.dp),
                                                                shape = RoundedCornerShape(10.dp),
                                                                contentPadding = PaddingValues(horizontal = 6.dp),
                                                            ) {
                                                                Text("Mundur", color = YukColors.RoseLight, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                                                            }
                                                        }
                                                        Row(
                                                            modifier = Modifier.fillMaxWidth(),
                                                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                                                            verticalAlignment = Alignment.CenterVertically,
                                                        ) {
                                                            OutlinedTextField(
                                                                value = customBidText,
                                                                onValueChange = { customBidText = it.filter { ch -> ch.isDigit() }.take(9) },
                                                                placeholder = { Text("Nominal custom", fontSize = 11.sp) },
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
                                                                modifier = Modifier.height(46.dp),
                                                                shape = RoundedCornerShape(10.dp),
                                                                contentPadding = PaddingValues(horizontal = 10.dp),
                                                                colors = ButtonDefaults.buttonColors(containerColor = YukColors.Cyan, contentColor = YukColors.OnCyan),
                                                            ) {
                                                                Text("Kirim", fontSize = 11.sp, fontWeight = FontWeight.Bold)
                                                            }
                                                        }
                                                    } else if (isHighest) {
                                                        Text("Kamu penawar tertinggi saat ini. Menunggu peserta lain...", color = YukColors.Emerald, fontSize = 11.sp, fontWeight = FontWeight.SemiBold)
                                                    } else {
                                                        Text("Kamu tidak aktif atau sudah mundur dari lelang ini.", color = YukColors.TextMuted, fontSize = 11.sp)
                                                    }
                                                }
                                            }

                                            "DETENTION_CHOICE" -> {
                                                val det = state.playersByUid[state.currentTurnUid]?.detention
                                                val isLapas = det?.type == "lapas"
                                                val fine = if (isLapas) YukMainPhase2bMeta.BOS_LAPAS_BAIL else YukMainPhase2bMeta.BOS_SATPOL_FINE
                                                val sakti = state.playersByUid[state.currentTurnUid]?.kartuSakti
                                                Text(
                                                    text = if (isLapas) "Penahanan Lapas" else "Razia Satpol-PP",
                                                    color = YukColors.Rose,
                                                    fontSize = 13.sp,
                                                    fontWeight = FontWeight.ExtraBold,
                                                )
                                                Text(
                                                    text = "Sisa tahanan: ${det?.yearsRemaining ?: 1} thn · ${state.currentTurnName}",
                                                    color = YukColors.TextSecondary,
                                                    fontSize = 11.sp,
                                                )
                                                if (isMyTurn) {
                                                    val canPay = (myPlayer?.cash ?: 0) >= fine
                                                    Button(
                                                        onClick = { controller.dispatchBosDetention(activeSeatUid, "pay_fine") },
                                                        enabled = canPay && !uiState.actionPending,
                                                        modifier = Modifier
                                                            .fillMaxWidth()
                                                            .height(44.dp),
                                                        shape = RoundedCornerShape(10.dp),
                                                        colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
                                                    ) {
                                                        Text("Bayar (${YukMainPhase2bMeta.formatRupiahShort(fine)})", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                                                    }
                                                    if (!isLapas || (det?.yearsRemaining ?: 0) <= 1) {
                                                        OutlinedButton(
                                                            onClick = { controller.dispatchBosDetention(activeSeatUid, "skip_year") },
                                                            enabled = !uiState.actionPending,
                                                            modifier = Modifier
                                                                .fillMaxWidth()
                                                                .height(44.dp),
                                                            shape = RoundedCornerShape(10.dp),
                                                        ) {
                                                            Text("Lewati Tahun", color = YukColors.TextPrimary, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                                                        }
                                                    } else {
                                                        OutlinedButton(
                                                            onClick = { controller.dispatchBosDetention(activeSeatUid, "try_double") },
                                                            enabled = !uiState.actionPending,
                                                            modifier = Modifier
                                                                .fillMaxWidth()
                                                                .height(44.dp),
                                                            shape = RoundedCornerShape(10.dp),
                                                        ) {
                                                            Text("Coba Dadu Kembar", color = YukColors.Cyan, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                                                        }
                                                    }
                                                    if (sakti != null) {
                                                        val choiceKey = if (sakti.type == "cucu_presiden") "use_cucu_presiden" else "use_tahanan_rumah"
                                                        Button(
                                                            onClick = { controller.dispatchBosDetention(activeSeatUid, choiceKey) },
                                                            enabled = !uiState.actionPending,
                                                            modifier = Modifier
                                                                .fillMaxWidth()
                                                                .height(44.dp),
                                                            shape = RoundedCornerShape(10.dp),
                                                            colors = ButtonDefaults.buttonColors(containerColor = YukColors.Violet, contentColor = YukColors.OnViolet),
                                                        ) {
                                                            Icon(Icons.Rounded.Shield, contentDescription = null, modifier = Modifier.size(14.dp))
                                                            Spacer(modifier = Modifier.size(4.dp))
                                                            Text("Pakai ${sakti.title}", fontSize = 11.sp, fontWeight = FontWeight.Bold)
                                                        }
                                                    }
                                                } else {
                                                    Text("Menunggu ${state.currentTurnName} menyelesaikan penahanan...", color = YukColors.TextMuted, fontSize = 11.sp)
                                                }
                                            }

                                            "SAKTI_CHOICE" -> {
                                                val sc = state.pendingSaktiChoice
                                                if (sc != null) {
                                                    Text(
                                                        text = "Kartu yang tidak dipilih akan dilelang.",
                                                        color = YukColors.TextSecondary,
                                                        fontSize = 11.sp,
                                                    )
                                                    if (sc.actorUid == activeSeatUid) {
                                                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                                            Button(
                                                                onClick = { controller.dispatchBosSaktiChoice(activeSeatUid, "existing") },
                                                                enabled = !uiState.actionPending,
                                                                modifier = Modifier
                                                                    .weight(1f)
                                                                    .height(44.dp),
                                                                shape = RoundedCornerShape(10.dp),
                                                                contentPadding = PaddingValues(horizontal = 6.dp),
                                                                colors = ButtonDefaults.buttonColors(containerColor = YukColors.SurfaceElevated, contentColor = YukColors.TextPrimary),
                                                            ) {
                                                                Text("Lama: ${sc.existingCard.title}", fontSize = 10.sp, fontWeight = FontWeight.Bold, maxLines = 1)
                                                            }
                                                            Button(
                                                                onClick = { controller.dispatchBosSaktiChoice(activeSeatUid, "drawn") },
                                                                enabled = !uiState.actionPending,
                                                                modifier = Modifier
                                                                    .weight(1f)
                                                                    .height(44.dp),
                                                                shape = RoundedCornerShape(10.dp),
                                                                contentPadding = PaddingValues(horizontal = 6.dp),
                                                                colors = ButtonDefaults.buttonColors(containerColor = YukColors.Violet, contentColor = YukColors.OnViolet),
                                                            ) {
                                                                Text("Baru: ${sc.drawnCard.title}", fontSize = 10.sp, fontWeight = FontWeight.Bold, maxLines = 1)
                                                            }
                                                        }
                                                    } else {
                                                        Text("Menunggu ${state.currentTurnName} memilih Kartu Sakti...", color = YukColors.TextMuted, fontSize = 11.sp)
                                                    }
                                                }
                                            }

                                            "SAKTI_AUCTION" -> {
                                                val sa = state.activeSaktiAuction
                                                if (sa != null) {
                                                    val isEligible = activeSeatUid in sa.eligibleBuyerUids && activeSeatUid !in sa.passedUids
                                                    val isHighest = sa.highestBidderUid == activeSeatUid
                                                    val minBid = max(100_000, sa.highestBid + 100_000)
                                                    Text(
                                                        text = "${sa.card.title} (Pajak ${sa.taxRatePercent}%)",
                                                        color = YukColors.Violet,
                                                        fontSize = 13.sp,
                                                        fontWeight = FontWeight.ExtraBold,
                                                    )
                                                    Text(
                                                        text = "Penjual: ${sa.sellerName} · Tertinggi ${YukMainPhase2bMeta.formatRupiahShort(sa.highestBid)}",
                                                        color = YukColors.TextSecondary,
                                                        fontSize = 11.sp,
                                                    )
                                                    if (isEligible && !isHighest) {
                                                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                                            Button(
                                                                onClick = { controller.dispatchBosSaktiBid(activeSeatUid, "bid", minBid) },
                                                                enabled = (myPlayer?.cash ?: 0) >= minBid && !uiState.actionPending,
                                                                modifier = Modifier
                                                                    .weight(1f)
                                                                    .height(44.dp),
                                                                shape = RoundedCornerShape(10.dp),
                                                                colors = ButtonDefaults.buttonColors(containerColor = YukColors.Violet, contentColor = YukColors.OnViolet),
                                                            ) {
                                                                Text("Tawar ${YukMainPhase2bMeta.formatRupiahShort(minBid)}", fontSize = 11.sp, fontWeight = FontWeight.Bold)
                                                            }
                                                            OutlinedButton(
                                                                onClick = { controller.dispatchBosSaktiBid(activeSeatUid, "pass") },
                                                                enabled = !uiState.actionPending,
                                                                modifier = Modifier
                                                                    .weight(0.65f)
                                                                    .height(44.dp),
                                                                shape = RoundedCornerShape(10.dp),
                                                            ) {
                                                                Text("Pass", color = YukColors.Rose, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                                                            }
                                                        }
                                                    } else if (isHighest) {
                                                        Text("Kamu penawar tertinggi Kartu Sakti saat ini.", color = YukColors.Emerald, fontSize = 11.sp)
                                                    }
                                                }
                                            }

                                            "BANKRUPTCY_RECOVERY" -> {
                                                val debt = state.pendingDebt
                                                if (debt != null) {
                                                    val isDebtor = debt.debtorUid == activeSeatUid
                                                    val cash = myPlayer?.cash ?: 0
                                                    val canSettle = isDebtor && cash >= debt.amount
                                                    Text(
                                                        text = "Tagihan: ${YukMainPhase2bMeta.formatRupiahFull(debt.amount)}",
                                                        color = YukColors.Rose,
                                                        fontSize = 13.sp,
                                                        fontWeight = FontWeight.ExtraBold,
                                                    )
                                                    Text(text = debt.reason, color = YukColors.TextPrimary, fontSize = 11.sp)
                                                    if (isDebtor) {
                                                        Text(
                                                            text = "Kas: ${YukMainPhase2bMeta.formatRupiahFull(cash)}",
                                                            color = YukColors.AmberSoft,
                                                            fontSize = 11.sp,
                                                            fontWeight = FontWeight.Bold,
                                                        )
                                                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                                            Button(
                                                                onClick = { showPropertyManager = true },
                                                                modifier = Modifier
                                                                    .weight(1f)
                                                                    .height(44.dp),
                                                                shape = RoundedCornerShape(10.dp),
                                                                colors = ButtonDefaults.buttonColors(containerColor = YukColors.SurfaceElevated, contentColor = YukColors.TextPrimary),
                                                            ) {
                                                                Text("Jual / Hipotek", fontSize = 11.sp, fontWeight = FontWeight.Bold)
                                                            }
                                                            Button(
                                                                onClick = { controller.dispatchBosManageProperty(activeSeatUid, "settle_debt") },
                                                                enabled = canSettle && !uiState.actionPending,
                                                                modifier = Modifier
                                                                    .weight(1f)
                                                                    .height(44.dp),
                                                                shape = RoundedCornerShape(10.dp),
                                                                colors = ButtonDefaults.buttonColors(containerColor = YukColors.Emerald, contentColor = YukColors.OnEmerald),
                                                            ) {
                                                                Text("Bayar Hutang", fontSize = 11.sp, fontWeight = FontWeight.ExtraBold)
                                                            }
                                                        }
                                                        OutlinedButton(
                                                            onClick = { controller.dispatchBosManageProperty(activeSeatUid, "declare_bankrupt") },
                                                            enabled = !uiState.actionPending,
                                                            modifier = Modifier
                                                                .fillMaxWidth()
                                                                .height(44.dp),
                                                            shape = RoundedCornerShape(10.dp),
                                                        ) {
                                                            Text("Nyatakan Bangkrut", color = YukColors.Rose, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                                                        }
                                                    } else {
                                                        Text("Menunggu pelunasan hutang...", color = YukColors.TextMuted, fontSize = 11.sp)
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        } else if (hasModalPhase && isOverlayMinimized) {
                            // Minimized pill anchored to bottom of courtyard so all perimeter tiles are visible & tappable
                            Box(
                                modifier = Modifier.fillMaxSize(),
                                contentAlignment = Alignment.BottomCenter,
                            ) {
                                Row(
                                    modifier = Modifier
                                        .clip(RoundedCornerShape(10.dp))
                                        .background(YukColors.SurfaceCard.copy(alpha = 0.94f))
                                        .border(1.dp, YukColors.Amber, RoundedCornerShape(10.dp))
                                        .clickable { isOverlayMinimized = false }
                                        .padding(horizontal = 12.dp, vertical = 8.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                                ) {
                                    Icon(Icons.Rounded.Visibility, contentDescription = null, tint = YukColors.Amber, modifier = Modifier.size(14.dp))
                                    Text("Kembali ke $phaseReadable", color = YukColors.AmberSoft, fontSize = 11.sp, fontWeight = FontWeight.ExtraBold)
                                }
                            }
                        } else if (room.status == "playing" && state.phase == "ROLL") {
                            // Plane A: Compact Courtyard Roll Arena & CTA inside the Monas center
                            Column(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalAlignment = Alignment.CenterHorizontally,
                                verticalArrangement = Arrangement.spacedBy(6.dp),
                            ) {
                                if (showDrawnCardToast && state.lastDrawnCard != null) {
                                    val card = state.lastDrawnCard
                                    Row(
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .clip(RoundedCornerShape(10.dp))
                                            .background(YukColors.SurfaceCard.copy(alpha = 0.95f))
                                            .border(1.dp, if (card.deck == "rejeki") YukColors.Cyan else YukColors.Violet, RoundedCornerShape(10.dp))
                                            .padding(horizontal = 8.dp, vertical = 6.dp),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                                    ) {
                                        Column(modifier = Modifier.weight(1f)) {
                                            Text(
                                                text = "${card.deck.uppercase()}: ${card.title}",
                                                color = if (card.deck == "rejeki") YukColors.Cyan else YukColors.Violet,
                                                fontSize = 10.sp,
                                                fontWeight = FontWeight.ExtraBold,
                                                maxLines = 1,
                                                overflow = TextOverflow.Ellipsis,
                                            )
                                            Text(
                                                text = card.description,
                                                color = YukColors.TextSecondary,
                                                fontSize = 10.sp,
                                                maxLines = 2,
                                                overflow = TextOverflow.Ellipsis,
                                                lineHeight = 13.sp,
                                            )
                                        }
                                        IconButton(
                                            onClick = { dismissedCardKey = currentCardKey },
                                            modifier = Modifier.size(22.dp),
                                        ) {
                                            Icon(Icons.Rounded.Close, contentDescription = "Tutup kartu", tint = YukColors.TextMuted, modifier = Modifier.size(13.dp))
                                        }
                                    }
                                }

                                BosDice3DArena(
                                    diceVariant = state.settings.diceVariant,
                                    diceCount = state.settings.diceCount,
                                    enableSpecialDice = state.settings.enableSpecialDice,
                                    lastRoll = state.lastRoll,
                                    tahananRumahYears = myPlayer?.tahananRumahYears ?: 0,
                                    compact = true,
                                )

                                if (isMyTurn) {
                                    Button(
                                        onClick = { controller.dispatchBosRoll(activeSeatUid) },
                                        enabled = !uiState.actionPending,
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .height(44.dp),
                                        shape = RoundedCornerShape(11.dp),
                                        colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
                                    ) {
                                        Icon(Icons.Rounded.Casino, contentDescription = null, modifier = Modifier.size(18.dp))
                                        Spacer(modifier = Modifier.size(6.dp))
                                        Text(
                                            text = if (state.pendingRethrow) "Lempar Lagi (Kembar)" else "Lempar Dadu",
                                            fontSize = 13.sp,
                                            fontWeight = FontWeight.ExtraBold,
                                            maxLines = 1,
                                        )
                                    }
                                } else {
                                    val turnIsBot = state.currentTurnUid.startsWith("bot_")
                                    Row(
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .clip(RoundedCornerShape(10.dp))
                                            .background(YukColors.SurfaceCard.copy(alpha = 0.92f))
                                            .border(1.dp, if (turnIsBot) YukColors.Cyan.copy(alpha = 0.45f) else YukColors.BorderStrong, RoundedCornerShape(10.dp))
                                            .padding(horizontal = 10.dp, vertical = 9.dp),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                                    ) {
                                        if (turnIsBot) {
                                            Icon(Icons.Rounded.SportsEsports, contentDescription = null, tint = YukColors.Cyan, modifier = Modifier.size(14.dp))
                                        }
                                        Text(
                                            text = if (turnIsBot) "${state.currentTurnName} (Bot AI) berpikir..." else "Menunggu ${state.currentTurnName}...",
                                            color = if (turnIsBot) YukColors.Cyan else YukColors.TextSecondary,
                                            fontSize = 11.sp,
                                            fontWeight = FontWeight.Bold,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis,
                                        )
                                    }
                                }

                                state.lastRoll?.summary?.takeIf { it.isNotBlank() }?.let { summary ->
                                    Text(
                                        text = summary,
                                        color = YukColors.TextSecondary,
                                        fontSize = 10.sp,
                                        lineHeight = 13.sp,
                                        maxLines = 2,
                                        overflow = TextOverflow.Ellipsis,
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .clip(RoundedCornerShape(8.dp))
                                            .background(YukColors.BgDeep.copy(alpha = 0.85f))
                                            .padding(horizontal = 8.dp, vertical = 4.dp),
                                    )
                                }
                            }
                        }
                    }
                }
            }

            // Docked Board Footer: Quick Wallet + Roll (while 2x zoomed) + Kelola Lapak + Dagang P2P
            myPlayer?.let { me ->
                val myTilesCount = state.ownersByTile.values.count { it.ownerUid == me.uid }
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(12.dp))
                        .background(YukColors.BgDeep)
                        .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(12.dp))
                        .padding(10.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Row(
                            modifier = Modifier.weight(1f),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            BosVendorStandeePreview(
                                pawnId = me.pawnId,
                                avatarColorHex = me.avatarColor,
                                size = 38.dp,
                            )
                            Column {
                                Text(
                                    text = "${me.displayName} · ${YukMainPhase2bMeta.BOS_PAWNS[me.pawnId ?: ""]?.name ?: "Juragan"}",
                                    color = YukColors.TextPrimary,
                                    fontSize = 12.sp,
                                    fontWeight = FontWeight.ExtraBold,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                )
                                Text(
                                    text = "Kas ${YukMainPhase2bMeta.formatRupiahFull(me.cash)} · $myTilesCount Lapak",
                                    color = YukColors.Emerald,
                                    fontSize = 11.sp,
                                    fontWeight = FontWeight.Bold,
                                )
                            }
                        }
                        me.kartuSakti?.let { sk ->
                            YukPillTag(sk.title, YukColors.Violet.copy(alpha = 0.14f), YukColors.Violet)
                        }
                    }

                    if (zoomFollow && isMyTurn && room.status == "playing" && state.phase == "ROLL") {
                        Button(
                            onClick = { controller.dispatchBosRoll(activeSeatUid) },
                            enabled = !uiState.actionPending,
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(44.dp),
                            shape = RoundedCornerShape(10.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
                        ) {
                            Icon(Icons.Rounded.Casino, contentDescription = null, modifier = Modifier.size(18.dp))
                            Spacer(modifier = Modifier.size(6.dp))
                            Text(
                                text = if (state.pendingRethrow) "Lempar Lagi (Kembar)" else "Lempar Dadu",
                                fontSize = 13.sp,
                                fontWeight = FontWeight.ExtraBold,
                            )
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
                                Icon(Icons.Rounded.Storefront, contentDescription = null, tint = YukColors.Amber, modifier = Modifier.size(15.dp))
                                Spacer(modifier = Modifier.size(5.dp))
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
                                Icon(Icons.Rounded.SwapHoriz, contentDescription = null, tint = YukColors.Cyan, modifier = Modifier.size(15.dp))
                                Spacer(modifier = Modifier.size(5.dp))
                                Text("Dagang P2P", color = YukColors.Cyan, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                            }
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
                .padding(12.dp),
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
                val isBot = uid.startsWith("bot_")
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
                    BosVendorStandeePreview(
                        pawnId = p.pawnId,
                        avatarColorHex = p.avatarColor,
                        size = 34.dp,
                    )
                    Column(modifier = Modifier.weight(1f)) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(5.dp),
                        ) {
                            Text(
                                text = p.displayName + if (p.isBankrupt) " (Bangkrut)" else "",
                                color = if (p.isBankrupt) YukColors.TextDim else YukColors.TextPrimary,
                                fontSize = 12.sp,
                                fontWeight = FontWeight.Bold,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                            )
                            if (isBot) {
                                YukPillTag("BOT", YukColors.Cyan.copy(alpha = 0.16f), YukColors.Cyan)
                            }
                        }
                        Text(
                            text = "$tileName · $ownedCount lapak" + (if (p.detention != null) " · Tahanan" else ""),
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
    onAnimationActiveChanged: ((Boolean) -> Unit)? = null,
    modifier: Modifier = Modifier,
) {
    // Smooth 60fps XY step-by-step hop choreography along lastRoll.pathTiles
    var animActorUid by remember { mutableStateOf<String?>(null) }
    var animXNorm by remember { mutableFloatStateOf(0.92f) }
    var animYNorm by remember { mutableFloatStateOf(0.92f) }
    var animHopArc by remember { mutableFloatStateOf(0f) }
    var animTiltDeg by remember { mutableFloatStateOf(0f) }
    var animScale by remember { mutableFloatStateOf(1f) }
    var lastHandledRollId by remember { mutableStateOf<String?>(state.lastRoll?.rollId?.takeIf { it.isNotBlank() }) }
    val latestOnAnimChanged by rememberUpdatedState(onAnimationActiveChanged)

    val rollId = state.lastRoll?.rollId.orEmpty()
    LaunchedEffect(rollId) {
        val roll = state.lastRoll
        if (roll == null || rollId.isBlank()) return@LaunchedEffect
        if (lastHandledRollId == rollId) return@LaunchedEffect
        lastHandledRollId = rollId

        latestOnAnimChanged?.invoke(true)
        try {
            // Wait for the 3D dice tray bounce impact before hopping the pawn
            delay(400L)

            val steps = buildList {
                addAll(roll.pathTiles)
                if (isEmpty() && roll.toPos != roll.fromPos) {
                    add(roll.toPos)
                } else if (isNotEmpty() && last() != roll.toPos) {
                    add(roll.toPos)
                }
            }
            if (steps.isEmpty()) {
                delay(380L)
                return@LaunchedEffect
            }

            animActorUid = roll.actorUid
            var prevCoord = bosTileCenterNorm(roll.fromPos)
            animXNorm = prevCoord.x
            animYNorm = prevCoord.y

            val stepDurationMs = if (steps.size > 8) 140f else 165f
            steps.forEachIndexed { stepIdx, tileIdx ->
                val targetCoord = bosTileCenterNorm(tileIdx)
                val tiltSign = if (stepIdx % 2 == 0) 1f else -1f
                val startNanos = withFrameNanos { it }
                while (true) {
                    val nowNanos = withFrameNanos { it }
                    val t = ((nowNanos - startNanos) / 1_000_000f / stepDurationMs).coerceIn(0f, 1f)
                    val smooth = t * t * (3f - 2f * t)
                    val arc = sin(t * PI).toFloat()
                    animXNorm = prevCoord.x + (targetCoord.x - prevCoord.x) * smooth
                    animYNorm = prevCoord.y + (targetCoord.y - prevCoord.y) * smooth
                    animHopArc = arc
                    animTiltDeg = tiltSign * arc * 8f
                    animScale = 1f + arc * 0.14f
                    if (t >= 1f) break
                }
                prevCoord = targetCoord
            }
            delay(180L)
        } finally {
            animHopArc = 0f
            animTiltDeg = 0f
            animScale = 1f
            animActorUid = null
            latestOnAnimChanged?.invoke(false)
        }
    }

    val focusActor = state.playersByUid[state.currentTurnUid]
    val targetFocusCoord = if (animActorUid != null) {
        Offset(animXNorm, animYNorm)
    } else {
        bosTileCenterNorm(focusActor?.position ?: 0)
    }
    val focusXNorm by animateFloatAsState(
        targetValue = targetFocusCoord.x,
        animationSpec = tween(if (animActorUid != null) 60 else 280),
        label = "bosFocusX",
    )
    val focusYNorm by animateFloatAsState(
        targetValue = targetFocusCoord.y,
        animationSpec = tween(if (animActorUid != null) 60 else 280),
        label = "bosFocusY",
    )
    val scaleAnim by animateFloatAsState(
        targetValue = if (zoomFollow) 2.05f else 1.0f,
        animationSpec = tween(320),
        label = "bosZoomScale",
    )

    val latestScale by rememberUpdatedState(scaleAnim)
    val latestFocusX by rememberUpdatedState(focusXNorm)
    val latestFocusY by rememberUpdatedState(focusYNorm)
    val latestOnTileTapped by rememberUpdatedState(onTileTapped)

    val labelPaint = remember {
        Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            textAlign = Paint.Align.CENTER
            color = android.graphics.Color.parseColor("#0F172A")
        }
    }
    val subPaint = remember {
        Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.NORMAL)
            textAlign = Paint.Align.CENTER
            color = android.graphics.Color.parseColor("#475569")
        }
    }

    val palette = LocalYukColors.current

    Canvas(
        modifier = modifier
            .clip(RoundedCornerShape(14.dp))
            .background(palette.SurfaceCard)
            .border(1.5.dp, palette.BorderStrong, RoundedCornerShape(14.dp))
            .then(
                if (onTileTapped != null) {
                    Modifier.pointerInput(Unit) {
                        detectTapGestures { offset ->
                            val w = size.width.toFloat()
                            val h = size.height.toFloat()
                            if (w <= 0f || h <= 0f) return@detectTapGestures
                            val s = latestScale
                            val fx = latestFocusX
                            val fy = latestFocusY
                            val tx = ((0.5f - fx) * w * (s - 1f)).coerceIn(
                                -(s - 1f) * w * 0.5f,
                                (s - 1f) * w * 0.5f,
                            )
                            val ty = ((0.5f - fy) * h * (s - 1f)).coerceIn(
                                -(s - 1f) * h * 0.5f,
                                (s - 1f) * h * 0.5f,
                            )
                            val bx = ((offset.x - w * 0.5f - tx) / s + w * 0.5f) / w
                            val by = ((offset.y - h * 0.5f - ty) / s + h * 0.5f) / h
                            val col = bosNormToTrack(bx)
                            val row = bosNormToTrack(by)
                            bosColRowToTileIndex(col, row)?.let { idx -> latestOnTileTapped?.invoke(idx) }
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
            color = palette.SurfaceElevated,
            topLeft = Offset(centerL, centerL),
            size = Size(centerSize, centerSize),
        )
        drawRect(
            color = palette.BorderStrong,
            topLeft = Offset(centerL, centerL),
            size = Size(centerSize, centerSize),
            style = Stroke(width = 2f),
        )

        labelPaint.color = palette.TextPrimary.toArgb()
        labelPaint.textSize = w * 0.036f
        drawContext.canvas.nativeCanvas.drawText(
            "BOS KAKI LIMA",
            w * 0.5f,
            centerL + centerSize * 0.24f,
            labelPaint,
        )
        subPaint.color = palette.TextSecondary.toArgb()
        subPaint.textSize = w * 0.025f
        drawContext.canvas.nativeCanvas.drawText(
            "Tahun ${state.currentYear}",
            w * 0.5f,
            centerL + centerSize * 0.34f,
            subPaint,
        )
        labelPaint.color = palette.Emerald.toArgb()
        labelPaint.textSize = w * 0.032f
        drawContext.canvas.nativeCanvas.drawText(
            "Patungan: ${YukMainPhase2bMeta.formatRupiahShort(state.potDanaPatungan)}",
            w * 0.5f,
            centerL + centerSize * 0.54f,
            labelPaint,
        )
        subPaint.color = palette.AmberSoft.toArgb()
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

            val surface = bosTileSurfaceColor(tile?.kind ?: "stall", palette.isDark)
            drawRect(color = surface, topLeft = Offset(left, top), size = Size(cw, ch))

            // District Color Band
            val distHex = tile?.district?.let { YukMainPhase2bMeta.BOS_DISTRICTS[it]?.borderHex }
            if (distHex != null) {
                val dc = parseHexColor(distHex, palette.BorderStrong)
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
                val ownerColor = parseHexColor(state.playersByUid[own.ownerUid]?.avatarColor, palette.Amber)
                drawCircle(
                    color = if (own.mortgaged) ownerColor.copy(alpha = 0.35f) else ownerColor,
                    radius = cw.coerceAtMost(ch) * 0.14f,
                    center = Offset(left + cw * 0.8f, top + ch * 0.22f),
                )
                if (own.level > 0) {
                    val starR = cw.coerceAtMost(ch) * 0.06f
                    for (lv in 0 until own.level.coerceAtMost(4)) {
                        drawCircle(
                            color = palette.GoldAccent,
                            radius = starR,
                            center = Offset(left + cw * 0.2f + lv * starR * 2.4f, top + ch * 0.82f),
                        )
                    }
                }
                if (own.mortgaged) {
                    drawLine(
                        color = palette.Rose.copy(alpha = 0.75f),
                        start = Offset(left + 3f, top + 3f),
                        end = Offset(left + cw - 3f, top + ch - 3f),
                        strokeWidth = 2.5f,
                    )
                }
            }

            drawRect(
                color = palette.BorderStrong.copy(alpha = 0.65f),
                topLeft = Offset(left, top),
                size = Size(cw, ch),
                style = Stroke(width = 1.2f),
            )

            // Short label
            if (tile != null) {
                labelPaint.color = palette.TextPrimary.copy(alpha = 0.92f).toArgb()
                labelPaint.textSize = cw.coerceAtMost(ch) * 0.17f
                drawContext.canvas.nativeCanvas.drawText(
                    bosKindShortLabel(tile),
                    left + cw * 0.5f,
                    top + ch * 0.56f,
                    labelPaint,
                )
            }
        }

        // 3. Static Clustered Vendor Standees + Moving Standee On Top
        val byTile = LinkedHashMap<Int, MutableList<BosPlayerStateItem>>()
        var movingPlayer: BosPlayerStateItem? = null
        state.turnOrder.forEach { uid ->
            val p = state.playersByUid[uid] ?: return@forEach
            if (p.isBankrupt) return@forEach
            if (animActorUid == uid) {
                movingPlayer = p
            } else {
                byTile.getOrPut(p.position) { mutableListOf() }.add(p)
            }
        }

        val unitCellMin = (1f / BOS_TOTAL_UNITS) * w.coerceAtMost(h)
        byTile.forEach { (tileIdx, group) ->
            val (col, row) = bosTileGridColRow(tileIdx)
            val (x0, x1) = bosTrackBounds(col)
            val (y0, y1) = bosTrackBounds(row)
            val cxBase = ((x0 + x1) * 0.5f) * w
            val cyBase = ((y0 + y1) * 0.5f) * h
            val cellMin = ((x1 - x0) * w).coerceAtMost((y1 - y0) * h)
            val total = group.size
            val standeeSize = cellMin * (if (total <= 1) 0.78f else 0.60f)

            group.forEachIndexed { i, player ->
                val (dx, dy) = if (total <= 1) 0f to 0f else {
                    val angle = (i.toFloat() / total.toFloat()) * PI * 2.0 - PI / 2.0
                    val rad = cellMin * (if (total <= 4) 0.22f else 0.26f)
                    (cos(angle).toFloat() * rad) to (sin(angle).toFloat() * rad * 0.72f)
                }
                val isCurrent = player.uid == state.currentTurnUid && state.phase != "GAME_OVER"
                val colorHex = YukMainPhase2bMeta.BOS_PAWNS[player.pawnId ?: ""]?.accentHex ?: player.avatarColor
                val standeeBmp = NativePawnArtRenderer.getBosStandee(
                    pawnId = player.pawnId,
                    avatarColorHex = colorHex,
                )
                drawBoardPawnStandee(
                    bitmap = standeeBmp,
                    centerX = cxBase + dx,
                    baseY = cyBase + cellMin * 0.34f + dy,
                    standeeSize = standeeSize,
                    accentColor = parseHexColor(colorHex, palette.Amber),
                    initial = player.displayName.trim().take(1).uppercase().ifEmpty { "B" },
                    badgePaint = labelPaint,
                    isCurrentTurn = isCurrent,
                    hopHeightPx = if (isCurrent) cellMin * 0.04f else 0f,
                    hopScale = if (isCurrent) 1.05f else 1f,
                    detained = player.detention != null,
                )
            }
        }

        movingPlayer?.let { player ->
            val colorHex = YukMainPhase2bMeta.BOS_PAWNS[player.pawnId ?: ""]?.accentHex ?: player.avatarColor
            val standeeBmp = NativePawnArtRenderer.getBosStandee(
                pawnId = player.pawnId,
                avatarColorHex = colorHex,
            )
            drawBoardPawnStandee(
                bitmap = standeeBmp,
                centerX = animXNorm * w,
                baseY = animYNorm * h + unitCellMin * 0.34f,
                standeeSize = unitCellMin * 0.82f,
                accentColor = parseHexColor(colorHex, palette.Amber),
                initial = player.displayName.trim().take(1).uppercase().ifEmpty { "B" },
                badgePaint = labelPaint,
                isCurrentTurn = true,
                hopHeightPx = animHopArc * unitCellMin * 0.44f,
                hopTiltDeg = animTiltDeg,
                hopScale = animScale,
                detained = player.detention != null,
            )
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
    val canStart = snapshot.players.count { !it.isBrb } >= 2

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
                            color = if (active) YukColors.OnAmber else YukColors.TextSecondary,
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
                            color = if (active) YukColors.OnCyan else YukColors.TextSecondary,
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
                    colors = SwitchDefaults.colors(
                        checkedThumbColor = YukColors.OnAmber,
                        checkedTrackColor = YukColors.Amber,
                        uncheckedThumbColor = YukColors.BorderStrong,
                        uncheckedTrackColor = YukColors.BgDeep,
                        uncheckedBorderColor = YukColors.BorderStrong,
                    ),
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
                            color = if (active) YukColors.OnViolet else YukColors.TextSecondary,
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
                        .background(if (selected) YukColors.Cyan.copy(alpha = 0.14f) else YukColors.BgDeep)
                        .border(1.5.dp, if (selected) YukColors.Cyan else YukColors.BorderSubtle, RoundedCornerShape(10.dp))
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
                    if (pid == "acak") {
                        Box(
                            modifier = Modifier
                                .size(40.dp)
                                .clip(RoundedCornerShape(10.dp))
                                .background(YukColors.SurfaceElevated)
                                .border(1.dp, YukColors.BorderStrong, RoundedCornerShape(10.dp)),
                            contentAlignment = Alignment.Center,
                        ) {
                            Icon(Icons.Rounded.Casino, contentDescription = null, tint = YukColors.Amber, modifier = Modifier.size(22.dp))
                        }
                    } else {
                        BosVendorStandeePreview(
                            pawnId = pid,
                            avatarColorHex = meta?.accentHex ?: "#F59E0B",
                            size = 42.dp,
                        )
                    }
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
                colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
            ) {
                Icon(Icons.Rounded.PlayArrow, contentDescription = null, modifier = Modifier.size(20.dp))
                Spacer(modifier = Modifier.size(6.dp))
                Text(
                    text = if (canStart) "Mulai Bos Kaki Lima" else "Minimal 2 Pemain Aktif",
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
                                colors = ButtonDefaults.buttonColors(containerColor = YukColors.Emerald, contentColor = YukColors.OnEmerald),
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
                            colors = ButtonDefaults.buttonColors(containerColor = YukColors.Cyan, contentColor = YukColors.OnCyan),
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
                                        colors = ButtonDefaults.buttonColors(containerColor = YukColors.Emerald, contentColor = YukColors.OnEmerald),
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
                                        colors = ButtonDefaults.buttonColors(containerColor = YukColors.Cyan, contentColor = YukColors.OnCyan),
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
                                color = if (active) YukColors.OnCyan else YukColors.TextSecondary,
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
                                .background(if (picked) YukColors.Emerald.copy(alpha = 0.14f) else YukColors.BgDeep)
                                .border(1.dp, if (picked) YukColors.Emerald else YukColors.BorderSubtle, RoundedCornerShape(8.dp))
                                .clickable { if (picked) offeredTiles.remove(idx) else offeredTiles.add(idx) }
                                .padding(horizontal = 10.dp, vertical = 7.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                        ) {
                            Text(tiles.getOrNull(idx)?.name ?: "#${idx + 1}", fontSize = 12.sp, color = YukColors.TextPrimary)
                            Text(if (picked) "Dipilih ✓" else "Pilih", fontSize = 11.sp, color = YukColors.Emerald)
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
                                .background(if (picked) YukColors.AmberSoft.copy(alpha = 0.14f) else YukColors.BgDeep)
                                .border(1.dp, if (picked) YukColors.Amber else YukColors.BorderSubtle, RoundedCornerShape(8.dp))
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
                    colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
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
