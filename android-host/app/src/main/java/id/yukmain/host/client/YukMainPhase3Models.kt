package id.yukmain.host.client

import org.json.JSONArray
import org.json.JSONObject
import kotlin.math.abs

// ===================== GAME #7: ULAR TANGGA RP =====================

data class UlarHeroClassMetaItem(
    val id: String,
    val name: String,
    val archetype: String,
    val maxHp: Int,
    val combatBonus: Int,
    val damageReduction: Int,
    val chestGoldBonus: Int,
    val ladderHealBonus: Int,
    val skillName: String,
    val skillDescription: String,
    val skillCooldown: Int,
    val needsTarget: Boolean,
    val accentHex: String,
)

data class UlarItemMetaItem(
    val id: String,
    val name: String,
    val price: Int,
    val description: String,
    val needsTarget: Boolean,
)

data class UlarMonsterTemplateItem(
    val id: String,
    val name: String,
    val power: Int,
    val damage: Int,
    val rewardGold: Int,
    val flavor: String,
)

data class UlarTileLinkItem(
    val from: Int,
    val to: Int,
)

data class UlarScenarioMetaItem(
    val id: String,
    val name: String,
    val genre: String,
    val artStyle: String,
    val prologue: String,
    val ladderLabel: String,
    val snakeLabel: String,
    val merchantLabel: String,
    val ladders: List<UlarTileLinkItem>,
    val snakesStandard: List<UlarTileLinkItem>,
    val snakesBrutalExtra: List<UlarTileLinkItem>,
    val chestTiles: List<Int>,
    val monsterTiles: List<Int>,
    val shopTiles: List<Int>,
    val monsters: List<UlarMonsterTemplateItem>,
)

data class UlarTanggaSettingsItem(
    val scenarioId: String = "menara_nusantara",
    val boardMode: String = "standar",
    val exactFinishBounce: Boolean = true,
    val classSelectionByUid: Map<String, String> = emptyMap(),
)

data class UlarHeroStateItem(
    val uid: String,
    val displayName: String,
    val avatarColor: String,
    val heroClass: String,
    val tile: Int,
    val hp: Int,
    val maxHp: Int,
    val gold: Int,
    val shielded: Boolean,
    val bonusSteps: Int,
    val skillCooldown: Int,
    val bagCount: Int,
    val koCount: Int,
    val monstersDefeated: Int,
)

data class UlarEncounterStateItem(
    val type: String,
    val tile: Int,
    val monsterId: String?,
    val monsterName: String?,
    val monsterPower: Int?,
    val monsterDamage: Int?,
    val monsterRewardGold: Int?,
    val monsterFlavor: String?,
)

data class UlarTanggaRollInfoItem(
    val rollSeq: Int = 0,
    val uid: String,
    val displayName: String,
    val dice: Int,
    val bonus: Int,
    val fromTile: Int,
    val toTile: Int,
    val summary: String,
)

data class UlarTanggaStateItem(
    val scenarioId: String,
    val boardMode: String,
    val exactFinishBounce: Boolean,
    val phase: String,
    val turnOrder: List<String>,
    val currentTurnIndex: Int,
    val currentTurnUid: String,
    val currentTurnName: String,
    val turnNumber: Int,
    val usedSkillThisTurn: Boolean,
    val usedItemThisTurn: Boolean,
    val lastRoll: UlarTanggaRollInfoItem?,
    val activeEncounter: UlarEncounterStateItem?,
    val heroesByUid: Map<String, UlarHeroStateItem>,
    val eventLog: List<String>,
    val winnerUid: String?,
    val winnerName: String?,
)

// ===================== GAME #10: BOS KAKI LIMA =====================

data class BosDistrictMetaItem(
    val id: String,
    val label: String,
    val headerBgHex: String,
    val borderHex: String,
    val badgeTextHex: String,
)

data class BosPawnMetaItem(
    val id: String,
    val name: String,
    val tagline: String,
    val accentHex: String,
)

data class BosTileDefItem(
    val index: Int,
    val number: Int,
    val name: String,
    val city: String,
    val kind: String,
    val district: String?,
    val districtLabel: String?,
    val price: Int?,
    val baseRent: Int?,
    val upgradeCost: Int?,
    val rentsByLevel: List<Int>,
    val taxAmount: Int?,
)

data class BosSceneCardMetaItem(
    val id: String,
    val deck: String,
    val title: String,
    val description: String,
    val effect: String,
    val amount: Int?,
    val steps: Int?,
)

data class BosKakiLimaSettingsItem(
    val diceVariant: String = "pasa_1346",
    val diceCount: Int = 2,
    val enableSpecialDice: Boolean = false,
    val saktiTaxMode: String = "progressive",
    val saktiBaseTaxPercent: Int = 10,
    val winCondition: String = "last_standing",
    val yearCapLimit: Int = 15,
    val targetWealthAmount: Int = 30_000_000,
    val pawnSelectionByUid: Map<String, String> = emptyMap(),
)

data class BosSaktiCardItem(
    val id: String,
    val type: String,
    val sourceDeck: String,
    val title: String,
)

data class BosDetentionStateItem(
    val type: String,
    val tileIndex: Int,
    val yearsRemaining: Int,
    val enteredThisYear: Boolean,
)

data class BosPropertyOwnershipItem(
    val ownerUid: String,
    val level: Int,
    val mortgaged: Boolean,
)

data class BosPlayerStateItem(
    val uid: String,
    val displayName: String,
    val avatarColor: String,
    val pawnId: String?,
    val cash: Int,
    val position: Int,
    val yearlyEarnings: Int,
    val satpolCount: Int,
    val doubleStreak: Int,
    val detention: BosDetentionStateItem?,
    val tahananRumahYears: Int,
    val kartuSakti: BosSaktiCardItem?,
    val isBankrupt: Boolean,
    val yearsTaken: Int,
)

data class BosRollSnapshotItem(
    val rollId: String,
    val actorUid: String,
    val actorName: String,
    val diceVariant: String,
    val diceCount: Int,
    val d1: Int,
    val d2: Int?,
    val specialFace: String?,
    val tahananRumahPenalty: Int,
    val netSteps: Int,
    val fromPos: Int,
    val toPos: Int,
    val pathTiles: List<Int>,
    val crossedCfd: Boolean,
    val cfdPaid: Int,
    val isTwinRaw: Boolean,
    val twinValid: Boolean,
    val grantsRethrow: Boolean,
    val triggersNextPlot: Boolean,
    val summary: String,
)

data class BosActiveAuctionItem(
    val tileIndex: Int,
    val tileName: String,
    val minNextBid: Int,
    val highestBid: Int,
    val highestBidderUid: String?,
    val highestBidderName: String?,
    val passedUids: List<String>,
    val eligibleUids: List<String>,
)

data class BosSaktiChoiceItem(
    val actorUid: String,
    val existingCard: BosSaktiCardItem,
    val drawnCard: BosSaktiCardItem,
)

data class BosSaktiAuctionItem(
    val sellerUid: String,
    val sellerName: String,
    val card: BosSaktiCardItem,
    val taxRatePercent: Int,
    val highestBid: Int,
    val highestBidderUid: String?,
    val highestBidderName: String?,
    val passedUids: List<String>,
    val eligibleBuyerUids: List<String>,
)

data class BosPendingDebtItem(
    val debtorUid: String,
    val amount: Int,
    val reason: String,
    val creditorUid: String?,
    val goesToPatungan: Boolean,
    val postAction: String,
)

data class BosPendingTilePromptItem(
    val tileIndex: Int,
    val kind: String,
    val price: Int,
)

data class BosPendingTradeItem(
    val tradeId: String,
    val proposerUid: String,
    val proposerName: String,
    val targetUid: String,
    val targetName: String,
    val offeredCash: Int,
    val offeredTileIndices: List<Int>,
    val requestedCash: Int,
    val requestedTileIndices: List<Int>,
    val createdAtMs: Long,
)

