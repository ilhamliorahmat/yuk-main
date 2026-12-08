package id.yukmain.host

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color as AndroidColor
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.ActivityResultCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import id.yukmain.host.client.NativeSessionController
import id.yukmain.host.data.AppPreferencesStore
import id.yukmain.host.data.AppSettingsState
import id.yukmain.host.data.PackInstallStatus
import id.yukmain.host.data.PackManager
import id.yukmain.host.data.PackManagerState
import id.yukmain.host.network.ParsedClientTarget
import id.yukmain.host.server.LocalGameServer
import id.yukmain.host.service.HostRuntimeCoordinator
import id.yukmain.host.service.HostServerService
import kotlinx.coroutines.launch
import id.yukmain.host.ui.ClientControlBar
import id.yukmain.host.ui.DarkYukColors
import id.yukmain.host.ui.FirstLaunchDefaultsScreen
import id.yukmain.host.ui.HostControlBar
import id.yukmain.host.ui.LightYukColors
import id.yukmain.host.ui.LocalHapticEnabled
import id.yukmain.host.ui.LocalYukColors
import id.yukmain.host.ui.ModeChooserScreen
import id.yukmain.host.ui.NativeAboutScreen
import id.yukmain.host.ui.NativeAuthScreen
import id.yukmain.host.ui.NativeHubScreen
import id.yukmain.host.ui.NativeRoomShell
import id.yukmain.host.ui.NativeSettingsScreen
import id.yukmain.host.ui.QrShareSheet
import id.yukmain.host.ui.YukColors
import id.yukmain.host.ui.yukKawungBackground
import org.json.JSONArray

private enum class AppMode {
    PICKER,
    SETTINGS,
    ABOUT,
    HOST,
    CLIENT,
}

class MainActivity : ComponentActivity() {
    private val preferencesStore by lazy { AppPreferencesStore(applicationContext) }

    private val notificationPermissionLauncher =
        registerForActivityResult(
            ActivityResultContracts.RequestPermission(),
            ActivityResultCallback<Boolean> { _: Boolean -> Unit },
        )

    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge(
            statusBarStyle = SystemBarStyle.light(
                AndroidColor.rgb(246, 247, 251),
                AndroidColor.rgb(15, 19, 34),
            ),
            navigationBarStyle = SystemBarStyle.light(
                AndroidColor.rgb(246, 247, 251),
                AndroidColor.rgb(15, 19, 34),
            ),
        )
        super.onCreate(savedInstanceState)

