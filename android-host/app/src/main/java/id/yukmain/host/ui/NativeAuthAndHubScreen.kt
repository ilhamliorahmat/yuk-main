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
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.ArrowBack
import androidx.compose.material.icons.rounded.ArrowForward
import androidx.compose.material.icons.rounded.Casino
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.ChevronRight
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.CloudDownload
import androidx.compose.material.icons.rounded.DarkMode
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.Edit
import androidx.compose.material.icons.rounded.ExitToApp
import androidx.compose.material.icons.rounded.Group
import androidx.compose.material.icons.rounded.Layers
import androidx.compose.material.icons.rounded.LightMode
import androidx.compose.material.icons.rounded.MenuBook
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.Schedule
import androidx.compose.material.icons.rounded.Smartphone
import androidx.compose.material.icons.rounded.Tv
import androidx.compose.material.icons.rounded.Wifi
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import id.yukmain.host.client.ClientAuthUser
import id.yukmain.host.client.GameCatalog
import id.yukmain.host.client.GameCatalogItem
import id.yukmain.host.client.NativeSessionController
import id.yukmain.host.client.NativeSessionUiState
import id.yukmain.host.data.GamePackInstallInfo
import id.yukmain.host.data.PackInstallStatus
import id.yukmain.host.data.PackManager
import kotlinx.coroutines.launch

private enum class AuthTab {
    GUEST,
    LOGIN,
    REGISTER,
}

private data class MejaDeckCardItem(
    val title: String,
    val subtitle: String,
    val assetPath: String,
)

