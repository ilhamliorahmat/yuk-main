package id.yukmain.host.ui.games

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color as AndroidColor
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RadialGradient
import android.graphics.RectF
import android.graphics.Shader
import android.util.LruCache
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.FilterQuality
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import id.yukmain.host.ui.parseHexColor
import kotlin.math.PI
import kotlin.math.roundToInt

/**
 * Procedural 256x256 character standee generator matching the web's
 * `lib/games/ular-tangga/pawn-art.ts` and `lib/games/bos-kaki-lima/pawn-art.ts`.
 * Rasterizes once per (characterId, colorHex, artStyle) into an LruCache<String, ImageBitmap>
 * so 60fps board animations allocate zero bitmaps per frame.
 */
object NativePawnArtRenderer {
    private const val SPRITE_SIZE = 256
    private val bitmapCache = LruCache<String, ImageBitmap>(96)

    fun getUlarStandee(
        heroClass: String,
        avatarColorHex: String?,
        artStyle: String = "nusantara",
    ): ImageBitmap {
        val safeHex = normalizeHex(avatarColorHex, "#F59E0B")
        val normalizedClass = heroClass.lowercase().trim()
        val key = "ular:$normalizedClass:$safeHex:$artStyle"
        bitmapCache.get(key)?.let { return it }

        val bmp = Bitmap.createBitmap(SPRITE_SIZE, SPRITE_SIZE, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(bmp)

        val haloColor = when (artStyle) {
            "cyber" -> AndroidColor.parseColor("#22D3EE")
            "mistis" -> AndroidColor.parseColor("#C084FC")
            else -> AndroidColor.parseColor("#FBBF24")
        }
        val accent = AndroidColor.parseColor(safeHex)
        val accentDark = adjustColor(accent, -48)
        val accentLight = adjustColor(accent, 48)

        val bgPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            shader = RadialGradient(
                128f,
                136f,
                104f,
                intArrayOf(
                    withAlpha(haloColor, 52),
                    withAlpha(accent, 28),
                    AndroidColor.TRANSPARENT,
                ),
                floatArrayOf(0f, 0.6f, 1f),
                Shader.TileMode.CLAMP,
            )
        }
        canvas.drawRect(0f, 0f, 256f, 256f, bgPaint)

        when (normalizedClass) {
            "ksatria" -> drawKsatria(canvas, accent, accentDark, accentLight)
            "pencuri" -> drawPencuri(canvas, accent, accentDark, accentLight)
            "penyihir" -> drawPenyihir(canvas, accent, accentDark, accentLight)
            else -> drawTabib(canvas, accent, accentDark, accentLight)
        }

        val img = bmp.asImageBitmap()
        bitmapCache.put(key, img)
        return img
    }

    fun getBosStandee(
        pawnId: String?,
        avatarColorHex: String?,
    ): ImageBitmap {
        val safeHex = normalizeHex(avatarColorHex, "#F59E0B")
        val normalizedId = (pawnId ?: "bakso").lowercase().trim()
        val key = "bos:$normalizedId:$safeHex"
        bitmapCache.get(key)?.let { return it }

        val bmp = Bitmap.createBitmap(SPRITE_SIZE, SPRITE_SIZE, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(bmp)

        val accent = AndroidColor.parseColor(safeHex)
        val accentDark = adjustColor(accent, -48)
        val accentLight = adjustColor(accent, 48)

        val bgPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            shader = RadialGradient(
                128f,
                134f,
                104f,
                intArrayOf(
                    withAlpha(accent, 68),
                    withAlpha(AndroidColor.parseColor("#FBBF24"), 24),
                    AndroidColor.TRANSPARENT,
                ),
                floatArrayOf(0f, 0.6f, 1f),
                Shader.TileMode.CLAMP,
            )
        }
        canvas.drawRect(0f, 0f, 256f, 256f, bgPaint)

        when (normalizedId) {
            "bakso" -> drawAbangBakso(canvas, accent, accentDark, accentLight)
            "kopi" -> drawBosKopi(canvas, accent, accentDark, accentLight)
            "padang" -> drawIbuPadang(canvas, accent, accentDark, accentLight)
            "martabak" -> drawJuraganMartabak(canvas, accent, accentDark, accentLight)
            "jamu" -> drawMbakJamu(canvas, accent, accentDark, accentLight)
            else -> drawBangSate(canvas, accent, accentDark, accentLight)
        }

        val img = bmp.asImageBitmap()
        bitmapCache.put(key, img)
        return img
    }

    // ===================== HELPERS =====================

    private fun normalizeHex(hex: String?, fallback: String): String {
        if (hex.isNullOrBlank()) return fallback
        val clean = hex.trim()
        return if (Regex("^#[0-9a-fA-F]{6}$").matches(clean)) clean else fallback
    }

    private fun adjustColor(color: Int, delta: Int): Int {
        val r = (AndroidColor.red(color) + delta).coerceIn(0, 255)
        val g = (AndroidColor.green(color) + delta).coerceIn(0, 255)
        val b = (AndroidColor.blue(color) + delta).coerceIn(0, 255)
        return AndroidColor.rgb(r, g, b)
    }

    private fun withAlpha(color: Int, alpha: Int): Int {
        return AndroidColor.argb(
            alpha.coerceIn(0, 255),
            AndroidColor.red(color),
            AndroidColor.green(color),
            AndroidColor.blue(color),
        )
    }

    private fun c(hex: String): Int = AndroidColor.parseColor(hex)

    private fun drawOutlinedPath(
        canvas: Canvas,
        path: Path,
        fillColor: Int? = null,
        shader: Shader? = null,
        strokeColor: Int = c("#090D16"),
        lineWidth: Float = 4.5f,
    ) {
        val fillPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.FILL
            if (shader != null) this.shader = shader else color = fillColor ?: AndroidColor.WHITE
        }
        canvas.drawPath(path, fillPaint)

