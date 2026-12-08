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
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.hapticfeedback.HapticFeedback
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import id.yukmain.host.data.PackManager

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
    val OnAmber: Color,
    val Terracotta: Color,
    val Cyan: Color,
    val OnCyan: Color,
    val Emerald: Color,
    val EmeraldLight: Color,
    val OnEmerald: Color,
    val Rose: Color,
    val RoseLight: Color,
    val OnRose: Color,
    val Violet: Color,
    val OnViolet: Color,
    val TextPrimary: Color,
    val TextSecondary: Color,
    val TextMuted: Color,
    val TextDim: Color,
    val GoldAccent: Color,
    val CurtainOverlay: Color,
    val QrScannerPillBg: Color,
)

val LightYukColors = YukColorPalette(
    isDark = false,
    BgDeep = Color(0xFFF6F7FB),
    SurfaceCard = Color(0xFFFFFFFF),
    SurfaceElevated = Color(0xFFF1F5F9),
    BorderSubtle = Color(0xFFE2E8F0),
    BorderStrong = Color(0xFFCBD5E1),
    Amber = Color(0xFFF59E0B),
    AmberSoft = Color(0xFFB45309),
    OnAmber = Color(0xFF0F172A),
    Terracotta = Color(0xFFE05A47),
    Cyan = Color(0xFF0284C7),
    OnCyan = Color(0xFFFFFFFF),
    Emerald = Color(0xFF047857),
    EmeraldLight = Color(0xFF059669),
    OnEmerald = Color(0xFFFFFFFF),
    Rose = Color(0xFFBE123C),
    RoseLight = Color(0xFFE11D48),
    OnRose = Color(0xFFFFFFFF),
    Violet = Color(0xFF6D28D9),
    OnViolet = Color(0xFFFFFFFF),
    TextPrimary = Color(0xFF0F172A),
    TextSecondary = Color(0xFF334155),
    TextMuted = Color(0xFF475569),
    TextDim = Color(0xFF64748B),
    GoldAccent = Color(0xFFB45309),
    CurtainOverlay = Color(0xFAF6F7FB),
    QrScannerPillBg = Color(0xEEFFFFFF),
)

val DarkYukColors = YukColorPalette(
    isDark = true,
    BgDeep = Color(0xFF0F1322),
    SurfaceCard = Color(0xFF181E34),
    SurfaceElevated = Color(0xFF222A45),
    BorderSubtle = Color(0x1EFFFFFF),
    BorderStrong = Color(0x38FFFFFF),
    Amber = Color(0xFFF59E0B),
    AmberSoft = Color(0xFFFBBF24),
    OnAmber = Color(0xFF0F172A),
    Terracotta = Color(0xFFE05A47),
    Cyan = Color(0xFF38BDF8),
    OnCyan = Color(0xFF0F172A),
    Emerald = Color(0xFF10B981),
    EmeraldLight = Color(0xFF34D399),
    OnEmerald = Color(0xFF052E16),
    Rose = Color(0xFFFB7185),
    RoseLight = Color(0xFFFDA4AF),
    OnRose = Color(0xFF0F172A),
    Violet = Color(0xFFC4B5FD),
    OnViolet = Color(0xFF1E1B4B),
    TextPrimary = Color(0xFFF1F5F9),
    TextSecondary = Color(0xFFCBD5E1),
    TextMuted = Color(0xFF94A3B8),
    TextDim = Color(0xFF94A3B8),
    GoldAccent = Color(0xFFFBBF24),
    CurtainOverlay = Color(0xFA0F1322),
    QrScannerPillBg = Color(0xEE181E34),
)

val LocalYukColors = staticCompositionLocalOf { DarkYukColors }
val LocalHapticEnabled = staticCompositionLocalOf { true }

val YukPrimaryGradientBrush = Brush.horizontalGradient(
    colors = listOf(
        Color(0xFFFBBF24),
        Color(0xFFF97316),
        Color(0xFFF43F5E),
    ),
)

val YukEmblemFrameBrush = Brush.linearGradient(
    colors = listOf(
        Color(0xFFFBBF24),
        Color(0xFFF97316),
        Color(0xFFF43F5E),
    ),
)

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
    val OnAmber: Color
        @Composable @ReadOnlyComposable get() = LocalYukColors.current.OnAmber
    val Terracotta: Color
        @Composable @ReadOnlyComposable get() = LocalYukColors.current.Terracotta
    val Cyan: Color
        @Composable @ReadOnlyComposable get() = LocalYukColors.current.Cyan
    val OnCyan: Color
        @Composable @ReadOnlyComposable get() = LocalYukColors.current.OnCyan
    val Emerald: Color
        @Composable @ReadOnlyComposable get() = LocalYukColors.current.Emerald
    val EmeraldLight: Color
        @Composable @ReadOnlyComposable get() = LocalYukColors.current.EmeraldLight
    val OnEmerald: Color
        @Composable @ReadOnlyComposable get() = LocalYukColors.current.OnEmerald
    val Rose: Color
        @Composable @ReadOnlyComposable get() = LocalYukColors.current.Rose
    val RoseLight: Color
        @Composable @ReadOnlyComposable get() = LocalYukColors.current.RoseLight
    val OnRose: Color
        @Composable @ReadOnlyComposable get() = LocalYukColors.current.OnRose
    val Violet: Color
        @Composable @ReadOnlyComposable get() = LocalYukColors.current.Violet
    val OnViolet: Color
        @Composable @ReadOnlyComposable get() = LocalYukColors.current.OnViolet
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
fun Modifier.yukKawungBackground(): Modifier {
    val bg = YukColors.BgDeep
    val isDark = YukColors.isDark
    val dotColorA = if (isDark) Color(0x14F59E0B) else Color(0x12D97706)
    val dotColorB = if (isDark) Color(0x0F10B981) else Color(0x0F0F172A)
    return this
        .background(bg)
        .drawBehind {
            val stepPx = 28.dp.toPx()
            val halfStep = stepPx / 2f
            val dotRadius = 1.4.dp.toPx()
            var y = 0f
            while (y <= size.height) {
                var x = 0f
                while (x <= size.width) {
                    drawCircle(color = dotColorA, radius = dotRadius, center = Offset(x, y))
                    drawCircle(
                        color = dotColorB,
                        radius = dotRadius,
                        center = Offset(x + halfStep, y + halfStep),
                    )
                    x += stepPx
                }
                y += stepPx
            }
        }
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
    focusedContainerColor = YukColors.SurfaceElevated,
    unfocusedContainerColor = YukColors.SurfaceElevated,
    focusedLabelColor = YukColors.AmberSoft,
    unfocusedLabelColor = YukColors.TextMuted,
    focusedPlaceholderColor = YukColors.TextMuted,
    unfocusedPlaceholderColor = YukColors.TextMuted,
    cursorColor = YukColors.AmberSoft,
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
    val packManager = remember(context) { PackManager.getInstance(context) }
    val packState by packManager.state.collectAsState()
    return remember(assetPath, packState.catalogRevision) {
        runCatching {
            packManager.openPackAssetStream(assetPath)?.use { stream ->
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
            .clip(RoundedCornerShape(12.dp))
            .background(bg)
            .border(1.dp, border, RoundedCornerShape(12.dp))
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
