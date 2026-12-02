package id.yukmain.host.engine

import com.dokar.quickjs.QuickJs
import kotlinx.coroutines.asCoroutineDispatcher
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import org.json.JSONObject
import java.io.Closeable
import java.util.concurrent.Executors

class BridgeException(
    val status: Int,
    override val message: String,
) : RuntimeException(message)

class QuickJsEngineBridge(
    private val engineScript: String,
) : Closeable {

    private val executor = Executors.newSingleThreadExecutor { runnable ->
        Thread(runnable, "yukmain-quickjs").apply { isDaemon = true }
    }
    private val dispatcher = executor.asCoroutineDispatcher()
    private val mutex = Mutex()
    private var runtime: QuickJs? = null
    private var initialized = false

    private suspend fun getReadyRuntimeLocked(): QuickJs {
        val current = runtime ?: QuickJs.create(dispatcher).also { runtime = it }
        if (!initialized) {
            current.evaluate<Any?>(engineScript)
            initialized = true
        }
        return current
    }

    suspend fun buildDefaultRoom(
        roomId: String,
        code: String,
        gameType: String,
        hostUid: String,
        nowMs: Long,
    ): JSONObject {
        val req = JSONObject().apply {
            put("roomId", roomId)
            put("code", code)
            put("gameType", gameType)
            put("hostUid", hostUid)
            put("nowMs", nowMs)
        }
        val res = callBridge("buildDefaultRoomJson", req)
        return res.getJSONObject("room")
    }

    suspend fun dispatchRoomAction(input: JSONObject): JSONObject {
        return callBridge("dispatchRoomActionJson", input)
    }

    suspend fun reconcileDeparture(input: JSONObject): JSONObject {
        return callBridge("reconcileDepartureJson", input)
    }

    private suspend fun callBridge(methodName: String, payload: JSONObject): JSONObject {
        val quoted = JSONObject.quote(payload.toString())
        val rawResponse = mutex.withLock {
            val qjs = getReadyRuntimeLocked()
            qjs.evaluate<String>("globalThis.YukMainBridge.$methodName($quoted)")
        }
        val parsed = JSONObject(rawResponse)
        if (!parsed.optBoolean("ok", false)) {
            val status = parsed.optInt("status", 400)
            val errMsg = parsed.optString("error", "Permintaan permainan gagal diproses.")
            throw BridgeException(status = status, message = errMsg)
        }
        return parsed
    }

    override fun close() {
        try {
            runtime?.close()
        } catch (_: Throwable) {
            // Ignore shutdown exception
        } finally {
            runtime = null
            initialized = false
            dispatcher.close()
            executor.shutdown()
        }
    }
}
