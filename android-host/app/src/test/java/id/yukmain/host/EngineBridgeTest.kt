package id.yukmain.host

import id.yukmain.host.engine.BridgeException
import id.yukmain.host.engine.QuickJsEngineBridge
import kotlinx.coroutines.test.runTest
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File

class EngineBridgeTest {

    private fun loadEngineScript(): String {
        val candidates = listOf(
            File("src/main/assets/engines.js"),
            File("app/src/main/assets/engines.js"),
        )
        val file = candidates.firstOrNull { it.exists() }
            ?: error("Could not locate engines.js in src/main/assets or app/src/main/assets")
        return file.readText()
    }

    private fun makePlayers(count: Int, roomId: String = "rm_jvm"): JSONArray {
        val arr = JSONArray()
        for (i in 1..count) {
            val uid = "u_$i"
            arr.put(JSONObject().apply {
                put("uid", uid)
                put("roomId", roomId)
                put("displayName", "Pemain $i")
                put("avatarColor", "#F59E0B")
                put("isHost", i == 1)
                put("score", 0)
                put("isReady", true)
                put("controllerUid", uid)
                put("isNumpang", false)
                put("isBrb", false)
                put("joinedAt", i.toLong())
                put("updatedAt", i.toLong())
            })
        }
        return arr
    }

    @Test
    fun bridgeStartsSpyfallAndReconcilesHostDeparture() = runTest {
        QuickJsEngineBridge(loadEngineScript()).use { bridge ->
            val room = bridge.buildDefaultRoom(
                roomId = "rm_jvm",
                code = "JVM123",
                gameType = "spyfall",
                hostUid = "u_1",
                nowMs = 1000L,
            )
            assertEquals("lobby", room.getString("status"))
            assertEquals("spyfall", room.getString("gameType"))

            val players = makePlayers(4)
            val startInput = JSONObject().apply {
                put("room", room)
                put("players", players)
                put("senderUid", "u_1")
                put("action", "startSpyfallRound")
                put("payload", JSONObject())
                put("nowMs", 2000L)
                put("randomHex", "abcd1234")
            }
            val started = bridge.dispatchRoomAction(startInput)
            val playingRoom = started.getJSONObject("room")
            assertEquals("playing", playingRoom.getString("status"))

            val secretsByUid = started.getJSONObject("replaceRoundSecrets").getJSONObject("secretsByUid")
            assertEquals(4, secretsByUid.length())

            val remaining = JSONArray()
            for (i in 1 until players.length()) {
                remaining.put(players.getJSONObject(i))
            }

            val depInput = JSONObject().apply {
                put("room", playingRoom)
                put("players", remaining)
                put("senderUid", "u_1")
                put("serverState", started.getJSONObject("saveServerState"))
                put("nowMs", 3000L)
            }
            val reconciled = bridge.reconcileDeparture(depInput)
            val updatedRoom = reconciled.getJSONObject("room")
            assertEquals("u_2", updatedRoom.getString("hostUid"))
            assertFalse(reconciled.optBoolean("deletedRoom", false))
        }
    }

    @Test
    fun bridgeStartsBosKakiLima() = runTest {
        QuickJsEngineBridge(loadEngineScript()).use { bridge ->
            val room = bridge.buildDefaultRoom(
                roomId = "rm_bos",
                code = "BOS888",
                gameType = "bos_kaki_lima",
                hostUid = "u_1",
                nowMs = 1000L,
            )
            val players = makePlayers(3, "rm_bos")
            val started = bridge.dispatchRoomAction(JSONObject().apply {
                put("room", room)
                put("players", players)
                put("senderUid", "u_1")
                put("action", "startBosKakiLimaRound")
                put("payload", JSONObject())
                put("nowMs", 2000L)
                put("randomHex", "ef991122")
            })
            val playingRoom = started.getJSONObject("room")
            assertEquals("playing", playingRoom.getString("status"))
            assertTrue(playingRoom.has("bosKakiLimaState"))
            assertFalse(playingRoom.isNull("bosKakiLimaState"))
        }
    }

    @Test
    fun bridgeSatuFrekuensiGivesPhaseControlToPsychicOnly() = runTest {
        QuickJsEngineBridge(loadEngineScript()).use { bridge ->
            val room = bridge.buildDefaultRoom(
                roomId = "rm_freq",
                code = "FRQ123",
                gameType = "satu_frekuensi",
                hostUid = "u_1",
                nowMs = 1000L,
            )
            val players = makePlayers(3, "rm_freq")
            val started = bridge.dispatchRoomAction(JSONObject().apply {
                put("room", room)
                put("players", players)
                put("senderUid", "u_1")
                put("action", "startSatuFrekuensiRound")
                put("payload", JSONObject())
                put("nowMs", 2000L)
                put("randomHex", "aa11bb22")
            })
            val playingRoom = started.getJSONObject("room")
            val serverState = started.getJSONObject("saveServerState")
            val psychicUid = playingRoom.getJSONObject("frequencyState").getString("psychicUid")
            assertEquals("u_1", psychicUid)

            // Non-psychic should be rejected with 403
            var rejectedStatus: Int? = null
            try {
                bridge.dispatchRoomAction(JSONObject().apply {
                    put("room", playingRoom)
                    put("players", players)
                    put("senderUid", "u_2")
                    put("action", "advanceSatuFrekuensiPhase")
                    put("payload", JSONObject().put("direction", "next"))
                    put("serverState", serverState)
                    put("nowMs", 3000L)
                    put("randomHex", "cc33dd44")
                })
            } catch (e: BridgeException) {
                rejectedStatus = e.status
            }
            assertEquals(403, rejectedStatus)

            // Psychic succeeds advancing to dialing
            val advanced = bridge.dispatchRoomAction(JSONObject().apply {
                put("room", playingRoom)
                put("players", players)
                put("senderUid", psychicUid)
                put("action", "advanceSatuFrekuensiPhase")
                put("payload", JSONObject().put("direction", "next"))
                put("serverState", serverState)
                put("nowMs", 3100L)
                put("randomHex", "ee55ff66")
            })
            assertEquals(
                "dialing",
                advanced.getJSONObject("room").getJSONObject("frequencyState").getString("phase"),
            )
        }
    }
}
