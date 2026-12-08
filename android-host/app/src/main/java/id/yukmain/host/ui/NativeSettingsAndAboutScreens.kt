package id.yukmain.host.ui

import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.activity.compose.BackHandler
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
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.ArrowBack
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.CloudDownload
import androidx.compose.material.icons.rounded.Code
import androidx.compose.material.icons.rounded.DarkMode
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.LightMode
import androidx.compose.material.icons.rounded.OpenInNew
import androidx.compose.material.icons.rounded.Palette
import androidx.compose.material.icons.rounded.Person
import androidx.compose.material.icons.rounded.Public
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.Storage
import androidx.compose.material.icons.rounded.Translate
import androidx.compose.material.icons.rounded.Vibration
import androidx.compose.material.icons.rounded.VolumeUp
import androidx.compose.material.icons.rounded.WbSunny
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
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
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import id.yukmain.host.BuildConfig
import id.yukmain.host.client.GameCatalog
import id.yukmain.host.data.AppSettingsState
import id.yukmain.host.data.PackInstallStatus
import id.yukmain.host.data.PackManager
import id.yukmain.host.data.PackManagerState

private const val CREATOR_GITHUB_URL = "https://github.com/ilhamliorahmat/"
private const val CREATOR_WEBSITE_URL = "https://liorahmat.xo.je"
private const val LICENSE_URL = "https://polyformproject.org/licenses/noncommercial/1.0.0"

private data class AboutArchitectureItem(
    val title: String,
    val description: String,
)

private val ABOUT_ARCHITECTURE_LAYERS = listOf(
    AboutArchitectureItem(
        title = "Tampilan Native (Kotlin & Jetpack Compose)",
        description = "Seluruh halaman, papan permainan, dan animasi di aplikasi Android ini kami bangun langsung secara native tanpa browser tersembunyi (WebView), supaya ringan dan nyaman di Mode Gelap maupun Mode Terang.",
    ),
    AboutArchitectureItem(
        title = "Server Mini Lokal (Ktor CIO & SQLite WAL)",
        description = "Saat mode Hotspot LAN aktif, satu ponsel Host langsung menjalankan server HTTP dan WebSocket lokal sendiri. Teman yang belum memasang APK tetap bisa ikut bergabung lewat browser di HP mereka.",
    ),
    AboutArchitectureItem(
        title = "Mesin 10 Permainan Bersama (QuickJS)",
        description = "Aturan ronde, pembagian kartu rahasia, dan skor untuk kesepuluh game kami satukan lewat mesin QuickJS agar jalannya permainan tetap sinkron dan adil di semua layar.",
    ),
)

@Composable
fun FirstLaunchDefaultsScreen(
    settings: AppSettingsState,
    onPreviewDarkMode: (Boolean) -> Unit,
    onCompleteOnboarding: (
        isDarkMode: Boolean,
        defaultNickname: String,
        keepScreenOn: Boolean,
        hapticEnabled: Boolean,
    ) -> Unit,
) {
    var selectedDark by remember(settings.isDarkMode) { mutableStateOf(settings.isDarkMode) }
    var nicknameDraft by remember { mutableStateOf(settings.defaultNickname) }
    var keepScreenOnDraft by remember { mutableStateOf(settings.keepScreenOn) }
    var hapticDraft by remember { mutableStateOf(settings.hapticEnabled) }
    val triggerHaptic = rememberYukHapticTrigger()

    Column(
        modifier = Modifier
            .fillMaxSize()
            .yukKawungBackground()
            .statusBarsPadding()
            .navigationBarsPadding()
            .imePadding()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 24.dp, vertical = 28.dp),
        verticalArrangement = Arrangement.spacedBy(20.dp),
    ) {
        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text(
                text = "Selamat Datang di Yuk Main",
                color = YukColors.TextPrimary,
                fontSize = 28.sp,
                lineHeight = 34.sp,
                fontWeight = FontWeight.ExtraBold,
            )
            Text(
                text = "Atur preferensi awal sebelum mulai bermain. Semua pilihan ini dapat diubah kapan saja di Pengaturan.",
                color = YukColors.TextSecondary,
                fontSize = 14.sp,
                lineHeight = 20.sp,
            )
        }

        // Theme Choice (No custom theme names)
        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Text(
                text = "Pilih Tampilan",
                color = YukColors.TextPrimary,
                fontSize = 15.sp,
                fontWeight = FontWeight.Bold,
            )
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                ThemePreviewChoiceCard(
                    label = "Mode Terang",
                    subtitle = "Latar cerah & bersih",
                    icon = Icons.Rounded.LightMode,
                    bgSwatch = LightYukColors.BgDeep,
                    cardSwatch = LightYukColors.SurfaceCard,
                    inkSwatch = LightYukColors.Amber,
                    selected = !selectedDark,
                    onClick = {
                        triggerHaptic()
                        selectedDark = false
                        onPreviewDarkMode(false)
                    },
                    modifier = Modifier.weight(1f),
                )
                ThemePreviewChoiceCard(
                    label = "Mode Gelap",
                    subtitle = "Nyaman di ruangan redup",
                    icon = Icons.Rounded.DarkMode,
                    bgSwatch = DarkYukColors.BgDeep,
                    cardSwatch = DarkYukColors.SurfaceCard,
                    inkSwatch = DarkYukColors.Amber,
                    selected = selectedDark,
                    onClick = {
                        triggerHaptic()
                        selectedDark = true
                        onPreviewDarkMode(true)
                    },
                    modifier = Modifier.weight(1f),
                )
            }
        }

        // Optional Default Nickname
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(18.dp))
                .background(YukColors.SurfaceCard)
                .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(18.dp))
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Text(
                text = "Nama Panggilan Default (Opsional)",
                color = YukColors.TextPrimary,
                fontSize = 15.sp,
                fontWeight = FontWeight.Bold,
            )
            Text(
                text = "Otomatis mengisi nama pemain saat membuka Host atau bergabung ke ruang.",
                color = YukColors.TextSecondary,
                fontSize = 12.sp,
                lineHeight = 17.sp,
            )
            OutlinedTextField(
                value = nicknameDraft,
                onValueChange = { nicknameDraft = it.take(32) },
                label = { Text("Nama Panggilan") },
                placeholder = { Text("Mis. Andi, Raka, Sinta") },
                singleLine = true,
                keyboardOptions = KeyboardOptions(
                    capitalization = KeyboardCapitalization.Words,
                    imeAction = ImeAction.Done,
                ),
                colors = yukMainTextFieldColors(),
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier.fillMaxWidth(),
            )
        }

        // Comfort Toggles
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(18.dp))
                .background(YukColors.SurfaceCard)
                .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(18.dp)),
        ) {
            SettingsSwitchRow(
                icon = Icons.Rounded.WbSunny,
                iconTint = YukColors.Cyan,
                title = "Layar Tetap Menyala Saat Main",
                description = "Mencegah layar meredup saat papan atau giliran berlangsung.",
                checked = keepScreenOnDraft,
                onCheckedChange = {
                    triggerHaptic()
                    keepScreenOnDraft = it
                },
            )
            HorizontalDivider(
                color = YukColors.BorderSubtle,
                thickness = 1.dp,
                modifier = Modifier.padding(horizontal = 16.dp),
            )
            SettingsSwitchRow(
                icon = Icons.Rounded.Vibration,
                iconTint = YukColors.Rose,
                title = "Getar Sentuhan",
                description = "Umpan balik getaran halus pada tombol utama dan aksi.",
                checked = hapticDraft,
                onCheckedChange = {
                    if (it) triggerHaptic()
                    hapticDraft = it
                },
            )
        }

        Spacer(modifier = Modifier.weight(1f, fill = false))

        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(54.dp)
                .clip(RoundedCornerShape(16.dp))
                .background(YukPrimaryGradientBrush)
                .clickable(role = Role.Button) {
                    triggerHaptic()
                    onCompleteOnboarding(
                        selectedDark,
                        nicknameDraft,
                        keepScreenOnDraft,
                        hapticDraft,
                    )
                },
            contentAlignment = Alignment.Center,
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Icon(Icons.Rounded.Check, contentDescription = null, tint = Color(0xFF0F172A), modifier = Modifier.size(20.dp))
                Text(
                    text = "Simpan & Mulai",
                    color = Color(0xFF0F172A),
                    fontSize = 15.sp,
                    fontWeight = FontWeight.ExtraBold,
                )
            }
        }
    }
}

