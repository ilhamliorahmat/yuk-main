package id.yukmain.host.ui.games

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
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
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Campaign
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material.icons.rounded.Style
import androidx.compose.material.icons.rounded.Visibility
import androidx.compose.material.icons.rounded.VisibilityOff
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.OutlinedButton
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
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import id.yukmain.host.client.MejaPembohongSettingsItem
import id.yukmain.host.client.NativeSessionController
import id.yukmain.host.client.NativeSessionUiState
import id.yukmain.host.client.PlayerSecretItem
import id.yukmain.host.client.RoomSnapshot
import id.yukmain.host.ui.LobbyPlayersSection
import id.yukmain.host.ui.StatusBanner
import id.yukmain.host.ui.YukColors
import id.yukmain.host.ui.YukPillTag
import id.yukmain.host.ui.rememberAssetImage
import org.json.JSONArray
import org.json.JSONObject

private val MEJA_DECK_OPTIONS = listOf(
    "kartu_remi" to "Kartu Remi (Default)",
    "jajanan_pasar" to "Jajanan Pasar",
    "jajanan_sd" to "Jajanan SD",
    "kota_indonesia" to "Kota di Indonesia",
    "kerjaan_rumah" to "Kerjaan Rumah",
)

private val MEJA_RANK_FALLBACK = mapOf(
    "kartu_remi" to mapOf("raja" to "Raja", "ratu" to "Ratu", "as" to "As", "joker" to "Joker"),
    "jajanan_pasar" to mapOf("raja" to "Klepon", "ratu" to "Lemper", "as" to "Risoles", "joker" to "Kue Tampah"),
    "jajanan_sd" to mapOf("raja" to "Telur Gulung", "ratu" to "Cimol", "as" to "Es Mambo", "joker" to "Bonus Abang"),
    "kota_indonesia" to mapOf("raja" to "Jakarta", "ratu" to "Bandung", "as" to "Yogyakarta", "joker" to "Tiket Mudik"),
    "kerjaan_rumah" to mapOf("raja" to "Nyuci Piring", "ratu" to "Ngepel", "as" to "Nyapu", "joker" to "Bebas Piket"),
)

private fun mejaCardAssetPath(deckId: String, rank: String): String = when (deckId) {
    "jajanan_pasar" -> when (rank) {
        "raja" -> "meja_cards/pasar_klepon.webp"
        "ratu" -> "meja_cards/pasar_lemper.webp"
        "as" -> "meja_cards/pasar_risoles.webp"
        else -> "meja_cards/pasar_tampah.webp"
    }
    "jajanan_sd" -> when (rank) {
        "raja" -> "meja_cards/sd_telur.webp"
        "ratu" -> "meja_cards/sd_cimol.webp"
        "as" -> "meja_cards/sd_esmambo.webp"
        else -> "meja_cards/sd_gerobak.webp"
    }
    "kota_indonesia" -> when (rank) {
        "raja" -> "meja_cards/kota_jakarta.webp"
        "ratu" -> "meja_cards/kota_bandung.webp"
        "as" -> "meja_cards/kota_yogya.webp"
        else -> "meja_cards/kota_mudik.webp"
    }
    "kerjaan_rumah" -> when (rank) {
        "raja" -> "meja_cards/rumah_piring.webp"
        "ratu" -> "meja_cards/rumah_ngepel.webp"
        "as" -> "meja_cards/rumah_nyapu.webp"
        else -> "meja_cards/rumah_libur.webp"
    }
    else -> when (rank) {
        "raja" -> "meja_cards/remi_raja.webp"
        "ratu" -> "meja_cards/remi_ratu.webp"
        "as" -> "meja_cards/remi_as.webp"
        else -> "meja_cards/remi_joker.webp"
    }
}

private fun resolveRankLabel(uiState: NativeSessionUiState, deckId: String, rank: String): String {
    val packLabel = uiState.packCatalog.mejaDecks[deckId]?.cards?.get(rank)?.label
    if (!packLabel.isNullOrBlank()) return packLabel
    return MEJA_RANK_FALLBACK[deckId]?.get(rank) ?: rank.uppercase()
}

