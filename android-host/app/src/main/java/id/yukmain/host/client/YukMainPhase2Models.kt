package id.yukmain.host.client

import org.json.JSONArray
import org.json.JSONObject

// ===================== GAME #5: PELUKIS GADUNGAN =====================

data class DrawingPromptPackItem(
    val id: String,
    val packId: String,
    val packLabel: String,
    val category: String,
    val word: String,
)

data class CustomDrawingPromptInput(
    val id: String,
    val category: String,
    val word: String,
)

data class LukisanStrokeItem(
    val strokeIndex: Int,
    val strokeRound: Int,
    val uid: String,
    val displayName: String,
    val color: String,
    val points: List<Int>,
)

data class LukisanStateItem(
    val phase: String,
    val category: String,
    val totalStrokeRounds: Int,
    val strokeRound: Int,
    val turnOrder: List<String>,
    val turnNamesByUid: Map<String, String>,
    val turnColorsByUid: Map<String, String>,
    val currentTurnIndex: Int,
    val currentTurnUid: String,
    val currentTurnName: String,
    val strokes: List<LukisanStrokeItem>,
    val submittedVoteUids: List<String>,
    val accusedUid: String?,
    val accusedName: String?,
    val voteTally: Map<String, Int>,
    val votesByUid: Map<String, String>,
    val revealedWord: String?,
    val gadunganUids: List<String>,
    val gadunganNames: List<String>,
    val guessedWord: String?,
)

// ===================== GAME #6: MALAM SILUMAN =====================

data class MalamSilumanRoleMetaItem(
    val id: String,
    val name: String,
    val team: String,
    val teamLabel: String,
    val mandatory: Boolean,
    val toggleKey: String?,
    val explanationTier: String,
    val summary: String,
    val nightActionTitle: String,
    val nightActionHint: String,
)

data class MalamSilumanRoleTogglesItem(
    val seer: Boolean = true,
    val doctor: Boolean = true,
    val hunter: Boolean = true,
    val mayor: Boolean = false,
    val stealthWolf: Boolean = false,
    val jester: Boolean = false,
)

data class MalamSilumanSettingsItem(
    val wolfCountMode: String = "auto",
    val revealRoleOnDeath: Boolean = true,
    val enabledRoles: MalamSilumanRoleTogglesItem = MalamSilumanRoleTogglesItem(),
)

data class MalamSilumanDeadPlayerItem(
    val uid: String,
    val displayName: String,
    val cause: String,
    val dayOrNightNumber: Int,
    val revealedRole: String?,
    val revealedTeam: String?,
)

data class MalamSilumanPeekRecordItem(
    val night: Int,
    val targetUid: String,
    val targetName: String,
    val apparentTeam: String,
)

data class MalamSilumanFellowWolfItem(
    val uid: String,
    val displayName: String,
    val role: String,
)

data class MalamSilumanStateItem(
    val phase: String,
    val nightNumber: Int,
    val dayNumber: Int,
    val participantUids: List<String>,
    val participantNamesByUid: Map<String, String>,
    val livingUids: List<String>,
    val deadPlayers: List<MalamSilumanDeadPlayerItem>,
    val submittedNightUids: List<String>,
    val submittedVoteUids: List<String>,
    val lastNightSummary: String?,
    val lastDaySummary: String?,
    val lastHunterSummary: String?,
    val pendingHunterUid: String?,
    val pendingHunterName: String?,
    val hunterTrigger: String?,
    val activeDeckComposition: List<String>,
    val revealedRolesByUid: Map<String, String>,
    val lastVoteTally: Map<String, Int>,
)

// ===================== GAME #8: CUMA BERCANDA =====================

data class BercandaPromptPackItem(
    val id: String,
    val packId: String,
    val packLabel: String,
    val prompt: String,
)

data class BercandaWordPackItem(
    val id: String,
    val kind: String,
    val text: String,
    val packId: String,
    val packLabel: String,
)

data class CustomBercandaPromptInput(
    val id: String,
    val prompt: String,
)

data class CustomBercandaCardInput(
    val id: String,
    val text: String,
)

data class CumaBercandaSettingsItem(
    val playMode: String = "standar",
    val allowGoldenUpvote: Boolean = true,
    val allowSystemGhost: Boolean = true,
)

