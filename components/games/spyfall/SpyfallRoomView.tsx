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
  MapPin,
  MessageSquare,
  Play,
  RotateCcw,
  ShieldAlert,
  Target,
  Trophy,
  Users,
} from 'lucide-react';
import type {
  ChatMessage,
  PlayerSecretDoc,
  PresenceEntry,
  RoomDoc,
  RoomPlayerDoc,
  RoundResult,
} from '@/lib/games/types';
import {
  cancelActiveVoteOrSpyGuess,
  castAccusationVote,
  leaveRoom,
  resolveRoundTimeout,
  returnRoomToLobby,
  startSpyfallRound,
  submitSpyLocationGuess,
} from '@/lib/platform/room-service';
import { getEligibleMajorityVoterUids } from '@/lib/games/voting/engine';
import { AccusationVoteBanner } from '../session/AccusationVoteBanner';
import { LobbySettingsPanel } from './LobbySettingsPanel';
import { PlayersAndVotePanel } from './PlayersAndVotePanel';
import { RoomChatPanel } from './RoomChatPanel';

interface SpyfallRoomViewProps {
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

export function SpyfallRoomView({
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
}: SpyfallRoomViewProps) {
  const actualDeviceUid = deviceUid ?? myUid;
  const actualDeviceName = deviceName ?? myName;
  const [mobileTab, setMobileTab] = useState<MobileTab>('kartu');
  const [revealedRoundKey, setRevealedRoundKey] = useState<string | null>(null);
  const [crossedByRound, setCrossedByRound] = useState<Record<string, Record<string, boolean>>>({});
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [guessModalOpen, setGuessModalOpen] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const roundStateKey = `${room.id}:${room.roundNumber}:${room.status}:${myUid}`;
  const cardRevealed = revealedRoundKey === roundStateKey;
  const crossedLocations = crossedByRound[roundStateKey] ?? {};

  // Countdown tick while playing/voting/spy_guess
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
  const isTimerExpired = room.status === 'playing' && remainingSec === 0 && room.roundEndsAtMs > 0;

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
    try {
      await startSpyfallRound({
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
      await castAccusationVote({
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
      await cancelActiveVoteOrSpyGuess({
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

  const handleSpyGuessSubmit = async (locName: string) => {
    setActionBusy(true);
    setActionError(null);
    try {
      await submitSpyLocationGuess({
        roomId: room.id,
        spyUid: myUid,
        spyName: myName,
        guessedLocation: locName,
      });
      setGuessModalOpen(false);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gagal mengirim tebakan lokasi.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleTimeoutResolve = async () => {
    setActionBusy(true);
    setActionError(null);
    try {
      await resolveRoundTimeout({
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
      await returnRoomToLobby({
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
      }),
    [players, activeVote?.targetUid],
  );

  const roundResult = room.lastRoundResult as RoundResult | null;

  const isConvictedSpyAwaitingGuess =
    room.status === 'spy_guess' &&
    activeVote?.targetUid === myUid &&
    mySecret?.isSpy === true;

  return (
    <div className="min-h-screen ym-kawung-bg bg-ym-bg text-ym-ink flex flex-col pb-20 lg:pb-8">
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

            <span className="hidden sm:inline text-xs font-medium text-ym-secondary whitespace-nowrap">
              Yuk Main · Yang Bener Yang Mana · Ronde #{room.roundNumber}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {room.status !== 'lobby' && (
              <div
                className={`min-h-[38px] px-3 rounded-xl border inline-flex items-center gap-1.5 font-mono-tabular text-sm font-bold ${
                  remainingSec <= 60 && room.status !== 'round_end'
                    ? 'bg-ym-rose/12 border-ym-rose text-ym-rose'
                    : 'bg-ym-surface border-ym-border/50 text-ym-accent'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>{room.status === 'round_end' ? 'Selesai' : formattedTime}</span>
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

        {/* Active Voting Banner (50% + 1 Majority Module) */}
        {room.status === 'voting' && activeVote && (
          <AccusationVoteBanner
            activeVote={activeVote}
            eligibleVoterUids={eligibleVoterUids}
            myUid={myUid}
            isHost={isHost}
            isBrb={Boolean(myPlayer?.isBrb)}
            actionBusy={actionBusy}
            title={`Pemungutan Suara: Apakah ${activeVote.targetName} Mata-Mata?`}
            yesButtonLabel="Setuju, Dia Mata-Mata"
            yesRecordedLabel="Setuju Tuduhan"
            accentBorderClassName="border-ym-accent"
            onCastVote={(choice) => void handleCastVote(choice)}
            onCancelVote={() => void handleCancelVote()}
          />
        )}

        {/* Convicted Spy Last-Chance Guess Prompt */}
        {room.status === 'spy_guess' && (
          <section className="bg-ym-surface border border-ym-rose/60 rounded-2xl p-4 sm:p-5 space-y-3 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <Target className="w-5 h-5 text-ym-rose shrink-0 mt-0.5" />
                <div>
                  <h2 className="font-display text-sm sm:text-base font-bold text-ym-ink">
                    {isConvictedSpyAwaitingGuess
                      ? 'Identitasmu Terbongkar! Kesempatan Terakhir Menebak Lokasi'
                      : `${activeVote?.targetName ?? 'Tertuduh'} adalah Mata-Mata!`}
                  </h2>
                  <p className="text-xs text-ym-secondary mt-0.5">
                    {isConvictedSpyAwaitingGuess
                      ? 'Pilih lokasi yang menurutmu benar dari daftar di bawah untuk membalikkan keadaan dan menang!'
                      : 'Menunggu Mata-Mata mengirimkan tebakan lokasi terakhirnya...'}
                  </p>
                </div>
              </div>
              {isHost && (
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={handleTimeoutResolve}
                  className="min-h-[40px] px-3 rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/50 text-xs font-semibold text-ym-ink hover:border-ym-ink whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                >
                  Akhiri Paksa
                </button>
              )}
            </div>

            {isConvictedSpyAwaitingGuess && (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 pt-1">
                {room.selectedLocationNames.map((locName) => (
                  <button
                    key={locName}
                    type="button"
                    disabled={actionBusy}
                    onClick={() => void handleSpyGuessSubmit(locName)}
                    className="min-h-[44px] px-3 py-2 rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/50 hover:border-ym-rose hover:bg-ym-rose/10 text-xs font-semibold text-ym-ink text-left transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    {locName}
                  </button>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Timer Expired Notice */}
        {isTimerExpired && (
          <section className="bg-ym-surface border border-ym-accent/70 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
            <div className="flex items-center gap-3">
              <Flag className="w-5 h-5 text-ym-accent shrink-0" />
              <div>
                <h2 className="text-sm font-bold text-ym-ink">Waktu Diskusi Habis!</h2>
                <p className="text-xs text-ym-secondary">
                  Selesaikan ronde untuk melihat siapa Mata-Matanya dan menghitung poin.
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={actionBusy}
              onClick={handleTimeoutResolve}
              className="min-h-[44px] px-4 rounded-xl bg-ym-accent-solid hover:opacity-90 text-ym-on-accent font-semibold text-xs whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              Selesaikan Ronde
            </button>
          </section>
        )}

        {/* Responsive 12-Col Tactical Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Column: Secret Role Card + Locations + Settings / Round Summary */}
          <div
            className={`lg:col-span-5 space-y-5 ${
              mobileTab === 'kartu' ? 'block' : 'hidden lg:block'
            }`}
          >
            {/* LOBBY STATE */}
            {room.status === 'lobby' && (
              <>
                <section className="bg-ym-surface border border-ym-border/45 rounded-2xl p-5 space-y-4 shadow-sm">
                  <div className="space-y-1">
                    <h1 className="font-display text-lg font-bold text-ym-ink">
                      Lobi Yang Bener Yang Mana
                    </h1>
                    <p className="text-xs text-ym-secondary">
                      Bagikan kode <span className="font-mono-tabular text-ym-ink font-bold">{room.code}</span> kepada teman. Minimal 3 pemain untuk memulai.
                    </p>
                  </div>

                  {isHost ? (
                    <button
                      type="button"
                      disabled={actionBusy || activePlayersCount < 3}
                      onClick={handleStartRound}
                      className="w-full min-h-[48px] rounded-xl bg-ym-rose-solid hover:opacity-90 text-ym-on-rose font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Play className="w-4 h-4" />
                      <span>
                        {actionBusy
                          ? 'Menyiapkan Ronde...'
                          : activePlayersCount < 3
                            ? `Menunggu Pemain Aktif (${activePlayersCount}/3 Minimal)`
                            : 'Mulai Yang Bener Yang Mana'}
                      </span>
                    </button>
                  ) : (
                    <div className="rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/45 px-4 py-3 text-xs font-medium text-ym-secondary text-center">
                      Menunggu Host memulai ronde...
                    </div>
                  )}
                </section>

                <LobbySettingsPanel room={room} isHost={isHost} />
              </>
            )}

            {/* ACTIVE GAME: PRIVACY SHIELD ROLE CARD + LOCATION CHECKLIST */}
            {(room.status === 'playing' ||
              room.status === 'voting' ||
              room.status === 'spy_guess') && (
              <>
                <section className="bg-ym-surface border border-ym-border/45 rounded-2xl p-5 space-y-4 shadow-sm">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="font-display text-sm font-bold text-ym-ink">
                      Kartu Identitas Rahasia
                    </h2>
                    <button
                      type="button"
                      onClick={() =>
                        setRevealedRoundKey((prev) =>
                          prev === roundStateKey ? null : roundStateKey,
                        )
                      }
                      className="min-h-[40px] px-3 rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/50 hover:border-ym-ink text-xs font-semibold text-ym-ink inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                    >
                      {cardRevealed ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5" />
                          <span>Sembunyikan</span>
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5" />
                          <span>Buka Kartu</span>
                        </>
                      )}
                    </button>
                  </div>

                  {!cardRevealed ? (
                    <button
                      type="button"
                      onClick={() => setRevealedRoundKey(roundStateKey)}
                      className="w-full min-h-[140px] rounded-xl bg-ym-bg dark:bg-ym-elevated border border-dashed border-ym-border hover:border-ym-rose p-5 flex flex-col items-center justify-center gap-2 text-center transition-colors cursor-pointer"
                    >
                      <Eye className="w-6 h-6 text-ym-rose" />
                      <span className="text-sm font-bold text-ym-ink">
                        Ketuk untuk Melihat Peran &amp; Lokasi
                      </span>
                      <span className="text-xs text-ym-secondary">
                        Pastikan tidak ada teman yang mengintip layar ponselmu.
                      </span>
                    </button>
                  ) : !mySecret ? (
                    <div className="rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/45 p-5 text-center text-xs text-ym-dim">
                      Memuat kartu rahasia milikmu...
                    </div>
                  ) : mySecret.isSpy ? (
                    <div className="rounded-xl bg-ym-bg dark:bg-ym-elevated border-2 border-ym-rose p-5 space-y-3">
                      <div className="flex items-center gap-2.5 text-ym-rose">
                        <ShieldAlert className="w-5 h-5 shrink-0" />
                        <span className="text-xs font-bold">
                          Peran Rahasia
                        </span>
                      </div>
                      <div>
                        <p className="font-display text-2xl font-bold text-ym-ink">
                          Kamu adalah MATA-MATA
                        </p>
                        <p className="text-xs text-ym-secondary mt-1.5 leading-relaxed">
                          Kamu tidak tahu lokasi saat ini. Simak pertanyaan dan jawaban Warga dengan cermat, lalu berbaurlah tanpa ketahuan!
                        </p>
                      </div>
                      {room.status === 'playing' && (
                        <button
                          type="button"
                          onClick={() => setGuessModalOpen(true)}
                          className="w-full min-h-[44px] rounded-xl bg-ym-rose-solid hover:opacity-90 text-ym-on-rose text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                        >
                          <Target className="w-4 h-4" />
                          <span>Tebak Lokasi Sekarang</span>
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="rounded-xl bg-ym-bg dark:bg-ym-elevated border-2 border-ym-emerald p-5 space-y-3">
                      <div className="flex items-center gap-2 text-ym-emerald">
                        <MapPin className="w-4 h-4 shrink-0" />
                        <span className="text-xs font-bold">Warga Terdaftar</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="bg-ym-surface/65 rounded-xl p-3 border border-ym-border/40">
                          <span className="text-[11px] font-medium text-ym-dim block">
                            Lokasi Ronde Ini
                          </span>
                          <span className="text-base font-bold text-ym-ink mt-0.5 block">
                            {mySecret.locationName}
                          </span>
                        </div>
                        <div className="bg-ym-surface/65 rounded-xl p-3 border border-ym-border/40">
                          <span className="text-[11px] font-medium text-ym-dim block">
                            Peranmu
                          </span>
                          <span className="text-base font-bold text-ym-emerald mt-0.5 block">
                            {mySecret.roleName}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </section>

                {/* Interactive Location Checklist */}
                <section className="bg-ym-surface border border-ym-border/45 rounded-2xl p-5 space-y-3 shadow-sm">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-sm font-bold text-ym-ink">
                        Daftar Lokasi Kemungkinan
                      </h2>
                      <p className="text-xs text-ym-secondary">
                        Ketuk lokasi untuk mencoret kemungkinan saat deduksi.
                      </p>
                    </div>
                    <span className="text-xs text-ym-dim font-mono-tabular font-semibold">
                      {room.selectedLocationNames.length} Lokasi
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {room.selectedLocationNames.map((locName) => {
                      const isCrossed = Boolean(crossedLocations[locName]);
                      const isMyPlace =
                        cardRevealed && mySecret && !mySecret.isSpy && mySecret.locationName === locName;

                      return (
                        <button
                          key={locName}
                          type="button"
                          onClick={() =>
                            setCrossedByRound((prev) => ({
                              ...prev,
                              [roundStateKey]: {
                                ...(prev[roundStateKey] ?? {}),
                                [locName]: !(prev[roundStateKey]?.[locName] ?? false),
                              },
                            }))
                          }
                          className={`min-h-[44px] px-3 py-2 rounded-xl border text-left text-xs font-semibold transition-colors cursor-pointer ${
                            isMyPlace
                              ? 'bg-ym-emerald/12 border-ym-emerald text-ym-emerald'
                              : isCrossed
                                ? 'bg-ym-bg/45 dark:bg-ym-elevated/45 border-ym-border/30 text-ym-dim line-through opacity-65'
                                : 'bg-ym-bg dark:bg-ym-elevated border-ym-border/45 text-ym-ink hover:border-ym-ink'
                          }`}
                        >
                          {locName}
                        </button>
                      );
                    })}
                  </div>
                </section>
              </>
            )}

            {/* ROUND END SUMMARY & FULL REVEAL */}
            {room.status === 'round_end' && roundResult && (
              <section className="bg-ym-surface border border-ym-border/45 rounded-2xl p-5 space-y-5 shadow-sm">
                <div className="flex items-start gap-3">
                  <Trophy
                    className={`w-6 h-6 shrink-0 mt-0.5 ${
                      roundResult.winnerTeam === 'warga' ? 'text-ym-emerald' : 'text-ym-rose'
                    }`}
                  />
                  <div>
                    <p className="text-xs font-semibold text-ym-dim">
                      Hasil Ronde #{roundResult.roundNumber}
                    </p>
                    <h2 className="font-display text-xl font-bold text-ym-ink mt-0.5">
                      {roundResult.winnerTeam === 'warga'
                        ? 'Tim Warga Menang!'
                        : 'Mata-Mata Menang!'}
                    </h2>
                    <p className="text-sm text-ym-secondary mt-1 leading-relaxed">
                      {roundResult.reason}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="bg-ym-bg dark:bg-ym-elevated border border-ym-border/45 rounded-xl p-3.5">
                    <span className="text-xs font-medium text-ym-dim block">Lokasi Sebenarnya</span>
                    <span className="text-base font-bold text-ym-ink mt-0.5 block">
                      {roundResult.locationName || 'Memuat...'}
                    </span>
                  </div>
                  <div className="bg-ym-bg dark:bg-ym-elevated border border-ym-border/45 rounded-xl p-3.5">
                    <span className="text-xs font-medium text-ym-dim block">Identitas Mata-Mata</span>
                    <span className="text-base font-bold text-ym-rose mt-0.5 block">
                      {roundResult.spyNames.length > 0
                        ? roundResult.spyNames.join(', ')
                        : 'Memuat...'}
                    </span>
                  </div>
                </div>

                {/* Per-player Role Reveal */}
                {Object.keys(revealedSecrets).length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-bold text-ym-ink">
                      Pembukaan Peran Pemain
                    </h3>
                    <div className="divide-y divide-ym-border/30 rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/45">
                      {players.map((p) => {
                        const sec = revealedSecrets[p.uid];
                        return (
                          <div
                            key={p.uid}
                            className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                          >
                            <span className="font-semibold text-ym-ink truncate">
                              {p.displayName}
                            </span>
                            <span
                              className={`font-bold shrink-0 ${
                                sec?.isSpy ? 'text-ym-rose' : 'text-ym-emerald'
                              }`}
                            >
                              {sec ? sec.roleName : '-'}
                            </span>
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
                      className="flex-1 min-h-[46px] rounded-xl bg-ym-rose-solid hover:opacity-90 text-ym-on-rose font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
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

          {/* Center Column: Players & Accusation Controls */}
          <div
            className={`lg:col-span-3 space-y-5 ${
              mobileTab === 'pemain' ? 'block' : 'hidden lg:block'
            }`}
          >
            <PlayersAndVotePanel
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
            />
          </div>
        </div>
      </main>

      {/* Mobile Bottom Thumb-Zone Navigation */}
      <nav
        aria-label="Navigasi ruang permainan"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-ym-bg/95 backdrop-blur-md border-t border-ym-border/40 grid grid-cols-3"
      >
        <button
          type="button"
          onClick={() => setMobileTab('kartu')}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors cursor-pointer ${
            mobileTab === 'kartu' ? 'text-ym-rose' : 'text-ym-dim'
          }`}
        >
          <MapPin className="w-5 h-5" />
          <span>Peran &amp; Lokasi</span>
        </button>

        <button
          type="button"
          onClick={() => setMobileTab('obrolan')}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors cursor-pointer ${
            mobileTab === 'obrolan' ? 'text-ym-rose' : 'text-ym-dim'
          }`}
        >
          <MessageSquare className="w-5 h-5" />
          <span>Obrolan</span>
        </button>

        <button
          type="button"
          onClick={() => setMobileTab('pemain')}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors cursor-pointer ${
            mobileTab === 'pemain' ? 'text-ym-rose' : 'text-ym-dim'
          }`}
        >
          <Users className="w-5 h-5" />
          <span>Pemain ({players.length})</span>
        </button>
      </nav>

      {/* Voluntary Spy Guess Modal */}
      {guessModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-ym-scrim/60 dark:bg-ym-scrim/75 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="spy-guess-title"
          onKeyDown={(e) => {
            if (e.key === 'Escape') setGuessModalOpen(false);
          }}
        >
          <div className="w-full sm:max-w-lg bg-ym-bg dark:bg-ym-surface border border-ym-border/60 rounded-t-3xl sm:rounded-2xl p-6 space-y-4 max-h-[85vh] overflow-y-auto shadow-xl">
            <div>
              <h2 id="spy-guess-title" className="font-display text-lg font-bold text-ym-ink">
                Tebak Lokasi Sekarang
              </h2>
              <p className="text-xs text-ym-secondary mt-1">
                Hati-hati! Jika tebakanmu benar, kamu langsung menang (+4 Poin). Jika salah, Tim Warga yang menang!
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {room.selectedLocationNames.map((locName) => (
                <button
                  key={locName}
                  type="button"
                  disabled={actionBusy}
                  onClick={() => void handleSpyGuessSubmit(locName)}
                  className="min-h-[44px] px-3 py-2 rounded-xl bg-ym-surface dark:bg-ym-elevated border border-ym-border/50 hover:border-ym-rose hover:bg-ym-rose/12 text-xs font-semibold text-ym-ink text-left transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  {locName}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setGuessModalOpen(false)}
              className="w-full min-h-[44px] rounded-xl bg-ym-cta hover:bg-ym-cta-hover text-ym-cta-ink text-sm font-semibold transition-colors cursor-pointer"
            >
              Batal
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
