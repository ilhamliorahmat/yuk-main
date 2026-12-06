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
import androidx.compose.material3.AlertDialog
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
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import id.yukmain.host.client.CustomLocationInput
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

private val SPYFALL_PACK_OPTIONS = listOf(
    "nusantara" to "Nusantara & Kota",
    "klasik" to "Klasik & Profesi",
    "ekstra" to "Seru & Fantasi",
)

@Composable
fun SpyfallRoomScreen(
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
        SpyfallLobbyView(snapshot, myUid, activeSeatUid, isHost, uiState, controller)
        return
    }

    var cardVisible by remember(room.currentRoundId, activeSeatUid) { mutableStateOf(false) }
    var showGuessDialog by remember { mutableStateOf(false) }
    val crossedLocations = remember(room.currentRoundId) { mutableStateListOf<String>() }

    var nowMs by remember { mutableStateOf(System.currentTimeMillis()) }
    LaunchedEffect(room.roundEndsAtMs, room.status) {
        while (room.status == "playing" && room.roundEndsAtMs > 0L) {
            nowMs = System.currentTimeMillis()
            delay(1000L)
        }
    }
    val remainingSec = ((room.roundEndsAtMs - nowMs).coerceAtLeast(0L) / 1000L).toInt()
    val activePlayers = snapshot.players.filter { !it.isBrb }

    val allCandidateLocations = remember(room.selectedLocationNames, uiState.packCatalog, room.customLocations, room.enabledPacks) {
        if (room.selectedLocationNames.isNotEmpty()) {
            room.selectedLocationNames
        } else {
            val packLocs = uiState.packCatalog.spyfallLocations
                .filter { room.enabledPacks.isEmpty() || it.packId in room.enabledPacks }
                .map { it.name }
            (packLocs + room.customLocations.map { it.name }).distinct()
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        // Timer & Round Header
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
                Text("Ronde #${room.roundNumber} | Yang Bener Yang Mana", color = YukColors.TextPrimary, fontSize = 14.sp, fontWeight = FontWeight.Bold)
                val firstSpeakerName = snapshot.players.firstOrNull { it.uid == room.firstSpeakerUid }?.displayName
                if (!firstSpeakerName.isNullOrBlank()) {
                    Text("Penanya pertama: $firstSpeakerName", color = YukColors.TextMuted, fontSize = 11.sp)
                }
            }
            if (room.status != "round_end") {
                val untimed = room.roundEndsAtMs <= 0L
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(4.dp),
                ) {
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
                onClick = { controller.dispatchAction("resolveRoundTimeout") },
                modifier = Modifier.fillMaxWidth().height(46.dp),
                colors = ButtonDefaults.buttonColors(containerColor = YukColors.Rose, contentColor = YukColors.OnRose),
            ) {
                Text("Waktu Habis! Selesaikan Ronde", fontWeight = FontWeight.Bold)
            }
        }

        // Round End Banner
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
                    text = if (res.winnerTeam == "warga") "WARGA MENANG" else "MATA-MATA MENANG",
                    bgColor = if (res.winnerTeam == "warga") YukColors.Emerald else YukColors.Rose,
                    textColor = if (res.winnerTeam == "warga") YukColors.OnEmerald else YukColors.OnRose,
                )
                Text(text = res.reason, color = YukColors.TextPrimary, fontSize = 14.sp, fontWeight = FontWeight.Bold)
                Text(text = "Lokasi Asli: ${res.locationName}", color = YukColors.AmberSoft, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                Text(text = "Mata-Mata: ${res.spyNames.joinToString(", ")}", color = YukColors.Rose, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)

                if (isHost) {
                    Spacer(modifier = Modifier.height(4.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedButton(
                            onClick = { controller.dispatchAction("returnRoomToLobby") },
                            modifier = Modifier.weight(1f).height(44.dp),
                        ) {
                            Text("Ke Lobi", color = YukColors.TextPrimary)
                        }
                        Button(
                            onClick = { controller.dispatchAction("startSpyfallRound") },
                            modifier = Modifier.weight(1f).height(44.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
                        ) {
                            Text("Main Lagi", fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }
        }

        // Role Secret Card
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
                    Text("Kartu Rahasia", color = YukColors.TextMuted, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                    OutlinedButton(
                        onClick = { cardVisible = !cardVisible },
                        modifier = Modifier.height(36.dp),
                        contentPadding = PaddingValues(horizontal = 10.dp),
                    ) {
                        Icon(
                            if (cardVisible) Icons.Rounded.VisibilityOff else Icons.Rounded.Visibility,
                            contentDescription = null,
                            tint = YukColors.AmberSoft,
                            modifier = Modifier.size(16.dp),
                        )
                        Spacer(modifier = Modifier.size(6.dp))
                        Text(if (cardVisible) "Tutup Kartu" else "Intip Peran", color = YukColors.AmberSoft, fontSize = 12.sp, fontWeight = FontWeight.Bold)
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
                        Icon(Icons.Rounded.Lock, contentDescription = null, tint = YukColors.Amber, modifier = Modifier.size(18.dp))
                        Spacer(modifier = Modifier.size(8.dp))
                        Text("Ketuk untuk melihat peran & lokasi rahasia", color = YukColors.TextSecondary, fontSize = 13.sp)
                    }
                } else if (secret.isSpy) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(12.dp))
                            .background(YukColors.Rose.copy(alpha = 0.14f))
                            .border(1.dp, YukColors.Rose, RoundedCornerShape(12.dp))
                            .padding(14.dp),
                        verticalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        Text("KAMU ADALAH MATA-MATA!", color = YukColors.Rose, fontSize = 17.sp, fontWeight = FontWeight.ExtraBold)
                        Text(
                            text = "Pura-pura tahu lokasinya, simak pertanyaan Warga, lalu tebak lokasi yang tepat sebelum ketahuan!",
                            color = YukColors.TextSecondary,
                            fontSize = 12.sp,
                        )
                        Button(
                            onClick = { showGuessDialog = true },
                            enabled = room.status == "playing" || room.status == "voting",
                            modifier = Modifier.fillMaxWidth().height(44.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
                        ) {
                            Text("Tebak Lokasi Sekarang", fontWeight = FontWeight.Bold)
                        }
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
                        Text("LOKASI: ${secret.locationName ?: "-"}", color = YukColors.Emerald, fontSize = 16.sp, fontWeight = FontWeight.ExtraBold)
                        Text("Peranmu: ${secret.roleName ?: "Warga"}", color = YukColors.TextPrimary, fontSize = 14.sp, fontWeight = FontWeight.SemiBold)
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
                Text(
                    text = "VOTING TUDUHAN: ${vote.targetName}",
                    color = YukColors.Rose,
                    fontSize = 15.sp,
                    fontWeight = FontWeight.ExtraBold,
                )
                Text(
                    text = "Diajukan oleh ${vote.initiatorName}. Suara masuk: ${vote.votes.size}",
                    color = YukColors.TextSecondary,
                    fontSize = 12.sp,
                )
                if (activeSeatUid != vote.targetUid) {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(
                            onClick = {
                                controller.dispatchAction(
                                    "castAccusationVote",
                                    JSONObject().put("choice", "yes").put("vote", "yes").put("actAsUid", activeSeatUid),
                                )
                            },
                            modifier = Modifier.weight(1f).height(44.dp),
                            colors = ButtonDefaults.buttonColors(
                                containerColor = if (myVote == "yes") YukColors.Rose else YukColors.SurfaceElevated,
                                contentColor = if (myVote == "yes") YukColors.OnRose else YukColors.TextPrimary,
                            ),
                        ) {
                            Text("Setuju (${vote.votes.values.count { it == "yes" }})", fontWeight = FontWeight.Bold)
                        }
                        Button(
                            onClick = {
                                controller.dispatchAction(
                                    "castAccusationVote",
                                    JSONObject().put("choice", "no").put("vote", "no").put("actAsUid", activeSeatUid),
                                )
                            },
                            modifier = Modifier.weight(1f).height(44.dp),
                            colors = ButtonDefaults.buttonColors(
                                containerColor = if (myVote == "no") YukColors.Emerald else YukColors.SurfaceElevated,
                                contentColor = if (myVote == "no") YukColors.OnEmerald else YukColors.TextPrimary,
                            ),
                        ) {
                            Text("Tolak (${vote.votes.values.count { it == "no" }})", fontWeight = FontWeight.Bold)
                        }
                    }
                } else {
                    Text("Kamu sedang dituduh! Tunggu hasil suara pemain lain.", color = YukColors.AmberSoft, fontSize = 12.sp)
                }
                if (isHost || vote.initiatorUid in ownedSeatUids) {
                    TextButton(onClick = { controller.dispatchAction("cancelActiveVoteOrSpyGuess") }) {
                        Text("Batalkan Voting", color = YukColors.TextMuted, fontSize = 12.sp)
                    }
                }
            }
        }

        // Accuse Player Section
        if (room.status == "playing" && room.activeVote == null) {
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
                    Text("Tuduh Tersangka Mata-Mata", color = YukColors.TextPrimary, fontSize = 14.sp, fontWeight = FontWeight.Bold)
                }
                activePlayers.filter { it.uid != activeSeatUid }.forEach { target ->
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
                                    "initiateAccusationVote",
                                    JSONObject().put("targetUid", target.uid).put("actAsUid", activeSeatUid),
                                )
                            },
                            modifier = Modifier.height(34.dp),
                            contentPadding = PaddingValues(horizontal = 10.dp),
                        ) {
                            Text("Tuduh", color = YukColors.RoseLight, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }
        }

        // Interactive Location Checklist
        if (allCandidateLocations.isNotEmpty()) {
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
                    text = "Daftar Kemungkinan Lokasi (Ketuk untuk Coret)",
                    color = YukColors.TextPrimary,
                    fontSize = 13.sp,
                    fontWeight = FontWeight.Bold,
                )
                allCandidateLocations.chunked(2).forEach { pair ->
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        pair.forEach { loc ->
                            val crossed = loc in crossedLocations
                            Box(
                                modifier = Modifier
                                    .weight(1f)
                                    .clip(RoundedCornerShape(8.dp))
                                    .background(if (crossed) YukColors.SurfaceCard else YukColors.BgDeep)
                                    .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(8.dp))
                                    .clickable {
                                        if (crossed) crossedLocations.remove(loc) else crossedLocations.add(loc)
                                    }
                                    .padding(horizontal = 10.dp, vertical = 8.dp),
                            ) {
                                Text(
                                    text = loc,
                                    color = if (crossed) YukColors.TextDim else YukColors.TextSecondary,
                                    fontSize = 12.sp,
                                    textDecoration = if (crossed) TextDecoration.LineThrough else null,
                                )
                            }
                        }
                        if (pair.size == 1) Spacer(modifier = Modifier.weight(1f))
                    }
                }
            }
        }
    }

    if (showGuessDialog) {
        var customGuess by remember { mutableStateOf("") }
        AlertDialog(
            onDismissRequest = { showGuessDialog = false },
            containerColor = YukColors.SurfaceCard,
            titleContentColor = YukColors.TextPrimary,
            title = { Text("Tebak Lokasi Rahasia", fontWeight = FontWeight.Bold) },
            text = {
                Column(
                    modifier = Modifier.verticalScroll(rememberScrollState()),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Text("Pilih lokasi dari daftar atau ketik langsung:", color = YukColors.TextMuted, fontSize = 12.sp)
                    allCandidateLocations.forEach { loc ->
                        OutlinedButton(
                            onClick = {
                                showGuessDialog = false
                                controller.dispatchAction(
                                    "submitSpyLocationGuess",
                                    JSONObject().put("guessedLocation", loc).put("actAsUid", activeSeatUid),
                                )
                            },
                            modifier = Modifier.fillMaxWidth(),
                        ) {
                            Text(loc, color = YukColors.TextPrimary)
                        }
                    }
                    OutlinedTextField(
                        value = customGuess,
                        onValueChange = { customGuess = it.take(50) },
                        label = { Text("Atau tulis manual") },
                        singleLine = true,
                        colors = yukMainTextFieldColors(),
                        modifier = Modifier.fillMaxWidth(),
                    )
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        showGuessDialog = false
                        controller.dispatchAction(
                            "submitSpyLocationGuess",
                            JSONObject().put("guessedLocation", customGuess.trim()).put("actAsUid", activeSeatUid),
                        )
                    },
                    enabled = customGuess.trim().isNotEmpty(),
                    colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
                ) {
                    Text("Kirim Tebakan", fontWeight = FontWeight.Bold)
                }
            },
            dismissButton = {
                TextButton(onClick = { showGuessDialog = false }) { Text("Batal", color = YukColors.TextMuted) }
            },
        )
    }
}

