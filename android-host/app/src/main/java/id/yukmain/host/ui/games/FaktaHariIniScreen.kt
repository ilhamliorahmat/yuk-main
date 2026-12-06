package id.yukmain.host.ui.games

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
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
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import id.yukmain.host.client.CustomFactInput
import id.yukmain.host.client.NativeSessionController
import id.yukmain.host.client.NativeSessionUiState
import id.yukmain.host.client.PlayerSecretItem
import id.yukmain.host.client.RoomSnapshot
import id.yukmain.host.ui.LobbyPlayersSection
import id.yukmain.host.ui.StatusBanner
import id.yukmain.host.ui.YukColors
import id.yukmain.host.ui.YukPillTag
import id.yukmain.host.ui.yukMainTextFieldColors
import org.json.JSONArray
import org.json.JSONObject

private val FAKTA_PACK_OPTIONS = listOf(
    "hukum_sejarah" to "Hukum & Sejarah Aneh",
    "nusantara" to "Fakta Nusantara",
    "sains_alam" to "Sains & Alam",
)

@Composable
fun FaktaHariIniRoomScreen(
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

    if (room.status == "lobby" || room.faktaState == null) {
        FaktaHariIniLobbyView(snapshot, myUid, activeSeatUid, isHost, uiState, controller)
        return
    }

    val fa = room.faktaState
    val isGuesser = activeSeatUid == fa.guesserUid
    val controllerPresent = snapshot.players.any { it.uid == fa.phaseControllerUid && !it.isBrb }
    val canControlPhase = (fa.phaseControllerUid in ownedSeatUids) || (!controllerPresent && isHost)
    val actorUidForPhase = if (fa.phaseControllerUid in ownedSeatUids) fa.phaseControllerUid else activeSeatUid
    var factVisible by remember(room.currentRoundId, activeSeatUid) { mutableStateOf(false) }

    val activeBluffers = snapshot.players.filter { !it.isBrb && it.uid != fa.guesserUid }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        // Announcement Header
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
                YukPillTag("Ronde #${room.roundNumber} | Fakta Hari Ini", YukColors.SurfaceElevated, YukColors.AmberSoft)
                YukPillTag(
                    when (fa.phase) {
                        "discussion" -> "Fase Diskusi"
                        "guessing" -> "Fase Menebak"
                        else -> "Hasil Terbuka"
                    },
                    YukColors.Cyan.copy(alpha = 0.14f),
                    YukColors.Cyan,
                )
            }
            Text("Penebak Ronde Ini: ${fa.guesserName}", color = YukColors.TextPrimary, fontSize = 16.sp, fontWeight = FontWeight.ExtraBold)
            Text("Pengendali Fase: ${fa.phaseControllerName}", color = YukColors.TextMuted, fontSize = 12.sp)
        }

        // Reveal Banner
        if (fa.phase == "reveal" || room.status == "round_end") {
            val won = fa.guesserWon == true
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(16.dp))
                    .background(if (won) YukColors.Emerald.copy(alpha = 0.12f) else YukColors.Rose.copy(alpha = 0.12f))
                    .border(1.5.dp, if (won) YukColors.Emerald else YukColors.Rose, RoundedCornerShape(16.dp))
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                YukPillTag(
                    text = if (won) "PENEBAK BENAR!" else "TIM BLUFFER MENANG!",
                    bgColor = if (won) YukColors.Emerald else YukColors.Rose,
                    textColor = if (won) YukColors.OnEmerald else YukColors.OnRose,
                )
                Text("Pembawa Fakta Asli: ${fa.revealedTruthTellerName ?: "-"}", color = YukColors.EmeraldLight, fontSize = 15.sp, fontWeight = FontWeight.Bold)
                Text("Pilihan Penebak: ${fa.pickedName ?: "-"}", color = YukColors.TextSecondary, fontSize = 13.sp)

                val fullFact = buildAnnotatedString {
                    append(fa.revealedFactPrefix.orEmpty())
                    withStyle(SpanStyle(color = YukColors.AmberSoft, fontWeight = FontWeight.ExtraBold)) {
                        append("(${fa.revealedFactTwist.orEmpty()})")
                    }
                    append(fa.revealedFactSuffix.orEmpty())
                }
                Text(
                    text = fullFact,
                    color = YukColors.TextPrimary,
                    fontSize = 14.sp,
                    lineHeight = 20.sp,
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(12.dp))
                        .background(YukColors.BgDeep)
                        .padding(12.dp),
                )

                if (isHost) {
                    Spacer(modifier = Modifier.height(4.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedButton(
                            onClick = { controller.dispatchAction("returnFaktaHariIniToLobby") },
                            modifier = Modifier.weight(1f).height(44.dp),
                        ) { Text("Ke Lobi", color = YukColors.TextPrimary) }
                        Button(
                            onClick = { controller.dispatchAction("startFaktaHariIniRound") },
                            modifier = Modifier.weight(1f).height(44.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
                        ) { Text("Ronde Berikutnya", fontWeight = FontWeight.Bold) }
                    }
                }
            }
        } else if (isGuesser) {
            // Guesser Card (Zero Fact Spoiler)
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(16.dp))
                    .background(YukColors.Cyan.copy(alpha = 0.12f))
                    .border(1.5.dp, YukColors.Cyan, RoundedCornerShape(16.dp))
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Text("KAMU ADALAH PENEBAK!", color = YukColors.Cyan, fontSize = 17.sp, fontWeight = FontWeight.ExtraBold)
                Text(
                    text = "Semua pemain lain tergabung dalam Tim Bluffer. Dengarkan cerita mereka dan temukan siapa 1 orang Pembawa Fakta Asli!",
                    color = YukColors.TextSecondary,
                    fontSize = 13.sp,
                    lineHeight = 19.sp,
                )

                if (fa.phase == "guessing") {
                    Text("Pilih Tersangka Pembawa Fakta Asli:", color = YukColors.AmberSoft, fontSize = 13.sp, fontWeight = FontWeight.Bold)
                    activeBluffers.forEach { b ->
                        Button(
                            onClick = {
                                controller.dispatchAction(
                                    "submitFaktaHariIniGuess",
                                    JSONObject().put("pickedUid", b.uid).put("actAsUid", activeSeatUid),
                                )
                            },
                            modifier = Modifier.fillMaxWidth().height(46.dp),
                            shape = RoundedCornerShape(12.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
                        ) {
                            Text("Pilih ${b.displayName}", fontWeight = FontWeight.ExtraBold)
                        }
                    }
                }
            }
        } else if (secret != null) {
            // Bluffer Card with Fact Privacy Shield
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(16.dp))
                    .background(YukColors.SurfaceCard)
                    .border(1.dp, YukColors.BorderStrong, RoundedCornerShape(16.dp))
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                    Text(
                        text = if (secret.isTruthTeller) "KAMU PEMBAWA FAKTA ASLI" else "KAMU TIM BLUFFER",
                        color = if (secret.isTruthTeller) YukColors.EmeraldLight else YukColors.AmberSoft,
                        fontSize = 13.sp,
                        fontWeight = FontWeight.ExtraBold,
                    )
                    OutlinedButton(
                        onClick = { factVisible = !factVisible },
                        modifier = Modifier.height(36.dp),
                        contentPadding = PaddingValues(horizontal = 10.dp),
                    ) {
                        Icon(if (factVisible) Icons.Rounded.VisibilityOff else Icons.Rounded.Visibility, contentDescription = null, tint = YukColors.AmberSoft, modifier = Modifier.size(16.dp))
                        Spacer(modifier = Modifier.size(6.dp))
                        Text(if (factVisible) "Tutup" else "Intip Fakta", color = YukColors.AmberSoft, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                    }
                }

                if (!factVisible) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(12.dp))
                            .background(YukColors.BgDeep)
                            .clickable { factVisible = true }
                            .padding(18.dp),
                        horizontalArrangement = Arrangement.Center,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Icon(Icons.Rounded.Lock, contentDescription = null, tint = YukColors.Amber, modifier = Modifier.size(18.dp))
                        Spacer(modifier = Modifier.size(8.dp))
                        Text("Ketuk untuk melihat fakta (pastikan Penebak tidak melihat)", color = YukColors.TextSecondary, fontSize = 12.sp)
                    }
                } else {
                    Text(
                        text = "Pembawa Fakta Asli di timmu: ${secret.truthTellerName ?: "-"}",
                        color = YukColors.EmeraldLight,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold,
                    )
                    val factText = buildAnnotatedString {
                        append(secret.factPrefix.orEmpty())
                        withStyle(SpanStyle(color = YukColors.AmberSoft, fontWeight = FontWeight.ExtraBold)) {
                            append("(${secret.factTwist.orEmpty()})")
                        }
                        append(secret.factSuffix.orEmpty())
                    }
                    Text(
                        text = factText,
                        color = YukColors.TextPrimary,
                        fontSize = 14.sp,
                        lineHeight = 20.sp,
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(12.dp))
                            .background(YukColors.BgDeep)
                            .padding(12.dp),
                    )
                    Text(
                        text = if (secret.isTruthTeller) {
                            "Sampaikan fakta asli di dalam tanda kurung dengan meyakinkan!"
                        } else {
                            "Karang versi palsu untuk menggantikan bagian di dalam tanda kurung agar ${fa.guesserName} memilihmu!"
                        },
                        color = YukColors.TextMuted,
                        fontSize = 12.sp,
                    )
                }
            }
        }

        // Phase Controller Bar
        if (fa.phase != "reveal" && room.status != "round_end") {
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
                    text = if (canControlPhase) "Kontrol Fase (Kamu)" else "Pengendali Fase: ${fa.phaseControllerName}",
                    color = YukColors.AmberSoft,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Bold,
                )
                if (canControlPhase) {
                    if (fa.phase == "discussion") {
                        Button(
                            onClick = {
                                controller.dispatchAction(
                                    "advanceFaktaHariIniPhase",
                                    JSONObject().put("direction", "next").put("actAsUid", actorUidForPhase),
                                )
                            },
                            modifier = Modifier.fillMaxWidth().height(44.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
                        ) { Text("Lanjut ke Fase Menebak", fontWeight = FontWeight.Bold) }
                    } else {
                        OutlinedButton(
                            onClick = {
                                controller.dispatchAction(
                                    "advanceFaktaHariIniPhase",
                                    JSONObject().put("direction", "back").put("actAsUid", actorUidForPhase),
                                )
                            },
                            modifier = Modifier.fillMaxWidth().height(44.dp),
                        ) { Text("Kembali ke Diskusi", color = YukColors.TextPrimary) }
                    }
                }
            }
        }
    }
}