data class BercandaAnswerCardItem(
    val id: String,
    val kind: String,
    val text: String,
    val packId: String,
    val packLabel: String,
)

data class BercandaCompletedPartsItem(
    val before: String,
    val blank: String,
    val after: String,
)

data class BercandaSentenceEntryItem(
    val entryId: String,
    val answerText: String,
    val completedParts: BercandaCompletedPartsItem,
    val answerKind: String?,
    val isSystemGhost: Boolean,
    val authorUid: String?,
    val authorName: String?,
    val standardVoterUids: List<String>,
    val goldenVoterUids: List<String>,
    val totalPoints: Int,
)

data class CumaBercandaVoteRecordItem(
    val voterUid: String,
    val voterName: String,
    val targetEntryId: String?,
    val kind: String,
    val points: Int,
)

data class CumaBercandaStateItem(
    val phase: String,
    val playMode: String,
    val allowGoldenUpvote: Boolean,
    val allowSystemGhost: Boolean,
    val promptCard: BercandaPromptPackItem,
    val participantUids: List<String>,
    val participantNamesByUid: Map<String, String>,
    val submittedUids: List<String>,
    val mulliganUsedUids: List<String>,
    val votedUids: List<String>,
    val goldenUsedByUid: List<String>,
    val entries: List<BercandaSentenceEntryItem>,
    val winnerEntryIds: List<String>,
    val votesByUid: Map<String, CumaBercandaVoteRecordItem>,
)

// ===================== GAME #9: MEJA PEMBOHONG =====================

data class MejaCardFaceMeta(
    val rank: String,
    val label: String,
    val shortCode: String,
    val tone: String,
)

data class MejaDeckMetaItem(
    val id: String,
    val title: String,
    val tagline: String,
    val cards: Map<String, MejaCardFaceMeta>,
)

data class MejaPembohongSettingsItem(
    val mode: String = "silinder",
    val deckId: String = "kartu_remi",
)

data class MejaCardItem(
    val id: String,
    val rank: String,
)

data class MejaClaimPublicItem(
    val claimId: String,
    val byUid: String,
    val byName: String,
    val cardCount: Int,
    val claimedRank: String,
)

data class MejaChallengeRevealItem(
    val challengerUid: String,
    val challengerName: String,
    val accusedUid: String,
    val accusedName: String,
    val claimedRank: String,
    val revealedCards: List<MejaCardItem>,
    val wasLie: Boolean,
    val loserUid: String,
    val loserName: String,
    val winnerUid: String,
    val winnerName: String,
    val chamberStep: Int?,
    val hitBullet: Boolean,
    val eliminatedUid: String?,
    val summary: String,
)

data class MejaPembohongStateItem(
    val phase: String,
    val mode: String,
    val deckId: String,
    val subRoundNumber: Int,
    val maxSubRounds: Int?,
    val tableRank: String,
    val participantUids: List<String>,
    val participantNamesByUid: Map<String, String>,
    val livingUids: List<String>,
    val eliminatedUids: List<String>,
    val turnOrder: List<String>,
    val currentTurnUid: String,
    val currentTurnName: String,
    val handCountByUid: Map<String, Int>,
    val shotsTakenByUid: Map<String, Int>,
    val pileCardCount: Int,
    val lastClaim: MejaClaimPublicItem?,
    val lastChallenge: MejaChallengeRevealItem?,
    val winnerUids: List<String>,
    val winnerNames: List<String>,
    val eventLog: List<String>,
)

object YukMainPhase2JsonParser {
    fun parseDrawingPromptPack(root: JSONObject): List<DrawingPromptPackItem> = buildList {
        val arr = root.optJSONObject("pelukis_gadungan")?.optJSONArray("items") ?: JSONArray()
        for (i in 0 until arr.length()) {
            val obj = arr.optJSONObject(i) ?: continue
            add(
                DrawingPromptPackItem(
                    id = obj.optString("id"),
                    packId = obj.optString("packId"),
                    packLabel = obj.optString("packLabel"),
                    category = obj.optString("category"),
                    word = obj.optString("word"),
                )
            )
        }
    }