data class BosKakiLimaStateItem(
    val phase: String,
    val settings: BosKakiLimaSettingsItem,
    val currentYear: Int,
    val turnOrder: List<String>,
    val currentTurnIndex: Int,
    val currentTurnUid: String,
    val currentTurnName: String,
    val potDanaPatungan: Int,
    val saktiAuctionCount: Int,
    val pendingRethrow: Boolean,
    val pendingNextPlotAfterResolve: Boolean,
    val canEndTurnAfterActions: Boolean,
    val playersByUid: Map<String, BosPlayerStateItem>,
    val ownersByTile: Map<String, BosPropertyOwnershipItem>,
    val nasibDeckIds: List<String>,
    val rejekiDeckIds: List<String>,
    val lastRoll: BosRollSnapshotItem?,
    val lastDrawnCard: BosSceneCardMetaItem?,
    val pendingTilePrompt: BosPendingTilePromptItem?,
    val activeAuction: BosActiveAuctionItem?,
    val pendingSaktiChoice: BosSaktiChoiceItem?,
    val activeSaktiAuction: BosSaktiAuctionItem?,
    val pendingDebt: BosPendingDebtItem?,
    val pendingTrade: BosPendingTradeItem?,
    val winnerUids: List<String>,
    val winnerNames: List<String>,
    val winReason: String?,
    val eventLog: List<String>,
)

// ===================== GAME #11: SERIKAT DAGANG =====================

data class SerikatDagangSettingsItem(
    val boardSize: String = "auto",
    val targetVp: Int = 10,
    val setupMode: String = "draft",
    val friendlyPirate: Boolean = false,
)

data class SerikatHexTileItem(
    val index: Int,
    val q: Int,
    val r: Int,
    val terrain: String,
    val token: Int?,
    val name: String,
    val vertexIds: List<Int>,
)

data class SerikatBuildingSlotItem(
    val ownerUid: String,
    val kind: String,
)

data class SerikatDevCardItem(
    val id: String,
    val type: String,
    val boughtTurn: Int,
)

data class SerikatResourceBundleItem(
    val kayu: Int = 0,
    val batu: Int = 0,
    val rempah: Int = 0,
    val padi: Int = 0,
    val emas: Int = 0,
) {
    fun total(): Int = kayu + batu + rempah + padi + emas
    fun countOf(res: String): Int = when (res) {
        "kayu" -> kayu
        "batu" -> batu
        "rempah" -> rempah
        "padi" -> padi
        "emas" -> emas
        else -> 0
    }
    fun withRes(res: String, value: Int): SerikatResourceBundleItem = when (res) {
        "kayu" -> copy(kayu = value)
        "batu" -> copy(batu = value)
        "rempah" -> copy(rempah = value)
        "padi" -> copy(padi = value)
        "emas" -> copy(emas = value)
        else -> this
    }
    fun canAfford(cost: SerikatResourceBundleItem): Boolean =
        kayu >= cost.kayu && batu >= cost.batu && rempah >= cost.rempah && padi >= cost.padi && emas >= cost.emas
}

data class SerikatPlayerStateItem(
    val uid: String,
    val displayName: String,
    val avatarColor: String,
    val resources: SerikatResourceBundleItem,
    val kampungCount: Int,
    val bentengCount: Int,
    val jalurCount: Int,
    val knightsPlayed: Int,
    val devCardCount: Int,
    val secretVpCount: Int,
    val visibleVp: Int,
    val longestRouteLength: Int,
    val hasLongestRoute: Boolean,
    val hasLargestFleet: Boolean,
)

data class SerikatRollInfoItem(
    val rollSeq: Int,
    val actorUid: String,
    val actorName: String,
    val d1: Int,
    val d2: Int,
    val sum: Int,
    val summary: String,
)

data class SerikatPendingTradeItem(
    val tradeId: String,
    val proposerUid: String,
    val proposerName: String,
    val targetUid: String?,
    val offer: SerikatResourceBundleItem,
    val request: SerikatResourceBundleItem,
    val declinedByUids: List<String>,
    val createdAtMs: Long,
)

data class SerikatDagangStateItem(
    val phase: String,
    val activeBoardSize: String,
    val settings: SerikatDagangSettingsItem,
    val turnOrder: List<String>,
    val currentTurnIndex: Int,
    val currentTurnUid: String,
    val currentTurnName: String,
    val turnNumber: Int,
    val actionSeq: Int,
    val setupOrder: List<String>,
    val setupStepIndex: Int,
    val setupLastVertexByUid: Map<String, Int>,
    val setupSettlementRoundByUid: Map<String, Int>,
    val pirateHexIndex: Int,
    val pirateReturnPhase: String? = null,
    val hexes: List<SerikatHexTileItem>,
    val ownersByVertex: Map<String, SerikatBuildingSlotItem>,
    val ownersByEdge: Map<String, String>,
    val playersByUid: Map<String, SerikatPlayerStateItem>,
    val pendingDiscardUids: List<String>,
    val devDeckRemaining: Int,
    val devCardPlayedThisTurn: Boolean,
    val freeRoadsRemaining: Int,
    val longestRouteUid: String?,
    val largestFleetUid: String?,
    val pendingTrade: SerikatPendingTradeItem?,
    val lastRoll: SerikatRollInfoItem?,
    val winnerUids: List<String>,
    val winnerNames: List<String>,
    val revealedSecretVpByUid: Map<String, Int> = emptyMap(),
    val eventLog: List<String>,
)

data class SerikatVertexTopo(
    val id: Int,
    val vx: Int,
    val vy: Int,
    val hexIndices: List<Int>,
    val adjacentVertexIds: List<Int>,
    val adjacentEdgeIds: List<Int>,
    val harborKind: String,
)

data class SerikatEdgeTopo(
    val id: Int,
    val vA: Int,
    val vB: Int,
    val hexIndices: List<Int>,
)

data class SerikatHarborTopo(
    val edgeId: Int,
    val vA: Int,
    val vB: Int,
    val kind: String,
    val label: String,
    val nx: Double,
    val ny: Double,
)

data class SerikatBoardTopology(
    val boardSize: String,
    val axialCoords: List<Pair<Int, Int>>,
    val hexCorners: List<List<Int>>,
    val vertices: List<SerikatVertexTopo>,
    val edges: List<SerikatEdgeTopo>,
    val harbors: List<SerikatHarborTopo>,
    val minX: Double,
    val minY: Double,
    val width: Double,
    val height: Double,
) {
    fun getLegalSettlementVertices(
        uid: String,
        ownersByVertex: Map<String, SerikatBuildingSlotItem>,
        ownersByEdge: Map<String, String>,
        requireConnectedRoad: Boolean,
    ): List<Int> = vertices.filter { v ->
        if (ownersByVertex.containsKey(v.id.toString())) return@filter false
        if (v.adjacentVertexIds.any { adj -> ownersByVertex.containsKey(adj.toString()) }) return@filter false
        if (!requireConnectedRoad) return@filter true
        v.adjacentEdgeIds.any { eid -> ownersByEdge[eid.toString()] == uid }
    }.map { it.id }

    fun getLegalRoadEdges(
        uid: String,
        ownersByVertex: Map<String, SerikatBuildingSlotItem>,
        ownersByEdge: Map<String, String>,
        mustAttachVertexId: Int? = null,
    ): List<Int> = edges.filter { e ->
        if (ownersByEdge.containsKey(e.id.toString())) return@filter false
        if (mustAttachVertexId != null) {
            return@filter e.vA == mustAttachVertexId || e.vB == mustAttachVertexId
        }
        val endpoints = listOf(e.vA, e.vB)
        endpoints.any { vid ->
            val vOwner = ownersByVertex[vid.toString()]
            if (vOwner != null) {
                vOwner.ownerUid == uid
            } else {
                vertices[vid].adjacentEdgeIds.any { eid -> ownersByEdge[eid.toString()] == uid }
            }
        }
    }.map { it.id }

    fun getLegalBentengVertices(
        uid: String,
        ownersByVertex: Map<String, SerikatBuildingSlotItem>,
    ): List<Int> = ownersByVertex.entries
        .filter { it.value.ownerUid == uid && it.value.kind == "kampung" }
        .mapNotNull { it.key.toIntOrNull() }

    fun getHarborRate(uid: String, res: String, ownersByVertex: Map<String, SerikatBuildingSlotItem>): Int {
        var best = 4
        for ((vidKey, slot) in ownersByVertex) {
            if (slot.ownerUid != uid) continue
            val vid = vidKey.toIntOrNull() ?: continue
            val harbor = vertices.getOrNull(vid)?.harborKind ?: "none"
            if (harbor == res) return 2
            if (harbor == "umum_3_1" && best > 3) best = 3
        }
        return best
    }
}

