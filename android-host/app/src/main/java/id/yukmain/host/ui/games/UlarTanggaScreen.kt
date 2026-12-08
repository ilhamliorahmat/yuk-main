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
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Backpack
import androidx.compose.material.icons.rounded.Bolt
import androidx.compose.material.icons.rounded.Casino
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.EmojiEvents
import androidx.compose.material.icons.rounded.Favorite
import androidx.compose.material.icons.rounded.LocalPolice
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material.icons.rounded.Shield
import androidx.compose.material.icons.rounded.SportsEsports
import androidx.compose.material.icons.rounded.Storefront
import androidx.compose.material.icons.rounded.ZoomIn
import androidx.compose.material.icons.rounded.ZoomOut
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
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
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import id.yukmain.host.client.GamePackCatalog
import id.yukmain.host.client.NativeSessionController
import id.yukmain.host.client.NativeSessionUiState
import id.yukmain.host.client.PlayerSecretItem
import id.yukmain.host.client.RoomSnapshot
import id.yukmain.host.client.UlarHeroStateItem
import id.yukmain.host.client.UlarScenarioMetaItem
import id.yukmain.host.client.UlarTanggaSettingsItem
import id.yukmain.host.client.UlarTanggaStateItem
import id.yukmain.host.client.YukMainPhase2bMeta
import id.yukmain.host.ui.LobbyPlayersSection
import id.yukmain.host.ui.LocalYukColors
import id.yukmain.host.ui.StatusBanner
import id.yukmain.host.ui.YukColors
import id.yukmain.host.ui.YukPillTag
import id.yukmain.host.ui.parseHexColor
import kotlinx.coroutines.delay
import org.json.JSONObject
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.pow
import kotlin.math.sin

private data class UlarBoardPalette(
    val boardBg: Color,
    val evenTile: Color,
    val oddTile: Color,
    val finishTile: Color,
    val tileBorder: Color,
    val tileNumber: Color,
    val ladderStroke: Color,
    val ladderRung: Color,
    val snakeStroke: Color,
    val snakeGlow: Color,
    val accent: Color,
)

private fun ularPaletteForStyle(artStyle: String, isDark: Boolean): UlarBoardPalette = if (isDark) {
    when (artStyle) {
        "cyber" -> UlarBoardPalette(
            boardBg = Color(0xFF0F1322),
            evenTile = Color(0xFF181E34),
            oddTile = Color(0xFF1E2942),
            finishTile = Color(0xFF134E4A),
            tileBorder = Color(0xFF334155),
            tileNumber = Color(0xFFF8FAFC),
            ladderStroke = Color(0xFF38BDF8),
            ladderRung = Color(0xFFE0F2FE),
            snakeStroke = Color(0xFFFB7185),
            snakeGlow = Color(0xFF0F1322),
            accent = Color(0xFF38BDF8),
        )
        "mistis" -> UlarBoardPalette(
            boardBg = Color(0xFF0F1322),
            evenTile = Color(0xFF181E34),
            oddTile = Color(0xFF251F3E),
            finishTile = Color(0xFF3B285C),
            tileBorder = Color(0xFF3F3859),
            tileNumber = Color(0xFFF8FAFC),
            ladderStroke = Color(0xFFA78BFA),
            ladderRung = Color(0xFFEDE9FE),
            snakeStroke = Color(0xFFFB7185),
            snakeGlow = Color(0xFF0F1322),
            accent = Color(0xFFA78BFA),
        )
        else -> UlarBoardPalette(
            boardBg = Color(0xFF0F1322),
            evenTile = Color(0xFF181E34),
            oddTile = Color(0xFF222A45),
            finishTile = Color(0xFF423215),
            tileBorder = Color(0xFF334155),
            tileNumber = Color(0xFFF8FAFC),
            ladderStroke = Color(0xFF34D399),
            ladderRung = Color(0xFFD1FAE5),
            snakeStroke = Color(0xFFFB7185),
            snakeGlow = Color(0xFF0F1322),
            accent = Color(0xFFF59E0B),
        )
    }
} else {
    when (artStyle) {
        "cyber" -> UlarBoardPalette(
            boardBg = Color(0xFFE2E8F0),
            evenTile = Color(0xFFFFFFFF),
            oddTile = Color(0xFFEFF6FF),
            finishTile = Color(0xFFCCFBF1),
            tileBorder = Color(0xFFCBD5E1),
            tileNumber = Color(0xFF0F172A),
            ladderStroke = Color(0xFF0284C7),
            ladderRung = Color(0xFF0369A1),
            snakeStroke = Color(0xFFE11D48),
            snakeGlow = Color(0xFFFFFFFF),
            accent = Color(0xFF0284C7),
        )
        "mistis" -> UlarBoardPalette(
            boardBg = Color(0xFFE2E8F0),
            evenTile = Color(0xFFFFFFFF),
            oddTile = Color(0xFFF5F3FF),
            finishTile = Color(0xFFEDE9FE),
            tileBorder = Color(0xFFCBD5E1),
            tileNumber = Color(0xFF0F172A),
            ladderStroke = Color(0xFF7C3AED),
            ladderRung = Color(0xFF5B21B6),
            snakeStroke = Color(0xFFE11D48),
            snakeGlow = Color(0xFFFFFFFF),
            accent = Color(0xFF7C3AED),
        )
        else -> UlarBoardPalette(
            boardBg = Color(0xFFE2E8F0),
            evenTile = Color(0xFFFFFFFF),
            oddTile = Color(0xFFF1F5F9),
            finishTile = Color(0xFFFEF3C7),
            tileBorder = Color(0xFFCBD5E1),
            tileNumber = Color(0xFF0F172A),
            ladderStroke = Color(0xFF059669),
            ladderRung = Color(0xFF047857),
            snakeStroke = Color(0xFFE11D48),
            snakeGlow = Color(0xFFFFFFFF),
            accent = Color(0xFFD97706),
        )
    }
}

private fun ularTileGridCoord(tile: Int): Pair<Int, Int> {
    val safe = tile.coerceIn(1, 100)
    val zero = safe - 1
    val rowFromBottom = zero / 10
    val colRaw = zero % 10
    val col = if (rowFromBottom % 2 == 0) colRaw else 9 - colRaw
    val rowFromTop = 9 - rowFromBottom
    return col to rowFromTop
}

private fun ularGridToTile(col: Int, rowFromTop: Int): Int {
    val safeCol = col.coerceIn(0, 9)
    val safeRow = rowFromTop.coerceIn(0, 9)
    val rowFromBottom = 9 - safeRow
    val colRaw = if (rowFromBottom % 2 == 0) safeCol else 9 - safeCol
    return (rowFromBottom * 10 + colRaw + 1).coerceIn(1, 100)
}

private fun ularTileCenterNorm(tile: Int): Offset {
    val (c, r) = ularTileGridCoord(tile)
    return Offset((c + 0.5f) / 10f, (r + 0.5f) / 10f)
}

private fun ularEvaluateSnakeNorm(
    fromTile: Int,
    toTile: Int,
    snakeIdx: Int,
    t: Float,
): Offset {
    val clamped = t.coerceIn(0f, 1f)
    val head = ularTileCenterNorm(fromTile)
    val tail = ularTileCenterNorm(toTile)
    val dx = tail.x - head.x
    val dy = tail.y - head.y
    val len = hypot(dx, dy).coerceAtLeast(0.001f)
    val sway = (if (snakeIdx % 2 == 0) 1f else -1f) * 0.042f
    val c1x = head.x + dx * 0.25f + (-dy / len) * sway
    val c1y = head.y + dy * 0.25f + (dx / len) * sway
    val c2x = head.x + dx * 0.75f - (-dy / len) * sway
    val c2y = head.y + dy * 0.75f - (dx / len) * sway
    val u = 1f - clamped
    val x = u * u * u * head.x +
        3f * u * u * clamped * c1x +
        3f * u * clamped * clamped * c2x +
        clamped * clamped * clamped * tail.x
    val y = u * u * u * head.y +
        3f * u * u * clamped * c1y +
        3f * u * clamped * clamped * c2y +
        clamped * clamped * clamped * tail.y
    return Offset(x, y)
}

