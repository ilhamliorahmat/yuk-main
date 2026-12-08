package id.yukmain.host.ui

import android.Manifest
import android.content.pm.PackageManager
import android.view.ViewGroup
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.camera.core.CameraSelector
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.ImageProxy
import androidx.camera.core.Preview
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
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
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.ArrowForward
import androidx.compose.material.icons.rounded.Casino
import androidx.compose.material.icons.rounded.ChevronRight
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.DarkMode
import androidx.compose.material.icons.rounded.History
import androidx.compose.material.icons.rounded.Info
import androidx.compose.material.icons.rounded.LightMode
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Public
import androidx.compose.material.icons.rounded.QrCodeScanner
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material.icons.rounded.Smartphone
import androidx.compose.material.icons.rounded.Tv
import androidx.compose.material.icons.rounded.Wifi
import androidx.compose.material.icons.rounded.WifiTethering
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
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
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
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.core.content.ContextCompat
import androidx.lifecycle.compose.LocalLifecycleOwner
import com.google.zxing.BarcodeFormat
import com.google.zxing.BinaryBitmap
import com.google.zxing.DecodeHintType
import com.google.zxing.MultiFormatReader
import com.google.zxing.PlanarYUVLuminanceSource
import com.google.zxing.common.HybridBinarizer
import id.yukmain.host.data.PackInstallStatus
import id.yukmain.host.data.PackManager
import id.yukmain.host.data.PackManagerState
import id.yukmain.host.network.ClientTargetParseResult
import id.yukmain.host.network.ClientTargetParser
import id.yukmain.host.network.ParsedClientTarget
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicBoolean

