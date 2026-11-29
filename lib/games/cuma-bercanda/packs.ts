import type {
  BercandaAnswerCard,
  BercandaCardPackId,
  BercandaCompletedSentenceParts,
  BercandaPromptCard,
  CumaBercandaPlayMode,
  CumaBercandaSettings,
  CustomBercandaCard,
  CustomBercandaPrompt,
} from '../types';

export interface BercandaPackMeta {
  id: BercandaCardPackId;
  label: string;
  description: string;
}

export interface BercandaPlayModeMeta {
  id: CumaBercandaPlayMode;
  label: string;
  tagline: string;
  systemCount: number;
  diyCount: number;
  totalHandSize: number;
}

export const BERCANDA_PLAY_MODES: Record<CumaBercandaPlayMode, BercandaPlayModeMeta> = {
  standar: {
    id: 'standar',
    label: 'Mode Standar (5 Sistem + 3 DIY)',
    tagline: '8 kartu di tangan: kombinasi kartu kocak dari sistem plus 3 kartu kosong tulis bebas.',
    systemCount: 5,
    diyCount: 3,
    totalHandSize: 8,
  },
  cepat: {
    id: 'cepat',
    label: 'Mode Cepat (5 Kartu Sistem)',
    tagline: '5 kartu sistem langsung klik tanpa mengetik—cocok untuk tempo super ngebut.',
    systemCount: 5,
    diyCount: 0,
    totalHandSize: 5,
  },
  gila: {
    id: 'gila',
    label: 'Mode Gila (8 Kartu DIY)',
    tagline: 'Dek full 8 kartu kosong DIY. Semua jawaban murni karangan liar tiap pemain!',
    systemCount: 0,
    diyCount: 8,
    totalHandSize: 8,
  },
};

export const BERCANDA_PACKS: BercandaPackMeta[] = [
  {
    id: 'tongkrongan',
    label: 'Tongkrongan, Warung & Asmara',
    description: 'Patungan kopi, janji OTW palsu, chat grup WA, dan drama gebetan.',
  },
  {
    id: 'kantor_kampus',
    label: 'Kantor, Kampus & Dompet Tipis',
    description: 'Revisi klien jam 11 malam, skripsi hilang, gaji numpang lewat, dan bos nyebelin.',
  },
  {
    id: 'absurd_gelap',
    label: 'Absurd, Plot Twist & Horor Receh',
    description: 'Pengakuan aneh, dukun nyasar, azab modern, dan teori konspirasi warung.',
  },
];

