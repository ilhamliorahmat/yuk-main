package id.yukmain.host.service

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.net.wifi.WifiManager
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import androidx.core.app.NotificationCompat
import id.yukmain.host.MainActivity
import id.yukmain.host.R
import id.yukmain.host.data.PackManager
import id.yukmain.host.data.YukMainDbHelper
import id.yukmain.host.engine.QuickJsEngineBridge
import id.yukmain.host.network.HotspotCredentials
import id.yukmain.host.network.NetworkMonitor
import id.yukmain.host.server.LocalGameServer
import id.yukmain.host.server.RoomRepository
import id.yukmain.host.server.WsConnectionHub
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.collectLatest
import kotlinx.coroutines.launch

data class HostServerUiState(
    val isRunning: Boolean = false,
    val lanIp: String = "127.0.0.1",
    val lanUrl: String = "http://127.0.0.1:8080",
    val activeRoomCode: String? = null,
    val onlinePlayerCount: Int = 0,
    val wsClientCount: Int = 0,
    val hotspotCredentials: HotspotCredentials? = null,
    val hotspotError: String? = null,
    val startupError: String? = null,
    val missingCorePack: Boolean = false,
)

object HostRuntimeCoordinator {
    private val _state = MutableStateFlow(HostServerUiState())
    val state: StateFlow<HostServerUiState> = _state.asStateFlow()

    @Volatile
    var networkMonitor: NetworkMonitor? = null

    fun update(transform: (HostServerUiState) -> HostServerUiState) {
        _state.value = transform(_state.value)
    }
}