        setContent {
            val settings by preferencesStore.state.collectAsState()
            val packManager = remember(applicationContext) { PackManager.getInstance(applicationContext) }
            val packState by packManager.state.collectAsState()
            val appScope = rememberCoroutineScope()
            val palette = if (settings.isDarkMode) DarkYukColors else LightYukColors

            LaunchedEffect(Unit) {
                packManager.autoBootstrapCoreOnStartup()
            }

            LaunchedEffect(settings.isDarkMode) {
                if (settings.isDarkMode) {
                    enableEdgeToEdge(
                        statusBarStyle = SystemBarStyle.dark(AndroidColor.rgb(15, 19, 34)),
                        navigationBarStyle = SystemBarStyle.dark(AndroidColor.rgb(15, 19, 34)),
                    )
                } else {
                    enableEdgeToEdge(
                        statusBarStyle = SystemBarStyle.light(
                            AndroidColor.rgb(246, 247, 251),
                            AndroidColor.rgb(15, 19, 34),
                        ),
                        navigationBarStyle = SystemBarStyle.light(
                            AndroidColor.rgb(246, 247, 251),
                            AndroidColor.rgb(15, 19, 34),
                        ),
                    )
                }
            }

            val colorScheme = if (settings.isDarkMode) {
                darkColorScheme(
                    background = palette.BgDeep,
                    surface = palette.SurfaceCard,
                    primary = palette.Amber,
                    onPrimary = palette.OnAmber,
                    onBackground = palette.TextPrimary,
                    onSurface = palette.TextPrimary,
                    secondary = palette.TextSecondary,
                    onSecondary = palette.BgDeep,
                    outline = palette.BorderStrong,
                )
            } else {
                lightColorScheme(
                    background = palette.BgDeep,
                    surface = palette.SurfaceCard,
                    primary = palette.Amber,
                    onPrimary = palette.OnAmber,
                    onBackground = palette.TextPrimary,
                    onSurface = palette.TextPrimary,
                    secondary = palette.TextSecondary,
                    onSecondary = palette.BgDeep,
                    outline = palette.BorderStrong,
                )
            }

            CompositionLocalProvider(
                LocalYukColors provides palette,
                LocalHapticEnabled provides settings.hapticEnabled,
            ) {
                MaterialTheme(colorScheme = colorScheme) {
                    if (!settings.hasCompletedOnboarding) {
                        FirstLaunchDefaultsScreen(
                            settings = settings,
                            onPreviewDarkMode = { dark -> preferencesStore.setDarkMode(dark) },
                            onCompleteOnboarding = { dark, nickname, keepScreenOn, hapticEnabled ->
                                preferencesStore.completeOnboarding(
                                    isDarkMode = dark,
                                    defaultNickname = nickname,
                                    keepScreenOn = keepScreenOn,
                                    hapticEnabled = hapticEnabled,
                                )
                            },
                        )
                    } else {
                        YukMainRootScreen(
                            settings = settings,
                            preferencesStore = preferencesStore,
                            packManager = packManager,
                            packState = packState,
                            onRetryCoreBootstrap = {
                                appScope.launch { packManager.retryCoreBootstrap() }
                            },
                            initialRecentHosts = loadRecentHosts(),
                            onSaveRecentHost = { saveRecentHost(it) },
                            onClearRecentHosts = { clearRecentHosts() },
                            onStartHost = {
                                requestNotificationPermissionIfNeeded()
                                startHostService(action = null)
                            },
                            onRetryBootHost = {
                                requestNotificationPermissionIfNeeded()
                                startHostService(action = HostServerService.ACTION_RETRY_BOOT)
                            },
                            onStopHost = {
                                stopHostService()
                            },
                            onStartHotspot = { startHostService(HostServerService.ACTION_START_HOTSPOT) },
                            onStopHotspot = { startHostService(HostServerService.ACTION_STOP_HOTSPOT) },
                            onRefreshIp = { startHostService(HostServerService.ACTION_REFRESH_IP) },
                        )
                    }
                }
            }
        }
    }

    override fun onResume() {
        super.onResume()
        HostRuntimeCoordinator.networkMonitor?.refreshNetworkIp()
    }

    private fun startHostService(action: String?) {
        val intent = Intent(this, HostServerService::class.java).apply {
            if (action != null) {
                this.action = action
            }
        }
        ContextCompat.startForegroundService(this, intent)
    }

    private fun stopHostService() {
        stopService(Intent(this, HostServerService::class.java))
    }

    private fun requestNotificationPermissionIfNeeded() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            val granted = ContextCompat.checkSelfPermission(
                this,
                Manifest.permission.POST_NOTIFICATIONS,
            ) == PackageManager.PERMISSION_GRANTED
            if (!granted) {
                notificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
            }
        }
    }

    private fun loadRecentHosts(): List<String> {
        val prefs = getSharedPreferences(CLIENT_PREFS_NAME, Context.MODE_PRIVATE)
        val raw = prefs.getString(KEY_RECENT_HOSTS, "[]") ?: "[]"
        return runCatching {
            val arr = JSONArray(raw)
            buildList {
                for (i in 0 until arr.length()) {
                    arr.optString(i).trim().takeIf { it.isNotEmpty() }?.let(::add)
                }
            }
        }.getOrDefault(emptyList())
    }

    private fun saveRecentHost(url: String): List<String> {
        val updated = (listOf(url) + loadRecentHosts().filterNot { it == url }).take(4)
        val arr = JSONArray()
        updated.forEach(arr::put)
        getSharedPreferences(CLIENT_PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_RECENT_HOSTS, arr.toString())
            .apply()
        return updated
    }

    private fun clearRecentHosts(): List<String> {
        getSharedPreferences(CLIENT_PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .remove(KEY_RECENT_HOSTS)
            .apply()
        return emptyList()
    }

    companion object {
        private const val CLIENT_PREFS_NAME = "yukmain_client_prefs"
        private const val KEY_RECENT_HOSTS = "recent_hosts"
    }
}

