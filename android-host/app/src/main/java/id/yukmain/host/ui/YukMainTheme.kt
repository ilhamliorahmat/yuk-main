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
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.runtime.remember
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.hapticfeedback.HapticFeedback
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

@Immutable
data class YukColorPalette(
    val isDark: Boolean,
    val BgDeep: Color,
    val SurfaceCard: Color,
    val SurfaceElevated: Color,
    val BorderSubtle: Color,
    val BorderStrong: Color,
    val Amber: Color,
    val AmberSoft: Color,
    val Cyan: Color,
    val Emerald: Color,
    val EmeraldLight: Color,
    val Rose: Color,
    val RoseLight: Color,
    val OnRose: Color,
    val Violet: Color,
    val TextPrimary: Color,
    val TextSecondary: Color,
    val TextMuted: Color,
    val TextDim: Color,
    val GoldAccent: Color,
    val CurtainOverlay: Color,
    val QrScannerPillBg: Color,
)

// Editorial Tabletop 5-Color Light Palette
val LightYukColors = YukColorPalette(
    isDark = false,
    BgDeep = Color(0xFFF5EDF0),
    SurfaceCard = Color(0xFFD1CCDC),
    SurfaceElevated = Color(0xFFE7DFEA),
    BorderSubtle = Color(0x55886F68),
    BorderStrong = Color(0xFF886F68),
    Amber = Color(0xFF3D2C2E),
    AmberSoft = Color(0xFF6E514A),
    Cyan = Color(0xFF2C5968),
    Emerald = Color(0xFF166534),
    EmeraldLight = Color(0xFF166534),
    Rose = Color(0xFF9F1239),
    RoseLight = Color(0xFF9F1239),
    OnRose = Color(0xFFF5EDF0),
    Violet = Color(0xFF5B4670),
    TextPrimary = Color(0xFF3D2C2E),
    TextSecondary = Color(0xFF424C55),
    TextMuted = Color(0xFF564B4D),
    TextDim = Color(0xFF564B4D),
    GoldAccent = Color(0xFFB45309),
    CurtainOverlay = Color(0xFAF5EDF0),
    QrScannerPillBg = Color(0xEEF5EDF0),
)

// Nocturne Inverted 5-Color Dark Palette (#3D2C2E canvas, #424C55 slate surface, #F5EDF0/#D1CCDC ink, #886F68 hairlines)
val DarkYukColors = YukColorPalette(
    isDark = true,
    BgDeep = Color(0xFF3D2C2E),
    SurfaceCard = Color(0xFF424C55),
    SurfaceElevated = Color(0xFF535E69),
    BorderSubtle = Color(0x66886F68),
    BorderStrong = Color(0xFF886F68),
    Amber = Color(0xFFF5EDF0),
    AmberSoft = Color(0xFFD1CCDC),
    Cyan = Color(0xFF93C5D4),
    Emerald = Color(0xFF86EFAC),
    EmeraldLight = Color(0xFF86EFAC),
    Rose = Color(0xFFFDA4AF),
    RoseLight = Color(0xFFFDA4AF),
    OnRose = Color(0xFF3D2C2E),
    Violet = Color(0xFFD1CCDC),
    TextPrimary = Color(0xFFF5EDF0),
    TextSecondary = Color(0xFFD1CCDC),
    TextMuted = Color(0xFFC5BBC9),
    TextDim = Color(0xFFC5BBC9),
    GoldAccent = Color(0xFFFBBF24),
    CurtainOverlay = Color(0xFA3D2C2E),
    QrScannerPillBg = Color(0xEE3D2C2E),
)

val LocalYukColors = staticCompositionLocalOf { LightYukColors }
val LocalHapticEnabled = staticCompositionLocalOf { true }

object YukColors {
    val isDark: Boolean
        @Composable @ReadOnlyComposable get() = LocalYukColors.current.isDark
    val BgDeep: Color
        @Composable @ReadOnlyComposable get() = LocalYukColors.current.BgDeep
    val SurfaceCard: Color
        @Composable @ReadOnlyComposable get() = LocalYukColors.current.SurfaceCard
    val SurfaceElevated: Color
        @Composable @ReadOnlyComposable get() = LocalYukColors.current.SurfaceElevated
    val BorderSubtle: Color
        @Composable @ReadOnlyComposable get() = LocalYukColors.current.BorderSubtle
    val BorderStrong: Color
        @Composable @ReadOnlyComposable get() = LocalYukColors.current.BorderStrong
    val Amber: Color
        @Composable @ReadOnlyComposable get() = LocalYukColors.current.Amber
    val AmberSoft: Color
        @Composable @ReadOnlyComposable get() = LocalYukColors.current.AmberSoft
    val Cyan: Color
        @Composable @ReadOnlyComposable get() = LocalYukColors.current.Cyan
    val Emerald: Color
        @Composable @ReadOnlyComposable get() = LocalYukColors.current.Emerald
    val EmeraldLight: Color
        @Composable @ReadOnlyComposable get() = LocalYukColors.current.EmeraldLight
    val Rose: Color
        @Composable @ReadOnlyComposable get() = LocalYukColors.current.Rose
    val RoseLight: Color
        @Composable @ReadOnlyComposable get() = LocalYukColors.current.RoseLight
    val OnRose: Color
        @Composable @ReadOnlyComposable get() = LocalYukColors.current.OnRose
    val Violet: Color
        @Composable @ReadOnlyComposable get() = LocalYukColors.current.Violet
    val TextPrimary: Color
        @Composable @ReadOnlyComposable get() = LocalYukColors.current.TextPrimary
    val TextSecondary: Color
        @Composable @ReadOnlyComposable get() = LocalYukColors.current.TextSecondary
    val TextMuted: Color
        @Composable @ReadOnlyComposable get() = LocalYukColors.current.TextMuted
    val TextDim: Color
        @Composable @ReadOnlyComposable get() = LocalYukColors.current.TextDim
    val GoldAccent: Color
        @Composable @ReadOnlyComposable get() = LocalYukColors.current.GoldAccent
    val CurtainOverlay: Color
        @Composable @ReadOnlyComposable get() = LocalYukColors.current.CurtainOverlay
    val QrScannerPillBg: Color
        @Composable @ReadOnlyComposable get() = LocalYukColors.current.QrScannerPillBg
}

@Composable
fun rememberYukHapticTrigger(): () -> Unit {
    val enabled = LocalHapticEnabled.current
    val haptic: HapticFeedback = LocalHapticFeedback.current
    return remember(enabled, haptic) {
        {
            if (enabled) {
                haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
            }
        }
    }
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

fun parseHexColor(hex: String?, fallback: Color = LightYukColors.Amber): Color {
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
    val color = parseHexColor(avatarHex, YukColors.Amber)
    Box(
        modifier = Modifier
            .size(size)
            .clip(CircleShape)
            .background(color.copy(alpha = 0.22f))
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
    val accent = if (isError) YukColors.Rose else YukColors.Emerald
    val bg = accent.copy(alpha = 0.14f)
    val border = accent.copy(alpha = 0.45f)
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
            color = accent,
            fontSize = 12.sp,
            lineHeight = 17.sp,
        )
    }
}
