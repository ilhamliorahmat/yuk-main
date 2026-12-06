package id.yukmain.host.server

import android.content.res.AssetManager
import id.yukmain.host.data.ApiHttpException
import id.yukmain.host.data.AuthUser
import id.yukmain.host.data.YukMainDbHelper
import io.ktor.http.ContentType
import io.ktor.http.HttpHeaders
import io.ktor.http.HttpMethod
import io.ktor.http.HttpStatusCode
import io.ktor.server.application.install
import io.ktor.server.cio.CIO
import io.ktor.server.engine.EmbeddedServer
import io.ktor.server.engine.embeddedServer
import io.ktor.server.request.httpMethod
import io.ktor.server.request.path
import io.ktor.server.request.receiveText
import io.ktor.server.response.header
import io.ktor.server.response.respondBytes
import io.ktor.server.response.respondText
import io.ktor.server.routing.get
import io.ktor.server.routing.options
import io.ktor.server.routing.patch
import io.ktor.server.routing.post
import io.ktor.server.routing.routing
import io.ktor.server.websocket.WebSockets
import io.ktor.server.websocket.pingPeriod
import io.ktor.server.websocket.timeout
import io.ktor.server.websocket.webSocket
import org.json.JSONObject
import java.io.IOException
import java.net.URLDecoder
import java.net.URLEncoder
import kotlin.time.Duration.Companion.seconds

