package id.yukmain.host.client

import android.content.res.AssetManager
import org.json.JSONArray
import org.json.JSONObject

data class GameCatalogItem(
    val id: String,
    val number: Int,
    val category: String,
    val categoryLabel: String,
    val title: String,
    val subtitle: String,
    val description: String,
    val minPlayers: Int,
    val maxPlayers: Int,
    val durationLabel: String,
    val isNativePlayable: Boolean,
    val rulesSummary: List<String>,
)

data class SpyfallLocationPackItem(
    val id: String,
    val name: String,
    val category: String,
    val packId: String,
    val packLabel: String,
    val roles: List<String>,
)

data class CustomLocationInput(
    val id: String,
    val name: String,
    val category: String,
    val roles: List<String>,
)

data class WordPairPackItem(
    val id: String,
    val packId: String,
    val packLabel: String,
    val category: String,
    val citizenWord: String,
    val spyWord: String,
)

data class CustomWordPairInput(
    val id: String,
    val citizenWord: String,
    val spyWord: String,
    val category: String,
)

data class SpectrumPackItem(
    val id: String,
    val packId: String,
    val packLabel: String,
    val category: String,
    val leftLabel: String,
    val rightLabel: String,
)

data class CustomSpectrumInput(
    val id: String,
    val leftLabel: String,
    val rightLabel: String,
    val category: String,
)

data class FactPackItem(
    val id: String,
    val packId: String,
    val packLabel: String,
    val category: String,
    val prefix: String,
    val twist: String,
    val suffix: String,
)

data class CustomFactInput(
    val id: String,
    val prefix: String,
    val twist: String,
    val suffix: String,
    val category: String,
)

data class GamePackCatalog(
    val spyfallLocations: List<SpyfallLocationPackItem> = emptyList(),
    val wordPairs: List<WordPairPackItem> = emptyList(),
    val spectrums: List<SpectrumPackItem> = emptyList(),
    val facts: List<FactPackItem> = emptyList(),
    val drawingPrompts: List<DrawingPromptPackItem> = emptyList(),
    val malamSilumanRoles: Map<String, MalamSilumanRoleMetaItem> = emptyMap(),
    val bercandaPrompts: List<BercandaPromptPackItem> = emptyList(),
    val bercandaWords: List<BercandaWordPackItem> = emptyList(),
    val mejaDecks: Map<String, MejaDeckMetaItem> = emptyMap(),
    val ularHeroClasses: Map<String, UlarHeroClassMetaItem> = emptyMap(),
    val ularItems: Map<String, UlarItemMetaItem> = emptyMap(),
    val ularScenarios: Map<String, UlarScenarioMetaItem> = emptyMap(),
    val bosTiles: List<BosTileDefItem> = emptyList(),
    val bosNasibDeck: List<BosSceneCardMetaItem> = emptyList(),
    val bosRejekiDeck: List<BosSceneCardMetaItem> = emptyList(),
)

object GameCatalog {
    val NATIVE_PLAYABLE_IDS = setOf(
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
    )

    val CATEGORY_TABS = listOf(
        "all" to "Semua",
        "deduksi_sosial" to "Deduksi Sosial",
        "permainan_papan" to "Permainan Papan",
        "kartu_santai" to "Kartu & Santai",
    )

