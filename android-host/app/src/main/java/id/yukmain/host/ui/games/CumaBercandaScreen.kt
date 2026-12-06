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
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material.icons.rounded.Star
import androidx.compose.material.icons.rounded.SwapHoriz
import androidx.compose.material.icons.rounded.ThumbUp
import androidx.compose.material.icons.rounded.Visibility
import androidx.compose.material.icons.rounded.VisibilityOff
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import id.yukmain.host.client.CumaBercandaSettingsItem
import id.yukmain.host.client.CustomBercandaCardInput
import id.yukmain.host.client.CustomBercandaPromptInput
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

private val BERCANDA_PACK_OPTIONS = listOf(
    "tongkrongan" to "Tongkrongan, Warung & Asmara",
    "kantor_kampus" to "Kantor, Kampus & Dompet Tipis",
    "absurd_gelap" to "Absurd, Plot Twist & Horor Receh",
)

@Composable
fun CumaBercandaRoomScreen(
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

    if (room.status == "lobby" || room.cumaBercandaState == null) {
        CumaBercandaLobbyView(snapshot, myUid, activeSeatUid, isHost, uiState, controller)
        return
    }

    val cb = room.cumaBercandaState
    val hand = secret?.bercandaHand.orEmpty()
    val isParticipant = activeSeatUid in cb.participantUids
    val hasSubmitted = activeSeatUid in cb.submittedUids
    val hasMulliganed = activeSeatUid in cb.mulliganUsedUids
    val hasVoted = activeSeatUid in cb.votedUids
    val hasUsedGolden = activeSeatUid in cb.goldenUsedByUid
    val myOwnedEntryId = secret?.bercandaOwnedEntryId

    var handVisible by remember(room.currentRoundId, activeSeatUid) { mutableStateOf(false) }
    var selectedCardId by remember(room.currentRoundId, activeSeatUid) { mutableStateOf<String?>(null) }
    var diyText by remember(room.currentRoundId, activeSeatUid) { mutableStateOf("") }
    var mulliganMode by remember(room.currentRoundId, activeSeatUid) { mutableStateOf(false) }
    val mulliganIds = remember(room.currentRoundId, activeSeatUid) { mutableStateListOf<String>() }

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
                YukPillTag("Ronde #${room.roundNumber} | Cuma Bercanda", YukColors.SurfaceElevated, YukColors.AmberSoft)
                YukPillTag(
                    when (cb.phase) {
                        "picking" -> "Pilih Kartu (${cb.submittedUids.size}/${cb.participantUids.size})"
                        "voting" -> "Upvote Anonim (${cb.votedUids.size}/${cb.participantUids.size})"
                        else -> "Hasil Terbuka"
                    },
                    YukColors.BgDeep,
                    YukColors.Cyan,
                )
            }
            Text(
                text = "Mode: ${cb.playMode.uppercase()} | ${cb.promptCard.packLabel.ifEmpty { "Kartu Soal" }}",
                color = YukColors.TextMuted,
                fontSize = 11.sp,
            )
        }

        // Public Prompt Card (Deep Espresso tabletop prompt card)
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(16.dp))
                .background(YukColors.TextPrimary)
                .border(1.5.dp, YukColors.BorderStrong, RoundedCornerShape(16.dp))
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            Text("KARTU SOAL RUMPANG", color = YukColors.SurfaceCard, fontSize = 11.sp, fontWeight = FontWeight.ExtraBold)
            Text(
                text = cb.promptCard.prompt,
                color = YukColors.BgDeep,
                fontSize = 17.sp,
                fontWeight = FontWeight.ExtraBold,
                lineHeight = 24.sp,
            )
        }

        // Round End Controls
        if (room.status == "round_end" && cb.phase == "reveal") {
            val winnerNames = cb.winnerEntryIds.mapNotNull { eid ->
                cb.entries.firstOrNull { it.entryId == eid }?.authorName
            }.distinct()
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(16.dp))
                    .background(YukColors.Emerald.copy(alpha = 0.12f))
                    .border(1.5.dp, YukColors.Emerald, RoundedCornerShape(16.dp))
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Text(
                    text = if (winnerNames.isNotEmpty()) "KOMEDI TERBAIK: ${winnerNames.joinToString(" & ")}" else "HASIL RONDE SELESAI",
                    color = YukColors.Emerald,
                    fontSize = 15.sp,
                    fontWeight = FontWeight.ExtraBold,
                )
                room.lastRoundResult?.let { res ->
                    Text(res.reason, color = YukColors.TextSecondary, fontSize = 12.sp)
                }
                if (isHost) {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(top = 4.dp)) {
                        Button(
                            onClick = { controller.dispatchAction("startCumaBercandaRound") },
                            enabled = !uiState.actionPending,
                            modifier = Modifier.weight(1f).height(46.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
                        ) {
                            Text("Ronde Berikutnya", fontWeight = FontWeight.Bold)
                        }
                        OutlinedButton(
                            onClick = { controller.dispatchAction("returnCumaBercandaToLobby") },
                            enabled = !uiState.actionPending,
                            modifier = Modifier.height(46.dp),
                        ) {
                            Text("Ke Lobi", color = YukColors.TextPrimary)
                        }
                    }
                }
            }
        }

        // Phase 1: Picking Card From Hand
        if (cb.phase == "picking") {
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
                    Text("Tangan Kartumu (${hand.size})", color = YukColors.TextMuted, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                    OutlinedButton(
                        onClick = { handVisible = !handVisible },
                        modifier = Modifier.height(34.dp),
                        contentPadding = PaddingValues(horizontal = 10.dp),
                    ) {
                        Icon(if (handVisible) Icons.Rounded.VisibilityOff else Icons.Rounded.Visibility, contentDescription = null, modifier = Modifier.size(15.dp))
                        Spacer(modifier = Modifier.size(4.dp))
                        Text(if (handVisible) "Tutup" else "Lihat", fontSize = 11.sp)
                    }
                }

                if (!isParticipant) {
                    StatusBanner("Kamu menjadi penonton pada ronde ini.", isError = false)
                } else if (hasSubmitted) {
                    StatusBanner("Kartu jawabanmu sudah terkirim! Menunggu pemain lain...", isError = false)
                } else if (!handVisible) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(12.dp))
                            .background(YukColors.BgDeep)
                            .clickable { handVisible = true }
                            .padding(14.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        Icon(Icons.Rounded.Lock, contentDescription = null, tint = YukColors.Amber)
                        Text("Ketuk untuk melihat kartu jawaban di tanganmu", color = YukColors.TextSecondary, fontSize = 13.sp)
                    }
                } else {
                    if (!hasMulliganed && cb.playMode != "gila" && hand.any { it.kind == "system" }) {
                        OutlinedButton(
                            onClick = {
                                mulliganMode = !mulliganMode
                                mulliganIds.clear()
                                selectedCardId = null
                            },
                            modifier = Modifier.fillMaxWidth().height(42.dp),
                        ) {
                            Icon(Icons.Rounded.SwapHoriz, contentDescription = null, tint = YukColors.Cyan, modifier = Modifier.size(16.dp))
                            Spacer(modifier = Modifier.size(6.dp))
                            Text(
                                text = if (mulliganMode) "Batal Tukar Kartu (Mulligan)" else "Tukar Kartu Sistem (1x per ronde)",
                                color = YukColors.Cyan,
                                fontSize = 12.sp,
                                fontWeight = FontWeight.Bold,
                            )
                        }
                    }

                    hand.forEach { card ->
                        val isDiy = card.kind == "diy"
                        val isSelected = if (mulliganMode) card.id in mulliganIds else selectedCardId == card.id
                        val disabledForMulligan = mulliganMode && isDiy
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(12.dp))
                                .background(
                                    when {
                                        isSelected -> YukColors.AmberSoft.copy(alpha = 0.16f)
                                        isDiy -> YukColors.Violet.copy(alpha = 0.14f)
                                        else -> YukColors.BgDeep
                                    },
                                )
                                .border(
                                    1.5.dp,
                                    when {
                                        isSelected -> YukColors.Amber
                                        isDiy -> YukColors.Violet
                                        else -> YukColors.BorderStrong
                                    },
                                    RoundedCornerShape(12.dp),
                                )
                                .clickable(enabled = !disabledForMulligan) {
                                    if (mulliganMode) {
                                        if (card.id in mulliganIds) mulliganIds.remove(card.id) else mulliganIds.add(card.id)
                                    } else {
                                        selectedCardId = if (selectedCardId == card.id) null else card.id
                                    }
                                }
                                .padding(horizontal = 12.dp, vertical = 11.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = if (isDiy) "Kartu Kosong DIY (Tulis Bebas)" else card.text,
                                    color = if (disabledForMulligan) YukColors.TextDim else YukColors.TextPrimary,
                                    fontSize = 13.sp,
                                    fontWeight = FontWeight.Bold,
                                )
                                Text(
                                    text = card.packLabel.ifEmpty { if (isDiy) "Isian Kustom" else "Kartu Sistem" },
                                    color = YukColors.TextDim,
                                    fontSize = 10.sp,
                                )
                            }
                            if (isSelected) {
                                Icon(Icons.Rounded.Check, contentDescription = null, tint = YukColors.Amber)
                            }
                        }
                    }

                    if (mulliganMode) {
                        Button(
                            onClick = {
                                val arr = JSONArray()
                                mulliganIds.forEach { arr.put(it) }
                                controller.dispatchAction(
                                    "mulliganCumaBercandaHand",
                                    JSONObject().put("cardIds", arr).put("actAsUid", activeSeatUid),
                                )
                                mulliganMode = false
                                mulliganIds.clear()
                            },
                            enabled = mulliganIds.isNotEmpty() && !uiState.actionPending,
                            modifier = Modifier.fillMaxWidth().height(48.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = YukColors.Cyan, contentColor = YukColors.OnCyan),
                        ) {
                            Text("Tukar ${mulliganIds.size} Kartu Terpilih", fontWeight = FontWeight.Bold)
                        }
                    } else {
                        val chosenCard = hand.firstOrNull { it.id == selectedCardId }
                        if (chosenCard?.kind == "diy") {
                            OutlinedTextField(
                                value = diyText,
                                onValueChange = { diyText = it.take(80) },
                                label = { Text("Tulis isian DIY kocakmu (maks 80 huruf)") },
                                singleLine = true,
                                colors = yukMainTextFieldColors(),
                                modifier = Modifier.fillMaxWidth(),
                            )
                        }
                        Button(
                            onClick = {
                                val card = chosenCard ?: return@Button
                                controller.dispatchAction(
                                    "submitCumaBercandaCard",
                                    JSONObject()
                                        .put("cardId", card.id)
                                        .put("customText", if (card.kind == "diy") diyText.trim() else "")
                                        .put("actAsUid", activeSeatUid),
                                )
                            },
                            enabled = chosenCard != null && (chosenCard.kind != "diy" || diyText.trim().isNotEmpty()) && !uiState.actionPending,
                            modifier = Modifier.fillMaxWidth().height(48.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
                        ) {
                            Text("Pasang Kartu Jawaban", fontWeight = FontWeight.ExtraBold)
                        }
                    }
                }

                if (isHost) {
                    OutlinedButton(
                        onClick = { controller.dispatchAction("advanceCumaBercandaToVoting") },
                        enabled = cb.submittedUids.isNotEmpty() && !uiState.actionPending,
                        modifier = Modifier.fillMaxWidth().height(44.dp),
                    ) {
                        Text("Host: Tutup Pilihan & Buka Voting", color = YukColors.Cyan, fontSize = 12.sp)
                    }
                }
            }
        }

        // Phase 2 & 3: Voting & Reveal Entries
        if (cb.phase == "voting" || cb.phase == "reveal") {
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
                    text = if (cb.phase == "voting") "Pilih Kalimat Paling Kocak (Anonim)" else "Hasil Voting & Penulis Asli",
                    color = YukColors.TextPrimary,
                    fontSize = 15.sp,
                    fontWeight = FontWeight.Bold,
                )

                if (cb.phase == "voting" && hasVoted) {
                    StatusBanner("Upvote kamu sudah terkunci! Menunggu pemain lain...", isError = false)
                }

                cb.entries.forEach { entry ->
                    val isMine = myOwnedEntryId == entry.entryId || entry.authorUid == activeSeatUid
                    val isWinner = entry.entryId in cb.winnerEntryIds
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(14.dp))
                            .background(if (isWinner) YukColors.AmberSoft.copy(alpha = 0.16f) else YukColors.BgDeep)
                            .border(
                                1.5.dp,
                                when {
                                    isWinner -> YukColors.Amber
                                    isMine -> YukColors.Cyan
                                    else -> YukColors.BorderStrong
                                },
                                RoundedCornerShape(14.dp),
                            )
                            .padding(12.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        Text(
                            text = buildAnnotatedString {
                                append(entry.completedParts.before)
                                withStyle(SpanStyle(color = YukColors.Cyan, fontWeight = FontWeight.ExtraBold)) {
                                    append(entry.completedParts.blank)
                                }
                                append(entry.completedParts.after)
                            },
                            color = YukColors.TextPrimary,
                            fontSize = 14.sp,
                            lineHeight = 20.sp,
                        )

                        if (cb.phase == "reveal") {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                val authorLabel = when {
                                    entry.isSystemGhost -> "Kartu Acak Sistem (Hantu)"
                                    !entry.authorName.isNullOrBlank() -> "${entry.authorName}${if (entry.answerKind == "diy") " (DIY)" else ""}"
                                    else -> "Anonim"
                                }
                                Text(authorLabel, color = YukColors.Cyan, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                                YukPillTag("+${entry.totalPoints} poin", YukColors.Amber, YukColors.OnAmber)
                            }
                        } else if (isParticipant && !hasVoted) {
                            if (isMine) {
                                Text("Karyamu sendiri (tidak bisa di-upvote)", color = YukColors.Cyan, fontSize = 11.sp)
                            } else {
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Button(
                                        onClick = {
                                            controller.dispatchAction(
                                                "castCumaBercandaUpvote",
                                                JSONObject()
                                                    .put("kind", "standard")
                                                    .put("targetEntryId", entry.entryId)
                                                    .put("actAsUid", activeSeatUid),
                                            )
                                        },
                                        enabled = !uiState.actionPending,
                                        modifier = Modifier.weight(1f).height(44.dp),
                                        colors = ButtonDefaults.buttonColors(containerColor = YukColors.SurfaceElevated, contentColor = YukColors.TextPrimary),
                                    ) {
                                        Icon(Icons.Rounded.ThumbUp, contentDescription = null, modifier = Modifier.size(15.dp))
                                        Spacer(modifier = Modifier.size(4.dp))
                                        Text("Upvote (+1)", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                                    }
                                    if (cb.allowGoldenUpvote && !hasUsedGolden) {
                                        Button(
                                            onClick = {
                                                controller.dispatchAction(
                                                    "castCumaBercandaUpvote",
                                                    JSONObject()
                                                        .put("kind", "golden")
                                                        .put("targetEntryId", entry.entryId)
                                                        .put("actAsUid", activeSeatUid),
                                                )
                                            },
                                            enabled = !uiState.actionPending,
                                            modifier = Modifier.height(44.dp),
                                            colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
                                        ) {
                                            Icon(Icons.Rounded.Star, contentDescription = null, modifier = Modifier.size(15.dp))
                                            Spacer(modifier = Modifier.size(4.dp))
                                            Text("+3 Emas", fontSize = 12.sp, fontWeight = FontWeight.ExtraBold)
                                        }
                                    }
                                }
                            }
                        }
                    }
                }

                if (cb.phase == "voting" && isParticipant && !hasVoted) {
                    OutlinedButton(
                        onClick = {
                            controller.dispatchAction(
                                "castCumaBercandaUpvote",
                                JSONObject()
                                    .put("kind", "skip")
                                    .put("targetEntryId", JSONObject.NULL)
                                    .put("actAsUid", activeSeatUid),
                            )
                        },
                        enabled = !uiState.actionPending,
                        modifier = Modifier.fillMaxWidth().height(44.dp),
                    ) {
                        Text("Lewati Upvote (+0)", color = YukColors.TextMuted)
                    }
                }

                if (cb.phase == "voting" && isHost) {
                    OutlinedButton(
                        onClick = { controller.dispatchAction("revealCumaBercandaRound") },
                        enabled = !uiState.actionPending,
                        modifier = Modifier.fillMaxWidth().height(44.dp),
                    ) {
                        Text("Host: Buka Hasil Sekarang", color = YukColors.AmberSoft, fontSize = 12.sp)
                    }
                }
            }
        }
    }
}