class LocalGameServer(
    private val assetManager: AssetManager,
    private val dbHelper: YukMainDbHelper,
    private val roomRepository: RoomRepository,
    private val wsHub: WsConnectionHub,
    private val port: Int = DEFAULT_PORT,
) {
    private var engine: EmbeddedServer<*, *>? = null
    private val botDirector = NativeBotDirector(assetManager, roomRepository)

    fun start() {
        if (engine != null) return
        val server = embeddedServer(CIO, host = "0.0.0.0", port = port) {
            install(WebSockets) {
                pingPeriod = 15.seconds
                timeout = 30.seconds
                maxFrameSize = 65_536L
                masking = false
            }

            routing {
                options("/api/index.php") {
                    call.response.header(HttpHeaders.CacheControl, "no-store")
                    call.respondText("", status = HttpStatusCode.NoContent)
                }

                get("/api/index.php") {
                    handleApiCall(call)
                }

                post("/api/index.php") {
                    handleApiCall(call)
                }

                patch("/api/index.php") {
                    handleApiCall(call)
                }

                webSocket("/api/ws") {
                    val roomId = call.request.queryParameters["roomId"]?.trim().orEmpty()
                    if (roomId.isEmpty()) {
                        return@webSocket
                    }
                    wsHub.register(roomId, this)
                    try {
                        for (frame in incoming) {
                            // Keep connection open; client listens for version broadcasts
                        }
                    } finally {
                        wsHub.unregister(roomId, this)
                    }
                }

                get("/{...}") {
                    serveStaticWebAsset(call)
                }
            }
        }
        server.start(wait = false)
        engine = server
        botDirector.start()
    }

    fun stop() {
        runCatching { botDirector.stop() }
        try {
            engine?.stop(gracePeriodMillis = 300L, timeoutMillis = 1200L)
        } catch (_: Throwable) {
            // Ignore shutdown errors
        } finally {
            engine = null
        }
    }

    private suspend fun handleApiCall(call: io.ktor.server.application.ApplicationCall) {
        call.response.header(HttpHeaders.CacheControl, "no-store, no-cache, must-revalidate")
        call.response.header("X-Content-Type-Options", "nosniff")

        val method = call.request.httpMethod
        val route = (call.request.queryParameters["r"] ?: "").trim().trim('/').lowercase()

        try {
            if (method == HttpMethod.Get && (route.isEmpty() || route == "health")) {
                dbHelper.readableDatabase.rawQuery("SELECT 1", null).use { it.moveToFirst() }
                val payload = JSONObject().apply {
                    put("ok", true)
                    put("engine", "android-local-sqlite")
                    put("wsSupported", true)
                    put("version", "4.0.0")
                }
                respondJson(call, HttpStatusCode.OK, payload)
                return
            }

            if (route == "auth/me" && method == HttpMethod.Get) {
                val user = authenticate(call)
                val payload = JSONObject().apply {
                    put("user", user?.toJson() ?: JSONObject.NULL)
                }
                respondJson(call, HttpStatusCode.OK, payload)
                return
            }

            if (route == "auth/me" && method == HttpMethod.Patch) {
                val user = requireAuth(call)
                val body = readJsonBody(call)
                val updated = dbHelper.updateDisplayName(user, body.optString("displayName", ""))
                respondJson(call, HttpStatusCode.OK, JSONObject().apply { put("user", updated.toJson()) })
                return
            }

            if (route == "auth/guest" && method == HttpMethod.Post) {
                val body = readJsonBody(call)
                val existingToken = extractToken(call)
                val (user, rawToken) = dbHelper.guestLogin(body.optString("nickname", ""), existingToken)
                setSessionCookieHeader(call, rawToken, maxAgeSec = (YukMainDbHelper.SESSION_TTL_MS / 1000L).toInt())
                respondJson(
                    call,
                    HttpStatusCode.OK,
                    JSONObject().apply {
                        put("user", user.toJson())
                        put("token", rawToken)
                    }
                )
                return
            }

            if (route == "auth/register" && method == HttpMethod.Post) {
                val body = readJsonBody(call)
                val (user, rawToken) = dbHelper.registerUser(
                    rawUsername = body.optString("username", ""),
                    password = body.optString("password", ""),
                    rawDisplayName = body.optString("displayName", ""),
                )
                setSessionCookieHeader(call, rawToken, maxAgeSec = (YukMainDbHelper.SESSION_TTL_MS / 1000L).toInt())
                respondJson(
                    call,
                    HttpStatusCode.OK,
                    JSONObject().apply {
                        put("user", user.toJson())
                        put("token", rawToken)
                    }
                )
                return
            }

            if (route == "auth/login" && method == HttpMethod.Post) {
                val body = readJsonBody(call)
                val (user, rawToken) = dbHelper.loginUser(
                    rawUsername = body.optString("username", ""),
                    password = body.optString("password", ""),
                )
                setSessionCookieHeader(call, rawToken, maxAgeSec = (YukMainDbHelper.SESSION_TTL_MS / 1000L).toInt())
                respondJson(
                    call,
                    HttpStatusCode.OK,
                    JSONObject().apply {
                        put("user", user.toJson())
                        put("token", rawToken)
                    }
                )
                return
            }

            if (route == "auth/logout" && method == HttpMethod.Post) {
                dbHelper.logout(extractToken(call))
                setSessionCookieHeader(call, "", maxAgeSec = 0)
                respondJson(call, HttpStatusCode.OK, JSONObject().apply { put("ok", true) })
                return
            }

            if ((route == "rooms/create" || route == "rooms") && method == HttpMethod.Post) {
                val user = requireAuth(call)
                val body = readJsonBody(call)
                val gameType = body.optString("gameType", "spyfall")
                val res = roomRepository.createRoom(user, gameType)
                respondJson(call, HttpStatusCode.OK, res)
                return
            }

            if (route == "rooms/join" && method == HttpMethod.Post) {
                val user = requireAuth(call)
                val body = readJsonBody(call)
                val code = body.optString("code", "")
                val isStage = body.optBoolean("stage", false)
                val res = roomRepository.joinRoom(user, code, isStage)
                respondJson(call, HttpStatusCode.OK, res)
                return
            }

            if (route == "rooms/snapshot" && method == HttpMethod.Get) {
                val user = requireAuth(call)
                val roomId = call.request.queryParameters["roomId"]?.trim().orEmpty()
                if (roomId.isEmpty()) {
                    throw ApiHttpException(400, "Parameter roomId wajib diisi.")
                }
                val isStage = call.request.queryParameters["stage"] == "1"
                val heartbeat = call.request.queryParameters["heartbeat"] == "1"
                val sinceVersion = (call.request.queryParameters["sinceVersion"]?.toLongOrNull() ?: 0L).coerceAtLeast(0L)
                val snap = roomRepository.getSnapshot(user, roomId, isStage, heartbeat, sinceVersion)
                respondJson(call, HttpStatusCode.OK, snap)
                return
            }

            if (route == "rooms/action" && method == HttpMethod.Post) {
                val user = requireAuth(call)
                val body = readJsonBody(call)
                val roomId = body.optString("roomId", call.request.queryParameters["roomId"] ?: "").trim()
                val action = body.optString("action", "").trim()
                val payload = body.optJSONObject("payload") ?: JSONObject()
                if (roomId.isEmpty() || action.isEmpty()) {
                    throw ApiHttpException(400, "Parameter roomId dan action wajib diisi.")
                }
                val res = roomRepository.dispatchAction(user, roomId, action, payload)
                respondJson(call, HttpStatusCode.OK, res)
                return
            }

            if (route == "rooms/leave" && method == HttpMethod.Post) {
                val user = requireAuth(call)
                val body = readJsonBody(call)
                val roomId = body.optString("roomId", call.request.queryParameters["roomId"] ?: "").trim()
                if (roomId.isEmpty()) {
                    throw ApiHttpException(400, "Parameter roomId wajib diisi.")
                }
                val res = roomRepository.leaveRoom(user, roomId)
                respondJson(call, HttpStatusCode.OK, res)
                return
            }

            if (route == "rooms/check-reset" && method == HttpMethod.Post) {
                val user = requireAuth(call)
                val body = readJsonBody(call)
                val roomId = body.optString("roomId", call.request.queryParameters["roomId"] ?: "").trim()
                if (roomId.isEmpty()) {
                    throw ApiHttpException(400, "Parameter roomId wajib diisi.")
                }
                val res = roomRepository.checkReset(user, roomId)
                respondJson(call, HttpStatusCode.OK, res)
                return
            }

            if (route == "rooms/chat" && method == HttpMethod.Post) {
                val user = requireAuth(call)
                val body = readJsonBody(call)
                val roomId = body.optString("roomId", call.request.queryParameters["roomId"] ?: "").trim()
                val text = body.optString("text", "")
                if (roomId.isEmpty()) {
                    throw ApiHttpException(400, "Parameter roomId wajib diisi.")
                }
                val res = roomRepository.insertChat(user, roomId, text)
                respondJson(call, HttpStatusCode.OK, res)
                return
            }

            respondJson(call, HttpStatusCode.NotFound, JSONObject().apply {
                put("error", "Endpoint API tidak ditemukan.")
            })
        } catch (e: ApiHttpException) {
            val code = HttpStatusCode.fromValue(e.status.coerceIn(400, 599))
            respondJson(call, code, JSONObject().apply { put("error", e.message) })
        } catch (t: Throwable) {
            respondJson(call, HttpStatusCode.InternalServerError, JSONObject().apply {
                put("error", t.message ?: "Terjadi kesalahan internal server lokal.")
            })
        }
    }

    private suspend fun readJsonBody(call: io.ktor.server.application.ApplicationCall): JSONObject {
        val raw = call.receiveText().trim()
        if (raw.isEmpty()) return JSONObject()
        return try {
            JSONObject(raw)
        } catch (_: Throwable) {
            throw ApiHttpException(400, "Format JSON tidak valid.")
        }
    }

    private fun extractToken(call: io.ktor.server.application.ApplicationCall): String? {
        val authHeader = call.request.headers[HttpHeaders.Authorization]
        if (!authHeader.isNullOrBlank() && authHeader.startsWith("Bearer ")) {
            val bearer = authHeader.substring(7).trim()
            if (bearer.isNotEmpty()) return bearer
        }
        val rawCookie = call.request.headers[HttpHeaders.Cookie] ?: return null
        for (pair in rawCookie.split(';')) {
            val eqIdx = pair.indexOf('=')
            if (eqIdx <= 0) continue
            val name = pair.substring(0, eqIdx).trim()
            if (name == YukMainDbHelper.SESSION_COOKIE_NAME) {
                val rawVal = pair.substring(eqIdx + 1).trim()
                return runCatching { URLDecoder.decode(rawVal, "UTF-8") }.getOrNull()?.takeIf { it.isNotEmpty() }
            }
        }
        return null
    }

    private fun authenticate(call: io.ktor.server.application.ApplicationCall): AuthUser? =
        dbHelper.authenticateToken(extractToken(call))

    private fun requireAuth(call: io.ktor.server.application.ApplicationCall): AuthUser =
        authenticate(call)
            ?: throw ApiHttpException(401, "Sesi masuk tidak ditemukan atau sudah kedaluwarsa.")

    private fun setSessionCookieHeader(
        call: io.ktor.server.application.ApplicationCall,
        rawToken: String,
        maxAgeSec: Int,
    ) {
        val encoded = URLEncoder.encode(rawToken, "UTF-8")
        // LAN HTTP server intentionally uses HttpOnly + SameSite=Lax without Secure flag
        call.response.header(
            HttpHeaders.SetCookie,
            "${YukMainDbHelper.SESSION_COOKIE_NAME}=$encoded; Path=/; Max-Age=$maxAgeSec; HttpOnly; SameSite=Lax"
        )
    }

    private suspend fun respondJson(
        call: io.ktor.server.application.ApplicationCall,
        status: HttpStatusCode,
        json: JSONObject,
    ) {
        call.respondText(
            text = json.toString(),
            contentType = ContentType.Application.Json.withParameter("charset", "utf-8"),
            status = status,
        )
    }

    private suspend fun serveStaticWebAsset(call: io.ktor.server.application.ApplicationCall) {
        val rawPath = call.request.path()
        val safeSegments = rawPath
            .split('/')
            .map { it.trim() }
            .filter { it.isNotEmpty() && it != "." && it != ".." && !it.contains('\\') }

        val cleanPath = safeSegments.joinToString("/")
        val candidates = if (cleanPath.isEmpty()) {
            listOf("web/index.html")
        } else {
            val lastSeg = safeSegments.last()
            if (lastSeg.contains('.')) {
                listOf("web/$cleanPath")
            } else {
                listOf(
                    "web/$cleanPath.html",
                    "web/$cleanPath/index.html",
                    "web/index.html",
                )
            }
        }

        for (assetPath in candidates) {
            val bytes = readAssetBytesOrNull(assetPath) ?: continue
            val contentType = contentTypeForAsset(assetPath)
            if (assetPath.startsWith("web/_next/static/")) {
                call.response.header(HttpHeaders.CacheControl, "public, max-age=31536000, immutable")
            } else if (assetPath.endsWith(".html")) {
                call.response.header(HttpHeaders.CacheControl, "no-cache")
            }
            call.respondBytes(bytes = bytes, contentType = contentType, status = HttpStatusCode.OK)
            return
        }

        val fallback404 = readAssetBytesOrNull("web/404.html")
        if (fallback404 != null) {
            call.respondBytes(
                bytes = fallback404,
                contentType = ContentType.Text.Html.withParameter("charset", "utf-8"),
                status = HttpStatusCode.NotFound,
            )
            return
        }

        call.respondText("Halaman tidak ditemukan.", status = HttpStatusCode.NotFound)
    }

    private fun readAssetBytesOrNull(assetPath: String): ByteArray? {
        return try {
            assetManager.open(assetPath).use { it.readBytes() }
        } catch (_: IOException) {
            null
        }
    }

    private fun contentTypeForAsset(path: String): ContentType {
        return when (path.substringAfterLast('.', "").lowercase()) {
            "html" -> ContentType.Text.Html.withParameter("charset", "utf-8")
            "js", "mjs" -> ContentType.Application.JavaScript.withParameter("charset", "utf-8")
            "css" -> ContentType.Text.CSS.withParameter("charset", "utf-8")
            "json" -> ContentType.Application.Json.withParameter("charset", "utf-8")
            "txt" -> ContentType.Text.Plain.withParameter("charset", "utf-8")
            "webmanifest" -> ContentType.parse("application/manifest+json; charset=utf-8")
            "svg" -> ContentType.Image.SVG
            "png" -> ContentType.Image.PNG
            "jpg", "jpeg" -> ContentType.Image.JPEG
            "gif" -> ContentType.Image.GIF
            "webp" -> ContentType.parse("image/webp")
            "ico" -> ContentType.parse("image/x-icon")
            "woff2" -> ContentType.parse("font/woff2")
            "woff" -> ContentType.parse("font/woff")
            "wasm" -> ContentType.parse("application/wasm")
            else -> ContentType.Application.OctetStream
        }
    }

    companion object {
        const val DEFAULT_PORT = 8080
    }
}