object YukMainPhase2bMeta {
    val ULAR_HERO_ORDER = listOf("ksatria", "pencuri", "penyihir", "tabib")
    val ULAR_ITEM_ORDER = listOf("ramuan_hp", "jimat_anti_ular", "sepatu_kilat", "bom_ular", "gulungan_tukar")
    val ULAR_SCENARIO_ORDER = listOf("menara_nusantara", "distrik_neon", "pasar_mistis")

    val ULAR_HERO_CLASS_DESCRIPTIONS = mapOf(
        "ksatria" to Triple("Pukul mundur 1 lawan -3 petak, atau ambil ancang-ancang +2 langkah.", true, "#F59E0B"),
        "pencuri" to Triple("Curi 15G dari 1 lawan, atau melesat cepat +3 langkah.", true, "#10B981"),
        "penyihir" to Triple("Lemparkan mantra dorong lawan -4 petak, atau teleportasi +4 langkah.", true, "#A78BFA"),
        "tabib" to Triple("Pulihkan +5 HP dan aktifkan Perisai Anti-Ular untuk diri sendiri.", false, "#22D3EE"),
    )

    val ULAR_ITEM_DESCRIPTIONS = mapOf(
        "ramuan_hp" to Pair("Pulihkan +6 HP seketika.", false),
        "jimat_anti_ular" to Pair("Menangkis 1 gigitan dan seluncuran Sarang Ular berikutnya.", false),
        "sepatu_kilat" to Pair("Tambah +3 langkah ekstra saat melempar dadu giliran ini.", false),
        "bom_ular" to Pair("Ledakkan 1 lawan: mundur -5 petak dan kehilangan -3 HP.", true),
        "gulungan_tukar" to Pair("Tukar posisi petakmu langsung dengan 1 lawan pilihan.", true),
    )

    val ULAR_SCENARIO_META = mapOf(
        "menara_nusantara" to Triple(
            "Fantasi Candi & Rimba",
            "nusantara",
            "Kalian mendaki Menara Candi kuno yang dijaga ular keramat dan roh hutan. Kumpulkan pusaka sebelum puncak tersentuh!",
        ),
        "distrik_neon" to Triple(
            "Cyberpunk Kota Malam",
            "cyber",
            "Menembus menara korporasi Distrik Neon penuh lift hologram, kabel listrik liar, dan drone keamanan!",
        ),
        "pasar_mistis" to Triple(
            "Malam Gaib Nusantara",
            "mistis",
            "Pasar Malam Mistis muncul tiap tengah malam. Naiki gerbang lentera dan hindari siluman di lorong kabut!",
        ),
    )

    const val BOS_SATPOL_FINE = 500_000
    const val BOS_LAPAS_BAIL = 1_500_000

    val BOS_UPGRADE_LABELS = listOf(
        "Tenda Sederhana",
        "Gerobak Lampu",
        "Warung Tenda",
        "Ruko Kaki Lima",
        "Pusat Kuliner",
    )

    val BOS_DISTRICTS = mapOf(
        "brown" to BosDistrictMetaItem("brown", "Jakarta Pusat", "#78350F", "#B45309", "#FDE68A"),
        "light_blue" to BosDistrictMetaItem("light_blue", "Yogyakarta", "#0369A1", "#38BDF8", "#E0F2FE"),
        "magenta" to BosDistrictMetaItem("magenta", "Bandung", "#9D174D", "#F472B6", "#FCE7F3"),
        "orange" to BosDistrictMetaItem("orange", "Surabaya", "#C2410C", "#FB923C", "#FFEDD5"),
        "red" to BosDistrictMetaItem("red", "Semarang", "#B91C1C", "#F87171", "#FEE2E2"),
        "yellow" to BosDistrictMetaItem("yellow", "Makassar", "#A16207", "#FACC15", "#FEF9C3"),
        "green" to BosDistrictMetaItem("green", "Medan", "#047857", "#34D399", "#D1FAE5"),
        "navy" to BosDistrictMetaItem("navy", "Jakarta Selatan", "#1E3A8A", "#60A5FA", "#DBEAFE"),
    )

    val BOS_DISTRICT_TILE_INDICES = mapOf(
        "brown" to listOf(1, 3),
        "light_blue" to listOf(6, 8, 9),
        "magenta" to listOf(11, 13, 14),
        "orange" to listOf(16, 18, 19),
        "red" to listOf(21, 23, 24),
        "yellow" to listOf(26, 27, 29),
        "green" to listOf(31, 32, 34),
        "navy" to listOf(37, 39),
    )

    val BOS_TRANSPORT_INDICES = listOf(5, 15, 25, 35)

    val BOS_PAWN_ORDER = listOf("bakso", "kopi", "padang", "martabak", "jamu", "sate")

    val BOS_PAWNS = mapOf(
        "bakso" to BosPawnMetaItem("bakso", "Abang Bakso", "Mangkok panas & centong legendaris", "#EF4444"),
        "kopi" to BosPawnMetaItem("kopi", "Bos Kopi", "Kopi keliling racikan kekinian", "#06B6D4"),
        "padang" to BosPawnMetaItem("padang", "Ibu Padang", "Tumpukan piring gulai anti goyah", "#F59E0B"),
        "martabak" to BosPawnMetaItem("martabak", "Juragan Martabak", "Loyang tebal topping melimpah", "#A855F7"),
        "jamu" to BosPawnMetaItem("jamu", "Mbak Jamu", "Bakul gendong warisan Nusantara", "#10B981"),
        "sate" to BosPawnMetaItem("sate", "Bang Sate", "Kipas bambu & bumbu kacang sakti", "#EC4899"),
    )

    fun formatRupiahShort(amount: Int): String {
        val neg = if (amount < 0) "-" else ""
        val v = abs(amount)
        return when {
            v >= 1_000_000 -> {
                val jt = v / 1_000_000.0
                val formatted = if (v % 1_000_000 == 0) "${v / 1_000_000}" else String.format("%.1f", jt).replace(".", ",")
                "${neg}Rp${formatted}jt"
            }
            v >= 1_000 -> "${neg}Rp${v / 1_000}rb"
            else -> "${neg}Rp$v"
        }
    }

    fun formatRupiahFull(amount: Int): String {
        val neg = if (amount < 0) "-" else ""
        val digits = abs(amount).toString()
        val sb = StringBuilder()
        var count = 0
        for (i in digits.length - 1 downTo 0) {
            sb.append(digits[i])
            count++
            if (count % 3 == 0 && i != 0) sb.append('.')
        }
        return "${neg}Rp${sb.reverse()}"
    }

    fun computeTileRent(tile: BosTileDefItem, ownersByTile: Map<String, BosPropertyOwnershipItem>): Int {
        val own = ownersByTile[tile.index.toString()] ?: return 0
        if (own.mortgaged) return 0
        if (tile.kind == "stall") {
            val base = tile.baseRent ?: 100_000
            if (own.level > 0 && tile.rentsByLevel.isNotEmpty()) {
                return tile.rentsByLevel[own.level.coerceIn(0, tile.rentsByLevel.lastIndex)]
            }
            val district = tile.district
            if (district != null && ownsFullDistrict(ownersByTile, own.ownerUid, district)) {
                return base * 2
            }
            return base
        }
        if (tile.kind == "transport") {
            var count = 0
            BOS_TRANSPORT_INDICES.forEach { idx ->
                val tOwn = ownersByTile[idx.toString()]
                if (tOwn != null && tOwn.ownerUid == own.ownerUid && !tOwn.mortgaged) {
                    count++
                }
            }
            val base = tile.baseRent ?: 250_000
            var rent = base
            repeat((count - 1).coerceAtLeast(0)) { rent *= 2 }
            return rent
        }
        return 0
    }

