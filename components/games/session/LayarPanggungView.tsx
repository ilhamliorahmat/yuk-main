'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpenCheck,
  Brush,
  Coffee,
  Compass,
  Dices,
  Flame,
  LogOut,
  MessageSquareQuote,
  Monitor,
  Moon,
  Radio,
  Search,
  Smartphone,
  SmilePlus,
  Store,
  Timer,
  Trophy,
  Users,
} from 'lucide-react';
import QRCode from 'qrcode';
import { BosFullBoardViewport } from '@/components/games/bos-kaki-lima/BosFullBoardViewport';
import { SerikatDagangBoard } from '@/components/games/serikat-dagang/SerikatDagangBoard';
import { SerikatDagangPlayersPanel } from '@/components/games/serikat-dagang/SerikatDagangPlayersPanel';
import {
  BercandaCompletedSentenceCard,
  BercandaPromptCardView,
  VoteScoreBadge,
} from '@/components/games/cuma-bercanda/BercandaComicPanel';
import { MejaCardGraphic, MejaChamberIndicator } from '@/components/games/meja-pembohong/MejaCardGraphic';
import { PelukisCanvas } from '@/components/games/pelukis-gadungan/PelukisCanvas';
import { FrequencyDial } from '@/components/games/satu-frekuensi/FrequencyDial';
import { UlarDice3D } from '@/components/games/ular-tangga/UlarDice3D';
import { UlarTanggaBoard } from '@/components/games/ular-tangga/UlarTanggaBoard';
import { formatRupiahShort } from '@/lib/games/bos-kaki-lima/board';
import { MALAM_SILUMAN_ROLES } from '@/lib/games/malam-siluman/roles-id';
import { getMejaDeckMeta, getMejaRankLabel } from '@/lib/games/meja-pembohong/decks';
import { getUlarScenarioPack } from '@/lib/games/ular-tangga/packs';
import {
  evaluateMajorityVoteProgress,
  getEligibleMajorityVoterUids,
} from '@/lib/games/voting/engine';
import { ThemeToggleButton } from '@/components/theme/ThemeToggleButton';
import type {
  GameType,
  PlayerSecretDoc,
  PresenceEntry,
  RoomDoc,
  RoomPlayerDoc,
} from '@/lib/games/types';
import { RekapPermainanOverlay } from './RekapPermainanOverlay';

interface LayarPanggungViewProps {
  room: RoomDoc;
  players: RoomPlayerDoc[];
  revealedSecrets: Record<string, PlayerSecretDoc>;
  presence: Record<string, PresenceEntry>;
  onExitStage: () => void;
}

const GAME_META: Record<
  GameType,
  { title: string; icon: typeof Search; accent: string }
> = {
  spyfall: { title: 'Yang Bener Yang Mana', icon: Search, accent: 'text-ym-rose' },
  kata_kata: { title: 'Kata-Kata Hari Ini', icon: MessageSquareQuote, accent: 'text-ym-accent' },
  satu_frekuensi: { title: 'Satu Frekuensi', icon: Radio, accent: 'text-ym-cyan' },
  fakta_hari_ini: { title: 'Fakta Hari Ini', icon: BookOpenCheck, accent: 'text-ym-violet' },
  pelukis_gadungan: { title: 'Pelukis Gadungan', icon: Brush, accent: 'text-ym-emerald' },
  malam_siluman: { title: 'Malam Siluman', icon: Moon, accent: 'text-ym-rose' },
  ular_tangga: { title: 'Ular Tangga RP', icon: Dices, accent: 'text-ym-accent' },
  cuma_bercanda: { title: 'Cuma Bercanda', icon: SmilePlus, accent: 'text-ym-accent' },
  meja_pembohong: { title: 'Meja Pembohong', icon: Flame, accent: 'text-ym-emerald' },
  bos_kaki_lima: { title: 'Bos Kaki Lima', icon: Store, accent: 'text-ym-accent' },
  serikat_dagang: { title: 'Serikat Dagang', icon: Compass, accent: 'text-ym-cyan' },
};