    fun parseMalamSilumanRoles(root: JSONObject): Map<String, MalamSilumanRoleMetaItem> {
        val rolesObj = root.optJSONObject("malam_siluman")?.optJSONObject("roles") ?: return emptyMap()
        val map = LinkedHashMap<String, MalamSilumanRoleMetaItem>()
        val keys = rolesObj.keys()
        while (keys.hasNext()) {
            val k = keys.next()
            val obj = rolesObj.optJSONObject(k) ?: continue
            map[k] = MalamSilumanRoleMetaItem(
                id = obj.optString("id", k),
                name = obj.optString("name", k),
                team = obj.optString("team", "warga"),
                teamLabel = obj.optString("teamLabel", "Tim Warga"),
                mandatory = obj.optBoolean("mandatory", false),
                toggleKey = obj.optStringOrNull("toggleKey"),
                explanationTier = obj.optString("explanationTier", "simple"),
                summary = obj.optString("summary", ""),
                nightActionTitle = obj.optString("nightActionTitle", "Aksi Malam"),
                nightActionHint = obj.optString("nightActionHint", ""),
            )
        }
        return map
    }

    fun parseBercandaPrompts(root: JSONObject): List<BercandaPromptPackItem> = buildList {
        val arr = root.optJSONObject("cuma_bercanda")?.optJSONArray("prompts") ?: JSONArray()
        for (i in 0 until arr.length()) {
            val obj = arr.optJSONObject(i) ?: continue
            add(
                BercandaPromptPackItem(
                    id = obj.optString("id"),
                    packId = obj.optString("packId"),
                    packLabel = obj.optString("packLabel"),
                    prompt = obj.optString("prompt"),
                )
            )
        }
    }

    fun parseBercandaWords(root: JSONObject): List<BercandaWordPackItem> = buildList {
        val arr = root.optJSONObject("cuma_bercanda")?.optJSONArray("words") ?: JSONArray()
        for (i in 0 until arr.length()) {
            val obj = arr.optJSONObject(i) ?: continue
            add(
                BercandaWordPackItem(
                    id = obj.optString("id"),
                    kind = obj.optString("kind", "system"),
                    text = obj.optString("text"),
                    packId = obj.optString("packId"),
                    packLabel = obj.optString("packLabel"),
                )
            )
        }
    }

    private fun parseSingleMejaDeck(deckIdFallback: String, obj: JSONObject): MejaDeckMetaItem {
        val deckId = obj.optString("id", deckIdFallback).ifEmpty { deckIdFallback }
        val cardsObj = obj.optJSONObject("cards")
        val cardsMap = LinkedHashMap<String, MejaCardFaceMeta>()
        if (cardsObj != null) {
            val cKeys = cardsObj.keys()
            while (cKeys.hasNext()) {
                val rank = cKeys.next()
                val c = cardsObj.optJSONObject(rank) ?: continue
                cardsMap[rank] = MejaCardFaceMeta(
                    rank = c.optString("rank", rank),
                    label = c.optString("label", rank),
                    shortCode = c.optString("shortCode", rank.take(1).uppercase()),
                    tone = c.optString("tone", "amber"),
                )
            }
        }
        return MejaDeckMetaItem(
            id = deckId,
            title = obj.optString("title", deckId),
            tagline = obj.optString("tagline", ""),
            cards = cardsMap,
        )
    }

    fun parseMejaDecks(root: JSONObject): Map<String, MejaDeckMetaItem> {
        val mejaObj = root.optJSONObject("meja_pembohong") ?: return emptyMap()
        val map = LinkedHashMap<String, MejaDeckMetaItem>()
        val decksArr = mejaObj.optJSONArray("decks")
        if (decksArr != null) {
            for (i in 0 until decksArr.length()) {
                val obj = decksArr.optJSONObject(i) ?: continue
                val deck = parseSingleMejaDeck("deck_$i", obj)
                map[deck.id] = deck
            }
            return map
        }
        val decksObj = mejaObj.optJSONObject("decks") ?: return emptyMap()
        val keys = decksObj.keys()
        while (keys.hasNext()) {
            val deckId = keys.next()
            val obj = decksObj.optJSONObject(deckId) ?: continue
            val deck = parseSingleMejaDeck(deckId, obj)
            map[deck.id] = deck
        }
        return map
    }

