'use client';

// Standard <a> links avoid Next.js 15 static-export .txt RSC fallback on static hosts
/* eslint-disable @next/next/no-html-link-for-pages */
import React from 'react';
import Image from 'next/image';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowUpRight, Github, Globe, ShieldCheck } from 'lucide-react';
import faktaCover from '@/src/assets/images/yukmain_fakta_cover_1795115894333.jpg';
import frekuensiCover from '@/src/assets/images/yukmain_frekuensi_cover_1795115894652.jpg';
import kataCover from '@/src/assets/images/yukmain_kata_cover_1795098826342.jpg';
import pelukisCover from '@/src/assets/images/yukmain_pelukis_cover_1795178136981.jpg';
import silumanCover from '@/src/assets/images/yukmain_siluman_cover_1795180059853.jpg';
import spyfallCover from '@/src/assets/images/yukmain_spyfall_cover_1795001423851.jpg';
import bercandaCover from '@/src/assets/images/yukmain_bercanda_cover_1795948258837.jpg';
import ularCover from '@/src/assets/images/yukmain_ular_cover_1795263812261.jpg';
import mejaCover from '@/src/assets/images/yukmain_meja_cover_1795790293388.jpg';
import bosCover from '@/src/assets/images/yukmain_bos_cover_1795959097954.jpg';
import serikatCover from '@/src/assets/images/yukmain_serikat_cover_1796743750054.jpg';
import { PARTY_GAMES } from '@/lib/games/registry';
import { ApkDownloadAction } from '@/components/hub/ApkDownloadAction';
import { ThemeToggleButton } from '@/components/theme/ThemeToggleButton';

const CREATOR_GITHUB_URL = 'https://github.com/ilhamliorahmat/';
const CREATOR_WEBSITE_URL = 'https://liorahmat.xo.je';
const LICENSE_URL = 'https://polyformproject.org/licenses/noncommercial/1.0.0';

const GAME_SHOWCASE = [
  { id: 'spyfall', title: 'Yang Bener Yang Mana', cover: spyfallCover },
  { id: 'kata_kata', title: 'Kata-Kata Hari Ini', cover: kataCover },
  { id: 'satu_frekuensi', title: 'Satu Frekuensi', cover: frekuensiCover },
  { id: 'fakta_hari_ini', title: 'Fakta Hari Ini', cover: faktaCover },
  { id: 'pelukis_gadungan', title: 'Pelukis Gadungan', cover: pelukisCover },
  { id: 'malam_siluman', title: 'Malam Siluman', cover: silumanCover },
  { id: 'ular_tangga', title: 'Ular Tangga RP', cover: ularCover },
  { id: 'cuma_bercanda', title: 'Cuma Bercanda', cover: bercandaCover },
  { id: 'meja_pembohong', title: 'Meja Pembohong', cover: mejaCover },
  { id: 'bos_kaki_lima', title: 'Bos Kaki Lima', cover: bosCover },
  { id: 'serikat_dagang', title: 'Serikat Dagang', cover: serikatCover },
];

const DESIGN_PRINCIPLES = [
  {
    number: '01.',
    title: 'Tongkrongan Pertama, Layar Kedua',
    description:
      'Setiap game dirancang agar percakapan tatap muka tetap jadi fokus utama: HP cukup dipakai untuk mengintip kartu rahasia, mengirim suara, atau menggambar garis giliran.',
  },
  {
    number: '02.',
    title: 'Main Online maupun Wi-Fi Tanpa Internet',
    description:
      'Semua pemain cukup memasukkan kode ruang 6 huruf atau memindai QR lewat browser, lengkap dengan Layar Panggung untuk TV, Numpang untuk HP berbagi, serta APK Host opsional untuk main lokal tanpa kuota.',
  },
  {
    number: '03.',
    title: 'Satu Kode Ruang untuk Semalaman',
    description:
      `Host bisa berpindah antar ${PARTY_GAMES.length} permainan di ruang yang sama tanpa mengusir pemain atau membuat kode baru, lalu menutup malam dengan Rekap Permainan dan Duel Suit Best-of-3.`,
  },
];

