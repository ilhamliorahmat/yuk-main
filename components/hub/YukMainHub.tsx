'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image, { type StaticImageData } from 'next/image';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  Compass,
  Dices,
  Eye,
  Github,
  Globe,
  Layers,
  LayoutGrid,
  Monitor,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import faktaCover from '@/src/assets/images/yukmain_fakta_cover_1795115894333.jpg';
import faktaEmblem from '@/src/assets/images/yukmain_fakta_emblem_1795115894196.jpg';
import frekuensiCover from '@/src/assets/images/yukmain_frekuensi_cover_1795115894652.jpg';
import frekuensiEmblem from '@/src/assets/images/yukmain_frekuensi_emblem_1795115893627.jpg';
import kataCover from '@/src/assets/images/yukmain_kata_cover_1795098826342.jpg';
import kataEmblem from '@/src/assets/images/yukmain_kata_emblem_1795098826535.jpg';
import pelukisCover from '@/src/assets/images/yukmain_pelukis_cover_1795178136981.jpg';
import pelukisEmblem from '@/src/assets/images/yukmain_pelukis_emblem_1795178137917.jpg';
import silumanCover from '@/src/assets/images/yukmain_siluman_cover_1795180059853.jpg';
import silumanEmblem from '@/src/assets/images/yukmain_siluman_emblem_1795180059939.jpg';
import spyEmblem from '@/src/assets/images/yukmain_spy_emblem_1795001425384.jpg';
import spyfallCover from '@/src/assets/images/yukmain_spyfall_cover_1795001423851.jpg';
import bercandaCover from '@/src/assets/images/yukmain_bercanda_cover_1795948258837.jpg';
import bercandaEmblem from '@/src/assets/images/yukmain_bercanda_emblem_1795948258258.jpg';
import ularCover from '@/src/assets/images/yukmain_ular_cover_1795263812261.jpg';
import ularEmblem from '@/src/assets/images/yukmain_ular_emblem_1795263811980.jpg';
import mejaCover from '@/src/assets/images/yukmain_meja_cover_1795790293388.jpg';
import mejaEmblem from '@/src/assets/images/yukmain_meja_emblem_1795790294641.jpg';
import bosCover from '@/src/assets/images/yukmain_bos_cover_1795959097954.jpg';
import bosEmblem from '@/src/assets/images/yukmain_bos_emblem_1795959098027.jpg';
import serikatCover from '@/src/assets/images/yukmain_serikat_cover_1796743750054.jpg';
import { OfflineNoticeBanner } from '@/components/pwa/OfflineNoticeBanner';
import { useAuth } from '@/hooks/use-auth';
import { useOnlineStatus } from '@/hooks/use-pwa';
import { GAME_CATEGORIES, getGameCategory, PARTY_GAMES } from '@/lib/games/registry';
import type { GameCategoryId, GameType, PartyGameDefinition } from '@/lib/games/types';
import { AuthDialog } from './AuthDialog';
import { ApkDownloadAction } from './ApkDownloadAction';
import { ThemeToggleButton } from '@/components/theme/ThemeToggleButton';

const CREATOR_GITHUB_URL = 'https://github.com/ilhamliorahmat/';
const CREATOR_WEBSITE_URL = 'https://liorahmat.xo.je';

interface YukMainHubProps {
  initialRoomCode?: string;
  onEnterRoom: (roomId: string, options?: { isStageDisplay?: boolean }) => void;
}

interface GameVisualMeta {
  cover: StaticImageData;
  emblem: StaticImageData;
  ctaClass: string;
}

const DEFAULT_GAME_CTA_CLASS = 'bg-ym-cta hover:bg-ym-cta-hover text-ym-cta-ink';