    val ALL_GAMES: List<GameCatalogItem> = listOf(
        GameCatalogItem(
            id = "spyfall",
            number = 1,
            category = "deduksi_sosial",
            categoryLabel = "Deduksi Sosial",
            title = "Yang Bener Yang Mana",
            subtitle = "Deduksi Lokasi & Peran",
            description = "Semua pemain mendapat lokasi dan peran rahasia, kecuali sang Mata-Mata. Ajukan pertanyaan cerdas untuk membongkar penyamar sebelum waktu habis!",
            minPlayers = 3,
            maxPlayers = 12,
            durationLabel = "6-8 Menit",
            isNativePlayable = true,
            rulesSummary = listOf(
                "Minimal 3 pemain berkumpul di satu ruang menggunakan kode undangan 6 huruf.",
                "Setiap Warga menerima nama lokasi yang sama serta peran unik. Mata-Mata hanya tahu dirinya adalah Mata-Mata.",
                "Bergantian ajukan 1 pertanyaan singkat kepada pemain lain tentang lokasi tanpa membocorkan lokasi secara langsung.",
                "Kapan saja, pemain bisa menuduh tersangka. Jika mayoritas (50% + 1) pemilih aktif setuju, tersangka langsung diperiksa.",
                "Mata-Mata menang jika berhasil menebak lokasi dengan benar, waktu habis, atau Warga salah menuduh orang tidak bersalah.",
            ),
        ),
        GameCatalogItem(
            id = "kata_kata",
            number = 2,
            category = "deduksi_sosial",
            categoryLabel = "Deduksi Sosial",
            title = "Kata-Kata Hari Ini",
            subtitle = "Penyusup Kata Buta & Multi-Spy",
            description = "Semua pemain mendapat satu kata rahasia, tetapi kata milik Penyusup sedikit berbeda! Bahkan Penyusup sendiri tidak tahu bahwa dirinya adalah Penyusup.",
            minPlayers = 3,
            maxPlayers = 12,
            durationLabel = "5-8 Menit",
            isNativePlayable = true,
            rulesSummary = listOf(
                "Minimal 3 pemain berkumpul di satu ruang. Host dapat memilih mode 1 Penyusup, 2 Penyusup (>=5 pemain), atau Acak.",
                "Setiap pemain melihat 1 kata rahasia di kartunya tanpa label peran: Warga menerima Kata Warga, sedangkan Penyusup menerima kata lain yang mirip.",
                "Bergantian beri 1 petunjuk singkat yang menggambarkan katamu tanpa menyebut kata tersebut secara langsung.",
                "Pemain yang masih bertahan dapat menuduh tersangka melalui voting mayoritas (50% + 1 Setuju/Tolak). Pemain tereliminasi langsung terbuka statusnya.",
                "Jika Penyusup terakhir tertangkap, ia mendapat 1 Kesempatan Terakhir menebak Kata Warga untuk membalikkan kemenangan!",
            ),
        ),
        GameCatalogItem(
            id = "satu_frekuensi",
            number = 3,
            category = "kartu_santai",
            categoryLabel = "Kartu & Santai",
            title = "Satu Frekuensi",
            subtitle = "Telepati Spektrum & Santai Tanpa Timer",
            description = "Satu Penerawang memberi petunjuk untuk menuntun teman-teman memutar jarum ke titik rahasia di antara dua kutub ekstrem. Santai tanpa batas waktu!",
            minPlayers = 2,
            maxPlayers = 12,
            durationLabel = "Bebas | Kontrol Penerawang",
            isNativePlayable = true,
            rulesSummary = listOf(
                "Minimal 2 pemain berkumpul di satu ruang. Setiap ronde, peran Penerawang bergilir secara berurutan.",
                "Hanya Penerawang yang melihat posisi zona target rahasia (0-100) di spektrum antara dua konsep berlawanan.",
                "Penerawang memberi 1 petunjuk singkat tanpa menyebut kata kutub secara mentah.",
                "Semua Penebak bebas berdiskusi tanpa batas waktu sambil memutar dan mengunci jarum masing-masing di dial 180 derajat.",
                "Penerawang menekan tombol lanjut fase kapan pun selesai berdiskusi untuk membuka tabir dan menghitung skor.",
            ),
        ),
        GameCatalogItem(
            id = "fakta_hari_ini",
            number = 4,
            category = "deduksi_sosial",
            categoryLabel = "Deduksi Sosial",
            title = "Fakta Hari Ini",
            subtitle = "Adu Fakta Asli vs Tim Bluffer",
            description = "Satu Penebak bergilir menghadapi seluruh Tim Bluffer! Satu Bluffer terpilih acak membawakan fakta unik asli, sisanya bebas mengarang di dalam tanda kurung.",
            minPlayers = 3,
            maxPlayers = 12,
            durationLabel = "Bebas | Kontrol Fase",
            isNativePlayable = true,
            rulesSummary = listOf(
                "Minimal 3 pemain berkumpul di satu ruang. Setiap ronde, 1 pemain dipilih berurutan sebagai Penebak dan diumumkan ke semua pemain.",
                "Seluruh Tim Bluffer melihat fakta unik dengan bagian di dalam kurung (...) serta mengetahui siapa 1 rekan yang ditunjuk sebagai Pembawa Fakta Asli.",
                "Pembawa Fakta wajib menyampaikan fakta asli di dalam kurung, sementara Bluffer lainnya mengarang versi palsu yang meyakinkan.",
                "Tidak ada batas waktu! Pengendali Fase menekan tombol lanjut fase saat siap menebak.",
                "Jika Penebak berhasil menunjuk Pembawa Fakta, Penebak meraih +(N-1) poin. Jika salah pilih, seluruh Tim Bluffer mendapat +1 poin!",
            ),
        ),
        GameCatalogItem(
            id = "pelukis_gadungan",
            number = 5,
            category = "deduksi_sosial",
            categoryLabel = "Deduksi Sosial",
            title = "Pelukis Gadungan",
            subtitle = "Gambar 1 Garis & Tebak Peniru",
            description = "Semua pemain tahu kata rahasia yang sama kecuali sang Pelukis Gadungan yang hanya melihat Tema umum! Bergiliran menggambar 1 garis lalu bongkar peniru.",
            minPlayers = 3,
            maxPlayers = 12,
            durationLabel = "4-6 Menit | Tanpa Timer",
            isNativePlayable = true,
            rulesSummary = listOf(
                "Minimal 3 pemain berkumpul di satu ruang. Host menentukan 1 atau 2 putaran garis per pemain serta mode 1 atau 2 Pelukis Gadungan.",
                "Pelukis Asli melihat Tema umum beserta Kata Rahasia. Pelukis Gadungan hanya melihat Tema umum tanpa tahu Kata Rahasia.",
                "Sesuai urutan giliran, tiap pemain menggambar tepat 1 garis kontinu dengan warna masing-masing di kanvas bersama.",
                "Setelah semua garis selesai, semua pemain berdiskusi lalu memilih 1 tersangka Pelukis Gadungan secara serentak.",
                "Jika Gadungan lolos dari suara terbanyak, Gadungan menang (+3 poin). Jika tertangkap, ia mendapat 1 Kesempatan Terakhir menebak Kata Rahasia.",
            ),
        ),
        GameCatalogItem(
            id = "malam_siluman",
            number = 6,
            category = "deduksi_sosial",
            categoryLabel = "Deduksi Sosial",
            title = "Malam Siluman",
            subtitle = "Werewolf Desa & Peran Rahasia",
            description = "Desa mendadak diteror Siluman di balik malam! Gunakan peran spesial seperti Penerawang, Tabib, Pemburu, hingga Siluman Bayangan & Tumbal.",
            minPlayers = 4,
            maxPlayers = 12,
            durationLabel = "8-15 Menit | Tanpa Moderator",
            isNativePlayable = true,
            rulesSummary = listOf(
                "Minimal 4 pemain berkumpul di satu ruang. Siluman & Warga selalu aktif, sementara 6 peran opsional bisa diatur Host.",
                "Setiap fase Malam, semua pemain hidup mengetuk aksi malam (Warga mengirim Ronda Malam) agar peran tetap rahasia.",
                "Siluman memangsa 1 warga, Penerawang meneropong aura 1 pemain, dan Tabib menjaga 1 pemain (tidak boleh sama 2 malam berturut-turut).",
                "Saat Fajar & Siang, desa berdiskusi lalu voting eksekusi rahasia. Suara Pak RT bernilai 2x dan Pemburu yang gugur melepaskan Tembakan Terakhir.",
                "Warga menang jika semua Siluman gugur; Siluman menang bila menyamai/melebihi non-Siluman; Tumbal menang solo jika dieksekusi di siang hari.",
            ),
        ),
        GameCatalogItem(
            id = "ular_tangga",
            number = 7,
            category = "permainan_papan",
            categoryLabel = "Permainan Papan",
            title = "Ular Tangga RP",
            subtitle = "Papan Petualangan RPG & Kelas Hero",
            description = "Ular Tangga klasik disulap jadi petualangan RPG meja dengan kelas Hero, koin, item rahasia, monster, dan paket skenario menuju Petak 100.",
            minPlayers = 2,
            maxPlayers = 12,
            durationLabel = "10-15 Menit",
            isNativePlayable = true,
            rulesSummary = listOf(
                "Minimal 2 pemain berkumpul di satu ruang. Host memilih 1 dari 3 skenario papan 100 petak serta mode Standar atau Brutal.",
                "Setiap pemain memilih Kelas Hero (Ksatria, Pencuri, Penyihir, Tabib, atau Acak) dengan HP, skill, dan bonus berbeda.",
                "Sebelum melempar dadu di giliranmu, kamu bisa mengaktifkan 1 Skill Kelas atau memakai Item Rahasia dari tas.",
                "Naik tangga akan menyembuhkan HP, sedangkan tergigit Sarang Ular akan mengurangi HP kecuali terlindung Perisai atau Jimat.",
                "Kalahkan monster untuk mengumpulkan koin, belanja di Kedai Keliling, dan jadilah Hero pertama yang mencapai Petak 100!",
            ),
        ),
        GameCatalogItem(
            id = "cuma_bercanda",
            number = 8,
            category = "kartu_santai",
            categoryLabel = "Kartu & Santai",
            title = "Cuma Bercanda",
            subtitle = "Kartu Kalimat Rumpang & Upvote Anonim",
            description = "Satu Kartu Soal rumpang muncul di semua layar. Lengkapi dengan kartu kata di tangan atau Kartu Kosong DIY, lalu upvote jawaban paling kocak!",
            minPlayers = 2,
            maxPlayers = 12,
            durationLabel = "5-8 Menit | Tanpa Timer",
            isNativePlayable = true,
            rulesSummary = listOf(
                "Minimal 2 pemain berkumpul di satu ruang. Setiap ronde membuka 1 Kartu Soal rumpang (_____) di semua layar.",
                "Host memilih 3 mode dek: Standar (5 Sistem + 3 DIY), Cepat (5 Sistem), atau Gila (8 DIY).",
                "Pemain berhak menukar kartu sistem (Mulligan) maksimal 1 kali per ronde sebelum mengirim jawaban.",
                "Semua kalimat tampil anonim di fase voting agar Kartu Sistem dan DIY tidak mudah dibedakan.",
                "Setiap pemain memilih Upvote Biasa (+1), Lewati, atau Golden Upvote (+3 sekali per sesi) dan dilarang vote diri sendiri.",
            ),
        ),
        GameCatalogItem(
            id = "meja_pembohong",
            number = 9,
            category = "kartu_santai",
            categoryLabel = "Kartu & Santai",
            title = "Meja Pembohong",
            subtitle = "Gertak Kartu & Silinder 1/6",
            description = "Taruh 1 sampai 3 kartu tertutup dengan muka datar sambil mengklaim cocok dengan Kartu Wajib meja. Siapa saja bebas teriak BOHONG kapan saja!",
            minPlayers = 2,
            maxPlayers = 12,
            durationLabel = "5-8 Menit | Tanpa Timer",
            isNativePlayable = true,
            rulesSummary = listOf(
                "Minimal 2 pemain berkumpul. Host memilih 1 dari 5 dek kartu berilustrasi (Kartu Remi hingga Jajanan SD).",
                "Setiap sub-ronde menentukan 1 Kartu Wajib meja dan membagikan 5 kartu rahasia (+ Wild) ke tiap pemain bertahan.",
                "Saat giliranmu, taruh 1-3 kartu tertutup dengan klaim semuanya cocok. Pemain lain bebas menekan TERIAK BOHONG kapan pun.",
                "Jika klaim terbukti bohong, penaruh kartu kalah tantangan; jika jujur, si penuduh yang kalah.",
                "Di mode Silinder 1/6, pihak kalah menarik pelatuk revolver rahasia hingga tersisa 1 juara. Di mode Cepat, main 5 tangan.",
            ),
        ),
        GameCatalogItem(
            id = "bos_kaki_lima",
            number = 10,
            category = "permainan_papan",
            categoryLabel = "Permainan Papan",
            title = "Bos Kaki Lima",
            subtitle = "Monopoli Kuliner Nusantara & Dadu Batang",
            description = "Kuasai 22 lapak kuliner Nusantara dari Pasar Baru hingga Senayan, hadapi Satpol-PP dan Lapas, kelola Dana Patungan, dan menangkan lelang Kartu Sakti!",
            minPlayers = 2,
            maxPlayers = 8,
            durationLabel = "20-40 Menit",
            isNativePlayable = true,
            rulesSummary = listOf(
                "Minimal 2 pemain berkumpul di satu ruang (maks 8 pemain). Setiap Bos memulai dari CFD Bundaran HI dengan modal Rp12 juta.",
                "Host mengatur varian dadu tradisional (Pasa 1-3-4-6, Batang 1-2-3-4, atau D6), Dadu Spesial, pajak Kartu Sakti, serta syarat menang.",
                "Beli lapak kuliner Nusantara atau lelang ke pemain lain, kumpulkan satu warna distrik untuk sewa 2x lipat, dan bangun hingga Pusat Kuliner!",
                "Hati-hati razia Satpol-PP (maks 3x sebelum masuk Lapas) dan gunakan Kartu Sakti (Cucu Presiden / Tahanan Rumah) atau ajukan Dagang P2P.",
                "Bos terakhir yang bertahan, pemilik kekayaan tertinggi saat batas tahun, atau pencapai Target Kekayaan menjadi juara!",
            ),
        ),
        GameCatalogItem(
            id = "serikat_dagang",
            number = 11,
            category = "permainan_papan",
            categoryLabel = "Permainan Papan",
            title = "Serikat Dagang",
            subtitle = "Eksplorasi Kepulauan & Barter Komoditas",
            description = "Kuasai kepulauan heksagonal Nusantara! Panen kayu, batu, rempah, padi, dan emas setiap lemparan dadu, buka jalur pelabuhan, dan raih 10 Poin Kejayaan!",
            minPlayers = 2,
            maxPlayers = 6,
            durationLabel = "25-45 Menit",
            isNativePlayable = true,
            rulesSummary = listOf(
                "2 sampai 6 nakhoda menaruh 2 Pos Kampung dan 2 Jalur Perahu awal pada titik sudut kepulauan heksagonal.",
                "Setiap giliran, 2 dadu dilempar dan seluruh bangunan di tepi heks dengan angka cocok memanen komoditas serentak (Benteng 2x).",
                "Jika dadu berjumlah 7, pemain ber-stok lebih dari 7 kartu membuang separuh, dan Bajak Laut dipindahkan untuk memblokir pulau serta menyita 1 kartu.",
                "Tukar komoditas lewat Pelabuhan 3:1 / 2:1 atau ajukan Barter langsung ke pemain lain, lalu beli Kartu Niaga rahasia.",
                "Capai Target Poin Kejayaan lewat Kampung, Benteng, Raja Jalur (+2 VP), Armada Terbesar (+2 VP), dan Piagam Kejayaan!",
            ),
        ),
    )