    fun parseCustomDrawingPrompts(arr: JSONArray?): List<CustomDrawingPromptInput> = buildList {
        if (arr == null) return@buildList
        for (i in 0 until arr.length()) {
            val obj = arr.optJSONObject(i) ?: continue
            add(
                CustomDrawingPromptInput(
                    id = obj.optString("id"),
                    category = obj.optString("category"),
                    word = obj.optString("word"),
                )
            )
        }
    }

    fun parseCustomBercandaPrompts(arr: JSONArray?): List<CustomBercandaPromptInput> = buildList {
        if (arr == null) return@buildList
        for (i in 0 until arr.length()) {
            val obj = arr.optJSONObject(i) ?: continue
            add(
                CustomBercandaPromptInput(
                    id = obj.optString("id"),
                    prompt = obj.optString("prompt"),
                )
            )
        }
    }

    fun parseCustomBercandaCards(arr: JSONArray?): List<CustomBercandaCardInput> = buildList {
        if (arr == null) return@buildList
        for (i in 0 until arr.length()) {
            val obj = arr.optJSONObject(i) ?: continue
            add(
                CustomBercandaCardInput(
                    id = obj.optString("id"),
                    text = obj.optString("text"),
                )
            )
        }
    }

    fun parseLukisanState(obj: JSONObject?): LukisanStateItem? {
        if (obj == null) return null
        val strokes = buildList {
            val arr = obj.optJSONArray("strokes") ?: JSONArray()
            for (i in 0 until arr.length()) {
                val s = arr.optJSONObject(i) ?: continue
                val ptsArr = s.optJSONArray("points") ?: JSONArray()
                val pts = buildList {
                    for (j in 0 until ptsArr.length()) {
                        add(ptsArr.optInt(j, 0))
                    }
                }
                add(
                    LukisanStrokeItem(
                        strokeIndex = s.optInt("strokeIndex", i + 1),
                        strokeRound = s.optInt("strokeRound", 1),
                        uid = s.optString("uid"),
                        displayName = s.optString("displayName"),
                        color = s.optString("color", "#F43F5E"),
                        points = pts,
                    )
                )
            }
        }
        return LukisanStateItem(
            phase = obj.optString("phase", "drawing"),
            category = obj.optString("category"),
            totalStrokeRounds = obj.optInt("totalStrokeRounds", 2),
            strokeRound = obj.optInt("strokeRound", 1),
            turnOrder = jsonArrayToStrings(obj.optJSONArray("turnOrder")),
            turnNamesByUid = jsonObjectToStringMap(obj.optJSONObject("turnNamesByUid")),
            turnColorsByUid = jsonObjectToStringMap(obj.optJSONObject("turnColorsByUid")),
            currentTurnIndex = obj.optInt("currentTurnIndex", 0),
            currentTurnUid = obj.optString("currentTurnUid"),
            currentTurnName = obj.optString("currentTurnName"),
            strokes = strokes,
            submittedVoteUids = jsonArrayToStrings(obj.optJSONArray("submittedVoteUids")),
            accusedUid = obj.optStringOrNull("accusedUid"),
            accusedName = obj.optStringOrNull("accusedName"),
            voteTally = jsonObjectToIntMap(obj.optJSONObject("voteTally")),
            votesByUid = jsonObjectToStringMap(obj.optJSONObject("votesByUid")),
            revealedWord = obj.optStringOrNull("revealedWord"),
            gadunganUids = jsonArrayToStrings(obj.optJSONArray("gadunganUids")),
            gadunganNames = jsonArrayToStrings(obj.optJSONArray("gadunganNames")),
            guessedWord = obj.optStringOrNull("guessedWord"),
        )
    }