@Composable
fun MejaPembohongRoomScreen(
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

    if (room.status == "lobby" || room.mejaPembohongState == null) {
        MejaPembohongLobbyView(snapshot, myUid, activeSeatUid, isHost, uiState, controller)
        return
    }

    val mp = room.mejaPembohongState
    val deckId = mp.deckId
    val hand = secret?.mejaHand.orEmpty()
    val handIds = hand.map { it.id }.toSet()

    var handVisible by remember(room.currentRoundId, mp.subRoundNumber, activeSeatUid) { mutableStateOf(false) }
    val selectedIds = remember(room.currentRoundId, mp.subRoundNumber, activeSeatUid) { mutableStateListOf<String>() }
    val validSelected = selectedIds.filter { it in handIds }

    val isLiving = activeSeatUid in mp.livingUids
    val isMyTurn = mp.phase == "playing" && mp.currentTurnUid == activeSeatUid && isLiving
    val currentTurnEmpty = mp.phase == "playing" && (mp.handCountByUid[mp.currentTurnUid] ?: 0) == 0
    val tableRankLabel = resolveRankLabel(uiState, deckId, mp.tableRank)
    val tableRankArt = rememberAssetImage(mejaCardAssetPath(deckId, mp.tableRank))
    val cardBackArt = rememberAssetImage("meja_cards/card_back.webp")

    val lastClaim = mp.lastClaim
    val canCallLiar = mp.phase == "playing" && isLiving && lastClaim != null && lastClaim.byUid != activeSeatUid

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        // Table Header & Required Rank
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(16.dp))
                .background(YukColors.SurfaceCard)
                .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(16.dp))
                .padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                YukPillTag("Tangan #${mp.subRoundNumber}${mp.maxSubRounds?.let { "/$it" } ?: ""} | Meja Pembohong", YukColors.SurfaceElevated, YukColors.AmberSoft)
                YukPillTag(
                    if (mp.mode == "silinder") "Silinder 1/6" else "Skor Cepat",
                    YukColors.BgDeep,
                    YukColors.Cyan,
                )
            }
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(12.dp))
                    .background(YukColors.AmberSoft.copy(alpha = 0.14f))
                    .border(1.dp, YukColors.Amber, RoundedCornerShape(12.dp))
                    .padding(12.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                Box(
                    modifier = Modifier
                        .size(width = 48.dp, height = 68.dp)
                        .clip(RoundedCornerShape(8.dp))
                        .background(YukColors.BgDeep)
                        .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(8.dp)),
                ) {
                    if (tableRankArt != null) {
                        Image(
                            bitmap = tableRankArt,
                            contentDescription = tableRankLabel,
                            contentScale = ContentScale.Crop,
                            modifier = Modifier.fillMaxSize(),
                        )
                    }
                }
                Column(modifier = Modifier.weight(1f)) {
                    Text("KARTU WAJIB MEJA", color = YukColors.AmberSoft, fontSize = 11.sp, fontWeight = FontWeight.ExtraBold)
                    Text(tableRankLabel.uppercase(), color = YukColors.TextPrimary, fontSize = 20.sp, fontWeight = FontWeight.ExtraBold)
                    Text("Tumpukan meja: ${mp.pileCardCount} kartu tertutup", color = YukColors.TextSecondary, fontSize = 12.sp)
                }
            }
        }

        // Round End Result
        if (room.status == "round_end" && mp.phase == "reveal") {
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
                    text = "JUARA MEJA PEMBOHONG: ${mp.winnerNames.joinToString(" & ").ifEmpty { "Juara" }}",
                    color = YukColors.Emerald,
                    fontSize = 16.sp,
                    fontWeight = FontWeight.ExtraBold,
                )
                room.lastRoundResult?.let { Text(it.reason, color = YukColors.TextSecondary, fontSize = 13.sp) }
                if (isHost) {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(top = 4.dp)) {
                        Button(
                            onClick = { controller.dispatchAction("startMejaPembohongRound") },
                            enabled = !uiState.actionPending,
                            modifier = Modifier.weight(1f).height(46.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
                        ) {
                            Text("Main Lagi", fontWeight = FontWeight.Bold)
                        }
                        OutlinedButton(
                            onClick = { controller.dispatchAction("returnMejaPembohongToLobby") },
                            enabled = !uiState.actionPending,
                            modifier = Modifier.height(46.dp),
                        ) {
                            Text("Ke Lobi", color = YukColors.TextPrimary)
                        }
                    }
                }
            }
        }

        // Dramatic Challenge Reveal Banner
        if (mp.lastChallenge != null && (mp.phase == "challenge_reveal" || mp.phase == "reveal")) {
            val ch = mp.lastChallenge
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(16.dp))
                    .background(if (ch.wasLie) YukColors.Rose.copy(alpha = 0.14f) else YukColors.Cyan.copy(alpha = 0.14f))
                    .border(1.5.dp, if (ch.wasLie) YukColors.Rose else YukColors.Cyan, RoundedCornerShape(16.dp))
                    .padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Text(
                    text = if (ch.wasLie) "TERBUKTI BOHONG!" else "TERNYATA JUJUR!",
                    color = if (ch.wasLie) YukColors.Rose else YukColors.Cyan,
                    fontSize = 16.sp,
                    fontWeight = FontWeight.ExtraBold,
                )
                Text(text = ch.summary, color = YukColors.TextSecondary, fontSize = 13.sp, lineHeight = 19.sp)
                Row(
                    modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    ch.revealedCards.forEach { card ->
                        val cardLabel = resolveRankLabel(uiState, deckId, card.rank)
                        val art = rememberAssetImage(mejaCardAssetPath(deckId, card.rank))
                        Column(
                            modifier = Modifier
                                .width(78.dp)
                                .clip(RoundedCornerShape(10.dp))
                                .background(YukColors.BgDeep)
                                .border(
                                    1.dp,
                                    if (card.rank == mp.tableRank || card.rank == "joker") YukColors.Emerald else YukColors.Rose,
                                    RoundedCornerShape(10.dp),
                                )
                                .padding(4.dp),
                            horizontalAlignment = Alignment.CenterHorizontally,
                        ) {
                            Box(modifier = Modifier.size(width = 66.dp, height = 90.dp).clip(RoundedCornerShape(6.dp))) {
                                if (art != null) {
                                    Image(bitmap = art, contentDescription = cardLabel, contentScale = ContentScale.Crop, modifier = Modifier.fillMaxSize())
                                }
                            }
                            Text(
                                text = cardLabel,
                                color = YukColors.TextPrimary,
                                fontSize = 10.sp,
                                fontWeight = FontWeight.Bold,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                            )
                        }
                    }
                }
                if (mp.phase == "challenge_reveal" && isHost) {
                    Button(
                        onClick = { controller.dispatchAction("nextMejaPembohongSubRound") },
                        enabled = !uiState.actionPending,
                        modifier = Modifier.fillMaxWidth().height(48.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
                    ) {
                        Text("Bagikan Tangan Berikutnya", fontWeight = FontWeight.ExtraBold)
                    }
                }
            }
        }

        // Latest Claim & Call Liar Bar
        if (mp.phase == "playing") {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(16.dp))
                    .background(YukColors.SurfaceCard)
                    .border(1.5.dp, if (isMyTurn) YukColors.Emerald else YukColors.BorderStrong, RoundedCornerShape(16.dp))
                    .padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = if (isMyTurn) "GILIRANMU MENARUH KARTU!" else "Giliran: ${mp.currentTurnName}",
                        color = if (isMyTurn) YukColors.EmeraldLight else YukColors.TextPrimary,
                        fontSize = 14.sp,
                        fontWeight = FontWeight.ExtraBold,
                    )
                    if (cardBackArt != null && mp.pileCardCount > 0) {
                        Box(modifier = Modifier.size(width = 30.dp, height = 42.dp).clip(RoundedCornerShape(4.dp))) {
                            Image(bitmap = cardBackArt, contentDescription = "Tumpukan", contentScale = ContentScale.Crop, modifier = Modifier.fillMaxSize())
                        }
                    }
                }

                if (lastClaim != null) {
                    Text(
                        text = "Klaim terakhir: ${lastClaim.byName} menaruh ${lastClaim.cardCount} kartu ${resolveRankLabel(uiState, deckId, lastClaim.claimedRank)}.",
                        color = YukColors.AmberSoft,
                        fontSize = 13.sp,
                        fontWeight = FontWeight.SemiBold,
                    )
                } else {
                    Text("Belum ada klaim kartu di tangan ini.", color = YukColors.TextMuted, fontSize = 12.sp)
                }

                if (canCallLiar && lastClaim != null) {
                    Button(
                        onClick = {
                            controller.dispatchAction(
                                "callMejaPembohongLiar",
                                JSONObject()
                                    .put("expectedClaimId", lastClaim.claimId)
                                    .put("actAsUid", activeSeatUid),
                            )
                        },
                        enabled = !uiState.actionPending,
                        modifier = Modifier.fillMaxWidth().height(50.dp),
                        shape = RoundedCornerShape(12.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = YukColors.Rose, contentColor = YukColors.OnRose),
                    ) {
                        Icon(Icons.Rounded.Campaign, contentDescription = null)
                        Spacer(modifier = Modifier.size(8.dp))
                        Text("TERIAK BOHONG! (${lastClaim.byName})", fontWeight = FontWeight.ExtraBold, fontSize = 14.sp)
                    }
                }

                if (currentTurnEmpty && (isHost || mp.currentTurnUid in ownedSeatUids)) {
                    Button(
                        onClick = {
                            controller.dispatchAction(
                                "nextMejaPembohongSubRound",
                                JSONObject().put("actAsUid", activeSeatUid),
                            )
                        },
                        enabled = !uiState.actionPending,
                        modifier = Modifier.fillMaxWidth().height(46.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = YukColors.Cyan, contentColor = YukColors.OnCyan),
                    ) {
                        Text("Kartu ${mp.currentTurnName} Habis! Bagikan Ulang", fontWeight = FontWeight.Bold)
                    }
                }
            }
        }

        // Player's Private Hand
        if (mp.phase == "playing" && isLiving) {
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
                    Text("Kartu di Tanganmu (${hand.size})", color = YukColors.TextMuted, fontSize = 12.sp, fontWeight = FontWeight.Bold)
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

                if (!handVisible) {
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
                        Text("Ketuk untuk melihat kartu rahasiamu", color = YukColors.TextSecondary, fontSize = 13.sp)
                    }
                } else {
                    Row(
                        modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        hand.forEach { card ->
                            val isSelected = card.id in selectedIds
                            val isMatch = card.rank == mp.tableRank || card.rank == "joker"
                            val label = resolveRankLabel(uiState, deckId, card.rank)
                            val art = rememberAssetImage(mejaCardAssetPath(deckId, card.rank))
                            Column(
                                modifier = Modifier
                                    .width(96.dp)
                                    .clip(RoundedCornerShape(12.dp))
                                    .background(if (isSelected) YukColors.AmberSoft.copy(alpha = 0.16f) else YukColors.BgDeep)
                                    .border(
                                        2.dp,
                                        when {
                                            isSelected -> YukColors.Amber
                                            isMatch -> YukColors.Emerald
                                            else -> YukColors.BorderStrong
                                        },
                                        RoundedCornerShape(12.dp),
                                    )
                                    .clickable(enabled = isMyTurn) {
                                        if (isSelected) {
                                            selectedIds.remove(card.id)
                                        } else {
                                            if (selectedIds.size >= 3) {
                                                selectedIds.removeAt(0)
                                            }
                                            selectedIds.add(card.id)
                                        }
                                    }
                                    .padding(6.dp),
                                horizontalAlignment = Alignment.CenterHorizontally,
                                verticalArrangement = Arrangement.spacedBy(4.dp),
                            ) {
                                Box(modifier = Modifier.size(width = 82.dp, height = 110.dp).clip(RoundedCornerShape(8.dp))) {
                                    if (art != null) {
                                        Image(bitmap = art, contentDescription = label, contentScale = ContentScale.Crop, modifier = Modifier.fillMaxSize())
                                    }
                                    if (isSelected) {
                                        Box(
                                            modifier = Modifier
                                                .align(Alignment.TopEnd)
                                                .padding(4.dp)
                                                .size(22.dp)
                                                .clip(CircleShape)
                                                .background(YukColors.Amber),
                                            contentAlignment = Alignment.Center,
                                        ) {
                                            Icon(Icons.Rounded.Check, contentDescription = null, tint = YukColors.OnAmber, modifier = Modifier.size(14.dp))
                                        }
                                    }
                                }
                                Text(
                                    text = label,
                                    color = if (isMatch) YukColors.Emerald else YukColors.TextPrimary,
                                    fontSize = 11.sp,
                                    fontWeight = FontWeight.Bold,
                                    textAlign = TextAlign.Center,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                )
                            }
                        }
                    }

                    if (isMyTurn) {
                        Button(
                            onClick = {
                                val arr = JSONArray()
                                validSelected.forEach { arr.put(it) }
                                val payload = JSONObject()
                                    .put("cardIds", arr)
                                    .put("expectedClaimId", lastClaim?.claimId ?: JSONObject.NULL)
                                    .put("actAsUid", activeSeatUid)
                                controller.dispatchAction("playMejaPembohongCards", payload)
                                selectedIds.clear()
                            },
                            enabled = validSelected.size in 1..3 && !uiState.actionPending,
                            modifier = Modifier.fillMaxWidth().height(48.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = YukColors.Emerald, contentColor = YukColors.OnEmerald),
                        ) {
                            Text(
                                text = "Taruh ${validSelected.size} Kartu & Klaim ${tableRankLabel}",
                                fontWeight = FontWeight.ExtraBold,
                            )
                        }
                    }
                }
            }
        }

        // Table Seat Status & Cylinder Tracker
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(16.dp))
                .background(YukColors.SurfaceCard)
                .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(16.dp))
                .padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            Text("Status Kursi Meja", color = YukColors.TextPrimary, fontSize = 13.sp, fontWeight = FontWeight.Bold)
            mp.participantUids.forEach { uid ->
                val pName = mp.participantNamesByUid[uid] ?: uid
                val alive = uid in mp.livingUids
                val cardsLeft = mp.handCountByUid[uid] ?: 0
                val shots = mp.shotsTakenByUid[uid] ?: 0
                val isTurn = mp.phase == "playing" && mp.currentTurnUid == uid
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(10.dp))
                        .background(if (isTurn) YukColors.AmberSoft.copy(alpha = 0.14f) else YukColors.BgDeep)
                        .border(1.dp, if (isTurn) YukColors.Amber else YukColors.BorderSubtle, RoundedCornerShape(10.dp))
                        .padding(horizontal = 10.dp, vertical = 8.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = if (uid == activeSeatUid) "$pName (Kamu)" else pName,
                            color = if (alive) YukColors.TextPrimary else YukColors.TextDim,
                            fontSize = 13.sp,
                            fontWeight = FontWeight.Bold,
                        )
                        if (mp.mode == "silinder") {
                            Row(horizontalArrangement = Arrangement.spacedBy(4.dp), modifier = Modifier.padding(top = 3.dp)) {
                                for (slot in 1..6) {
                                    Box(
                                        modifier = Modifier
                                            .size(8.dp)
                                            .clip(CircleShape)
                                            .background(if (slot <= shots) YukColors.Rose else YukColors.BorderStrong),
                                    )
                                }
                            }
                        }
                    }
                    if (!alive) {
                        YukPillTag("Gugur", YukColors.Rose.copy(alpha = 0.14f), YukColors.Rose)
                    } else {
                        YukPillTag("$cardsLeft kartu", YukColors.SurfaceElevated, YukColors.Cyan)
                    }
                }
            }
        }
    }
}