@Composable
fun ModeChooserScreen(
    recentHosts: List<String>,
    defaultNickname: String,
    isDarkMode: Boolean,
    initialHostInput: String,
    initialError: String?,
    packState: PackManagerState = PackManagerState(),
    onRetryCoreBootstrap: () -> Unit = {},
    onToggleDarkMode: () -> Unit,
    onStartHostMode: () -> Unit,
    onConnectClient: (ParsedClientTarget, String?) -> Unit,
    onOpenSettings: () -> Unit,
    onOpenAbout: () -> Unit,
) {
    val context = LocalContext.current
    val triggerHaptic = rememberYukHapticTrigger()
    var playerNameInput by remember(defaultNickname) { mutableStateOf(defaultNickname) }
    var hostInput by remember(initialHostInput) { mutableStateOf(initialHostInput) }
    var roomCodeInput by remember { mutableStateOf("") }
    var joinAsStage by remember { mutableStateOf(false) }
    var errorMsg by remember(initialError) { mutableStateOf(initialError) }
    var showPlayModal by remember { mutableStateOf(false) }
    var isOnlineMode by remember { mutableStateOf(false) }
    var showJoinModal by remember(initialError) { mutableStateOf(initialError != null) }
    var showQrScanner by remember { mutableStateOf(false) }

    val cameraPermissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission(),
    ) { granted ->
        if (granted) {
            errorMsg = null
            showQrScanner = true
        } else {
            errorMsg = "Izin kamera ditolak. Kamu tetap dapat mengetik IP Host secara manual."
        }
    }

    fun tryConnect(rawHost: String, rawRoomCode: String) {
        when (val parsed = ClientTargetParser.parse(rawHost, rawRoomCode)) {
            is ClientTargetParseResult.Error -> {
                errorMsg = parsed.message
            }
            is ClientTargetParseResult.Success -> {
                errorMsg = null
                showJoinModal = false
                val finalTarget = parsed.target.copy(isStage = parsed.target.isStage || joinAsStage)
                onConnectClient(finalTarget, playerNameInput.trim())
            }
        }
    }

    fun openQrScanner() {
        val granted = ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.CAMERA,
        ) == PackageManager.PERMISSION_GRANTED
        if (granted) {
            errorMsg = null
            showQrScanner = true
        } else {
            cameraPermissionLauncher.launch(Manifest.permission.CAMERA)
        }
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .yukKawungBackground()
            .statusBarsPadding()
            .navigationBarsPadding(),
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp, vertical = 16.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            // Minimal Top Header (Theme Toggle Only)
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.End,
                verticalAlignment = Alignment.CenterVertically,
            ) {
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

            Spacer(modifier = Modifier.weight(1f, fill = true))

            // Centered Brand Emblem + Title + 3 Core Buttons
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(vertical = 24.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(28.dp),
            ) {
                Column(
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    Box(
                        modifier = Modifier
                            .size(96.dp)
                            .clip(RoundedCornerShape(26.dp))
                            .background(YukEmblemFrameBrush)
                            .padding(3.dp),
                    ) {
                        Box(
                            modifier = Modifier
                                .fillMaxSize()
                                .clip(RoundedCornerShape(23.dp))
                                .background(YukColors.SurfaceCard),
                            contentAlignment = Alignment.Center,
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.Casino,
                                contentDescription = "Logo Yuk Main",
                                tint = YukColors.AmberSoft,
                                modifier = Modifier.size(48.dp),
                            )
                        }
                    }

                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Text(
                            text = "Yuk Main",
                            color = YukColors.TextPrimary,
                            fontSize = 32.sp,
                            fontWeight = FontWeight.ExtraBold,
                            letterSpacing = (-0.5).sp,
                        )
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            text = "Hub Permainan Pesta & Tongkrongan",
                            color = YukColors.TextMuted,
                            fontSize = 13.sp,
                            textAlign = TextAlign.Center,
                        )
                    }
                }

                // 3 Primary Stacked Action Buttons
                Column(
                    modifier = Modifier.widthIn(max = 310.dp).fillMaxWidth(),
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    // Main (Primary Gradient CTA)
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(56.dp)
                            .clip(RoundedCornerShape(16.dp))
                            .background(YukPrimaryGradientBrush)
                            .clickable(role = Role.Button) {
                                triggerHaptic()
                                isOnlineMode = false
                                showPlayModal = true
                            },
                        contentAlignment = Alignment.Center,
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp),
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.PlayArrow,
                                contentDescription = null,
                                tint = Color(0xFF0F172A),
                                modifier = Modifier.size(22.dp),
                            )
                            Text(
                                text = "Main",
                                color = Color(0xFF0F172A),
                                fontSize = 16.sp,
                                fontWeight = FontWeight.ExtraBold,
                            )
                        }
                    }

                    // Pengaturan
                    MainMenuSecondaryButton(
                        icon = Icons.Rounded.Settings,
                        iconTint = YukColors.AmberSoft,
                        label = "Pengaturan",
                        onClick = {
                            triggerHaptic()
                            onOpenSettings()
                        },
                    )

                    // Tentang Kami
                    MainMenuSecondaryButton(
                        icon = Icons.Rounded.Info,
                        iconTint = YukColors.Emerald,
                        label = "Tentang Kami",
                        onClick = {
                            triggerHaptic()
                            onOpenAbout()
                        },
                    )

                    CorePackBootstrapBanner(
                        packState = packState,
                        onRetry = {
                            triggerHaptic()
                            onRetryCoreBootstrap()
                        },
                    )
                }
            }

            Spacer(modifier = Modifier.weight(1f, fill = true))
        }
    }

    if (showPlayModal) {
        PlayModeDialog(
            isOnlineMode = isOnlineMode,
            onSelectNetworkMode = { online ->
                triggerHaptic()
                isOnlineMode = online
            },
            onHostClick = {
                triggerHaptic()
                showPlayModal = false
                onStartHostMode()
            },
            onJoinClick = {
                triggerHaptic()
                showPlayModal = false
                errorMsg = null
                showJoinModal = true
            },
            onDismiss = { showPlayModal = false },
        )
    }

    if (showJoinModal) {
        JoinRoomDialog(
            playerNameInput = playerNameInput,
            onPlayerNameChange = { playerNameInput = it.take(32) },
            recentHosts = recentHosts,
            hostInput = hostInput,
            onHostInputChange = {
                hostInput = it
                errorMsg = null
            },
            roomCodeInput = roomCodeInput,
            onRoomCodeChange = { raw ->
                roomCodeInput = raw.uppercase().filter { it.isLetterOrDigit() }.take(10)
                errorMsg = null
            },
            joinAsStage = joinAsStage,
            onToggleStage = { joinAsStage = !joinAsStage },
            errorMsg = errorMsg,
            onSelectRecentHost = { savedUrl ->
                triggerHaptic()
                hostInput = savedUrl
                tryConnect(savedUrl, roomCodeInput)
            },
            onOpenQrScanner = {
                triggerHaptic()
                openQrScanner()
            },
            onSubmitJoin = {
                triggerHaptic()
                tryConnect(hostInput, roomCodeInput)
            },
            onDismiss = { showJoinModal = false },
        )
    }

    if (showQrScanner) {
        QrScannerDialog(
            onQrDetected = { rawQr ->
                showQrScanner = false
                hostInput = rawQr
                tryConnect(rawQr, roomCodeInput)
            },
            onDismiss = { showQrScanner = false },
        )
    }
}

