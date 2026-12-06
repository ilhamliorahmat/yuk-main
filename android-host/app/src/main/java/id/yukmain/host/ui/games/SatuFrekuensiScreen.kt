package id.yukmain.host.ui.games

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material.icons.rounded.Visibility
import androidx.compose.material.icons.rounded.VisibilityOff
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import id.yukmain.host.client.CustomSpectrumInput
import id.yukmain.host.client.FrequencyGuessRevealItem
import id.yukmain.host.client.NativeSessionController
import id.yukmain.host.client.NativeSessionUiState
import id.yukmain.host.client.PlayerSecretItem
import id.yukmain.host.client.RoomSnapshot
import id.yukmain.host.ui.LobbyPlayersSection
import id.yukmain.host.ui.LocalYukColors
import id.yukmain.host.ui.StatusBanner
import id.yukmain.host.ui.YukColors
import id.yukmain.host.ui.YukPillTag
import id.yukmain.host.ui.parseHexColor
import id.yukmain.host.ui.yukMainTextFieldColors
import org.json.JSONArray
import org.json.JSONObject
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.roundToInt
import kotlin.math.sin

private val FREQ_PACK_OPTIONS = listOf(
    "tongkrongan" to "Tongkrongan & Gaul",
    "kuliner" to "Kuliner & Jajanan",
    "budaya" to "Budaya & Pop +62",
)