function formatClock(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function LayarPanggungView({
  room,
  players,
  revealedSecrets,
  presence,
  onExitStage,
}: LayarPanggungViewProps) {
  const qrCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 500);
    return () => window.clearInterval(id);
  }, []);

  const joinUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}?room=${encodeURIComponent(room.code)}`
      : '';

  useEffect(() => {
    if (room.status !== 'lobby') return;
    const canvas = qrCanvasRef.current;
    if (!canvas || !joinUrl) return;
    void QRCode.toCanvas(canvas, joinUrl, {
      width: 240,
      margin: 2,
      color: { dark: '#3D2C2E', light: '#F5EDF0' },
    }).catch(() => {});
  }, [room.status, joinUrl]);

  const sortedPlayers = useMemo(
    () => [...players].sort((a, b) => b.score - a.score),
    [players],
  );
  const activeCount = players.filter((p) => !p.isBrb).length;
  const brbCount = players.length - activeCount;

  const remainingSec =
    room.status === 'playing' && room.roundEndsAtMs > 0
      ? Math.max(0, Math.ceil((room.roundEndsAtMs - nowMs) / 1000))
      : 0;

  const meta = GAME_META[room.gameType];
  const GameIcon = meta.icon;
  const spyUidSet = new Set(room.lastRoundResult?.spyUids ?? []);

  const roundEndHeadline = useMemo(() => {
    const res = room.lastRoundResult;
    if (!res) return '';
    if (room.gameType === 'spyfall') {
      return res.winnerTeam === 'warga' ? 'Tim Warga Menang!' : 'Mata-Mata Menang!';
    }
    if (room.gameType === 'kata_kata') {
      return res.winnerTeam === 'warga' ? 'Tim Warga Menang!' : 'Tim Penyusup Menang!';
    }
    if (room.gameType === 'satu_frekuensi') {
      return `Target Asli: Titik ${room.frequencyState?.revealedTarget ?? '-'}`;
    }
    if (room.gameType === 'fakta_hari_ini') {
      return room.faktaState?.guesserWon
        ? `Penebak Menang! (+${room.faktaState.guesserPoints ?? 0} Poin)`
        : 'Tim Bluffer Menang! (+1 Poin Semua Bluffer)';
    }
    if (room.gameType === 'pelukis_gadungan') {
      return res.winnerTeam === 'pelukis'
        ? 'Pelukis Asli Menang! (+2 Poin)'
        : 'Pelukis Gadungan Menang! (+3 Poin)';
    }
    if (room.gameType === 'malam_siluman') {
      if (res.winnerTeam === 'warga') return 'Tim Warga Menang!';
      if (res.winnerTeam === 'tumbal') return 'Tumbal Menang Solo! (+4 Poin)';
      return 'Kawanan Siluman Menang!';
    }
    if (room.gameType === 'ular_tangga') {
      return `${room.ularTanggaState?.winnerName ?? 'Juara'} Menaklukkan Petak 100!`;
    }
    if (room.gameType === 'meja_pembohong') {
      const winners = room.mejaPembohongState?.winnerNames ?? [];
      return winners.length > 0
        ? `${winners.join(' & ')} Menaklukkan Meja!`
        : 'Meja Pembohong Selesai!';
    }
    if (room.gameType === 'bos_kaki_lima') {
      const winners = room.bosKakiLimaState?.winnerNames ?? [];
      return winners.length > 0
        ? `${winners.join(' & ')} Dinobatkan Bos Kaki Lima!`
        : 'Bos Kaki Lima Selesai!';
    }
    if (room.gameType === 'serikat_dagang') {
      const winners = room.serikatDagangState?.winnerNames ?? [];
      return winners.length > 0
        ? `${winners.join(' & ')} Meraih Kejayaan Serikat Dagang!`
        : 'Serikat Dagang Selesai!';
    }
    return `Hasil Ronde #${res.roundNumber}`;
  }, [room]);

  const stageVoteProgress = useMemo(() => {
    if (!room.activeVote) return null;
    const eligible = getEligibleMajorityVoterUids({
      players,
      targetUid: room.activeVote.targetUid,
      excludedUids: room.gameType === 'kata_kata' ? (room.eliminatedUids ?? []) : [],
    });
    return evaluateMajorityVoteProgress(room.activeVote.votes, eligible);
  }, [players, room.activeVote, room.eliminatedUids, room.gameType]);

  return (
    <div className="min-h-screen ym-kawung-bg bg-ym-bg text-ym-ink flex flex-col">
      {/* Stage Top Header */}
      <header className="border-b border-ym-border/40 bg-ym-surface px-6 py-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/45 flex items-center justify-center">
              <Monitor className="w-6 h-6 text-ym-ink" />
            </div>
            <div>
              <p className="text-[11px] font-bold text-ym-accent">
                Layar Panggung · Mode Tanpa Rahasia
              </p>
              <div className="flex items-center gap-2.5 mt-0.5">
                <GameIcon className={`w-5 h-5 ${meta.accent}`} />
                <h1 className="font-display text-xl sm:text-2xl font-black text-ym-ink">{meta.title}</h1>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-5">
            <div className="text-right">
              <p className="text-[11px] text-ym-secondary">Kode Ruang</p>
              <p className="font-mono-tabular text-2xl font-black tracking-[0.22em] text-ym-ink">
                {room.code}
              </p>
            </div>
            <div className="hidden sm:block h-9 w-px bg-ym-border/40" />
            <div className="hidden sm:block text-right">
              <p className="text-[11px] text-ym-secondary">Pemain Aktif</p>
              <p className="text-lg font-bold text-ym-ink tabular-nums">
                {activeCount}
                {brbCount > 0 ? ` (${brbCount} BRB)` : ''}
              </p>
            </div>
            <ThemeToggleButton compact />
            <button
              type="button"
              onClick={onExitStage}
              className="min-h-[44px] px-4 rounded-xl bg-ym-cta hover:bg-ym-cta-hover text-ym-cta-ink text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Tutup Panggung</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Stage Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-6 sm:py-8">
        {room.status === 'lobby' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Giant Join QR */}
            <div className="lg:col-span-5 rounded-2xl bg-ym-surface border border-ym-border/45 p-6 sm:p-8 flex flex-col items-center text-center space-y-5">
              <p className="text-xs font-bold text-ym-accent">
                Scan untuk Gabung dari HP
              </p>
              <div className="p-4 rounded-2xl bg-[#F5EDF0] border border-ym-border/35">
                <canvas ref={qrCanvasRef} className="block rounded-md" />
              </div>
              <div>
                <p className="text-xs text-ym-secondary">Atau masukkan kode ruang</p>
                <p className="font-mono-tabular text-4xl sm:text-5xl font-black tracking-[0.24em] text-ym-ink mt-1">
                  {room.code}
                </p>
              </div>
              <p className="text-xs text-ym-secondary max-w-xs leading-relaxed">
                Menunggu Host memulai ronde <strong className="text-ym-ink">{meta.title}</strong>. Semua rahasia peran hanya muncul di layar HP masing-masing.
              </p>
            </div>

            {/* Right: Live Roster & Current Match Scores */}
            <div className="lg:col-span-7 rounded-2xl bg-ym-surface border border-ym-border/45 p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-ym-border/35 pb-3">
                <div className="flex items-center gap-2">
                  <Users className="w-5 h-5 text-ym-cyan" />
                  <h2 className="font-display text-lg font-bold text-ym-ink">
                    Pemain di Meja ({players.length}/12)
                  </h2>
                </div>
                <span className="text-xs text-ym-secondary tabular-nums">
                  {room.completedGames?.length ?? 0} game terekap · {room.currentMatchRounds ?? 0} ronde
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {sortedPlayers.map((p) => {
                  const controllerId = p.controllerUid ?? p.uid;
                  const isOnline = presence[controllerId]?.online === true;
                  return (
                    <div
                      key={p.uid}
                      className={`rounded-xl p-3.5 border flex items-center justify-between gap-3 ${
                        p.isBrb
                          ? 'bg-ym-bg/60 dark:bg-ym-elevated/60 border-ym-accent/40 opacity-75'
                          : 'bg-ym-bg dark:bg-ym-elevated border-ym-border/40'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="relative shrink-0">
                          <div
                            className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-black text-white"
                            style={{ backgroundColor: p.avatarColor }}
                          >
                            {p.displayName.slice(0, 1).toUpperCase()}
                          </div>
                          <span
                            className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-ym-bg dark:border-ym-elevated ${
                              isOnline ? 'bg-ym-emerald-solid' : 'bg-ym-border'
                            }`}
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-ym-ink truncate">
                            {p.displayName}
                          </p>
                          <div className="flex items-center gap-2 text-[11px] text-ym-secondary">
                            {p.isHost && <span className="text-ym-accent font-semibold">Host</span>}
                            {p.isNumpang && (
                              <span className="inline-flex items-center gap-0.5 text-ym-emerald font-semibold">
                                <Smartphone className="w-3 h-3" />
                                Numpang
                              </span>
                            )}
                            {p.isBrb && (
                              <span className="inline-flex items-center gap-0.5 text-ym-accent font-semibold">
                                <Coffee className="w-3 h-3" />
                                BRB
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <span className="font-mono-tabular text-base font-black text-ym-ink">
                        {p.score}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          /* ACTIVE PLAY OR ROUND END STAGE */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Main Stage Area */}
            <div className="lg:col-span-8 space-y-5">
              {/* Round End Banner */}
              {room.status === 'round_end' && room.lastRoundResult && (
                <div className="rounded-2xl bg-ym-surface border border-ym-ink/35 p-6 space-y-3">
                  <div className="flex items-center gap-2 text-ym-accent text-xs font-bold">
                    <Trophy className="w-4 h-4" />
                    <span>Ronde #{room.roundNumber} Selesai</span>
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl font-black text-ym-ink">
                    {roundEndHeadline}
                  </h2>
                  <p className="text-sm sm:text-base text-ym-secondary leading-relaxed">
                    {room.lastRoundResult.reason}
                  </p>
                </div>
              )}

              {/* GAME #1: SPYFALL STAGE */}
              {room.gameType === 'spyfall' && (
                <div className="rounded-2xl bg-ym-surface border border-ym-border/50 p-6 space-y-5 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ym-border/35 pb-4">
                    <div>
                      <p className="text-xs font-semibold text-ym-dim">
                        Ronde #{room.roundNumber}
                      </p>
                      <h2 className="text-xl font-black text-ym-ink mt-0.5">
                        Daftar Kemungkinan Lokasi
                      </h2>
                    </div>
                    {room.status === 'playing' && (
                      <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/50">
                        <Timer className="w-5 h-5 text-ym-rose" />
                        <span className="text-2xl font-mono font-black text-ym-ink tabular-nums">
                          {formatClock(remainingSec)}
                        </span>
                      </div>
                    )}
                  </div>

                  {room.activeVote && stageVoteProgress && (
                    <div className="rounded-xl bg-ym-rose/10 border border-ym-rose/40 p-4 text-center space-y-2.5">
                      <p className="text-xs font-bold text-ym-rose">
                        Voting Tuduhan Sedang Berlangsung · Mayoritas 50% + 1
                      </p>
                      <p className="text-lg font-black text-ym-ink">
                        {room.activeVote.initiatorName} menuduh {room.activeVote.targetName}!
                      </p>
                      <div className="max-w-md mx-auto space-y-1.5">
                        <div className="flex items-center justify-between text-xs font-mono-tabular text-ym-secondary">
                          <span className="font-bold text-ym-rose">
                            Setuju {stageVoteProgress.yesCount}/{stageVoteProgress.requiredYes}
                          </span>
                          <span className="text-ym-secondary">
                            Tolak {stageVoteProgress.noCount} · Belum {stageVoteProgress.remainingCount}
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-ym-bg dark:bg-ym-elevated overflow-hidden border border-ym-border/30">
                          <div
                            className="h-full rounded-full bg-ym-rose-solid transition-all duration-300"
                            style={{
                              width: `${
                                stageVoteProgress.requiredYes > 0
                                  ? Math.min(
                                      100,
                                      Math.round(
                                        (stageVoteProgress.yesCount / stageVoteProgress.requiredYes) *
                                          100,
                                      ),
                                    )
                                  : 0
                              }%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {room.selectedLocationNames.map((loc) => {
                      const isActual =
                        room.status === 'round_end' &&
                        room.lastRoundResult?.locationName === loc;
                      return (
                        <div
                          key={loc}
                          className={`rounded-xl px-3.5 py-2.5 text-sm font-semibold border ${
                            isActual
                              ? 'bg-ym-emerald/15 border-ym-emerald text-ym-emerald font-black'
                              : 'bg-ym-bg dark:bg-ym-elevated border-ym-border/45 text-ym-ink'
                          }`}
                        >
                          {loc}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* GAME #2: KATA-KATA STAGE */}
              {room.gameType === 'kata_kata' && (
                <div className="rounded-2xl bg-ym-surface border border-ym-border/50 p-6 space-y-5 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ym-border/35 pb-4">
                    <div>
                      <p className="text-xs font-semibold text-ym-dim">
                        Ronde #{room.roundNumber} · Eliminasi &amp; Deduksi
                      </p>
                      <h2 className="text-xl font-black text-ym-ink mt-0.5">
                        Status Meja Kata-Kata
                      </h2>
                    </div>
                    {room.status === 'playing' && (
                      <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/50">
                        <Timer className="w-5 h-5 text-ym-accent" />
                        <span className="text-2xl font-mono font-black text-ym-ink tabular-nums">
                          {formatClock(remainingSec)}
                        </span>
                      </div>
                    )}
                  </div>

                  {room.activeVote && stageVoteProgress && (
                    <div className="rounded-xl bg-ym-accent/12 border border-ym-accent/45 p-4 text-center space-y-2.5">
                      <p className="text-xs font-bold text-ym-accent">
                        Voting Eliminasi Berlangsung · Mayoritas 50% + 1
                      </p>
                      <p className="text-lg font-black text-ym-ink">
                        Apakah {room.activeVote.targetName} adalah Penyusup?
                      </p>
                      <div className="max-w-md mx-auto space-y-1.5">
                        <div className="flex items-center justify-between text-xs font-mono-tabular text-ym-secondary">
                          <span className="font-bold text-ym-accent">
                            Setuju {stageVoteProgress.yesCount}/{stageVoteProgress.requiredYes}
                          </span>
                          <span className="text-ym-secondary">
                            Tolak {stageVoteProgress.noCount} · Belum {stageVoteProgress.remainingCount}
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-ym-bg dark:bg-ym-elevated overflow-hidden border border-ym-border/30">
                          <div
                            className="h-full rounded-full bg-ym-accent-solid transition-all duration-300"
                            style={{
                              width: `${
                                stageVoteProgress.requiredYes > 0
                                  ? Math.min(
                                      100,
                                      Math.round(
                                        (stageVoteProgress.yesCount / stageVoteProgress.requiredYes) *
                                          100,
                                      ),
                                    )
                                  : 0
                              }%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {room.pendingSpyGuess && (
                    <div className="rounded-xl bg-ym-rose/10 border border-ym-rose/40 p-4 text-center">
                      <p className="text-xs font-bold text-ym-rose">
                        Kesempatan Terakhir Penyusup
                      </p>
                      <p className="text-lg font-black text-ym-ink mt-1">
                        {room.pendingSpyGuess.spyName} sedang menebak kata Warga!
                      </p>
                    </div>
                  )}

                  {room.status === 'round_end' && room.lastRoundResult?.citizenWord && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-emerald/50 p-4">
                        <p className="text-xs text-ym-emerald font-bold">Kata Warga</p>
                        <p className="text-2xl font-black text-ym-ink mt-1">
                          {room.lastRoundResult.citizenWord}
                        </p>
                      </div>
                      <div className="rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-rose/45 p-4">
                        <p className="text-xs text-ym-rose font-bold">
                          Kata Penyusup
                        </p>
                        <p className="text-2xl font-black text-ym-ink mt-1">
                          {room.lastRoundResult.spyWord || '-'}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* GAME #3: SATU FREKUENSI STAGE */}
              {room.gameType === 'satu_frekuensi' && room.frequencyState && (
                <div className="rounded-2xl bg-ym-surface border border-ym-border/50 p-6 sm:p-8 space-y-6 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs text-ym-cyan font-bold">
                        Ronde #{room.roundNumber} · Penerawang: {room.frequencyState.psychicName}
                      </p>
                      <h2 className="text-2xl sm:text-3xl font-black text-ym-ink mt-1">
                        {room.frequencyState.clueText
                          ? `“${room.frequencyState.clueText}”`
                          : `${room.frequencyState.psychicName} sedang memikirkan petunjuk...`}
                      </h2>
                    </div>
                    {room.frequencyState.phase === 'dialing' && (
                      <div className="px-4 py-2 rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/50 text-right">
                        <p className="text-[11px] font-semibold text-ym-dim">Terkunci</p>
                        <p className="text-xl font-mono font-black text-ym-cyan tabular-nums">
                          {room.frequencyState.lockedUids.length} /{' '}
                          {Math.max(1, activeCount - 1)}
                        </p>
                      </div>
                    )}
                  </div>

                  <FrequencyDial
                    leftLabel={room.frequencyState.leftLabel}
                    rightLabel={room.frequencyState.rightLabel}
                    interactive={false}
                    targetValue={
                      room.frequencyState.phase === 'reveal'
                        ? room.frequencyState.revealedTarget
                        : null
                    }
                    showTargetZone={room.frequencyState.phase === 'reveal'}
                    revealedGuesses={
                      room.frequencyState.phase === 'reveal'
                        ? room.frequencyState.revealedGuesses
                        : []
                    }
                    centerCaption={
                      room.frequencyState.phase === 'clue'
                        ? 'Target rahasia hanya terlihat di HP Penerawang.'
                        : room.frequencyState.phase === 'dialing'
                          ? 'Semua penebak sedang menggeser jarum di HP masing-masing.'
                          : undefined
                    }
                  />
                </div>
              )}

              {/* GAME #4: FAKTA HARI INI STAGE */}
              {room.gameType === 'fakta_hari_ini' && room.faktaState && (
                <div className="rounded-2xl bg-ym-surface border border-ym-border/50 p-6 sm:p-8 space-y-6 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ym-border/35 pb-4">
                    <div>
                      <p className="text-xs text-ym-violet font-bold">
                        Ronde #{room.roundNumber} · Pengendali Fase:{' '}
                        {room.faktaState.phaseControllerName}
                      </p>
                      <h2 className="text-2xl sm:text-3xl font-black text-ym-ink mt-1">
                        Penebak: {room.faktaState.guesserName}
                      </h2>
                    </div>
                    <div className="px-4 py-2 rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-violet/45 text-sm font-bold text-ym-violet">
                      {room.status === 'round_end'
                        ? 'Pengungkapan Fakta'
                        : room.faktaState.phase === 'guessing'
                          ? 'Fase 2: Penebak Memilih'
                          : 'Fase 1: Kartu & Diskusi'}
                    </div>
                  </div>

                  {room.status === 'round_end' && room.faktaState.revealedFactTwist ? (
                    <div className="rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-violet/45 p-5 space-y-3">
                      <p className="text-xs font-bold text-ym-violet">
                        Pembawa Fakta Asli: {room.faktaState.revealedTruthTellerName ?? '-'}
                      </p>
                      <p className="text-lg sm:text-xl font-bold text-ym-ink leading-relaxed">
                        {room.faktaState.revealedFactPrefix}
                        <span className="text-ym-emerald font-black">
                          ({room.faktaState.revealedFactTwist})
                        </span>
                        {room.faktaState.revealedFactSuffix}
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/45 p-6 text-center space-y-2">
                      <p className="text-lg font-bold text-ym-ink">
                        {room.faktaState.phase === 'guessing'
                          ? `${room.faktaState.guesserName} sedang menunjuk siapa Pembawa Fakta Asli!`
                          : 'Tim Bluffer sedang membacakan fakta & karangan terbaik mereka.'}
                      </p>
                      <p className="text-sm text-ym-secondary">
                        Isi fakta rahasia tidak ditampilkan di Layar Panggung sampai ronde selesai.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* GAME #5: PELUKIS GADUNGAN STAGE */}
              {room.gameType === 'pelukis_gadungan' && room.lukisanState && (
                <div className="rounded-2xl bg-ym-surface border border-ym-border/50 p-6 sm:p-8 space-y-6 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ym-border/35 pb-4">
                    <div>
                      <p className="text-xs text-ym-emerald font-bold">
                        Ronde #{room.roundNumber} · Tema Umum: {room.lukisanState.category}
                      </p>
                      <h2 className="text-2xl sm:text-3xl font-black text-ym-ink mt-1">
                        {room.status === 'round_end'
                          ? `Kata Rahasia: ${room.lukisanState.revealedWord ?? '-'}`
                          : room.lukisanState.phase === 'drawing'
                            ? `Giliran Menggambar: ${room.lukisanState.currentTurnName}`
                            : room.lukisanState.phase === 'voting'
                              ? 'Diskusi & Voting Pelukis Gadungan!'
                              : `${room.lukisanState.accusedName} Menebak Kata Rahasia...`}
                      </h2>
                    </div>
                    <div className="px-4 py-2 rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-emerald/45 text-sm font-bold text-ym-emerald tabular-nums">
                      {room.lukisanState.phase === 'drawing'
                        ? `Putaran ${room.lukisanState.strokeRound}/${room.lukisanState.totalStrokeRounds}`
                        : room.lukisanState.phase === 'voting'
                          ? `${room.lukisanState.submittedVoteUids.length}/${room.lukisanState.turnOrder.length} Suara`
                          : room.status === 'round_end'
                            ? 'Pengungkapan'
                            : 'Kesempatan Terakhir'}
                    </div>
                  </div>

                  {room.status === 'round_end' && (
                    <div className="rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-rose/40 p-4 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-bold text-ym-rose">
                          Pelukis Gadungan Ronde Ini
                        </p>
                        <p className="text-xl font-black text-ym-ink mt-0.5">
                          {room.lukisanState.gadunganNames?.join(', ') || '-'}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-ym-dim">Kata Rahasia</p>
                        <p className="text-xl font-black text-ym-emerald">
                          {room.lukisanState.revealedWord ?? '-'}
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="max-w-xl mx-auto">
                    <PelukisCanvas
                      strokes={room.lukisanState.strokes}
                      interactive={false}
                      allowReplay={room.status === 'round_end'}
                      autoPlayReplay={room.status === 'round_end'}
                      turnOrder={room.lukisanState.turnOrder}
                      turnNamesByUid={room.lukisanState.turnNamesByUid}
                      turnColorsByUid={room.lukisanState.turnColorsByUid}
                    />
                  </div>
                </div>
              )}

              {/* GAME #6: MALAM SILUMAN STAGE (Zero living secret leaks) */}
              {room.gameType === 'malam_siluman' && room.malamSilumanState && (() => {
                const ms = room.malamSilumanState;
                const livingSet = new Set(ms.livingUids);
                const deadByUid = new Map(ms.deadPlayers.map((d) => [d.uid, d]));
                const stagePhaseTitle =
                  room.status === 'round_end'
                    ? 'Pengungkapan Identitas Desa'
                    : ms.phase === 'night'
                      ? `Malam #${ms.nightNumber}: Desa Tertidur`
                      : ms.phase === 'dawn'
                        ? `Fajar Hari #${ms.dayNumber}`
                        : ms.phase === 'day_discussion'
                          ? `Diskusi Siang #${ms.dayNumber}`
                          : ms.phase === 'day_voting'
                            ? `Voting Eksekusi Siang #${ms.dayNumber}`
                            : 'Tembakan Terakhir Pemburu!';
                const stageProgressLabel =
                  ms.phase === 'night'
                    ? `${ms.submittedNightUids.length}/${ms.livingUids.length} Aksi Malam`
                    : ms.phase === 'day_voting'
                      ? `${ms.submittedVoteUids.length}/${ms.livingUids.length} Suara`
                      : `${ms.livingUids.length}/${ms.participantUids.length} Hidup`;

                return (
                  <div className="rounded-2xl bg-ym-surface border border-ym-border/50 p-6 sm:p-8 space-y-6 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ym-border/35 pb-4">
                      <div>
                        <p className="text-xs text-ym-rose font-bold">
                          Ronde #{room.roundNumber} · Desa Malam Siluman
                        </p>
                        <h2 className="text-2xl sm:text-3xl font-black text-ym-ink mt-1">
                          {stagePhaseTitle}
                        </h2>
                      </div>
                      <div className="px-4 py-2 rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-rose/40 text-sm font-bold text-ym-rose tabular-nums">
                        {stageProgressLabel}
                      </div>
                    </div>

                    {(ms.lastNightSummary || ms.lastDaySummary || ms.lastHunterSummary) && (
                      <div className="space-y-2.5">
                        {ms.lastNightSummary && (
                          <div className="rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/45 p-4 text-sm text-ym-secondary leading-relaxed">
                            <span className="text-xs font-bold text-ym-accent block mb-1">
                              Berita Fajar
                            </span>
                            {ms.lastNightSummary}
                          </div>
                        )}
                        {ms.lastHunterSummary && (
                          <div className="rounded-xl bg-ym-rose/10 border border-ym-rose/40 p-4 text-sm text-ym-ink leading-relaxed">
                            <span className="text-xs font-bold text-ym-rose block mb-1">
                              Tembakan Pemburu
                            </span>
                            {ms.lastHunterSummary}
                          </div>
                        )}
                        {ms.lastDaySummary && (
                          <div className="rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/45 p-4 text-sm text-ym-secondary leading-relaxed">
                            <span className="text-xs font-bold text-ym-cyan block mb-1">
                              Hasil Voting Siang
                            </span>
                            {ms.lastDaySummary}
                          </div>
                        )}
                      </div>
                    )}

                    {ms.phase === 'hunter_revenge' && ms.pendingHunterName && (
                      <div className="rounded-xl bg-ym-rose/10 border border-ym-rose/45 p-4 text-center">
                        <p className="text-xs font-bold text-ym-rose">
                          Fase Pembalasan Pemburu
                        </p>
                        <p className="text-lg font-black text-ym-ink mt-1">
                          {ms.pendingHunterName} sedang membidik 1 tersangka untuk ikut gugur!
                        </p>
                      </div>
                    )}

                    <div className="space-y-3">
                      <p className="text-xs font-bold text-ym-dim">
                        Status Penduduk Desa ({ms.livingUids.length} Hidup · {ms.deadPlayers.length} Gugur)
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {ms.participantUids.map((uid) => {
                          const isAlive = livingSet.has(uid);
                          const dead = deadByUid.get(uid);
                          const endRoleId =
                            room.status === 'round_end' ? ms.revealedRolesByUid?.[uid] : null;
                          const shownRole =
                            endRoleId ?? (dead?.revealedRole ? dead.revealedRole : null);
                          const roleMeta = shownRole ? MALAM_SILUMAN_ROLES[shownRole] : null;

                          return (
                            <div
                              key={uid}
                              className={`rounded-xl px-4 py-3 border flex items-center justify-between gap-2 ${
                                !isAlive
                                  ? 'bg-ym-bg/65 dark:bg-ym-elevated/60 border-ym-rose/35 text-ym-dim'
                                  : 'bg-ym-bg dark:bg-ym-elevated border-ym-border/45 text-ym-ink'
                              }`}
                            >
                              <div className="min-w-0">
                                <p className={`text-sm font-bold truncate ${!isAlive ? 'line-through text-ym-dim' : 'text-ym-ink'}`}>
                                  {ms.participantNamesByUid[uid] ?? 'Pemain'}
                                </p>
                                <p className="text-[11px] text-ym-dim">
                                  {isAlive
                                    ? 'Masih Hidup'
                                    : dead?.cause === 'night_kill'
                                      ? `Gugur Malam #${dead.dayOrNightNumber}`
                                      : dead?.cause === 'hunter_shot'
                                        ? 'Tertembak Pemburu'
                                        : `Dieksekusi Hari #${dead?.dayOrNightNumber ?? 1}`}
                                </p>
                              </div>
                              <span
                                className={`text-xs font-bold shrink-0 ${
                                  roleMeta
                                    ? roleMeta.team === 'siluman'
                                      ? 'text-ym-rose'
                                      : roleMeta.team === 'netral'
                                        ? 'text-ym-accent'
                                        : 'text-ym-emerald'
                                    : 'text-ym-dim'
                                }`}
                              >
                                {roleMeta ? roleMeta.name : isAlive ? 'Rahasia' : 'Tertutup'}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* GAME #7: ULAR TANGGA RP STAGE (Public Board + Adventure Log, Zero Bag Leaks) */}
              {room.gameType === 'ular_tangga' && room.ularTanggaState && (() => {
                const uts = room.ularTanggaState;
                const scenarioPack = getUlarScenarioPack(uts.scenarioId);
                return (
                  <div className="space-y-4">
                    <div className="rounded-2xl bg-ym-surface border border-ym-border/50 p-5 flex flex-wrap items-center justify-between gap-4 shadow-sm">
                      <div className="space-y-1 min-w-0 flex-1">
                        <p className="text-xs font-bold text-ym-accent">
                          Giliran #{uts.turnNumber} · {uts.boardMode === 'brutal' ? 'Mode Brutal' : 'Mode Standar'}
                        </p>
                        <h2 className="text-xl sm:text-2xl font-black text-ym-ink mt-0.5">
                          {room.status === 'round_end'
                            ? `${uts.winnerName ?? 'Petualang'} Menang!`
                            : `Giliran: ${uts.currentTurnName}`}
                        </h2>
                        {uts.lastRoll && (
                          <p className="text-xs sm:text-sm text-ym-secondary leading-snug">
                            {uts.lastRoll.summary}
                          </p>
                        )}
                      </div>

                      <div className="shrink-0">
                        <UlarDice3D
                          value={uts.lastRoll?.dice ?? null}
                          bonus={uts.lastRoll?.bonus ?? 0}
                          rollKey={
                            uts.lastRoll
                              ? `${uts.turnNumber}-${uts.lastRoll.uid}-${uts.lastRoll.dice}-${uts.lastRoll.fromTile}`
                              : 'initial'
                          }
                          rollerName={uts.lastRoll?.displayName ?? null}
                          artStyle={scenarioPack.artStyle}
                        />
                      </div>
                    </div>

                    <UlarTanggaBoard state={uts} />

                    <div className="rounded-2xl bg-ym-surface border border-ym-border/50 p-4 space-y-2 shadow-sm">
                      <p className="text-xs font-bold text-ym-dim">
                        Log Petualangan Terbaru
                      </p>
                      <ul className="space-y-1 text-xs sm:text-sm text-ym-secondary">
                        {uts.eventLog.slice(0, 4).map((line, i) => (
                          <li key={i} className={i === 0 ? 'text-ym-ink font-semibold' : 'text-ym-dim'}>
                            {line}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                );
              })()}

              {/* GAME #8: CUMA BERCANDA STAGE (Single-Blank Prompt -> Anonymous Sentences -> Author & Card-Type Reveal) */}
              {room.gameType === 'cuma_bercanda' && room.cumaBercandaState && (() => {
                const cb = room.cumaBercandaState;
                return (
                  <div className="space-y-4">
                    <BercandaPromptCardView
                      promptCard={cb.promptCard}
                      roundNumber={room.roundNumber}
                      subtitle={
                        cb.phase === 'picking'
                          ? `${cb.submittedUids.length}/${cb.participantUids.length} kirim`
                          : cb.phase === 'voting'
                            ? `${cb.votedUids.length}/${cb.participantUids.length} vote`
                            : 'Penulis & Jenis Kartu Terbuka'
                      }
                    />

                    {cb.phase === 'picking' && (
                      <div className="rounded-2xl bg-ym-surface border border-ym-border/50 p-5 text-center space-y-1.5 shadow-sm">
                        <p className="text-sm font-bold text-ym-ink">
                          Pemain sedang memilih Kartu Kata atau menulis Kartu DIY di HP masing-masing...
                        </p>
                        <p className="text-xs text-ym-secondary">
                          Semua jawaban yang terkumpul akan tampil acak dan seragam secara anonim saat voting dibuka.
                        </p>
                      </div>
                    )}

                    {(cb.phase === 'voting' || cb.phase === 'reveal') && cb.entries.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {cb.entries.map((entry, idx) => {
                          const isWin = cb.winnerEntryIds.includes(entry.entryId);
                          return (
                            <div
                              key={entry.entryId}
                              className={`rounded-2xl border p-3.5 space-y-3 ${
                                isWin && cb.phase === 'reveal'
                                  ? 'bg-ym-accent/12 border-ym-accent/60'
                                  : 'bg-ym-surface border-ym-border/50'
                              }`}
                            >
                              <BercandaCompletedSentenceCard
                                completedParts={entry.completedParts}
                                entryNumber={idx + 1}
                                isWinner={cb.phase === 'reveal' && isWin}
                                revealed={cb.phase === 'reveal'}
                                authorLabel={cb.phase === 'reveal' ? entry.authorName : null}
                                answerKind={cb.phase === 'reveal' ? entry.answerKind : null}
                                isSystemGhost={cb.phase === 'reveal' && Boolean(entry.isSystemGhost)}
                              />
                              {cb.phase === 'reveal' && (
                                <VoteScoreBadge
                                  standardCount={entry.standardVoterUids.length}
                                  goldenCount={entry.goldenVoterUids.length}
                                  totalPoints={entry.totalPoints}
                                />
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* GAME #9: MEJA PEMBOHONG STAGE (Public Table Rank, Face-Down Pile & Challenge Reveal) */}
              {room.gameType === 'meja_pembohong' && room.mejaPembohongState && (() => {
                const mp = room.mejaPembohongState;
                const deckMeta = getMejaDeckMeta(mp.deckId);
                const eliminatedSet = new Set(mp.eliminatedUids);
                return (
                  <div className="space-y-4">
                    <div className="rounded-2xl bg-ym-surface border border-ym-emerald/45 p-6 space-y-5 shadow-sm">
                      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ym-border/35 pb-4">
                        <div>
                          <p className="text-xs font-bold text-ym-emerald">
                            {deckMeta.title} ·{' '}
                            {mp.mode === 'cepat'
                              ? `Tangan ${mp.subRoundNumber}/${mp.maxSubRounds ?? 5} · Mode Skor Cepat`
                              : `Tangan #${mp.subRoundNumber} · Silinder 1/6 Eliminasi`}
                          </p>
                          <h2 className="text-2xl sm:text-3xl font-black text-ym-ink mt-1">
                            {mp.phase === 'reveal'
                              ? `Pemenang: ${mp.winnerNames.join(' & ') || '-'}`
                              : mp.phase === 'challenge_reveal'
                                ? 'Pembukaan Kartu Tantangan!'
                                : `Giliran: ${mp.currentTurnName}`}
                          </h2>
                        </div>
                        <div className="px-4 py-2 rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-emerald/45 text-right">
                          <p className="text-[11px] font-semibold text-ym-dim">
                            Meja Wajib
                          </p>
                          <p className="text-xl font-black text-ym-emerald">
                            Kartu {getMejaRankLabel(mp.deckId, mp.tableRank)}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                        <div className="md:col-span-4 flex flex-col items-center justify-center rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/45 p-4 gap-2">
                          <span className="text-[11px] font-bold text-ym-dim">
                            Kartu Meja Ronde Ini
                          </span>
                          <MejaCardGraphic deckId={mp.deckId} rank={mp.tableRank} />
                        </div>

                        <div className="md:col-span-8 rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/45 p-4 space-y-3">
                          {mp.phase === 'challenge_reveal' && mp.lastChallenge ? (
                            <div className="space-y-3">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-xs font-bold text-ym-accent">
                                  {mp.lastChallenge.challengerName} Teriak BOHONG ke{' '}
                                  {mp.lastChallenge.accusedName}!
                                </span>
                                <span
                                  className={`text-xs font-black px-2.5 py-1 rounded-lg border ${
                                    mp.lastChallenge.wasLie
                                      ? 'bg-ym-rose/12 text-ym-rose border-ym-rose/40'
                                      : 'bg-ym-emerald/12 text-ym-emerald border-ym-emerald/40'
                                  }`}
                                >
                                  {mp.lastChallenge.wasLie ? 'TERBUKTI BOHONG!' : 'TERNYATA JUJUR!'}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-2">
                                {mp.lastChallenge.revealedCards.map((c) => (
                                  <MejaCardGraphic
                                    key={c.id}
                                    deckId={mp.deckId}
                                    rank={c.rank}
                                    compact
                                    matchedTableRank={mp.tableRank}
                                  />
                                ))}
                              </div>
                              <p className="text-sm text-ym-secondary leading-relaxed">
                                {mp.lastChallenge.summary}
                              </p>
                            </div>
                          ) : mp.lastClaim ? (
                            <div className="space-y-3">
                              <div className="flex items-center justify-between text-xs font-bold text-ym-secondary">
                                <span>Tumpukan Meja ({mp.pileCardCount} kartu)</span>
                                <span className="text-ym-accent">
                                  Klaim Terakhir: {mp.lastClaim.byName}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-2">
                                {Array.from({ length: mp.lastClaim.cardCount }, (_, idx) => (
                                  <MejaCardGraphic key={idx} faceDown compact />
                                ))}
                              </div>
                              <p className="text-sm font-bold text-ym-ink">
                                “Saya menaruh {mp.lastClaim.cardCount} kartu{' '}
                                <span className="text-ym-emerald">
                                  {getMejaRankLabel(mp.deckId, mp.lastClaim.claimedRank)}
                                </span>
                                .”
                              </p>
                            </div>
                          ) : (
                            <div className="py-6 text-center space-y-1">
                              <p className="text-base font-bold text-ym-ink">
                                Meja Bersih, Menunggu Kartu Pembuka
                              </p>
                              <p className="text-xs text-ym-secondary">
                                Semua kartu rahasia hanya terlihat di HP pemain masing-masing.
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Player Seats & Chamber/Card Count Status */}
                    <div className="rounded-2xl bg-ym-surface border border-ym-border/50 p-5 space-y-3 shadow-sm">
                      <p className="text-xs font-bold text-ym-dim">
                        Status Kursi Meja ({mp.livingUids.length} Bertahan · {mp.eliminatedUids.length} Gugur)
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {mp.participantUids.map((uid) => {
                          const isElim = eliminatedSet.has(uid);
                          const isTurn = mp.phase === 'playing' && mp.currentTurnUid === uid;
                          const cardsLeft = mp.handCountByUid[uid] ?? 0;
                          const shots = mp.shotsTakenByUid[uid] ?? 0;
                          return (
                            <div
                              key={uid}
                              className={`rounded-xl px-4 py-3 border flex items-center justify-between gap-2 ${
                                isElim
                                  ? 'bg-ym-bg/65 dark:bg-ym-elevated/60 border-ym-rose/35 opacity-75'
                                  : isTurn
                                    ? 'bg-ym-bg dark:bg-ym-elevated border-ym-emerald ring-1 ring-ym-emerald/30'
                                    : 'bg-ym-bg dark:bg-ym-elevated border-ym-border/45'
                              }`}
                            >
                              <div className="min-w-0">
                                <p className={`text-sm font-bold truncate ${isElim ? 'line-through text-ym-dim' : 'text-ym-ink'}`}>
                                  {mp.participantNamesByUid[uid] ?? 'Pemain'}
                                </p>
                                <p className="text-[11px] text-ym-dim tabular-nums">
                                  {isElim ? 'Tersingkir' : `${cardsLeft} kartu di tangan`}
                                </p>
                              </div>
                              {mp.mode === 'silinder' && (
                                <MejaChamberIndicator
                                  shotsTaken={shots}
                                  eliminated={isElim}
                                  compact
                                />
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* GAME #10: BOS KAKI LIMA STAGE */}
              {room.gameType === 'bos_kaki_lima' && room.bosKakiLimaState && (() => {
                const bos = room.bosKakiLimaState;
                return (
                  <div className="space-y-4">
                    <div className="rounded-2xl bg-ym-surface border border-ym-border/50 p-5 flex flex-wrap items-center justify-between gap-4 shadow-sm">
                      <div className="space-y-1 min-w-0 flex-1">
                        <p className="text-xs font-bold text-ym-accent">
                          Tahun Ke-{bos.currentYear} · Pot Dana Patungan:{' '}
                          <span className="font-mono-tabular text-ym-ink">
                            {formatRupiahShort(bos.potDanaPatungan)}
                          </span>
                        </p>
                        <h2 className="text-xl sm:text-2xl font-black text-ym-ink">
                          {bos.phase === 'GAME_OVER'
                            ? `Pemenang: ${bos.winnerNames.join(' & ')}`
                            : `Giliran: ${bos.currentTurnName}`}
                        </h2>
                        {bos.lastRoll && (
                          <p className="text-xs sm:text-sm text-ym-secondary leading-snug">
                            {bos.lastRoll.summary}
                          </p>
                        )}
                      </div>
                    </div>

                    <BosFullBoardViewport
                      state={bos}
                      selectedTileIndex={null}
                      stageMode
                    />
                  </div>
                );
              })()}

              {/* GAME #11: SERIKAT DAGANG STAGE (Public Hex Map & Standings, Zero Secret Kartu Niaga) */}
              {room.gameType === 'serikat_dagang' && room.serikatDagangState && (() => {
                const sd = room.serikatDagangState;
                return (
                  <div className="space-y-4">
                    <div className="rounded-2xl bg-ym-surface border border-ym-border/50 p-5 flex flex-wrap items-center justify-between gap-4 shadow-sm">
                      <div className="space-y-1 min-w-0 flex-1">
                        <p className="text-xs font-bold text-ym-cyan">
                          Putaran #{sd.turnNumber} · Target {sd.settings.targetVp} VP · Peta{' '}
                          {sd.activeBoardSize === 'raya' ? 'Nusantara Raya (29 Heks)' : 'Standar (19 Heks)'}
                        </p>
                        <h2 className="text-xl sm:text-2xl font-black text-ym-ink">
                          {sd.phase === 'GAME_OVER'
                            ? `Pemenang: ${sd.winnerNames.join(' & ')}`
                            : `Giliran: ${sd.currentTurnName}`}
                        </h2>
                        {sd.lastRoll && (
                          <p className="text-xs sm:text-sm text-ym-secondary leading-snug">
                            Dadu {sd.lastRoll.d1} + {sd.lastRoll.d2} = {sd.lastRoll.sum} · {sd.lastRoll.summary}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
                      <div className="xl:col-span-8">
                        <SerikatDagangBoard state={sd} interactionMode="none" />
                      </div>
                      <div className="xl:col-span-4 space-y-3">
                        <div className="rounded-2xl bg-ym-surface border border-ym-border/50 p-4 space-y-3">
                          <p className="text-xs font-bold text-ym-dim">Klasemen Nakhoda</p>
                          <SerikatDagangPlayersPanel state={sd} roomPlayers={players} myUid="" />
                        </div>
                        <div className="rounded-2xl bg-ym-surface border border-ym-border/50 p-4 space-y-2">
                          <p className="text-xs font-bold text-ym-dim">Catatan Terbaru</p>
                          <ul className="space-y-1 text-xs text-ym-secondary">
                            {sd.eventLog.slice(0, 5).map((line, i) => (
                              <li key={i} className={i === 0 ? 'font-bold text-ym-ink' : 'text-ym-dim'}>
                                {line}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Post-Round Role Reveal Table (Spyfall & Kata-Kata only) */}
              {room.status === 'round_end' &&
                Object.keys(revealedSecrets).length > 0 &&
                (room.gameType === 'spyfall' || room.gameType === 'kata_kata') && (
                  <div className="rounded-2xl bg-ym-surface border border-ym-border/50 p-5 space-y-3 shadow-sm">
                    <h3 className="text-sm font-bold text-ym-ink">
                      Identitas Terbongkar
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {players.map((p) => {
                        const sec = revealedSecrets[p.uid];
                        if (!sec) return null;
                        const isSuspect =
                          room.gameType === 'kata_kata'
                            ? spyUidSet.has(p.uid)
                            : Boolean(sec.isSpy);
                        const label =
                          room.gameType === 'kata_kata'
                            ? `${sec.secretWord ?? '-'} (${isSuspect ? 'Penyusup' : 'Warga'})`
                            : sec.isSpy
                              ? 'Mata-Mata'
                              : sec.roleName || 'Warga';
                        return (
                          <div
                            key={p.uid}
                            className={`rounded-xl px-3.5 py-2.5 border flex items-center justify-between text-sm ${
                              isSuspect
                                ? 'bg-ym-rose/10 border-ym-rose/40 text-ym-rose'
                                : 'bg-ym-bg dark:bg-ym-elevated border-ym-border/45 text-ym-ink'
                            }`}
                          >
                            <span className="font-bold truncate">{p.displayName}</span>
                            <span className="text-xs font-semibold shrink-0">{label}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
            </div>

            {/* Right Sidebar: Live Scoreboard */}
            <aside className="lg:col-span-4 rounded-2xl bg-ym-surface border border-ym-border/50 p-5 space-y-4 shadow-sm">
              <div className="flex items-center justify-between border-b border-ym-border/35 pb-3">
                <h3 className="text-sm font-bold text-ym-ink">
                  Skor Game Ini
                </h3>
                <span className="text-xs font-semibold text-ym-dim tabular-nums">
                  {room.currentMatchRounds ?? 0} ronde
                </span>
              </div>
              <div className="space-y-2">
                {sortedPlayers.map((p, idx) => (
                  <div
                    key={p.uid}
                    className={`rounded-xl px-3.5 py-2.5 border flex items-center justify-between gap-2 ${
                      p.isBrb
                        ? 'bg-ym-bg/60 dark:bg-ym-elevated/60 border-ym-accent/40 opacity-75'
                        : 'bg-ym-bg dark:bg-ym-elevated border-ym-border/45'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-xs font-mono text-ym-dim w-5 tabular-nums">
                        #{idx + 1}
                      </span>
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0 border border-ym-ink/20"
                        style={{ backgroundColor: p.avatarColor }}
                      />
                      <span className="text-sm font-bold text-ym-ink truncate">
                        {p.displayName}
                      </span>
                      {p.isBrb && (
                        <span className="text-[10px] font-bold text-ym-accent">BRB</span>
                      )}
                    </div>
                    <span className="font-mono text-base font-black text-ym-accent tabular-nums">
                      {p.score}
                    </span>
                  </div>
                ))}
              </div>
            </aside>
          </div>
        )}
      </main>

      {/* Synchronized Rekap Permainan & Live Suit Duel on Big Screen */}
      {room.activeRecap && (
        <RekapPermainanOverlay
          room={room}
          recap={room.activeRecap}
          players={players}
          deviceUid=""
          deviceName="Layar Panggung"
          activeSeatUid=""
          isStageDisplay
        />
      )}
    </div>
  );
}