// ============================================================================
// 60 BUILT-IN SINGLE-BLANK PROMPT CARDS (20 per pack)
// Every prompt contains exactly one `_____` slot so any noun/gerund phrase fits!
// ============================================================================
export const BUILTIN_BERCANDA_PROMPTS_ID: BercandaPromptCard[] = [
  // Pack 1: Tongkrongan, Warung & Asmara (20)
  {
    id: 'cbp_t1',
    packId: 'tongkrongan',
    packLabel: 'Tongkrongan, Warung & Asmara',
    prompt: 'Alasan terbesarku bilang "OTW nih" padahal baru bangun tidur adalah _____.',
  },
  {
    id: 'cbp_t2',
    packId: 'tongkrongan',
    packLabel: 'Tongkrongan, Warung & Asmara',
    prompt: 'Pas disuruh bayar patungan kafe, teman kita yang paling pelit mendadak mengeluarkan _____.',
  },
  {
    id: 'cbp_t3',
    packId: 'tongkrongan',
    packLabel: 'Tongkrongan, Warung & Asmara',
    prompt: 'Menu rahasia yang cuma keluar di warkop jam 2 pagi adalah _____.',
  },
  {
    id: 'cbp_t4',
    packId: 'tongkrongan',
    packLabel: 'Tongkrongan, Warung & Asmara',
    prompt: 'Hal paling memalukan yang ketahuan pas lagi pinjam HP gebetan ternyata _____.',
  },
  {
    id: 'cbp_t5',
    packId: 'tongkrongan',
    packLabel: 'Tongkrongan, Warung & Asmara',
    prompt: 'Grup WhatsApp tongkrongan mendadak hening seharian gara-gara ada yang membahas _____.',
  },
  {
    id: 'cbp_t6',
    packId: 'tongkrongan',
    packLabel: 'Tongkrongan, Warung & Asmara',
    prompt: 'Rahasia kenapa gorengan di meja langsung habis dalam 5 detik padahal nggak ada yang ngaku: _____.',
  },
  {
    id: 'cbp_t7',
    packId: 'tongkrongan',
    packLabel: 'Tongkrongan, Warung & Asmara',
    prompt: 'Pas pertama kali ketemu calon mertua, mulutku malah keceplosan soal _____.',
  },
  {
    id: 'cbp_t8',
    packId: 'tongkrongan',
    packLabel: 'Tongkrongan, Warung & Asmara',
    prompt: 'Bukti paling sahih kalau seseorang sudah resmi memasuki fase "jomblo karatan" adalah _____.',
  },
  {
    id: 'cbp_t9',
    packId: 'tongkrongan',
    packLabel: 'Tongkrongan, Warung & Asmara',
    prompt: 'Pacarku langsung minta putus begitu tahu koleksi rahasiaku di lemari isinya _____.',
  },
  {
    id: 'cbp_t10',
    packId: 'tongkrongan',
    packLabel: 'Tongkrongan, Warung & Asmara',
    prompt: 'Kalimat pembuka paling ampuh buat mencairkan suasana canggung di kencan pertama adalah _____.',
  },
  {
    id: 'cbp_t11',
    packId: 'tongkrongan',
    packLabel: 'Tongkrongan, Warung & Asmara',
    prompt: 'Kalau nongkrong sampai subuh tanpa pesan apa pun selain air putih, abang kafenya bakal menyuguhkan _____.',
  },
  {
    id: 'cbp_t12',
    packId: 'tongkrongan',
    packLabel: 'Tongkrongan, Warung & Asmara',
    prompt: 'Driver ojol sampai bingung gara-gara catatan pesananku tertulis: "Tolong sekalian bawa _____".',
  },
  {
    id: 'cbp_t13',
    packId: 'tongkrongan',
    packLabel: 'Tongkrongan, Warung & Asmara',
    prompt: 'Penyebab utama acara liburan geng yang sudah direncanakan setahun tetap wacana selamanya: _____.',
  },
  {
    id: 'cbp_t14',
    packId: 'tongkrongan',
    packLabel: 'Tongkrongan, Warung & Asmara',
    prompt: 'Barang paling absurd yang pernah tertinggal di jok motor abis boncengan adalah _____.',
  },
  {
    id: 'cbp_t15',
    packId: 'tongkrongan',
    packLabel: 'Tongkrongan, Warung & Asmara',
    prompt: 'Red flag paling terang benderang di bio aplikasi kencan zaman sekarang adalah _____.',
  },
  {
    id: 'cbp_t16',
    packId: 'tongkrongan',
    packLabel: 'Tongkrongan, Warung & Asmara',
    prompt: 'Hal yang bikin abang tukang parkir mendadak muncul dari semak-semak padahal parkiran kosong melompong adalah _____.',
  },
  {
    id: 'cbp_t17',
    packId: 'tongkrongan',
    packLabel: 'Tongkrongan, Warung & Asmara',
    prompt: 'Satu-satunya cara biar teman yang susah ditagih hutang langsung transfer hari ini juga: _____.',
  },
  {
    id: 'cbp_t18',
    packId: 'tongkrongan',
    packLabel: 'Tongkrongan, Warung & Asmara',
    prompt: 'Story Instagram "Close Friend" yang salah pencet ke publik isinya ternyata video _____.',
  },
  {
    id: 'cbp_t19',
    packId: 'tongkrongan',
    packLabel: 'Tongkrongan, Warung & Asmara',
    prompt: 'Hadiah tukar kado natal atau lebaran paling nggak tahu diri dengan budget Rp20 ribu adalah _____.',
  },
  {
    id: 'cbp_t20',
    packId: 'tongkrongan',
    packLabel: 'Tongkrongan, Warung & Asmara',
    prompt: 'Momen paling bikin malu seumur hidup pas lagi mabar ternyata mic-nya masih nyala pas aku teriak soal _____.',
  },

  // Pack 2: Kantor, Kampus & Dompet Tipis (20)
  {
    id: 'cbp_k1',
    packId: 'kantor_kampus',
    packLabel: 'Kantor, Kampus & Dompet Tipis',
    prompt: 'Alasan paling nekat yang pernah kukirim ke bos biar diizinin WFH mendadak adalah _____.',
  },
  {
    id: 'cbp_k2',
    packId: 'kantor_kampus',
    packLabel: 'Kantor, Kampus & Dompet Tipis',
    prompt: 'Saat saldo rekening sisa Rp8.000 di tanggal tua, menu makan malam paling mewah adalah _____.',
  },
  {
    id: 'cbp_k3',
    packId: 'kantor_kampus',
    packLabel: 'Kantor, Kampus & Dompet Tipis',
    prompt: 'Dosen penguji sampai melepas kacamata pas melihat judul skripsiku tentang _____.',
  },
  {
    id: 'cbp_k4',
    packId: 'kantor_kampus',
    packLabel: 'Kantor, Kampus & Dompet Tipis',
    prompt: 'Yang sebenarnya terjadi di balik rapat 3 jam yang kesimpulannya cuma "lanjut di grup WA": _____.',
  },
  {
    id: 'cbp_k5',
    packId: 'kantor_kampus',
    packLabel: 'Kantor, Kampus & Dompet Tipis',
    prompt: 'Tunjangan rahasia perusahaan yang nggak pernah ditulis di poster lowongan kerja ternyata berupa _____.',
  },
  {
    id: 'cbp_k6',
    packId: 'kantor_kampus',
    packLabel: 'Kantor, Kampus & Dompet Tipis',
    prompt: 'Mimpi buruk anak magang di hari pertama kerja adalah nggak sengaja mengklik _____.',
  },
  {
    id: 'cbp_k7',
    packId: 'kantor_kampus',
    packLabel: 'Kantor, Kampus & Dompet Tipis',
    prompt: 'Cara terbaik pura-pura sibuk saat bos lewat di belakang meja kerja kita adalah _____.',
  },
  {
    id: 'cbp_k8',
    packId: 'kantor_kampus',
    packLabel: 'Kantor, Kampus & Dompet Tipis',
    prompt: 'Klien minta revisi ke-19 jam 23.45 dengan catatan singkat: "Tolong tambahkan unsur _____."',
  },
  {
    id: 'cbp_k9',
    packId: 'kantor_kampus',
    packLabel: 'Kantor, Kampus & Dompet Tipis',
    prompt: 'Teman sekelompok yang tugasnya cuma bikin halaman sampul makalah ternyata sibuk mengerjakan _____.',
  },
  {
    id: 'cbp_k10',
    packId: 'kantor_kampus',
    packLabel: 'Kantor, Kampus & Dompet Tipis',
    prompt: 'Penyelamat hidup mahasiswa akhir ketika dosen pembimbing chat "Bisa ketemu sekarang?" adalah _____.',
  },
  {
    id: 'cbp_k11',
    packId: 'kantor_kampus',
    packLabel: 'Kantor, Kampus & Dompet Tipis',
    prompt: 'Kesalahan terfatal pas lagi share screen di Zoom adalah ketahuan sedang membuka _____.',
  },
  {
    id: 'cbp_k12',
    packId: 'kantor_kampus',
    packLabel: 'Kantor, Kampus & Dompet Tipis',
    prompt: 'Bonus akhir tahun dari kantor yang bikin karyawan langsung memperbarui CV adalah _____.',
  },
  {
    id: 'cbp_k13',
    packId: 'kantor_kampus',
    packLabel: 'Kantor, Kampus & Dompet Tipis',
    prompt: 'Syarat lowongan kerja entry-level zaman sekarang makin nggak masuk akal: wajib menguasai _____.',
  },
  {
    id: 'cbp_k14',
    packId: 'kantor_kampus',
    packLabel: 'Kantor, Kampus & Dompet Tipis',
    prompt: 'Benda misterius yang sudah tinggal di kulkas kantor sejak zaman Presiden sebelumnya: _____.',
  },
  {
    id: 'cbp_k15',
    packId: 'kantor_kampus',
    packLabel: 'Kantor, Kampus & Dompet Tipis',
    prompt: 'Isi tas seminar kampus yang bikin mahasiswa rela antre dari jam 6 pagi adalah _____.',
  },
  {
    id: 'cbp_k16',
    packId: 'kantor_kampus',
    packLabel: 'Kantor, Kampus & Dompet Tipis',
    prompt: 'Kalau gaji bulan ini cuma numpang lewat bayar cicilan, langkah pertahanan terakhirku adalah _____.',
  },
  {
    id: 'cbp_k17',
    packId: 'kantor_kampus',
    packLabel: 'Kantor, Kampus & Dompet Tipis',
    prompt: 'Pengakuan paling jujur saat ditanya HRD "Kenapa kamu melamar di perusahaan kami?": _____.',
  },
  {
    id: 'cbp_k18',
    packId: 'kantor_kampus',
    packLabel: 'Kantor, Kampus & Dompet Tipis',
    prompt: 'Hal yang diam-diam dilakukan oleh staf IT saat bilang "Coba tunggu 5 menit lagi, lagi kami cek": _____.',
  },
  {
    id: 'cbp_k19',
    packId: 'kantor_kampus',
    packLabel: 'Kantor, Kampus & Dompet Tipis',
    prompt: 'Satu-satunya alasan semua karyawan rela lembur di hari Jumat adalah janji _____.',
  },
  {
    id: 'cbp_k20',
    packId: 'kantor_kampus',
    packLabel: 'Kantor, Kampus & Dompet Tipis',
    prompt: 'Di surat resign impianku, baris terakhirnya cuma mau kutulis: "Terima kasih atas _____."',
  },

  // Pack 3: Absurd, Plot Twist & Horor Receh (20)
  {
    id: 'cbp_a1',
    packId: 'absurd_gelap',
    packLabel: 'Absurd, Plot Twist & Horor Receh',
    prompt: 'Setan penunggu gudang sampai ikut geleng-geleng kepala pas melihat aku _____.',
  },
  {
    id: 'cbp_a2',
    packId: 'absurd_gelap',
    packLabel: 'Absurd, Plot Twist & Horor Receh',
    prompt: 'Hasil rontgen dokter menunjukkan bahwa di dalam perutku ternyata bersarang _____.',
  },
  {
    id: 'cbp_a3',
    packId: 'absurd_gelap',
    packLabel: 'Absurd, Plot Twist & Horor Receh',
    prompt: 'Alien batal menginvasi Bumi setelah melihat kebiasaan manusia Indonesia melakukan _____.',
  },
  {
    id: 'cbp_a4',
    packId: 'absurd_gelap',
    packLabel: 'Absurd, Plot Twist & Horor Receh',
    prompt: 'Judul sinetron azab terbaru di TV sore ini: "Azab Orang Suka Menipu Berujung _____".',
  },
  {
    id: 'cbp_a5',
    packId: 'absurd_gelap',
    packLabel: 'Absurd, Plot Twist & Horor Receh',
    prompt: 'Jin lampu ajaib mengabulkan satu permintaan terkahirku, eh yang muncul malah _____.',
  },
  {
    id: 'cbp_a6',
    packId: 'absurd_gelap',
    packLabel: 'Absurd, Plot Twist & Horor Receh',
    prompt: 'Pengakuan terlarang yang baru kubongkar kalau sudah nggak punya urat malu adalah _____.',
  },
  {
    id: 'cbp_a7',
    packId: 'absurd_gelap',
    packLabel: 'Absurd, Plot Twist & Horor Receh',
    prompt: 'Jika hidup ini adalah game RPG, skill pasif yang paling nggak berguna bagiku adalah _____.',
  },
  {
    id: 'cbp_a8',
    packId: 'absurd_gelap',
    packLabel: 'Absurd, Plot Twist & Horor Receh',
    prompt: 'Pocong di pos ronda kabur terbirit-birit setelah kutawari _____.',
  },
  {
    id: 'cbp_a9',
    packId: 'absurd_gelap',
    packLabel: 'Absurd, Plot Twist & Horor Receh',
    prompt: 'Bukti ilmiah bahwa kucing liar di komplek sebenarnya sedang merencanakan _____.',
  },
  {
    id: 'cbp_a10',
    packId: 'absurd_gelap',
    packLabel: 'Absurd, Plot Twist & Horor Receh',
    prompt: 'Hal pertama yang dilakukan diriku dari masa depan pas datang pakai mesin waktu adalah _____.',
  },
  {
    id: 'cbp_a11',
    packId: 'absurd_gelap',
    packLabel: 'Absurd, Plot Twist & Horor Receh',
    prompt: 'Polisi lalu lintas bingung mau tilang apa enggak pas kubilang aku ngebut demi _____.',
  },
  {
    id: 'cbp_a12',
    packId: 'absurd_gelap',
    packLabel: 'Absurd, Plot Twist & Horor Receh',
    prompt: 'Warisan paling nggak jelas dari leluhur keluarga besar kita ternyata selembar sertifikat _____.',
  },
  {
    id: 'cbp_a13',
    packId: 'absurd_gelap',
    packLabel: 'Absurd, Plot Twist & Horor Receh',
    prompt: 'Hal paling absurd yang bisa membuatmu langsung viral dan diundang ke podcast malam ini: _____.',
  },
  {
    id: 'cbp_a14',
    packId: 'absurd_gelap',
    packLabel: 'Absurd, Plot Twist & Horor Receh',
    prompt: 'Di buku sejarah tahun 2099, peradaban dekade ini dikenang cuma gara-gara _____.',
  },
  {
    id: 'cbp_a15',
    packId: 'absurd_gelap',
    packLabel: 'Absurd, Plot Twist & Horor Receh',
    prompt: 'Tersangka utama pembobolan kulkas jam 3 subuh akhirnya ketangkap basah membawa _____.',
  },
  {
    id: 'cbp_a16',
    packId: 'absurd_gelap',
    packLabel: 'Absurd, Plot Twist & Horor Receh',
    prompt: 'Kata dukun sakti kampung sebelah, aura jodohku terhalang oleh kutukan _____.',
  },
  {
    id: 'cbp_a17',
    packId: 'absurd_gelap',
    packLabel: 'Absurd, Plot Twist & Horor Receh',
    prompt: 'Pesan rahasia yang tersembunyi kalau lagu wajib diputar terbalik ternyata berbunyi: "_____".',
  },
  {
    id: 'cbp_a18',
    packId: 'absurd_gelap',
    packLabel: 'Absurd, Plot Twist & Horor Receh',
    prompt: 'Maling insaf membobol rumahku, lalu malah meninggalkan _____ di atas meja karena kasihan.',
  },
  {
    id: 'cbp_a19',
    packId: 'absurd_gelap',
    packLabel: 'Absurd, Plot Twist & Horor Receh',
    prompt: 'Hal paling mencurigakan yang pernah dibawa ke dalam bioskop secara diam-diam: _____.',
  },
  {
    id: 'cbp_a20',
    packId: 'absurd_gelap',
    packLabel: 'Absurd, Plot Twist & Horor Receh',
    prompt: 'Plot twist paling nggak masuk akal saat bangun pagi ternyata dunia sudah dikuasai oleh _____.',
  },
];