    fun getGame(gameType: String): GameCatalogItem =
        ALL_GAMES.firstOrNull { it.id == gameType } ?: ALL_GAMES.first()

    fun loadPackCatalog(assetManager: AssetManager): GamePackCatalog {
        val raw = runCatching {
            assetManager.open("game-packs.json").bufferedReader().use { it.readText() }
        }.getOrNull() ?: return GamePackCatalog()
        return parsePackCatalogJson(raw)
    }

    fun parsePackCatalogJson(rawJson: String): GamePackCatalog {
        val root = runCatching { JSONObject(rawJson) }.getOrNull() ?: return GamePackCatalog()

        val spyItems = buildList {
            val arr = root.optJSONObject("spyfall")?.optJSONArray("items") ?: JSONArray()
            for (i in 0 until arr.length()) {
                val obj = arr.optJSONObject(i) ?: continue
                add(
                    SpyfallLocationPackItem(
                        id = obj.optString("id"),
                        name = obj.optString("name"),
                        category = obj.optString("category"),
                        packId = obj.optString("packId"),
                        packLabel = obj.optString("packLabel"),
                        roles = jsonArrayToStrings(obj.optJSONArray("roles")),
                    )
                )
            }
        }

        val kataItems = buildList {
            val arr = root.optJSONObject("kata_kata")?.optJSONArray("items") ?: JSONArray()
            for (i in 0 until arr.length()) {
                val obj = arr.optJSONObject(i) ?: continue
                add(
                    WordPairPackItem(
                        id = obj.optString("id"),
                        packId = obj.optString("packId"),
                        packLabel = obj.optString("packLabel"),
                        category = obj.optString("category"),
                        citizenWord = obj.optString("citizenWord"),
                        spyWord = obj.optString("spyWord"),
                    )
                )
            }
        }

        val freqItems = buildList {
            val arr = root.optJSONObject("satu_frekuensi")?.optJSONArray("items") ?: JSONArray()
            for (i in 0 until arr.length()) {
                val obj = arr.optJSONObject(i) ?: continue
                add(
                    SpectrumPackItem(
                        id = obj.optString("id"),
                        packId = obj.optString("packId"),
                        packLabel = obj.optString("packLabel"),
                        category = obj.optString("category"),
                        leftLabel = obj.optString("leftLabel"),
                        rightLabel = obj.optString("rightLabel"),
                    )
                )
            }
        }

        val faktaItems = buildList {
            val arr = root.optJSONObject("fakta_hari_ini")?.optJSONArray("items") ?: JSONArray()
            for (i in 0 until arr.length()) {
                val obj = arr.optJSONObject(i) ?: continue
                add(
                    FactPackItem(
                        id = obj.optString("id"),
                        packId = obj.optString("packId"),
                        packLabel = obj.optString("packLabel"),
                        category = obj.optString("category"),
                        prefix = obj.optString("prefix"),
                        twist = obj.optString("twist"),
                        suffix = obj.optString("suffix"),
                    )
                )
            }
        }

        return GamePackCatalog(
            spyfallLocations = spyItems,
            wordPairs = kataItems,
            spectrums = freqItems,
            facts = faktaItems,
            drawingPrompts = YukMainPhase2JsonParser.parseDrawingPromptPack(root),
            malamSilumanRoles = YukMainPhase2JsonParser.parseMalamSilumanRoles(root),
            bercandaPrompts = YukMainPhase2JsonParser.parseBercandaPrompts(root),
            bercandaWords = YukMainPhase2JsonParser.parseBercandaWords(root),
            mejaDecks = YukMainPhase2JsonParser.parseMejaDecks(root),
            ularHeroClasses = YukMainPhase3JsonParser.parseUlarHeroClasses(root),
            ularItems = YukMainPhase3JsonParser.parseUlarItems(root),
            ularScenarios = YukMainPhase3JsonParser.parseUlarScenarios(root),
            bosTiles = YukMainPhase3JsonParser.parseBosTiles(root),
            bosNasibDeck = YukMainPhase3JsonParser.parseBosSceneDeck(root, "nasibDeck"),
            bosRejekiDeck = YukMainPhase3JsonParser.parseBosSceneDeck(root, "rejekiDeck"),
        )
    }
}

