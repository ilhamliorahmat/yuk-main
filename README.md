# Yuk Main — Indonesian Multiplayer Party Game Hub

> **Current Release:** `4.1.1.3` (`Version.Iteration.Build.Patch`)  
> **License:** PolyForm Noncommercial License 1.0.0 — Copyright © 2026 **Ilham Liorahmat**

[Read in English](#english) · [Baca dalam Bahasa Indonesia](#bahasa-indonesia)

---

<a id="english"></a>

## English

**Yuk Main** is an Indonesian-localized, mobile-first multiplayer party game hub built with **Next.js 15 (App Router)**, **React 19**, **Tailwind CSS v4**, and **PHP 8 + PDO MySQL** (optimized for InfinityFree / shared LAMP hosting).

It unites **10 Indonesian party games** under a modular catalog — **Game #1: Yang Bener Yang Mana**, **Game #2: Kata-Kata Hari Ini**, **Game #3: Satu Frekuensi**, **Game #4: Fakta Hari Ini**, **Game #5: Pelukis Gadungan**, **Game #6: Malam Siluman**, **Game #7: Ular Tangga RP**, **Game #8: Cuma Bercanda**, **Game #9: Meja Pembohong**, and **Game #10: Bos Kaki Lima** — featuring static export and PHP API deployment with strict server-side secret isolation.

### Key Features
- **Modular 10-Game Party Registry:** Extensible game catalog (`lib/games/registry.ts`), 2-column hub showcase (`YukMainHub.tsx`), and single-subscription `ActiveRoomContainer` routing rooms by `gameType`.
- **Game #1 — Yang Bener Yang Mana** (`spyfall` · 3–12 players): 26 curated Indonesian locations across 3 packs plus Host custom location & role builder, privacy shield role cards, and interactive deduction checklists.
- **Game #2 — Kata-Kata Hari Ini** (`kata_kata` · 3–12 players): True blind-spy secrecy (secret words on identical cards, zero `isSpy` leakage in `/secrets/{playerId}`), multi-spy support, elimination voting, and Last-Chance Guess.
- **Game #3 — Satu Frekuensi** (`satu_frekuensi` · 2–12 players): Telepathy spectrum dial (`0–100`), Host-paced endless turns, interactive 180° frequency dial, proximity scoring (`±4` / `±10` / `±16`), and custom spectrum builder.
- **Game #4 — Fakta Hari Ini** (`fakta_hari_ini` · 3–12 players): Sequential guesser rotation, 2-step announcement & parenthetical fact card sequence, random Pembawa Fakta with full Bluffer team awareness, and team-aligned scoring.
- **Game #5 — Pelukis Gadungan** (`pelukis_gadungan` · 3–12 players): Collaborative 1-stroke-per-turn shared canvas where citizens know the secret word while the Gadungan sees only the category.
- **Game #6 — Malam Siluman** (`malam_siluman` · 4–12 players): Moderator-free Werewolf social deduction with configurable roles and anti-tap silent night actions.
- **Game #7 — Ular Tangga RP** (`ular_tangga` · 2–12 players): Tabletop RPG snakes & ladders with 4 hero classes, secret bag items, scenario packs, monster duels, and an SVG sinuous path RPG board.
- **Game #8 — Cuma Bercanda** (`cuma_bercanda` · 2–12 players): Fill-in-the-blank sentence party game (`_____`) displayed across all screens, 3 playmodes, 1x mulligan, anonymous upvote voting, and 2-player system ghost entry.
- **Game #9 — Meja Pembohong** (`meja_pembohong` · 2–12 players): 5 illustrated custom card decks, luxury double-filigree card art, free-for-all accusations, and Cylinder 1/6 / Quick Score modes.
- **Game #10 — Bos Kaki Lima** (`bos_kaki_lima` · 2–8 players): 40-tile Indonesian street trading board game (`#1 CFD`, `22` upgradeable stalls, `#21 Monas Dana Patungan`, `#31 Satpol-PP`, `#11 Lapas`), long stick dice, special cube, Kartu Sakti, and Bid War auctions.
- **Session Platform (Across All 10 Games):**
  - **In-Room Game Switcher & QR Invite:** Switch between all 10 games without changing the 6-letter room code. Includes scannable QR codes for player join and *Layar Panggung*.
  - **Layar Panggung:** Read-only public TV/laptop stage view with zero secret leakage.
  - **Selective Numpang:** Pass-the-phone co-seat protocol with privacy curtains.
  - **BRB & Rekap Permainan:** Pause players via BRB and conclude sessions with XP scorecards, exportable PNG posters, and Best-of-3 Suit (Rock-Paper-Scissors) tiebreaker duels.
- **Installable PWA & Static PHP/MySQL Architecture:** PWA Service Worker, Web App Manifest, offline notice banner, and PHP 8 + PDO MySQL authoritative backend.

---

### Project Structure

```text
yuk-main/
├── .github/workflows/deploy-infinityfree.yml # CI/CD workflow
├── app/                                       # Next.js App Router (layout, page, 404)
├── components/                                # UI components & game views
├── database/mysql_schema.sql                  # MySQL 8+ / MariaDB schema
├── hooks/                                     # React hooks & room session sync
├── lib/                                       # Game engines, types, registry & platform services
├── public/                                    # PWA manifest, service worker, Apache .htaccess & PHP API backend
└── README.md                                  # Documentation & changelog
```

---

### Versioning System (`Version.Iteration.Build.Patch`)

Yuk Main uses a 4-segment versioning format: **`Version.Iteration.Build.Patch`**

| Segment | Meaning | When to Increment |
| :--- | :--- | :--- |
| **`Version`** | Major platform milestone | Fundamental system-wide architectural rewrites (e.g., Static Export + PHP/MySQL migration). |
| **`Iteration`** | Major feature milestone | Adding new party games or major non-fundamental system features. |
| **`Build`** | Revamp milestone | Major visual, UX, or gameplay revamps (e.g., 3D board & pawn overhaul, Dual-Plane HUD). |
| **`Patch`** | Maintenance patch | Minor updates, functions, bug fixes, and documentation refinements. |

#### Changelog
- **`4.1.1.3`** — Bos Kaki Lima consensual two-party trade (`proposeBosTrade` / `respondBosTrade`), portaled trade modal & collapsible trade offer card fix, and PHP/viewport edge-case hardening.
- **`4.1.1.2`** — Simplified bilingual README split and `Version.Iteration.Build.Patch` adoption.
- **`4.1.1.1`** — Bos Kaki Lima Brave-safe Dual-Plane in-board HUD & multi-bounce dice toss fix.
- **`4.1.1.0`** — Bos Kaki Lima 3D/2D board, 6 selectable hawker pawns & goofy hop revamp.
- **`4.1.0.1`** — Zero-tolerance AI slop & unnecessary emoji cleanup.
- **`4.1.0.0`** — Launched Game #10: Bos Kaki Lima & game category grouping.
- **`4.0.0.0`** — Fundamental migration to PHP 8 + PDO MySQL authoritative backend & Online-only streamlining.
- **`3.2.2.0`** — Meja Pembohong 5-deck illustrated card & free-for-all accusation overhaul.
- **`3.2.1.0`** — Cuma Bercanda single-blank & 210-card deck rework.
- **`3.2.0.0`** — Launched Game #9: Meja Pembohong.
- **`3.1.0.0`** — Launched Pelukis Gadungan, Malam Siluman, Ular Tangga RP, & Cuma Bercanda.
- **`3.0.0.0`** — Offline-first PWA & zero-internet WebRTC LAN platform + Hub intro revamp.
- **`2.2.0.0`** — Session platform: Game Switcher, QR Invite, Layar Panggung, Numpang, BRB, & Rekap Permainan + Suit Duel.
- **`2.1.0.0`** — Dual-game expansion: Satu Frekuensi & Fakta Hari Ini.
- **`2.0.0.0`** — 100% client-side Game Master architecture shift + Kata-Kata Hari Ini.
- **`1.1.0.0`** — InfinityFree static export pipeline & GitHub Actions FTPS deploy.
- **`1.0.0.0`** — Initial Yuk Main launch & Yang Bener Yang Mana.

---

### License

[PolyForm Noncommercial License 1.0.0](./LICENSE) — Copyright © 2026 **Ilham Liorahmat**. Personal, educational, and non-commercial use permitted. Commercial monetization prohibited without written permission.

---

<a id="bahasa-indonesia"></a>

## Bahasa Indonesia

**Yuk Main** adalah platform hub permainan pesta multipemain berbahasa Indonesia (*mobile-first*) yang dibangun dengan **Next.js 15 (App Router)**, **React 19**, **Tailwind CSS v4**, serta **PHP 8 + PDO MySQL** (dioptimalkan untuk InfinityFree / shared hosting).

Platform ini menyatukan **10 permainan pesta Indonesia** dalam satu hub modular — **Game #1: Yang Bener Yang Mana**, **Game #2: Kata-Kata Hari Ini**, **Game #3: Satu Frekuensi**, **Game #4: Fakta Hari Ini**, **Game #5: Pelukis Gadungan**, **Game #6: Malam Siluman**, **Game #7: Ular Tangga RP**, **Game #8: Cuma Bercanda**, **Game #9: Meja Pembohong**, dan **Game #10: Bos Kaki Lima** — dengan ekspor statis dan API PHP dengan isolasi rahasia ketat di sisi server.

### Fitur Utama
- **Registri Modular 10 Game:** Katalog game (`lib/games/registry.ts`), etalase grid 2 kolom (`YukMainHub.tsx`), dan `ActiveRoomContainer` yang merutekan ruang permainan berdasarkan `gameType`.
- **Game #1 — Yang Bener Yang Mana** (`spyfall` · 3–12 pemain): 26 lokasi Indonesia pilihan dalam 3 paket, pembuat lokasi & peran kustom Host, kartu identitas privasi, dan centang deduksi.
- **Game #2 — Kata-Kata Hari Ini** (`kata_kata` · 3–12 pemain): Penyusup buta sejati (tanpa kebocoran `isSpy` di `/secrets/{playerId}`), multi-spy, voting eliminasi, dan tebakan Kesempatan Terakhir.
- **Game #3 — Satu Frekuensi** (`satu_frekuensi` · 2–12 pemain): Dial spektrum telepati (`0–100`), putaran tanpa timer kendali Host, dial frekuensi 180° interaktif, skor proksimitas (`±4` / `±10` / `±16`), dan pembuat spektrum kustom.
- **Game #4 — Fakta Hari Ini** (`fakta_hari_ini` · 3–12 pemain): Rotasi penebak berurutan, kartu fakta berkurung 2 tahap, Pembawa Fakta acak dengan kesadaran tim Bluffer penuh, dan skor berbasis tim.
- **Game #5 — Pelukis Gadungan** (`pelukis_gadungan` · 3–12 pemain): Kanvas bersama 1 garis per giliran; Warga tahu kata rahasia sedangkan Gadungan hanya melihat tema umum.
- **Game #6 — Malam Siluman** (`malam_siluman` · 4–12 pemain): Werewolf tanpa moderator dengan peran opsional lengkap dan aksi malam anti-ketahuan.
- **Game #7 — Ular Tangga RP** (`ular_tangga` · 2–12 pemain): Ular tangga RPG meja dengan 4 kelas hero, item tas rahasia, paket skenario, duel monster, dan papan jalur SVG 10×10.
- **Game #8 — Cuma Bercanda** (`cuma_bercanda` · 2–12 pemain): Kalimat rumpang (`_____`) serempak di semua layar, 3 mode main, 1x mulligan, voting upvote anonim, dan hantu sistem 2 pemain.
- **Game #9 — Meja Pembohong** (`meja_pembohong` · 2–12 pemain): 5 dek berilustrasi, desain kartu mewah double-filigree, tuduhan bebas, serta mode Silinder 1/6 dan Skor Cepat.
- **Game #10 — Bos Kaki Lima** (`bos_kaki_lima` · 2–8 pemain): Papan monopoli kuliner Nusantara 40 petak (`#1 CFD`, `22` lapak, `#21 Monas Dana Patungan`, `#31 Satpol-PP`, `#11 Lapas`), dadu batang, dadu spesial, Kartu Sakti, dan lelang Bid War.
- **Platform Sesi (Berlaku di Seluruh 10 Game):**
  - **Ganti Game & QR Undangan:** Pindah antar 10 game tanpa ganti kode ruang. Dilengkapi QR Code untuk gabung pemain dan *Layar Panggung*.
  - **Layar Panggung:** Tampilan panggung publik khusus TV/laptop bebas rahasia.
  - **Numpang Selektif:** Berbagi HP dengan tirai privasi penuh.
  - **BRB & Rekap Permainan:** Istirahat via BRB dan penutupan sesi dengan rekap XP, poster PNG, serta duel Suit (Batu–Gunting–Kertas) Best-of-3.
- **PWA Siap Pasang & Arsitektur PHP/MySQL:** Service Worker PWA, Web App Manifest, offline banner, dan backend otoritatif PHP 8 + PDO MySQL.

---

### Struktur Proyek

```text
yuk-main/
├── .github/workflows/deploy-infinityfree.yml # Alur CI/CD GitHub Actions
├── app/                                       # Routing Next.js App Router
├── components/                                # Komponen UI & tampilan game
├── database/mysql_schema.sql                  # Skema database MySQL 8+ / MariaDB
├── hooks/                                     # Hook React & sinkronisasi ruang
├── lib/                                       # Mesin game, tipe, registri & layanan platform
├── public/                                    # PWA manifest, service worker, .htaccess Apache & API PHP
└── README.md                                  # Dokumentasi & riwayat versi
```

---

### Sistem Penomoran Versi (`Version.Iteration.Build.Patch`)

Yuk Main menggunakan format 4 bagian: **`Version.Iteration.Build.Patch`**

| Bagian | Arti | Kapan Dinaikkan |
| :--- | :--- | :--- |
| **`Version`** | Tonggak besar platform | Perubahan arsitektur sistem secara mendasar (mis. migrasi Static Export + PHP/MySQL). |
| **`Iteration`** | Tonggak fitur besar | Penambahan game baru atau fitur non-fundamental berskala besar. |
| **`Build`** | Tonggak perombakan | Perombakan visual, UX, atau gameplay besar (mis. papan 3D Bos Kaki Lima & HUD Dual-Plane). |
| **`Patch`** | Perbaikan pemeliharaan | Pembaruan kecil, fungsi, perbaikan bug, dan penyempurnaan dokumentasi. |

#### Riwayat Pembaruan (Changelog)
- **`4.1.1.3`** — Sistem dagang konsensual dua pihak Bos Kaki Lima (`proposeBosTrade` / `respondBosTrade`), perbaikan portal modal dagang & kartu tawaran yang bisa ditutup/diminimalkan, serta penguatan skenario keluar & viewport.
- **`4.1.1.2`** — Penyederhanaan pemisahan README dwibahasa & adopsi format `Version.Iteration.Build.Patch`.
- **`4.1.1.1`** — Perbaikan tombol dadu & HUD in-board Dual-Plane Bos Kaki Lima yang aman di browser Brave.
- **`4.1.1.0`** — Perombakan papan 3D/2D Bos Kaki Lima, 6 pion kustom & animasi lompat konyol.
- **`4.1.0.1`** — Pembersihan total AI slop & emoji yang tidak diperlukan.
- **`4.1.0.0`** — Peluncuran Game #10: Bos Kaki Lima & pengelompokan kategori game.
- **`4.0.0.0`** — Migrasi mendasar ke backend otoritatif PHP 8 + PDO MySQL & penyederhanaan Online-only.
- **`3.2.2.0`** — Pembaruan besar Meja Pembohong (5 dek berilustrasi & tuduhan bebas).
- **`3.2.1.0`** — Perombakan Cuma Bercanda kalimat rumpang & 210 kartu.
- **`3.2.0.0`** — Peluncuran Game #9: Meja Pembohong.
- **`3.1.0.0`** — Peluncuran Pelukis Gadungan, Malam Siluman, Ular Tangga RP, & Cuma Bercanda.
- **`3.0.0.0`** — PWA offline-first & platform LAN WebRTC tanpa internet + perombakan Hub.
- **`2.2.0.0`** — Platform sesi: Ganti Game, QR Undangan, Layar Panggung, Numpang, BRB, & Rekap Permainan + Duel Suit.
- **`2.1.0.0`** — Ekspansi dua game: Satu Frekuensi & Fakta Hari Ini.
- **`2.0.0.0`** — Migrasi arsitektur Game Master sisi klien 100% & Kata-Kata Hari Ini.
- **`1.1.0.0`** — Alur ekspor statis InfinityFree & deploy FTPS GitHub Actions.
- **`1.0.0.0`** — Peluncuran perdana Yuk Main & Yang Bener Yang Mana.

---

### Lisensi

[PolyForm Noncommercial License 1.0.0](./LICENSE) — Hak Cipta © 2026 **Ilham Liorahmat**. Penggunaan pribadi, edukasi, dan non-komersial diizinkan. Monetisasi komersial dilarang tanpa izin tertulis.
