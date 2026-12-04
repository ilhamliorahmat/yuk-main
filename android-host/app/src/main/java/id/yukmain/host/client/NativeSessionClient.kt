package id.yukmain.host.client

import android.content.Context
import io.ktor.client.HttpClient
import io.ktor.client.engine.cio.CIO
import io.ktor.client.plugins.websocket.WebSockets
import io.ktor.client.plugins.websocket.webSocket
import io.ktor.client.request.get
import io.ktor.client.request.header
import io.ktor.client.request.patch
import io.ktor.client.request.post
import io.ktor.client.request.setBody
import io.ktor.client.statement.HttpResponse
import io.ktor.client.statement.bodyAsText
import io.ktor.http.ContentType
import io.ktor.http.HttpHeaders
import io.ktor.http.contentType
import io.ktor.http.isSuccess
import io.ktor.websocket.Frame
import io.ktor.websocket.readText
import kotlinx.coroutines.CancellationException
import org.json.JSONObject
import java.io.Closeable
import java.net.URLEncoder

class ClientApiException(
    val status: Int,
    override val message: String,
) : RuntimeException(message)

sealed interface SnapshotPollResult {
    data class Updated(val snapshot: RoomSnapshot) : SnapshotPollResult
    data class Unchanged(
        val version: Long,
        val presence: Map<String, PresenceEntryItem>,
    ) : SnapshotPollResult
}