@Composable
private fun YukMainRootScreen(
    settings: AppSettingsState,
    preferencesStore: AppPreferencesStore,
    packManager: PackManager,
    packState: PackManagerState,
    onRetryCoreBootstrap: () -> Unit,
    initialRecentHosts: List<String>,
    onSaveRecentHost: (String) -> List<String>,
    onClearRecentHosts: () -> List<String>,
    onStartHost: () -> Unit,
    onRetryBootHost: () -> Unit,
    onStopHost: () -> Unit,
    onStartHotspot: () -> Unit,
    onStopHotspot: () -> Unit,
    onRefreshIp: () -> Unit,
) {
    val rootScope = rememberCoroutineScope()
    var mode by remember { mutableStateOf(AppMode.PICKER) }
    var recentHosts by remember { mutableStateOf(initialRecentHosts) }
    var clientTarget by remember { mutableStateOf<ParsedClientTarget?>(null) }
    var clientEnteredName by remember { mutableStateOf(settings.defaultNickname) }
    var pickerHostDraft by remember { mutableStateOf(initialRecentHosts.firstOrNull().orEmpty()) }
    var pickerError by remember { mutableStateOf<String?>(null) }

    AnimatedContent(
        targetState = mode,
        transitionSpec = {
            fadeIn(animationSpec = tween(200)) togetherWith fadeOut(animationSpec = tween(150))
        },
        label = "YukMainRootModeTransition",
    ) { currentMode ->
        when (currentMode) {
            AppMode.PICKER -> {
                ModeChooserScreen(
                    recentHosts = recentHosts,
                    defaultNickname = settings.defaultNickname,
                    isDarkMode = settings.isDarkMode,
                    initialHostInput = pickerHostDraft,
                    initialError = pickerError,
                    packState = packState,
                    onRetryCoreBootstrap = onRetryCoreBootstrap,
                    onToggleDarkMode = { preferencesStore.setDarkMode(!settings.isDarkMode) },
                    onStartHostMode = {
                        pickerError = null
                        onStartHost()
                        mode = AppMode.HOST
                    },
                    onConnectClient = { target, playerName ->
                        onStopHost()
                        recentHosts = onSaveRecentHost(target.url)
                        pickerHostDraft = target.url
                        pickerError = null
                        clientTarget = target
                        clientEnteredName = playerName?.takeIf { it.isNotBlank() } ?: settings.defaultNickname
                        mode = AppMode.CLIENT
                    },
                    onOpenSettings = {
                        pickerError = null
                        mode = AppMode.SETTINGS
                    },
                    onOpenAbout = {
                        pickerError = null
                        mode = AppMode.ABOUT
                    },
                )
            }

            AppMode.SETTINGS -> {
                NativeSettingsScreen(
                    settings = settings,
                    recentHostsCount = recentHosts.size,
                    packState = packState,
                    onSetDarkMode = { preferencesStore.setDarkMode(it) },
                    onSetDefaultNickname = { preferencesStore.setDefaultNickname(it) },
                    onSetKeepScreenOn = { preferencesStore.setKeepScreenOn(it) },
                    onSetHapticEnabled = { preferencesStore.setHapticEnabled(it) },
                    onClearRecentHosts = {
                        recentHosts = onClearRecentHosts()
                        pickerHostDraft = ""
                    },
                    onSetCustomPackBaseUrl = { url ->
                        preferencesStore.setCustomPackBaseUrl(url)
                        rootScope.launch { packManager.refreshManifest(force = true) }
                    },
                    onDownloadCore = { rootScope.launch { packManager.downloadCore() } },
                    onDownloadWebHost = { rootScope.launch { packManager.downloadWebHost() } },
                    onDeleteWebHost = { rootScope.launch { packManager.deleteWebHost() } },
                    onDownloadAllGames = { rootScope.launch { packManager.downloadAllMissingGames() } },
                    onRefreshManifest = { rootScope.launch { packManager.refreshManifest(force = true) } },
                    onClearAllPacks = { rootScope.launch { packManager.clearAllPacks() } },
                    onBack = { mode = AppMode.PICKER },
                )
            }

            AppMode.ABOUT -> {
                NativeAboutScreen(
                    onBack = { mode = AppMode.PICKER },
                )
            }

            AppMode.HOST -> {
                HostModeScreen(
                    keepScreenOn = settings.keepScreenOn,
                    defaultNickname = settings.defaultNickname,
                    isDarkMode = settings.isDarkMode,
                    onToggleDarkMode = { preferencesStore.setDarkMode(!settings.isDarkMode) },
                    onStartHotspot = onStartHotspot,
                    onStopHotspot = onStopHotspot,
                    onRefreshIp = onRefreshIp,
                    onRetryStartHost = onRetryBootHost,
                    onSwitchMode = {
                        onStopHost()
                        mode = AppMode.PICKER
                    },
                )
            }

            AppMode.CLIENT -> {
                val activeTarget = clientTarget
                if (activeTarget == null) {
                    mode = AppMode.PICKER
                } else {
                    ClientModeScreen(
                        target = activeTarget,
                        keepScreenOn = settings.keepScreenOn,
                        defaultNickname = clientEnteredName,
                        onSwitchMode = { err ->
                            pickerError = err
                            mode = AppMode.PICKER
                        },
                    )
                }
            }
        }
    }
}

