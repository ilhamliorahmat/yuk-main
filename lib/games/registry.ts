import type { GameCategoryId, GameCategoryMeta, GameType, PartyGameDefinition } from './types';

export const GAME_CATEGORIES: GameCategoryMeta[] = [
  {
    id: 'deduksi_sosial',
    label: 'Deduksi Sosial',
    shortLabel: 'Deduksi Sosial',
    description:
      'Bongkar penyamar, tebak pembual, dan uji ketajaman membaca gerak-gerik teman.',
  },
  {
    id: 'permainan_papan',
    label: 'Permainan Papan',
    shortLabel: 'Permainan Papan',
    description:
      'Lempar dadu, atur strategi petak, dan kuasai papan interaktif bersama di layar.',
  },
  {
    id: 'kartu_santai',
    label: 'Kartu & Pesta Santai',
    shortLabel: 'Kartu & Santai',
    description:
      'Obrolan santai tanpa timer, kartu kocak, hingga adu gertak meja di segala suasana.',
  },
];

export const PARTY_GAMES: PartyGameDefinition[] = [
  {
    id: 'spyfall',
    number: 1,
    category: 'deduksi_sosial',
    title: 'Yang Bener Yang Mana',
    subtitle: 'Deduksi Lokasi & Peran',
    description:
      'Semua pemain mendapat lokasi dan peran rahasia—kecuali sang Mata-Mata. Ajukan pertanyaan cerdas untuk membongkar penyamar sebelum waktu habis!',
    minPlayers: 3,
    maxPlayers: 12,
    durationLabel: '6–8 Menit',
    available: true,
    rulesSummary: [
      'Minimal 3 pemain berkumpul di satu ruang menggunakan kode undangan 6 huruf.',
      'Setiap Warga menerima nama lokasi yang sama serta peran unik. Mata-Mata hanya tahu dirinya adalah Mata-Mata.',
      'Bergantian ajukan 1 pertanyaan singkat kepada pemain lain tentang lokasi tanpa membocorkan lokasi secara langsung.',
      'Kapan saja, pemain bisa menuduh tersangka. Jika mayoritas (50% + 1) pemilih aktif setuju, tersangka langsung diperiksa.',
      'Mata-Mata menang jika berhasil menebak lokasi dengan benar, waktu habis, atau Warga salah menuduh orang tidak bersalah.',
    ],
  },
  {
    id: 'kata_kata',
    number: 2,
    category: 'deduksi_sosial',
    title: 'Kata-Kata Hari Ini',
    subtitle: 'Penyusup Kata Buta & Multi-Spy',
    description:
      'Semua pemain mendapat satu kata rahasia—tetapi kata milik Penyusup sedikit berbeda! Bahkan Penyusup sendiri tidak tahu bahwa dirinya adalah Penyusup.',
    minPlayers: 3,
    maxPlayers: 12,
    durationLabel: '5–8 Menit',
    available: true,
    rulesSummary: [
      'Minimal 3 pemain berkumpul di satu ruang. Host dapat memilih mode 1 Penyusup, 2 Penyusup (≥5 pemain), atau Acak.',
      'Setiap pemain melihat 1 kata rahasia di kartunya tanpa label peran—Warga menerima Kata Warga, sedangkan Penyusup menerima kata lain yang mirip.',
      'Bergantian beri 1 petunjuk singkat yang menggambarkan katamu tanpa menyebut kata tersebut secara langsung.',
      'Pemain yang masih bertahan dapat menuduh tersangka melalui voting mayoritas (50% + 1 Setuju/Tolak). Pemain tereliminasi statusnya langsung terbuka (Warga/Penyusup) dan menjadi penonton.',
      'Jika Penyusup terakhir tertangkap, ia mendapat 1 Kesempatan Terakhir menebak Kata Warga untuk membalikkan kemenangan! Penyusup juga menang jika jumlahnya menyamai Warga atau waktu habis.',
    ],
  },
  {
    id: 'satu_frekuensi',
    number: 3,
    category: 'kartu_santai',
    title: 'Satu Frekuensi',
    subtitle: 'Telepati Spektrum & Santai Tanpa Timer',
    description:
      'Satu Penerawang memberi petunjuk untuk menuntun teman-teman memutar jarum ke titik rahasia di antara dua kutub ekstrem. Santai tanpa batas waktu—cocok untuk ngobrol!',
    minPlayers: 2,
    maxPlayers: 12,
    durationLabel: 'Bebas · Kontrol Penerawang',
    available: true,
    rulesSummary: [
      'Minimal 2 pemain berkumpul di satu ruang. Setiap ronde, peran Penerawang bergilir secara berurutan.',
      'Hanya Penerawang yang melihat posisi zona target rahasia (0-100) di spektrum antara dua konsep berlawanan.',
      'Penerawang memberi 1 petunjuk singkat (via kolom petunjuk atau obrolan langsung) tanpa menyebut kata kutub secara mentah.',
      'Semua Penebak bebas berdiskusi tanpa batas waktu sambil memutar dan mengunci jarum masing-masing di dial 180°.',
      'Penerawang menekan tombol "Fase Selanjutnya" kapan pun selesai ngobrol untuk membuka tabir! Tepat Sasaran +4, Hampir Tepat +3, Cukup Dekat +2, plus bonus Penerawang (+1 per Penebak yang masuk zona, maks +4).',
    ],
  },
  {
    id: 'fakta_hari_ini',
    number: 4,
    category: 'deduksi_sosial',
    title: 'Fakta Hari Ini',
    subtitle: 'Adu Fakta Asli vs Tim Bluffer',
    description:
      'Satu Penebak bergilir menghadapi seluruh Tim Bluffer! Satu Bluffer terpilih acak membawakan fakta unik asli, sisanya bebas mengarang di dalam tanda kurung untuk mengecoh Penebak.',
    minPlayers: 3,
    maxPlayers: 12,
    durationLabel: 'Bebas · Kontrol Fase',
    available: true,
    rulesSummary: [
      'Minimal 3 pemain berkumpul di satu ruang. Setiap ronde, 1 pemain dipilih berurutan sebagai Penebak dan diumumkan ke semua pemain.',
      'Setelah kartu pengumuman ditutup, seluruh Tim Bluffer melihat fakta unik dengan bagian di dalam kurung (...) sebagai ruang kreativitas, sekaligus mengetahui siapa 1 rekan yang ditunjuk acak sebagai Pembawa Fakta Asli.',
      'Pembawa Fakta wajib menyampaikan fakta asli di dalam kurung, sementara Bluffer lainnya mengarang versi palsu yang meyakinkan. Semua Bluffer bekerja sebagai satu tim!',
      'Tidak ada batas waktu! Pengendali Fase menekan "Fase Selanjutnya" saat siap menebak. Jika Host menjadi Penebak, salah satu Bluffer ditunjuk acak sebagai Pengendali Fase.',
      'Jika Penebak berhasil menunjuk Pembawa Fakta, Penebak meraih +(N−1) poin. Jika Penebak salah pilih, seluruh Tim Bluffer (termasuk Pembawa Fakta) masing-masing mendapat +1 poin!',
    ],
  },
  {
    id: 'pelukis_gadungan',
    number: 5,
    category: 'deduksi_sosial',
    title: 'Pelukis Gadungan',
    subtitle: 'Gambar 1 Garis & Tebak Peniru',
    description:
      'Semua pemain tahu kata rahasia yang sama—kecuali sang Pelukis Gadungan yang hanya melihat Tema umum! Bergiliran menggambar 1 tarikan garis di kanvas bersama lalu bongkar siapa yang asal meniru!',
    minPlayers: 3,
    maxPlayers: 12,
    durationLabel: '4–6 Menit · Tanpa Timer',
    available: true,
    rulesSummary: [
      'Minimal 3 pemain berkumpul di satu ruang. Host menentukan 1 atau 2 putaran garis per pemain serta mode 1 atau 2 Pelukis Gadungan.',
      'Pelukis Asli melihat Tema umum (mis. "Kuliner Nusantara") beserta Kata Rahasia (mis. "Sate Ayam"). Pelukis Gadungan HANYA melihat Tema umum tanpa tahu Kata Rahasia!',
      'Sesuai urutan giliran, tiap pemain menggambar tepat 1 garis kontinu dengan warna masing-masing di kanvas bersama—jangan terlalu jelas nanti dicontek Gadungan, jangan terlalu abstrak nanti dicurigai!',
      'Setelah semua garis selesai, semua pemain berdiskusi lalu memilih 1 tersangka Pelukis Gadungan secara serentak.',
      'Jika Gadungan lolos dari suara terbanyak, Gadungan menang (+3 poin). Jika Gadungan tertangkap, ia mendapat 1 Kesempatan Terakhir menebak Kata Rahasia untuk membalikkan keadaan!',
    ],
  },
  {
    id: 'malam_siluman',
    number: 6,
    category: 'deduksi_sosial',
    title: 'Malam Siluman',
    subtitle: 'Werewolf Desa & Peran Rahasia',
    description:
      'Desa mendadak diteror Siluman di balik malam! Gunakan peran spesial seperti Penerawang, Tabib, Pemburu, hingga peran liar Siluman Bayangan & Tumbal—atau main klasik murni Siluman vs Warga.',
    minPlayers: 4,
    maxPlayers: 12,
    durationLabel: '8–15 Menit · Tanpa Moderator',
    available: true,
    rulesSummary: [
      'Minimal 4 pemain berkumpul di satu ruang. Siluman & Warga selalu aktif, sementara 6 peran opsional (Penerawang, Tabib, Pemburu, Pak RT, Siluman Bayangan, Tumbal) bisa dihidupkan atau dimatikan Host.',
      'Setiap fase Malam, SEMUA pemain hidup tetap menekan tombol aksi (Warga & peran pasif mengirim "Ronda Malam") agar tidak ada yang ketahuan dari bunyi ketukan layar.',
      'Siluman memangsa 1 warga per malam. Penerawang meneropong aura 1 orang, dan Tabib melindungi 1 orang (tidak boleh orang yang sama 2 malam berturut-turut).',
      'Saat Fajar & Siang, desa berdiskusi lalu melakukan voting eksekusi rahasia. Suara Pak RT bernilai 2x, sedangkan Pemburu yang gugur langsung melepaskan Tembakan Terakhir.',
      'Warga menang jika semua Siluman gugur; Siluman menang jika jumlahnya menyamai atau melebihi non-Siluman; Tumbal (jika aktif) menang SOLO (+4 poin) bila berhasil memancing desa mengeksekusinya di siang hari!',
    ],
  },
  {
    id: 'ular_tangga',
    number: 7,
    category: 'permainan_papan',
    title: 'Ular Tangga RP',
    subtitle: 'Papan Petualangan RPG, Kelas Hero & Paket Skenario',
    description:
      'Ular Tangga klasik disulap jadi petualangan RPG meja! Pilih kelas Hero, kumpulkan Koin & item rahasia, hadapi monster, dan pilih Paket Skenario lengkap dengan tema seni & peta unik menuju Petak 100.',
    minPlayers: 2,
    maxPlayers: 12,
    durationLabel: '10–15 Menit · Tanpa Timer',
    available: true,
    rulesSummary: [
      'Minimal 2 pemain memilih Paket Skenario (tema visual, peta ular/tangga & monster unik) serta Kelas Hero masing-masing (Ksatria, Pencuri, Penyihir, atau Tabib).',
      'Sebelum melempar dadu di giliranmu, kamu bisa mengaktifkan 1 Skill Kelas (jika cooldown habis) dan/atau 1 Item Rahasia dari tasmu untuk menyembuhkan diri atau mensabotase lawan.',
      'Tangga menyembuhkan HP saat naik, Sarang Ular menggigit HP saat turun (kecuali dilindungi Jimat/Perisai Anti-Ular), Peti Harta memberi Koin + Item Rahasia, dan Kedai menjual perlengkapan RPG.',
      'Mendarat di Petak Monster memicu duel 1-ketuk (Dadu + Bonus Kelas vs Kekuatan Monster). Menang mendapat Koin + langkah maju bonus; kalah mengurangi HP.',
      'Jika HP habis (0), Hero tidak tereliminasi—ia hanya Pingsan (-8 petak, kehilangan setengah Koin, lalu bangkit dengan HP penuh di giliran berikutnya). Hero pertama yang menyentuh Petak 100 menang!',
    ],
    behindTheGame: {
      title: 'Di Balik Ular Tangga RP',
      lead: 'Ular Tangga tradisional sering terasa pasif karena 100% bergantung pada lemparan dadu. "RP" di sini berarti Roleplay Petualangan—mengubah balapan angka 1–100 menjadi kisah meja yang penuh negosiasi, gertakan, dan kejutan.',
      points: [
        'Identitas & Pilihan Taktis: Alih-alih sekadar bidak polos, setiap pemain membawa peran (Tank Ksatria, Pencuri licin, Penyihir sabotase, atau Tabib penyembuh) dan tas item rahasia.',
        'Bundel Skenario & Tema Seni: Setiap paket mengganti suasana visual papan, jenis tangga/ular, tata letak petak, hingga monster khas—dari Menara Nusantara, Distrik Neon 2099, sampai Pasar Malam Mistis.',
        'Tetap Ramah Tongkrongan: Tidak ada pemain yang dikeluarkan lebih awal (0 HP hanya Pingsan sementara) sehingga semua teman tetap tertawa bersama hingga garis finis.',
      ],
    },
  },
  {
    id: 'cuma_bercanda',
    number: 8,
    category: 'kartu_santai',
    title: 'Cuma Bercanda',
    subtitle: 'Kartu Kalimat Rumpang, Kartu DIY & Upvote Anonim',
    description:
      'Satu Kartu Soal rumpang muncul di semua layar. Lengkapi titik-titik dari kartu kata di tanganmu—atau tulis sendiri di Kartu Kosong DIY—lalu semua kalimat tampil anonim untuk di-upvote!',
    minPlayers: 2,
    maxPlayers: 12,
    durationLabel: '5–8 Menit · Tanpa Timer',
    available: true,
    rulesSummary: [
      'Minimal 2 pemain berkumpul di satu ruang. Setiap ronde, sistem membuka 1 Kartu Soal berlubang (_____) secara serentak di semua layar pemain dan Layar Panggung.',
      'Pilih 3 Mode Dek sebelum mulai: Standar (5 Kartu Sistem + 3 Kartu Kosong DIY), Cepat (5 Kartu Sistem tanpa ketik), atau Gila (8 Kartu Kosong DIY tulis bebas).',
      'Khusus mode Standar dan Cepat, setiap pemain berhak menukar kartu sistem yang kurang sreg maksimal 1 kali per ronde (Tukar Kartu Sistem) sebelum mengirim jawaban.',
      'Semua kalimat yang masuk diacak dan ditampilkan ANONIM—Kartu Sistem dan tulisan DIY memakai gaya yang persis sama hingga fase buka hasil. Di ruang 2 pemain, sistem ikut menyelipkan 1 Kartu Acak Sistem sebagai pembanding.',
      'Setiap pemain memberi 1 keputusan per ronde: Upvote Biasa (+1), Lewati (+0), atau Golden Upvote (+3 · 1x per sesi), tanpa batas maksimal skor dan dilarang upvote karya sendiri.',
    ],
  },
  {
    id: 'meja_pembohong',
    number: 9,
    category: 'kartu_santai',
    title: 'Meja Pembohong',
    subtitle: 'Gertak Kartu Berilustrasi & Silinder 1/6',
    description:
      'Pilih dari 5 dek berilustrasi (Kartu Remi hingga Jajanan SD). Taruh 1–3 kartu tertutup dengan muka datar—siapa saja di meja boleh langsung teriak "BOHONG!" kapan saja!',
    minPlayers: 2,
    maxPlayers: 12,
    durationLabel: '5–8 Menit · Tanpa Timer',
    available: true,
    rulesSummary: [
      'Minimal 2 pemain berkumpul di satu ruang. Host dapat memilih 5 dek kartu berilustrasi: Kartu Remi (default), Jajanan Pasar, Jajanan SD, Kota di Indonesia, atau Kerjaan Rumah.',
      'Setiap sub-ronde membuka 1 jenis Kartu Wajib meja dan membagikan 5 kartu rahasia ke tiap pemain (ditambah kartu Wild yang selalu sah dianggap cocok).',
      'Saat giliranmu, taruh 1–3 kartu tertutup sambil mengklaim semuanya cocok dengan Kartu Wajib meja. Sementara itu, SIAPA SAJA yang masih bertahan di meja (selain penaruh kartu terakhir) bebas langsung menekan "TERIAK BOHONG!" kapan pun!',
      'Jika ada kartu meleset (bukan Kartu Wajib dan bukan Wild), penaruh kartu kalah. Jika ternyata semua kartunya jujur, si penuduh yang kalah!',
      'Di mode Silinder 1/6, pihak yang kalah menarik pelatuk revolver rahasia hingga tersisa 1 juara (+4 poin). Di mode Skor Cepat, main 5 tangan tanpa eliminasi.',
    ],
  },
  {
    id: 'bos_kaki_lima',
    number: 10,
    category: 'permainan_papan',
    title: 'Bos Kaki Lima',
    subtitle: 'Monopoli Kuliner Nusantara, Dadu Batang & Kartu Sakti',
    description:
      'Kuasai 22 lapak kuliner Nusantara dari Pasar Baru hingga Senayan! Lempar Dadu Batang & Dadu Spesial, hindari Satpol-PP (#31) dan Lapas (#11), kelola Dana Patungan, serta menangkan Perang Bid Kartu Sakti.',
    minPlayers: 2,
    maxPlayers: 8,
    durationLabel: '15–30 Menit · Kamera Papan Penuh',
    available: true,
    rulesSummary: [
      'Minimal 2 pemain berkumpul (maks 8 pemain). Setiap siklus giliran pemain dihitung sebagai 1 Tahun; Host memilih Dadu Batang (Pasa 1-3-4-6 / Batang D4 / Batang D6), 1 atau 2 dadu, Dadu Spesial 6-sisi, pajak lelang, dan kondisi menang.',
      'Jika Dadu Spesial AKTIF, seluruh aturan Kembar (Twin) batal—termasuk mengunci opsi "Cari Kembar" di tahanan. Aksi Dadu Spesial: Lempar Ulang (Rethrow), Lompat ke Lapak Kosong Berikutnya (Next Plot), Berhenti (Stop Move), Pengali (Multiplier), +3, dan -3.',
      'Mendarat di #11 (Lapas) biasa tidak terjadi apa-apa. Kamu hanya masuk Lapas (3 Tahun, atau 2 Tahun bila punya Cucu Presiden) lewat Kartu Nasib/Rejeki atau pelanggaran ke-4 Ketangkep Satpol-PP (#31).',
      'Kartu Sakti (Cucu Presiden & Tahanan Rumah) hanya bisa dipakai di Lapas; pasif Cucu Presiden otomatis membebaskan dari Satpol-PP & mereset hitungan pelanggaran. Batas maksimal 1 Kartu Sakti—dapat ke-2 memicu Lelang Bid War berpajak 45%–95% masuk ke Dana Patungan.',
      'Dana Patungan di Parkir Gratis Monas (#21) terisi dari Kena Palak, Pajak Penghasilan 5% per Tahun (#13 & #29), tebusan, 50% sewa Tahanan Rumah, dan pajak bid—dan HANYA bisa diklaim saat ke-22 lapak dagangan sudah habis terjual.',
    ],
  },
  {
    id: 'serikat_dagang',
    number: 11,
    category: 'permainan_papan',
    title: 'Serikat Dagang',
    subtitle: 'Kepulauan Heks Modular, Panen Serentak & Barter Meja',
    description:
      'Bangun jaringan jalur perahu dan pos dagang di kepulauan heksagonal Nusantara yang teracak tiap ronde. Panen sumber daya serentak dari setiap lemparan dadu, barter langsung dengan lawan, dan kirim Bajak Laut ke pulau rival.',
    minPlayers: 2,
    maxPlayers: 6,
    durationLabel: '15–25 Menit · Peta Kepulauan',
    available: true,
    rulesSummary: [
      'Minimal 2 pemain (maksimal 6 pemain aktif di papan). Host memilih peta Standar (19 heks untuk 2–4 pemain), Nusantara Raya (29 heks untuk 5–6 pemain), target Poin Kejayaan (8/10/12), serta mode penempatan awal (Draft Ular atau Penempatan Cepat).',
      'Setiap giliran diawali lemparan 2 dadu. Semua pemain yang memiliki Pos Kampung (+1) atau Benteng Kota (+2) di sudut pulau bernomor sama langsung memanen Kayu, Batu, Rempah, Padi, atau Emas secara serentak!',
      'Jika dadu berjumlah 7, pemain dengan lebih dari 7 kartu wajib membuang separuhnya (dibulatkan ke bawah), lalu pemain aktif memindahkan kapal Bajak Laut ke pulau lain dan mencuri 1 sumber daya acak dari pemilik bangunan di pulau itu.',
      'Di fase Aksi Utama, pemain boleh membangun Jalur Perahu (1 Kayu + 1 Batu), Pos Kampung (1 Kayu + 1 Batu + 1 Rempah + 1 Padi, jarak minimal 2 tepi), Benteng Kota (2 Padi + 3 Emas), membeli Kartu Niaga rahasia, berdagang di Pelabuhan (2:1 / 3:1 / 4:1), atau mengajukan barter antar pemain.',
      'Raih gelar Raja Jalur (+2 Poin untuk minimal 5 jalur tersambung terpanjang) dan Armada Terbesar (+2 Poin untuk minimal 3 Kawal Armada). Pemain pertama yang mencapai target Poin Kejayaan (termasuk Piagam Kejayaan rahasia) di gilirannya menang!',
    ],
    behindTheGame: {
      title: 'Di Balik Serikat Dagang',
      lead: 'Permainan rute peta sering terasa pasif bila pemain hanya mengumpulkan kartu sendirian. Serikat Dagang menggabungkan peta kepulauan heksagonal acak dengan panen serentak dan negosiasi barter meja agar seluruh pemain aktif di setiap lemparan dadu.',
      points: [
        'Peta Acak Setiap Ronde: Susunan pulau penghasil kayu, batu, rempah, padi, emas, serta angka peluang selalu berubah tiap permainan.',
        'Target Ketuk Cerdas di Ponsel: Titik bangunan dan jalur perahu otomatis tersaring sesuai aksi yang kamu pilih agar mudah diketuk di layar kecil tanpa salah sentuh.',
        'Rahasia Aman di Server: Kartu Niaga termasuk Piagam Kejayaan +1 Poin disimpan terpisah per pemain hingga papan mencapai garis kemenangan.',
      ],
    },
  },
];

export function getPartyGame(gameType: GameType): PartyGameDefinition {
  const found = PARTY_GAMES.find((g) => g.id === gameType);
  if (!found) {
    return PARTY_GAMES[0];
  }
  return found;
}

export function getGameCategory(categoryId: GameCategoryId): GameCategoryMeta {
  return GAME_CATEGORIES.find((cat) => cat.id === categoryId) ?? GAME_CATEGORIES[0];
}
