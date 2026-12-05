package id.yukmain.host.ui

import androidx.compose.foundation.BorderStroke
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
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.ArrowForward
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Edit
import androidx.compose.material.icons.rounded.ExitToApp
import androidx.compose.material.icons.rounded.Group
import androidx.compose.material.icons.rounded.MenuBook
import androidx.compose.material.icons.rounded.Person
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Schedule
import androidx.compose.material.icons.rounded.Tv
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import id.yukmain.host.client.ClientAuthUser
import id.yukmain.host.client.GameCatalog
import id.yukmain.host.client.GameCatalogItem
import id.yukmain.host.client.NativeSessionController
import id.yukmain.host.client.NativeSessionUiState

private enum class AuthTab {
    GUEST,
    LOGIN,
    REGISTER,
}

@Composable
fun NativeAuthScreen(
    uiState: NativeSessionUiState,
    controller: NativeSessionController,
    pendingRoomCode: String?,
    pendingIsStage: Boolean,
    defaultNickname: String = "",
) {
    var tab by remember { mutableStateOf(AuthTab.GUEST) }
    var nickname by remember(defaultNickname) { mutableStateOf(defaultNickname) }
    var username by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var displayName by remember { mutableStateOf("") }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 18.dp, vertical = 20.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Text(
                    text = "Masuk Yuk Main",
                    color = YukColors.TextPrimary,
                    fontSize = 24.sp,
                    fontWeight = FontWeight.ExtraBold,
                )
                YukPillTag(
                    text = "Native LAN",
                    bgColor = YukColors.SurfaceCard,
                    textColor = YukColors.AmberSoft,
                )
            }
            Text(
                text = if (!pendingRoomCode.isNullOrBlank()) {
                    val roleHint = if (pendingIsStage) "sebagai Layar Panggung" else "sebagai Pemain"
                    "Masuk dulu untuk langsung bergabung ke ruang $pendingRoomCode $roleHint."
                } else {
                    "Buat profil singkat atau masuk akun lokal di Host untuk mulai bermain."
                },
                color = YukColors.TextMuted,
                fontSize = 13.sp,
                lineHeight = 19.sp,
            )
        }

        Row(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(12.dp))
                .background(YukColors.SurfaceCard)
                .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(12.dp))
                .padding(4.dp),
            horizontalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            AuthTabBtn("Tamu Cepat", tab == AuthTab.GUEST, Modifier.weight(1f)) {
                controller.clearBanners()
                tab = AuthTab.GUEST
            }
            AuthTabBtn("Masuk Akun", tab == AuthTab.LOGIN, Modifier.weight(1f)) {
                controller.clearBanners()
                tab = AuthTab.LOGIN
            }
            AuthTabBtn("Daftar", tab == AuthTab.REGISTER, Modifier.weight(1f)) {
                controller.clearBanners()
                tab = AuthTab.REGISTER
            }
        }

        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(16.dp))
                .background(YukColors.SurfaceCard)
                .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(16.dp))
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            when (tab) {
                AuthTab.GUEST -> {
                    Text(
                        text = "Main Cepat Tanpa Kata Sandi",
                        color = YukColors.TextPrimary,
                        fontSize = 15.sp,
                        fontWeight = FontWeight.Bold,
                    )
                    OutlinedTextField(
                        value = nickname,
                        onValueChange = { nickname = it.take(32) },
                        label = { Text("Nama Panggilan") },
                        placeholder = { Text("Mis. Andi, Raka, Sinta") },
                        singleLine = true,
                        colors = yukMainTextFieldColors(),
                        modifier = Modifier.fillMaxWidth(),
                    )
                    Button(
                        onClick = { controller.guestLogin(nickname) },
                        enabled = !uiState.authPending && nickname.trim().length >= 2,
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(48.dp),
                        shape = RoundedCornerShape(12.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = YukColors.Amber,
                            contentColor = YukColors.BgDeep,
                        ),
                    ) {
                        if (uiState.authPending) {
                            CircularProgressIndicator(modifier = Modifier.size(18.dp), color = YukColors.BgDeep)
                        } else {
                            Text("Lanjut sebagai Tamu", fontWeight = FontWeight.Bold)
                        }
                    }
                }

                AuthTab.LOGIN -> {
                    Text(
                        text = "Masuk Akun Lokal Host",
                        color = YukColors.TextPrimary,
                        fontSize = 15.sp,
                        fontWeight = FontWeight.Bold,
                    )
                    OutlinedTextField(
                        value = username,
                        onValueChange = { username = it.trim().take(24) },
                        label = { Text("Username") },
                        singleLine = true,
                        colors = yukMainTextFieldColors(),
                        modifier = Modifier.fillMaxWidth(),
                    )
                    OutlinedTextField(
                        value = password,
                        onValueChange = { password = it.take(64) },
                        label = { Text("Kata Sandi") },
                        singleLine = true,
                        visualTransformation = PasswordVisualTransformation(),
                        colors = yukMainTextFieldColors(),
                        modifier = Modifier.fillMaxWidth(),
                    )
                    Button(
                        onClick = { controller.login(username, password) },
                        enabled = !uiState.authPending && username.length >= 3 && password.length >= 4,
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(48.dp),
                        shape = RoundedCornerShape(12.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = YukColors.Amber,
                            contentColor = YukColors.BgDeep,
                        ),
                    ) {
                        if (uiState.authPending) {
                            CircularProgressIndicator(modifier = Modifier.size(18.dp), color = YukColors.BgDeep)
                        } else {
                            Text("Masuk", fontWeight = FontWeight.Bold)
                        }
                    }
                }

                AuthTab.REGISTER -> {
                    Text(
                        text = "Buat Akun Baru di Host",
                        color = YukColors.TextPrimary,
                        fontSize = 15.sp,
                        fontWeight = FontWeight.Bold,
                    )
                    OutlinedTextField(
                        value = displayName,
                        onValueChange = { displayName = it.take(32) },
                        label = { Text("Nama Tampilan") },
                        singleLine = true,
                        colors = yukMainTextFieldColors(),
                        modifier = Modifier.fillMaxWidth(),
                    )
                    OutlinedTextField(
                        value = username,
                        onValueChange = { username = it.trim().take(24) },
                        label = { Text("Username (huruf/angka)") },
                        singleLine = true,
                        colors = yukMainTextFieldColors(),
                        modifier = Modifier.fillMaxWidth(),
                    )
                    OutlinedTextField(
                        value = password,
                        onValueChange = { password = it.take(64) },
                        label = { Text("Kata Sandi (min. 6 karakter)") },
                        singleLine = true,
                        visualTransformation = PasswordVisualTransformation(),
                        colors = yukMainTextFieldColors(),
                        modifier = Modifier.fillMaxWidth(),
                    )
                    Button(
                        onClick = { controller.register(username, password, displayName) },
                        enabled = !uiState.authPending && username.length >= 3 && password.length >= 6 && displayName.trim().length >= 2,
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(48.dp),
                        shape = RoundedCornerShape(12.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = YukColors.Amber,
                            contentColor = YukColors.BgDeep,
                        ),
                    ) {
                        if (uiState.authPending) {
                            CircularProgressIndicator(modifier = Modifier.size(18.dp), color = YukColors.BgDeep)
                        } else {
                            Text("Daftar & Masuk", fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }

            uiState.authError?.let { err ->
                StatusBanner(text = err, isError = true)
            }
        }
    }
}

@Composable
private fun AuthTabBtn(
    label: String,
    selected: Boolean,
    modifier: Modifier = Modifier,
    onClick: () -> Unit,
) {
    Button(
        onClick = onClick,
        modifier = modifier.height(42.dp),
        shape = RoundedCornerShape(9.dp),
        contentPadding = PaddingValues(horizontal = 6.dp),
        colors = ButtonDefaults.buttonColors(
            containerColor = if (selected) YukColors.Amber else Color.Transparent,
            contentColor = if (selected) YukColors.BgDeep else YukColors.TextSecondary,
        ),
        elevation = null,
    ) {
        Text(text = label, fontSize = 12.sp, fontWeight = FontWeight.SemiBold, maxLines = 1)
    }
}

@Composable
fun NativeHubScreen(
    user: ClientAuthUser,
    uiState: NativeSessionUiState,
    controller: NativeSessionController,
) {
    var selectedCategory by remember { mutableStateOf("all") }
    var joinCode by remember { mutableStateOf("") }
    var joinAsStage by remember { mutableStateOf(false) }
    var rulesGame by remember { mutableStateOf<GameCatalogItem?>(null) }
    var showRenameDialog by remember { mutableStateOf(false) }

    val filteredGames = remember(selectedCategory) {
        if (selectedCategory == "all") {
            GameCatalog.ALL_GAMES
        } else {
            GameCatalog.ALL_GAMES.filter { it.category == selectedCategory }
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 16.dp, vertical = 14.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        // Profile Header
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(16.dp))
                .background(YukColors.SurfaceCard)
                .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(16.dp))
                .padding(horizontal = 14.dp, vertical = 12.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            PlayerAvatarCircle(displayName = user.displayName, avatarHex = user.avatarColor, size = 40.dp)
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = user.displayName,
                    color = YukColors.TextPrimary,
                    fontSize = 15.sp,
                    fontWeight = FontWeight.Bold,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
                Text(
                    text = if (user.isAnonymous) "Tamu Lokal" else "@${user.username ?: "akun"} | ${user.wins} menang",
                    color = YukColors.TextMuted,
                    fontSize = 11.sp,
                )
            }
            IconButton(
                onClick = { showRenameDialog = true },
                modifier = Modifier
                    .size(40.dp)
                    .clip(RoundedCornerShape(10.dp))
                    .background(YukColors.BgDeep)
                    .border(1.dp, YukColors.BorderStrong, RoundedCornerShape(10.dp)),
            ) {
                Icon(Icons.Rounded.Edit, contentDescription = "Ubah Nama", tint = YukColors.TextSecondary, modifier = Modifier.size(18.dp))
            }
            IconButton(
                onClick = { controller.logout() },
                modifier = Modifier
                    .size(40.dp)
                    .clip(RoundedCornerShape(10.dp))
                    .background(YukColors.BgDeep)
                    .border(1.dp, YukColors.BorderStrong, RoundedCornerShape(10.dp)),
            ) {
                Icon(Icons.Rounded.ExitToApp, contentDescription = "Keluar Akun", tint = YukColors.Rose, modifier = Modifier.size(18.dp))
            }
        }

        uiState.bannerError?.let { StatusBanner(text = it, isError = true) }
        uiState.bannerInfo?.let { StatusBanner(text = it, isError = false) }

        // Join Room by Code Card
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
                text = "Gabung Ruang dengan Kode",
                color = YukColors.TextPrimary,
                fontSize = 15.sp,
                fontWeight = FontWeight.Bold,
            )
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                OutlinedTextField(
                    value = joinCode,
                    onValueChange = { raw ->
                        joinCode = raw.uppercase().filter { it.isLetterOrDigit() }.take(10)
                    },
                    placeholder = { Text("Kode 6 huruf (mis. ABC123)", fontSize = 13.sp) },
                    singleLine = true,
                    keyboardOptions = KeyboardOptions(
                        capitalization = KeyboardCapitalization.Characters,
                        imeAction = ImeAction.Done,
                    ),
                    colors = yukMainTextFieldColors(),
                    modifier = Modifier.weight(1f),
                )
                Button(
                    onClick = { controller.joinRoom(joinCode, joinAsStage) },
                    enabled = !uiState.actionPending && joinCode.length >= 4,
                    modifier = Modifier.height(52.dp),
                    shape = RoundedCornerShape(12.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = YukColors.Cyan,
                        contentColor = YukColors.BgDeep,
                    ),
                ) {
                    Icon(Icons.Rounded.ArrowForward, contentDescription = "Gabung", modifier = Modifier.size(18.dp))
                    Spacer(modifier = Modifier.size(4.dp))
                    Text("Masuk", fontWeight = FontWeight.Bold)
                }
            }
            Row(
                modifier = Modifier
                    .clip(RoundedCornerShape(10.dp))
                    .clickable { joinAsStage = !joinAsStage }
                    .padding(vertical = 4.dp, horizontal = 2.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Icon(
                    imageVector = Icons.Rounded.Tv,
                    contentDescription = null,
                    tint = if (joinAsStage) YukColors.Amber else YukColors.TextDim,
                    modifier = Modifier.size(17.dp),
                )
                Text(
                    text = if (joinAsStage) "Mode: Layar Panggung (TV / Tanpa Peran Rahasia)" else "Mode: Pemain Biasa (Ketuk untuk Layar Panggung)",
                    color = if (joinAsStage) YukColors.AmberSoft else YukColors.TextMuted,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Medium,
                )
            }
        }

        // Catalog Header & Filter Tabs
        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text(
                text = "Katalog Permainan Yuk Main",
                color = YukColors.TextPrimary,
                fontSize = 17.sp,
                fontWeight = FontWeight.ExtraBold,
            )
            Text(
                text = "Seluruh 10 permainan (#1 sampai #10) kini berjalan 100% native di Android LAN v1.3.2 tanpa WebView.",
                color = YukColors.TextMuted,
                fontSize = 12.sp,
                lineHeight = 17.sp,
            )
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                GameCatalog.CATEGORY_TABS.forEach { (id, label) ->
                    val selected = selectedCategory == id
                    Box(
                        modifier = Modifier
                            .clip(RoundedCornerShape(10.dp))
                            .background(if (selected) YukColors.Amber else YukColors.SurfaceCard)
                            .border(
                                1.dp,
                                if (selected) YukColors.Amber else YukColors.BorderSubtle,
                                RoundedCornerShape(10.dp),
                            )
                            .clickable { selectedCategory = id }
                            .padding(horizontal = 14.dp, vertical = 9.dp),
                    ) {
                        Text(
                            text = label,
                            color = if (selected) YukColors.BgDeep else YukColors.TextSecondary,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Bold,
                        )
                    }
                }
            }
        }

        // 2-Column Game Showcase Grid (rendered as paired rows inside verticalScroll)
        val rows = filteredGames.chunked(2)
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
            rows.forEach { pair ->
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    pair.forEach { game ->
                        GameCatalogCard(
                            game = game,
                            actionPending = uiState.actionPending,
                            onCreateRoom = { controller.createRoom(game.id) },
                            onShowRules = { rulesGame = game },
                            modifier = Modifier.weight(1f),
                        )
                    }
                    if (pair.size == 1) {
                        Spacer(modifier = Modifier.weight(1f))
                    }
                }
            }
        }

        Spacer(modifier = Modifier.height(12.dp))
    }

    rulesGame?.let { game ->
        GameRulesBottomSheet(
            game = game,
            actionPending = uiState.actionPending,
            onCreateRoom = {
                rulesGame = null
                controller.createRoom(game.id)
            },
            onDismiss = { rulesGame = null },
        )
    }

    if (showRenameDialog) {
        var nameDraft by remember(user.displayName) { mutableStateOf(user.displayName) }
        AlertDialog(
            onDismissRequest = { showRenameDialog = false },
            containerColor = YukColors.SurfaceCard,
            titleContentColor = YukColors.TextPrimary,
            title = { Text("Ubah Nama Tampilan", fontWeight = FontWeight.Bold) },
            text = {
                OutlinedTextField(
                    value = nameDraft,
                    onValueChange = { nameDraft = it.take(32) },
                    label = { Text("Nama Baru") },
                    singleLine = true,
                    colors = yukMainTextFieldColors(),
                    modifier = Modifier.fillMaxWidth(),
                )
            },
            confirmButton = {
                Button(
                    onClick = {
                        showRenameDialog = false
                        controller.updateDisplayName(nameDraft)
                    },
                    enabled = nameDraft.trim().length >= 2,
                    colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.BgDeep),
                ) {
                    Text("Simpan", fontWeight = FontWeight.Bold)
                }
            },
            dismissButton = {
                TextButton(onClick = { showRenameDialog = false }) {
                    Text("Batal", color = YukColors.TextMuted)
                }
            },
        )
    }
}