    fun ownsFullDistrict(
        ownersByTile: Map<String, BosPropertyOwnershipItem>,
        uid: String,
        district: String,
    ): Boolean {
        val indices = BOS_DISTRICT_TILE_INDICES[district] ?: return false
        return indices.all { idx ->
            val own = ownersByTile[idx.toString()]
            own != null && own.ownerUid == uid && !own.mortgaged
        }
    }

    val SERIKAT_RESOURCES = listOf("kayu", "batu", "rempah", "padi", "emas")
    val SERIKAT_RESOURCE_LABELS = mapOf(
        "kayu" to "Kayu",
        "batu" to "Batu",
        "rempah" to "Rempah",
        "padi" to "Padi",
        "emas" to "Emas",
    )
    val SERIKAT_COSTS = mapOf(
        "jalur" to SerikatResourceBundleItem(kayu = 1, batu = 1),
        "kampung" to SerikatResourceBundleItem(kayu = 1, batu = 1, rempah = 1, padi = 1),
        "benteng" to SerikatResourceBundleItem(padi = 2, emas = 3),
        "kartu_niaga" to SerikatResourceBundleItem(rempah = 1, padi = 1, emas = 1),
    )
    val SERIKAT_DEV_META = mapOf(
        "kawal_armada" to Pair("Kawal Armada", "Pindahkan Bajak Laut dan curi 1 kartu. 3+ terbuka memberi Armada Terbesar (+2 VP)."),
        "monopoli" to Pair("Monopoli Rempah", "Tarik semua stok 1 komoditas pilihan dari seluruh lawan."),
        "bangun_jalan" to Pair("Ekspedisi Phinisi", "Bangun hingga 2 Jalur Perahu gratis di giliran ini."),
        "panen_melimpah" to Pair("Panen Melimpah", "Ambil 2 komoditas pilihanmu langsung dari Bank."),
        "piagam_kejayaan" to Pair("Piagam Kejayaan", "+1 VP rahasia yang dihitung menuju kemenangan."),
    )

    private val serikatTopoCache = HashMap<String, SerikatBoardTopology>()

    fun getSerikatTopology(boardSize: String): SerikatBoardTopology {
        val norm = if (boardSize == "raya") "raya" else "standar"
        serikatTopoCache[norm]?.let { return it }

        val axialCoords = if (norm == "standar") {
            buildList {
                for (r in -2..2) {
                    val qMin = maxOf(-2, -r - 2)
                    val qMax = minOf(2, -r + 2)
                    for (q in qMin..qMax) add(q to r)
                }
            }
        } else {
            val ranges = mapOf(-2 to (0..4), -1 to (-1..4), 0 to (-2..4), 1 to (-2..3), 2 to (-2..2))
            buildList {
                for (r in -2..2) {
                    for (q in (ranges[r] ?: (0..0))) add(q to r)
                }
            }
        }

        val cornerOffsets = listOf(0 to -2, 1 to -1, 1 to 1, 0 to 2, -1 to 1, -1 to -1)
        val vertPosByKey = LinkedHashMap<String, Pair<Int, Int>>()
        val hexCornerKeys = ArrayList<List<String>>()
        for ((q, r) in axialCoords) {
            val hx = 2 * q + r
            val hy = 3 * r
            val keys = ArrayList<String>(6)
            for ((dx, dy) in cornerOffsets) {
                val vx = hx + dx
                val vy = hy + dy
                val k = "$vx,$vy"
                keys.add(k)
                vertPosByKey.putIfAbsent(k, vx to vy)
            }
            hexCornerKeys.add(keys)
        }

        val sortedVerts = vertPosByKey.entries.sortedWith(compareBy({ it.value.second }, { it.value.first }))
        val vidByKey = HashMap<String, Int>()
        val vxArr = IntArray(sortedVerts.size)
        val vyArr = IntArray(sortedVerts.size)
        val vHexes = Array(sortedVerts.size) { ArrayList<Int>() }
        val vAdjV = Array(sortedVerts.size) { LinkedHashSet<Int>() }
        val vAdjE = Array(sortedVerts.size) { LinkedHashSet<Int>() }
        val vHarbor = Array(sortedVerts.size) { "none" }

        sortedVerts.forEachIndexed { idx, entry ->
            vidByKey[entry.key] = idx
            vxArr[idx] = entry.value.first
            vyArr[idx] = entry.value.second
        }

        val hexCorners = hexCornerKeys.mapIndexed { hIdx, keys ->
            keys.map { k ->
                val vid = vidByKey[k]!!
                vHexes[vid].add(hIdx)
                vid
            }
        }

        val edgeMap = LinkedHashMap<String, Triple<Int, Int, ArrayList<Int>>>()
        hexCorners.forEachIndexed { hIdx, corners ->
            for (c in 0 until 6) {
                val a = corners[c]
                val b = corners[(c + 1) % 6]
                val lo = minOf(a, b)
                val hi = maxOf(a, b)
                val key = "$lo-$hi"
                val existing = edgeMap[key]
                if (existing == null) {
                    edgeMap[key] = Triple(lo, hi, arrayListOf(hIdx))
                } else {
                    existing.third.add(hIdx)
                }
            }
        }

        val sortedEdges = edgeMap.entries.sortedWith(compareBy({ it.value.first }, { it.value.second }))
        val edges = ArrayList<SerikatEdgeTopo>(sortedEdges.size)
        sortedEdges.forEachIndexed { eIdx, entry ->
            val (va, vb, hList) = entry.value
            edges.add(SerikatEdgeTopo(eIdx, va, vb, hList.toList()))
            vAdjV[va].add(vb)
            vAdjV[vb].add(va)
            vAdjE[va].add(eIdx)
            vAdjE[vb].add(eIdx)
        }

        val sqrt3 = kotlin.math.sqrt(3.0)
        var minX = Double.POSITIVE_INFINITY
        var maxX = Double.NEGATIVE_INFINITY
        var minY = Double.POSITIVE_INFINITY
        var maxY = Double.NEGATIVE_INFINITY
        for (i in sortedVerts.indices) {
            val sx = (sqrt3 / 2.0) * vxArr[i]
            val sy = 0.5 * vyArr[i]
            if (sx < minX) minX = sx
            if (sx > maxX) maxX = sx
            if (sy < minY) minY = sy
            if (sy > maxY) maxY = sy
        }
        val cx = (minX + maxX) / 2.0
        val cy = (minY + maxY) / 2.0

        data class BoundaryCandidate(val edge: SerikatEdgeTopo, val angle: Double, val nx: Double, val ny: Double)
        val boundary = edges.filter { it.hexIndices.size == 1 }.map { e ->
            val xA = (sqrt3 / 2.0) * vxArr[e.vA]
            val yA = 0.5 * vyArr[e.vA]
            val xB = (sqrt3 / 2.0) * vxArr[e.vB]
            val yB = 0.5 * vyArr[e.vB]
            val mx = (xA + xB) / 2.0
            val my = (yA + yB) / 2.0
            val hc = axialCoords[e.hexIndices[0]]
            val hcx = (sqrt3 / 2.0) * (2 * hc.first + hc.second)
            val hcy = 0.5 * (3 * hc.second)
            val dx = mx - hcx
            val dy = my - hcy
            val len = kotlin.math.hypot(dx, dy).coerceAtLeast(1e-6)
            BoundaryCandidate(e, kotlin.math.atan2(my - cy, mx - cx), dx / len, dy / len)
        }.sortedBy { it.angle }

        val harborSpecs = if (norm == "standar") {
            listOf(
                "umum_3_1" to "3:1", "kayu" to "2:1 Kayu", "umum_3_1" to "3:1",
                "batu" to "2:1 Batu", "rempah" to "2:1 Rempah", "umum_3_1" to "3:1",
                "padi" to "2:1 Padi", "emas" to "2:1 Emas", "umum_3_1" to "3:1",
            )
        } else {
            listOf(
                "umum_3_1" to "3:1", "kayu" to "2:1 Kayu", "umum_3_1" to "3:1",
                "batu" to "2:1 Batu", "umum_3_1" to "3:1", "rempah" to "2:1 Rempah",
                "umum_3_1" to "3:1", "padi" to "2:1 Padi", "umum_3_1" to "3:1",
                "emas" to "2:1 Emas", "umum_3_1" to "3:1",
            )
        }

        val stride = boundary.size.toDouble() / harborSpecs.size.toDouble()
        val harbors = harborSpecs.mapIndexed { idx, spec ->
            val chosen = boundary[(kotlin.math.floor(idx * stride).toInt()) % boundary.size]
            vHarbor[chosen.edge.vA] = spec.first
            vHarbor[chosen.edge.vB] = spec.first
            SerikatHarborTopo(
                edgeId = chosen.edge.id,
                vA = chosen.edge.vA,
                vB = chosen.edge.vB,
                kind = spec.first,
                label = spec.second,
                nx = chosen.nx,
                ny = chosen.ny,
            )
        }

        val vertices = sortedVerts.indices.map { i ->
            SerikatVertexTopo(
                id = i,
                vx = vxArr[i],
                vy = vyArr[i],
                hexIndices = vHexes[i].toList(),
                adjacentVertexIds = vAdjV[i].toList(),
                adjacentEdgeIds = vAdjE[i].toList(),
                harborKind = vHarbor[i],
            )
        }

        val pad = 1.2
        val topo = SerikatBoardTopology(
            boardSize = norm,
            axialCoords = axialCoords,
            hexCorners = hexCorners,
            vertices = vertices,
            edges = edges,
            harbors = harbors,
            minX = minX - pad,
            minY = minY - pad,
            width = (maxX - minX) + pad * 2.0,
            height = (maxY - minY) + pad * 2.0,
        )
        serikatTopoCache[norm] = topo
        return topo
    }
}