        val strokePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.STROKE
            color = strokeColor
            strokeWidth = lineWidth
            strokeJoin = Paint.Join.ROUND
            strokeCap = Paint.Cap.ROUND
        }
        canvas.drawPath(path, strokePaint)
    }

    private fun drawOutlinedRoundRect(
        canvas: Canvas,
        left: Float,
        top: Float,
        right: Float,
        bottom: Float,
        radius: Float,
        fillColor: Int? = null,
        shader: Shader? = null,
        strokeColor: Int = c("#090D16"),
        lineWidth: Float = 4.5f,
    ) {
        val path = Path().apply {
            addRoundRect(RectF(left, top, right, bottom), radius, radius, Path.Direction.CW)
        }
        drawOutlinedPath(canvas, path, fillColor, shader, strokeColor, lineWidth)
    }

    private fun drawOutlinedCircle(
        canvas: Canvas,
        cx: Float,
        cy: Float,
        radius: Float,
        fillColor: Int? = null,
        shader: Shader? = null,
        strokeColor: Int = c("#090D16"),
        lineWidth: Float = 4.5f,
    ) {
        val path = Path().apply {
            addCircle(cx, cy, radius, Path.Direction.CW)
        }
        drawOutlinedPath(canvas, path, fillColor, shader, strokeColor, lineWidth)
    }

    private fun drawOutlinedOval(
        canvas: Canvas,
        cx: Float,
        cy: Float,
        rx: Float,
        ry: Float,
        fillColor: Int? = null,
        shader: Shader? = null,
        strokeColor: Int = c("#090D16"),
        lineWidth: Float = 4.5f,
    ) {
        val path = Path().apply {
            addOval(RectF(cx - rx, cy - ry, cx + rx, cy + ry), Path.Direction.CW)
        }
        drawOutlinedPath(canvas, path, fillColor, shader, strokeColor, lineWidth)
    }

    private fun radToDeg(rad: Float): Float = (rad * 180.0 / PI).toFloat()

    // ===================== ULAR TANGGA HEROES =====================

    private fun drawKsatria(
        canvas: Canvas,
        accent: Int,
        accentDark: Int,
        accentLight: Int,
    ) {
        // Broadsword behind right shoulder
        canvas.save()
        canvas.translate(168f, 86f)
        canvas.rotate(radToDeg(0.42f))
        val bladeShader = LinearGradient(
            -8f, -56f, 8f, 20f,
            intArrayOf(c("#F8FAFC"), c("#CBD5E1"), c("#64748B")),
            floatArrayOf(0f, 0.5f, 1f),
            Shader.TileMode.CLAMP,
        )
        val bladePath = Path().apply {
            moveTo(0f, -64f)
            lineTo(9f, -46f)
            lineTo(7f, 26f)
            lineTo(-7f, 26f)
            lineTo(-9f, -46f)
            close()
        }
        drawOutlinedPath(canvas, bladePath, shader = bladeShader, strokeColor = c("#0F172A"), lineWidth = 4f)
        drawOutlinedRoundRect(canvas, -18f, 22f, 18f, 31f, 4f, fillColor = c("#F59E0B"), strokeColor = c("#0F172A"), lineWidth = 3.5f)
        canvas.restore()

        // Flowing helmet plume
        val plumeShader = LinearGradient(
            86f, 16f, 152f, 72f,
            intArrayOf(accentLight, accent, accentDark),
            floatArrayOf(0f, 0.55f, 1f),
            Shader.TileMode.CLAMP,
        )
        val plumePath = Path().apply {
            moveTo(118f, 44f)
            cubicTo(106f, 12f, 164f, 14f, 178f, 48f)
            cubicTo(164f, 52f, 146f, 56f, 134f, 62f)
            close()
        }
        drawOutlinedPath(canvas, plumePath, shader = plumeShader)

        // Armored chest & tabard
        val armorShader = LinearGradient(
            76f, 136f, 180f, 222f,
            intArrayOf(c("#94A3B8"), c("#64748B"), c("#334155")),
            floatArrayOf(0f, 0.5f, 1f),
            Shader.TileMode.CLAMP,
        )
        val chestPath = Path().apply {
            moveTo(64f, 214f)
            quadTo(68f, 146f, 128f, 140f)
            quadTo(188f, 146f, 192f, 214f)
            close()
        }
        drawOutlinedPath(canvas, chestPath, shader = armorShader)

        // Diagonal heraldic sash
        val sashPath = Path().apply {
            moveTo(92f, 148f)
            lineTo(118f, 143f)
            lineTo(176f, 212f)
            lineTo(148f, 214f)
            close()
        }
        drawOutlinedPath(canvas, sashPath, fillColor = accent, lineWidth = 3.5f)

        // Riveted shoulder pauldrons
        listOf(78f to -0.2f, 176f to 0.2f).forEach { (cx, tilt) ->
            canvas.save()
            canvas.translate(cx, 158f)
            canvas.rotate(radToDeg(tilt))
            val pauldronPath = Path().apply {
                addArc(RectF(-24f, -16f, 24f, 16f), 162f, 225f)
                close()
            }
            drawOutlinedPath(canvas, pauldronPath, fillColor = c("#CBD5E1"))
            val rivetPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = c("#FBBF24") }
            canvas.drawCircle(0f, -3f, 3.5f, rivetPaint)
            canvas.restore()
        }

        // Sallet Great-Helm
        val helmShader = LinearGradient(
            88f, 52f, 164f, 146f,
            intArrayOf(c("#F1F5F9"), c("#94A3B8"), c("#475569")),
            floatArrayOf(0f, 0.45f, 1f),
            Shader.TileMode.CLAMP,
        )
        val helmPath = Path().apply {
            moveTo(90f, 114f)
            cubicTo(86f, 62f, 108f, 44f, 128f, 44f)
            cubicTo(148f, 44f, 170f, 62f, 166f, 114f)
            lineTo(154f, 146f)
            lineTo(128f, 154f)
            lineTo(102f, 146f)
            close()
        }
        drawOutlinedPath(canvas, helmPath, shader = helmShader)

        // T-visor slit + glowing eyes
        val visorPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = c("#0B1018") }
        canvas.drawRoundRect(RectF(102f, 92f, 154f, 103f), 4f, 4f, visorPaint)
        canvas.drawRoundRect(RectF(123f, 96f, 133f, 130f), 4f, 4f, visorPaint)
        val eyeSlitPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = c("#38BDF8") }
        canvas.drawRect(108f, 95f, 119f, 99f, eyeSlitPaint)
        canvas.drawRect(137f, 95f, 148f, 99f, eyeSlitPaint)

        // Foreground Kite Shield
        canvas.save()
        canvas.translate(78f, 178f)
        canvas.rotate(radToDeg(-0.14f))
        val shieldShader = LinearGradient(
            -26f, -34f, 26f, 38f,
            intArrayOf(accentLight, accent, accentDark),
            floatArrayOf(0f, 0.6f, 1f),
            Shader.TileMode.CLAMP,
        )
        val shieldPath = Path().apply {
            moveTo(0f, -34f)
            lineTo(28f, -22f)
            quadTo(28f, 16f, 0f, 38f)
            quadTo(-28f, 16f, -28f, -22f)
            close()
        }
        drawOutlinedPath(canvas, shieldPath, shader = shieldShader, strokeColor = c("#FBBF24"), lineWidth = 5f)
        drawOutlinedCircle(canvas, 0f, -2f, 8f, fillColor = c("#FDE68A"), strokeColor = c("#0F172A"), lineWidth = 3f)
        canvas.restore()
    }

    private fun drawPencuri(
        canvas: Canvas,
        accent: Int,
        accentDark: Int,
        accentLight: Int,
    ) {
        // Twin curved keris daggers behind shoulders
        listOf(66f to -0.58f, 190f to 0.58f).forEach { (x, ang) ->
            canvas.save()
            canvas.translate(x, 128f)
            canvas.rotate(radToDeg(ang))
            val daggerPath = Path().apply {
                moveTo(0f, -56f)
                quadTo(13f, -24f, 5f, 16f)
                lineTo(-5f, 16f)
                quadTo(-4f, -22f, 0f, -56f)
                close()
            }
            drawOutlinedPath(canvas, daggerPath, fillColor = c("#E2E8F0"), lineWidth = 4f)
            drawOutlinedRoundRect(canvas, -11f, 14f, 11f, 21f, 3f, fillColor = c("#F59E0B"), lineWidth = 3f)
            canvas.restore()
        }

        // Leather cloak
        val leatherShader = LinearGradient(
            74f, 134f, 180f, 220f,
            intArrayOf(c("#334155"), c("#1E293B"), c("#0F172A")),
            floatArrayOf(0f, 0.6f, 1f),
            Shader.TileMode.CLAMP,
        )
        val cloakPath = Path().apply {
            moveTo(64f, 214f)
            quadTo(72f, 140f, 128f, 136f)
            quadTo(184f, 140f, 192f, 214f)
            close()
        }
        drawOutlinedPath(canvas, cloakPath, shader = leatherShader)

        // Crossed leather belt straps
        val strapPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = c("#92400E")
            strokeWidth = 8f
            style = Paint.Style.STROKE
            strokeCap = Paint.Cap.ROUND
        }
        canvas.drawLine(86f, 152f, 166f, 206f, strapPaint)
        canvas.drawLine(168f, 152f, 88f, 206f, strapPaint)

        // Coin pouch at hip
        drawOutlinedCircle(canvas, 160f, 194f, 15f, fillColor = c("#F59E0B"), lineWidth = 3.5f)
        val coinGleam = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = c("#FEF3C7") }
        canvas.drawCircle(156f, 189f, 4f, coinGleam)

        // Pointed rogue hood
        val hoodShader = LinearGradient(
            84f, 42f, 168f, 148f,
            intArrayOf(c("#475569"), c("#1E293B"), c("#090D16")),
            floatArrayOf(0f, 0.5f, 1f),
            Shader.TileMode.CLAMP,
        )
        val hoodPath = Path().apply {
            moveTo(82f, 132f)
            cubicTo(78f, 72f, 108f, 36f, 136f, 34f)
            cubicTo(156f, 34f, 178f, 72f, 174f, 132f)
            quadTo(128f, 148f, 82f, 132f)
            close()
        }
        drawOutlinedPath(canvas, hoodPath, shader = hoodShader)

        // Shadowed face void
        val faceVoidPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = c("#060911") }
        canvas.drawOval(RectF(99f, 78f, 157f, 130f), faceVoidPaint)

        // Sharp glowing rogue eyes
        val eyePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = c("#FBBF24") }
        val leftEye = Path().apply {
            moveTo(108f, 97f); lineTo(122f, 101f); lineTo(111f, 106f); close()
        }
        val rightEye = Path().apply {
            moveTo(148f, 97f); lineTo(134f, 101f); lineTo(145f, 106f); close()
        }
        canvas.drawPath(leftEye, eyePaint)
        canvas.drawPath(rightEye, eyePaint)

        // Dynamic neck scarf & trailing tail
        val scarfShader = LinearGradient(
            84f, 114f, 184f, 166f,
            intArrayOf(accentLight, accent, accentDark),
            floatArrayOf(0f, 0.5f, 1f),
            Shader.TileMode.CLAMP,
        )
        val tailPath = Path().apply {
            moveTo(156f, 128f)
            cubicTo(186f, 124f, 206f, 142f, 198f, 164f)
            cubicTo(180f, 156f, 166f, 148f, 148f, 148f)
            close()
        }
        drawOutlinedPath(canvas, tailPath, shader = scarfShader)
        drawOutlinedRoundRect(canvas, 92f, 116f, 164f, 146f, 14f, shader = scarfShader)
    }

    private fun drawPenyihir(
        canvas: Canvas,
        accent: Int,
        accentDark: Int,
        accentLight: Int,
    ) {
        // Ornate Arcane Staff + Crystal Orb
        val staffPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = c("#78350F")
            strokeWidth = 8f
            strokeCap = Paint.Cap.ROUND
            style = Paint.Style.STROKE
        }
        val staffOutline = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = c("#090D16")
            strokeWidth = 2.5f
            strokeCap = Paint.Cap.ROUND
            style = Paint.Style.STROKE
        }
        canvas.drawLine(180f, 216f, 186f, 78f, staffPaint)
        canvas.drawLine(180f, 216f, 186f, 78f, staffOutline)

        val orbGlowPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            shader = RadialGradient(
                186f, 62f, 24f,
                intArrayOf(AndroidColor.WHITE, accentLight, accent, AndroidColor.TRANSPARENT),
                floatArrayOf(0f, 0.35f, 0.75f, 1f),
                Shader.TileMode.CLAMP,
            )
        }
        canvas.drawCircle(186f, 62f, 26f, orbGlowPaint)
        drawOutlinedCircle(canvas, 186f, 62f, 12f, fillColor = accentLight, strokeColor = c("#0F172A"), lineWidth = 3.5f)

        // Flowing wizard cloak
        val robeShader = LinearGradient(
            68f, 134f, 174f, 220f,
            intArrayOf(c("#4C1D95"), c("#312E81"), c("#1E1B4B")),
            floatArrayOf(0f, 0.55f, 1f),
            Shader.TileMode.CLAMP,
        )
        val robePath = Path().apply {
            moveTo(64f, 214f)
            quadTo(72f, 142f, 124f, 136f)
            quadTo(176f, 142f, 184f, 214f)
            close()
        }
        drawOutlinedPath(canvas, robePath, shader = robeShader)

        // Mantle collar
        val collarShader = LinearGradient(
            82f, 132f, 166f, 174f,
            intArrayOf(accentLight, accent, accentDark),
            floatArrayOf(0f, 0.5f, 1f),
            Shader.TileMode.CLAMP,
        )
        val collarPath = Path().apply {
            moveTo(84f, 152f)
            quadTo(124f, 184f, 164f, 152f)
            lineTo(148f, 136f)
            quadTo(124f, 150f, 100f, 136f)
            close()
        }
        drawOutlinedPath(canvas, collarPath, shader = collarShader)

        // Face & glowing eyes
        drawOutlinedCircle(canvas, 124f, 114f, 26f, fillColor = c("#1E1B4B"))
        val eyesPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = c("#38BDF8") }
        canvas.drawCircle(114f, 112f, 4f, eyesPaint)
        canvas.drawCircle(134f, 112f, 4f, eyesPaint)

        // Tall crooked wizard hat
        val hatShader = LinearGradient(
            76f, 20f, 168f, 104f,
            intArrayOf(c("#6D28D9"), c("#3B0764"), c("#1E1B4B")),
            floatArrayOf(0f, 0.6f, 1f),
            Shader.TileMode.CLAMP,
        )
        val hatPath = Path().apply {
            moveTo(82f, 94f)
            cubicTo(96f, 54f, 114f, 18f, 156f, 24f)
            cubicTo(140f, 44f, 152f, 68f, 162f, 94f)
            close()
        }
        drawOutlinedPath(canvas, hatPath, shader = hatShader)

        // Hat band + gem buckle
        drawOutlinedRoundRect(canvas, 88f, 78f, 160f, 92f, 5f, fillColor = accent)
        drawOutlinedCircle(canvas, 124f, 85f, 6f, fillColor = c("#FDE047"), strokeColor = c("#0F172A"), lineWidth = 2.5f)

        // Wide curved hat brim
        canvas.save()
        canvas.translate(124f, 96f)
        canvas.rotate(radToDeg(-0.05f))
        drawOutlinedOval(canvas, 0f, 0f, 56f, 12f, fillColor = c("#4C1D95"))
        canvas.restore()
    }

    private fun drawTabib(
        canvas: Canvas,
        accent: Int,
        accentDark: Int,
        accentLight: Int,
    ) {
        // Apothecary Lantern-Staff
        val staffPath = Path().apply {
            moveTo(64f, 214f)
            lineTo(64f, 82f)
            quadTo(64f, 56f, 86f, 58f)
        }
        val staffPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = c("#92400E")
            strokeWidth = 7.5f
            strokeCap = Paint.Cap.ROUND
            style = Paint.Style.STROKE
        }
        val staffOutline = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = c("#090D16")
            strokeWidth = 2.5f
            strokeCap = Paint.Cap.ROUND
            style = Paint.Style.STROKE
        }
        canvas.drawPath(staffPath, staffPaint)
        canvas.drawPath(staffPath, staffOutline)

        // Hanging glowing lantern
        val lanternGlow = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            shader = RadialGradient(
                86f, 84f, 24f,
                intArrayOf(c("#FEF08A"), c("#34D399"), AndroidColor.TRANSPARENT),
                floatArrayOf(0f, 0.45f, 1f),
                Shader.TileMode.CLAMP,
            )
        }
        canvas.drawCircle(86f, 84f, 24f, lanternGlow)
        drawOutlinedRoundRect(canvas, 76f, 70f, 96f, 96f, 6f, fillColor = c("#6EE7B7"), strokeColor = c("#0F172A"), lineWidth = 3.5f)

        // Layered healer vestments
        val vestShader = LinearGradient(
            76f, 134f, 184f, 220f,
            intArrayOf(c("#E2E8F0"), c("#94A3B8"), c("#475569")),
            floatArrayOf(0f, 0.55f, 1f),
            Shader.TileMode.CLAMP,
        )
        val vestPath = Path().apply {
            moveTo(74f, 214f)
            quadTo(80f, 140f, 132f, 136f)
            quadTo(184f, 140f, 192f, 214f)
            close()
        }
        drawOutlinedPath(canvas, vestPath, shader = vestShader)

        // Draped capelet
        val capeShader = LinearGradient(
            84f, 134f, 184f, 186f,
            intArrayOf(accentLight, accent, accentDark),
            floatArrayOf(0f, 0.55f, 1f),
            Shader.TileMode.CLAMP,
        )
        val capePath = Path().apply {
            moveTo(86f, 156f)
            quadTo(132f, 188f, 178f, 156f)
            lineTo(164f, 136f)
            quadTo(132f, 148f, 100f, 136f)
            close()
        }
        drawOutlinedPath(canvas, capePath, shader = capeShader)

        // Emerald cross clasp
        val crossFill = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = c("#34D399") }
        val crossStroke = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = c("#090D16")
            style = Paint.Style.STROKE
            strokeWidth = 3f
        }
        val crossPath = Path().apply {
            addRoundRect(RectF(128f, 154f, 136f, 176f), 2f, 2f, Path.Direction.CW)
            addRoundRect(RectF(121f, 161f, 143f, 169f), 2f, 2f, Path.Direction.CW)
        }
        canvas.drawPath(crossPath, crossFill)
        canvas.drawPath(crossPath, crossStroke)

        // Serene Healer Hood
        val cowlShader = LinearGradient(
            90f, 48f, 172f, 144f,
            intArrayOf(c("#0F766E"), c("#115E59"), c("#134E4A")),
            floatArrayOf(0f, 0.55f, 1f),
            Shader.TileMode.CLAMP,
        )
        val cowlPath = Path().apply {
            moveTo(88f, 128f)
            cubicTo(86f, 66f, 110f, 44f, 132f, 44f)
            cubicTo(154f, 44f, 178f, 66f, 176f, 128f)
            quadTo(132f, 146f, 88f, 128f)
            close()
        }
        drawOutlinedPath(canvas, cowlPath, shader = cowlShader)

        // Warm face
        drawOutlinedOval(canvas, 132f, 104f, 24f, 25f, fillColor = c("#FDE68A"), strokeColor = c("#0F172A"), lineWidth = 3.5f)
        val eyeDot = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = c("#0F172A") }
        canvas.drawCircle(123f, 102f, 3f, eyeDot)
        canvas.drawCircle(141f, 102f, 3f, eyeDot)

        // Brass & Emerald Forehead Circlet
        val circletPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = c("#FBBF24")
            style = Paint.Style.STROKE
            strokeWidth = 5f
        }
        canvas.drawArc(RectF(110f, 60f, 154f, 104f), 202f, 136f, false, circletPaint)
        drawOutlinedCircle(canvas, 132f, 74f, 5.5f, fillColor = c("#34D399"), lineWidth = 2.5f)
    }

    // ===================== BOS KAKI LIMA VENDORS =====================

    private fun drawCheeryFace(
        canvas: Canvas,
        cx: Float,
        cy: Float,
        r: Float,
        skin: Int = c("#FCD9B6"),
        browOffset: Float = 0f,
    ) {
        drawOutlinedCircle(canvas, cx, cy, r, fillColor = skin, lineWidth = 4f)

        // Rosy cheeks
        val cheekPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = withAlpha(c("#F43F5E"), 90)
        }
        canvas.drawCircle(cx - r * 0.5f, cy + r * 0.18f, r * 0.16f, cheekPaint)
        canvas.drawCircle(cx + r * 0.5f, cy + r * 0.18f, r * 0.16f, cheekPaint)

        // Eyes
        val eyePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = c("#0F172A") }
        canvas.drawCircle(cx - r * 0.34f, cy - r * 0.08f + browOffset, r * 0.13f, eyePaint)
        canvas.drawCircle(cx + r * 0.34f, cy - r * 0.08f + browOffset, r * 0.13f, eyePaint)

        // Eye sparkle
        val sparklePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = AndroidColor.WHITE }
        canvas.drawCircle(cx - r * 0.37f, cy - r * 0.12f + browOffset, r * 0.05f, sparklePaint)
        canvas.drawCircle(cx + r * 0.31f, cy - r * 0.12f + browOffset, r * 0.05f, sparklePaint)

        // Happy open smile
        val smilePath = Path().apply {
            val sr = r * 0.34f
            val sy = cy + r * 0.15f
            addArc(RectF(cx - sr, sy - sr, cx + sr, sy + sr), 18f, 144f)
            close()
        }
        drawOutlinedPath(canvas, smilePath, fillColor = c("#991B1B"), lineWidth = 2.8f)
    }

    private fun drawAbangBakso(
        canvas: Canvas,
        accent: Int,
        accentDark: Int,
        accentLight: Int,
    ) {
        // Raised ladle (centong) in right hand
        canvas.save()
        canvas.translate(182f, 118f)
        canvas.rotate(radToDeg(0.28f))
        drawOutlinedRoundRect(canvas, -4f, -36f, 4f, 56f, 4f, fillColor = c("#CBD5E1"), lineWidth = 3.5f)
        drawOutlinedOval(canvas, 0f, -40f, 14f, 10f, fillColor = c("#E2E8F0"), lineWidth = 3.5f)
        canvas.restore()

        // Torso shirt
        val bodyShader = LinearGradient(
            74f, 134f, 182f, 222f,
            intArrayOf(accentLight, accent, accentDark),
            floatArrayOf(0f, 0.5f, 1f),
            Shader.TileMode.CLAMP,
        )
        val bodyPath = Path().apply {
            moveTo(64f, 214f)
            quadTo(72f, 140f, 124f, 136f)
            quadTo(176f, 140f, 184f, 214f)
            close()
        }
        drawOutlinedPath(canvas, bodyPath, shader = bodyShader)

        // White street-vendor apron front
        drawOutlinedRoundRect(canvas, 92f, 148f, 156f, 214f, 10f, fillColor = c("#F8FAFC"), lineWidth = 3.5f)

        // Head & headband
        drawCheeryFace(canvas, 124f, 102f, 34f)
        drawOutlinedRoundRect(canvas, 88f, 68f, 160f, 84f, 7f, fillColor = accent)
        canvas.save()
        canvas.translate(164f, 72f)
        canvas.rotate(radToDeg(-0.35f))
        drawOutlinedOval(canvas, 0f, 0f, 10f, 5f, fillColor = accentLight, lineWidth = 3f)
        canvas.restore()

        // Steaming bakso bowl
        val bowlPath = Path().apply {
            moveTo(52f, 166f)
            lineTo(124f, 166f)
            quadTo(116f, 204f, 88f, 204f)
            quadTo(60f, 204f, 52f, 166f)
            close()
        }
        drawOutlinedPath(canvas, bowlPath, fillColor = c("#E2E8F0"), lineWidth = 4f)
        val stripePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = c("#0284C7") }
        canvas.drawRect(62f, 174f, 114f, 180f, stripePaint)

        // Meatballs inside bowl
        listOf(74f to 163f, 88f to 160f, 102f to 163f).forEach { (bx, by) ->
            drawOutlinedCircle(canvas, bx, by, 8.5f, fillColor = c("#A16207"), lineWidth = 3f)
        }
    }

    private fun drawBosKopi(
        canvas: Canvas,
        accent: Int,
        accentDark: Int,
        accentLight: Int,
    ) {
        // Espresso thermos behind left shoulder
        drawOutlinedRoundRect(canvas, 60f, 108f, 86f, 162f, 8f, fillColor = c("#94A3B8"), lineWidth = 3.5f)
        drawOutlinedRoundRect(canvas, 66f, 98f, 80f, 110f, 3f, fillColor = c("#F59E0B"), lineWidth = 3f)

        // Jacket torso
        val jacketShader = LinearGradient(
            72f, 134f, 180f, 222f,
            intArrayOf(c("#334155"), c("#0F172A")),
            floatArrayOf(0f, 1f),
            Shader.TileMode.CLAMP,
        )
        val jacketPath = Path().apply {
            moveTo(64f, 214f)
            quadTo(72f, 138f, 128f, 134f)
            quadTo(184f, 138f, 192f, 214f)
            close()
        }
        drawOutlinedPath(canvas, jacketPath, shader = jacketShader)

        // Barista sash
        val strapShader = LinearGradient(
            88f, 136f, 168f, 208f,
            intArrayOf(accentLight, accent, accentDark),
            floatArrayOf(0f, 0.5f, 1f),
            Shader.TileMode.CLAMP,
        )
        val strapPath = Path().apply {
            moveTo(94f, 142f)
            lineTo(118f, 138f)
            lineTo(166f, 214f)
            lineTo(140f, 214f)
            close()
        }
        drawOutlinedPath(canvas, strapPath, shader = strapShader, lineWidth = 3.5f)

        // Head + round glasses
        drawCheeryFace(canvas, 128f, 102f, 33f)
        val glassPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = c("#0F172A")
            style = Paint.Style.STROKE
            strokeWidth = 3f
        }
        canvas.drawCircle(116f, 99f, 9f, glassPaint)
        canvas.drawLine(125f, 99f, 131f, 99f, glassPaint)
        canvas.drawCircle(140f, 99f, 9f, glassPaint)

        // Beret cap
        canvas.save()
        canvas.translate(126f, 72f)
        canvas.rotate(radToDeg(-0.12f))
        drawOutlinedOval(canvas, 0f, 0f, 42f, 16f, fillColor = accent)
        canvas.restore()
        drawOutlinedRoundRect(canvas, 120f, 52f, 130f, 62f, 4f, fillColor = accentDark, lineWidth = 3f)

        // Giant iced coffee cup with lid & straw
        val cupPath = Path().apply {
            moveTo(156f, 152f)
            lineTo(196f, 152f)
            lineTo(189f, 208f)
            lineTo(163f, 208f)
            close()
        }
        drawOutlinedPath(canvas, cupPath, fillColor = c("#D97706"), lineWidth = 3.5f)
        drawOutlinedOval(canvas, 176f, 152f, 22f, 6f, fillColor = c("#F8FAFC"), lineWidth = 3f)
        val strawPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = c("#22D3EE")
            strokeWidth = 4.5f
            strokeCap = Paint.Cap.ROUND
        }
        canvas.drawLine(178f, 150f, 186f, 124f, strawPaint)
    }

    private fun drawIbuPadang(
        canvas: Canvas,
        accent: Int,
        accentDark: Int,
        accentLight: Int,
    ) {
        // Kebaya torso
        val dressShader = LinearGradient(
            70f, 134f, 186f, 220f,
            intArrayOf(accentLight, accent, accentDark),
            floatArrayOf(0f, 0.55f, 1f),
            Shader.TileMode.CLAMP,
        )
        val dressPath = Path().apply {
            moveTo(64f, 214f)
            quadTo(72f, 138f, 128f, 134f)
            quadTo(184f, 138f, 192f, 214f)
            close()
        }
        drawOutlinedPath(canvas, dressPath, shader = dressShader)

        // Gold kerudung headwrap
        val kerudungPath = Path().apply {
            addArc(RectF(88f, 60f, 168f, 140f), 153f, 234f)
            close()
        }
        drawOutlinedPath(canvas, kerudungPath, fillColor = c("#F59E0B"))

        drawCheeryFace(canvas, 128f, 102f, 31f)

        // Selendang trim
        val trimPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = accentDark
            style = Paint.Style.STROKE
            strokeWidth = 8f
        }
        canvas.drawArc(RectF(95f, 53f, 161f, 119f), 198f, 144f, false, trimPaint)

        // Iconic stacked Nasi Padang plates balanced on left hand
        listOf(68f to 180f, 76f to 158f, 84f to 136f).forEach { (px, py) ->
            canvas.save()
            canvas.translate(px, py)
            canvas.rotate(radToDeg(-0.06f))
            drawOutlinedOval(canvas, 0f, 0f, 24f, 9f, fillColor = c("#F8FAFC"), lineWidth = 3.5f)
            val rendangPath = Path().apply {
                addArc(RectF(-10f, -12f, 6f, 4f), 180f, 180f)
                close()
            }
            drawOutlinedPath(canvas, rendangPath, fillColor = c("#B45309"), lineWidth = 2.5f)
            canvas.restore()
        }
    }

    private fun drawJuraganMartabak(
        canvas: Canvas,
        accent: Int,
        accentDark: Int,
        accentLight: Int,
    ) {
        // Spatula raised on left
        canvas.save()
        canvas.translate(64f, 126f)
        canvas.rotate(radToDeg(-0.32f))
        drawOutlinedRoundRect(canvas, -4f, -18f, 4f, 58f, 4f, fillColor = c("#92400E"), lineWidth = 3f)
        drawOutlinedRoundRect(canvas, -14f, -46f, 14f, -16f, 5f, fillColor = c("#CBD5E1"), lineWidth = 3.5f)
        canvas.restore()

        // Chef jacket
        val jacketPath = Path().apply {
            moveTo(64f, 214f)
            quadTo(72f, 138f, 128f, 134f)
            quadTo(184f, 138f, 192f, 214f)
            close()
        }
        drawOutlinedPath(canvas, jacketPath, fillColor = c("#F1F5F9"))

        // Kerchief
        val tieShader = LinearGradient(
            104f, 134f, 152f, 176f,
            intArrayOf(accentLight, accent, accentDark),
            floatArrayOf(0f, 0.5f, 1f),
            Shader.TileMode.CLAMP,
        )
        val tiePath = Path().apply {
            moveTo(106f, 138f)
            lineTo(150f, 138f)
            lineTo(128f, 174f)
            close()
        }
        drawOutlinedPath(canvas, tiePath, shader = tieShader, lineWidth = 3.5f)

        drawCheeryFace(canvas, 128f, 104f, 33f)

        // Tall puffy chef toque hat
        drawOutlinedCircle(canvas, 110f, 48f, 18f, fillColor = AndroidColor.WHITE, lineWidth = 4f)
        drawOutlinedCircle(canvas, 146f, 48f, 18f, fillColor = AndroidColor.WHITE, lineWidth = 4f)
        drawOutlinedCircle(canvas, 128f, 42f, 21f, fillColor = AndroidColor.WHITE, lineWidth = 4f)
        drawOutlinedRoundRect(canvas, 92f, 58f, 164f, 78f, 6f, fillColor = accent)

        // Golden Martabak Manis pan on right
        drawOutlinedOval(canvas, 174f, 186f, 30f, 16f, fillColor = c("#1E293B"), lineWidth = 4f)
        drawOutlinedOval(canvas, 174f, 183f, 22f, 11f, fillColor = c("#FBBF24"), lineWidth = 3f)
        val meisesPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = c("#451A03") }
        canvas.drawRect(164f, 180f, 170f, 183f, meisesPaint)
        canvas.drawRect(175f, 184f, 181f, 187f, meisesPaint)
        canvas.drawRect(179f, 178f, 184f, 181f, meisesPaint)
    }

    private fun drawMbakJamu(
        canvas: Canvas,
        accent: Int,
        accentDark: Int,
        accentLight: Int,
    ) {
        // Kebaya
        val kebayaShader = LinearGradient(
            74f, 136f, 182f, 220f,
            intArrayOf(accentLight, accent, accentDark),
            floatArrayOf(0f, 0.55f, 1f),
            Shader.TileMode.CLAMP,
        )
        val kebayaPath = Path().apply {
            moveTo(64f, 214f)
            quadTo(72f, 138f, 128f, 134f)
            quadTo(184f, 138f, 192f, 214f)
            close()
        }
        drawOutlinedPath(canvas, kebayaPath, shader = kebayaShader)

        // Gold batik wrap sash
        val sashPath = Path().apply {
            moveTo(80f, 150f)
            lineTo(106f, 140f)
            lineTo(176f, 214f)
            lineTo(148f, 214f)
            close()
        }
        drawOutlinedPath(canvas, sashPath, fillColor = c("#FBBF24"), lineWidth = 3.5f)

        // Hair bun (konde) + top hair
        drawOutlinedCircle(canvas, 162f, 74f, 16f, fillColor = c("#1E293B"))
        val topHair = Path().apply {
            addArc(RectF(90f, 50f, 162f, 122f), 180f, 180f)
            close()
        }
        drawOutlinedPath(canvas, topHair, fillColor = c("#1E293B"))

        drawCheeryFace(canvas, 126f, 102f, 32f)

        // Bakul jamu bottles peeking out behind basket
        listOf(164f to c("#F59E0B"), 182f to c("#10B981")).forEach { (bx, col) ->
            drawOutlinedRoundRect(canvas, bx - 6f, 122f, bx + 6f, 150f, 4f, fillColor = col, lineWidth = 3f)
        }
        // Woven Bakul Jamu basket
        drawOutlinedRoundRect(canvas, 150f, 146f, 196f, 202f, 10f, fillColor = c("#B45309"), lineWidth = 4f)
    }

    private fun drawBangSate(
        canvas: Canvas,
        accent: Int,
        accentDark: Int,
        accentLight: Int,
    ) {
        // Red-white striped Madura shirt
        val shirtPath = Path().apply {
            moveTo(64f, 214f)
            quadTo(72f, 138f, 128f, 134f)
            quadTo(184f, 138f, 192f, 214f)
            close()
        }
        drawOutlinedPath(canvas, shirtPath, fillColor = AndroidColor.WHITE)

        // Clip stripes inside shirt silhouette
        canvas.save()
        canvas.clipPath(shirtPath)
        val stripePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = c("#DC2626") }
        canvas.drawRect(78f, 148f, 178f, 160f, stripePaint)
        canvas.drawRect(70f, 174f, 186f, 186f, stripePaint)
        canvas.drawRect(64f, 198f, 192f, 210f, stripePaint)
        canvas.restore()
        // Re-stroke shirt outline cleanly over stripes
        val shirtOutline = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.STROKE
            color = c("#090D16")
            strokeWidth = 4.5f
            strokeJoin = Paint.Join.ROUND
        }
        canvas.drawPath(shirtPath, shirtOutline)

        // Open vest in accent
        val vestShader = LinearGradient(
            74f, 136f, 184f, 214f,
            intArrayOf(accentLight, accent, accentDark),
            floatArrayOf(0f, 0.5f, 1f),
            Shader.TileMode.CLAMP,
        )
        val leftVest = Path().apply {
            moveTo(68f, 214f); lineTo(84f, 140f); lineTo(108f, 138f); lineTo(98f, 214f); close()
        }
        val rightVest = Path().apply {
            moveTo(188f, 214f); lineTo(172f, 140f); lineTo(148f, 138f); lineTo(158f, 214f); close()
        }
        drawOutlinedPath(canvas, leftVest, shader = vestShader, lineWidth = 3.5f)
        drawOutlinedPath(canvas, rightVest, shader = vestShader, lineWidth = 3.5f)

        drawCheeryFace(canvas, 128f, 102f, 33f)

        // Bandana headband + mustache
        drawOutlinedRoundRect(canvas, 92f, 66f, 164f, 84f, 8f, fillColor = accent)
        val stachePath = Path().apply {
            addArc(RectF(112f, 107f, 144f, 117f), 180f, 180f)
            close()
        }
        drawOutlinedPath(canvas, stachePath, fillColor = c("#1E293B"), lineWidth = 2.5f)

        // Bamboo fan (kipas sate)
        canvas.save()
        canvas.translate(68f, 164f)
        canvas.rotate(radToDeg(-0.3f))
        drawOutlinedRoundRect(canvas, -22f, -24f, 22f, 14f, 6f, fillColor = c("#D97706"), lineWidth = 3.5f)
        drawOutlinedRoundRect(canvas, -4f, 12f, 4f, 40f, 3f, fillColor = c("#78350F"), lineWidth = 3f)
        canvas.restore()

        // Skewered satay sticks
        canvas.save()
        canvas.translate(184f, 152f)
        canvas.rotate(radToDeg(0.24f))
        val skewerPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = c("#78350F")
            strokeWidth = 4f
            strokeCap = Paint.Cap.ROUND
        }
        canvas.drawLine(0f, 42f, 0f, -34f, skewerPaint)
        listOf(-24f, -10f, 4f).forEach { sy ->
            drawOutlinedRoundRect(canvas, -9f, sy - 6f, 9f, sy + 5f, 4f, fillColor = c("#92400E"), lineWidth = 2.5f)
        }
        canvas.restore()
    }
}