@Composable
private fun CorePackBootstrapBanner(
    packState: PackManagerState,
    onRetry: () -> Unit,
) {
    val isDownloading = packState.isBootstrappingCore || packState.coreStatus == PackInstallStatus.DOWNLOADING
    val needsDownload = !packState.coreReady
    val hasUpdate = packState.coreStatus == PackInstallStatus.UPDATE_AVAILABLE

    if (!isDownloading && !needsDownload && !hasUpdate) return

    val borderColor = when {
        isDownloading -> YukColors.Amber.copy(alpha = 0.5f)
        needsDownload -> YukColors.Rose.copy(alpha = 0.5f)
        else -> YukColors.Emerald.copy(alpha = 0.5f)
    }

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(14.dp))
            .background(YukColors.SurfaceCard)
            .border(1.dp, borderColor, RoundedCornerShape(14.dp))
            .padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        when {
            isDownloading -> {
                val pct = ((packState.coreProgress ?: 0f) * 100).toInt()
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = "Menyiapkan Data Inti Mesin...",
                        color = YukColors.TextPrimary,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold,
                    )
                    Text(
                        text = "$pct%",
                        color = YukColors.AmberSoft,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.ExtraBold,
                    )
                }
                LinearProgressIndicator(
                    progress = { packState.coreProgress ?: 0f },
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(5.dp)
                        .clip(RoundedCornerShape(4.dp)),
                    color = YukColors.Amber,
                    trackColor = YukColors.SurfaceElevated,
                )
            }

            needsDownload -> {
                val sizeLabel = PackManager.formatBytes(packState.coreSizeBytes.takeIf { it > 0L } ?: 74752L)
                Text(
                    text = "Data Inti Mesin Belum Terpasang ($sizeLabel)",
                    color = YukColors.TextPrimary,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Bold,
                )
                packState.coreError?.let { err ->
                    Text(
                        text = err,
                        color = YukColors.Rose,
                        fontSize = 11.sp,
                        lineHeight = 15.sp,
                    )
                }
                Button(
                    onClick = onRetry,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(44.dp),
                    shape = RoundedCornerShape(12.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = YukColors.Amber,
                        contentColor = YukColors.OnAmber,
                    ),
                ) {
                    Text(
                        text = if (packState.coreError != null) "Coba Unduh Ulang" else "Unduh Data Inti",
                        fontSize = 12.sp,
                        fontWeight = FontWeight.ExtraBold,
                    )
                }
            }

            hasUpdate -> {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = "Pembaruan Data Inti Tersedia",
                            color = YukColors.TextPrimary,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Bold,
                        )
                        Text(
                            text = "Ukuran ~${PackManager.formatBytes(packState.coreSizeBytes)}",
                            color = YukColors.TextMuted,
                            fontSize = 11.sp,
                        )
                    }
                    OutlinedButton(
                        onClick = onRetry,
                        modifier = Modifier.height(44.dp),
                        shape = RoundedCornerShape(10.dp),
                    ) {
                        Text(
                            text = "Perbarui",
                            color = YukColors.AmberSoft,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Bold,
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun MainMenuSecondaryButton(
    icon: ImageVector,
    iconTint: Color,
    label: String,
    onClick: () -> Unit,
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .height(52.dp)
            .clip(RoundedCornerShape(16.dp))
            .background(YukColors.SurfaceCard)
            .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(16.dp))
            .clickable(role = Role.Button, onClick = onClick)
            .padding(horizontal = 18.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.Center,
    ) {
        Icon(
            imageVector = icon,
            contentDescription = null,
            tint = iconTint,
            modifier = Modifier.size(19.dp),
        )
        Spacer(modifier = Modifier.size(10.dp))
        Text(
            text = label,
            color = YukColors.TextPrimary,
            fontSize = 14.sp,
            fontWeight = FontWeight.Bold,
        )
    }
}

@Composable
private fun PlayModeDialog(
    isOnlineMode: Boolean,
    onSelectNetworkMode: (Boolean) -> Unit,
    onHostClick: () -> Unit,
    onJoinClick: () -> Unit,
    onDismiss: () -> Unit,
) {
    Dialog(
        onDismissRequest = onDismiss,
        properties = DialogProperties(usePlatformDefaultWidth = false),
    ) {
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp)
                .widthIn(max = 390.dp),
            contentAlignment = Alignment.Center,
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(24.dp))
                    .background(YukColors.SurfaceCard)
                    .border(1.dp, YukColors.BorderStrong, RoundedCornerShape(24.dp))
                    .padding(20.dp),
                verticalArrangement = Arrangement.spacedBy(16.dp),
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column {
                        Text(
                            text = "MULAI BERMAIN",
                            color = YukColors.AmberSoft,
                            fontSize = 10.sp,
                            fontWeight = FontWeight.ExtraBold,
                            letterSpacing = 0.8.sp,
                        )
                        Text(
                            text = "Pilih Mode Koneksi",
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

                // Network Toggle: Lokal vs Online
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(16.dp))
                        .background(YukColors.SurfaceElevated)
                        .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(16.dp))
                        .padding(5.dp),
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    NetworkModeChip(
                        icon = Icons.Rounded.Wifi,
                        label = "Lokal",
                        selected = !isOnlineMode,
                        onClick = { onSelectNetworkMode(false) },
                        modifier = Modifier.weight(1f),
                    )
                    NetworkModeChip(
                        icon = Icons.Rounded.Public,
                        label = "Online",
                        selected = isOnlineMode,
                        onClick = { onSelectNetworkMode(true) },
                        modifier = Modifier.weight(1f),
                    )
                }

                // Host & Join Cards + Disabled Frosted "Segera Hadir" Overlay for Online
                Box(modifier = Modifier.fillMaxWidth()) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .alpha(if (isOnlineMode) 0.35f else 1f),
                        verticalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        PlayActionOptionCard(
                            icon = Icons.Rounded.WifiTethering,
                            accent = YukColors.Amber,
                            accentFg = YukColors.OnAmber,
                            title = "Buat Room (Host)",
                            subtitle = "Pilih game & atur permainan",
                            enabled = !isOnlineMode,
                            onClick = onHostClick,
                        )
                        PlayActionOptionCard(
                            icon = Icons.Rounded.Smartphone,
                            accent = YukColors.Emerald,
                            accentFg = YukColors.OnEmerald,
                            title = "Gabung Room",
                            subtitle = "Masuk ke room teman di sekitar",
                            enabled = !isOnlineMode,
                            onClick = onJoinClick,
                        )
                    }

                    if (isOnlineMode) {
                        Column(
                            modifier = Modifier
                                .matchParentSize()
                                .clip(RoundedCornerShape(16.dp))
                                .background(YukColors.BgDeep.copy(alpha = 0.88f))
                                .border(1.dp, YukColors.BorderStrong, RoundedCornerShape(16.dp))
                                .padding(16.dp),
                            horizontalAlignment = Alignment.CenterHorizontally,
                            verticalArrangement = Arrangement.Center,
                        ) {
                            YukPillTag(
                                text = "Segera Hadir",
                                bgColor = YukColors.Amber,
                                textColor = YukColors.OnAmber,
                            )
                            Spacer(modifier = Modifier.height(8.dp))
                            Text(
                                text = "Mode bermain jarak jauh via internet sedang disiapkan.",
                                color = YukColors.TextPrimary,
                                fontSize = 12.sp,
                                fontWeight = FontWeight.Medium,
                                textAlign = TextAlign.Center,
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun NetworkModeChip(
    icon: ImageVector,
    label: String,
    selected: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    Row(
        modifier = modifier
            .height(44.dp)
            .clip(RoundedCornerShape(12.dp))
            .background(if (selected) YukColors.Amber else Color.Transparent)
            .clickable(role = Role.RadioButton, onClick = onClick)
            .padding(horizontal = 10.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.Center,
    ) {
        Icon(
            imageVector = icon,
            contentDescription = null,
            tint = if (selected) YukColors.OnAmber else YukColors.TextMuted,
            modifier = Modifier.size(16.dp),
        )
        Spacer(modifier = Modifier.size(6.dp))
        Text(
            text = label,
            color = if (selected) YukColors.OnAmber else YukColors.TextMuted,
            fontSize = 13.sp,
            fontWeight = FontWeight.ExtraBold,
        )
    }
}

@Composable
private fun PlayActionOptionCard(
    icon: ImageVector,
    accent: Color,
    accentFg: Color,
    title: String,
    subtitle: String,
    enabled: Boolean,
    onClick: () -> Unit,
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .defaultMinSize(minHeight = 72.dp)
            .clip(RoundedCornerShape(16.dp))
            .background(accent.copy(alpha = 0.14f))
            .border(1.dp, accent.copy(alpha = 0.35f), RoundedCornerShape(16.dp))
            .clickable(enabled = enabled, role = Role.Button, onClick = onClick)
            .padding(14.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Box(
            modifier = Modifier
                .size(42.dp)
                .clip(RoundedCornerShape(12.dp))
                .background(accent),
            contentAlignment = Alignment.Center,
        ) {
            Icon(
                imageVector = icon,
                contentDescription = null,
                tint = accentFg,
                modifier = Modifier.size(21.dp),
            )
        }
        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Text(
                text = title,
                color = YukColors.TextPrimary,
                fontSize = 14.sp,
                fontWeight = FontWeight.ExtraBold,
            )
            Text(
                text = subtitle,
                color = YukColors.TextSecondary,
                fontSize = 11.sp,
            )
        }
        Icon(
            imageVector = Icons.Rounded.ChevronRight,
            contentDescription = null,
            tint = accent,
            modifier = Modifier.size(20.dp),
        )
    }
}

@Composable
private fun JoinRoomDialog(
    playerNameInput: String,
    onPlayerNameChange: (String) -> Unit,
    recentHosts: List<String>,
    hostInput: String,
    onHostInputChange: (String) -> Unit,
    roomCodeInput: String,
    onRoomCodeChange: (String) -> Unit,
    joinAsStage: Boolean,
    onToggleStage: () -> Unit,
    errorMsg: String?,
    onSelectRecentHost: (String) -> Unit,
    onOpenQrScanner: () -> Unit,
    onSubmitJoin: () -> Unit,
    onDismiss: () -> Unit,
) {
    Dialog(
        onDismissRequest = onDismiss,
        properties = DialogProperties(usePlatformDefaultWidth = false),
    ) {
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 18.dp, vertical = 16.dp)
                .widthIn(max = 400.dp),
            contentAlignment = Alignment.Center,
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(24.dp))
                    .background(YukColors.SurfaceCard)
                    .border(1.dp, YukColors.BorderStrong, RoundedCornerShape(24.dp))
                    .imePadding()
                    .verticalScroll(rememberScrollState())
                    .padding(20.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp),
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column {
                        Text(
                            text = "HOTSPOT / WI-FI LOKAL",
                            color = YukColors.Emerald,
                            fontSize = 10.sp,
                            fontWeight = FontWeight.ExtraBold,
                            letterSpacing = 0.8.sp,
                        )
                        Text(
                            text = "Gabung Room",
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

                // Player Name Field
                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text(
                        text = "NAMA PEMAIN",
                        color = YukColors.TextMuted,
                        fontSize = 11.sp,
                        fontWeight = FontWeight.Bold,
                        letterSpacing = 0.6.sp,
                    )
                    OutlinedTextField(
                        value = playerNameInput,
                        onValueChange = onPlayerNameChange,
                        placeholder = { Text("Masukkan namamu...", fontSize = 13.sp) },
                        singleLine = true,
                        keyboardOptions = KeyboardOptions(
                            capitalization = KeyboardCapitalization.Words,
                            imeAction = ImeAction.Next,
                        ),
                        colors = yukMainTextFieldColors(),
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier.fillMaxWidth(),
                    )
                }

                // Local Network Room Discovery: Disabled & Flagged "Segera Hadir" (No mock rooms)
                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text(
                            text = "ROOM DI JARINGAN LOKAL",
                            color = YukColors.TextMuted,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold,
                            letterSpacing = 0.6.sp,
                        )
                        YukPillTag(
                            text = "Segera Hadir",
                            bgColor = YukColors.SurfaceElevated,
                            textColor = YukColors.TextMuted,
                        )
                    }
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .alpha(0.7f)
                            .clip(RoundedCornerShape(14.dp))
                            .background(YukColors.SurfaceElevated)
                            .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(14.dp))
                            .padding(12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        Box(
                            modifier = Modifier
                                .size(36.dp)
                                .clip(RoundedCornerShape(10.dp))
                                .background(YukColors.BgDeep),
                            contentAlignment = Alignment.Center,
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.Wifi,
                                contentDescription = null,
                                tint = YukColors.TextMuted,
                                modifier = Modifier.size(18.dp),
                            )
                        }
                        Text(
                            text = "Pemindaian room otomatis sedang disiapkan. Gunakan Host Terakhir, Scan QR, atau IP manual di bawah.",
                            color = YukColors.TextMuted,
                            fontSize = 11.sp,
                            lineHeight = 16.sp,
                            modifier = Modifier.weight(1f),
                        )
                    }
                }

                // Real Recent Hosts (if available)
                if (recentHosts.isNotEmpty()) {
                    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.History,
                                contentDescription = null,
                                tint = YukColors.TextMuted,
                                modifier = Modifier.size(14.dp),
                            )
                            Text(
                                text = "HOST TERAKHIR",
                                color = YukColors.TextMuted,
                                fontSize = 11.sp,
                                fontWeight = FontWeight.Bold,
                                letterSpacing = 0.6.sp,
                            )
                        }

                        recentHosts.forEach { savedUrl ->
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .defaultMinSize(minHeight = 48.dp)
                                    .clip(RoundedCornerShape(14.dp))
                                    .background(YukColors.SurfaceElevated)
                                    .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(14.dp))
                                    .clickable { onSelectRecentHost(savedUrl) }
                                    .padding(horizontal = 12.dp, vertical = 10.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.SpaceBetween,
                            ) {
                                Text(
                                    text = savedUrl,
                                    color = YukColors.TextPrimary,
                                    fontSize = 12.sp,
                                    fontFamily = FontFamily.Monospace,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                    modifier = Modifier.weight(1f),
                                )
                                Spacer(modifier = Modifier.size(8.dp))
                                YukPillTag(
                                    text = "Gabung",
                                    bgColor = YukColors.Emerald,
                                    textColor = YukColors.OnEmerald,
                                )
                            }
                        }
                    }
                }

                HorizontalDivider(color = YukColors.BorderSubtle, thickness = 1.dp)

                // Manual IP + QR Button + Optional Room Code + Stage Mode
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(
                        text = "ATAU ALAMAT IP HOST",
                        color = YukColors.TextMuted,
                        fontSize = 11.sp,
                        fontWeight = FontWeight.Bold,
                        letterSpacing = 0.6.sp,
                    )
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        OutlinedTextField(
                            value = hostInput,
                            onValueChange = onHostInputChange,
                            placeholder = { Text("192.168.43.1", fontSize = 13.sp) },
                            singleLine = true,
                            keyboardOptions = KeyboardOptions(imeAction = ImeAction.Next),
                            colors = yukMainTextFieldColors(),
                            shape = RoundedCornerShape(14.dp),
                            modifier = Modifier.weight(1f),
                        )
                        IconButton(
                            onClick = onOpenQrScanner,
                            modifier = Modifier
                                .size(54.dp)
                                .clip(RoundedCornerShape(14.dp))
                                .background(YukColors.Amber.copy(alpha = 0.16f))
                                .border(1.dp, YukColors.Amber.copy(alpha = 0.4f), RoundedCornerShape(14.dp)),
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.QrCodeScanner,
                                contentDescription = "Scan QR Host",
                                tint = YukColors.AmberSoft,
                                modifier = Modifier.size(22.dp),
                            )
                        }
                    }

                    OutlinedTextField(
                        value = roomCodeInput,
                        onValueChange = onRoomCodeChange,
                        label = { Text("Kode Ruang (Opsional)", fontSize = 12.sp) },
                        placeholder = { Text("Mis. ABC123", fontSize = 13.sp) },
                        singleLine = true,
                        keyboardOptions = KeyboardOptions(
                            capitalization = KeyboardCapitalization.Characters,
                            imeAction = ImeAction.Done,
                        ),
                        colors = yukMainTextFieldColors(),
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier.fillMaxWidth(),
                    )

                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .defaultMinSize(minHeight = 48.dp)
                            .clip(RoundedCornerShape(12.dp))
                            .background(YukColors.SurfaceElevated)
                            .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(12.dp))
                            .clickable(role = Role.Switch, onClick = onToggleStage)
                            .padding(horizontal = 12.dp, vertical = 8.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween,
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            modifier = Modifier.weight(1f),
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.Tv,
                                contentDescription = null,
                                tint = if (joinAsStage) YukColors.AmberSoft else YukColors.TextMuted,
                                modifier = Modifier.size(18.dp),
                            )
                            Text(
                                text = "Gabung sebagai Layar Panggung (TV)",
                                color = YukColors.TextPrimary,
                                fontSize = 12.sp,
                                fontWeight = FontWeight.SemiBold,
                            )
                        }
                        Switch(
                            checked = joinAsStage,
                            onCheckedChange = { onToggleStage() },
                            colors = SwitchDefaults.colors(
                                checkedThumbColor = YukColors.OnAmber,
                                checkedTrackColor = YukColors.Amber,
                                uncheckedThumbColor = YukColors.TextPrimary,
                                uncheckedTrackColor = YukColors.BgDeep,
                                uncheckedBorderColor = YukColors.BorderStrong,
                            ),
                        )
                    }
                }

                errorMsg?.let { err ->
                    StatusBanner(text = err, isError = true)
                }

                Button(
                    onClick = onSubmitJoin,
                    enabled = hostInput.isNotBlank(),
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(50.dp),
                    shape = RoundedCornerShape(14.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = YukColors.Emerald,
                        contentColor = YukColors.OnEmerald,
                        disabledContainerColor = YukColors.SurfaceElevated,
                        disabledContentColor = YukColors.TextMuted,
                    ),
                ) {
                    Icon(
                        imageVector = Icons.Rounded.ArrowForward,
                        contentDescription = null,
                        modifier = Modifier.size(17.dp),
                    )
                    Spacer(modifier = Modifier.size(6.dp))
                    Text(
                        text = "Gabung via IP",
                        fontSize = 14.sp,
                        fontWeight = FontWeight.ExtraBold,
                    )
                }
            }
        }
    }
}