@Composable
private fun KeepScreenOnEffect(enabled: Boolean) {
    val view = LocalView.current
    DisposableEffect(view, enabled) {
        view.keepScreenOn = enabled
        onDispose {
            view.keepScreenOn = false
        }
    }
}

@Composable
private fun HostModeScreen(
    keepScreenOn: Boolean,
    defaultNickname: String,
    isDarkMode: Boolean,
    onToggleDarkMode: () -> Unit,
    onStartHotspot: () -> Unit,
    onStopHotspot: () -> Unit,
    onRefreshIp: () -> Unit,
    onRetryStartHost: () -> Unit,
    onSwitchMode: () -> Unit,
) {
    KeepScreenOnEffect(enabled = keepScreenOn)

    val context = LocalContext.current
    val uiState by HostRuntimeCoordinator.state.collectAsState()
    val packManager = remember(context) { PackManager.getInstance(context) }
    val packState by packManager.state.collectAsState()
    val hostScope = rememberCoroutineScope()
    var showQrSheet by remember { mutableStateOf(false) }

    LaunchedEffect(uiState.missingCorePack, packState.coreReady, uiState.isRunning) {
        if (uiState.missingCorePack && !uiState.isRunning && packState.coreReady) {
            onRetryStartHost()
        }
    }

    val hotspotPerms = remember {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            arrayOf(Manifest.permission.NEARBY_WIFI_DEVICES)
        } else {
            arrayOf(Manifest.permission.ACCESS_FINE_LOCATION)
        }
    }

    val permissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestMultiplePermissions(),
    ) { result ->
        if (result.values.all { it }) {
            onStartHotspot()
        }
    }

    val controller = remember(uiState.isRunning) {
        if (!uiState.isRunning) null
        else NativeSessionController(
            context = context,
            baseUrl = "http://127.0.0.1:${LocalGameServer.DEFAULT_PORT}",
            initialRoomCode = null,
            initialIsStage = false,
        )
    }
    DisposableEffect(controller) {
        onDispose { controller?.close() }
    }

    val sessionState = controller?.state?.collectAsState()?.value

    BackHandler {
        if (showQrSheet) {
            showQrSheet = false
        } else {
            onSwitchMode()
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .yukKawungBackground()
            .navigationBarsPadding(),
    ) {
        if (sessionState?.snapshot != null) {
            HostControlBar(
                uiState = uiState,
                onToggleHotspot = {
                    if (uiState.hotspotCredentials != null) {
                        onStopHotspot()
                    } else {
                        val missing = hotspotPerms.any { perm ->
                            ContextCompat.checkSelfPermission(context, perm) != PackageManager.PERMISSION_GRANTED
                        }
                        if (missing) {
                            permissionLauncher.launch(hotspotPerms)
                        } else {
                            onStartHotspot()
                        }
                    }
                },
                onOpenQrSheet = { showQrSheet = true },
                onSwitchMode = onSwitchMode,
            )
            HorizontalDivider(color = YukColors.BorderSubtle, thickness = 1.dp)
        }

        Box(
            modifier = Modifier
                .weight(1f)
                .fillMaxWidth(),
        ) {
            if (uiState.isRunning && controller != null) {
                NativePlayBody(
                    controller = controller,
                    initialRoomCode = null,
                    initialIsStage = false,
                    defaultNickname = defaultNickname,
                    isHostMode = true,
                    isDarkMode = isDarkMode,
                    onToggleDarkMode = onToggleDarkMode,
                    onExitToPicker = onSwitchMode,
                )
            } else {
                val downloadingCore = packState.isBootstrappingCore || packState.coreStatus == PackInstallStatus.DOWNLOADING
                Column(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(24.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.Center,
                ) {
                    if (uiState.startupError != null && uiState.missingCorePack) {
                        Text(
                            text = if (downloadingCore) "Mengunduh Data Inti Mesin" else "Data Inti Mesin Belum Tersedia",
                            color = if (downloadingCore) YukColors.AmberSoft else YukColors.Rose,
                            fontSize = 17.sp,
                            fontWeight = FontWeight.Bold,
                            textAlign = TextAlign.Center,
                        )
                        Spacer(modifier = Modifier.height(8.dp))
                        Text(
                            text = packState.coreError ?: uiState.startupError ?: "",
                            color = YukColors.TextSecondary,
                            fontSize = 13.sp,
                            textAlign = TextAlign.Center,
                        )
                        if (downloadingCore) {
                            Spacer(modifier = Modifier.height(14.dp))
                            LinearProgressIndicator(
                                progress = { packState.coreProgress ?: 0f },
                                modifier = Modifier
                                    .fillMaxWidth(0.75f)
                                    .height(6.dp),
                                color = YukColors.Amber,
                                trackColor = YukColors.SurfaceElevated,
                            )
                            Spacer(modifier = Modifier.height(6.dp))
                            Text(
                                text = "${((packState.coreProgress ?: 0f) * 100).toInt()}%",
                                color = YukColors.AmberSoft,
                                fontSize = 12.sp,
                                fontWeight = FontWeight.Bold,
                            )
                        }
                        Spacer(modifier = Modifier.height(18.dp))
                        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            OutlinedButton(
                                onClick = onSwitchMode,
                                modifier = Modifier.height(48.dp),
                            ) {
                                Text("Menu Utama", color = YukColors.TextPrimary)
                            }
                            Button(
                                onClick = {
                                    hostScope.launch {
                                        if (packManager.retryCoreBootstrap()) {
                                            onRetryStartHost()
                                        }
                                    }
                                },
                                enabled = !downloadingCore,
                                modifier = Modifier.height(48.dp),
                                colors = ButtonDefaults.buttonColors(
                                    containerColor = YukColors.Amber,
                                    contentColor = YukColors.OnAmber,
                                ),
                            ) {
                                Text(
                                    text = if (downloadingCore) "Mengunduh..." else "Unduh Data Inti (~${PackManager.formatBytes(packState.coreSizeBytes.takeIf { it > 0L } ?: 74752L)})",
                                    fontWeight = FontWeight.Bold,
                                )
                            }
                        }
                    } else if (uiState.startupError != null) {
                        Text(
                            text = "Server Lokal Gagal Dimulai",
                            color = YukColors.Rose,
                            fontSize = 16.sp,
                            fontWeight = FontWeight.Bold,
                        )
                        Spacer(modifier = Modifier.height(8.dp))
                        Text(
                            text = uiState.startupError ?: "",
                            color = YukColors.TextSecondary,
                            fontSize = 13.sp,
                            textAlign = TextAlign.Center,
                        )
                        Spacer(modifier = Modifier.height(16.dp))
                        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            OutlinedButton(onClick = onSwitchMode) {
                                Text("Menu Utama", color = YukColors.TextPrimary)
                            }
                            Button(
                                onClick = onRetryStartHost,
                                colors = ButtonDefaults.buttonColors(
                                    containerColor = YukColors.Amber,
                                    contentColor = YukColors.OnAmber,
                                ),
                            ) {
                                Text("Coba Nyalakan Ulang", fontWeight = FontWeight.Bold)
                            }
                        }
                    } else {
                        CircularProgressIndicator(
                            modifier = Modifier.size(34.dp),
                            color = YukColors.Amber,
                        )
                        Spacer(modifier = Modifier.height(14.dp))
                        Text(
                            text = "Menyiapkan server LAN Yuk Main...",
                            color = YukColors.TextPrimary,
                            fontSize = 14.sp,
                            fontWeight = FontWeight.SemiBold,
                        )
                    }
                }
            }
        }
    }

    if (showQrSheet) {
        QrShareSheet(
            lanUrl = uiState.lanUrl,
            activeRoomCode = uiState.activeRoomCode,
            hotspotCredentials = uiState.hotspotCredentials,
            onRefreshIp = onRefreshIp,
            onDismiss = { showQrSheet = false },
        )
    }
}

