package id.yukmain.host.ui.games

import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Typeface
import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.VolumeOff
import androidx.compose.material.icons.rounded.VolumeUp
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import id.yukmain.host.client.BosRollSnapshotItem
import id.yukmain.host.ui.YukColors
import id.yukmain.host.ui.YukPillTag
import id.yukmain.host.ui.rememberYukHapticTrigger
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.pow
import kotlin.math.sin
import kotlin.math.sqrt
import kotlin.math.tan

// ===================== SYNTHESIZED TACTILE SOUND HELPER =====================

private fun playProceduralDiceClack(pitchHz: Float, gainPeak: Float) {
    Thread {
        runCatching {
            val sampleRate = 22050
            val durationSamples = (sampleRate * 0.058f).toInt().coerceAtLeast(256)
            val pcm = ShortArray(durationSamples)
            var phase = 0.0
            for (i in 0 until durationSamples) {
                val t = i.toFloat() / sampleRate
                val progress = i.toFloat() / durationSamples
                val freq = pitchHz * (110f / pitchHz.coerceAtLeast(120f)).pow(progress)
                phase += (2.0 * PI * freq) / sampleRate
                // Triangle-ish warm percussive tone + subtle initial wood transient
                val tri = 2.0 * abs(2.0 * ((phase / (2.0 * PI)) % 1.0) - 1.0) - 1.0
                val transient = if (i < 48) (1.0 - i / 48.0) * sin(i * 1.9) * 0.45 else 0.0
                val env = (1.0 - progress).pow(2.4)
                val sample = ((tri * 0.78 + transient) * env * gainPeak * 3.8).coerceIn(-1.0, 1.0)
                pcm[i] = (sample * Short.MAX_VALUE).toInt().toShort()
            }

            val track = AudioTrack.Builder()
                .setAudioAttributes(
                    AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_GAME)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                        .build(),
                )
                .setAudioFormat(
                    AudioFormat.Builder()
                        .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                        .setSampleRate(sampleRate)
                        .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                        .build(),
                )
                .setBufferSizeInBytes(pcm.size * 2)
                .setTransferMode(AudioTrack.MODE_STATIC)
                .build()

            try {
                track.write(pcm, 0, pcm.size)
                track.play()
                Thread.sleep(110L)
            } finally {
                runCatching { track.stop() }
                runCatching { track.release() }
            }
        }
    }.apply { isDaemon = true }.start()
}

// ===================== 3D PERSPECTIVE MATH ENGINE =====================

private data class Vec3(val x: Float, val y: Float, val z: Float) {
    operator fun plus(o: Vec3) = Vec3(x + o.x, y + o.y, z + o.z)
    operator fun minus(o: Vec3) = Vec3(x - o.x, y - o.y, z - o.z)
    operator fun times(s: Float) = Vec3(x * s, y * s, z * s)
}

private fun dot(a: Vec3, b: Vec3): Float = a.x * b.x + a.y * b.y + a.z * b.z

private fun cross(a: Vec3, b: Vec3): Vec3 = Vec3(
    a.y * b.z - a.z * b.y,
    a.z * b.x - a.x * b.z,
    a.x * b.y - a.y * b.x,
)

private fun normalize(v: Vec3): Vec3 {
    val len = sqrt(v.x * v.x + v.y * v.y + v.z * v.z)
    return if (len > 1e-6f) Vec3(v.x / len, v.y / len, v.z / len) else Vec3(0f, 1f, 0f)
}

private fun rotateX(v: Vec3, a: Float): Vec3 {
    val c = cos(a)
    val s = sin(a)
    return Vec3(v.x, v.y * c - v.z * s, v.y * s + v.z * c)
}

private fun rotateY(v: Vec3, a: Float): Vec3 {
    val c = cos(a)
    val s = sin(a)
    return Vec3(v.x * c + v.z * s, v.y, -v.x * s + v.z * c)
}

private fun rotateZ(v: Vec3, a: Float): Vec3 {
    val c = cos(a)
    val s = sin(a)
    return Vec3(v.x * c - v.y * s, v.x * s + v.y * c, v.z)
}

private fun rotateAxisAngle(v: Vec3, axis: Vec3, angle: Float): Vec3 {
    val c = cos(angle)
    val s = sin(angle)
    val oneMinusC = 1f - c
    val d = dot(axis, v)
    val cr = cross(axis, v)
    return Vec3(
        v.x * c + cr.x * s + axis.x * d * oneMinusC,
        v.y * c + cr.y * s + axis.y * d * oneMinusC,
        v.z * c + cr.z * s + axis.z * d * oneMinusC,
    )
}

private fun transformDieVertex(
    local: Vec3,
    targetEuler: Vec3,
    yawOffset: Float,
    spinAxis: Vec3,
    spinAngle: Float,
    worldOffset: Vec3,
): Vec3 {
    var p = rotateX(local, targetEuler.x)
    p = rotateY(p, targetEuler.y)
    p = rotateZ(p, targetEuler.z)
    p = rotateY(p, yawOffset)
    if (abs(spinAngle) > 1e-5f) {
        p = rotateAxisAngle(p, spinAxis, spinAngle)
    }
    return p + worldOffset
}

private data class Camera3D(
    val pos: Vec3,
    val right: Vec3,
    val up: Vec3,
    val forward: Vec3,
    val fovDeg: Float,
)

private fun buildCamera3D(pos: Vec3, target: Vec3, fovDeg: Float): Camera3D {
    val fwd = normalize(target - pos)
    val right = normalize(cross(fwd, Vec3(0f, 1f, 0f)))
    val up = cross(right, fwd)
    return Camera3D(pos = pos, right = right, up = up, forward = fwd, fovDeg = fovDeg)
}

private data class ProjectedPt(val x: Float, val y: Float, val z: Float)

private fun projectPoint(
    p: Vec3,
    cam: Camera3D,
    centerX: Float,
    centerY: Float,
    minDim: Float,
): ProjectedPt {
    val rel = p - cam.pos
    val vx = dot(rel, cam.right)
    val vy = dot(rel, cam.up)
    val vz = dot(rel, cam.forward).coerceAtLeast(0.15f)
    val focal = (minDim * 0.5f) / tan((cam.fovDeg * PI / 180.0).toFloat() * 0.5f)
    return ProjectedPt(
        x = centerX + (vx / vz) * focal,
        y = centerY - (vy / vz) * focal,
        z = vz,
    )
}

