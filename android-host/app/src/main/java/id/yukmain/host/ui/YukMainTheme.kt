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
    val BgDeep = Color(0xFFF5EDF0)
    val SurfaceCard = Color(0xFFD1CCDC)
    val SurfaceElevated = Color(0xFFE7DFEA)
    val BorderSubtle = Color(0x55886F68)
    val BorderStrong = Color(0xFF886F68)
    val Amber = Color(0xFF3D2C2E)
    val AmberSoft = Color(0xFF6E514A)
    val Cyan = Color(0xFF2C5968)
    val Emerald = Color(0xFF166534)
    val EmeraldLight = Color(0xFF166534)
    val Rose = Color(0xFF9F1239)
    val RoseLight = Color(0xFF9F1239)
    val Violet = Color(0xFF5B4670)
    val TextPrimary = Color(0xFF3D2C2E)
    val TextSecondary = Color(0xFF424C55)
    val TextMuted = Color(0xFF564B4D)
    val TextDim = Color(0xFF564B4D)
}

@Composable
fun yukMainTextFieldColors(): TextFieldColors = OutlinedTextFieldDefaults.colors(
    focusedTextColor = YukColors.TextPrimary,
    unfocusedTextColor = YukColors.TextPrimary,
    focusedBorderColor = YukColors.Amber,
    unfocusedBorderColor = YukColors.BorderStrong,
    focusedContainerColor = YukColors.BgDeep,
    unfocusedContainerColor = YukColors.BgDeep,
    focusedLabelColor = YukColors.Amber,
    unfocusedLabelColor = YukColors.TextMuted,
    focusedPlaceholderColor = YukColors.TextMuted,
    unfocusedPlaceholderColor = YukColors.TextMuted,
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
            color = YukColors.TextPrimary,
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
    val bg = if (isError) Color(0x1A9F1239) else Color(0x1A166534)
    val border = if (isError) Color(0x669F1239) else Color(0x66166534)
    val fg = if (isError) YukColors.Rose else YukColors.Emerald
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