data class ClientAuthUser(
    val uid: String,
    val username: String?,
    val displayName: String,
    val avatarColor: String,
    val isAnonymous: Boolean,
    val gamesPlayed: Int,
    val wins: Int,
)

data class RoomPlayerItem(
    val uid: String,
    val roomId: String,
    val displayName: String,
    val avatarColor: String,
    val isHost: Boolean,
    val score: Int,
    val isReady: Boolean,
    val controllerUid: String,
    val isNumpang: Boolean,
    val isBrb: Boolean,
) {
    val isBot: Boolean
        get() = uid.startsWith("bot_")
}

data class VoteStateItem(
    val initiatorUid: String,
    val initiatorName: String,
    val targetUid: String,
    val targetName: String,
    val startedAtMs: Long,
    val votes: Map<String, String>,
)

data class PendingSpyGuessItem(
    val spyUid: String,
    val spyName: String,
    val guessedLocation: String,
    val submittedAtMs: Long,
)

data class EliminationEntryItem(
    val uid: String,
    val displayName: String,
    val wasSpy: Boolean,
    val eliminatedAtMs: Long,
)

data class RoundResultItem(
    val roundNumber: Int,
    val winnerTeam: String,
    val reason: String,
    val locationName: String,
    val guessedLocation: String?,
    val citizenWord: String?,
    val spyWord: String?,
    val guessedWord: String?,
    val drawingCategory: String? = null,
    val drawingWord: String? = null,
    val spyUids: List<String>,
    val spyNames: List<String>,
    val resolvedAtMs: Long,
)

data class FrequencyGuessRevealItem(
    val uid: String,
    val displayName: String,
    val avatarColor: String,
    val value: Int,
    val points: Int,
    val tier: String,
)

data class FrequencyStateItem(
    val phase: String,
    val psychicUid: String,
    val psychicName: String,
    val rotationIndex: Int,
    val leftLabel: String,
    val rightLabel: String,
    val category: String,
    val clueText: String,
    val lockedUids: List<String>,
    val revealedTarget: Int?,
    val revealedGuesses: List<FrequencyGuessRevealItem>,
    val psychicBonus: Int,
)

data class FaktaStateItem(
    val phase: String,
    val guesserUid: String,
    val guesserName: String,
    val rotationIndex: Int,
    val phaseControllerUid: String,
    val phaseControllerName: String,
    val pickedUid: String?,
    val pickedName: String?,
    val guesserWon: Boolean?,
    val revealedFactPrefix: String?,
    val revealedFactTwist: String?,
    val revealedFactSuffix: String?,
    val revealedCategory: String?,
    val revealedTruthTellerUid: String?,
    val revealedTruthTellerName: String?,
    val guesserPoints: Int?,
    val blufferPointsEach: Int?,
)

data class SuitClashRecordItem(
    val clashNumber: Int,
    val picksByUid: Map<String, String>,
    val winnerUids: List<String>,
    val isDraw: Boolean,
)

data class SuitDuelStateItem(
    val duelId: String,
    val status: String,
    val duelistUids: List<String>,
    val duelistNames: Map<String, String>,
    val clashNumber: Int,
    val targetWins: Int,
    val winsByUid: Map<String, Int>,
    val submittedUids: List<String>,
    val lastClash: SuitClashRecordItem?,
    val history: List<SuitClashRecordItem>,
    val championUids: List<String>,
)

data class CompletedGameRecordItem(
    val matchIndex: Int,
    val gameType: String,
    val roundsPlayed: Int,
    val scoresByUid: Map<String, Int>,
    val playerNamesByUid: Map<String, String>,
    val winnerUids: List<String>,
    val winnerNames: List<String>,
)

data class SessionStandingItem(
    val uid: String,
    val displayName: String,
    val avatarColor: String,
    val gamesWon: Int,
    val overallXp: Int,
    val wonGameTypes: List<String>,
)

data class SessionRecapItem(
    val recapId: String,
    val generatedAtMs: Long,
    val completedGames: List<CompletedGameRecordItem>,
    val standings: List<SessionStandingItem>,
    val mvpUids: List<String>,
    val mvpNames: List<String>,
    val resolvedBy: String,
    val tiebreakerDuel: SuitDuelStateItem?,
)