private fun shadeColor(base: Color, brightness: Float): Color {
    val b = brightness.coerceIn(0.45f, 1.18f)
    return Color(
        red = (base.red * b).coerceIn(0f, 1f),
        green = (base.green * b).coerceIn(0f, 1f),
        blue = (base.blue * b).coerceIn(0f, 1f),
        alpha = base.alpha,
    )
}

private data class LocalQuadFace(
    val id: Int,
    val corners: Array<Vec3>, // TL, TR, BR, BL in local 3D box coordinates
    val normal: Vec3,
)

private fun buildBoxFaces(hx: Float, hy: Float, hz: Float): List<LocalQuadFace> = listOf(
    // 0: +X
    LocalQuadFace(
        id = 0,
        corners = arrayOf(
            Vec3(hx, hy, hz),
            Vec3(hx, hy, -hz),
            Vec3(hx, -hy, -hz),
            Vec3(hx, -hy, hz),
        ),
        normal = Vec3(1f, 0f, 0f),
    ),
    // 1: -X
    LocalQuadFace(
        id = 1,
        corners = arrayOf(
            Vec3(-hx, hy, -hz),
            Vec3(-hx, hy, hz),
            Vec3(-hx, -hy, hz),
            Vec3(-hx, -hy, -hz),
        ),
        normal = Vec3(-1f, 0f, 0f),
    ),
    // 2: +Y (top when euler = 0)
    LocalQuadFace(
        id = 2,
        corners = arrayOf(
            Vec3(-hx, hy, -hz),
            Vec3(hx, hy, -hz),
            Vec3(hx, hy, hz),
            Vec3(-hx, hy, hz),
        ),
        normal = Vec3(0f, 1f, 0f),
    ),
    // 3: -Y
    LocalQuadFace(
        id = 3,
        corners = arrayOf(
            Vec3(-hx, -hy, hz),
            Vec3(hx, -hy, hz),
            Vec3(hx, -hy, -hz),
            Vec3(-hx, -hy, -hz),
        ),
        normal = Vec3(0f, -1f, 0f),
    ),
    // 4: +Z
    LocalQuadFace(
        id = 4,
        corners = arrayOf(
            Vec3(-hx, hy, hz),
            Vec3(hx, hy, hz),
            Vec3(hx, -hy, hz),
            Vec3(-hx, -hy, hz),
        ),
        normal = Vec3(0f, 0f, 1f),
    ),
    // 5: -Z
    LocalQuadFace(
        id = 5,
        corners = arrayOf(
            Vec3(hx, hy, -hz),
            Vec3(-hx, hy, -hz),
            Vec3(-hx, -hy, -hz),
            Vec3(hx, -hy, -hz),
        ),
        normal = Vec3(0f, 0f, -1f),
    ),
)

private val CUBE_FACES = buildBoxFaces(0.53f, 0.53f, 0.53f)
private val STICK_FACES = buildBoxFaces(0.84f, 0.28f, 0.28f)

// Standard D6 pip mapping matching Web UlarDice3D:
// 0: +X -> 3, 1: -X -> 4, 2: +Y -> 2, 3: -Y -> 5, 4: +Z -> 1, 5: -Z -> 6
private val CUBE_FACE_PIPS = intArrayOf(3, 4, 2, 5, 1, 6)

private fun targetEulerForD6TopFace(face: Int): Vec3 {
    val halfPi = (PI * 0.5).toFloat()
    val pi = PI.toFloat()
    return when (face.coerceIn(1, 6)) {
        1 -> Vec3(-halfPi, 0f, 0f)
        2 -> Vec3(0f, 0f, 0f)
        3 -> Vec3(0f, 0f, halfPi)
        4 -> Vec3(0f, 0f, -halfPi)
        5 -> Vec3(pi, 0f, 0f)
        else -> Vec3(halfPi, 0f, 0f)
    }
}

// Stick 4 long faces around X-axis: 2 (+Y), 4 (+Z), 3 (-Y), 5 (-Z)
private fun targetEulerForStickFaceIndex(slotIdx: Int): Vec3 {
    val halfPi = (PI * 0.5).toFloat()
    val pi = PI.toFloat()
    return when (slotIdx.coerceIn(0, 3)) {
        0 -> Vec3(0f, 0f, 0f)       // +Y up
        1 -> Vec3(-halfPi, 0f, 0f)  // +Z up
        2 -> Vec3(pi, 0f, 0f)       // -Y up
        else -> Vec3(halfPi, 0f, 0f) // -Z up
    }
}

private val PIP_COORDS: Map<Int, List<Pair<Float, Float>>> = mapOf(
    1 to listOf(0.5f to 0.5f),
    2 to listOf(0.28f to 0.28f, 0.72f to 0.72f),
    3 to listOf(0.26f to 0.26f, 0.5f to 0.5f, 0.74f to 0.74f),
    4 to listOf(0.28f to 0.28f, 0.72f to 0.28f, 0.28f to 0.72f, 0.72f to 0.72f),
    5 to listOf(0.26f to 0.26f, 0.74f to 0.26f, 0.5f to 0.5f, 0.26f to 0.74f, 0.74f to 0.74f),
    6 to listOf(
        0.28f to 0.24f,
        0.72f to 0.24f,
        0.28f to 0.5f,
        0.72f to 0.5f,
        0.28f to 0.76f,
        0.72f to 0.76f,
    ),
)

@Immutable
private data class Die3DPalette(
    val faceBg: Color,
    val faceBorder: Color,
    val pipColor: Color,
    val pipAccent: Color,
    val trayFill: Color,
    val trayRim: Color,
    val stageBg: Color,
)

private fun ularDiePaletteForStyle(artStyle: String, isDark: Boolean): Die3DPalette = when (artStyle) {
    "cyber" -> Die3DPalette(
        faceBg = Color(0xFF0F172A),
        faceBorder = Color(0xFF22D3EE),
        pipColor = Color(0xFF67E8F9),
        pipAccent = Color(0xFF38BDF8),
        trayFill = Color(0xFF09101D),
        trayRim = Color(0xFF22D3EE),
        stageBg = if (isDark) Color(0xFF0E1629) else Color(0xFFE0F2FE),
    )

    "mistis" -> Die3DPalette(
        faceBg = Color(0xFF1E1633),
        faceBorder = Color(0xFFC084FC),
        pipColor = Color(0xFFFDE68A),
        pipAccent = Color(0xFFF59E0B),
        trayFill = Color(0xFF130D24),
        trayRim = Color(0xFFC084FC),
        stageBg = if (isDark) Color(0xFF19122E) else Color(0xFFF3E8FF),
    )

    else -> Die3DPalette(
        faceBg = Color(0xFFF6EFE2),
        faceBorder = Color(0xFFD97706),
        pipColor = Color(0xFF1C1917),
        pipAccent = Color(0xFFB45309),
        trayFill = Color(0xFF1C1711),
        trayRim = Color(0xFFF59E0B),
        stageBg = if (isDark) Color(0xFF16131D) else Color(0xFFFDF4E7),
    )
}

