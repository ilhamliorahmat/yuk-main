package id.yukmain.host

import android.Manifest
import android.annotation.SuppressLint
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color as AndroidColor
import android.os.Build
import android.os.Bundle
import android.view.ViewGroup
import android.webkit.CookieManager
import android.webkit.WebChromeClient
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
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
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
import androidx.compose.material3.Text
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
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
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.content.ContextCompat
import id.yukmain.host.server.LocalGameServer
import id.yukmain.host.service.HostRuntimeCoordinator
import id.yukmain.host.service.HostServerService
import id.yukmain.host.ui.HostControlBar
import id.yukmain.host.ui.QrShareSheet

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge(
            statusBarStyle = SystemBarStyle.dark(AndroidColor.rgb(11, 16, 24)),
            navigationBarStyle = SystemBarStyle.dark(AndroidColor.rgb(11, 16, 24)),
        )
        super.onCreate(savedInstanceState)

        requestNotificationPermissionIfNeeded()
        startHostService(action = null)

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
                HostAppScreen(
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

    private fun requestNotificationPermissionIfNeeded() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            val granted = ContextCompat.checkSelfPermission(
                this,
                Manifest.permission.POST_NOTIFICATIONS,
            ) == PackageManager.PERMISSION_GRANTED
            if (!granted) {
                registerForActivityResult(ActivityResultContracts.RequestPermission()) {}.launch(
                    Manifest.permission.POST_NOTIFICATIONS
                )
            }
        }
    }
}

@SuppressLint("SetJavaScriptEnabled")
@Composable
private fun HostAppScreen(
    onStartHotspot: () -> Unit,
    onStopHotspot: () -> Unit,
    onRefreshIp: () -> Unit,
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
        contract = ActivityResultContracts.RequestMultiplePermissions()
    ) { result ->
        val allGranted = result.values.all { it }
        if (allGranted) {
            onStartHotspot()
        }
    }

    BackHandler(enabled = showQrSheet || (webViewRef?.canGoBack() == true)) {
        if (showQrSheet) {
            showQrSheet = false
        } else {
            webViewRef?.goBack()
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
        )

        HorizontalDivider(color = Color(0xFF1E293B), thickness = 1.dp)

        Box(
            modifier = Modifier
                .weight(1f)
                .fillMaxWidth()
                .background(Color(0xFF0B1018)),
        ) {
            if (uiState.isRunning) {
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
                                mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
                            }
                            webChromeClient = WebChromeClient()
                            webViewClient = object : WebViewClient() {
                                override fun shouldOverrideUrlLoading(
                                    view: WebView?,
                                    request: WebResourceRequest?,
                                ): Boolean {
                                    val host = request?.url?.host ?: return false
                                    return host != "127.0.0.1" && host != "localhost"
                                }
                            }
                            loadUrl("http://127.0.0.1:${LocalGameServer.DEFAULT_PORT}/")
                            webViewRef = this
                        }
                    },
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
                            onClick = {
                                ContextCompat.startForegroundService(
                                    context,
                                    Intent(context, HostServerService::class.java),
                                )
                            },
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
