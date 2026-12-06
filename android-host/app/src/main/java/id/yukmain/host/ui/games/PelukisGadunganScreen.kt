package id.yukmain.host.ui.games

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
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
import androidx.compose.material.icons.rounded.Brush
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.Gavel
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material.icons.rounded.SkipNext
import androidx.compose.material.icons.rounded.Visibility
import androidx.compose.material.icons.rounded.VisibilityOff
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import id.yukmain.host.client.CustomDrawingPromptInput
import id.yukmain.host.client.LukisanStrokeItem
import id.yukmain.host.client.NativeSessionController
import id.yukmain.host.client.NativeSessionUiState
import id.yukmain.host.client.PlayerSecretItem
import id.yukmain.host.client.RoomSnapshot
import id.yukmain.host.ui.LightYukColors
import id.yukmain.host.ui.LobbyPlayersSection
import id.yukmain.host.ui.StatusBanner
import id.yukmain.host.ui.YukColors
import id.yukmain.host.ui.YukPillTag
import id.yukmain.host.ui.parseHexColor
import id.yukmain.host.ui.yukMainTextFieldColors
import org.json.JSONArray
import org.json.JSONObject
import kotlin.math.hypot
import kotlin.math.roundToInt

private val PELUKIS_PACK_OPTIONS = listOf(
    "kuliner" to "Kuliner Nusantara",
    "tongkrongan" to "Tongkrongan & Kota",
    "hewan_alam" to "Hewan & Alam",
    "aktivitas" to "Profesi & Aksi",
    "benda" to "Benda Sehari-Hari",
)