@Composable
private fun CumaBercandaLobbyView(
    snapshot: RoomSnapshot,
    myUid: String,
    activeSeatUid: String,
    isHost: Boolean,
    uiState: NativeSessionUiState,
    controller: NativeSessionController,
) {
    val room = snapshot.room
    val activePlayers = snapshot.players.filter { !it.isBrb }
    val canStart = isHost && activePlayers.size >= 2

    val currentSettings = room.cumaBercandaSettings ?: CumaBercandaSettingsItem()
    var selectedPacks by remember(room.enabledPacks) { mutableStateOf(room.enabledPacks.ifEmpty { listOf("tongkrongan", "kantor_kampus") }) }
    var playMode by remember(currentSettings.playMode) { mutableStateOf(currentSettings.playMode) }
    var allowGolden by remember(currentSettings.allowGoldenUpvote) { mutableStateOf(currentSettings.allowGoldenUpvote) }
    var allowGhost by remember(currentSettings.allowSystemGhost) { mutableStateOf(currentSettings.allowSystemGhost) }
    var customPrompts by remember(room.customBercandaPrompts) { mutableStateOf(room.customBercandaPrompts) }
    var customCards by remember(room.customBercandaCards) { mutableStateOf(room.customBercandaCards) }
    var newPromptText by remember { mutableStateOf("") }
    var newCardText by remember { mutableStateOf("") }

    fun pushSettings(
        packs: List<String> = selectedPacks,
        mode: String = playMode,
        golden: Boolean = allowGolden,
        ghost: Boolean = allowGhost,
        prompts: List<CustomBercandaPromptInput> = customPrompts,
        cards: List<CustomBercandaCardInput> = customCards,
    ) {
        val promptsArr = JSONArray()
        prompts.forEach { promptsArr.put(JSONObject().put("id", it.id).put("prompt", it.prompt)) }
        val cardsArr = JSONArray()
        cards.forEach { cardsArr.put(JSONObject().put("id", it.id).put("text", it.text)) }
        controller.dispatchAction(
            "updateCumaBercandaSettings",
            JSONObject()
                .put("enabledPacks", JSONArray(packs))
                .put("customPrompts", promptsArr)
                .put("customCards", cardsArr)
                .put(
                    "settings",
                    JSONObject()
                        .put("playMode", mode)
                        .put("allowGoldenUpvote", golden)
                        .put("allowSystemGhost", ghost),
                ),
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
                Text("Pengaturan Cuma Bercanda", color = YukColors.TextPrimary, fontSize = 14.sp, fontWeight = FontWeight.Bold)
            }

            Text("Mode Dek Kartu:", color = YukColors.TextMuted, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf("standar" to "Standar (5+3)", "cepat" to "Cepat (5 Sis)", "gila" to "Gila (8 DIY)").forEach { (m, label) ->
                    val chosen = playMode == m
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .clip(RoundedCornerShape(10.dp))
                            .background(if (chosen) YukColors.Amber else YukColors.BgDeep)
                            .border(1.dp, if (chosen) YukColors.Amber else YukColors.BorderStrong, RoundedCornerShape(10.dp))
                            .clickable(enabled = isHost) {
                                playMode = m
                                pushSettings(mode = m)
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
                    Text("Golden Upvote (+3 Sekali/Sesi)", color = YukColors.TextPrimary, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                    Text("Setiap pemain punya 1 bintang emas spesial", color = YukColors.TextDim, fontSize = 11.sp)
                }
                Switch(
                    checked = allowGolden,
                    onCheckedChange = { v -> if (isHost) { allowGolden = v; pushSettings(golden = v) } },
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

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text("Kartu Acak Sistem (Khusus 2 Pemain)", color = YukColors.TextPrimary, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                    Text("Selipkan 1 kartu sistem anonim sebagai pembanding", color = YukColors.TextDim, fontSize = 11.sp)
                }
                Switch(
                    checked = allowGhost,
                    onCheckedChange = { v -> if (isHost) { allowGhost = v; pushSettings(ghost = v) } },
                    enabled = isHost,
                    colors = SwitchDefaults.colors(
                        checkedThumbColor = YukColors.OnCyan,
                        checkedTrackColor = YukColors.Cyan,
                        uncheckedThumbColor = YukColors.BorderStrong,
                        uncheckedTrackColor = YukColors.BgDeep,
                        uncheckedBorderColor = YukColors.BorderStrong,
                    ),
                )
            }

            Text("Paket Kartu Soal & Kata:", color = YukColors.TextMuted, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
            BERCANDA_PACK_OPTIONS.forEach { (packId, label) ->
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
                Text("Soal Kustom (${customPrompts.size}/30) & Kata Kustom (${customCards.size}/30):", color = YukColors.TextMuted, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                OutlinedTextField(
                    value = newPromptText,
                    onValueChange = { newPromptText = it.take(140) },
                    label = { Text("Kalimat Soal min 8 huruf (isi _____)", fontSize = 11.sp) },
                    singleLine = true,
                    colors = yukMainTextFieldColors(),
                    modifier = Modifier.fillMaxWidth(),
                )
                OutlinedButton(
                    onClick = {
                        val txt = newPromptText.trim()
                        if (txt.length >= 8) {
                            val next = (customPrompts + CustomBercandaPromptInput("cbp_${System.currentTimeMillis()}", txt)).take(30)
                            customPrompts = next
                            newPromptText = ""
                            pushSettings(prompts = next)
                        }
                    },
                    enabled = newPromptText.trim().length >= 8,
                    modifier = Modifier.fillMaxWidth().height(42.dp),
                ) {
                    Text("+ Tambah Soal Kustom", color = YukColors.AmberSoft)
                }

                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                    OutlinedTextField(
                        value = newCardText,
                        onValueChange = { newCardText = it.take(80) },
                        label = { Text("Kartu Kata Kustom", fontSize = 11.sp) },
                        singleLine = true,
                        colors = yukMainTextFieldColors(),
                        modifier = Modifier.weight(1f),
                    )
                    OutlinedButton(
                        onClick = {
                            val txt = newCardText.trim()
                            if (txt.isNotEmpty()) {
                                val next = (customCards + CustomBercandaCardInput("cbw_${System.currentTimeMillis()}", txt)).take(30)
                                customCards = next
                                newCardText = ""
                                pushSettings(cards = next)
                            }
                        },
                        enabled = newCardText.trim().isNotEmpty(),
                        modifier = Modifier.height(50.dp),
                    ) {
                        Icon(Icons.Rounded.AutoAwesome, contentDescription = null, tint = YukColors.Cyan, modifier = Modifier.size(16.dp))
                    }
                }
            }
        }

        if (isHost) {
            Button(
                onClick = { controller.dispatchAction("startCumaBercandaRound") },
                enabled = canStart && !uiState.actionPending,
                modifier = Modifier.fillMaxWidth().height(54.dp),
                shape = RoundedCornerShape(14.dp),
                colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
            ) {
                Icon(Icons.Rounded.PlayArrow, contentDescription = null)
                Spacer(modifier = Modifier.size(8.dp))
                Text(
                    text = if (activePlayers.size < 2) "Butuh Min. 2 Pemain Aktif" else "Mulai Cuma Bercanda",
                    fontWeight = FontWeight.ExtraBold,
                    fontSize = 15.sp,
                )
            }
        } else {
            StatusBanner("Menunggu Host memulai Cuma Bercanda...", isError = false)
        }
    }
}
