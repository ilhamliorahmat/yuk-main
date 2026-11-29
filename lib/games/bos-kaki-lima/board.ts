import type { BosDistrictColor, BosSceneCardDef, BosTileDef } from '../types';

export const BOS_STARTING_CASH = 12_000_000;
export const BOS_CFD_BONUS = 2_000_000;
export const BOS_SATPOL_FINE = 500_000;
export const BOS_LAPAS_BAIL = 1_500_000;

export const BOS_UPGRADE_LABELS = [
  'Tenda Sederhana',
  'Gerobak Lampu',
  'Warung Tenda',
  'Ruko Kaki Lima',
  'Pusat Kuliner',
] as const;

export const BOS_DISTRICT_META: Record<
  BosDistrictColor,
  { label: string; headerBg: string; borderHex: string; badgeText: string }
> = {
  brown: {
    label: 'Jakarta Pusat',
    headerBg: '#78350F',
    borderHex: '#B45309',
    badgeText: '#FDE68A',
  },
  light_blue: {
    label: 'Yogyakarta',
    headerBg: '#0369A1',
    borderHex: '#38BDF8',
    badgeText: '#E0F2FE',
  },
  magenta: {
    label: 'Bandung',
    headerBg: '#9D174D',
    borderHex: '#F472B6',
    badgeText: '#FCE7F3',
  },
  orange: {
    label: 'Surabaya',
    headerBg: '#C2410C',
    borderHex: '#FB923C',
    badgeText: '#FFEDD5',
  },
  red: {
    label: 'Semarang',
    headerBg: '#B91C1C',
    borderHex: '#F87171',
    badgeText: '#FEE2E2',
  },
  yellow: {
    label: 'Makassar',
    headerBg: '#A16207',
    borderHex: '#FACC15',
    badgeText: '#FEF9C3',
  },
  green: {
    label: 'Medan',
    headerBg: '#047857',
    borderHex: '#34D399',
    badgeText: '#D1FAE5',
  },
  navy: {
    label: 'Jakarta Selatan',
    headerBg: '#1E3A8A',
    borderHex: '#60A5FA',
    badgeText: '#DBEAFE',
  },
};

function makeStall(
  index: number,
  name: string,
  city: string,
  district: BosDistrictColor,
  price: number,
  baseRent: number,
  upgradeCost: number,
): BosTileDef {
  return {
    index,
    number: index + 1,
    name,
    city,
    kind: 'stall',
    district,
    districtLabel: BOS_DISTRICT_META[district].label,
    price,
    baseRent,
    upgradeCost,
    rentsByLevel: [
      baseRent,
      baseRent * 3,
      baseRent * 7,
      baseRent * 14,
      baseRent * 22,
    ],
  };
}