@Composable
fun PelukisGadunganRoomScreen(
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

    if (room.status == "lobby" || room.lukisanState == null) {
        PelukisGadunganLobbyView(snapshot, myUid, activeSeatUid, isHost, uiState, controller)
        return
    }

    val lukisan = room.lukisanState
    var wordVisible by remember(room.currentRoundId, activeSeatUid) { mutableStateOf(false) }
    val draftPoints = remember(room.currentRoundId, lukisan.strokeRound, lukisan.currentTurnIndex, activeSeatUid) {
        mutableStateListOf<Int>()
    }
    var selectedSuspectUid by remember(room.currentRoundId, activeSeatUid) { mutableStateOf<String?>(null) }
    var guessWordText by remember(room.currentRoundId) { mutableStateOf("") }

    val isMyTurn = lukisan.phase == "drawing" && lukisan.currentTurnUid == activeSeatUid
    val turnInOwnedSeats = lukisan.currentTurnUid in ownedSeatUids
    val hasVoted = activeSeatUid in lukisan.submittedVoteUids
    val isParticipant = activeSeatUid in lukisan.turnOrder
    val myInkColor = parseHexColor(
        secret?.playerInkColor ?: lukisan.turnColorsByUid[activeSeatUid],
        YukColors.Rose,
    )

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        // Phase Header
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(16.dp))
                .background(YukColors.SurfaceCard)
                .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(16.dp))
                .padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                YukPillTag("Ronde #${room.roundNumber} | Pelukis Gadungan", YukColors.SurfaceElevated, YukColors.AmberSoft)
                YukPillTag(
                    when (lukisan.phase) {
                        "drawing" -> "Putaran ${lukisan.strokeRound}/${lukisan.totalStrokeRounds}"
                        "voting" -> "Fase Voting"
                        "gadungan_guess" -> "Tebakan Terakhir"
                        else -> "Hasil Ronde"
                    },
                    YukColors.Cyan.copy(alpha = 0.14f),
                    YukColors.Cyan,
                )
            }
            Text(
                text = "Tema Kanvas: ${lukisan.category}",
                color = YukColors.TextPrimary,
                fontSize = 15.sp,
                fontWeight = FontWeight.Bold,
            )
            if (lukisan.phase == "drawing") {
                Text(
                    text = if (isMyTurn) "Giliranmu menggambar 1 garis kontinu sekarang!" else "Menunggu goresan dari ${lukisan.currentTurnName}...",
                    color = if (isMyTurn) YukColors.EmeraldLight else YukColors.TextSecondary,
                    fontSize = 13.sp,
                    fontWeight = if (isMyTurn) FontWeight.Bold else FontWeight.Normal,
                )
            }
        }

        // Round End Banner
        if (room.status == "round_end" && room.lastRoundResult != null) {
            val res = room.lastRoundResult
            val pelukisWon = res.winnerTeam == "pelukis"
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(16.dp))
                    .background(if (pelukisWon) YukColors.Emerald.copy(alpha = 0.12f) else YukColors.Rose.copy(alpha = 0.12f))
                    .border(1.5.dp, if (pelukisWon) YukColors.Emerald else YukColors.Rose, RoundedCornerShape(16.dp))
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Text(
                    text = if (pelukisWon) "PELUKIS ASLI MENANG!" else "PELUKIS GADUNGAN MENANG!",
                    color = if (pelukisWon) YukColors.Emerald else YukColors.Rose,
                    fontSize = 16.sp,
                    fontWeight = FontWeight.ExtraBold,
                )
                Text(text = res.reason, color = YukColors.TextSecondary, fontSize = 13.sp, lineHeight = 19.sp)
                Text(
                    text = "Tema: ${lukisan.category} | Kata Rahasia: ${lukisan.revealedWord ?: res.drawingWord ?: res.locationName}",
                    color = YukColors.AmberSoft,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Bold,
                )
                if (lukisan.gadunganNames.isNotEmpty()) {
                    Text(
                        text = "Pelukis Gadungan: ${lukisan.gadunganNames.joinToString(", ")}",
                        color = YukColors.RoseLight,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold,
                    )
                }
                if (!lukisan.guessedWord.isNullOrBlank()) {
                    Text(
                        text = "Tebakan Gadungan: ${lukisan.guessedWord}",
                        color = YukColors.Cyan,
                        fontSize = 12.sp,
                    )
                }
                if (lukisan.voteTally.isNotEmpty()) {
                    val breakdown = lukisan.turnOrder.mapNotNull { uid ->
                        val votes = lukisan.voteTally[uid] ?: 0
                        if (votes > 0) "${lukisan.turnNamesByUid[uid] ?: uid}: $votes" else null
                    }.joinToString(" | ")
                    if (breakdown.isNotEmpty()) {
                        Text(text = "Suara: $breakdown", color = YukColors.TextMuted, fontSize = 11.sp)
                    }
                }
                if (isHost) {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(top = 4.dp)) {
                        Button(
                            onClick = { controller.dispatchAction("startPelukisRound") },
                            enabled = !uiState.actionPending,
                            modifier = Modifier.weight(1f).height(46.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
                        ) {
                            Text("Ronde Berikutnya", fontWeight = FontWeight.Bold)
                        }
                        OutlinedButton(
                            onClick = { controller.dispatchAction("returnPelukisToLobby") },
                            enabled = !uiState.actionPending,
                            modifier = Modifier.height(46.dp),
                        ) {
                            Text("Ke Lobi", color = YukColors.TextPrimary)
                        }
                    }
                }
            }
        }

        // Private Secret Card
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
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Box(modifier = Modifier.size(12.dp).clip(CircleShape).background(myInkColor))
                    Text("Kartu Rahasiamu", color = YukColors.TextMuted, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                }
                OutlinedButton(
                    onClick = { wordVisible = !wordVisible },
                    modifier = Modifier.height(34.dp),
                    contentPadding = PaddingValues(horizontal = 10.dp),
                ) {
                    Icon(
                        if (wordVisible) Icons.Rounded.VisibilityOff else Icons.Rounded.Visibility,
                        contentDescription = null,
                        modifier = Modifier.size(15.dp),
                    )
                    Spacer(modifier = Modifier.size(4.dp))
                    Text(if (wordVisible) "Tutup" else "Lihat", fontSize = 11.sp)
                }
            }
            if (!wordVisible) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(12.dp))
                        .background(YukColors.BgDeep)
                        .clickable { wordVisible = true }
                        .padding(14.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    Icon(Icons.Rounded.Lock, contentDescription = null, tint = YukColors.Amber)
                    Text("Ketuk untuk melihat Kata Rahasia & peranmu", color = YukColors.TextSecondary, fontSize = 13.sp)
                }
            } else if (secret == null) {
                Text("Kamu menjadi penonton pada ronde ini.", color = YukColors.TextMuted, fontSize = 12.sp)
            } else if (secret.isGadungan) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(12.dp))
                        .background(YukColors.Rose.copy(alpha = 0.14f))
                        .border(1.dp, YukColors.Rose, RoundedCornerShape(12.dp))
                        .padding(14.dp),
                    verticalArrangement = Arrangement.spacedBy(4.dp),
                ) {
                    Text("KAMU ADALAH PELUKIS GADUNGAN", color = YukColors.Rose, fontSize = 15.sp, fontWeight = FontWeight.ExtraBold)
                    Text("Tema: ${secret.drawingCategory ?: lukisan.category}", color = YukColors.TextPrimary, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                    Text(
                        "Amati goresan pemain lain dan buat garis yang nyambung dengan tema tanpa ketahuan!",
                        color = YukColors.TextSecondary,
                        fontSize = 12.sp,
                    )
                }
            } else {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(12.dp))
                        .background(YukColors.Emerald.copy(alpha = 0.12f))
                        .border(1.dp, YukColors.Emerald, RoundedCornerShape(12.dp))
                        .padding(14.dp),
                    verticalArrangement = Arrangement.spacedBy(4.dp),
                ) {
                    Text("PELUKIS ASLI", color = YukColors.Emerald, fontSize = 11.sp, fontWeight = FontWeight.ExtraBold)
                    Text(secret.drawingWord ?: "-", color = YukColors.TextPrimary, fontSize = 20.sp, fontWeight = FontWeight.ExtraBold)
                    Text("Tema: ${secret.drawingCategory ?: lukisan.category}", color = YukColors.TextSecondary, fontSize = 12.sp)
                }
            }
        }

        // Turn Order Chips
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(16.dp))
                .background(YukColors.SurfaceCard)
                .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(16.dp))
                .padding(12.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            Text("Urutan Giliran & Warna Tinta", color = YukColors.TextPrimary, fontSize = 13.sp, fontWeight = FontWeight.Bold)
            lukisan.turnOrder.forEachIndexed { idx, uid ->
                val name = lukisan.turnNamesByUid[uid] ?: uid
                val color = parseHexColor(lukisan.turnColorsByUid[uid], YukColors.Cyan)
                val active = lukisan.phase == "drawing" && lukisan.currentTurnUid == uid
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(10.dp))
                        .background(if (active) YukColors.SurfaceElevated else YukColors.BgDeep)
                        .border(1.dp, if (active) YukColors.Amber else YukColors.BorderSubtle, RoundedCornerShape(10.dp))
                        .padding(horizontal = 10.dp, vertical = 7.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Box(modifier = Modifier.size(12.dp).clip(CircleShape).background(color))
                        Text(
                            text = "${idx + 1}. $name",
                            color = if (active) YukColors.TextPrimary else YukColors.TextSecondary,
                            fontSize = 12.sp,
                            fontWeight = if (active) FontWeight.Bold else FontWeight.Medium,
                        )
                    }
                    if (active) {
                        YukPillTag("Menggambar", YukColors.Amber, YukColors.OnAmber)
                    } else if (uid in lukisan.submittedVoteUids && lukisan.phase == "voting") {
                        YukPillTag("Sudah Vote", YukColors.Emerald.copy(alpha = 0.14f), YukColors.Emerald)
                    }
                }
            }
        }

        // Collaborative Drawing Canvas
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(16.dp))
                .background(YukColors.SurfaceCard)
                .border(1.dp, if (isMyTurn) YukColors.Amber else YukColors.BorderSubtle, RoundedCornerShape(16.dp))
                .padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    Icon(Icons.Rounded.Brush, contentDescription = null, tint = YukColors.Amber, modifier = Modifier.size(18.dp))
                    Text("Kanvas Bersama", color = YukColors.TextPrimary, fontSize = 14.sp, fontWeight = FontWeight.Bold)
                }
                Text("${lukisan.strokes.size} goresan", color = YukColors.TextMuted, fontSize = 11.sp)
            }

            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .aspectRatio(1f)
                    .clip(RoundedCornerShape(14.dp))
                    .background(Color(0xFFFAF6F8))
                    .border(2.dp, if (isMyTurn) myInkColor else YukColors.BorderStrong, RoundedCornerShape(14.dp))
                    .pointerInput(isMyTurn, lukisan.currentTurnIndex, lukisan.strokeRound) {
                        if (!isMyTurn) return@pointerInput
                        awaitEachGesture {
                            val down = awaitFirstDown(requireUnconsumed = false)
                            if (size.width <= 0 || size.height <= 0) return@awaitEachGesture
                            down.consume()
                            draftPoints.clear()
                            var lastX = ((down.position.x / size.width) * 1000f).roundToInt().coerceIn(0, 1000)
                            var lastY = ((down.position.y / size.height) * 1000f).roundToInt().coerceIn(0, 1000)
                            draftPoints.add(lastX)
                            draftPoints.add(lastY)
                            while (true) {
                                val event = awaitPointerEvent()
                                val change = event.changes.firstOrNull { it.id == down.id } ?: event.changes.firstOrNull() ?: break
                                change.consume()
                                if (!change.pressed) {
                                    val endX = ((change.position.x / size.width) * 1000f).roundToInt().coerceIn(0, 1000)
                                    val endY = ((change.position.y / size.height) * 1000f).roundToInt().coerceIn(0, 1000)
                                    if (endX != lastX || endY != lastY) {
                                        draftPoints.add(endX)
                                        draftPoints.add(endY)
                                    } else if (draftPoints.size == 2) {
                                        draftPoints.add((lastX + 3).coerceAtMost(1000))
                                        draftPoints.add((lastY + 3).coerceAtMost(1000))
                                    }
                                    break
                                }
                                val nx = ((change.position.x / size.width) * 1000f).roundToInt().coerceIn(0, 1000)
                                val ny = ((change.position.y / size.height) * 1000f).roundToInt().coerceIn(0, 1000)
                                val dist = hypot((nx - lastX).toDouble(), (ny - lastY).toDouble())
                                if (dist >= 8.0) {
                                    draftPoints.add(nx)
                                    draftPoints.add(ny)
                                    lastX = nx
                                    lastY = ny
                                }
                            }
                        }
                    },
            ) {
                Canvas(modifier = Modifier.fillMaxSize()) {
                    val gridStep = 100f
                    var gx = gridStep
                    while (gx < 1000f) {
                        val px = (gx / 1000f) * size.width
                        val py = (gx / 1000f) * size.height
                        drawLine(Color(0x2864748B), Offset(px, 0f), Offset(px, size.height), strokeWidth = 1f)
                        drawLine(Color(0x2864748B), Offset(0f, py), Offset(size.width, py), strokeWidth = 1f)
                        gx += gridStep
                    }

                    fun drawNormalizedStroke(points: List<Int>, color: Color, strokeWidthPx: Float) {
                        if (points.size < 4) return
                        val path = Path()
                        val x0 = (points[0] / 1000f) * size.width
                        val y0 = (points[1] / 1000f) * size.height
                        path.moveTo(x0, y0)
                        var idx = 2
                        while (idx + 1 < points.size) {
                            val px = (points[idx] / 1000f) * size.width
                            val py = (points[idx + 1] / 1000f) * size.height
                            path.lineTo(px, py)
                            idx += 2
                        }
                        drawPath(
                            path = path,
                            color = color,
                            style = Stroke(width = strokeWidthPx, cap = StrokeCap.Round, join = StrokeJoin.Round),
                        )
                    }

                    lukisan.strokes.forEach { st: LukisanStrokeItem ->
                        drawNormalizedStroke(
                            points = st.points,
                            color = parseHexColor(st.color, LightYukColors.Rose),
                            strokeWidthPx = (size.width * 0.014f).coerceIn(5f, 14f),
                        )
                    }

                    if (draftPoints.size >= 4) {
                        drawNormalizedStroke(
                            points = draftPoints,
                            color = myInkColor,
                            strokeWidthPx = (size.width * 0.016f).coerceIn(6f, 16f),
                        )
                    }
                }

                if (lukisan.strokes.isEmpty() && draftPoints.isEmpty()) {
                    Text(
                        text = if (isMyTurn) "Tarik jari di sini untuk 1 garis kontinu" else "Belum ada goresan di kanvas",
                        color = LightYukColors.TextMuted,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.SemiBold,
                        textAlign = TextAlign.Center,
                        modifier = Modifier.align(Alignment.Center).padding(16.dp),
                    )
                }
            }

            if (isMyTurn) {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                    OutlinedButton(
                        onClick = { draftPoints.clear() },
                        enabled = draftPoints.isNotEmpty() && !uiState.actionPending,
                        modifier = Modifier.height(48.dp),
                        shape = RoundedCornerShape(12.dp),
                    ) {
                        Icon(Icons.Rounded.Refresh, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(modifier = Modifier.size(4.dp))
                        Text("Ulangi")
                    }
                    Button(
                        onClick = {
                            val arr = JSONArray()
                            draftPoints.forEach { arr.put(it) }
                            controller.dispatchAction(
                                "submitPelukisStroke",
                                JSONObject().put("points", arr).put("actAsUid", activeSeatUid),
                            )
                        },
                        enabled = draftPoints.size >= 4 && !uiState.actionPending,
                        modifier = Modifier.weight(1f).height(48.dp),
                        shape = RoundedCornerShape(12.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = YukColors.Emerald, contentColor = YukColors.OnEmerald),
                    ) {
                        Icon(Icons.Rounded.Check, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(modifier = Modifier.size(6.dp))
                        Text("Kirim Goresan", fontWeight = FontWeight.Bold)
                    }
                }
            }

            if (lukisan.phase == "drawing" && (isHost || turnInOwnedSeats)) {
                OutlinedButton(
                    onClick = {
                        controller.dispatchAction(
                            "skipPelukisTurn",
                            JSONObject().put("action", "skip").put("actAsUid", if (turnInOwnedSeats) lukisan.currentTurnUid else activeSeatUid),
                        )
                    },
                    enabled = !uiState.actionPending,
                    modifier = Modifier.fillMaxWidth().height(44.dp),
                    shape = RoundedCornerShape(10.dp),
                ) {
                    Icon(Icons.Rounded.SkipNext, contentDescription = null, tint = YukColors.TextMuted, modifier = Modifier.size(16.dp))
                    Spacer(modifier = Modifier.size(6.dp))
                    Text("Lewati Giliran ${lukisan.currentTurnName}", color = YukColors.TextSecondary, fontSize = 12.sp)
                }
            }
        }

        // Phase 2: Voting Suspect
        if (lukisan.phase == "voting") {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(16.dp))
                    .background(YukColors.SurfaceCard)
                    .border(1.5.dp, YukColors.Amber, RoundedCornerShape(16.dp))
                    .padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Icon(Icons.Rounded.Gavel, contentDescription = null, tint = YukColors.Amber)
                    Text("Tebak Pelukis Gadungan!", color = YukColors.TextPrimary, fontSize = 15.sp, fontWeight = FontWeight.Bold)
                }
                Text(
                    text = "Suara masuk: ${lukisan.submittedVoteUids.size}/${lukisan.turnOrder.size}",
                    color = YukColors.TextMuted,
                    fontSize = 12.sp,
                )

                if (!isParticipant) {
                    StatusBanner("Kamu tidak ikut voting pada ronde ini.", isError = false)
                } else if (hasVoted) {
                    StatusBanner("Suaramu sudah terkunci! Menunggu pemain lain...", isError = false)
                } else {
                    lukisan.turnOrder.filter { it != activeSeatUid }.forEach { targetUid ->
                        val targetName = lukisan.turnNamesByUid[targetUid] ?: targetUid
                        val inkColor = parseHexColor(lukisan.turnColorsByUid[targetUid], YukColors.Cyan)
                        val selected = selectedSuspectUid == targetUid
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(12.dp))
                                .background(if (selected) YukColors.Amber.copy(alpha = 0.14f) else YukColors.BgDeep)
                                .border(1.5.dp, if (selected) YukColors.Amber else YukColors.BorderStrong, RoundedCornerShape(12.dp))
                                .clickable { selectedSuspectUid = targetUid }
                                .padding(horizontal = 12.dp, vertical = 11.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween,
                        ) {
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                Box(modifier = Modifier.size(12.dp).clip(CircleShape).background(inkColor))
                                Text(targetName, color = YukColors.TextPrimary, fontSize = 14.sp, fontWeight = FontWeight.Bold)
                            }
                            if (selected) {
                                Icon(Icons.Rounded.Check, contentDescription = null, tint = YukColors.Amber)
                            }
                        }
                    }

                    Button(
                        onClick = {
                            val target = selectedSuspectUid ?: return@Button
                            controller.dispatchAction(
                                "castPelukisVote",
                                JSONObject().put("targetUid", target).put("actAsUid", activeSeatUid),
                            )
                        },
                        enabled = selectedSuspectUid != null && !uiState.actionPending,
                        modifier = Modifier.fillMaxWidth().height(48.dp),
                        shape = RoundedCornerShape(12.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
                    ) {
                        Text("Kunci Pilihan Tersangka", fontWeight = FontWeight.ExtraBold)
                    }
                }

                if (isHost) {
                    OutlinedButton(
                        onClick = { controller.dispatchAction("resolvePelukisVote") },
                        enabled = !uiState.actionPending,
                        modifier = Modifier.fillMaxWidth().height(44.dp),
                    ) {
                        Text("Host: Hitung Suara Sekarang", color = YukColors.RoseLight, fontSize = 12.sp)
                    }
                }
            }
        }

        // Phase 3: Accused Gadungan Last-Chance Guess
        if (lukisan.phase == "gadungan_guess") {
            val isAccused = lukisan.accusedUid == activeSeatUid
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(16.dp))
                    .background(YukColors.Rose.copy(alpha = 0.14f))
                    .border(1.5.dp, YukColors.Rose, RoundedCornerShape(16.dp))
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Text("PELUKIS GADUNGAN TERTANGKAP!", color = YukColors.Rose, fontSize = 15.sp, fontWeight = FontWeight.ExtraBold)
                Text(
                    text = "${lukisan.accusedName ?: "Tersangka"} mendapat 1 Kesempatan Terakhir menebak Kata Rahasia di balik tema ${lukisan.category}.",
                    color = YukColors.TextPrimary,
                    fontSize = 13.sp,
                )
                if (isAccused) {
                    OutlinedTextField(
                        value = guessWordText,
                        onValueChange = { guessWordText = it.take(60) },
                        label = { Text("Ketik Tebakan Kata Rahasia") },
                        singleLine = true,
                        colors = yukMainTextFieldColors(),
                        modifier = Modifier.fillMaxWidth(),
                    )
                    Button(
                        onClick = {
                            controller.dispatchAction(
                                "submitPelukisGuess",
                                JSONObject().put("guessedWord", guessWordText.trim()).put("actAsUid", activeSeatUid),
                            )
                        },
                        enabled = guessWordText.isNotBlank() && !uiState.actionPending,
                        modifier = Modifier.fillMaxWidth().height(48.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
                    ) {
                        Text("Kunci Tebakan Terakhir", fontWeight = FontWeight.Bold)
                    }
                }
                if (isAccused || isHost) {
                    OutlinedButton(
                        onClick = {
                            controller.dispatchAction(
                                "submitPelukisGuess",
                                JSONObject().put("surrender", true).put("actAsUid", if (isAccused) activeSeatUid else myUid),
                            )
                        },
                        enabled = !uiState.actionPending,
                        modifier = Modifier.fillMaxWidth().height(44.dp),
                    ) {
                        Text("Menyerah & Buka Hasil", color = YukColors.Rose)
                    }
                }
            }
        }
    }
}