@Composable
private fun SpyfallLobbyView(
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
        mutableStateOf(room.enabledPacks.ifEmpty { listOf("nusantara", "klasik") })
    }
    var customLocs by remember(room.customLocations) { mutableStateOf(room.customLocations) }
    var newLocName by remember { mutableStateOf("") }
    var newLocRoles by remember { mutableStateOf("") }

    fun saveSettings(
        nextDurMin: Int = durationMin,
        nextMode: String = spyMode,
        nextPacks: List<String> = selectedPacks,
        nextCustom: List<CustomLocationInput> = customLocs,
    ) {
        val customArr = JSONArray()
        nextCustom.forEach { loc ->
            customArr.put(
                JSONObject()
                    .put("id", loc.id)
                    .put("name", loc.name)
                    .put("category", loc.category)
                    .put("roles", NativeSessionController.stringArray(loc.roles)),
            )
        }
        controller.dispatchAction(
            "updateSpyfallSettings",
            JSONObject()
                .put("roundDurationSec", nextDurMin * 60)
                .put("spyMode", nextMode)
                .put("enabledPacks", NativeSessionController.stringArray(nextPacks))
                .put("customLocations", customArr),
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
                Text("Pengaturan Yang Bener Yang Mana", color = YukColors.TextPrimary, fontSize = 14.sp, fontWeight = FontWeight.Bold)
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

                Text("Jumlah Mata-Mata", color = YukColors.TextSecondary, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf("single" to "1 Spy", "double" to "2 Spy", "random" to "Acak").forEach { (id, label) ->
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

                Text("Paket Lokasi", color = YukColors.TextSecondary, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                SPYFALL_PACK_OPTIONS.forEach { (pid, plabel) ->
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

                Text("Tambah Lokasi Kustom (${customLocs.size})", color = YukColors.TextSecondary, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    OutlinedTextField(
                        value = newLocName,
                        onValueChange = { newLocName = it.take(40) },
                        placeholder = { Text("Nama Lokasi", fontSize = 12.sp) },
                        singleLine = true,
                        colors = yukMainTextFieldColors(),
                        modifier = Modifier.weight(1f),
                    )
                    OutlinedTextField(
                        value = newLocRoles,
                        onValueChange = { newLocRoles = it.take(120) },
                        placeholder = { Text("Peran (pisah koma)", fontSize = 12.sp) },
                        singleLine = true,
                        colors = yukMainTextFieldColors(),
                        modifier = Modifier.weight(1f),
                    )
                }
                OutlinedButton(
                    onClick = {
                        val name = newLocName.trim()
                        val roles = newLocRoles.split(',').map { it.trim() }.filter { it.isNotEmpty() }
                        if (name.isNotEmpty()) {
                            val next = customLocs + CustomLocationInput(
                                id = "custom_${System.currentTimeMillis()}",
                                name = name,
                                category = "Kustom",
                                roles = if (roles.isEmpty()) listOf("Warga", "Penjaga", "Tamu") else roles,
                            )
                            customLocs = next
                            newLocName = ""
                            newLocRoles = ""
                            saveSettings(nextCustom = next)
                        }
                    },
                    enabled = newLocName.trim().isNotEmpty(),
                ) {
                    Text("+ Tambah Lokasi Kustom", color = YukColors.Cyan, fontSize = 12.sp)
                }
            } else {
                val durSummary = if (durationMin == 0) "Tanpa Batas" else "$durationMin menit"
                Text(
                    text = "Durasi: $durSummary | Mode: ${room.spyMode} | Paket: ${room.enabledPacks.joinToString(", ")}",
                    color = YukColors.TextMuted,
                    fontSize = 12.sp,
                )
            }
        }

        if (isHost) {
            Button(
                onClick = { controller.dispatchAction("startSpyfallRound") },
                enabled = !uiState.actionPending && activePlayersCount >= 3,
                modifier = Modifier
                    .fillMaxWidth()
                    .height(52.dp),
                shape = RoundedCornerShape(14.dp),
                colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
            ) {
                Icon(Icons.Rounded.PlayArrow, contentDescription = null)
                Spacer(modifier = Modifier.size(6.dp))
                Text(
                    text = if (activePlayersCount < 3) "Butuh Minimal 3 Pemain Aktif" else "Mulai Permainan",
                    fontSize = 15.sp,
                    fontWeight = FontWeight.ExtraBold,
                )
            }
        } else {
            StatusBanner(text = "Menunggu Host memulai ronde Yang Bener Yang Mana...", isError = false)
        }
    }
}
