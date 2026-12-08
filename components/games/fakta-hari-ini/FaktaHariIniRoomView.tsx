'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpenCheck,
  Check,
  Copy,
  Eye,
  EyeOff,
  LogOut,
  MessageSquare,
  Play,
  RotateCcw,
  Search,
  ShieldCheck,
  Trophy,
  UserCheck,
  Users,
} from 'lucide-react';
import { FAKTA_HARI_INI_QUICK_PROMPTS_ID } from '@/lib/games/fakta-hari-ini/facts-id';
import type {
  ChatMessage,
  PlayerSecretDoc,
  PresenceEntry,
  RoomDoc,
  RoomPlayerDoc,
} from '@/lib/games/types';
import {
  advanceFaktaHariIniPhase,
  leaveRoom,
  returnFaktaHariIniToLobby,
  startFaktaHariIniRound,
  submitFaktaHariIniGuess,
} from '@/lib/platform/room-service';
import { RoomChatPanel } from '../spyfall/RoomChatPanel';
import { FaktaHariIniLobbySettings } from './FaktaHariIniLobbySettings';
import { FaktaHariIniPlayersPanel } from './FaktaHariIniPlayersPanel';

interface FaktaHariIniRoomViewProps {
  room: RoomDoc;
  players: RoomPlayerDoc[];
  mySecret: PlayerSecretDoc | null;
  messages: ChatMessage[];
  presence: Record<string, PresenceEntry>;
  myUid: string;
  myName: string;
  deviceUid?: string;
  deviceName?: string;
  onBeforeLeave: () => void;
  onExitToHub: () => void;
}

type MobileTab = 'kartu' | 'obrolan' | 'pemain';

