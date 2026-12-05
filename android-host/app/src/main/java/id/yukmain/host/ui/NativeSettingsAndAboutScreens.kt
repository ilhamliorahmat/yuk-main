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
import androidx.compose.material.icons.rounded.Public
import androidx.compose.material.icons.rounded.Shield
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
        title = "Main Online maupun Wi-Fi Lokal",
        description = "Semua pemain cukup memasukkan kode ruang 6 huruf atau memindai QR, lengkap dengan Layar Panggung untuk TV, Numpang untuk HP berbagi, serta mode Host lokal di aplikasi ini.",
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
            .background(YukColors.BgDeep)
            .statusBarsPadding()
            .navigationBarsPadding()
            .imePadding()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 24.dp, vertical = 28.dp),
        verticalArrangement = Arrangement.spacedBy(22.dp),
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

        // Theme Choice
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
                    subtitle = "Editorial Hangat",
                    icon = Icons.Rounded.LightMode,
                    bgSwatch = LightYukColors.BgDeep,
                    cardSwatch = LightYukColors.SurfaceCard,
                    inkSwatch = LightYukColors.TextPrimary,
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
                    subtitle = "Nocturne Nyaman",
                    icon = Icons.Rounded.DarkMode,
                    bgSwatch = DarkYukColors.BgDeep,
                    cardSwatch = DarkYukColors.SurfaceCard,
                    inkSwatch = DarkYukColors.TextPrimary,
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
                text = "Otomatis mengisi nama tamu saat bergabung ke ruang.",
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

        Button(
            onClick = {
                triggerHaptic()
                onCompleteOnboarding(
                    selectedDark,
                    nicknameDraft,
                    keepScreenOnDraft,
                    hapticDraft,
                )
            },
            modifier = Modifier
                .fillMaxWidth()
                .height(54.dp),
            shape = RoundedCornerShape(14.dp),
            colors = ButtonDefaults.buttonColors(
                containerColor = YukColors.Amber,
                contentColor = YukColors.BgDeep,
            ),
        ) {
            Icon(Icons.Rounded.Check, contentDescription = null, modifier = Modifier.size(20.dp))
            Spacer(modifier = Modifier.size(8.dp))
            Text(
                text = "Simpan & Mulai",
                fontSize = 15.sp,
                fontWeight = FontWeight.ExtraBold,
            )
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
            .background(YukColors.BgDeep)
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
                .padding(horizontal = 20.dp, vertical = 22.dp),
            verticalArrangement = Arrangement.spacedBy(20.dp),
        ) {
            // Section 1: Tampilan
            SettingsSectionLabel(title = "Tampilan")
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(18.dp))
                    .background(YukColors.SurfaceCard)
                    .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(18.dp)),
            ) {
                SettingsSwitchRow(
                    title = "Mode Gelap",
                    description = "Gunakan tema Nocturne gelap yang lebih nyaman di ruangan redup.",
                    checked = settings.isDarkMode,
                    onCheckedChange = { enabled ->
                        triggerHaptic()
                        onSetDarkMode(enabled)
                    },
                )
            }

            // Section 2: Profil Cepat
            SettingsSectionLabel(title = "Profil Cepat")
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(18.dp))
                    .background(YukColors.SurfaceCard)
                    .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(18.dp))
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = "Nama Panggilan Default",
                        color = YukColors.TextPrimary,
                        fontSize = 15.sp,
                        fontWeight = FontWeight.Bold,
                    )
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
                    text = "Otomatis terisi di kolom Tamu Cepat saat masuk Host atau Client.",
                    color = YukColors.TextSecondary,
                    fontSize = 12.sp,
                    lineHeight = 17.sp,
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
                    modifier = Modifier.fillMaxWidth(),
                )
            }

            // Section 3: Kenyamanan Bermain
            SettingsSectionLabel(title = "Kenyamanan Bermain")
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(18.dp))
                    .background(YukColors.SurfaceCard)
                    .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(18.dp)),
            ) {
                SettingsSwitchRow(
                    title = "Layar Tetap Menyala Saat Main",
                    description = "Menjaga layar tetap hidup selama menjadi Host atau berada di ruang permainan.",
                    checked = settings.keepScreenOn,
                    onCheckedChange = { enabled ->
                        triggerHaptic()
                        onSetKeepScreenOn(enabled)
                    },
                )
                HorizontalDivider(
                    color = YukColors.BorderSubtle,
                    thickness = 1.dp,
                    modifier = Modifier.padding(horizontal = 16.dp),
                )
                SettingsSwitchRow(
                    title = "Getar Sentuhan",
                    description = "Umpan balik getaran halus saat menekan tombol menu dan pilihan permainan.",
                    checked = settings.hapticEnabled,
                    onCheckedChange = { enabled ->
                        if (enabled) triggerHaptic()
                        onSetHapticEnabled(enabled)
                    },
                )
            }

            // Section 4: Koneksi & Data Lokal
            SettingsSectionLabel(title = "Koneksi & Data Lokal")
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(18.dp))
                    .background(YukColors.SurfaceCard)
                    .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(18.dp))
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                Column(verticalArrangement = Arrangement.spacedBy(3.dp)) {
                    Text(
                        text = "Riwayat Host Terakhir",
                        color = YukColors.TextPrimary,
                        fontSize = 15.sp,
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
                    shape = RoundedCornerShape(12.dp),
                    border = BorderStroke(
                        1.dp,
                        if (recentHostsCount > 0) YukColors.BorderStrong else YukColors.BorderSubtle,
                    ),
                    colors = ButtonDefaults.outlinedButtonColors(
                        containerColor = YukColors.BgDeep,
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
            .clip(RoundedCornerShape(16.dp))
            .background(if (selected) YukColors.SurfaceElevated else YukColors.SurfaceCard)
            .border(
                width = if (selected) 2.dp else 1.dp,
                color = if (selected) YukColors.Amber else YukColors.BorderSubtle,
                shape = RoundedCornerShape(16.dp),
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
        fontSize = 12.sp,
        fontWeight = FontWeight.ExtraBold,
        letterSpacing = 0.4.sp,
    )
}

@Composable
private fun SettingsSwitchRow(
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
            .padding(horizontal = 16.dp, vertical = 14.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Column(
            modifier = Modifier.weight(1f),
            verticalArrangement = Arrangement.spacedBy(3.dp),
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
                lineHeight = 17.sp,
            )
        }
        Switch(
            checked = checked,
            onCheckedChange = onCheckedChange,
            colors = SwitchDefaults.colors(
                checkedThumbColor = YukColors.BgDeep,
                checkedTrackColor = YukColors.Amber,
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
            .background(YukColors.BgDeep)
            .statusBarsPadding()
            .navigationBarsPadding(),
    ) {
        NativeSubScreenTopBar(
            title = "Tentang Kreator",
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
            // Creator Hero
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text(
                    text = "Ilham Liorahmat · Kreator Yuk Main · 100% Source Available*",
                    color = YukColors.TextSecondary,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.SemiBold,
                )
                Text(
                    text = "Membangun permainan tongkrongan yang hidup bersama teman.",
                    color = YukColors.TextPrimary,
                    fontSize = 26.sp,
                    lineHeight = 32.sp,
                    fontWeight = FontWeight.ExtraBold,
                )
                Text(
                    text = "Halo, saya Ilham Liorahmat (Liorahmat). Yuk Main lahir dari kebutuhan sederhana saat kumpul bareng teman: ingin langsung main game sosial berbahasa Indonesia tanpa perlu bikin akun rumit, atau menunjuk satu orang jadi moderator yang tidak ikut bermain.",
                    color = YukColors.TextSecondary,
                    fontSize = 14.sp,
                    lineHeight = 21.sp,
                )
                Text(
                    text = "Dari ruang kos, kafe, sampai kumpul keluarga akhir pekan, satu HP Android bisa menjalankan aplikasi Host lokal agar teman sekitar langsung ikut lewat APK maupun browser tanpa kuota internet.",
                    color = YukColors.TextSecondary,
                    fontSize = 14.sp,
                    lineHeight = 21.sp,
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
                        shape = RoundedCornerShape(12.dp),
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
                        shape = RoundedCornerShape(12.dp),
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

            // Key Metrics Strip
            HorizontalDivider(color = YukColors.BorderSubtle, thickness = 1.dp)
            Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    AboutMetricCell(
                        value = "10",
                        label = "Permainan Pesta Indonesia",
                        modifier = Modifier.weight(1f),
                    )
                    AboutMetricCell(
                        value = "TV + HP",
                        label = "Layar Panggung & Numpang",
                        modifier = Modifier.weight(1f),
                    )
                }
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    AboutMetricCell(
                        value = "589",
                        label = "Lokasi, Kata, Fakta, Petak & Kartu",
                        modifier = Modifier.weight(1f),
                    )
                    AboutMetricCell(
                        value = "Web + APK",
                        label = "Main di Browser atau Host Lokal",
                        modifier = Modifier.weight(1f),
                    )
                }
            }
            HorizontalDivider(color = YukColors.BorderSubtle, thickness = 1.dp)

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
                    fontSize = 18.sp,
                    fontWeight = FontWeight.ExtraBold,
                )
                Text(
                    text = "Tiga pegangan utama saat merancang pengalaman bermain untuk tongkrongan Indonesia.",
                    color = YukColors.TextSecondary,
                    fontSize = 13.sp,
                    lineHeight = 19.sp,
                )
                ABOUT_DESIGN_PRINCIPLES.forEach { principle ->
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(16.dp))
                            .background(YukColors.SurfaceCard)
                            .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(16.dp))
                            .padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            Text(
                                text = principle.number,
                                color = YukColors.AmberSoft,
                                fontSize = 14.sp,
                                fontFamily = FontFamily.Monospace,
                                fontWeight = FontWeight.Bold,
                            )
                            Text(
                                text = principle.title,
                                color = YukColors.TextPrimary,
                                fontSize = 15.sp,
                                fontWeight = FontWeight.Bold,
                            )
                        }
                        Text(
                            text = principle.description,
                            color = YukColors.TextSecondary,
                            fontSize = 13.sp,
                            lineHeight = 19.sp,
                        )
                    }
                }
            }

            // License Explanation
            HorizontalDivider(color = YukColors.BorderSubtle, thickness = 1.dp)
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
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
                    fontSize = 18.sp,
                    fontWeight = FontWeight.ExtraBold,
                )

                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(16.dp))
                        .background(YukColors.SurfaceCard)
                        .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(16.dp))
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    Text(
                        text = "Terbuka & Gratis untuk Pemakaian Non-Komersial",
                        color = YukColors.TextPrimary,
                        fontSize = 14.sp,
                        fontWeight = FontWeight.Bold,
                    )
                    Text(
                        text = "Seluruh kode sumber Yuk Main dipublikasikan secara terbuka. Siapa pun bebas membaca, mempelajari arsitekturnya, membuat fork, memodifikasi, hingga melakukan self-hosting untuk keperluan pribadi, edukasi, riset, maupun nongkrong bersama komunitas tanpa biaya apa pun.",
                        color = YukColors.TextSecondary,
                        fontSize = 13.sp,
                        lineHeight = 19.sp,
                    )
                }

                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(16.dp))
                        .background(YukColors.SurfaceCard)
                        .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(16.dp))
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    Text(
                        text = "Bukan Open-Source Komersial Tanpa Batas",
                        color = YukColors.TextPrimary,
                        fontSize = 14.sp,
                        fontWeight = FontWeight.Bold,
                    )
                    Text(
                        text = "Berbeda dengan lisensi MIT/Apache, lisensi PolyForm Noncommercial 1.0.0 tidak mengizinkan pihak lain memonetisasi, menjual ulang, memasang iklan, atau menghadirkan layanan komersial berbayar dari kode sumber Yuk Main tanpa izin tertulis dari Ilham Liorahmat.",
                        color = YukColors.TextSecondary,
                        fontSize = 13.sp,
                        lineHeight = 19.sp,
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
                    shape = RoundedCornerShape(12.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = YukColors.Amber,
                        contentColor = YukColors.BgDeep,
                    ),
                ) {
                    Text("Baca Teks Lisensi Resmi", fontSize = 13.sp, fontWeight = FontWeight.Bold)
                    Spacer(modifier = Modifier.size(6.dp))
                    Icon(Icons.Rounded.OpenInNew, contentDescription = null, modifier = Modifier.size(16.dp))
                }
            }

            HorizontalDivider(color = YukColors.BorderSubtle, thickness = 1.dp)
            Text(
                text = "Yuk Main v1.3.2 · Hak Cipta © 2026 Ilham Liorahmat (PolyForm Noncommercial 1.0.0)",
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
            .background(YukColors.BgDeep)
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
private fun AboutMetricCell(
    value: String,
    label: String,
    modifier: Modifier = Modifier,
) {
    Column(
        modifier = modifier,
        verticalArrangement = Arrangement.spacedBy(2.dp),
    ) {
        Text(
            text = value,
            color = YukColors.TextPrimary,
            fontSize = 22.sp,
            fontFamily = FontFamily.Monospace,
            fontWeight = FontWeight.ExtraBold,
        )
        Text(
            text = label,
            color = YukColors.TextSecondary,
            fontSize = 12.sp,
            lineHeight = 16.sp,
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
            .background(YukColors.BgDeep)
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
                        colors = listOf(Color.Transparent, Color(0xD93D2C2E)),
                    ),
                ),
        )
        Text(
            text = item.title,
            color = Color(0xFFF5EDF0),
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