export const BOS_BOARD_TILES: BosTileDef[] = [
  {
    index: 0,
    number: 1,
    name: 'CFD Bundaran HI',
    city: 'Jakarta Pusat',
    kind: 'cfd',
  },
  makeStall(1, 'Martabak Pecenongan', 'Jakarta Pusat', 'brown', 600_000, 60_000, 500_000),
  { index: 2, number: 3, name: 'Kartu Nasib', city: 'Nusantara', kind: 'nasib' },
  makeStall(3, 'Kue Cubit Pasar Baru', 'Jakarta Pusat', 'brown', 600_000, 80_000, 500_000),
  {
    index: 4,
    number: 5,
    name: 'Kena Palak Preman',
    city: 'Tanah Abang',
    kind: 'kena_palak',
    taxAmount: 1_000_000,
  },
  {
    index: 5,
    number: 6,
    name: 'Stasiun Pasar Senen',
    city: 'Jakarta Pusat',
    kind: 'transport',
    price: 2_000_000,
    baseRent: 250_000,
  },
  makeStall(6, 'Angkringan Tugu', 'Yogyakarta', 'light_blue', 1_000_000, 100_000, 500_000),
  { index: 7, number: 8, name: 'Kartu Rejeki', city: 'Nusantara', kind: 'rejeki' },
  makeStall(8, 'Gudeg Wijilan', 'Yogyakarta', 'light_blue', 1_000_000, 100_000, 500_000),
  makeStall(9, 'Bakpia Alun-Alun', 'Yogyakarta', 'light_blue', 1_200_000, 120_000, 500_000),
  {
    index: 10,
    number: 11,
    name: 'Lapas',
    city: 'Nusakambangan',
    kind: 'lapas',
  },
  makeStall(11, 'Batagor Simpang Dago', 'Bandung', 'magenta', 1_400_000, 140_000, 1_000_000),
  {
    index: 12,
    number: 13,
    name: 'Pajak Penghasilan',
    city: 'Bandung',
    kind: 'pajak_penghasilan',
  },
  makeStall(13, 'Seblak Jalan Braga', 'Bandung', 'magenta', 1_400_000, 140_000, 1_000_000),
  makeStall(14, 'Cilok Alun-Alun', 'Bandung', 'magenta', 1_600_000, 160_000, 1_000_000),
  {
    index: 15,
    number: 16,
    name: 'Stasiun Tugu',
    city: 'Yogyakarta',
    kind: 'transport',
    price: 2_000_000,
    baseRent: 250_000,
  },
  makeStall(16, 'Tahu Tek Tunjungan', 'Surabaya', 'orange', 1_800_000, 180_000, 1_000_000),
  { index: 17, number: 18, name: 'Kartu Nasib', city: 'Nusantara', kind: 'nasib' },
  makeStall(18, 'Sate Klopo Ondomohen', 'Surabaya', 'orange', 1_800_000, 180_000, 1_000_000),
  makeStall(19, 'Lontong Balap Atom', 'Surabaya', 'orange', 2_000_000, 200_000, 1_000_000),
  {
    index: 20,
    number: 21,
    name: 'Parkir Gratis Monas',
    city: 'Jakarta Pusat',
    kind: 'parkir_gratis',
  },
  makeStall(21, 'Lumpia Gang Lombok', 'Semarang', 'red', 2_200_000, 220_000, 1_500_000),
  { index: 22, number: 23, name: 'Kartu Rejeki', city: 'Nusantara', kind: 'rejeki' },
  makeStall(23, 'Tahu Gimbal Simpang 5', 'Semarang', 'red', 2_200_000, 220_000, 1_500_000),
  makeStall(24, 'Wingko Kota Lama', 'Semarang', 'red', 2_400_000, 240_000, 1_500_000),
  {
    index: 25,
    number: 26,
    name: 'Terminal Leuwi Panjang',
    city: 'Bandung',
    kind: 'transport',
    price: 2_000_000,
    baseRent: 250_000,
  },
  makeStall(26, 'Pisang Epe Losari', 'Makassar', 'yellow', 2_600_000, 260_000, 1_500_000),
  makeStall(27, 'Coto Makassar Gagak', 'Makassar', 'yellow', 2_600_000, 260_000, 1_500_000),
  {
    index: 28,
    number: 29,
    name: 'Pajak Penghasilan',
    city: 'Makassar',
    kind: 'pajak_penghasilan',
  },
  makeStall(29, 'Es Pisang Ijo Somba', 'Makassar', 'yellow', 2_800_000, 280_000, 1_500_000),
  {
    index: 30,
    number: 31,
    name: 'Ketangkep Satpol-PP',
    city: 'Pos Penertiban',
    kind: 'satpol_pp',
  },
  makeStall(31, 'Mie Aceh Kesawan', 'Medan', 'green', 3_000_000, 300_000, 2_000_000),
  makeStall(32, 'Bihun Bebek Kumango', 'Medan', 'green', 3_000_000, 300_000, 2_000_000),
  { index: 33, number: 34, name: 'Kartu Nasib', city: 'Nusantara', kind: 'nasib' },
  makeStall(34, 'Durian Iskandar Muda', 'Medan', 'green', 3_200_000, 320_000, 2_000_000),
  {
    index: 35,
    number: 36,
    name: 'Pelabuhan Tanjung Perak',
    city: 'Surabaya',
    kind: 'transport',
    price: 2_000_000,
    baseRent: 250_000,
  },
  { index: 36, number: 37, name: 'Kartu Rejeki', city: 'Nusantara', kind: 'rejeki' },
  makeStall(37, 'Gultik Blok M Plaza', 'Jakarta Selatan', 'navy', 3_500_000, 360_000, 2_000_000),
  {
    index: 38,
    number: 39,
    name: 'Kena Palak Oknum',
    city: 'Jakarta Selatan',
    kind: 'kena_palak',
    taxAmount: 1_500_000,
  },
  makeStall(39, 'Sate Taichan Senayan', 'Jakarta Selatan', 'navy', 4_000_000, 420_000, 2_000_000),
];

export const BOS_STALL_INDICES: number[] = BOS_BOARD_TILES.filter(
  (t) => t.kind === 'stall',
).map((t) => t.index);

export const BOS_TRANSPORT_INDICES: number[] = BOS_BOARD_TILES.filter(
  (t) => t.kind === 'transport',
).map((t) => t.index);

