package id.yukmain.host

import id.yukmain.host.client.GameCatalog
import id.yukmain.host.client.YukMainJsonParser
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class NativeSessionParsingTest {

    @Test
    fun catalogMarksAllElevenGamesAsNativePlayable() {
        assertEquals(11, GameCatalog.ALL_GAMES.size)
        val playable = GameCatalog.ALL_GAMES.filter { it.isNativePlayable }.map { it.id }
        assertEquals(
            listOf(
                "spyfall",
                "kata_kata",
                "satu_frekuensi",
                "fakta_hari_ini",
                "pelukis_gadungan",
                "malam_siluman",
                "ular_tangga",
                "cuma_bercanda",
                "meja_pembohong",
                "bos_kaki_lima",
                "serikat_dagang",
            ),
            playable,
        )
        val comingSoon = GameCatalog.ALL_GAMES.filter { !it.isNativePlayable }.map { it.id }
        assertTrue(comingSoon.isEmpty())
    }

    @Test
    fun parsesSnapshotWithFrequencyAndSessionRecapSuitDuel() {
        val raw = JSONObject().apply {
            put("version", 7L)
            put("room", JSONObject().apply {
                put("id", "rm_1")
                put("code", "ABC123")
                put("gameType", "satu_frekuensi")
                put("hostUid", "u_1")
                put("status", "playing")
                put("roundNumber", 2)
                put("currentRoundId", "rnd_2")
                put("frequencyState", JSONObject().apply {
                    put("phase", "dialing")
                    put("psychicUid", "u_2")
                    put("psychicName", "Budi")
                    put("rotationIndex", 1)
                    put("leftLabel", "Dingin")
                    put("rightLabel", "Panas")
                    put("category", "Alam")
                    put("clueText", "Kopi pagi")
                    put("lockedUids", JSONArray().put("u_1"))
                    put("revealedTarget", JSONObject.NULL)
                    put("revealedGuesses", JSONArray())
                    put("psychicBonus", 0)
                })
                put("activeRecap", JSONObject().apply {
                    put("recapId", "rec_1")
                    put("generatedAtMs", 1000L)
                    put("completedGames", JSONArray())
                    put("standings", JSONArray())
                    put("mvpUids", JSONArray())
                    put("mvpNames", JSONArray())
                    put("resolvedBy", "suit_duel")
                    put("tiebreakerDuel", JSONObject().apply {
                        put("duelId", "duel_1")
                        put("status", "picking")
                        put("duelistUids", JSONArray().put("u_1").put("u_2"))
                        put("duelistNames", JSONObject().put("u_1", "Andi").put("u_2", "Budi"))
                        put("clashNumber", 1)
                        put("targetWins", 2)
                        put("winsByUid", JSONObject().put("u_1", 0).put("u_2", 0))
                        put("submittedUids", JSONArray())
                        put("lastClash", JSONObject.NULL)
                        put("history", JSONArray())
                        put("championUids", JSONArray())
                    })
                })
            })
            put("players", JSONArray().put(
                JSONObject().apply {
                    put("uid", "u_1")
                    put("roomId", "rm_1")
                    put("displayName", "Andi")
                    put("avatarColor", "#F59E0B")
                    put("isHost", true)
                    put("score", 4)
                    put("isReady", true)
                }
            ))
            put("mySecretsBySeat", JSONObject().put("u_2", JSONObject().apply {
                put("uid", "u_2")
                put("roundId", "rnd_2")
                put("gameType", "satu_frekuensi")
                put("isPsychic", true)
                put("targetValue", 73)
            }))
            put("revealedSecrets", JSONObject())
            put("messages", JSONArray())
            put("presence", JSONObject())
        }

        val snap = YukMainJsonParser.parseSnapshot(raw)
        assertEquals(7L, snap.version)
        assertEquals("satu_frekuensi", snap.room.gameType)
        assertEquals("u_2", snap.room.frequencyState?.psychicUid)
        assertNull(snap.room.frequencyState?.revealedTarget)
        assertEquals(73, snap.mySecretsBySeat["u_2"]?.targetValue)
        assertNotNull(snap.room.activeRecap?.tiebreakerDuel)
        assertEquals("duel_1", snap.room.activeRecap?.tiebreakerDuel?.duelId)
        assertFalse(snap.players.first().isBrb)
    }
}