data class PlayerSecretItem(
    val uid: String,
    val roundId: String,
    val gameType: String,
    val isSpy: Boolean = false,
    val locationName: String? = null,
    val roleName: String? = null,
    val secretWord: String? = null,
    val isPsychic: Boolean = false,
    val targetValue: Int? = null,
    val isGuesser: Boolean = false,
    val isTruthTeller: Boolean = false,
    val truthTellerUid: String? = null,
    val truthTellerName: String? = null,
    val factPrefix: String? = null,
    val factTwist: String? = null,
    val factSuffix: String? = null,
    val factCategory: String? = null,
    val isGadungan: Boolean = false,
    val drawingCategory: String? = null,
    val drawingWord: String? = null,
    val playerInkColor: String? = null,
    val wolfRole: String? = null,
    val wolfTeam: String? = null,
    val fellowWolves: List<MalamSilumanFellowWolfItem> = emptyList(),
    val peekHistory: List<MalamSilumanPeekRecordItem> = emptyList(),
    val lastProtectedUid: String? = null,
    val bercandaHand: List<BercandaAnswerCardItem> = emptyList(),
    val bercandaOwnedEntryId: String? = null,
    val bercandaSubmittedCardId: String? = null,
    val mejaHand: List<MejaCardItem> = emptyList(),
    val ularHeroClass: String? = null,
    val ularBag: List<String> = emptyList(),
    val serikatHand: List<SerikatDevCardItem> = emptyList(),
)

data class ChatMessageItem(
    val id: String,
    val senderUid: String,
    val senderName: String,
    val text: String,
    val type: String,
    val createdAt: Long,
)

data class PresenceEntryItem(
    val uid: String,
    val online: Boolean,
    val displayName: String,
    val lastSeen: Long,
    val isStage: Boolean,
)

data class RoomStateDoc(
    val id: String,
    val code: String,
    val gameType: String,
    val hostUid: String,
    val status: String,
    val roundNumber: Int,
    val currentMatchRounds: Int,
    val currentRoundId: String,
    val roundDurationSec: Int,
    val roundEndsAtMs: Long,
    val firstSpeakerUid: String,
    val spyMode: String,
    val enabledPacks: List<String>,
    val selectedLocationNames: List<String>,
    val customLocations: List<CustomLocationInput>,
    val customWordPairs: List<CustomWordPairInput>,
    val customSpectrums: List<CustomSpectrumInput>,
    val customFacts: List<CustomFactInput>,
    val customDrawingPrompts: List<CustomDrawingPromptInput> = emptyList(),
    val customBercandaCards: List<CustomBercandaCardInput> = emptyList(),
    val customBercandaPrompts: List<CustomBercandaPromptInput> = emptyList(),
    val pelukisStrokeRounds: Int = 2,
    val malamSilumanSettings: MalamSilumanSettingsItem? = null,
    val cumaBercandaSettings: CumaBercandaSettingsItem? = null,
    val mejaPembohongSettings: MejaPembohongSettingsItem? = null,
    val ularTanggaSettings: UlarTanggaSettingsItem? = null,
    val bosKakiLimaSettings: BosKakiLimaSettingsItem? = null,
    val serikatDagangSettings: SerikatDagangSettingsItem? = null,
    val eliminatedUids: List<String>,
    val eliminationLog: List<EliminationEntryItem>,
    val frequencyState: FrequencyStateItem?,
    val faktaState: FaktaStateItem?,
    val lukisanState: LukisanStateItem? = null,
    val malamSilumanState: MalamSilumanStateItem? = null,
    val cumaBercandaState: CumaBercandaStateItem? = null,
    val mejaPembohongState: MejaPembohongStateItem? = null,
    val ularTanggaState: UlarTanggaStateItem? = null,
    val bosKakiLimaState: BosKakiLimaStateItem? = null,
    val serikatDagangState: SerikatDagangStateItem? = null,
    val activeVote: VoteStateItem?,
    val pendingSpyGuess: PendingSpyGuessItem?,
    val lastRoundResult: RoundResultItem?,
    val completedGames: List<CompletedGameRecordItem>,
    val activeRecap: SessionRecapItem?,
)

data class RoomSnapshot(
    val version: Long,
    val room: RoomStateDoc,
    val players: List<RoomPlayerItem>,
    val mySecretsBySeat: Map<String, PlayerSecretItem>,
    val revealedSecrets: Map<String, PlayerSecretItem>,
    val messages: List<ChatMessageItem>,
    val presence: Map<String, PresenceEntryItem>,
)

object YukMainJsonParser {
    fun parseUser(obj: JSONObject?): ClientAuthUser? {
        if (obj == null) return null
        val uid = obj.optString("uid", "").trim()
        if (uid.isEmpty()) return null
        return ClientAuthUser(
            uid = uid,
            username = obj.optStringOrNull("username"),
            displayName = obj.optString("displayName", "Pemain"),
            avatarColor = obj.optString("avatarColor", "#F59E0B"),
            isAnonymous = obj.optBoolean("isAnonymous", true),
            gamesPlayed = obj.optInt("gamesPlayed", 0),
            wins = obj.optInt("wins", 0),
        )
    }

    fun parseSnapshot(root: JSONObject): RoomSnapshot {
        val version = root.optLong("version", 0L)
        val room = parseRoom(root.getJSONObject("room"))

        val playersArr = root.optJSONArray("players") ?: JSONArray()
        val players = buildList {
            for (i in 0 until playersArr.length()) {
                val p = playersArr.optJSONObject(i) ?: continue
                add(
                    RoomPlayerItem(
                        uid = p.optString("uid"),
                        roomId = p.optString("roomId"),
                        displayName = p.optString("displayName"),
                        avatarColor = p.optString("avatarColor", "#F59E0B"),
                        isHost = p.optBoolean("isHost", false),
                        score = p.optInt("score", 0),
                        isReady = p.optBoolean("isReady", false),
                        controllerUid = p.optString("controllerUid", p.optString("uid")),
                        isNumpang = p.optBoolean("isNumpang", false),
                        isBrb = p.optBoolean("isBrb", false),
                    )
                )
            }
        }

        val mySecrets = parseSecretsMap(root.optJSONObject("mySecretsBySeat"))
        val revealed = parseSecretsMap(root.optJSONObject("revealedSecrets"))
        val messages = parseMessages(root.optJSONArray("messages"))
        val presence = parsePresenceMap(root.optJSONObject("presence"))

        return RoomSnapshot(
            version = version,
            room = room,
            players = players,
            mySecretsBySeat = mySecrets,
            revealedSecrets = revealed,
            messages = messages,
            presence = presence,
        )
    }

