'use client';

import { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  Hand,
  LogOut,
  MessageSquare,
  PencilLine,
  Play,
  RefreshCw,
  RotateCcw,
  Send,
  SkipForward,
  Star,
  ThumbsUp,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { RoomChatPanel } from '@/components/games/spyfall/RoomChatPanel';
import {
  BERCANDA_PLAY_MODES,
  CUMA_BERCANDA_QUICK_PROMPTS_ID,
  defaultCumaBercandaSettings,
  sanitizeCumaBercandaSettings,
} from '@/lib/games/cuma-bercanda/packs';
import { filterActivePlayers } from '@/lib/games/session/engine';
import type {
  ChatMessage,
  PlayerSecretDoc,
  PresenceEntry,
  RoomDoc,
  RoomPlayerDoc,
} from '@/lib/games/types';
import {
  advanceCumaBercandaToVoting,
  castCumaBercandaUpvoteAction,
  leaveRoom,
  mulliganCumaBercandaHand,
  revealCumaBercandaRound,
  returnCumaBercandaToLobby,
  startCumaBercandaRound,
  submitCumaBercandaCard,
} from '@/lib/platform/room-service';
import {
  BercandaCompletedSentenceCard,
  BercandaHandCard,
  BercandaPromptCardView,
  VoteScoreBadge,
} from './BercandaComicPanel';
import { CumaBercandaLobbySettings } from './CumaBercandaLobbySettings';
import { CumaBercandaPlayersPanel } from './CumaBercandaPlayersPanel';

interface CumaBercandaRoomViewProps {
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

export function CumaBercandaRoomView({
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
}: CumaBercandaRoomViewProps) {
  const [mobileTab, setMobileTab] = useState<'play' | 'players' | 'chat'>('play');
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [diyDraftsByCardId, setDiyDraftsByCardId] = useState<Record<string, string>>({});
  const [mulliganMode, setMulliganMode] = useState(false);
  const [mulliganSwapIds, setMulliganSwapIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isHost = room.hostUid === deviceUid;
  const activePlayers = filterActivePlayers(players);
  const cb = room.cumaBercandaState ?? null;
  const hand = mySecret?.bercandaHand ?? [];
  const selectedCard = hand.find((c) => c.id === selectedCardId) ?? null;

  const lobbySettings = sanitizeCumaBercandaSettings(
    room.cumaBercandaSettings ?? defaultCumaBercandaSettings(),
  );
  const activeModeMeta = BERCANDA_PLAY_MODES[cb?.playMode ?? lobbySettings.playMode];

  const isParticipant = cb?.participantUids.includes(myUid) ?? false;
  const hasSubmitted = cb?.submittedUids.includes(myUid) ?? false;
  const hasUsedMulligan = cb?.mulliganUsedUids.includes(myUid) ?? false;
  const canUseMulligan =
    Boolean(cb) &&
    cb?.phase === 'picking' &&
    cb?.playMode !== 'gila' &&
    isParticipant &&
    !hasSubmitted &&
    !hasUsedMulligan &&
    hand.some((c) => c.kind === 'system');
  const hasVoted = cb?.votedUids.includes(myUid) ?? false;
  const myUsedGolden = cb?.goldenUsedByUid.includes(myUid) ?? false;
  const myOwnedEntryId = mySecret?.bercandaOwnedEntryId ?? null;

  const currentDiyDraft =
    selectedCard && selectedCard.kind === 'diy'
      ? (diyDraftsByCardId[selectedCard.id] ?? '')
      : '';
  const cleanDiyLength = currentDiyDraft.replace(/\s+/g, ' ').trim().length;
  const canSubmitSelected =
    Boolean(selectedCard) &&
    (selectedCard?.kind === 'system' ||
      (cleanDiyLength >= 2 && cleanDiyLength <= 60));

  const livePreviewAnswer =
    !hasSubmitted && selectedCard && !mulliganMode
      ? selectedCard.kind === 'diy'
        ? currentDiyDraft.trim() || null
        : selectedCard.text
      : null;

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

  const handleStartRound = () =>
    runAction(async () => {
      setSelectedCardId(null);
      setDiyDraftsByCardId({});
      setMulliganMode(false);
      setMulliganSwapIds([]);
      await startCumaBercandaRound({ roomId: room.id });
    });

  const handleSubmitCard = () => {
    if (!selectedCard || !canSubmitSelected) return;
    void runAction(async () => {
      await submitCumaBercandaCard({
        roomId: room.id,
        actorUid: myUid,
        cardId: selectedCard.id,
        ...(selectedCard.kind === 'diy'
          ? { customText: currentDiyDraft }
          : {}),
      });
      setSelectedCardId(null);
      setMulliganMode(false);
      setMulliganSwapIds([]);
    });
  };

  const handleConfirmMulligan = () => {
    if (mulliganSwapIds.length === 0) return;
    void runAction(async () => {
      await mulliganCumaBercandaHand({
        roomId: room.id,
        actorUid: myUid,
        cardIds: mulliganSwapIds,
      });
      setMulliganMode(false);
      setMulliganSwapIds([]);
      setSelectedCardId(null);
    });
  };

  const handleCardClick = (cardId: string, kind: 'system' | 'diy') => {
    if (mulliganMode) {
      if (kind !== 'system') return;
      setMulliganSwapIds((prev) =>
        prev.includes(cardId) ? prev.filter((id) => id !== cardId) : [...prev, cardId],
      );
      return;
    }
    setSelectedCardId((prev) => (prev === cardId ? null : cardId));
  };

  const handleUpvote = (kind: 'standard' | 'golden' | 'skip', targetEntryId: string | null) =>
    runAction(async () => {
      await castCumaBercandaUpvoteAction({
        roomId: room.id,
        actorUid: myUid,
        kind,
        targetEntryId,
      });
    });

  return (
    <div className="min-h-screen ym-kawung-bg bg-ym-bg text-ym-ink pb-10 transition-colors duration-200">
      {/* Top Room Header */}
      <header className="border-b border-ym-border/40 bg-ym-surface/85">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-mono-tabular text-sm font-black tracking-wider text-ym-accent">
              {room.code}
            </span>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-extrabold text-ym-ink truncate">
                Cuma Bercanda
              </h1>
              <p className="text-xs text-ym-dim tabular-nums">
                {room.status === 'lobby'
                  ? `Lobi · ${activeModeMeta.label} · ${activePlayers.length} pemain aktif`
                  : `Ronde #${room.roundNumber} · ${activeModeMeta.label} · ${
                      cb?.phase === 'picking'
                        ? 'Isi Kalimat Rumpang'
                        : cb?.phase === 'voting'
                          ? 'Voting Upvote Anonim'
                          : 'Hasil & Poin'
                    }`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLeave}
            disabled={busy}
            className="min-h-[44px] px-3.5 rounded-xl bg-ym-bg dark:bg-ym-elevated hover:bg-ym-rose/10 border border-ym-border/50 hover:border-ym-rose/60 text-xs font-bold text-ym-ink hover:text-ym-rose inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
          >
            <LogOut className="w-4 h-4" />
            Keluar
          </button>
        </div>

        {/* Mobile Tab Switcher */}
        <div className="xl:hidden border-t border-ym-border/35 grid grid-cols-3 bg-ym-bg/70">
          <button
            type="button"
            onClick={() => setMobileTab('play')}
            className={`min-h-[44px] text-xs font-bold inline-flex items-center justify-center gap-1.5 border-b-2 transition-colors cursor-pointer ${
              mobileTab === 'play'
                ? 'border-ym-ink text-ym-ink bg-ym-surface/60'
                : 'border-transparent text-ym-dim'
            }`}
          >
            <Hand className="w-4 h-4" /> Mainkan
          </button>
          <button
            type="button"
            onClick={() => setMobileTab('players')}
            className={`min-h-[44px] text-xs font-bold inline-flex items-center justify-center gap-1.5 border-b-2 transition-colors cursor-pointer ${
              mobileTab === 'players'
                ? 'border-ym-ink text-ym-ink bg-ym-surface/60'
                : 'border-transparent text-ym-dim'
            }`}
          >
            <Users className="w-4 h-4" /> Pemain ({players.length})
          </button>
          <button
            type="button"
            onClick={() => setMobileTab('chat')}
            className={`min-h-[44px] text-xs font-bold inline-flex items-center justify-center gap-1.5 border-b-2 transition-colors cursor-pointer ${
              mobileTab === 'chat'
                ? 'border-ym-ink text-ym-ink bg-ym-surface/60'
                : 'border-transparent text-ym-dim'
            }`}
          >
            <MessageSquare className="w-4 h-4" /> Obrolan ({messages.length})
          </button>
        </div>
      </header>

      {error && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-3">
          <div className="rounded-xl bg-ym-rose/10 border border-ym-rose/40 px-4 py-2.5 text-xs font-semibold text-ym-rose">
            {error}
          </div>
        </div>
      )}

      {/* Main Layout */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Primary Stage */}
        <section
          className={`xl:col-span-8 space-y-5 ${
            mobileTab === 'play' ? 'block' : 'hidden xl:block'
          }`}
        >
          {/* LOBBY */}
          {room.status === 'lobby' && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-ym-surface border border-ym-border/45 p-5 space-y-4">
                <div className="space-y-1.5">
                  <h2 className="text-lg font-extrabold text-ym-ink">
                    Kartu Kalimat Rumpang + Kartu DIY + Upvote Anonim
                  </h2>
                  <p className="text-sm text-ym-secondary leading-relaxed">
                    Semua layar langsung melihat 1 <strong className="text-ym-ink">Kartu Soal berlubang (_____)</strong>.
                    Pilih kartu kata sistem dari dek atau tulis bebas di <strong className="text-ym-emerald">Kartu DIY</strong>, lalu semua kalimat diacak dan tampil <strong className="text-ym-cyan">seragam tanpa nama</strong> untuk di-upvote!
                  </p>
                </div>

                {isHost ? (
                  <button
                    type="button"
                    disabled={busy || activePlayers.length < 2}
                    onClick={handleStartRound}
                    className="w-full min-h-[48px] rounded-xl bg-ym-cta hover:bg-ym-cta-hover disabled:opacity-50 text-ym-cta-ink font-extrabold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    {activePlayers.length < 2
                      ? 'Butuh Minimal 2 Pemain Aktif'
                      : `Mulai Ronde (${activeModeMeta.label})`}
                  </button>
                ) : (
                  <div className="rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/40 px-4 py-3 text-xs font-semibold text-ym-dim">
                    Menunggu Host ({players.find((p) => p.uid === room.hostUid)?.displayName ?? 'Host'}) memulai ronde...
                  </div>
                )}
              </div>

              <CumaBercandaLobbySettings room={room} isHost={isHost} />
            </div>
          )}

          {/* PHASE 1: PICKING WORD CARD / DIY ANSWER */}
          {room.status === 'playing' && cb && cb.phase === 'picking' && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-5"
            >
              {/* Public Sentence Prompt Card (visible on ALL screens) */}
              <div className="rounded-2xl bg-ym-surface border border-ym-border/45 p-4 sm:p-5 space-y-4">
                <BercandaPromptCardView
                  promptCard={cb.promptCard}
                  roundNumber={room.roundNumber}
                  previewAnswer={livePreviewAnswer}
                  isPreviewActive={Boolean(livePreviewAnswer)}
                  subtitle={`${cb.submittedUids.length} / ${cb.participantUids.length} kirim`}
                />

                {hasSubmitted && (
                  <div className="rounded-xl bg-ym-emerald/10 border border-ym-emerald/40 px-4 py-3 flex items-center gap-3">
                    <CheckCircle2 className="w-5 h-5 text-ym-emerald shrink-0" />
                    <div>
                      <p className="text-sm font-bold text-ym-emerald">
                        Jawaban kamu sudah terkirim!
                      </p>
                      <p className="text-xs text-ym-secondary">
                        Menunggu pemain lain selesai memilih kata atau menulis Kartu DIY...
                      </p>
                    </div>
                  </div>
                )}

                {!isParticipant && (
                  <div className="rounded-xl bg-ym-accent/12 border border-ym-accent/40 px-4 py-3 text-xs font-semibold text-ym-accent">
                    Kamu sedang mode BRB untuk ronde ini dan hanya menyaksikan jalannya permainan.
                  </div>
                )}

                {/* DIY Inline Composer when a DIY Blank Card is selected */}
                {isParticipant && !hasSubmitted && !mulliganMode && selectedCard?.kind === 'diy' && (
                  <div className="rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-accent p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs font-bold">
                      <span className="text-ym-accent inline-flex items-center gap-1.5">
                        <PencilLine className="w-4 h-4" /> Isi Kartu Kosong (DIY)
                      </span>
                      <span className="font-mono text-ym-dim tabular-nums">
                        {cleanDiyLength}/60
                      </span>
                    </div>
                    <input
                      type="text"
                      value={currentDiyDraft}
                      onChange={(e) =>
                        setDiyDraftsByCardId((prev) => ({
                          ...prev,
                          [selectedCard.id]: e.target.value,
                        }))
                      }
                      maxLength={60}
                      autoFocus
                      placeholder="Tulis kata atau frasa terlucumu (2-60 karakter)..."
                      className="w-full min-h-[46px] rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/60 px-3.5 text-sm text-ym-ink placeholder:text-ym-dim focus:outline-none focus:border-ym-ink"
                    />
                    <p className="text-[11px] text-ym-dim">
                      Saat voting nanti, tampilan tulisan DIY kamu akan dibuat persis sama dengan Kartu Sistem agar tidak ketahuan!
                    </p>
                  </div>
                )}

                {/* Action Row */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  {isParticipant && !hasSubmitted && !mulliganMode && (
                    <button
                      type="button"
                      disabled={busy || !canSubmitSelected}
                      onClick={handleSubmitCard}
                      className="min-h-[44px] px-5 rounded-xl bg-ym-emerald-solid hover:opacity-90 disabled:opacity-45 text-ym-on-emerald font-extrabold text-xs sm:text-sm inline-flex items-center gap-2 transition-opacity whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
                    >
                      <Send className="w-4 h-4" />
                      {selectedCard?.kind === 'diy'
                        ? cleanDiyLength >= 2
                          ? 'Kirim Jawaban DIY Ini'
                          : 'Tulis Minimal 2 Karakter DIY'
                        : selectedCard
                          ? 'Kirim Kartu Kata Ini'
                          : 'Pilih 1 Kartu Di Bawah'}
                    </button>
                  )}

                  {isHost && cb.submittedUids.length >= 1 && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        runAction(() => advanceCumaBercandaToVoting({ roomId: room.id }))
                      }
                      className="ml-auto min-h-[44px] px-4 rounded-xl bg-ym-bg dark:bg-ym-elevated hover:bg-ym-surface border border-ym-border/50 text-xs font-bold text-ym-ink inline-flex items-center gap-2 whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
                    >
                      <Eye className="w-4 h-4 text-ym-cyan" />
                      Buka Voting Sekarang ({cb.submittedUids.length})
                    </button>
                  )}
                </div>
              </div>

              {/* Player's Private Deck Hand */}
              {isParticipant && !hasSubmitted && (
                <div className="rounded-2xl bg-ym-surface border border-ym-border/45 p-4 sm:p-5 space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-ym-ink">
                        Dek Tanganmu ({hand.length} Kartu)
                      </h3>
                      <p className="text-xs text-ym-secondary">
                        {cb.playMode === 'gila'
                          ? 'Mode Gila: Semua kartu kosong DIY tulis bebas tiap ronde.'
                          : cb.playMode === 'cepat'
                            ? 'Mode Cepat: Kartu sistem tersisa otomatis dibawa ke ronde berikutnya.'
                            : 'Mode Standar: Sisa kartu sistem dibawa ke ronde berikutnya + 3 slot DIY baru.'}
                      </p>
                    </div>

                    {/* 1x Mulligan Bar for 'standar' & 'cepat' */}
                    {canUseMulligan && !mulliganMode && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          setSelectedCardId(null);
                          setMulliganSwapIds([]);
                          setMulliganMode(true);
                        }}
                        className="min-h-[40px] px-3.5 rounded-xl bg-ym-accent/12 hover:bg-ym-accent/20 border border-ym-accent/50 text-xs font-bold text-ym-accent inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Tukar Kartu Sistem (1x)
                      </button>
                    )}

                    {hasUsedMulligan && cb.playMode !== 'gila' && (
                      <span className="text-[11px] font-semibold text-ym-dim">
                        Jatah Tukar 1x Terpakai
                      </span>
                    )}
                  </div>

                  {mulliganMode && (
                    <div className="rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-accent/50 p-3 flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-ym-ink">
                        Klik 1 atau lebih Kartu Sistem di bawah yang ingin diganti baru ({mulliganSwapIds.length} terpilih).
                      </p>
                      <div className="flex items-center gap-2 ml-auto">
                        <button
                          type="button"
                          onClick={() => {
                            setMulliganMode(false);
                            setMulliganSwapIds([]);
                          }}
                          className="min-h-[38px] px-3 rounded-lg bg-ym-surface border border-ym-border/50 text-xs font-bold text-ym-ink inline-flex items-center gap-1 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" /> Batal
                        </button>
                        <button
                          type="button"
                          disabled={busy || mulliganSwapIds.length === 0}
                          onClick={handleConfirmMulligan}
                          className="min-h-[38px] px-3.5 rounded-lg bg-ym-cta hover:bg-ym-cta-hover disabled:opacity-50 text-ym-cta-ink font-extrabold text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          Tukar {mulliganSwapIds.length} Kartu
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {hand.map((card) => {
                      const isPicked = selectedCardId === card.id;
                      const isMarkedSwap = mulliganSwapIds.includes(card.id);
                      const disabledInMulligan = mulliganMode && card.kind !== 'system';

                      return (
                        <button
                          key={card.id}
                          type="button"
                          disabled={disabledInMulligan}
                          onClick={() => handleCardClick(card.id, card.kind)}
                          className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ym-ink rounded-2xl transition-transform active:scale-[0.99] h-full cursor-pointer disabled:cursor-not-allowed"
                        >
                          <BercandaHandCard
                            card={card}
                            selected={isPicked}
                            mulliganMode={mulliganMode}
                            markedForSwap={isMarkedSwap}
                            draftText={diyDraftsByCardId[card.id] ?? ''}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {/* PHASE 2: ANONYMOUS UPVOTE VOTING */}
          {room.status === 'playing' && cb && cb.phase === 'voting' && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-5"
            >
              {/* Prompt Card Always Visible */}
              <BercandaPromptCardView
                promptCard={cb.promptCard}
                roundNumber={room.roundNumber}
                subtitle={`${cb.votedUids.length} / ${cb.participantUids.length} sudah vote`}
              />

              {/* Anonymous Completed Sentence Candidates (100% uniform styling!) */}
              <div className="rounded-2xl bg-ym-surface border border-ym-border/45 p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-extrabold text-ym-ink">
                      Pilih Kalimat Terlucu (Anonim!)
                    </h3>
                    <p className="text-xs text-ym-dim">
                      Kartu Sistem, DIY, dan Sistem Acak tampil seragam · Dilarang upvote karya sendiri · Golden (+3) 1x per sesi.
                    </p>
                  </div>
                  {isHost && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        runAction(() => revealCumaBercandaRound({ roomId: room.id }))
                      }
                      className="min-h-[44px] px-4 rounded-xl bg-ym-cta hover:bg-ym-cta-hover text-ym-cta-ink font-extrabold text-xs inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Eye className="w-4 h-4" /> Tutup Voting &amp; Buka Hasil
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {cb.entries.map((entry, idx) => {
                    const isMine = myOwnedEntryId === entry.entryId;
                    const myVote = cb.votesByUid?.[myUid];
                    const votedThis = myVote?.targetEntryId === entry.entryId;

                    return (
                      <div key={entry.entryId} className="space-y-2.5 flex flex-col">
                        <BercandaCompletedSentenceCard
                          completedParts={entry.completedParts}
                          entryNumber={idx + 1}
                          owned={isMine}
                          selected={votedThis}
                          revealed={false}
                        />

                        {isParticipant && !hasVoted && !isMine && (
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleUpvote('standard', entry.entryId)}
                              className="flex-1 min-h-[44px] px-3 rounded-xl bg-ym-emerald-solid hover:opacity-90 disabled:opacity-50 text-ym-on-emerald font-extrabold text-xs inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
                            >
                              <ThumbsUp className="w-4 h-4" /> Upvote (+1)
                            </button>
                            {cb.allowGoldenUpvote && !myUsedGolden && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleUpvote('golden', entry.entryId)}
                                className="flex-1 min-h-[44px] px-3 rounded-xl bg-ym-accent-solid hover:opacity-90 disabled:opacity-50 text-ym-on-accent font-extrabold text-xs inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
                              >
                                <Star className="w-4 h-4" /> Golden (+3 · 1x)
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {isParticipant && !hasVoted && (
                  <div className="pt-1 flex justify-end">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleUpvote('skip', null)}
                      className="min-h-[44px] px-4 rounded-xl bg-ym-bg dark:bg-ym-elevated hover:bg-ym-surface border border-ym-border/50 text-xs font-bold text-ym-ink inline-flex items-center gap-2 whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
                    >
                      <SkipForward className="w-4 h-4" /> Lewati Voting Ronde Ini (+0)
                    </button>
                  </div>
                )}

                {hasVoted && (
                  <p className="text-xs font-semibold text-ym-emerald">
                    Vote kamu sudah dikunci! Menunggu pemain lain selesai menilai...
                  </p>
                )}
              </div>
            </motion.div>
          )}

          {/* PHASE 3: ROUND REVEAL */}
          {room.status === 'round_end' && cb && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-5"
            >
              {/* Winner Banner + Prompt Card */}
              <div className="rounded-2xl bg-ym-surface border border-ym-accent/65 p-5 space-y-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-ym-accent text-xs font-extrabold">
                    <Trophy className="w-4 h-4" /> Hasil Voting Ronde #{room.roundNumber}
                  </div>
                  <h2 className="text-lg sm:text-xl font-black text-ym-ink">
                    {room.lastRoundResult?.reason ?? 'Ronde Selesai!'}
                  </h2>
                </div>

                <BercandaPromptCardView promptCard={cb.promptCard} />
              </div>

              {/* Ranked Submissions with Revealed Authors & Card Types */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {cb.entries.map((entry, idx) => {
                  const isWin = cb.winnerEntryIds.includes(entry.entryId);
                  const stdNames = entry.standardVoterUids
                    .map((u) => cb.participantNamesByUid[u] ?? 'Pemain')
                    .join(', ');
                  const goldNames = entry.goldenVoterUids
                    .map((u) => cb.participantNamesByUid[u] ?? 'Pemain')
                    .join(', ');

                  return (
                    <div
                      key={entry.entryId}
                      className={`rounded-2xl border p-3.5 space-y-3 ${
                        isWin
                          ? 'bg-ym-accent/12 border-ym-accent'
                          : 'bg-ym-surface border-ym-border/45'
                      }`}
                    >
                      <BercandaCompletedSentenceCard
                        completedParts={entry.completedParts}
                        entryNumber={idx + 1}
                        isWinner={isWin}
                        revealed
                        authorLabel={entry.authorName}
                        answerKind={entry.answerKind}
                        isSystemGhost={entry.isSystemGhost}
                      />

                      <VoteScoreBadge
                        standardCount={entry.standardVoterUids.length}
                        goldenCount={entry.goldenVoterUids.length}
                        totalPoints={entry.totalPoints}
                      />

                      {(stdNames || goldNames) && (
                        <div className="text-[11px] text-ym-secondary space-y-0.5 border-t border-ym-border/35 pt-2">
                          {goldNames && (
                            <p className="text-ym-accent font-semibold">
                              Golden (+3): {goldNames}
                            </p>
                          )}
                          {stdNames && <p>Upvote (+1): {stdNames}</p>}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {isHost ? (
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    disabled={busy || activePlayers.length < 2}
                    onClick={handleStartRound}
                    className="flex-1 min-h-[48px] px-5 rounded-xl bg-ym-cta hover:bg-ym-cta-hover disabled:opacity-50 text-ym-cta-ink font-extrabold text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <RotateCcw className="w-4 h-4" /> Ronde Berikutnya ({activeModeMeta.label})
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      runAction(() => returnCumaBercandaToLobby({ roomId: room.id }))
                    }
                    className="min-h-[48px] px-4 rounded-xl bg-ym-bg dark:bg-ym-elevated hover:bg-ym-surface border border-ym-border/50 text-ym-ink font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ArrowLeft className="w-4 h-4" /> Kembali ke Lobi
                  </button>
                </div>
              ) : (
                <p className="text-xs font-semibold text-ym-dim text-center">
                  Menunggu Host memulai ronde berikutnya atau kembali ke lobi...
                </p>
              )}
            </motion.div>
          )}
        </section>

        {/* Right: Players + Chat */}
        <aside className="xl:col-span-4 space-y-5">
          <div className={mobileTab === 'players' ? 'block' : 'hidden xl:block'}>
            <CumaBercandaPlayersPanel
              room={room}
              players={players}
              presence={presence}
              myUid={myUid}
            />
          </div>
          <div className={mobileTab === 'chat' ? 'block' : 'hidden xl:block'}>
            <RoomChatPanel
              roomId={room.id}
              messages={messages}
              myUid={myUid}
              myName={myName}
              quickPrompts={CUMA_BERCANDA_QUICK_PROMPTS_ID}
            />
          </div>
        </aside>
      </main>
    </div>
  );
}
