package id.yukmain.host

import id.yukmain.host.client.GameCatalog
import id.yukmain.host.client.YukMainJsonParser
import id.yukmain.host.engine.BridgeException
import id.yukmain.host.engine.QuickJsEngineBridge
import kotlinx.coroutines.test.runTest
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File

class EngineBridgeTest {

    private fun loadEngineScript(): String {
        val candidates = listOf(
            File("pack-assets/engines.js"),
            File("../pack-assets/engines.js"),
            File("android-host/pack-assets/engines.js"),
        )
        val file = candidates.firstOrNull { it.exists() }
            ?: error("Could not locate engines.js in pack-assets (run `npm run build:android-packs` first)")
        return file.readText()
    }

    private fun loadPackCatalogJson(): String {
        val candidates = listOf(
            File("../public/api/lib/game-packs.json"),
            File("../../public/api/lib/game-packs.json"),
            File("public/api/lib/game-packs.json"),
        )
        val file = candidates.firstOrNull { it.exists() }
            ?: error("Could not locate game-packs.json in public/api/lib")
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

    private fun wrapSnapshot(
        room: JSONObject,
        players: JSONArray,
        mySecretsBySeat: JSONObject = JSONObject(),
    ): JSONObject = JSONObject().apply {
        put("version", 1L)
        put("room", room)
        put("players", players)
        put("mySecretsBySeat", mySecretsBySeat)
        put("revealedSecrets", JSONObject())
        put("messages", JSONArray())
        put("presence", JSONObject())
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

    @Test
    fun bridgePelukisGadunganStrokeAndVoteParseCleanly() = runTest {
        QuickJsEngineBridge(loadEngineScript()).use { bridge ->
            var room = bridge.buildDefaultRoom("rm_pg", "PG1234", "pelukis_gadungan", "u_1", 1000L)
            val players = makePlayers(3, "rm_pg")
            val started = bridge.dispatchRoomAction(JSONObject().apply {
                put("room", room)
                put("players", players)
                put("senderUid", "u_1")
                put("action", "startPelukisRound")
                put("payload", JSONObject())
                put("nowMs", 2000L)
                put("randomHex", "abcd1234")
            })
            room = started.getJSONObject("room")
            var serverState = started.getJSONObject("saveServerState")
            val secrets = started.getJSONObject("replaceRoundSecrets").getJSONObject("secretsByUid")

            var guard = 0
            while (room.getJSONObject("lukisanState").getString("phase") == "drawing" && guard < 10) {
                val turnUid = room.getJSONObject("lukisanState").getString("currentTurnUid")
                val strokeRes = bridge.dispatchRoomAction(JSONObject().apply {
                    put("room", room)
                    put("players", players)
                    put("senderUid", turnUid)
                    put("action", "submitPelukisStroke")
                    put("payload", JSONObject().put("points", JSONArray(listOf(100, 100, 250, 250, 400, 400))))
                    put("serverState", serverState)
                    put("playerSecretsByUid", secrets)
                    put("nowMs", 3000L + guard)
                    put("randomHex", "11223344")
                })
                room = strokeRes.getJSONObject("room")
                if (!strokeRes.isNull("saveServerState")) {
                    serverState = strokeRes.getJSONObject("saveServerState")
                }
                guard++
            }
            assertEquals("voting", room.getJSONObject("lukisanState").getString("phase"))

            val voted = bridge.dispatchRoomAction(JSONObject().apply {
                put("room", room)
                put("players", players)
                put("senderUid", "u_1")
                put("action", "castPelukisVote")
                put("payload", JSONObject().put("targetUid", "u_2"))
                put("serverState", serverState)
                put("submissionsByUid", JSONObject())
                put("nowMs", 4000L)
                put("randomHex", "55667788")
            })
            val snapshot = YukMainJsonParser.parseSnapshot(wrapSnapshot(voted.getJSONObject("room"), players, secrets))
            assertNotNull(snapshot.room.lukisanState)
            assertTrue("u_1" in snapshot.room.lukisanState!!.submittedVoteUids)
        }
    }

    @Test
    fun bridgeMalamSilumanNightAndDecoyActionParseCleanly() = runTest {
        QuickJsEngineBridge(loadEngineScript()).use { bridge ->
            var room = bridge.buildDefaultRoom("rm_ms", "MS1234", "malam_siluman", "u_1", 1000L)
            val players = makePlayers(4, "rm_ms")
            val started = bridge.dispatchRoomAction(JSONObject().apply {
                put("room", room)
                put("players", players)
                put("senderUid", "u_1")
                put("action", "startMalamSilumanRound")
                put("payload", JSONObject())
                put("nowMs", 2000L)
                put("randomHex", "ef123456")
            })
            room = started.getJSONObject("room")
            var serverState = started.getJSONObject("saveServerState")
            val secrets = started.getJSONObject("replaceRoundSecrets").getJSONObject("secretsByUid")

            var passiveUid: String? = null
            val keys = secrets.keys()
            while (keys.hasNext()) {
                val u = keys.next()
                val role = secrets.getJSONObject(u).optString("wolfRole", "warga")
                if (role !in listOf("siluman", "siluman_bayangan", "penerawang", "tabib")) {
                    passiveUid = u
                    break
                }
            }
            if (passiveUid != null) {
                val decoyRes = bridge.dispatchRoomAction(JSONObject().apply {
                    put("room", room)
                    put("players", players)
                    put("senderUid", passiveUid)
                    put("action", "submitMalamSilumanNightAction")
                    put("payload", JSONObject().put("targetUid", "decoy"))
                    put("serverState", serverState)
                    put("actorSecret", secrets.getJSONObject(passiveUid))
                    put("playerSecretsByUid", secrets)
                    put("submissionsByUid", JSONObject())
                    put("nowMs", 3000L)
                    put("randomHex", "55667788")
                })
                room = decoyRes.getJSONObject("room")
                if (!decoyRes.isNull("saveServerState")) {
                    serverState = decoyRes.getJSONObject("saveServerState")
                }
            }

            val dawnRes = bridge.dispatchRoomAction(JSONObject().apply {
                put("room", room)
                put("players", players)
                put("senderUid", "u_1")
                put("action", "resolveMalamSilumanNight")
                put("payload", JSONObject())
                put("serverState", serverState)
                put("playerSecretsByUid", secrets)
                put("submissionsByUid", JSONObject())
                put("nowMs", 4000L)
                put("randomHex", "99aabbcc")
            })
            val snapshot = YukMainJsonParser.parseSnapshot(wrapSnapshot(dawnRes.getJSONObject("room"), players, secrets))
            assertNotNull(snapshot.room.malamSilumanState)
            assertEquals("dawn", snapshot.room.malamSilumanState!!.phase)
        }
    }

    @Test
    fun bridgeCumaBercandaMulliganAndSubmitParseCleanly() = runTest {
        QuickJsEngineBridge(loadEngineScript()).use { bridge ->
            var room = bridge.buildDefaultRoom("rm_cb", "CB1234", "cuma_bercanda", "u_1", 1000L)
            val players = makePlayers(3, "rm_cb")
            val started = bridge.dispatchRoomAction(JSONObject().apply {
                put("room", room)
                put("players", players)
                put("senderUid", "u_1")
                put("action", "startCumaBercandaRound")
                put("payload", JSONObject())
                put("nowMs", 2000L)
                put("randomHex", "1234abcd")
            })
            room = started.getJSONObject("room")
            var serverState = started.getJSONObject("saveServerState")
            val secrets = started.getJSONObject("replaceRoundSecrets").getJSONObject("secretsByUid")
            val hand = secrets.getJSONObject("u_1").getJSONArray("bercandaHand")
            val swapIds = JSONArray()
            for (i in 0 until hand.length()) {
                val c = hand.getJSONObject(i)
                if (c.getString("kind") == "system") {
                    swapIds.put(c.getString("id"))
                    if (swapIds.length() >= 2) break
                }
            }
            val mulRes = bridge.dispatchRoomAction(JSONObject().apply {
                put("room", room)
                put("players", players)
                put("senderUid", "u_1")
                put("action", "mulliganCumaBercandaHand")
                put("payload", JSONObject().put("cardIds", swapIds))
                put("serverState", serverState)
                put("actorSecret", secrets.getJSONObject("u_1"))
                put("playerSecretsByUid", secrets)
                put("nowMs", 2500L)
                put("randomHex", "22334455")
            })
            room = mulRes.getJSONObject("room")
            if (!mulRes.isNull("saveServerState")) {
                serverState = mulRes.getJSONObject("saveServerState")
            }
            val updatedU1 = mulRes.getJSONObject("upsertSecrets").getJSONObject("u_1")
            secrets.put("u_1", updatedU1)

            val firstCard = updatedU1.getJSONArray("bercandaHand").getJSONObject(0)
            val subRes = bridge.dispatchRoomAction(JSONObject().apply {
                put("room", room)
                put("players", players)
                put("senderUid", "u_1")
                put("action", "submitCumaBercandaCard")
                put(
                    "payload",
                    JSONObject()
                        .put("cardId", firstCard.getString("id"))
                        .put("customText", if (firstCard.getString("kind") == "diy") "Isian kocak" else ""),
                )
                put("serverState", serverState)
                put("actorSecret", updatedU1)
                put("playerSecretsByUid", secrets)
                put("submissionsByUid", JSONObject())
                put("nowMs", 3000L)
                put("randomHex", "33445566")
            })
            val snapshot = YukMainJsonParser.parseSnapshot(wrapSnapshot(subRes.getJSONObject("room"), players, secrets))
            assertNotNull(snapshot.room.cumaBercandaState)
            assertTrue("u_1" in snapshot.room.cumaBercandaState!!.submittedUids)
        }
    }

    @Test
    fun bridgeMejaPembohongPlayAndCallLiarParseCleanly() = runTest {
        QuickJsEngineBridge(loadEngineScript()).use { bridge ->
            var room = bridge.buildDefaultRoom("rm_mp", "MP1234", "meja_pembohong", "u_1", 1000L)
            val players = makePlayers(3, "rm_mp")
            val started = bridge.dispatchRoomAction(JSONObject().apply {
                put("room", room)
                put("players", players)
                put("senderUid", "u_1")
                put("action", "startMejaPembohongRound")
                put("payload", JSONObject())
                put("nowMs", 2000L)
                put("randomHex", "fedcba98")
            })
            room = started.getJSONObject("room")
            var serverState = started.getJSONObject("saveServerState")
            val secrets = started.getJSONObject("replaceRoundSecrets").getJSONObject("secretsByUid")

            val turnUid = room.getJSONObject("mejaPembohongState").getString("currentTurnUid")
            val otherUid = listOf("u_1", "u_2", "u_3").first { it != turnUid }
            val cardId = secrets.getJSONObject(turnUid).getJSONArray("mejaHand").getJSONObject(0).getString("id")

            val played = bridge.dispatchRoomAction(JSONObject().apply {
                put("room", room)
                put("players", players)
                put("senderUid", turnUid)
                put("action", "playMejaPembohongCards")
                put("payload", JSONObject().put("cardIds", JSONArray(listOf(cardId))).put("expectedClaimId", JSONObject.NULL))
                put("serverState", serverState)
                put("actorSecret", secrets.getJSONObject(turnUid))
                put("playerSecretsByUid", secrets)
                put("nowMs", 3000L)
                put("randomHex", "44556677")
            })
            room = played.getJSONObject("room")
            if (!played.isNull("saveServerState")) {
                serverState = played.getJSONObject("saveServerState")
            }
            val claimId = room.getJSONObject("mejaPembohongState").getJSONObject("lastClaim").getString("claimId")

            val challenged = bridge.dispatchRoomAction(JSONObject().apply {
                put("room", room)
                put("players", players)
                put("senderUid", otherUid)
                put("action", "callMejaPembohongLiar")
                put("payload", JSONObject().put("expectedClaimId", claimId))
                put("serverState", serverState)
                put("playerSecretsByUid", secrets)
                put("nowMs", 4000L)
                put("randomHex", "889900aa")
            })
            val snapshot = YukMainJsonParser.parseSnapshot(wrapSnapshot(challenged.getJSONObject("room"), players, secrets))
            assertNotNull(snapshot.room.mejaPembohongState)
            assertEquals("challenge_reveal", snapshot.room.mejaPembohongState!!.phase)
            assertNotNull(snapshot.room.mejaPembohongState!!.lastChallenge)
        }
    }

    @Test
    fun bridgeUlarTanggaActionFlowParsesCleanly() = runTest {
        QuickJsEngineBridge(loadEngineScript()).use { bridge ->
            var room = bridge.buildDefaultRoom("rm_ut", "UT1234", "ular_tangga", "u_1", 1000L)
            val players = makePlayers(3, "rm_ut")

            val setRes = bridge.dispatchRoomAction(JSONObject().apply {
                put("room", room)
                put("players", players)
                put("senderUid", "u_1")
                put("action", "updateUlarTanggaSettings")
                put("payload", JSONObject().put("scenarioId", "distrik_neon").put("boardMode", "brutal"))
                put("nowMs", 1200L)
                put("randomHex", "aa112233")
            })
            room = setRes.getJSONObject("room")

            val pickRes = bridge.dispatchRoomAction(JSONObject().apply {
                put("room", room)
                put("players", players)
                put("senderUid", "u_1")
                put("action", "selectUlarTanggaClass")
                put("payload", JSONObject().put("heroClass", "ksatria"))
                put("nowMs", 1400L)
                put("randomHex", "bb223344")
            })
            room = pickRes.getJSONObject("room")

            val started = bridge.dispatchRoomAction(JSONObject().apply {
                put("room", room)
                put("players", players)
                put("senderUid", "u_1")
                put("action", "startUlarTanggaRound")
                put("payload", JSONObject())
                put("nowMs", 2000L)
                put("randomHex", "cc334455")
            })
            room = started.getJSONObject("room")
            var serverState = started.getJSONObject("saveServerState")
            val secrets = started.getJSONObject("replaceRoundSecrets").getJSONObject("secretsByUid")

            val utState = room.getJSONObject("ularTanggaState")
            val turnUid = utState.getString("currentTurnUid")
            val targetUid = listOf("u_1", "u_2", "u_3").first { it != turnUid }

            val skillRes = bridge.dispatchRoomAction(JSONObject().apply {
                put("room", room)
                put("players", players)
                put("senderUid", turnUid)
                put("action", "useUlarTanggaSkill")
                put("payload", JSONObject().put("targetUid", targetUid))
                put("serverState", serverState)
                put("playerSecretsByUid", secrets)
                put("nowMs", 2500L)
                put("randomHex", "dd445566")
            })
            room = skillRes.getJSONObject("room")

            val starterItem = secrets.getJSONObject(turnUid).getJSONArray("ularBag").getString(0)
            val itemRes = bridge.dispatchRoomAction(JSONObject().apply {
                put("room", room)
                put("players", players)
                put("senderUid", turnUid)
                put("action", "useUlarTanggaItem")
                put("payload", JSONObject().put("itemId", starterItem).put("targetUid", targetUid))
                put("serverState", serverState)
                put("actorSecret", secrets.getJSONObject(turnUid))
                put("playerSecretsByUid", secrets)
                put("nowMs", 2600L)
                put("randomHex", "ee556677")
            })
            room = itemRes.getJSONObject("room")
            secrets.put(turnUid, itemRes.getJSONObject("upsertSecrets").getJSONObject(turnUid))

            val rollRes = bridge.dispatchRoomAction(JSONObject().apply {
                put("room", room)
                put("players", players)
                put("senderUid", turnUid)
                put("action", "rollUlarTanggaDice")
                put("payload", JSONObject())
                put("serverState", serverState)
                put("actorSecret", secrets.getJSONObject(turnUid))
                put("playerSecretsByUid", secrets)
                put("nowMs", 3000L)
                put("randomHex", "ff667788")
            })
            room = rollRes.getJSONObject("room")
            secrets.put(turnUid, rollRes.getJSONObject("upsertSecrets").getJSONObject(turnUid))

            if (room.getJSONObject("ularTanggaState").getString("phase") == "encounter") {
                val encRes = bridge.dispatchRoomAction(JSONObject().apply {
                    put("room", room)
                    put("players", players)
                    put("senderUid", turnUid)
                    put("action", "resolveUlarTanggaEncounter")
                    put("payload", JSONObject().put("decision", "skip"))
                    put("serverState", serverState)
                    put("actorSecret", secrets.getJSONObject(turnUid))
                    put("playerSecretsByUid", secrets)
                    put("nowMs", 3500L)
                    put("randomHex", "11223399")
                })
                room = encRes.getJSONObject("room")
                secrets.put(turnUid, encRes.getJSONObject("upsertSecrets").getJSONObject(turnUid))
            }

            val snapshot = YukMainJsonParser.parseSnapshot(wrapSnapshot(room, players, secrets))
            assertNotNull(snapshot.room.ularTanggaState)
            assertEquals("distrik_neon", snapshot.room.ularTanggaState!!.scenarioId)
            assertEquals("brutal", snapshot.room.ularTanggaState!!.boardMode)
            assertNotNull(snapshot.room.ularTanggaState!!.lastRoll)
        }
    }

    @Test
    fun bridgeBosKakiLimaTradeAndFlowParseCleanly() = runTest {
        QuickJsEngineBridge(loadEngineScript()).use { bridge ->
            var room = bridge.buildDefaultRoom("rm_bk2", "BK1234", "bos_kaki_lima", "u_1", 1000L)
            val players = makePlayers(3, "rm_bk2")

            val pawnRes = bridge.dispatchRoomAction(JSONObject().apply {
                put("room", room)
                put("players", players)
                put("senderUid", "u_1")
                put("action", "selectBosKakiLimaPawn")
                put("payload", JSONObject().put("pawnId", "bakso"))
                put("nowMs", 1500L)
                put("randomHex", "11aa22bb")
            })
            room = pawnRes.getJSONObject("room")

            val started = bridge.dispatchRoomAction(JSONObject().apply {
                put("room", room)
                put("players", players)
                put("senderUid", "u_1")
                put("action", "startBosKakiLimaRound")
                put("payload", JSONObject())
                put("nowMs", 2000L)
                put("randomHex", "ef991122")
            })
            room = started.getJSONObject("room")
            val serverState = started.getJSONObject("saveServerState")

            val firstTurnUid = room.getJSONObject("bosKakiLimaState").getString("currentTurnUid")
            val rolled = bridge.dispatchRoomAction(JSONObject().apply {
                put("room", room)
                put("players", players)
                put("senderUid", firstTurnUid)
                put("action", "rollBosKakiLimaDice")
                put("payload", JSONObject())
                put("serverState", serverState)
                put("nowMs", 2500L)
                put("randomHex", "22bb33cc")
            })
            room = rolled.getJSONObject("room")

            // Deterministically resolve any landed prompt / auction / detention back to ROLL
            var guard = 0
            while (room.getJSONObject("bosKakiLimaState").getString("phase") != "ROLL" && guard < 10) {
                val bos = room.getJSONObject("bosKakiLimaState")
                val phase = bos.getString("phase")
                val turnUid = bos.getString("currentTurnUid")
                when (phase) {
                    "LANDED_DECISION" -> {
                        val res = bridge.dispatchRoomAction(JSONObject().apply {
                            put("room", room)
                            put("players", players)
                            put("senderUid", turnUid)
                            put("action", "decideBosKakiLimaTile")
                            put("payload", JSONObject().put("decision", "buy"))
                            put("serverState", serverState)
                            put("nowMs", 3000L + guard)
                            put("randomHex", "33cc44dd")
                        })
                        room = res.getJSONObject("room")
                    }
                    "DETENTION_CHOICE" -> {
                        val res = bridge.dispatchRoomAction(JSONObject().apply {
                            put("room", room)
                            put("players", players)
                            put("senderUid", turnUid)
                            put("action", "resolveBosKakiLimaDetention")
                            put("payload", JSONObject().put("choice", "pay_fine"))
                            put("serverState", serverState)
                            put("nowMs", 3000L + guard)
                            put("randomHex", "44dd55ee")
                        })
                        room = res.getJSONObject("room")
                    }
                    "SAKTI_CHOICE" -> {
                        val res = bridge.dispatchRoomAction(JSONObject().apply {
                            put("room", room)
                            put("players", players)
                            put("senderUid", turnUid)
                            put("action", "chooseBosKakiLimaSakti")
                            put("payload", JSONObject().put("keep", "existing"))
                            put("serverState", serverState)
                            put("nowMs", 3000L + guard)
                            put("randomHex", "55ee66ff")
                        })
                        room = res.getJSONObject("room")
                    }
                    else -> break
                }
                guard++
            }

            val currentTurnUid = room.getJSONObject("bosKakiLimaState").getString("currentTurnUid")
            val partnerUid = listOf("u_1", "u_2", "u_3").first { it != currentTurnUid }
            val proposed = bridge.dispatchRoomAction(JSONObject().apply {
                put("room", room)
                put("players", players)
                put("senderUid", currentTurnUid)
                put("action", "proposeBosTrade")
                put(
                    "payload",
                    JSONObject()
                        .put("targetUid", partnerUid)
                        .put("offeredCash", 150000)
                        .put("offeredTileIndices", JSONArray())
                        .put("requestedCash", 50000)
                        .put("requestedTileIndices", JSONArray()),
                )
                put("serverState", serverState)
                put("nowMs", 4000L)
                put("randomHex", "66ff7700")
            })
            room = proposed.getJSONObject("room")
            val parsedWithTrade = YukMainJsonParser.parseSnapshot(wrapSnapshot(room, players))
            assertNotNull(parsedWithTrade.room.bosKakiLimaState?.pendingTrade)
            assertEquals(150000, parsedWithTrade.room.bosKakiLimaState!!.pendingTrade!!.offeredCash)

            val responded = bridge.dispatchRoomAction(JSONObject().apply {
                put("room", room)
                put("players", players)
                put("senderUid", partnerUid)
                put("action", "respondBosTrade")
                put("payload", JSONObject().put("decision", "accept"))
                put("serverState", serverState)
                put("nowMs", 4200L)
                put("randomHex", "77008811")
            })
            val parsedAfterTrade = YukMainJsonParser.parseSnapshot(wrapSnapshot(responded.getJSONObject("room"), players))
            assertNotNull(parsedAfterTrade.room.bosKakiLimaState)
            org.junit.Assert.assertNull(parsedAfterTrade.room.bosKakiLimaState!!.pendingTrade)
        }
    }

    @Test
    fun bridgeSerikatDagangFlowParsesCleanly() = runTest {
        QuickJsEngineBridge(loadEngineScript()).use { bridge ->
            var room = bridge.buildDefaultRoom("rm_sd", "SD1234", "serikat_dagang", "u_1", 1000L)
            val players = makePlayers(3, "rm_sd")

            val setRes = bridge.dispatchRoomAction(JSONObject().apply {
                put("room", room)
                put("players", players)
                put("senderUid", "u_1")
                put("action", "updateSerikatDagangSettings")
                put("payload", JSONObject().put("setupMode", "cepat").put("targetVp", 10))
                put("nowMs", 1500L)
                put("randomHex", "aa99bb88")
            })
            room = setRes.getJSONObject("room")

            val started = bridge.dispatchRoomAction(JSONObject().apply {
                put("room", room)
                put("players", players)
                put("senderUid", "u_1")
                put("action", "startSerikatDagangRound")
                put("payload", JSONObject())
                put("nowMs", 2000L)
                put("randomHex", "cc77dd66")
            })
            room = started.getJSONObject("room")
            val serverState = started.getJSONObject("saveServerState")
            val secrets = started.getJSONObject("replaceRoundSecrets").getJSONObject("secretsByUid")

            val firstTurnUid = room.getJSONObject("serikatDagangState").getString("currentTurnUid")
            val rolled = bridge.dispatchRoomAction(JSONObject().apply {
                put("room", room)
                put("players", players)
                put("senderUid", firstTurnUid)
                put("action", "rollSerikatDice")
                put("payload", JSONObject())
                put("serverState", serverState)
                put("playerSecretsByUid", secrets)
                put("nowMs", 2500L)
                put("randomHex", "ee55ff44")
            })
            room = rolled.getJSONObject("room")
            val snapshot = YukMainJsonParser.parseSnapshot(wrapSnapshot(room, players, secrets))
            assertNotNull(snapshot.room.serikatDagangState)
            assertEquals("standar", snapshot.room.serikatDagangState!!.activeBoardSize)
            assertNotNull(snapshot.room.serikatDagangState!!.lastRoll)
        }
    }

    @Test
    fun gameCatalogParsesBundledPhase2Packs() {
        val catalog = GameCatalog.parsePackCatalogJson(loadPackCatalogJson())
        assertTrue(catalog.drawingPrompts.isNotEmpty())
        assertTrue(catalog.malamSilumanRoles.containsKey("siluman"))
        assertTrue(catalog.bercandaPrompts.isNotEmpty())
        assertTrue(catalog.bercandaWords.isNotEmpty())
        assertEquals(5, catalog.mejaDecks.size)
        assertEquals(4, catalog.ularHeroClasses.size)
        assertEquals(5, catalog.ularItems.size)
        assertEquals(3, catalog.ularScenarios.size)
        assertEquals(40, catalog.bosTiles.size)
        assertEquals(20, catalog.bosNasibDeck.size)
        assertEquals(20, catalog.bosRejekiDeck.size)
        assertEquals(11, GameCatalog.NATIVE_PLAYABLE_IDS.size)
        assertTrue(GameCatalog.NATIVE_PLAYABLE_IDS.containsAll(
            listOf("pelukis_gadungan", "malam_siluman", "ular_tangga", "cuma_bercanda", "meja_pembohong", "bos_kaki_lima", "serikat_dagang")
        ))
    }
}