    fun parseMalamSilumanSettings(obj: JSONObject?): MalamSilumanSettingsItem? {
        if (obj == null) return null
        val rawWolf = if (obj.has("wolfCountMode") && !obj.isNull("wolfCountMode")) {
            obj.opt("wolfCountMode")?.toString()?.trim().orEmpty().ifEmpty { "auto" }
        } else {
            "auto"
        }
        val er = obj.optJSONObject("enabledRoles")
        return MalamSilumanSettingsItem(
            wolfCountMode = rawWolf,
            revealRoleOnDeath = obj.optBoolean("revealRoleOnDeath", true),
            enabledRoles = MalamSilumanRoleTogglesItem(
                seer = er?.optBoolean("seer", true) ?: true,
                doctor = er?.optBoolean("doctor", true) ?: true,
                hunter = er?.optBoolean("hunter", true) ?: true,
                mayor = er?.optBoolean("mayor", false) ?: false,
                stealthWolf = er?.optBoolean("stealthWolf", false) ?: false,
                jester = er?.optBoolean("jester", false) ?: false,
            ),
        )
    }

    fun parseMalamSilumanState(obj: JSONObject?): MalamSilumanStateItem? {
        if (obj == null) return null
        val deadPlayers = buildList {
            val arr = obj.optJSONArray("deadPlayers") ?: JSONArray()
            for (i in 0 until arr.length()) {
                val d = arr.optJSONObject(i) ?: continue
                add(
                    MalamSilumanDeadPlayerItem(
                        uid = d.optString("uid"),
                        displayName = d.optString("displayName"),
                        cause = d.optString("cause", "night_kill"),
                        dayOrNightNumber = d.optInt("dayOrNightNumber", 1),
                        revealedRole = d.optStringOrNull("revealedRole"),
                        revealedTeam = d.optStringOrNull("revealedTeam"),
                    )
                )
            }
        }
        return MalamSilumanStateItem(
            phase = obj.optString("phase", "night"),
            nightNumber = obj.optInt("nightNumber", 1),
            dayNumber = obj.optInt("dayNumber", 0),
            participantUids = jsonArrayToStrings(obj.optJSONArray("participantUids")),
            participantNamesByUid = jsonObjectToStringMap(obj.optJSONObject("participantNamesByUid")),
            livingUids = jsonArrayToStrings(obj.optJSONArray("livingUids")),
            deadPlayers = deadPlayers,
            submittedNightUids = jsonArrayToStrings(obj.optJSONArray("submittedNightUids")),
            submittedVoteUids = jsonArrayToStrings(obj.optJSONArray("submittedVoteUids")),
            lastNightSummary = obj.optStringOrNull("lastNightSummary"),
            lastDaySummary = obj.optStringOrNull("lastDaySummary"),
            lastHunterSummary = obj.optStringOrNull("lastHunterSummary"),
            pendingHunterUid = obj.optStringOrNull("pendingHunterUid"),
            pendingHunterName = obj.optStringOrNull("pendingHunterName"),
            hunterTrigger = obj.optStringOrNull("hunterTrigger"),
            activeDeckComposition = jsonArrayToStrings(obj.optJSONArray("activeDeckComposition")),
            revealedRolesByUid = jsonObjectToStringMap(obj.optJSONObject("revealedRolesByUid")),
            lastVoteTally = jsonObjectToIntMap(obj.optJSONObject("lastVoteTally")),
        )
    }

    fun parseCumaBercandaSettings(obj: JSONObject?): CumaBercandaSettingsItem? {
        if (obj == null) return null
        return CumaBercandaSettingsItem(
            playMode = obj.optString("playMode", "standar"),
            allowGoldenUpvote = obj.optBoolean("allowGoldenUpvote", true),
            allowSystemGhost = obj.optBoolean("allowSystemGhost", true),
        )
    }

    fun parseBercandaAnswerCards(arr: JSONArray?): List<BercandaAnswerCardItem> = buildList {
        if (arr == null) return@buildList
        for (i in 0 until arr.length()) {
            val c = arr.optJSONObject(i) ?: continue
            add(
                BercandaAnswerCardItem(
                    id = c.optString("id"),
                    kind = c.optString("kind", "system"),
                    text = c.optString("text"),
                    packId = c.optString("packId"),
                    packLabel = c.optString("packLabel"),
                )
            )
        }
    }