@Composable
fun SatuFrekuensiRoomScreen(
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

    if (room.status == "lobby" || room.frequencyState == null) {
        SatuFrekuensiLobbyView(snapshot, myUid, activeSeatUid, isHost, uiState, controller)
        return
    }

    val fs = room.frequencyState
    val isPsychic = activeSeatUid == fs.psychicUid
    val psychicPresent = snapshot.players.any { it.uid == fs.psychicUid && !it.isBrb }
    val canControlPhase = (fs.psychicUid in ownedSeatUids) || (!psychicPresent && isHost)
    val actorUidForPhase = if (fs.psychicUid in ownedSeatUids) fs.psychicUid else activeSeatUid

    var targetVisible by remember(room.currentRoundId, activeSeatUid) { mutableStateOf(false) }
    var clueDraft by remember(room.currentRoundId) { mutableStateOf(fs.clueText) }
    var needleValue by remember(room.currentRoundId, activeSeatUid) { mutableStateOf(50) }
    val isLocked = activeSeatUid in fs.lockedUids

    val displayTarget = if (fs.phase == "reveal") fs.revealedTarget else if (isPsychic && targetVisible) secret?.targetValue else null

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        // Header Card
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(16.dp))
                .background(YukColors.SurfaceCard)
                .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(16.dp))
                .padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                YukPillTag(text = "Ronde #${room.roundNumber} | ${fs.category}", bgColor = YukColors.SurfaceElevated, textColor = YukColors.AmberSoft)
                YukPillTag(
                    text = when (fs.phase) {
                        "clue" -> "Fase Petunjuk"
                        "dialing" -> "Fase Putar Jarum"
                        else -> "Hasil Terbuka"
                    },
                    bgColor = YukColors.Cyan.copy(alpha = 0.14f),
                    textColor = YukColors.Cyan,
                )
            }
            Text(
                text = "Penerawang: ${fs.psychicName} (Pengendali Fase)",
                color = YukColors.TextSecondary,
                fontSize = 12.sp,
                fontWeight = FontWeight.SemiBold,
            )
            if (fs.clueText.isNotBlank()) {
                Text(
                    text = "Petunjuk: \"${fs.clueText}\"",
                    color = YukColors.AmberSoft,
                    fontSize = 16.sp,
                    fontWeight = FontWeight.ExtraBold,
                )
            }
        }

        // Spectrum Poles + Interactive 180-deg Compose Canvas Dial
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(16.dp))
                .background(YukColors.SurfaceCard)
                .border(1.dp, YukColors.BorderStrong, RoundedCornerShape(16.dp))
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                Column(modifier = Modifier.weight(1f)) {
                    Text("0", color = YukColors.Cyan, fontSize = 11.sp, fontWeight = FontWeight.ExtraBold)
                    Text(fs.leftLabel, color = YukColors.TextPrimary, fontSize = 13.sp, fontWeight = FontWeight.Bold)
                }
                Column(modifier = Modifier.weight(1f), horizontalAlignment = Alignment.End) {
                    Text("100", color = YukColors.RoseLight, fontSize = 11.sp, fontWeight = FontWeight.ExtraBold)
                    Text(fs.rightLabel, color = YukColors.TextPrimary, fontSize = 13.sp, fontWeight = FontWeight.Bold, textAlign = TextAlign.End)
                }
            }

            FrequencyDialCanvas(
                targetValue = displayTarget,
                userNeedle = if (!isPsychic && fs.phase != "reveal") needleValue else null,
                revealedGuesses = if (fs.phase == "reveal") fs.revealedGuesses else emptyList(),
                interactive = !isPsychic && fs.phase == "dialing",
                onNeedleChanged = { v -> needleValue = v },
            )

            // Psychic Secret Target & Clue Input
            if (isPsychic && fs.phase != "reveal") {
                OutlinedButton(
                    onClick = { targetVisible = !targetVisible },
                    modifier = Modifier.fillMaxWidth().height(42.dp),
                ) {
                    Icon(if (targetVisible) Icons.Rounded.VisibilityOff else Icons.Rounded.Visibility, contentDescription = null, tint = YukColors.AmberSoft, modifier = Modifier.size(16.dp))
                    Spacer(modifier = Modifier.size(6.dp))
                    Text(
                        text = if (targetVisible) "Sembunyikan Target (${secret?.targetValue ?: "-"})" else "Intip Zona Target Rahasia",
                        color = YukColors.AmberSoft,
                        fontWeight = FontWeight.Bold,
                    )
                }

                if (fs.phase == "clue") {
                    OutlinedTextField(
                        value = clueDraft,
                        onValueChange = { clueDraft = it.take(100) },
                        label = { Text("Tulis Petunjuk Singkat") },
                        singleLine = true,
                        colors = yukMainTextFieldColors(),
                        modifier = Modifier.fillMaxWidth(),
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedButton(
                            onClick = {
                                controller.dispatchAction(
                                    "submitSatuFrekuensiClue",
                                    JSONObject().put("clueText", "(Petunjuk Lisan Langsung)").put("actAsUid", activeSeatUid),
                                )
                            },
                            modifier = Modifier.weight(1f).height(44.dp),
                        ) { Text("Petunjuk Lisan", color = YukColors.Cyan, fontSize = 12.sp, fontWeight = FontWeight.Bold) }
                        Button(
                            onClick = {
                                controller.dispatchAction(
                                    "submitSatuFrekuensiClue",
                                    JSONObject().put("clueText", clueDraft.trim()).put("actAsUid", activeSeatUid),
                                )
                            },
                            enabled = clueDraft.trim().isNotEmpty(),
                            modifier = Modifier.weight(1f).height(44.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
                        ) { Text("Kirim Petunjuk", fontWeight = FontWeight.Bold) }
                    }
                }
            }

            // Guesser Dial Controls
            if (!isPsychic && fs.phase == "dialing") {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(
                        text = "Posisi Jarummu: $needleValue ${if (isLocked) "(Terkunci)" else ""}",
                        color = YukColors.Cyan,
                        fontSize = 13.sp,
                        fontWeight = FontWeight.Bold,
                        textAlign = TextAlign.Center,
                        modifier = Modifier.fillMaxWidth(),
                    )
                    Slider(
                        value = needleValue.toFloat(),
                        onValueChange = { needleValue = it.roundToInt().coerceIn(0, 100) },
                        valueRange = 0f..100f,
                        colors = SliderDefaults.colors(
                            thumbColor = YukColors.Amber,
                            activeTrackColor = YukColors.Amber,
                            inactiveTrackColor = YukColors.BgDeep,
                        ),
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        listOf(-5, -1, 1, 5).forEach { delta ->
                            OutlinedButton(
                                onClick = { needleValue = (needleValue + delta).coerceIn(0, 100) },
                                modifier = Modifier.weight(1f).height(38.dp),
                                contentPadding = PaddingValues(0.dp),
                            ) {
                                Text(if (delta > 0) "+$delta" else "$delta", color = YukColors.TextPrimary, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                    Button(
                        onClick = {
                            controller.dispatchAction(
                                "submitSatuFrekuensiGuess",
                                JSONObject().put("guessValue", needleValue).put("actAsUid", activeSeatUid),
                            )
                        },
                        modifier = Modifier.fillMaxWidth().height(46.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = if (isLocked) YukColors.Emerald else YukColors.Cyan,
                            contentColor = if (isLocked) YukColors.OnEmerald else YukColors.OnCyan,
                        ),
                    ) {
                        Icon(Icons.Rounded.Lock, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(modifier = Modifier.size(6.dp))
                        Text(if (isLocked) "Perbarui Kunci Jarum" else "Kunci Jarum ($needleValue)", fontWeight = FontWeight.ExtraBold)
                    }
                }
            }
        }

        // Key-Player (Penerawang) Phase Control Bar
        if (fs.phase != "reveal") {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(14.dp))
                    .background(YukColors.SurfaceCard)
                    .border(1.dp, YukColors.Amber.copy(alpha = 0.5f), RoundedCornerShape(14.dp))
                    .padding(12.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Text(
                    text = if (canControlPhase) "Kontrol Fase Penerawang (Kamu)" else "Dikendalikan oleh Penerawang: ${fs.psychicName}",
                    color = YukColors.AmberSoft,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Bold,
                )
                if (canControlPhase) {
                    if (fs.phase == "clue") {
                        Button(
                            onClick = {
                                controller.dispatchAction(
                                    "advanceSatuFrekuensiPhase",
                                    JSONObject().put("direction", "next").put("actAsUid", actorUidForPhase),
                                )
                            },
                            modifier = Modifier.fillMaxWidth().height(44.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
                        ) { Text("Lanjut ke Fase Putar Jarum", fontWeight = FontWeight.Bold) }
                    } else {
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            OutlinedButton(
                                onClick = {
                                    controller.dispatchAction(
                                        "advanceSatuFrekuensiPhase",
                                        JSONObject().put("direction", "prev").put("actAsUid", actorUidForPhase),
                                    )
                                },
                                modifier = Modifier.weight(1f).height(44.dp),
                            ) { Text("Ubah Petunjuk", color = YukColors.TextPrimary, fontSize = 12.sp) }
                            Button(
                                onClick = {
                                    controller.dispatchAction(
                                        "advanceSatuFrekuensiPhase",
                                        JSONObject().put("direction", "next").put("actAsUid", actorUidForPhase),
                                    )
                                },
                                modifier = Modifier.weight(1f).height(44.dp),
                                colors = ButtonDefaults.buttonColors(containerColor = YukColors.Emerald, contentColor = YukColors.OnEmerald),
                            ) { Text("Buka Tabir (${fs.lockedUids.size} kunci)", fontWeight = FontWeight.Bold, fontSize = 12.sp) }
                        }
                    }
                }
            }
        } else {
            // Reveal Results Card
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(16.dp))
                    .background(YukColors.Emerald.copy(alpha = 0.12f))
                    .border(1.5.dp, YukColors.Emerald, RoundedCornerShape(16.dp))
                    .padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Text("Target Asli: ${fs.revealedTarget ?: "-"} | Bonus Penerawang: +${fs.psychicBonus}", color = YukColors.EmeraldLight, fontSize = 14.sp, fontWeight = FontWeight.ExtraBold)
                fs.revealedGuesses.forEach { g ->
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text("${g.displayName} (Jarum ${g.value})", color = YukColors.TextPrimary, fontSize = 13.sp)
                        Text("+${g.points} poin (${g.tier})", color = YukColors.AmberSoft, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                    }
                }
                if (isHost) {
                    Spacer(modifier = Modifier.height(4.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedButton(
                            onClick = { controller.dispatchAction("returnSatuFrekuensiToLobby") },
                            modifier = Modifier.weight(1f).height(44.dp),
                        ) { Text("Ke Lobi", color = YukColors.TextPrimary) }
                        Button(
                            onClick = { controller.dispatchAction("startSatuFrekuensiRound") },
                            modifier = Modifier.weight(1f).height(44.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
                        ) { Text("Ronde Berikutnya", fontWeight = FontWeight.Bold) }
                    }
                }
            }
        }
    }
}

@Composable
private fun FrequencyDialCanvas(
    targetValue: Int?,
    userNeedle: Int?,
    revealedGuesses: List<FrequencyGuessRevealItem>,
    interactive: Boolean,
    onNeedleChanged: (Int) -> Unit,
) {
    fun pointToDialValue(pos: Offset, width: Float, height: Float): Int {
        val cx = width / 2f
        val cy = height - 16f
        val dx = pos.x - cx
        val dy = (cy - pos.y).coerceAtLeast(0f)
        val angleRad = atan2(dy, dx) // PI (left) .. 0 (right)
        val ratio = 1f - (angleRad / Math.PI.toFloat())
        return (ratio * 100f).roundToInt().coerceIn(0, 100)
    }

    Box(
        modifier = Modifier
            .fillMaxWidth()
            .height(176.dp)
            .clip(RoundedCornerShape(14.dp))
            .background(YukColors.BgDeep)
            .pointerInput(interactive) {
                if (interactive) {
                    detectTapGestures { offset ->
                        onNeedleChanged(pointToDialValue(offset, size.width.toFloat(), size.height.toFloat()))
                    }
                }
            }
            .pointerInput(interactive) {
                if (interactive) {
                    detectDragGestures { change, _ ->
                        change.consume()
                        onNeedleChanged(pointToDialValue(change.position, size.width.toFloat(), size.height.toFloat()))
                    }
                }
            },
    ) {
        val palette = LocalYukColors.current
        Canvas(modifier = Modifier.fillMaxSize()) {
            val radius = minOf(size.width * 0.44f, size.height - 28f)
            val cx = size.width / 2f
            val cy = size.height - 16f
            val arcTopLeft = Offset(cx - radius, cy - radius)
            val arcSize = Size(radius * 2f, radius * 2f)

            // Base semi-circle arc
            drawArc(
                color = palette.SurfaceCard,
                startAngle = 180f,
                sweepAngle = 180f,
                useCenter = false,
                topLeft = arcTopLeft,
                size = arcSize,
                style = Stroke(width = 24f, cap = StrokeCap.Round),
            )

            // Secret / revealed target zones
            if (targetValue != null) {
                fun drawBand(halfWidth: Int, bandColor: Color) {
                    val startVal = (targetValue - halfWidth).coerceIn(0, 100)
                    val endVal = (targetValue + halfWidth).coerceIn(0, 100)
                    val startAngle = 180f + (startVal / 100f) * 180f
                    val sweep = ((endVal - startVal) / 100f) * 180f
                    if (sweep > 0f) {
                        drawArc(
                            color = bandColor,
                            startAngle = startAngle,
                            sweepAngle = sweep,
                            useCenter = false,
                            topLeft = arcTopLeft,
                            size = arcSize,
                            style = Stroke(width = 26f, cap = StrokeCap.Butt),
                        )
                    }
                }
                drawBand(16, palette.Cyan.copy(alpha = 0.45f))
                drawBand(10, palette.AmberSoft.copy(alpha = 0.72f))
                drawBand(4, palette.Emerald)
            }

            fun drawNeedle(value: Int, needleColor: Color, strokeWidth: Float) {
                val angleDeg = 180.0 + (value / 100.0) * 180.0
                val rad = Math.toRadians(angleDeg)
                val endX = cx + (radius * 0.92f) * cos(rad).toFloat()
                val endY = cy + (radius * 0.92f) * sin(rad).toFloat()
                drawLine(
                    color = needleColor,
                    start = Offset(cx, cy),
                    end = Offset(endX, endY),
                    strokeWidth = strokeWidth,
                    cap = StrokeCap.Round,
                )
                drawCircle(color = needleColor, radius = strokeWidth * 1.4f, center = Offset(endX, endY))
            }

            revealedGuesses.forEach { g ->
                drawNeedle(g.value, parseHexColor(g.avatarColor, palette.Cyan), 6f)
            }

            if (userNeedle != null) {
                drawNeedle(userNeedle, palette.Amber, 8f)
            }

            drawCircle(color = palette.TextPrimary, radius = 10f, center = Offset(cx, cy))
        }
    }
}

@Composable
private fun SatuFrekuensiLobbyView(
    snapshot: RoomSnapshot,
    myUid: String,
    activeSeatUid: String,
    isHost: Boolean,
    uiState: NativeSessionUiState,
    controller: NativeSessionController,
) {
    val room = snapshot.room
    val activePlayersCount = snapshot.players.count { !it.isBrb }
    var selectedPacks by remember(room.enabledPacks) {
        mutableStateOf(room.enabledPacks.ifEmpty { listOf("tongkrongan", "kuliner") })
    }
    var customSpecs by remember(room.customSpectrums) { mutableStateOf(room.customSpectrums) }
    var leftDraft by remember { mutableStateOf("") }
    var rightDraft by remember { mutableStateOf("") }

    fun saveSettings(nextPacks: List<String> = selectedPacks, nextSpecs: List<CustomSpectrumInput> = customSpecs) {
        val arr = JSONArray()
        nextSpecs.forEach { s ->
            arr.put(JSONObject().put("id", s.id).put("leftLabel", s.leftLabel).put("rightLabel", s.rightLabel).put("category", s.category))
        }
        controller.dispatchAction(
            "updateSatuFrekuensiSettings",
            JSONObject().put("enabledPacks", NativeSessionController.stringArray(nextPacks)).put("customSpectrums", arr),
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
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                Icon(Icons.Rounded.Settings, contentDescription = null, tint = YukColors.Amber, modifier = Modifier.size(18.dp))
                Text("Pengaturan Satu Frekuensi (Kontrol Penerawang)", color = YukColors.TextPrimary, fontSize = 14.sp, fontWeight = FontWeight.Bold)
            }
            if (isHost) {
                FREQ_PACK_OPTIONS.forEach { (pid, plabel) ->
                    val checked = pid in selectedPacks
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(8.dp))
                            .background(YukColors.BgDeep)
                            .clickable {
                                val updated = if (checked && selectedPacks.size > 1) selectedPacks - pid else if (!checked) selectedPacks + pid else selectedPacks
                                selectedPacks = updated
                                saveSettings(nextPacks = updated)
                            }
                            .padding(horizontal = 10.dp, vertical = 8.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text(plabel, color = YukColors.TextPrimary, fontSize = 12.sp)
                        if (checked) Icon(Icons.Rounded.Check, contentDescription = null, tint = YukColors.EmeraldLight, modifier = Modifier.size(16.dp))
                    }
                }
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    OutlinedTextField(value = leftDraft, onValueChange = { leftDraft = it.take(40) }, placeholder = { Text("Kutub Kiri (0)", fontSize = 12.sp) }, singleLine = true, colors = yukMainTextFieldColors(), modifier = Modifier.weight(1f))
                    OutlinedTextField(value = rightDraft, onValueChange = { rightDraft = it.take(40) }, placeholder = { Text("Kutub Kanan (100)", fontSize = 12.sp) }, singleLine = true, colors = yukMainTextFieldColors(), modifier = Modifier.weight(1f))
                }
                OutlinedButton(
                    onClick = {
                        val l = leftDraft.trim()
                        val r = rightDraft.trim()
                        if (l.isNotEmpty() && r.isNotEmpty()) {
                            val next = customSpecs + CustomSpectrumInput("spec_${System.currentTimeMillis()}", l, r, "Kustom")
                            customSpecs = next
                            leftDraft = ""
                            rightDraft = ""
                            saveSettings(nextSpecs = next)
                        }
                    },
                    enabled = leftDraft.trim().isNotEmpty() && rightDraft.trim().isNotEmpty(),
                ) { Text("+ Tambah Spektrum Kustom", color = YukColors.Cyan, fontSize = 12.sp) }
            } else {
                Text("Paket aktif: ${room.enabledPacks.joinToString(", ")}", color = YukColors.TextMuted, fontSize = 12.sp)
            }
        }

        if (isHost) {
            Button(
                onClick = { controller.dispatchAction("startSatuFrekuensiRound") },
                enabled = !uiState.actionPending && activePlayersCount >= 2,
                modifier = Modifier.fillMaxWidth().height(52.dp),
                shape = RoundedCornerShape(14.dp),
                colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
            ) {
                Icon(Icons.Rounded.PlayArrow, contentDescription = null)
                Spacer(modifier = Modifier.size(6.dp))
                Text(if (activePlayersCount < 2) "Butuh Minimal 2 Pemain" else "Mulai Satu Frekuensi", fontSize = 15.sp, fontWeight = FontWeight.ExtraBold)
            }
        } else {
            StatusBanner(text = "Menunggu Host memulai Satu Frekuensi...", isError = false)
        }
    }
}
