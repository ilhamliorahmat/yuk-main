package id.yukmain.host

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color as AndroidColor
import android.os.Build
import android.os.Bundle
import android.view.ViewGroup
import android.webkit.CookieManager
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.ActivityResultCallback
import androidx.activity.result.contract.ActivityResultContracts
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
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.collectAsState
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.content.ContextCompat
import id.yukmain.host.network.ClientTargetParser
import id.yukmain.host.network.ParsedClientTarget
import id.yukmain.host.server.LocalGameServer
import id.yukmain.host.service.HostRuntimeCoordinator
import id.yukmain.host.service.HostServerService
import id.yukmain.host.ui.ClientControlBar
import id.yukmain.host.ui.HostControlBar
import id.yukmain.host.ui.ModeChooserScreen
import id.yukmain.host.ui.QrShareSheet
import org.json.JSONArray

private enum class AppMode {
    PICKER,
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
            statusBarStyle = SystemBarStyle.dark(AndroidColor.rgb(11, 16, 24)),
            navigationBarStyle = SystemBarStyle.dark(AndroidColor.rgb(11, 16, 24)),
        )
        super.onCreate(savedInstanceState)

        setContent {
            MaterialTheme(
                colorScheme = darkColorScheme(
                    background = Color(0xFF0B1018),
                    surface = Color(0xFF131A24),
                    primary = Color(0xFFF59E0B),
                    onPrimary = Color(0xFF0B1018),
                    onBackground = Color.White,
                    onSurface = Color.White,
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

    when (mode) {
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
    var webViewRef by remember { mutableStateOf<WebView?>(null) }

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
        when {
            showQrSheet -> showQrSheet = false
            webViewRef?.canGoBack() == true -> webViewRef?.goBack()
            else -> onSwitchMode()
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xFF0B1018))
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

        HorizontalDivider(color = Color(0xFF1E293B), thickness = 1.dp)

        Box(
            modifier = Modifier
                .weight(1f)
                .fillMaxWidth()
                .background(Color(0xFF0B1018)),
        ) {
            if (uiState.isRunning) {
                YukMainWebView(
                    targetUrl = "http://127.0.0.1:${LocalGameServer.DEFAULT_PORT}/",
                    allowedHost = "127.0.0.1",
                    onWebViewCreated = { webViewRef = it },
                    onMainFrameError = {},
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
                            color = Color(0xFFFCA5A5),
                            fontSize = 16.sp,
                            fontWeight = FontWeight.Bold,
                        )
                        Spacer(modifier = Modifier.height(8.dp))
                        Text(
                            text = uiState.startupError ?: "",
                            color = Color(0xFF94A3B8),
                            fontSize = 13.sp,
                            textAlign = TextAlign.Center,
                        )
                        Spacer(modifier = Modifier.height(16.dp))
                        Button(
                            onClick = onRetryStartHost,
                            colors = ButtonDefaults.buttonColors(
                                containerColor = Color(0xFFF59E0B),
                                contentColor = Color(0xFF0B1018),
                            ),
                        ) {
                            Text("Coba Nyalakan Ulang", fontWeight = FontWeight.Bold)
                        }
                    } else {
                        CircularProgressIndicator(
                            modifier = Modifier.size(34.dp),
                            color = Color(0xFFF59E0B),
                        )
                        Spacer(modifier = Modifier.height(14.dp))
                        Text(
                            text = "Menyalakan server Yuk Main lokal...",
                            color = Color(0xFFE2E8F0),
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
    var webViewRef by remember { mutableStateOf<WebView?>(null) }
    var connectionError by remember(target.url) { mutableStateOf<String?>(null) }

    BackHandler {
        if (connectionError == null && webViewRef?.canGoBack() == true) {
            webViewRef?.goBack()
        } else {
            onSwitchMode(null)
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xFF0B1018))
            .navigationBarsPadding(),
    ) {
        ClientControlBar(
            hostLabel = target.displayLabel,
            roomCode = target.roomCode,
            onReload = {
                connectionError = null
                webViewRef?.loadUrl(target.url)
            },
            onSwitchHost = { onSwitchMode(null) },
        )

        HorizontalDivider(color = Color(0xFF1E293B), thickness = 1.dp)

        Box(
            modifier = Modifier
                .weight(1f)
                .fillMaxWidth()
                .background(Color(0xFF0B1018)),
        ) {
            key(target.url) {
                YukMainWebView(
                    targetUrl = target.url,
                    allowedHost = target.host,
                    onWebViewCreated = { webViewRef = it },
                    onMainFrameError = { msg -> connectionError = msg },
                )
            }

            connectionError?.let { err ->
                Column(
                    modifier = Modifier
                        .fillMaxSize()
                        .background(Color(0xFF0B1018))
                        .padding(24.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.Center,
                ) {
                    Text(
                        text = "Tidak Dapat Terhubung ke Host",
                        color = Color(0xFFFCA5A5),
                        fontSize = 17.sp,
                        fontWeight = FontWeight.Bold,
                        textAlign = TextAlign.Center,
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    Text(
                        text = "Pastikan HP ini sudah tersambung ke Wi-Fi atau Hotspot yang sama dengan HP Host ($err).",
                        color = Color(0xFF94A3B8),
                        fontSize = 13.sp,
                        textAlign = TextAlign.Center,
                    )
                    Spacer(modifier = Modifier.height(18.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        OutlinedButton(onClick = { onSwitchMode(null) }) {
                            Text("Ganti Host", color = Color(0xFFE2E8F0))
                        }
                        Button(
                            onClick = {
                                connectionError = null
                                webViewRef?.loadUrl(target.url)
                            },
                            colors = ButtonDefaults.buttonColors(
                                containerColor = Color(0xFFF59E0B),
                                contentColor = Color(0xFF0B1018),
                            ),
                        ) {
                            Text("Coba Lagi", fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }
        }
    }
}

@SuppressLint("SetJavaScriptEnabled")
@Composable
private fun YukMainWebView(
    targetUrl: String,
    allowedHost: String,
    onWebViewCreated: (WebView) -> Unit,
    onMainFrameError: (String) -> Unit,
) {
    AndroidView(
        modifier = Modifier.fillMaxSize(),
        factory = { ctx ->
            WebView(ctx).apply {
                layoutParams = ViewGroup.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT,
                    ViewGroup.LayoutParams.MATCH_PARENT,
                )
                setBackgroundColor(AndroidColor.rgb(11, 16, 24))
                CookieManager.getInstance().setAcceptCookie(true)
                CookieManager.getInstance().setAcceptThirdPartyCookies(this, true)
                settings.apply {
                    javaScriptEnabled = true
                    domStorageEnabled = true
                    databaseEnabled = true
                    mediaPlaybackRequiresUserGesture = false
                    cacheMode = WebSettings.LOAD_DEFAULT
                    allowFileAccess = false
                    allowContentAccess = false
                    mixedContentMode = WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
                }
                webChromeClient = WebChromeClient()
                webViewClient = object : WebViewClient() {
                    override fun shouldOverrideUrlLoading(
                        view: WebView?,
                        request: WebResourceRequest?,
                    ): Boolean {
                        return !ClientTargetParser.isHostPermitted(request?.url?.host, allowedHost)
                    }

                    override fun onReceivedError(
                        view: WebView?,
                        request: WebResourceRequest?,
                        error: WebResourceError?,
                    ) {
                        if (request?.isForMainFrame == true) {
                            val desc = error?.description?.toString()?.takeIf { it.isNotBlank() }
                                ?: "Koneksi terputus"
                            onMainFrameError(desc)
                        }
                    }
                }
                loadUrl(targetUrl)
                onWebViewCreated(this)
            }
        },
    )
}
