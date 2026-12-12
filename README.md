# Yuk Main: Indonesian Multiplayer Party Game Hub

> **Current Release:** `4.5.0.0` (`Version.Iteration.Build.Patch`) · **Android APK:** `1.3.4`  
> **License:** PolyForm Noncommercial License 1.0.0 · Copyright © 2026 **Ilham Liorahmat**

[Read in English](#english) · [Baca dalam Bahasa Indonesia](#bahasa-indonesia)

---

<a id="english"></a>

## English

**Yuk Main** is an Indonesian-localized, mobile-first multiplayer party game hub built with **Next.js 15 (App Router)**, **React 19**, **Tailwind CSS v4**, and **PHP 8 + PDO MySQL** (optimized for InfinityFree / shared LAMP hosting), paired with a 100% native **Android Offline Wi-Fi Host & Client** app (`yuk-main.apk`) for zero-internet local gatherings.

It unites **11 Indonesian party games** in one cohesive platform (**Game #1: Yang Bener Yang Mana**, **Game #2: Kata-Kata Hari Ini**, **Game #3: Satu Frekuensi**, **Game #4: Fakta Hari Ini**, **Game #5: Pelukis Gadungan**, **Game #6: Malam Siluman**, **Game #7: Ular Tangga RP**, **Game #8: Cuma Bercanda**, **Game #9: Meja Pembohong**, **Game #10: Bos Kaki Lima**, and **Game #11: Serikat Dagang**) wrapped in a unified **Editorial Tabletop** & **Nocturne** dual-theme aesthetic (`#F5EDF0`, `#D1CCDC`, `#3D2C2E`, `#424C55`, `#886F68`) with strict server-side secret isolation.

### Key Features
- **Modular 11-Game Party Registry:** Extensible game catalog (`lib/games/registry.ts`), responsive 2-column hub showcase (`YukMainHub.tsx`), and single-subscription `ActiveRoomContainer` routing rooms by `gameType`.
- **Game #1: Yang Bener Yang Mana** (`spyfall` · 3 to 12 players): 26 curated Indonesian locations across 3 packs plus Host custom location & role builder, privacy shield role cards, and interactive deduction checklists.
- **Game #2: Kata-Kata Hari Ini** (`kata_kata` · 3 to 12 players): True blind-spy secrecy (secret words on identical cards, zero `isSpy` leakage in `/secrets/{playerId}`), multi-spy support, elimination voting, and Last-Chance Guess.
- **Game #3: Satu Frekuensi** (`satu_frekuensi` · 2 to 12 players): Telepathy spectrum dial (`0 to 100`), Penerawang-paced endless turns (with Host fallback only if the Penerawang leaves), interactive 180-degree frequency dial, proximity scoring (`±4` / `±10` / `±16`), and custom spectrum builder.
- **Game #4: Fakta Hari Ini** (`fakta_hari_ini` · 3 to 12 players): Sequential guesser rotation, 2-step announcement & parenthetical fact card sequence, random Pembawa Fakta with full Bluffer team awareness, and team-aligned scoring.
- **Game #5: Pelukis Gadungan** (`pelukis_gadungan` · 3 to 12 players): Collaborative 1-stroke-per-turn shared canvas where citizens know the secret word while the Gadungan sees only the category.
- **Game #6: Malam Siluman** (`malam_siluman` · 4 to 12 players): Moderator-free Werewolf social deduction with configurable roles and anti-tap silent night actions.
- **Game #7: Ular Tangga RP** (`ular_tangga` · 2 to 12 players): Tabletop RPG snakes & ladders with 4 hero classes, secret bag items, scenario packs, monster duels, and a sinuous 10x10 RPG board.
- **Game #8: Cuma Bercanda** (`cuma_bercanda` · 2 to 12 players): Fill-in-the-blank sentence party game (`_____`) synchronized across all screens, 3 playmodes, 1x mulligan, anonymous upvote voting, and 2-player system ghost entry.
- **Game #9: Meja Pembohong** (`meja_pembohong` · 2 to 12 players): 5 illustrated custom card decks, double-filigree card art, free-for-all accusations, and Cylinder 1/6 or Quick Score modes.
- **Game #10: Bos Kaki Lima** (`bos_kaki_lima` · 2 to 8 players): 40-tile Indonesian street-trading board game (`#1 CFD`, `22` upgradeable stalls, `#21 Monas Dana Patungan`, `#31 Satpol-PP`, `#11 Lapas`), stick & special dice, Kartu Sakti, consensual trades, and Bid War auctions.
- **Game #11: Serikat Dagang** (`serikat_dagang` · 2 to 6 players): Modular hexagonal Indonesian archipelago board (`Standar` 19 hexes for 2 to 4 players, `Nusantara Raya` 29 hexes for 5 to 6 players), simultaneous 2-dice resource harvest (`Kayu`, `Batu`, `Rempah`, `Padi`, `Emas`), Bajak Laut robber on roll 7, Pelabuhan/Bank & P2P barter trades, secret *Kartu Niaga* deck (with server-isolated *Piagam Kejayaan* +1 VP), and *Raja Jalur* / *Armada Terbesar* milestones.
- **Unified Session Platform (Across All 11 Games):**
  - **In-Room Game Switcher & QR Invite:** Switch seamlessly between all 11 games without changing the 6-letter room code, complete with scannable QR codes for player join and *Layar Panggung*.
  - **Layar Panggung:** Read-only public TV/laptop stage view with zero secret leakage.
  - **Selective Numpang:** Pass-the-phone co-seat protocol with privacy curtains.
  - **BRB & Rekap Permainan:** Pause players via BRB and close sessions with XP scorecards, exportable PNG posters, and Best-of-3 Suit (Rock-Paper-Scissors) tiebreaker duels.
- **Installable PWA & Static PHP/MySQL Backend:** PWA Service Worker, Web App Manifest, offline notice banner, and PHP 8 + PDO MySQL authoritative state management.
- **Native Android App & Offline Wi-Fi Host (`yuk-main.apk` v1.3.4):** 100% native Kotlin + Jetpack Compose UI (`android-host/`, zero `WebView`) designed for local Wi-Fi / Hotspot gatherings over HTTP + Ktor Client WebSockets. Ships as a **slim barebone APK (`< 10 MB`, hostable directly on InfinityFree)** with **zero pre-packed game assets**: on first launch it automatically bootstraps `core.zip` (`engines.js`), allows per-game on-demand downloads (plus *Unduh Semua*, cache cleanup, and optional `web-host.zip` for browser guests), and serves downloaded packs directly to LAN Client phones over `/packs/*` with dual InfinityFree + GitHub Release fallback origins. All **11 games (#1 through #11)** run natively with dual-mode Light & Dark themes, first-launch defaults onboarding, working **Pengaturan** & **Tentang Kreator**, Compose Canvas 3D dice arenas with zero-scroll in-board command cockpits in *Ular Tangga RP* and *Bos Kaki Lima*, interactive hexagonal canvas in *Serikat Dagang*, optional Host-managed **Bot AI** opponents (for *Ular Tangga RP*, *Bos Kaki Lima*, and *Serikat Dagang*), QR scanner & invite sheets, Oper HP privacy curtains, Layar Panggung, Chat, and Rekap + Suit Duel. Downloadable from `/download`.

---

### Project Structure

```text
yuk-main/
├── .github/workflows/deploy-infinityfree.yml # Single-job APK-first CI/CD & FTPS deploy workflow
├── android-host/                              # Native Android Host & Client app (Kotlin, Compose, Ktor, QuickJS)
├── app/                                       # Next.js App Router (layout, page, about, download, 404)
├── components/                                # Web UI components, Editorial Tabletop theme & 11 game views
├── database/mysql_schema.sql                  # MySQL 8+ / MariaDB schema
├── hooks/                                     # React hooks & room session sync
├── lib/                                       # Game engines, types, registry & platform services
├── public/                                    # PWA manifest, service worker, Apache .htaccess & PHP API backend
├── scripts/                                   # Build scripts (QuickJS game engine & keystore utilities)
└── README.md                                  # Documentation & changelog
```

---

### Versioning System (`Version.Iteration.Build.Patch`)

Yuk Main uses a 4-segment versioning format: **`Version.Iteration.Build.Patch`**

| Segment | Meaning | When to Increment |
| :--- | :--- | :--- |
| **`Version`** | Major platform milestone | Fundamental system-wide architectural rewrites (e.g., Static Export + PHP/MySQL migration). |
| **`Iteration`** | Major feature milestone | Adding new party games or major cross-platform milestones (e.g., launching Game #11 *Serikat Dagang* with full native Android parity). |
| **`Build`** | Revamp milestone | Major visual, UX, or gameplay revamps (e.g., Editorial Tabletop redesign, 3D board overhaul). |
| **`Patch`** | Maintenance patch | Minor updates, functions, bug fixes, and documentation refinements. |

#### Changelog
- **`4.5.0.0` (Android APK `v1.3.4`)**:
  - Launched **Game #11: Serikat Dagang** (`serikat_dagang`, 2 to 6 players): modular hexagonal archipelago board game (`Standar` 19 hexes / `Nusantara Raya` 29 hexes) across Next.js web (Light & Dark mode, *Layar Panggung*, *Oper HP/Numpang*), PHP 8 + PDO MySQL authoritative backend, shared QuickJS Android bridge (`engines.js`), and native Jetpack Compose UI (`SerikatDagangScreen.kt`).
  - Added simultaneous 2-dice resource production (`Kayu`, `Batu`, `Rempah`, `Padi`, `Emas`), Bajak Laut roll-7 discard & coastal theft, *Pelabuhan* (`2:1` / `3:1`) & P2P table barter proposals, secret *Kartu Niaga* cards (*Kawal Armada*, *Monopoli Rempah*, *Ekspedisi Phinisi*, *Panen Melimpah*, and server-isolated *Piagam Kejayaan* +1 VP), plus *Raja Jalur* and *Armada Terbesar* awards.
  - Extended **Tactical Bot AI (`NativeBotDirector`)** on the Android Host to support **Serikat Dagang**, updated `scripts/build-android-packs.mjs` to bundle **11 individual `<gameId>.zip` packs** (including `serikat_dagang.zip` and cover art), and added *Serikat Dagang* across the Hub, *Game Switcher*, *Tentang Kreator*, and *Rekap Permainan*.
- **`4.4.0.0` (Android APK `v1.3.4`)**:
  - Re-architected the Android build into a **Slim Barebone Installer (`< 10 MB`)** (`yuk-main.apk` v1.3.4) with **zero pre-packed game or web assets** inside `assets/`, allowing `yuk-main.apk` to be hosted directly on InfinityFree within the 10 MB per-file cap with automatic GitHub Release mirror fallback.
  - Added deterministic ZIP pack splitting (`scripts/build-android-packs.mjs`, `scripts/lib/zip-writer.mjs`) emitting SHA-256 verified `core.zip` (~73 KB), 10 individual `<gameId>.zip` packs (`33-678 KB`), optional `web-host.zip` for browser-only LAN guests, and `manifest.json` hosted across InfinityFree (`/downloads/packs/`) and GitHub Release (`yuk-main-packs`).
  - Added native **First-Launch Core Auto-Bootstrap** (`PackManager.kt`) with HTTP anti-bot HTML detection, redirect handling, SHA-256 verification, atomic directory staging, Host-to-Client LAN pack mirroring (`GET /packs/{file}`), **Unduh Semua** & per-game **Unduh Paket / Hapus Paket** controls in the Hub and Game Rules drawer, and a **Data & Paket Game** management panel in Settings (storage meter, optional Guest Browser pack toggle, cache clear, and custom pack server URL).
- **`4.3.2.0` (Android APK `v1.3.3`)**:
  - Added a native **Compose Canvas 3D Dice Engine** (`NativeDiceArena.kt`) for both **Ular Tangga RP** (studio pedestal with scenario-themed palettes `nusantara` / `cyber` / `mistis`, 2.5 parabolic bounce, shrinking contact shadow, and authoritative top-pip lock) and **Bos Kaki Lima** (3D carved wooden stick dice `Pasa` / `Batang`, cubic `Prisma D6`, and 6-face `Dadu Spesial` cube with staggered landings), paired with synced bounce-impact haptics, optional procedural clack audio, and impact-timed pawn hops.
  - Redesigned both native board screens into **In-Board Zero-Scroll Command Cockpits**:
    - **Bos Kaki Lima (`BosKakiLimaScreen.kt`)**: Moved the 3D dice arena, *Lempar Dadu* CTA, drawn-card toast, and phase overlays directly inside the Monas center courtyard with animation gating, **"Intip Papan"** minimize/restore, and docked *Kelola Lapak* + *Dagang P2P* footer controls.
    - **Ular Tangga RP (`UlarTanggaScreen.kt`)**: Slimmed the top header strip, kept all 100 tiles unobstructed, and docked a unified command cockpit directly beneath the board canvas housing compact 3D dice, roll summary, turn buttons (*Lempar Dadu*, *Skill*, *Tas*), animation-gated encounters (*Monster* / *Kedai Keliling*), and end-of-round controls.
  - Added **Optional Tactical Bot AI (`NativeBotDirector`)** on the Android Host for **Ular Tangga RP** and **Bos Kaki Lima** (up to 3 bots added/removed by the Host in the lobby, tactical item/skill/encounter, auction, P2P trade valuation, detention, property, and bankruptcy recovery AI, complete isolation from *Oper HP* seats, and automatic cleanup when switching to non-board games).
  - Refreshed the native **Tentang Kreator** page and bumped Android APK to `1.3.3` (`Build 8`).
- **`4.3.1.0` (Android APK `v1.3.2`)**:
  - Added **First-Launch Defaults Onboarding** in the Android app so new installs immediately choose their preferred theme (Light Editorial Tabletop vs Dark Nocturne), optional default player nickname, Keep Screen On, and Haptic Feedback before entering the main menu.
  - Added **Nocturne Dark Mode (Inverted 5-Color Palette)** (`#3D2C2E` canvas, `#424C55` slate surfaces, `#F5EDF0` / `#D1CCDC` ink, `#886F68` borders, and high-contrast semantic accents) across every native Android screen, modal sheet, and board Canvas (including *Bos Kaki Lima*, *Ular Tangga RP*, and *Satu Frekuensi*).
  - Shipped **5 Working Settings** in `Pengaturan`: live Light/Dark Mode toggle, persistent Default Nickname pre-filling guest login, Keep Screen On during Host/Client sessions, Haptic Feedback toggle, and Clear Recent Host History.
  - Bumped Android APK to `1.3.2` and aligned CI GitHub Release metadata and `/download` fallback version.
- **`4.3.0.0` (Android APK `v1.3.1`)**:
  - Redesigned the Android main menu into a humane, focused landing experience: removed version telemetry pills and technical LAN copy, replaced heavy Host/Client blocks with a primary **"Main"** button summoning a role-chooser bottom sheet (Host vs Client QR/manual join), added a **Pengaturan** (*Coming soon*) screen, and built a 100% native **Tentang Kreator (About)** page featuring Ilham Liorahmat's story, design principles, 10-game artwork grid, and PolyForm Noncommercial 1.0.0 license details.
  - Bumped Android APK to `1.3.1` and aligned CI GitHub Release metadata.
- **`4.2.2.0` (Android APK `v1.3.0`)**:
  - Completed the **Editorial Tabletop** 5-color light palette redesign (`#F5EDF0`, `#D1CCDC`, `#3D2C2E`, `#424C55`, `#886F68`, single light theme) across both Web and Native Android interfaces.
  - Completed full native Kotlin + Jetpack Compose support for all 10 party games (#1 through #10, including *Pelukis Gadungan*, *Malam Siluman*, *Ular Tangga RP*, *Cuma Bercanda*, *Meja Pembohong*, and *Bos Kaki Lima*) and resolved room player-turn lock edge cases in native multiplayer sessions.
- **`4.2.1.0` (Android APK `v1.1.0`)**: Rewrote Android host/client into native Jetpack Compose (`android-host/`, zero `WebView`) with Games #1 to #4, interactive 180-degree dial in *Satu Frekuensi*, Numpang privacy curtain, Layar Panggung, Rekap + Suit Duel, `LocalGameServer` browser compatibility, Penerawang phase control (`psychicUid`), `tiebreakerDuel` fix, and persistent release keystore signing in CI.
- **`4.2.0.1`**: Fixed AAPT2 stripping `assets/web/_next/`, updated `LocalGameServer` asset MIME types, fixed `WifiConfiguration.preSharedKey`, improved `/download` behavior, and updated `/about` copy.
- **`4.2.0.0`**: Added Native Android Offline Wi-Fi Host app (`yuk-main.apk` with Ktor CIO WebSocket server, SQLite WAL, QuickJS engine bundle) and unified single-job APK-first FTPS deployment.
- **`4.1.1.3`**: Bos Kaki Lima consensual two-party trade (`proposeBosTrade` / `respondBosTrade`), portaled trade modal, collapsible offer card, and viewport hardening.
- **`4.1.1.2`**: Bilingual README split and `Version.Iteration.Build.Patch` adoption.
- **`4.1.1.1`**: Bos Kaki Lima Brave-safe Dual-Plane in-board HUD and multi-bounce dice toss fix.
- **`4.1.1.0`**: Bos Kaki Lima 3D/2D board, 6 selectable hawker pawns, and hop animation revamp.
- **`4.1.0.1`**: UI polish and visual cleanup across views.
- **`4.1.0.0`**: Launched Game #10: Bos Kaki Lima & game category grouping.
- **`4.0.0.0`**: Fundamental migration to PHP 8 + PDO MySQL authoritative backend & Online-only streamlining.
- **`3.2.2.0`**: Meja Pembohong 5-deck illustrated card & free-for-all accusation overhaul.
- **`3.2.1.0`**: Cuma Bercanda single-blank & 210-card deck rework.
- **`3.2.0.0`**: Launched Game #9: Meja Pembohong.
- **`3.1.0.0`**: Launched Pelukis Gadungan, Malam Siluman, Ular Tangga RP, & Cuma Bercanda.
- **`3.0.0.0`**: Offline-first PWA & zero-internet WebRTC LAN platform + Hub intro revamp.
- **`2.2.0.0`**: Session platform: Game Switcher, QR Invite, Layar Panggung, Numpang, BRB, & Rekap Permainan + Suit Duel.
- **`2.1.0.0`**: Dual-game expansion: Satu Frekuensi & Fakta Hari Ini.
- **`2.0.0.0`**: 100% client-side Game Master architecture shift + Kata-Kata Hari Ini.
- **`1.1.0.0`**: InfinityFree static export pipeline & GitHub Actions FTPS deploy.
- **`1.0.0.0`**: Initial Yuk Main launch & Yang Bener Yang Mana.

---

### License

[PolyForm Noncommercial License 1.0.0](./LICENSE) · Copyright © 2026 **Ilham Liorahmat**. Personal, educational, and non-commercial use permitted. Commercial monetization prohibited without written permission.

---

<a id="bahasa-indonesia"></a>

## Bahasa Indonesia

**Yuk Main** adalah platform hub permainan pesta multipemain berbahasa Indonesia (*mobile-first*) yang dibangun dengan **Next.js 15 (App Router)**, **React 19**, **Tailwind CSS v4**, serta **PHP 8 + PDO MySQL** (dioptimalkan untuk InfinityFree / shared hosting), dilengkapi aplikasi native **Android Offline Wi-Fi Host & Client** (`yuk-main.apk`) untuk bermain lokal tanpa internet.

Platform ini menyatukan **11 permainan pesta Indonesia** dalam satu pengalaman terpadu (**Game #1: Yang Bener Yang Mana**, **Game #2: Kata-Kata Hari Ini**, **Game #3: Satu Frekuensi**, **Game #4: Fakta Hari Ini**, **Game #5: Pelukis Gadungan**, **Game #6: Malam Siluman**, **Game #7: Ular Tangga RP**, **Game #8: Cuma Bercanda**, **Game #9: Meja Pembohong**, **Game #10: Bos Kaki Lima**, dan **Game #11: Serikat Dagang**) dengan desain **Editorial Tabletop** & mode gelap **Nocturne** (`#F5EDF0`, `#D1CCDC`, `#3D2C2E`, `#424C55`, `#886F68`) serta isolasi rahasia ketat di sisi server.

### Fitur Utama
- **Registri Modular 11 Game:** Katalog game (`lib/games/registry.ts`), etalase grid 2 kolom (`YukMainHub.tsx`), dan `ActiveRoomContainer` yang merutekan ruang permainan berdasarkan `gameType`.
- **Game #1: Yang Bener Yang Mana** (`spyfall` · 3 sampai 12 pemain): 26 lokasi Indonesia pilihan dalam 3 paket, pembuat lokasi & peran kustom Host, kartu identitas privasi, dan centang deduksi.
- **Game #2: Kata-Kata Hari Ini** (`kata_kata` · 3 sampai 12 pemain): Penyusup buta sejati (tanpa kebocoran `isSpy` di `/secrets/{playerId}`), multi-spy, voting eliminasi, dan tebakan Kesempatan Terakhir.
- **Game #3: Satu Frekuensi** (`satu_frekuensi` · 2 sampai 12 pemain): Dial spektrum telepati (`0 sampai 100`), putaran tanpa timer kendali Penerawang (dengan cadangan Host hanya bila Penerawang keluar), dial frekuensi 180 derajat interaktif, skor proksimitas (`±4` / `±10` / `±16`), dan pembuat spektrum kustom.
- **Game #4: Fakta Hari Ini** (`fakta_hari_ini` · 3 sampai 12 pemain): Rotasi penebak berurutan, kartu fakta berkurung 2 tahap, Pembawa Fakta acak dengan kesadaran tim Bluffer penuh, dan skor berbasis tim.
- **Game #5: Pelukis Gadungan** (`pelukis_gadungan` · 3 sampai 12 pemain): Kanvas bersama 1 garis per giliran; Warga tahu kata rahasia sedangkan Gadungan hanya melihat tema umum.
- **Game #6: Malam Siluman** (`malam_siluman` · 4 sampai 12 pemain): Werewolf tanpa moderator dengan peran opsional lengkap dan aksi malam anti-ketahuan.
- **Game #7: Ular Tangga RP** (`ular_tangga` · 2 sampai 12 pemain): Ular tangga RPG meja dengan 4 kelas hero, item tas rahasia, paket skenario, duel monster, dan papan jalur 10x10.
- **Game #8: Cuma Bercanda** (`cuma_bercanda` · 2 sampai 12 pemain): Kalimat rumpang (`_____`) serempak di semua layar, 3 mode main, 1x mulligan, voting upvote anonim, dan hantu sistem 2 pemain.
- **Game #9: Meja Pembohong** (`meja_pembohong` · 2 sampai 12 pemain): 5 dek berilustrasi, desain kartu double-filigree, tuduhan bebas, serta mode Silinder 1/6 dan Skor Cepat.
- **Game #10: Bos Kaki Lima** (`bos_kaki_lima` · 2 sampai 8 pemain): Papan monopoli kuliner Nusantara 40 petak (`#1 CFD`, `22` lapak, `#21 Monas Dana Patungan`, `#31 Satpol-PP`, `#11 Lapas`), dadu batang, dadu spesial, Kartu Sakti, dagang konsensual, dan lelang Bid War.
- **Game #11: Serikat Dagang** (`serikat_dagang` · 2 sampai 6 pemain): Papan kepulauan heksagonal modular Nusantara (*Standar* 19 heks untuk 2 sampai 4 pemain, *Nusantara Raya* 29 heks untuk 5 sampai 6 pemain), panen serentak 2 dadu (*Kayu*, *Batu*, *Rempah*, *Padi*, *Emas*), perompak Bajak Laut saat angka 7, barter P2P & Pelabuhan (`2:1` / `3:1` / `4:1`), dek rahasia *Kartu Niaga* (termasuk *Piagam Kejayaan* +1 VP terisolasi di server), serta gelar *Raja Jalur* & *Armada Terbesar*.
- **Platform Sesi (Berlaku di Seluruh 11 Game):**
  - **Ganti Game & QR Undangan:** Pindah antar 11 game tanpa ganti kode ruang. Dilengkapi QR Code untuk gabung pemain dan *Layar Panggung*.
  - **Layar Panggung:** Tampilan panggung publik khusus TV/laptop bebas rahasia.
  - **Numpang Selektif:** Berbagi HP dengan tirai privasi penuh.
  - **BRB & Rekap Permainan:** Istirahat via BRB dan penutupan sesi dengan rekap XP, poster PNG, serta duel Suit (Batu-Gunting-Kertas) Best-of-3.
- **PWA Siap Pasang & Arsitektur PHP/MySQL:** Service Worker PWA, Web App Manifest, offline banner, dan backend otoritatif PHP 8 + PDO MySQL.
- **Aplikasi Android Native & Wi-Fi Host Offline (`yuk-main.apk` v1.3.4):** Antarmuka Kotlin + Jetpack Compose 100% native (`android-host/`, tanpa `WebView`) yang terhubung lewat HTTP + WebSocket Ktor Client. Hadir sebagai **APK kerangka ringan (`< 10 MB`, muat di hosting InfinityFree)** tanpa aset game bawaan: otomatis mengunduh `core.zip` (`engines.js`) saat pertama dibuka, mendukung unduhan satuan per game (plus *Unduh Semua*, pembersih cache, dan *Paket Browser Tamu* `web-host.zip` opsional), serta mendistribusikan paket antar HP via mirror LAN Host (`/packs/*`) maupun fallback GitHub Release. Seluruh **11 permainan (#1 sampai #11)** berjalan 100% native dengan pilihan tema Terang & Gelap, alur pengaturan awal, **Pengaturan** aktif, halaman **Tentang Kreator**, animasi dadu 3D & kokpit kontrol dalam papan pada *Ular Tangga RP* dan *Bos Kaki Lima*, kanvas kepulauan interaktif di *Serikat Dagang*, lawan **Bot AI** taktis opsional buatan Host (untuk *Ular Tangga RP*, *Bos Kaki Lima*, dan *Serikat Dagang*), pemindai QR, tirai privasi Oper HP, Layar Panggung, Obrolan, serta Rekap + Suit Duel. Unduh APK tersedia di halaman `/download`.

---

### Struktur Proyek

```text
yuk-main/
├── .github/workflows/deploy-infinityfree.yml # Alur CI/CD 1-job tunggal (build APK dulu lalu deploy FTPS)
├── android-host/                              # Aplikasi Android Host & Client native (Kotlin, Compose, Ktor, QuickJS)
├── app/                                       # Routing Next.js App Router (layout, page, about, download, 404)
├── components/                                # Komponen UI Web, tema Editorial Tabletop & 11 tampilan game
├── database/mysql_schema.sql                  # Skema database MySQL 8+ / MariaDB
├── hooks/                                     # Hook React & sinkronisasi ruang
├── lib/                                       # Mesin game, tipe, registri & layanan platform
├── public/                                    # PWA manifest, service worker, .htaccess Apache & API PHP
├── scripts/                                   # Skrip build (bundler mesin QuickJS & utilitas keystore)
└── README.md                                  # Dokumentasi & riwayat versi
```

---

### Sistem Penomoran Versi (`Version.Iteration.Build.Patch`)

Yuk Main menggunakan format 4 bagian: **`Version.Iteration.Build.Patch`**

| Bagian | Arti | Kapan Dinaikkan |
| :--- | :--- | :--- |
| **`Version`** | Tonggak besar platform | Perubahan arsitektur sistem secara mendasar (mis. migrasi Static Export + PHP/MySQL). |
| **`Iteration`** | Tonggak fitur besar | Penambahan game baru atau pencapaian besar lintas platform (mis. peluncuran Game #11 *Serikat Dagang* dengan dukungan native Android penuh). |
| **`Build`** | Tonggak perombakan | Perombakan visual, UX, atau gameplay besar (mis. desain ulang Editorial Tabletop, perombakan papan 3D). |
| **`Patch`** | Perbaikan pemeliharaan | Pembaruan kecil, fungsi, perbaikan bug, dan penyempurnaan dokumentasi. |

#### Riwayat Pembaruan (Changelog)
- **`4.5.0.0` (Android APK `v1.3.4`)**:
  - Meluncurkan **Game #11: Serikat Dagang** (`serikat_dagang`, 2 sampai 6 pemain): permainan papan kepulauan heksagonal modular (*Standar* 19 heks / *Nusantara Raya* 29 heks) di Web Next.js (mode Terang & Gelap, *Layar Panggung*, *Oper HP/Numpang*), backend otoritatif PHP 8 + PDO MySQL, bundel QuickJS Android bersama (`engines.js`), dan antarmuka native Jetpack Compose (`SerikatDagangScreen.kt`).
  - Menghadirkan panen komoditas serentak dari 2 dadu (*Kayu*, *Batu*, *Rempah*, *Padi*, *Emas*), mekanik angka 7 & perompak Bajak Laut, perdagangan *Pelabuhan* (`2:1` / `3:1`) serta barter P2P antar pemain, dek rahasia *Kartu Niaga* (*Kawal Armada*, *Monopoli Rempah*, *Ekspedisi Phinisi*, *Panen Melimpah*, dan *Piagam Kejayaan* +1 VP terisolasi di server), plus gelar *Raja Jalur* dan *Armada Terbesar*.
  - Memperluas **Bot AI Taktis (`NativeBotDirector`)** di Host Android untuk **Serikat Dagang**, memperbarui `scripts/build-android-packs.mjs` agar mengemas **11 paket `<gameId>.zip`** (termasuk `serikat_dagang.zip` dan gambar sampul), serta menampilkan *Serikat Dagang* di Hub, *Ganti Game*, *Tentang Kreator*, dan *Rekap Permainan*.
- **`4.4.0.0` (Android APK `v1.3.4`)**:
  - Merombak APK Android menjadi **Kerangka Ringkas (`< 10 MB`)** (`yuk-main.apk` v1.3.4) dengan **nol aset game atau web tertanam** di `assets/`, sehingga berkas APK muat langsung di batas 10 MB per berkas InfinityFree dengan tautan cadangan GitHub Release otomatis.
  - Menambahkan skrip pemecah paket ZIP deterministik (`scripts/build-android-packs.mjs`, `scripts/lib/zip-writer.mjs`) yang menghasilkan `core.zip` (~73 KB), 10 paket `<gameId>.zip` (`33-678 KB`), `web-host.zip` opsional untuk tamu browser, dan `manifest.json` berchecksum SHA-256 pada host InfinityFree (`/downloads/packs/`) dan GitHub Release (`yuk-main-packs`).
  - Menambahkan **Auto-Bootstrap Data Inti** saat aplikasi pertama dibuka (`PackManager.kt`) lengkap dengan deteksi HTML anti-bot, verifikasi SHA-256, staging atomik, mirror paket LAN antar HP (`GET /packs/{file}`), tombol **Unduh Semua** & **Unduh/Hapus Paket** per game di katalog, serta panel **Data & Paket Game** di Pengaturan (meter penyimpanan, toggle Paket Browser Tamu, pembersih cache, dan URL server paket kustom).
- **`4.3.2.0` (Android APK `v1.3.3`)**:
  - Menambahkan **Mesin Dadu 3D Compose Canvas Native** (`NativeDiceArena.kt`) untuk **Ular Tangga RP** (panggung pedestal dengan palet tema `nusantara` / `cyber` / `mistis`, pantulan parabola 2.5x, bayangan kontak dinamis, dan kuncian mata dadu otoritatif) serta **Bos Kaki Lima** (batang kayu 3D `Pasa` / `Batang`, kubus `Prisma D6`, dan kubus 6-sisi `Dadu Spesial`), lengkap dengan getar sentuhan tiap pantulan, tombol efek suara ketukan opsional, dan jeda sinkronisasi lompatan pion papan.
  - Merombak kedua layar game papan native menjadi **Kokpit Kontrol Dalam Papan Tanpa Gulir**:
    - **Bos Kaki Lima (`BosKakiLimaScreen.kt`)**: Memindahkan arena dadu 3D, tombol *Lempar Dadu*, kartu *Rejeki/Cobaan*, dan panel fase aksi ke area tengah Monas dengan jeda animasi pion, tombol minimalkan **"Intip Papan"**, serta bilah *Kelola Lapak* + *Dagang P2P* di kaki papan.
    - **Ular Tangga RP (`UlarTanggaScreen.kt`)**: Merampingkan bilah status atas, menjaga 100 petak papan tetap bebas halangan, dan menyematkan kokpit kontrol terpadu tepat di bawah kanvas papan berisi dadu 3D ringkas, ringkasan langkah, tombol giliran (*Lempar Dadu*, *Skill*, *Tas*), panel pertemuan (*Monster* / *Kedai Keliling*) pasca-animasi, serta tombol akhir ronde.
  - Menambahkan **Lawan Bot AI Taktis Opsional (`NativeBotDirector`)** di Host Android untuk **Ular Tangga RP** dan **Bos Kaki Lima** (Host dapat menambah/menghapus hingga 3 bot di lobi, strategi item/skill/pertemuan, lelang, evaluasi dagang P2P, tahanan, kelola lapak & pemulihan bangkrut, isolasi penuh dari *Oper HP*, dan pembersihan otomatis saat pindah ke game non-papan).
  - Memperbarui narasi halaman **Tentang Kreator** serta menaikkan versi APK Android ke `1.3.3` (`Build 8`).
- **`4.3.1.0` (Android APK `v1.3.2`)**:
  - Menambahkan layar **Pengaturan Awal Saat Pertama Dibuka** pada aplikasi Android agar pengguna baru langsung memilih tema bawaan (Terang Editorial Tabletop atau Gelap Nocturne), nama panggilan opsional, layar tetap menyala saat main, dan getar sentuhan sebelum masuk ke menu utama.
  - Menghadirkan **Mode Gelap Nocturne (Palet Terbalik 5 Warna)** (`#3D2C2E` latar kanvas, `#424C55` permukaan kartu slate, `#F5EDF0` / `#D1CCDC` teks, `#886F68` garis batas, serta aksen semantik kontras tinggi) di seluruh layar native, bottom sheet, dialog, dan papan Canvas (*Bos Kaki Lima*, *Ular Tangga RP*, dan *Satu Frekuensi*).
  - Mengaktifkan **5 Fitur Nyata di Pengaturan**: pengalih Mode Gelap langsung, Nama Panggilan Default untuk form masuk tamu, Layar Tetap Menyala saat sesi Host/Pemain, Getar Sentuhan, serta pembersihan Riwayat Host Terakhir.
  - Menaikkan versi APK Android ke `1.3.2` serta menyelaraskan metadata rilis CI dan halaman `/download`.
- **`4.3.0.0` (Android APK `v1.3.1`)**:
  - Perombakan menu utama Android agar terasa lebih manusiawi dan fokus: menghapus badge versi teknis serta teks pengantar LAN yang panjang, mengganti blok besar Host/Client dengan tombol utama **"Main"** yang memanggil bottom sheet pilihan peran (Jadi Host atau Ikut Main via QR/IP), menambahkan halaman **Pengaturan** (*Coming soon*), dan membangun halaman **Tentang Kreator (About)** 100% native berisi kisah Ilham Liorahmat, prinsip desain, galeri 10 game, dan penjelasan lisensi PolyForm Noncommercial 1.0.0.
  - Menaikkan versi APK Android ke `1.3.1` serta menyelaraskan catatan rilis CI.
- **`4.2.2.0` (Android APK `v1.3.0`)**:
  - Penerapan tema terang 5 warna **Editorial Tabletop** (`#F5EDF0`, `#D1CCDC`, `#3D2C2E`, `#424C55`, `#886F68`, tanpa toggle gelap/terang) di seluruh antarmuka Web dan Android Native.
  - Penyelesaian dukungan native Kotlin + Jetpack Compose untuk seluruh 10 permainan (#1 sampai #10 termasuk *Pelukis Gadungan*, *Malam Siluman*, *Ular Tangga RP*, *Cuma Bercanda*, *Meja Pembohong*, dan *Bos Kaki Lima*) serta perbaikan bug giliran pemain yang tertahan di sesi multipemain native.
- **`4.2.1.0` (Android APK `v1.1.0`)**: Perombakan aplikasi Android menjadi 100% native Jetpack Compose (`android-host/`, tanpa `WebView`) dengan Game #1 sampai #4, dial Canvas 180 derajat interaktif di *Satu Frekuensi*, tirai privasi Numpang, Layar Panggung, Rekap + Suit Duel, dukungan tamu browser lewat `LocalGameServer`, kendali fase Penerawang (`psychicUid`), perbaikan `tiebreakerDuel`, serta keystore signing rilis persisten di CI.
- **`4.2.0.1`**: Perbaikan AAPT2 agar folder `assets/web/_next/` ikut terpakai, penyesuaian MIME type `LocalGameServer`, perbaikan kompilasi `WifiConfiguration.preSharedKey`, peningkatan unduhan APK di `/download`, serta pembaruan halaman `/about`.
- **`4.2.0.0`**: Menambahkan aplikasi Android Offline Wi-Fi Host (`yuk-main.apk` berbasis Kotlin, Jetpack Compose, server WebSocket Ktor CIO, SQLite WAL, dan bundel QuickJS bersama) serta alur deploy FTPS tunggal.
- **`4.1.1.3`**: Sistem dagang konsensual dua pihak Bos Kaki Lima (`proposeBosTrade` / `respondBosTrade`), perbaikan portal modal dagang, kartu tawaran yang dapat diminimalkan, dan penguatan skenario keluar.
- **`4.1.1.2`**: Penyederhanaan pemisahan README dwibahasa & adopsi format `Version.Iteration.Build.Patch`.
- **`4.1.1.1`**: Perbaikan tombol dadu & HUD in-board Dual-Plane Bos Kaki Lima yang aman di browser Brave.
- **`4.1.1.0`**: Perombakan papan 3D/2D Bos Kaki Lima, 6 pion kustom & animasi lompat.
- **`4.1.0.1`**: Pembersihan visual & penyempurnaan antarmuka.
- **`4.1.0.0`**: Peluncuran Game #10: Bos Kaki Lima & pengelompokan kategori game.
- **`4.0.0.0`**: Migrasi mendasar ke backend otoritatif PHP 8 + PDO MySQL & penyederhanaan Online-only.
- **`3.2.2.0`**: Pembaruan besar Meja Pembohong (5 dek berilustrasi & tuduhan bebas).
- **`3.2.1.0`**: Perombakan Cuma Bercanda kalimat rumpang & 210 kartu.
- **`3.2.0.0`**: Peluncuran Game #9: Meja Pembohong.
- **`3.1.0.0`**: Peluncuran Pelukis Gadungan, Malam Siluman, Ular Tangga RP, & Cuma Bercanda.
- **`3.0.0.0`**: PWA offline-first & platform LAN WebRTC tanpa internet + perombakan Hub.
- **`2.2.0.0`**: Platform sesi: Ganti Game, QR Undangan, Layar Panggung, Numpang, BRB, & Rekap Permainan + Duel Suit.
- **`2.1.0.0`**: Ekspansi dua game: Satu Frekuensi & Fakta Hari Ini.
- **`2.0.0.0`**: Migrasi arsitektur Game Master sisi klien 100% & Kata-Kata Hari Ini.
- **`1.1.0.0`**: Alur ekspor statis InfinityFree & deploy FTPS GitHub Actions.
- **`1.0.0.0`**: Peluncuran perdana Yuk Main & Yang Bener Yang Mana.

---

### Lisensi

[PolyForm Noncommercial License 1.0.0](./LICENSE) · Hak Cipta © 2026 **Ilham Liorahmat**. Penggunaan pribadi, edukasi, dan non-komersial diizinkan. Monetisasi komersial dilarang tanpa izin tertulis.
