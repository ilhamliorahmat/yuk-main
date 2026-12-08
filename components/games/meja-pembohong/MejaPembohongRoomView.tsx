'use client';

import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  Flame,
  KeyRound,
  Layers,
  LogOut,
  MessageSquare,
  Play,
  RotateCcw,
  ShieldCheck,
  Skull,
  Trophy,
  Users,
} from 'lucide-react';
import { RoomChatPanel } from '@/components/games/spyfall/RoomChatPanel';
import {
  getMejaDeckMeta,
  getMejaRankLabel,
  sanitizeMejaDeckId,
} from '@/lib/games/meja-pembohong/decks';
import {
  defaultMejaPembohongSettings,
  MEJA_MAX_PLAY_CARDS,
  MEJA_PEMBOHONG_QUICK_PROMPTS_ID,
} from '@/lib/games/meja-pembohong/engine';
import { filterActivePlayers } from '@/lib/games/session/engine';
import type {
  ChatMessage,
  PlayerSecretDoc,
  PresenceEntry,
  RoomDoc,
  RoomPlayerDoc,
} from '@/lib/games/types';
import {
  callMejaPembohongLiar,
  leaveRoom,
  nextMejaPembohongSubRound,
  playMejaPembohongCards,
  returnMejaPembohongToLobby,
  startMejaPembohongRound,
} from '@/lib/platform/room-service';
import { MejaCardGraphic, MejaChamberIndicator } from './MejaCardGraphic';
import { MejaPembohongLobbySettings } from './MejaPembohongLobbySettings';
import { MejaPembohongPlayersPanel } from './MejaPembohongPlayersPanel';

interface MejaPembohongRoomViewProps {
  room: RoomDoc;
  players: RoomPlayerDoc[];
  mySecret: PlayerSecretDoc | null;
  messages: ChatMessage[];
  presence: Record<string, PresenceEntry>;
  myUid: string;
  myName: string;
  deviceUid: string;
  deviceName: string;
  onBeforeLeave?: () => void;
  onExitToHub: () => void;
}

