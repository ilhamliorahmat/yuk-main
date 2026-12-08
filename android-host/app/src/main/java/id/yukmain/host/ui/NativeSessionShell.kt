package id.yukmain.host.ui

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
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
import androidx.compose.material.icons.rounded.ArrowBack
import androidx.compose.material.icons.rounded.ChatBubbleOutline
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.ContentCopy
import androidx.compose.material.icons.rounded.Delete
import androidx.compose.material.icons.rounded.EmojiEvents
import androidx.compose.material.icons.rounded.Group
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.PauseCircle
import androidx.compose.material.icons.rounded.PersonAdd
import androidx.compose.material.icons.rounded.Send
import androidx.compose.material.icons.rounded.SportsEsports
import androidx.compose.material.icons.rounded.SwapHoriz
import androidx.compose.material.icons.rounded.Tv
import androidx.compose.material.icons.rounded.Visibility
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.rememberModalBottomSheetState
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
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import id.yukmain.host.client.GameCatalog
import id.yukmain.host.client.GamePackCatalog
import id.yukmain.host.client.NativeSessionController
import id.yukmain.host.client.NativeSessionUiState
import id.yukmain.host.client.RoomPlayerItem
import id.yukmain.host.client.RoomSnapshot
import id.yukmain.host.client.YukMainPhase2bMeta
import id.yukmain.host.ui.games.BosKakiLimaBoardCanvas
import id.yukmain.host.ui.games.BosKakiLimaRoomScreen
import id.yukmain.host.ui.games.CumaBercandaRoomScreen
import id.yukmain.host.ui.games.FaktaHariIniRoomScreen
import id.yukmain.host.ui.games.KataKataRoomScreen
import id.yukmain.host.ui.games.MalamSilumanRoomScreen
import id.yukmain.host.ui.games.MejaPembohongRoomScreen
import id.yukmain.host.ui.games.PelukisGadunganRoomScreen
import id.yukmain.host.ui.games.SatuFrekuensiRoomScreen
import id.yukmain.host.ui.games.SerikatDagangBoardCanvas
import id.yukmain.host.ui.games.SerikatDagangRoomScreen
import id.yukmain.host.ui.games.SpyfallRoomScreen
import id.yukmain.host.ui.games.UlarTanggaBoardCanvas
import id.yukmain.host.ui.games.UlarTanggaRoomScreen
import kotlinx.coroutines.delay
import org.json.JSONObject

private val AVATAR_PALETTE = listOf(
    "#F59E0B",
    "#0284C7",
    "#10B981",
    "#E11D48",
    "#7C3AED",
    "#EA580C",
    "#0D9488",
)