@Composable
private fun FaktaHariIniLobbyView(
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
        mutableStateOf(room.enabledPacks.ifEmpty { listOf("hukum_sejarah", "nusantara") })
    }
    var customFacts by remember(room.customFacts) { mutableStateOf(room.customFacts) }
    var prefixDraft by remember { mutableStateOf("") }
    var twistDraft by remember { mutableStateOf("") }
    var suffixDraft by remember { mutableStateOf(".") }

    fun saveSettings(nextPacks: List<String> = selectedPacks, nextFacts: List<CustomFactInput> = customFacts) {
        val arr = JSONArray()
        nextFacts.forEach { f ->
            arr.put(
                JSONObject()
                    .put("id", f.id)
                    .put("prefix", f.prefix)
                    .put("twist", f.twist)
                    .put("suffix", f.suffix)
                    .put("category", f.category),
            )
        }
        controller.dispatchAction(
            "updateFaktaHariIniSettings",
            JSONObject().put("enabledPacks", NativeSessionController.stringArray(nextPacks)).put("customFacts", arr),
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
                Text("Pengaturan Fakta Hari Ini", color = YukColors.TextPrimary, fontSize = 14.sp, fontWeight = FontWeight.Bold)
            }
            if (isHost) {
                FAKTA_PACK_OPTIONS.forEach { (pid, plabel) ->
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
                OutlinedTextField(value = prefixDraft, onValueChange = { prefixDraft = it.take(120) }, label = { Text("Awalan Kalimat Fakta") }, singleLine = true, colors = yukMainTextFieldColors(), modifier = Modifier.fillMaxWidth())
                OutlinedTextField(value = twistDraft, onValueChange = { twistDraft = it.take(100) }, label = { Text("Isi Fakta dalam Kurung (...)") }, singleLine = true, colors = yukMainTextFieldColors(), modifier = Modifier.fillMaxWidth())
                OutlinedTextField(value = suffixDraft, onValueChange = { suffixDraft = it.take(40) }, label = { Text("Akhiran (mis. titik)") }, singleLine = true, colors = yukMainTextFieldColors(), modifier = Modifier.fillMaxWidth())
                OutlinedButton(
                    onClick = {
                        val p = prefixDraft.trim()
                        val t = twistDraft.trim()
                        if (p.isNotEmpty() && t.isNotEmpty()) {
                            val next = customFacts + CustomFactInput("fakta_c_${System.currentTimeMillis()}", "$p ", t, suffixDraft.ifEmpty { "." }, "Kustom")
                            customFacts = next
                            prefixDraft = ""
                            twistDraft = ""
                            saveSettings(nextFacts = next)
                        }
                    },
                    enabled = prefixDraft.trim().isNotEmpty() && twistDraft.trim().isNotEmpty(),
                ) { Text("+ Tambah Fakta Kustom", color = YukColors.Cyan, fontSize = 12.sp) }
            } else {
                Text("Paket aktif: ${room.enabledPacks.joinToString(", ")}", color = YukColors.TextMuted, fontSize = 12.sp)
            }
        }

        if (isHost) {
            Button(
                onClick = { controller.dispatchAction("startFaktaHariIniRound") },
                enabled = !uiState.actionPending && activePlayersCount >= 3,
                modifier = Modifier.fillMaxWidth().height(52.dp),
                shape = RoundedCornerShape(14.dp),
                colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
            ) {
                Icon(Icons.Rounded.PlayArrow, contentDescription = null)
                Spacer(modifier = Modifier.size(6.dp))
                Text(if (activePlayersCount < 3) "Butuh Minimal 3 Pemain" else "Mulai Fakta Hari Ini", fontSize = 15.sp, fontWeight = FontWeight.ExtraBold)
            }
        } else {
            StatusBanner(text = "Menunggu Host memulai Fakta Hari Ini...", isError = false)
        }
    }
}
