package id.yukmain.host.ui

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.graphics.Bitmap
import android.graphics.Color as AndroidColor
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.ContentCopy
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.Smartphone
import androidx.compose.material.icons.rounded.Tv
import androidx.compose.material.icons.rounded.Wifi
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.google.zxing.BarcodeFormat
import com.google.zxing.EncodeHintType
import com.google.zxing.qrcode.QRCodeWriter
import id.yukmain.host.data.PackManager
import id.yukmain.host.network.HotspotCredentials
import kotlinx.coroutines.delay

private enum class ShareTab {
    GUEST,
    STAGE,
    WIFI,
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun QrShareSheet(
    lanUrl: String,
    activeRoomCode: String?,
    hotspotCredentials: HotspotCredentials?,
    onRefreshIp: () -> Unit,
    onDismiss: () -> Unit,
) {
    val context = LocalContext.current
    val packManager = remember(context) { PackManager.getInstance(context) }
    val packState by packManager.state.collectAsState()
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    var selectedTab by remember { mutableStateOf(ShareTab.GUEST) }
    var copiedLabel by remember { mutableStateOf<String?>(null) }

    val guestUrl = remember(lanUrl, activeRoomCode) {
        if (!activeRoomCode.isNullOrBlank()) {
            "$lanUrl/?room=$activeRoomCode"
        } else {
            lanUrl
        }
    }

    val stageUrl = remember(lanUrl, activeRoomCode) {
        if (!activeRoomCode.isNullOrBlank()) {
            "$lanUrl/?room=$activeRoomCode&stage=1"
        } else {
            null
        }
    }

    val wifiPayload = remember(hotspotCredentials) {
        hotspotCredentials?.let { creds ->
            val safeSsid = escapeWifiField(creds.ssid)
            val safePass = escapeWifiField(creds.passphrase)
            "WIFI:T:WPA;S:$safeSsid;P:$safePass;;"
        }
    }

    LaunchedEffect(copiedLabel) {
        if (copiedLabel != null) {
            delay(2000)
            copiedLabel = null
        }
    }

    val activeQrContent = when (selectedTab) {
        ShareTab.GUEST -> guestUrl
        ShareTab.STAGE -> stageUrl ?: guestUrl
        ShareTab.WIFI -> wifiPayload ?: guestUrl
    }

    val qrBitmap = remember(activeQrContent) {
        generateQrBitmap(activeQrContent, 640)
    }

    ModalBottomSheet(
        onDismissRequest = onDismiss,
        sheetState = sheetState,
        containerColor = YukColors.SurfaceCard,
        contentColor = YukColors.TextPrimary,
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp)
                .padding(bottom = 28.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column {
                    Text(
                        text = "Undang Teman di Wi-Fi Lokal",
                        color = YukColors.TextPrimary,
                        fontSize = 17.sp,
                        fontWeight = FontWeight.Bold,
                    )
                    Text(
                        text = "Scan lewat app Yuk Main (Mode Pemain) atau browser HP teman",
                        color = YukColors.TextMuted,
                        fontSize = 12.sp,
                    )
                }
                IconButton(onClick = onDismiss) {
                    Icon(
                        imageVector = Icons.Rounded.Close,
                        contentDescription = "Tutup",
                        tint = YukColors.TextMuted,
                    )
                }
            }

            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(12.dp))
                    .background(YukColors.BgDeep)
                    .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(12.dp))
                    .padding(4.dp),
                horizontalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                ShareTabButton(
                    label = "Pemain",
                    icon = Icons.Rounded.Smartphone,
                    selected = selectedTab == ShareTab.GUEST,
                    enabled = true,
                    modifier = Modifier.weight(1f),
                    onClick = { selectedTab = ShareTab.GUEST },
                )
                ShareTabButton(
                    label = "Layar TV",
                    icon = Icons.Rounded.Tv,
                    selected = selectedTab == ShareTab.STAGE,
                    enabled = stageUrl != null,
                    modifier = Modifier.weight(1f),
                    onClick = { selectedTab = ShareTab.STAGE },
                )
                ShareTabButton(
                    label = "Wi-Fi",
                    icon = Icons.Rounded.Wifi,
                    selected = selectedTab == ShareTab.WIFI,
                    enabled = wifiPayload != null,
                    modifier = Modifier.weight(1f),
                    onClick = { selectedTab = ShareTab.WIFI },
                )
            }

            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(16.dp))
                    .background(YukColors.BgDeep)
                    .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(16.dp))
                    .padding(16.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                if (qrBitmap != null) {
                    Box(
                        modifier = Modifier
                            .clip(RoundedCornerShape(12.dp))
                            .background(Color.White)
                            .border(1.dp, YukColors.BorderStrong, RoundedCornerShape(12.dp))
                            .padding(10.dp),
                    ) {
                        Image(
                            bitmap = qrBitmap,
                            contentDescription = "QR Code Undangan Yuk Main",
                            modifier = Modifier.size(216.dp),
                        )
                    }
                }

                when (selectedTab) {
                    ShareTab.GUEST -> {
                        if (!activeRoomCode.isNullOrBlank()) {
                            Text(
                                text = "KODE RUANG: $activeRoomCode",
                                color = YukColors.AmberSoft,
                                fontSize = 14.sp,
                                fontWeight = FontWeight.ExtraBold,
                                letterSpacing = 1.8.sp,
                            )
                        }
                        Text(
                            text = guestUrl,
                            color = YukColors.TextPrimary,
                            fontSize = 13.sp,
                            fontFamily = FontFamily.Monospace,
                            textAlign = TextAlign.Center,
                        )
                        Text(
                            text = "Pastikan teman terhubung ke Hotspot atau jaringan Wi-Fi yang sama.",
                            color = YukColors.TextMuted,
                            fontSize = 12.sp,
                            textAlign = TextAlign.Center,
                        )
                        if (!packState.webHostReady) {
                            Text(
                                text = "Tamu memakai browser tanpa APK? Aktifkan Paket Browser Tamu di Pengaturan agar antarmuka web tersedia.",
                                color = YukColors.AmberSoft,
                                fontSize = 11.sp,
                                textAlign = TextAlign.Center,
                            )
                        }
                    }

                    ShareTab.STAGE -> {
                        Text(
                            text = stageUrl ?: "Buat ruang dulu untuk membuka Layar TV.",
                            color = YukColors.TextPrimary,
                            fontSize = 13.sp,
                            fontFamily = FontFamily.Monospace,
                            textAlign = TextAlign.Center,
                        )
                        Text(
                            text = "Tampilkan papan skor dan stage di TV atau laptop tanpa membocorkan peran pemain.",
                            color = YukColors.TextMuted,
                            fontSize = 12.sp,
                            textAlign = TextAlign.Center,
                        )
                    }

                    ShareTab.WIFI -> {
                        hotspotCredentials?.let { creds ->
                            Text(
                                text = "Nama Wi-Fi: ${creds.ssid}",
                                color = YukColors.TextPrimary,
                                fontSize = 14.sp,
                                fontWeight = FontWeight.Bold,
                            )
                            Text(
                                text = "Sandi: ${creds.passphrase}",
                                color = YukColors.AmberSoft,
                                fontSize = 14.sp,
                                fontFamily = FontFamily.Monospace,
                                fontWeight = FontWeight.Bold,
                            )
                            Text(
                                text = "Scan QR ini dari kamera teman untuk otomatis masuk Wi-Fi Hotspot Cepat.",
                                color = YukColors.TextMuted,
                                fontSize = 12.sp,
                                textAlign = TextAlign.Center,
                            )
                        }
                    }
                }
            }

            if (lanUrl.contains("127.0.0.1")) {
                Text(
                    text = "IP masih 127.0.0.1. Nyalakan Wi-Fi, Hotspot Pribadi Android, atau Hotspot Cepat lalu tekan Refresh IP.",
                    color = YukColors.AmberSoft,
                    fontSize = 12.sp,
                    textAlign = TextAlign.Center,
                    modifier = Modifier.fillMaxWidth(),
                )
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                OutlinedButton(
                    onClick = onRefreshIp,
                    modifier = Modifier
                        .height(46.dp),
                    shape = RoundedCornerShape(12.dp),
                    border = BorderStroke(1.dp, YukColors.BorderStrong),
                    colors = ButtonDefaults.outlinedButtonColors(
                        containerColor = YukColors.BgDeep,
                        contentColor = YukColors.TextPrimary,
                    ),
                ) {
                    Icon(
                        imageVector = Icons.Rounded.Refresh,
                        contentDescription = null,
                        modifier = Modifier.size(18.dp),
                    )
                    Spacer(modifier = Modifier.size(6.dp))
                    Text("Refresh IP", fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                }

                Button(
                    onClick = {
                        val copyText = when (selectedTab) {
                            ShareTab.GUEST -> guestUrl
                            ShareTab.STAGE -> stageUrl ?: guestUrl
                            ShareTab.WIFI -> hotspotCredentials?.passphrase ?: guestUrl
                        }
                        copyToClipboard(context, "Yuk Main Host", copyText)
                        copiedLabel = if (selectedTab == ShareTab.WIFI) "Sandi Wi-Fi disalin!" else "Tautan disalin!"
                    },
                    modifier = Modifier
                        .weight(1f)
                        .height(46.dp),
                    shape = RoundedCornerShape(12.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = YukColors.Amber,
                        contentColor = YukColors.OnAmber,
                    ),
                ) {
                    Icon(
                        imageVector = Icons.Rounded.ContentCopy,
                        contentDescription = null,
                        modifier = Modifier.size(18.dp),
                    )
                    Spacer(modifier = Modifier.size(6.dp))
                    Text(
                        text = copiedLabel ?: if (selectedTab == ShareTab.WIFI) "Salin Sandi Wi-Fi" else "Salin Tautan",
                        fontSize = 13.sp,
                        fontWeight = FontWeight.Bold,
                    )
                }
            }
        }
    }
}

