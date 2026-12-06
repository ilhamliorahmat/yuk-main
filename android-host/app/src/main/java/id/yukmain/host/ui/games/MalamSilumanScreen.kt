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
import androidx.compose.material.icons.rounded.NightsStay
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material.icons.rounded.Shield
import androidx.compose.material.icons.rounded.Visibility
import androidx.compose.material.icons.rounded.VisibilityOff
import androidx.compose.material.icons.rounded.WbSunny
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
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
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import id.yukmain.host.client.MalamSilumanRoleTogglesItem
import id.yukmain.host.client.MalamSilumanSettingsItem
import id.yukmain.host.client.NativeSessionController
import id.yukmain.host.client.NativeSessionUiState
import id.yukmain.host.client.PlayerSecretItem
import id.yukmain.host.client.RoomSnapshot
import id.yukmain.host.ui.LobbyPlayersSection
import id.yukmain.host.ui.StatusBanner
import id.yukmain.host.ui.YukColors
import id.yukmain.host.ui.YukPillTag
import org.json.JSONObject

private val ROLE_DISPLAY_NAMES = mapOf(
    "siluman" to "Siluman",
    "siluman_bayangan" to "Siluman Bayangan",
    "penerawang" to "Penerawang",
    "tabib" to "Tabib",
    "pemburu" to "Pemburu",
    "pak_rt" to "Pak RT",
    "tumbal" to "Tumbal",
    "warga" to "Warga",
)