object YukMainPhase3JsonParser {
    fun parseUlarHeroClasses(root: JSONObject): Map<String, UlarHeroClassMetaItem> {
        val obj = root.optJSONObject("ular_tangga")?.optJSONObject("heroClasses") ?: return emptyMap()
        val map = LinkedHashMap<String, UlarHeroClassMetaItem>()
        val keys = obj.keys()
        while (keys.hasNext()) {
            val id = keys.next()
            val c = obj.optJSONObject(id) ?: continue
            val fallback = YukMainPhase2bMeta.ULAR_HERO_CLASS_DESCRIPTIONS[id]
            map[id] = UlarHeroClassMetaItem(
                id = c.optString("id", id),
                name = c.optString("name", id),
                archetype = c.optString("archetype", ""),
                maxHp = c.optInt("maxHp", 12),
                combatBonus = c.optInt("combatBonus", 0),
                damageReduction = c.optInt("damageReduction", 0),
                chestGoldBonus = c.optInt("chestGoldBonus", 0),
                ladderHealBonus = c.optInt("ladderHealBonus", 0),
                skillName = c.optString("skillName", "Skill"),
                skillDescription = c.optString("skillDescription", fallback?.first.orEmpty()),
                skillCooldown = c.optInt("skillCooldown", 3),
                needsTarget = if (c.has("needsTarget")) c.optBoolean("needsTarget", false) else (fallback?.second ?: false),
                accentHex = fallback?.third ?: "#F59E0B",
            )
        }
        return map
    }

    fun parseUlarItems(root: JSONObject): Map<String, UlarItemMetaItem> {
        val obj = root.optJSONObject("ular_tangga")?.optJSONObject("items") ?: return emptyMap()
        val map = LinkedHashMap<String, UlarItemMetaItem>()
        val keys = obj.keys()
        while (keys.hasNext()) {
            val id = keys.next()
            val it = obj.optJSONObject(id) ?: continue
            val fallback = YukMainPhase2bMeta.ULAR_ITEM_DESCRIPTIONS[id]
            map[id] = UlarItemMetaItem(
                id = it.optString("id", id),
                name = it.optString("name", id),
                price = it.optInt("price", 20),
                description = it.optString("description", fallback?.first.orEmpty()),
                needsTarget = if (it.has("needsTarget")) it.optBoolean("needsTarget", false) else (fallback?.second ?: false),
            )
        }
        return map
    }

    private fun parseTileLinks(arr: JSONArray?): List<UlarTileLinkItem> = buildList {
        if (arr == null) return@buildList
        for (i in 0 until arr.length()) {
            val o = arr.optJSONObject(i) ?: continue
            add(UlarTileLinkItem(from = o.optInt("from", 1), to = o.optInt("to", 1)))
        }
    }

    private fun jsonArrayToInts(arr: JSONArray?): List<Int> = buildList {
        if (arr == null) return@buildList
        for (i in 0 until arr.length()) {
            add(arr.optInt(i, 0))
        }
    }

    fun parseUlarScenarios(root: JSONObject): Map<String, UlarScenarioMetaItem> {
        val obj = root.optJSONObject("ular_tangga")?.optJSONObject("scenarios") ?: return emptyMap()
        val map = LinkedHashMap<String, UlarScenarioMetaItem>()
        val keys = obj.keys()
        while (keys.hasNext()) {
            val id = keys.next()
            val sc = obj.optJSONObject(id) ?: continue
            val fallback = YukMainPhase2bMeta.ULAR_SCENARIO_META[id]
            val monsters = buildList {
                val mArr = sc.optJSONArray("monsters") ?: JSONArray()
                for (i in 0 until mArr.length()) {
                    val m = mArr.optJSONObject(i) ?: continue
                    add(
                        UlarMonsterTemplateItem(
                            id = m.optString("id"),
                            name = m.optString("name"),
                            power = m.optInt("power", 4),
                            damage = m.optInt("damage", 3),
                            rewardGold = m.optInt("rewardGold", 20),
                            flavor = m.optString("flavor", ""),
                        )
                    )
                }
            }
            map[id] = UlarScenarioMetaItem(
                id = sc.optString("id", id),
                name = sc.optString("name", id),
                genre = sc.optString("genre", fallback?.first.orEmpty()),
                artStyle = sc.optString("artStyle", fallback?.second ?: "nusantara"),
                prologue = sc.optString("prologue", fallback?.third.orEmpty()),
                ladderLabel = sc.optString("ladderLabel", "Tangga"),
                snakeLabel = sc.optString("snakeLabel", "Ular"),
                merchantLabel = sc.optString("merchantLabel", "Kedai"),
                ladders = parseTileLinks(sc.optJSONArray("ladders")),
                snakesStandard = parseTileLinks(sc.optJSONArray("snakesStandard")),
                snakesBrutalExtra = parseTileLinks(sc.optJSONArray("snakesBrutalExtra")),
                chestTiles = jsonArrayToInts(sc.optJSONArray("chestTiles")),
                monsterTiles = jsonArrayToInts(sc.optJSONArray("monsterTiles")),
                shopTiles = jsonArrayToInts(sc.optJSONArray("shopTiles")),
                monsters = monsters,
            )
        }
        return map
    }

    fun parseBosTiles(root: JSONObject): List<BosTileDefItem> = buildList {
        val arr = root.optJSONObject("bos_kaki_lima")?.optJSONArray("tiles") ?: return@buildList
        for (i in 0 until arr.length()) {
            val t = arr.optJSONObject(i) ?: continue
            add(
                BosTileDefItem(
                    index = t.optInt("index", i),
                    number = t.optInt("number", i + 1),
                    name = t.optString("name"),
                    city = t.optString("city"),
                    kind = t.optString("kind", "stall"),
                    district = t.optStringOrNull("district"),
                    districtLabel = t.optStringOrNull("districtLabel"),
                    price = if (t.has("price") && !t.isNull("price")) t.optInt("price") else null,
                    baseRent = if (t.has("baseRent") && !t.isNull("baseRent")) t.optInt("baseRent") else null,
                    upgradeCost = if (t.has("upgradeCost") && !t.isNull("upgradeCost")) t.optInt("upgradeCost") else null,
                    rentsByLevel = jsonArrayToInts(t.optJSONArray("rentsByLevel")),
                    taxAmount = if (t.has("taxAmount") && !t.isNull("taxAmount")) t.optInt("taxAmount") else null,
                )
            )
        }
    }