    fun parsePresenceMap(obj: JSONObject?): Map<String, PresenceEntryItem> {
        if (obj == null) return emptyMap()
        val map = LinkedHashMap<String, PresenceEntryItem>()
        val keys = obj.keys()
        while (keys.hasNext()) {
            val k = keys.next()
            val v = obj.optJSONObject(k) ?: continue
            map[k] = PresenceEntryItem(
                uid = v.optString("uid", k),
                online = v.optBoolean("online", false),
                displayName = v.optString("displayName", "Pemain"),
                lastSeen = v.optLong("lastSeen", 0L),
                isStage = v.optBoolean("isStage", false),
            )
        }
        return map
    }

    private fun parseRoom(obj: JSONObject): RoomStateDoc {
        val customLocs = buildList {
            val arr = obj.optJSONArray("customLocations") ?: JSONArray()
            for (i in 0 until arr.length()) {
                val item = arr.optJSONObject(i) ?: continue
                add(
                    CustomLocationInput(
                        id = item.optString("id"),
                        name = item.optString("name"),
                        category = item.optString("category", "Kustom"),
                        roles = jsonArrayToStrings(item.optJSONArray("roles")),
                    )
                )
            }
        }
        val customWords = buildList {
            val arr = obj.optJSONArray("customWordPairs") ?: JSONArray()
            for (i in 0 until arr.length()) {
                val item = arr.optJSONObject(i) ?: continue
                add(
                    CustomWordPairInput(
                        id = item.optString("id"),
                        citizenWord = item.optString("citizenWord"),
                        spyWord = item.optString("spyWord"),
                        category = item.optString("category", "Kustom"),
                    )
                )
            }
        }
        val customSpecs = buildList {
            val arr = obj.optJSONArray("customSpectrums") ?: JSONArray()
            for (i in 0 until arr.length()) {
                val item = arr.optJSONObject(i) ?: continue
                add(
                    CustomSpectrumInput(
                        id = item.optString("id"),
                        leftLabel = item.optString("leftLabel"),
                        rightLabel = item.optString("rightLabel"),
                        category = item.optString("category", "Kustom"),
                    )
                )
            }
        }
        val customFacts = buildList {
            val arr = obj.optJSONArray("customFacts") ?: JSONArray()
            for (i in 0 until arr.length()) {
                val item = arr.optJSONObject(i) ?: continue
                add(
                    CustomFactInput(
                        id = item.optString("id"),
                        prefix = item.optString("prefix"),
                        twist = item.optString("twist"),
                        suffix = item.optString("suffix"),
                        category = item.optString("category", "Kustom"),
                    )
                )
            }
        }
        val elimLog = buildList {
            val arr = obj.optJSONArray("eliminationLog") ?: JSONArray()
            for (i in 0 until arr.length()) {
                val item = arr.optJSONObject(i) ?: continue
                add(
                    EliminationEntryItem(
                        uid = item.optString("uid"),
                        displayName = item.optString("displayName"),
                        wasSpy = item.optBoolean("wasSpy", false),
                        eliminatedAtMs = item.optLong("eliminatedAtMs", 0L),
                    )
                )
            }
        }
        val completedGames = buildList {
            val arr = obj.optJSONArray("completedGames") ?: JSONArray()
            for (i in 0 until arr.length()) {
                val item = arr.optJSONObject(i) ?: continue
                add(parseCompletedGame(item))
            }
        }

        return RoomStateDoc(
            id = obj.optString("id"),
            code = obj.optString("code"),
            gameType = obj.optString("gameType", "spyfall"),
            hostUid = obj.optString("hostUid"),
            status = obj.optString("status", "lobby"),
            roundNumber = obj.optInt("roundNumber", 0),
            currentMatchRounds = obj.optInt("currentMatchRounds", 0),
            currentRoundId = obj.optString("currentRoundId", ""),
            roundDurationSec = obj.optInt("roundDurationSec", 360),
            roundEndsAtMs = obj.optLong("roundEndsAtMs", 0L),
            firstSpeakerUid = obj.optString("firstSpeakerUid", ""),
            spyMode = obj.optString("spyMode", "single"),
            enabledPacks = jsonArrayToStrings(obj.optJSONArray("enabledPacks")),
            selectedLocationNames = jsonArrayToStrings(obj.optJSONArray("selectedLocationNames")),
            customLocations = customLocs,
            customWordPairs = customWords,
            customSpectrums = customSpecs,
            customFacts = customFacts,
            customDrawingPrompts = YukMainPhase2JsonParser.parseCustomDrawingPrompts(obj.optJSONArray("customDrawingPrompts")),
            customBercandaCards = YukMainPhase2JsonParser.parseCustomBercandaCards(obj.optJSONArray("customBercandaCards")),
            customBercandaPrompts = YukMainPhase2JsonParser.parseCustomBercandaPrompts(obj.optJSONArray("customBercandaPrompts")),
            pelukisStrokeRounds = obj.optInt("pelukisStrokeRounds", 2),
            malamSilumanSettings = YukMainPhase2JsonParser.parseMalamSilumanSettings(obj.optJSONObject("malamSilumanSettings")),
            cumaBercandaSettings = YukMainPhase2JsonParser.parseCumaBercandaSettings(obj.optJSONObject("cumaBercandaSettings")),
            mejaPembohongSettings = YukMainPhase2JsonParser.parseMejaPembohongSettings(obj.optJSONObject("mejaPembohongSettings")),
            ularTanggaSettings = YukMainPhase3JsonParser.parseUlarTanggaSettings(obj.optJSONObject("ularTanggaSettings")),
            bosKakiLimaSettings = YukMainPhase3JsonParser.parseBosKakiLimaSettings(obj.optJSONObject("bosKakiLimaSettings")),
            serikatDagangSettings = YukMainPhase3JsonParser.parseSerikatDagangSettings(obj.optJSONObject("serikatDagangSettings")),
            eliminatedUids = jsonArrayToStrings(obj.optJSONArray("eliminatedUids")),
            eliminationLog = elimLog,
            frequencyState = parseFrequencyState(obj.optJSONObject("frequencyState")),
            faktaState = parseFaktaState(obj.optJSONObject("faktaState")),
            lukisanState = YukMainPhase2JsonParser.parseLukisanState(obj.optJSONObject("lukisanState")),
            malamSilumanState = YukMainPhase2JsonParser.parseMalamSilumanState(obj.optJSONObject("malamSilumanState")),
            cumaBercandaState = YukMainPhase2JsonParser.parseCumaBercandaState(obj.optJSONObject("cumaBercandaState")),
            mejaPembohongState = YukMainPhase2JsonParser.parseMejaPembohongState(obj.optJSONObject("mejaPembohongState")),
            ularTanggaState = YukMainPhase3JsonParser.parseUlarTanggaState(obj.optJSONObject("ularTanggaState")),
            bosKakiLimaState = YukMainPhase3JsonParser.parseBosKakiLimaState(obj.optJSONObject("bosKakiLimaState")),
            serikatDagangState = YukMainPhase3JsonParser.parseSerikatDagangState(obj.optJSONObject("serikatDagangState")),
            activeVote = parseVoteState(obj.optJSONObject("activeVote")),
            pendingSpyGuess = parsePendingSpyGuess(obj.optJSONObject("pendingSpyGuess")),
            lastRoundResult = parseRoundResult(obj.optJSONObject("lastRoundResult")),
            completedGames = completedGames,
            activeRecap = parseSessionRecap(obj.optJSONObject("activeRecap")),
        )
    }