@Composable
fun NativeSettingsScreen(
    settings: AppSettingsState,
    recentHostsCount: Int,
    packState: PackManagerState = PackManagerState(),
    onSetDarkMode: (Boolean) -> Unit,
    onSetDefaultNickname: (String) -> Unit,
    onSetKeepScreenOn: (Boolean) -> Unit,
    onSetHapticEnabled: (Boolean) -> Unit,
    onClearRecentHosts: () -> Unit,
    onSetCustomPackBaseUrl: (String) -> Unit = {},
    onDownloadCore: () -> Unit = {},
    onDownloadWebHost: () -> Unit = {},
    onDeleteWebHost: () -> Unit = {},
    onDownloadAllGames: () -> Unit = {},
    onRefreshManifest: () -> Unit = {},
    onClearAllPacks: () -> Unit = {},
    onBack: () -> Unit,
) {
    BackHandler { onBack() }
    var nicknameInput by remember(settings.defaultNickname) { mutableStateOf(settings.defaultNickname) }
    var packUrlInput by remember(settings.customPackBaseUrl) { mutableStateOf(settings.customPackBaseUrl) }
    var clearedBanner by remember { mutableStateOf(false) }
    var urlSavedBanner by remember { mutableStateOf(false) }
    var showClearPacksConfirm by remember { mutableStateOf(false) }
    val triggerHaptic = rememberYukHapticTrigger()

    Column(
        modifier = Modifier
            .fillMaxSize()
            .yukKawungBackground()
            .statusBarsPadding()
            .navigationBarsPadding()
            .imePadding(),
    ) {
        NativeSubScreenTopBar(
            title = "Pengaturan",
            onBack = {
                triggerHaptic()
                onBack()
            },
        )
        HorizontalDivider(color = YukColors.BorderSubtle, thickness = 1.dp)

        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 18.dp, vertical = 20.dp),
            verticalArrangement = Arrangement.spacedBy(18.dp),
        ) {
            // Section 1: Tampilan (Plain Mode Gelap / Mode Terang)
            SettingsSectionLabel(title = "TAMPILAN")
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
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    SettingsIconBadge(
                        icon = Icons.Rounded.Palette,
                        tint = YukColors.AmberSoft,
                    )
                    Text(
                        text = "Tema Tampilan",
                        color = YukColors.TextPrimary,
                        fontSize = 14.sp,
                        fontWeight = FontWeight.Bold,
                    )
                }
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .height(44.dp)
                            .clip(RoundedCornerShape(12.dp))
                            .background(if (settings.isDarkMode) YukColors.Amber else YukColors.SurfaceElevated)
                            .clickable(role = Role.RadioButton) {
                                triggerHaptic()
                                onSetDarkMode(true)
                            },
                        contentAlignment = Alignment.Center,
                    ) {
                        Text(
                            text = "Mode Gelap",
                            color = if (settings.isDarkMode) YukColors.OnAmber else YukColors.TextSecondary,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.ExtraBold,
                        )
                    }
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .height(44.dp)
                            .clip(RoundedCornerShape(12.dp))
                            .background(if (!settings.isDarkMode) YukColors.Amber else YukColors.SurfaceElevated)
                            .clickable(role = Role.RadioButton) {
                                triggerHaptic()
                                onSetDarkMode(false)
                            },
                        contentAlignment = Alignment.Center,
                    ) {
                        Text(
                            text = "Mode Terang",
                            color = if (!settings.isDarkMode) YukColors.OnAmber else YukColors.TextSecondary,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.ExtraBold,
                        )
                    }
                }
            }

            // Section 2: Profil Cepat
            SettingsSectionLabel(title = "PROFIL CEPAT")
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
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        SettingsIconBadge(icon = Icons.Rounded.Person, tint = YukColors.Emerald)
                        Text(
                            text = "Nama Panggilan Default",
                            color = YukColors.TextPrimary,
                            fontSize = 14.sp,
                            fontWeight = FontWeight.Bold,
                        )
                    }
                    if (nicknameInput.isNotEmpty()) {
                        TextButton(
                            onClick = {
                                triggerHaptic()
                                nicknameInput = ""
                                onSetDefaultNickname("")
                            },
                            modifier = Modifier.defaultMinSize(minHeight = 44.dp),
                        ) {
                            Text("Hapus", color = YukColors.AmberSoft, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        }
                    }
                }
                Text(
                    text = "Otomatis mengisi nama saat masuk Host atau Gabung Room.",
                    color = YukColors.TextSecondary,
                    fontSize = 12.sp,
                )
                OutlinedTextField(
                    value = nicknameInput,
                    onValueChange = { raw ->
                        val next = raw.take(32)
                        nicknameInput = next
                        onSetDefaultNickname(next)
                    },
                    label = { Text("Nama Panggilan") },
                    placeholder = { Text("Mis. Andi, Raka, Sinta") },
                    singleLine = true,
                    keyboardOptions = KeyboardOptions(
                        capitalization = KeyboardCapitalization.Words,
                        imeAction = ImeAction.Done,
                    ),
                    colors = yukMainTextFieldColors(),
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth(),
                )
            }

            // Section 3: Kenyamanan Bermain (Active + Disabled "Segera Hadir" items)
            SettingsSectionLabel(title = "KENYAMANAN BERMAIN")
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(18.dp))
                    .background(YukColors.SurfaceCard)
                    .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(18.dp)),
            ) {
                SettingsSwitchRow(
                    icon = Icons.Rounded.WbSunny,
                    iconTint = YukColors.Cyan,
                    title = "Layar Tetap Menyala",
                    description = "Cegah layar mati saat Host atau di dalam ruang permainan.",
                    checked = settings.keepScreenOn,
                    onCheckedChange = { enabled ->
                        triggerHaptic()
                        onSetKeepScreenOn(enabled)
                    },
                )
                HorizontalDivider(
                    color = YukColors.BorderSubtle,
                    thickness = 1.dp,
                    modifier = Modifier.padding(horizontal = 14.dp),
                )
                SettingsSwitchRow(
                    icon = Icons.Rounded.Vibration,
                    iconTint = YukColors.Rose,
                    title = "Getar Sentuhan",
                    description = "Umpan balik sentuhan pada tombol menu dan aksi game.",
                    checked = settings.hapticEnabled,
                    onCheckedChange = { enabled ->
                        if (enabled) triggerHaptic()
                        onSetHapticEnabled(enabled)
                    },
                )
                HorizontalDivider(
                    color = YukColors.BorderSubtle,
                    thickness = 1.dp,
                    modifier = Modifier.padding(horizontal = 14.dp),
                )
                SettingsDisabledComingSoonRow(
                    icon = Icons.Rounded.VolumeUp,
                    iconTint = YukColors.AmberSoft,
                    title = "Efek Suara",
                    description = "Suara kartu, dadu, & timer ronde",
                )
                HorizontalDivider(
                    color = YukColors.BorderSubtle,
                    thickness = 1.dp,
                    modifier = Modifier.padding(horizontal = 14.dp),
                )
                SettingsDisabledComingSoonRow(
                    icon = Icons.Rounded.Translate,
                    iconTint = YukColors.Emerald,
                    title = "Bahasa (Indonesia / English)",
                    description = "Saat ini hanya Bahasa Indonesia",
                )
            }

            // Section 4: Data & Paket Game
            SettingsSectionLabel(title = "DATA & PAKET GAME")
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(18.dp))
                    .background(YukColors.SurfaceCard)
                    .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(18.dp))
                    .padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        SettingsIconBadge(icon = Icons.Rounded.Storage, tint = YukColors.Cyan)
                        Column {
                            Text(
                                text = "Penyimpanan Paket",
                                color = YukColors.TextPrimary,
                                fontSize = 14.sp,
                                fontWeight = FontWeight.Bold,
                            )
                            Text(
                                text = "${packState.installedGameCount}/${GameCatalog.ALL_GAMES.size} game terpasang · ${PackManager.formatBytes(packState.totalStorageBytes)}",
                                color = YukColors.TextSecondary,
                                fontSize = 12.sp,
                            )
                        }
                    }
                    OutlinedButton(
                        onClick = {
                            triggerHaptic()
                            onRefreshManifest()
                        },
                        enabled = !packState.isRefreshingManifest,
                        modifier = Modifier.height(44.dp),
                        shape = RoundedCornerShape(10.dp),
                        contentPadding = PaddingValues(horizontal = 10.dp),
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.Refresh,
                            contentDescription = "Segarkan Manifest",
                            tint = YukColors.AmberSoft,
                            modifier = Modifier.size(16.dp),
                        )
                    }
                }

                packState.manifestError?.let { err ->
                    StatusBanner(text = err, isError = true)
                }

                HorizontalDivider(color = YukColors.BorderSubtle, thickness = 1.dp)

                // Core Pack row
                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = "Data Inti Mesin (Host & Bot)",
                                color = YukColors.TextPrimary,
                                fontSize = 13.sp,
                                fontWeight = FontWeight.Bold,
                            )
                            val coreDesc = when (packState.coreStatus) {
                                PackInstallStatus.INSTALLED -> "Siap (${PackManager.formatBytes(packState.coreSizeBytes)})"
                                PackInstallStatus.UPDATE_AVAILABLE -> "Pembaruan tersedia (${PackManager.formatBytes(packState.coreSizeBytes)})"
                                PackInstallStatus.DOWNLOADING -> "Mengunduh (${((packState.coreProgress ?: 0f) * 100).toInt()}%)..."
                                PackInstallStatus.ERROR -> "Gagal mengunduh"
                                PackInstallStatus.NOT_INSTALLED -> "Belum terpasang (~73 KB)"
                            }
                            Text(text = coreDesc, color = YukColors.TextSecondary, fontSize = 11.sp)
                        }
                        if (packState.coreStatus != PackInstallStatus.INSTALLED) {
                            Button(
                                onClick = {
                                    triggerHaptic()
                                    onDownloadCore()
                                },
                                enabled = packState.coreStatus != PackInstallStatus.DOWNLOADING,
                                modifier = Modifier.height(44.dp),
                                shape = RoundedCornerShape(10.dp),
                                colors = ButtonDefaults.buttonColors(
                                    containerColor = YukColors.Amber,
                                    contentColor = YukColors.OnAmber,
                                ),
                            ) {
                                Text(
                                    text = if (packState.coreStatus == PackInstallStatus.UPDATE_AVAILABLE) "Perbarui" else "Unduh",
                                    fontSize = 12.sp,
                                    fontWeight = FontWeight.Bold,
                                )
                            }
                        } else {
                            YukPillTag(
                                text = "Siap",
                                bgColor = YukColors.Emerald.copy(alpha = 0.16f),
                                textColor = YukColors.EmeraldLight,
                            )
                        }
                    }
                    if (packState.coreStatus == PackInstallStatus.DOWNLOADING) {
                        LinearProgressIndicator(
                            progress = { packState.coreProgress ?: 0f },
                            modifier = Modifier.fillMaxWidth().height(5.dp).clip(RoundedCornerShape(4.dp)),
                            color = YukColors.Amber,
                            trackColor = YukColors.SurfaceElevated,
                        )
                    }
                    packState.coreError?.let { err ->
                        Text(text = err, color = YukColors.Rose, fontSize = 11.sp)
                    }
                }

                HorizontalDivider(color = YukColors.BorderSubtle, thickness = 1.dp)

                // Optional Guest Browser Pack row
                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = "Paket Browser Tamu (Opsional)",
                                color = YukColors.TextPrimary,
                                fontSize = 13.sp,
                                fontWeight = FontWeight.Bold,
                            )
                            Text(
                                text = "Aktifkan jika teman bergabung lewat browser HP tanpa APK Yuk Main.",
                                color = YukColors.TextSecondary,
                                fontSize = 11.sp,
                                lineHeight = 15.sp,
                            )
                            val webSize = PackManager.formatBytes(packState.webHostSizeBytes)
                            if (packState.webHostSizeBytes > 0L) {
                                Text(
                                    text = "Ukuran paket: $webSize",
                                    color = YukColors.TextMuted,
                                    fontSize = 11.sp,
                                )
                            }
                        }
                        Spacer(modifier = Modifier.size(8.dp))
                        if (packState.webHostReady && packState.webHostStatus != PackInstallStatus.UPDATE_AVAILABLE) {
                            OutlinedButton(
                                onClick = {
                                    triggerHaptic()
                                    onDeleteWebHost()
                                },
                                modifier = Modifier.height(44.dp),
                                shape = RoundedCornerShape(10.dp),
                                colors = ButtonDefaults.outlinedButtonColors(contentColor = YukColors.Rose),
                            ) {
                                Text("Hapus", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                            }
                        } else {
                            Button(
                                onClick = {
                                    triggerHaptic()
                                    onDownloadWebHost()
                                },
                                enabled = packState.webHostStatus != PackInstallStatus.DOWNLOADING,
                                modifier = Modifier.height(44.dp),
                                shape = RoundedCornerShape(10.dp),
                                colors = ButtonDefaults.buttonColors(
                                    containerColor = YukColors.Emerald,
                                    contentColor = YukColors.OnEmerald,
                                ),
                            ) {
                                Text(
                                    text = when (packState.webHostStatus) {
                                        PackInstallStatus.DOWNLOADING -> "${((packState.webHostProgress ?: 0f) * 100).toInt()}%"
                                        PackInstallStatus.UPDATE_AVAILABLE -> "Perbarui"
                                        else -> "Pasang"
                                    },
                                    fontSize = 12.sp,
                                    fontWeight = FontWeight.Bold,
                                )
                            }
                        }
                    }
                    if (packState.webHostStatus == PackInstallStatus.DOWNLOADING) {
                        LinearProgressIndicator(
                            progress = { packState.webHostProgress ?: 0f },
                            modifier = Modifier.fillMaxWidth().height(5.dp).clip(RoundedCornerShape(4.dp)),
                            color = YukColors.Emerald,
                            trackColor = YukColors.SurfaceElevated,
                        )
                    }
                    packState.webHostError?.let { err ->
                        Text(text = err, color = YukColors.Rose, fontSize = 11.sp)
                    }
                }

                HorizontalDivider(color = YukColors.BorderSubtle, thickness = 1.dp)

                // Bulk Actions
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Button(
                        onClick = {
                            triggerHaptic()
                            onDownloadAllGames()
                        },
                        enabled = !packState.isDownloadingAll && packState.missingGameIds.isNotEmpty(),
                        modifier = Modifier
                            .weight(1f)
                            .height(46.dp),
                        shape = RoundedCornerShape(12.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = YukColors.Amber,
                            contentColor = YukColors.OnAmber,
                            disabledContainerColor = YukColors.SurfaceElevated,
                            disabledContentColor = YukColors.TextMuted,
                        ),
                    ) {
                        Icon(Icons.Rounded.CloudDownload, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(modifier = Modifier.size(6.dp))
                        Text(
                            text = if (packState.isDownloadingAll) "Mengunduh..." else "Unduh Semua Game",
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Bold,
                            maxLines = 1,
                        )
                    }
                    OutlinedButton(
                        onClick = {
                            triggerHaptic()
                            showClearPacksConfirm = true
                        },
                        enabled = packState.totalStorageBytes > 0L,
                        modifier = Modifier.height(46.dp),
                        shape = RoundedCornerShape(12.dp),
                        border = BorderStroke(
                            1.dp,
                            if (packState.totalStorageBytes > 0L) YukColors.BorderStrong else YukColors.BorderSubtle,
                        ),
                        colors = ButtonDefaults.outlinedButtonColors(
                            containerColor = YukColors.SurfaceElevated,
                            contentColor = YukColors.Rose,
                            disabledContainerColor = YukColors.SurfaceElevated,
                            disabledContentColor = YukColors.TextMuted,
                        ),
                    ) {
                        Icon(Icons.Rounded.DeleteOutline, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(modifier = Modifier.size(4.dp))
                        Text("Bersihkan", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                    }
                }

                HorizontalDivider(color = YukColors.BorderSubtle, thickness = 1.dp)

                // Custom Pack Server URL
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(
                        text = "URL Server Paket Kustom (Opsional)",
                        color = YukColors.TextPrimary,
                        fontSize = 13.sp,
                        fontWeight = FontWeight.Bold,
                    )
                    Text(
                        text = "Kosongkan untuk memakai server bawaan (${BuildConfig.DEFAULT_PACK_BASE_URL}).",
                        color = YukColors.TextMuted,
                        fontSize = 11.sp,
                        lineHeight = 15.sp,
                    )
                    OutlinedTextField(
                        value = packUrlInput,
                        onValueChange = {
                            packUrlInput = it.trim()
                            urlSavedBanner = false
                        },
                        placeholder = { Text(BuildConfig.DEFAULT_PACK_BASE_URL, fontSize = 12.sp) },
                        singleLine = true,
                        colors = yukMainTextFieldColors(),
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth(),
                    )
                    if (urlSavedBanner) {
                        StatusBanner(text = "URL server paket tersimpan dan manifest disegarkan.", isError = false)
                    }
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        OutlinedButton(
                            onClick = {
                                triggerHaptic()
                                packUrlInput = ""
                                onSetCustomPackBaseUrl("")
                                urlSavedBanner = true
                            },
                            enabled = settings.customPackBaseUrl.isNotBlank() || packUrlInput.isNotBlank(),
                            modifier = Modifier.height(44.dp),
                            shape = RoundedCornerShape(10.dp),
                        ) {
                            Text("Reset Default", color = YukColors.TextPrimary, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        }
                        Button(
                            onClick = {
                                triggerHaptic()
                                onSetCustomPackBaseUrl(packUrlInput)
                                urlSavedBanner = true
                            },
                            modifier = Modifier
                                .weight(1f)
                                .height(44.dp),
                            shape = RoundedCornerShape(10.dp),
                            colors = ButtonDefaults.buttonColors(
                                containerColor = YukColors.Cyan,
                                contentColor = YukColors.OnCyan,
                            ),
                        ) {
                            Text("Simpan URL Server", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }

            // Section 5: Koneksi & Data Lokal
            SettingsSectionLabel(title = "KONEKSI & DATA LOKAL")
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(18.dp))
                    .background(YukColors.SurfaceCard)
                    .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(18.dp))
                    .padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                Column(verticalArrangement = Arrangement.spacedBy(3.dp)) {
                    Text(
                        text = "Riwayat Host Terakhir",
                        color = YukColors.TextPrimary,
                        fontSize = 14.sp,
                        fontWeight = FontWeight.Bold,
                    )
                    Text(
                        text = if (recentHostsCount > 0) {
                            "$recentHostsCount alamat host tersimpan untuk koneksi cepat."
                        } else {
                            "Belum ada alamat host yang tersimpan."
                        },
                        color = YukColors.TextSecondary,
                        fontSize = 12.sp,
                    )
                }

                if (clearedBanner) {
                    StatusBanner(
                        text = "Riwayat host terakhir sudah dibersihkan.",
                        isError = false,
                    )
                }

                OutlinedButton(
                    onClick = {
                        triggerHaptic()
                        onClearRecentHosts()
                        clearedBanner = true
                    },
                    enabled = recentHostsCount > 0,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(48.dp),
                    shape = RoundedCornerShape(14.dp),
                    border = BorderStroke(
                        1.dp,
                        if (recentHostsCount > 0) YukColors.BorderStrong else YukColors.BorderSubtle,
                    ),
                    colors = ButtonDefaults.outlinedButtonColors(
                        containerColor = YukColors.SurfaceElevated,
                        contentColor = YukColors.Rose,
                        disabledContainerColor = YukColors.SurfaceElevated,
                        disabledContentColor = YukColors.TextMuted,
                    ),
                ) {
                    Icon(Icons.Rounded.DeleteOutline, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(modifier = Modifier.size(6.dp))
                    Text(
                        text = "Hapus Riwayat Host",
                        fontSize = 13.sp,
                        fontWeight = FontWeight.Bold,
                    )
                }
            }

            HorizontalDivider(color = YukColors.BorderSubtle, thickness = 1.dp)
            Text(
                text = "Yuk Main Android · Versi ${BuildConfig.VERSION_NAME}",
                color = YukColors.TextMuted,
                fontSize = 12.sp,
                fontWeight = FontWeight.Medium,
            )
        }
    }

    if (showClearPacksConfirm) {
        AlertDialog(
            onDismissRequest = { showClearPacksConfirm = false },
            containerColor = YukColors.SurfaceCard,
            titleContentColor = YukColors.TextPrimary,
            title = { Text("Bersihkan Semua Data Paket?", fontWeight = FontWeight.Bold) },
            text = {
                Text(
                    text = "Data Inti Mesin, seluruh paket game yang terunduh, dan Paket Browser Tamu akan dihapus untuk menghemat ruang (${PackManager.formatBytes(packState.totalStorageBytes)}). Anda dapat mengunduhnya kembali kapan saja.",
                    color = YukColors.TextSecondary,
                    fontSize = 13.sp,
                    lineHeight = 19.sp,
                )
            },
            confirmButton = {
                Button(
                    onClick = {
                        showClearPacksConfirm = false
                        onClearAllPacks()
                    },
                    colors = ButtonDefaults.buttonColors(
                        containerColor = YukColors.Rose,
                        contentColor = YukColors.OnRose,
                    ),
                ) {
                    Text("Bersihkan Semua", fontWeight = FontWeight.Bold)
                }
            },
            dismissButton = {
                TextButton(onClick = { showClearPacksConfirm = false }) {
                    Text("Batal", color = YukColors.TextMuted)
                }
            },
        )
    }
}