private fun ularBuildHopTiles(
    fromTile: Int,
    dice: Int,
    bonus: Int,
    exactFinishBounce: Boolean,
): List<Int> {
    val totalSteps = (dice + bonus.coerceAtLeast(0)).coerceAtLeast(1)
    val hops = mutableListOf<Int>()
    var cursor = fromTile.coerceIn(1, 100)
    var direction = 1
    for (i in 0 until totalSteps) {
        if (cursor == 100 && exactFinishBounce) {
            direction = -1
        }
        val next = cursor + direction
        if (next >= 100) {
            cursor = 100
            hops.add(cursor)
            if (!exactFinishBounce) break
        } else if (next < 1) {
            cursor = 1
            hops.add(cursor)
        } else {
            cursor = next
            hops.add(cursor)
        }
    }
    return hops
}

@Composable
fun UlarTanggaRoomScreen(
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

    if (room.status == "lobby" || room.ularTanggaState == null) {
        UlarTanggaLobbyView(
            snapshot = snapshot,
            myUid = myUid,
            activeSeatUid = activeSeatUid,
            isHost = isHost,
            uiState = uiState,
            controller = controller,
        )
        return
    }

    val state = room.ularTanggaState
    val catalog = uiState.packCatalog
    val scenario = catalog.ularScenarios[state.scenarioId]
    val myHero = state.heroesByUid[activeSeatUid]
    val myBag = secret?.ularBag ?: emptyList()

    val isMyTurn = room.status == "playing" && state.currentTurnUid == activeSeatUid
    val turnInOwned = room.status == "playing" && state.currentTurnUid in ownedSeatUids
    val turnOwnerSeatName = snapshot.players.firstOrNull { it.uid == state.currentTurnUid }?.displayName
        ?: state.currentTurnName
    val artStyle = scenario?.artStyle ?: when (state.scenarioId) {
        "distrik_neon" -> "cyber"
        "pasar_mistis" -> "mistis"
        else -> "nusantara"
    }
    val diceRollKey = state.lastRoll?.let { r ->
        if (r.rollSeq > 0) "seq:${r.rollSeq}:${r.uid}"
        else "${r.uid}:${r.dice}:${r.bonus}:${r.fromTile}:${r.toTile}"
    }.orEmpty()

    var zoomFollow by remember { mutableStateOf(false) }
    var inspectedTile by remember { mutableStateOf<Int?>(null) }
    var showSkillSheet by remember { mutableStateOf(false) }
    var showBagSheet by remember { mutableStateOf(false) }
    var showLogSheet by remember { mutableStateOf(false) }
    var isBoardAnimating by remember { mutableStateOf(false) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        // Slim 1-Row Status Header Strip
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(14.dp))
                .background(YukColors.SurfaceCard)
                .border(1.dp, YukColors.BorderStrong, RoundedCornerShape(14.dp))
                .padding(horizontal = 12.dp, vertical = 10.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = scenario?.name ?: state.scenarioId,
                        color = YukColors.TextPrimary,
                        fontSize = 14.sp,
                        fontWeight = FontWeight.ExtraBold,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                    Text(
                        text = "Giliran #${state.turnNumber} · Mode ${state.boardMode.uppercase()}",
                        color = YukColors.TextMuted,
                        fontSize = 11.sp,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
                YukPillTag(
                    text = when {
                        room.status == "round_end" -> "SELESAI"
                        isMyTurn -> "GILIRANMU"
                        else -> state.currentTurnName
                    },
                    bgColor = when {
                        room.status == "round_end" -> YukColors.Emerald.copy(alpha = 0.14f)
                        isMyTurn -> YukColors.Amber
                        else -> YukColors.SurfaceElevated
                    },
                    textColor = when {
                        room.status == "round_end" -> YukColors.Emerald
                        isMyTurn && room.status == "playing" -> YukColors.OnAmber
                        else -> YukColors.TextPrimary
                    },
                )
            }

            if (turnInOwned && !isMyTurn) {
                StatusBanner(
                    text = "Giliran kursi Oper HP: $turnOwnerSeatName. Ketuk nama kursi di atas untuk ganti layar.",
                    isError = false,
                )
            }
        }

        // Unified Board Card: Top Controls + Unobstructed 100-Tile Board + Docked Command Cockpit
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(16.dp))
                .background(YukColors.SurfaceCard)
                .border(1.dp, YukColors.BorderStrong, RoundedCornerShape(16.dp))
                .padding(10.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = "Papan 100 Petak · Ketuk petak untuk detail",
                    color = YukColors.TextMuted,
                    fontSize = 11.sp,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                    modifier = Modifier.weight(1f),
                )
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    OutlinedButton(
                        onClick = { showLogSheet = true },
                        modifier = Modifier.height(34.dp),
                        shape = RoundedCornerShape(8.dp),
                        contentPadding = PaddingValues(horizontal = 8.dp),
                    ) {
                        Text("Log", color = YukColors.TextSecondary, fontSize = 11.sp)
                    }
                    OutlinedButton(
                        onClick = { zoomFollow = !zoomFollow },
                        modifier = Modifier.height(34.dp),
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

            UlarTanggaBoardCanvas(
                state = state,
                scenario = scenario,
                zoomFollow = zoomFollow,
                onTileTapped = { tile -> inspectedTile = tile },
                onAnimationActiveChanged = { isBoardAnimating = it },
                modifier = Modifier
                    .fillMaxWidth()
                    .aspectRatio(1f),
            )

            // Docked In-Board Command Cockpit (Zero-Scroll Active Turns)
            when {
                room.status == "round_end" -> {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(14.dp))
                            .background(YukColors.Emerald.copy(alpha = 0.14f))
                            .border(1.5.dp, YukColors.Emerald, RoundedCornerShape(14.dp))
                            .padding(12.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            Icon(Icons.Rounded.EmojiEvents, contentDescription = null, tint = YukColors.Amber, modifier = Modifier.size(20.dp))
                            Text(
                                text = "Petualangan Selesai!",
                                color = YukColors.Emerald,
                                fontSize = 15.sp,
                                fontWeight = FontWeight.ExtraBold,
                            )
                        }
                        Text(
                            text = room.lastRoundResult?.reason
                                ?: "${state.winnerName ?: "Petualang"} mencapai Petak 100 lebih dulu!",
                            color = YukColors.TextPrimary,
                            fontSize = 12.sp,
                        )
                        if (isHost) {
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                Button(
                                    onClick = { controller.dispatchAction("startUlarTanggaRound") },
                                    enabled = !uiState.actionPending,
                                    modifier = Modifier
                                        .weight(1f)
                                        .height(46.dp),
                                    shape = RoundedCornerShape(11.dp),
                                    colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
                                ) {
                                    Icon(Icons.Rounded.Refresh, contentDescription = null, modifier = Modifier.size(16.dp))
                                    Spacer(modifier = Modifier.size(6.dp))
                                    Text("Main Lagi", fontWeight = FontWeight.Bold)
                                }
                                OutlinedButton(
                                    onClick = { controller.dispatchAction("returnUlarTanggaToLobby") },
                                    enabled = !uiState.actionPending,
                                    modifier = Modifier
                                        .weight(1f)
                                        .height(46.dp),
                                    shape = RoundedCornerShape(11.dp),
                                ) {
                                    Text("Ke Lobi", color = YukColors.TextPrimary, fontWeight = FontWeight.Bold)
                                }
                            }
                        }
                    }
                }

                !isBoardAnimating && room.status == "playing" && state.phase == "encounter" && state.activeEncounter != null -> {
                    val enc = state.activeEncounter
                    val currentHero = state.heroesByUid[state.currentTurnUid]
                    val encounterIsBot = state.currentTurnUid.startsWith("bot_")
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(14.dp))
                            .background(if (enc.type == "monster") YukColors.Rose.copy(alpha = 0.14f) else YukColors.Cyan.copy(alpha = 0.14f))
                            .border(
                                1.5.dp,
                                if (enc.type == "monster") YukColors.Rose else YukColors.Cyan,
                                RoundedCornerShape(14.dp),
                            )
                            .padding(12.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        if (enc.type == "monster") {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                            ) {
                                Icon(Icons.Rounded.LocalPolice, contentDescription = null, tint = YukColors.Rose, modifier = Modifier.size(18.dp))
                                Text(
                                    text = "Monster #${enc.tile}: ${enc.monsterName ?: "Penjaga"}",
                                    color = YukColors.Rose,
                                    fontSize = 13.sp,
                                    fontWeight = FontWeight.ExtraBold,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                )
                            }
                            if (!enc.monsterFlavor.isNullOrBlank()) {
                                Text(text = enc.monsterFlavor, color = YukColors.TextSecondary, fontSize = 11.sp, lineHeight = 15.sp)
                            }
                            Text(
                                text = "Kekuatan: ${enc.monsterPower ?: 4} · Risiko: -${enc.monsterDamage ?: 3} HP · Hadiah: +${enc.monsterRewardGold ?: 20}G",
                                color = YukColors.AmberSoft,
                                fontSize = 11.sp,
                                fontWeight = FontWeight.SemiBold,
                            )
                            if (isMyTurn) {
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Button(
                                        onClick = { controller.dispatchUlarEncounter(activeSeatUid, "attack") },
                                        enabled = !uiState.actionPending,
                                        modifier = Modifier
                                            .weight(1.1f)
                                            .height(46.dp),
                                        shape = RoundedCornerShape(11.dp),
                                        colors = ButtonDefaults.buttonColors(containerColor = YukColors.Rose, contentColor = YukColors.OnRose),
                                    ) {
                                        Text("Lawan (1-6 + Bonus)", fontWeight = FontWeight.Bold, fontSize = 12.sp, maxLines = 1)
                                    }
                                    OutlinedButton(
                                        onClick = { controller.dispatchUlarEncounter(activeSeatUid, "skip") },
                                        enabled = !uiState.actionPending,
                                        modifier = Modifier
                                            .weight(0.7f)
                                            .height(46.dp),
                                        shape = RoundedCornerShape(11.dp),
                                    ) {
                                        Text("Hindari (-1)", color = YukColors.TextSecondary, fontSize = 12.sp, maxLines = 1)
                                    }
                                }
                            } else {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                                ) {
                                    if (encounterIsBot) {
                                        Icon(Icons.Rounded.SportsEsports, contentDescription = null, tint = YukColors.Cyan, modifier = Modifier.size(14.dp))
                                    }
                                    Text(
                                        text = if (encounterIsBot) "${state.currentTurnName} (Bot AI) menghadapi monster..." else "Menunggu ${state.currentTurnName} menyelesaikan pertarungan...",
                                        color = if (encounterIsBot) YukColors.Cyan else YukColors.TextMuted,
                                        fontSize = 11.sp,
                                        fontWeight = FontWeight.SemiBold,
                                    )
                                }
                            }
                        } else {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                                    modifier = Modifier.weight(1f),
                                ) {
                                    Icon(Icons.Rounded.Storefront, contentDescription = null, tint = YukColors.Cyan, modifier = Modifier.size(18.dp))
                                    Text(
                                        text = "${scenario?.merchantLabel ?: "Kedai Keliling"} #${enc.tile}",
                                        color = YukColors.Cyan,
                                        fontSize = 13.sp,
                                        fontWeight = FontWeight.ExtraBold,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis,
                                    )
                                }
                                Text(
                                    text = "${currentHero?.gold ?: 0}G",
                                    color = YukColors.AmberSoft,
                                    fontSize = 12.sp,
                                    fontWeight = FontWeight.ExtraBold,
                                )
                            }
                            if (isMyTurn) {
                                val heroGold = currentHero?.gold ?: 0
                                YukMainPhase2bMeta.ULAR_ITEM_ORDER.forEach { itemId ->
                                    val itemMeta = catalog.ularItems[itemId]
                                    val fallbackDesc = YukMainPhase2bMeta.ULAR_ITEM_DESCRIPTIONS[itemId]?.first.orEmpty()
                                    val price = itemMeta?.price ?: 25
                                    val name = itemMeta?.name ?: itemId
                                    val canBuy = heroGold >= price && myBag.size < 5 && !uiState.actionPending
                                    Row(
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .clip(RoundedCornerShape(10.dp))
                                            .background(YukColors.BgDeep)
                                            .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(10.dp))
                                            .padding(horizontal = 10.dp, vertical = 6.dp),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                                    ) {
                                        Column(modifier = Modifier.weight(1f)) {
                                            Text(name, color = YukColors.TextPrimary, fontSize = 12.sp, fontWeight = FontWeight.Bold, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                            Text(
                                                text = itemMeta?.description?.ifBlank { fallbackDesc } ?: fallbackDesc,
                                                color = YukColors.TextMuted,
                                                fontSize = 10.sp,
                                                maxLines = 1,
                                                overflow = TextOverflow.Ellipsis,
                                            )
                                        }
                                        Button(
                                            onClick = { controller.dispatchUlarEncounter(activeSeatUid, "buy", itemId) },
                                            enabled = canBuy,
                                            modifier = Modifier.height(44.dp),
                                            shape = RoundedCornerShape(9.dp),
                                            contentPadding = PaddingValues(horizontal = 12.dp),
                                            colors = ButtonDefaults.buttonColors(
                                                containerColor = YukColors.Cyan,
                                                contentColor = YukColors.OnCyan,
                                            ),
                                        ) {
                                            Text("${price}G", fontSize = 11.sp, fontWeight = FontWeight.ExtraBold)
                                        }
                                    }
                                }
                                OutlinedButton(
                                    onClick = { controller.dispatchUlarEncounter(activeSeatUid, "skip") },
                                    enabled = !uiState.actionPending,
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .height(44.dp),
                                    shape = RoundedCornerShape(10.dp),
                                ) {
                                    Text("Lewati Belanja", color = YukColors.TextSecondary, fontWeight = FontWeight.Bold)
                                }
                            } else {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                                ) {
                                    if (encounterIsBot) {
                                        Icon(Icons.Rounded.SportsEsports, contentDescription = null, tint = YukColors.Cyan, modifier = Modifier.size(14.dp))
                                    }
                                    Text(
                                        text = if (encounterIsBot) "${state.currentTurnName} (Bot AI) melihat kedai..." else "Menunggu ${state.currentTurnName} memilih belanjaan...",
                                        color = if (encounterIsBot) YukColors.Cyan else YukColors.TextMuted,
                                        fontSize = 11.sp,
                                        fontWeight = FontWeight.SemiBold,
                                    )
                                }
                            }
                        }
                    }
                }

                else -> {
                    // Active Roll Stage + Last Roll Summary + Turn Command Bar docked right under the board
                    Column(
                        modifier = Modifier.fillMaxWidth(),
                        verticalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        UlarDice3DStage(
                            value = state.lastRoll?.dice,
                            bonus = state.lastRoll?.bonus ?: 0,
                            rollKey = diceRollKey,
                            rollerName = state.lastRoll?.displayName,
                            artStyle = artStyle,
                            compact = true,
                        )

                        state.lastRoll?.let { roll ->
                            Text(
                                text = roll.summary.ifBlank {
                                    "${roll.displayName} melempar dadu ${roll.dice} (+${roll.bonus}) dari #${roll.fromTile} ke #${roll.toTile}"
                                },
                                color = YukColors.AmberSoft,
                                fontSize = 11.sp,
                                lineHeight = 15.sp,
                                maxLines = 2,
                                overflow = TextOverflow.Ellipsis,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clip(RoundedCornerShape(8.dp))
                                    .background(YukColors.BgDeep)
                                    .padding(horizontal = 9.dp, vertical = 5.dp),
                            )
                        }

                        if (room.status == "playing" && state.phase == "turn_action") {
                            val currentIsBot = state.currentTurnUid.startsWith("bot_")
                            if (!isBoardAnimating && isMyTurn && myHero != null) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.spacedBy(7.dp),
                                ) {
                                    Button(
                                        onClick = { controller.dispatchUlarRoll(activeSeatUid) },
                                        enabled = !uiState.actionPending,
                                        modifier = Modifier
                                            .weight(1.35f)
                                            .height(46.dp),
                                        shape = RoundedCornerShape(11.dp),
                                        colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
                                    ) {
                                        Icon(Icons.Rounded.Casino, contentDescription = null, modifier = Modifier.size(18.dp))
                                        Spacer(modifier = Modifier.size(5.dp))
                                        Text(
                                            text = "Lempar Dadu",
                                            fontWeight = FontWeight.ExtraBold,
                                            fontSize = 13.sp,
                                            maxLines = 1,
                                        )
                                    }
                                    OutlinedButton(
                                        onClick = { showSkillSheet = true },
                                        enabled = !state.usedSkillThisTurn && myHero.skillCooldown == 0 && !uiState.actionPending,
                                        modifier = Modifier
                                            .weight(0.85f)
                                            .height(46.dp),
                                        shape = RoundedCornerShape(11.dp),
                                        contentPadding = PaddingValues(horizontal = 6.dp),
                                    ) {
                                        Icon(Icons.Rounded.Bolt, contentDescription = null, tint = YukColors.Violet, modifier = Modifier.size(15.dp))
                                        Spacer(modifier = Modifier.size(3.dp))
                                        Text(
                                            text = if (myHero.skillCooldown > 0) "CD ${myHero.skillCooldown}" else "Skill",
                                            color = YukColors.TextPrimary,
                                            fontSize = 12.sp,
                                            fontWeight = FontWeight.Bold,
                                            maxLines = 1,
                                        )
                                    }
                                    OutlinedButton(
                                        onClick = { showBagSheet = true },
                                        enabled = myBag.isNotEmpty(),
                                        modifier = Modifier
                                            .weight(0.85f)
                                            .height(46.dp),
                                        shape = RoundedCornerShape(11.dp),
                                        contentPadding = PaddingValues(horizontal = 6.dp),
                                    ) {
                                        Icon(Icons.Rounded.Backpack, contentDescription = null, tint = YukColors.Cyan, modifier = Modifier.size(15.dp))
                                        Spacer(modifier = Modifier.size(3.dp))
                                        Text(
                                            text = "Tas (${myBag.size})",
                                            color = YukColors.Cyan,
                                            fontSize = 12.sp,
                                            fontWeight = FontWeight.Bold,
                                            maxLines = 1,
                                        )
                                    }
                                }
                            } else {
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .clip(RoundedCornerShape(10.dp))
                                        .background(YukColors.BgDeep)
                                        .border(
                                            1.dp,
                                            if (!isBoardAnimating && currentIsBot) YukColors.Cyan.copy(alpha = 0.45f) else YukColors.BorderSubtle,
                                            RoundedCornerShape(10.dp),
                                        )
                                        .padding(horizontal = 10.dp, vertical = 10.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                                ) {
                                    if (!isBoardAnimating && currentIsBot) {
                                        Icon(Icons.Rounded.SportsEsports, contentDescription = null, tint = YukColors.Cyan, modifier = Modifier.size(15.dp))
                                    }
                                    Text(
                                        text = when {
                                            isBoardAnimating -> "${state.lastRoll?.displayName ?: "Petualang"} melangkah di papan..."
                                            currentIsBot -> "${state.currentTurnName} (Bot AI) berpikir..."
                                            else -> "Menunggu ${state.currentTurnName} melempar dadu..."
                                        },
                                        color = if (!isBoardAnimating && currentIsBot) YukColors.Cyan else YukColors.TextMuted,
                                        fontSize = 12.sp,
                                        fontWeight = FontWeight.Bold,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis,
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }

        // Compact My Hero Summary Strip (below the Board Cockpit)
        myHero?.let { hero ->
            val heroMeta = catalog.ularHeroClasses[hero.heroClass]
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(14.dp))
                    .background(YukColors.SurfaceCard)
                    .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(14.dp))
                    .padding(horizontal = 12.dp, vertical = 10.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Row(
                    modifier = Modifier.weight(1f),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    UlarHeroStandeePreview(
                        heroClass = hero.heroClass,
                        avatarColorHex = hero.avatarColor,
                        artStyle = artStyle,
                        size = 40.dp,
                    )
                    Column {
                        Text(
                            text = "${hero.displayName} (${heroMeta?.name ?: hero.heroClass})",
                            color = YukColors.TextPrimary,
                            fontSize = 13.sp,
                            fontWeight = FontWeight.ExtraBold,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                        )
                        Text(
                            text = "Petak #${hero.tile} · ${hero.gold}G · KO: ${hero.koCount}",
                            color = YukColors.TextMuted,
                            fontSize = 11.sp,
                        )
                    }
                }
                Row(horizontalArrangement = Arrangement.spacedBy(5.dp)) {
                    YukPillTag(
                        text = "${hero.hp}/${hero.maxHp} HP",
                        bgColor = YukColors.Rose.copy(alpha = 0.14f),
                        textColor = YukColors.Rose,
                    )
                    if (hero.shielded) {
                        YukPillTag(
                            text = "Perisai",
                            bgColor = YukColors.Cyan.copy(alpha = 0.14f),
                            textColor = YukColors.Cyan,
                        )
                    }
                    if (hero.bonusSteps > 0) {
                        YukPillTag(
                            text = "+${hero.bonusSteps}",
                            bgColor = YukColors.Emerald.copy(alpha = 0.14f),
                            textColor = YukColors.Emerald,
                        )
                    }
                }
            }
        }

        // All Heroes Roster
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
                text = "Petualang di Papan (${state.turnOrder.size})",
                color = YukColors.TextPrimary,
                fontSize = 14.sp,
                fontWeight = FontWeight.Bold,
            )
            state.turnOrder.forEach { uid ->
                val h = state.heroesByUid[uid] ?: return@forEach
                val active = uid == state.currentTurnUid && room.status == "playing"
                val classMeta = catalog.ularHeroClasses[h.heroClass]
                val isBot = uid.startsWith("bot_")
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(10.dp))
                        .background(YukColors.BgDeep)
                        .border(
                            1.dp,
                            if (active) YukColors.Amber else YukColors.BorderSubtle,
                            RoundedCornerShape(10.dp),
                        )
                        .padding(horizontal = 10.dp, vertical = 8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    UlarHeroStandeePreview(
                        heroClass = h.heroClass,
                        avatarColorHex = h.avatarColor,
                        artStyle = artStyle,
                        size = 34.dp,
                    )
                    Column(modifier = Modifier.weight(1f)) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(5.dp),
                        ) {
                            Text(
                                text = "${h.displayName} (${classMeta?.name ?: h.heroClass})",
                                color = YukColors.TextPrimary,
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
                            text = "HP ${h.hp}/${h.maxHp} · ${h.gold}G · Tas ${h.bagCount}",
                            color = YukColors.TextMuted,
                            fontSize = 11.sp,
                        )
                    }
                    YukPillTag(
                        text = "#${h.tile}",
                        bgColor = if (active) YukColors.Amber else YukColors.SurfaceElevated,
                        textColor = if (active) YukColors.OnAmber else YukColors.AmberSoft,
                    )
                }
            }
        }
    }

    if (showSkillSheet && myHero != null) {
        UlarSkillBottomSheet(
            hero = myHero,
            state = state,
            catalog = catalog,
            isBusy = uiState.actionPending,
            onActivate = { targetUid ->
                showSkillSheet = false
                controller.dispatchUlarSkill(activeSeatUid, targetUid)
            },
            onDismiss = { showSkillSheet = false },
        )
    }

    if (showBagSheet && myHero != null) {
        UlarBagBottomSheet(
            hero = myHero,
            bag = myBag,
            state = state,
            catalog = catalog,
            canUse = isMyTurn && state.phase == "turn_action" && !state.usedItemThisTurn && !uiState.actionPending,
            onUseItem = { itemId, targetUid ->
                showBagSheet = false
                controller.dispatchUlarItem(activeSeatUid, itemId, targetUid)
            },
            onDismiss = { showBagSheet = false },
        )
    }

    if (showLogSheet) {
        UlarEventLogSheet(
            events = state.eventLog,
            onDismiss = { showLogSheet = false },
        )
    }

    inspectedTile?.let { tileNum ->
        UlarTileInspectorSheet(
            tile = tileNum,
            state = state,
            scenario = scenario,
            onDismiss = { inspectedTile = null },
        )
    }
}