export function FaktaHariIniRoomView({
  room,
  players,
  mySecret,
  messages,
  presence,
  myUid,
  myName,
  deviceUid,
  deviceName,
  onBeforeLeave,
  onExitToHub,
}: FaktaHariIniRoomViewProps) {
  const actualDeviceUid = deviceUid ?? myUid;
  const actualDeviceName = deviceName ?? myName;
  const [mobileTab, setMobileTab] = useState<MobileTab>('kartu');
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [dismissedAnnouncementKey, setDismissedAnnouncementKey] = useState<string | null>(null);
  const [hiddenCardKey, setHiddenCardKey] = useState<string | null>(null);
  const [selectedSuspectUid, setSelectedSuspectUid] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const isHost = room.hostUid === actualDeviceUid;
  const activePlayers = players.filter((p) => !p.isBrb);
  const activePlayersCount = activePlayers.length;
  const fakta = room.faktaState;
  const roundKey = `${room.id}:${room.currentRoundId}:${myUid}`;

  const isGuesser = Boolean(fakta && fakta.guesserUid === myUid);
  const isPhaseController = Boolean(fakta && fakta.phaseControllerUid === myUid);
  const isHostPlayingAsGuesser = isHost && isGuesser;

  const announcementClosed = dismissedAnnouncementKey === roundKey;
  const isFactHidden = hiddenCardKey === roundKey;

  const bluffers = activePlayers.filter((p) => p.uid !== fakta?.guesserUid);
  const potentialGuesserPoints = Math.max(1, activePlayersCount - 1);

  const phaseLabel =
    room.status === 'lobby'
      ? 'Lobi'
      : room.status === 'round_end'
        ? 'Pengungkapan Fakta'
        : fakta?.phase === 'guessing'
          ? 'Fase 2: Penebak Memilih'
          : 'Fase 1: Kartu & Diskusi Santai';

  const handleCopyCode = async () => {
    await navigator.clipboard?.writeText(room.code).catch(() => {});
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1600);
  };

  const handleCopyInviteLink = async () => {
    const baseUrl = `${window.location.origin}${window.location.pathname}`;
    const url = `${baseUrl}?room=${room.code}`;
    await navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1600);
  };

  const handleLeave = async () => {
    onBeforeLeave();
    setActionBusy(true);
    try {
      await leaveRoom({ room, uid: actualDeviceUid, displayName: actualDeviceName, players });
    } finally {
      setActionBusy(false);
      onExitToHub();
    }
  };

  const handleStartRound = async () => {
    setActionBusy(true);
    setActionError(null);
    setSelectedSuspectUid(null);
    try {
      await startFaktaHariIniRound({
        roomId: room.id,
        actorUid: actualDeviceUid,
        actorName: actualDeviceName,
      });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gagal memulai ronde.');
    } finally {
      setActionBusy(false);
    }
  };

  const handlePhaseChange = async (direction: 'advance' | 'back') => {
    if (actionBusy) return;
    setActionBusy(true);
    setActionError(null);
    try {
      await advanceFaktaHariIniPhase({
        roomId: room.id,
        actorUid: myUid,
        actorName: myName,
        direction,
      });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gagal mengubah fase.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleConfirmGuess = async () => {
    if (!selectedSuspectUid || actionBusy) return;
    setActionBusy(true);
    setActionError(null);
    try {
      await submitFaktaHariIniGuess({
        roomId: room.id,
        guesserUid: myUid,
        guesserName: myName,
        pickedUid: selectedSuspectUid,
      });
      setSelectedSuspectUid(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gagal mengirim tebakan.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleReturnLobby = async () => {
    if (actionBusy) return;
    setActionBusy(true);
    setActionError(null);
    try {
      await returnFaktaHariIniToLobby({
        roomId: room.id,
        hostUid: myUid,
        hostName: myName,
      });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gagal kembali ke lobi.');
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <div className="min-h-screen ym-kawung-bg bg-ym-bg text-ym-ink flex flex-col pb-20 lg:pb-8 transition-colors duration-200">
      {/* Compact Sticky Top HUD */}
      <header className="sticky top-0 z-30 h-14 bg-ym-bg/95 backdrop-blur-md border-b border-ym-border/35">
        <div className="max-w-7xl mx-auto h-full px-3 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              disabled={actionBusy}
              onClick={handleLeave}
              aria-label="Keluar dari ruang"
              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl bg-ym-surface border border-ym-border/50 hover:border-ym-ink text-ym-ink shrink-0 transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <LogOut className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleCopyCode}
              className="min-h-[40px] px-3 rounded-xl bg-ym-surface border border-ym-border/50 hover:border-ym-ink inline-flex items-center gap-2 shrink-0 transition-colors cursor-pointer"
              title="Salin kode ruang"
            >
              <span className="font-mono-tabular text-sm font-bold tracking-wider text-ym-ink">
                {room.code}
              </span>
              {copiedCode ? (
                <Check className="w-3.5 h-3.5 text-ym-emerald" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-ym-dim" />
              )}
            </button>

            <span className="hidden sm:inline text-xs font-medium text-ym-secondary whitespace-nowrap truncate">
              Yuk Main · Fakta Hari Ini · Ronde #{room.roundNumber}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {room.status !== 'lobby' && (
              <div className="hidden md:inline-flex min-h-[38px] px-3 rounded-xl bg-ym-surface border border-ym-border/50 items-center gap-1.5 text-xs font-bold text-ym-violet whitespace-nowrap">
                <BookOpenCheck className="w-3.5 h-3.5" />
                <span>{phaseLabel} · Tanpa Timer</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleCopyInviteLink}
              className="min-h-[40px] px-3 rounded-xl bg-ym-cta hover:bg-ym-cta-hover text-ym-cta-ink text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              {copiedLink ? 'Tersalin!' : 'Salin Tautan'}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-4">
        {actionError && (
          <div className="rounded-xl bg-ym-rose/10 border border-ym-rose/45 px-4 py-3 text-xs font-medium text-ym-rose">
            {actionError}
          </div>
        )}

        {/* Endless Phase Controller Bar */}
        {room.status === 'playing' && fakta && (
          <section className="bg-ym-surface border border-ym-violet/50 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
            <div className="min-w-0">
              <div className="text-xs text-ym-violet font-bold flex flex-wrap items-center gap-2">
                <span>{phaseLabel}</span>
                <span aria-hidden="true">·</span>
                <span>Penebak: {fakta.guesserName}</span>
                <span aria-hidden="true">·</span>
                <span>Pengendali Fase: {fakta.phaseControllerName}</span>
              </div>
              <p className="text-xs text-ym-secondary mt-1 leading-relaxed">
                {isHostPlayingAsGuesser
                  ? `Kamu sedang menjadi Penebak di ronde ini, jadi tombol Fase Selanjutnya dialihkan secara acak ke ${fakta.phaseControllerName}.`
                  : fakta.phase === 'discussion'
                    ? 'Waktu bebas untuk bercerita & berdebat! Pengendali Fase dapat menekan Fase Selanjutnya kapan pun semua sudah selesai bercerita.'
                    : `Menunggu ${fakta.guesserName} memilih siapa Pembawa Fakta Asli di antara Tim Bluffer.`}
              </p>
            </div>

            {isPhaseController ? (
              fakta.phase === 'discussion' ? (
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => void handlePhaseChange('advance')}
                  className="min-h-[44px] px-4 rounded-xl bg-ym-violet-solid hover:opacity-90 text-ym-on-violet font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-opacity cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <span>{actionBusy ? 'Memproses...' : 'Fase Selanjutnya · Penebak Memilih'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => void handlePhaseChange('back')}
                  className="min-h-[44px] px-4 rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/50 hover:border-ym-ink text-ym-ink font-semibold text-xs inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Kembali ke Diskusi</span>
                </button>
              )
            ) : (
              <span className="text-xs font-medium text-ym-dim whitespace-nowrap shrink-0">
                Dikendalikan oleh {fakta.phaseControllerName}
              </span>
            )}
          </section>
        )}

        {/* Responsive 12-Col Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Column */}
          <div
            className={`lg:col-span-5 space-y-5 ${
              mobileTab === 'kartu' ? 'block' : 'hidden lg:block'
            }`}
          >
            {/* LOBBY */}
            {room.status === 'lobby' && (
              <>
                <section className="bg-ym-surface border border-ym-border/45 rounded-2xl p-5 space-y-4 shadow-sm">
                  <div className="space-y-1">
                    <h1 className="font-display text-lg font-bold text-ym-ink">
                      Lobi Fakta Hari Ini
                    </h1>
                    <p className="text-xs text-ym-secondary leading-relaxed">
                      Bagikan kode{' '}
                      <span className="font-mono-tabular text-ym-ink font-bold">
                        {room.code}
                      </span>{' '}
                      kepada teman. Minimal <strong className="text-ym-ink">3 pemain</strong>{' '}
                      (1 Penebak bergilir vs Tim Bluffer). Santai tanpa batas waktu!
                    </p>
                  </div>

                  {isHost ? (
                    <button
                      type="button"
                      disabled={actionBusy || activePlayersCount < 3}
                      onClick={() => void handleStartRound()}
                      className="w-full min-h-[48px] rounded-xl bg-ym-violet-solid hover:opacity-90 text-ym-on-violet font-semibold text-sm inline-flex items-center justify-center gap-2 transition-opacity cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Play className="w-4 h-4" />
                      <span>
                        {actionBusy
                          ? 'Menyiapkan Ronde...'
                          : activePlayersCount < 3
                            ? `Menunggu Pemain Aktif (${activePlayersCount}/3 Minimal)`
                            : 'Mulai Fakta Hari Ini'}
                      </span>
                    </button>
                  ) : (
                    <div className="rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/45 px-4 py-3 text-xs font-medium text-ym-secondary text-center">
                      Menunggu Host memulai ronde...
                    </div>
                  )}
                </section>

                <FaktaHariIniLobbySettings room={room} isHost={isHost} />
              </>
            )}

            {/* ACTIVE GAME */}
            {room.status === 'playing' && fakta && (
              <AnimatePresence mode="wait">
                {!announcementClosed ? (
                  <motion.section
                    key={`announce-${roundKey}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                    className="bg-ym-surface border border-ym-violet/55 rounded-2xl p-6 text-center space-y-5 shadow-sm"
                  >
                    <div className="mx-auto w-14 h-14 rounded-2xl bg-ym-bg dark:bg-ym-elevated border border-ym-violet/45 flex items-center justify-center text-ym-violet">
                      <Search className="w-7 h-7" />
                    </div>

                    <div className="space-y-2">
                      <p className="text-xs font-bold text-ym-violet">
                        Pengumuman Ronde #{room.roundNumber}
                      </p>
                      <h2 className="font-display text-2xl sm:text-3xl font-bold text-ym-ink leading-tight text-balance">
                        {fakta.guesserName} jadi Penebak!
                      </h2>
                      <p className="text-xs sm:text-sm text-ym-secondary leading-relaxed max-w-sm mx-auto">
                        {isGuesser
                          ? 'Giliranmu menebak! Tutup kartu ini lalu bersiap menyimak cerita dari seluruh Tim Bluffer.'
                          : 'Kamu tergabung di Tim Bluffer bersama pemain lain. Tutup kartu ini untuk melihat Fakta Hari Ini dan siapa Pembawa Fakta Asli!'}
                      </p>
                    </div>

                    <div className="rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/45 px-4 py-3 text-xs text-ym-secondary space-y-1">
                      <p>
                        Pengendali Fase Ronde Ini:{' '}
                        <strong className="text-ym-ink">{fakta.phaseControllerName}</strong>
                      </p>
                      <p className="text-ym-dim">
                        Skor: Penebak menang{' '}
                        <span className="font-mono-tabular text-ym-accent font-bold">
                          +{potentialGuesserPoints}
                        </span>{' '}
                        · Tim Bluffer menang{' '}
                        <span className="font-mono-tabular text-ym-violet font-bold">
                          +1 semua Bluffer
                        </span>
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setDismissedAnnouncementKey(roundKey)}
                      className="w-full min-h-[48px] rounded-xl bg-ym-violet-solid hover:opacity-90 text-ym-on-violet font-semibold text-sm transition-opacity cursor-pointer"
                    >
                      Tutup Kartu &amp; Lihat Peranku
                    </button>
                  </motion.section>
                ) : (
                  <motion.div
                    key={`play-${roundKey}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-5"
                  >
                    {isGuesser ? (
                      <section className="bg-ym-surface border border-ym-accent/55 rounded-2xl p-5 space-y-4 shadow-sm">
                        <div className="flex items-start gap-3">
                          <Search className="w-5 h-5 text-ym-accent shrink-0 mt-0.5" />
                          <div>
                            <p className="text-xs text-ym-accent font-bold">
                              Peranmu Ronde Ini · Penebak
                            </p>
                            <h2 className="font-display text-lg font-bold text-ym-ink mt-0.5">
                              Temukan 1 Pembawa Fakta Asli!
                            </h2>
                          </div>
                        </div>

                        <p className="text-sm text-ym-secondary leading-relaxed">
                          Seluruh Tim Bluffer ({bluffers.length} pemain) tahu fakta sebenarnya, tetapi{' '}
                          <strong className="text-ym-ink">hanya 1 orang</strong> yang bertugas
                          menyampaikan fakta asli, sedangkan sisanya mengarang bebas di dalam tanda
                          kurung!
                        </p>

                        <div className="rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/45 px-4 py-3 text-xs text-ym-secondary space-y-1">
                          <p>
                            Jika tebakanmu tepat:{' '}
                            <strong className="font-mono-tabular text-ym-emerald">
                              +{potentialGuesserPoints} poin
                            </strong>{' '}
                            untukmu!
                          </p>
                          <p>
                            Jika kamu terkecoh:{' '}
                            <strong className="font-mono-tabular text-ym-violet">
                              +1 poin
                            </strong>{' '}
                            untuk setiap anggota Tim Bluffer.
                          </p>
                        </div>

                        {fakta.phase === 'discussion' && (
                          <p className="text-xs text-ym-dim">
                            Dengarkan cerita mereka di obrolan atau suara. Saat semua selesai,{' '}
                            <strong className="text-ym-ink">{fakta.phaseControllerName}</strong>{' '}
                            akan membuka fase pilihan untukmu.
                          </p>
                        )}
                      </section>
                    ) : (
                      <section className="bg-ym-surface border border-ym-border/45 rounded-2xl p-5 space-y-4 shadow-sm">
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <p className="text-xs text-ym-violet font-bold">
                              Kartu Tim Bluffer · {mySecret?.factCategory ?? 'Fakta Unik'}
                            </p>
                            <h2 className="font-display text-base font-bold text-ym-ink mt-0.5">
                              {mySecret?.isTruthTeller
                                ? 'Kamu Pembawa Fakta Asli!'
                                : 'Kamu Pengarang (Tim Bluffer)'}
                            </h2>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              setHiddenCardKey((prev) => (prev === roundKey ? null : roundKey))
                            }
                            className="min-h-[40px] px-3 rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/50 hover:border-ym-ink text-xs font-semibold text-ym-ink inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                          >
                            {isFactHidden ? (
                              <>
                                <Eye className="w-3.5 h-3.5" />
                                <span>Buka Kartu</span>
                              </>
                            ) : (
                              <>
                                <EyeOff className="w-3.5 h-3.5" />
                                <span>Sembunyikan</span>
                              </>
                            )}
                          </button>
                        </div>

                        {isFactHidden ? (
                          <button
                            type="button"
                            onClick={() => setHiddenCardKey(null)}
                            className="w-full min-h-[140px] rounded-xl bg-ym-bg dark:bg-ym-elevated border border-dashed border-ym-border hover:border-ym-violet p-5 flex flex-col items-center justify-center gap-2 text-center transition-colors cursor-pointer"
                          >
                            <Eye className="w-6 h-6 text-ym-violet" />
                            <span className="text-sm font-bold text-ym-ink">
                              Kartu Fakta Disembunyikan
                            </span>
                            <span className="text-xs text-ym-secondary">
                              Ketuk untuk membuka lagi saat layar aman dari intipan Penebak.
                            </span>
                          </button>
                        ) : !mySecret || !mySecret.factTwist ? (
                          <div className="rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/45 p-5 text-center text-xs text-ym-dim">
                            Memuat kartu fakta rahasia...
                          </div>
                        ) : (
                          <div className="space-y-4">
                            <div
                              className={`rounded-xl border-2 px-4 py-3 flex items-start gap-3 bg-ym-bg dark:bg-ym-elevated ${
                                mySecret.isTruthTeller
                                  ? 'border-ym-emerald'
                                  : 'border-ym-violet'
                              }`}
                            >
                              <ShieldCheck
                                className={`w-5 h-5 shrink-0 mt-0.5 ${
                                  mySecret.isTruthTeller ? 'text-ym-emerald' : 'text-ym-violet'
                                }`}
                              />
                              <div className="text-xs leading-relaxed">
                                <p className="font-bold text-ym-ink">
                                  Pembawa Fakta Ronde Ini:{' '}
                                  <span
                                    className={
                                      mySecret.isTruthTeller ? 'text-ym-emerald' : 'text-ym-violet'
                                    }
                                  >
                                    {mySecret.truthTellerName}
                                    {mySecret.isTruthTeller ? ' (Kamu!)' : ''}
                                  </span>
                                </p>
                                <p className="text-ym-secondary mt-1">
                                  {mySecret.isTruthTeller
                                    ? 'Tugasmu menyampaikan isi fakta asli di dalam tanda kurung! Tetap kompak dengan Tim Bluffer agar Penebak ragu dan salah pilih (+1 poin untuk semua Bluffer).'
                                    : `Tugasmu mengarang bebas isi di dalam tanda kurung agar lebih meyakinkan daripada ${mySecret.truthTellerName}! Kalian satu tim, jika Penebak salah tebak semua Bluffer dapat +1 poin.`}
                                </p>
                              </div>
                            </div>

                            <div className="rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/45 p-4 space-y-3">
                              <p className="text-xs text-ym-dim font-bold">
                                Fakta Hari Ini
                              </p>
                              <p className="text-base sm:text-lg text-ym-ink leading-relaxed font-semibold">
                                {mySecret.factPrefix}
                                <span className="text-ym-violet font-bold bg-ym-surface dark:bg-ym-bg px-1.5 py-0.5 rounded-md">
                                  ({mySecret.factTwist})
                                </span>
                                {mySecret.factSuffix}
                              </p>
                              <p className="text-xs text-ym-secondary pt-2 border-t border-ym-border/30 leading-relaxed">
                                Bagian di dalam tanda kurung{' '}
                                <span className="text-ym-violet font-bold">(...)</span> adalah
                                ruang kreativitasmu! Pembawa Fakta membawakan fakta aslinya, sementara
                                Bluffer lain menggantinya dengan karangan yang meyakinkan.
                              </p>
                            </div>
                          </div>
                        )}
                      </section>
                    )}

                    {/* GUESSING PHASE PANEL */}
                    {fakta.phase === 'guessing' && (
                      <section className="bg-ym-surface border border-ym-accent/60 rounded-2xl p-5 space-y-4 shadow-sm">
                        <div className="flex items-start gap-3">
                          <UserCheck className="w-5 h-5 text-ym-accent shrink-0 mt-0.5" />
                          <div>
                            <h2 className="font-display text-base font-bold text-ym-ink">
                              {isGuesser
                                ? 'Saatnya Memilih! Siapa Pembawa Fakta Asli?'
                                : `Menunggu ${fakta.guesserName} Menunjuk Pembawa Fakta...`}
                            </h2>
                            <p className="text-xs text-ym-secondary mt-0.5">
                              {isGuesser
                                ? 'Pilih 1 pemain dari Tim Bluffer yang menurutmu menyampaikan fakta asli.'
                                : 'Tahan ekspresimu! Penebak sedang memutuskan siapa yang paling meyakinkan.'}
                            </p>
                          </div>
                        </div>

                        {isGuesser && (
                          <div className="space-y-3">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              {bluffers.map((candidate) => {
                                const selected = selectedSuspectUid === candidate.uid;
                                return (
                                  <button
                                    key={candidate.uid}
                                    type="button"
                                    disabled={actionBusy}
                                    onClick={() => setSelectedSuspectUid(candidate.uid)}
                                    className={`min-h-[52px] px-4 py-3 rounded-xl border text-left flex items-center gap-3 transition-colors cursor-pointer disabled:cursor-not-allowed ${
                                      selected
                                        ? 'bg-ym-accent-solid border-ym-ink text-ym-on-accent'
                                        : 'bg-ym-bg dark:bg-ym-elevated border-ym-border/50 hover:border-ym-ink text-ym-ink'
                                    }`}
                                  >
                                    <span
                                      className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold text-white shrink-0"
                                      style={{
                                        backgroundColor: candidate.avatarColor || '#5B4670',
                                      }}
                                    >
                                      {candidate.displayName.slice(0, 1).toUpperCase()}
                                    </span>
                                    <span className="text-sm font-bold truncate">
                                      {candidate.displayName}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>

                            <button
                              type="button"
                              disabled={actionBusy || !selectedSuspectUid}
                              onClick={() => void handleConfirmGuess()}
                              className="w-full min-h-[48px] rounded-xl bg-ym-accent-solid hover:opacity-90 text-ym-on-accent font-semibold text-sm transition-opacity cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              {actionBusy ? 'Memeriksa Tebakan...' : 'Konfirmasi Pilihan Penebak'}
                            </button>
                          </div>
                        )}
                      </section>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            )}

            {/* ROUND END */}
            {room.status === 'round_end' && fakta && (
              <section className="bg-ym-surface border border-ym-border/45 rounded-2xl p-5 space-y-5 shadow-sm">
                <div className="flex items-start gap-3">
                  <Trophy
                    className={`w-6 h-6 shrink-0 mt-0.5 ${
                      fakta.guesserWon ? 'text-ym-accent' : 'text-ym-violet'
                    }`}
                  />
                  <div>
                    <p className="text-xs font-semibold text-ym-dim">
                      Hasil Ronde #{room.roundNumber} · {fakta.revealedCategory ?? 'Fakta Unik'}
                    </p>
                    <h2 className="font-display text-xl font-bold text-ym-ink mt-0.5">
                      {fakta.guesserWon
                        ? `Penebak Menang! (+${fakta.guesserPoints ?? 0} Poin)`
                        : 'Tim Bluffer Menang! (+1 Poin Semua Bluffer)'}
                    </h2>
                    {room.lastRoundResult?.reason && (
                      <p className="text-sm text-ym-secondary mt-1 leading-relaxed">
                        {room.lastRoundResult.reason}
                      </p>
                    )}
                  </div>
                </div>

                {/* Full Revealed Fun Fact */}
                <div className="rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-violet/45 p-4 space-y-2">
                  <span className="text-xs text-ym-violet font-bold block">
                    Fakta Asli Lengkap
                  </span>
                  <p className="text-sm sm:text-base text-ym-ink leading-relaxed font-semibold">
                    {fakta.revealedFactPrefix}
                    <span className="text-ym-emerald font-bold">
                      ({fakta.revealedFactTwist})
                    </span>
                    {fakta.revealedFactSuffix}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="bg-ym-bg dark:bg-ym-elevated border border-ym-emerald/50 rounded-xl p-3.5">
                    <span className="text-xs font-bold text-ym-emerald block">Pembawa Fakta Asli</span>
                    <span className="text-base font-bold text-ym-ink mt-0.5 block">
                      {fakta.revealedTruthTellerName ?? '-'}
                    </span>
                  </div>
                  <div className="bg-ym-bg dark:bg-ym-elevated border border-ym-border/45 rounded-xl p-3.5">
                    <span className="text-xs font-medium text-ym-dim block">
                      Pilihan {fakta.guesserName}
                    </span>
                    <span
                      className={`text-base font-bold mt-0.5 block ${
                        fakta.guesserWon ? 'text-ym-emerald' : 'text-ym-rose'
                      }`}
                    >
                      {fakta.pickedName ?? '-'}
                    </span>
                  </div>
                </div>

                {isHost ? (
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <button
                      type="button"
                      disabled={actionBusy || activePlayersCount < 3}
                      onClick={() => void handleStartRound()}
                      className="flex-1 min-h-[46px] rounded-xl bg-ym-violet-solid hover:opacity-90 text-ym-on-violet font-semibold text-sm inline-flex items-center justify-center gap-2 transition-opacity cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Play className="w-4 h-4" />
                      <span>{actionBusy ? 'Menyiapkan...' : 'Ronde Berikutnya'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => void handleReturnLobby()}
                      className="min-h-[46px] px-4 rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/50 hover:border-ym-ink text-ym-ink font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Ubah Pengaturan</span>
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-ym-dim text-center">
                    Menunggu Host memulai ronde berikutnya atau kembali ke lobi.
                  </p>
                )}
              </section>
            )}
          </div>

          {/* Center Column */}
          <div
            className={`lg:col-span-3 space-y-5 ${
              mobileTab === 'pemain' ? 'block' : 'hidden lg:block'
            }`}
          >
            <FaktaHariIniPlayersPanel
              room={room}
              players={players}
              mySecret={mySecret}
              presence={presence}
              myUid={myUid}
            />
          </div>

          {/* Right Column */}
          <div
            className={`lg:col-span-4 ${
              mobileTab === 'obrolan' ? 'block' : 'hidden lg:block'
            }`}
          >
            <RoomChatPanel
              roomId={room.id}
              myUid={myUid}
              myName={myName}
              messages={messages}
              quickPrompts={FAKTA_HARI_INI_QUICK_PROMPTS_ID}
              promptLabel="Celetukan Cepat"
              emptyPlaceholder="Belum ada obrolan. Ceritakan versi faktamu atau ajukan pertanyaan ke Tim Bluffer!"
            />
          </div>
        </div>
      </main>

      {/* Mobile Bottom Thumb-Zone Navigation */}
      <nav
        aria-label="Navigasi ruang Fakta Hari Ini"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-ym-bg/95 backdrop-blur-md border-t border-ym-border/40 grid grid-cols-3"
      >
        <button
          type="button"
          onClick={() => setMobileTab('kartu')}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors cursor-pointer ${
            mobileTab === 'kartu' ? 'text-ym-violet' : 'text-ym-dim'
          }`}
        >
          <BookOpenCheck className="w-5 h-5" />
          <span>Kartu Fakta</span>
        </button>

        <button
          type="button"
          onClick={() => setMobileTab('obrolan')}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors cursor-pointer ${
            mobileTab === 'obrolan' ? 'text-ym-violet' : 'text-ym-dim'
          }`}
        >
          <MessageSquare className="w-5 h-5" />
          <span>Obrolan</span>
        </button>

        <button
          type="button"
          onClick={() => setMobileTab('pemain')}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors cursor-pointer ${
            mobileTab === 'pemain' ? 'text-ym-violet' : 'text-ym-dim'
          }`}
        >
          <Users className="w-5 h-5" />
          <span>Pemain ({players.length})</span>
        </button>
      </nav>
    </div>
  );
}
