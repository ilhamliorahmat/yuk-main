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
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import id.yukmain.host.client.NativeSessionController
import id.yukmain.host.network.ParsedClientTarget
import id.yukmain.host.server.LocalGameServer
import id.yukmain.host.service.HostRuntimeCoordinator
import id.yukmain.host.service.HostServerService
import id.yukmain.host.ui.ClientControlBar
import id.yukmain.host.ui.HostControlBar
import id.yukmain.host.ui.ModeChooserScreen
import id.yukmain.host.ui.NativeAboutScreen
import id.yukmain.host.ui.NativeAuthScreen
import id.yukmain.host.ui.NativeHubScreen
import id.yukmain.host.ui.NativeRoomShell
import id.yukmain.host.ui.NativeSettingsScreen
import id.yukmain.host.ui.QrShareSheet
import org.json.JSONArray

private enum class AppMode {
    PICKER,
    SETTINGS,
    ABOUT,
    HOST,
    CLIENT,
}

class MainActivity : ComponentActivity() {
    private val notificationPermissionLauncher =
        registerForActivityResult(
            ActivityResultContracts.RequestPermission(),
            ActivityResultCallback<Boolean> { _: Boolean -> Unit },
        )

    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge(
            statusBarStyle = SystemBarStyle.light(
                AndroidColor.rgb(209, 204, 220),
                AndroidColor.rgb(61, 44, 46),
            ),
            navigationBarStyle = SystemBarStyle.light(
                AndroidColor.rgb(245, 237, 240),
                AndroidColor.rgb(61, 44, 46),
            ),
        )
        super.onCreate(savedInstanceState)