@Composable
private fun SettingsIconBadge(
    icon: ImageVector,
    tint: Color,
) {
    Box(
        modifier = Modifier
            .size(34.dp)
            .clip(RoundedCornerShape(10.dp))
            .background(tint.copy(alpha = 0.16f)),
        contentAlignment = Alignment.Center,
    ) {
        Icon(
            imageVector = icon,
            contentDescription = null,
            tint = tint,
            modifier = Modifier.size(18.dp),
        )
    }
}

@Composable
private fun SettingsDisabledComingSoonRow(
    icon: ImageVector,
    iconTint: Color,
    title: String,
    description: String,
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .defaultMinSize(minHeight = 64.dp)
            .alpha(0.62f)
            .padding(horizontal = 14.dp, vertical = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        SettingsIconBadge(icon = icon, tint = iconTint)
        Column(
            modifier = Modifier.weight(1f),
            verticalArrangement = Arrangement.spacedBy(2.dp),
        ) {
            Text(
                text = title,
                color = YukColors.TextPrimary,
                fontSize = 14.sp,
                fontWeight = FontWeight.Bold,
            )
            Text(
                text = description,
                color = YukColors.TextSecondary,
                fontSize = 12.sp,
                lineHeight = 16.sp,
            )
        }
        YukPillTag(
            text = "Segera Hadir",
            bgColor = YukColors.SurfaceElevated,
            textColor = YukColors.TextMuted,
        )
    }
}