const GAME_VISUALS: Record<GameType, GameVisualMeta> = {
  spyfall: { cover: spyfallCover, emblem: spyEmblem, ctaClass: DEFAULT_GAME_CTA_CLASS },
  kata_kata: { cover: kataCover, emblem: kataEmblem, ctaClass: DEFAULT_GAME_CTA_CLASS },
  satu_frekuensi: { cover: frekuensiCover, emblem: frekuensiEmblem, ctaClass: DEFAULT_GAME_CTA_CLASS },
  fakta_hari_ini: { cover: faktaCover, emblem: faktaEmblem, ctaClass: DEFAULT_GAME_CTA_CLASS },
  pelukis_gadungan: { cover: pelukisCover, emblem: pelukisEmblem, ctaClass: DEFAULT_GAME_CTA_CLASS },
  malam_siluman: { cover: silumanCover, emblem: silumanEmblem, ctaClass: DEFAULT_GAME_CTA_CLASS },
  ular_tangga: { cover: ularCover, emblem: ularEmblem, ctaClass: DEFAULT_GAME_CTA_CLASS },
  cuma_bercanda: { cover: bercandaCover, emblem: bercandaEmblem, ctaClass: DEFAULT_GAME_CTA_CLASS },
  meja_pembohong: { cover: mejaCover, emblem: mejaEmblem, ctaClass: DEFAULT_GAME_CTA_CLASS },
  bos_kaki_lima: { cover: bosCover, emblem: bosEmblem, ctaClass: DEFAULT_GAME_CTA_CLASS },
  serikat_dagang: { cover: serikatCover, emblem: serikatCover, ctaClass: DEFAULT_GAME_CTA_CLASS },
};

const CATEGORY_ICONS: Record<GameCategoryId, typeof Eye> = {
  deduksi_sosial: Eye,
  permainan_papan: Dices,
  kartu_santai: Layers,
};