@Composable
internal fun UlarTanggaBoardCanvas(
    state: UlarTanggaStateItem,
    scenario: UlarScenarioMetaItem?,
    zoomFollow: Boolean,
    onTileTapped: ((Int) -> Unit)? = null,
    onAnimationActiveChanged: ((Boolean) -> Unit)? = null,
    modifier: Modifier = Modifier,
) {
    val artStyle = scenario?.artStyle ?: when (state.scenarioId) {
        "distrik_neon" -> "cyber"
        "pasar_mistis" -> "mistis"
        else -> "nusantara"
    }
    val yukPalette = LocalYukColors.current
    val palette = ularPaletteForStyle(artStyle, yukPalette.isDark)

    val snakes = remember(scenario, state.boardMode) {
        if (scenario == null) emptyList()
        else if (state.boardMode == "brutal") scenario.snakesStandard + scenario.snakesBrutalExtra
        else scenario.snakesStandard
    }
    val ladders = scenario?.ladders ?: emptyList()

    val rollSig = state.lastRoll?.let { r ->
        if (r.rollSeq > 0) "seq:${r.rollSeq}:${r.uid}"
        else "${r.uid}:${r.dice}:${r.bonus}:${r.fromTile}:${r.toTile}"
    }.orEmpty()

    // Smooth 60fps XY hop, ladder climb, and cubic Bezier snake slide choreography
    var animActorUid by remember { mutableStateOf<String?>(null) }
    var animXNorm by remember { mutableFloatStateOf(0.05f) }
    var animYNorm by remember { mutableFloatStateOf(0.95f) }
    var animHopArc by remember { mutableFloatStateOf(0f) }
    var animTiltDeg by remember { mutableFloatStateOf(0f) }
    var animScale by remember { mutableFloatStateOf(1f) }
    var lastHandledRollSig by remember { mutableStateOf(rollSig) }
    val latestOnAnimActiveChanged by rememberUpdatedState(onAnimationActiveChanged)

    LaunchedEffect(rollSig) {
        val roll = state.lastRoll
        if (roll == null || rollSig.isBlank()) {
            lastHandledRollSig = ""
            latestOnAnimActiveChanged?.invoke(false)
            return@LaunchedEffect
        }
        if (lastHandledRollSig == rollSig) return@LaunchedEffect
        lastHandledRollSig = rollSig

        latestOnAnimActiveChanged?.invoke(true)
        try {
            // Wait for the 3D die primary bounce impact before hopping the hero pawn
            delay(460L)

            val hopTiles = ularBuildHopTiles(
                fromTile = roll.fromTile,
                dice = roll.dice,
                bonus = roll.bonus,
                exactFinishBounce = state.exactFinishBounce,
            )
            if (hopTiles.isEmpty()) return@LaunchedEffect

            animActorUid = roll.uid
            var prevCoord = ularTileCenterNorm(roll.fromTile)
            animXNorm = prevCoord.x
            animYNorm = prevCoord.y

            val hopDurationMs = if (hopTiles.size > 6) 100f else 125f
            hopTiles.forEachIndexed { stepIdx, nextTile ->
                val targetCoord = ularTileCenterNorm(nextTile)
                val tiltSign = if (stepIdx % 2 == 0) 1f else -1f
                val startNanos = withFrameNanos { it }
                while (true) {
                    val nowNanos = withFrameNanos { it }
                    val t = ((nowNanos - startNanos) / 1_000_000f / hopDurationMs).coerceIn(0f, 1f)
                    val smooth = t * t * (3f - 2f * t)
                    val arc = sin(t * PI).toFloat()
                    animXNorm = prevCoord.x + (targetCoord.x - prevCoord.x) * smooth
                    animYNorm = prevCoord.y + (targetCoord.y - prevCoord.y) * smooth
                    animHopArc = arc
                    animTiltDeg = tiltSign * arc * 7f
                    animScale = 1f + arc * 0.14f
                    if (t >= 1f) break
                }
                prevCoord = targetCoord
            }

            val rawLanding = hopTiles.last()
            val ladderMatch = ladders.firstOrNull { it.from == rawLanding && it.to == roll.toTile }
            val snakeMatchIdx = snakes.indexOfFirst { it.from == rawLanding && it.to == roll.toTile }

            if (ladderMatch != null) {
                val endCoord = ularTileCenterNorm(ladderMatch.to)
                val startNanos = withFrameNanos { it }
                while (true) {
                    val nowNanos = withFrameNanos { it }
                    val t = ((nowNanos - startNanos) / 1_000_000f / 460f).coerceIn(0f, 1f)
                    val ease = 1f - (1f - t).pow(2.5f)
                    animXNorm = prevCoord.x + (endCoord.x - prevCoord.x) * ease
                    animYNorm = prevCoord.y + (endCoord.y - prevCoord.y) * ease
                    animHopArc = sin(t * PI).toFloat() * 0.7f
                    animTiltDeg = sin(t * PI * 3f).toFloat() * 4f
                    animScale = 1.08f
                    if (t >= 1f) break
                }
            } else if (snakeMatchIdx >= 0) {
                val startNanos = withFrameNanos { it }
                while (true) {
                    val nowNanos = withFrameNanos { it }
                    val t = ((nowNanos - startNanos) / 1_000_000f / 600f).coerceIn(0f, 1f)
                    val ease = 1f - (1f - t).pow(2.5f)
                    val pt = ularEvaluateSnakeNorm(rawLanding, roll.toTile, snakeMatchIdx, ease)
                    animXNorm = pt.x
                    animYNorm = pt.y
                    animHopArc = 0.2f * (1f - t)
                    animTiltDeg = sin(t * PI * 4f).toFloat() * 9f
                    animScale = 0.96f
                    if (t >= 1f) break
                }
            } else if (roll.toTile != rawLanding) {
                val endCoord = ularTileCenterNorm(roll.toTile)
                val startNanos = withFrameNanos { it }
                while (true) {
                    val nowNanos = withFrameNanos { it }
                    val t = ((nowNanos - startNanos) / 1_000_000f / 260f).coerceIn(0f, 1f)
                    val smooth = t * t * (3f - 2f * t)
                    val arc = sin(t * PI).toFloat()
                    animXNorm = prevCoord.x + (endCoord.x - prevCoord.x) * smooth
                    animYNorm = prevCoord.y + (endCoord.y - prevCoord.y) * smooth
                    animHopArc = arc
                    animTiltDeg = 0f
                    animScale = 1f + arc * 0.1f
                    if (t >= 1f) break
                }
            }
        } finally {
            animHopArc = 0f
            animTiltDeg = 0f
            animScale = 1f
            animActorUid = null
            latestOnAnimActiveChanged?.invoke(false)
        }
    }

    val focusHero = state.heroesByUid[state.currentTurnUid]
    val targetFocusCoord = if (animActorUid != null) {
        Offset(animXNorm, animYNorm)
    } else {
        ularTileCenterNorm(focusHero?.tile ?: 1)
    }
    val focusXNorm by animateFloatAsState(
        targetValue = targetFocusCoord.x,
        animationSpec = tween(if (animActorUid != null) 60 else 280),
        label = "ularFocusX",
    )
    val focusYNorm by animateFloatAsState(
        targetValue = targetFocusCoord.y,
        animationSpec = tween(if (animActorUid != null) 60 else 280),
        label = "ularFocusY",
    )
    val scaleAnim by animateFloatAsState(
        targetValue = if (zoomFollow) 2.0f else 1.0f,
        animationSpec = tween(320),
        label = "ularZoomScale",
    )

    val latestScale by rememberUpdatedState(scaleAnim)
    val latestFocusX by rememberUpdatedState(focusXNorm)
    val latestFocusY by rememberUpdatedState(focusYNorm)
    val latestOnTileTapped by rememberUpdatedState(onTileTapped)

    val numPaint = remember {
        Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            textAlign = Paint.Align.LEFT
        }
    }
    val tokenPaint = remember {
        Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            textAlign = Paint.Align.CENTER
            color = android.graphics.Color.WHITE
        }
    }

    Canvas(
        modifier = modifier
            .clip(RoundedCornerShape(12.dp))
            .background(palette.boardBg)
            .border(1.5.dp, palette.accent.copy(alpha = 0.4f), RoundedCornerShape(12.dp))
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
                            val boardX = ((offset.x - w * 0.5f - tx) / s + w * 0.5f).coerceIn(0f, w - 1f)
                            val boardY = ((offset.y - h * 0.5f - ty) / s + h * 0.5f).coerceIn(0f, h - 1f)
                            val col = ((boardX / w) * 10f).toInt().coerceIn(0, 9)
                            val row = ((boardY / h) * 10f).toInt().coerceIn(0, 9)
                            latestOnTileTapped?.invoke(ularGridToTile(col, row))
                        }
                    }
                } else Modifier
            ),
    ) {
        val w = size.width
        val h = size.height
        val cellW = w / 10f
        val cellH = h / 10f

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

        // 1. Tiles
        val chestSet = scenario?.chestTiles?.toSet() ?: emptySet()
        val monsterSet = scenario?.monsterTiles?.toSet() ?: emptySet()
        val shopSet = scenario?.shopTiles?.toSet() ?: emptySet()

        numPaint.textSize = cellH * 0.24f
        for (tile in 1..100) {
            val (col, row) = ularTileGridCoord(tile)
            val left = col * cellW
            val top = row * cellH
            val isEven = (col + row) % 2 == 0
            val fill = when {
                tile == 100 -> palette.finishTile
                isEven -> palette.evenTile
                else -> palette.oddTile
            }
            drawRect(
                color = fill,
                topLeft = Offset(left, top),
                size = Size(cellW, cellH),
            )
            drawRect(
                color = palette.tileBorder.copy(alpha = 0.55f),
                topLeft = Offset(left, top),
                size = Size(cellW, cellH),
                style = Stroke(width = 1f),
            )

            numPaint.color = palette.tileNumber.copy(alpha = if (tile == 100) 1f else 0.86f).toArgb()
            drawContext.canvas.nativeCanvas.drawText(
                tile.toString(),
                left + cellW * 0.10f,
                top + cellH * 0.28f,
                numPaint,
            )

            // Special tile badge bottom-right
            val markerColor = when (tile) {
                100 -> yukPalette.AmberSoft
                in chestSet -> yukPalette.GoldAccent
                in monsterSet -> yukPalette.Rose
                in shopSet -> yukPalette.Cyan
                else -> null
            }
            if (markerColor != null) {
                drawCircle(
                    color = markerColor.copy(alpha = 0.85f),
                    radius = cellW * 0.11f,
                    center = Offset(left + cellW * 0.78f, top + cellH * 0.78f),
                )
            }
        }

        fun tileCenter(tile: Int): Offset {
            val (c, r) = ularTileGridCoord(tile)
            return Offset((c + 0.5f) * cellW, (r + 0.5f) * cellH)
        }

        // 2. Ladders (rails + rungs)
        ladders.forEach { link ->
            val start = tileCenter(link.from)
            val end = tileCenter(link.to)
            val dx = end.x - start.x
            val dy = end.y - start.y
            val len = hypot(dx, dy).coerceAtLeast(1f)
            val nx = (-dy / len) * (cellW * 0.13f)
            val ny = (dx / len) * (cellW * 0.13f)

            drawLine(
                color = palette.ladderStroke.copy(alpha = 0.85f),
                start = Offset(start.x + nx, start.y + ny),
                end = Offset(end.x + nx, end.y + ny),
                strokeWidth = cellW * 0.06f,
                cap = StrokeCap.Round,
            )
            drawLine(
                color = palette.ladderStroke.copy(alpha = 0.85f),
                start = Offset(start.x - nx, start.y - ny),
                end = Offset(end.x - nx, end.y - ny),
                strokeWidth = cellW * 0.06f,
                cap = StrokeCap.Round,
            )
            val steps = (len / (cellW * 0.38f)).toInt().coerceIn(3, 12)
            for (s in 1 until steps) {
                val t = s.toFloat() / steps.toFloat()
                val px = start.x + dx * t
                val py = start.y + dy * t
                drawLine(
                    color = palette.ladderRung.copy(alpha = 0.9f),
                    start = Offset(px + nx, py + ny),
                    end = Offset(px - nx, py - ny),
                    strokeWidth = cellW * 0.045f,
                    cap = StrokeCap.Round,
                )
            }
        }

        // 3. Snakes (cubic Bezier)
        snakes.forEachIndexed { idx, link ->
            val head = tileCenter(link.from)
            val tail = tileCenter(link.to)
            val dx = tail.x - head.x
            val dy = tail.y - head.y
            val len = hypot(dx, dy).coerceAtLeast(1f)
            val sway = (if (idx % 2 == 0) 1f else -1f) * (cellW * 0.42f)
            val c1x = head.x + dx * 0.25f + (-dy / len) * sway
            val c1y = head.y + dy * 0.25f + (dx / len) * sway
            val c2x = head.x + dx * 0.75f - (-dy / len) * sway
            val c2y = head.y + dy * 0.75f - (dx / len) * sway

            val path = Path().apply {
                moveTo(head.x, head.y)
                cubicTo(c1x, c1y, c2x, c2y, tail.x, tail.y)
            }
            drawPath(
                path = path,
                color = palette.snakeGlow.copy(alpha = 0.55f),
                style = Stroke(width = cellW * 0.14f, cap = StrokeCap.Round),
            )
            drawPath(
                path = path,
                color = palette.snakeStroke.copy(alpha = 0.9f),
                style = Stroke(width = cellW * 0.075f, cap = StrokeCap.Round),
            )
            drawCircle(
                color = palette.snakeStroke,
                radius = cellW * 0.13f,
                center = head,
            )
        }

        // 4. Static Clustered Hero Standees + Moving Standee On Top
        val staticByTile = LinkedHashMap<Int, MutableList<UlarHeroStateItem>>()
        var movingHero: UlarHeroStateItem? = null
        state.turnOrder.forEach { uid ->
            val h = state.heroesByUid[uid] ?: return@forEach
            if (animActorUid == uid) {
                movingHero = h
            } else {
                staticByTile.getOrPut(h.tile) { mutableListOf() }.add(h)
            }
        }

        staticByTile.forEach { (tileNum, group) ->
            val base = tileCenter(tileNum)
            val total = group.size
            val standeeSize = cellW * (if (total <= 1) 0.78f else 0.60f)
            group.forEachIndexed { idx, hero ->
                val (dx, dy) = if (total <= 1) {
                    0f to 0f
                } else {
                    val angle = (idx.toFloat() / total.toFloat()) * PI * 2.0 - PI / 2.0
                    val rad = cellW * (if (total <= 4) 0.22f else 0.26f)
                    (cos(angle).toFloat() * rad) to (sin(angle).toFloat() * rad * 0.72f)
                }
                val isCurrent = hero.uid == state.currentTurnUid
                val standeeBmp = NativePawnArtRenderer.getUlarStandee(
                    heroClass = hero.heroClass,
                    avatarColorHex = hero.avatarColor,
                    artStyle = artStyle,
                )
                drawBoardPawnStandee(
                    bitmap = standeeBmp,
                    centerX = base.x + dx,
                    baseY = base.y + cellH * 0.34f + dy,
                    standeeSize = standeeSize,
                    accentColor = parseHexColor(hero.avatarColor, yukPalette.Amber),
                    initial = hero.displayName.trim().take(1).uppercase().ifEmpty { "H" },
                    badgePaint = tokenPaint,
                    isCurrentTurn = isCurrent,
                    hopHeightPx = if (isCurrent) cellH * 0.04f else 0f,
                    hopScale = if (isCurrent) 1.05f else 1f,
                    shielded = hero.shielded,
                )
            }
        }

        movingHero?.let { hero ->
            val standeeBmp = NativePawnArtRenderer.getUlarStandee(
                heroClass = hero.heroClass,
                avatarColorHex = hero.avatarColor,
                artStyle = artStyle,
            )
            drawBoardPawnStandee(
                bitmap = standeeBmp,
                centerX = animXNorm * w,
                baseY = animYNorm * h + cellH * 0.34f,
                standeeSize = cellW * 0.80f,
                accentColor = parseHexColor(hero.avatarColor, yukPalette.Amber),
                initial = hero.displayName.trim().take(1).uppercase().ifEmpty { "H" },
                badgePaint = tokenPaint,
                isCurrentTurn = true,
                hopHeightPx = animHopArc * cellH * 0.42f,
                hopTiltDeg = animTiltDeg,
                hopScale = animScale,
                shielded = hero.shielded,
            )
        }

        drawContext.canvas.restore()
    }
}

