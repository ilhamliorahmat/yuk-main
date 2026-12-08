'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Crosshair,
  Eye,
  EyeOff,
  HeartPulse,
  LogOut,
  MessageSquare,
  Moon,
  Play,
  RotateCcw,
  Shield,
  Skull,
  Sun,
  Trophy,
  Users,
  Vote,
} from 'lucide-react';
import { MALAM_SILUMAN_ROLES, MALAM_SILUMAN_QUICK_PROMPTS_ID } from '@/lib/games/malam-siluman/roles-id';
import type {
  ChatMessage,
  PlayerSecretDoc,
  PresenceEntry,
  RoomDoc,
  RoomPlayerDoc,
  WerewolfRoleId,
} from '@/lib/games/types';
import {
  advanceMalamSilumanDayPhase,
  castMalamSilumanVote,
  leaveRoom,
  resolveMalamSilumanNight,
  resolveMalamSilumanVote,
  returnMalamSilumanToLobby,
  startMalamSilumanRound,
  submitMalamSilumanHunterShot,
  submitMalamSilumanNightAction,
} from '@/lib/platform/room-service';
import { RoomChatPanel } from '../spyfall/RoomChatPanel';
import { MalamSilumanLobbySettings } from './MalamSilumanLobbySettings';
import { MalamSilumanPlayersPanel } from './MalamSilumanPlayersPanel';

interface MalamSilumanRoomViewProps {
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

type MobileTab = 'desa' | 'obrolan' | 'pemain';

export function MalamSilumanRoomView({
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
}: MalamSilumanRoomViewProps) {
  const actualDeviceUid = deviceUid ?? myUid;
  const actualDeviceName = deviceName ?? myName;
  const [mobileTab, setMobileTab] = useState<MobileTab>('desa');
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [hiddenCardKey, setHiddenCardKey] = useState<string | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);
  const [selectedNightTarget, setSelectedNightTarget] = useState<string | null>(null);
  const [selectedVoteTarget, setSelectedVoteTarget] = useState<string | null>(null);
  const [selectedHunterTarget, setSelectedHunterTarget] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const autoResolvedNightRef = useRef<string | null>(null);
  const autoResolvedVoteRef = useRef<string | null>(null);

  const isHost = room.hostUid === actualDeviceUid;
  const activePlayers = players.filter((p) => !p.isBrb);
  const activePlayersCount = activePlayers.length;
  const ms = room.malamSilumanState;
  const roundKey = `${room.id}:${room.currentRoundId}:${myUid}`;
  const isCardHidden = hiddenCardKey === roundKey;

  const myRole: WerewolfRoleId | null = mySecret?.wolfRole ?? null;
  const myRoleMeta = myRole ? MALAM_SILUMAN_ROLES[myRole] : null;
  const isMyAlive = Boolean(ms && ms.livingUids.includes(myUid));
  const isParticipant = Boolean(ms && ms.participantUids.includes(myUid));
  const hasSubmittedNight = Boolean(ms && ms.submittedNightUids.includes(myUid));
  const hasSubmittedVote = Boolean(ms && ms.submittedVoteUids.includes(myUid));

  const fellowWolfUidSet = useMemo(() => {
    const set = new Set<string>();
    for (const fw of mySecret?.fellowWolves ?? []) {
      set.add(fw.uid);
    }
    return set;
  }, [mySecret?.fellowWolves]);

  const livingPlayers = useMemo(() => {
    if (!ms) return [];
    const livingSet = new Set(ms.livingUids);
    return players.filter((p) => livingSet.has(p.uid));
  }, [ms, players]);

  const pendingCoSeatNight = useMemo(() => {
    if (!ms || room.status !== 'playing' || ms.phase !== 'night') return null;
    const submitted = new Set(ms.submittedNightUids);
    return (
      players.find(
        (p) =>
          p.uid !== myUid &&
          (p.controllerUid ?? p.uid) === actualDeviceUid &&
          ms.livingUids.includes(p.uid) &&
          !submitted.has(p.uid),
      ) ?? null
    );
  }, [ms, room.status, myUid, players, actualDeviceUid]);

  const pendingCoSeatVote = useMemo(() => {
    if (!ms || room.status !== 'playing' || ms.phase !== 'day_voting') return null;
    const submitted = new Set(ms.submittedVoteUids);
    return (
      players.find(
        (p) =>
          p.uid !== myUid &&
          (p.controllerUid ?? p.uid) === actualDeviceUid &&
          ms.livingUids.includes(p.uid) &&
          !submitted.has(p.uid),
      ) ?? null
    );
  }, [ms, room.status, myUid, players, actualDeviceUid]);

  const ownedPendingHunterSeat = useMemo(() => {
    if (!ms || room.status !== 'playing' || ms.phase !== 'hunter_revenge' || !ms.pendingHunterUid) {
      return null;
    }
    if (ms.pendingHunterUid === myUid) return null;
    return (
      players.find(
        (p) =>
          p.uid === ms.pendingHunterUid &&
          (p.controllerUid ?? p.uid) === actualDeviceUid,
      ) ?? null
    );
  }, [ms, room.status, myUid, players, actualDeviceUid]);

  // Host auto-resolves Night once all living players have submitted
  useEffect(() => {
    if (
      !isHost ||
      room.status !== 'playing' ||
      !ms ||
      ms.phase !== 'night' ||
      ms.livingUids.length === 0 ||
      ms.submittedNightUids.length < ms.livingUids.length
    ) {
      return;
    }

    const resolveKey = `${room.id}:${room.currentRoundId}:n${ms.nightNumber}`;
    if (autoResolvedNightRef.current === resolveKey) return;
    autoResolvedNightRef.current = resolveKey;

    void resolveMalamSilumanNight({
      roomId: room.id,
      hostUid: actualDeviceUid,
      hostName: actualDeviceName,
    }).catch((err) => {
      autoResolvedNightRef.current = null;
      setActionError(err instanceof Error ? err.message : 'Gagal menyelesaikan fase Malam.');
    });
  }, [isHost, room.status, room.id, room.currentRoundId, ms, actualDeviceUid, actualDeviceName]);