private val KEY_LIGHT_DIR = normalize(Vec3(0.42f, 0.78f, 0.46f))
private val RIM_LIGHT_DIR = normalize(Vec3(-0.55f, 0.45f, -0.5f))

private data class ProjectedRenderFace(
    val faceId: Int,
    val avgDepth: Float,
    val brightness: Float,
    val screenPts: Array<ProjectedPt>,
)

private fun render3DBoxFaces(
    drawScope: DrawScope,
    faces: List<LocalQuadFace>,
    cam: Camera3D,
    centerX: Float,
    centerY: Float,
    minDim: Float,
    targetEuler: Vec3,
    yawOffset: Float,
    spinAxis: Vec3,
    spinAngle: Float,
    worldOffset: Vec3,
    polyMatrix: Matrix,
    srcQuad: FloatArray,
    dstQuad: FloatArray,
    drawFaceContent: (android.graphics.Canvas, Int, Float) -> Unit,
) {
    val visible = ArrayList<ProjectedRenderFace>(6)
    for (face in faces) {
        val worldCenter = transformDieVertex(
            local = face.normal * 0.25f,
            targetEuler = targetEuler,
            yawOffset = yawOffset,
            spinAxis = spinAxis,
            spinAngle = spinAngle,
            worldOffset = worldOffset,
        )
        val worldNormal = normalize(
            transformDieVertex(
                local = face.normal,
                targetEuler = targetEuler,
                yawOffset = yawOffset,
                spinAxis = spinAxis,
                spinAngle = spinAngle,
                worldOffset = Vec3(0f, 0f, 0f),
            ),
        )
        val toCam = cam.pos - worldCenter
        if (dot(worldNormal, toCam) <= 0f) continue

        var depthSum = 0f
        val pts = Array(4) { idx ->
            val wv = transformDieVertex(
                local = face.corners[idx],
                targetEuler = targetEuler,
                yawOffset = yawOffset,
                spinAxis = spinAxis,
                spinAngle = spinAngle,
                worldOffset = worldOffset,
            )
            val pt = projectPoint(wv, cam, centerX, centerY, minDim)
            depthSum += pt.z
            pt
        }

        val keyDot = dot(worldNormal, KEY_LIGHT_DIR).coerceAtLeast(0f)
        val rimDot = dot(worldNormal, RIM_LIGHT_DIR).coerceAtLeast(0f)
        val brightness = 0.72f + keyDot * 0.34f + rimDot * 0.08f
        visible.add(
            ProjectedRenderFace(
                faceId = face.id,
                avgDepth = depthSum * 0.25f,
                brightness = brightness,
                screenPts = pts,
            ),
        )
    }

    // Painter's algorithm (far-to-near)
    visible.sortByDescending { it.avgDepth }

    val nc = drawScope.drawContext.canvas.nativeCanvas
    for (vf in visible) {
        val pts = vf.screenPts
        dstQuad[0] = pts[0].x
        dstQuad[1] = pts[0].y
        dstQuad[2] = pts[1].x
        dstQuad[3] = pts[1].y
        dstQuad[4] = pts[2].x
        dstQuad[5] = pts[2].y
        dstQuad[6] = pts[3].x
        dstQuad[7] = pts[3].y

        if (polyMatrix.setPolyToPoly(srcQuad, 0, dstQuad, 0, 4)) {
            nc.save()
            nc.concat(polyMatrix)
            drawFaceContent(nc, vf.faceId, vf.brightness)
            nc.restore()
        }
    }
}

// ===================== ULAR TANGGA 3D PEDESTAL STAGE =====================

