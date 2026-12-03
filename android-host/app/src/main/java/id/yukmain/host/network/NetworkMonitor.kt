package id.yukmain.host.network

import android.annotation.SuppressLint
import android.content.Context
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkRequest
import android.net.wifi.WifiManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import java.net.Inet4Address
import java.net.NetworkInterface

data class HotspotCredentials(
    val ssid: String,
    val passphrase: String,
)

class NetworkMonitor(
    context: Context,
    private val port: Int = 8080,
) {
    private val appContext = context.applicationContext
    private val connectivityManager =
        appContext.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
    private val wifiManager =
        appContext.getSystemService(Context.WIFI_SERVICE) as WifiManager
    private val mainHandler = Handler(Looper.getMainLooper())

    private var hotspotReservation: WifiManager.LocalOnlyHotspotReservation? = null

    private val _lanIp = MutableStateFlow(detectBestLanIp())
    val lanIp: StateFlow<String> = _lanIp.asStateFlow()

    private val _lanUrl = MutableStateFlow(buildJoinUrl(_lanIp.value))
    val lanUrl: StateFlow<String> = _lanUrl.asStateFlow()

    private val _hotspotCredentials = MutableStateFlow<HotspotCredentials?>(null)
    val hotspotCredentials: StateFlow<HotspotCredentials?> = _hotspotCredentials.asStateFlow()

    private val _hotspotError = MutableStateFlow<String?>(null)
    val hotspotError: StateFlow<String?> = _hotspotError.asStateFlow()

    private val networkCallback = object : ConnectivityManager.NetworkCallback() {
        override fun onAvailable(network: Network) = refreshNetworkIp()
        override fun onLost(network: Network) = refreshNetworkIp()
        override fun onLinkPropertiesChanged(network: Network, linkProperties: android.net.LinkProperties) {
            refreshNetworkIp()
        }
    }

    fun startMonitoring() {
        refreshNetworkIp()
        runCatching {
            connectivityManager.registerNetworkCallback(NetworkRequest.Builder().build(), networkCallback)
        }
    }

    fun stopMonitoring() {
        runCatching {
            connectivityManager.unregisterNetworkCallback(networkCallback)
        }
        stopLocalOnlyHotspot()
    }

    fun refreshNetworkIp() {
        val ip = detectBestLanIp()
        _lanIp.value = ip
        _lanUrl.value = buildJoinUrl(ip)
    }

    @SuppressLint("MissingPermission")
    @Suppress("DEPRECATION")
    fun startLocalOnlyHotspot() {
        if (hotspotReservation != null) {
            refreshNetworkIp()
            return
        }
        _hotspotError.value = null
        try {
            wifiManager.startLocalOnlyHotspot(
                object : WifiManager.LocalOnlyHotspotCallback() {
                    override fun onStarted(reservation: WifiManager.LocalOnlyHotspotReservation) {
                        hotspotReservation = reservation
                        val creds = extractCredentials(reservation)
                        _hotspotCredentials.value = creds
                        _hotspotError.value = null
                        mainHandler.postDelayed({ refreshNetworkIp() }, 600L)
                    }

                    override fun onStopped() {
                        hotspotReservation = null
                        _hotspotCredentials.value = null
                        refreshNetworkIp()
                    }

                    override fun onFailed(reason: Int) {
                        hotspotReservation = null
                        _hotspotCredentials.value = null
                        _hotspotError.value = when (reason) {
                            ERROR_TETHERING_DISALLOWED -> "Hotspot lokal diblokir oleh sistem saat ini."
                            ERROR_INCOMPATIBLE_MODE -> "Matikan Wi-Fi / tethering lain terlebih dahulu sebelum menyalakan Hotspot Cepat."
                            else -> "Hotspot Cepat gagal dijalankan (kode $reason). Kamu tetap bisa memakai Hotspot Pribadi Android."
                        }
                    }
                },
                mainHandler
            )
        } catch (sec: SecurityException) {
            _hotspotError.value = "Izin Wi-Fi / Lokasi belum diberikan untuk Hotspot Cepat."
        } catch (t: Throwable) {
            _hotspotError.value = t.message ?: "Gagal memulai Hotspot Cepat."
        }
    }

    fun stopLocalOnlyHotspot() {
        try {
            hotspotReservation?.close()
        } catch (_: Throwable) {
            // Ignore
        } finally {
            hotspotReservation = null
            _hotspotCredentials.value = null
            refreshNetworkIp()
        }
    }

    @Suppress("DEPRECATION")
    private fun extractCredentials(reservation: WifiManager.LocalOnlyHotspotReservation): HotspotCredentials? {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            val softAp = reservation.softApConfiguration
            val ssid = softAp.ssid ?: return null
            val pass = softAp.passphrase ?: ""
            return HotspotCredentials(ssid = ssid, passphrase = pass)
        }
        val wifiConfig = reservation.wifiConfiguration ?: return null
        val ssid = wifiConfig.SSID?.trim('"') ?: return null
        val pass = wifiConfig.preSharedKey?.trim('"') ?: ""
        return HotspotCredentials(ssid = ssid, passphrase = pass)
    }

    private fun buildJoinUrl(ip: String): String = "http://$ip:$port"

    private fun detectBestLanIp(): String {
        val candidates = mutableListOf<Pair<Int, String>>()
        try {
            val interfaces = NetworkInterface.getNetworkInterfaces()
            while (interfaces.hasMoreElements()) {
                val iface = interfaces.nextElement()
                if (!iface.isUp || iface.isLoopback) continue
                val name = iface.name.lowercase()
                val addrs = iface.inetAddresses
                while (addrs.hasMoreElements()) {
                    val addr = addrs.nextElement()
                    if (addr is Inet4Address && !addr.isLoopbackAddress && !addr.isLinkLocalAddress) {
                        val host = addr.hostAddress ?: continue
                        val priority = when {
                            name.startsWith("ap") || name.startsWith("swlan") || name.startsWith("softap") -> 1
                            name.startsWith("wlan") -> 2
                            addr.isSiteLocalAddress -> 3
                            else -> 4
                        }
                        candidates.add(priority to host)
                    }
                }
            }
        } catch (_: Throwable) {
            // Ignore enumeration failure
        }
        return candidates.minByOrNull { it.first }?.second ?: "127.0.0.1"
    }
}