// ============================================================================
// 150 BUILT-IN SYSTEM WORD / PHRASE CARDS (50 per pack)
// Designed so every noun/activity phrase fits naturally inside any single `_____` blank!
// ============================================================================
export const BUILTIN_BERCANDA_WORDS_ID: BercandaAnswerCard[] = [
  // Pack 1: Tongkrongan, Warung & Asmara (50)
  ...[
    'Saldo e-wallet Rp2.300',
    'Alasan klasik "macet di kamar mandi"',
    'Es teh manis plastik sekilo',
    'Gorengan bakwan sisa satu di piring',
    'Stiker WhatsApp bapak-bapak',
    'Janji bayar utang tanggal 31 Februari',
    'Teman yang pesan termahal lalu kabur duluan',
    'Tukang parkir tak kasatmata berseragam oranye',
    'Foto aib zaman SMP yang disimpan mantan',
    'Mie instan rebus pakai es batu',
    'Voucher gratis ongkir potongan Rp500',
    'Numpang ngecas tiga HP sekaligus',
    'Kopi saset tanpa gelas langsung seduh di mulut',
    'Curhatan tengah malam tentang mantan yang udah tunangan',
    'Sandal jepit putus sebelah di depan masjid',
    'Suara notif Shopee di tengah acara hening',
    'Chat grup WA berisi 400 pesan "Oke siap"',
    'Sambal geprek level 50 buat menguji iman',
    'Motor matic bunyi klotok-klotok kayak helikopter',
    'Kunci motor nyangkut di jok saat gerimis',
    'Alibi "lagi kerja kelompok" padahal main PS',
    'Dompet tipis berisi struk parkir doang',
    'Penyakit mendadak lupa PIN m-banking pas gantian bayar',
    'Gebetan yang cuma bales "hehe" sejak 2021',
    'Tukang siomay lewat pas dompet kosong',
    'Numpang Wi-Fi warkop modal beli permen dua biji',
    'Kursi pojokan dekat colokan yang jadi rebutan',
    'Story close friend isinya nyindir satu angkatan',
    'Sumpah palsu "gue cicip satu suap doang kok"',
    'Celana training bolong yang paling nyaman sedunia',
    'Kado nikahan berupa gantungan kunci promosi bank',
    'Tawa renyah menutupi luka batin',
    'Bensin sekarat tapi tetap gas keliling kota',
    'Pura-pura tidur di angkot biar nggak dimintain tolong',
    'Kaos partai bekas tahun 2014 buat lap motor',
    'Mantan yang mendadak chat "Apa kabar?" pas butuh pinjaman',
    'Es batu di gelas yang lebih banyak daripada kopinya',
    'Rencana liburan ke Bali yang berakhir di angkringan',
    'Lagu galau tahun 2000-an diputar maksimal',
    'Komentar julid ibu-ibu komplek pas lagi nyapu',
    'Tupperware emak yang hilang di kosan teman',
    'Balasan chat singkat "Y." tanpa titik koma',
    'Bukti transfer hasil editan aplikasi Paint',
    'Suara perut keroncongan saat semua diam',
    'Sepatu KW super yang solnya copot pas jalan',
    'Kebiasaan foto makanan 15 menit sebelum dimakan',
    'Sumpit kayu patah sebelah pas lagi makan mi',
    'Helm bau apek bekas hujan minggu lalu',
    'Status "Sibuk" padahal rebahan sambil scroll TikTok',
    'Cinta bertepuk sebelah sandal jepit',
  ].map((text, idx) => ({
    id: `cbw_t${idx + 1}`,
    kind: 'system' as const,
    text,
    packId: 'tongkrongan' as const,
    packLabel: 'Tongkrongan, Warung & Asmara',
  })),

  // Pack 2: Kantor, Kampus & Dompet Tipis (50)
  ...[
    'File Skripsi_Final_Revisi_Fix_Banget_V9.docx',
    'Tombol "Delete Production Database"',
    'Ucapan terima kasih sebagai pengganti uang lembur',
    'Pudding mangga punya bos di kulkas kantor',
    'Rapat 4 jam tanpa kesimpulan apa-apa',
    'Alarm subuh di-snooze delapan belas kali',
    'Titip absen dari dalam selimut kasur',
    'Revisi total jam 17.59 hari Jumat',
    'Gaji numpang lewat bayar paylater dalam 3 menit',
    'Lowongan junior wajib pengalaman 10 tahun',
    'Share screen Zoom lupa nutup tab belanja online',
    'Mic rapat kebuka pas lagi ngomel soal atasan',
    'Nasi kotak isi telur balado plus kerupuk lempem',
    'Pura-pura ngetik kencang pakai font Wingdings',
    'Proposal copy-paste Wikipedia tahun 2012',
    'Chat bos jam 23.47 diawali kata "Punten..."',
    'Sertifikat webinar buat syarat kelulusan',
    'Trik andalan IT: matiin router terus nyalain lagi',
    'Selisih laporan keuangan seratus perak dicari seharian',
    'Cuti dua hari diapit tanggal merah jadi libur seminggu',
    'Laptop bunyi kipas kayak pesawat mau lepas landas',
    'Kopi sachet tiga bungkus demi menunda ngantuk',
    'Presentasi PowerPoint isi 90 slide tanpa gambar',
    'Klien minta desain "minimalis tapi meriah dan mewah"',
    'Surat izin sakit padahal lagi wawancara di tempat lain',
    'Dosen pembimbing yang membalas chat dua bulan sekali',
    'Kalender penuh warna merah bikin harapan palsu',
    'Meja kerja berantakan biar kelihatan berjasa besar',
    'Anggaran proyek seharga bakso tapi minta kualitas hotel',
    'Anak magang yang lebih tahu gosip direksi daripada HRD',
    'Sisa uang kertas lecek Rp2.000 di saku jaket lama',
    'Printer kantor mendadak macet tepat 2 menit sebelum sidang',
    'Kemeja batik andalan yang dipakai ke semua acara resmi',
    'Email berakhiran "Mohon arahannya Bapak/Ibu"',
    'Jam makan siang yang molor sampai jam tiga sore',
    'Password Wi-Fi kantor yang isinya nama mantan manajer',
    'Penghapus papan tulis yang lebih berdebu dari jalanan',
    'Rekan kerja yang rajin cuma pas bos lagi di ruangan',
    'Kursi kantor bunyi "kriek" tiap kali digeser dikit',
    'Snack rapat isi risoles dingin sama air gelas',
    'Catatan belanja bulanan yang isinya mi instan semua',
    'Jatah cuti hangus gara-gara takut ditanyain tim',
    'Link meeting palsu biar bisa tidur siang sebentar',
    'Kartu akses kantor ketinggalan di dalam kamar mandi',
    'Judul presentasi "Sinergi AI Blockchain Berbasis Empati"',
    'Pesan otomatis "Lagi di jalan" padahal lagi ngopi',
    'Bonus tahunan berupa tumbler plastik berlogo kantor',
    'Kerjaan numpuk setinggi harapan orang tua',
    'Dosen yang kasih kuis dadakan pas hujan deras',
    'Muka datar penuh kepasrahan di Senin pagi',
  ].map((text, idx) => ({
    id: `cbw_k${idx + 1}`,
    kind: 'system' as const,
    text,
    packId: 'kantor_kampus' as const,
    packLabel: 'Kantor, Kampus & Dompet Tipis',
  })),

  // Pack 3: Absurd, Plot Twist & Horor Receh (50)
  ...[
    'Tutup galon nyangkut di hasil rontgen',
    'Pocong nyasar minta tolong bukain ikatan tali pocong',
    'Kucing oranye penguasa pasar yang punya tujuh cabang',
    'Hantu lembur yang ikutan nangis lihat kerjaanku',
    'Dukun modern yang terima pembayaran lewat QRIS',
    'Nasi goreng tanpa nasi alias cuma bumbu sama acar',
    'Paket COD Rp5 juta atas nama "Saya Khilaf"',
    'Password Wi-Fi satu RT sama semua: 12345678',
    'Kakek sakti naik motor matic tanpa pegang stang',
    'Kecoa terbang yang langsung bikin seisi rumah tobat',
    'Salah melambai balik ke orang asing di pinggir jalan',
    'Masuk gedung nikahan yang salah setelah nambah rendang',
    'Cicak jatuh tepat di atas piring makan siang',
    'Jasa sewa teman pura-pura sukses buat reuni SMA',
    'Pohon pisang di belakang rumah yang sering ngasih wejangan',
    'Ayam tetangga yang berkokok jam 2 siang tiap hari',
    'Maling insaf malah transfer Rp50 ribu karena iba',
    'Sound horeg keliling kampung pas jam tidur bayi',
    'Anak tetangga yang selalu lebih hebat dalam segala hal',
    'Penjual tahu bulat yang muncul di dimensi paralel',
    'Kursi plastik kondangan yang kakinya meleyot pelan',
    'Ramalan zodiak yang nyalahin posisi planet buat dompet kosong',
    'Bantal guling bersejarah yang nggak pernah dicuci sarungnya',
    'Kuntilanak ketawa ngakak gara-gara denger lawakan garingku',
    'Tutup panci yang bunyinya nyaring banget pas jatuh malam hari',
    'Korek api yang selalu hilang secara misterius dari tongkrongan',
    'Ikan cupang peliharaan yang tatapannya lebih menghakimi dari mertua',
    'Sinetron azab dengan efek CGI naga dari aplikasi HP',
    'Tukang bakso bawa handy talky di balik gerobaknya',
    'Orang dewasa ikut antre pembagian susu kotak anak TK',
    'Suara knalpot brong lewat pas lagi telepon penting',
    'Kerupuk putih kaleng yang ternyata isinya benang jahit',
    'Mantra pemanggil hujan setiap kali selesai cuci motor',
    'Lampu jalan kedip-kedip kayak diskotek murahan',
    'Grup keluarga penuh stiker mawar bertuliskan "Selamat Pagi"',
    'Kacamata yang dicari setengah jam padahal nempel di jidat',
    'Kardus mi instan yang isinya kenangan masa kecil',
    'Sepeda ontel dengan klakson bunyi klakson bus telolet',
    'Orang yang bilang "permisi" saat lewat di depan kucing',
    'Keputusan checkout barang nggak penting jam 01.30 WIB',
    'Sandal hotel tipis dipakai buat kondangan mewah',
    'Setan penunggu toilet umum yang ikutan kehabisan tisu',
    'Cermin kamar mandi yang tiba-tiba jujur soal nasib',
    'Penghapus karet wangi buah yang bikin pengin digigit',
    'Batu baterai remote TV yang digigit biar hidup lagi',
    'Mitos ketiban cicak pertanda bakal ditolak lagi',
    'Topi wisuda dipakai pas lagi belanja sayur di pasar',
    'Uang receh seratus perak yang lebih kuat daripada niat diet',
    'Kipas angin duduk berbunyi "nguuuung" penuh dendam',
    'Keheningan mendadak setelah salah kirim stiker ke grup keluarga',
  ].map((text, idx) => ({
    id: `cbw_a${idx + 1}`,
    kind: 'system' as const,
    text,
    packId: 'absurd_gelap' as const,
    packLabel: 'Absurd, Plot Twist & Horor Receh',
  })),
];