    fun parseCumaBercandaState(obj: JSONObject?): CumaBercandaStateItem? {
        if (obj == null) return null
        val promptObj = obj.optJSONObject("promptCard")
        val promptCard = BercandaPromptPackItem(
            id = promptObj?.optString("id").orEmpty(),
            packId = promptObj?.optString("packId").orEmpty(),
            packLabel = promptObj?.optString("packLabel").orEmpty(),
            prompt = promptObj?.optString("prompt").orEmpty(),
        )
        val entries = buildList {
            val arr = obj.optJSONArray("entries") ?: JSONArray()
            for (i in 0 until arr.length()) {
                val e = arr.optJSONObject(i) ?: continue
                val partsObj = e.optJSONObject("completedParts")
                add(
                    BercandaSentenceEntryItem(
                        entryId = e.optString("entryId"),
                        answerText = e.optString("answerText"),
                        completedParts = BercandaCompletedPartsItem(
                            before = partsObj?.optString("before").orEmpty(),
                            blank = partsObj?.optString("blank").orEmpty(),
                            after = partsObj?.optString("after").orEmpty(),
                        ),
                        answerKind = e.optStringOrNull("answerKind"),
                        isSystemGhost = e.optBoolean("isSystemGhost", false),
                        authorUid = e.optStringOrNull("authorUid"),
                        authorName = e.optStringOrNull("authorName"),
                        standardVoterUids = jsonArrayToStrings(e.optJSONArray("standardVoterUids")),
                        goldenVoterUids = jsonArrayToStrings(e.optJSONArray("goldenVoterUids")),
                        totalPoints = e.optInt("totalPoints", 0),
                    )
                )
            }
        }
        val votesMap = LinkedHashMap<String, CumaBercandaVoteRecordItem>()
        val votesObj = obj.optJSONObject("votesByUid")
        if (votesObj != null) {
            val keys = votesObj.keys()
            while (keys.hasNext()) {
                val k = keys.next()
                val v = votesObj.optJSONObject(k) ?: continue
                votesMap[k] = CumaBercandaVoteRecordItem(
                    voterUid = v.optString("voterUid", k),
                    voterName = v.optString("voterName"),
                    targetEntryId = v.optStringOrNull("targetEntryId"),
                    kind = v.optString("kind", "standard"),
                    points = v.optInt("points", 0),
                )
            }
        }
        return CumaBercandaStateItem(
            phase = obj.optString("phase", "picking"),
            playMode = obj.optString("playMode", "standar"),
            allowGoldenUpvote = obj.optBoolean("allowGoldenUpvote", true),
            allowSystemGhost = obj.optBoolean("allowSystemGhost", true),
            promptCard = promptCard,
            participantUids = jsonArrayToStrings(obj.optJSONArray("participantUids")),
            participantNamesByUid = jsonObjectToStringMap(obj.optJSONObject("participantNamesByUid")),
            submittedUids = jsonArrayToStrings(obj.optJSONArray("submittedUids")),
            mulliganUsedUids = jsonArrayToStrings(obj.optJSONArray("mulliganUsedUids")),
            votedUids = jsonArrayToStrings(obj.optJSONArray("votedUids")),
            goldenUsedByUid = jsonArrayToStrings(obj.optJSONArray("goldenUsedByUid")),
            entries = entries,
            winnerEntryIds = jsonArrayToStrings(obj.optJSONArray("winnerEntryIds")),
            votesByUid = votesMap,
        )
    }

    fun parseMejaPembohongSettings(obj: JSONObject?): MejaPembohongSettingsItem? {
        if (obj == null) return null
        return MejaPembohongSettingsItem(
            mode = obj.optString("mode", "silinder"),
            deckId = obj.optString("deckId", "kartu_remi"),
        )
    }

    fun parseMejaCards(arr: JSONArray?): List<MejaCardItem> = buildList {
        if (arr == null) return@buildList
        for (i in 0 until arr.length()) {
            val c = arr.optJSONObject(i) ?: continue
            add(
                MejaCardItem(
                    id = c.optString("id"),
                    rank = c.optString("rank", "raja"),
                )
            )
        }
    }

