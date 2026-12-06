package id.yukmain.host.ui

import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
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
import androidx.compose.material.icons.rounded.Code
import androidx.compose.material.icons.rounded.DarkMode
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.LightMode
import androidx.compose.material.icons.rounded.OpenInNew
import androidx.compose.material.icons.rounded.Palette
import androidx.compose.material.icons.rounded.Person
import androidx.compose.material.icons.rounded.Public
import androidx.compose.material.icons.rounded.Shield
import androidx.compose.material.icons.rounded.Translate
import androidx.compose.material.icons.rounded.Vibration
import androidx.compose.material.icons.rounded.VolumeUp
import androidx.compose.material.icons.rounded.WbSunny
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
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
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import id.yukmain.host.data.AppSettingsState

private const val CREATOR_GITHUB_URL = "https://github.com/ilhamliorahmat/"
private const val CREATOR_WEBSITE_URL = "https://liorahmat.xo.je"
private const val LICENSE_URL = "https://polyformproject.org/licenses/noncommercial/1.0.0"

private data class AboutGameArtItem(
    val title: String,
    val assetPath: String,
)

private data class AboutPrincipleItem(
    val number: String,
    val title: String,
    val description: String,
)

private val ABOUT_GAME_SHOWCASE = listOf(
    AboutGameArtItem("Yang Bener Yang Mana", "art/spyfall_cover.webp"),
    AboutGameArtItem("Kata-Kata Hari Ini", "art/kata_kata_cover.webp"),
    AboutGameArtItem("Satu Frekuensi", "art/satu_frekuensi_cover.webp"),
    AboutGameArtItem("Fakta Hari Ini", "art/fakta_hari_ini_cover.webp"),
    AboutGameArtItem("Pelukis Gadungan", "art/pelukis_gadungan_cover.webp"),
    AboutGameArtItem("Malam Siluman", "art/malam_siluman_cover.webp"),
    AboutGameArtItem("Ular Tangga RP", "art/ular_tangga_cover.webp"),
    AboutGameArtItem("Cuma Bercanda", "art/cuma_bercanda_cover.webp"),
    AboutGameArtItem("Meja Pembohong", "art/meja_pembohong_cover.webp"),
    AboutGameArtItem("Bos Kaki Lima", "art/bos_kaki_lima_cover.webp"),
)