export function YukMainHub({ initialRoomCode = '', onEnterRoom }: YukMainHubProps) {
  const { user, profile } = useAuth();
  const isOnline = useOnlineStatus();
  const [joinCode, setJoinCode] = useState(initialRoomCode.toUpperCase());
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<'all' | GameCategoryId>('all');
  const [rulesGame, setRulesGame] = useState<PartyGameDefinition | null>(null);
  const [rulesTab, setRulesTab] = useState<'rules' | 'behind'>('rules');
  const [creatorCardsOpen, setCreatorCardsOpen] = useState(false);
  const creatorAnchorRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!creatorCardsOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (
        creatorAnchorRef.current &&
        !creatorAnchorRef.current.contains(event.target as Node)
      ) {
        setCreatorCardsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setCreatorCardsOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [creatorCardsOpen]);

  const handleCreateGame = async (gameType: GameType) => {
    setErrorMsg(null);

    if (!isOnline) {
      setErrorMsg('Kamu sedang offline. Hubungkan perangkat ke internet untuk membuat ruang Online.');
      return;
    }
    if (!user || !profile) {
      setAuthOpen(true);
      return;
    }

    setBusyAction(`create:${gameType}`);
    try {
      const { createRoom } = await import('@/lib/platform/room-service');
      const { roomId } = await createRoom({
        hostUid: user.uid,
        hostName: profile.displayName,
        avatarColor: profile.avatarColor,
        gameType,
      });
      onEnterRoom(roomId);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal membuat ruang permainan.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleJoinRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!user || !profile) {
      setAuthOpen(true);
      return;
    }

    setBusyAction('join');
    try {
      const { joinRoomByCode } = await import('@/lib/platform/room-service');
      const roomId = await joinRoomByCode({
        code: joinCode,
        uid: user.uid,
        displayName: profile.displayName,
        avatarColor: profile.avatarColor,
      });
      onEnterRoom(roomId, { isStageDisplay: false });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal bergabung ke ruang.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleJoinAsStage = async () => {
    setErrorMsg(null);
    if (!user || !profile) {
      setAuthOpen(true);
      return;
    }
    if (joinCode.trim().length !== 6) return;

    setBusyAction('stage');
    try {
      const { joinRoomAsStageDisplay } = await import('@/lib/platform/room-service');
      const { roomId } = await joinRoomAsStageDisplay({ code: joinCode });
      onEnterRoom(roomId, { isStageDisplay: true });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal membuka Layar Panggung.');
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="min-h-screen ym-kawung-bg bg-ym-bg text-ym-ink flex flex-col">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-ym-bg/95 backdrop-blur-md border-b border-ym-border/30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
          <a
            href="#beranda"
            className="font-display text-xl font-extrabold tracking-tight text-ym-ink whitespace-nowrap shrink-0 cursor-pointer"
          >
            Yuk Main
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-ym-secondary">
            <a
              href="#katalog"
              className="hover:text-ym-ink transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Katalog Game
            </a>
            <a
              href="#gabung-ruang"
              className="hover:text-ym-ink transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Gabung Ruang
            </a>
            <button
              type="button"
              onClick={() => setRulesGame(PARTY_GAMES[0])}
              className="hover:text-ym-ink transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Cara Bermain
            </button>
            <a
              href="/about"
              className="hover:text-ym-ink transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Tentang
            </a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <ThemeToggleButton />
            <button
              type="button"
              onClick={() => setAuthOpen(true)}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-ym-cta hover:bg-ym-cta-hover text-xs sm:text-sm font-semibold text-ym-cta-ink whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              {profile ? profile.displayName : 'Masuk'}
            </button>
          </div>
        </div>
      </header>

      <main
        id="beranda"
        className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-10 pb-12 sm:pt-14 sm:pb-16 space-y-12"
      >
        <OfflineNoticeBanner />

        {/* Centered Warm Platform Intro Hero */}
        <section className="relative text-center max-w-3xl mx-auto space-y-7">
          <div className="relative space-y-4">
            <p className="text-xs sm:text-sm font-semibold text-ym-secondary flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
              <a
                href="#source-available"
                className="text-ym-ink hover:text-ym-accent underline decoration-ym-border decoration-dotted underline-offset-4 transition-colors cursor-pointer"
              >
                100% Source Available*
              </a>
              <span aria-hidden="true" className="text-ym-dim">·</span>
              <span>{PARTY_GAMES.length} Permainan Grup</span>
              <span aria-hidden="true" className="text-ym-dim">·</span>
              <span>Langsung Main di Browser</span>
            </p>

            <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-ym-ink leading-[1.12] text-balance">
              Hidupkan tongkronganmu bareng Yuk Main.
            </h1>

            <div ref={creatorAnchorRef} className="relative max-w-2xl mx-auto">
              <p className="text-sm sm:text-base text-ym-secondary leading-relaxed">
                Ada{' '}
                <strong className="text-ym-ink font-semibold">
                  {PARTY_GAMES.length} permainan grup
                </strong>{' '}
                yang bakal mengasah otak dan skill sosial kalian, loh, tanpa ribet instal
                aplikasi. Platform ini{' '}
                <a
                  href="#source-available"
                  className="text-ym-ink hover:text-ym-accent underline decoration-ym-border decoration-dotted underline-offset-4 transition-colors cursor-pointer"
                >
                  100% Source Available*
                </a>
                , dikembangkan oleh{' '}
                <button
                  type="button"
                  onClick={() => setCreatorCardsOpen((prev) => !prev)}
                  aria-expanded={creatorCardsOpen}
                  aria-controls="liorahmat-creator-cards"
                  className="inline-flex items-baseline font-semibold text-ym-ink hover:text-ym-accent underline decoration-ym-border decoration-dashed underline-offset-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ym-cta rounded cursor-pointer"
                >
                  Liorahmat
                </button>
                .
              </p>

              {/* Summoned Creator Cards (About Me + GitHub + Website) */}
              <AnimatePresence>
                {creatorCardsOpen && (
                  <motion.div
                    id="liorahmat-creator-cards"
                    initial={{ opacity: 0, y: -6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -4, scale: 0.98 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className="mt-4 inline-grid grid-cols-1 sm:grid-cols-3 gap-2.5 w-full max-w-2xl mx-auto text-left"
                  >
                    <a
                      href="/about"
                      className="group min-h-[56px] px-3.5 py-2.5 rounded-xl bg-ym-surface border border-ym-border/45 hover:border-ym-ink flex items-center justify-between gap-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ym-cta cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-ym-elevated border border-ym-border/35 flex items-center justify-center shrink-0 text-ym-ink">
                          <UserRound className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-ym-ink truncate">About Me</p>
                          <p className="text-[11px] text-ym-secondary truncate">
                            Tentang kreator
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-ym-dim group-hover:text-ym-ink shrink-0 transition-colors" />
                    </a>

                    <a
                      href={CREATOR_GITHUB_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group min-h-[56px] px-3.5 py-2.5 rounded-xl bg-ym-surface border border-ym-border/45 hover:border-ym-ink flex items-center justify-between gap-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ym-cta cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-ym-elevated border border-ym-border/35 flex items-center justify-center shrink-0 text-ym-ink">
                          <Github className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-ym-ink truncate">GitHub</p>
                          <p className="text-[11px] text-ym-secondary truncate">
                            github.com/ilhamliorahmat
                          </p>
                        </div>
                      </div>
                      <ArrowUpRight className="w-4 h-4 text-ym-dim group-hover:text-ym-ink shrink-0 transition-colors" />
                    </a>

                    <a
                      href={CREATOR_WEBSITE_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group min-h-[56px] px-3.5 py-2.5 rounded-xl bg-ym-surface border border-ym-border/45 hover:border-ym-ink flex items-center justify-between gap-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ym-cta cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-ym-elevated border border-ym-border/35 flex items-center justify-center shrink-0 text-ym-ink">
                          <Globe className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-ym-ink truncate">Website</p>
                          <p className="text-[11px] text-ym-secondary truncate">
                            liorahmat.xo.je
                          </p>
                        </div>
                      </div>
                      <ArrowUpRight className="w-4 h-4 text-ym-dim group-hover:text-ym-ink shrink-0 transition-colors" />
                    </a>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {errorMsg && (
            <div className="max-w-xl mx-auto rounded-xl bg-ym-surface border border-ym-rose/55 px-4 py-3 text-xs font-medium text-ym-rose text-left">
              {errorMsg}
            </div>
          )}

          {/* Online Room Entry Dock */}
          <div id="gabung-ruang" className="max-w-xl mx-auto space-y-3.5 scroll-mt-24">
            <form
              onSubmit={handleJoinRoom}
              className="flex flex-col sm:flex-row items-stretch gap-2.5"
            >
              <input
                type="text"
                maxLength={6}
                value={joinCode}
                onChange={(e) =>
                  setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))
                }
                placeholder="KODE 6 HURUF"
                aria-label="Kode Ruang"
                className="flex-1 min-h-[48px] px-4 rounded-xl bg-ym-surface/75 dark:bg-ym-elevated border border-ym-border/50 text-ym-ink font-mono-tabular text-sm font-semibold tracking-widest uppercase text-center sm:text-left placeholder:text-ym-dim placeholder:tracking-normal focus:outline-none focus:border-ym-cta"
              />
              <div className="flex items-stretch gap-2.5">
                <button
                  type="submit"
                  disabled={busyAction !== null || joinCode.trim().length !== 6}
                  className="flex-1 sm:flex-none min-h-[48px] px-5 rounded-xl bg-ym-cta hover:bg-ym-cta-hover text-ym-cta-ink font-semibold text-sm inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  <span>{busyAction === 'join' ? 'Masuk...' : 'Gabung'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={busyAction !== null || joinCode.trim().length !== 6}
                  onClick={() => void handleJoinAsStage()}
                  title="Buka di TV/Laptop tanpa menampilkan rahasia pemain"
                  className="flex-1 sm:flex-none min-h-[48px] px-4 rounded-xl bg-ym-surface hover:bg-ym-elevated border border-ym-border/50 text-ym-ink font-semibold text-sm inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Monitor className="w-4 h-4 text-ym-secondary" />
                  <span>{busyAction === 'stage' ? 'Membuka...' : 'Layar Panggung'}</span>
                </button>
              </div>
            </form>

            <p className="text-xs text-ym-secondary flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1">
              <span>Mau bikin ruang baru?</span>
              <a
                href="#katalog"
                className="inline-flex items-center gap-1 text-ym-ink hover:text-ym-accent font-semibold underline decoration-ym-border/60 underline-offset-4 transition-colors cursor-pointer"
              >
                <span>Pilih permainannya di bawah</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </a>
            </p>
          </div>

          <ApkDownloadAction variant="strip" />
        </section>

        {/* Game Catalog Section */}
        <section id="katalog" className="space-y-6 pt-6 border-t border-ym-border/30 scroll-mt-20">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-ym-ink">
                Katalog Permainan Yuk Main
              </h2>
              <p className="text-sm text-ym-secondary mt-1">
                Pilih kategori atau permainan langsung untuk membuat ruang baru, lalu bagikan kode 6 huruf ke temanmu.
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Filter kategori permainan"
              className="flex items-center gap-1.5 p-1 rounded-xl bg-ym-surface border border-ym-border/40 overflow-x-auto max-w-full shrink-0"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeCategory === 'all'}
                onClick={() => setActiveCategory('all')}
                className={`min-h-[40px] px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeCategory === 'all'
                    ? 'bg-ym-cta text-ym-cta-ink'
                    : 'text-ym-secondary hover:text-ym-ink hover:bg-ym-elevated/60'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Semua</span>
                <span className={activeCategory === 'all' ? 'opacity-80' : 'text-ym-dim'}>
                  ({PARTY_GAMES.length})
                </span>
              </button>

              {GAME_CATEGORIES.map((category) => {
                const Icon = CATEGORY_ICONS[category.id];
                const count = PARTY_GAMES.filter((g) => g.category === category.id).length;
                const isActive = activeCategory === category.id;
                return (
                  <button
                    key={category.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveCategory(category.id)}
                    className={`min-h-[40px] px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-ym-cta text-ym-cta-ink'
                        : 'text-ym-secondary hover:text-ym-ink hover:bg-ym-elevated/60'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{category.label}</span>
                    <span className={isActive ? 'opacity-80' : 'text-ym-dim'}>
                      ({count})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-10">
            {activeCategory === 'all' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {[...PARTY_GAMES].sort((a, b) => a.number - b.number).map((game) => {
                  const isCreatingThis = busyAction === `create:${game.id}`;
                  const visual = GAME_VISUALS[game.id];
                  const gameCategory = GAME_CATEGORIES.find((c) => c.id === game.category);

                  return (
                    <article
                      key={game.id}
                      className="bg-ym-surface border border-ym-border/45 rounded-2xl overflow-hidden flex flex-col justify-between"
                    >
                      <div>
                        {/* 16:9 Game Cover Banner */}
                        <div className="relative aspect-video w-full bg-ym-elevated border-b border-ym-border/30 overflow-hidden">
                          <Image
                            src={visual.cover}
                            alt={`Sampul permainan ${game.title}`}
                            fill
                            referrerPolicy="no-referrer"
                            sizes="(max-width: 768px) 100vw, 50vw"
                            className="object-cover"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-ym-surface via-transparent to-transparent" />
                        </div>

                        {/* Card Content */}
                        <div className="p-5 space-y-4">
                          <div className="flex items-center gap-4">
                            <div className="w-14 h-14 rounded-xl overflow-hidden border border-ym-border/50 bg-ym-elevated shrink-0 relative">
                              <Image
                                src={visual.emblem}
                                alt={`Ikon permainan ${game.title}`}
                                fill
                                referrerPolicy="no-referrer"
                                sizes="56px"
                                className="object-cover"
                              />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs text-ym-secondary font-medium truncate">
                                <span>Game #{game.number}</span>
                                {gameCategory && (
                                  <>
                                    <span aria-hidden="true"> · </span>
                                    <span>{gameCategory.shortLabel}</span>
                                  </>
                                )}
                                <span aria-hidden="true"> · </span>
                                <span>{game.subtitle}</span>
                              </div>
                              <h4 className="font-display text-lg font-bold text-ym-ink truncate">
                                {game.title}
                              </h4>
                            </div>
                          </div>

                          <p className="text-sm text-ym-secondary leading-relaxed">
                            {game.description}
                          </p>

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ym-secondary font-medium">
                            <span className="inline-flex items-center gap-1">
                              <Users className="w-3.5 h-3.5 text-ym-dim" />
                              <span>
                                {game.minPlayers}-{game.maxPlayers} Pemain
                              </span>
                            </span>
                            <span aria-hidden="true" className="text-ym-dim">·</span>
                            <span className="inline-flex items-center gap-1">
                              <Compass className="w-3.5 h-3.5 text-ym-dim" />
                              <span>{game.durationLabel}</span>
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="px-5 pb-5 flex items-center gap-2.5">
                        <button
                          type="button"
                          disabled={busyAction !== null}
                          onClick={() => void handleCreateGame(game.id)}
                          className={`flex-1 min-h-[44px] px-4 rounded-xl text-sm font-semibold transition-colors disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed ${visual.ctaClass}`}
                        >
                          {isCreatingThis ? 'Membuat Ruang...' : `Mainkan ${game.title}`}
                        </button>
                        <button
                          type="button"
                          onClick={() => setRulesGame(game)}
                          aria-label={`Aturan main ${game.title}`}
                          className="min-h-[44px] px-3.5 rounded-xl bg-ym-elevated border border-ym-border/45 hover:border-ym-ink text-ym-ink text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                        >
                          <BookOpen className="w-4 h-4 text-ym-secondary" />
                          <span>Aturan</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              GAME_CATEGORIES.filter((cat) => cat.id === activeCategory).map((category) => {
                const CategoryIcon = CATEGORY_ICONS[category.id];
                const categoryGames = PARTY_GAMES.filter((g) => g.category === category.id);

                return (
                  <div key={category.id} className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1.5 pb-2.5 border-b border-ym-border/30">
                      <div className="flex items-center gap-2.5">
                        <CategoryIcon className="w-4 h-4 text-ym-ink shrink-0" />
                        <h3 className="font-display text-base sm:text-lg font-bold text-ym-ink">
                          {category.label}
                        </h3>
                        <span className="text-xs font-semibold text-ym-secondary tabular-nums">
                          · {categoryGames.length} Permainan
                        </span>
                      </div>
                      <p className="text-xs text-ym-secondary">{category.description}</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {categoryGames.map((game) => {
                        const isCreatingThis = busyAction === `create:${game.id}`;
                        const visual = GAME_VISUALS[game.id];

                        return (
                          <article
                            key={game.id}
                            className="bg-ym-surface border border-ym-border/45 rounded-2xl overflow-hidden flex flex-col justify-between"
                          >
                            <div>
                              {/* 16:9 Game Cover Banner */}
                              <div className="relative aspect-video w-full bg-ym-elevated border-b border-ym-border/30 overflow-hidden">
                                <Image
                                  src={visual.cover}
                                  alt={`Sampul permainan ${game.title}`}
                                  fill
                                  referrerPolicy="no-referrer"
                                  sizes="(max-width: 768px) 100vw, 50vw"
                                  className="object-cover"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-ym-surface via-transparent to-transparent" />
                              </div>

                              {/* Card Content */}
                              <div className="p-5 space-y-4">
                                <div className="flex items-center gap-4">
                                  <div className="w-14 h-14 rounded-xl overflow-hidden border border-ym-border/50 bg-ym-elevated shrink-0 relative">
                                    <Image
                                      src={visual.emblem}
                                      alt={`Ikon permainan ${game.title}`}
                                      fill
                                      referrerPolicy="no-referrer"
                                      sizes="56px"
                                      className="object-cover"
                                    />
                                  </div>
                                  <div className="min-w-0">
                                    <div className="text-xs text-ym-secondary font-medium truncate">
                                      <span>Game #{game.number}</span>
                                      <span aria-hidden="true"> · </span>
                                      <span>{category.shortLabel}</span>
                                      <span aria-hidden="true"> · </span>
                                      <span>{game.subtitle}</span>
                                    </div>
                                    <h4 className="font-display text-lg font-bold text-ym-ink truncate">
                                      {game.title}
                                    </h4>
                                  </div>
                                </div>

                                <p className="text-sm text-ym-secondary leading-relaxed">
                                  {game.description}
                                </p>

                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ym-secondary font-medium">
                                  <span className="inline-flex items-center gap-1">
                                    <Users className="w-3.5 h-3.5 text-ym-dim" />
                                    <span>
                                      {game.minPlayers}-{game.maxPlayers} Pemain
                                    </span>
                                  </span>
                                  <span aria-hidden="true" className="text-ym-dim">·</span>
                                  <span className="inline-flex items-center gap-1">
                                    <Compass className="w-3.5 h-3.5 text-ym-dim" />
                                    <span>{game.durationLabel}</span>
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="px-5 pb-5 flex items-center gap-2.5">
                              <button
                                type="button"
                                disabled={busyAction !== null}
                                onClick={() => void handleCreateGame(game.id)}
                                className={`flex-1 min-h-[44px] px-4 rounded-xl text-sm font-semibold transition-colors disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed ${visual.ctaClass}`}
                              >
                                {isCreatingThis ? 'Membuat Ruang...' : `Mainkan ${game.title}`}
                              </button>
                              <button
                                type="button"
                                onClick={() => setRulesGame(game)}
                                aria-label={`Aturan main ${game.title}`}
                                className="min-h-[44px] px-3.5 rounded-xl bg-ym-elevated border border-ym-border/45 hover:border-ym-ink text-ym-ink text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                              >
                                <BookOpen className="w-4 h-4 text-ym-secondary" />
                                <span>Aturan</span>
                              </button>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </main>

      <footer
        id="source-available"
        className="border-t border-ym-border/30 py-8 px-4 sm:px-6 scroll-mt-20"
      >
        <div className="max-w-6xl mx-auto space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-ym-secondary">
            <span className="text-ym-ink font-semibold">
              Yuk Main: Hub Permainan Pesta Indonesia
            </span>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <a
                href="/about"
                className="text-ym-ink hover:text-ym-accent font-semibold underline decoration-ym-border/60 underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Tentang Kreator (About Me)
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

          <div className="pt-4 border-t border-ym-border/25 text-xs text-ym-secondary leading-relaxed max-w-4xl">
            <p>
              <strong className="text-ym-ink font-semibold">*100% Source Available</strong>{' '}
              <span className="text-ym-dim">(PolyForm Noncommercial License 1.0.0)</span>: Kode
              sumber Yuk Main tersedia terbuka untuk dipelajari, dimodifikasi, dan di-hosting
              sendiri secara gratis untuk keperluan pribadi, edukasi, riset, maupun acara komunitas
              non-komersial. Penggunaan komersial atau monetisasi oleh pihak lain memerlukan izin
              tertulis dari{' '}
              <a
                href="/about"
                className="text-ym-ink hover:text-ym-accent font-semibold underline decoration-ym-border underline-offset-4 transition-colors cursor-pointer"
              >
                Ilham Liorahmat
              </a>
              .
            </p>
          </div>
        </div>
      </footer>

      <AuthDialog open={authOpen} onClose={() => setAuthOpen(false)} />

      {/* Rules & Behind-The-Game Modal */}
      {rulesGame && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-ym-scrim/60 dark:bg-ym-scrim/75 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="rules-modal-title"
        >
          <div className="w-full sm:max-w-lg bg-ym-bg border border-ym-border/45 rounded-t-3xl sm:rounded-2xl p-6 space-y-4 max-h-[85vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs text-ym-secondary font-medium">
                  Game #{rulesGame.number} · {getGameCategory(rulesGame.category).label}
                </p>
                <h2 id="rules-modal-title" className="font-display text-lg font-bold text-ym-ink">
                  {rulesGame.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setRulesGame(null);
                  setRulesTab('rules');
                }}
                aria-label="Tutup panduan"
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-ym-secondary hover:text-ym-ink hover:bg-ym-surface cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {rulesGame.behindTheGame && (
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-ym-surface border border-ym-border/40">
                <button
                  type="button"
                  onClick={() => setRulesTab('rules')}
                  className={`min-h-[40px] rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    rulesTab === 'rules'
                      ? 'bg-ym-cta text-ym-cta-ink'
                      : 'text-ym-secondary hover:text-ym-ink'
                  }`}
                >
                  Cara Bermain
                </button>
                <button
                  type="button"
                  onClick={() => setRulesTab('behind')}
                  className={`min-h-[40px] rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    rulesTab === 'behind'
                      ? 'bg-ym-cta text-ym-cta-ink'
                      : 'text-ym-secondary hover:text-ym-ink'
                  }`}
                >
                  Di Balik Game Ini
                </button>
              </div>
            )}

            {rulesTab === 'behind' && rulesGame.behindTheGame ? (
              <div className="space-y-3 text-sm text-ym-secondary leading-relaxed">
                <h3 className="font-display text-base font-bold text-ym-ink">
                  {rulesGame.behindTheGame.title}
                </h3>
                <p>{rulesGame.behindTheGame.lead}</p>
                <ul className="space-y-2 list-disc pl-5 text-ym-secondary">
                  {rulesGame.behindTheGame.points.map((pt, idx) => (
                    <li key={idx}>{pt}</li>
                  ))}
                </ul>
              </div>
            ) : (
              <ol className="space-y-3 text-sm text-ym-secondary leading-relaxed list-decimal pl-5">
                {rulesGame.rulesSummary.map((rule, idx) => (
                  <li key={idx}>{rule}</li>
                ))}
              </ol>
            )}

            <button
              type="button"
              onClick={() => {
                setRulesGame(null);
                setRulesTab('rules');
              }}
              className="w-full min-h-[44px] rounded-xl bg-ym-cta hover:bg-ym-cta-hover text-ym-cta-ink font-semibold text-sm transition-colors cursor-pointer"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