@Composable
fun UlarDice3DStage(
    value: Int?,
    bonus: Int,
    rollKey: String,
    rollerName: String?,
    artStyle: String,
    compact: Boolean = false,
    modifier: Modifier = Modifier,
) {
    val isDark = YukColors.isDark
    val palette = remember(artStyle, isDark) { ularDiePaletteForStyle(artStyle, isDark) }
    val triggerHaptic = rememberYukHapticTrigger()
    var soundEnabled by rememberSaveable { mutableStateOf(false) }

    val safeValue = value?.coerceIn(1, 6) ?: 6
    val hasRolled = value != null && rollKey.isNotBlank()

    // Skip animation if screen enters with an already-settled rollKey
    var seenRollKey by rememberSaveable(artStyle) { mutableStateOf(rollKey) }
    var animProgress by remember { mutableFloatStateOf(1f) }
    var activeTargetFace by remember { mutableStateOf(safeValue) }

    LaunchedEffect(rollKey, safeValue) {
        if (rollKey.isBlank()) {
            seenRollKey = ""
            activeTargetFace = safeValue
            animProgress = 1f
            return@LaunchedEffect
        }
        if (seenRollKey == rollKey) {
            activeTargetFace = safeValue
            animProgress = 1f
            return@LaunchedEffect
        }
        seenRollKey = rollKey
        activeTargetFace = safeValue
        animProgress = 0f

        var lastBounceStep = -1
        val durationNs = 950_000_000f
        val startNanos = withFrameNanos { it }
        while (true) {
            val nowNanos = withFrameNanos { it }
            val t = ((nowNanos - startNanos) / durationNs).coerceIn(0f, 1f)
            animProgress = t

            val bounceIdx = (t * 2.5f).toInt()
            if (bounceIdx != lastBounceStep && t < 0.85f) {
                lastBounceStep = bounceIdx
                triggerHaptic()
                if (soundEnabled) {
                    playProceduralDiceClack(pitchHz = 290f + bounceIdx * 65f, gainPeak = 0.09f)
                }
            }
            if (t >= 1f) break
        }
        animProgress = 1f
    }

    val cam = remember {
        buildCamera3D(
            pos = Vec3(0f, 2.75f, 2.35f),
            target = Vec3(0f, 0.44f, 0f),
            fovDeg = 34f,
        )
    }
    val polyMatrix = remember { Matrix() }
    val srcQuad = remember { floatArrayOf(0f, 0f, 100f, 0f, 100f, 100f, 0f, 100f) }
    val dstQuad = remember { FloatArray(8) }
    val fillPaint = remember { Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.FILL } }
    val strokePaint = remember {
        Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.STROKE
            strokeWidth = 5f
        }
    }
    val faceRectOuter = remember { RectF(0f, 0f, 100f, 100f) }
    val faceRectInner = remember { RectF(3f, 3f, 97f, 97f) }
    val faceRectBevel = remember { RectF(9f, 9f, 91f, 91f) }

    Row(
        modifier = modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(if (compact) 12.dp else 14.dp))
            .background(YukColors.BgDeep)
            .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(if (compact) 12.dp else 14.dp))
            .padding(if (compact) 7.dp else 10.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(if (compact) 9.dp else 12.dp),
    ) {
        // 3D Pedestal Canvas Stage
        Box(
            modifier = Modifier
                .size(if (compact) 62.dp else 92.dp)
                .clip(RoundedCornerShape(if (compact) 10.dp else 12.dp))
                .background(palette.stageBg)
                .border(1.dp, palette.trayRim.copy(alpha = 0.45f), RoundedCornerShape(if (compact) 10.dp else 12.dp)),
        ) {
            Canvas(modifier = Modifier.fillMaxSize()) {
                val minDim = minOf(size.width, size.height)
                val cx = size.width * 0.5f
                val cy = size.height * 0.5f

                val t = animProgress
                val easeOut = 1f - (1f - t).pow(3f)
                val bounceHeight = if (t < 0.88f) {
                    abs(sin(t * PI.toFloat() * 2.5f)) * (1f - t) * 0.95f
                } else {
                    0f
                }

                // Draw circular studio pedestal
                val pedCenter = projectPoint(Vec3(0f, -0.04f, 0f), cam, cx, cy, minDim)
                val pedEdgeX = projectPoint(Vec3(1.18f, -0.04f, 0f), cam, cx, cy, minDim)
                val pedEdgeZ = projectPoint(Vec3(0f, -0.04f, 1.18f), cam, cx, cy, minDim)
                val rx = abs(pedEdgeX.x - pedCenter.x).coerceAtLeast(18f)
                val ry = abs(pedEdgeZ.y - pedCenter.y).coerceAtLeast(10f)

                // Pedestal cylinder skirt
                drawOval(
                    color = palette.trayFill.copy(alpha = 0.86f),
                    topLeft = Offset(pedCenter.x - rx, pedCenter.y - ry + 4.dp.toPx()),
                    size = androidx.compose.ui.geometry.Size(rx * 2f, ry * 2f),
                )
                // Pedestal deck surface
                drawOval(
                    color = palette.trayFill,
                    topLeft = Offset(pedCenter.x - rx, pedCenter.y - ry),
                    size = androidx.compose.ui.geometry.Size(rx * 2f, ry * 2f),
                )
                // Glowing pedestal rim
                drawOval(
                    color = palette.trayRim.copy(alpha = 0.9f),
                    topLeft = Offset(pedCenter.x - rx, pedCenter.y - ry),
                    size = androidx.compose.ui.geometry.Size(rx * 2f, ry * 2f),
                    style = Stroke(width = 2.dp.toPx()),
                )

                // Contact shadow shrinking cleanly as die leaps higher
                val shadowScale = (1f - bounceHeight * 0.35f).coerceIn(0.45f, 1f)
                val shadowAlpha = (0.55f - bounceHeight * 0.25f).coerceIn(0.14f, 0.55f)
                val shCenter = projectPoint(Vec3(0f, 0.02f, 0f), cam, cx, cy, minDim)
                val shRx = rx * 0.58f * shadowScale
                val shRy = ry * 0.56f * shadowScale
                drawOval(
                    brush = Brush.radialGradient(
                        colors = listOf(
                            Color.Black.copy(alpha = shadowAlpha),
                            Color.Black.copy(alpha = shadowAlpha * 0.45f),
                            Color.Transparent,
                        ),
                        center = Offset(shCenter.x, shCenter.y),
                        radius = shRx.coerceAtLeast(8f),
                    ),
                    topLeft = Offset(shCenter.x - shRx, shCenter.y - shRy),
                    size = androidx.compose.ui.geometry.Size(shRx * 2f, shRy * 2f),
                )

                // Deterministic spin axis & subtle resting yaw per face (parity with Web UlarDice3D)
                val yawOffset = (((activeTargetFace * 37) % 10) - 5) * 0.045f
                val spinAxis = normalize(
                    Vec3(
                        0.55f + (activeTargetFace % 3) * 0.2f,
                        0.4f + (activeTargetFace % 2) * 0.3f,
                        0.6f,
                    ),
                )
                val spinRemaining = if (t < 1f) (1f - easeOut) * PI.toFloat() * 3.8f else 0f
                val targetEuler = targetEulerForD6TopFace(activeTargetFace)

                render3DBoxFaces(
                    drawScope = this,
                    faces = CUBE_FACES,
                    cam = cam,
                    centerX = cx,
                    centerY = cy,
                    minDim = minDim,
                    targetEuler = targetEuler,
                    yawOffset = yawOffset,
                    spinAxis = spinAxis,
                    spinAngle = spinRemaining,
                    worldOffset = Vec3(0f, 0.53f + bounceHeight, 0f),
                    polyMatrix = polyMatrix,
                    srcQuad = srcQuad,
                    dstQuad = dstQuad,
                ) { nc, faceId, brightness ->
                    val pips = CUBE_FACE_PIPS[faceId]

                    // Bevel backing for seamless 3D rounded edges
                    fillPaint.color = shadeColor(palette.faceBorder, brightness * 0.72f).toArgb()
                    nc.drawRoundRect(faceRectOuter, 10f, 10f, fillPaint)

                    // Lit die face
                    fillPaint.color = shadeColor(palette.faceBg, brightness).toArgb()
                    nc.drawRoundRect(faceRectInner, 16f, 16f, fillPaint)

                    // Inset bevel stroke
                    strokePaint.color = shadeColor(palette.faceBorder, brightness).toArgb()
                    strokePaint.strokeWidth = 3.5f
                    nc.drawRoundRect(faceRectBevel, 11f, 11f, strokePaint)

                    // Engraved 3D pips
                    val coords = PIP_COORDS[pips].orEmpty()
                    val pipRadius = if (pips == 1) 11.5f else 7.8f
                    val activePipColor = if (pips == 1 || pips == 6) palette.pipAccent else palette.pipColor
                    for ((nx, ny) in coords) {
                        val px = nx * 100f
                        val py = ny * 100f
                        fillPaint.color = Color.Black.copy(alpha = 0.24f).toArgb()
                        nc.drawCircle(px, py + 1.4f, pipRadius + 0.8f, fillPaint)
                        fillPaint.color = shadeColor(activePipColor, brightness * 1.05f).toArgb()
                        nc.drawCircle(px, py, pipRadius, fillPaint)
                    }
                }
            }
        }

        // Clean Roll Readout & Sound Mute Toggle
        Column(
            modifier = Modifier.weight(1f),
            verticalArrangement = Arrangement.spacedBy(if (compact) 2.dp else 4.dp),
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = if (hasRolled) "Hasil Dadu 3D" else "Dadu Siap",
                    color = YukColors.TextMuted,
                    fontSize = if (compact) 10.sp else 11.sp,
                    fontWeight = FontWeight.Bold,
                )
                IconButton(
                    onClick = { soundEnabled = !soundEnabled },
                    modifier = Modifier.size(if (compact) 24.dp else 28.dp),
                ) {
                    Icon(
                        imageVector = if (soundEnabled) Icons.Rounded.VolumeUp else Icons.Rounded.VolumeOff,
                        contentDescription = if (soundEnabled) "Matikan suara dadu" else "Nyalakan suara dadu",
                        tint = if (soundEnabled) YukColors.AmberSoft else YukColors.TextMuted,
                        modifier = Modifier.size(if (compact) 14.dp else 16.dp),
                    )
                }
            }

            if (hasRolled) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    Text(
                        text = "$safeValue",
                        color = YukColors.TextPrimary,
                        fontSize = if (compact) 18.sp else 22.sp,
                        fontWeight = FontWeight.Black,
                    )
                    if (bonus > 0) {
                        YukPillTag(
                            text = "+$bonus bonus",
                            bgColor = YukColors.Emerald.copy(alpha = 0.16f),
                            textColor = YukColors.Emerald,
                        )
                    }
                    if (compact && !rollerName.isNullOrBlank()) {
                        Text(
                            text = rollerName,
                            color = YukColors.TextSecondary,
                            fontSize = 11.sp,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                        )
                    }
                }
                if (!compact && !rollerName.isNullOrBlank()) {
                    Text(
                        text = "Oleh $rollerName",
                        color = YukColors.TextSecondary,
                        fontSize = 11.sp,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
            } else {
                Text(
                    text = if (compact) "Siap dilempar" else "Menunggu lemparan",
                    color = YukColors.TextPrimary,
                    fontSize = if (compact) 12.sp else 14.sp,
                    fontWeight = FontWeight.Bold,
                )
                if (!compact) {
                    Text(
                        text = "Ketuk Lempar Dadu saat giliranmu tiba.",
                        color = YukColors.TextMuted,
                        fontSize = 11.sp,
                    )
                }
            }
        }
    }
}