// ===================== COMPOSE STANDEE PREVIEWS & BOARD DRAWING =====================

@Composable
fun UlarHeroStandeePreview(
    heroClass: String,
    avatarColorHex: String?,
    artStyle: String = "nusantara",
    size: Dp = 44.dp,
    modifier: Modifier = Modifier,
) {
    val bitmap = remember(heroClass, avatarColorHex, artStyle) {
        NativePawnArtRenderer.getUlarStandee(heroClass, avatarColorHex, artStyle)
    }
    val accent = parseHexColor(avatarColorHex)
    Canvas(modifier = modifier.size(size)) {
        val w = this.size.width
        val h = this.size.height
        // Contact shadow + espresso pedestal
        drawOval(
            color = Color(0xFF3D2C2E).copy(alpha = 0.28f),
            topLeft = Offset(w * 0.18f, h * 0.84f),
            size = Size(w * 0.64f, h * 0.14f),
        )
        drawOval(
            color = Color(0xFF3D2C2E),
            topLeft = Offset(w * 0.20f, h * 0.78f),
            size = Size(w * 0.60f, h * 0.16f),
        )
        drawOval(
            color = accent.copy(alpha = 0.92f),
            topLeft = Offset(w * 0.27f, h * 0.81f),
            size = Size(w * 0.46f, h * 0.09f),
        )
        val imgSize = (w * 0.92f).roundToInt().coerceAtLeast(1)
        val left = ((w - imgSize) * 0.5f).roundToInt()
        drawImage(
            image = bitmap,
            srcOffset = IntOffset.Zero,
            srcSize = IntSize(bitmap.width, bitmap.height),
            dstOffset = IntOffset(left, 0),
            dstSize = IntSize(imgSize, imgSize),
            filterQuality = FilterQuality.High,
        )
    }
}