export function MejaPembohongRoomView({
  room,
  players,
  mySecret,
  messages,
  presence,
  myUid,
  myName,
  deviceUid,
  onBeforeLeave,
  onExitToHub,
}: MejaPembohongRoomViewProps) {
  const [mobileTab, setMobileTab] = useState<'play' | 'players' | 'chat'>('play');
  const [selectedCardIds, setSelectedCardIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isHost = room.hostUid === deviceUid;
  const activePlayers = filterActivePlayers(players);
  const mp = room.mejaPembohongState ?? null;
  const settings = room.mejaPembohongSettings ?? defaultMejaPembohongSettings();
  const activeDeckId = sanitizeMejaDeckId(mp?.deckId ?? settings.deckId);
  const activeDeck = getMejaDeckMeta(activeDeckId);
  const hand = useMemo(() => mySecret?.mejaHand ?? [], [mySecret?.mejaHand]);
  const handIdSet = useMemo(() => new Set(hand.map((c) => c.id)), [hand]);

  const validSelectedIds = useMemo(
    () => selectedCardIds.filter((id) => handIdSet.has(id)),
    [selectedCardIds, handIdSet],
  );

  const isParticipant = mp?.participantUids.includes(myUid) ?? false;
  const isEliminated = mp?.eliminatedUids.includes(myUid) ?? false;
  const isLiving = mp?.livingUids.includes(myUid) ?? false;
  const isMyTurn = Boolean(mp && mp.phase === 'playing' && mp.currentTurnUid === myUid);

  // Free-For-All Accusation: ANY living player (except the one who just placed cards) can shout BOHONG anytime!
  const canChallenge = Boolean(
    mp &&
      mp.phase === 'playing' &&
      mp.lastClaim &&
      mp.lastClaim.byUid !== myUid &&
      isLiving &&
      !isEliminated,
  );

  const runAction = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan.');
    } finally {
      setBusy(false);
    }
  };

  const handleLeave = async () => {
    onBeforeLeave?.();
    try {
      await leaveRoom({ room, uid: deviceUid, displayName: myName, players });
    } finally {
      onExitToHub();
    }
  };

  const toggleCardSelection = (cardId: string) => {
    if (!isMyTurn || busy) return;
    setSelectedCardIds((prev) => {
      const cleanPrev = prev.filter((id) => handIdSet.has(id));
      if (cleanPrev.includes(cardId)) {
        return cleanPrev.filter((id) => id !== cardId);
      }
      if (cleanPrev.length >= MEJA_MAX_PLAY_CARDS) {
        return [...cleanPrev.slice(1), cardId];
      }
      return [...cleanPrev, cardId];
    });
  };

  const handlePlaySelected = () => {
    if (validSelectedIds.length < 1 || validSelectedIds.length > MEJA_MAX_PLAY_CARDS) return;
    const expectedClaimId = mp?.lastClaim?.claimId ?? null;
    void runAction(async () => {
      await playMejaPembohongCards({
        roomId: room.id,
        actorUid: myUid,
        cardIds: validSelectedIds,
        expectedClaimId,
      });
      setSelectedCardIds([]);
    });
  };

  const handleCallLiar = () => {
    const expectedClaimId = mp?.lastClaim?.claimId ?? null;
    if (!expectedClaimId) return;
    void runAction(async () => {
      await callMejaPembohongLiar({
        roomId: room.id,
        actorUid: myUid,
        expectedClaimId,
      });
      setSelectedCardIds([]);
    });
  };

  const handleNextSubRound = () => {
    void runAction(async () => {
      await nextMejaPembohongSubRound({
        roomId: room.id,
        actorUid: myUid,
      });
      setSelectedCardIds([]);
    });
  };

  const tableRankLabel = mp ? getMejaRankLabel(activeDeckId, mp.tableRank) : activeDeck.cards.raja.label;
  const wildLabel = activeDeck.cards.joker.label;

  return (
    <div className="min-h-screen ym-kawung-bg bg-ym-bg text-ym-ink pb-10 transition-colors duration-200">
      {/* Top Room Header */}
      <header className="border-b border-ym-border/40 bg-ym-surface/85">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-mono-tabular text-sm font-black tracking-wider text-ym-emerald">
              {room.code}
            </span>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-extrabold text-ym-ink truncate">
                Meja Pembohong
              </h1>
              <p className="text-xs text-ym-dim tabular-nums truncate">
                {room.status === 'lobby'
                  ? `Lobi · ${activePlayers.length} pemain aktif (min. 2) · ${
                      settings.mode === 'cepat' ? 'Skor Cepat' : 'Silinder 1/6'
                    } · ${activeDeck.title}`
                  : `Ronde #${room.roundNumber} · Tangan #${mp?.subRoundNumber ?? 1}${
                      mp?.maxSubRounds ? `/${mp.maxSubRounds}` : ''
                    } · ${activeDeck.title} · Meja ${tableRankLabel}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isHost && room.status !== 'lobby' && (
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  void runAction(() => returnMejaPembohongToLobby({ roomId: room.id }))
                }
                className="min-h-[40px] px-3 rounded-xl bg-ym-bg dark:bg-ym-elevated hover:bg-ym-surface border border-ym-border/50 text-xs font-semibold text-ym-ink inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Lobi</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleLeave()}
              className="min-h-[40px] px-3 rounded-xl bg-ym-bg dark:bg-ym-elevated hover:bg-ym-rose/10 border border-ym-border/50 hover:border-ym-rose/60 text-xs font-semibold text-ym-ink hover:text-ym-rose inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Tab Switcher */}
      <div className="lg:hidden border-b border-ym-border/40 bg-ym-bg px-4 py-2 grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => setMobileTab('play')}
          className={`min-h-[40px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
            mobileTab === 'play'
              ? 'bg-ym-cta text-ym-cta-ink'
              : 'bg-ym-surface text-ym-ink'
          }`}
        >
          <Flame className="w-3.5 h-3.5" />
          <span>Meja</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('players')}
          className={`min-h-[40px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
            mobileTab === 'players'
              ? 'bg-ym-cta text-ym-cta-ink'
              : 'bg-ym-surface text-ym-ink'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Pemain ({players.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('chat')}
          className={`min-h-[40px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
            mobileTab === 'chat'
              ? 'bg-ym-cta text-ym-cta-ink'
              : 'bg-ym-surface text-ym-ink'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>Obrolan</span>
        </button>
      </div>

      {/* Main Content Grid */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left/Center Stage (8 cols) */}
        <section
          className={`lg:col-span-8 space-y-5 ${
            mobileTab !== 'play' ? 'hidden lg:block' : 'block'
          }`}
        >
          {error && (
            <div className="rounded-xl bg-ym-rose/10 border border-ym-rose/45 px-4 py-3 text-xs sm:text-sm text-ym-rose flex items-center gap-2 font-medium">
              <AlertTriangle className="w-4 h-4 shrink-0 text-ym-rose" />
              <span>{error}</span>
            </div>
          )}

          {/* LOBBY PHASE */}
          {room.status === 'lobby' && (
            <div className="space-y-4">
              <MejaPembohongLobbySettings room={room} isHost={isHost} />

              <div className="rounded-2xl bg-ym-surface border border-ym-border/45 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-sm font-bold text-ym-ink">
                    {activePlayers.length >= 2
                      ? 'Meja siap dikocok!'
                      : 'Butuh minimal 2 pemain aktif'}
                  </p>
                  <p className="text-xs text-ym-secondary">
                    Saat ronde dimulai, sistem menetapkan Kartu Wajib dari dek <strong className="text-ym-ink">{activeDeck.title}</strong> dan membagikan 5 kartu rahasia ke tiap pemain. Siapa saja di meja bebas langsung teriak BOHONG kapan saja!
                  </p>
                </div>
                {isHost ? (
                  <button
                    type="button"
                    disabled={busy || activePlayers.length < 2}
                    onClick={() =>
                      void runAction(async () => {
                        setSelectedCardIds([]);
                        await startMejaPembohongRound({ roomId: room.id });
                      })
                    }
                    className="min-h-[48px] px-6 rounded-xl bg-ym-cta hover:bg-ym-cta-hover disabled:opacity-40 text-ym-cta-ink font-black text-sm inline-flex items-center justify-center gap-2 shrink-0 transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Bagikan Kartu</span>
                  </button>
                ) : (
                  <span className="text-xs font-semibold text-ym-accent shrink-0">
                    Menunggu Host memulai...
                  </span>
                )}
              </div>
            </div>
          )}

          {/* PLAYING / CHALLENGE REVEAL / END PHASE */}
          {room.status !== 'lobby' && mp && (
            <div className="space-y-4">
              {/* Round End Summary Card */}
              {room.status === 'round_end' && room.lastRoundResult && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-2xl bg-ym-surface border border-ym-accent/65 p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-ym-accent flex items-center gap-1.5">
                        <Trophy className="w-4 h-4" />
                        Ronde #{room.roundNumber} Selesai
                      </p>
                      <h2 className="text-xl sm:text-2xl font-black text-ym-ink">
                        Pemenang: {mp.winnerNames.join(' & ') || 'Juara Meja'}
                      </h2>
                    </div>
                  </div>
                  <p className="text-sm text-ym-secondary leading-relaxed">
                    {room.lastRoundResult.reason}
                  </p>
                  {isHost && (
                    <div className="flex flex-wrap items-center gap-2.5 pt-1">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void runAction(async () => {
                            setSelectedCardIds([]);
                            await startMejaPembohongRound({ roomId: room.id });
                          })
                        }
                        className="min-h-[44px] px-5 rounded-xl bg-ym-cta hover:bg-ym-cta-hover text-ym-cta-ink font-black text-sm inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
                      >
                        <Play className="w-4 h-4 fill-current" />
                        <span>Ronde Baru</span>
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void runAction(() => returnMejaPembohongToLobby({ roomId: room.id }))
                        }
                        className="min-h-[44px] px-4 rounded-xl bg-ym-bg dark:bg-ym-elevated hover:bg-ym-surface border border-ym-border/50 text-ym-ink font-semibold text-sm inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
                      >
                        <RotateCcw className="w-4 h-4" />
                        <span>Kembali ke Lobi</span>
                      </button>
                    </div>
                  )}
                </motion.div>
              )}

              {/* Warm Forest-Linen Card Table Arena */}
              <div className="rounded-3xl bg-ym-surface border-2 border-ym-emerald/60 p-5 sm:p-6 space-y-5 shadow-lg">
                {/* Top Strip: Table Rank + Pile + Turn Banner */}
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ym-border/40 pb-4">
                  <div className="flex items-center gap-4">
                    <MejaCardGraphic deckId={activeDeckId} rank={mp.tableRank} compact />
                    <div className="space-y-1">
                      <p className="text-[11px] font-bold text-ym-emerald">
                        {activeDeck.title} · Tangan #{mp.subRoundNumber}
                        {mp.maxSubRounds ? `/${mp.maxSubRounds}` : ''}
                      </p>
                      <h2 className="text-xl sm:text-2xl font-black text-ym-ink">
                        Meja {tableRankLabel}
                      </h2>
                      <p className="text-xs text-ym-secondary">
                        Klaim sah: <strong className="text-ym-ink">{tableRankLabel}</strong> atau{' '}
                        <strong className="text-ym-accent">{wildLabel} (Wild)</strong>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/50 px-3.5 py-2 text-right">
                      <p className="text-[10px] text-ym-dim">
                        Tumpukan Meja
                      </p>
                      <p className="font-mono text-lg font-black text-ym-ink tabular-nums">
                        {mp.pileCardCount} kartu
                      </p>
                    </div>
                  </div>
                </div>

                {/* Challenge Reveal Spotlight */}
                {(mp.phase === 'challenge_reveal' || mp.phase === 'reveal') && mp.lastChallenge && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className={`rounded-2xl border p-5 space-y-4 ${
                      mp.lastChallenge.wasLie
                        ? 'bg-ym-rose/12 border-ym-rose'
                        : 'bg-ym-emerald/12 border-ym-emerald'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-1">
                        <p className={`text-xs font-black ${mp.lastChallenge.wasLie ? 'text-ym-rose' : 'text-ym-emerald'}`}>
                          {mp.lastChallenge.wasLie
                            ? 'Terbongkar Bohong!'
                            : 'Terbukti Jujur 100%!'}
                        </p>
                        <p className="text-sm sm:text-base font-bold text-ym-ink">
                          {mp.lastChallenge.summary}
                        </p>
                      </div>

                      {mp.mode === 'silinder' && mp.lastChallenge.chamberStep !== null && (
                        <div className="rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/50 px-3.5 py-2 space-y-1">
                          <p className="text-[10px] text-ym-dim">
                            Silinder {mp.lastChallenge.loserName}
                          </p>
                          <MejaChamberIndicator
                            shotsTaken={mp.lastChallenge.chamberStep}
                            eliminated={Boolean(mp.lastChallenge.eliminatedUid)}
                          />
                        </div>
                      )}
                    </div>

                    <div className="space-y-2">
                      <p className="text-xs text-ym-secondary">
                        Kartu milik <strong className="text-ym-ink">{mp.lastChallenge.accusedName}</strong> yang dibuka:
                      </p>
                      <div className="flex flex-wrap items-center gap-3">
                        {mp.lastChallenge.revealedCards.map((card) => (
                          <MejaCardGraphic
                            key={card.id}
                            deckId={activeDeckId}
                            rank={card.rank}
                            matchedTableRank={mp.lastChallenge?.claimedRank}
                            compact
                          />
                        ))}
                      </div>
                    </div>

                    {mp.phase === 'challenge_reveal' && (
                      <div className="pt-1 flex items-center justify-between gap-3">
                        <span className="text-xs text-ym-secondary">
                          {isHost
                            ? 'Siap membagikan 5 kartu baru untuk tangan berikutnya?'
                            : 'Menunggu Host melanjutkan ke tangan berikutnya...'}
                        </span>
                        {isHost && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={handleNextSubRound}
                            className="min-h-[44px] px-5 rounded-xl bg-ym-cta hover:bg-ym-cta-hover text-ym-cta-ink font-black text-sm inline-flex items-center gap-2 shrink-0 transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
                          >
                            <span>Lanjut Tangan Baru</span>
                            <ArrowRight className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    )}
                  </motion.div>
                )}

                {/* Active Claim On Felt during Playing */}
                {mp.phase === 'playing' && (
                  <div className="rounded-2xl bg-ym-bg/90 dark:bg-ym-elevated/90 border border-ym-border/50 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    {mp.lastClaim ? (
                      <div className="flex items-center gap-3.5">
                        <div className="flex -space-x-6 shrink-0">
                          {Array.from({ length: mp.lastClaim.cardCount }, (_, idx) => (
                            <MejaCardGraphic key={idx} faceDown compact />
                          ))}
                        </div>
                        <div className="space-y-1">
                          <p className="text-xs font-bold text-ym-accent">
                            Taruhan Terakhir di Meja
                          </p>
                          <p className="text-sm sm:text-base font-extrabold text-ym-ink">
                            {mp.lastClaim.byName} menaruh{' '}
                            <span className="text-ym-accent tabular-nums">
                              {mp.lastClaim.cardCount} kartu
                            </span>{' '}
                            &amp; mengklaim{' '}
                            <span className="text-ym-emerald">
                              {mp.lastClaim.cardCount}x{' '}
                              {getMejaRankLabel(activeDeckId, mp.lastClaim.claimedRank)}
                            </span>
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-3 text-ym-secondary">
                        <Layers className="w-5 h-5 text-ym-emerald shrink-0" />
                        <p className="text-sm">
                          Meja masih bersih. <strong className="text-ym-ink">{mp.currentTurnName}</strong> memulai taruhan pertama!
                        </p>
                      </div>
                    )}

                    <div
                      className={`rounded-xl px-4 py-2.5 border text-xs font-bold shrink-0 ${
                        isMyTurn
                          ? 'bg-ym-emerald-solid border-ym-emerald-solid text-ym-on-emerald'
                          : 'bg-ym-surface/60 border-ym-border/50 text-ym-secondary'
                      }`}
                    >
                      {isMyTurn ? 'Giliranmu Sekarang!' : `Giliran: ${mp.currentTurnName}`}
                    </div>
                  </div>
                )}

                {/* FREE-FOR-ALL "TERIAK BOHONG!" BAR (Available to ANY living participant except lastClaim.byUid) */}
                {canChallenge && mp.lastClaim && (
                  <div className="rounded-2xl bg-ym-rose/10 border border-ym-rose/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <p className="text-xs font-black text-ym-rose">
                        Tuduhan Bebas Meja (Semua Pemain Hidup)
                      </p>
                      <p className="text-xs sm:text-sm text-ym-secondary">
                        Curiga <strong className="text-ym-ink">{mp.lastClaim.byName}</strong> menggertak? Siapa pun selain dirinya bisa langsung buka kartunya sekarang!
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleCallLiar}
                      className="min-h-[48px] px-6 rounded-xl bg-ym-rose-solid hover:opacity-90 disabled:opacity-40 text-ym-on-rose font-black text-sm inline-flex items-center justify-center gap-2 shadow-sm shrink-0 transition-opacity whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
                    >
                      <AlertTriangle className="w-4 h-4" />
                      <span>TERIAK &ldquo;BOHONG!&rdquo;</span>
                    </button>
                  </div>
                )}

                {/* Recent Event Log */}
                {mp.eventLog.length > 0 && (
                  <div className="rounded-xl bg-ym-bg/80 dark:bg-ym-elevated/80 border border-ym-border/45 px-4 py-3 space-y-1">
                    {mp.eventLog.slice(0, 3).map((line, idx) => (
                      <p
                        key={idx}
                        className={`text-xs leading-snug ${
                          idx === 0 ? 'text-ym-ink font-semibold' : 'text-ym-dim'
                        }`}
                      >
                        {line}
                      </p>
                    ))}
                  </div>
                )}
              </div>

              {/* Player's Private Hand & Action Bar */}
              {isParticipant && room.status === 'playing' && (
                <div className="rounded-2xl bg-ym-surface/65 border border-ym-border/50 p-5 space-y-4">
                  {isEliminated ? (
                    <div className="flex items-center gap-3 text-ym-rose text-sm font-medium">
                      <Skull className="w-5 h-5 shrink-0" />
                      <span>
                        Kamu tereliminasi oleh peluru silinder! Kamu tetap dapat memantau meja dan obrolan sampai pemenang ditentukan.
                      </span>
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-bold text-ym-ink flex items-center gap-2">
                            <KeyRound className="w-4 h-4 text-ym-accent" />
                            Kartu Rahasiamu ({hand.length})
                          </h3>
                          <p className="text-xs text-ym-dim mt-0.5">
                            {isMyTurn
                              ? hand.length > 0
                                ? `Pilih 1-3 kartu untuk ditaruh (jujur maupun gertak!), atau tekan TERIAK "BOHONG!" jika curiga ke ${mp.lastClaim?.byName ?? 'lawan'}.`
                                : 'Kartumu sudah habis! Tekan TERIAK "BOHONG!" atau bagikan tangan baru.'
                              : mp.lastClaim && mp.lastClaim.byUid !== myUid
                                ? `Giliran ${mp.currentTurnName}, tapi kamu tetap bebas langsung menekan TERIAK "BOHONG!" ke ${mp.lastClaim.byName}!`
                                : `Menunggu ${mp.currentTurnName} mengambil langkah...`}
                          </p>
                        </div>
                        {mp.mode === 'silinder' && (
                          <MejaChamberIndicator
                            shotsTaken={mp.shotsTakenByUid[myUid] ?? 0}
                            eliminated={isEliminated}
                          />
                        )}
                      </div>

                      {hand.length > 0 ? (
                        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 py-2">
                          {hand.map((card) => {
                            const isSelected = validSelectedIds.includes(card.id);
                            return (
                              <MejaCardGraphic
                                key={card.id}
                                deckId={activeDeckId}
                                rank={card.rank}
                                selected={isSelected}
                                disabled={!isMyTurn || busy}
                                matchedTableRank={mp.tableRank}
                                onClick={() => toggleCardSelection(card.id)}
                              />
                            );
                          })}
                        </div>
                      ) : (
                        <div className="rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-emerald/40 p-4 text-xs text-ym-emerald font-semibold flex items-center gap-2">
                          <ShieldCheck className="w-4 h-4 shrink-0" />
                          <span>Tanganmu kosong pada sub-ronde ini!</span>
                        </div>
                      )}

                      {isMyTurn && mp.phase === 'playing' && (
                        <div className="flex flex-wrap items-center gap-3 pt-1">
                          {hand.length > 0 ? (
                            <button
                              type="button"
                              disabled={busy || validSelectedIds.length === 0}
                              onClick={handlePlaySelected}
                              className="min-h-[48px] px-5 rounded-xl bg-ym-emerald-solid hover:opacity-90 disabled:opacity-40 text-ym-on-emerald font-black text-sm inline-flex items-center gap-2 transition-opacity whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
                            >
                              <span>
                                Taruh{' '}
                                {validSelectedIds.length > 0
                                  ? `${validSelectedIds.length} Kartu (${tableRankLabel})`
                                  : 'Kartu (Pilih 1-3)'}
                              </span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={handleNextSubRound}
                              className="min-h-[48px] px-5 rounded-xl bg-ym-cta hover:bg-ym-cta-hover disabled:opacity-40 text-ym-cta-ink font-black text-sm inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
                            >
                              <span>Bagikan Tangan Baru</span>
                              <ArrowRight className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Right Column: Players + Unified Chat */}
        <aside className="lg:col-span-4 space-y-5">
          <div className={mobileTab === 'chat' ? 'hidden lg:block' : mobileTab === 'play' ? 'hidden lg:block' : 'block'}>
            <MejaPembohongPlayersPanel
              room={room}
              players={players}
              presence={presence}
              myUid={myUid}
            />
          </div>

          <div className={mobileTab === 'chat' ? 'block' : 'hidden lg:block'}>
            <RoomChatPanel
              roomId={room.id}
              myUid={myUid}
              myName={myName}
              messages={messages}
              quickPrompts={MEJA_PEMBOHONG_QUICK_PROMPTS_ID}
            />
          </div>
        </aside>
      </main>
    </div>
  );
}
