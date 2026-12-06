package id.yukmain.host.ui.games

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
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
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.Gavel
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material.icons.rounded.Timer
import androidx.compose.material.icons.rounded.Visibility
import androidx.compose.material.icons.rounded.VisibilityOff
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import id.yukmain.host.client.CustomWordPairInput
import id.yukmain.host.client.NativeSessionController
import id.yukmain.host.client.NativeSessionUiState
import id.yukmain.host.client.PlayerSecretItem
import id.yukmain.host.client.RoomSnapshot
import id.yukmain.host.ui.LobbyPlayersSection
import id.yukmain.host.ui.StatusBanner
import id.yukmain.host.ui.YukColors
import id.yukmain.host.ui.YukPillTag
import id.yukmain.host.ui.yukMainTextFieldColors
import kotlinx.coroutines.delay
import org.json.JSONArray
import org.json.JSONObject

private val KATA_PACK_OPTIONS = listOf(
    "kuliner" to "Kuliner & Jajanan",
    "keseharian" to "Keseharian & Tongkrongan",
    "hiburan" to "Hiburan, Alam & Budaya",
)

@Composable
fun KataKataRoomScreen(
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

    if (room.status == "lobby") {
        KataKataLobbyView(snapshot, myUid, activeSeatUid, isHost, uiState, controller)
        return
    }

    var cardVisible by remember(room.currentRoundId, activeSeatUid) { mutableStateOf(false) }
    var lastChanceGuess by remember(room.currentRoundId) { mutableStateOf("") }
    val isEliminated = activeSeatUid in room.eliminatedUids
    val alivePlayers = snapshot.players.filter { !it.isBrb && it.uid !in room.eliminatedUids }

    var nowMs by remember { mutableStateOf(System.currentTimeMillis()) }
    LaunchedEffect(room.roundEndsAtMs, room.status) {
        while (room.status == "playing" && room.roundEndsAtMs > 0L) {
            nowMs = System.currentTimeMillis()
            delay(1000L)
        }
    }
    val remainingSec = ((room.roundEndsAtMs - nowMs).coerceAtLeast(0L) / 1000L).toInt()

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(14.dp))
                .background(YukColors.SurfaceCard)
                .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(14.dp))
                .padding(horizontal = 14.dp, vertical = 10.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Column {
                Text("Ronde #${room.roundNumber} | Kata-Kata Hari Ini", color = YukColors.TextPrimary, fontSize = 14.sp, fontWeight = FontWeight.Bold)
                val firstName = snapshot.players.firstOrNull { it.uid == room.firstSpeakerUid }?.displayName
                if (!firstName.isNullOrBlank()) {
                    Text("Mulai petunjuk: $firstName", color = YukColors.TextMuted, fontSize = 11.sp)
                }
            }
            if (room.status != "round_end") {
                val untimed = room.roundEndsAtMs <= 0L
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                    Icon(
                        Icons.Rounded.Timer,
                        contentDescription = null,
                        tint = when {
                            untimed -> YukColors.EmeraldLight
                            remainingSec <= 30 -> YukColors.Rose
                            else -> YukColors.Amber
                        },
                        modifier = Modifier.size(16.dp),
                    )
                    Text(
                        text = if (untimed) "Tanpa Batas" else "%02d:%02d".format(remainingSec / 60, remainingSec % 60),
                        color = when {
                            untimed -> YukColors.EmeraldLight
                            remainingSec <= 30 -> YukColors.RoseLight
                            else -> YukColors.AmberSoft
                        },
                        fontSize = if (untimed) 12.sp else 15.sp,
                        fontFamily = if (untimed) FontFamily.Default else FontFamily.Monospace,
                        fontWeight = FontWeight.ExtraBold,
                    )
                }
            }
        }

        if (room.status == "playing" && remainingSec == 0 && room.roundEndsAtMs > 0L) {
            Button(
                onClick = { controller.dispatchAction("resolveKataKataTimeout") },
                modifier = Modifier.fillMaxWidth().height(46.dp),
                colors = ButtonDefaults.buttonColors(containerColor = YukColors.Rose, contentColor = YukColors.OnRose),
            ) {
                Text("Waktu Habis! Selesaikan Ronde", fontWeight = FontWeight.Bold)
            }
        }

        // Round End Reveal
        if (room.status == "round_end" && room.lastRoundResult != null) {
            val res = room.lastRoundResult
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(16.dp))
                    .background(if (res.winnerTeam == "warga") YukColors.Emerald.copy(alpha = 0.12f) else YukColors.Rose.copy(alpha = 0.12f))
                    .border(1.5.dp, if (res.winnerTeam == "warga") YukColors.Emerald else YukColors.Rose, RoundedCornerShape(16.dp))
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                YukPillTag(
                    text = if (res.winnerTeam == "warga") "WARGA MENANG" else "PENYUSUP MENANG",
                    bgColor = if (res.winnerTeam == "warga") YukColors.Emerald else YukColors.Rose,
                    textColor = if (res.winnerTeam == "warga") YukColors.OnEmerald else YukColors.OnRose,
                )
                Text(res.reason, color = YukColors.TextPrimary, fontSize = 14.sp, fontWeight = FontWeight.Bold)
                res.citizenWord?.let { Text("Kata Warga: $it", color = YukColors.Emerald, fontSize = 13.sp, fontWeight = FontWeight.SemiBold) }
                res.spyWord?.let { Text("Kata Penyusup: $it", color = YukColors.Rose, fontSize = 13.sp, fontWeight = FontWeight.SemiBold) }
                Text("Penyusup: ${res.spyNames.joinToString(", ")}", color = YukColors.AmberSoft, fontSize = 12.sp)

                if (isHost) {
                    Spacer(modifier = Modifier.height(4.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedButton(
                            onClick = { controller.dispatchAction("returnKataKataToLobby") },
                            modifier = Modifier.weight(1f).height(44.dp),
                        ) { Text("Ke Lobi", color = YukColors.TextPrimary) }
                        Button(
                            onClick = { controller.dispatchAction("startKataKataRound") },
                            modifier = Modifier.weight(1f).height(44.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
                        ) { Text("Main Lagi", fontWeight = FontWeight.Bold) }
                    }
                }
            }
        }

        // Blind Word Card (zero Spy label!)
        if (room.status != "round_end" && secret != null) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(16.dp))
                    .background(YukColors.SurfaceCard)
                    .border(1.dp, YukColors.BorderStrong, RoundedCornerShape(16.dp))
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text("Kata Rahasia Ronde Ini", color = YukColors.TextMuted, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                    OutlinedButton(
                        onClick = { cardVisible = !cardVisible },
                        modifier = Modifier.height(36.dp),
                        contentPadding = PaddingValues(horizontal = 10.dp),
                    ) {
                        Icon(if (cardVisible) Icons.Rounded.VisibilityOff else Icons.Rounded.Visibility, contentDescription = null, tint = YukColors.AmberSoft, modifier = Modifier.size(16.dp))
                        Spacer(modifier = Modifier.size(6.dp))
                        Text(if (cardVisible) "Tutup" else "Intip Kata", color = YukColors.AmberSoft, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                    }
                }

                if (!cardVisible) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(12.dp))
                            .background(YukColors.BgDeep)
                            .clickable { cardVisible = true }
                            .padding(18.dp),
                        horizontalArrangement = Arrangement.Center,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Icon(Icons.Rounded.Lock, contentDescription = null, tint = YukColors.Cyan, modifier = Modifier.size(18.dp))
                        Spacer(modifier = Modifier.size(8.dp))
                        Text("Ketuk untuk melihat kata rahasiamu", color = YukColors.TextSecondary, fontSize = 13.sp)
                    }
                } else {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(12.dp))
                            .background(YukColors.Cyan.copy(alpha = 0.14f))
                            .border(1.dp, YukColors.Cyan, RoundedCornerShape(12.dp))
                            .padding(16.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.spacedBy(4.dp),
                    ) {
                        Text(
                            text = secret.secretWord ?: "-",
                            color = YukColors.TextPrimary,
                            fontSize = 22.sp,
                            fontWeight = FontWeight.ExtraBold,
                        )
                        Text(
                            text = if (isEliminated) "Kamu sudah tereliminasi (penonton)." else "Semua pemain melihat kartu yang identik. Jelaskan katamu tanpa menyebutkannya langsung!",
                            color = YukColors.TextMuted,
                            fontSize = 11.sp,
                        )
                    }
                }
            }
        }

        // Last Chance Guess Modal/Card
        if (room.status == "spy_guess" && room.pendingSpyGuess != null) {
            val pending = room.pendingSpyGuess
            val isMyLastChance = pending.spyUid == activeSeatUid
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(16.dp))
                    .background(YukColors.AmberSoft.copy(alpha = 0.14f))
                    .border(1.5.dp, YukColors.Amber, RoundedCornerShape(16.dp))
                    .padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Text(
                    text = "Kesempatan Terakhir: ${pending.spyName}",
                    color = YukColors.AmberSoft,
                    fontSize = 15.sp,
                    fontWeight = FontWeight.ExtraBold,
                )
                if (isMyLastChance) {
                    Text(
                        text = "Kamu tertangkap sebagai Penyusup terakhir! Tebak Kata Warga dengan tepat untuk mencuri kemenangan!",
                        color = YukColors.TextPrimary,
                        fontSize = 12.sp,
                    )
                    OutlinedTextField(
                        value = lastChanceGuess,
                        onValueChange = { lastChanceGuess = it.take(60) },
                        label = { Text("Tebakan Kata Warga") },
                        singleLine = true,
                        colors = yukMainTextFieldColors(),
                        modifier = Modifier.fillMaxWidth(),
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedButton(
                            onClick = {
                                controller.dispatchAction(
                                    "submitKataKataLastChanceGuess",
                                    JSONObject().put("surrender", true).put("actAsUid", activeSeatUid),
                                )
                            },
                            modifier = Modifier.weight(1f).height(44.dp),
                        ) { Text("Menyerah", color = YukColors.RoseLight) }
                        Button(
                            onClick = {
                                controller.dispatchAction(
                                    "submitKataKataLastChanceGuess",
                                    JSONObject().put("guessedWord", lastChanceGuess.trim()).put("surrender", false).put("actAsUid", activeSeatUid),
                                )
                            },
                            enabled = lastChanceGuess.trim().isNotEmpty(),
                            modifier = Modifier.weight(1f).height(44.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
                        ) { Text("Tebak Kata", fontWeight = FontWeight.Bold) }
                    }
                } else {
                    Text("Menunggu ${pending.spyName} menebak Kata Warga...", color = YukColors.TextSecondary, fontSize = 12.sp)
                }
            }
        }

        // Elimination Log
        if (room.eliminationLog.isNotEmpty()) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(14.dp))
                    .background(YukColors.SurfaceCard)
                    .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(14.dp))
                    .padding(12.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                Text("Catatan Eliminasi", color = YukColors.TextPrimary, fontSize = 13.sp, fontWeight = FontWeight.Bold)
                room.eliminationLog.forEach { el ->
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text(el.displayName, color = YukColors.TextSecondary, fontSize = 12.sp)
                        YukPillTag(
                            text = if (el.wasSpy) "Penyusup" else "Warga",
                            bgColor = if (el.wasSpy) YukColors.Rose else YukColors.SurfaceElevated,
                            textColor = if (el.wasSpy) YukColors.OnRose else YukColors.TextPrimary,
                        )
                    }
                }
            }
        }

        // Active Vote Banner
        room.activeVote?.let { vote ->
            val myVote = vote.votes[activeSeatUid]
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(16.dp))
                    .background(YukColors.Rose.copy(alpha = 0.14f))
                    .border(1.5.dp, YukColors.Rose, RoundedCornerShape(16.dp))
                    .padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Text("VOTING ELIMINASI: ${vote.targetName}", color = YukColors.Rose, fontSize = 15.sp, fontWeight = FontWeight.ExtraBold)
                Text("Diajukan oleh ${vote.initiatorName}. Suara masuk: ${vote.votes.size}", color = YukColors.TextSecondary, fontSize = 12.sp)
                if (!isEliminated && activeSeatUid != vote.targetUid) {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(
                            onClick = {
                                controller.dispatchAction(
                                    "castKataKataVote",
                                    JSONObject().put("choice", "yes").put("vote", "yes").put("actAsUid", activeSeatUid),
                                )
                            },
                            modifier = Modifier.weight(1f).height(44.dp),
                            colors = ButtonDefaults.buttonColors(
                                containerColor = if (myVote == "yes") YukColors.Rose else YukColors.SurfaceElevated,
                                contentColor = if (myVote == "yes") YukColors.OnRose else YukColors.TextPrimary,
                            ),
                        ) { Text("Setuju (${vote.votes.values.count { it == "yes" }})", fontWeight = FontWeight.Bold) }
                        Button(
                            onClick = {
                                controller.dispatchAction(
                                    "castKataKataVote",
                                    JSONObject().put("choice", "no").put("vote", "no").put("actAsUid", activeSeatUid),
                                )
                            },
                            modifier = Modifier.weight(1f).height(44.dp),
                            colors = ButtonDefaults.buttonColors(
                                containerColor = if (myVote == "no") YukColors.Emerald else YukColors.SurfaceElevated,
                                contentColor = if (myVote == "no") YukColors.OnEmerald else YukColors.TextPrimary,
                            ),
                        ) { Text("Tolak (${vote.votes.values.count { it == "no" }})", fontWeight = FontWeight.Bold) }
                    }
                }
                if (isHost || vote.initiatorUid in ownedSeatUids) {
                    TextButton(onClick = { controller.dispatchAction("cancelKataKataVote") }) {
                        Text("Batalkan Voting", color = YukColors.TextMuted, fontSize = 12.sp)
                    }
                }
            }
        }

        // Accuse Alive Players
        if (room.status == "playing" && room.activeVote == null && !isEliminated) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(16.dp))
                    .background(YukColors.SurfaceCard)
                    .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(16.dp))
                    .padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    Icon(Icons.Rounded.Gavel, contentDescription = null, tint = YukColors.RoseLight, modifier = Modifier.size(16.dp))
                    Text("Tuduh Pemain Bertahan", color = YukColors.TextPrimary, fontSize = 14.sp, fontWeight = FontWeight.Bold)
                }
                alivePlayers.filter { it.uid != activeSeatUid }.forEach { target ->
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(10.dp))
                            .background(YukColors.BgDeep)
                            .padding(horizontal = 12.dp, vertical = 8.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text(target.displayName, color = YukColors.TextSecondary, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                        OutlinedButton(
                            onClick = {
                                controller.dispatchAction(
                                    "initiateKataKataVote",
                                    JSONObject().put("targetUid", target.uid).put("actAsUid", activeSeatUid),
                                )
                            },
                            modifier = Modifier.height(34.dp),
                            contentPadding = PaddingValues(horizontal = 10.dp),
                        ) { Text("Tuduh", color = YukColors.RoseLight, fontSize = 12.sp, fontWeight = FontWeight.Bold) }
                    }
                }
            }
        }
    }
}

