package id.yukmain.host.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.QrCode2
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.SwapHoriz
import androidx.compose.material.icons.rounded.WifiTethering
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import id.yukmain.host.service.HostServerUiState

@Composable
fun HostControlBar(
    uiState: HostServerUiState,
    onToggleHotspot: () -> Unit,
    onOpenQrSheet: () -> Unit,
    onSwitchMode: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val hotspotActive = uiState.hotspotCredentials != null

    Column(
        modifier = modifier
            .fillMaxWidth()
            .background(Color(0xFF131A24))
            .statusBarsPadding()
            .padding(horizontal = 12.dp, vertical = 8.dp),
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            Box(
                modifier = Modifier
                    .size(9.dp)
                    .clip(CircleShape)
                    .background(if (uiState.isRunning) Color(0xFF10B981) else Color(0xFFF43F5E)),
            )

            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = if (uiState.isRunning) uiState.lanUrl else "Menyiapkan server lokal...",
                    color = Color.White,
                    fontSize = 13.sp,
                    fontFamily = FontFamily.Monospace,
                    fontWeight = FontWeight.Bold,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
                val metaParts = buildList {
                    uiState.activeRoomCode?.let { add("Ruang $it") }
                    if (uiState.onlinePlayerCount > 0) add("${uiState.onlinePlayerCount} pemain")
                    if (uiState.wsClientCount > 0) add("${uiState.wsClientCount} WS")
                }
                if (metaParts.isNotEmpty()) {
                    Text(
                        text = metaParts.joinToString(" | "),
                        color = Color(0xFF94A3B8),
                        fontSize = 11.sp,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
            }

            OutlinedButton(
                onClick = onToggleHotspot,
                modifier = Modifier.height(40.dp),
                shape = RoundedCornerShape(10.dp),
                contentPadding = PaddingValues(horizontal = 10.dp),
                colors = ButtonDefaults.outlinedButtonColors(
                    containerColor = if (hotspotActive) Color(0xFF065F46) else Color(0xFF0B1018),
                    contentColor = if (hotspotActive) Color(0xFF6EE7B7) else Color(0xFFE2E8F0),
                ),
            ) {
                Icon(
                    imageVector = Icons.Rounded.WifiTethering,
                    contentDescription = null,
                    modifier = Modifier.size(16.dp),
                )
                Spacer(modifier = Modifier.size(4.dp))
                Text(
                    text = if (hotspotActive) "Hotspot On" else "Hotspot",
                    fontSize = 12.sp,
                    fontWeight = FontWeight.SemiBold,
                )
            }

            Button(
                onClick = onOpenQrSheet,
                modifier = Modifier.height(40.dp),
                shape = RoundedCornerShape(10.dp),
                contentPadding = PaddingValues(horizontal = 12.dp),
                colors = ButtonDefaults.buttonColors(
                    containerColor = Color(0xFFF59E0B),
                    contentColor = Color(0xFF0B1018),
                ),
            ) {
                Icon(
                    imageVector = Icons.Rounded.QrCode2,
                    contentDescription = null,
                    modifier = Modifier.size(17.dp),
                )
                Spacer(modifier = Modifier.size(5.dp))
                Text(
                    text = "QR",
                    fontSize = 12.sp,
                    fontWeight = FontWeight.ExtraBold,
                )
            }

            IconButton(
                onClick = onSwitchMode,
                modifier = Modifier
                    .size(40.dp)
                    .clip(RoundedCornerShape(10.dp))
                    .background(Color(0xFF0B1018))
                    .border(1.dp, Color(0xFF334155), RoundedCornerShape(10.dp)),
            ) {
                Icon(
                    imageVector = Icons.Rounded.SwapHoriz,
                    contentDescription = "Ganti Mode",
                    tint = Color(0xFFE2E8F0),
                    modifier = Modifier.size(18.dp),
                )
            }
        }

        uiState.hotspotError?.let { err ->
            Spacer(modifier = Modifier.height(6.dp))
            Text(
                text = err,
                color = Color(0xFFFCA5A5),
                fontSize = 11.sp,
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(8.dp))
                    .background(Color(0xFF450A0A))
                    .border(1.dp, Color(0xFF7F1D1D), RoundedCornerShape(8.dp))
                    .padding(horizontal = 10.dp, vertical = 6.dp),
            )
        }
    }
}

@Composable
fun ClientControlBar(
    hostLabel: String,
    roomCode: String?,
    onReload: () -> Unit,
    onSwitchHost: () -> Unit,
    modifier: Modifier = Modifier,
) {
    Row(
        modifier = modifier
            .fillMaxWidth()
            .background(Color(0xFF131A24))
            .statusBarsPadding()
            .padding(horizontal = 12.dp, vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        Box(
            modifier = Modifier
                .size(9.dp)
                .clip(CircleShape)
                .background(Color(0xFF38BDF8)),
        )

        Column(modifier = Modifier.weight(1f)) {
            Text(
                text = "Client: $hostLabel",
                color = Color.White,
                fontSize = 13.sp,
                fontFamily = FontFamily.Monospace,
                fontWeight = FontWeight.Bold,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
            Text(
                text = if (!roomCode.isNullOrBlank()) "Ruang $roomCode | Mode Pemain" else "Terhubung ke Host lokal",
                color = Color(0xFF94A3B8),
                fontSize = 11.sp,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
        }

        IconButton(
            onClick = onReload,
            modifier = Modifier
                .size(40.dp)
                .clip(RoundedCornerShape(10.dp))
                .background(Color(0xFF0B1018))
                .border(1.dp, Color(0xFF334155), RoundedCornerShape(10.dp)),
        ) {
            Icon(
                imageVector = Icons.Rounded.Refresh,
                contentDescription = "Muat ulang",
                tint = Color(0xFFE2E8F0),
                modifier = Modifier.size(18.dp),
            )
        }

        OutlinedButton(
            onClick = onSwitchHost,
            modifier = Modifier.height(40.dp),
            shape = RoundedCornerShape(10.dp),
            contentPadding = PaddingValues(horizontal = 10.dp),
            colors = ButtonDefaults.outlinedButtonColors(
                containerColor = Color(0xFF0B1018),
                contentColor = Color(0xFFE2E8F0),
            ),
        ) {
            Icon(
                imageVector = Icons.Rounded.SwapHoriz,
                contentDescription = null,
                modifier = Modifier.size(16.dp),
            )
            Spacer(modifier = Modifier.size(4.dp))
            Text(
                text = "Ganti Mode",
                fontSize = 12.sp,
                fontWeight = FontWeight.SemiBold,
            )
        }
    }
}