@Composable
fun MalamSilumanRoomScreen(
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

    if (room.status == "lobby" || room.malamSilumanState == null) {
        MalamSilumanLobbyView(snapshot, myUid, activeSeatUid, isHost, uiState, controller)
        return
    }

    val ms = room.malamSilumanState
    var roleVisible by remember(room.currentRoundId, activeSeatUid) { mutableStateOf(false) }
    var selectedNightTarget by remember(room.currentRoundId, ms.nightNumber, activeSeatUid) { mutableStateOf<String?>(null) }
    var selectedVoteTarget by remember(room.currentRoundId, ms.dayNumber, activeSeatUid) { mutableStateOf<String?>(null) }
    var selectedHunterTarget by remember(room.currentRoundId, ms.pendingHunterUid) { mutableStateOf<String?>(null) }

    val isLiving = activeSeatUid in ms.livingUids
    val isParticipant = activeSeatUid in ms.participantUids
    val myRole = secret?.wolfRole ?: "warga"
    val myRoleMeta = uiState.packCatalog.malamSilumanRoles[myRole]
    val myRoleName = myRoleMeta?.name ?: (ROLE_DISPLAY_NAMES[myRole] ?: "Warga")
    val myTeam = secret?.wolfTeam ?: myRoleMeta?.team ?: "warga"
    val isWolf = myRole == "siluman" || myRole == "siluman_bayangan"

    val hasSubmittedNight = activeSeatUid in ms.submittedNightUids
    val hasSubmittedVote = activeSeatUid in ms.submittedVoteUids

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
                YukPillTag("Ronde #${room.roundNumber} | Malam Siluman", YukColors.SurfaceElevated, YukColors.AmberSoft)
                YukPillTag(
                    when (ms.phase) {
                        "night" -> "Malam #${ms.nightNumber}"
                        "dawn" -> "Fajar #${ms.dayNumber}"
                        "day_discussion" -> "Diskusi Siang #${ms.dayNumber}"
                        "day_voting" -> "Voting Eksekusi"
                        "hunter_revenge" -> "Tembakan Pemburu"
                        else -> "Akhir Desa"
                    },
                    if (ms.phase == "night") YukColors.Violet.copy(alpha = 0.15f) else YukColors.BgDeep,
                    if (ms.phase == "night") YukColors.Violet else YukColors.Cyan,
                )
            }
            Text(
                text = "Hidup: ${ms.livingUids.size}/${ms.participantUids.size} warga",
                color = YukColors.TextPrimary,
                fontSize = 15.sp,
                fontWeight = FontWeight.Bold,
            )
            val deckSummary = ms.activeDeckComposition
                .groupingBy { ROLE_DISPLAY_NAMES[it] ?: it }
                .eachCount()
                .entries
                .joinToString(", ") { "${it.value}x ${it.key}" }
            if (deckSummary.isNotEmpty()) {
                Text("Komposisi Peran: $deckSummary", color = YukColors.TextMuted, fontSize = 11.sp)
            }
        }

        // Round End Reveal
        if (room.status == "round_end" && room.lastRoundResult != null) {
            val res = room.lastRoundResult
            val bannerBg = when (res.winnerTeam) {
                "warga" -> YukColors.Emerald.copy(alpha = 0.14f)
                "tumbal" -> YukColors.Violet.copy(alpha = 0.14f)
                else -> YukColors.Rose.copy(alpha = 0.14f)
            }
            val bannerBorder = when (res.winnerTeam) {
                "warga" -> YukColors.Emerald
                "tumbal" -> YukColors.Violet
                else -> YukColors.Rose
            }
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(16.dp))
                    .background(bannerBg)
                    .border(1.5.dp, bannerBorder, RoundedCornerShape(16.dp))
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Text(
                    text = when (res.winnerTeam) {
                        "warga" -> "TIM WARGA MENANG!"
                        "tumbal" -> "TUMBAL MENANG SOLO!"
                        else -> "TIM SILUMAN MENANG!"
                    },
                    color = bannerBorder,
                    fontSize = 16.sp,
                    fontWeight = FontWeight.ExtraBold,
                )
                Text(text = res.reason, color = YukColors.TextSecondary, fontSize = 13.sp, lineHeight = 19.sp)
                if (ms.revealedRolesByUid.isNotEmpty()) {
                    Text("Peran Terungkap:", color = YukColors.AmberSoft, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                    ms.participantUids.forEach { uid ->
                        val pName = ms.participantNamesByUid[uid] ?: uid
                        val rId = ms.revealedRolesByUid[uid] ?: "warga"
                        val rLabel = ROLE_DISPLAY_NAMES[rId] ?: rId
                        val aliveTag = if (uid in ms.livingUids) "Hidup" else "Gugur"
                        Text("  $pName: $rLabel ($aliveTag)", color = YukColors.TextPrimary, fontSize = 12.sp)
                    }
                }
                if (isHost) {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(top = 4.dp)) {
                        Button(
                            onClick = { controller.dispatchAction("startMalamSilumanRound") },
                            enabled = !uiState.actionPending,
                            modifier = Modifier.weight(1f).height(46.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
                        ) {
                            Text("Main Lagi", fontWeight = FontWeight.Bold)
                        }
                        OutlinedButton(
                            onClick = { controller.dispatchAction("returnMalamSilumanToLobby") },
                            enabled = !uiState.actionPending,
                            modifier = Modifier.height(46.dp),
                        ) {
                            Text("Ke Lobi", color = YukColors.TextPrimary)
                        }
                    }
                }
            }
        }

        // Private Role Card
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
                Text(
                    text = if (isLiving) "Kartu Peran Rahasia" else "Kartu Peran (Gugur)",
                    color = YukColors.TextMuted,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Bold,
                )
                OutlinedButton(
                    onClick = { roleVisible = !roleVisible },
                    modifier = Modifier.height(34.dp),
                    contentPadding = PaddingValues(horizontal = 10.dp),
                ) {
                    Icon(if (roleVisible) Icons.Rounded.VisibilityOff else Icons.Rounded.Visibility, contentDescription = null, modifier = Modifier.size(15.dp))
                    Spacer(modifier = Modifier.size(4.dp))
                    Text(if (roleVisible) "Tutup" else "Lihat", fontSize = 11.sp)
                }
            }
            if (!roleVisible) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(12.dp))
                        .background(YukColors.BgDeep)
                        .clickable { roleVisible = true }
                        .padding(14.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    Icon(Icons.Rounded.Lock, contentDescription = null, tint = YukColors.Amber)
                    Text("Ketuk untuk melihat peran rahasia & catatan malammu", color = YukColors.TextSecondary, fontSize = 13.sp)
                }
            } else if (!isParticipant || secret == null) {
                Text("Kamu menjadi penonton pada ronde ini.", color = YukColors.TextMuted, fontSize = 12.sp)
            } else {
                val cardBg = when (myTeam) {
                    "siluman" -> YukColors.Rose.copy(alpha = 0.14f)
                    "netral" -> YukColors.Violet.copy(alpha = 0.14f)
                    else -> YukColors.Emerald.copy(alpha = 0.14f)
                }
                val cardBorder = when (myTeam) {
                    "siluman" -> YukColors.Rose
                    "netral" -> YukColors.Violet
                    else -> YukColors.Emerald
                }
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(12.dp))
                        .background(YukColors.BgDeep)
                        .background(cardBg)
                        .border(1.dp, cardBorder, RoundedCornerShape(12.dp))
                        .padding(14.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    Text(
                        text = myRoleMeta?.teamLabel?.uppercase() ?: myTeam.uppercase(),
                        color = YukColors.AmberSoft,
                        fontSize = 11.sp,
                        fontWeight = FontWeight.ExtraBold,
                    )
                    Text(text = myRoleName, color = cardBorder, fontSize = 20.sp, fontWeight = FontWeight.ExtraBold)
                    if (!myRoleMeta?.summary.isNullOrBlank()) {
                        Text(text = myRoleMeta!!.summary, color = YukColors.TextSecondary, fontSize = 12.sp)
                    }
                    if (secret.fellowWolves.isNotEmpty()) {
                        val mates = secret.fellowWolves.joinToString(", ") {
                            "${it.displayName} (${ROLE_DISPLAY_NAMES[it.role] ?: it.role})"
                        }
                        Text("Rekan Siluman: $mates", color = YukColors.Rose, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                    }
                    if (secret.peekHistory.isNotEmpty()) {
                        Text("Catatan Teropong Penerawang:", color = YukColors.Cyan, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        secret.peekHistory.forEach { p ->
                            val auraLabel = if (p.apparentTeam == "siluman") "Aura SILUMAN" else "Aura WARGA"
                            Text("  Malam #${p.night} - ${p.targetName}: $auraLabel", color = YukColors.TextPrimary, fontSize = 12.sp)
                        }
                    }
                }
            }
        }

        // Latest Dawn / Day Summaries
        if (!ms.lastNightSummary.isNullOrBlank() || !ms.lastDaySummary.isNullOrBlank() || !ms.lastHunterSummary.isNullOrBlank()) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(16.dp))
                    .background(YukColors.SurfaceCard)
                    .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(16.dp))
                    .padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                Text("Berita Desa Terbaru", color = YukColors.AmberSoft, fontSize = 13.sp, fontWeight = FontWeight.Bold)
                ms.lastNightSummary?.let { Text("Fajar: $it", color = YukColors.TextSecondary, fontSize = 12.sp) }
                ms.lastDaySummary?.let { Text("Siang: $it", color = YukColors.TextSecondary, fontSize = 12.sp) }
                ms.lastHunterSummary?.let { Text("Pemburu: $it", color = YukColors.RoseLight, fontSize = 12.sp) }
            }
        }

        // Phase Action Boxes
        when (ms.phase) {
            "night" -> {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(16.dp))
                        .background(YukColors.SurfaceElevated)
                        .background(YukColors.Violet.copy(alpha = 0.15f))
                        .border(1.5.dp, YukColors.Violet, RoundedCornerShape(16.dp))
                        .padding(14.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Icon(Icons.Rounded.NightsStay, contentDescription = null, tint = YukColors.Violet)
                        Text(
                            text = "Aksi Malam #${ms.nightNumber} (${ms.submittedNightUids.size}/${ms.livingUids.size})",
                            color = YukColors.Violet,
                            fontSize = 14.sp,
                            fontWeight = FontWeight.Bold,
                        )
                    }
                    if (!isLiving) {
                        StatusBanner("Kamu sudah gugur atau bukan peserta aktif malam ini.", isError = false)
                    } else if (hasSubmittedNight) {
                        StatusBanner("Aksi malammu sudah terkirim! Menunggu pemain hidup lainnya...", isError = false)
                    } else {
                        val hasActiveNightChoice = isWolf || myRole == "penerawang" || myRole == "tabib"
                        if (!myRoleMeta?.nightActionHint.isNullOrBlank()) {
                            Text(myRoleMeta!!.nightActionHint, color = YukColors.TextSecondary, fontSize = 12.sp)
                        }
                        if (hasActiveNightChoice) {
                            val wolfUidSet = (secret?.fellowWolves?.map { it.uid } ?: emptyList()).toSet() + activeSeatUid
                            val candidateTargets = ms.livingUids.filter { uid ->
                                when {
                                    isWolf -> uid !in wolfUidSet
                                    myRole == "penerawang" -> uid != activeSeatUid
                                    myRole == "tabib" -> uid != secret?.lastProtectedUid
                                    else -> false
                                }
                            }
                            candidateTargets.forEach { tUid ->
                                val tName = ms.participantNamesByUid[tUid] ?: tUid
                                val selected = selectedNightTarget == tUid
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .clip(RoundedCornerShape(10.dp))
                                        .background(if (selected) YukColors.Violet.copy(alpha = 0.18f) else YukColors.BgDeep)
                                        .border(1.5.dp, if (selected) YukColors.Violet else YukColors.BorderStrong, RoundedCornerShape(10.dp))
                                        .clickable { selectedNightTarget = tUid }
                                        .padding(horizontal = 12.dp, vertical = 10.dp),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically,
                                ) {
                                    Text(
                                        text = if (tUid == activeSeatUid) "$tName (Diri Sendiri)" else tName,
                                        color = YukColors.TextPrimary,
                                        fontSize = 13.sp,
                                        fontWeight = FontWeight.SemiBold,
                                    )
                                    if (selected) Icon(Icons.Rounded.Check, contentDescription = null, tint = YukColors.Violet)
                                }
                            }
                            Button(
                                onClick = {
                                    val t = selectedNightTarget ?: return@Button
                                    controller.dispatchAction(
                                        "submitMalamSilumanNightAction",
                                        JSONObject().put("targetUid", t).put("actAsUid", activeSeatUid),
                                    )
                                },
                                enabled = selectedNightTarget != null && !uiState.actionPending,
                                modifier = Modifier.fillMaxWidth().height(48.dp),
                                colors = ButtonDefaults.buttonColors(
                                    containerColor = if (isWolf) YukColors.Rose else YukColors.Emerald,
                                    contentColor = if (isWolf) YukColors.OnRose else YukColors.OnEmerald,
                                ),
                            ) {
                                Text(myRoleMeta?.nightActionTitle ?: "Kirim Aksi Malam", fontWeight = FontWeight.Bold)
                            }
                        } else {
                            Button(
                                onClick = {
                                    controller.dispatchAction(
                                        "submitMalamSilumanNightAction",
                                        JSONObject().put("targetUid", "decoy").put("actAsUid", activeSeatUid),
                                    )
                                },
                                enabled = !uiState.actionPending,
                                modifier = Modifier.fillMaxWidth().height(48.dp),
                                colors = ButtonDefaults.buttonColors(containerColor = YukColors.Violet, contentColor = YukColors.OnViolet),
                            ) {
                                Icon(Icons.Rounded.Shield, contentDescription = null, modifier = Modifier.size(18.dp))
                                Spacer(modifier = Modifier.size(6.dp))
                                Text("Kirim Ronda Malam (Tutup Mata)", fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                    if (isHost) {
                        OutlinedButton(
                            onClick = { controller.dispatchAction("resolveMalamSilumanNight") },
                            enabled = !uiState.actionPending,
                            modifier = Modifier.fillMaxWidth().height(44.dp),
                        ) {
                            Text("Host: Akhiri Malam Sekarang", color = YukColors.AmberSoft, fontSize = 12.sp)
                        }
                    }
                }
            }

            "dawn", "day_discussion" -> {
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
                        Icon(Icons.Rounded.WbSunny, contentDescription = null, tint = YukColors.Amber)
                        Text(
                            text = if (ms.phase == "dawn") "Matahari Terbit (Fajar #${ms.dayNumber})" else "Diskusi Siang #${ms.dayNumber}",
                            color = YukColors.TextPrimary,
                            fontSize = 15.sp,
                            fontWeight = FontWeight.Bold,
                        )
                    }
                    Text(
                        text = if (ms.phase == "dawn") {
                            "Periksa kabar fajar & catatan Penerawang sebelum diskusi desa dimulai."
                        } else {
                            "Berdiskusilah bersama warga desa untuk menemukan siapa Siluman!"
                        },
                        color = YukColors.TextSecondary,
                        fontSize = 13.sp,
                    )
                    if (isHost) {
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            if (ms.phase == "dawn") {
                                Button(
                                    onClick = {
                                        controller.dispatchAction(
                                            "advanceMalamSilumanDayPhase",
                                            JSONObject().put("nextPhase", "day_discussion"),
                                        )
                                    },
                                    enabled = !uiState.actionPending,
                                    modifier = Modifier.weight(1f).height(46.dp),
                                    colors = ButtonDefaults.buttonColors(containerColor = YukColors.Cyan, contentColor = YukColors.OnCyan),
                                ) {
                                    Text("Mulai Diskusi Siang", fontWeight = FontWeight.Bold)
                                }
                            }
                            Button(
                                onClick = {
                                    controller.dispatchAction(
                                        "advanceMalamSilumanDayPhase",
                                        JSONObject().put("nextPhase", "day_voting"),
                                    )
                                },
                                enabled = !uiState.actionPending,
                                modifier = Modifier.weight(1f).height(46.dp),
                                colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
                            ) {
                                Text("Buka Voting Eksekusi", fontWeight = FontWeight.Bold)
                            }
                        }
                    } else {
                        StatusBanner("Menunggu Host membuka voting eksekusi.", isError = false)
                    }
                }
            }

            "day_voting" -> {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(16.dp))
                        .background(YukColors.SurfaceCard)
                        .border(1.5.dp, YukColors.Rose, RoundedCornerShape(16.dp))
                        .padding(14.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Icon(Icons.Rounded.Gavel, contentDescription = null, tint = YukColors.RoseLight)
                        Text(
                            text = "Voting Eksekusi Siang #${ms.dayNumber} (${ms.submittedVoteUids.size}/${ms.livingUids.size})",
                            color = YukColors.TextPrimary,
                            fontSize = 15.sp,
                            fontWeight = FontWeight.Bold,
                        )
                    }
                    if (!isLiving) {
                        StatusBanner("Pemain yang sudah gugur tidak memiliki hak suara.", isError = false)
                    } else if (hasSubmittedVote) {
                        StatusBanner("Suaramu sudah terkirim! Menunggu warga lain...", isError = false)
                    } else {
                        ms.livingUids.filter { it != activeSeatUid }.forEach { tUid ->
                            val tName = ms.participantNamesByUid[tUid] ?: tUid
                            val selected = selectedVoteTarget == tUid
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clip(RoundedCornerShape(10.dp))
                                    .background(if (selected) YukColors.Rose.copy(alpha = 0.15f) else YukColors.BgDeep)
                                    .border(1.5.dp, if (selected) YukColors.Rose else YukColors.BorderStrong, RoundedCornerShape(10.dp))
                                    .clickable { selectedVoteTarget = tUid }
                                    .padding(horizontal = 12.dp, vertical = 10.dp),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Text("Eksekusi $tName", color = YukColors.TextPrimary, fontSize = 13.sp, fontWeight = FontWeight.Bold)
                                if (selected) Icon(Icons.Rounded.Check, contentDescription = null, tint = YukColors.Rose)
                            }
                        }
                        val skipSelected = selectedVoteTarget == "skip"
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(10.dp))
                                .background(if (skipSelected) YukColors.Cyan.copy(alpha = 0.14f) else YukColors.BgDeep)
                                .border(1.5.dp, if (skipSelected) YukColors.Cyan else YukColors.BorderStrong, RoundedCornerShape(10.dp))
                                .clickable { selectedVoteTarget = "skip" }
                                .padding(horizontal = 12.dp, vertical = 10.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Text("Lewati Eksekusi (Tidak Menuduh)", color = YukColors.Cyan, fontSize = 13.sp, fontWeight = FontWeight.Bold)
                            if (skipSelected) Icon(Icons.Rounded.Check, contentDescription = null, tint = YukColors.Cyan)
                        }
                        Button(
                            onClick = {
                                val t = selectedVoteTarget ?: return@Button
                                controller.dispatchAction(
                                    "castMalamSilumanVote",
                                    JSONObject().put("targetUid", t).put("actAsUid", activeSeatUid),
                                )
                            },
                            enabled = selectedVoteTarget != null && !uiState.actionPending,
                            modifier = Modifier.fillMaxWidth().height(48.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = YukColors.Rose, contentColor = YukColors.OnRose),
                        ) {
                            Text("Kirim Suara Eksekusi", fontWeight = FontWeight.ExtraBold)
                        }
                    }
                    if (isHost) {
                        OutlinedButton(
                            onClick = { controller.dispatchAction("resolveMalamSilumanVote") },
                            enabled = !uiState.actionPending,
                            modifier = Modifier.fillMaxWidth().height(44.dp),
                        ) {
                            Text("Host: Tutup & Hitung Suara", color = YukColors.AmberSoft, fontSize = 12.sp)
                        }
                    }
                }
            }

            "hunter_revenge" -> {
                val isHunter = ms.pendingHunterUid == activeSeatUid
                val hunterOwned = ms.pendingHunterUid in ownedSeatUids
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(16.dp))
                        .background(YukColors.AmberSoft.copy(alpha = 0.14f))
                        .border(1.5.dp, YukColors.Amber, RoundedCornerShape(16.dp))
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    Text("TEMBAKAN TERAKHIR PEMBURU!", color = YukColors.AmberSoft, fontSize = 15.sp, fontWeight = FontWeight.ExtraBold)
                    Text(
                        text = "${ms.pendingHunterName ?: "Pemburu"} gugur dan berhak menembak 1 pemain hidup sebelum pergi!",
                        color = YukColors.TextPrimary,
                        fontSize = 13.sp,
                    )
                    if (isHunter || hunterOwned) {
                        val hunterSeat = ms.pendingHunterUid ?: activeSeatUid
                        ms.livingUids.forEach { tUid ->
                            val tName = ms.participantNamesByUid[tUid] ?: tUid
                            val selected = selectedHunterTarget == tUid
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clip(RoundedCornerShape(10.dp))
                                    .background(if (selected) YukColors.Rose.copy(alpha = 0.15f) else YukColors.BgDeep)
                                    .border(1.5.dp, if (selected) YukColors.Rose else YukColors.BorderStrong, RoundedCornerShape(10.dp))
                                    .clickable { selectedHunterTarget = tUid }
                                    .padding(horizontal = 12.dp, vertical = 10.dp),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Text("Tembak $tName", color = YukColors.TextPrimary, fontSize = 13.sp, fontWeight = FontWeight.Bold)
                                if (selected) Icon(Icons.Rounded.Check, contentDescription = null, tint = YukColors.Rose)
                            }
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Button(
                                onClick = {
                                    val t = selectedHunterTarget ?: return@Button
                                    controller.dispatchAction(
                                        "submitMalamSilumanHunterShot",
                                        JSONObject().put("targetUid", t).put("skip", false).put("actAsUid", hunterSeat),
                                    )
                                },
                                enabled = selectedHunterTarget != null && !uiState.actionPending,
                                modifier = Modifier.weight(1f).height(46.dp),
                                colors = ButtonDefaults.buttonColors(containerColor = YukColors.Rose, contentColor = YukColors.OnRose),
                            ) {
                                Text("Lepaskan Tembakan!", fontWeight = FontWeight.Bold)
                            }
                            OutlinedButton(
                                onClick = {
                                    controller.dispatchAction(
                                        "submitMalamSilumanHunterShot",
                                        JSONObject().put("skip", true).put("actAsUid", hunterSeat),
                                    )
                                },
                                enabled = !uiState.actionPending,
                                modifier = Modifier.height(46.dp),
                            ) {
                                Text("Tahan", color = YukColors.TextPrimary)
                            }
                        }
                    } else if (isHost) {
                        OutlinedButton(
                            onClick = {
                                controller.dispatchAction(
                                    "submitMalamSilumanHunterShot",
                                    JSONObject().put("skip", true),
                                )
                            },
                            enabled = !uiState.actionPending,
                            modifier = Modifier.fillMaxWidth().height(44.dp),
                        ) {
                            Text("Host: Lewati Tembakan Pemburu", color = YukColors.AmberSoft)
                        }
                    }
                }
            }
        }

        // Living & Fallen Roster
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(16.dp))
                .background(YukColors.SurfaceCard)
                .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(16.dp))
                .padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            Text("Daftar Warga Desa", color = YukColors.TextPrimary, fontSize = 13.sp, fontWeight = FontWeight.Bold)
            ms.participantUids.forEach { uid ->
                val pName = ms.participantNamesByUid[uid] ?: uid
                val alive = uid in ms.livingUids
                val deadEntry = ms.deadPlayers.firstOrNull { it.uid == uid }
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(10.dp))
                        .background(YukColors.BgDeep)
                        .padding(horizontal = 10.dp, vertical = 8.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = if (uid == activeSeatUid) "$pName (Kamu)" else pName,
                        color = if (alive) YukColors.TextPrimary else YukColors.TextDim,
                        fontSize = 13.sp,
                        fontWeight = if (alive) FontWeight.SemiBold else FontWeight.Normal,
                    )
                    if (alive) {
                        YukPillTag("Hidup", YukColors.Emerald.copy(alpha = 0.14f), YukColors.Emerald)
                    } else {
                        val roleSuffix = deadEntry?.revealedRole?.let { " | ${ROLE_DISPLAY_NAMES[it] ?: it}" } ?: ""
                        YukPillTag("Gugur$roleSuffix", YukColors.Rose.copy(alpha = 0.14f), YukColors.Rose)
                    }
                }
            }
        }
    }
}