@Composable
private fun QrScannerDialog(
    onQrDetected: (String) -> Unit,
    onDismiss: () -> Unit,
) {
    val context = LocalContext.current
    val lifecycleOwner = LocalLifecycleOwner.current
    val delivered = remember { AtomicBoolean(false) }
    var scannerError by remember { mutableStateOf<String?>(null) }

    Dialog(
        onDismissRequest = onDismiss,
        properties = DialogProperties(usePlatformDefaultWidth = false),
    ) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(Color.Black),
        ) {
            val previewView = remember {
                PreviewView(context).apply {
                    layoutParams = ViewGroup.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT,
                        ViewGroup.LayoutParams.MATCH_PARENT,
                    )
                    scaleType = PreviewView.ScaleType.FILL_CENTER
                }
            }

            DisposableEffect(lifecycleOwner) {
                val cameraExecutor = Executors.newSingleThreadExecutor()
                val reader = MultiFormatReader().apply {
                    setHints(
                        mapOf(
                            DecodeHintType.POSSIBLE_FORMATS to listOf(BarcodeFormat.QR_CODE),
                            DecodeHintType.TRY_HARDER to true,
                        ),
                    )
                }
                val cameraProviderFuture = ProcessCameraProvider.getInstance(context)
                val mainExecutor = ContextCompat.getMainExecutor(context)

                cameraProviderFuture.addListener(
                    {
                        runCatching {
                            val cameraProvider = cameraProviderFuture.get()
                            val preview = Preview.Builder().build().also {
                                it.surfaceProvider = previewView.surfaceProvider
                            }
                            val analysis = ImageAnalysis.Builder()
                                .setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST)
                                .build()
                            analysis.setAnalyzer(cameraExecutor) { image ->
                                decodeQrFromImage(reader, image)?.let { text ->
                                    if (delivered.compareAndSet(false, true)) {
                                        mainExecutor.execute { onQrDetected(text) }
                                    }
                                }
                            }
                            cameraProvider.unbindAll()
                            cameraProvider.bindToLifecycle(
                                lifecycleOwner,
                                CameraSelector.DEFAULT_BACK_CAMERA,
                                preview,
                                analysis,
                            )
                        }.onFailure { err ->
                            scannerError = err.message ?: "Kamera tidak dapat dibuka."
                        }
                    },
                    mainExecutor,
                )

                onDispose {
                    runCatching { cameraProviderFuture.get().unbindAll() }
                    cameraExecutor.shutdown()
                }
            }

            AndroidView(
                factory = { previewView },
                modifier = Modifier.fillMaxSize(),
            )

            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .statusBarsPadding()
                    .navigationBarsPadding()
                    .padding(20.dp),
                verticalArrangement = Arrangement.SpaceBetween,
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(14.dp))
                        .background(YukColors.QrScannerPillBg)
                        .border(1.dp, YukColors.BorderStrong, RoundedCornerShape(14.dp))
                        .padding(horizontal = 14.dp, vertical = 10.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = "Scan QR Undangan Host",
                        color = YukColors.TextPrimary,
                        fontSize = 16.sp,
                        fontWeight = FontWeight.Bold,
                    )
                    IconButton(
                        onClick = onDismiss,
                        modifier = Modifier
                            .size(48.dp)
                            .clip(RoundedCornerShape(10.dp))
                            .background(YukColors.SurfaceCard),
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.Close,
                            contentDescription = "Tutup kamera",
                            tint = YukColors.TextPrimary,
                        )
                    }
                }

                Box(
                    modifier = Modifier
                        .size(240.dp)
                        .border(3.dp, Color(0xFFF59E0B), RoundedCornerShape(20.dp)),
                )

                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(14.dp))
                        .background(YukColors.QrScannerPillBg)
                        .border(1.dp, YukColors.BorderStrong, RoundedCornerShape(14.dp))
                        .padding(PaddingValues(horizontal = 16.dp, vertical = 12.dp)),
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    Text(
                        text = scannerError ?: "Arahkan kamera ke QR tab Pemain di HP Host.",
                        color = if (scannerError != null) YukColors.Rose else YukColors.TextPrimary,
                        fontSize = 13.sp,
                        textAlign = TextAlign.Center,
                        fontWeight = FontWeight.Medium,
                    )
                }
            }
        }
    }
}

