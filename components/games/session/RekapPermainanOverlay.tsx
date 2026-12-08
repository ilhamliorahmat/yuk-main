'use client';

import React, { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  Crown,
  Download,
  Hand,
  Hexagon,
  Scissors,
  Smartphone,
  Swords,
  Trophy,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import type {
  GameType,
  RoomDoc,
  RoomPlayerDoc,
  SessionRecapDoc,
  SuitPick,
} from '@/lib/games/types';
import {
  advanceSuitDuelClash,
  closeSessionRecap,
  submitSuitDuelPick,
} from '@/lib/platform/room-service';

interface RekapPermainanOverlayProps {
  room: RoomDoc;
  recap: SessionRecapDoc;
  players: RoomPlayerDoc[];
  deviceUid: string;
  deviceName: string;
  activeSeatUid: string;
  isStageDisplay?: boolean;
  onSelectSeat?: (seat: RoomPlayerDoc) => void;
}

const GAME_LABELS: Record<GameType, string> = {
  spyfall: 'Yang Bener Yang Mana',
  kata_kata: 'Kata-Kata Hari Ini',
  satu_frekuensi: 'Satu Frekuensi',
  fakta_hari_ini: 'Fakta Hari Ini',
  pelukis_gadungan: 'Pelukis Gadungan',
  malam_siluman: 'Malam Siluman',
  ular_tangga: 'Ular Tangga RP',
  cuma_bercanda: 'Cuma Bercanda',
  meja_pembohong: 'Meja Pembohong',
  bos_kaki_lima: 'Bos Kaki Lima',
  serikat_dagang: 'Serikat Dagang',
};

const SUIT_OPTIONS: Array<{
  id: SuitPick;
  label: string;
  beats: string;
  icon: typeof Hexagon;
}> = [
  { id: 'batu', label: 'Batu', beats: 'Kalahkan Gunting', icon: Hexagon },
  { id: 'gunting', label: 'Gunting', beats: 'Kalahkan Kertas', icon: Scissors },
  { id: 'kertas', label: 'Kertas', beats: 'Kalahkan Batu', icon: Hand },
];

function suitLabel(pick: SuitPick): string {
  if (pick === 'batu') return 'Batu';
  if (pick === 'gunting') return 'Gunting';
  return 'Kertas';
}

function resolutionCaption(resolvedBy: SessionRecapDoc['resolvedBy']): string {
  if (resolvedBy === 'games_won') return 'Paling Banyak Menang Game';
  if (resolvedBy === 'overall_xp') return 'Seri Kemenangan · Unggul Total XP';
  if (resolvedBy === 'suit_duel') return 'Pemenang Duel Suit Best-of-3';
  return 'Menunggu Duel Penentuan MVP';
}

function clashSummaryText(
  clash: NonNullable<SessionRecapDoc['tiebreakerDuel']>['lastClash'],
  duelistNames: Record<string, string>,
): string {
  if (!clash) return '';
  if (clash.isDraw) {
    return `Bentrok #${clash.clashNumber} SERI! Tidak ada poin tambahan, ulangi bentrok!`;
  }
  const winners = clash.winnerUids.map((uid) => duelistNames[uid] ?? 'Pemain').join(', ');
  return `${winners} memenangkan Bentrok #${clash.clashNumber}!`;
}

function downloadRecapCardPng(roomCode: string, recap: SessionRecapDoc) {
  const width = 1080;
  const height = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const isDark =
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark');
  const p = isDark
    ? {
        bg: '#0F1322',
        bar: '#F59E0B',
        accent: '#FBBF24',
        ink: '#F1F5F9',
        secondary: '#CBD5E1',
        dim: '#94A3B8',
        surface: '#181E34',
        elevated: '#222A45',
        border: '#64748B',
        borderStrong: '#F59E0B',
      }
    : {
        bg: '#F5EDF0',
        bar: '#3D2C2E',
        accent: '#6E514A',
        ink: '#3D2C2E',
        secondary: '#424C55',
        dim: '#564B4D',
        surface: '#D1CCDC',
        elevated: '#E5DDE3',
        border: '#886F68',
        borderStrong: '#3D2C2E',
      };

  // Backdrop
  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, width, height);

  // Top editorial bar
  ctx.fillStyle = p.bar;
  ctx.fillRect(0, 0, width, 16);

  // Header
  ctx.fillStyle = p.accent;
  ctx.font = '700 26px system-ui, -apple-system, sans-serif';
  ctx.fillText('YUK MAIN · REKAP PERMAINAN', 72, 92);

  ctx.fillStyle = p.secondary;
  ctx.font = '600 24px ui-monospace, SFMono-Regular, monospace';
  ctx.fillText(`RUANG ${roomCode} · ${recap.completedGames.length} GAME SELESAI`, 72, 134);

  // MVP Hero Card
  ctx.fillStyle = p.surface;
  ctx.strokeStyle = p.border;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(72, 178, width - 144, 240, 28);
  ctx.fill();
  ctx.stroke();

  const mvpStanding =
    recap.standings.find((s) => recap.mvpUids.includes(s.uid)) ?? recap.standings[0];

  ctx.fillStyle = p.accent;
  ctx.font = '700 24px system-ui, -apple-system, sans-serif';
  ctx.fillText('MVP MALAM INI', 112, 232);

  ctx.fillStyle = p.ink;
  ctx.font = '900 58px system-ui, -apple-system, sans-serif';
  const mvpDisplayTitle =
    recap.mvpNames.length > 0
      ? recap.mvpNames.join(' & ')
      : mvpStanding?.displayName ?? 'Juara Tongkrongan';
  ctx.fillText(mvpDisplayTitle.slice(0, 22), 112, 304);

  ctx.fillStyle = p.secondary;
  ctx.font = '600 26px system-ui, -apple-system, sans-serif';
  const statLine = mvpStanding
    ? `${mvpStanding.gamesWon} Menang Game  ·  ${mvpStanding.overallXp} Total XP  ·  ${resolutionCaption(recap.resolvedBy)}`
    : resolutionCaption(recap.resolvedBy);
  ctx.fillText(statLine.slice(0, 62), 112, 358);

  // Klasemen Sesi
  ctx.fillStyle = p.ink;
  ctx.font = '800 30px system-ui, -apple-system, sans-serif';
  ctx.fillText('Klasemen Sesi', 72, 488);

  const topStandings = recap.standings.slice(0, 6);
  let y = 520;
  topStandings.forEach((row, idx) => {
    ctx.fillStyle = idx === 0 ? p.surface : p.elevated;
    ctx.strokeStyle = idx === 0 ? p.borderStrong : p.border;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(72, y, width - 144, 72, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = idx === 0 ? p.accent : p.dim;
    ctx.font = '800 26px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText(`#${idx + 1}`, 102, y + 46);

    ctx.fillStyle = p.ink;
    ctx.font = '700 26px system-ui, -apple-system, sans-serif';
    ctx.fillText(row.displayName.slice(0, 20), 174, y + 46);

    ctx.textAlign = 'right';
    ctx.fillStyle = p.ink;
    ctx.font = '800 24px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText(`${row.gamesWon} Menang`, width - 255, y + 45);

    ctx.fillStyle = p.secondary;
    ctx.font = '700 24px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText(`${row.overallXp} XP`, width - 104, y + 45);
    ctx.textAlign = 'left';

    y += 84;
  });

  // Riwayat Game
  const historyY = Math.max(y + 34, 1040);
  ctx.fillStyle = p.ink;
  ctx.font = '800 26px system-ui, -apple-system, sans-serif';
  ctx.fillText('Riwayat Permainan', 72, historyY);

  const recentGames = recap.completedGames.slice(-4);
  let gy = historyY + 26;
  recentGames.forEach((game, idx) => {
    const gameNum = recap.completedGames.length - recentGames.length + idx + 1;
    const winners = game.winnerNames.join(', ') || '-';
    ctx.fillStyle = p.secondary;
    ctx.font = '600 22px system-ui, -apple-system, sans-serif';
    ctx.fillText(
      `#${gameNum} ${GAME_LABELS[game.gameType]} (${game.roundsPlayed} ronde) - Juara: ${winners}`.slice(
        0,
        66,
      ),
      72,
      gy + 22,
    );
    gy += 38;
  });

  // Footer
  ctx.fillStyle = p.dim;
  ctx.font = '600 20px system-ui, -apple-system, sans-serif';
  ctx.fillText('Yuk Main · Main Bareng Tanpa Ribet', 72, height - 42);

  const link = document.createElement('a');
  link.download = `rekap-yuk-main-${roomCode.toLowerCase()}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export function RekapPermainanOverlay({
  room,
  recap,
  players,
  deviceUid,
  deviceName,
  activeSeatUid,
  isStageDisplay = false,
  onSelectSeat,
}: RekapPermainanOverlayProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isHost = !isStageDisplay && room.hostUid === deviceUid;
  const duel = recap.tiebreakerDuel;
  const isDuelActive = Boolean(duel && duel.status !== 'finished');

  const deviceSeats = useMemo(
    () =>
      players.filter(
        (p) => p.uid === deviceUid || (p.isNumpang && p.controllerUid === deviceUid),
      ),
    [players, deviceUid],
  );

  const activeSeat =
    deviceSeats.find((s) => s.uid === activeSeatUid) ??
    players.find((p) => p.uid === deviceUid) ??
    null;

  const isActiveSeatDuelist = Boolean(
    !isStageDisplay &&
      duel &&
      activeSeat &&
      duel.duelistUids.includes(activeSeat.uid),
  );
  const activeSeatPicked = Boolean(
    duel && activeSeat && duel.submittedUids.includes(activeSeat.uid),
  );

  // Check if another Numpang seat on this same phone is also a duelist waiting to pick
  const pendingCoSeatDuelist = useMemo(() => {
    if (!duel || duel.status !== 'picking' || isStageDisplay) return null;
    return (
      deviceSeats.find(
        (seat) =>
          seat.uid !== activeSeat?.uid &&
          duel.duelistUids.includes(seat.uid) &&
          !duel.submittedUids.includes(seat.uid),
      ) ?? null
    );
  }, [duel, deviceSeats, activeSeat, isStageDisplay]);

  const handleSuitPick = async (pick: SuitPick) => {
    if (!activeSeat || busy || isStageDisplay) return;
    setBusy(true);
    setError(null);
    try {
      await submitSuitDuelPick({
        roomId: room.id,
        actorUid: activeSeat.uid,
        actorName: activeSeat.displayName,
        pick,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengirim pilihan Suit.');
    } finally {
      setBusy(false);
    }
  };

  const handleNextClash = async () => {
    if (!isHost || busy) return;
    setBusy(true);
    setError(null);
    try {
      await advanceSuitDuelClash({
        roomId: room.id,
        hostUid: deviceUid,
        hostName: deviceName,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal melanjutkan bentrok Suit.');
    } finally {
      setBusy(false);
    }
  };

  const handleCloseRecap = async () => {
    if (!isHost || busy) return;
    setBusy(true);
    setError(null);
    try {
      await closeSessionRecap({
        roomId: room.id,
        hostUid: deviceUid,
        hostName: deviceName,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menutup Rekap Permainan.');
    } finally {
      setBusy(false);
    }
  };

  const mvpStanding =
    recap.standings.find((s) => recap.mvpUids.includes(s.uid)) ?? recap.standings[0] ?? null;

  return (
    <div
      className="fixed inset-0 z-50 bg-ym-bg/98 backdrop-blur-md overflow-y-auto text-ym-ink"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rekap-title"
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6">
        {/* Top Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ym-border/35 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-ym-surface border border-ym-border/45 flex items-center justify-center shrink-0">
              {isDuelActive ? (
                <Swords className="w-6 h-6 text-ym-accent" />
              ) : (
                <Trophy className="w-6 h-6 text-ym-accent" />
              )}
            </div>
            <div>
              <p className="text-[11px] font-bold text-ym-accent">
                Ruang {room.code} · {recap.completedGames.length} Game Terekap
              </p>
              <h1 id="rekap-title" className="font-display text-xl sm:text-2xl font-extrabold text-ym-ink">
                {isDuelActive ? 'Duel Suit Penentuan MVP' : 'Rekap Permainan'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!isDuelActive && !isStageDisplay && (
              <button
                type="button"
                onClick={() => downloadRecapCardPng(room.code, recap)}
                className="min-h-[44px] px-4 rounded-xl bg-ym-surface hover:bg-ym-elevated border border-ym-border/45 text-ym-ink text-xs sm:text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4 text-ym-accent" />
                <span>Simpan Kartu (PNG)</span>
              </button>
            )}
            {isHost && (
              <button
                type="button"
                disabled={busy}
                onClick={handleCloseRecap}
                className="min-h-[44px] px-4 rounded-xl bg-ym-cta hover:bg-ym-cta-hover disabled:opacity-50 text-ym-cta-ink text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
                <span>Tutup Rekap</span>
              </button>
            )}
          </div>
        </div>

        {error && (
          <div className="rounded-xl bg-ym-surface border border-ym-rose/55 px-4 py-3 text-sm font-medium text-ym-rose">
            {error}
          </div>
        )}

        {/* STAGE A: LIVE BEST-OF-3 SUIT DUEL TIEBREAKER */}
        {isDuelActive && duel ? (
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl bg-ym-surface border border-ym-border/50 p-5 sm:p-7 space-y-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-ym-accent">
                  Skor Menang &amp; Total XP Seri · Best-of-3 (Cari 2 Kemenangan)
                </p>
                <h2 className="font-display text-lg sm:text-2xl font-extrabold text-ym-ink mt-1">
                  Bentrok #{duel.clashNumber}: Batu, Gunting, Kertas
                </h2>
              </div>
              <div className="text-right">
                <p className="text-xs text-ym-secondary">Status Terkunci</p>
                <p className="font-mono-tabular text-lg font-black text-ym-cyan">
                  {duel.submittedUids.length} / {duel.duelistUids.length}
                </p>
              </div>
            </div>

            {/* Contenders Scoreboard */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {duel.duelistUids.map((cUid) => {
                const wins = duel.winsByUid[cUid] ?? 0;
                const locked = duel.submittedUids.includes(cUid);
                const revealedPick = duel.lastClash?.picksByUid[cUid];
                const wonLastClash = duel.lastClash?.winnerUids.includes(cUid);
                return (
                  <div
                    key={cUid}
                    className={`rounded-xl p-4 border flex items-center justify-between gap-3 ${
                      wonLastClash
                        ? 'bg-ym-bg dark:bg-ym-elevated border-ym-emerald'
                        : 'bg-ym-bg dark:bg-ym-elevated border-ym-border/40'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-base font-bold text-ym-ink truncate">
                        {duel.duelistNames[cUid] ?? 'Pemain'}
                      </p>
                      <p className="text-xs text-ym-secondary mt-0.5">
                        {duel.status === 'clash_reveal' && revealedPick
                          ? `Mengeluarkan: ${suitLabel(revealedPick)}`
                          : locked
                            ? 'Pilihan terkunci'
                            : 'Sedang memilih...'}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {Array.from({ length: duel.targetWins }).map((_, idx) => (
                        <span
                          key={idx}
                          className={`w-4 h-4 rounded-full border ${
                            idx < wins
                              ? 'bg-ym-cta border-ym-cta'
                              : 'bg-ym-surface border-ym-border/50'
                          }`}
                        />
                      ))}
                      <span className="ml-1.5 font-mono-tabular text-sm font-black text-ym-ink">
                        {wins}/{duel.targetWins}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Picking Phase Controls */}
            {duel.status === 'picking' && (
              <div className="space-y-4">
                {isActiveSeatDuelist ? (
                  activeSeatPicked ? (
                    <div className="rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-emerald/50 p-4 space-y-3">
                      <div className="flex items-center gap-2.5 text-ym-emerald font-bold text-sm">
                        <CheckCircle2 className="w-5 h-5 shrink-0" />
                        <span>
                          Pilihan {activeSeat?.displayName} sudah terkunci! Menunggu lawan...
                        </span>
                      </div>
                      {pendingCoSeatDuelist && onSelectSeat && (
                        <button
                          type="button"
                          onClick={() => onSelectSeat(pendingCoSeatDuelist)}
                          className="w-full min-h-[48px] rounded-xl bg-ym-cta hover:bg-ym-cta-hover text-ym-cta-ink font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                        >
                          <Smartphone className="w-4 h-4" />
                          Serahkan HP ke {pendingCoSeatDuelist.displayName} (Numpang)
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <p className="text-xs font-semibold text-ym-secondary">
                        Giliran rahasia <strong className="text-ym-ink">{activeSeat?.displayName}</strong>, pilih jurusmu:
                      </p>
                      <div className="grid grid-cols-3 gap-3">
                        {SUIT_OPTIONS.map((opt) => {
                          const Icon = opt.icon;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              disabled={busy}
                              onClick={() => handleSuitPick(opt.id)}
                              className="min-h-[104px] rounded-xl bg-ym-bg dark:bg-ym-elevated hover:bg-ym-cta hover:text-ym-cta-ink group border border-ym-border/50 p-3 flex flex-col items-center justify-center gap-2 text-center transition-all disabled:opacity-40 cursor-pointer"
                            >
                              <Icon className="w-7 h-7 text-ym-ink group-hover:text-ym-cta-ink" />
                              <span className="text-sm sm:text-base font-extrabold text-ym-ink group-hover:text-ym-cta-ink">
                                {opt.label}
                              </span>
                              <span className="text-[11px] text-ym-secondary group-hover:text-ym-cta-ink/80 hidden sm:block">
                                {opt.beats}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )
                ) : (
                  <div className="rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/40 p-4 text-center space-y-2">
                    <p className="text-sm font-semibold text-ym-ink">
                      {isStageDisplay
                        ? 'Para finalis sedang mengunci pilihan Suit di HP masing-masing...'
                        : 'Kamu sedang menonton Duel Suit penentuan MVP!'}
                    </p>
                    {pendingCoSeatDuelist && onSelectSeat && (
                      <button
                        type="button"
                        onClick={() => onSelectSeat(pendingCoSeatDuelist)}
                        className="mt-2 min-h-[44px] px-4 rounded-xl bg-ym-cta hover:bg-ym-cta-hover text-ym-cta-ink font-bold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Smartphone className="w-4 h-4" />
                        Pindah ke Kursi {pendingCoSeatDuelist.displayName} untuk Memilih
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Clash Reveal State */}
            {duel.status === 'clash_reveal' && duel.lastClash && (
              <div className="rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/45 p-4 space-y-4">
                <p className="text-base font-bold text-ym-ink text-center">
                  {clashSummaryText(duel.lastClash, duel.duelistNames)}
                </p>
                {isHost ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleNextClash}
                    className="w-full min-h-[48px] rounded-xl bg-ym-cta hover:bg-ym-cta-hover disabled:opacity-50 text-ym-cta-ink font-bold text-sm transition-colors cursor-pointer"
                  >
                    {busy ? 'Menyiapkan Bentrok...' : `Mulai Bentrok #${duel.clashNumber + 1}`}
                  </button>
                ) : (
                  <p className="text-xs text-center text-ym-secondary">
                    Menunggu Host memulai bentrok berikutnya...
                  </p>
                )}
              </div>
            )}
          </motion.section>
        ) : (
          /* STAGE B: FINAL MVP PODIUM */
          mvpStanding && (
            <motion.section
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="rounded-2xl bg-ym-surface border border-ym-border/50 p-6 sm:p-8 text-center space-y-4"
            >
              <div className="w-16 h-16 rounded-2xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/45 flex items-center justify-center mx-auto">
                <Crown className="w-9 h-9 text-ym-accent" />
              </div>
              <div>
                <p className="text-xs font-bold text-ym-accent">
                  MVP Malam Ini · {resolutionCaption(recap.resolvedBy)}
                </p>
                <h2 className="font-display text-3xl sm:text-5xl font-black text-ym-ink mt-2 tracking-tight">
                  {mvpStanding.displayName}
                </h2>
              </div>
              <div className="inline-grid grid-cols-2 gap-6 pt-2 px-6 py-3 rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/40">
                <div>
                  <p className="text-[11px] text-ym-secondary">
                    Menang Game
                  </p>
                  <p className="font-mono-tabular text-2xl sm:text-3xl font-black text-ym-ink">
                    {mvpStanding.gamesWon}
                  </p>
                </div>
                <div className="border-l border-ym-border/35 pl-6">
                  <p className="text-[11px] text-ym-secondary">
                    Total XP
                  </p>
                  <p className="font-mono-tabular text-2xl sm:text-3xl font-black text-ym-cyan">
                    {mvpStanding.overallXp}
                  </p>
                </div>
              </div>
            </motion.section>
          )
        )}

        {/* Overall Session Standings */}
        <section className="rounded-2xl bg-ym-surface border border-ym-border/45 overflow-hidden">
          <div className="px-5 py-4 border-b border-ym-border/35 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-ym-accent" />
              <h3 className="font-display text-sm sm:text-base font-bold text-ym-ink">
                Klasemen Sesi (Menang Game Utama · XP Penentu Seri)
              </h3>
            </div>
          </div>
          <div className="divide-y divide-ym-border/30">
            {recap.standings.map((row, idx) => {
              const isMvp = recap.mvpUids.includes(row.uid);
              return (
                <div
                  key={row.uid}
                  className={`px-5 py-3.5 flex items-center justify-between gap-3 ${
                    isMvp ? 'bg-ym-bg/70 dark:bg-ym-elevated/75' : ''
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-7 text-sm font-mono-tabular font-black ${
                        idx === 0 ? 'text-ym-accent' : 'text-ym-dim'
                      }`}
                    >
                      #{idx + 1}
                    </span>
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: row.avatarColor }}
                    />
                    <span className="text-sm sm:text-base font-bold text-ym-ink truncate">
                      {row.displayName}
                    </span>
                    {isMvp && <Crown className="w-4 h-4 text-ym-accent shrink-0" />}
                  </div>
                  <div className="flex items-center gap-4 shrink-0 text-right">
                    <div>
                      <p className="text-xs sm:text-sm font-black text-ym-ink tabular-nums">
                        {row.gamesWon} Menang
                      </p>
                    </div>
                    <div className="w-20 border-l border-ym-border/35 pl-3">
                      <p className="text-xs sm:text-sm font-mono-tabular font-bold text-ym-secondary">
                        {row.overallXp} XP
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Chronological Per-Game Breakdown (Each Visit Isolated) */}
        <section className="space-y-3">
          <h3 className="text-sm font-bold text-ym-secondary">
            Rincian Poin Per Game ({recap.completedGames.length} Sesi Game)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {recap.completedGames.map((game, idx) => {
              const sortedScores = Object.entries(game.scoresByUid).sort((a, b) => b[1] - a[1]);
              return (
                <div
                  key={`${game.matchIndex}-${game.finishedAtMs}`}
                  className="rounded-xl bg-ym-surface border border-ym-border/45 p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2 border-b border-ym-border/30 pb-2.5">
                    <div>
                      <p className="text-[11px] font-mono-tabular text-ym-dim">
                        Game #{idx + 1} · {game.roundsPlayed} Ronde
                      </p>
                      <h4 className="font-display text-sm font-bold text-ym-ink mt-0.5">
                        {GAME_LABELS[game.gameType]}
                      </h4>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] text-ym-dim">Juara</p>
                      <p className="text-xs font-bold text-ym-accent">
                        {game.winnerNames.join(', ') || '-'}
                      </p>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    {sortedScores.map(([uid, pts]) => {
                      const isWinner = game.winnerUids.includes(uid);
                      return (
                        <div
                          key={uid}
                          className="flex items-center justify-between text-xs"
                        >
                          <span
                            className={`truncate ${
                              isWinner ? 'text-ym-ink font-bold' : 'text-ym-secondary'
                            }`}
                          >
                            {game.playerNamesByUid[uid] ?? 'Pemain'}
                          </span>
                          <span className="font-mono-tabular font-bold text-ym-ink">
                            {pts} poin
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 15-Second Empty-Room Auto-Reset Explanation */}
        <footer className="rounded-xl bg-ym-surface border border-ym-border/45 px-4 py-3 flex items-start gap-2.5 text-xs text-ym-secondary">
          <Clock className="w-4 h-4 text-ym-dim shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            Menutup Rekap Permainan tidak menghapus catatan sesi selama masih ada pemain di ruang. Statistik ruang baru akan di-reset otomatis <strong className="text-ym-ink">15 detik setelah pemain terakhir keluar atau offline</strong>.
          </p>
        </footer>
      </div>
    </div>
  );
}