@Composable
private fun ThemePreviewChoiceCard(
    label: String,
    subtitle: String,
    icon: ImageVector,
    bgSwatch: Color,
    cardSwatch: Color,
    inkSwatch: Color,
    selected: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    Column(
        modifier = modifier
            .defaultMinSize(minHeight = 96.dp)
            .clip(RoundedCornerShape(18.dp))
            .background(if (selected) YukColors.SurfaceElevated else YukColors.SurfaceCard)
            .border(
                width = if (selected) 2.dp else 1.dp,
                color = if (selected) YukColors.Amber else YukColors.BorderSubtle,
                shape = RoundedCornerShape(18.dp),
            )
            .clickable(role = Role.RadioButton, onClick = onClick)
            .padding(14.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Icon(
                imageVector = icon,
                contentDescription = null,
                tint = YukColors.TextPrimary,
                modifier = Modifier.size(20.dp),
            )
            Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                Box(
                    modifier = Modifier
                        .size(14.dp)
                        .clip(CircleShape)
                        .background(bgSwatch)
                        .border(1.dp, YukColors.BorderStrong, CircleShape),
                )
                Box(
                    modifier = Modifier
                        .size(14.dp)
                        .clip(CircleShape)
                        .background(cardSwatch)
                        .border(1.dp, YukColors.BorderStrong, CircleShape),
                )
                Box(
                    modifier = Modifier
                        .size(14.dp)
                        .clip(CircleShape)
                        .background(inkSwatch)
                        .border(1.dp, YukColors.BorderStrong, CircleShape),
                )
            }
        }
        Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Text(
                text = label,
                color = YukColors.TextPrimary,
                fontSize = 14.sp,
                fontWeight = FontWeight.Bold,
            )
            Text(
                text = subtitle,
                color = YukColors.TextSecondary,
                fontSize = 11.sp,
            )
        }
    }
}

