package id.yukmain.host.server

import id.yukmain.host.client.GamePackCatalog
import id.yukmain.host.client.YukMainPhase2bMeta
import id.yukmain.host.data.PackManager
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.ConcurrentHashMap
import kotlin.math.max
import kotlin.math.min

class NativeBotDirector(
    private val packManager: PackManager,
    private val roomRepository: RoomRepository,
) {
    private val scheduleMutex = Mutex()
    private val roomJobs = ConcurrentHashMap<String, Job>()
    private val pendingRescans = ConcurrentHashMap.newKeySet<String>()

    private var directorScope: CoroutineScope? = null
    private val catalog: GamePackCatalog get() = packManager.loadMergedPackCatalog()
    private val bosTilesByIndex get() = catalog.bosTiles.associateBy { it.index }

    fun start() {
        if (directorScope != null) return
        val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
        directorScope = scope

        scope.launch {
            roomRepository.roomEvents.collect { (roomId, _) ->
                ensureRoomWorker(scope, roomId)
            }
        }

        scope.launch {
            while (isActive) {
                runCatching {
                    val activeRooms = roomRepository.listActiveBotCandidateRoomIds()
                    for (roomId in activeRooms) {
                        ensureRoomWorker(scope, roomId)
                    }
                }
                delay(2_200L)
            }
        }
    }

    fun stop() {
        directorScope?.cancel()
        directorScope = null
        roomJobs.values.forEach { it.cancel() }
        roomJobs.clear()
        pendingRescans.clear()
    }

    private suspend fun ensureRoomWorker(scope: CoroutineScope, roomId: String) {
        scheduleMutex.withLock {
            val existing = roomJobs[roomId]
            if (existing != null && existing.isActive) {
                pendingRescans.add(roomId)
                return
            }
            val job = scope.launch {
                try {
                    runRoomBotLoop(roomId)
                } finally {
                    scheduleMutex.withLock {
                        if (roomJobs[roomId] === coroutineContext[Job]) {
                            roomJobs.remove(roomId)
                        }
                    }
                }
            }
            roomJobs[roomId] = job
        }
    }

    private suspend fun runRoomBotLoop(roomId: String) {
        while (true) {
            val ctx = roomRepository.loadBotDecisionContext(roomId) ?: break
            val status = ctx.room.optString("status", "lobby")
            if (status != "playing") break

            val decision = decideNextAction(ctx)
            if (decision == null) {
                if (pendingRescans.remove(roomId)) {
                    delay(120L)
                    continue
                }
                break
            }

            delay(decision.delayMs)

            val dispatched = roomRepository.dispatchBotAction(
                roomId = roomId,
                expectedVersion = ctx.version,
                action = decision.action,
                payload = decision.payload,
            )

            if (dispatched) {
                delay(220L)
            } else {
                delay(240L)
            }
        }
    }

    private data class BotAction(
        val action: String,
        val payload: JSONObject,
        val delayMs: Long,
    )

    private fun decideNextAction(ctx: BotDecisionContext): BotAction? {
        return when (ctx.room.optString("gameType", "")) {
            "ular_tangga" -> decideUlarTanggaAction(ctx)
            "bos_kaki_lima" -> decideBosKakiLimaAction(ctx)
            "serikat_dagang" -> decideSerikatDagangAction(ctx)
            else -> null
        }
    }

    private fun decideUlarTanggaAction(ctx: BotDecisionContext): BotAction? {
        val state = ctx.room.optJSONObject("ularTanggaState") ?: return null
        val phase = state.optString("phase", "")
        val turnUid = state.optString("currentTurnUid", "")
        if (!RoomRepository.isBotUid(turnUid)) return null

        val heroesByUid = state.optJSONObject("heroesByUid") ?: return null
        val hero = heroesByUid.optJSONObject(turnUid) ?: return null

        val heroClass = hero.optString("heroClass", "ksatria")
        val hp = hero.optInt("hp", 10)
        val maxHp = hero.optInt("maxHp", 12)
        val tile = hero.optInt("tile", 1)
        val gold = hero.optInt("gold", 0)
        val shielded = hero.optBoolean("shielded", false)
        val skillCooldown = hero.optInt("skillCooldown", 0)
        val usedSkill = state.optBoolean("usedSkillThisTurn", false)
        val usedItem = state.optBoolean("usedItemThisTurn", false)

        val bag = jsonArrayToList(ctx.secretsByUid.optJSONObject(turnUid)?.optJSONArray("ularBag"))
        val leaderHero = findUlarLeaderOpponent(heroesByUid, turnUid)
        val leaderUid = leaderHero?.optString("uid", "")?.takeIf { it.isNotEmpty() }
        val leaderTile = leaderHero?.optInt("tile", 1) ?: 1

        if (phase == "turn_action") {
            if (!usedItem && bag.isNotEmpty()) {
                when {
                    "ramuan_hp" in bag && hp <= max(4, maxHp / 2) -> {
                        return BotAction(
                            action = "useUlarTanggaItem",
                            payload = JSONObject().put("actAsUid", turnUid).put("itemId", "ramuan_hp"),
                            delayMs = 850L,
                        )
                    }
                    "bom_ular" in bag && leaderUid != null && leaderTile >= tile - 2 -> {
                        return BotAction(
                            action = "useUlarTanggaItem",
                            payload = JSONObject()
                                .put("actAsUid", turnUid)
                                .put("itemId", "bom_ular")
                                .put("targetUid", leaderUid),
                            delayMs = 850L,
                        )
                    }
                    "jimat_anti_ular" in bag && !shielded && tile >= 20 -> {
                        return BotAction(
                            action = "useUlarTanggaItem",
                            payload = JSONObject().put("actAsUid", turnUid).put("itemId", "jimat_anti_ular"),
                            delayMs = 850L,
                        )
                    }
                    "sepatu_kilat" in bag && tile >= 72 -> {
                        return BotAction(
                            action = "useUlarTanggaItem",
                            payload = JSONObject().put("actAsUid", turnUid).put("itemId", "sepatu_kilat"),
                            delayMs = 850L,
                        )
                    }
                }
            }

            if (!usedSkill && skillCooldown == 0) {
                when (heroClass) {
                    "tabib" -> if (hp <= maxHp - 3) {
                        return BotAction(
                            action = "useUlarTanggaSkill",
                            payload = JSONObject().put("actAsUid", turnUid),
                            delayMs = 850L,
                        )
                    }
                    "ksatria", "pencuri", "penyihir" -> if (leaderUid != null && (leaderTile >= tile || tile >= 60)) {
                        return BotAction(
                            action = "useUlarTanggaSkill",
                            payload = JSONObject().put("actAsUid", turnUid).put("targetUid", leaderUid),
                            delayMs = 850L,
                        )
                    }
                }
            }

            return BotAction(
                action = "rollUlarTanggaDice",
                payload = JSONObject().put("actAsUid", turnUid),
                delayMs = 1_150L,
            )
        }

        if (phase == "encounter") {
            val enc = state.optJSONObject("activeEncounter") ?: return null
            val encType = enc.optString("type", "monster")
            if (encType == "monster") {
                val monsterDmg = enc.optInt("monsterDamage", 3)
                val monsterPower = enc.optInt("monsterPower", 4)
                val combatBonus = catalog.ularHeroClasses[heroClass]?.combatBonus ?: 0
                val shouldFight = hp > monsterDmg + 1 || (combatBonus + 4 >= monsterPower && hp > monsterDmg)
                return BotAction(
                    action = "resolveUlarTanggaEncounter",
                    payload = JSONObject()
                        .put("actAsUid", turnUid)
                        .put("decision", if (shouldFight) "attack" else "skip"),
                    delayMs = 950L,
                )
            } else {
                val ramuanPrice = catalog.ularItems["ramuan_hp"]?.price ?: 20
                val jimatPrice = catalog.ularItems["jimat_anti_ular"]?.price ?: 25
                val sepatuPrice = catalog.ularItems["sepatu_kilat"]?.price ?: 20

                val buyItemId = if (bag.size < 5) {
                    when {
                        hp <= maxHp - 3 && gold >= ramuanPrice && bag.count { it == "ramuan_hp" } < 2 -> "ramuan_hp"
                        !shielded && "jimat_anti_ular" !in bag && gold >= jimatPrice -> "jimat_anti_ular"
                        "sepatu_kilat" !in bag && gold >= sepatuPrice -> "sepatu_kilat"
                        else -> null
                    }
                } else {
                    null
                }

                val payload = JSONObject().put("actAsUid", turnUid)
                if (buyItemId != null) {
                    payload.put("decision", "buy").put("buyItemId", buyItemId)
                } else {
                    payload.put("decision", "skip")
                }
                return BotAction(
                    action = "resolveUlarTanggaEncounter",
                    payload = payload,
                    delayMs = 900L,
                )
            }
        }

        return null
    }

    private fun decideBosKakiLimaAction(ctx: BotDecisionContext): BotAction? {
        val state = ctx.room.optJSONObject("bosKakiLimaState") ?: return null
        val phase = state.optString("phase", "")
        if (phase == "GAME_OVER") return null

        val playersByUid = state.optJSONObject("playersByUid") ?: return null
        val ownersByTile = state.optJSONObject("ownersByTile") ?: JSONObject()

        // 0. Incoming P2P Trade targeting a bot
        val trade = state.optJSONObject("pendingTrade")
        if (trade != null && !state.isNull("pendingTrade")) {
            val targetUid = trade.optString("targetUid", "")
            if (RoomRepository.isBotUid(targetUid)) {
                val offeredCash = trade.optInt("offeredCash", 0)
                val requestedCash = trade.optInt("requestedCash", 0)
                val offeredTiles = jsonArrayToIntList(trade.optJSONArray("offeredTileIndices"))
                val requestedTiles = jsonArrayToIntList(trade.optJSONArray("requestedTileIndices"))

                var offeredValue = offeredCash
                for (idx in offeredTiles) {
                    val base = bosTilesByIndex[idx]?.price ?: 1_000_000
                    val bonus = if (completesBosDistrict(ownersByTile, targetUid, idx)) (base * 0.45).toInt() else 0
                    offeredValue += (base * 0.92).toInt() + bonus
                }

                var requestedValue = requestedCash
                for (idx in requestedTiles) {
                    val base = bosTilesByIndex[idx]?.price ?: 1_000_000
                    val monopolyPenalty = if (ownsAnyPeerInDistrict(ownersByTile, targetUid, idx)) (base * 0.45).toInt() else 0
                    requestedValue += (base * 1.08).toInt() + monopolyPenalty
                }

                val accept = offeredValue >= requestedValue + 150_000
                return BotAction(
                    action = "respondBosTrade",
                    payload = JSONObject()
                        .put("actAsUid", targetUid)
                        .put("decision", if (accept) "accept" else "reject"),
                    delayMs = 1_050L,
                )
            }
        }

        // 1. Property Auction
        if (phase == "PROPERTY_AUCTION") {
            val auct = state.optJSONObject("activeAuction") ?: return null
            val eligible = jsonArrayToList(auct.optJSONArray("eligibleUids"))
            val passed = jsonArrayToList(auct.optJSONArray("passedUids")).toSet()
            val highestUid = auct.optString("highestBidderUid", "")

            val actingBot = eligible.firstOrNull { uid ->
                val p = playersByUid.optJSONObject(uid)
                RoomRepository.isBotUid(uid) &&
                    uid !in passed &&
                    uid != highestUid &&
                    p != null &&
                    !p.optBoolean("isBankrupt", false)
            } ?: return null

            val botCash = playersByUid.optJSONObject(actingBot)?.optInt("cash", 0) ?: 0
            val tileIndex = auct.optInt("tileIndex", 0)
            val basePrice = bosTilesByIndex[tileIndex]?.price ?: 1_000_000
            val minNextBid = auct.optInt("minNextBid", 100_000)
            val mult = if (completesBosDistrict(ownersByTile, actingBot, tileIndex)) 1.35 else 1.10
            val maxWilling = min((basePrice * mult).toInt(), botCash - 200_000)

            val payload = if (minNextBid <= maxWilling && botCash >= minNextBid) {
                JSONObject().put("actAsUid", actingBot).put("bidAction", "bid").put("amount", minNextBid)
            } else {
                JSONObject().put("actAsUid", actingBot).put("bidAction", "pass")
            }
            return BotAction(
                action = "submitBosKakiLimaAuctionBid",
                payload = payload,
                delayMs = 850L,
            )
        }

        // 2. Kartu Sakti Auction
        if (phase == "SAKTI_AUCTION") {
            val sa = state.optJSONObject("activeSaktiAuction") ?: return null
            val eligible = jsonArrayToList(sa.optJSONArray("eligibleBuyerUids"))
            val passed = jsonArrayToList(sa.optJSONArray("passedUids")).toSet()
            val highestUid = sa.optString("highestBidderUid", "")
            val highestBid = sa.optInt("highestBid", 0)
            val minBid = max(100_000, highestBid + 100_000)

            val actingBot = eligible.firstOrNull { uid ->
                val p = playersByUid.optJSONObject(uid)
                RoomRepository.isBotUid(uid) &&
                    uid !in passed &&
                    uid != highestUid &&
                    p != null &&
                    !p.optBoolean("isBankrupt", false)
            } ?: return null

            val botCash = playersByUid.optJSONObject(actingBot)?.optInt("cash", 0) ?: 0
            val payload = if (minBid <= 1_100_000 && botCash >= minBid + 600_000) {
                JSONObject().put("actAsUid", actingBot).put("bidAction", "bid").put("amount", minBid)
            } else {
                JSONObject().put("actAsUid", actingBot).put("bidAction", "pass")
            }
            return BotAction(
                action = "submitBosKakiLimaSaktiBid",
                payload = payload,
                delayMs = 850L,
            )
        }

        // 3. Bankruptcy Recovery
        if (phase == "BANKRUPTCY_RECOVERY") {
            val debt = state.optJSONObject("pendingDebt") ?: return null
            val debtorUid = debt.optString("debtorUid", "")
            if (!RoomRepository.isBotUid(debtorUid)) return null
            val debtor = playersByUid.optJSONObject(debtorUid) ?: return null
            val cash = debtor.optInt("cash", 0)
            val debtAmount = debt.optInt("amount", 0)

            if (cash >= debtAmount) {
                return BotAction(
                    action = "manageBosKakiLimaProperty",
                    payload = JSONObject().put("actAsUid", debtorUid).put("op", "settle_debt"),
                    delayMs = 800L,
                )
            }

            // Sell an upgrade building first if available
            val downgradeCandidate = findOwnedTiles(ownersByTile, debtorUid)
                .filter { (_, own) -> own.optInt("level", 0) > 0 }
                .minByOrNull { (idx, _) -> bosTilesByIndex[idx]?.price ?: Int.MAX_VALUE }
            if (downgradeCandidate != null) {
                return BotAction(
                    action = "manageBosKakiLimaProperty",
                    payload = JSONObject()
                        .put("actAsUid", debtorUid)
                        .put("op", "downgrade")
                        .put("tileIndex", downgradeCandidate.first),
                    delayMs = 750L,
                )
            }

            // Mortgage an unmortgaged tile next
            val mortgageCandidate = findOwnedTiles(ownersByTile, debtorUid)
                .filter { (_, own) -> !own.optBoolean("mortgaged", false) }
                .minByOrNull { (idx, _) -> bosTilesByIndex[idx]?.price ?: Int.MAX_VALUE }
            if (mortgageCandidate != null) {
                return BotAction(
                    action = "manageBosKakiLimaProperty",
                    payload = JSONObject()
                        .put("actAsUid", debtorUid)
                        .put("op", "mortgage")
                        .put("tileIndex", mortgageCandidate.first),
                    delayMs = 750L,
                )
            }

            return BotAction(
                action = "manageBosKakiLimaProperty",
                payload = JSONObject().put("actAsUid", debtorUid).put("op", "declare_bankrupt"),
                delayMs = 950L,
            )
        }

        // 4. Sakti Choice (actorUid could differ slightly from turnUid in edge cases)
        if (phase == "SAKTI_CHOICE") {
            val sc = state.optJSONObject("pendingSaktiChoice") ?: return null
            val actorUid = sc.optString("actorUid", "")
            if (!RoomRepository.isBotUid(actorUid)) return null
            val existingType = sc.optJSONObject("existingCard")?.optString("type", "") ?: ""
            val drawnType = sc.optJSONObject("drawnCard")?.optString("type", "") ?: ""
            val keep = if (drawnType == "cucu_presiden" && existingType != "cucu_presiden") "drawn" else "existing"
            return BotAction(
                action = "chooseBosKakiLimaSakti",
                payload = JSONObject().put("actAsUid", actorUid).put("keep", keep),
                delayMs = 900L,
            )
        }

        // 5. Turn-based phases
        val turnUid = state.optString("currentTurnUid", "")
        if (!RoomRepository.isBotUid(turnUid)) return null
        val me = playersByUid.optJSONObject(turnUid) ?: return null
        if (me.optBoolean("isBankrupt", false)) return null
        val cash = me.optInt("cash", 0)

        return when (phase) {
            "ROLL" -> {
                // Tactical pre-roll: unmortgage or upgrade monopoly stall when comfortably funded
                if (cash >= 1_600_000) {
                    val unmortgageIdx = findOwnedTiles(ownersByTile, turnUid)
                        .firstOrNull { (idx, own) ->
                            val price = bosTilesByIndex[idx]?.price ?: 0
                            val cost = ((price * 0.55).toInt())
                            own.optBoolean("mortgaged", false) && price > 0 && cash - cost >= 900_000
                        }?.first
                    if (unmortgageIdx != null) {
                        return BotAction(
                            action = "manageBosKakiLimaProperty",
                            payload = JSONObject()
                                .put("actAsUid", turnUid)
                                .put("op", "unmortgage")
                                .put("tileIndex", unmortgageIdx),
                            delayMs = 750L,
                        )
                    }

                    val upgradeIdx = findOwnedTiles(ownersByTile, turnUid)
                        .firstOrNull { (idx, own) ->
                            val tileDef = bosTilesByIndex[idx]
                            val district = tileDef?.district
                            val upCost = tileDef?.upgradeCost ?: 0
                            tileDef?.kind == "stall" &&
                                district != null &&
                                !own.optBoolean("mortgaged", false) &&
                                own.optInt("level", 0) < 4 &&
                                upCost > 0 &&
                                cash - upCost >= 900_000 &&
                                ownsFullBosDistrict(ownersByTile, turnUid, district)
                        }?.first
                    if (upgradeIdx != null) {
                        return BotAction(
                            action = "manageBosKakiLimaProperty",
                            payload = JSONObject()
                                .put("actAsUid", turnUid)
                                .put("op", "upgrade")
                                .put("tileIndex", upgradeIdx),
                            delayMs = 750L,
                        )
                    }
                }

                BotAction(
                    action = "rollBosKakiLimaDice",
                    payload = JSONObject().put("actAsUid", turnUid),
                    delayMs = 1_150L,
                )
            }

            "LANDED_DECISION" -> {
                val prompt = state.optJSONObject("pendingTilePrompt") ?: return null
                val tileIdx = prompt.optInt("tileIndex", 0)
                val price = prompt.optInt("price", 0)
                val completes = completesBosDistrict(ownersByTile, turnUid, tileIdx)
                val shouldBuy = cash >= price && (cash >= price + 350_000 || (completes && cash >= price + 100_000))
                BotAction(
                    action = "decideBosKakiLimaTile",
                    payload = JSONObject()
                        .put("actAsUid", turnUid)
                        .put("decision", if (shouldBuy) "buy" else "auction"),
                    delayMs = 1_050L,
                )
            }

            "DETENTION_CHOICE" -> {
                val det = me.optJSONObject("detention")
                val isLapas = det?.optString("type", "satpol") == "lapas"
                val yearsRemaining = det?.optInt("yearsRemaining", 1) ?: 1
                val fine = if (isLapas) YukMainPhase2bMeta.BOS_LAPAS_BAIL else YukMainPhase2bMeta.BOS_SATPOL_FINE
                val sakti = me.optJSONObject("kartuSakti")

                val choice = when {
                    sakti != null -> if (sakti.optString("type") == "cucu_presiden") "use_cucu_presiden" else "use_tahanan_rumah"
                    cash >= fine + 450_000 -> "pay_fine"
                    isLapas && yearsRemaining > 1 -> "try_double"
                    else -> "skip_year"
                }

                BotAction(
                    action = "resolveBosKakiLimaDetention",
                    payload = JSONObject().put("actAsUid", turnUid).put("choice", choice),
                    delayMs = 950L,
                )
            }

            else -> null
        }
    }

    private fun decideSerikatDagangAction(ctx: BotDecisionContext): BotAction? {
        val state = ctx.room.optJSONObject("serikatDagangState") ?: return null
        val phase = state.optString("phase", "")
        if (phase == "GAME_OVER") return null

        val playersByUid = state.optJSONObject("playersByUid") ?: return null
        val ownersByVertex = state.optJSONObject("ownersByVertex") ?: JSONObject()
        val ownersByEdge = state.optJSONObject("ownersByEdge") ?: JSONObject()
        val activeBoardSize = state.optString("activeBoardSize", "standar")
        val topo = YukMainPhase2bMeta.getSerikatTopology(activeBoardSize)

        // 0. Incoming P2P Barter targeting a bot
        val trade = state.optJSONObject("pendingTrade")
        if (trade != null && !state.isNull("pendingTrade")) {
            val proposerUid = trade.optString("proposerUid", "")
            val explicitTarget = if (trade.isNull("targetUid")) null else trade.optString("targetUid", "")
            val declined = jsonArrayToList(trade.optJSONArray("declinedByUids")).toSet()
            val offer = trade.optJSONObject("offer") ?: JSONObject()
            val req = trade.optJSONObject("request") ?: JSONObject()

            val candidateBot = if (!explicitTarget.isNullOrEmpty()) {
                if (RoomRepository.isBotUid(explicitTarget) && explicitTarget !in declined) explicitTarget else null
            } else {
                val turnOrder = jsonArrayToList(state.optJSONArray("turnOrder"))
                turnOrder.firstOrNull { uid ->
                    RoomRepository.isBotUid(uid) && uid != proposerUid && uid !in declined
                }
            }
            if (candidateBot != null) {
                val res = playersByUid.optJSONObject(candidateBot)?.optJSONObject("resources") ?: JSONObject()
                val canAfford = YukMainPhase2bMeta.SERIKAT_RESOURCES.all { r ->
                    res.optInt(r, 0) >= req.optInt(r, 0)
                }
                var offerTotal = 0
                var reqTotal = 0
                YukMainPhase2bMeta.SERIKAT_RESOURCES.forEach { r ->
                    offerTotal += offer.optInt(r, 0)
                    reqTotal += req.optInt(r, 0)
                }
                val accept = canAfford && offerTotal >= reqTotal
                return BotAction(
                    action = "respondSerikatTrade",
                    payload = JSONObject()
                        .put("actAsUid", candidateBot)
                        .put("decision", if (accept) "accept" else "reject"),
                    delayMs = 900L,
                )
            }
        }

        // 1. Roll 7 Discard
        if (phase == "DISCARD_WAIT") {
            val pending = jsonArrayToList(state.optJSONArray("pendingDiscardUids"))
            val botUid = pending.firstOrNull { RoomRepository.isBotUid(it) } ?: return null
            val res = playersByUid.optJSONObject(botUid)?.optJSONObject("resources") ?: return null
            val total = YukMainPhase2bMeta.SERIKAT_RESOURCES.sumOf { res.optInt(it, 0) }
            var need = total / 2
            val discardObj = JSONObject()
            val sortedRes = YukMainPhase2bMeta.SERIKAT_RESOURCES.sortedByDescending { res.optInt(it, 0) }
            for (r in sortedRes) {
                val avail = res.optInt(r, 0)
                val take = min(avail, need)
                if (take > 0) {
                    discardObj.put(r, take)
                    need -= take
                }
            }
            return BotAction(
                action = "discardSerikatResources",
                payload = JSONObject().put("actAsUid", botUid).put("discard", discardObj),
                delayMs = 850L,
            )
        }

        // 2. Turn-based actions
        val turnUid = state.optString("currentTurnUid", "")
        if (!RoomRepository.isBotUid(turnUid)) return null
        val me = playersByUid.optJSONObject(turnUid) ?: return null
        val res = me.optJSONObject("resources") ?: JSONObject()

        when (phase) {
            "SETUP_PLACE_SETTLEMENT" -> {
                val hexes = state.optJSONArray("hexes")
                var bestVid: Int? = null
                var bestScore = -1
                for (v in topo.vertices) {
                    if (ownersByVertex.has(v.id.toString())) continue
                    if (v.adjacentVertexIds.any { ownersByVertex.has(it.toString()) }) continue
                    var pipSum = 0
                    for (hIdx in v.hexIndices) {
                        val hObj = hexes?.optJSONObject(hIdx) ?: continue
                        val tok = if (hObj.has("token") && !hObj.isNull("token")) hObj.optInt("token", 0) else 0
                        if (tok > 0) pipSum += max(0, 6 - kotlin.math.abs(7 - tok))
                    }
                    val harborBonus = if (v.harborKind != "none") 1 else 0
                    val score = pipSum * 10 + harborBonus
                    if (score > bestScore) {
                        bestScore = score
                        bestVid = v.id
                    }
                }
                val chosen = bestVid ?: return null
                return BotAction(
                    action = "placeSerikatInitial",
                    payload = JSONObject().put("actAsUid", turnUid).put("targetId", chosen),
                    delayMs = 850L,
                )
            }

            "SETUP_PLACE_ROAD" -> {
                val lastV = state.optJSONObject("setupLastVertexByUid")?.optInt(turnUid, -1) ?: -1
                if (lastV < 0) return null
                val chosenEdge = topo.edges.firstOrNull { e ->
                    !ownersByEdge.has(e.id.toString()) && (e.vA == lastV || e.vB == lastV)
                }?.id ?: return null
                return BotAction(
                    action = "placeSerikatInitial",
                    payload = JSONObject().put("actAsUid", turnUid).put("targetId", chosenEdge),
                    delayMs = 850L,
                )
            }

            "ROLL" -> {
                return BotAction(
                    action = "rollSerikatDice",
                    payload = JSONObject().put("actAsUid", turnUid),
                    delayMs = 1_000L,
                )
            }

            "MOVE_PIRATE" -> {
                val currentPirate = state.optInt("pirateHexIndex", 0)
                val hexes = state.optJSONArray("hexes")
                var bestHex = if (currentPirate == 0) 1 else 0
                var bestVictim: String? = null
                var bestScore = Int.MIN_VALUE
                val count = hexes?.length() ?: 0
                for (i in 0 until count) {
                    if (i == currentPirate) continue
                    val hObj = hexes?.optJSONObject(i) ?: continue
                    val vIds = jsonArrayToIntList(hObj.optJSONArray("vertexIds"))
                    var rivalWeight = 0
                    var selfPenalty = 0
                    var candidateVictim: String? = null
                    for (vid in vIds) {
                        val slot = ownersByVertex.optJSONObject(vid.toString()) ?: continue
                        val oUid = slot.optString("ownerUid", "")
                        if (oUid == turnUid) {
                            selfPenalty += 10
                        } else if (oUid.isNotEmpty()) {
                            rivalWeight += 5
                            val rRes = playersByUid.optJSONObject(oUid)?.optJSONObject("resources")
                            val rTotal = if (rRes != null) {
                                YukMainPhase2bMeta.SERIKAT_RESOURCES.sumOf { rRes.optInt(it, 0) }
                            } else 0
                            if (rTotal > 0) {
                                rivalWeight += rTotal
                                candidateVictim = oUid
                            }
                        }
                    }
                    val score = rivalWeight - selfPenalty
                    if (score > bestScore) {
                        bestScore = score
                        bestHex = i
                        bestVictim = candidateVictim
                    }
                }
                return BotAction(
                    action = "moveSerikatPirate",
                    payload = JSONObject()
                        .put("actAsUid", turnUid)
                        .put("hexIndex", bestHex)
                        .apply { if (bestVictim != null) put("victimUid", bestVictim) },
                    delayMs = 950L,
                )
            }

            "MAIN_ACTIONS" -> {
                val freeRoads = state.optInt("freeRoadsRemaining", 0)
                val kayu = res.optInt("kayu", 0)
                val batu = res.optInt("batu", 0)
                val rempah = res.optInt("rempah", 0)
                val padi = res.optInt("padi", 0)
                val emas = res.optInt("emas", 0)

                if (freeRoads > 0) {
                    val edgeId = findLegalSerikatRoadEdge(topo, turnUid, ownersByVertex, ownersByEdge)
                    if (edgeId != null) {
                        return BotAction(
                            action = "buildSerikatStructure",
                            payload = JSONObject().put("actAsUid", turnUid).put("kind", "jalur").put("targetId", edgeId),
                            delayMs = 800L,
                        )
                    }
                }

                // 1. Upgrade Kampung -> Benteng
                if (padi >= 2 && emas >= 3 && me.optInt("bentengCount", 0) < 4) {
                    val vKeys = ownersByVertex.keys()
                    while (vKeys.hasNext()) {
                        val vk = vKeys.next()
                        val slot = ownersByVertex.optJSONObject(vk) ?: continue
                        if (slot.optString("ownerUid") == turnUid && slot.optString("kind") == "kampung") {
                            val vid = vk.toIntOrNull() ?: continue
                            return BotAction(
                                action = "buildSerikatStructure",
                                payload = JSONObject().put("actAsUid", turnUid).put("kind", "benteng").put("targetId", vid),
                                delayMs = 900L,
                            )
                        }
                    }
                }

                // 2. Build Kampung
                if (kayu >= 1 && batu >= 1 && rempah >= 1 && padi >= 1 && me.optInt("kampungCount", 0) < 5) {
                    val legalV = topo.vertices.firstOrNull { v ->
                        !ownersByVertex.has(v.id.toString()) &&
                            v.adjacentVertexIds.none { ownersByVertex.has(it.toString()) } &&
                            v.adjacentEdgeIds.any { ownersByEdge.optString(it.toString()) == turnUid }
                    }?.id
                    if (legalV != null) {
                        return BotAction(
                            action = "buildSerikatStructure",
                            payload = JSONObject().put("actAsUid", turnUid).put("kind", "kampung").put("targetId", legalV),
                            delayMs = 900L,
                        )
                    }
                }

                // 3. Build Jalur
                if (kayu >= 1 && batu >= 1 && me.optInt("jalurCount", 0) < 15) {
                    val edgeId = findLegalSerikatRoadEdge(topo, turnUid, ownersByVertex, ownersByEdge)
                    if (edgeId != null) {
                        return BotAction(
                            action = "buildSerikatStructure",
                            payload = JSONObject().put("actAsUid", turnUid).put("kind", "jalur").put("targetId", edgeId),
                            delayMs = 850L,
                        )
                    }
                }

                // 4. Buy Kartu Niaga
                if (rempah >= 1 && padi >= 1 && emas >= 1 && state.optInt("devDeckRemaining", 0) > 0) {
                    return BotAction(
                        action = "buySerikatCard",
                        payload = JSONObject().put("actAsUid", turnUid),
                        delayMs = 850L,
                    )
                }

                return BotAction(
                    action = "endSerikatTurn",
                    payload = JSONObject().put("actAsUid", turnUid),
                    delayMs = 850L,
                )
            }

            else -> return null
        }
    }

    private fun findLegalSerikatRoadEdge(
        topo: id.yukmain.host.client.SerikatBoardTopology,
        actorUid: String,
        ownersByVertex: JSONObject,
        ownersByEdge: JSONObject,
    ): Int? {
        return topo.edges.firstOrNull { edge ->
            if (ownersByEdge.has(edge.id.toString())) return@firstOrNull false
            listOf(edge.vA, edge.vB).any { vid ->
                val slot = ownersByVertex.optJSONObject(vid.toString())
                if (slot != null) {
                    slot.optString("ownerUid") == actorUid
                } else {
                    topo.vertices[vid].adjacentEdgeIds.any { eid ->
                        ownersByEdge.optString(eid.toString()) == actorUid
                    }
                }
            }
        }?.id
    }

    private fun findUlarLeaderOpponent(heroesByUid: JSONObject, selfUid: String): JSONObject? {
        var best: JSONObject? = null
        var bestScore = Int.MIN_VALUE
        val keys = heroesByUid.keys()
        while (keys.hasNext()) {
            val uid = keys.next()
            if (uid == selfUid) continue
            val h = heroesByUid.optJSONObject(uid) ?: continue
            val score = h.optInt("tile", 1) * 100 + h.optInt("gold", 0)
            if (score > bestScore) {
                bestScore = score
                best = h
            }
        }
        return best
    }

    private fun findOwnedTiles(ownersByTile: JSONObject, uid: String): List<Pair<Int, JSONObject>> {
        val list = ArrayList<Pair<Int, JSONObject>>()
        val keys = ownersByTile.keys()
        while (keys.hasNext()) {
            val k = keys.next()
            val own = ownersByTile.optJSONObject(k) ?: continue
            if (own.optString("ownerUid") == uid) {
                k.toIntOrNull()?.let { list.add(it to own) }
            }
        }
        return list
    }

    private fun ownsFullBosDistrict(ownersByTile: JSONObject, uid: String, district: String): Boolean {
        val indices = YukMainPhase2bMeta.BOS_DISTRICT_TILE_INDICES[district] ?: return false
        return indices.all { idx ->
            val own = ownersByTile.optJSONObject(idx.toString())
            own != null && own.optString("ownerUid") == uid && !own.optBoolean("mortgaged", false)
        }
    }

    private fun completesBosDistrict(ownersByTile: JSONObject, uid: String, candidateTileIndex: Int): Boolean {
        val tile = bosTilesByIndex[candidateTileIndex] ?: return false
        if (tile.kind == "transport") {
            val ownedTransportCount = YukMainPhase2bMeta.BOS_TRANSPORT_INDICES.count { idx ->
                idx != candidateTileIndex && ownersByTile.optJSONObject(idx.toString())?.optString("ownerUid") == uid
            }
            return ownedTransportCount >= 1
        }
        val district = tile.district ?: return false
        val indices = YukMainPhase2bMeta.BOS_DISTRICT_TILE_INDICES[district] ?: return false
        return indices.all { idx ->
            idx == candidateTileIndex || ownersByTile.optJSONObject(idx.toString())?.optString("ownerUid") == uid
        }
    }

    private fun ownsAnyPeerInDistrict(ownersByTile: JSONObject, uid: String, tileIndex: Int): Boolean {
        val district = bosTilesByIndex[tileIndex]?.district ?: return false
        val indices = YukMainPhase2bMeta.BOS_DISTRICT_TILE_INDICES[district] ?: return false
        return indices.any { idx ->
            idx != tileIndex && ownersByTile.optJSONObject(idx.toString())?.optString("ownerUid") == uid
        }
    }

    private fun jsonArrayToList(arr: JSONArray?): List<String> {
        if (arr == null) return emptyList()
        val list = ArrayList<String>(arr.length())
        for (i in 0 until arr.length()) {
            val v = arr.optString(i, "")
            if (v.isNotEmpty()) list.add(v)
        }
        return list
    }

    private fun jsonArrayToIntList(arr: JSONArray?): List<Int> {
        if (arr == null) return emptyList()
        val list = ArrayList<Int>(arr.length())
        for (i in 0 until arr.length()) {
            list.add(arr.optInt(i, -1))
        }
        return list.filter { it >= 0 }
    }
}