@Composable
private fun KataKataLobbyView(
    snapshot: RoomSnapshot,
    myUid: String,
    activeSeatUid: String,
    isHost: Boolean,
    uiState: NativeSessionUiState,
    controller: NativeSessionController,
) {
    val room = snapshot.room
    val activePlayersCount = snapshot.players.count { !it.isBrb }
    var durationMin by remember(room.roundDurationSec) {
        mutableStateOf(if (room.roundDurationSec <= 0) 0 else (room.roundDurationSec / 60).coerceIn(2, 20))
    }
    var spyMode by remember(room.spyMode) { mutableStateOf(room.spyMode) }
    var selectedPacks by remember(room.enabledPacks) {
        mutableStateOf(room.enabledPacks.ifEmpty { listOf("kuliner", "keseharian") })
    }
    var customPairs by remember(room.customWordPairs) { mutableStateOf(room.customWordPairs) }
    var citizenWordDraft by remember { mutableStateOf("") }
    var spyWordDraft by remember { mutableStateOf("") }

    fun saveSettings(
        nextDurMin: Int = durationMin,
        nextMode: String = spyMode,
        nextPacks: List<String> = selectedPacks,
        nextPairs: List<CustomWordPairInput> = customPairs,
    ) {
        val arr = JSONArray()
        nextPairs.forEach { p ->
            arr.put(
                JSONObject()
                    .put("id", p.id)
                    .put("citizenWord", p.citizenWord)
                    .put("spyWord", p.spyWord)
                    .put("category", p.category),
            )
        }
        controller.dispatchAction(
            "updateKataKataSettings",
            JSONObject()
                .put("roundDurationSec", nextDurMin * 60)
                .put("spyMode", nextMode)
                .put("enabledPacks", NativeSessionController.stringArray(nextPacks))
                .put("customWordPairs", arr),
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
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                Icon(Icons.Rounded.Settings, contentDescription = null, tint = YukColors.Amber, modifier = Modifier.size(18.dp))
                Text("Pengaturan Kata-Kata Hari Ini", color = YukColors.TextPrimary, fontSize = 14.sp, fontWeight = FontWeight.Bold)
            }

            if (isHost) {
                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text(
                        text = if (durationMin == 0) "Durasi Ronde: Tanpa Batas" else "Durasi Ronde: $durationMin menit",
                        color = YukColors.TextSecondary,
                        fontSize = 13.sp,
                    )
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        listOf(0 to "Tanpa Batas", 4 to "4m", 6 to "6m", 8 to "8m", 10 to "10m").forEach { (m, label) ->
                            val selected = durationMin == m
                            Box(
                                modifier = Modifier
                                    .clip(RoundedCornerShape(8.dp))
                                    .background(if (selected) YukColors.Amber else YukColors.BgDeep)
                                    .border(
                                        1.dp,
                                        if (selected) YukColors.Amber else YukColors.BorderSubtle,
                                        RoundedCornerShape(8.dp),
                                    )
                                    .clickable {
                                        durationMin = m
                                        saveSettings(nextDurMin = m)
                                    }
                                    .padding(horizontal = 10.dp, vertical = 7.dp),
                            ) {
                                Text(
                                    text = label,
                                    color = if (selected) YukColors.OnAmber else YukColors.TextSecondary,
                                    fontSize = 12.sp,
                                    fontWeight = FontWeight.Bold,
                                )
                            }
                        }
                    }
                }

                Text("Mode Penyusup", color = YukColors.TextSecondary, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf("single" to "1 Penyusup", "double" to "2 Penyusup", "random" to "Acak").forEach { (id, label) ->
                        Box(
                            modifier = Modifier
                                .weight(1f)
                                .clip(RoundedCornerShape(8.dp))
                                .background(if (spyMode == id) YukColors.Amber else YukColors.BgDeep)
                                .clickable {
                                    spyMode = id
                                    saveSettings(nextMode = id)
                                }
                                .padding(vertical = 8.dp),
                            contentAlignment = Alignment.Center,
                        ) {
                            Text(label, color = if (spyMode == id) YukColors.OnAmber else YukColors.TextSecondary, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        }
                    }
                }

                Text("Paket Kata", color = YukColors.TextSecondary, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                KATA_PACK_OPTIONS.forEach { (pid, plabel) ->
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

                Text("Tambah Pasangan Kata Kustom (${customPairs.size})", color = YukColors.TextSecondary, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    OutlinedTextField(
                        value = citizenWordDraft,
                        onValueChange = { citizenWordDraft = it.take(40) },
                        placeholder = { Text("Kata Warga", fontSize = 12.sp) },
                        singleLine = true,
                        colors = yukMainTextFieldColors(),
                        modifier = Modifier.weight(1f),
                    )
                    OutlinedTextField(
                        value = spyWordDraft,
                        onValueChange = { spyWordDraft = it.take(40) },
                        placeholder = { Text("Kata Penyusup", fontSize = 12.sp) },
                        singleLine = true,
                        colors = yukMainTextFieldColors(),
                        modifier = Modifier.weight(1f),
                    )
                }
                OutlinedButton(
                    onClick = {
                        val c = citizenWordDraft.trim()
                        val s = spyWordDraft.trim()
                        if (c.isNotEmpty() && s.isNotEmpty() && !c.equals(s, ignoreCase = true)) {
                            val next = customPairs + CustomWordPairInput("kk_c_${System.currentTimeMillis()}", c, s, "Kustom")
                            customPairs = next
                            citizenWordDraft = ""
                            spyWordDraft = ""
                            saveSettings(nextPairs = next)
                        }
                    },
                    enabled = citizenWordDraft.trim().isNotEmpty() && spyWordDraft.trim().isNotEmpty(),
                ) {
                    Text("+ Tambah Pasangan Kata", color = YukColors.Cyan, fontSize = 12.sp)
                }
            } else {
                val durSummary = if (durationMin == 0) "Tanpa Batas" else "$durationMin menit"
                Text("Durasi: $durSummary | Mode: ${room.spyMode}", color = YukColors.TextMuted, fontSize = 12.sp)
            }
        }

        if (isHost) {
            Button(
                onClick = { controller.dispatchAction("startKataKataRound") },
                enabled = !uiState.actionPending && activePlayersCount >= 3,
                modifier = Modifier.fillMaxWidth().height(52.dp),
                shape = RoundedCornerShape(14.dp),
                colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
            ) {
                Icon(Icons.Rounded.PlayArrow, contentDescription = null)
                Spacer(modifier = Modifier.size(6.dp))
                Text(if (activePlayersCount < 3) "Butuh Minimal 3 Pemain Aktif" else "Mulai Kata-Kata Hari Ini", fontSize = 15.sp, fontWeight = FontWeight.ExtraBold)
            }
        } else {
            StatusBanner(text = "Menunggu Host memulai ronde Kata-Kata Hari Ini...", isError = false)
        }
    }
}