class NativeSessionClient(
    context: Context,
    rawBaseUrl: String,
) : Closeable {
    val baseUrl: String = rawBaseUrl.trimEnd('/')
    private val prefs = context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    private val tokenKey = "auth_token_${baseUrl}"

    @Volatile
    private var authToken: String? = prefs.getString(tokenKey, null)?.takeIf { it.isNotBlank() }

    private val client = HttpClient(CIO) {
        expectSuccess = false
        engine {
            requestTimeout = 8_000L
        }
        install(WebSockets)
    }

    suspend fun healthCheck(): Boolean = runCatching {
        val resp = client.get("$baseUrl/api/index.php?r=health")
        resp.status.isSuccess()
    }.getOrDefault(false)

    suspend fun fetchMe(): ClientAuthUser? {
        val obj = requestJson("GET", "auth/me")
        return YukMainJsonParser.parseUser(obj.optJSONObject("user"))
    }

    suspend fun guestLogin(nickname: String): ClientAuthUser {
        val body = JSONObject().put("nickname", nickname)
        val obj = requestJson("POST", "auth/guest", body)
        obj.optString("token", "").takeIf { it.isNotBlank() }?.let(::saveToken)
        return YukMainJsonParser.parseUser(obj.optJSONObject("user"))
            ?: throw ClientApiException(500, "Data pengguna tidak valid.")
    }

    suspend fun login(username: String, password: String): ClientAuthUser {
        val body = JSONObject()
            .put("username", username)
            .put("password", password)
        val obj = requestJson("POST", "auth/login", body)
        obj.optString("token", "").takeIf { it.isNotBlank() }?.let(::saveToken)
        return YukMainJsonParser.parseUser(obj.optJSONObject("user"))
            ?: throw ClientApiException(500, "Data pengguna tidak valid.")
    }

    suspend fun register(username: String, password: String, displayName: String): ClientAuthUser {
        val body = JSONObject()
            .put("username", username)
            .put("password", password)
            .put("displayName", displayName)
        val obj = requestJson("POST", "auth/register", body)
        obj.optString("token", "").takeIf { it.isNotBlank() }?.let(::saveToken)
        return YukMainJsonParser.parseUser(obj.optJSONObject("user"))
            ?: throw ClientApiException(500, "Data pengguna tidak valid.")
    }

    suspend fun updateDisplayName(displayName: String): ClientAuthUser {
        val body = JSONObject().put("displayName", displayName)
        val obj = requestJson("PATCH", "auth/me", body)
        return YukMainJsonParser.parseUser(obj.optJSONObject("user"))
            ?: throw ClientApiException(500, "Gagal memperbarui nama.")
    }

    suspend fun logout() {
        runCatching { requestJson("POST", "auth/logout", JSONObject()) }
        clearToken()
    }

    suspend fun createRoom(gameType: String): Pair<String, String> {
        val body = JSONObject().put("gameType", gameType)
        val obj = requestJson("POST", "rooms/create", body)
        return obj.getString("roomId") to obj.getString("code")
    }

    suspend fun joinRoom(code: String, isStage: Boolean): Pair<String, String> {
        val body = JSONObject()
            .put("code", code)
            .put("stage", isStage)
        val obj = requestJson("POST", "rooms/join", body)
        return obj.getString("roomId") to obj.getString("code")
    }

    suspend fun fetchSnapshot(
        roomId: String,
        isStage: Boolean,
        heartbeat: Boolean,
        sinceVersion: Long,
    ): SnapshotPollResult {
        val encodedRoom = URLEncoder.encode(roomId, "UTF-8")
        val route = buildString {
            append("rooms/snapshot&roomId=").append(encodedRoom)
            if (isStage) append("&stage=1")
            if (heartbeat) append("&heartbeat=1")
            if (sinceVersion > 0L) append("&sinceVersion=").append(sinceVersion)
        }
        val obj = requestJson("GET", route)
        return if (obj.optBoolean("unchanged", false)) {
            SnapshotPollResult.Unchanged(
                version = obj.optLong("version", sinceVersion),
                presence = YukMainJsonParser.parsePresenceMap(obj.optJSONObject("presence")),
            )
        } else {
            SnapshotPollResult.Updated(YukMainJsonParser.parseSnapshot(obj))
        }
    }

    suspend fun dispatchAction(
        roomId: String,
        action: String,
        payload: JSONObject = JSONObject(),
    ): JSONObject {
        val body = JSONObject()
            .put("roomId", roomId)
            .put("action", action)
            .put("payload", payload)
        return requestJson("POST", "rooms/action", body)
    }

    suspend fun sendChat(roomId: String, text: String): JSONObject {
        val body = JSONObject()
            .put("roomId", roomId)
            .put("text", text)
        return requestJson("POST", "rooms/chat", body)
    }

    suspend fun leaveRoom(roomId: String) {
        val body = JSONObject().put("roomId", roomId)
        requestJson("POST", "rooms/leave", body)
    }

    suspend fun observeRoomUpdates(
        roomId: String,
        onVersionPush: suspend (Long) -> Unit,
    ) {
        val wsUrl = baseUrl
            .replaceFirst("https://", "wss://")
            .replaceFirst("http://", "ws://") +
            "/api/ws?roomId=${URLEncoder.encode(roomId, "UTF-8")}"

        try {
            client.webSocket(urlString = wsUrl) {
                for (frame in incoming) {
                    if (frame is Frame.Text) {
                        val text = frame.readText()
                        val ver = runCatching { JSONObject(text).optLong("version", 0L) }.getOrDefault(0L)
                        if (ver > 0L) {
                            onVersionPush(ver)
                        }
                    }
                }
            }
        } catch (ce: CancellationException) {
            throw ce
        } catch (_: Throwable) {
            // Caller handles reconnect / fallback polling
        }
    }

    private suspend fun requestJson(
        method: String,
        routeAndQuery: String,
        body: JSONObject? = null,
    ): JSONObject {
        val url = "$baseUrl/api/index.php?r=$routeAndQuery"
        val response: HttpResponse = try {
            when (method) {
                "GET" -> client.get(url) {
                    authToken?.let { header(HttpHeaders.Authorization, "Bearer $it") }
                }
                "PATCH" -> client.patch(url) {
                    authToken?.let { header(HttpHeaders.Authorization, "Bearer $it") }
                    contentType(ContentType.Application.Json)
                    setBody((body ?: JSONObject()).toString())
                }
                else -> client.post(url) {
                    authToken?.let { header(HttpHeaders.Authorization, "Bearer $it") }
                    contentType(ContentType.Application.Json)
                    setBody((body ?: JSONObject()).toString())
                }
            }
        } catch (ce: CancellationException) {
            throw ce
        } catch (t: Throwable) {
            throw ClientApiException(0, t.message ?: "Gagal menghubungi server lokal.")
        }

        val text = response.bodyAsText()
        val parsed = runCatching { JSONObject(text) }.getOrElse { JSONObject() }
        if (!response.status.isSuccess()) {
            val msg = parsed.optString("error").takeIf { it.isNotBlank() }
                ?: "Permintaan gagal (${response.status.value})."
            if (response.status.value == 401) {
                clearToken()
            }
            throw ClientApiException(response.status.value, msg)
        }
        return parsed
    }

    private fun saveToken(token: String) {
        authToken = token
        prefs.edit().putString(tokenKey, token).apply()
    }

    fun clearToken() {
        authToken = null
        prefs.edit().remove(tokenKey).apply()
    }

    override fun close() {
        client.close()
    }

    companion object {
        private const val PREFS_NAME = "yukmain_native_auth"
    }
}