private val ABOUT_DESIGN_PRINCIPLES = listOf(
    AboutPrincipleItem(
        number = "01.",
        title = "Tongkrongan Pertama, Layar Kedua",
        description = "Setiap game dirancang agar percakapan tatap muka tetap jadi fokus utama: HP cukup dipakai untuk mengintip kartu rahasia, mengirim suara, atau menggambar garis giliran.",
    ),
    AboutPrincipleItem(
        number = "02.",
        title = "Mode Oper HP & Wi-Fi Lokal",
        description = "Bisa bermain bergantian di satu ponsel lewat mode Oper HP atau terhubung bersama teman di sekitar melalui Hotspot LAN tanpa kuota internet, lengkap dengan Layar Panggung untuk TV.",
    ),
    AboutPrincipleItem(
        number = "03.",
        title = "Satu Kode Ruang untuk Semalaman",
        description = "Host bisa berpindah antar 10 permainan di ruang yang sama tanpa mengusir pemain atau membuat kode baru, lalu menutup malam dengan Rekap Permainan dan Duel Suit Best-of-3.",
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
    onSetDarkMode: (Boolean) -> Unit,
    onSetDefaultNickname: (String) -> Unit,
    onSetKeepScreenOn: (Boolean) -> Unit,
    onSetHapticEnabled: (Boolean) -> Unit,
    onClearRecentHosts: () -> Unit,
    onBack: () -> Unit,
) {
    BackHandler { onBack() }
    var nicknameInput by remember(settings.defaultNickname) { mutableStateOf(settings.defaultNickname) }
    var clearedBanner by remember { mutableStateOf(false) }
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

            // Section 4: Koneksi & Data Lokal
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
                text = "Yuk Main Android · Versi 1.3.2",
                color = YukColors.TextMuted,
                fontSize = 12.sp,
                fontWeight = FontWeight.Medium,
            )
        }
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
                .padding(horizontal = 18.dp, vertical = 20.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            // Prototype Info Cards (Oper HP, Hotspot LAN, APK Versioning v1.3.2)
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(18.dp))
                    .background(YukColors.SurfaceCard)
                    .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(18.dp))
                    .padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(4.dp),
            ) {
                Text(
                    text = "1. Mode Oper HP (1 Ponsel Bersama)",
                    color = YukColors.AmberSoft,
                    fontSize = 13.sp,
                    fontWeight = FontWeight.ExtraBold,
                )
                Text(
                    text = "Cukup pakai satu ponsel! Baca peran atau kartu rahasia secara bergantian lewat fitur Oper HP lengkap dengan tirai privasi agar tidak bocor.",
                    color = YukColors.TextSecondary,
                    fontSize = 12.sp,
                    lineHeight = 18.sp,
                )
            }

            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(18.dp))
                    .background(YukColors.SurfaceCard)
                    .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(18.dp))
                    .padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(4.dp),
            ) {
                Text(
                    text = "2. Mode Hotspot LAN (Tanpa Kuota)",
                    color = YukColors.Emerald,
                    fontSize = 13.sp,
                    fontWeight = FontWeight.ExtraBold,
                )
                Text(
                    text = "Nyalakan tethering hotspot dari satu HP Host, lalu teman sekitar bisa langsung bergabung lewat APK maupun browser lokal tanpa internet.",
                    color = YukColors.TextSecondary,
                    fontSize = 12.sp,
                    lineHeight = 18.sp,
                )
            }

            // APK Versioning Card (Strictly current APK version v1.3.2)
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(18.dp))
                    .background(YukColors.SurfaceCard)
                    .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(18.dp))
                    .padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = "Informasi Versi Aplikasi",
                        color = YukColors.Rose,
                        fontSize = 13.sp,
                        fontWeight = FontWeight.ExtraBold,
                    )
                    YukPillTag(
                        text = "APK v1.3.2",
                        bgColor = YukColors.Amber.copy(alpha = 0.2f),
                        textColor = YukColors.AmberSoft,
                    )
                }
                Text(
                    text = "Yuk Main Android Native (Build 7 · Versi 1.3.2). Dikembangkan untuk menghidupkan suasana kumpul keluarga & tongkrongan Indonesia.",
                    color = YukColors.TextSecondary,
                    fontSize = 12.sp,
                    lineHeight = 18.sp,
                )
            }

            // Creator Hero
            HorizontalDivider(color = YukColors.BorderSubtle, thickness = 1.dp)
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(
                    text = "Ilham Liorahmat · Kreator Yuk Main · 100% Source Available*",
                    color = YukColors.AmberSoft,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Bold,
                )
                Text(
                    text = "Membangun permainan tongkrongan yang hidup bersama teman.",
                    color = YukColors.TextPrimary,
                    fontSize = 23.sp,
                    lineHeight = 29.sp,
                    fontWeight = FontWeight.ExtraBold,
                )
                Text(
                    text = "Halo, saya Ilham Liorahmat (Liorahmat). Yuk Main lahir dari kebutuhan sederhana saat kumpul bareng teman: ingin langsung main game sosial berbahasa Indonesia tanpa akun rumit, atau menunjuk satu orang jadi moderator yang tidak ikut bermain.",
                    color = YukColors.TextSecondary,
                    fontSize = 13.sp,
                    lineHeight = 20.sp,
                )
            }

            // External Links
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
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
                        Text("GitHub", fontSize = 13.sp, fontWeight = FontWeight.Bold, maxLines = 1)
                        Spacer(modifier = Modifier.size(4.dp))
                        Icon(Icons.Rounded.OpenInNew, contentDescription = null, modifier = Modifier.size(14.dp), tint = YukColors.TextMuted)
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
                        Text("liorahmat.xo.je", fontSize = 13.sp, fontWeight = FontWeight.Bold, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    }
                }

                linkError?.let { err ->
                    StatusBanner(text = err, isError = true)
                }
            }

            // 10 Real Game Artworks
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = "10 Game Aktif",
                        color = YukColors.TextPrimary,
                        fontSize = 17.sp,
                        fontWeight = FontWeight.ExtraBold,
                    )
                    Text(
                        text = "Karya Ilham Liorahmat",
                        color = YukColors.TextMuted,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Medium,
                    )
                }

                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(18.dp))
                        .background(YukColors.SurfaceCard)
                        .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(18.dp))
                        .padding(12.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    ABOUT_GAME_SHOWCASE.chunked(2).forEach { pair ->
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            pair.forEach { item ->
                                AboutGameCoverTile(
                                    item = item,
                                    modifier = Modifier.weight(1f),
                                )
                            }
                        }
                    }
                }
            }

            // Design Principles
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text(
                    text = "Prinsip di Balik Yuk Main",
                    color = YukColors.TextPrimary,
                    fontSize = 17.sp,
                    fontWeight = FontWeight.ExtraBold,
                )
                ABOUT_DESIGN_PRINCIPLES.forEach { principle ->
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(16.dp))
                            .background(YukColors.SurfaceCard)
                            .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(16.dp))
                            .padding(14.dp),
                        verticalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            Text(
                                text = principle.number,
                                color = YukColors.AmberSoft,
                                fontSize = 13.sp,
                                fontFamily = FontFamily.Monospace,
                                fontWeight = FontWeight.Bold,
                            )
                            Text(
                                text = principle.title,
                                color = YukColors.TextPrimary,
                                fontSize = 14.sp,
                                fontWeight = FontWeight.Bold,
                            )
                        }
                        Text(
                            text = principle.description,
                            color = YukColors.TextSecondary,
                            fontSize = 12.sp,
                            lineHeight = 18.sp,
                        )
                    }
                }
            }

            // License Explanation
            HorizontalDivider(color = YukColors.BorderSubtle, thickness = 1.dp)
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    Icon(
                        imageVector = Icons.Rounded.Shield,
                        contentDescription = null,
                        tint = YukColors.AmberSoft,
                        modifier = Modifier.size(16.dp),
                    )
                    Text(
                        text = "PolyForm Noncommercial License 1.0.0",
                        color = YukColors.AmberSoft,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold,
                    )
                }
                Text(
                    text = "Kenapa \"100% Source Available*\"?",
                    color = YukColors.TextPrimary,
                    fontSize = 17.sp,
                    fontWeight = FontWeight.ExtraBold,
                )

                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(16.dp))
                        .background(YukColors.SurfaceCard)
                        .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(16.dp))
                        .padding(14.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    Text(
                        text = "Terbuka & Gratis untuk Pemakaian Non-Komersial",
                        color = YukColors.TextPrimary,
                        fontSize = 13.sp,
                        fontWeight = FontWeight.Bold,
                    )
                    Text(
                        text = "Seluruh kode sumber Yuk Main dipublikasikan secara terbuka. Siapa pun bebas membaca, mempelajari arsitekturnya, membuat fork, memodifikasi, hingga melakukan self-hosting untuk keperluan pribadi, edukasi, riset, maupun nongkrong bersama komunitas tanpa biaya apa pun.",
                        color = YukColors.TextSecondary,
                        fontSize = 12.sp,
                        lineHeight = 18.sp,
                    )
                }

                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(16.dp))
                        .background(YukColors.SurfaceCard)
                        .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(16.dp))
                        .padding(14.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    Text(
                        text = "Bukan Open-Source Komersial Tanpa Batas",
                        color = YukColors.TextPrimary,
                        fontSize = 13.sp,
                        fontWeight = FontWeight.Bold,
                    )
                    Text(
                        text = "Lisensi PolyForm Noncommercial 1.0.0 tidak mengizinkan pihak lain memonetisasi, menjual ulang, memasang iklan, atau menghadirkan layanan komersial berbayar dari kode sumber Yuk Main tanpa izin tertulis dari Ilham Liorahmat.",
                        color = YukColors.TextSecondary,
                        fontSize = 12.sp,
                        lineHeight = 18.sp,
                    )
                }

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
                text = "Yuk Main Android v1.3.2 · Hak Cipta (c) 2026 Ilham Liorahmat",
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

@Composable
private fun AboutGameCoverTile(
    item: AboutGameArtItem,
    modifier: Modifier = Modifier,
) {
    val coverBitmap = rememberAssetImage(item.assetPath)
    Box(
        modifier = modifier
            .aspectRatio(16f / 9f)
            .clip(RoundedCornerShape(12.dp))
            .background(YukColors.SurfaceElevated)
            .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(12.dp)),
    ) {
        if (coverBitmap != null) {
            Image(
                bitmap = coverBitmap,
                contentDescription = item.title,
                contentScale = ContentScale.Crop,
                modifier = Modifier.fillMaxSize(),
            )
        }
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(
                    Brush.verticalGradient(
                        colors = listOf(Color.Transparent, Color(0xD90F1322)),
                    ),
                ),
        )
        Text(
            text = item.title,
            color = Color(0xFFF1F5F9),
            fontSize = 11.sp,
            fontWeight = FontWeight.Bold,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
            modifier = Modifier
                .align(Alignment.BottomStart)
                .padding(horizontal = 8.dp, vertical = 6.dp),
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