class HostServerService : Service() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    private var wakeLock: PowerManager.WakeLock? = null
    private var wifiLock: WifiManager.WifiLock? = null

    private var dbHelper: YukMainDbHelper? = null
    private var engineBridge: QuickJsEngineBridge? = null
    private var wsHub: WsConnectionHub? = null
    private var repository: RoomRepository? = null
    private var server: LocalGameServer? = null
    private var networkMonitor: NetworkMonitor? = null

    override fun onCreate() {
        super.onCreate()
        createNotificationChannel()
        startForeground(NOTIFICATION_ID, buildNotification("Menyiapkan server lokal..."))
        acquireLocks()
        bootServerStack()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_START_HOTSPOT -> networkMonitor?.startLocalOnlyHotspot()
            ACTION_STOP_HOTSPOT -> networkMonitor?.stopLocalOnlyHotspot()
            ACTION_REFRESH_IP -> networkMonitor?.refreshNetworkIp()
            ACTION_RETRY_BOOT -> if (!HostRuntimeCoordinator.state.value.isRunning) {
                bootServerStack()
            }
            ACTION_STOP_SERVICE -> {
                stopSelf()
                return START_NOT_STICKY
            }
        }
        return START_STICKY
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onDestroy() {
        HostRuntimeCoordinator.update {
            it.copy(isRunning = false, missingCorePack = false, startupError = null)
        }
        HostRuntimeCoordinator.networkMonitor = null

        runCatching { server?.stop() }
        runCatching { networkMonitor?.stopMonitoring() }
        runCatching { engineBridge?.close() }
        runCatching { dbHelper?.close() }
        releaseLocks()
        scope.cancel()
        super.onDestroy()
    }

    private fun bootServerStack() {
        try {
            val packManager = PackManager.getInstance(this)
            val script = packManager.readEnginesScript()
                ?: throw MissingCorePackException("Data inti mesin permainan belum diunduh. Unduh Data Inti (~73 KB) untuk menyalakan mode Host.")
            val db = YukMainDbHelper(this)
            val bridge = QuickJsEngineBridge(script)
            val hub = WsConnectionHub()
            val repo = RoomRepository(dbHelper = db, engineBridge = bridge, wsHub = hub)
            val gameServer = LocalGameServer(
                packManager = packManager,
                dbHelper = db,
                roomRepository = repo,
                wsHub = hub,
                port = LocalGameServer.DEFAULT_PORT,
            )
            val monitor = NetworkMonitor(this, port = LocalGameServer.DEFAULT_PORT)

            dbHelper = db
            engineBridge = bridge
            wsHub = hub
            repository = repo
            server = gameServer
            networkMonitor = monitor
            HostRuntimeCoordinator.networkMonitor = monitor

            monitor.startMonitoring()
            gameServer.start()

            HostRuntimeCoordinator.update {
                it.copy(
                    isRunning = true,
                    lanIp = monitor.lanIp.value,
                    lanUrl = monitor.lanUrl.value,
                    startupError = null,
                    missingCorePack = false,
                )
            }

            observeTelemetry(monitor, repo, hub)
            updateNotification("Aktif di ${monitor.lanUrl.value}")
        } catch (m: MissingCorePackException) {
            HostRuntimeCoordinator.update {
                it.copy(
                    isRunning = false,
                    startupError = m.message,
                    missingCorePack = true,
                )
            }
            updateNotification("Menunggu unduhan data inti")
        } catch (t: Throwable) {
            HostRuntimeCoordinator.update {
                it.copy(
                    isRunning = false,
                    startupError = t.message ?: "Gagal menyalakan server lokal Yuk Main.",
                    missingCorePack = false,
                )
            }
            updateNotification("Gagal menyalakan server lokal")
        }
    }

    private fun observeTelemetry(
        monitor: NetworkMonitor,
        repo: RoomRepository,
        hub: WsConnectionHub,
    ) {
        scope.launch {
            monitor.lanIp.collectLatest { ip ->
                HostRuntimeCoordinator.update { it.copy(lanIp = ip) }
            }
        }
        scope.launch {
            monitor.lanUrl.collectLatest { url ->
                HostRuntimeCoordinator.update { it.copy(lanUrl = url) }
                updateNotification("Aktif di $url")
            }
        }
        scope.launch {
            monitor.hotspotCredentials.collectLatest { creds ->
                HostRuntimeCoordinator.update { it.copy(hotspotCredentials = creds) }
            }
        }
        scope.launch {
            monitor.hotspotError.collectLatest { err ->
                HostRuntimeCoordinator.update { it.copy(hotspotError = err) }
            }
        }
        scope.launch {
            repo.activeRoomCode.collectLatest { code ->
                HostRuntimeCoordinator.update { it.copy(activeRoomCode = code) }
            }
        }
        scope.launch {
            repo.onlinePlayerCount.collectLatest { count ->
                HostRuntimeCoordinator.update { it.copy(onlinePlayerCount = count) }
            }
        }
        scope.launch {
            hub.wsSessionCount.collectLatest { count ->
                HostRuntimeCoordinator.update { it.copy(wsClientCount = count) }
            }
        }
    }

    @Suppress("DEPRECATION")
    private fun acquireLocks() {
        val pm = getSystemService(Context.POWER_SERVICE) as PowerManager
        wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "yukmain:HostServerWake").apply {
            setReferenceCounted(false)
            acquire(6L * 60L * 60L * 1000L)
        }
        val wm = applicationContext.getSystemService(Context.WIFI_SERVICE) as WifiManager
        val lockMode = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            WifiManager.WIFI_MODE_FULL_LOW_LATENCY
        } else {
            WifiManager.WIFI_MODE_FULL_HIGH_PERF
        }
        wifiLock = wm.createWifiLock(lockMode, "yukmain:HostWifiLock").apply {
            setReferenceCounted(false)
            acquire()
        }
    }

    private fun releaseLocks() {
        runCatching {
            if (wakeLock?.isHeld == true) wakeLock?.release()
        }
        runCatching {
            if (wifiLock?.isHeld == true) wifiLock?.release()
        }
        wakeLock = null
        wifiLock = null
    }

    private fun createNotificationChannel() {
        val manager = getSystemService(NotificationManager::class.java)
        val channel = NotificationChannel(
            CHANNEL_ID,
            getString(R.string.notification_channel_name),
            NotificationManager.IMPORTANCE_LOW,
        ).apply {
            description = getString(R.string.notification_channel_desc)
            setShowBadge(false)
        }
        manager.createNotificationChannel(channel)
    }

    private fun buildNotification(statusText: String): Notification {
        val launchIntent = Intent(this, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val pendingIntent = PendingIntent.getActivity(
            this,
            0,
            launchIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle(getString(R.string.app_name))
            .setContentText(statusText)
            .setSmallIcon(R.drawable.ic_notification)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setContentIntent(pendingIntent)
            .build()
    }

    private fun updateNotification(statusText: String) {
        val manager = getSystemService(NotificationManager::class.java)
        manager.notify(NOTIFICATION_ID, buildNotification(statusText))
    }

    companion object {
        private const val CHANNEL_ID = "yukmain_host_server"
        private const val NOTIFICATION_ID = 1001

        const val ACTION_START_HOTSPOT = "id.yukmain.host.START_HOTSPOT"
        const val ACTION_STOP_HOTSPOT = "id.yukmain.host.STOP_HOTSPOT"
        const val ACTION_REFRESH_IP = "id.yukmain.host.REFRESH_IP"
        const val ACTION_RETRY_BOOT = "id.yukmain.host.RETRY_BOOT"
        const val ACTION_STOP_SERVICE = "id.yukmain.host.STOP_SERVICE"
    }
}

private class MissingCorePackException(message: String) : IllegalStateException(message)