export const CUMA_BERCANDA_QUICK_PROMPTS_ID: string[] = [
  'Wkwk siapa nih yang nulis jawaban paling ngaco barusan?!',
  'Jangan lupa Golden Upvote (+3) cuma berlaku 1x per sesi lho!',
  'Ayo cepat lempar kartu biar semua kalimat kebuka di meja!',
  'Fix ini pasti kartu DIY karangan dia sendiri!',
  'Wah jangan-jangan yang barusan itu Kartu Acak Sistem?!',
  'Seru banget kalimat soal ronde ini, cocok abis!',
];

export function defaultCumaBercandaSettings(): CumaBercandaSettings {
  return {
    playMode: 'standar',
    allowGoldenUpvote: true,
    allowSystemGhost: false,
  };
}

export function sanitizeCumaBercandaSettings(
  raw?: Partial<CumaBercandaSettings> | null,
): CumaBercandaSettings {
  const playMode: CumaBercandaPlayMode =
    raw?.playMode === 'cepat' || raw?.playMode === 'gila' ? raw.playMode : 'standar';

  return {
    playMode,
    allowGoldenUpvote:
      typeof raw?.allowGoldenUpvote === 'boolean' ? raw.allowGoldenUpvote : true,
    allowSystemGhost:
      typeof raw?.allowSystemGhost === 'boolean' ? raw.allowSystemGhost : false,
  };
}