@Composable
private fun ClientModeScreen(
    target: ParsedClientTarget,
    keepScreenOn: Boolean,
    defaultNickname: String,
    onSwitchMode: (String?) -> Unit,
) {
    KeepScreenOnEffect(enabled = keepScreenOn)

    val context = LocalContext.current
    val controller = remember(target.apiBaseUrl, target.roomCode, target.isStage) {
        NativeSessionController(
            context = context,
            baseUrl = target.apiBaseUrl,
            initialRoomCode = target.roomCode,
            initialIsStage = target.isStage,
        )
    }
    DisposableEffect(controller) {
        onDispose { controller.close() }
    }

    BackHandler {
        onSwitchMode(null)
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .yukKawungBackground()
            .navigationBarsPadding(),
    ) {
        ClientControlBar(
            hostLabel = target.displayLabel,
            roomCode = target.roomCode,
            onReload = { controller.refreshNow() },
            onSwitchHost = { onSwitchMode(null) },
        )

        HorizontalDivider(color = YukColors.BorderSubtle, thickness = 1.dp)

        Box(
            modifier = Modifier
                .weight(1f)
                .fillMaxWidth(),
        ) {
            NativePlayBody(
                controller = controller,
                initialRoomCode = target.roomCode,
                initialIsStage = target.isStage,
                defaultNickname = defaultNickname,
                isHostMode = false,
                isDarkMode = YukColors.isDark,
                onToggleDarkMode = {},
                onExitToPicker = { onSwitchMode(null) },
            )
        }
    }
}