    fun parseBosSceneCard(c: JSONObject?): BosSceneCardMetaItem? {
        if (c == null) return null
        return BosSceneCardMetaItem(
            id = c.optString("id"),
            deck = c.optString("deck", "nasib"),
            title = c.optString("title"),
            description = c.optString("description"),
            effect = c.optString("effect"),
            amount = if (c.has("amount") && !c.isNull("amount")) c.optInt("amount") else null,
            steps = if (c.has("steps") && !c.isNull("steps")) c.optInt("steps") else null,
        )
    }

    fun parseBosSceneDeck(root: JSONObject, deckKey: String): List<BosSceneCardMetaItem> = buildList {
        val arr = root.optJSONObject("bos_kaki_lima")?.optJSONArray(deckKey) ?: return@buildList
        for (i in 0 until arr.length()) {
            parseBosSceneCard(arr.optJSONObject(i))?.let { add(it) }
        }
    }

    fun parseUlarTanggaSettings(obj: JSONObject?): UlarTanggaSettingsItem? {
        if (obj == null) return null
        return UlarTanggaSettingsItem(
            scenarioId = obj.optString("scenarioId", "menara_nusantara"),
            boardMode = obj.optString("boardMode", "standar"),
            exactFinishBounce = obj.optBoolean("exactFinishBounce", true),
            classSelectionByUid = jsonObjectToStringMap(obj.optJSONObject("classSelectionByUid")),
        )
    }

    fun parseUlarBag(arr: JSONArray?): List<String> = jsonArrayToStrings(arr)

    fun parseUlarTanggaState(obj: JSONObject?): UlarTanggaStateItem? {
        if (obj == null) return null
        val rollObj = obj.optJSONObject("lastRoll")
        val lastRoll = if (rollObj != null) {
            UlarTanggaRollInfoItem(
                rollSeq = rollObj.optInt("rollSeq", 0),
                uid = rollObj.optString("uid"),
                displayName = rollObj.optString("displayName"),
                dice = rollObj.optInt("dice", 1),
                bonus = rollObj.optInt("bonus", 0),
                fromTile = rollObj.optInt("fromTile", 1),
                toTile = rollObj.optInt("toTile", 1),
                summary = rollObj.optString("summary", ""),
            )
        } else null

        val encObj = obj.optJSONObject("activeEncounter")
        val activeEncounter = if (encObj != null) {
            UlarEncounterStateItem(
                type = encObj.optString("type", "monster"),
                tile = encObj.optInt("tile", 1),
                monsterId = encObj.optStringOrNull("monsterId"),
                monsterName = encObj.optStringOrNull("monsterName"),
                monsterPower = if (encObj.has("monsterPower") && !encObj.isNull("monsterPower")) encObj.optInt("monsterPower") else null,
                monsterDamage = if (encObj.has("monsterDamage") && !encObj.isNull("monsterDamage")) encObj.optInt("monsterDamage") else null,
                monsterRewardGold = if (encObj.has("monsterRewardGold") && !encObj.isNull("monsterRewardGold")) encObj.optInt("monsterRewardGold") else null,
                monsterFlavor = encObj.optStringOrNull("monsterFlavor"),
            )
        } else null

        val heroesMap = LinkedHashMap<String, UlarHeroStateItem>()
        val heroesObj = obj.optJSONObject("heroesByUid")
        if (heroesObj != null) {
            val keys = heroesObj.keys()
            while (keys.hasNext()) {
                val u = keys.next()
                val h = heroesObj.optJSONObject(u) ?: continue
                heroesMap[u] = UlarHeroStateItem(
                    uid = h.optString("uid", u),
                    displayName = h.optString("displayName", "Hero"),
                    avatarColor = h.optString("avatarColor", "#F59E0B"),
                    heroClass = h.optString("heroClass", "ksatria"),
                    tile = h.optInt("tile", 1),
                    hp = h.optInt("hp", 12),
                    maxHp = h.optInt("maxHp", 12),
                    gold = h.optInt("gold", 0),
                    shielded = h.optBoolean("shielded", false),
                    bonusSteps = h.optInt("bonusSteps", 0),
                    skillCooldown = h.optInt("skillCooldown", 0),
                    bagCount = h.optInt("bagCount", 0),
                    koCount = h.optInt("koCount", 0),
                    monstersDefeated = h.optInt("monstersDefeated", 0),
                )
            }
        }

        return UlarTanggaStateItem(
            scenarioId = obj.optString("scenarioId", "menara_nusantara"),
            boardMode = obj.optString("boardMode", "standar"),
            exactFinishBounce = obj.optBoolean("exactFinishBounce", true),
            phase = obj.optString("phase", "turn_action"),
            turnOrder = jsonArrayToStrings(obj.optJSONArray("turnOrder")),
            currentTurnIndex = obj.optInt("currentTurnIndex", 0),
            currentTurnUid = obj.optString("currentTurnUid"),
            currentTurnName = obj.optString("currentTurnName"),
            turnNumber = obj.optInt("turnNumber", 1),
            usedSkillThisTurn = obj.optBoolean("usedSkillThisTurn", false),
            usedItemThisTurn = obj.optBoolean("usedItemThisTurn", false),
            lastRoll = lastRoll,
            activeEncounter = activeEncounter,
            heroesByUid = heroesMap,
            eventLog = jsonArrayToStrings(obj.optJSONArray("eventLog")),
            winnerUid = obj.optStringOrNull("winnerUid"),
            winnerName = obj.optStringOrNull("winnerName"),
        )
    }

    fun parseBosKakiLimaSettings(obj: JSONObject?): BosKakiLimaSettingsItem? {
        if (obj == null) return null
        return BosKakiLimaSettingsItem(
            diceVariant = obj.optString("diceVariant", "pasa_1346"),
            diceCount = obj.optInt("diceCount", 2),
            enableSpecialDice = obj.optBoolean("enableSpecialDice", false),
            saktiTaxMode = obj.optString("saktiTaxMode", "progressive"),
            saktiBaseTaxPercent = obj.optInt("saktiBaseTaxPercent", 10),
            winCondition = obj.optString("winCondition", "last_standing"),
            yearCapLimit = obj.optInt("yearCapLimit", 15),
            targetWealthAmount = obj.optInt("targetWealthAmount", 30_000_000),
            pawnSelectionByUid = jsonObjectToStringMap(obj.optJSONObject("pawnSelectionByUid")),
        )
    }

    private fun parseBosSaktiCard(obj: JSONObject?): BosSaktiCardItem? {
        if (obj == null) return null
        return BosSaktiCardItem(
            id = obj.optString("id"),
            type = obj.optString("type", "cucu_presiden"),
            sourceDeck = obj.optString("sourceDeck", "rejeki"),
            title = obj.optString("title"),
        )
    }

