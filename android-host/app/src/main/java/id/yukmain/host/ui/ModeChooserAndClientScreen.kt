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
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.ArrowForward
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.History
import androidx.compose.material.icons.rounded.QrCodeScanner
import androidx.compose.material.icons.rounded.Smartphone
import androidx.compose.material.icons.rounded.WifiTethering
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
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
import id.yukmain.host.network.ClientTargetParseResult
import id.yukmain.host.network.ClientTargetParser
import id.yukmain.host.network.ParsedClientTarget
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicBoolean

@Composable
fun ModeChooserScreen(
    recentHosts: List<String>,
    initialHostInput: String,
    initialError: String?,
    onStartHostMode: () -> Unit,
    onConnectClient: (ParsedClientTarget) -> Unit,
) {
    val context = LocalContext.current
    var hostInput by remember(initialHostInput) { mutableStateOf(initialHostInput) }
    var roomCodeInput by remember { mutableStateOf("") }
    var errorMsg by remember(initialError) { mutableStateOf(initialError) }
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
                onConnectClient(parsed.target)
            }
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(YukColors.BgDeep)
            .statusBarsPadding()
            .navigationBarsPadding()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 20.dp, vertical = 22.dp),
        verticalArrangement = Arrangement.spacedBy(18.dp),
    ) {
        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Text(
                    text = "Yuk Main",
                    color = YukColors.TextPrimary,
                    fontSize = 28.sp,
                    fontWeight = FontWeight.ExtraBold,
                )
                YukPillTag(
                    text = "v1.3.0 Native LAN",
                    bgColor = YukColors.SurfaceCard,
                    textColor = YukColors.AmberSoft,
                )
            }
            Text(
                text = "Aplikasi Android 100% native khusus jaringan LAN / Hotspot lokal (tanpa kuota internet & server eksternal).",
                color = YukColors.TextSecondary,
                fontSize = 13.sp,
                lineHeight = 19.sp,
            )
        }

        // Card 1: Host Local Server
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(18.dp))
                .background(YukColors.SurfaceCard)
                .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(18.dp))
                .padding(18.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                Box(
                    modifier = Modifier
                        .size(44.dp)
                        .clip(RoundedCornerShape(12.dp))
                        .background(YukColors.BgDeep)
                        .border(1.dp, YukColors.BorderStrong, RoundedCornerShape(12.dp)),
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(
                        imageVector = Icons.Rounded.WifiTethering,
                        contentDescription = null,
                        tint = YukColors.Amber,
                        modifier = Modifier.size(22.dp),
                    )
                }
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = "Jadi Host (Server LAN)",
                        color = YukColors.TextPrimary,
                        fontSize = 16.sp,
                        fontWeight = FontWeight.Bold,
                    )
                    Text(
                        text = "Menjalankan server lokal + bermain langsung secara native. Teman tanpa APK tetap bisa ikut lewat browser.",
                        color = YukColors.TextSecondary,
                        fontSize = 12.sp,
                    )
                }
            }

            Button(
                onClick = onStartHostMode,
                modifier = Modifier
                    .fillMaxWidth()
                    .height(48.dp),
                shape = RoundedCornerShape(12.dp),
                colors = ButtonDefaults.buttonColors(
                    containerColor = YukColors.Amber,
                    contentColor = YukColors.BgDeep,
                ),
            ) {
                Text(
                    text = "Mulai sebagai Host",
                    fontSize = 14.sp,
                    fontWeight = FontWeight.Bold,
                )
                Spacer(modifier = Modifier.size(6.dp))
                Icon(
                    imageVector = Icons.Rounded.ArrowForward,
                    contentDescription = null,
                    modifier = Modifier.size(18.dp),
                )
            }
        }

        // Card 2: Join Existing Host as Client
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(18.dp))
                .background(YukColors.SurfaceCard)
                .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(18.dp))
                .padding(18.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                Box(
                    modifier = Modifier
                        .size(44.dp)
                        .clip(RoundedCornerShape(12.dp))
                        .background(YukColors.BgDeep)
                        .border(1.dp, YukColors.BorderStrong, RoundedCornerShape(12.dp)),
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(
                        imageVector = Icons.Rounded.Smartphone,
                        contentDescription = null,
                        tint = YukColors.Cyan,
                        modifier = Modifier.size(22.dp),
                    )
                }
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = "Gabung Host LAN (Client Native)",
                        color = YukColors.TextPrimary,
                        fontSize = 16.sp,
                        fontWeight = FontWeight.Bold,
                    )
                    Text(
                        text = "Terhubung ke HP Host di Wi-Fi atau Hotspot yang sama (eksklusif LAN).",
                        color = YukColors.TextSecondary,
                        fontSize = 12.sp,
                    )
                }
            }

            OutlinedButton(
                onClick = {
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
                },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(48.dp),
                shape = RoundedCornerShape(12.dp),
                border = BorderStroke(1.dp, YukColors.BorderStrong),
                colors = ButtonDefaults.outlinedButtonColors(
                    containerColor = YukColors.BgDeep,
                    contentColor = YukColors.TextPrimary,
                ),
            ) {
                Icon(
                    imageVector = Icons.Rounded.QrCodeScanner,
                    contentDescription = null,
                    modifier = Modifier.size(19.dp),
                )
                Spacer(modifier = Modifier.size(8.dp))
                Text(
                    text = "Scan QR dari HP Host",
                    fontSize = 14.sp,
                    fontWeight = FontWeight.Bold,
                )
            }

            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                OutlinedTextField(
                    value = hostInput,
                    onValueChange = {
                        hostInput = it
                        errorMsg = null
                    },
                    label = { Text("Alamat IP atau URL Host", fontSize = 12.sp) },
                    placeholder = { Text("Contoh: 192.168.43.1", fontSize = 13.sp) },
                    singleLine = true,
                    keyboardOptions = KeyboardOptions(imeAction = ImeAction.Next),
                    colors = yukMainTextFieldColors(),
                    modifier = Modifier.fillMaxWidth(),
                )

                OutlinedTextField(
                    value = roomCodeInput,
                    onValueChange = { raw ->
                        roomCodeInput = raw.uppercase().filter { it.isLetterOrDigit() }.take(10)
                        errorMsg = null
                    },
                    label = { Text("Kode Ruang (Opsional)", fontSize = 12.sp) },
                    placeholder = { Text("Mis. ABC123", fontSize = 13.sp) },
                    singleLine = true,
                    keyboardOptions = KeyboardOptions(
                        capitalization = KeyboardCapitalization.Characters,
                        imeAction = ImeAction.Done,
                    ),
                    colors = yukMainTextFieldColors(),
                    modifier = Modifier.fillMaxWidth(),
                )
            }

            errorMsg?.let { err ->
                StatusBanner(text = err, isError = true)
            }

            Button(
                onClick = { tryConnect(hostInput, roomCodeInput) },
                enabled = hostInput.isNotBlank(),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(48.dp),
                shape = RoundedCornerShape(12.dp),
                colors = ButtonDefaults.buttonColors(
                    containerColor = YukColors.Cyan,
                    contentColor = YukColors.BgDeep,
                    disabledContainerColor = YukColors.SurfaceElevated,
                    disabledContentColor = YukColors.TextMuted,
                ),
            ) {
                Text(
                    text = "Hubungkan ke Host",
                    fontSize = 14.sp,
                    fontWeight = FontWeight.Bold,
                )
            }

            if (recentHosts.isNotEmpty()) {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.History,
                            contentDescription = null,
                            tint = YukColors.TextMuted,
                            modifier = Modifier.size(15.dp),
                        )
                        Text(
                            text = "Host Terakhir",
                            color = YukColors.TextMuted,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.SemiBold,
                        )
                    }

                    recentHosts.forEach { savedUrl ->
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(10.dp))
                                .background(YukColors.BgDeep)
                                .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(10.dp))
                                .clickable {
                                    hostInput = savedUrl
                                    tryConnect(savedUrl, "")
                                }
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
                            Text(
                                text = "Masuk",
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
                        )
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
                        .background(Color(0xEEF5EDF0))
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
                        .border(3.dp, Color(0xFFF5EDF0), RoundedCornerShape(20.dp)),
                )

                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(14.dp))
                        .background(Color(0xEEF5EDF0))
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