@Composable
fun BosVendorStandeePreview(
    pawnId: String?,
    avatarColorHex: String?,
    size: Dp = 44.dp,
    modifier: Modifier = Modifier,
) {
    val bitmap = remember(pawnId, avatarColorHex) {
        NativePawnArtRenderer.getBosStandee(pawnId, avatarColorHex)
    }
    val accent = parseHexColor(avatarColorHex)
    Canvas(modifier = modifier.size(size)) {
        val w = this.size.width
        val h = this.size.height
        drawOval(
            color = Color(0xFF3D2C2E).copy(alpha = 0.28f),
            topLeft = Offset(w * 0.18f, h * 0.84f),
            size = Size(w * 0.64f, h * 0.14f),
        )
        drawOval(
            color = Color(0xFF3D2C2E),
            topLeft = Offset(w * 0.20f, h * 0.78f),
            size = Size(w * 0.60f, h * 0.16f),
        )
        drawOval(
            color = accent.copy(alpha = 0.92f),
            topLeft = Offset(w * 0.27f, h * 0.81f),
            size = Size(w * 0.46f, h * 0.09f),
        )
        val imgSize = (w * 0.92f).roundToInt().coerceAtLeast(1)
        val left = ((w - imgSize) * 0.5f).roundToInt()
        drawImage(
            image = bitmap,
            srcOffset = IntOffset.Zero,
            srcSize = IntSize(bitmap.width, bitmap.height),
            dstOffset = IntOffset(left, 0),
            dstSize = IntSize(imgSize, imgSize),
            filterQuality = FilterQuality.High,
        )
    }
}

