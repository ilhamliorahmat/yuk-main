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
    <div className="min-h-screen bg-[#F5EDF0] text-[#3D2C2E] flex flex-col pb-20 lg:pb-8">
      {/* Compact Sticky Top HUD */}
      <header className="sticky top-0 z-30 h-14 bg-[#F5EDF0]/95 backdrop-blur-md border-b border-[#886F68]/35">
        <div className="max-w-7xl mx-auto h-full px-3 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              disabled={actionBusy}
              onClick={handleLeave}
              aria-label="Keluar dari ruang"
              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl bg-[#D1CCDC] border border-[#886F68]/50 hover:border-[#3D2C2E] text-[#3D2C2E] shrink-0 transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <LogOut className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleCopyCode}
              className="min-h-[40px] px-3 rounded-xl bg-[#D1CCDC] border border-[#886F68]/50 hover:border-[#3D2C2E] inline-flex items-center gap-2 shrink-0 transition-colors cursor-pointer"
              title="Salin kode ruang"
            >
              <span className="font-mono-tabular text-sm font-bold tracking-wider text-[#3D2C2E]">
                {room.code}
              </span>
              {copiedCode ? (
                <Check className="w-3.5 h-3.5 text-[#166534]" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-[#564B4D]" />
              )}
            </button>

            <span className="hidden sm:inline text-xs font-medium text-[#424C55] whitespace-nowrap truncate">
              Yuk Main · Fakta Hari Ini · Ronde #{room.roundNumber}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {room.status !== 'lobby' && (
              <div className="hidden md:inline-flex min-h-[38px] px-3 rounded-xl bg-[#D1CCDC] border border-[#886F68]/50 items-center gap-1.5 text-xs font-bold text-[#5B4670] whitespace-nowrap">
                <BookOpenCheck className="w-3.5 h-3.5" />
                <span>{phaseLabel} · Tanpa Timer</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleCopyInviteLink}
              className="min-h-[40px] px-3 rounded-xl bg-[#3D2C2E] hover:bg-[#424C55] text-[#F5EDF0] text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              {copiedLink ? 'Tersalin!' : 'Salin Tautan'}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-4">
        {actionError && (
          <div className="rounded-xl bg-[#9F1239]/10 border border-[#9F1239]/45 px-4 py-3 text-xs font-medium text-[#9F1239]">
            {actionError}
          </div>
        )}

        {/* Endless Phase Controller Bar */}
        {room.status === 'playing' && fakta && (
          <section className="bg-[#D1CCDC] border border-[#5B4670]/50 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
            <div className="min-w-0">
              <div className="text-xs text-[#5B4670] font-bold flex flex-wrap items-center gap-2">
                <span>{phaseLabel}</span>
                <span aria-hidden="true">·</span>
                <span>Penebak: {fakta.guesserName}</span>
                <span aria-hidden="true">·</span>
                <span>Pengendali Fase: {fakta.phaseControllerName}</span>
              </div>
              <p className="text-xs text-[#424C55] mt-1 leading-relaxed">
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
                  className="min-h-[44px] px-4 rounded-xl bg-[#5B4670] hover:bg-[#3D2C2E] text-[#F5EDF0] font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <span>{actionBusy ? 'Memproses...' : 'Fase Selanjutnya · Penebak Memilih'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => void handlePhaseChange('back')}
                  className="min-h-[44px] px-4 rounded-xl bg-[#F5EDF0] border border-[#886F68]/50 hover:border-[#3D2C2E] text-[#3D2C2E] font-semibold text-xs inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Kembali ke Diskusi</span>
                </button>
              )
            ) : (
              <span className="text-xs font-medium text-[#564B4D] whitespace-nowrap shrink-0">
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
                <section className="bg-[#D1CCDC] border border-[#886F68]/45 rounded-2xl p-5 space-y-4 shadow-sm">
                  <div className="space-y-1">
                    <h1 className="font-display text-lg font-bold text-[#3D2C2E]">
                      Lobi Fakta Hari Ini
                    </h1>
                    <p className="text-xs text-[#424C55] leading-relaxed">
                      Bagikan kode{' '}
                      <span className="font-mono-tabular text-[#3D2C2E] font-bold">
                        {room.code}
                      </span>{' '}
                      kepada teman. Minimal <strong className="text-[#3D2C2E]">3 pemain</strong>{' '}
                      (1 Penebak bergilir vs Tim Bluffer). Santai tanpa batas waktu!
                    </p>
                  </div>

                  {isHost ? (
                    <button
                      type="button"
                      disabled={actionBusy || activePlayersCount < 3}
                      onClick={() => void handleStartRound()}
                      className="w-full min-h-[48px] rounded-xl bg-[#5B4670] hover:bg-[#3D2C2E] text-[#F5EDF0] font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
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
                    <div className="rounded-xl bg-[#F5EDF0] border border-[#886F68]/45 px-4 py-3 text-xs font-medium text-[#424C55] text-center">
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
                    className="bg-[#D1CCDC] border border-[#5B4670]/55 rounded-2xl p-6 text-center space-y-5 shadow-sm"
                  >
                    <div className="mx-auto w-14 h-14 rounded-2xl bg-[#F5EDF0] border border-[#5B4670]/45 flex items-center justify-center text-[#5B4670]">
                      <Search className="w-7 h-7" />
                    </div>

                    <div className="space-y-2">
                      <p className="text-xs font-bold text-[#5B4670]">
                        Pengumuman Ronde #{room.roundNumber}
                      </p>
                      <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#3D2C2E] leading-tight text-balance">
                        {fakta.guesserName} jadi Penebak!
                      </h2>
                      <p className="text-xs sm:text-sm text-[#424C55] leading-relaxed max-w-sm mx-auto">
                        {isGuesser
                          ? 'Giliranmu menebak! Tutup kartu ini lalu bersiap menyimak cerita dari seluruh Tim Bluffer.'
                          : 'Kamu tergabung di Tim Bluffer bersama pemain lain. Tutup kartu ini untuk melihat Fakta Hari Ini dan siapa Pembawa Fakta Asli!'}
                      </p>
                    </div>

                    <div className="rounded-xl bg-[#F5EDF0] border border-[#886F68]/45 px-4 py-3 text-xs text-[#424C55] space-y-1">
                      <p>
                        Pengendali Fase Ronde Ini:{' '}
                        <strong className="text-[#3D2C2E]">{fakta.phaseControllerName}</strong>
                      </p>
                      <p className="text-[#564B4D]">
                        Skor: Penebak menang{' '}
                        <span className="font-mono-tabular text-[#6E514A] font-bold">
                          +{potentialGuesserPoints}
                        </span>{' '}
                        · Tim Bluffer menang{' '}
                        <span className="font-mono-tabular text-[#5B4670] font-bold">
                          +1 semua Bluffer
                        </span>
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setDismissedAnnouncementKey(roundKey)}
                      className="w-full min-h-[48px] rounded-xl bg-[#5B4670] hover:bg-[#3D2C2E] text-[#F5EDF0] font-semibold text-sm transition-colors cursor-pointer"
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
                      <section className="bg-[#D1CCDC] border border-[#6E514A]/55 rounded-2xl p-5 space-y-4 shadow-sm">
                        <div className="flex items-start gap-3">
                          <Search className="w-5 h-5 text-[#6E514A] shrink-0 mt-0.5" />
                          <div>
                            <p className="text-xs text-[#6E514A] font-bold">
                              Peranmu Ronde Ini · Penebak
                            </p>
                            <h2 className="font-display text-lg font-bold text-[#3D2C2E] mt-0.5">
                              Temukan 1 Pembawa Fakta Asli!
                            </h2>
                          </div>
                        </div>

                        <p className="text-sm text-[#424C55] leading-relaxed">
                          Seluruh Tim Bluffer ({bluffers.length} pemain) tahu fakta sebenarnya, tetapi{' '}
                          <strong className="text-[#3D2C2E]">hanya 1 orang</strong> yang bertugas
                          menyampaikan fakta asli, sedangkan sisanya mengarang bebas di dalam tanda
                          kurung!
                        </p>

                        <div className="rounded-xl bg-[#F5EDF0] border border-[#886F68]/45 px-4 py-3 text-xs text-[#424C55] space-y-1">
                          <p>
                            Jika tebakanmu tepat:{' '}
                            <strong className="font-mono-tabular text-[#166534]">
                              +{potentialGuesserPoints} poin
                            </strong>{' '}
                            untukmu!
                          </p>
                          <p>
                            Jika kamu terkecoh:{' '}
                            <strong className="font-mono-tabular text-[#5B4670]">
                              +1 poin
                            </strong>{' '}
                            untuk setiap anggota Tim Bluffer.
                          </p>
                        </div>

                        {fakta.phase === 'discussion' && (
                          <p className="text-xs text-[#564B4D]">
                            Dengarkan cerita mereka di obrolan atau suara. Saat semua selesai,{' '}
                            <strong className="text-[#3D2C2E]">{fakta.phaseControllerName}</strong>{' '}
                            akan membuka fase pilihan untukmu.
                          </p>
                        )}
                      </section>
                    ) : (
                      <section className="bg-[#D1CCDC] border border-[#886F68]/45 rounded-2xl p-5 space-y-4 shadow-sm">
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <p className="text-xs text-[#5B4670] font-bold">
                              Kartu Tim Bluffer · {mySecret?.factCategory ?? 'Fakta Unik'}
                            </p>
                            <h2 className="font-display text-base font-bold text-[#3D2C2E] mt-0.5">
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
                            className="min-h-[40px] px-3 rounded-xl bg-[#F5EDF0] border border-[#886F68]/50 hover:border-[#3D2C2E] text-xs font-semibold text-[#3D2C2E] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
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
                            className="w-full min-h-[140px] rounded-xl bg-[#F5EDF0] border border-dashed border-[#886F68] hover:border-[#5B4670] p-5 flex flex-col items-center justify-center gap-2 text-center transition-colors cursor-pointer"
                          >
                            <Eye className="w-6 h-6 text-[#5B4670]" />
                            <span className="text-sm font-bold text-[#3D2C2E]">
                              Kartu Fakta Disembunyikan
                            </span>
                            <span className="text-xs text-[#424C55]">
                              Ketuk untuk membuka lagi saat layar aman dari intipan Penebak.
                            </span>
                          </button>
                        ) : !mySecret || !mySecret.factTwist ? (
                          <div className="rounded-xl bg-[#F5EDF0] border border-[#886F68]/45 p-5 text-center text-xs text-[#564B4D]">
                            Memuat kartu fakta rahasia...
                          </div>
                        ) : (
                          <div className="space-y-4">
                            <div
                              className={`rounded-xl border-2 px-4 py-3 flex items-start gap-3 bg-[#F5EDF0] ${
                                mySecret.isTruthTeller
                                  ? 'border-[#166534]'
                                  : 'border-[#5B4670]'
                              }`}
                            >
                              <ShieldCheck
                                className={`w-5 h-5 shrink-0 mt-0.5 ${
                                  mySecret.isTruthTeller ? 'text-[#166534]' : 'text-[#5B4670]'
                                }`}
                              />
                              <div className="text-xs leading-relaxed">
                                <p className="font-bold text-[#3D2C2E]">
                                  Pembawa Fakta Ronde Ini:{' '}
                                  <span
                                    className={
                                      mySecret.isTruthTeller ? 'text-[#166534]' : 'text-[#5B4670]'
                                    }
                                  >
                                    {mySecret.truthTellerName}
                                    {mySecret.isTruthTeller ? ' (Kamu!)' : ''}
                                  </span>
                                </p>
                                <p className="text-[#424C55] mt-1">
                                  {mySecret.isTruthTeller
                                    ? 'Tugasmu menyampaikan isi fakta asli di dalam tanda kurung! Tetap kompak dengan Tim Bluffer agar Penebak ragu dan salah pilih (+1 poin untuk semua Bluffer).'
                                    : `Tugasmu mengarang bebas isi di dalam tanda kurung agar lebih meyakinkan daripada ${mySecret.truthTellerName}! Kalian satu tim, jika Penebak salah tebak semua Bluffer dapat +1 poin.`}
                                </p>
                              </div>
                            </div>

                            <div className="rounded-xl bg-[#F5EDF0] border border-[#886F68]/45 p-4 space-y-3">
                              <p className="text-xs text-[#564B4D] font-bold">
                                Fakta Hari Ini
                              </p>
                              <p className="text-base sm:text-lg text-[#3D2C2E] leading-relaxed font-semibold">
                                {mySecret.factPrefix}
                                <span className="text-[#5B4670] font-bold bg-[#D1CCDC] px-1.5 py-0.5 rounded-md">
                                  ({mySecret.factTwist})
                                </span>
                                {mySecret.factSuffix}
                              </p>
                              <p className="text-xs text-[#424C55] pt-2 border-t border-[#886F68]/30 leading-relaxed">
                                Bagian di dalam tanda kurung{' '}
                                <span className="text-[#5B4670] font-bold">(...)</span> adalah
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
                      <section className="bg-[#D1CCDC] border border-[#6E514A]/60 rounded-2xl p-5 space-y-4 shadow-sm">
                        <div className="flex items-start gap-3">
                          <UserCheck className="w-5 h-5 text-[#6E514A] shrink-0 mt-0.5" />
                          <div>
                            <h2 className="font-display text-base font-bold text-[#3D2C2E]">
                              {isGuesser
                                ? 'Saatnya Memilih! Siapa Pembawa Fakta Asli?'
                                : `Menunggu ${fakta.guesserName} Menunjuk Pembawa Fakta...`}
                            </h2>
                            <p className="text-xs text-[#424C55] mt-0.5">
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
                                        ? 'bg-[#6E514A] border-[#3D2C2E] text-[#F5EDF0]'
                                        : 'bg-[#F5EDF0] border-[#886F68]/50 hover:border-[#3D2C2E] text-[#3D2C2E]'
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
                              className="w-full min-h-[48px] rounded-xl bg-[#6E514A] hover:bg-[#3D2C2E] text-[#F5EDF0] font-semibold text-sm transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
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
              <section className="bg-[#D1CCDC] border border-[#886F68]/45 rounded-2xl p-5 space-y-5 shadow-sm">
                <div className="flex items-start gap-3">
                  <Trophy
                    className={`w-6 h-6 shrink-0 mt-0.5 ${
                      fakta.guesserWon ? 'text-[#6E514A]' : 'text-[#5B4670]'
                    }`}
                  />
                  <div>
                    <p className="text-xs font-semibold text-[#564B4D]">
                      Hasil Ronde #{room.roundNumber} · {fakta.revealedCategory ?? 'Fakta Unik'}
                    </p>
                    <h2 className="font-display text-xl font-bold text-[#3D2C2E] mt-0.5">
                      {fakta.guesserWon
                        ? `Penebak Menang! (+${fakta.guesserPoints ?? 0} Poin)`
                        : 'Tim Bluffer Menang! (+1 Poin Semua Bluffer)'}
                    </h2>
                    {room.lastRoundResult?.reason && (
                      <p className="text-sm text-[#424C55] mt-1 leading-relaxed">
                        {room.lastRoundResult.reason}
                      </p>
                    )}
                  </div>
                </div>

                {/* Full Revealed Fun Fact */}
                <div className="rounded-xl bg-[#F5EDF0] border border-[#5B4670]/45 p-4 space-y-2">
                  <span className="text-xs text-[#5B4670] font-bold block">
                    Fakta Asli Lengkap
                  </span>
                  <p className="text-sm sm:text-base text-[#3D2C2E] leading-relaxed font-semibold">
                    {fakta.revealedFactPrefix}
                    <span className="text-[#166534] font-bold">
                      ({fakta.revealedFactTwist})
                    </span>
                    {fakta.revealedFactSuffix}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="bg-[#F5EDF0] border border-[#166534]/50 rounded-xl p-3.5">
                    <span className="text-xs font-bold text-[#166534] block">Pembawa Fakta Asli</span>
                    <span className="text-base font-bold text-[#3D2C2E] mt-0.5 block">
                      {fakta.revealedTruthTellerName ?? '-'}
                    </span>
                  </div>
                  <div className="bg-[#F5EDF0] border border-[#886F68]/45 rounded-xl p-3.5">
                    <span className="text-xs font-medium text-[#564B4D] block">
                      Pilihan {fakta.guesserName}
                    </span>
                    <span
                      className={`text-base font-bold mt-0.5 block ${
                        fakta.guesserWon ? 'text-[#166534]' : 'text-[#9F1239]'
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
                      className="flex-1 min-h-[46px] rounded-xl bg-[#5B4670] hover:bg-[#3D2C2E] text-[#F5EDF0] font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Play className="w-4 h-4" />
                      <span>{actionBusy ? 'Menyiapkan...' : 'Ronde Berikutnya'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => void handleReturnLobby()}
                      className="min-h-[46px] px-4 rounded-xl bg-[#F5EDF0] border border-[#886F68]/50 hover:border-[#3D2C2E] text-[#3D2C2E] font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Ubah Pengaturan</span>
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-[#564B4D] text-center">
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
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-[#F5EDF0]/95 backdrop-blur-md border-t border-[#886F68]/40 grid grid-cols-3"
      >
        <button
          type="button"
          onClick={() => setMobileTab('kartu')}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors cursor-pointer ${
            mobileTab === 'kartu' ? 'text-[#5B4670]' : 'text-[#564B4D]'
          }`}
        >
          <BookOpenCheck className="w-5 h-5" />
          <span>Kartu Fakta</span>
        </button>

        <button
          type="button"
          onClick={() => setMobileTab('obrolan')}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors cursor-pointer ${
            mobileTab === 'obrolan' ? 'text-[#5B4670]' : 'text-[#564B4D]'
          }`}
        >
          <MessageSquare className="w-5 h-5" />
          <span>Obrolan</span>
        </button>

        <button
          type="button"
          onClick={() => setMobileTab('pemain')}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors cursor-pointer ${
            mobileTab === 'pemain' ? 'text-[#5B4670]' : 'text-[#564B4D]'
          }`}
        >
          <Users className="w-5 h-5" />
          <span>Pemain ({players.length})</span>
        </button>
      </nav>
    </div>
  );
}