export const BOS_DISTRICT_TILE_INDICES: Record<BosDistrictColor, number[]> = {
  brown: [1, 3],
  light_blue: [6, 8, 9],
  magenta: [11, 13, 14],
  orange: [16, 18, 19],
  red: [21, 23, 24],
  yellow: [26, 27, 29],
  green: [31, 32, 34],
  navy: [37, 39],
};

// Each deck = 20 cards: 2x ketangkep_satpol (10%), 1x masuk_lapas (5%), 1x cucu_presiden, 1x tahanan_rumah + 15 thematic events
export const BOS_NASIB_DECK: BosSceneCardDef[] = [
  {
    id: 'nasib_satpol_1',
    deck: 'nasib',
    title: 'Razia Trotoar Dadakan!',
    description: 'Lapak kamu kedapatan makan bahu jalan. Langsung Ketangkep Satpol-PP di petak #31!',
    effect: 'ketangkep_satpol',
  },
  {
    id: 'nasib_satpol_2',
    deck: 'nasib',
    title: 'Gerobak Parkir Sembarangan!',
    description: 'Petugas patroli menertibkan gerobakmu. Masuk penahanan Satpol-PP di #31!',
    effect: 'ketangkep_satpol',
  },
  {
    id: 'nasib_lapas_1',
    deck: 'nasib',
    title: 'Kasus Segel Palsu!',
    description: 'Ketahuan memakai izin usaha kadaluarsa ganda. Langsung masuk Lapas (#11)!',
    effect: 'masuk_lapas',
  },
  {
    id: 'nasib_cucu_1',
    deck: 'nasib',
    title: 'Kartu Sakti: Cucu Presiden',
    description:
      'Kartu sakti! Bebas pasif dari Satpol-PP (reset hitungan) & potong hukuman Lapas jadi 2 Tahun, atau pakai untuk langsung keluar Lapas.',
    effect: 'cucu_presiden',
  },
  {
    id: 'nasib_tahanan_1',
    deck: 'nasib',
    title: 'Kartu Sakti: Tahanan Rumah',
    description:
      'Kartu sakti khusus Lapas! Keluar bersyarat mulai Tahun depan dengan penalti -3 langkah, 50% sewa ke Dana Patungan, & tanpa bonus CFD.',
    effect: 'tahanan_rumah',
  },
  {
    id: 'nasib_1',
    deck: 'nasib',
    title: 'Hujan Badai Sore',
    description: 'Dagangan sepi dan tenda bocor. Bayar biaya perbaikan Rp 600.000 ke Dana Patungan.',
    effect: 'cash_pay_pot',
    amount: 600_000,
  },
  {
    id: 'nasib_2',
    deck: 'nasib',
    title: 'Viral Review Food Vlogger!',
    description: 'Antrean pembeli mengular! Terima pemasukan bersih Rp 1.500.000.',
    effect: 'cash_gain',
    amount: 1_500_000,
  },
  {
    id: 'nasib_3',
    deck: 'nasib',
    title: 'Gas Elpiji Naik Mendadak',
    description: 'Biaya dapur membengkak. Setor Rp 800.000 ke Dana Patungan.',
    effect: 'cash_pay_pot',
    amount: 800_000,
  },
  {
    id: 'nasib_4',
    deck: 'nasib',
    title: 'Tebeng Truk Sayur Malam',
    description: 'Kamu ikut nebeng gerobak melaju 4 petak ke depan!',
    effect: 'step_delta',
    steps: 4,
  },
  {
    id: 'nasib_5',
    deck: 'nasib',
    title: 'Salah Belok Masuk Gang Buntu',
    description: 'Putar balik mundur 3 petak (tanpa bonus CFD).',
    effect: 'step_delta',
    steps: -3,
  },
  {
    id: 'nasib_6',
    deck: 'nasib',
    title: 'Undangan Bazar CFD Bundaran HI',
    description: 'Meluncur langsung ke CFD Bundaran HI (#1)!',
    effect: 'warp_cfd',
  },
  {
    id: 'nasib_7',
    deck: 'nasib',
    title: 'Pesanan Katering Kantor',
    description: 'Borongan makan siang untuk satu gedung! Terima Rp 1.200.000.',
    effect: 'cash_gain',
    amount: 1_200_000,
  },
  {
    id: 'nasib_8',
    deck: 'nasib',
    title: 'Iuran Kebersihan Pasar',
    description: 'Bayar kas kebersihan lingkungan Rp 400.000 ke Dana Patungan.',
    effect: 'cash_pay_pot',
    amount: 400_000,
  },
  {
    id: 'nasib_9',
    deck: 'nasib',
    title: 'Kompor Mleduk Ringan',
    description: 'Ganti regulator & wajan baru seharga Rp 700.000 ke Dana Patungan.',
    effect: 'cash_pay_pot',
    amount: 700_000,
  },
  {
    id: 'nasib_10',
    deck: 'nasib',
    title: 'Bonus Ulasan Bintang 5',
    description: 'Aplikasi ojol memberi insentif merchant Rp 900.000.',
    effect: 'cash_gain',
    amount: 900_000,
  },
  {
    id: 'nasib_11',
    deck: 'nasib',
    title: 'Traktiran Pelanggan Royal',
    description: 'Setiap pemain lain membeli jajanan darimu Rp 250.000!',
    effect: 'collect_all_players',
    amount: 250_000,
  },
  {
    id: 'nasib_12',
    deck: 'nasib',
    title: 'Maju Kejar Pembeli Rombongan',
    description: 'Dorong gerobak cepat maju 2 petak!',
    effect: 'step_delta',
    steps: 2,
  },
  {
    id: 'nasib_13',
    deck: 'nasib',
    title: 'Denda Kebisingan Speaker',
    description: 'Setel musik terlalu keras malam-malam. Bayar Rp 500.000 ke Dana Patungan.',
    effect: 'cash_pay_pot',
    amount: 500_000,
  },
  {
    id: 'nasib_14',
    deck: 'nasib',
    title: 'Ban Gerobak Bocor',
    description: 'Harus nyeret mundur cari tukang tambal ban 2 petak.',
    effect: 'step_delta',
    steps: -2,
  },
  {
    id: 'nasib_15',
    deck: 'nasib',
    title: 'Promo Akhir Pekan Ludes',
    description: 'Stok habis sebelum tengah malam! Terima Rp 1.100.000.',
    effect: 'cash_gain',
    amount: 1_100_000,
  },
];