// ===================== BOS KAKI LIMA 3D DICE ARENA =====================

private data class SpecialFaceMeta(
    val shortCode: String,
    val label: String,
    val bgColor: Color,
    val borderColor: Color,
    val textColor: Color,
)

private val SPECIAL_FACE_LIST = listOf("RETHROW", "NEXT_PLOT", "STOP_MOVE", "MULTIPLIER", "PLUS_3", "MINUS_3")

private fun resolveSpecialFaceMeta(raw: String?): SpecialFaceMeta = when (raw) {
    "RETHROW" -> SpecialFaceMeta(
        shortCode = "ULANG",
        label = "Lempar Ulang",
        bgColor = Color(0xFF0E7490),
        borderColor = Color(0xFF67E8F9),
        textColor = Color.White,
    )

    "NEXT_PLOT" -> SpecialFaceMeta(
        shortCode = "LAPAK",
        label = "Lapak Kosong",
        bgColor = Color(0xFF15803D),
        borderColor = Color(0xFF86EFAC),
        textColor = Color.White,
    )

    "STOP_MOVE" -> SpecialFaceMeta(
        shortCode = "STOP",
        label = "Berhenti (0)",
        bgColor = Color(0xFFBE123C),
        borderColor = Color(0xFFFDA4AF),
        textColor = Color.White,
    )

    "MULTIPLIER" -> SpecialFaceMeta(
        shortCode = "2x",
        label = "Pengali 2x",
        bgColor = Color(0xFFB45309),
        borderColor = Color(0xFFFDE68A),
        textColor = Color.White,
    )

    "PLUS_3", "BONUS_PLUS_3" -> SpecialFaceMeta(
        shortCode = "+3",
        label = "Maju +3",
        bgColor = Color(0xFF047857),
        borderColor = Color(0xFF6EE7B7),
        textColor = Color.White,
    )

    "MINUS_3", "BONUS_MINUS_3" -> SpecialFaceMeta(
        shortCode = "-3",
        label = "Mundur -3",
        bgColor = Color(0xFF9F1239),
        borderColor = Color(0xFFFECDD3),
        textColor = Color.White,
    )

    else -> SpecialFaceMeta(
        shortCode = "?",
        label = "Dadu Spesial",
        bgColor = Color(0xFF334155),
        borderColor = Color(0xFF94A3B8),
        textColor = Color.White,
    )
}

private fun bosVariantFaces(diceVariant: String): IntArray = when (diceVariant) {
    "batang_1234" -> intArrayOf(1, 2, 3, 4)
    "batang_d6" -> intArrayOf(1, 2, 3, 4, 5, 6)
    else -> intArrayOf(1, 3, 4, 6)
}

private fun bosVariantLabel(diceVariant: String): String = when (diceVariant) {
    "batang_1234" -> "Batang 1-4"
    "batang_d6" -> "Prisma 1-6"
    else -> "Pasa 1.3.4.6"
}