    private fun parseFrequencyState(obj: JSONObject?): FrequencyStateItem? {
        if (obj == null) return null
        val guesses = buildList {
            val arr = obj.optJSONArray("revealedGuesses") ?: JSONArray()
            for (i in 0 until arr.length()) {
                val g = arr.optJSONObject(i) ?: continue
                add(
                    FrequencyGuessRevealItem(
                        uid = g.optString("uid"),
                        displayName = g.optString("displayName"),
                        avatarColor = g.optString("avatarColor", "#F59E0B"),
                        value = g.optInt("value", 50),
                        points = g.optInt("points", 0),
                        tier = g.optString("tier", "miss"),
                    )
                )
            }
        }
        return FrequencyStateItem(
            phase = obj.optString("phase", "clue"),
            psychicUid = obj.optString("psychicUid"),
            psychicName = obj.optString("psychicName"),
            rotationIndex = obj.optInt("rotationIndex", 0),
            leftLabel = obj.optString("leftLabel"),
            rightLabel = obj.optString("rightLabel"),
            category = obj.optString("category"),
            clueText = obj.optString("clueText"),
            lockedUids = jsonArrayToStrings(obj.optJSONArray("lockedUids")),
            revealedTarget = if (obj.isNull("revealedTarget")) null else obj.optInt("revealedTarget"),
            revealedGuesses = guesses,
            psychicBonus = obj.optInt("psychicBonus", 0),
        )
    }

    private fun parseFaktaState(obj: JSONObject?): FaktaStateItem? {
        if (obj == null) return null
        return FaktaStateItem(
            phase = obj.optString("phase", "discussion"),
            guesserUid = obj.optString("guesserUid"),
            guesserName = obj.optString("guesserName"),
            rotationIndex = obj.optInt("rotationIndex", 0),
            phaseControllerUid = obj.optString("phaseControllerUid"),
            phaseControllerName = obj.optString("phaseControllerName"),
            pickedUid = obj.optStringOrNull("pickedUid"),
            pickedName = obj.optStringOrNull("pickedName"),
            guesserWon = if (obj.has("guesserWon") && !obj.isNull("guesserWon")) obj.optBoolean("guesserWon") else null,
            revealedFactPrefix = obj.optStringOrNull("revealedFactPrefix"),
            revealedFactTwist = obj.optStringOrNull("revealedFactTwist"),
            revealedFactSuffix = obj.optStringOrNull("revealedFactSuffix"),
            revealedCategory = obj.optStringOrNull("revealedCategory"),
            revealedTruthTellerUid = obj.optStringOrNull("revealedTruthTellerUid"),
            revealedTruthTellerName = obj.optStringOrNull("revealedTruthTellerName"),
            guesserPoints = if (obj.has("guesserPoints") && !obj.isNull("guesserPoints")) obj.optInt("guesserPoints") else null,
            blufferPointsEach = if (obj.has("blufferPointsEach") && !obj.isNull("blufferPointsEach")) obj.optInt("blufferPointsEach") else null,
        )
    }

    private fun parseVoteState(obj: JSONObject?): VoteStateItem? {
        if (obj == null) return null
        val votesMap = LinkedHashMap<String, String>()
        val votesObj = obj.optJSONObject("votes")
        if (votesObj != null) {
            val keys = votesObj.keys()
            while (keys.hasNext()) {
                val k = keys.next()
                votesMap[k] = votesObj.optString(k)
            }
        }
        return VoteStateItem(
            initiatorUid = obj.optString("initiatorUid"),
            initiatorName = obj.optString("initiatorName"),
            targetUid = obj.optString("targetUid"),
            targetName = obj.optString("targetName"),
            startedAtMs = obj.optLong("startedAtMs", 0L),
            votes = votesMap,
        )
    }

    private fun parsePendingSpyGuess(obj: JSONObject?): PendingSpyGuessItem? {
        if (obj == null) return null
        return PendingSpyGuessItem(
            spyUid = obj.optString("spyUid"),
            spyName = obj.optString("spyName"),
            guessedLocation = obj.optString("guessedLocation"),
            submittedAtMs = obj.optLong("submittedAtMs", 0L),
        )
    }

    private fun parseRoundResult(obj: JSONObject?): RoundResultItem? {
        if (obj == null) return null
        return RoundResultItem(
            roundNumber = obj.optInt("roundNumber", 1),
            winnerTeam = obj.optString("winnerTeam"),
            reason = obj.optString("reason"),
            locationName = obj.optString("locationName"),
            guessedLocation = obj.optStringOrNull("guessedLocation"),
            citizenWord = obj.optStringOrNull("citizenWord"),
            spyWord = obj.optStringOrNull("spyWord"),
            guessedWord = obj.optStringOrNull("guessedWord"),
            drawingCategory = obj.optStringOrNull("drawingCategory"),
            drawingWord = obj.optStringOrNull("drawingWord"),
            spyUids = jsonArrayToStrings(obj.optJSONArray("spyUids")),
            spyNames = jsonArrayToStrings(obj.optJSONArray("spyNames")),
            resolvedAtMs = obj.optLong("resolvedAtMs", 0L),
        )
    }

    private fun parseCompletedGame(obj: JSONObject): CompletedGameRecordItem {
        return CompletedGameRecordItem(
            matchIndex = obj.optInt("matchIndex", 0),
            gameType = obj.optString("gameType", "spyfall"),
            roundsPlayed = obj.optInt("roundsPlayed", 0),
            scoresByUid = jsonObjectToIntMap(obj.optJSONObject("scoresByUid")),
            playerNamesByUid = jsonObjectToStringMap(obj.optJSONObject("playerNamesByUid")),
            winnerUids = jsonArrayToStrings(obj.optJSONArray("winnerUids")),
            winnerNames = jsonArrayToStrings(obj.optJSONArray("winnerNames")),
        )
    }

    private fun parseSessionRecap(obj: JSONObject?): SessionRecapItem? {
        if (obj == null) return null
        val completed = buildList {
            val arr = obj.optJSONArray("completedGames") ?: JSONArray()
            for (i in 0 until arr.length()) {
                val item = arr.optJSONObject(i) ?: continue
                add(parseCompletedGame(item))
            }
        }
        val standings = buildList {
            val arr = obj.optJSONArray("standings") ?: JSONArray()
            for (i in 0 until arr.length()) {
                val item = arr.optJSONObject(i) ?: continue
                add(
                    SessionStandingItem(
                        uid = item.optString("uid"),
                        displayName = item.optString("displayName"),
                        avatarColor = item.optString("avatarColor", "#F59E0B"),
                        gamesWon = item.optInt("gamesWon", 0),
                        overallXp = item.optInt("overallXp", 0),
                        wonGameTypes = jsonArrayToStrings(item.optJSONArray("wonGameTypes")),
                    )
                )
            }
        }
        return SessionRecapItem(
            recapId = obj.optString("recapId"),
            generatedAtMs = obj.optLong("generatedAtMs", 0L),
            completedGames = completed,
            standings = standings,
            mvpUids = jsonArrayToStrings(obj.optJSONArray("mvpUids")),
            mvpNames = jsonArrayToStrings(obj.optJSONArray("mvpNames")),
            resolvedBy = obj.optString("resolvedBy", "none"),
            tiebreakerDuel = parseSuitDuel(obj.optJSONObject("tiebreakerDuel")),
        )
    }