  // Host auto-resolves Day Vote once all living players have voted
  useEffect(() => {
    if (
      !isHost ||
      room.status !== 'playing' ||
      !ms ||
      ms.phase !== 'day_voting' ||
      ms.livingUids.length === 0 ||
      ms.submittedVoteUids.length < ms.livingUids.length
    ) {
      return;
    }

    const resolveKey = `${room.id}:${room.currentRoundId}:d${ms.dayNumber}`;
    if (autoResolvedVoteRef.current === resolveKey) return;
    autoResolvedVoteRef.current = resolveKey;

    void resolveMalamSilumanVote({
      roomId: room.id,
      hostUid: actualDeviceUid,
      hostName: actualDeviceName,
    }).catch((err) => {
      autoResolvedVoteRef.current = null;
      setActionError(err instanceof Error ? err.message : 'Gagal menghitung voting siang.');
    });
  }, [isHost, room.status, room.id, room.currentRoundId, ms, actualDeviceUid, actualDeviceName]);

  const phaseLabel =
    room.status === 'lobby'
      ? 'Lobi Desa'
      : room.status === 'round_end'
        ? 'Pengungkapan'
        : ms?.phase === 'night'
          ? `Malam #${ms.nightNumber}`
          : ms?.phase === 'dawn'
            ? `Fajar #${ms.dayNumber}`
            : ms?.phase === 'day_discussion'
              ? `Diskusi Siang #${ms.dayNumber}`
              : ms?.phase === 'day_voting'
                ? `Voting Siang #${ms.dayNumber}`
                : ms?.phase === 'hunter_revenge'
                  ? 'Tembakan Terakhir'
                  : 'Berlangsung';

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
    setSelectedNightTarget(null);
    setSelectedVoteTarget(null);
    setSelectedHunterTarget(null);
    autoResolvedNightRef.current = null;
    autoResolvedVoteRef.current = null;
    try {
      await startMalamSilumanRound({
        roomId: room.id,
        actorUid: actualDeviceUid,
        actorName: actualDeviceName,
      });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gagal memulai Malam Siluman.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleSubmitNight = async (overrideTarget?: string) => {
    const target = overrideTarget ?? selectedNightTarget;
    if (!target || actionBusy) return;
    setActionBusy(true);
    setActionError(null);
    try {
      await submitMalamSilumanNightAction({
        roomId: room.id,
        actorUid: myUid,
        actorName: myName,
        targetUid: target,
      });
      setSelectedNightTarget(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gagal mengirim aksi malam.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleManualResolveNight = async () => {
    if (!isHost || actionBusy) return;
    setActionBusy(true);
    setActionError(null);
    try {
      await resolveMalamSilumanNight({
        roomId: room.id,
        hostUid: actualDeviceUid,
        hostName: actualDeviceName,
      });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gagal menutup fase Malam.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleAdvancePhase = async (nextPhase: 'day_discussion' | 'day_voting') => {
    if (!isHost || actionBusy) return;
    setActionBusy(true);
    setActionError(null);
    try {
      await advanceMalamSilumanDayPhase({
        roomId: room.id,
        hostUid: actualDeviceUid,
        hostName: actualDeviceName,
        nextPhase,
      });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gagal memindahkan fase.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleCastVote = async (overrideTarget?: string) => {
    const target = overrideTarget ?? selectedVoteTarget;
    if (!target || actionBusy) return;
    setActionBusy(true);
    setActionError(null);
    try {
      await castMalamSilumanVote({
        roomId: room.id,
        voterUid: myUid,
        voterName: myName,
        targetUid: target,
      });
      setSelectedVoteTarget(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gagal mengirim suara voting.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleManualResolveVote = async () => {
    if (!isHost || actionBusy) return;
    setActionBusy(true);
    setActionError(null);
    try {
      await resolveMalamSilumanVote({
        roomId: room.id,
        hostUid: actualDeviceUid,
        hostName: actualDeviceName,
      });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gagal menghitung voting.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleHunterShot = async (skip = false) => {
    if (actionBusy) return;
    if (!skip && !selectedHunterTarget) return;
    setActionBusy(true);
    setActionError(null);
    try {
      await submitMalamSilumanHunterShot({
        roomId: room.id,
        actorUid: skip && isHost && ms?.pendingHunterUid !== myUid ? actualDeviceUid : myUid,
        actorName: skip && isHost && ms?.pendingHunterUid !== myUid ? actualDeviceName : myName,
        targetUid: skip ? '' : selectedHunterTarget ?? '',
        skip,
      });
      setSelectedHunterTarget(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gagal melepaskan tembakan.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleReturnLobby = async () => {
    if (actionBusy) return;
    setActionBusy(true);
    setActionError(null);
    try {
      await returnMalamSilumanToLobby({
        roomId: room.id,
        hostUid: actualDeviceUid,
        hostName: actualDeviceName,
      });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gagal kembali ke lobi.');
    } finally {
      setActionBusy(false);
    }
  };

  // Determine available targets during Night based on active player's secret role
  const isWolfActor = myRole === 'siluman' || myRole === 'siluman_bayangan';
  const isPowerNightRole = isWolfActor || myRole === 'penerawang' || myRole === 'tabib';
  const nightTargetCandidates = useMemo(() => {
    if (!ms) return [];
    if (isWolfActor) {
      return livingPlayers.filter((p) => !fellowWolfUidSet.has(p.uid));
    }
    if (myRole === 'penerawang') {
      return livingPlayers.filter((p) => p.uid !== myUid);
    }
    if (myRole === 'tabib') {
      return livingPlayers;
    }
    return [];
  }, [ms, isWolfActor, livingPlayers, fellowWolfUidSet, myRole, myUid]);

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
              Yuk Main · Malam Siluman · Ronde #{room.roundNumber}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {room.status !== 'lobby' && (
              <div className="hidden md:inline-flex min-h-[38px] px-3 rounded-xl bg-ym-surface border border-ym-border/50 items-center gap-1.5 text-xs font-bold text-ym-rose whitespace-nowrap">
                <Moon className="w-3.5 h-3.5" />
                <span>{phaseLabel}</span>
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

        {ownedPendingHunterSeat && (
          <div className="rounded-xl bg-ym-accent/15 border border-ym-accent/45 px-4 py-3 text-xs font-medium text-ym-ink leading-relaxed">
            <strong className="font-bold">{ownedPendingHunterSeat.displayName}</strong> (kursi Numpang di HP ini) gugur sebagai <strong>Pemburu</strong>! Ketuk namanya di bilah atas untuk melepaskan Tembakan Terakhir.
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Column: Lobby / Secret Role + Night/Dawn/Day/Vote/Hunter/Reveal */}
          <div
            className={`lg:col-span-6 space-y-5 ${
              mobileTab === 'desa' ? 'block' : 'hidden lg:block'
            }`}
          >
            {/* LOBBY */}
            {room.status === 'lobby' && (
              <>
                <section className="bg-ym-surface border border-ym-border/45 rounded-2xl p-5 space-y-4 shadow-sm">
                  <div className="space-y-1">
                    <h1 className="font-display text-lg font-bold text-ym-ink">
                      Lobi Malam Siluman
                    </h1>
                    <p className="text-xs text-ym-secondary leading-relaxed">
                      Bagikan kode{' '}
                      <span className="font-mono-tabular text-ym-ink font-bold">
                        {room.code}
                      </span>{' '}
                      kepada teman. Minimal <strong className="text-ym-ink">4 pemain aktif</strong>{' '}
                      untuk memulai permainan dengan narator otomatis!
                    </p>
                  </div>

                  {isHost ? (
                    <button
                      type="button"
                      disabled={actionBusy || activePlayersCount < 4}
                      onClick={() => void handleStartRound()}
                      className="w-full min-h-[48px] rounded-xl bg-ym-rose-solid hover:opacity-90 text-ym-on-rose font-semibold text-sm inline-flex items-center justify-center gap-2 transition-opacity cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Play className="w-4 h-4" />
                      <span>
                        {actionBusy
                          ? 'Menurunkan Malam...'
                          : activePlayersCount < 4
                            ? `Menunggu Pemain Aktif (${activePlayersCount}/4 Minimal)`
                            : 'Mulai Malam Siluman'}
                      </span>
                    </button>
                  ) : (
                    <div className="rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/45 px-4 py-3 text-xs font-medium text-ym-secondary text-center">
                      Menunggu Host memulai Malam Siluman...
                    </div>
                  )}
                </section>

                <MalamSilumanLobbySettings
                  room={room}
                  isHost={isHost}
                  activePlayersCount={activePlayersCount}
                />
              </>
            )}

            {/* ACTIVE GAMEPLAY */}
            {room.status === 'playing' && ms && (
              <>
                {/* Secret Role Card (Tap-to-Hide) */}
                <section
                  className={`bg-ym-surface border rounded-2xl p-5 space-y-3 shadow-sm ${
                    myRoleMeta?.team === 'siluman'
                      ? 'border-ym-rose/55'
                      : myRoleMeta?.team === 'netral'
                        ? 'border-ym-accent/55'
                        : 'border-ym-cyan/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-ym-dim font-semibold">
                        {phaseLabel} · {ms.livingUids.length}/{ms.participantUids.length} warga hidup
                      </p>
                      <h2 className="font-display text-base font-bold text-ym-ink mt-0.5 truncate">
                        Identitas Rahasia ({myName})
                      </h2>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setHiddenCardKey((prev) => (prev === roundKey ? null : roundKey))
                      }
                      className="min-h-[40px] px-3 rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/50 hover:border-ym-ink text-xs font-semibold text-ym-ink inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                    >
                      {isCardHidden ? (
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

                  {isCardHidden ? (
                    <button
                      type="button"
                      onClick={() => setHiddenCardKey(null)}
                      className="w-full min-h-[92px] rounded-xl bg-ym-bg dark:bg-ym-elevated border border-dashed border-ym-border hover:border-ym-rose p-4 flex flex-col items-center justify-center gap-1.5 text-center transition-colors cursor-pointer"
                    >
                      <Eye className="w-5 h-5 text-ym-rose" />
                      <span className="text-sm font-bold text-ym-ink">
                        Identitas Disembunyikan
                      </span>
                      <span className="text-xs text-ym-secondary">
                        Ketuk untuk membuka kembali saat layar aman dari teman di sebelahmu.
                      </span>
                    </button>
                  ) : !isParticipant ? (
                    <div className="rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/45 p-4 text-xs text-ym-dim text-center">
                      Kamu sedang BRB saat ronde dimulai (menjadi penonton sampai ronde berikutnya).
                    </div>
                  ) : !mySecret || !myRoleMeta ? (
                    <div className="rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/45 p-4 text-xs text-ym-dim text-center">
                      Memuat kartu peranmu...
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div
                        className={`rounded-xl border-2 bg-ym-bg dark:bg-ym-elevated p-4 space-y-2 ${
                          myRoleMeta.team === 'siluman'
                            ? 'border-ym-rose'
                            : myRoleMeta.team === 'netral'
                              ? 'border-ym-accent'
                              : 'border-ym-emerald'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <span
                              className={`text-[11px] font-bold block ${
                                myRoleMeta.team === 'siluman'
                                  ? 'text-ym-rose'
                                  : myRoleMeta.team === 'netral'
                                    ? 'text-ym-accent'
                                    : 'text-ym-emerald'
                              }`}
                            >
                              {myRoleMeta.teamLabel}
                            </span>
                            <span className="font-display text-xl sm:text-2xl font-bold text-ym-ink">
                              {myRoleMeta.name}
                            </span>
                          </div>
                          {!isMyAlive && (
                            <span className="px-2.5 py-1 rounded-lg bg-ym-surface border border-ym-rose/50 text-xs font-bold text-ym-rose inline-flex items-center gap-1">
                              <Skull className="w-3.5 h-3.5" />
                              Gugur
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-ym-secondary leading-relaxed">
                          {myRoleMeta.summary}
                        </p>

                        {isWolfActor && (mySecret.fellowWolves?.length ?? 0) > 1 && (
                          <div className="pt-2 border-t border-ym-rose/25 text-xs text-ym-rose">
                            <span className="font-bold">Rekan Kawanan Siluman: </span>
                            {mySecret.fellowWolves
                              ?.filter((fw) => fw.uid !== myUid)
                              .map(
                                (fw) =>
                                  `${fw.displayName} (${MALAM_SILUMAN_ROLES[fw.role].name})`,
                              )
                              .join(', ')}
                          </div>
                        )}

                        {myRoleMeta.explanationTier === 'detailed' && myRoleMeta.detailedGuide && (
                          <div className="pt-2 border-t border-ym-border/35 space-y-2">
                            <button
                              type="button"
                              onClick={() => setGuideOpen((prev) => !prev)}
                              className="w-full flex items-center justify-between gap-2 text-xs font-bold text-ym-accent hover:text-ym-ink transition-colors cursor-pointer"
                            >
                              <span className="inline-flex items-center gap-1.5">
                                <BookOpen className="w-3.5 h-3.5" />
                                <span>Panduan Lengkap Peran Spesial</span>
                              </span>
                              {guideOpen ? (
                                <ChevronUp className="w-4 h-4 shrink-0" />
                              ) : (
                                <ChevronDown className="w-4 h-4 shrink-0" />
                              )}
                            </button>

                            {guideOpen && (
                              <div className="space-y-2 text-xs text-ym-secondary leading-relaxed pt-1">
                                <ul className="list-disc pl-4 space-y-1">
                                  {myRoleMeta.detailedGuide.mechanics.map((m, i) => (
                                    <li key={i}>{m}</li>
                                  ))}
                                </ul>
                                <p className="text-ym-accent font-bold">
                                  Syarat Menang: {myRoleMeta.detailedGuide.winCondition}
                                </p>
                                <ul className="list-disc pl-4 space-y-1 text-ym-emerald">
                                  {myRoleMeta.detailedGuide.tips.map((t, i) => (
                                    <li key={i}>{t}</li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {myRole === 'penerawang' && (mySecret.peekHistory?.length ?? 0) > 0 && (
                        <div className="rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-cyan/50 p-3.5 space-y-2">
                          <p className="text-xs font-bold text-ym-cyan flex items-center gap-1.5">
                            <Eye className="w-3.5 h-3.5" />
                            <span>Catatan Teropong Pribadi</span>
                          </p>
                          <div className="space-y-1.5">
                            {mySecret.peekHistory?.map((rec) => (
                              <div
                                key={`${rec.night}-${rec.targetUid}`}
                                className="flex items-center justify-between text-xs bg-ym-surface/65 border border-ym-border/40 rounded-lg px-3 py-2"
                              >
                                <span className="text-ym-secondary">
                                  Malam #{rec.night}:{' '}
                                  <strong className="text-ym-ink">{rec.targetName}</strong>
                                </span>
                                <span
                                  className={`font-bold ${
                                    rec.apparentTeam === 'siluman'
                                      ? 'text-ym-rose'
                                      : 'text-ym-emerald'
                                  }`}
                                >
                                  {rec.apparentTeam === 'siluman' ? 'Aura Siluman' : 'Aura Warga'}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </section>

                {/* PHASE 1: NIGHT */}
                {ms.phase === 'night' && (
                  <section className="bg-ym-surface border border-ym-violet/55 rounded-2xl p-5 space-y-4 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <Moon className="w-5 h-5 text-ym-violet shrink-0 mt-0.5" />
                        <div>
                          <h3 className="font-display text-base font-bold text-ym-ink">
                            Malam #{ms.nightNumber} · Desa Tertidur
                          </h3>
                          <p className="text-xs text-ym-secondary mt-0.5">
                            Semua pemain hidup mengirim aksi secara diam-diam agar peran spesial aman.
                          </p>
                        </div>
                      </div>
                      <span className="px-3 py-1 rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/45 text-xs font-mono-tabular font-bold text-ym-violet">
                        {ms.submittedNightUids.length}/{ms.livingUids.length} siap
                      </span>
                    </div>

                    {!isMyAlive ? (
                      <div className="rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/45 p-4 text-xs text-ym-dim text-center">
                        {isParticipant
                          ? 'Kamu sudah gugur dan menjadi penonton. Jangan bocorkan rahasia ke pemain hidup!'
                          : 'Kamu sedang BRB ronde ini. Menunggu fajar menyingsing...'}
                      </div>
                    ) : hasSubmittedNight ? (
                      <div className="rounded-xl bg-ym-bg dark:bg-ym-elevated border-2 border-ym-emerald p-4 space-y-2">
                        <div className="flex items-center gap-2 text-ym-emerald font-bold text-sm">
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>Aksi Malam #{ms.nightNumber} sudah terkunci! Menunggu fajar...</span>
                        </div>
                        {pendingCoSeatNight && (
                          <p className="text-xs text-ym-accent">
                            Kursi Numpang{' '}
                            <strong className="text-ym-ink">{pendingCoSeatNight.displayName}</strong>{' '}
                            di HP ini belum beraksi, ketuk namanya di bar atas untuk melanjutkan.
                          </p>
                        )}
                      </div>
                    ) : myRoleMeta ? (
                      <div className="space-y-3">
                        <div className="rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/45 p-3.5 space-y-1">
                          <p className="text-sm font-bold text-ym-ink">{myRoleMeta.nightActionTitle}</p>
                          <p className="text-xs text-ym-secondary leading-relaxed">
                            {myRoleMeta.nightActionHint}
                          </p>
                        </div>

                        {isPowerNightRole ? (
                          <div className="space-y-3">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              {nightTargetCandidates.map((candidate) => {
                                const isCooldownBlocked =
                                  myRole === 'tabib' &&
                                  mySecret?.lastProtectedUid === candidate.uid;
                                const selected = selectedNightTarget === candidate.uid;
                                return (
                                  <button
                                    key={candidate.uid}
                                    type="button"
                                    disabled={actionBusy || isCooldownBlocked}
                                    onClick={() => setSelectedNightTarget(candidate.uid)}
                                    className={`min-h-[50px] px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed ${
                                      isCooldownBlocked
                                        ? 'bg-ym-bg/40 dark:bg-ym-elevated/40 border-ym-border/30 text-ym-dim opacity-55'
                                        : selected
                                          ? isWolfActor
                                            ? 'bg-ym-rose-solid border-ym-ink text-ym-on-rose'
                                            : myRole === 'tabib'
                                              ? 'bg-ym-emerald-solid border-ym-ink text-ym-on-emerald'
                                              : 'bg-ym-cyan-solid border-ym-ink text-ym-on-cyan'
                                          : 'bg-ym-bg dark:bg-ym-elevated border-ym-border/50 hover:border-ym-ink text-ym-ink'
                                    }`}
                                  >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                      <span
                                        className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold text-white shrink-0 border border-ym-ink/25"
                                        style={{ backgroundColor: candidate.avatarColor }}
                                      >
                                        {candidate.displayName.slice(0, 1).toUpperCase()}
                                      </span>
                                      <span className="text-sm font-bold truncate">
                                        {candidate.displayName}
                                        {candidate.uid === myUid ? ' (Diri Sendiri)' : ''}
                                      </span>
                                    </div>
                                    {isCooldownBlocked && (
                                      <span className="text-[10px] font-semibold text-ym-accent shrink-0">
                                        Baru dijaga
                                      </span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>

                            <button
                              type="button"
                              disabled={actionBusy || !selectedNightTarget}
                              onClick={() => void handleSubmitNight()}
                              className={`w-full min-h-[46px] rounded-xl font-bold text-sm transition-opacity cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 ${
                                isWolfActor
                                  ? 'bg-ym-rose-solid hover:opacity-90 text-ym-on-rose'
                                  : myRole === 'tabib'
                                    ? 'bg-ym-emerald-solid hover:opacity-90 text-ym-on-emerald'
                                    : 'bg-ym-cyan-solid hover:opacity-90 text-ym-on-cyan'
                              }`}
                            >
                              {actionBusy
                                ? 'Mengirim Aksi...'
                                : isWolfActor
                                  ? 'Kunci Target Mangsa'
                                  : myRole === 'tabib'
                                    ? 'Lindungi Pemain Ini'
                                    : 'Teropong Aura Pemain Ini'}
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={actionBusy}
                            onClick={() => void handleSubmitNight('decoy')}
                            className="w-full min-h-[48px] rounded-xl bg-ym-violet-solid hover:opacity-90 text-ym-on-violet font-bold text-sm inline-flex items-center justify-center gap-2 transition-opacity cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <Shield className="w-4 h-4" />
                            <span>
                              {actionBusy ? 'Mengirim...' : 'Kirim Ronda Malam (Tutup Mata)'}
                            </span>
                          </button>
                        )}
                      </div>
                    ) : null}

                    {isHost && (
                      <div className="pt-2 border-t border-ym-border/35 flex justify-end">
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={() => void handleManualResolveNight()}
                          className="min-h-[40px] px-4 rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/50 hover:border-ym-ink text-xs font-bold text-ym-accent transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          Lanjutkan ke Fajar ({ms.submittedNightUids.length}/{ms.livingUids.length})
                        </button>
                      </div>
                    )}
                  </section>
                )}

                {/* PHASE 2: DAWN */}
                {ms.phase === 'dawn' && (
                  <section className="bg-ym-surface border border-ym-accent/55 rounded-2xl p-5 space-y-4 shadow-sm">
                    <div className="flex items-start gap-3">
                      <Sun className="w-6 h-6 text-ym-accent shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-bold text-ym-accent">
                          Berita Fajar Hari #{ms.dayNumber}
                        </p>
                        <h3 className="font-display text-lg font-bold text-ym-ink mt-0.5">
                          {ms.lastNightSummary ?? 'Matahari terbit di Desa Malam Siluman.'}
                        </h3>
                        {ms.lastHunterSummary && (
                          <p className="text-xs text-ym-rose mt-1.5 font-bold">
                            {ms.lastHunterSummary}
                          </p>
                        )}
                      </div>
                    </div>

                    {myRole === 'penerawang' && (mySecret?.peekHistory?.length ?? 0) > 0 && (
                      <div className="rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-cyan/50 px-4 py-3 text-xs text-ym-cyan">
                        <HeartPulse className="w-3.5 h-3.5 inline mr-1.5 -mt-0.5" />
                        Cek <strong>Catatan Teropong Pribadi</strong> di kartumu di atas untuk melihat hasil peneropongan semalam!
                      </div>
                    )}

                    {isHost ? (
                      <div className="flex flex-col sm:flex-row gap-2.5">
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={() => void handleAdvancePhase('day_discussion')}
                          className="flex-1 min-h-[46px] rounded-xl bg-ym-accent-solid hover:opacity-90 text-ym-on-accent font-bold text-sm transition-opacity cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          Mulai Diskusi Siang
                        </button>
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={() => void handleAdvancePhase('day_voting')}
                          className="min-h-[46px] px-4 rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/50 hover:border-ym-ink text-ym-ink font-semibold text-sm transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          Langsung Buka Voting
                        </button>
                      </div>
                    ) : (
                      <p className="text-xs text-ym-dim text-center">
                        Menunggu Host membuka Diskusi Siang...
                      </p>
                    )}
                  </section>
                )}

                {/* PHASE 3: DAY DISCUSSION */}
                {ms.phase === 'day_discussion' && (
                  <section className="bg-ym-surface border border-ym-accent/50 rounded-2xl p-5 space-y-4 shadow-sm">
                    <div className="flex items-start gap-3">
                      <Sun className="w-5 h-5 text-ym-accent shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-bold text-ym-accent">
                          Diskusi Siang #{ms.dayNumber}
                        </p>
                        <h3 className="font-display text-base sm:text-lg font-bold text-ym-ink mt-0.5">
                          Debat &amp; Bongkar Siluman!
                        </h3>
                        <p className="text-xs text-ym-secondary mt-1 leading-relaxed">
                          {ms.lastNightSummary}
                          {ms.lastHunterSummary ? ` ${ms.lastHunterSummary}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/45 p-4 text-xs text-ym-secondary leading-relaxed">
                      Berdiskusilah lewat suara langsung atau obrolan. Waspadai pemain yang tiba-tiba mengalihkan tuduhan, atau sengaja memancing eksekusi jika <strong>Tumbal</strong> aktif!
                    </div>

                    {isHost ? (
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={() => void handleAdvancePhase('day_voting')}
                        className="w-full min-h-[48px] rounded-xl bg-ym-accent-solid hover:opacity-90 text-ym-on-accent font-bold text-sm inline-flex items-center justify-center gap-2 transition-opacity cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Vote className="w-4 h-4" />
                        <span>{actionBusy ? 'Membuka Voting...' : 'Mulai Voting Eksekusi'}</span>
                      </button>
                    ) : (
                      <p className="text-xs text-ym-dim text-center">
                        Menunggu Host membuka kotak suara Voting Siang...
                      </p>
                    )}
                  </section>
                )}

                {/* PHASE 4: DAY VOTING */}
                {ms.phase === 'day_voting' && (
                  <section className="bg-ym-surface border border-ym-accent/60 rounded-2xl p-5 space-y-4 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <Vote className="w-5 h-5 text-ym-accent shrink-0 mt-0.5" />
                        <div>
                          <h3 className="font-display text-base font-bold text-ym-ink">
                            Voting Eksekusi Siang #{ms.dayNumber}
                          </h3>
                          <p className="text-xs text-ym-secondary mt-0.5">
                            Pilih 1 tersangka secara rahasia, atau pilih Lewati Eksekusi.
                            {myRole === 'pak_rt' ? ' (Suaramu bernilai 2x sebagai Pak RT!)' : ''}
                          </p>
                        </div>
                      </div>
                      <span className="px-3 py-1 rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/45 text-xs font-mono-tabular font-bold text-ym-accent">
                        {ms.submittedVoteUids.length}/{ms.livingUids.length} suara
                      </span>
                    </div>

                    {!isMyAlive ? (
                      <div className="rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/45 p-4 text-xs text-ym-dim text-center">
                        Pemain yang gugur atau BRB tidak memiliki hak suara. Menunggu warga hidup selesai memilih...
                      </div>
                    ) : hasSubmittedVote ? (
                      <div className="rounded-xl bg-ym-bg dark:bg-ym-elevated border-2 border-ym-emerald p-4 space-y-2">
                        <div className="flex items-center gap-2 text-ym-emerald font-bold text-sm">
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>Suaramu sudah masuk ke kotak rahasia! Menunggu warga lain...</span>
                        </div>
                        {pendingCoSeatVote && (
                          <p className="text-xs text-ym-accent">
                            Kursi Numpang{' '}
                            <strong className="text-ym-ink">{pendingCoSeatVote.displayName}</strong>{' '}
                            di HP ini belum memilih, ketuk namanya di bar atas untuk memilih.
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {livingPlayers
                            .filter((p) => p.uid !== myUid)
                            .map((candidate) => {
                              const selected = selectedVoteTarget === candidate.uid;
                              return (
                                <button
                                  key={candidate.uid}
                                  type="button"
                                  disabled={actionBusy}
                                  onClick={() => setSelectedVoteTarget(candidate.uid)}
                                  className={`min-h-[50px] px-3.5 py-2.5 rounded-xl border text-left flex items-center gap-3 transition-colors cursor-pointer disabled:cursor-not-allowed ${
                                    selected
                                      ? 'bg-ym-accent-solid border-ym-ink text-ym-on-accent'
                                      : 'bg-ym-bg dark:bg-ym-elevated border-ym-border/50 hover:border-ym-ink text-ym-ink'
                                  }`}
                                >
                                  <span
                                    className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold text-white shrink-0 border border-ym-ink/25"
                                    style={{ backgroundColor: candidate.avatarColor }}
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

                        <div className="flex flex-col sm:flex-row gap-2.5">
                          <button
                            type="button"
                            disabled={actionBusy || !selectedVoteTarget}
                            onClick={() => void handleCastVote()}
                            className="flex-1 min-h-[46px] rounded-xl bg-ym-accent-solid hover:opacity-90 text-ym-on-accent font-bold text-sm transition-opacity cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            {actionBusy ? 'Mengunci Suara...' : 'Kunci Pilihan Eksekusi'}
                          </button>
                          <button
                            type="button"
                            disabled={actionBusy}
                            onClick={() => void handleCastVote('skip')}
                            className="min-h-[46px] px-4 rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/50 hover:border-ym-ink text-ym-ink font-semibold text-sm transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            Lewati Eksekusi
                          </button>
                        </div>
                      </div>
                    )}

                    {isHost && (
                      <div className="pt-2 border-t border-ym-border/35 flex justify-end">
                        <button
                          type="button"
                          disabled={actionBusy || ms.submittedVoteUids.length === 0}
                          onClick={() => void handleManualResolveVote()}
                          className="min-h-[40px] px-4 rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/50 hover:border-ym-ink text-xs font-bold text-ym-accent transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          Hitung Hasil Voting ({ms.submittedVoteUids.length}/{ms.livingUids.length})
                        </button>
                      </div>
                    )}
                  </section>
                )}

                {/* PHASE 5: HUNTER REVENGE SHOT */}
                {ms.phase === 'hunter_revenge' && (
                  <section className="bg-ym-surface border border-ym-rose/55 rounded-2xl p-5 space-y-4">
                    <div className="flex items-start gap-3">
                      <Crosshair className="w-6 h-6 text-ym-rose shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-bold text-ym-rose">
                          Tembakan Terakhir Pemburu
                        </p>
                        <h3 className="text-lg font-bold text-ym-ink mt-0.5">
                          {ms.pendingHunterName} Gugur Sebagai Pemburu!
                        </h3>
                        <p className="text-xs text-ym-secondary mt-1 leading-relaxed">
                          Sebelum menghembuskan napas terakhir, ia boleh menembak 1 pemain hidup untuk ikut gugur.
                        </p>
                      </div>
                    </div>

                    {ms.pendingHunterUid === myUid ? (
                      <div className="space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {livingPlayers.map((candidate) => {
                            const selected = selectedHunterTarget === candidate.uid;
                            return (
                              <button
                                key={candidate.uid}
                                type="button"
                                disabled={actionBusy}
                                onClick={() => setSelectedHunterTarget(candidate.uid)}
                                className={`min-h-[50px] px-3.5 py-2.5 rounded-xl border text-left flex items-center gap-3 transition-colors cursor-pointer disabled:cursor-not-allowed ${
                                  selected
                                    ? 'bg-ym-rose/15 border-ym-rose text-ym-ink'
                                    : 'bg-ym-bg dark:bg-ym-elevated border-ym-border/45 hover:border-ym-ink text-ym-ink'
                                }`}
                              >
                                <span
                                  className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold text-white shrink-0"
                                  style={{ backgroundColor: candidate.avatarColor }}
                                >
                                  {candidate.displayName.slice(0, 1).toUpperCase()}
                                </span>
                                <span className="text-sm font-semibold truncate">
                                  {candidate.displayName}
                                </span>
                              </button>
                            );
                          })}
                        </div>

                        <div className="flex flex-col sm:flex-row gap-2.5">
                          <button
                            type="button"
                            disabled={actionBusy || !selectedHunterTarget}
                            onClick={() => void handleHunterShot(false)}
                            className="flex-1 min-h-[46px] rounded-xl bg-ym-rose-solid hover:opacity-90 text-ym-on-rose font-bold text-sm transition-opacity cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            {actionBusy ? 'Menembak...' : 'Lepaskan Tembakan Terakhir!'}
                          </button>
                          <button
                            type="button"
                            disabled={actionBusy}
                            onClick={() => void handleHunterShot(true)}
                            className="min-h-[46px] px-4 rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/50 hover:border-ym-ink text-ym-ink font-semibold text-sm transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            Tahan Tembakan
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/40 p-4 text-xs text-ym-secondary text-center">
                          Menunggu <strong className="text-ym-ink">{ms.pendingHunterName}</strong>{' '}
                          membidik Tembakan Terakhirnya...
                        </div>
                        {isHost && (
                          <button
                            type="button"
                            disabled={actionBusy}
                            onClick={() => void handleHunterShot(true)}
                            className="w-full min-h-[42px] rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/50 hover:border-ym-rose text-xs font-semibold text-ym-rose transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            Host: Lewati Tembakan (Jika Pemburu Offline)
                          </button>
                        )}
                      </div>
                    )}
                  </section>
                )}
              </>
            )}

            {/* ROUND END: FULL ROLE REVEAL */}
            {room.status === 'round_end' && ms && (
              <section className="bg-ym-surface border border-ym-border/50 rounded-2xl p-5 space-y-5">
                <div className="flex items-start gap-3">
                  <Trophy
                    className={`w-6 h-6 shrink-0 mt-0.5 ${
                      room.lastRoundResult?.winnerTeam === 'warga'
                        ? 'text-ym-emerald'
                        : room.lastRoundResult?.winnerTeam === 'tumbal'
                          ? 'text-ym-accent'
                          : 'text-ym-rose'
                    }`}
                  />
                  <div>
                    <p className="text-xs font-semibold text-ym-dim">
                      Hasil Ronde #{room.roundNumber} · Malam Siluman
                    </p>
                    <h2 className="text-xl font-bold text-ym-ink mt-0.5">
                      {room.lastRoundResult?.winnerTeam === 'warga'
                        ? 'Tim Warga Menang!'
                        : room.lastRoundResult?.winnerTeam === 'tumbal'
                          ? 'Tumbal Menang Solo! (+4 Poin)'
                          : 'Kawanan Siluman Menang!'}
                    </h2>
                    {room.lastRoundResult?.reason && (
                      <p className="text-sm text-ym-secondary mt-1 leading-relaxed">
                        {room.lastRoundResult.reason}
                      </p>
                    )}
                  </div>
                </div>

                {/* All Roles Revealed */}
                {ms.revealedRolesByUid && (
                  <div className="rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/40 p-4 space-y-2.5">
                    <p className="text-xs font-bold text-ym-dim">
                      Identitas Seluruh Penduduk
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {ms.participantUids.map((uid) => {
                        const roleId = ms.revealedRolesByUid?.[uid] ?? 'warga';
                        const meta = MALAM_SILUMAN_ROLES[roleId];
                        const name = ms.participantNamesByUid[uid] ?? 'Pemain';
                        const isDead = ms.deadPlayers.some((d) => d.uid === uid);
                        return (
                          <div
                            key={uid}
                            className={`rounded-xl px-3.5 py-2.5 border flex items-center justify-between gap-2 text-xs ${
                              meta.team === 'siluman'
                                ? 'bg-ym-rose/10 border-ym-rose/40 text-ym-rose'
                                : meta.team === 'netral'
                                  ? 'bg-ym-accent/12 border-ym-accent/45 text-ym-accent'
                                  : 'bg-ym-surface/65 border-ym-border/40 text-ym-ink'
                            }`}
                          >
                            <span className={`font-bold truncate ${isDead ? 'opacity-75' : ''}`}>
                              {name}
                              {isDead ? ' (Gugur)' : ''}
                            </span>
                            <span className="font-semibold shrink-0">{meta.name}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {ms.lastVoteTally && Object.keys(ms.lastVoteTally).length > 0 && (
                  <div className="rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/40 p-3.5 space-y-2">
                    <p className="text-xs font-semibold text-ym-dim">
                      Suara Voting Siang Terakhir
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {Object.entries(ms.lastVoteTally).map(([uid, votes]) => (
                        <span
                          key={uid}
                          className="px-2.5 py-1 rounded-lg bg-ym-surface/65 border border-ym-border/40 text-xs text-ym-ink"
                        >
                          {ms.participantNamesByUid[uid] ?? 'Pemain'}:{' '}
                          <strong className="font-mono-tabular text-ym-accent">{votes}</strong>
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {isHost ? (
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <button
                      type="button"
                      disabled={actionBusy || activePlayersCount < 4}
                      onClick={() => void handleStartRound()}
                      className="flex-1 min-h-[46px] rounded-xl bg-ym-cta hover:bg-ym-cta-hover text-ym-cta-ink font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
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
                      <span>Ubah Peran / Lobi</span>
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-ym-dim text-center">
                    Menunggu Host memulai ronde berikutnya atau kembali ke lobi.
                  </p>
                )}
              </section>
            )}

            {/* Caution reminder if host left someone dead trying to chat */}
            {room.status === 'playing' && ms && !isMyAlive && isParticipant && (
              <div className="rounded-xl bg-ym-accent/12 border border-ym-accent/40 px-4 py-3 flex items-start gap-2.5 text-xs text-ym-ink">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-ym-accent" />
                <span>
                  Sebagai arwah penonton, tahan komentar yang membocorkan siapa Siluman agar ronde tetap seru!
                </span>
              </div>
            )}
          </div>

          {/* Center Column: Village Roster & Scores */}
          <div
            className={`lg:col-span-3 space-y-5 ${
              mobileTab === 'pemain' ? 'block' : 'hidden lg:block'
            }`}
          >
            <MalamSilumanPlayersPanel
              room={room}
              players={players}
              presence={presence}
              myUid={myUid}
            />
          </div>

          {/* Right Column: Room Chat */}
          <div
            className={`lg:col-span-3 ${
              mobileTab === 'obrolan' ? 'block' : 'hidden lg:block'
            }`}
          >
            <RoomChatPanel
              roomId={room.id}
              myUid={myUid}
              myName={myName}
              messages={messages}
              quickPrompts={MALAM_SILUMAN_QUICK_PROMPTS_ID}
              promptLabel="Celetukan Cepat"
              emptyPlaceholder="Diskusi desa, alibi malam, atau kecurigaanmu muncul di sini!"
            />
          </div>
        </div>
      </main>

      {/* Mobile Bottom Thumb-Zone Navigation */}
      <nav
        aria-label="Navigasi ruang Malam Siluman"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-ym-bg/95 backdrop-blur-md border-t border-ym-border/45 grid grid-cols-3"
      >
        <button
          type="button"
          onClick={() => setMobileTab('desa')}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors cursor-pointer ${
            mobileTab === 'desa' ? 'text-ym-rose font-bold' : 'text-ym-dim'
          }`}
        >
          <Moon className="w-5 h-5" />
          <span>Desa</span>
        </button>

        <button
          type="button"
          onClick={() => setMobileTab('obrolan')}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors cursor-pointer ${
            mobileTab === 'obrolan' ? 'text-ym-rose font-bold' : 'text-ym-dim'
          }`}
        >
          <MessageSquare className="w-5 h-5" />
          <span>Obrolan</span>
        </button>

        <button
          type="button"
          onClick={() => setMobileTab('pemain')}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors cursor-pointer ${
            mobileTab === 'pemain' ? 'text-ym-rose font-bold' : 'text-ym-dim'
          }`}
        >
          <Users className="w-5 h-5" />
          <span>Pemain ({players.length})</span>
        </button>
      </nav>
    </div>
  );
}