    fun parseBosKakiLimaState(obj: JSONObject?): BosKakiLimaStateItem? {
        if (obj == null) return null
        val settings = parseBosKakiLimaSettings(obj.optJSONObject("settings")) ?: BosKakiLimaSettingsItem()

        val playersMap = LinkedHashMap<String, BosPlayerStateItem>()
        val playersObj = obj.optJSONObject("playersByUid")
        if (playersObj != null) {
            val keys = playersObj.keys()
            while (keys.hasNext()) {
                val u = keys.next()
                val p = playersObj.optJSONObject(u) ?: continue
                val detObj = p.optJSONObject("detention")
                val detention = if (detObj != null) {
                    BosDetentionStateItem(
                        type = detObj.optString("type", "satpol"),
                        tileIndex = detObj.optInt("tileIndex", 30),
                        yearsRemaining = detObj.optInt("yearsRemaining", 1),
                        enteredThisYear = detObj.optBoolean("enteredThisYear", false),
                    )
                } else null

                playersMap[u] = BosPlayerStateItem(
                    uid = p.optString("uid", u),
                    displayName = p.optString("displayName", "Bos"),
                    avatarColor = p.optString("avatarColor", "#F59E0B"),
                    pawnId = p.optStringOrNull("pawnId"),
                    cash = p.optInt("cash", 0),
                    position = p.optInt("position", 0),
                    yearlyEarnings = p.optInt("yearlyEarnings", 0),
                    satpolCount = p.optInt("satpolCount", 0),
                    doubleStreak = p.optInt("doubleStreak", 0),
                    detention = detention,
                    tahananRumahYears = p.optInt("tahananRumahYears", 0),
                    kartuSakti = parseBosSaktiCard(p.optJSONObject("kartuSakti")),
                    isBankrupt = p.optBoolean("isBankrupt", false),
                    yearsTaken = p.optInt("yearsTaken", 0),
                )
            }
        }

        val ownersMap = LinkedHashMap<String, BosPropertyOwnershipItem>()
        val ownersObj = obj.optJSONObject("ownersByTile")
        if (ownersObj != null) {
            val keys = ownersObj.keys()
            while (keys.hasNext()) {
                val tileKey = keys.next()
                val o = ownersObj.optJSONObject(tileKey) ?: continue
                ownersMap[tileKey] = BosPropertyOwnershipItem(
                    ownerUid = o.optString("ownerUid"),
                    level = o.optInt("level", 0),
                    mortgaged = o.optBoolean("mortgaged", false),
                )
            }
        }

        val rollObj = obj.optJSONObject("lastRoll")
        val lastRoll = if (rollObj != null) {
            BosRollSnapshotItem(
                rollId = rollObj.optString("rollId"),
                actorUid = rollObj.optString("actorUid"),
                actorName = rollObj.optString("actorName"),
                diceVariant = rollObj.optString("diceVariant", "pasa_1346"),
                diceCount = rollObj.optInt("diceCount", 2),
                d1 = rollObj.optInt("d1", 1),
                d2 = if (rollObj.has("d2") && !rollObj.isNull("d2")) rollObj.optInt("d2") else null,
                specialFace = rollObj.optStringOrNull("specialFace"),
                tahananRumahPenalty = rollObj.optInt("tahananRumahPenalty", 0),
                netSteps = rollObj.optInt("netSteps", 0),
                fromPos = rollObj.optInt("fromPos", 0),
                toPos = rollObj.optInt("toPos", 0),
                pathTiles = jsonArrayToInts(rollObj.optJSONArray("pathTiles")),
                crossedCfd = rollObj.optBoolean("crossedCfd", false),
                cfdPaid = rollObj.optInt("cfdPaid", 0),
                isTwinRaw = rollObj.optBoolean("isTwinRaw", false),
                twinValid = rollObj.optBoolean("twinValid", false),
                grantsRethrow = rollObj.optBoolean("grantsRethrow", false),
                triggersNextPlot = rollObj.optBoolean("triggersNextPlot", false),
                summary = rollObj.optString("summary", ""),
            )
        } else null

        val promptObj = obj.optJSONObject("pendingTilePrompt")
        val pendingTilePrompt = if (promptObj != null) {
            BosPendingTilePromptItem(
                tileIndex = promptObj.optInt("tileIndex", 0),
                kind = promptObj.optString("kind", "buy_or_auction"),
                price = promptObj.optInt("price", 0),
            )
        } else null

        val auctObj = obj.optJSONObject("activeAuction")
        val activeAuction = if (auctObj != null) {
            BosActiveAuctionItem(
                tileIndex = auctObj.optInt("tileIndex", 0),
                tileName = auctObj.optString("tileName"),
                minNextBid = auctObj.optInt("minNextBid", 100_000),
                highestBid = auctObj.optInt("highestBid", 0),
                highestBidderUid = auctObj.optStringOrNull("highestBidderUid"),
                highestBidderName = auctObj.optStringOrNull("highestBidderName"),
                passedUids = jsonArrayToStrings(auctObj.optJSONArray("passedUids")),
                eligibleUids = jsonArrayToStrings(auctObj.optJSONArray("eligibleUids")),
            )
        } else null

        val scObj = obj.optJSONObject("pendingSaktiChoice")
        val pendingSaktiChoice = if (scObj != null) {
            val ex = parseBosSaktiCard(scObj.optJSONObject("existingCard"))
            val dr = parseBosSaktiCard(scObj.optJSONObject("drawnCard"))
            if (ex != null && dr != null) {
                BosSaktiChoiceItem(
                    actorUid = scObj.optString("actorUid"),
                    existingCard = ex,
                    drawnCard = dr,
                )
            } else null
        } else null

        val saObj = obj.optJSONObject("activeSaktiAuction")
        val activeSaktiAuction = if (saObj != null) {
            val card = parseBosSaktiCard(saObj.optJSONObject("card"))
            if (card != null) {
                BosSaktiAuctionItem(
                    sellerUid = saObj.optString("sellerUid"),
                    sellerName = saObj.optString("sellerName"),
                    card = card,
                    taxRatePercent = saObj.optInt("taxRatePercent", 10),
                    highestBid = saObj.optInt("highestBid", 0),
                    highestBidderUid = saObj.optStringOrNull("highestBidderUid"),
                    highestBidderName = saObj.optStringOrNull("highestBidderName"),
                    passedUids = jsonArrayToStrings(saObj.optJSONArray("passedUids")),
                    eligibleBuyerUids = jsonArrayToStrings(saObj.optJSONArray("eligibleBuyerUids")),
                )
            } else null
        } else null

        val debtObj = obj.optJSONObject("pendingDebt")
        val pendingDebt = if (debtObj != null) {
            BosPendingDebtItem(
                debtorUid = debtObj.optString("debtorUid"),
                amount = debtObj.optInt("amount", 0),
                reason = debtObj.optString("reason"),
                creditorUid = debtObj.optStringOrNull("creditorUid"),
                goesToPatungan = debtObj.optBoolean("goesToPatungan", false),
                postAction = debtObj.optString("postAction", "end_turn"),
            )
        } else null

        val tradeObj = obj.optJSONObject("pendingTrade")
        val pendingTrade = if (tradeObj != null) {
            BosPendingTradeItem(
                tradeId = tradeObj.optString("tradeId"),
                proposerUid = tradeObj.optString("proposerUid"),
                proposerName = tradeObj.optString("proposerName"),
                targetUid = tradeObj.optString("targetUid"),
                targetName = tradeObj.optString("targetName"),
                offeredCash = tradeObj.optInt("offeredCash", 0),
                offeredTileIndices = jsonArrayToInts(tradeObj.optJSONArray("offeredTileIndices")),
                requestedCash = tradeObj.optInt("requestedCash", 0),
                requestedTileIndices = jsonArrayToInts(tradeObj.optJSONArray("requestedTileIndices")),
                createdAtMs = tradeObj.optLong("createdAtMs", 0L),
            )
        } else null

        return BosKakiLimaStateItem(
            phase = obj.optString("phase", "ROLL"),
            settings = settings,
            currentYear = obj.optInt("currentYear", 1),
            turnOrder = jsonArrayToStrings(obj.optJSONArray("turnOrder")),
            currentTurnIndex = obj.optInt("currentTurnIndex", 0),
            currentTurnUid = obj.optString("currentTurnUid"),
            currentTurnName = obj.optString("currentTurnName"),
            potDanaPatungan = obj.optInt("potDanaPatungan", 0),
            saktiAuctionCount = obj.optInt("saktiAuctionCount", 0),
            pendingRethrow = obj.optBoolean("pendingRethrow", false),
            pendingNextPlotAfterResolve = obj.optBoolean("pendingNextPlotAfterResolve", false),
            canEndTurnAfterActions = obj.optBoolean("canEndTurnAfterActions", false),
            playersByUid = playersMap,
            ownersByTile = ownersMap,
            nasibDeckIds = jsonArrayToStrings(obj.optJSONArray("nasibDeckIds")),
            rejekiDeckIds = jsonArrayToStrings(obj.optJSONArray("rejekiDeckIds")),
            lastRoll = lastRoll,
            lastDrawnCard = parseBosSceneCard(obj.optJSONObject("lastDrawnCard")),
            pendingTilePrompt = pendingTilePrompt,
            activeAuction = activeAuction,
            pendingSaktiChoice = pendingSaktiChoice,
            activeSaktiAuction = activeSaktiAuction,
            pendingDebt = pendingDebt,
            pendingTrade = pendingTrade,
            winnerUids = jsonArrayToStrings(obj.optJSONArray("winnerUids")),
            winnerNames = jsonArrayToStrings(obj.optJSONArray("winnerNames")),
            winReason = obj.optStringOrNull("winReason"),
            eventLog = jsonArrayToStrings(obj.optJSONArray("eventLog")),
        )
    }