private val MEJA_REAL_DECKS: List<Pair<String, List<MejaDeckCardItem>>> = listOf(
    "Kota" to listOf(
        MejaDeckCardItem("Kota Jakarta", "Metropolitan", "meja_cards/kota_jakarta.webp"),
        MejaDeckCardItem("Kota Bandung", "Paris van Java", "meja_cards/kota_bandung.webp"),
        MejaDeckCardItem("Kota Yogya", "Istimewa", "meja_cards/kota_yogya.webp"),
        MejaDeckCardItem("Kota Mudik", "Pulang Kampung", "meja_cards/kota_mudik.webp"),
    ),
    "Pasar" to listOf(
        MejaDeckCardItem("Pasar Klepon", "Gula Merah Lumer", "meja_cards/pasar_klepon.webp"),
        MejaDeckCardItem("Pasar Lemper", "Ketan Ayam", "meja_cards/pasar_lemper.webp"),
        MejaDeckCardItem("Pasar Risoles", "Mayones Hangat", "meja_cards/pasar_risoles.webp"),
        MejaDeckCardItem("Pasar Tampah", "Jajanan Tampah", "meja_cards/pasar_tampah.webp"),
    ),
    "Jajanan SD" to listOf(
        MejaDeckCardItem("SD Telur", "Telur Gulung", "meja_cards/sd_telur.webp"),
        MejaDeckCardItem("SD Cimol", "Bumbu Pedas Asin", "meja_cards/sd_cimol.webp"),
        MejaDeckCardItem("SD Es Mambo", "Segar Pulang Sekolah", "meja_cards/sd_esmambo.webp"),
        MejaDeckCardItem("SD Gerobak", "Abang Jajanan", "meja_cards/sd_gerobak.webp"),
    ),
    "Rumah" to listOf(
        MejaDeckCardItem("Rumah Piring", "Tumpukan Cucian", "meja_cards/rumah_piring.webp"),
        MejaDeckCardItem("Rumah Ngepel", "Lantai Kinclong", "meja_cards/rumah_ngepel.webp"),
        MejaDeckCardItem("Rumah Nyapu", "Sapu Lidi & Ijuk", "meja_cards/rumah_nyapu.webp"),
        MejaDeckCardItem("Rumah Libur", "Santai Akhir Pekan", "meja_cards/rumah_libur.webp"),
    ),
    "Remi" to listOf(
        MejaDeckCardItem("Remi Raja", "Sang Penguasa", "meja_cards/remi_raja.webp"),
        MejaDeckCardItem("Remi Ratu", "Strategi Elegan", "meja_cards/remi_ratu.webp"),
        MejaDeckCardItem("Remi As", "Kartu Tertinggi", "meja_cards/remi_as.webp"),
        MejaDeckCardItem("Remi Joker", "Pengubah Nasib", "meja_cards/remi_joker.webp"),
    ),
)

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
                .clip(RoundedCornerShape(14.dp))
                .background(YukColors.SurfaceCard)
                .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(14.dp))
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
                .clip(RoundedCornerShape(18.dp))
                .background(YukColors.SurfaceCard)
                .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(18.dp))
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
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier.fillMaxWidth(),
                    )
                    Button(
                        onClick = { controller.guestLogin(nickname) },
                        enabled = !uiState.authPending && nickname.trim().length >= 2,
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(48.dp),
                        shape = RoundedCornerShape(14.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = YukColors.Amber,
                            contentColor = YukColors.OnAmber,
                        ),
                    ) {
                        if (uiState.authPending) {
                            CircularProgressIndicator(modifier = Modifier.size(18.dp), color = YukColors.OnAmber)
                        } else {
                            Text("Lanjut sebagai Tamu", fontWeight = FontWeight.ExtraBold)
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
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier.fillMaxWidth(),
                    )
                    OutlinedTextField(
                        value = password,
                        onValueChange = { password = it.take(64) },
                        label = { Text("Kata Sandi") },
                        singleLine = true,
                        visualTransformation = PasswordVisualTransformation(),
                        colors = yukMainTextFieldColors(),
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier.fillMaxWidth(),
                    )
                    Button(
                        onClick = { controller.login(username, password) },
                        enabled = !uiState.authPending && username.length >= 3 && password.length >= 4,
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(48.dp),
                        shape = RoundedCornerShape(14.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = YukColors.Amber,
                            contentColor = YukColors.OnAmber,
                        ),
                    ) {
                        if (uiState.authPending) {
                            CircularProgressIndicator(modifier = Modifier.size(18.dp), color = YukColors.OnAmber)
                        } else {
                            Text("Masuk", fontWeight = FontWeight.ExtraBold)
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
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier.fillMaxWidth(),
                    )
                    OutlinedTextField(
                        value = username,
                        onValueChange = { username = it.trim().take(24) },
                        label = { Text("Username (huruf/angka)") },
                        singleLine = true,
                        colors = yukMainTextFieldColors(),
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier.fillMaxWidth(),
                    )
                    OutlinedTextField(
                        value = password,
                        onValueChange = { password = it.take(64) },
                        label = { Text("Kata Sandi (min. 6 karakter)") },
                        singleLine = true,
                        visualTransformation = PasswordVisualTransformation(),
                        colors = yukMainTextFieldColors(),
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier.fillMaxWidth(),
                    )
                    Button(
                        onClick = { controller.register(username, password, displayName) },
                        enabled = !uiState.authPending && username.length >= 3 && password.length >= 6 && displayName.trim().length >= 2,
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(48.dp),
                        shape = RoundedCornerShape(14.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = YukColors.Amber,
                            contentColor = YukColors.OnAmber,
                        ),
                    ) {
                        if (uiState.authPending) {
                            CircularProgressIndicator(modifier = Modifier.size(18.dp), color = YukColors.OnAmber)
                        } else {
                            Text("Daftar & Masuk", fontWeight = FontWeight.ExtraBold)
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
        shape = RoundedCornerShape(10.dp),
        contentPadding = PaddingValues(horizontal = 6.dp),
        colors = ButtonDefaults.buttonColors(
            containerColor = if (selected) YukColors.Amber else Color.Transparent,
            contentColor = if (selected) YukColors.OnAmber else YukColors.TextSecondary,
        ),
        elevation = null,
    ) {
        Text(text = label, fontSize = 12.sp, fontWeight = FontWeight.Bold, maxLines = 1)
    }
}

@Composable
fun NativeHubScreen(
    user: ClientAuthUser,
    uiState: NativeSessionUiState,
    controller: NativeSessionController,
    isHostMode: Boolean = false,
    isDarkMode: Boolean = YukColors.isDark,
    onToggleDarkMode: () -> Unit = {},
    onExitToMenu: () -> Unit = {},
) {
    val context = LocalContext.current
    val packManager = remember(context) { PackManager.getInstance(context) }
    val packState by packManager.state.collectAsState()
    val hubScope = rememberCoroutineScope()
    val triggerHaptic = rememberYukHapticTrigger()
    var selectedCategory by remember { mutableStateOf("all") }
    var joinCode by remember { mutableStateOf("") }
    var joinAsStage by remember { mutableStateOf(false) }
    var drawerGame by remember { mutableStateOf<GameCatalogItem?>(null) }
    var showDeckModal by remember { mutableStateOf(false) }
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
            .then(if (isHostMode) Modifier.statusBarsPadding() else Modifier),
    ) {
        // Prototype Top Bar when browsing in Host Catalog
        if (isHostMode) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 18.dp, vertical = 12.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Row(
                    modifier = Modifier
                        .height(44.dp)
                        .clip(RoundedCornerShape(14.dp))
                        .background(YukColors.SurfaceCard)
                        .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(14.dp))
                        .clickable {
                            triggerHaptic()
                            onExitToMenu()
                        }
                        .padding(horizontal = 14.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Icon(
                        imageVector = Icons.Rounded.ArrowBack,
                        contentDescription = null,
                        tint = YukColors.TextPrimary,
                        modifier = Modifier.size(16.dp),
                    )
                    Text(
                        text = "Menu Utama",
                        color = YukColors.TextPrimary,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold,
                    )
                }

                IconButton(
                    onClick = {
                        triggerHaptic()
                        onToggleDarkMode()
                    },
                    modifier = Modifier
                        .size(44.dp)
                        .clip(RoundedCornerShape(14.dp))
                        .background(YukColors.SurfaceCard)
                        .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(14.dp)),
                ) {
                    Icon(
                        imageVector = if (isDarkMode) Icons.Rounded.LightMode else Icons.Rounded.DarkMode,
                        contentDescription = if (isDarkMode) "Aktifkan Mode Terang" else "Aktifkan Mode Gelap",
                        tint = YukColors.AmberSoft,
                        modifier = Modifier.size(20.dp),
                    )
                }
            }
        }

        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 18.dp, vertical = if (isHostMode) 4.dp else 14.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            // View 2 Title Header
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                    Text(
                        text = if (isHostMode) "MODE HOST · LOKAL" else "TERHUBUNG KE HOST",
                        color = YukColors.AmberSoft,
                        fontSize = 10.sp,
                        fontWeight = FontWeight.ExtraBold,
                        letterSpacing = 0.8.sp,
                    )
                    Text(
                        text = "Pilih Permainan",
                        color = YukColors.TextPrimary,
                        fontSize = 22.sp,
                        fontWeight = FontWeight.ExtraBold,
                    )
                    Text(
                        text = "Pilih game untuk memulai room bersama teman",
                        color = YukColors.TextMuted,
                        fontSize = 12.sp,
                    )
                }

                // Compact Profile Chip (Edit Nickname / Switch Account for Clients)
                Row(
                    modifier = Modifier
                        .clip(RoundedCornerShape(14.dp))
                        .background(YukColors.SurfaceCard)
                        .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(14.dp))
                        .clickable {
                            triggerHaptic()
                            showRenameDialog = true
                        }
                        .padding(horizontal = 10.dp, vertical = 8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    PlayerAvatarCircle(displayName = user.displayName, avatarHex = user.avatarColor, size = 26.dp)
                    Text(
                        text = user.displayName,
                        color = YukColors.TextPrimary,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                        modifier = Modifier.widthIn(max = 88.dp),
                    )
                    Icon(
                        imageVector = Icons.Rounded.Edit,
                        contentDescription = "Ubah Nama",
                        tint = YukColors.TextMuted,
                        modifier = Modifier.size(14.dp),
                    )
                }
            }

            uiState.bannerError?.let { StatusBanner(text = it, isError = true) }
            uiState.bannerInfo?.let { StatusBanner(text = it, isError = false) }

            // Client-only Join by Room Code Card (Hosts browse catalog cleanly)
            if (!isHostMode) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(18.dp))
                        .background(YukColors.SurfaceCard)
                        .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(18.dp))
                        .padding(14.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text(
                            text = "Gabung Ruang dengan Kode",
                            color = YukColors.TextPrimary,
                            fontSize = 15.sp,
                            fontWeight = FontWeight.Bold,
                        )
                        IconButton(
                            onClick = { controller.logout() },
                            modifier = Modifier
                                .size(36.dp)
                                .clip(RoundedCornerShape(10.dp))
                                .background(YukColors.SurfaceElevated),
                        ) {
                            Icon(Icons.Rounded.ExitToApp, contentDescription = "Keluar Akun", tint = YukColors.Rose, modifier = Modifier.size(17.dp))
                        }
                    }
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
                            shape = RoundedCornerShape(14.dp),
                            modifier = Modifier.weight(1f),
                        )
                        Button(
                            onClick = { controller.joinRoom(joinCode, joinAsStage) },
                            enabled = !uiState.actionPending && joinCode.length >= 4,
                            modifier = Modifier.height(52.dp),
                            shape = RoundedCornerShape(14.dp),
                            colors = ButtonDefaults.buttonColors(
                                containerColor = YukColors.Cyan,
                                contentColor = YukColors.OnCyan,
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
                            tint = if (joinAsStage) YukColors.AmberSoft else YukColors.TextDim,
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
            }

            // Pack Manager Summary Bar ("Unduh Semua" / "Cek Pembaruan")
            val missingCount = packState.missingGameIds.size
            val missingBytes = packState.missingGameIds.sumOf { id ->
                packState.games[id]?.remoteSizeBytes ?: 0L
            }
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(16.dp))
                    .background(YukColors.SurfaceCard)
                    .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(16.dp))
                    .padding(horizontal = 14.dp, vertical = 10.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column(
                        modifier = Modifier.weight(1f),
                        verticalArrangement = Arrangement.spacedBy(2.dp),
                    ) {
                        Text(
                            text = "${packState.installedGameCount}/${GameCatalog.ALL_GAMES.size} Paket Game Terpasang",
                            color = YukColors.TextPrimary,
                            fontSize = 13.sp,
                            fontWeight = FontWeight.Bold,
                        )
                        Text(
                            text = when {
                                packState.isDownloadingAll -> "Sedang mengunduh paket yang belum lengkap..."
                                missingCount > 0 && missingBytes > 0L -> "Tersisa $missingCount paket (~${PackManager.formatBytes(missingBytes)})"
                                missingCount > 0 -> "Tersisa $missingCount paket game di server"
                                else -> "Semua paket siap dimainkan (${PackManager.formatBytes(packState.totalStorageBytes)})"
                            },
                            color = YukColors.TextMuted,
                            fontSize = 11.sp,
                        )
                    }
                    Spacer(modifier = Modifier.size(8.dp))
                    if (missingCount > 0) {
                        Button(
                            onClick = {
                                triggerHaptic()
                                hubScope.launch { packManager.downloadAllMissingGames() }
                            },
                            enabled = !packState.isDownloadingAll,
                            modifier = Modifier.height(44.dp),
                            shape = RoundedCornerShape(12.dp),
                            contentPadding = PaddingValues(horizontal = 12.dp),
                            colors = ButtonDefaults.buttonColors(
                                containerColor = YukColors.Amber,
                                contentColor = YukColors.OnAmber,
                            ),
                        ) {
                            if (packState.isDownloadingAll) {
                                CircularProgressIndicator(
                                    modifier = Modifier.size(16.dp),
                                    color = YukColors.OnAmber,
                                    strokeWidth = 2.dp,
                                )
                            } else {
                                Icon(
                                    imageVector = Icons.Rounded.CloudDownload,
                                    contentDescription = null,
                                    modifier = Modifier.size(16.dp),
                                )
                            }
                            Spacer(modifier = Modifier.size(6.dp))
                            Text(
                                text = if (packState.isDownloadingAll) "Mengunduh..." else "Unduh Semua",
                                fontSize = 12.sp,
                                fontWeight = FontWeight.ExtraBold,
                            )
                        }
                    } else {
                        OutlinedButton(
                            onClick = {
                                triggerHaptic()
                                hubScope.launch { packManager.refreshManifest(force = true) }
                            },
                            enabled = !packState.isRefreshingManifest,
                            modifier = Modifier.height(44.dp),
                            shape = RoundedCornerShape(12.dp),
                            contentPadding = PaddingValues(horizontal = 12.dp),
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.Refresh,
                                contentDescription = null,
                                tint = YukColors.EmeraldLight,
                                modifier = Modifier.size(15.dp),
                            )
                            Spacer(modifier = Modifier.size(5.dp))
                            Text(
                                text = if (packState.isRefreshingManifest) "Memeriksa..." else "Cek Pembaruan",
                                color = YukColors.TextPrimary,
                                fontSize = 11.sp,
                                fontWeight = FontWeight.Bold,
                            )
                        }
                    }
                }
                packState.manifestError?.takeIf { missingCount > 0 }?.let { err ->
                    Text(
                        text = err,
                        color = YukColors.Rose,
                        fontSize = 11.sp,
                    )
                }
            }

            // Category Filter Chips
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                GameCatalog.CATEGORY_TABS.forEach { (id, label) ->
                    val selected = selectedCategory == id
                    val chipText = if (id == "all") "Semua (${GameCatalog.ALL_GAMES.size})" else label
                    Box(
                        modifier = Modifier
                            .clip(RoundedCornerShape(12.dp))
                            .background(if (selected) YukColors.Amber else YukColors.SurfaceCard)
                            .border(
                                1.dp,
                                if (selected) YukColors.Amber else YukColors.BorderSubtle,
                                RoundedCornerShape(12.dp),
                            )
                            .clickable {
                                triggerHaptic()
                                selectedCategory = id
                            }
                            .padding(horizontal = 14.dp, vertical = 9.dp),
                    ) {
                        Text(
                            text = chipText,
                            color = if (selected) YukColors.OnAmber else YukColors.TextSecondary,
                            fontSize = 12.sp,
                            fontWeight = if (selected) FontWeight.ExtraBold else FontWeight.SemiBold,
                        )
                    }
                }
            }

            Text(
                text = "Menampilkan ${filteredGames.size} game",
                color = YukColors.TextMuted,
                fontSize = 11.sp,
                fontWeight = FontWeight.Medium,
            )

            // 2-Column Game Catalog Grid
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
                                packInfo = packState.games[game.id],
                                onOpenDrawer = {
                                    triggerHaptic()
                                    drawerGame = game
                                },
                                modifier = Modifier.weight(1f),
                            )
                        }
                        if (pair.size == 1) {
                            Spacer(modifier = Modifier.weight(1f))
                        }
                    }
                }
            }

            Spacer(modifier = Modifier.height(14.dp))
        }
    }

    drawerGame?.let { game ->
        val activePackInfo = packState.games[game.id]
        GameRulesBottomSheet(
            game = game,
            packInfo = activePackInfo,
            actionPending = uiState.actionPending,
            onDownloadPack = {
                triggerHaptic()
                hubScope.launch { packManager.downloadGamePack(game.id) }
            },
            onDeletePack = {
                triggerHaptic()
                hubScope.launch { packManager.deleteGamePack(game.id) }
            },
            onOpenDeckModal = {
                drawerGame = null
                showDeckModal = true
            },
            onCreateRoom = {
                drawerGame = null
                controller.createRoom(game.id)
            },
            onDismiss = { drawerGame = null },
        )
    }

    if (showDeckModal) {
        MejaDeckExplorerDialog(
            onDismiss = { showDeckModal = false },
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
                    shape = RoundedCornerShape(12.dp),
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
                    colors = ButtonDefaults.buttonColors(containerColor = YukColors.Amber, contentColor = YukColors.OnAmber),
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
    packInfo: GamePackInstallInfo?,
    onOpenDrawer: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val coverBitmap = rememberAssetImage("art/${game.id}_cover.webp")
    val cardAlpha = if (game.isNativePlayable) 1f else 0.75f
    val status = packInfo?.status ?: PackInstallStatus.NOT_INSTALLED

    Column(
        modifier = modifier
            .alpha(cardAlpha)
            .clip(RoundedCornerShape(22.dp))
            .background(YukColors.SurfaceCard)
            .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(22.dp))
            .clickable(role = Role.Button, onClick = onOpenDrawer)
            .padding(10.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        // Real Artwork Container + Pack Badge & Player Count Overlay
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(98.dp)
                .clip(RoundedCornerShape(16.dp))
                .background(YukColors.SurfaceElevated)
                .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(16.dp)),
        ) {
            if (coverBitmap != null) {
                Image(
                    bitmap = coverBitmap,
                    contentDescription = game.title,
                    contentScale = ContentScale.Crop,
                    modifier = Modifier.fillMaxSize(),
                )
            } else {
                Column(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(8.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.Center,
                ) {
                    Icon(
                        imageVector = Icons.Rounded.Casino,
                        contentDescription = null,
                        tint = YukColors.AmberSoft.copy(alpha = 0.6f),
                        modifier = Modifier.size(28.dp),
                    )
                }
            }
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(
                        Brush.verticalGradient(
                            colors = listOf(Color.Transparent, Color(0x880F1322)),
                        ),
                    ),
            )
            // Top-left Pack Install Status Pill
            val (badgeLabel, badgeBg, badgeFg) = when (status) {
                PackInstallStatus.INSTALLED -> Triple("Siap", Color(0xDD047857), Color(0xFFFFFFFF))
                PackInstallStatus.UPDATE_AVAILABLE -> Triple("Perbarui", Color(0xEEF59E0B), Color(0xFF0F172A))
                PackInstallStatus.DOWNLOADING -> {
                    val pct = ((packInfo?.progress ?: 0f) * 100).toInt()
                    Triple("$pct%", Color(0xEEF59E0B), Color(0xFF0F172A))
                }
                PackInstallStatus.ERROR -> Triple("Gagal", Color(0xDDBE123C), Color(0xFFFFFFFF))
                PackInstallStatus.NOT_INSTALLED -> {
                    val sz = packInfo?.remoteSizeBytes ?: 0L
                    val lbl = if (sz > 0L) "Unduh · ${PackManager.formatBytes(sz)}" else "Belum Unduh"
                    Triple(lbl, Color(0xCC0F1322), Color(0xFFF1F5F9))
                }
            }
            Text(
                text = badgeLabel,
                color = badgeFg,
                fontSize = 9.sp,
                fontWeight = FontWeight.ExtraBold,
                modifier = Modifier
                    .align(Alignment.TopStart)
                    .padding(6.dp)
                    .clip(RoundedCornerShape(7.dp))
                    .background(badgeBg)
                    .padding(horizontal = 6.dp, vertical = 3.dp),
            )

            Row(
                modifier = Modifier
                    .align(Alignment.BottomEnd)
                    .padding(6.dp)
                    .clip(RoundedCornerShape(8.dp))
                    .background(Color(0xCC0F1322))
                    .padding(horizontal = 7.dp, vertical = 3.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(4.dp),
            ) {
                Icon(
                    imageVector = Icons.Rounded.Group,
                    contentDescription = null,
                    tint = Color(0xFFFBBF24),
                    modifier = Modifier.size(11.dp),
                )
                Text(
                    text = "${game.minPlayers}-${game.maxPlayers}",
                    color = Color(0xFFF1F5F9),
                    fontSize = 10.sp,
                    fontWeight = FontWeight.Bold,
                )
            }
        }

        Column(
            modifier = Modifier.fillMaxWidth().padding(horizontal = 2.dp),
            verticalArrangement = Arrangement.spacedBy(4.dp),
        ) {
            Text(
                text = game.categoryLabel.uppercase(),
                color = YukColors.AmberSoft,
                fontSize = 9.sp,
                fontWeight = FontWeight.ExtraBold,
                letterSpacing = 0.5.sp,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
            Text(
                text = game.title,
                color = YukColors.TextPrimary,
                fontSize = 14.sp,
                fontWeight = FontWeight.ExtraBold,
                maxLines = 2,
                lineHeight = 18.sp,
                overflow = TextOverflow.Ellipsis,
            )
            Row(
                modifier = Modifier.fillMaxWidth().padding(top = 2.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(4.dp),
                    modifier = Modifier.weight(1f),
                ) {
                    Icon(
                        imageVector = Icons.Rounded.Schedule,
                        contentDescription = null,
                        tint = YukColors.TextMuted,
                        modifier = Modifier.size(12.dp),
                    )
                    Text(
                        text = game.durationLabel,
                        color = YukColors.TextMuted,
                        fontSize = 10.sp,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(1.dp),
                ) {
                    Text(
                        text = "Pilih",
                        color = YukColors.AmberSoft,
                        fontSize = 11.sp,
                        fontWeight = FontWeight.ExtraBold,
                    )
                    Icon(
                        imageVector = Icons.Rounded.ChevronRight,
                        contentDescription = null,
                        tint = YukColors.AmberSoft,
                        modifier = Modifier.size(14.dp),
                    )
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun GameRulesBottomSheet(
    game: GameCatalogItem,
    packInfo: GamePackInstallInfo?,
    actionPending: Boolean,
    onDownloadPack: () -> Unit,
    onDeletePack: () -> Unit,
    onOpenDeckModal: () -> Unit,
    onCreateRoom: () -> Unit,
    onDismiss: () -> Unit,
) {
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    val coverBitmap = rememberAssetImage("art/${game.id}_cover.webp")
    var preferredPlayStyle by remember(game.id) { mutableStateOf("lan") }
    val packStatus = packInfo?.status ?: PackInstallStatus.NOT_INSTALLED
    val isPackReady = packStatus == PackInstallStatus.INSTALLED || packStatus == PackInstallStatus.UPDATE_AVAILABLE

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
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            // Game Header with Thumbnail
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.Top,
            ) {
                Row(
                    modifier = Modifier.weight(1f),
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Box(
                        modifier = Modifier
                            .size(64.dp)
                            .clip(RoundedCornerShape(16.dp))
                            .background(YukColors.SurfaceElevated)
                            .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(16.dp)),
                        contentAlignment = Alignment.Center,
                    ) {
                        if (coverBitmap != null) {
                            Image(
                                bitmap = coverBitmap,
                                contentDescription = game.title,
                                contentScale = ContentScale.Crop,
                                modifier = Modifier.fillMaxSize(),
                            )
                        } else {
                            Icon(
                                imageVector = Icons.Rounded.Casino,
                                contentDescription = null,
                                tint = YukColors.AmberSoft,
                                modifier = Modifier.size(28.dp),
                            )
                        }
                    }
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = game.categoryLabel.uppercase(),
                            color = YukColors.AmberSoft,
                            fontSize = 10.sp,
                            fontWeight = FontWeight.ExtraBold,
                            letterSpacing = 0.6.sp,
                        )
                        Text(
                            text = game.title,
                            color = YukColors.TextPrimary,
                            fontSize = 19.sp,
                            fontWeight = FontWeight.ExtraBold,
                            lineHeight = 23.sp,
                        )
                        Text(
                            text = "${game.minPlayers}-${game.maxPlayers} Pemain · ${game.durationLabel}",
                            color = YukColors.TextMuted,
                            fontSize = 12.sp,
                        )
                    }
                }
                IconButton(
                    onClick = onDismiss,
                    modifier = Modifier
                        .size(44.dp)
                        .clip(RoundedCornerShape(12.dp))
                        .background(YukColors.SurfaceElevated),
                ) {
                    Icon(Icons.Rounded.Close, contentDescription = "Tutup", tint = YukColors.TextMuted)
                }
            }

            // Aturan Singkat Card + Real Meja Deck Preview Trigger
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(16.dp))
                    .background(YukColors.SurfaceElevated)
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
                        Icon(
                            imageVector = Icons.Rounded.MenuBook,
                            contentDescription = null,
                            tint = YukColors.AmberSoft,
                            modifier = Modifier.size(15.dp),
                        )
                        Text(
                            text = "ATURAN SINGKAT",
                            color = YukColors.AmberSoft,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.ExtraBold,
                            letterSpacing = 0.5.sp,
                        )
                    }
                    if (game.id == "meja_pembohong") {
                        Row(
                            modifier = Modifier
                                .clip(RoundedCornerShape(10.dp))
                                .background(YukColors.Emerald.copy(alpha = 0.16f))
                                .border(1.dp, YukColors.Emerald.copy(alpha = 0.35f), RoundedCornerShape(10.dp))
                                .clickable { onOpenDeckModal() }
                                .padding(horizontal = 10.dp, vertical = 6.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(5.dp),
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.Layers,
                                contentDescription = null,
                                tint = YukColors.EmeraldLight,
                                modifier = Modifier.size(13.dp),
                            )
                            Text(
                                text = "Lihat Kartu Dek (20)",
                                color = YukColors.EmeraldLight,
                                fontSize = 11.sp,
                                fontWeight = FontWeight.Bold,
                            )
                        }
                    }
                }

                Text(
                    text = game.description,
                    color = YukColors.TextPrimary,
                    fontSize = 13.sp,
                    lineHeight = 19.sp,
                )

                game.rulesSummary.forEachIndexed { idx, rule ->
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text(
                            text = "${idx + 1}.",
                            color = YukColors.AmberSoft,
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

            // Mode Selection Note: Oper HP vs Hotspot LAN (both work natively inside room)
            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(16.dp))
                        .background(YukColors.SurfaceElevated)
                        .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(16.dp))
                        .padding(5.dp),
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    Row(
                        modifier = Modifier
                            .weight(1f)
                            .height(44.dp)
                            .clip(RoundedCornerShape(12.dp))
                            .background(if (preferredPlayStyle == "oper_hp") YukColors.Amber else Color.Transparent)
                            .clickable(role = Role.RadioButton) { preferredPlayStyle = "oper_hp" }
                            .padding(horizontal = 8.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.Center,
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.Smartphone,
                            contentDescription = null,
                            tint = if (preferredPlayStyle == "oper_hp") YukColors.OnAmber else YukColors.TextMuted,
                            modifier = Modifier.size(15.dp),
                        )
                        Spacer(modifier = Modifier.size(5.dp))
                        Text(
                            text = "Oper HP",
                            color = if (preferredPlayStyle == "oper_hp") YukColors.OnAmber else YukColors.TextMuted,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Bold,
                        )
                    }

                    Row(
                        modifier = Modifier
                            .weight(1f)
                            .height(44.dp)
                            .clip(RoundedCornerShape(12.dp))
                            .background(if (preferredPlayStyle == "lan") YukColors.Emerald else Color.Transparent)
                            .clickable(role = Role.RadioButton) { preferredPlayStyle = "lan" }
                            .padding(horizontal = 8.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.Center,
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.Wifi,
                            contentDescription = null,
                            tint = if (preferredPlayStyle == "lan") YukColors.OnEmerald else YukColors.TextMuted,
                            modifier = Modifier.size(15.dp),
                        )
                        Spacer(modifier = Modifier.size(5.dp))
                        Text(
                            text = "Hotspot LAN",
                            color = if (preferredPlayStyle == "lan") YukColors.OnEmerald else YukColors.TextMuted,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Bold,
                        )
                    }
                }

                Text(
                    text = if (preferredPlayStyle == "oper_hp") {
                        "Ketuk tombol Oper HP di lobi ruang untuk menambah kursi teman pada 1 HP ini."
                    } else {
                        "Bagikan QR atau alamat LAN agar teman ikut dari HP masing-masing. Pengaturan game & timer diatur di lobi."
                    },
                    color = YukColors.TextMuted,
                    fontSize = 11.sp,
                    lineHeight = 16.sp,
                )
            }

            // Per-Game Pack Status & Download Controls
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(16.dp))
                    .background(YukColors.SurfaceElevated)
                    .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(16.dp))
                    .padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = "DATA PAKET GAME",
                            color = YukColors.AmberSoft,
                            fontSize = 10.sp,
                            fontWeight = FontWeight.ExtraBold,
                            letterSpacing = 0.6.sp,
                        )
                        val statusText = when (packStatus) {
                            PackInstallStatus.INSTALLED -> "Terpasang (${PackManager.formatBytes(packInfo?.installedSizeBytes ?: 0L)})"
                            PackInstallStatus.UPDATE_AVAILABLE -> "Pembaruan paket tersedia (${PackManager.formatBytes(packInfo?.remoteSizeBytes ?: 0L)})"
                            PackInstallStatus.DOWNLOADING -> "Mengunduh paket (${((packInfo?.progress ?: 0f) * 100).toInt()}%)..."
                            PackInstallStatus.ERROR -> "Gagal mengunduh paket"
                            PackInstallStatus.NOT_INSTALLED -> {
                                val remoteSz = packInfo?.remoteSizeBytes ?: 0L
                                if (remoteSz > 0L) "Belum diunduh (${PackManager.formatBytes(remoteSz)})" else "Belum diunduh"
                            }
                        }
                        Text(
                            text = statusText,
                            color = YukColors.TextPrimary,
                            fontSize = 13.sp,
                            fontWeight = FontWeight.Bold,
                        )
                    }
                    if (packStatus == PackInstallStatus.INSTALLED) {
                        Icon(
                            imageVector = Icons.Rounded.CheckCircle,
                            contentDescription = "Terpasang",
                            tint = YukColors.EmeraldLight,
                            modifier = Modifier.size(20.dp),
                        )
                    }
                }

                if (packStatus == PackInstallStatus.DOWNLOADING) {
                    LinearProgressIndicator(
                        progress = { packInfo?.progress ?: 0f },
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(6.dp)
                            .clip(RoundedCornerShape(4.dp)),
                        color = YukColors.Amber,
                        trackColor = YukColors.BgDeep,
                    )
                }

                packInfo?.error?.let { err ->
                    Text(
                        text = err,
                        color = YukColors.Rose,
                        fontSize = 11.sp,
                        lineHeight = 16.sp,
                    )
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    if (packStatus != PackInstallStatus.INSTALLED) {
                        Button(
                            onClick = onDownloadPack,
                            enabled = packStatus != PackInstallStatus.DOWNLOADING,
                            modifier = Modifier
                                .weight(1f)
                                .height(44.dp),
                            shape = RoundedCornerShape(12.dp),
                            colors = ButtonDefaults.buttonColors(
                                containerColor = if (packStatus == PackInstallStatus.UPDATE_AVAILABLE) YukColors.Emerald else YukColors.Amber,
                                contentColor = if (packStatus == PackInstallStatus.UPDATE_AVAILABLE) YukColors.OnEmerald else YukColors.OnAmber,
                            ),
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.CloudDownload,
                                contentDescription = null,
                                modifier = Modifier.size(16.dp),
                            )
                            Spacer(modifier = Modifier.size(6.dp))
                            Text(
                                text = when (packStatus) {
                                    PackInstallStatus.UPDATE_AVAILABLE -> "Perbarui Paket"
                                    PackInstallStatus.DOWNLOADING -> "Mengunduh..."
                                    else -> "Unduh Paket"
                                },
                                fontSize = 12.sp,
                                fontWeight = FontWeight.ExtraBold,
                            )
                        }
                    }

                    if (isPackReady && packStatus != PackInstallStatus.DOWNLOADING) {
                        OutlinedButton(
                            onClick = onDeletePack,
                            modifier = Modifier.height(44.dp),
                            shape = RoundedCornerShape(12.dp),
                            border = BorderStroke(1.dp, YukColors.BorderStrong),
                            colors = ButtonDefaults.outlinedButtonColors(
                                containerColor = YukColors.SurfaceCard,
                                contentColor = YukColors.Rose,
                            ),
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.DeleteOutline,
                                contentDescription = null,
                                modifier = Modifier.size(16.dp),
                            )
                            Spacer(modifier = Modifier.size(4.dp))
                            Text("Hapus Paket", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }

            if (game.isNativePlayable) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(52.dp)
                        .clip(RoundedCornerShape(16.dp))
                        .background(YukPrimaryGradientBrush)
                        .clickable(
                            enabled = !actionPending && packStatus != PackInstallStatus.DOWNLOADING,
                            role = Role.Button,
                            onClick = onCreateRoom,
                        ),
                    contentAlignment = Alignment.Center,
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.PlayArrow,
                            contentDescription = null,
                            tint = Color(0xFF0F172A),
                            modifier = Modifier.size(20.dp),
                        )
                        Text(
                            text = when {
                                actionPending -> "Menyiapkan Ruang..."
                                !isPackReady -> "Unduh & Buat Room ${game.title}"
                                else -> "Buat Room ${game.title}"
                            },
                            color = Color(0xFF0F172A),
                            fontSize = 14.sp,
                            fontWeight = FontWeight.ExtraBold,
                        )
                    }
                }
            } else {
                StatusBanner(
                    text = "Game #${game.number} berstatus Segera Hadir untuk antarmuka native Android.",
                    isError = false,
                )
            }
        }
    }
}