        setContent {
            MaterialTheme(
                colorScheme = lightColorScheme(
                    background = Color(0xFFF5EDF0),
                    surface = Color(0xFFD1CCDC),
                    primary = Color(0xFF3D2C2E),
                    onPrimary = Color(0xFFF5EDF0),
                    onBackground = Color(0xFF3D2C2E),
                    onSurface = Color(0xFF3D2C2E),
                    secondary = Color(0xFF424C55),
                    onSecondary = Color(0xFFF5EDF0),
                    outline = Color(0xFF886F68),
                ),
            ) {
                YukMainRootScreen(
                    initialRecentHosts = loadRecentHosts(),
                    onSaveRecentHost = { saveRecentHost(it) },
                    onStartHost = {
                        requestNotificationPermissionIfNeeded()
                        startHostService(action = null)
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

    companion object {
        private const val CLIENT_PREFS_NAME = "yukmain_client_prefs"
        private const val KEY_RECENT_HOSTS = "recent_hosts"
    }
}

@Composable
private fun YukMainRootScreen(
    initialRecentHosts: List<String>,
    onSaveRecentHost: (String) -> List<String>,
    onStartHost: () -> Unit,
    onStopHost: () -> Unit,
    onStartHotspot: () -> Unit,
    onStopHotspot: () -> Unit,
    onRefreshIp: () -> Unit,
) {
    var mode by remember { mutableStateOf(AppMode.PICKER) }
    var recentHosts by remember { mutableStateOf(initialRecentHosts) }
    var clientTarget by remember { mutableStateOf<ParsedClientTarget?>(null) }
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
                    initialHostInput = pickerHostDraft,
                    initialError = pickerError,
                    onStartHostMode = {
                        pickerError = null
                        onStartHost()
                        mode = AppMode.HOST
                    },
                    onConnectClient = { target ->
                        onStopHost()
                        recentHosts = onSaveRecentHost(target.url)
                        pickerHostDraft = target.url
                        pickerError = null
                        clientTarget = target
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
                    onStartHotspot = onStartHotspot,
                    onStopHotspot = onStopHotspot,
                    onRefreshIp = onRefreshIp,
                    onRetryStartHost = onStartHost,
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
private fun HostModeScreen(
    onStartHotspot: () -> Unit,
    onStopHotspot: () -> Unit,
    onRefreshIp: () -> Unit,
    onRetryStartHost: () -> Unit,
    onSwitchMode: () -> Unit,
) {
    val context = LocalContext.current
    val uiState by HostRuntimeCoordinator.state.collectAsState()
    var showQrSheet by remember { mutableStateOf(false) }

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
            .background(Color(0xFFF5EDF0))
            .navigationBarsPadding(),
    ) {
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

        HorizontalDivider(color = Color(0x55886F68), thickness = 1.dp)

        Box(
            modifier = Modifier
                .weight(1f)
                .fillMaxWidth()
                .background(Color(0xFFF5EDF0)),
        ) {
            if (uiState.isRunning) {
                NativePlayViewport(
                    baseUrl = "http://127.0.0.1:${LocalGameServer.DEFAULT_PORT}",
                    initialRoomCode = null,
                    initialIsStage = false,
                    onExitToPicker = onSwitchMode,
                )
            } else {
                Column(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(24.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.Center,
                ) {
                    if (uiState.startupError != null) {
                        Text(
                            text = "Server Lokal Gagal Dimulai",
                            color = Color(0xFF9F1239),
                            fontSize = 16.sp,
                            fontWeight = FontWeight.Bold,
                        )
                        Spacer(modifier = Modifier.height(8.dp))
                        Text(
                            text = uiState.startupError ?: "",
                            color = Color(0xFF424C55),
                            fontSize = 13.sp,
                            textAlign = TextAlign.Center,
                        )
                        Spacer(modifier = Modifier.height(16.dp))
                        Button(
                            onClick = onRetryStartHost,
                            colors = ButtonDefaults.buttonColors(
                                containerColor = Color(0xFF3D2C2E),
                                contentColor = Color(0xFFF5EDF0),
                            ),
                        ) {
                            Text("Coba Nyalakan Ulang", fontWeight = FontWeight.Bold)
                        }
                    } else {
                        CircularProgressIndicator(
                            modifier = Modifier.size(34.dp),
                            color = Color(0xFF3D2C2E),
                        )
                        Spacer(modifier = Modifier.height(14.dp))
                        Text(
                            text = "Menyalakan server LAN Yuk Main...",
                            color = Color(0xFF3D2C2E),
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
    onSwitchMode: (String?) -> Unit,
) {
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
            .background(Color(0xFFF5EDF0))
            .navigationBarsPadding(),
    ) {
        ClientControlBar(
            hostLabel = target.displayLabel,
            roomCode = target.roomCode,
            onReload = { controller.refreshNow() },
            onSwitchHost = { onSwitchMode(null) },
        )

        HorizontalDivider(color = Color(0x55886F68), thickness = 1.dp)

        Box(
            modifier = Modifier
                .weight(1f)
                .fillMaxWidth()
                .background(Color(0xFFF5EDF0)),
        ) {
            NativePlayBody(
                controller = controller,
                initialRoomCode = target.roomCode,
                initialIsStage = target.isStage,
                onExitToPicker = { onSwitchMode(null) },
            )
        }
    }
}

@Composable
private fun NativePlayViewport(
    baseUrl: String,
    initialRoomCode: String?,
    initialIsStage: Boolean,
    onExitToPicker: () -> Unit,
) {
    val context = LocalContext.current
    val controller = remember(baseUrl, initialRoomCode, initialIsStage) {
        NativeSessionController(
            context = context,
            baseUrl = baseUrl,
            initialRoomCode = initialRoomCode,
            initialIsStage = initialIsStage,
        )
    }
    DisposableEffect(controller) {
        onDispose { controller.close() }
    }

    NativePlayBody(
        controller = controller,
        initialRoomCode = initialRoomCode,
        initialIsStage = initialIsStage,
        onExitToPicker = onExitToPicker,
    )
}

@Composable
private fun NativePlayBody(
    controller: NativeSessionController,
    initialRoomCode: String?,
    initialIsStage: Boolean,
    onExitToPicker: () -> Unit,
) {
    val uiState by controller.state.collectAsState()

    when {
        uiState.isConnectingServer -> {
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(24.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.Center,
            ) {
                CircularProgressIndicator(modifier = Modifier.size(34.dp), color = Color(0xFF3D2C2E))
                Spacer(modifier = Modifier.height(14.dp))
                Text(
                    text = "Menghubungkan ke Yuk Main LAN...",
                    color = Color(0xFF3D2C2E),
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
                    color = Color(0xFF9F1239),
                    fontSize = 17.sp,
                    fontWeight = FontWeight.Bold,
                    textAlign = TextAlign.Center,
                )
                Spacer(modifier = Modifier.height(8.dp))
                Text(
                    text = uiState.connectionError ?: "Pastikan HP ini berada di Wi-Fi atau Hotspot yang sama dengan Host.",
                    color = Color(0xFF424C55),
                    fontSize = 13.sp,
                    textAlign = TextAlign.Center,
                )
                Spacer(modifier = Modifier.height(18.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    OutlinedButton(onClick = onExitToPicker) {
                        Text("Ganti Host", color = Color(0xFF3D2C2E))
                    }
                    Button(
                        onClick = { controller.bootstrap() },
                        colors = ButtonDefaults.buttonColors(
                            containerColor = Color(0xFF3D2C2E),
                            contentColor = Color(0xFFF5EDF0),
                        ),
                    ) {
                        Text("Coba Lagi", fontWeight = FontWeight.Bold)
                    }
                }
            }
        }

        uiState.user == null -> {
            NativeAuthScreen(
                uiState = uiState,
                controller = controller,
                pendingRoomCode = initialRoomCode,
                pendingIsStage = initialIsStage,
            )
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
            )
        }
    }
}