@Composable
fun NativeRoomShell(
    snapshot: RoomSnapshot,
    uiState: NativeSessionUiState,
    controller: NativeSessionController,
) {
    val context = LocalContext.current
    val room = snapshot.room
    val myUid = uiState.user?.uid ?: ""
    val isHost = room.hostUid == myUid
    val ownedSeats = remember(snapshot.players, myUid) {
        snapshot.players.filter { !it.isBot && (it.uid == myUid || (it.isNumpang && it.controllerUid == myUid)) }
    }
    val activeSeat = remember(ownedSeats, uiState.activeSeatUid) {
        ownedSeats.firstOrNull { it.uid == uiState.activeSeatUid } ?: ownedSeats.firstOrNull()
    }
    val activeSeatUid = activeSeat?.uid ?: myUid
    val activeSecret = snapshot.mySecretsBySeat[activeSeatUid]

    var showChatSheet by remember { mutableStateOf(false) }
    var showNumpangDialog by remember { mutableStateOf(false) }
    var showGameSwitcher by remember { mutableStateOf(false) }
    var showRecapSheet by remember { mutableStateOf(false) }
    var showLeaveConfirm by remember { mutableStateOf(false) }
    var privacyCurtainSeatName by remember { mutableStateOf<String?>(null) }
    var copiedCode by remember { mutableStateOf(false) }

    LaunchedEffect(copiedCode) {
        if (copiedCode) {
            delay(1800)
            copiedCode = false
        }
    }

    // Automatically open Recap sheet when Host triggers activeRecap
    val activeRecapId = room.activeRecap?.recapId
    LaunchedEffect(activeRecapId) {
        if (!activeRecapId.isNullOrBlank()) {
            showRecapSheet = true
        }
    }

    if (uiState.isStageMode) {
        LayarPanggungScreen(
            snapshot = snapshot,
            packCatalog = uiState.packCatalog,
            onLeaveStage = { controller.leaveRoom() },
        )
        return
    }

    val gameMeta = GameCatalog.getGame(room.gameType)

    Box(modifier = Modifier.fillMaxSize()) {
        Column(modifier = Modifier.fillMaxSize()) {
            // Room Top HUD Bar
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(YukColors.SurfaceCard)
                    .padding(horizontal = 12.dp, vertical = 10.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    IconButton(
                        onClick = {
                            if (room.status == "lobby") controller.leaveRoom() else showLeaveConfirm = true
                        },
                        modifier = Modifier
                            .size(40.dp)
                            .clip(RoundedCornerShape(10.dp))
                            .background(YukColors.BgDeep)
                            .border(1.dp, YukColors.BorderStrong, RoundedCornerShape(10.dp)),
                    ) {
                        Icon(Icons.Rounded.ArrowBack, contentDescription = "Keluar Ruang", tint = YukColors.TextPrimary, modifier = Modifier.size(18.dp))
                    }

                    Column(
                        modifier = Modifier
                            .weight(1f)
                            .clickable {
                                val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                                cm.setPrimaryClip(ClipData.newPlainText("Kode Ruang Yuk Main", room.code))
                                copiedCode = true
                            },
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                        ) {
                            Text(
                                text = room.code,
                                color = YukColors.Amber,
                                fontSize = 16.sp,
                                fontFamily = FontFamily.Monospace,
                                fontWeight = FontWeight.ExtraBold,
                                letterSpacing = 1.4.sp,
                            )
                            Icon(
                                imageVector = if (copiedCode) Icons.Rounded.Check else Icons.Rounded.ContentCopy,
                                contentDescription = "Salin Kode",
                                tint = if (copiedCode) YukColors.EmeraldLight else YukColors.TextMuted,
                                modifier = Modifier.size(13.dp),
                            )
                        }
                        Text(
                            text = "#${gameMeta.number} ${gameMeta.title}",
                            color = YukColors.TextSecondary,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.SemiBold,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                        )
                    }

                    if (isHost && room.status == "lobby") {
                        OutlinedButton(
                            onClick = { showGameSwitcher = true },
                            modifier = Modifier.height(38.dp),
                            shape = RoundedCornerShape(10.dp),
                            contentPadding = PaddingValues(horizontal = 10.dp),
                            border = BorderStroke(1.dp, YukColors.BorderStrong),
                            colors = ButtonDefaults.outlinedButtonColors(
                                containerColor = YukColors.BgDeep,
                                contentColor = YukColors.TextPrimary,
                            ),
                        ) {
                            Icon(Icons.Rounded.SwapHoriz, contentDescription = null, modifier = Modifier.size(15.dp))
                            Spacer(modifier = Modifier.size(4.dp))
                            Text("Ganti", fontSize = 11.sp, fontWeight = FontWeight.Bold)
                        }
                    }

                    IconButton(
                        onClick = { showRecapSheet = true },
                        modifier = Modifier
                            .size(38.dp)
                            .clip(RoundedCornerShape(10.dp))
                            .background(YukColors.BgDeep)
                            .border(1.dp, YukColors.BorderStrong, RoundedCornerShape(10.dp)),
                    ) {
                        Icon(
                            Icons.Rounded.EmojiEvents,
                            contentDescription = "Rekap Permainan",
                            tint = if (room.activeRecap != null) YukColors.Amber else YukColors.TextSecondary,
                            modifier = Modifier.size(18.dp),
                        )
                    }

                    IconButton(
                        onClick = { showChatSheet = true },
                        modifier = Modifier
                            .size(38.dp)
                            .clip(RoundedCornerShape(10.dp))
                            .background(YukColors.BgDeep)
                            .border(1.dp, YukColors.BorderStrong, RoundedCornerShape(10.dp)),
                    ) {
                        Icon(Icons.Rounded.ChatBubbleOutline, contentDescription = "Obrolan Ruang", tint = YukColors.Cyan, modifier = Modifier.size(18.dp))
                    }
                }

                // Multi-seat Numpang switcher bar (or shortcut to add Numpang)
                if (ownedSeats.size > 1 || (room.status == "lobby" && snapshot.players.size < 12)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        if (ownedSeats.size > 1) {
                            Text(
                                text = "Kursi:",
                                color = YukColors.TextMuted,
                                fontSize = 11.sp,
                                fontWeight = FontWeight.SemiBold,
                            )
                            ownedSeats.forEach { seat ->
                                val selected = seat.uid == activeSeatUid
                                Box(
                                    modifier = Modifier
                                        .clip(RoundedCornerShape(8.dp))
                                        .background(if (selected) YukColors.Amber else YukColors.BgDeep)
                                        .border(
                                            1.dp,
                                            if (selected) YukColors.Amber else YukColors.BorderStrong,
                                            RoundedCornerShape(8.dp),
                                        )
                                        .clickable {
                                            if (!selected) {
                                                controller.selectSeat(seat.uid)
                                                if (room.status != "lobby") {
                                                    privacyCurtainSeatName = seat.displayName
                                                }
                                            }
                                        }
                                        .padding(horizontal = 10.dp, vertical = 5.dp),
                                ) {
                                    Text(
                                        text = seat.displayName,
                                        color = if (selected) YukColors.OnAmber else YukColors.TextSecondary,
                                        fontSize = 11.sp,
                                        fontWeight = FontWeight.Bold,
                                        maxLines = 1,
                                    )
                                }
                            }
                        } else {
                            Text(
                                text = "Bermain sebagai: ${activeSeat?.displayName ?: uiState.user?.displayName ?: "Pemain"}",
                                color = YukColors.TextMuted,
                                fontSize = 11.sp,
                                modifier = Modifier.weight(1f),
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                            )
                        }

                        if (room.status == "lobby" && snapshot.players.size < 12) {
                            Spacer(modifier = Modifier.weight(if (ownedSeats.size > 1) 1f else 0.01f))
                            Row(
                                modifier = Modifier
                                    .clip(RoundedCornerShape(8.dp))
                                    .background(YukColors.BgDeep)
                                    .border(1.dp, YukColors.BorderStrong, RoundedCornerShape(8.dp))
                                    .clickable { showNumpangDialog = true }
                                    .padding(horizontal = 9.dp, vertical = 5.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(4.dp),
                            ) {
                                Icon(Icons.Rounded.PersonAdd, contentDescription = null, tint = YukColors.Cyan, modifier = Modifier.size(13.dp))
                                Text("Oper HP", color = YukColors.Cyan, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                }
            }

            HorizontalDivider(color = YukColors.BorderSubtle, thickness = 1.dp)

            uiState.bannerError?.let { err ->
                Box(modifier = Modifier.padding(horizontal = 14.dp, vertical = 8.dp)) {
                    StatusBanner(text = err, isError = true)
                }
            }

            // Game Viewport
            Box(
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth(),
            ) {
                when (room.gameType) {
                    "spyfall" -> SpyfallRoomScreen(
                        snapshot = snapshot,
                        myUid = myUid,
                        activeSeatUid = activeSeatUid,
                        secret = activeSecret,
                        uiState = uiState,
                        controller = controller,
                        ownedSeatUids = ownedSeats.map { it.uid },
                    )
                    "kata_kata" -> KataKataRoomScreen(
                        snapshot = snapshot,
                        myUid = myUid,
                        activeSeatUid = activeSeatUid,
                        secret = activeSecret,
                        uiState = uiState,
                        controller = controller,
                        ownedSeatUids = ownedSeats.map { it.uid },
                    )
                    "satu_frekuensi" -> SatuFrekuensiRoomScreen(
                        snapshot = snapshot,
                        myUid = myUid,
                        activeSeatUid = activeSeatUid,
                        secret = activeSecret,
                        uiState = uiState,
                        controller = controller,
                        ownedSeatUids = ownedSeats.map { it.uid },
                    )
                    "fakta_hari_ini" -> FaktaHariIniRoomScreen(
                        snapshot = snapshot,
                        myUid = myUid,
                        activeSeatUid = activeSeatUid,
                        secret = activeSecret,
                        uiState = uiState,
                        controller = controller,
                        ownedSeatUids = ownedSeats.map { it.uid },
                    )
                    "pelukis_gadungan" -> PelukisGadunganRoomScreen(
                        snapshot = snapshot,
                        myUid = myUid,
                        activeSeatUid = activeSeatUid,
                        secret = activeSecret,
                        uiState = uiState,
                        controller = controller,
                        ownedSeatUids = ownedSeats.map { it.uid },
                    )
                    "malam_siluman" -> MalamSilumanRoomScreen(
                        snapshot = snapshot,
                        myUid = myUid,
                        activeSeatUid = activeSeatUid,
                        secret = activeSecret,
                        uiState = uiState,
                        controller = controller,
                        ownedSeatUids = ownedSeats.map { it.uid },
                    )
                    "ular_tangga" -> UlarTanggaRoomScreen(
                        snapshot = snapshot,
                        myUid = myUid,
                        activeSeatUid = activeSeatUid,
                        secret = activeSecret,
                        uiState = uiState,
                        controller = controller,
                        ownedSeatUids = ownedSeats.map { it.uid },
                    )
                    "cuma_bercanda" -> CumaBercandaRoomScreen(
                        snapshot = snapshot,
                        myUid = myUid,
                        activeSeatUid = activeSeatUid,
                        secret = activeSecret,
                        uiState = uiState,
                        controller = controller,
                        ownedSeatUids = ownedSeats.map { it.uid },
                    )
                    "meja_pembohong" -> MejaPembohongRoomScreen(
                        snapshot = snapshot,
                        myUid = myUid,
                        activeSeatUid = activeSeatUid,
                        secret = activeSecret,
                        uiState = uiState,
                        controller = controller,
                        ownedSeatUids = ownedSeats.map { it.uid },
                    )
                    "bos_kaki_lima" -> BosKakiLimaRoomScreen(
                        snapshot = snapshot,
                        myUid = myUid,
                        activeSeatUid = activeSeatUid,
                        uiState = uiState,
                        controller = controller,
                        ownedSeatUids = ownedSeats.map { it.uid },
                    )
                    "serikat_dagang" -> SerikatDagangRoomScreen(
                        snapshot = snapshot,
                        myUid = myUid,
                        activeSeatUid = activeSeatUid,
                        secret = activeSecret,
                        uiState = uiState,
                        controller = controller,
                        ownedSeatUids = ownedSeats.map { it.uid },
                    )
                    else -> {
                        Column(
                            modifier = Modifier
                                .fillMaxSize()
                                .padding(24.dp),
                            verticalArrangement = Arrangement.Center,
                            horizontalAlignment = Alignment.CenterHorizontally,
                        ) {
                            Text(
                                text = "${gameMeta.title} Belum Tersedia",
                                color = YukColors.TextPrimary,
                                fontSize = 18.sp,
                                fontWeight = FontWeight.Bold,
                                textAlign = TextAlign.Center,
                            )
                            Spacer(modifier = Modifier.height(8.dp))
                            Text(
                                text = "Host dapat memilih salah satu dari 11 permainan di katalog native Yuk Main.",
                                color = YukColors.TextMuted,
                                fontSize = 13.sp,
                                textAlign = TextAlign.Center,
                            )
                            if (isHost) {
                                Spacer(modifier = Modifier.height(16.dp))
                                Button(
                                    onClick = { showGameSwitcher = true },
                                    colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
                                ) {
                                    Text("Pilih Game Native", fontWeight = FontWeight.Bold)
                                }
                            }
                        }
                    }
                }
            }
        }

        // Numpang Privacy Curtain Overlay
        privacyCurtainSeatName?.let { seatName ->
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(YukColors.CurtainOverlay)
                    .padding(28.dp),
                contentAlignment = Alignment.Center,
            ) {
                Column(
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(16.dp),
                ) {
                    Icon(
                        imageVector = Icons.Rounded.Lock,
                        contentDescription = null,
                        tint = YukColors.Amber,
                        modifier = Modifier.size(48.dp),
                    )
                    Text(
                        text = "Tirai Privasi Oper HP",
                        color = YukColors.TextPrimary,
                        fontSize = 20.sp,
                        fontWeight = FontWeight.ExtraBold,
                    )
                    Text(
                        text = "Berikan HP ini kepada $seatName sebelum membuka kartu rahasia.",
                        color = YukColors.TextSecondary,
                        fontSize = 14.sp,
                        textAlign = TextAlign.Center,
                    )
                    Button(
                        onClick = { privacyCurtainSeatName = null },
                        modifier = Modifier.height(50.dp),
                        shape = RoundedCornerShape(12.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
                    ) {
                        Icon(Icons.Rounded.Visibility, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(modifier = Modifier.size(8.dp))
                        Text("Saya $seatName, Buka Layar", fontWeight = FontWeight.Bold)
                    }
                }
            }
        }
    }

    if (showLeaveConfirm) {
        AlertDialog(
            onDismissRequest = { showLeaveConfirm = false },
            containerColor = YukColors.SurfaceCard,
            titleContentColor = YukColors.TextPrimary,
            title = { Text("Keluar dari Ruang?", fontWeight = FontWeight.Bold) },
            text = {
                Text(
                    "Permainan masih berlangsung. Yakin ingin keluar dari ruang ${room.code}?",
                    color = YukColors.TextSecondary,
                    fontSize = 13.sp,
                )
            },
            confirmButton = {
                Button(
                    onClick = {
                        showLeaveConfirm = false
                        controller.leaveRoom()
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = YukColors.Rose, contentColor = YukColors.OnRose),
                ) {
                    Text("Keluar", fontWeight = FontWeight.Bold)
                }
            },
            dismissButton = {
                TextButton(onClick = { showLeaveConfirm = false }) {
                    Text("Lanjut Main", color = YukColors.TextMuted)
                }
            },
        )
    }

    if (showNumpangDialog) {
        var guestName by remember { mutableStateOf("") }
        var colorIdx by remember { mutableStateOf(0) }
        AlertDialog(
            onDismissRequest = { showNumpangDialog = false },
            containerColor = YukColors.SurfaceCard,
            titleContentColor = YukColors.TextPrimary,
            title = { Text("Tambah Pemain Oper HP", fontWeight = FontWeight.Bold) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text(
                        text = "Teman di sebelah bisa ikut bermain lewat HP ini dengan kartu terpisah.",
                        color = YukColors.TextMuted,
                        fontSize = 12.sp,
                    )
                    OutlinedTextField(
                        value = guestName,
                        onValueChange = { guestName = it.take(24) },
                        label = { Text("Nama Teman") },
                        singleLine = true,
                        colors = yukMainTextFieldColors(),
                        modifier = Modifier.fillMaxWidth(),
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        AVATAR_PALETTE.forEachIndexed { idx, hex ->
                            val c = parseHexColor(hex)
                            Box(
                                modifier = Modifier
                                    .size(28.dp)
                                    .clip(CircleShape)
                                    .background(c)
                                    .border(
                                        if (idx == colorIdx) 2.5.dp else 1.dp,
                                        if (idx == colorIdx) YukColors.TextPrimary else YukColors.BorderSubtle,
                                        CircleShape,
                                    )
                                    .clickable { colorIdx = idx },
                            )
                        }
                    }
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        val name = guestName.trim()
                        if (name.length >= 2) {
                            showNumpangDialog = false
                            controller.dispatchAction(
                                "addNumpangPlayer",
                                JSONObject()
                                    .put("guestName", name)
                                    .put("displayName", name)
                                    .put("avatarColor", AVATAR_PALETTE[colorIdx]),
                            )
                        }
                    },
                    enabled = guestName.trim().length >= 2,
                    colors = ButtonDefaults.buttonColors(containerColor = YukColors.Cyan, contentColor = YukColors.OnCyan),
                ) {
                    Text("Tambahkan", fontWeight = FontWeight.Bold)
                }
            },
            dismissButton = {
                TextButton(onClick = { showNumpangDialog = false }) {
                    Text("Batal", color = YukColors.TextMuted)
                }
            },
        )
    }

    if (showChatSheet) {
        RoomChatBottomSheet(
            snapshot = snapshot,
            myUid = myUid,
            onSend = { controller.sendChat(it) },
            onDismiss = { showChatSheet = false },
        )
    }

    if (showGameSwitcher) {
        GameSwitcherBottomSheet(
            currentGameType = room.gameType,
            onSelectGame = { next ->
                showGameSwitcher = false
                controller.switchGameType(next)
            },
            onDismiss = { showGameSwitcher = false },
        )
    }

    if (showRecapSheet) {
        SessionRecapBottomSheet(
            snapshot = snapshot,
            isHost = isHost,
            ownedSeats = ownedSeats,
            controller = controller,
            onDismiss = { showRecapSheet = false },
        )
    }
}

@Composable
fun LobbyPlayersSection(
    snapshot: RoomSnapshot,
    myUid: String,
    activeSeatUid: String,
    controller: NativeSessionController,
) {
    val room = snapshot.room
    val mePlayer = snapshot.players.firstOrNull { it.uid == activeSeatUid }

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(16.dp))
            .background(YukColors.SurfaceCard)
            .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(16.dp))
            .padding(14.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                Icon(Icons.Rounded.Group, contentDescription = null, tint = YukColors.Amber, modifier = Modifier.size(18.dp))
                Text(
                    text = "Pemain di Ruang (${snapshot.players.size}/12)",
                    color = YukColors.TextPrimary,
                    fontSize = 14.sp,
                    fontWeight = FontWeight.Bold,
                )
            }
            if (mePlayer != null) {
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    OutlinedButton(
                        onClick = {
                            controller.dispatchAction(
                                "togglePlayerBrb",
                                JSONObject().put("uid", mePlayer.uid).put("targetUid", mePlayer.uid).put("isBrb", !mePlayer.isBrb),
                            )
                        },
                        modifier = Modifier.height(34.dp),
                        shape = RoundedCornerShape(8.dp),
                        contentPadding = PaddingValues(horizontal = 8.dp),
                        border = BorderStroke(1.dp, YukColors.BorderStrong),
                        colors = ButtonDefaults.outlinedButtonColors(
                            containerColor = YukColors.BgDeep,
                            contentColor = if (mePlayer.isBrb) YukColors.AmberSoft else YukColors.TextMuted,
                        ),
                    ) {
                        Icon(Icons.Rounded.PauseCircle, contentDescription = null, tint = if (mePlayer.isBrb) YukColors.AmberSoft else YukColors.TextMuted, modifier = Modifier.size(14.dp))
                        Spacer(modifier = Modifier.size(4.dp))
                        Text(
                            text = if (mePlayer.isBrb) "BRB" else "Aktif",
                            color = if (mePlayer.isBrb) YukColors.AmberSoft else YukColors.TextMuted,
                            fontSize = 11.sp,
                        )
                    }
                    if (!mePlayer.isHost) {
                        Button(
                            onClick = {
                                controller.dispatchAction(
                                    "togglePlayerReady",
                                    JSONObject().put("uid", mePlayer.uid).put("isReady", !mePlayer.isReady),
                                )
                            },
                            modifier = Modifier.height(34.dp),
                            shape = RoundedCornerShape(8.dp),
                            contentPadding = PaddingValues(horizontal = 10.dp),
                            colors = ButtonDefaults.buttonColors(
                                containerColor = if (mePlayer.isReady) YukColors.Emerald else YukColors.SurfaceElevated,
                                contentColor = if (mePlayer.isReady) YukColors.OnEmerald else YukColors.TextPrimary,
                            ),
                        ) {
                            Text(if (mePlayer.isReady) "Siap!" else "Siap?", fontSize = 11.sp, fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }
        }

        val isBoardGame = room.gameType == "ular_tangga" ||
            room.gameType == "bos_kaki_lima" ||
            room.gameType == "serikat_dagang"
        val isHost = room.hostUid == myUid
        val maxRoomPlayers = when (room.gameType) {
            "bos_kaki_lima" -> 8
            "serikat_dagang" -> 6
            else -> 12
        }
        val botCount = snapshot.players.count { it.isBot }

        if (room.status == "lobby" && isBoardGame) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(10.dp))
                    .background(YukColors.BgDeep)
                    .border(1.dp, YukColors.Cyan.copy(alpha = 0.35f), RoundedCornerShape(10.dp))
                    .padding(horizontal = 10.dp, vertical = 8.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Icon(
                    imageVector = Icons.Rounded.SportsEsports,
                    contentDescription = null,
                    tint = YukColors.Cyan,
                    modifier = Modifier.size(18.dp),
                )
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = "Bot AI Lawan (Opsional: $botCount/3)",
                        color = YukColors.TextPrimary,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold,
                    )
                    Text(
                        text = if (isHost) "Tambah bot agar bisa main solo atau ramean." else "Hanya Host yang bisa menambah atau menghapus Bot.",
                        color = YukColors.TextMuted,
                        fontSize = 11.sp,
                    )
                }
                if (isHost) {
                    OutlinedButton(
                        onClick = { controller.dispatchAction("addBotPlayer", JSONObject()) },
                        enabled = botCount < 3 && snapshot.players.size < maxRoomPlayers,
                        modifier = Modifier.height(36.dp),
                        shape = RoundedCornerShape(8.dp),
                        contentPadding = PaddingValues(horizontal = 10.dp),
                        border = BorderStroke(1.dp, YukColors.Cyan.copy(alpha = 0.6f)),
                    ) {
                        Text(
                            text = if (botCount >= 3) "Maks 3" else "+ Bot",
                            color = if (botCount < 3 && snapshot.players.size < maxRoomPlayers) YukColors.Cyan else YukColors.TextDim,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.ExtraBold,
                        )
                    }
                }
            }
        }

        snapshot.players.forEach { player ->
            val ownerPresence = snapshot.presence[if (player.isNumpang) player.controllerUid else player.uid]
            val online = if (player.isBot) true else (ownerPresence?.online ?: false)
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(10.dp))
                    .background(YukColors.BgDeep)
                    .border(
                        1.dp,
                        when {
                            player.uid == activeSeatUid -> YukColors.Amber.copy(alpha = 0.45f)
                            player.isBot -> YukColors.Cyan.copy(alpha = 0.3f)
                            else -> YukColors.BorderSubtle
                        },
                        RoundedCornerShape(10.dp),
                    )
                    .padding(horizontal = 10.dp, vertical = 8.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                PlayerAvatarCircle(displayName = player.displayName, avatarHex = player.avatarColor, size = 34.dp)
                Column(modifier = Modifier.weight(1f)) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        Box(
                            modifier = Modifier
                                .size(7.dp)
                                .clip(CircleShape)
                                .background(
                                    when {
                                        player.isBot -> YukColors.Cyan
                                        online -> YukColors.Emerald
                                        else -> YukColors.TextDim
                                    },
                                ),
                        )
                        Text(
                            text = player.displayName,
                            color = YukColors.TextPrimary,
                            fontSize = 13.sp,
                            fontWeight = FontWeight.Bold,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                        )
                    }
                    val tags = buildList {
                        if (player.isHost) add("Host")
                        if (player.isBot) add("Bot AI")
                        else if (player.isNumpang) add("Oper HP")
                        if (player.isBrb) add("BRB")
                        else if (player.isBot || player.isReady || player.isHost) add("Siap")
                        else add("Aktif")
                    }
                    Text(
                        text = tags.joinToString(" | "),
                        color = if (player.isBot) YukColors.Cyan else YukColors.TextMuted,
                        fontSize = 11.sp,
                    )
                }

                Text(
                    text = "${player.score} poin",
                    color = YukColors.AmberSoft,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.ExtraBold,
                )

                if (room.status == "lobby" && player.isBot && isHost) {
                    IconButton(
                        onClick = {
                            controller.dispatchAction(
                                "removeBotPlayer",
                                JSONObject().put("botUid", player.uid),
                            )
                        },
                        modifier = Modifier.size(30.dp),
                    ) {
                        Icon(Icons.Rounded.Delete, contentDescription = "Hapus Bot AI", tint = YukColors.RoseLight, modifier = Modifier.size(16.dp))
                    }
                } else if (room.status == "lobby" && !player.isBot && player.isNumpang && (player.controllerUid == myUid || room.hostUid == myUid)) {
                    IconButton(
                        onClick = {
                            controller.dispatchAction(
                                "removeNumpangPlayer",
                                JSONObject().put("numpangUid", player.uid).put("seatUid", player.uid),
                            )
                        },
                        modifier = Modifier.size(30.dp),
                    ) {
                        Icon(Icons.Rounded.Delete, contentDescription = "Hapus Oper HP", tint = YukColors.RoseLight, modifier = Modifier.size(16.dp))
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun RoomChatBottomSheet(
    snapshot: RoomSnapshot,
    myUid: String,
    onSend: (String) -> Unit,
    onDismiss: () -> Unit,
) {
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    var draft by remember { mutableStateOf("") }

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
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text("Obrolan & Log Ruang", fontSize = 17.sp, fontWeight = FontWeight.Bold)
                IconButton(onClick = onDismiss) {
                    Icon(Icons.Rounded.Close, contentDescription = "Tutup", tint = YukColors.TextMuted)
                }
            }

            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(280.dp)
                    .clip(RoundedCornerShape(14.dp))
                    .background(YukColors.BgDeep)
                    .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(14.dp))
                    .verticalScroll(rememberScrollState())
                    .padding(12.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                if (snapshot.messages.isEmpty()) {
                    Text(
                        text = "Belum ada pesan di ruang ini.",
                        color = YukColors.TextDim,
                        fontSize = 12.sp,
                    )
                } else {
                    snapshot.messages.forEach { msg ->
                        if (msg.type == "system") {
                            Text(
                                text = msg.text,
                                color = YukColors.AmberSoft,
                                fontSize = 11.sp,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clip(RoundedCornerShape(8.dp))
                                    .background(YukColors.SurfaceElevated)
                                    .padding(horizontal = 10.dp, vertical = 6.dp),
                            )
                        } else {
                            val isMine = msg.senderUid == myUid
                            Column(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clip(RoundedCornerShape(10.dp))
                                    .background(if (isMine) YukColors.Cyan.copy(alpha = 0.16f) else YukColors.SurfaceCard)
                                    .border(
                                        1.dp,
                                        if (isMine) YukColors.Cyan.copy(alpha = 0.40f) else YukColors.BorderSubtle,
                                        RoundedCornerShape(10.dp),
                                    )
                                    .padding(horizontal = 10.dp, vertical = 7.dp),
                            ) {
                                Text(
                                    text = msg.senderName,
                                    color = if (isMine) YukColors.Cyan else YukColors.AmberSoft,
                                    fontSize = 11.sp,
                                    fontWeight = FontWeight.Bold,
                                )
                                Text(
                                    text = msg.text,
                                    color = YukColors.TextPrimary,
                                    fontSize = 13.sp,
                                )
                            }
                        }
                    }
                }
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                OutlinedTextField(
                    value = draft,
                    onValueChange = { draft = it.take(300) },
                    placeholder = { Text("Tulis pesan ke ruang...", fontSize = 13.sp) },
                    singleLine = true,
                    colors = yukMainTextFieldColors(),
                    modifier = Modifier.weight(1f),
                )
                Button(
                    onClick = {
                        if (draft.isNotBlank()) {
                            onSend(draft)
                            draft = ""
                        }
                    },
                    enabled = draft.isNotBlank(),
                    modifier = Modifier.height(50.dp),
                    shape = RoundedCornerShape(12.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = YukColors.Cyan, contentColor = YukColors.OnCyan),
                ) {
                    Icon(Icons.Rounded.Send, contentDescription = "Kirim", modifier = Modifier.size(18.dp))
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun GameSwitcherBottomSheet(
    currentGameType: String,
    onSelectGame: (String) -> Unit,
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
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text("Ganti Permainan Tanpa Ganti Kode", fontSize = 16.sp, fontWeight = FontWeight.Bold)
                IconButton(onClick = onDismiss) {
                    Icon(Icons.Rounded.Close, contentDescription = "Tutup", tint = YukColors.TextMuted)
                }
            }

            GameCatalog.ALL_GAMES.forEach { g ->
                val isCurrent = g.id == currentGameType
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(12.dp))
                        .background(if (isCurrent) YukColors.SurfaceElevated else YukColors.BgDeep)
                        .border(
                            1.dp,
                            when {
                                isCurrent -> YukColors.Amber
                                g.isNativePlayable -> YukColors.BorderStrong
                                else -> YukColors.BorderSubtle
                            },
                            RoundedCornerShape(12.dp),
                        )
                        .clickable(enabled = g.isNativePlayable && !isCurrent) {
                            onSelectGame(g.id)
                        }
                        .padding(horizontal = 12.dp, vertical = 10.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = "#${g.number} ${g.title}",
                            color = if (g.isNativePlayable) YukColors.TextPrimary else YukColors.TextMuted,
                            fontSize = 14.sp,
                            fontWeight = FontWeight.Bold,
                        )
                        Text(
                            text = g.subtitle,
                            color = YukColors.TextDim,
                            fontSize = 11.sp,
                        )
                    }
                    when {
                        isCurrent -> YukPillTag("Aktif", YukColors.Amber, YukColors.OnAmber)
                        g.isNativePlayable -> YukPillTag("Pilih", YukColors.SurfaceElevated, YukColors.Cyan)
                        else -> YukPillTag("Segera Hadir", YukColors.Violet, YukColors.OnViolet)
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun SessionRecapBottomSheet(
    snapshot: RoomSnapshot,
    isHost: Boolean,
    ownedSeats: List<RoomPlayerItem>,
    controller: NativeSessionController,
    onDismiss: () -> Unit,
) {
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    val recap = snapshot.room.activeRecap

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
                .padding(bottom = 28.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Icon(Icons.Rounded.EmojiEvents, contentDescription = null, tint = YukColors.Amber, modifier = Modifier.size(20.dp))
                    Text("Rekap Permainan", fontSize = 17.sp, fontWeight = FontWeight.ExtraBold)
                }
                IconButton(onClick = onDismiss) {
                    Icon(Icons.Rounded.Close, contentDescription = "Tutup", tint = YukColors.TextMuted)
                }
            }

            if (recap == null) {
                Text(
                    text = "Belum ada rekap sesi yang dibuka. Host dapat membuka Rekap Permainan untuk menutup sesi, menentukan Juara Keseluruhan, atau memulai Suit Duel tiebreaker.",
                    color = YukColors.TextMuted,
                    fontSize = 13.sp,
                    lineHeight = 19.sp,
                )
                if (isHost) {
                    Button(
                        onClick = { controller.dispatchAction("openSessionRecap") },
                        enabled = !snapshot.players.isEmpty(),
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(48.dp),
                        shape = RoundedCornerShape(12.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
                    ) {
                        Text("Buka Rekap Permainan", fontWeight = FontWeight.Bold)
                    }
                }
            } else {
                // MVP Banner
                if (recap.mvpNames.isNotEmpty()) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(14.dp))
                            .background(YukColors.Amber)
                            .border(1.dp, YukColors.BorderStrong, RoundedCornerShape(14.dp))
                            .padding(14.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                    ) {
                        Text(
                            text = "JUARA SESI YUK MAIN",
                            color = YukColors.OnAmber.copy(alpha = 0.8f),
                            fontSize = 11.sp,
                            fontWeight = FontWeight.ExtraBold,
                            letterSpacing = 1.2.sp,
                        )
                        Text(
                            text = recap.mvpNames.joinToString(" & "),
                            color = YukColors.OnAmber,
                            fontSize = 20.sp,
                            fontWeight = FontWeight.ExtraBold,
                            textAlign = TextAlign.Center,
                        )
                    }
                }

                // Tiebreaker Suit Duel
                recap.tiebreakerDuel?.let { duel ->
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(14.dp))
                            .background(YukColors.BgDeep)
                            .border(1.dp, YukColors.Violet, RoundedCornerShape(14.dp))
                            .padding(14.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        Text(
                            text = "Suit Duel Best-of-3 (Ronde #${duel.clashNumber})",
                            color = YukColors.Violet,
                            fontSize = 14.sp,
                            fontWeight = FontWeight.Bold,
                        )
                        duel.duelistUids.forEach { duid ->
                            val dname = duel.duelistNames[duid] ?: duid
                            val wins = duel.winsByUid[duid] ?: 0
                            val picked = duid in duel.submittedUids
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                            ) {
                                Text(
                                    text = "$dname ${if (picked) "(Sudah pilih)" else "(Menunggu)"}",
                                    color = YukColors.TextSecondary,
                                    fontSize = 12.sp,
                                )
                                Text(
                                    text = "$wins/${duel.targetWins} menang",
                                    color = YukColors.AmberSoft,
                                    fontSize = 12.sp,
                                    fontWeight = FontWeight.Bold,
                                )
                            }
                        }

                        if (duel.status == "picking") {
                            val myDuelSeats = ownedSeats.filter { it.uid in duel.duelistUids && it.uid !in duel.submittedUids }
                            myDuelSeats.forEach { seat ->
                                Text(
                                    text = "Pilih Suit untuk ${seat.displayName}:",
                                    color = YukColors.Cyan,
                                    fontSize = 12.sp,
                                    fontWeight = FontWeight.Bold,
                                )
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                                ) {
                                    listOf("batu" to "Batu", "gunting" to "Gunting", "kertas" to "Kertas").forEach { (pick, label) ->
                                        Button(
                                            onClick = {
                                                controller.dispatchAction(
                                                    "submitSuitDuelPick",
                                                    JSONObject().put("pick", pick).put("actAsUid", seat.uid),
                                                )
                                            },
                                            modifier = Modifier
                                                .weight(1f)
                                                .height(44.dp),
                                            shape = RoundedCornerShape(10.dp),
                                            colors = ButtonDefaults.buttonColors(containerColor = YukColors.SurfaceElevated, contentColor = YukColors.TextPrimary),
                                        ) {
                                            Text(label, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                                        }
                                    }
                                }
                            }
                        } else if (duel.status == "clash_reveal") {
                            duel.lastClash?.let { clash ->
                                val summary = clash.picksByUid.entries.joinToString(" | ") { (uid, p) ->
                                    "${duel.duelistNames[uid] ?: uid}: ${p.uppercase()}"
                                }
                                Text(text = summary, color = YukColors.TextPrimary, fontSize = 12.sp)
                            }
                            if (isHost) {
                                Button(
                                    onClick = { controller.dispatchAction("advanceSuitDuelClash") },
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .height(44.dp),
                                    colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
                                ) {
                                    Text("Lanjut Bentrok Berikutnya", fontWeight = FontWeight.Bold)
                                }
                            }
                        }
                    }
                }

                // Standings
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(14.dp))
                        .background(YukColors.BgDeep)
                        .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(14.dp))
                        .padding(12.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Text("Klasemen Sesi", color = YukColors.TextPrimary, fontSize = 13.sp, fontWeight = FontWeight.Bold)
                    recap.standings.forEachIndexed { idx, row ->
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween,
                        ) {
                            Text(
                                text = "${idx + 1}. ${row.displayName}",
                                color = YukColors.TextSecondary,
                                fontSize = 13.sp,
                                fontWeight = FontWeight.SemiBold,
                            )
                            Text(
                                text = "${row.gamesWon} menang | ${row.overallXp} XP",
                                color = YukColors.AmberSoft,
                                fontSize = 12.sp,
                                fontWeight = FontWeight.Bold,
                            )
                        }
                    }
                }

                if (isHost) {
                    OutlinedButton(
                        onClick = { controller.dispatchAction("closeSessionRecap") },
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(46.dp),
                        shape = RoundedCornerShape(12.dp),
                    ) {
                        Text("Tutup Rekap & Lanjut Main", color = YukColors.TextPrimary, fontWeight = FontWeight.Bold)
                    }
                }
            }
        }
    }
}