@Composable
private fun ShareTabButton(
    label: String,
    icon: ImageVector,
    selected: Boolean,
    enabled: Boolean,
    modifier: Modifier = Modifier,
    onClick: () -> Unit,
) {
    Button(
        onClick = onClick,
        enabled = enabled,
        modifier = modifier.height(42.dp),
        shape = RoundedCornerShape(9.dp),
        contentPadding = androidx.compose.foundation.layout.PaddingValues(horizontal = 6.dp),
        colors = ButtonDefaults.buttonColors(
            containerColor = if (selected) YukColors.Amber else Color.Transparent,
            contentColor = if (selected) YukColors.OnAmber else YukColors.TextSecondary,
            disabledContainerColor = Color.Transparent,
            disabledContentColor = YukColors.TextMuted.copy(alpha = 0.55f),
        ),
        elevation = null,
    ) {
        Icon(imageVector = icon, contentDescription = null, modifier = Modifier.size(15.dp))
        Spacer(modifier = Modifier.size(4.dp))
        Text(text = label, fontSize = 12.sp, fontWeight = FontWeight.SemiBold, maxLines = 1)
    }
}

private fun escapeWifiField(raw: String): String =
    raw.replace("\\", "\\\\").replace(";", "\\;").replace(",", "\\,").replace(":", "\\:")

private fun copyToClipboard(context: Context, label: String, text: String) {
    val clipboard = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
    clipboard.setPrimaryClip(ClipData.newPlainText(label, text))
}

private fun generateQrBitmap(content: String, sizePx: Int): ImageBitmap? {
    return runCatching {
        val hints = mapOf(EncodeHintType.MARGIN to 1)
        val matrix = QRCodeWriter().encode(content, BarcodeFormat.QR_CODE, sizePx, sizePx, hints)
        val pixels = IntArray(sizePx * sizePx)
        val dark: Int = AndroidColor.rgb(15, 19, 34)
        val light: Int = AndroidColor.rgb(255, 255, 255)
        for (y in 0 until sizePx) {
            val rowOffset: Int = y * sizePx
            for (x in 0 until sizePx) {
                val pixelIndex: Int = rowOffset + x
                val isDark: Boolean = matrix.get(x, y)
                pixels[pixelIndex] = if (isDark) dark else light
            }
        }
        Bitmap.createBitmap(pixels, sizePx, sizePx, Bitmap.Config.ARGB_8888).asImageBitmap()
    }.getOrNull()
}