    private fun parseSuitDuel(obj: JSONObject?): SuitDuelStateItem? {
        if (obj == null) return null
        val history = buildList {
            val arr = obj.optJSONArray("history") ?: JSONArray()
            for (i in 0 until arr.length()) {
                val item = arr.optJSONObject(i) ?: continue
                add(parseSuitClash(item))
            }
        }
        return SuitDuelStateItem(
            duelId = obj.optString("duelId"),
            status = obj.optString("status", "picking"),
            duelistUids = jsonArrayToStrings(obj.optJSONArray("duelistUids")),
            duelistNames = jsonObjectToStringMap(obj.optJSONObject("duelistNames")),
            clashNumber = obj.optInt("clashNumber", 1),
            targetWins = obj.optInt("targetWins", 2),
            winsByUid = jsonObjectToIntMap(obj.optJSONObject("winsByUid")),
            submittedUids = jsonArrayToStrings(obj.optJSONArray("submittedUids")),
            lastClash = obj.optJSONObject("lastClash")?.let(::parseSuitClash),
            history = history,
            championUids = jsonArrayToStrings(obj.optJSONArray("championUids")),
        )
    }

    private fun parseSuitClash(obj: JSONObject): SuitClashRecordItem {
        return SuitClashRecordItem(
            clashNumber = obj.optInt("clashNumber", 1),
            picksByUid = jsonObjectToStringMap(obj.optJSONObject("picksByUid")),
            winnerUids = jsonArrayToStrings(obj.optJSONArray("winnerUids")),
            isDraw = obj.optBoolean("isDraw", false),
        )
    }

    private fun parseSecretsMap(obj: JSONObject?): Map<String, PlayerSecretItem> {
        if (obj == null) return emptyMap()
        val map = LinkedHashMap<String, PlayerSecretItem>()
        val keys = obj.keys()
        while (keys.hasNext()) {
            val seatUid = keys.next()
            val sec = obj.optJSONObject(seatUid) ?: continue
            map[seatUid] = PlayerSecretItem(
                uid = sec.optString("uid", seatUid),
                roundId = sec.optString("roundId"),
                gameType = sec.optString("gameType"),
                isSpy = sec.optBoolean("isSpy", false),
                locationName = sec.optStringOrNull("locationName"),
                roleName = sec.optStringOrNull("roleName"),
                secretWord = sec.optStringOrNull("secretWord"),
                isPsychic = sec.optBoolean("isPsychic", false),
                targetValue = if (sec.has("targetValue") && !sec.isNull("targetValue")) sec.optInt("targetValue") else null,
                isGuesser = sec.optBoolean("isGuesser", false),
                isTruthTeller = sec.optBoolean("isTruthTeller", false),
                truthTellerUid = sec.optStringOrNull("truthTellerUid"),
                truthTellerName = sec.optStringOrNull("truthTellerName"),
                factPrefix = sec.optStringOrNull("factPrefix"),
                factTwist = sec.optStringOrNull("factTwist"),
                factSuffix = sec.optStringOrNull("factSuffix"),
                factCategory = sec.optStringOrNull("factCategory"),
                isGadungan = sec.optBoolean("isGadungan", false),
                drawingCategory = sec.optStringOrNull("drawingCategory"),
                drawingWord = sec.optStringOrNull("drawingWord"),
                playerInkColor = sec.optStringOrNull("playerInkColor"),
                wolfRole = sec.optStringOrNull("wolfRole"),
                wolfTeam = sec.optStringOrNull("wolfTeam"),
                fellowWolves = YukMainPhase2JsonParser.parseFellowWolves(sec.optJSONArray("fellowWolves")),
                peekHistory = YukMainPhase2JsonParser.parsePeekHistory(sec.optJSONArray("peekHistory")),
                lastProtectedUid = sec.optStringOrNull("lastProtectedUid"),
                bercandaHand = YukMainPhase2JsonParser.parseBercandaAnswerCards(sec.optJSONArray("bercandaHand")),
                bercandaOwnedEntryId = sec.optStringOrNull("bercandaOwnedEntryId"),
                bercandaSubmittedCardId = sec.optStringOrNull("bercandaSubmittedCardId"),
                mejaHand = YukMainPhase2JsonParser.parseMejaCards(sec.optJSONArray("mejaHand")),
                ularHeroClass = sec.optStringOrNull("ularHeroClass"),
                ularBag = YukMainPhase3JsonParser.parseUlarBag(sec.optJSONArray("ularBag")),
                serikatHand = YukMainPhase3JsonParser.parseSerikatHand(sec.optJSONArray("serikatHand")),
            )
        }
        return map
    }

    private fun parseMessages(arr: JSONArray?): List<ChatMessageItem> {
        if (arr == null) return emptyList()
        return buildList {
            for (i in 0 until arr.length()) {
                val m = arr.optJSONObject(i) ?: continue
                add(
                    ChatMessageItem(
                        id = m.optString("id"),
                        senderUid = m.optString("senderUid"),
                        senderName = m.optString("senderName"),
                        text = m.optString("text"),
                        type = m.optString("type", "chat"),
                        createdAt = m.optLong("createdAt", 0L),
                    )
                )
            }
        }
    }
}

internal fun JSONObject.optStringOrNull(key: String): String? {
    if (!has(key) || isNull(key)) return null
    val raw = optString(key, "")
    return raw.ifEmpty { null }
}

internal fun jsonArrayToStrings(arr: JSONArray?): List<String> {
    if (arr == null) return emptyList()
    return buildList {
        for (i in 0 until arr.length()) {
            val s = arr.optString(i, "")
            if (s.isNotEmpty()) add(s)
        }
    }
}

internal fun jsonObjectToIntMap(obj: JSONObject?): Map<String, Int> {
    if (obj == null) return emptyMap()
    val map = LinkedHashMap<String, Int>()
    val keys = obj.keys()
    while (keys.hasNext()) {
        val k = keys.next()
        map[k] = obj.optInt(k, 0)
    }
    return map
}

internal fun jsonObjectToStringMap(obj: JSONObject?): Map<String, String> {
    if (obj == null) return emptyMap()
    val map = LinkedHashMap<String, String>()
    val keys = obj.keys()
    while (keys.hasNext()) {
        val k = keys.next()
        map[k] = obj.optString(k, "")
    }
    return map
}
