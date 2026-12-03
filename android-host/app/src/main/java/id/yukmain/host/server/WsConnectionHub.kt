package id.yukmain.host.server

import io.ktor.server.websocket.DefaultWebSocketServerSession
import io.ktor.websocket.Frame
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import org.json.JSONObject
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.CopyOnWriteArraySet

class WsConnectionHub {
    private val rooms = ConcurrentHashMap<String, CopyOnWriteArraySet<DefaultWebSocketServerSession>>()

    private val _wsSessionCount = MutableStateFlow(0)
    val wsSessionCount: StateFlow<Int> = _wsSessionCount.asStateFlow()

    fun register(roomId: String, session: DefaultWebSocketServerSession) {
        val set = rooms.computeIfAbsent(roomId) { CopyOnWriteArraySet() }
        set.add(session)
        recomputeCount()
    }

    fun unregister(roomId: String, session: DefaultWebSocketServerSession) {
        val set = rooms[roomId] ?: return
        set.remove(session)
        if (set.isEmpty()) {
            rooms.remove(roomId, set)
        }
        recomputeCount()
    }

    suspend fun broadcastVersion(roomId: String, version: Long) {
        val set = rooms[roomId] ?: return
        val payload = JSONObject().apply {
            put("type", "version")
            put("version", version)
        }.toString()
        val dead = mutableListOf<DefaultWebSocketServerSession>()
        for (session in set) {
            try {
                session.send(Frame.Text(payload))
            } catch (_: Throwable) {
                dead.add(session)
            }
        }
        if (dead.isNotEmpty()) {
            set.removeAll(dead.toSet())
            if (set.isEmpty()) {
                rooms.remove(roomId, set)
            }
            recomputeCount()
        }
    }

    private fun recomputeCount() {
        var total = 0
        for (set in rooms.values) {
            total += set.size
        }
        _wsSessionCount.value = total
    }
}