@Composable
private fun SettingsSectionLabel(title: String) {
    Text(
        text = title,
        color = YukColors.AmberSoft,
        fontSize = 11.sp,
        fontWeight = FontWeight.ExtraBold,
        letterSpacing = 0.6.sp,
    )
}

@Composable
private fun SettingsSwitchRow(
    icon: ImageVector,
    iconTint: Color,
    title: String,
    description: String,
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit,
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .defaultMinSize(minHeight = 64.dp)
            .clickable(role = Role.Switch) { onCheckedChange(!checked) }
            .padding(horizontal = 14.dp, vertical = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        SettingsIconBadge(icon = icon, tint = iconTint)
        Column(
            modifier = Modifier.weight(1f),
            verticalArrangement = Arrangement.spacedBy(2.dp),
        ) {
            Text(
                text = title,
                color = YukColors.TextPrimary,
                fontSize = 14.sp,
                fontWeight = FontWeight.Bold,
            )
            Text(
                text = description,
                color = YukColors.TextSecondary,
                fontSize = 12.sp,
                lineHeight = 16.sp,
            )
        }
        Switch(
            checked = checked,
            onCheckedChange = onCheckedChange,
            colors = SwitchDefaults.colors(
                checkedThumbColor = YukColors.OnEmerald,
                checkedTrackColor = YukColors.Emerald,
                uncheckedThumbColor = YukColors.TextPrimary,
                uncheckedTrackColor = YukColors.BgDeep,
                uncheckedBorderColor = YukColors.BorderStrong,
            ),
        )
    }
}