export function AboutCreatorView() {
  return (
    <div className="min-h-screen ym-kawung-bg bg-ym-bg text-ym-ink flex flex-col">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-ym-bg/95 backdrop-blur-md border-b border-ym-border/30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
          <a
            href="/"
            className="font-display text-xl font-extrabold tracking-tight text-ym-ink whitespace-nowrap shrink-0 cursor-pointer"
          >
            Yuk Main
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-ym-secondary">
            <a
              href="#kreator"
              className="hover:text-ym-ink transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Kreator
            </a>
            <a
              href="#prinsip"
              className="hover:text-ym-ink transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Prinsip Desain
            </a>
            <a
              href="#lisensi"
              className="hover:text-ym-ink transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Lisensi
            </a>
            <a
              href="/download"
              className="hover:text-ym-ink transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Unduh APK
            </a>
            <a
              href="/"
              className="hover:text-ym-ink transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Katalog Game
            </a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <ThemeToggleButton />
            <a
              href="/"
              className="min-h-[42px] px-4 py-2 rounded-xl bg-ym-cta hover:bg-ym-cta-hover text-xs sm:text-sm font-semibold text-ym-cta-ink inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Main Sekarang</span>
            </a>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-16 space-y-16">
        {/* Split Hero */}
        <section id="kreator" className="scroll-mt-24 space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-7 flex flex-col justify-between space-y-6"
            >
              <div className="space-y-4">
                <p className="text-xs sm:text-sm font-semibold text-ym-secondary flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="text-ym-ink">Ilham Liorahmat</span>
                  <span aria-hidden="true" className="text-ym-dim">·</span>
                  <span>Kreator Yuk Main</span>
                  <span aria-hidden="true" className="text-ym-dim">·</span>
                  <span>100% Source Available*</span>
                </p>

                <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-ym-ink leading-[1.12] text-balance">
                  Membangun permainan tongkrongan yang langsung hidup di browser.
                </h1>

                <p className="text-sm sm:text-base text-ym-secondary leading-relaxed max-w-2xl">
                  Halo, saya <strong className="text-ym-ink font-semibold">Ilham Liorahmat</strong>{' '}
                  (<span className="text-ym-ink font-semibold">Liorahmat</span>).{' '}
                  <strong className="text-ym-ink font-semibold">Yuk Main</strong> lahir dari
                  kebutuhan sederhana saat kumpul bareng teman: ingin langsung main game sosial
                  berbahasa Indonesia tanpa perlu semua orang mengunduh aplikasi, bikin akun rumit,
                  atau menunjuk satu orang jadi moderator yang tidak ikut bermain.
                </p>

                <p className="text-sm sm:text-base text-ym-secondary leading-relaxed max-w-2xl">
                  Dari ruang kos, kafe, sampai kumpul keluarga akhir pekan, seluruh permainan di
                  sini dibuat ringan di browser. Cukup buat ruang Online, bagikan kode 6 huruf atau
                  QR, lalu mulai main bareng. Saat sinyal internet susah, 1 HP Android bisa
                  menjalankan aplikasi Host lokal agar semua teman tetap ikut lewat browser.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <a
                  href={CREATOR_GITHUB_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-ym-surface border border-ym-border/45 hover:border-ym-ink text-sm font-semibold text-ym-ink inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  <Github className="w-4 h-4 text-ym-secondary" />
                  <span>GitHub</span>
                  <ArrowUpRight className="w-4 h-4 text-ym-dim" />
                </a>

                <a
                  href={CREATOR_WEBSITE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-ym-surface border border-ym-border/45 hover:border-ym-ink text-sm font-semibold text-ym-ink inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  <Globe className="w-4 h-4 text-ym-secondary" />
                  <span>liorahmat.xo.je</span>
                  <ArrowUpRight className="w-4 h-4 text-ym-dim" />
                </a>

                <ApkDownloadAction variant="button" />

                <a
                  href="/"
                  className="min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold text-ym-secondary hover:text-ym-ink inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  <span>Buka Katalog Game</span>
                </a>
              </div>
            </motion.div>

            {/* Right Visual Showcase: 10 Real Game Artworks */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, delay: 0.04, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-5 bg-ym-surface border border-ym-border/45 rounded-2xl p-4 flex flex-col justify-between gap-3"
            >
              <div className="grid grid-cols-2 gap-2.5 flex-1">
                {GAME_SHOWCASE.map((item) => (
                  <div
                    key={item.id}
                    className="relative aspect-video rounded-xl overflow-hidden bg-ym-elevated border border-ym-border/35"
                  >
                    <Image
                      src={item.cover}
                      alt={item.title}
                      fill
                      referrerPolicy="no-referrer"
                      sizes="(max-width: 1024px) 50vw, 240px"
                      className="object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0F1322]/90 via-[#0F1322]/25 to-transparent" />
                    <span className="absolute bottom-2 left-2.5 right-2.5 text-[11px] font-semibold text-[#F1F5F9] truncate">
                      {item.title}
                    </span>
                  </div>
                ))}
              </div>
              <p className="text-xs text-ym-secondary font-medium flex items-center justify-between gap-2 pt-1">
                <span>Karya Ilham Liorahmat</span>
                <span className="font-mono-tabular text-ym-ink font-semibold">
                  {PARTY_GAMES.length} Game Aktif
                </span>
              </p>
            </motion.div>
          </div>

          {/* Full-width Key Metrics Row Below Hero Split */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 py-6 border-y border-ym-border/30">
            <div className="space-y-1">
              <p className="font-display font-mono-tabular text-2xl sm:text-3xl font-extrabold text-ym-ink">
                {PARTY_GAMES.length}
              </p>
              <p className="text-xs text-ym-secondary">Permainan Pesta Indonesia</p>
            </div>
            <div className="space-y-1">
              <p className="font-display font-mono-tabular text-2xl sm:text-3xl font-extrabold text-ym-ink">
                TV + HP
              </p>
              <p className="text-xs text-ym-secondary">Layar Panggung &amp; Numpang</p>
            </div>
            <div className="space-y-1">
              <p className="font-display font-mono-tabular text-2xl sm:text-3xl font-extrabold text-ym-ink">
                589
              </p>
              <p className="text-xs text-ym-secondary">Lokasi, Kata, Fakta, Petak &amp; Kartu Bawaan</p>
            </div>
            <div className="space-y-1">
              <p className="font-display font-mono-tabular text-2xl sm:text-3xl font-extrabold text-ym-ink">
                Web + APK
              </p>
              <p className="text-xs text-ym-secondary">Langsung di Browser atau Host Wi-Fi Lokal</p>
            </div>
          </div>
        </section>

        {/* Design Principles */}
        <section id="prinsip" className="scroll-mt-24 space-y-6">
          <div className="space-y-2 max-w-2xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-ym-ink tracking-tight">
              Prinsip di Balik Yuk Main
            </h2>
            <p className="text-sm text-ym-secondary leading-relaxed">
              Tiga pegangan utama saat merancang pengalaman bermain untuk tongkrongan Indonesia.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {DESIGN_PRINCIPLES.map((item) => (
              <article
                key={item.number}
                className="bg-ym-surface border border-ym-border/45 rounded-2xl p-6 space-y-3"
              >
                <h3 className="font-display text-lg font-bold text-ym-ink">
                  <span className="font-mono-tabular text-ym-accent mr-2">{item.number}</span>
                  {item.title}
                </h3>
                <p className="text-sm text-ym-secondary leading-relaxed">{item.description}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Source Available & License Explanation */}
        <section
          id="lisensi"
          className="scroll-mt-24 pt-10 border-t border-ym-border/30 space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-ym-accent text-xs font-semibold">
                <ShieldCheck className="w-4 h-4" />
                <span>PolyForm Noncommercial License 1.0.0</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-ym-ink tracking-tight">
                Kenapa &ldquo;100% Source Available*&rdquo;?
              </h2>
            </div>

            <a
              href={LICENSE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[42px] px-4 py-2 rounded-xl bg-ym-surface border border-ym-border/45 hover:border-ym-ink text-xs sm:text-sm font-semibold text-ym-ink inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors self-start sm:self-auto cursor-pointer"
            >
              <span>Baca Teks Lisensi Resmi</span>
              <ArrowUpRight className="w-4 h-4" />
            </a>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-ym-surface border border-ym-border/45 rounded-2xl p-6 space-y-3">
              <h3 className="text-base font-bold text-ym-ink">
                Terbuka &amp; Gratis untuk Pemakaian Non-Komersial
              </h3>
              <p className="text-sm text-ym-secondary leading-relaxed">
                Seluruh kode sumber Yuk Main dipublikasikan secara terbuka. Siapa pun bebas
                membaca, mempelajari arsitekturnya, membuat fork, memodifikasi, hingga melakukan
                self-hosting untuk keperluan pribadi, edukasi, riset, maupun nongkrong bersama
                komunitas tanpa biaya apa pun.
              </p>
            </div>

            <div className="bg-ym-surface border border-ym-border/45 rounded-2xl p-6 space-y-3">
              <h3 className="text-base font-bold text-ym-ink">
                Bukan Open-Source Komersial Tanpa Batas
              </h3>
              <p className="text-sm text-ym-secondary leading-relaxed">
                Berbeda dengan lisensi MIT/Apache, lisensi{' '}
                <strong className="text-ym-ink font-semibold">PolyForm Noncommercial 1.0.0</strong>{' '}
                tidak mengizinkan pihak lain memonetisasi, menjual ulang, memasang iklan, atau
                menghadirkan layanan komersial berbayar dari kode sumber Yuk Main tanpa izin
                tertulis dari <strong className="text-ym-ink font-semibold">Ilham Liorahmat</strong>.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-ym-border/30 py-8 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-ym-secondary">
          <span>
            Yuk Main · Hak Cipta &copy; 2026 Ilham Liorahmat (100% Source Available: PolyForm
            Noncommercial 1.0.0)
          </span>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <a
              href="/"
              className="text-ym-ink hover:text-ym-accent font-semibold underline decoration-ym-border/60 underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Beranda
            </a>
            <a
              href="/download"
              className="hover:text-ym-ink transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Unduh APK
            </a>
            <a
              href={CREATOR_GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-ym-ink transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              GitHub
            </a>
            <a
              href={CREATOR_WEBSITE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-ym-ink transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              liorahmat.xo.je
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