@Composable
private fun MejaPembohongLobbyView(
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

    val currentSettings = room.mejaPembohongSettings ?: MejaPembohongSettingsItem()
    var mode by remember(currentSettings.mode) { mutableStateOf(currentSettings.mode) }
    var deckId by remember(currentSettings.deckId) { mutableStateOf(currentSettings.deckId) }

    fun pushSettings(nextMode: String = mode, nextDeck: String = deckId) {
        controller.dispatchAction(
            "updateMejaPembohongSettings",
            JSONObject().put(
                "settings",
                JSONObject().put("mode", nextMode).put("deckId", nextDeck),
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
                Text("Pengaturan Meja Pembohong", color = YukColors.TextPrimary, fontSize = 14.sp, fontWeight = FontWeight.Bold)
            }

            Text("Mode Permainan:", color = YukColors.TextMuted, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf("silinder" to "Silinder 1/6 (Eliminasi)", "cepat" to "Skor Cepat (5 Tangan)").forEach { (m, label) ->
                    val chosen = mode == m
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .clip(RoundedCornerShape(10.dp))
                            .background(if (chosen) YukColors.Amber else YukColors.BgDeep)
                            .border(1.dp, if (chosen) YukColors.Amber else YukColors.BorderStrong, RoundedCornerShape(10.dp))
                            .clickable(enabled = isHost) {
                                mode = m
                                pushSettings(nextMode = m)
                            }
                            .padding(vertical = 10.dp),
                        contentAlignment = Alignment.Center,
                    ) {
                        Text(label, color = if (chosen) YukColors.OnAmber else YukColors.TextSecondary, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                    }
                }
            }

            Text("Dek Kartu Berilustrasi:", color = YukColors.TextMuted, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
            MEJA_DECK_OPTIONS.forEach { (dId, title) ->
                val chosen = deckId == dId
                val previewArt = rememberAssetImage(mejaCardAssetPath(dId, "raja"))
                val deckMeta = uiState.packCatalog.mejaDecks[dId]
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(12.dp))
                        .background(if (chosen) YukColors.Cyan.copy(alpha = 0.14f) else YukColors.BgDeep)
                        .border(1.5.dp, if (chosen) YukColors.Cyan else YukColors.BorderSubtle, RoundedCornerShape(12.dp))
                        .clickable(enabled = isHost) {
                            deckId = dId
                            pushSettings(nextDeck = dId)
                        }
                        .padding(10.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    Box(modifier = Modifier.size(width = 38.dp, height = 52.dp).clip(RoundedCornerShape(6.dp)).background(YukColors.SurfaceElevated)) {
                        if (previewArt != null) {
                            Image(bitmap = previewArt, contentDescription = title, contentScale = ContentScale.Crop, modifier = Modifier.fillMaxSize())
                        } else {
                            Icon(Icons.Rounded.Style, contentDescription = null, tint = YukColors.Cyan, modifier = Modifier.align(Alignment.Center))
                        }
                    }
                    Column(modifier = Modifier.weight(1f)) {
                        Text(deckMeta?.title ?: title, color = YukColors.TextPrimary, fontSize = 13.sp, fontWeight = FontWeight.Bold)
                        if (!deckMeta?.tagline.isNullOrBlank()) {
                            Text(deckMeta!!.tagline, color = YukColors.TextDim, fontSize = 10.sp, maxLines = 2, overflow = TextOverflow.Ellipsis)
                        }
                    }
                    if (chosen) Icon(Icons.Rounded.Check, contentDescription = null, tint = YukColors.Cyan)
                }
            }
        }

        if (isHost) {
            Button(
                onClick = { controller.dispatchAction("startMejaPembohongRound") },
                enabled = canStart && !uiState.actionPending,
                modifier = Modifier.fillMaxWidth().height(54.dp),
                shape = RoundedCornerShape(14.dp),
                colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
            ) {
                Icon(Icons.Rounded.PlayArrow, contentDescription = null)
                Spacer(modifier = Modifier.size(8.dp))
                Text(
                    text = if (activePlayers.size < 2) "Butuh Min. 2 Pemain Aktif" else "Mulai Meja Pembohong",
                    fontWeight = FontWeight.ExtraBold,
                    fontSize = 15.sp,
                )
            }
        } else {
            StatusBanner("Menunggu Host memulai Meja Pembohong...", isError = false)
        }
    }
}