@Composable
private fun UlarTanggaLobbyView(
    snapshot: RoomSnapshot,
    myUid: String,
    activeSeatUid: String,
    isHost: Boolean,
    uiState: NativeSessionUiState,
    controller: NativeSessionController,
) {
    val room = snapshot.room
    val catalog = uiState.packCatalog
    val settings = room.ularTanggaSettings ?: UlarTanggaSettingsItem()
    val mySelectedClass = settings.classSelectionByUid[activeSeatUid] ?: "acak"
    val canStart = snapshot.players.count { !it.isBrb } >= 2

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(14.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        // Scenario & Board Mode Config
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
                Text(
                    text = "Pengaturan Papan Petualangan",
                    color = YukColors.TextPrimary,
                    fontSize = 15.sp,
                    fontWeight = FontWeight.ExtraBold,
                )
            }

            Text("Pilih Skenario Papan", color = YukColors.TextSecondary, fontSize = 12.sp, fontWeight = FontWeight.Bold)
            YukMainPhase2bMeta.ULAR_SCENARIO_ORDER.forEach { scId ->
                val sc = catalog.ularScenarios[scId]
                val meta = YukMainPhase2bMeta.ULAR_SCENARIO_META[scId]
                val selected = settings.scenarioId == scId
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(12.dp))
                        .background(if (selected) YukColors.AmberSoft.copy(alpha = 0.14f) else YukColors.BgDeep)
                        .border(1.5.dp, if (selected) YukColors.Amber else YukColors.BorderSubtle, RoundedCornerShape(12.dp))
                        .clickable(enabled = isHost && !uiState.actionPending) {
                            controller.dispatchAction(
                                "updateUlarTanggaSettings",
                                JSONObject().put("scenarioId", scId),
                            )
                        }
                        .padding(10.dp),
                    verticalArrangement = Arrangement.spacedBy(4.dp),
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text(
                            text = sc?.name ?: scId,
                            color = YukColors.TextPrimary,
                            fontSize = 13.sp,
                            fontWeight = FontWeight.Bold,
                        )
                        if (selected) {
                            YukPillTag("Dipilih", YukColors.Amber, YukColors.OnAmber)
                        }
                    }
                    Text(
                        text = meta?.third ?: sc?.prologue.orEmpty(),
                        color = YukColors.TextMuted,
                        fontSize = 11.sp,
                        lineHeight = 16.sp,
                    )
                }
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                listOf("standar" to "Mode Standar", "brutal" to "Mode Brutal").forEach { (mode, label) ->
                    val active = settings.boardMode == mode
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .clip(RoundedCornerShape(10.dp))
                            .background(if (active) YukColors.Amber else YukColors.BgDeep)
                            .border(1.dp, if (active) YukColors.Amber else YukColors.BorderStrong, RoundedCornerShape(10.dp))
                            .clickable(enabled = isHost && !uiState.actionPending) {
                                controller.dispatchAction(
                                    "updateUlarTanggaSettings",
                                    JSONObject().put("boardMode", mode),
                                )
                            }
                            .padding(vertical = 10.dp),
                        contentAlignment = Alignment.Center,
                    ) {
                        Text(
                            text = label,
                            color = if (active) YukColors.OnAmber else YukColors.TextSecondary,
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
                    Text("Mantul di Petak 100", color = YukColors.TextPrimary, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                    Text("Angka dadu berlebih memantul mundur dari puncak", color = YukColors.TextMuted, fontSize = 11.sp)
                }
                Switch(
                    checked = settings.exactFinishBounce,
                    onCheckedChange = { checked ->
                        if (isHost) {
                            controller.dispatchAction(
                                "updateUlarTanggaSettings",
                                JSONObject().put("exactFinishBounce", checked),
                            )
                        }
                    },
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
        }

        // Player Class Selection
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
                text = "Pilih Kelas Hero untuk Kursi Aktif",
                color = YukColors.TextPrimary,
                fontSize = 14.sp,
                fontWeight = FontWeight.Bold,
            )

            val lobbyArtStyle = catalog.ularScenarios[settings.scenarioId]?.artStyle ?: "nusantara"
            val classOptions = listOf("acak") + YukMainPhase2bMeta.ULAR_HERO_ORDER
            classOptions.forEach { classId ->
                val selected = mySelectedClass == classId
                val meta = catalog.ularHeroClasses[classId]
                val extra = YukMainPhase2bMeta.ULAR_HERO_CLASS_DESCRIPTIONS[classId]
                val title = if (classId == "acak") "Acak Otomatis" else "${meta?.name ?: classId} (${meta?.maxHp ?: 12} HP)"
                val desc = if (classId == "acak") "Sistem memilihkan kelas acak saat permainan dimulai." else "${meta?.skillName ?: "Skill"}: ${extra?.first.orEmpty()}"
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(10.dp))
                        .background(if (selected) YukColors.Cyan.copy(alpha = 0.14f) else YukColors.BgDeep)
                        .border(1.5.dp, if (selected) YukColors.Cyan else YukColors.BorderSubtle, RoundedCornerShape(10.dp))
                        .clickable(enabled = !uiState.actionPending) {
                            controller.dispatchAction(
                                "selectUlarTanggaClass",
                                JSONObject().put("actAsUid", activeSeatUid).put("heroClass", classId),
                            )
                        }
                        .padding(horizontal = 12.dp, vertical = 9.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    if (classId == "acak") {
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
                        UlarHeroStandeePreview(
                            heroClass = classId,
                            avatarColorHex = meta?.accentHex ?: extra?.third ?: "#F59E0B",
                            artStyle = lobbyArtStyle,
                            size = 42.dp,
                        )
                    }
                    Column(modifier = Modifier.weight(1f)) {
                        Text(title, color = YukColors.TextPrimary, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        Text(desc, color = YukColors.TextMuted, fontSize = 11.sp, lineHeight = 15.sp)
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
                onClick = { controller.dispatchAction("startUlarTanggaRound") },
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
                    text = if (canStart) "Mulai Petualangan" else "Minimal 2 Pemain Aktif",
                    fontSize = 15.sp,
                    fontWeight = FontWeight.ExtraBold,
                )
            }
        } else {
            StatusBanner(text = "Menunggu Host memulai petualangan Ular Tangga RP...", isError = false)
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun UlarSkillBottomSheet(
    hero: UlarHeroStateItem,
    state: UlarTanggaStateItem,
    catalog: GamePackCatalog,
    isBusy: Boolean,
    onActivate: (String?) -> Unit,
    onDismiss: () -> Unit,
) {
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    val meta = catalog.ularHeroClasses[hero.heroClass]
    val fallback = YukMainPhase2bMeta.ULAR_HERO_CLASS_DESCRIPTIONS[hero.heroClass]
    val needsTarget = meta?.needsTarget ?: (fallback?.second ?: false)
    val opponents = state.turnOrder.filter { it != hero.uid }.mapNotNull { state.heroesByUid[it] }
    var targetUid by remember { mutableStateOf<String?>(opponents.firstOrNull()?.uid) }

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
                .padding(bottom = 24.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Text(meta?.skillName ?: "Skill Hero", fontSize = 17.sp, fontWeight = FontWeight.ExtraBold)
            Text(fallback?.first ?: meta?.skillDescription.orEmpty(), color = YukColors.TextSecondary, fontSize = 13.sp)

            if (needsTarget && opponents.isNotEmpty()) {
                Text("Pilih Target (opsional untuk Ksatria/Pencuri/Penyihir: atau kosongkan untuk gerak sendiri):", color = YukColors.TextMuted, fontSize = 11.sp)
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    OutlinedButton(
                        onClick = { targetUid = null },
                        shape = RoundedCornerShape(10.dp),
                    ) {
                        Text(if (targetUid == null) "Diri Sendiri ✓" else "Diri Sendiri", fontSize = 11.sp)
                    }
                    opponents.take(3).forEach { opp ->
                        val active = targetUid == opp.uid
                        Box(
                            modifier = Modifier
                                .clip(RoundedCornerShape(10.dp))
                                .background(if (active) YukColors.Rose else YukColors.BgDeep)
                                .border(1.dp, if (active) YukColors.Rose else YukColors.BorderStrong, RoundedCornerShape(10.dp))
                                .clickable { targetUid = opp.uid }
                                .padding(horizontal = 10.dp, vertical = 8.dp),
                        ) {
                            Text(
                                text = "${opp.displayName} (#${opp.tile})",
                                color = if (active) YukColors.OnRose else YukColors.TextSecondary,
                                fontSize = 11.sp,
                                fontWeight = FontWeight.Bold,
                            )
                        }
                    }
                }
            }

            Button(
                onClick = { onActivate(targetUid) },
                enabled = !isBusy,
                modifier = Modifier
                    .fillMaxWidth()
                    .height(48.dp),
                shape = RoundedCornerShape(12.dp),
                colors = ButtonDefaults.buttonColors(containerColor = YukColors.Violet, contentColor = YukColors.OnViolet),
            ) {
                Text("Aktifkan Skill", fontWeight = FontWeight.ExtraBold)
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun UlarBagBottomSheet(
    hero: UlarHeroStateItem,
    bag: List<String>,
    state: UlarTanggaStateItem,
    catalog: GamePackCatalog,
    canUse: Boolean,
    onUseItem: (String, String?) -> Unit,
    onDismiss: () -> Unit,
) {
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    val opponents = state.turnOrder.filter { it != hero.uid }.mapNotNull { state.heroesByUid[it] }
    var targetUid by remember { mutableStateOf(opponents.firstOrNull()?.uid) }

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
                Text("Tas Rahasia (${bag.size}/5)", fontSize = 17.sp, fontWeight = FontWeight.ExtraBold)
                IconButton(onClick = onDismiss) {
                    Icon(Icons.Rounded.Close, contentDescription = "Tutup", tint = YukColors.TextMuted)
                }
            }

            if (opponents.isNotEmpty()) {
                Text("Target jika memakai Bom Ular / Gulungan Tukar:", color = YukColors.TextMuted, fontSize = 11.sp)
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    opponents.forEach { opp ->
                        val active = targetUid == opp.uid
                        Box(
                            modifier = Modifier
                                .clip(RoundedCornerShape(8.dp))
                                .background(if (active) YukColors.Cyan else YukColors.BgDeep)
                                .border(1.dp, if (active) YukColors.Cyan else YukColors.BorderStrong, RoundedCornerShape(8.dp))
                                .clickable { targetUid = opp.uid }
                                .padding(horizontal = 10.dp, vertical = 6.dp),
                        ) {
                            Text(
                                text = "${opp.displayName} (#${opp.tile})",
                                color = if (active) YukColors.OnCyan else YukColors.TextSecondary,
                                fontSize = 11.sp,
                                fontWeight = FontWeight.Bold,
                            )
                        }
                    }
                }
            }

            if (bag.isEmpty()) {
                Text("Tas kosong.", color = YukColors.TextMuted, fontSize = 13.sp)
            } else {
                bag.forEachIndexed { idx, itemId ->
                    val meta = catalog.ularItems[itemId]
                    val fallback = YukMainPhase2bMeta.ULAR_ITEM_DESCRIPTIONS[itemId]
                    val needsTarget = meta?.needsTarget ?: (fallback?.second ?: false)
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(12.dp))
                            .background(YukColors.BgDeep)
                            .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(12.dp))
                            .padding(12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text("${idx + 1}. ${meta?.name ?: itemId}", color = YukColors.TextPrimary, fontSize = 13.sp, fontWeight = FontWeight.Bold)
                            Text(fallback?.first ?: meta?.description.orEmpty(), color = YukColors.TextMuted, fontSize = 11.sp)
                        }
                        Button(
                            onClick = { onUseItem(itemId, if (needsTarget) targetUid else null) },
                            enabled = canUse && (!needsTarget || targetUid != null),
                            modifier = Modifier.height(38.dp),
                            shape = RoundedCornerShape(10.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
                        ) {
                            Text("Pakai", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun UlarTileInspectorSheet(
    tile: Int,
    state: UlarTanggaStateItem,
    scenario: UlarScenarioMetaItem?,
    onDismiss: () -> Unit,
) {
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    val ladder = scenario?.ladders?.firstOrNull { it.from == tile }
    val allSnakes = if (scenario == null) emptyList()
    else if (state.boardMode == "brutal") scenario.snakesStandard + scenario.snakesBrutalExtra
    else scenario.snakesStandard
    val snake = allSnakes.firstOrNull { it.from == tile }
    val occupants = state.turnOrder.mapNotNull { state.heroesByUid[it] }.filter { it.tile == tile }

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
            Text("Info Petak #$tile", fontSize = 18.sp, fontWeight = FontWeight.ExtraBold)
            val tags = buildList {
                if (tile == 1) add("Titik Start")
                if (tile == 100) add("Puncak Petak 100 (Finish)")
                if (ladder != null) add("${scenario?.ladderLabel ?: "Tangga"}: Naik ke #$ladder".let { "${scenario?.ladderLabel ?: "Tangga"}: Naik ke #${ladder.to}" })
                if (snake != null) add("${scenario?.snakeLabel ?: "Sarang Ular"}: Turun ke #${snake.to}")
                if (scenario != null && tile in scenario.chestTiles) add("Peti Harta (+Koin Emas)")
                if (scenario != null && tile in scenario.monsterTiles) add("Sarang Monster Penjaga")
                if (scenario != null && tile in scenario.shopTiles) add("${scenario.merchantLabel} (Belanja Item)")
            }
            if (tags.isEmpty()) {
                Text("Petak perjalanan biasa.", color = YukColors.TextMuted, fontSize = 13.sp)
            } else {
                tags.forEach { tag ->
                    Text("* $tag", color = YukColors.Cyan, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                }
            }
            if (occupants.isNotEmpty()) {
                Text("Petualang di petak ini:", color = YukColors.TextSecondary, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                occupants.forEach { h ->
                    Text("- ${h.displayName} (HP ${h.hp}/${h.maxHp}, ${h.gold}G)", color = YukColors.AmberSoft, fontSize = 12.sp)
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun UlarEventLogSheet(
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
            Text("Catatan Petualangan", fontSize = 17.sp, fontWeight = FontWeight.ExtraBold)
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