@Composable
private fun MalamSilumanLobbyView(
    snapshot: RoomSnapshot,
    myUid: String,
    activeSeatUid: String,
    isHost: Boolean,
    uiState: NativeSessionUiState,
    controller: NativeSessionController,
) {
    val room = snapshot.room
    val activePlayers = snapshot.players.filter { !it.isBrb }
    val canStart = isHost && activePlayers.size >= 4

    val currentSettings = room.malamSilumanSettings ?: MalamSilumanSettingsItem()
    var wolfMode by remember(currentSettings.wolfCountMode) { mutableStateOf(currentSettings.wolfCountMode) }
    var revealOnDeath by remember(currentSettings.revealRoleOnDeath) { mutableStateOf(currentSettings.revealRoleOnDeath) }
    var toggles by remember(currentSettings.enabledRoles) { mutableStateOf(currentSettings.enabledRoles) }

    fun pushSettings(
        nextWolf: String = wolfMode,
        nextReveal: Boolean = revealOnDeath,
        nextToggles: MalamSilumanRoleTogglesItem = toggles,
    ) {
        val wolfJsonVal: Any = if (nextWolf == "auto") "auto" else (nextWolf.toIntOrNull() ?: "auto")
        val settingsObj = JSONObject()
            .put("wolfCountMode", wolfJsonVal)
            .put("revealRoleOnDeath", nextReveal)
            .put(
                "enabledRoles",
                JSONObject()
                    .put("seer", nextToggles.seer)
                    .put("doctor", nextToggles.doctor)
                    .put("hunter", nextToggles.hunter)
                    .put("mayor", nextToggles.mayor)
                    .put("stealthWolf", nextToggles.stealthWolf)
                    .put("jester", nextToggles.jester),
            )
        controller.dispatchAction("updateMalamSilumanSettings", JSONObject().put("settings", settingsObj))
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
                Text("Pengaturan Malam Siluman", color = YukColors.TextPrimary, fontSize = 14.sp, fontWeight = FontWeight.Bold)
            }

            Text("Jumlah Siluman:", color = YukColors.TextMuted, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf("auto" to "Otomatis", "1" to "1", "2" to "2", "3" to "3").forEach { (mode, label) ->
                    val chosen = wolfMode == mode
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .clip(RoundedCornerShape(10.dp))
                            .background(if (chosen) YukColors.Amber else YukColors.BgDeep)
                            .border(1.dp, if (chosen) YukColors.Amber else YukColors.BorderStrong, RoundedCornerShape(10.dp))
                            .clickable(enabled = isHost) {
                                wolfMode = mode
                                pushSettings(nextWolf = mode)
                            }
                            .padding(vertical = 9.dp),
                        contentAlignment = Alignment.Center,
                    ) {
                        Text(label, color = if (chosen) YukColors.OnAmber else YukColors.TextSecondary, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                    }
                }
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text("Ungkap Peran Saat Gugur", color = YukColors.TextPrimary, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                    Text("Jika mati, desa langsung melihat peran aslinya", color = YukColors.TextDim, fontSize = 11.sp)
                }
                Switch(
                    checked = revealOnDeath,
                    onCheckedChange = { checked ->
                        if (isHost) {
                            revealOnDeath = checked
                            pushSettings(nextReveal = checked)
                        }
                    },
                    enabled = isHost,
                    colors = SwitchDefaults.colors(
                        checkedThumbColor = YukColors.OnAmber,
                        checkedTrackColor = YukColors.Amber,
                        uncheckedThumbColor = YukColors.BorderStrong,
                        uncheckedTrackColor = YukColors.BgDeep,
                        uncheckedBorderColor = YukColors.BorderStrong,
                    ),
                )
            }

            Text("Peran Opsional Desa:", color = YukColors.TextMuted, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
            val roleRows = listOf(
                Triple("Penerawang", "Teropong aura pemain tiap malam", toggles.seer) to { v: Boolean -> toggles.copy(seer = v) },
                Triple("Tabib", "Lindungi 1 pemain tiap malam", toggles.doctor) to { v: Boolean -> toggles.copy(doctor = v) },
                Triple("Pemburu", "Tembakan Terakhir saat gugur", toggles.hunter) to { v: Boolean -> toggles.copy(hunter = v) },
                Triple("Pak RT", "Suara voting siang dihitung 2x", toggles.mayor) to { v: Boolean -> toggles.copy(mayor = v) },
                Triple("Siluman Bayangan", "Kebal teropong Penerawang (butuh 2+ Siluman)", toggles.stealthWolf) to { v: Boolean -> toggles.copy(stealthWolf = v) },
                Triple("Tumbal (Netral)", "Menang solo jika dieksekusi voting siang", toggles.jester) to { v: Boolean -> toggles.copy(jester = v) },
            )
            roleRows.forEach { (meta, updater) ->
                val (title, subtitle, checked) = meta
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(10.dp))
                        .background(YukColors.BgDeep)
                        .padding(horizontal = 10.dp, vertical = 6.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(title, color = YukColors.TextPrimary, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                        Text(subtitle, color = YukColors.TextDim, fontSize = 11.sp)
                    }
                    Switch(
                        checked = checked,
                        onCheckedChange = { v ->
                            if (isHost) {
                                val next = updater(v)
                                toggles = next
                                pushSettings(nextToggles = next)
                            }
                        },
                        enabled = isHost,
                        colors = SwitchDefaults.colors(
                            checkedThumbColor = YukColors.OnCyan,
                            checkedTrackColor = YukColors.Cyan,
                            uncheckedThumbColor = YukColors.BorderStrong,
                            uncheckedTrackColor = YukColors.SurfaceElevated,
                            uncheckedBorderColor = YukColors.BorderStrong,
                        ),
                    )
                }
            }
        }

        if (isHost) {
            Button(
                onClick = { controller.dispatchAction("startMalamSilumanRound") },
                enabled = canStart && !uiState.actionPending,
                modifier = Modifier.fillMaxWidth().height(54.dp),
                shape = RoundedCornerShape(14.dp),
                colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
            ) {
                Icon(Icons.Rounded.PlayArrow, contentDescription = null)
                Spacer(modifier = Modifier.size(8.dp))
                Text(
                    text = if (activePlayers.size < 4) "Butuh Min. 4 Pemain Aktif" else "Mulai Malam Siluman",
                    fontWeight = FontWeight.ExtraBold,
                    fontSize = 15.sp,
                )
            }
        } else {
            StatusBanner("Menunggu Host memulai Malam Siluman...", isError = false)
        }
    }
}