export function sanitizeDiyCustomText(raw: string): string {
  const collapsed = String(raw ?? '')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (collapsed.length < 2) {
    throw new Error('Isi kartu DIY minimal 2 karakter!');
  }
  if (collapsed.length > 60) {
    throw new Error('Isi kartu DIY maksimal 60 karakter!');
  }
  return collapsed;
}

export function sanitizeCustomBercandaPrompt(
  raw: Partial<CustomBercandaPrompt>,
  fallbackIndex = 0,
): CustomBercandaPrompt | null {
  const rawText = (raw.prompt ?? '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim();
  if (rawText.length < 8) return null;
  // Ensure single _____ blank exists cleanly
  const withBlank = rawText.includes('_____') ? rawText : `${rawText.replace(/\.+$/, '')} _____.`;
  const firstIdx = withBlank.indexOf('_____');
  const normalized =
    withBlank.slice(0, firstIdx + 5) +
    withBlank.slice(firstIdx + 5).replace(/_{3,}/g, '___');
  const prompt = normalized.slice(0, 140);
  const id = (raw.id ?? `cbp_custom_${fallbackIndex}_${Date.now()}`)
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 48);

  return {
    id: id || `cbp_custom_${fallbackIndex}`,
    prompt,
  };
}

export function sanitizeCustomBercandaCard(
  raw: Partial<CustomBercandaCard>,
  fallbackIndex = 0,
): CustomBercandaCard | null {
  const text = (raw.text ?? '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 60);
  if (text.length < 2) return null;
  const id = (raw.id ?? `cbw_custom_${fallbackIndex}_${Date.now()}`)
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 48);

  return {
    id: id || `cbw_custom_${fallbackIndex}`,
    text,
  };
}

