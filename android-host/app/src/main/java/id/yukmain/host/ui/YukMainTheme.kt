package id.yukmain.host.ui

import android.graphics.BitmapFactory
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextFieldColors
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

object YukColors {
    val BgDeep = Color(0xFF0B1018)
    val SurfaceCard = Color(0xFF131A24)
    val SurfaceElevated = Color(0xFF1A2332)
    val BorderSubtle = Color(0xFF1E293B)
    val BorderStrong = Color(0xFF334155)
    val Amber = Color(0xFFF59E0B)
    val AmberSoft = Color(0xFFFBBF24)
    val Cyan = Color(0xFF38BDF8)
    val Emerald = Color(0xFF10B981)
    val EmeraldLight = Color(0xFF6EE7B7)
    val Rose = Color(0xFFF43F5E)
    val RoseLight = Color(0xFFFCA5A5)
    val Violet = Color(0xFFA78BFA)
    val TextPrimary = Color.White
    val TextSecondary = Color(0xFFE2E8F0)
    val TextMuted = Color(0xFF94A3B8)
    val TextDim = Color(0xFF64748B)
}

@Composable
fun yukMainTextFieldColors(): TextFieldColors = OutlinedTextFieldDefaults.colors(
    focusedTextColor = YukColors.TextPrimary,
    unfocusedTextColor = YukColors.TextPrimary,
    focusedBorderColor = YukColors.Amber,
    unfocusedBorderColor = YukColors.BorderStrong,
    focusedContainerColor = YukColors.BgDeep,
    unfocusedContainerColor = YukColors.BgDeep,
    focusedLabelColor = YukColors.AmberSoft,
    unfocusedLabelColor = YukColors.TextMuted,
    cursorColor = YukColors.Amber,
)

fun parseHexColor(hex: String?, fallback: Color = YukColors.Amber): Color {
    val clean = hex?.trim()?.removePrefix("#") ?: return fallback
    return runCatching {
        when (clean.length) {
            6 -> Color(("FF$clean").toLong(16))
            8 -> Color(clean.toLong(16))
            else -> fallback
        }
    }.getOrDefault(fallback)
}

@Composable
fun rememberAssetImage(assetPath: String): ImageBitmap? {
    val context = LocalContext.current
    return remember(assetPath) {
        runCatching {
            context.assets.open(assetPath).use { stream ->
                BitmapFactory.decodeStream(stream)?.asImageBitmap()
            }
        }.getOrNull()
    }
}

@Composable
fun YukPillTag(
    text: String,
    bgColor: Color,
    textColor: Color,
    modifier: Modifier = Modifier,
) {
    Text(
        text = text,
        color = textColor,
        fontSize = 11.sp,
        fontWeight = FontWeight.Bold,
        modifier = modifier
            .clip(RoundedCornerShape(8.dp))
            .background(bgColor)
            .padding(horizontal = 8.dp, vertical = 3.dp),
    )
}

@Composable
fun PlayerAvatarCircle(
    displayName: String,
    avatarHex: String,
    size: Dp = 36.dp,
) {
    val initial = displayName.trim().firstOrNull()?.uppercaseChar()?.toString() ?: "?"
    val color = parseHexColor(avatarHex)
    Box(
        modifier = Modifier
            .size(size)
            .clip(CircleShape)
            .background(color.copy(alpha = 0.2f))
            .border(1.5.dp, color, CircleShape),
        contentAlignment = Alignment.Center,
    ) {
        Text(
            text = initial,
            color = color,
            fontSize = (size.value * 0.42f).sp,
            fontWeight = FontWeight.ExtraBold,
        )
    }
}

@Composable
fun StatusBanner(
    text: String,
    isError: Boolean,
    modifier: Modifier = Modifier,
) {
    val bg = if (isError) Color(0xFF450A0A) else Color(0xFF064E3B)
    val border = if (isError) Color(0xFF7F1D1D) else Color(0xFF065F46)
    val fg = if (isError) YukColors.RoseLight else YukColors.EmeraldLight
    Row(
        modifier = modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(10.dp))
            .background(bg)
            .border(1.dp, border, RoundedCornerShape(10.dp))
            .padding(horizontal = 12.dp, vertical = 9.dp),
        horizontalArrangement = Arrangement.Start,
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(
            text = text,
            color = fg,
            fontSize = 12.sp,
            lineHeight = 17.sp,
        )
    }
}