@Composable
private fun MejaDeckExplorerDialog(
    onDismiss: () -> Unit,
) {
    var activeDeckIdx by remember { mutableStateOf(0) }
    val activeDeck = MEJA_REAL_DECKS[activeDeckIdx]

    Dialog(
        onDismissRequest = onDismiss,
        properties = DialogProperties(usePlatformDefaultWidth = false),
    ) {
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 18.dp, vertical = 20.dp)
                .widthIn(max = 400.dp),
            contentAlignment = Alignment.Center,
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .heightIn(max = 580.dp)
                    .clip(RoundedCornerShape(24.dp))
                    .background(YukColors.SurfaceCard)
                    .border(1.dp, YukColors.BorderStrong, RoundedCornerShape(24.dp))
                    .padding(18.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column {
                        Text(
                            text = "ASET KARTU MEJA",
                            color = YukColors.Emerald,
                            fontSize = 10.sp,
                            fontWeight = FontWeight.ExtraBold,
                            letterSpacing = 0.8.sp,
                        )
                        Text(
                            text = "Koleksi Dek Meja (20)",
                            color = YukColors.TextPrimary,
                            fontSize = 18.sp,
                            fontWeight = FontWeight.ExtraBold,
                        )
                    }
                    IconButton(
                        onClick = onDismiss,
                        modifier = Modifier
                            .size(44.dp)
                            .clip(RoundedCornerShape(12.dp))
                            .background(YukColors.SurfaceElevated),
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.Close,
                            contentDescription = "Tutup",
                            tint = YukColors.TextPrimary,
                            modifier = Modifier.size(18.dp),
                        )
                    }
                }

                // Deck Tabs
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    MEJA_REAL_DECKS.forEachIndexed { idx, (deckName, _) ->
                        val selected = idx == activeDeckIdx
                        Box(
                            modifier = Modifier
                                .clip(RoundedCornerShape(10.dp))
                                .background(if (selected) YukColors.Emerald else YukColors.SurfaceElevated)
                                .border(
                                    1.dp,
                                    if (selected) YukColors.Emerald else YukColors.BorderSubtle,
                                    RoundedCornerShape(10.dp),
                                )
                                .clickable { activeDeckIdx = idx }
                                .padding(horizontal = 12.dp, vertical = 8.dp),
                        ) {
                            Text(
                                text = deckName,
                                color = if (selected) YukColors.OnEmerald else YukColors.TextSecondary,
                                fontSize = 12.sp,
                                fontWeight = FontWeight.Bold,
                            )
                        }
                    }
                }

                // 2x2 Real Illustrated Card Grid
                Column(
                    modifier = Modifier
                        .weight(1f, fill = false)
                        .verticalScroll(rememberScrollState()),
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    activeDeck.second.chunked(2).forEach { pair ->
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(10.dp),
                        ) {
                            pair.forEach { card ->
                                val bmp = rememberAssetImage(card.assetPath)
                                Column(
                                    modifier = Modifier
                                        .weight(1f)
                                        .clip(RoundedCornerShape(16.dp))
                                        .background(YukColors.SurfaceElevated)
                                        .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(16.dp))
                                        .padding(10.dp),
                                    verticalArrangement = Arrangement.spacedBy(6.dp),
                                ) {
                                    Box(
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .aspectRatio(3f / 4f)
                                            .clip(RoundedCornerShape(12.dp))
                                            .background(YukColors.BgDeep),
                                        contentAlignment = Alignment.Center,
                                    ) {
                                        if (bmp != null) {
                                            Image(
                                                bitmap = bmp,
                                                contentDescription = card.title,
                                                contentScale = ContentScale.Crop,
                                                modifier = Modifier.fillMaxSize(),
                                            )
                                        } else {
                                            Icon(
                                                imageVector = Icons.Rounded.Layers,
                                                contentDescription = null,
                                                tint = YukColors.TextMuted.copy(alpha = 0.5f),
                                                modifier = Modifier.size(28.dp),
                                            )
                                        }
                                    }
                                    Text(
                                        text = card.title,
                                        color = YukColors.TextPrimary,
                                        fontSize = 12.sp,
                                        fontWeight = FontWeight.ExtraBold,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis,
                                    )
                                    Text(
                                        text = card.subtitle,
                                        color = YukColors.TextMuted,
                                        fontSize = 10.sp,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis,
                                    )
                                }
                            }
                        }
                    }
                }

                Button(
                    onClick = onDismiss,
                    modifier = Modifier.fillMaxWidth().height(46.dp),
                    shape = RoundedCornerShape(14.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = YukColors.Amber,
                        contentColor = YukColors.OnAmber,
                    ),
                ) {
                    Text("Tutup Koleksi Dek", fontSize = 13.sp, fontWeight = FontWeight.ExtraBold)
                }
            }
        }
    }
}