    fun parseSerikatDagangSettings(obj: JSONObject?): SerikatDagangSettingsItem? {
        if (obj == null) return null
        return SerikatDagangSettingsItem(
            boardSize = obj.optString("boardSize", "auto"),
            targetVp = obj.optInt("targetVp", 10),
            setupMode = obj.optString("setupMode", "draft"),
            friendlyPirate = obj.optBoolean("friendlyPirate", false),
        )
    }

    private fun parseSerikatBundle(obj: JSONObject?): SerikatResourceBundleItem {
        if (obj == null) return SerikatResourceBundleItem()
        return SerikatResourceBundleItem(
            kayu = obj.optInt("kayu", 0),
            batu = obj.optInt("batu", 0),
            rempah = obj.optInt("rempah", 0),
            padi = obj.optInt("padi", 0),
            emas = obj.optInt("emas", 0),
        )
    }

    fun parseSerikatHand(arr: JSONArray?): List<SerikatDevCardItem> = buildList {
        if (arr == null) return@buildList
        for (i in 0 until arr.length()) {
            val c = arr.optJSONObject(i) ?: continue
            add(
                SerikatDevCardItem(
                    id = c.optString("id"),
                    type = c.optString("type", "kawal_armada"),
                    boughtTurn = c.optInt("boughtTurn", 1),
                )
            )
        }
    }

    fun parseSerikatDagangState(obj: JSONObject?): SerikatDagangStateItem? {
        if (obj == null) return null
        val settings = parseSerikatDagangSettings(obj.optJSONObject("settings")) ?: SerikatDagangSettingsItem()

        val hexes = buildList {
            val arr = obj.optJSONArray("hexes") ?: JSONArray()
            for (i in 0 until arr.length()) {
                val h = arr.optJSONObject(i) ?: continue
                add(
                    SerikatHexTileItem(
                        index = h.optInt("index", i),
                        q = h.optInt("q", 0),
                        r = h.optInt("r", 0),
                        terrain = h.optString("terrain", "kayu"),
                        token = if (h.has("token") && !h.isNull("token")) h.optInt("token") else null,
                        name = h.optString("name", "Pulau"),
                        vertexIds = jsonArrayToInts(h.optJSONArray("vertexIds")),
                    )
                )
            }
        }

        val ownersByVertex = LinkedHashMap<String, SerikatBuildingSlotItem>()
        obj.optJSONObject("ownersByVertex")?.let { ov ->
            val keys = ov.keys()
            while (keys.hasNext()) {
                val k = keys.next()
                val slot = ov.optJSONObject(k) ?: continue
                ownersByVertex[k] = SerikatBuildingSlotItem(
                    ownerUid = slot.optString("ownerUid"),
                    kind = slot.optString("kind", "kampung"),
                )
            }
        }

        val playersMap = LinkedHashMap<String, SerikatPlayerStateItem>()
        obj.optJSONObject("playersByUid")?.let { po ->
            val keys = po.keys()
            while (keys.hasNext()) {
                val u = keys.next()
                val p = po.optJSONObject(u) ?: continue
                playersMap[u] = SerikatPlayerStateItem(
                    uid = p.optString("uid", u),
                    displayName = p.optString("displayName", "Nakhoda"),
                    avatarColor = p.optString("avatarColor", "#F59E0B"),
                    resources = parseSerikatBundle(p.optJSONObject("resources")),
                    kampungCount = p.optInt("kampungCount", 0),
                    bentengCount = p.optInt("bentengCount", 0),
                    jalurCount = p.optInt("jalurCount", 0),
                    knightsPlayed = p.optInt("knightsPlayed", 0),
                    devCardCount = p.optInt("devCardCount", 0),
                    secretVpCount = p.optInt("secretVpCount", 0),
                    visibleVp = p.optInt("visibleVp", 0),
                    longestRouteLength = p.optInt("longestRouteLength", 0),
                    hasLongestRoute = p.optBoolean("hasLongestRoute", false),
                    hasLargestFleet = p.optBoolean("hasLargestFleet", false),
                )
            }
        }

        val rollObj = obj.optJSONObject("lastRoll")
        val lastRoll = if (rollObj != null) {
            SerikatRollInfoItem(
                rollSeq = rollObj.optInt("rollSeq", 0),
                actorUid = rollObj.optString("actorUid"),
                actorName = rollObj.optString("actorName"),
                d1 = rollObj.optInt("d1", 1),
                d2 = rollObj.optInt("d2", 1),
                sum = rollObj.optInt("sum", 2),
                summary = rollObj.optString("summary", ""),
            )
        } else null

        val tradeObj = obj.optJSONObject("pendingTrade")
        val pendingTrade = if (tradeObj != null) {
            SerikatPendingTradeItem(
                tradeId = tradeObj.optString("tradeId"),
                proposerUid = tradeObj.optString("proposerUid"),
                proposerName = tradeObj.optString("proposerName"),
                targetUid = tradeObj.optStringOrNull("targetUid"),
                offer = parseSerikatBundle(tradeObj.optJSONObject("offer")),
                request = parseSerikatBundle(tradeObj.optJSONObject("request")),
                declinedByUids = jsonArrayToStrings(tradeObj.optJSONArray("declinedByUids")),
                createdAtMs = tradeObj.optLong("createdAtMs", 0L),
            )
        } else null

        return SerikatDagangStateItem(
            phase = obj.optString("phase", "ROLL"),
            activeBoardSize = obj.optString("activeBoardSize", "standar"),
            settings = settings,
            turnOrder = jsonArrayToStrings(obj.optJSONArray("turnOrder")),
            currentTurnIndex = obj.optInt("currentTurnIndex", 0),
            currentTurnUid = obj.optString("currentTurnUid"),
            currentTurnName = obj.optString("currentTurnName"),
            turnNumber = obj.optInt("turnNumber", 1),
            actionSeq = obj.optInt("actionSeq", 0),
            setupOrder = jsonArrayToStrings(obj.optJSONArray("setupOrder")),
            setupStepIndex = obj.optInt("setupStepIndex", 0),
            setupLastVertexByUid = jsonObjectToIntMap(obj.optJSONObject("setupLastVertexByUid")),
            setupSettlementRoundByUid = jsonObjectToIntMap(obj.optJSONObject("setupSettlementRoundByUid")),
            pirateHexIndex = obj.optInt("pirateHexIndex", 0),
            pirateReturnPhase = obj.optStringOrNull("pirateReturnPhase"),
            hexes = hexes,
            ownersByVertex = ownersByVertex,
            ownersByEdge = jsonObjectToStringMap(obj.optJSONObject("ownersByEdge")),
            playersByUid = playersMap,
            pendingDiscardUids = jsonArrayToStrings(obj.optJSONArray("pendingDiscardUids")),
            devDeckRemaining = obj.optInt("devDeckRemaining", 0),
            devCardPlayedThisTurn = obj.optBoolean("devCardPlayedThisTurn", false),
            freeRoadsRemaining = obj.optInt("freeRoadsRemaining", 0),
            longestRouteUid = obj.optStringOrNull("longestRouteUid"),
            largestFleetUid = obj.optStringOrNull("largestFleetUid"),
            pendingTrade = pendingTrade,
            lastRoll = lastRoll,
            winnerUids = jsonArrayToStrings(obj.optJSONArray("winnerUids")),
            winnerNames = jsonArrayToStrings(obj.optJSONArray("winnerNames")),
            revealedSecretVpByUid = jsonObjectToIntMap(obj.optJSONObject("revealedSecretVpByUid")),
            eventLog = jsonArrayToStrings(obj.optJSONArray("eventLog")),
        )
    }
}