/**
 * Draws a standee figure with grounded shadow, 3D beveled pedestal, turn beacon ring,
 * hop arc lift, wiggle tilt, and corner monogram/status badges directly onto a board Canvas.
 */
internal fun DrawScope.drawBoardPawnStandee(
    bitmap: ImageBitmap,
    centerX: Float,
    baseY: Float,
    standeeSize: Float,
    accentColor: Color,
    initial: String,
    badgePaint: Paint,
    isCurrentTurn: Boolean,
    hopHeightPx: Float = 0f,
    hopTiltDeg: Float = 0f,
    hopScale: Float = 1f,
    shielded: Boolean = false,
    detained: Boolean = false,
) {
    val pedW = standeeSize * 0.72f
    val pedH = standeeSize * 0.22f
    val shadowScale = (1f - (hopHeightPx / standeeSize).coerceIn(0f, 0.5f) * 0.55f)
    val shadowAlpha = (0.36f - (hopHeightPx / standeeSize).coerceIn(0f, 0.5f) * 0.22f)

    // Grounded contact shadow on the tile
    drawOval(
        color = Color(0xFF3D2C2E).copy(alpha = shadowAlpha),
        topLeft = Offset(centerX - (pedW * shadowScale) * 0.5f, baseY - pedH * 0.35f),
        size = Size(pedW * shadowScale, pedH * 0.72f),
    )

    // Active turn halo beacon ring on the ground (high-contrast espresso + warm cocoa ring for light tiles)
    if (isCurrentTurn) {
        drawOval(
            color = Color(0xFF3D2C2E).copy(alpha = 0.92f),
            topLeft = Offset(centerX - pedW * 0.64f, baseY - pedH * 0.54f),
            size = Size(pedW * 1.28f, pedH * 1.02f),
            style = Stroke(width = (standeeSize * 0.06f).coerceAtLeast(1.8f)),
        )
        drawOval(
            color = Color(0xFF6E514A).copy(alpha = 0.45f),
            topLeft = Offset(centerX - pedW * 0.72f, baseY - pedH * 0.62f),
            size = Size(pedW * 1.44f, pedH * 1.18f),
            style = Stroke(width = (standeeSize * 0.03f).coerceAtLeast(1f)),
        )
    }

    // Transform pedestal + standee together for hop lift, wiggle, and scale
    withTransform({
        translate(left = centerX, top = baseY - hopHeightPx)
        rotate(degrees = hopTiltDeg, pivot = Offset.Zero)
        scale(scaleX = hopScale, scaleY = hopScale, pivot = Offset.Zero)
    }) {
        // 3D beveled espresso pedestal base
        drawOval(
            color = Color(0xFF3D2C2E),
            topLeft = Offset(-pedW * 0.5f, -pedH * 0.72f),
            size = Size(pedW, pedH),
        )
        drawOval(
            color = Color(0xFFF5EDF0).copy(alpha = 0.9f),
            topLeft = Offset(-pedW * 0.5f, -pedH * 0.72f),
            size = Size(pedW, pedH),
            style = Stroke(width = (standeeSize * 0.032f).coerceAtLeast(1f)),
        )
        drawOval(
            color = accentColor.copy(alpha = 0.95f),
            topLeft = Offset(-pedW * 0.36f, -pedH * 0.52f),
            size = Size(pedW * 0.72f, pedH * 0.52f),
        )

        // Character standee sprite sitting right on the pedestal
        val imgPx = standeeSize.roundToInt().coerceAtLeast(2)
        val imgTop = (-standeeSize * 0.96f).roundToInt()
        val imgLeft = (-imgPx * 0.5f).roundToInt()
        drawImage(
            image = bitmap,
            srcOffset = IntOffset.Zero,
            srcSize = IntSize(bitmap.width, bitmap.height),
            dstOffset = IntOffset(imgLeft, imgTop),
            dstSize = IntSize(imgPx, imgPx),
            filterQuality = FilterQuality.High,
        )

        // Shield ward ring around hero
        if (shielded) {
            drawCircle(
                color = Color(0xFF2C5968).copy(alpha = 0.9f),
                radius = standeeSize * 0.45f,
                center = Offset(0f, -standeeSize * 0.48f),
                style = Stroke(width = (standeeSize * 0.05f).coerceAtLeast(1.4f)),
            )
        }

        // Initial monogram chip at top-right of standee
        if (initial.isNotBlank()) {
            val chipR = standeeSize * 0.16f
            val chipX = standeeSize * 0.33f
            val chipY = -standeeSize * 0.84f
            drawCircle(color = Color(0xFF3D2C2E), radius = chipR * 1.15f, center = Offset(chipX, chipY))
            drawCircle(color = accentColor, radius = chipR, center = Offset(chipX, chipY))
            badgePaint.textSize = chipR * 1.35f
            badgePaint.color = AndroidColor.WHITE
            drawContext.canvas.nativeCanvas.drawText(
                initial,
                chipX,
                chipY + chipR * 0.48f,
                badgePaint,
            )
        }

        // Detention bar / lock marker at top-left
        if (detained) {
            val lockR = standeeSize * 0.14f
            val lockX = -standeeSize * 0.33f
            val lockY = -standeeSize * 0.84f
            drawCircle(color = Color(0xFF9F1239), radius = lockR * 1.15f, center = Offset(lockX, lockY))
            drawCircle(color = Color(0xFFF5EDF0), radius = lockR * 0.58f, center = Offset(lockX, lockY))
        }
    }
}