    fun parseMejaPembohongState(obj: JSONObject?): MejaPembohongStateItem? {
        if (obj == null) return null
        val claimObj = obj.optJSONObject("lastClaim")
        val lastClaim = if (claimObj != null) {
            MejaClaimPublicItem(
                claimId = claimObj.optString("claimId"),
                byUid = claimObj.optString("byUid"),
                byName = claimObj.optString("byName"),
                cardCount = claimObj.optInt("cardCount", 1),
                claimedRank = claimObj.optString("claimedRank", "raja"),
            )
        } else {
            null
        }
        val chObj = obj.optJSONObject("lastChallenge")
        val lastChallenge = if (chObj != null) {
            MejaChallengeRevealItem(
                challengerUid = chObj.optString("challengerUid"),
                challengerName = chObj.optString("challengerName"),
                accusedUid = chObj.optString("accusedUid"),
                accusedName = chObj.optString("accusedName"),
                claimedRank = chObj.optString("claimedRank", "raja"),
                revealedCards = parseMejaCards(chObj.optJSONArray("revealedCards")),
                wasLie = chObj.optBoolean("wasLie", false),
                loserUid = chObj.optString("loserUid"),
                loserName = chObj.optString("loserName"),
                winnerUid = chObj.optString("winnerUid"),
                winnerName = chObj.optString("winnerName"),
                chamberStep = if (chObj.has("chamberStep") && !chObj.isNull("chamberStep")) chObj.optInt("chamberStep") else null,
                hitBullet = chObj.optBoolean("hitBullet", false),
                eliminatedUid = chObj.optStringOrNull("eliminatedUid"),
                summary = chObj.optString("summary"),
            )
        } else {
            null
        }
        return MejaPembohongStateItem(
            phase = obj.optString("phase", "playing"),
            mode = obj.optString("mode", "silinder"),
            deckId = obj.optString("deckId", "kartu_remi"),
            subRoundNumber = obj.optInt("subRoundNumber", 1),
            maxSubRounds = if (obj.has("maxSubRounds") && !obj.isNull("maxSubRounds")) obj.optInt("maxSubRounds") else null,
            tableRank = obj.optString("tableRank", "raja"),
            participantUids = jsonArrayToStrings(obj.optJSONArray("participantUids")),
            participantNamesByUid = jsonObjectToStringMap(obj.optJSONObject("participantNamesByUid")),
            livingUids = jsonArrayToStrings(obj.optJSONArray("livingUids")),
            eliminatedUids = jsonArrayToStrings(obj.optJSONArray("eliminatedUids")),
            turnOrder = jsonArrayToStrings(obj.optJSONArray("turnOrder")),
            currentTurnUid = obj.optString("currentTurnUid"),
            currentTurnName = obj.optString("currentTurnName"),
            handCountByUid = jsonObjectToIntMap(obj.optJSONObject("handCountByUid")),
            shotsTakenByUid = jsonObjectToIntMap(obj.optJSONObject("shotsTakenByUid")),
            pileCardCount = obj.optInt("pileCardCount", 0),
            lastClaim = lastClaim,
            lastChallenge = lastChallenge,
            winnerUids = jsonArrayToStrings(obj.optJSONArray("winnerUids")),
            winnerNames = jsonArrayToStrings(obj.optJSONArray("winnerNames")),
            eventLog = jsonArrayToStrings(obj.optJSONArray("eventLog")),
        )
    }

    fun parseFellowWolves(arr: JSONArray?): List<MalamSilumanFellowWolfItem> = buildList {
        if (arr == null) return@buildList
        for (i in 0 until arr.length()) {
            val w = arr.optJSONObject(i) ?: continue
            add(
                MalamSilumanFellowWolfItem(
                    uid = w.optString("uid"),
                    displayName = w.optString("displayName"),
                    role = w.optString("role", "siluman"),
                )
            )
        }
    }

    fun parsePeekHistory(arr: JSONArray?): List<MalamSilumanPeekRecordItem> = buildList {
        if (arr == null) return@buildList
        for (i in 0 until arr.length()) {
            val p = arr.optJSONObject(i) ?: continue
            add(
                MalamSilumanPeekRecordItem(
                    night = p.optInt("night", 1),
                    targetUid = p.optString("targetUid"),
                    targetName = p.optString("targetName"),
                    apparentTeam = p.optString("apparentTeam", "warga"),
                )
            )
        }
    }
}
