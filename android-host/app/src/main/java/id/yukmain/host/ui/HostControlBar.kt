package id.yukmain.host.ui

import androidx.compose.foundation.BorderStroke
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
            .background(YukColors.SurfaceCard)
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
                    .background(if (uiState.isRunning) YukColors.Emerald else YukColors.Rose),
            )

            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = if (uiState.isRunning) uiState.lanUrl else "Menyiapkan server lokal...",
                    color = YukColors.TextPrimary,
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
                        color = YukColors.TextMuted,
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
                border = BorderStroke(1.dp, if (hotspotActive) YukColors.Emerald else YukColors.BorderStrong),
                colors = ButtonDefaults.outlinedButtonColors(
                    containerColor = if (hotspotActive) YukColors.Emerald else YukColors.BgDeep,
                    contentColor = if (hotspotActive) YukColors.OnEmerald else YukColors.TextPrimary,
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
                    containerColor = YukColors.Amber,
                    contentColor = YukColors.OnAmber,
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
                    .background(YukColors.BgDeep)
                    .border(1.dp, YukColors.BorderStrong, RoundedCornerShape(10.dp)),
            ) {
                Icon(
                    imageVector = Icons.Rounded.SwapHoriz,
                    contentDescription = "Ganti Mode",
                    tint = YukColors.TextPrimary,
                    modifier = Modifier.size(18.dp),
                )
            }
        }

        uiState.hotspotError?.let { err ->
            Spacer(modifier = Modifier.height(6.dp))
            Text(
                text = err,
                color = YukColors.Rose,
                fontSize = 11.sp,
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(8.dp))
                    .background(YukColors.Rose.copy(alpha = 0.14f))
                    .border(1.dp, YukColors.Rose.copy(alpha = 0.45f), RoundedCornerShape(8.dp))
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
            .background(YukColors.SurfaceCard)
            .statusBarsPadding()
            .padding(horizontal = 12.dp, vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        Box(
            modifier = Modifier
                .size(9.dp)
                .clip(CircleShape)
                .background(YukColors.Cyan),
        )

        Column(modifier = Modifier.weight(1f)) {
            Text(
                text = "Client: $hostLabel",
                color = YukColors.TextPrimary,
                fontSize = 13.sp,
                fontFamily = FontFamily.Monospace,
                fontWeight = FontWeight.Bold,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
            Text(
                text = if (!roomCode.isNullOrBlank()) "Ruang $roomCode | Mode Pemain" else "Terhubung ke Host lokal",
                color = YukColors.TextMuted,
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
                .background(YukColors.BgDeep)
                .border(1.dp, YukColors.BorderStrong, RoundedCornerShape(10.dp)),
        ) {
            Icon(
                imageVector = Icons.Rounded.Refresh,
                contentDescription = "Muat ulang",
                tint = YukColors.TextPrimary,
                modifier = Modifier.size(18.dp),
            )
        }

        OutlinedButton(
            onClick = onSwitchHost,
            modifier = Modifier.height(40.dp),
            shape = RoundedCornerShape(10.dp),
            contentPadding = PaddingValues(horizontal = 10.dp),
            border = BorderStroke(1.dp, YukColors.BorderStrong),
            colors = ButtonDefaults.outlinedButtonColors(
                containerColor = YukColors.BgDeep,
                contentColor = YukColors.TextPrimary,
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