@Composable
fun BosDice3DArena(
    diceVariant: String,
    diceCount: Int,
    enableSpecialDice: Boolean,
    lastRoll: BosRollSnapshotItem?,
    tahananRumahYears: Int,
    compact: Boolean = false,
    modifier: Modifier = Modifier,
) {
    val triggerHaptic = rememberYukHapticTrigger()
    var soundEnabled by rememberSaveable { mutableStateOf(false) }

    val rollId = lastRoll?.rollId.orEmpty()
    var seenRollId by rememberSaveable { mutableStateOf(rollId) }
    var animProgress by remember { mutableFloatStateOf(1f) }

    LaunchedEffect(rollId) {
        if (rollId.isBlank()) {
            seenRollId = ""
            animProgress = 1f
            return@LaunchedEffect
        }
        if (seenRollId == rollId) {
            animProgress = 1f
            return@LaunchedEffect
        }
        seenRollId = rollId
        animProgress = 0f

        var hit1 = false
        var hit2 = false
        val durationNs = 780_000_000f
        val startNanos = withFrameNanos { it }
        while (true) {
            val nowNanos = withFrameNanos { it }
            val t = ((nowNanos - startNanos) / durationNs).coerceIn(0f, 1f)
            animProgress = t

            if (!hit1 && t >= 0.34f) {
                hit1 = true
                triggerHaptic()
                if (soundEnabled) playProceduralDiceClack(pitchHz = 265f, gainPeak = 0.085f)
            }
            if (!hit2 && t >= 0.62f) {
                hit2 = true
                triggerHaptic()
                if (soundEnabled) playProceduralDiceClack(pitchHz = 325f, gainPeak = 0.055f)
            }
            if (t >= 1f) break
        }
        animProgress = 1f
    }

    val effectiveCount = diceCount.coerceIn(1, 2)
    val faces = remember(diceVariant) { bosVariantFaces(diceVariant) }
    val d1Value = lastRoll?.d1 ?: faces.first()
    val d2Value = if (effectiveCount == 2) (lastRoll?.d2 ?: faces.last()) else null
    val specialValue = if (enableSpecialDice) lastRoll?.specialFace else null
    val canonicalSpecial = when (specialValue) {
        "BONUS_PLUS_3" -> "PLUS_3"
        "BONUS_MINUS_3" -> "MINUS_3"
        else -> specialValue
    }
    val specialMeta = if (enableSpecialDice) resolveSpecialFaceMeta(canonicalSpecial) else null

    val dieCanvasHeight = if (compact) 56.dp else 82.dp
    Column(
        modifier = modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(if (compact) 11.dp else 14.dp))
            .background(if (compact) YukColors.SurfaceCard.copy(alpha = 0.92f) else YukColors.BgDeep)
            .border(1.dp, YukColors.BorderSubtle, RoundedCornerShape(if (compact) 11.dp else 14.dp))
            .padding(if (compact) 6.dp else 10.dp),
        verticalArrangement = Arrangement.spacedBy(if (compact) 4.dp else 8.dp),
    ) {
        // Arena Header
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Row(
                modifier = Modifier.weight(1f),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(4.dp),
            ) {
                Text(
                    text = if (compact) bosVariantLabel(diceVariant) else "${bosVariantLabel(diceVariant)} ($effectiveCount Batang)",
                    color = YukColors.TextPrimary,
                    fontSize = if (compact) 10.sp else 12.sp,
                    fontWeight = FontWeight.ExtraBold,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
                if (lastRoll?.twinValid == true) {
                    YukPillTag(
                        text = "KEMBAR",
                        bgColor = YukColors.Amber.copy(alpha = 0.2f),
                        textColor = YukColors.AmberSoft,
                    )
                }
            }

            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(4.dp),
            ) {
                Text(
                    text = when {
                        tahananRumahYears > 0 -> "Tahanan ($tahananRumahYears Thn)"
                        animProgress < 0.98f -> "Melempar..."
                        lastRoll != null -> "${lastRoll.netSteps} Petak"
                        else -> "Siap"
                    },
                    color = if (tahananRumahYears > 0) YukColors.Rose else YukColors.AmberSoft,
                    fontSize = if (compact) 10.sp else 11.sp,
                    fontWeight = FontWeight.Bold,
                    maxLines = 1,
                )
                IconButton(
                    onClick = { soundEnabled = !soundEnabled },
                    modifier = Modifier.size(if (compact) 22.dp else 26.dp),
                ) {
                    Icon(
                        imageVector = if (soundEnabled) Icons.Rounded.VolumeUp else Icons.Rounded.VolumeOff,
                        contentDescription = if (soundEnabled) "Matikan suara dadu" else "Nyalakan suara dadu",
                        tint = if (soundEnabled) YukColors.AmberSoft else YukColors.TextMuted,
                        modifier = Modifier.size(if (compact) 13.dp else 15.dp),
                    )
                }
            }
        }

        // 3D Courtyard Tray
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(if (compact) 9.dp else 12.dp))
                .background(if (YukColors.isDark) Color(0xFF14182B) else Color(0xFFF3ECE2))
                .border(1.dp, YukColors.BorderStrong.copy(alpha = 0.7f), RoundedCornerShape(if (compact) 9.dp else 12.dp))
                .padding(horizontal = if (compact) 4.dp else 8.dp, vertical = if (compact) 4.dp else 8.dp),
            horizontalArrangement = Arrangement.spacedBy(if (compact) 4.dp else 8.dp, Alignment.CenterHorizontally),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            BosSingleDie3DCanvas(
                mode = if (diceVariant == "batang_d6") BosDieMode.D6 else BosDieMode.STICK,
                slotLabel = "B1",
                numericValue = d1Value,
                variantFaces = faces,
                specialFaceCode = null,
                animProgress = animProgress,
                staggerOffset = 0f,
                hasRolled = lastRoll != null,
                modifier = Modifier
                    .weight(1f)
                    .height(dieCanvasHeight),
            )

            if (effectiveCount == 2 && d2Value != null) {
                BosSingleDie3DCanvas(
                    mode = if (diceVariant == "batang_d6") BosDieMode.D6 else BosDieMode.STICK,
                    slotLabel = "B2",
                    numericValue = d2Value,
                    variantFaces = faces,
                    specialFaceCode = null,
                    animProgress = animProgress,
                    staggerOffset = 0.06f,
                    hasRolled = lastRoll != null,
                    modifier = Modifier
                        .weight(1f)
                        .height(dieCanvasHeight),
                )
            }

            if (enableSpecialDice && specialMeta != null) {
                BosSingleDie3DCanvas(
                    mode = BosDieMode.SPECIAL_CUBE,
                    slotLabel = specialMeta.shortCode,
                    numericValue = SPECIAL_FACE_LIST.indexOf(canonicalSpecial).let { if (it >= 0) it + 1 else 1 },
                    variantFaces = faces,
                    specialFaceCode = canonicalSpecial,
                    animProgress = animProgress,
                    staggerOffset = 0.11f,
                    hasRolled = lastRoll != null,
                    modifier = Modifier
                        .weight(1f)
                        .height(dieCanvasHeight),
                )
            }
        }

        // Concise summary line when settled (omitted or ultra-compact in courtyard compact mode)
        if (!compact) {
            lastRoll?.let { roll ->
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = roll.summary,
                        color = YukColors.TextSecondary,
                        fontSize = 11.sp,
                        lineHeight = 15.sp,
                        modifier = Modifier.weight(1f),
                    )
                    if (specialMeta != null && lastRoll.specialFace != null) {
                        Spacer(modifier = Modifier.width(8.dp))
                        YukPillTag(
                            text = specialMeta.label,
                            bgColor = specialMeta.bgColor.copy(alpha = 0.22f),
                            textColor = if (YukColors.isDark) specialMeta.borderColor else specialMeta.bgColor,
                        )
                    }
                }
            }
        }
    }
}