@Composable
private fun GameCatalogCard(
    game: GameCatalogItem,
    actionPending: Boolean,
    onCreateRoom: () -> Unit,
    onShowRules: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val coverBitmap = rememberAssetImage("art/${game.id}_cover.webp")
    val cardAlpha = if (game.isNativePlayable) 1f else 0.78f

    Column(
        modifier = modifier
            .alpha(cardAlpha)
            .clip(RoundedCornerShape(16.dp))
            .background(YukColors.SurfaceCard)
            .border(
                1.dp,
                if (game.isNativePlayable) YukColors.BorderStrong else YukColors.BorderSubtle,
                RoundedCornerShape(16.dp),
            ),
    ) {
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(104.dp)
                .background(YukColors.BgDeep),
        ) {
            if (coverBitmap != null) {
                Image(
                    bitmap = coverBitmap,
                    contentDescription = game.title,
                    contentScale = ContentScale.Crop,
                    modifier = Modifier.fillMaxSize(),
                )
            }
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(Color(0x333D2C2E)),
            )
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(8.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.Top,
            ) {
                YukPillTag(
                    text = "#${game.number}",
                    bgColor = Color(0xEE3D2C2E),
                    textColor = Color(0xFFF5EDF0),
                )
                if (!game.isNativePlayable) {
                    YukPillTag(
                        text = "Segera Hadir",
                        bgColor = Color(0xEE5B4670),
                        textColor = Color(0xFFF5EDF0),
                    )
                }
            }
        }

        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(12.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                Text(
                    text = game.title,
                    color = YukColors.TextPrimary,
                    fontSize = 14.sp,
                    fontWeight = FontWeight.ExtraBold,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                )
                Text(
                    text = game.subtitle,
                    color = YukColors.TextMuted,
                    fontSize = 11.sp,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                )
            }

            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Icon(Icons.Rounded.Group, contentDescription = null, tint = YukColors.TextDim, modifier = Modifier.size(13.dp))
                Text(
                    text = "${game.minPlayers}-${game.maxPlayers} pemain",
                    color = YukColors.TextDim,
                    fontSize = 11.sp,
                )
            }

            if (game.isNativePlayable) {
                Button(
                    onClick = onCreateRoom,
                    enabled = !actionPending,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(42.dp),
                    shape = RoundedCornerShape(10.dp),
                    contentPadding = PaddingValues(horizontal = 8.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = YukColors.Amber,
                        contentColor = YukColors.BgDeep,
                    ),
                ) {
                    Icon(Icons.Rounded.PlayArrow, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(modifier = Modifier.size(4.dp))
                    Text("Buat Ruang", fontSize = 12.sp, fontWeight = FontWeight.ExtraBold, maxLines = 1)
                }
            } else {
                OutlinedButton(
                    onClick = onShowRules,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(42.dp),
                    shape = RoundedCornerShape(10.dp),
                    contentPadding = PaddingValues(horizontal = 8.dp),
                    border = BorderStroke(1.dp, YukColors.BorderStrong),
                    colors = ButtonDefaults.outlinedButtonColors(
                        containerColor = YukColors.BgDeep,
                        contentColor = YukColors.Violet,
                    ),
                ) {
                    Icon(Icons.Rounded.Schedule, contentDescription = null, modifier = Modifier.size(15.dp))
                    Spacer(modifier = Modifier.size(4.dp))
                    Text("Segera Hadir", fontSize = 12.sp, fontWeight = FontWeight.Bold, maxLines = 1)
                }
            }

            TextButton(
                onClick = onShowRules,
                modifier = Modifier
                    .fillMaxWidth()
                    .height(34.dp),
                contentPadding = PaddingValues(0.dp),
            ) {
                Icon(Icons.Rounded.MenuBook, contentDescription = null, tint = YukColors.TextMuted, modifier = Modifier.size(14.dp))
                Spacer(modifier = Modifier.size(4.dp))
                Text("Aturan & Info", color = YukColors.TextMuted, fontSize = 11.sp, fontWeight = FontWeight.SemiBold)
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun GameRulesBottomSheet(
    game: GameCatalogItem,
    actionPending: Boolean,
    onCreateRoom: () -> Unit,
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
                .padding(horizontal = 20.dp)
                .padding(bottom = 28.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = "#${game.number} ${game.title}",
                        color = YukColors.TextPrimary,
                        fontSize = 18.sp,
                        fontWeight = FontWeight.ExtraBold,
                    )
                    Text(
                        text = "${game.categoryLabel} | ${game.minPlayers}-${game.maxPlayers} pemain | ${game.durationLabel}",
                        color = YukColors.TextMuted,
                        fontSize = 12.sp,
                    )
                }
                IconButton(onClick = onDismiss) {
                    Icon(Icons.Rounded.Close, contentDescription = "Tutup", tint = YukColors.TextMuted)
                }
            }

            Text(
                text = game.description,
                color = YukColors.TextSecondary,
                fontSize = 13.sp,
                lineHeight = 19.sp,
            )

            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(14.dp))
                    .background(YukColors.BgDeep)
                    .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(14.dp))
                    .padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Text(
                    text = if (game.isNativePlayable) "Aturan Main" else "Status Rilis Native v1.3.2",
                    color = YukColors.AmberSoft,
                    fontSize = 13.sp,
                    fontWeight = FontWeight.Bold,
                )
                game.rulesSummary.forEachIndexed { idx, rule ->
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text(
                            text = "${idx + 1}.",
                            color = YukColors.Amber,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Bold,
                        )
                        Text(
                            text = rule,
                            color = YukColors.TextSecondary,
                            fontSize = 12.sp,
                            lineHeight = 18.sp,
                        )
                    }
                }
            }

            if (game.isNativePlayable) {
                Button(
                    onClick = onCreateRoom,
                    enabled = !actionPending,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(48.dp),
                    shape = RoundedCornerShape(12.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.BgDeep),
                ) {
                    Text("Buat Ruang ${game.title}", fontWeight = FontWeight.Bold)
                }
            } else {
                StatusBanner(
                    text = "Game #${game.number} berstatus Segera Hadir untuk antarmuka native Android. Teman tetap bisa mengakses semua katalog lewat browser web HP jika Host memakai web.",
                    isError = false,
                )
            }
        }
    }
}