@Composable
fun LayarPanggungScreen(
    snapshot: RoomSnapshot,
    packCatalog: GamePackCatalog = GamePackCatalog(),
    onLeaveStage: () -> Unit,
) {
    val room = snapshot.room
    val game = GameCatalog.getGame(room.gameType)

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(18.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Icon(Icons.Rounded.Tv, contentDescription = null, tint = YukColors.Amber, modifier = Modifier.size(22.dp))
                Column {
                    Text(
                        text = "Layar Panggung | ${room.code}",
                        color = YukColors.TextPrimary,
                        fontSize = 17.sp,
                        fontWeight = FontWeight.ExtraBold,
                    )
                    Text(
                        text = "#${game.number} ${game.title} | Bebas Kebocoran Rahasia",
                        color = YukColors.TextMuted,
                        fontSize = 12.sp,
                    )
                }
            }
            OutlinedButton(onClick = onLeaveStage) {
                Text("Keluar", color = YukColors.TextSecondary)
            }
        }

        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(16.dp))
                .background(YukColors.SurfaceCard)
                .border(1.dp, YukColors.BorderStrong, RoundedCornerShape(16.dp))
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            Text(
                text = "Status: ${room.status.uppercase()} (Ronde ${room.roundNumber})",
                color = YukColors.AmberSoft,
                fontSize = 14.sp,
                fontWeight = FontWeight.Bold,
            )

            room.frequencyState?.let { fs ->
                Text(
                    text = "Penerawang: ${fs.psychicName} | Spektrum: ${fs.leftLabel} vs ${fs.rightLabel}",
                    color = YukColors.TextSecondary,
                    fontSize = 13.sp,
                )
                if (fs.clueText.isNotBlank()) {
                    Text(
                        text = "Petunjuk: \"${fs.clueText}\"",
                        color = YukColors.Cyan,
                        fontSize = 15.sp,
                        fontWeight = FontWeight.Bold,
                    )
                }
                if (fs.revealedTarget != null) {
                    Text(
                        text = "Target Terbuka: ${fs.revealedTarget}",
                        color = YukColors.EmeraldLight,
                        fontSize = 16.sp,
                        fontWeight = FontWeight.ExtraBold,
                    )
                }
            }

            room.faktaState?.let { fa ->
                Text(
                    text = "Penebak Ronde Ini: ${fa.guesserName} | Fase: ${fa.phase.uppercase()}",
                    color = YukColors.TextSecondary,
                    fontSize = 13.sp,
                )
                if (fa.phase == "reveal" && !fa.revealedTruthTellerName.isNullOrBlank()) {
                    Text(
                        text = "Pembawa Fakta Asli: ${fa.revealedTruthTellerName}",
                        color = YukColors.EmeraldLight,
                        fontSize = 15.sp,
                        fontWeight = FontWeight.Bold,
                    )
                }
            }

            room.lukisanState?.let { luk ->
                Text(
                    text = "Tema Kanvas: ${luk.category} | Putaran ${luk.strokeRound}/${luk.totalStrokeRounds} | Giliran: ${luk.currentTurnName}",
                    color = YukColors.TextSecondary,
                    fontSize = 13.sp,
                )
                if (!luk.revealedWord.isNullOrBlank()) {
                    Text(
                        text = "Kata Rahasia Terbuka: ${luk.revealedWord}",
                        color = YukColors.EmeraldLight,
                        fontSize = 15.sp,
                        fontWeight = FontWeight.Bold,
                    )
                }
            }

            room.malamSilumanState?.let { ms ->
                Text(
                    text = "Fase: ${ms.phase.uppercase()} | Warga Hidup: ${ms.livingUids.size}/${ms.participantUids.size}",
                    color = YukColors.TextSecondary,
                    fontSize = 13.sp,
                )
                ms.lastNightSummary?.let {
                    Text(text = it, color = YukColors.Cyan, fontSize = 13.sp)
                }
            }

            room.cumaBercandaState?.let { cb ->
                Text(
                    text = "Kartu Soal: ${cb.promptCard.prompt}",
                    color = YukColors.Cyan,
                    fontSize = 14.sp,
                    fontWeight = FontWeight.Bold,
                )
            }

            room.mejaPembohongState?.let { mp ->
                Text(
                    text = "Tangan #${mp.subRoundNumber} | Kartu Wajib: ${mp.tableRank.uppercase()} | Tumpukan: ${mp.pileCardCount} kartu",
                    color = YukColors.TextSecondary,
                    fontSize = 13.sp,
                )
                mp.lastClaim?.let { cl ->
                    Text(
                        text = "Klaim terakhir: ${cl.byName} (${cl.cardCount} kartu)",
                        color = YukColors.AmberSoft,
                        fontSize = 13.sp,
                        fontWeight = FontWeight.Bold,
                    )
                }
            }

            room.ularTanggaState?.let { ut ->
                val sc = packCatalog.ularScenarios[ut.scenarioId]
                Text(
                    text = "${sc?.name ?: ut.scenarioId} | Giliran #${ut.turnNumber}: ${ut.currentTurnName}",
                    color = YukColors.TextSecondary,
                    fontSize = 13.sp,
                )
                ut.lastRoll?.let { roll ->
                    Text(
                        text = roll.summary,
                        color = YukColors.AmberSoft,
                        fontSize = 12.sp,
                    )
                }
                UlarTanggaBoardCanvas(
                    state = ut,
                    scenario = sc,
                    zoomFollow = false,
                    onTileTapped = null,
                    modifier = Modifier
                        .fillMaxWidth()
                        .aspectRatio(1f),
                )
            }

            room.bosKakiLimaState?.let { bk ->
                Text(
                    text = "Tahun ${bk.currentYear} | Dana Patungan: ${YukMainPhase2bMeta.formatRupiahFull(bk.potDanaPatungan)} | Giliran: ${bk.currentTurnName}",
                    color = YukColors.TextSecondary,
                    fontSize = 13.sp,
                )
                bk.lastDrawnCard?.let { card ->
                    Text(
                        text = "Kartu ${card.deck.uppercase()}: ${card.title} (${card.description})",
                        color = YukColors.Cyan,
                        fontSize = 12.sp,
                    )
                }
                BosKakiLimaBoardCanvas(
                    state = bk,
                    tiles = packCatalog.bosTiles,
                    zoomFollow = false,
                    onTileTapped = null,
                    modifier = Modifier
                        .fillMaxWidth()
                        .aspectRatio(1f),
                )
            }

            room.serikatDagangState?.let { sd ->
                val topo = remember(sd.activeBoardSize) {
                    YukMainPhase2bMeta.getSerikatTopology(sd.activeBoardSize)
                }
                Text(
                    text = "Putaran #${sd.turnNumber} | Target ${sd.settings.targetVp} VP | Giliran: ${sd.currentTurnName}",
                    color = YukColors.TextSecondary,
                    fontSize = 13.sp,
                )
                sd.lastRoll?.let { roll ->
                    Text(
                        text = "Dadu ${roll.d1} + ${roll.d2} = ${roll.sum} | ${roll.summary}",
                        color = YukColors.Cyan,
                        fontSize = 12.sp,
                    )
                }
                SerikatDagangBoardCanvas(
                    state = sd,
                    topology = topo,
                    actorUid = null,
                    interactionMode = "none",
                    onSelectVertex = null,
                    onSelectEdge = null,
                    onSelectHex = null,
                    modifier = Modifier
                        .fillMaxWidth()
                        .aspectRatio(1.06f),
                )
            }

            room.activeVote?.let { v ->
                StatusBanner(
                    text = "Voting Aktif terhadap ${v.targetName} (${v.votes.size} suara masuk)",
                    isError = true,
                )
            }

            room.lastRoundResult?.let { res ->
                Text(
                    text = "Hasil Ronde ${res.roundNumber}: ${res.reason}",
                    color = YukColors.EmeraldLight,
                    fontSize = 13.sp,
                )
            }
        }

        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(16.dp))
                .background(YukColors.SurfaceCard)
                .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(16.dp))
                .padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            Text("Papan Skor Langsung", color = YukColors.TextPrimary, fontSize = 14.sp, fontWeight = FontWeight.Bold)
            snapshot.players.sortedByDescending { it.score }.forEach { p ->
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(p.displayName, color = YukColors.TextSecondary, fontSize = 14.sp, fontWeight = FontWeight.SemiBold)
                    Text("${p.score} poin", color = YukColors.AmberSoft, fontSize = 14.sp, fontWeight = FontWeight.ExtraBold)
                }
            }
        }
    }
}