@Composable
fun NativeAboutScreen(
    onBack: () -> Unit,
) {
    BackHandler { onBack() }
    val context = LocalContext.current
    val triggerHaptic = rememberYukHapticTrigger()
    var linkError by remember { mutableStateOf<String?>(null) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .yukKawungBackground()
            .statusBarsPadding()
            .navigationBarsPadding(),
    ) {
        NativeSubScreenTopBar(
            title = "Tentang Kami",
            onBack = {
                triggerHaptic()
                onBack()
            },
        )
        HorizontalDivider(color = YukColors.BorderSubtle, thickness = 1.dp)

        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp, vertical = 22.dp),
            verticalArrangement = Arrangement.spacedBy(22.dp),
        ) {
            // 1. Intro: Tentang Kami & Kreator
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(14.dp),
                ) {
                    Box(
                        modifier = Modifier
                            .size(54.dp)
                            .clip(RoundedCornerShape(16.dp))
                            .background(YukEmblemFrameBrush)
                            .padding(2.dp),
                    ) {
                        Box(
                            modifier = Modifier
                                .fillMaxSize()
                                .clip(RoundedCornerShape(14.dp))
                                .background(YukColors.SurfaceCard),
                            contentAlignment = Alignment.Center,
                        ) {
                            Text(
                                text = "IL",
                                color = YukColors.AmberSoft,
                                fontSize = 18.sp,
                                fontWeight = FontWeight.ExtraBold,
                            )
                        }
                    }

                    Column(
                        modifier = Modifier.weight(1f),
                        verticalArrangement = Arrangement.spacedBy(2.dp),
                    ) {
                        Text(
                            text = "Ilham Liorahmat",
                            color = YukColors.TextPrimary,
                            fontSize = 18.sp,
                            fontWeight = FontWeight.ExtraBold,
                        )
                        Text(
                            text = "Liorahmat · Kreator Yuk Main · Android v${BuildConfig.VERSION_NAME}",
                            color = YukColors.TextSecondary,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Medium,
                        )
                    }
                }

                Text(
                    text = "Merancang permainan kumpul bareng yang langsung terasa akrab.",
                    color = YukColors.TextPrimary,
                    fontSize = 22.sp,
                    lineHeight = 29.sp,
                    fontWeight = FontWeight.ExtraBold,
                )

                Text(
                    text = "Halo! Yuk Main kami bangun lewat karya Ilham Liorahmat (Liorahmat). Bagi kami, game pesta yang seru seharusnya tidak menenggelamkan pemainnya ke layar masing-masing, melainkan membantu obrolan, tawa, dan tebak-tebakan tatap muka langsung mengalir.",
                    color = YukColors.TextSecondary,
                    fontSize = 14.sp,
                    lineHeight = 22.sp,
                )

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    OutlinedButton(
                        onClick = {
                            triggerHaptic()
                            linkError = openExternalUrl(context, CREATOR_GITHUB_URL)
                        },
                        modifier = Modifier
                            .weight(1f)
                            .height(48.dp),
                        shape = RoundedCornerShape(14.dp),
                        border = BorderStroke(1.dp, YukColors.BorderStrong),
                        colors = ButtonDefaults.outlinedButtonColors(
                            containerColor = YukColors.SurfaceCard,
                            contentColor = YukColors.TextPrimary,
                        ),
                        contentPadding = PaddingValues(horizontal = 12.dp),
                    ) {
                        Icon(Icons.Rounded.Code, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(modifier = Modifier.size(6.dp))
                        Text(
                            text = "GitHub",
                            fontSize = 13.sp,
                            fontWeight = FontWeight.Bold,
                            maxLines = 1,
                        )
                        Spacer(modifier = Modifier.size(4.dp))
                        Icon(
                            imageVector = Icons.Rounded.OpenInNew,
                            contentDescription = null,
                            modifier = Modifier.size(14.dp),
                            tint = YukColors.TextMuted,
                        )
                    }

                    OutlinedButton(
                        onClick = {
                            triggerHaptic()
                            linkError = openExternalUrl(context, CREATOR_WEBSITE_URL)
                        },
                        modifier = Modifier
                            .weight(1f)
                            .height(48.dp),
                        shape = RoundedCornerShape(14.dp),
                        border = BorderStroke(1.dp, YukColors.BorderStrong),
                        colors = ButtonDefaults.outlinedButtonColors(
                            containerColor = YukColors.SurfaceCard,
                            contentColor = YukColors.TextPrimary,
                        ),
                        contentPadding = PaddingValues(horizontal = 12.dp),
                    ) {
                        Icon(Icons.Rounded.Public, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(modifier = Modifier.size(6.dp))
                        Text(
                            text = "liorahmat.xo.je",
                            fontSize = 13.sp,
                            fontWeight = FontWeight.Bold,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                        )
                    }
                }

                linkError?.let { err ->
                    StatusBanner(text = err, isError = true)
                }
            }

            // 2. Why: Mengapa Yuk Main Dibuat?
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(18.dp))
                    .background(YukColors.SurfaceCard)
                    .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(18.dp))
                    .padding(18.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Text(
                    text = "Mengapa Yuk Main Dibuat?",
                    color = YukColors.TextPrimary,
                    fontSize = 17.sp,
                    fontWeight = FontWeight.ExtraBold,
                )
                Text(
                    text = "Saat nongkrong atau berkumpul bersama keluarga, sering kali keinginan untuk main bareng terhambat hal teknis: ada teman yang malas bikin akun, koneksi internet sedang tidak stabil, atau satu orang terpaksa mengalah jadi moderator dan tidak bisa ikut bermain.",
                    color = YukColors.TextSecondary,
                    fontSize = 13.sp,
                    lineHeight = 20.sp,
                )
                Text(
                    text = "Karena itu, kami merancang Yuk Main agar siapa pun bisa langsung bermain dalam hitungan detik. Kamu bisa bermain bergantian lewat satu ponsel dengan mode Oper HP lengkap dengan tirai privasi, atau menghubungkan beberapa ponsel sekaligus lewat Hotspot LAN tanpa kuota internet.",
                    color = YukColors.TextSecondary,
                    fontSize = 13.sp,
                    lineHeight = 20.sp,
                )
            }

            // 3. How: Bagaimana Kami Membangunnya?
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Text(
                    text = "Bagaimana Kami Membangunnya?",
                    color = YukColors.TextPrimary,
                    fontSize = 17.sp,
                    fontWeight = FontWeight.ExtraBold,
                )
                Text(
                    text = "Supaya tetap gesit, hemat baterai, dan bisa dipakai meski tanpa sinyal, kami membangun versi Android ini dengan tiga fondasi utama:",
                    color = YukColors.TextSecondary,
                    fontSize = 13.sp,
                    lineHeight = 20.sp,
                )

                ABOUT_ARCHITECTURE_LAYERS.forEachIndexed { index, layer ->
                    if (index > 0) {
                        HorizontalDivider(color = YukColors.BorderSubtle, thickness = 1.dp)
                    }
                    Column(
                        modifier = Modifier.padding(vertical = 4.dp),
                        verticalArrangement = Arrangement.spacedBy(4.dp),
                    ) {
                        Text(
                            text = layer.title,
                            color = YukColors.AmberSoft,
                            fontSize = 14.sp,
                            fontWeight = FontWeight.Bold,
                        )
                        Text(
                            text = layer.description,
                            color = YukColors.TextSecondary,
                            fontSize = 13.sp,
                            lineHeight = 20.sp,
                        )
                    }
                }
            }

            // License & Source Transparency
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(18.dp))
                    .background(YukColors.SurfaceCard)
                    .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(18.dp))
                    .padding(18.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Text(
                    text = "100% Source Available · PolyForm Noncommercial 1.0.0",
                    color = YukColors.Emerald,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Bold,
                )
                Text(
                    text = "Terbuka untuk dipelajari, gratis untuk berkumpul.",
                    color = YukColors.TextPrimary,
                    fontSize = 15.sp,
                    fontWeight = FontWeight.ExtraBold,
                )
                Text(
                    text = "Kami membuka seluruh kode sumber Yuk Main agar siapa pun bebas membaca, memodifikasi, atau memasangnya sendiri untuk kebutuhan pribadi, belajar, dan komunitas tanpa biaya. Lisensi ini hanya menjaga agar karya ini tidak dijual ulang atau dimonetisasi secara komersial tanpa izin tertulis dari kami.",
                    color = YukColors.TextSecondary,
                    fontSize = 13.sp,
                    lineHeight = 20.sp,
                )
                Button(
                    onClick = {
                        triggerHaptic()
                        linkError = openExternalUrl(context, LICENSE_URL)
                    },
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(48.dp),
                    shape = RoundedCornerShape(14.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = YukColors.Amber,
                        contentColor = YukColors.OnAmber,
                    ),
                ) {
                    Text("Baca Teks Lisensi Resmi", fontSize = 13.sp, fontWeight = FontWeight.ExtraBold)
                    Spacer(modifier = Modifier.size(6.dp))
                    Icon(Icons.Rounded.OpenInNew, contentDescription = null, modifier = Modifier.size(16.dp))
                }
            }

            HorizontalDivider(color = YukColors.BorderSubtle, thickness = 1.dp)
            Text(
                text = "Yuk Main Android v${BuildConfig.VERSION_NAME} (Build ${BuildConfig.VERSION_CODE}) · Hak Cipta (c) 2026 Ilham Liorahmat",
                color = YukColors.TextMuted,
                fontSize = 12.sp,
                lineHeight = 18.sp,
            )
        }
    }
}

@Composable
private fun NativeSubScreenTopBar(
    title: String,
    onBack: () -> Unit,
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .background(YukColors.SurfaceCard)
            .padding(horizontal = 8.dp, vertical = 6.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(4.dp),
    ) {
        IconButton(
            onClick = onBack,
            modifier = Modifier.size(48.dp),
        ) {
            Icon(
                imageVector = Icons.Rounded.ArrowBack,
                contentDescription = "Kembali",
                tint = YukColors.TextPrimary,
            )
        }
        Text(
            text = title,
            color = YukColors.TextPrimary,
            fontSize = 18.sp,
            fontWeight = FontWeight.ExtraBold,
        )
    }
}

private fun openExternalUrl(context: Context, url: String): String? {
    return runCatching {
        val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url)).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(intent)
        null
    }.getOrElse {
        "Tidak menemukan browser untuk membuka tautan ($url)."
    }
}