export function createDiySlotCard(roundNumber: number, uid: string, slotIndex: number): BercandaAnswerCard {
  return {
    id: `diy_r${roundNumber}_${uid}_${slotIndex + 1}`,
    kind: 'diy',
    text: '',
    packId: 'diy',
    packLabel: 'Kartu Kosong (DIY)',
  };
}

export function splitPromptWithAnswer(
  promptText: string,
  answerText: string,
): BercandaCompletedSentenceParts {
  const idx = promptText.indexOf('_____');
  if (idx < 0) {
    return {
      before: `${promptText.trim()} `,
      blank: answerText,
      after: '',
    };
  }
  return {
    before: promptText.slice(0, idx),
    blank: answerText,
    after: promptText.slice(idx + 5),
  };
}

export function mergeBercandaPromptPool(
  enabledPacks: string[],
  customPrompts: CustomBercandaPrompt[] = [],
): BercandaPromptCard[] {
  const packSet = new Set(
    enabledPacks.length > 0 ? enabledPacks : ['tongkrongan', 'kantor_kampus'],
  );
  const builtIn = BUILTIN_BERCANDA_PROMPTS_ID.filter((card) => packSet.has(card.packId));
  const custom: BercandaPromptCard[] = customPrompts
    .map((c, idx) => sanitizeCustomBercandaPrompt(c, idx))
    .filter((c): c is CustomBercandaPrompt => Boolean(c))
    .map((c) => ({
      ...c,
      packId: 'custom',
      packLabel: 'Soal Kustom Host',
    }));

  const combined = [...builtIn, ...custom];
  return combined.length >= 6 ? combined : [...BUILTIN_BERCANDA_PROMPTS_ID, ...custom];
}

export function mergeBercandaWordPool(
  enabledPacks: string[],
  customCards: CustomBercandaCard[] = [],
): BercandaAnswerCard[] {
  const packSet = new Set(
    enabledPacks.length > 0 ? enabledPacks : ['tongkrongan', 'kantor_kampus'],
  );
  const builtIn = BUILTIN_BERCANDA_WORDS_ID.filter((card) => packSet.has(card.packId));
  const custom: BercandaAnswerCard[] = customCards
    .map((c, idx) => sanitizeCustomBercandaCard(c, idx))
    .filter((c): c is CustomBercandaCard => Boolean(c))
    .map((c) => ({
      id: c.id,
      kind: 'system',
      text: c.text,
      packId: 'custom',
      packLabel: 'Kata Kustom Host',
    }));

  const combined = [...builtIn, ...custom];
  return combined.length >= 20 ? combined : [...BUILTIN_BERCANDA_WORDS_ID, ...custom];
}