@Composable
private fun PelukisGadunganLobbyView(
    snapshot: RoomSnapshot,
    myUid: String,
    activeSeatUid: String,
    isHost: Boolean,
    uiState: NativeSessionUiState,
    controller: NativeSessionController,
) {
    val room = snapshot.room
    val activePlayers = snapshot.players.filter { !it.isBrb }
    val canStart = isHost && activePlayers.size >= 3

    var selectedPacks by remember(room.enabledPacks) { mutableStateOf(room.enabledPacks.ifEmpty { listOf("kuliner", "tongkrongan", "hewan_alam") }) }
    var spyMode by remember(room.spyMode) { mutableStateOf(room.spyMode) }
    var strokeRounds by remember(room.pelukisStrokeRounds) { mutableStateOf(room.pelukisStrokeRounds) }
    var customPrompts by remember(room.customDrawingPrompts) { mutableStateOf(room.customDrawingPrompts) }
    var newCategory by remember { mutableStateOf("") }
    var newWord by remember { mutableStateOf("") }

    fun pushSettings(
        packs: List<String> = selectedPacks,
        mode: String = spyMode,
        rounds: Int = strokeRounds,
        customs: List<CustomDrawingPromptInput> = customPrompts,
    ) {
        val customsJson = JSONArray()
        customs.forEach { c ->
            customsJson.put(JSONObject().put("id", c.id).put("category", c.category).put("word", c.word))
        }
        controller.dispatchAction(
            "updatePelukisSettings",
            JSONObject()
                .put("enabledPacks", JSONArray(packs))
                .put("spyMode", mode)
                .put("pelukisStrokeRounds", rounds)
                .put("customDrawingPrompts", customsJson),
        )
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        LobbyPlayersSection(snapshot, myUid, activeSeatUid, controller)

        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(16.dp))
                .background(YukColors.SurfaceCard)
                .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(16.dp))
                .padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Icon(Icons.Rounded.Settings, contentDescription = null, tint = YukColors.Cyan, modifier = Modifier.size(18.dp))
                Text("Pengaturan Pelukis Gadungan", color = YukColors.TextPrimary, fontSize = 14.sp, fontWeight = FontWeight.Bold)
            }

            Text("Jumlah Putaran Goresan:", color = YukColors.TextMuted, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf(1 to "1 Putaran (Cepat)", 2 to "2 Putaran (Standar)").forEach { (r, label) ->
                    val chosen = strokeRounds == r
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .clip(RoundedCornerShape(10.dp))
                            .background(if (chosen) YukColors.Amber else YukColors.BgDeep)
                            .border(1.dp, if (chosen) YukColors.Amber else YukColors.BorderStrong, RoundedCornerShape(10.dp))
                            .clickable(enabled = isHost) {
                                strokeRounds = r
                                pushSettings(rounds = r)
                            }
                            .padding(vertical = 10.dp),
                        contentAlignment = Alignment.Center,
                    ) {
                        Text(label, color = if (chosen) YukColors.OnAmber else YukColors.TextSecondary, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                    }
                }
            }

            Text("Jumlah Pelukis Gadungan:", color = YukColors.TextMuted, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf("single" to "1 Gadungan", "double" to "2 (6+ pmn)", "random" to "Acak").forEach { (mode, label) ->
                    val chosen = spyMode == mode
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .clip(RoundedCornerShape(10.dp))
                            .background(if (chosen) YukColors.Amber else YukColors.BgDeep)
                            .border(1.dp, if (chosen) YukColors.Amber else YukColors.BorderStrong, RoundedCornerShape(10.dp))
                            .clickable(enabled = isHost) {
                                spyMode = mode
                                pushSettings(mode = mode)
                            }
                            .padding(vertical = 9.dp),
                        contentAlignment = Alignment.Center,
                    ) {
                        Text(label, color = if (chosen) YukColors.OnAmber else YukColors.TextSecondary, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                    }
                }
            }

            Text("Paket Tema & Kata Gambar:", color = YukColors.TextMuted, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
            PELUKIS_PACK_OPTIONS.forEach { (packId, label) ->
                val enabled = packId in selectedPacks
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(10.dp))
                        .background(if (enabled) YukColors.Cyan.copy(alpha = 0.14f) else YukColors.BgDeep)
                        .border(1.dp, if (enabled) YukColors.Cyan else YukColors.BorderSubtle, RoundedCornerShape(10.dp))
                        .clickable(enabled = isHost) {
                            val next = if (enabled && selectedPacks.size > 1) selectedPacks - packId else if (!enabled) selectedPacks + packId else selectedPacks
                            selectedPacks = next
                            pushSettings(packs = next)
                        }
                        .padding(horizontal = 12.dp, vertical = 9.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(label, color = YukColors.TextPrimary, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                    if (enabled) Icon(Icons.Rounded.Check, contentDescription = null, tint = YukColors.Cyan, modifier = Modifier.size(16.dp))
                }
            }

            if (isHost) {
                Text("Tambah Kata Gambar Kustom (${customPrompts.size}/30):", color = YukColors.TextMuted, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = newCategory,
                        onValueChange = { newCategory = it.take(40) },
                        label = { Text("Tema", fontSize = 11.sp) },
                        singleLine = true,
                        colors = yukMainTextFieldColors(),
                        modifier = Modifier.weight(1f),
                    )
                    OutlinedTextField(
                        value = newWord,
                        onValueChange = { newWord = it.take(60) },
                        label = { Text("Kata Gambar", fontSize = 11.sp) },
                        singleLine = true,
                        colors = yukMainTextFieldColors(),
                        modifier = Modifier.weight(1f),
                    )
                }
                OutlinedButton(
                    onClick = {
                        val cat = newCategory.trim()
                        val w = newWord.trim()
                        if (cat.isNotEmpty() && w.isNotEmpty()) {
                            val next = (customPrompts + CustomDrawingPromptInput("c_${System.currentTimeMillis()}", cat, w)).take(30)
                            customPrompts = next
                            newCategory = ""
                            newWord = ""
                            pushSettings(customs = next)
                        }
                    },
                    enabled = newCategory.isNotBlank() && newWord.isNotBlank(),
                    modifier = Modifier.fillMaxWidth().height(44.dp),
                ) {
                    Text("+ Tambah Kata Kustom", color = YukColors.AmberSoft, fontWeight = FontWeight.Bold)
                }
            }
        }

        if (isHost) {
            Button(
                onClick = { controller.dispatchAction("startPelukisRound") },
                enabled = canStart && !uiState.actionPending,
                modifier = Modifier.fillMaxWidth().height(54.dp),
                shape = RoundedCornerShape(14.dp),
                colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
            ) {
                Icon(Icons.Rounded.PlayArrow, contentDescription = null)
                Spacer(modifier = Modifier.size(8.dp))
                Text(
                    text = if (activePlayers.size < 3) "Butuh Min. 3 Pemain Aktif" else "Mulai Pelukis Gadungan",
                    fontWeight = FontWeight.ExtraBold,
                    fontSize = 15.sp,
                )
            }
        } else {
            StatusBanner("Menunggu Host memulai Pelukis Gadungan...", isError = false)
        }
    }
}