private fun decodeQrFromImage(reader: MultiFormatReader, image: ImageProxy): String? {
    return try {
        val plane = image.planes.firstOrNull() ?: return null
        val buffer = plane.buffer
        val rowStride = plane.rowStride
        val pixelStride = plane.pixelStride
        val width = image.width
        val height = image.height
        val yBytes = ByteArray(width * height)

        if (pixelStride == 1 && rowStride == width && buffer.remaining() >= yBytes.size) {
            buffer.get(yBytes, 0, yBytes.size)
        } else {
            val rowData = ByteArray(rowStride)
            for (row in 0 until height) {
                val len = minOf(rowStride, buffer.remaining())
                if (len <= 0) break
                buffer.get(rowData, 0, len)
                if (pixelStride == 1) {
                    System.arraycopy(rowData, 0, yBytes, row * width, minOf(width, len))
                } else {
                    for (col in 0 until width) {
                        val idx = col * pixelStride
                        if (idx < len) {
                            yBytes[row * width + col] = rowData[idx]
                        }
                    }
                }
            }
        }

        val source = PlanarYUVLuminanceSource(
            yBytes,
            width,
            height,
            0,
            0,
            width,
            height,
            false,
        )
        val bitmap = BinaryBitmap(HybridBinarizer(source))
        reader.decodeWithState(bitmap)?.text?.takeIf { it.isNotBlank() }
    } catch (_: Throwable) {
        null
    } finally {
        reader.reset()
        image.close()
    }
}
