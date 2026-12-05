'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  Eye,
  EyeOff,
  Flag,
  LogOut,
  MessageSquare,
  MessageSquareQuote,
  Play,
  RotateCcw,
  Send,
  ShieldAlert,
  Target,
  Trophy,
  Users,
} from 'lucide-react';
import { KATA_KATA_QUICK_PROMPTS_ID } from '@/lib/games/kata-kata/words-id';
import type {
  ChatMessage,
  PlayerSecretDoc,
  PresenceEntry,
  RoomDoc,
  RoomPlayerDoc,
  RoundResult,
} from '@/lib/games/types';
import {
  cancelKataKataVote,
  castKataKataVote,
  leaveRoom,
  resolveKataKataTimeout,
  returnKataKataToLobby,
  startKataKataRound,
  submitKataKataLastChanceGuess,
} from '@/lib/platform/room-service';
import { getEligibleMajorityVoterUids } from '@/lib/games/voting/engine';
import { AccusationVoteBanner } from '../session/AccusationVoteBanner';
import { RoomChatPanel } from '../spyfall/RoomChatPanel';
import { KataKataLobbySettings } from './KataKataLobbySettings';
import { KataKataPlayersPanel } from './KataKataPlayersPanel';

interface KataKataRoomViewProps {
  room: RoomDoc;
  players: RoomPlayerDoc[];
  mySecret: PlayerSecretDoc | null;
  revealedSecrets: Record<string, PlayerSecretDoc>;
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

export function KataKataRoomView({
  room,
  players,
  mySecret,
  revealedSecrets,
  messages,
  presence,
  myUid,
  myName,
  deviceUid,
  deviceName,
  onBeforeLeave,
  onExitToHub,
}: KataKataRoomViewProps) {
  const actualDeviceUid = deviceUid ?? myUid;
  const actualDeviceName = deviceName ?? myName;
  const [mobileTab, setMobileTab] = useState<MobileTab>('kartu');
  const [revealedRoundKey, setRevealedRoundKey] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [guessInput, setGuessInput] = useState('');
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const roundStateKey = `${room.id}:${room.roundNumber}:${room.status}:${myUid}`;
  const cardRevealed = revealedRoundKey === roundStateKey;

  useEffect(() => {
    if (room.status === 'lobby' || room.status === 'round_end') return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [room.status]);

  const remainingSec = useMemo(() => {
    if (!room.roundEndsAtMs) return 0;
    return Math.max(0, Math.ceil((room.roundEndsAtMs - nowMs) / 1000));
  }, [room.roundEndsAtMs, nowMs]);

  const formattedTime = useMemo(() => {
    const mins = Math.floor(remainingSec / 60);
    const secs = remainingSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }, [remainingSec]);

  const isHost = room.hostUid === actualDeviceUid;
  const activePlayersCount = players.filter((p) => !p.isBrb).length;
  const eliminatedSet = new Set(room.eliminatedUids ?? []);
  const amIEliminated = room.status !== 'lobby' && eliminatedSet.has(myUid);
  const eliminationLog = room.eliminationLog ?? [];
  const isTimerExpired =
    room.status === 'playing' && remainingSec === 0 && room.roundEndsAtMs > 0;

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
    setGuessInput('');
    try {
      await startKataKataRound({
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

  const handleCastVote = async (choice: 'yes' | 'no') => {
    setActionBusy(true);
    setActionError(null);
    try {
      await castKataKataVote({
        roomId: room.id,
        voterUid: myUid,
        voterName: myName,
        choice,
      });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gagal mengirim suara.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleCancelVote = async () => {
    setActionBusy(true);
    setActionError(null);
    try {
      await cancelKataKataVote({
        roomId: room.id,
        hostUid: myUid,
        hostName: myName,
      });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gagal membatalkan voting.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleLastChanceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guessInput.trim() || actionBusy) return;
    setActionBusy(true);
    setActionError(null);
    try {
      await submitKataKataLastChanceGuess({
        roomId: room.id,
        spyUid: myUid,
        spyName: myName,
        guessedWord: guessInput.trim(),
      });
      setGuessInput('');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gagal mengirim tebakan kata.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleLastChanceSurrender = async () => {
    setActionBusy(true);
    setActionError(null);
    try {
      await submitKataKataLastChanceGuess({
        roomId: room.id,
        spyUid: myUid,
        spyName: myName,
        surrender: true,
      });
      setGuessInput('');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gagal menyerah.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleTimeoutResolve = async () => {
    setActionBusy(true);
    setActionError(null);
    try {
      await resolveKataKataTimeout({
        roomId: room.id,
        actorUid: myUid,
        actorName: myName,
      });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gagal menyelesaikan ronde.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleReturnLobby = async () => {
    setActionBusy(true);
    setActionError(null);
    try {
      await returnKataKataToLobby({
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

  const activeVote = room.activeVote;
  const myPlayer = players.find((p) => p.uid === myUid);
  const eligibleVoterUids = useMemo(
    () =>
      getEligibleMajorityVoterUids({
        players,
        targetUid: activeVote?.targetUid,
        excludedUids: room.eliminatedUids ?? [],
      }),
    [players, activeVote?.targetUid, room.eliminatedUids],
  );

  const isCaughtFinalSpy =
    room.status === 'spy_guess' && room.pendingSpyGuess?.spyUid === myUid;

  const roundResult = room.lastRoundResult as RoundResult | null;
  const spyUidSet = new Set(roundResult?.spyUids ?? []);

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

            <span className="hidden sm:inline text-xs font-medium text-[#424C55] whitespace-nowrap">
              Yuk Main · Kata-Kata Hari Ini · Ronde #{room.roundNumber}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {room.status !== 'lobby' && (
              <div
                className={`min-h-[38px] px-3 rounded-xl border inline-flex items-center gap-1.5 font-mono-tabular text-sm font-bold ${
                  remainingSec <= 60 && room.status !== 'round_end'
                    ? 'bg-[#9F1239]/12 border-[#9F1239] text-[#9F1239]'
                    : 'bg-[#D1CCDC] border-[#886F68]/50 text-[#6E514A]'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>{room.status === 'round_end' ? 'Selesai' : formattedTime}</span>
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

        {/* Active Elimination Vote Banner (50% + 1 Majority Module) */}
        {room.status === 'voting' && activeVote && (
          <AccusationVoteBanner
            activeVote={activeVote}
            eligibleVoterUids={eligibleVoterUids}
            myUid={myUid}
            isHost={isHost}
            isBrb={Boolean(myPlayer?.isBrb)}
            isEliminated={amIEliminated}
            actionBusy={actionBusy}
            title={`Voting Eliminasi: Apakah ${activeVote.targetName} Penyusup?`}
            yesButtonLabel="Setuju, Eliminasi Dia"
            yesRecordedLabel="Setuju Eliminasi"
            accentBorderClassName="border-[#6E514A]"
            onCastVote={(choice) => void handleCastVote(choice)}
            onCancelVote={() => void handleCancelVote()}
          />
        )}

        {/* Final Caught Spy Last-Chance Word Guess */}
        {room.status === 'spy_guess' && room.pendingSpyGuess && (
          <section className="bg-[#D1CCDC] border border-[#9F1239]/60 rounded-2xl p-4 sm:p-5 space-y-4 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <Target className="w-5 h-5 text-[#9F1239] shrink-0 mt-0.5" />
                <div>
                  <h2 className="font-display text-sm sm:text-base font-bold text-[#3D2C2E]">
                    {isCaughtFinalSpy
                      ? 'Terbongkar! Kamu Penyusup Terakhir: Kesempatan Terakhir!'
                      : `${room.pendingSpyGuess.spyName} adalah Penyusup Terakhir!`}
                  </h2>
                  <p className="text-xs text-[#424C55] mt-0.5 leading-relaxed">
                    {isCaughtFinalSpy
                      ? 'Ketik Kata Warga yang menurutmu benar untuk membalikkan keadaan dan merebut kemenangan (+4 Poin)!'
                      : `Menunggu ${room.pendingSpyGuess.spyName} menebak Kata Warga pada Kesempatan Terakhir...`}
                  </p>
                </div>
              </div>
              {isHost && (
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={handleTimeoutResolve}
                  className="min-h-[40px] px-3 rounded-xl bg-[#F5EDF0] border border-[#886F68]/50 text-xs font-semibold text-[#3D2C2E] hover:border-[#3D2C2E] whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                >
                  Akhiri Paksa
                </button>
              )}
            </div>

            {isCaughtFinalSpy && (
              <form
                onSubmit={handleLastChanceSubmit}
                className="flex flex-col sm:flex-row items-stretch gap-2.5"
              >
                <input
                  type="text"
                  maxLength={80}
                  value={guessInput}
                  onChange={(e) => setGuessInput(e.target.value)}
                  placeholder="Ketik tebakan Kata Warga..."
                  className="flex-1 min-h-[46px] px-4 rounded-xl bg-[#F5EDF0] border border-[#886F68]/50 text-sm text-[#3D2C2E] placeholder:text-[#564B4D] focus:outline-none focus:border-[#3D2C2E]"
                />
                <button
                  type="submit"
                  disabled={actionBusy || !guessInput.trim()}
                  className="min-h-[46px] px-5 rounded-xl bg-[#9F1239] hover:bg-[#3D2C2E] text-[#F5EDF0] font-semibold text-sm inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Send className="w-4 h-4" />
                  <span>Kirim Tebakan</span>
                </button>
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => void handleLastChanceSurrender()}
                  className="min-h-[46px] px-4 rounded-xl bg-[#F5EDF0] border border-[#886F68]/50 hover:border-[#3D2C2E] text-[#3D2C2E] font-semibold text-xs whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  Menyerah
                </button>
              </form>
            )}
          </section>
        )}

        {/* Timer Expired Notice */}
        {isTimerExpired && (
          <section className="bg-[#D1CCDC] border border-[#6E514A]/70 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
            <div className="flex items-center gap-3">
              <Flag className="w-5 h-5 text-[#6E514A] shrink-0" />
              <div>
                <h2 className="text-sm font-bold text-[#3D2C2E]">Waktu Diskusi Habis!</h2>
                <p className="text-xs text-[#424C55]">
                  Selesaikan ronde untuk membuka Kata Warga, Kata Penyusup, dan menghitung poin.
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={actionBusy}
              onClick={handleTimeoutResolve}
              className="min-h-[44px] px-4 rounded-xl bg-[#6E514A] hover:bg-[#3D2C2E] text-[#F5EDF0] font-semibold text-xs whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              Selesaikan Ronde
            </button>
          </section>
        )}

        {/* Responsive 12-Col Tactical Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Column: Blind Word Card + Elimination Feed / Settings / Round Reveal */}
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
                      Lobi Kata-Kata Hari Ini
                    </h1>
                    <p className="text-xs text-[#424C55]">
                      Bagikan kode{' '}
                      <span className="font-mono-tabular text-[#3D2C2E] font-bold">
                        {room.code}
                      </span>{' '}
                      kepada teman. Minimal 3 pemain untuk memulai (minimal 5 pemain untuk mode 2 Penyusup).
                    </p>
                  </div>

                  {isHost ? (
                    <button
                      type="button"
                      disabled={actionBusy || activePlayersCount < 3}
                      onClick={handleStartRound}
                      className="w-full min-h-[48px] rounded-xl bg-[#6E514A] hover:bg-[#3D2C2E] text-[#F5EDF0] font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Play className="w-4 h-4" />
                      <span>
                        {actionBusy
                          ? 'Menyiapkan Ronde...'
                          : activePlayersCount < 3
                            ? `Menunggu Pemain Aktif (${activePlayersCount}/3 Minimal)`
                            : 'Mulai Kata-Kata Hari Ini'}
                      </span>
                    </button>
                  ) : (
                    <div className="rounded-xl bg-[#F5EDF0] border border-[#886F68]/45 px-4 py-3 text-xs font-medium text-[#424C55] text-center">
                      Menunggu Host memulai ronde...
                    </div>
                  )}
                </section>

                <KataKataLobbySettings room={room} isHost={isHost} />
              </>
            )}

            {/* ACTIVE GAME: TRUE BLIND PRIVACY SHIELD CARD */}
            {(room.status === 'playing' ||
              room.status === 'voting' ||
              room.status === 'spy_guess') && (
              <>
                <section className="bg-[#D1CCDC] border border-[#886F68]/45 rounded-2xl p-5 space-y-4 shadow-sm">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="font-display text-sm font-bold text-[#3D2C2E]">
                      Kartu Kata Rahasiamu
                    </h2>
                    <button
                      type="button"
                      onClick={() =>
                        setRevealedRoundKey((prev) =>
                          prev === roundStateKey ? null : roundStateKey,
                        )
                      }
                      className="min-h-[40px] px-3 rounded-xl bg-[#F5EDF0] border border-[#886F68]/50 hover:border-[#3D2C2E] text-xs font-semibold text-[#3D2C2E] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                    >
                      {cardRevealed ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5" />
                          <span>Sembunyikan</span>
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5" />
                          <span>Buka Kata</span>
                        </>
                      )}
                    </button>
                  </div>

                  {amIEliminated && !isCaughtFinalSpy && (
                    <div className="rounded-xl bg-[#F5EDF0] border border-[#886F68]/50 px-3.5 py-2.5 text-xs font-medium text-[#424C55]">
                      Kamu telah tereliminasi di ronde ini. Tetap rahasiakan katamu dan saksikan sisa permainan!
                    </div>
                  )}

                  {!cardRevealed ? (
                    <button
                      type="button"
                      onClick={() => setRevealedRoundKey(roundStateKey)}
                      className="w-full min-h-[148px] rounded-xl bg-[#F5EDF0] border border-dashed border-[#886F68] hover:border-[#6E514A] p-5 flex flex-col items-center justify-center gap-2 text-center transition-colors cursor-pointer"
                    >
                      <Eye className="w-6 h-6 text-[#6E514A]" />
                      <span className="text-sm font-bold text-[#3D2C2E]">
                        Ketuk untuk Melihat Kata Rahasiamu
                      </span>
                      <span className="text-xs text-[#424C55]">
                        Pastikan tidak ada teman yang mengintip layar ponselmu.
                      </span>
                    </button>
                  ) : !mySecret || !mySecret.secretWord ? (
                    <div className="rounded-xl bg-[#F5EDF0] border border-[#886F68]/45 p-5 text-center text-xs text-[#564B4D]">
                      Memuat kata rahasia milikmu...
                    </div>
                  ) : (
                    /* IDENTICAL styling for every single player: zero visual hint of Spy status! */
                    <div className="rounded-xl bg-[#F5EDF0] border-2 border-[#5B4670] p-5 space-y-3 text-center">
                      <div className="inline-flex items-center gap-2 text-[#5B4670]">
                        <MessageSquareQuote className="w-4 h-4 shrink-0" />
                        <span className="text-xs font-bold">
                          Kata Rahasiamu Ronde Ini
                        </span>
                      </div>
                      <p className="font-display text-2xl sm:text-3xl font-bold text-[#3D2C2E] tracking-tight">
                        {mySecret.secretWord}
                      </p>
                      <p className="text-xs text-[#424C55] leading-relaxed max-w-sm mx-auto">
                        Berikan petunjuk singkat yang cocok tanpa menyebut kata ini. Ingat, kamu tidak tahu apakah katamu milik Warga atau kamu adalah Penyusup!
                      </p>
                    </div>
                  )}
                </section>

                {/* Elimination Log */}
                {eliminationLog.length > 0 && (
                  <section className="bg-[#D1CCDC] border border-[#886F68]/45 rounded-2xl p-5 space-y-3 shadow-sm">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-display text-sm font-bold text-[#3D2C2E]">
                        Riwayat Eliminasi Ronde Ini
                      </h2>
                      <span className="text-xs text-[#564B4D] font-mono-tabular font-semibold">
                        {eliminationLog.length} Tereliminasi
                      </span>
                    </div>
                    <div className="divide-y divide-[#886F68]/30 rounded-xl bg-[#F5EDF0] border border-[#886F68]/45">
                      {eliminationLog.map((entry, idx) => (
                        <div
                          key={`${entry.uid}-${idx}`}
                          className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                        >
                          <span className="font-semibold text-[#3D2C2E] truncate">
                            {idx + 1}. {entry.displayName}
                          </span>
                          <span
                            className={`font-bold inline-flex items-center gap-1 shrink-0 ${
                              entry.wasSpy ? 'text-[#9F1239]' : 'text-[#166534]'
                            }`}
                          >
                            {entry.wasSpy && <ShieldAlert className="w-3.5 h-3.5" />}
                            <span>{entry.wasSpy ? 'Penyusup' : 'Warga'}</span>
                          </span>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {/* Compact Gameplay Guide Card */}
                <section className="bg-[#D1CCDC] border border-[#886F68]/45 rounded-2xl p-4 space-y-2 text-xs text-[#424C55] leading-relaxed shadow-sm">
                  <p className="font-bold text-[#3D2C2E]">Alur Permainan Kata-Kata Hari Ini</p>
                  <p>
                    1. Bergantian sebutkan 1 petunjuk singkat di obrolan atau langsung di meja.
                  </p>
                  <p>
                    2. Jika petunjuk seseorang terasa janggal, tekan <strong className="text-[#3D2C2E]">Tuduh</strong> di daftar pemain untuk voting eliminasi.
                  </p>
                  <p>
                    3. Saat Penyusup terakhir tertangkap, ia mendapat <strong className="text-[#6E514A]">1 Kesempatan Terakhir</strong> menebak Kata Warga!
                  </p>
                </section>
              </>
            )}

            {/* ROUND END SUMMARY & FULL WORD REVEAL */}
            {room.status === 'round_end' && roundResult && (
              <section className="bg-[#D1CCDC] border border-[#886F68]/45 rounded-2xl p-5 space-y-5 shadow-sm">
                <div className="flex items-start gap-3">
                  <Trophy
                    className={`w-6 h-6 shrink-0 mt-0.5 ${
                      roundResult.winnerTeam === 'warga' ? 'text-[#166534]' : 'text-[#9F1239]'
                    }`}
                  />
                  <div>
                    <p className="text-xs font-semibold text-[#564B4D]">
                      Hasil Ronde #{roundResult.roundNumber}
                    </p>
                    <h2 className="font-display text-xl font-bold text-[#3D2C2E] mt-0.5">
                      {roundResult.winnerTeam === 'warga'
                        ? 'Tim Warga Menang!'
                        : 'Tim Penyusup Menang!'}
                    </h2>
                    <p className="text-sm text-[#424C55] mt-1 leading-relaxed">
                      {roundResult.reason}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="bg-[#F5EDF0] border border-[#166534]/50 rounded-xl p-3.5">
                    <span className="text-xs font-bold text-[#166534] block">Kata Warga</span>
                    <span className="text-base font-bold text-[#3D2C2E] mt-0.5 block">
                      {roundResult.citizenWord || roundResult.locationName || '-'}
                    </span>
                  </div>
                  <div className="bg-[#F5EDF0] border border-[#9F1239]/50 rounded-xl p-3.5">
                    <span className="text-xs font-bold text-[#9F1239] block">Kata Penyusup</span>
                    <span className="text-base font-bold text-[#3D2C2E] mt-0.5 block">
                      {roundResult.spyWord || '-'}
                    </span>
                  </div>
                </div>

                <div className="bg-[#F5EDF0] border border-[#886F68]/45 rounded-xl p-3.5">
                  <span className="text-xs font-medium text-[#564B4D] block">Identitas Penyusup</span>
                  <span className="text-base font-bold text-[#9F1239] mt-0.5 block">
                    {roundResult.spyNames.length > 0
                      ? roundResult.spyNames.join(', ')
                      : '-'}
                  </span>
                </div>

                {/* Per-player Secret Word & True Role Reveal */}
                {Object.keys(revealedSecrets).length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-bold text-[#3D2C2E]">
                      Pembukaan Kata &amp; Peran Pemain
                    </h3>
                    <div className="divide-y divide-[#886F68]/30 rounded-xl bg-[#F5EDF0] border border-[#886F68]/45">
                      {players.map((p) => {
                        const sec = revealedSecrets[p.uid];
                        const isPlayerSpy = spyUidSet.has(p.uid);
                        return (
                          <div
                            key={p.uid}
                            className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                          >
                            <span className="font-semibold text-[#3D2C2E] truncate">
                              {p.displayName}
                            </span>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="text-[#424C55]">
                                {sec?.secretWord ?? '-'}
                              </span>
                              <span
                                className={`font-bold ${
                                  isPlayerSpy ? 'text-[#9F1239]' : 'text-[#166534]'
                                }`}
                              >
                                ({isPlayerSpy ? 'Penyusup' : 'Warga'})
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {isHost ? (
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <button
                      type="button"
                      disabled={actionBusy || activePlayersCount < 3}
                      onClick={handleStartRound}
                      className="flex-1 min-h-[46px] rounded-xl bg-[#6E514A] hover:bg-[#3D2C2E] text-[#F5EDF0] font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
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

          {/* Center Column: Alive/Eliminated Roster & Accusations */}
          <div
            className={`lg:col-span-3 space-y-5 ${
              mobileTab === 'pemain' ? 'block' : 'hidden lg:block'
            }`}
          >
            <KataKataPlayersPanel
              room={room}
              players={players}
              presence={presence}
              myUid={myUid}
              myName={myName}
            />
          </div>

          {/* Right Column: RTDB Real-Time Chat */}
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
              quickPrompts={KATA_KATA_QUICK_PROMPTS_ID}
              promptLabel="Ide Petunjuk"
              emptyPlaceholder="Belum ada pesan. Mulailah memberi petunjuk singkat untuk membongkar Penyusup!"
            />
          </div>
        </div>
      </main>

      {/* Mobile Bottom Thumb-Zone Navigation */}
      <nav
        aria-label="Navigasi ruang Kata-Kata Hari Ini"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-[#F5EDF0]/95 backdrop-blur-md border-t border-[#886F68]/40 grid grid-cols-3"
      >
        <button
          type="button"
          onClick={() => setMobileTab('kartu')}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors cursor-pointer ${
            mobileTab === 'kartu' ? 'text-[#6E514A]' : 'text-[#564B4D]'
          }`}
        >
          <MessageSquareQuote className="w-5 h-5" />
          <span>Kata Rahasia</span>
        </button>

        <button
          type="button"
          onClick={() => setMobileTab('obrolan')}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors cursor-pointer ${
            mobileTab === 'obrolan' ? 'text-[#6E514A]' : 'text-[#564B4D]'
          }`}
        >
          <MessageSquare className="w-5 h-5" />
          <span>Obrolan</span>
        </button>

        <button
          type="button"
          onClick={() => setMobileTab('pemain')}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors cursor-pointer ${
            mobileTab === 'pemain' ? 'text-[#6E514A]' : 'text-[#564B4D]'
          }`}
        >
          <Users className="w-5 h-5" />
          <span>Pemain ({players.length})</span>
        </button>
      </nav>
    </div>
  );
}