@Composable
private fun NativePlayBody(
    controller: NativeSessionController,
    initialRoomCode: String?,
    initialIsStage: Boolean,
    defaultNickname: String,
    isHostMode: Boolean,
    isDarkMode: Boolean,
    onToggleDarkMode: () -> Unit,
    onExitToPicker: () -> Unit,
) {
    val uiState by controller.state.collectAsState()
    var autoAuthAttempted by remember(controller) { mutableStateOf(false) }

    // Streamline prototype flow: Host automatically enters catalog using defaultNickname (or "Host"),
    // and Clients who provided a nickname in the Join dialog skip the manual auth step.
    LaunchedEffect(
        uiState.serverReachable,
        uiState.user,
        uiState.authPending,
        uiState.authError,
        isHostMode,
        defaultNickname,
    ) {
        if (!autoAuthAttempted &&
            uiState.serverReachable &&
            uiState.user == null &&
            !uiState.authPending &&
            uiState.authError == null
        ) {
            val cleanName = defaultNickname.trim()
            if (isHostMode) {
                autoAuthAttempted = true
                controller.guestLogin(cleanName.ifBlank { "Host" })
            } else if (cleanName.length >= 2) {
                autoAuthAttempted = true
                controller.guestLogin(cleanName)
            }
        }
    }

    when {
        uiState.isConnectingServer -> {
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(24.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.Center,
            ) {
                CircularProgressIndicator(modifier = Modifier.size(34.dp), color = YukColors.Amber)
                Spacer(modifier = Modifier.height(14.dp))
                Text(
                    text = "Menghubungkan ke Yuk Main LAN...",
                    color = YukColors.TextPrimary,
                    fontSize = 14.sp,
                    fontWeight = FontWeight.SemiBold,
                )
            }
        }

        !uiState.serverReachable -> {
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(24.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.Center,
            ) {
                Text(
                    text = "Tidak Dapat Terhubung ke Host",
                    color = YukColors.Rose,
                    fontSize = 17.sp,
                    fontWeight = FontWeight.Bold,
                    textAlign = TextAlign.Center,
                )
                Spacer(modifier = Modifier.height(8.dp))
                Text(
                    text = uiState.connectionError ?: "Pastikan HP ini berada di Wi-Fi atau Hotspot yang sama dengan Host.",
                    color = YukColors.TextSecondary,
                    fontSize = 13.sp,
                    textAlign = TextAlign.Center,
                )
                Spacer(modifier = Modifier.height(18.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    OutlinedButton(onClick = onExitToPicker) {
                        Text("Ganti Host", color = YukColors.TextPrimary)
                    }
                    Button(
                        onClick = { controller.bootstrap() },
                        colors = ButtonDefaults.buttonColors(
                            containerColor = YukColors.Amber,
                            contentColor = YukColors.OnAmber,
                        ),
                    ) {
                        Text("Coba Lagi", fontWeight = FontWeight.Bold)
                    }
                }
            }
        }

        uiState.user == null -> {
            if (isHostMode && uiState.authPending) {
                Column(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(24.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.Center,
                ) {
                    CircularProgressIndicator(modifier = Modifier.size(34.dp), color = YukColors.Amber)
                    Spacer(modifier = Modifier.height(14.dp))
                    Text(
                        text = "Membuka katalog Host...",
                        color = YukColors.TextPrimary,
                        fontSize = 14.sp,
                        fontWeight = FontWeight.SemiBold,
                    )
                }
            } else {
                NativeAuthScreen(
                    uiState = uiState,
                    controller = controller,
                    pendingRoomCode = initialRoomCode,
                    pendingIsStage = initialIsStage,
                    defaultNickname = defaultNickname,
                )
            }
        }

        uiState.snapshot != null -> {
            NativeRoomShell(
                snapshot = uiState.snapshot!!,
                uiState = uiState,
                controller = controller,
            )
        }

        else -> {
            NativeHubScreen(
                user = uiState.user!!,
                uiState = uiState,
                controller = controller,
                isHostMode = isHostMode,
                isDarkMode = isDarkMode,
                onToggleDarkMode = onToggleDarkMode,
                onExitToMenu = onExitToPicker,
            )
        }
    }
}