private enum class BosDieMode { STICK, D6, SPECIAL_CUBE }

@Composable
private fun BosSingleDie3DCanvas(
    mode: BosDieMode,
    slotLabel: String,
    numericValue: Int,
    variantFaces: IntArray,
    specialFaceCode: String?,
    animProgress: Float,
    staggerOffset: Float,
    hasRolled: Boolean,
    modifier: Modifier = Modifier,
) {
    val cam = remember {
        buildCamera3D(
            pos = Vec3(0f, 2.55f, 2.3f),
            target = Vec3(0f, 0.34f, 0f),
            fovDeg = 36f,
        )
    }
    val polyMatrix = remember { Matrix() }
    val srcQuad = remember { floatArrayOf(0f, 0f, 100f, 0f, 100f, 100f, 0f, 100f) }
    val dstQuad = remember { FloatArray(8) }
    val fillPaint = remember { Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.FILL } }
    val strokePaint = remember { Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE } }
    val textPaint = remember {
        Paint(Paint.ANTI_ALIAS_FLAG).apply {
            textAlign = Paint.Align.CENTER
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
        }
    }
    val faceRectOuter = remember { RectF(0f, 0f, 100f, 100f) }
    val faceRectInner = remember { RectF(3f, 3f, 97f, 97f) }
    val faceRectBevel = remember { RectF(8f, 8f, 92f, 92f) }

    val woodLight = Color(0xFF9B643B)
    val woodBorder = Color(0xFF4F2D15)
    val woodEnd = Color(0xFF6B3F1E)
    val ivoryPip = Color(0xFFF6EFE2)
    val specialMeta = resolveSpecialFaceMeta(specialFaceCode)

    Column(
        modifier = modifier,
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Canvas(
            modifier = Modifier
                .fillMaxWidth()
                .weight(1f),
        ) {
            val minDim = minOf(size.width, size.height)
            val cx = size.width * 0.5f
            val cy = size.height * 0.52f

            val localT = ((animProgress - staggerOffset) / (1f - staggerOffset).coerceAtLeast(0.2f))
                .coerceIn(0f, 1f)
            val easeOut = 1f - (1f - localT).pow(3f)
            val bounceHeight = if (localT < 0.9f) {
                abs(sin(localT * PI.toFloat() * 2.2f)) * (1f - localT) * 0.78f
            } else {
                0f
            }

            // Dynamic oval table shadow
            val shCenter = projectPoint(Vec3(0f, 0.02f, 0f), cam, cx, cy, minDim)
            val shadowScale = (1f - bounceHeight * 0.34f).coerceIn(0.48f, 1f)
            val shadowAlpha = (0.42f - bounceHeight * 0.22f).coerceIn(0.12f, 0.42f)
            val shRx = (if (mode == BosDieMode.STICK) minDim * 0.42f else minDim * 0.30f) * shadowScale
            val shRy = minDim * 0.14f * shadowScale
            drawOval(
                brush = Brush.radialGradient(
                    colors = listOf(
                        Color.Black.copy(alpha = shadowAlpha),
                        Color.Transparent,
                    ),
                    center = Offset(shCenter.x, shCenter.y),
                    radius = shRx.coerceAtLeast(8f),
                ),
                topLeft = Offset(shCenter.x - shRx, shCenter.y - shRy),
                size = androidx.compose.ui.geometry.Size(shRx * 2f, shRy * 2f),
            )

            when (mode) {
                BosDieMode.STICK -> {
                    val slotIdx = variantFaces.indexOf(numericValue).let { if (it >= 0) it else 0 }
                    val targetEuler = targetEulerForStickFaceIndex(slotIdx)
                    val yawOffset = if (slotLabel == "B1") -0.14f else 0.14f
                    val spinAxis = normalize(
                        Vec3(
                            if (slotLabel == "B1") 0.85f else -0.82f,
                            0.28f,
                            0.35f,
                        ),
                    )
                    val spinRemaining = if (localT < 1f) (1f - easeOut) * PI.toFloat() * 4.2f else 0f

                    render3DBoxFaces(
                        drawScope = this,
                        faces = STICK_FACES,
                        cam = cam,
                        centerX = cx,
                        centerY = cy,
                        minDim = minDim,
                        targetEuler = targetEuler,
                        yawOffset = yawOffset,
                        spinAxis = spinAxis,
                        spinAngle = spinRemaining,
                        worldOffset = Vec3(0f, 0.30f + bounceHeight, 0f),
                        polyMatrix = polyMatrix,
                        srcQuad = srcQuad,
                        dstQuad = dstQuad,
                    ) { nc, faceId, brightness ->
                        val isEndCap = faceId == 0 || faceId == 1
                        fillPaint.color = shadeColor(woodBorder, brightness * 0.82f).toArgb()
                        nc.drawRoundRect(faceRectOuter, 12f, 12f, fillPaint)

                        val faceColor = if (isEndCap) woodEnd else woodLight
                        fillPaint.color = shadeColor(faceColor, brightness).toArgb()
                        nc.drawRoundRect(faceRectInner, 14f, 14f, fillPaint)

                        if (isEndCap) {
                            fillPaint.color = shadeColor(Color(0xFFD97706), brightness).toArgb()
                            nc.drawCircle(50f, 50f, 14f, fillPaint)
                        } else {
                            // Map long face index (2 -> 0, 4 -> 1, 3 -> 2, 5 -> 3)
                            val longIdx = when (faceId) {
                                2 -> 0
                                4 -> 1
                                3 -> 2
                                else -> 3
                            }
                            val faceVal = variantFaces.getOrElse(longIdx) { numericValue }

                            strokePaint.color = shadeColor(Color(0xFFFDE68A).copy(alpha = 0.45f), brightness).toArgb()
                            strokePaint.strokeWidth = 3.2f
                            nc.drawRoundRect(faceRectBevel, 10f, 10f, strokePaint)

                            // Carved stick pips along center line
                            val pipCount = faceVal.coerceIn(1, 6)
                            val spacing = 56f / (pipCount + 1)
                            for (i in 1..pipCount) {
                                val px = 22f + spacing * i
                                fillPaint.color = Color.Black.copy(alpha = 0.25f).toArgb()
                                nc.drawCircle(px, 52f, 6.2f, fillPaint)
                                fillPaint.color = shadeColor(ivoryPip, brightness).toArgb()
                                nc.drawCircle(px, 50f, 5.6f, fillPaint)
                            }
                        }
                    }
                }

                BosDieMode.D6 -> {
                    val safeVal = numericValue.coerceIn(1, 6)
                    val targetEuler = targetEulerForD6TopFace(safeVal)
                    val yawOffset = if (slotLabel == "B1") -0.15f else 0.15f
                    val spinAxis = normalize(Vec3(0.62f, 0.45f, 0.54f))
                    val spinRemaining = if (localT < 1f) (1f - easeOut) * PI.toFloat() * 3.6f else 0f

                    render3DBoxFaces(
                        drawScope = this,
                        faces = CUBE_FACES,
                        cam = cam,
                        centerX = cx,
                        centerY = cy,
                        minDim = minDim,
                        targetEuler = targetEuler,
                        yawOffset = yawOffset,
                        spinAxis = spinAxis,
                        spinAngle = spinRemaining,
                        worldOffset = Vec3(0f, 0.46f + bounceHeight, 0f),
                        polyMatrix = polyMatrix,
                        srcQuad = srcQuad,
                        dstQuad = dstQuad,
                    ) { nc, faceId, brightness ->
                        val pips = CUBE_FACE_PIPS[faceId]
                        fillPaint.color = shadeColor(woodBorder, brightness * 0.8f).toArgb()
                        nc.drawRoundRect(faceRectOuter, 10f, 10f, fillPaint)
                        fillPaint.color = shadeColor(ivoryPip, brightness).toArgb()
                        nc.drawRoundRect(faceRectInner, 16f, 16f, fillPaint)
                        strokePaint.color = shadeColor(Color(0xFFD97706), brightness).toArgb()
                        strokePaint.strokeWidth = 3.5f
                        nc.drawRoundRect(faceRectBevel, 10f, 10f, strokePaint)

                        val coords = PIP_COORDS[pips].orEmpty()
                        val pipRadius = if (pips == 1) 11f else 7.4f
                        val pipCol = if (pips == 1 || pips == 6) Color(0xFFB45309) else Color(0xFF1C1917)
                        for ((nx, ny) in coords) {
                            fillPaint.color = shadeColor(pipCol, brightness).toArgb()
                            nc.drawCircle(nx * 100f, ny * 100f, pipRadius, fillPaint)
                        }
                    }
                }

                BosDieMode.SPECIAL_CUBE -> {
                    val safeFace = numericValue.coerceIn(1, 6)
                    val targetEuler = targetEulerForD6TopFace(safeFace)
                    val spinAxis = normalize(Vec3(-0.55f, 0.58f, 0.52f))
                    val spinRemaining = if (localT < 1f) (1f - easeOut) * PI.toFloat() * 4.0f else 0f

                    render3DBoxFaces(
                        drawScope = this,
                        faces = CUBE_FACES,
                        cam = cam,
                        centerX = cx,
                        centerY = cy,
                        minDim = minDim,
                        targetEuler = targetEuler,
                        yawOffset = 0.12f,
                        spinAxis = spinAxis,
                        spinAngle = spinRemaining,
                        worldOffset = Vec3(0f, 0.46f + bounceHeight, 0f),
                        polyMatrix = polyMatrix,
                        srcQuad = srcQuad,
                        dstQuad = dstQuad,
                    ) { nc, faceId, brightness ->
                        val facePipIdx = (CUBE_FACE_PIPS[faceId] - 1).coerceIn(0, 5)
                        val faceCode = SPECIAL_FACE_LIST[facePipIdx]
                        val faceMeta = resolveSpecialFaceMeta(faceCode)

                        fillPaint.color = shadeColor(faceMeta.borderColor, brightness * 0.72f).toArgb()
                        nc.drawRoundRect(faceRectOuter, 12f, 12f, fillPaint)
                        fillPaint.color = shadeColor(faceMeta.bgColor, brightness).toArgb()
                        nc.drawRoundRect(faceRectInner, 16f, 16f, fillPaint)
                        strokePaint.color = shadeColor(faceMeta.borderColor, brightness).toArgb()
                        strokePaint.strokeWidth = 3.5f
                        nc.drawRoundRect(faceRectBevel, 11f, 11f, strokePaint)

                        textPaint.color = faceMeta.textColor.toArgb()
                        textPaint.textSize = if (faceMeta.shortCode.length >= 4) 22f else 32f
                        nc.drawText(faceMeta.shortCode, 50f, 59f, textPaint)
                    }
                }
            }
        }

        val footerText = when (mode) {
            BosDieMode.SPECIAL_CUBE -> if (hasRolled) specialMeta.shortCode else "SPESIAL"
            else -> if (hasRolled) "$slotLabel: $numericValue" else "$slotLabel: ?"
        }
        Text(
            text = footerText,
            color = if (mode == BosDieMode.SPECIAL_CUBE && hasRolled) {
                if (YukColors.isDark) specialMeta.borderColor else specialMeta.bgColor
            } else {
                YukColors.TextPrimary
            },
            fontSize = 11.sp,
            fontWeight = FontWeight.ExtraBold,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
        )
    }
}