export const BOS_REJEKI_DECK: BosSceneCardDef[] = [
  {
    id: 'rejeki_satpol_1',
    deck: 'rejeki',
    title: 'Salah Lapak Zona Merah!',
    description: 'Ternyata area ramai ini zona larangan dagang. Ketangkep Satpol-PP di #31!',
    effect: 'ketangkep_satpol',
  },
  {
    id: 'rejeki_satpol_2',
    deck: 'rejeki',
    title: 'Laporan Warga Soal Parkir!',
    description: 'Motor pembeli menutup jalan komplek. Ditahan Satpol-PP di #31!',
    effect: 'ketangkep_satpol',
  },
  {
    id: 'rejeki_lapas_1',
    deck: 'rejeki',
    title: 'Audit Pajak Bermasalah!',
    description: 'Pembukuan lapak ditemukan janggal. Langsung masuk Lapas (#11)!',
    effect: 'masuk_lapas',
  },
  {
    id: 'rejeki_cucu_1',
    deck: 'rejeki',
    title: 'Kartu Sakti: Cucu Presiden',
    description:
      'Kartu sakti! Kebal pasif Satpol-PP (reset hitungan) & hukuman Lapas turun ke 2 Tahun, atau pakai sebagai tiket bebas Lapas.',
    effect: 'cucu_presiden',
  },
  {
    id: 'rejeki_tahanan_1',
    deck: 'rejeki',
    title: 'Kartu Sakti: Tahanan Rumah',
    description:
      'Kartu sakti khusus Lapas! Bebas bersyarat mulai Tahun depan dengan -3 langkah, 50% sewa ke Dana Patungan, & tanpa CFD.',
    effect: 'tahanan_rumah',
  },
  {
    id: 'rejeki_1',
    deck: 'rejeki',
    title: 'Festival Kuliner Nusantara',
    description: 'Terpilih jadi tenant unggulan! Terima hibah promosi Rp 2.000.000.',
    effect: 'cash_gain',
    amount: 2_000_000,
  },
  {
    id: 'rejeki_2',
    deck: 'rejeki',
    title: 'Cashback Kulakan Bahan Baku',
    description: 'Belanja grosir dapat potongan besar. Terima Rp 1.000.000.',
    effect: 'cash_gain',
    amount: 1_000_000,
  },
  {
    id: 'rejeki_3',
    deck: 'rejeki',
    title: 'Orderan Ulang Tahun',
    description: 'Semua pemain lain patungan traktir dari lapakmu Rp 300.000 per orang!',
    effect: 'collect_all_players',
    amount: 300_000,
  },
  {
    id: 'rejeki_4',
    deck: 'rejeki',
    title: 'Dana Pembinaan UMKM Cair',
    description: 'Subsidi peralatan masak masuk rekening sebesar Rp 1.400.000.',
    effect: 'cash_gain',
    amount: 1_400_000,
  },
  {
    id: 'rejeki_5',
    deck: 'rejeki',
    title: 'Sumbangan Pos Ronda Kampung',
    description: 'Ikut nyumbang lampu jalan malam sebesar Rp 500.000 ke Dana Patungan.',
    effect: 'cash_pay_pot',
    amount: 500_000,
  },
  {
    id: 'rejeki_6',
    deck: 'rejeki',
    title: 'Meluncur ke CFD Bundaran HI',
    description: 'Jadwal pagi langsung penuh! Pindah ke CFD Bundaran HI (#1).',
    effect: 'warp_cfd',
  },
  {
    id: 'rejeki_7',
    deck: 'rejeki',
    title: 'Menang Lomba Sambal Terpedas',
    description: 'Juara 1 festival daerah! Hadiah uang tunai Rp 1.600.000.',
    effect: 'cash_gain',
    amount: 1_600_000,
  },
  {
    id: 'rejeki_8',
    deck: 'rejeki',
    title: 'Kembalian Salah Hitung',
    description: 'Harus mengembalikan selisih kas Rp 450.000 ke Dana Patungan.',
    effect: 'cash_pay_pot',
    amount: 450_000,
  },
  {
    id: 'rejeki_9',
    deck: 'rejeki',
    title: 'Maju 3 Petak Cari Keramaian',
    description: 'Geser gerobak maju 3 petak mengejar jam pulang kerja!',
    effect: 'step_delta',
    steps: 3,
  },
  {
    id: 'rejeki_10',
    deck: 'rejeki',
    title: 'Diliput TV Kuliner Malam',
    description: 'Tayangan prime time bikin omzet melonjak Rp 1.800.000.',
    effect: 'cash_gain',
    amount: 1_800_000,
  },
  {
    id: 'rejeki_11',
    deck: 'rejeki',
    title: 'Bantu Gerobak Teman',
    description: 'Mundur 1 petak bantu dorong lapak tetangga.',
    effect: 'step_delta',
    steps: -1,
  },
  {
    id: 'rejeki_12',
    deck: 'rejeki',
    title: 'Donasi Komunitas Malam Minggu',
    description: 'Setor Rp 650.000 ke Dana Patungan komunitas.',
    effect: 'cash_pay_pot',
    amount: 650_000,
  },
  {
    id: 'rejeki_13',
    deck: 'rejeki',
    title: 'Rejeki Anak Rantau',
    description: 'Kiriman modal tambahan dari keluarga Rp 1.250.000.',
    effect: 'cash_gain',
    amount: 1_250_000,
  },
  {
    id: 'rejeki_14',
    deck: 'rejeki',
    title: 'Minyak Goreng Tumpah',
    description: 'Ganti stok dadakan seharga Rp 550.000 ke Dana Patungan.',
    effect: 'cash_pay_pot',
    amount: 550_000,
  },
  {
    id: 'rejeki_15',
    deck: 'rejeki',
    title: 'Pelanggan Borong Oleh-Oleh',
    description: 'Rombongan wisata belanja besar! Terima Rp 1.500.000.',
    effect: 'cash_gain',
    amount: 1_500_000,
  },
];

export const BOS_SCENE_CARD_BY_ID: Record<string, BosSceneCardDef> = Object.fromEntries(
  [...BOS_NASIB_DECK, ...BOS_REJEKI_DECK].map((c) => [c.id, c]),
);

export function formatRupiahShort(amount: number): string {
  const abs = Math.abs(Math.round(amount));
  const sign = amount < 0 ? '-' : '';
  if (abs >= 1_000_000) {
    const jt = abs / 1_000_000;
    const text = Number.isInteger(jt) ? String(jt) : jt.toFixed(1).replace(/\.0$/, '');
    return `${sign}Rp ${text} Jt`;
  }
  if (abs >= 1_000) {
    return `${sign}Rp ${Math.round(abs / 1_000)} Rb`;
  }
  return `${sign}Rp ${abs}`;
}

export function formatRupiahFull(amount: number): string {
  const sign = amount < 0 ? '-' : '';
  const abs = Math.abs(Math.round(amount));
  return `${sign}Rp ${abs.toLocaleString('id-ID')}`;
}
