'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownCircle,
  ArrowLeftRight,
  ArrowUpCircle,
  Check,
  Coins,
  Dices,
  Eye,
  Gavel,
  Landmark,
  Lock,
  Maximize2,
  RotateCcw,
  ShieldCheck,
  Trophy,
  X,
} from 'lucide-react';
import {
  BOS_BOARD_TILES,
  BOS_DISTRICT_META,
  BOS_DISTRICT_TILE_INDICES,
  BOS_LAPAS_BAIL,
  BOS_SATPOL_FINE,
  BOS_UPGRADE_LABELS,
  formatRupiahFull,
  formatRupiahShort,
} from '@/lib/games/bos-kaki-lima/board';
import { computeTileRent, ownsFullDistrict } from '@/lib/games/bos-kaki-lima/engine';
import type { BosKakiLimaState } from '@/lib/games/types';
import {
  chooseBosKakiLimaSakti,
  decideBosKakiLimaTile,
  manageBosKakiLimaProperty,
  resolveBosKakiLimaDetention,
  respondBosTrade,
  returnBosKakiLimaToLobby,
  submitBosKakiLimaAuctionBid,
  submitBosKakiLimaSaktiBid,
} from '@/lib/platform/room-service';

interface BosUnifiedBoardHudProps {
  roomId?: string;
  state: BosKakiLimaState;
  myUid?: string;
  isHost?: boolean;
  isMyTurn?: boolean;
  busy?: boolean;
  stageMode?: boolean;
  selectedTileIndex: number | null;
  isAnimating?: boolean;
  onCloseTileInspector?: () => void;
  onRollDice?: () => void;
  onRunAction?: (fn: () => Promise<void>) => Promise<void>;
}

export function BosUnifiedBoardHud({
  roomId = '',
  state,
  myUid = '',
  isHost = false,
  isMyTurn = false,
  busy = false,
  stageMode = false,
  selectedTileIndex,
  isAnimating = false,
  onCloseTileInspector,
  onRollDice,
  onRunAction,
}: BosUnifiedBoardHudProps) {
  const [customBidInput, setCustomBidInput] = useState('');
  const [minimizedKey, setMinimizedKey] = useState<string | null>(null);
  const [dismissedCardKey, setDismissedCardKey] = useState<string | null>(null);
  const [minimizedTradeId, setMinimizedTradeId] = useState<string | null>(null);

  const run = (fn: () => Promise<void>) => {
    if (onRunAction) {
      void onRunAction(fn);
    }
  };

  useEffect(() => {
    if (selectedTileIndex === null || !onCloseTileInspector) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCloseTileInspector();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedTileIndex, onCloseTileInspector]);

  const myPlayer = myUid ? (state.playersByUid[myUid] ?? null) : null;

  // Drawn card toast key (auto-resets whenever a new card is drawn without useEffect)
  const cardKey = state.lastDrawnCard
    ? `${state.lastRoll?.rollId ?? 'init'}-${state.lastDrawnCard.id}`
    : null;
  const showDrawnCard = Boolean(
    !stageMode &&
      state.lastDrawnCard &&
      cardKey &&
      dismissedCardKey !== cardKey &&
      state.phase !== 'GAME_OVER' &&
      selectedTileIndex === null,
  );

  const pendingTrade = !stageMode && state.phase !== 'GAME_OVER' ? state.pendingTrade ?? null : null;
  const isTradeMinimized = Boolean(pendingTrade && minimizedTradeId === pendingTrade.tradeId);

  // Phase overlay key for Intip Papan minimize toggle
  const currentPhaseKey = `${state.phase}:${state.currentTurnUid}:${state.currentYear}:${
    state.pendingTilePrompt?.tileIndex ?? ''
  }:${state.activeAuction?.tileIndex ?? ''}:${state.activeSaktiAuction?.card.id ?? ''}`;
  const isPhaseModal = !stageMode && state.phase !== 'ROLL' && !isAnimating;
  const isMinimized = isPhaseModal && minimizedKey === currentPhaseKey;

  // Tile Inspector data
  const inspectedTile =
    selectedTileIndex !== null ? (BOS_BOARD_TILES[selectedTileIndex] ?? null) : null;
  const inspectedOwnership =
    inspectedTile ? (state.ownersByTile[String(inspectedTile.index)] ?? null) : null;
  const inspectedOwner =
    inspectedOwnership ? (state.playersByUid[inspectedOwnership.ownerUid] ?? null) : null;

  const getMinimizedPhaseLabel = () => {
    switch (state.phase) {
      case 'LANDED_DECISION':
        return `Tawaran Lapak: ${state.pendingTilePrompt ? BOS_BOARD_TILES[state.pendingTilePrompt.tileIndex]?.name : ''}`;
      case 'PROPERTY_AUCTION':
        return `Lelang: ${state.activeAuction?.tileName ?? 'Lapak'}`;
      case 'DETENTION_CHOICE':
        return `Pilihan Tahanan: ${state.currentTurnName}`;
      case 'SAKTI_CHOICE':
        return `Pilih Kartu Sakti: ${state.currentTurnName}`;
      case 'SAKTI_AUCTION':
        return `Bid War: ${state.activeSaktiAuction?.card.title ?? 'Kartu Sakti'}`;
      case 'BANKRUPTCY_RECOVERY':
        return 'Pemulihan Hutang Aktif';
      case 'GAME_OVER':
        return `Juara: ${state.winnerNames.join(' & ')}`;
      default:
        return 'Panel Aksi';
    }
  };

  const formatTradeTiles = (indices: number[]) =>
    indices
      .map((idx) => BOS_BOARD_TILES[idx]?.name)
      .filter(Boolean)
      .join(', ');

  return (
    <div className="absolute inset-0 z-30 pointer-events-none">
      {/* Pending Two-Party Trade Offer: Minimized Bar */}
      {pendingTrade && isTradeMinimized && selectedTileIndex === null && !isAnimating && (
        <div
          data-no-pan="true"
          className="pointer-events-auto absolute top-2 sm:top-4 right-2 sm:right-4 z-40 rounded-xl bg-ym-bg border border-ym-accent px-3 py-1.5 shadow-xl flex items-center gap-2 max-w-[90%]"
        >
          <ArrowLeftRight className="w-3.5 h-3.5 text-ym-accent shrink-0" />
          <span className="text-[11px] font-bold text-ym-ink truncate">
            Dagang: {pendingTrade.proposerName} ke {pendingTrade.targetName}
          </span>
          <button
            type="button"
            onClick={() => setMinimizedTradeId(null)}
            className="min-h-[28px] px-2.5 rounded-lg bg-ym-cta hover:bg-ym-cta-hover text-ym-cta-ink font-black text-[11px] cursor-pointer transition-colors shrink-0"
          >
            Buka
          </button>
        </div>
      )}

      {/* Pending Two-Party Trade Offer Panel */}
      {pendingTrade && !isTradeMinimized && selectedTileIndex === null && !isAnimating && (() => {
        const isTarget = pendingTrade.targetUid === myUid;
        const isProposer = pendingTrade.proposerUid === myUid;
        const offeredNames = formatTradeTiles(pendingTrade.offeredTileIndices);
        const requestedNames = formatTradeTiles(pendingTrade.requestedTileIndices);
        const blockedByPhase =
          state.phase === 'BANKRUPTCY_RECOVERY' ||
          state.phase === 'PROPERTY_AUCTION' ||
          state.phase === 'SAKTI_AUCTION';
        const hasEnoughCash = Boolean(
          myPlayer && !myPlayer.isBankrupt && myPlayer.cash >= pendingTrade.requestedCash,
        );
        const canAccept = isTarget && !blockedByPhase && hasEnoughCash;

        return (
          <div
            data-no-pan="true"
            className="pointer-events-auto absolute top-2 sm:top-4 inset-x-2.5 sm:inset-x-10 z-40 rounded-xl bg-ym-bg border border-ym-accent px-3 py-2.5 sm:px-4 sm:py-3 shadow-2xl space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <ArrowLeftRight className="w-4 h-4 text-ym-accent shrink-0" />
                <p className="text-xs font-bold text-ym-ink truncate">
                  Tawaran Dagang: {pendingTrade.proposerName} ke {pendingTrade.targetName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMinimizedTradeId(pendingTrade.tradeId)}
                aria-label="Tutup sementara kartu dagang"
                className="min-h-[28px] px-2 rounded-lg bg-ym-surface hover:bg-ym-border/30 text-[10px] sm:text-[11px] font-semibold text-ym-ink inline-flex items-center gap-1 cursor-pointer transition-colors shrink-0"
              >
                <Eye className="w-3 h-3" />
                <span>Tutup</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
              <div className="rounded-lg bg-ym-surface/65 border border-ym-border/45 px-2.5 py-1.5">
                <span className="text-ym-accent font-bold block">
                  {pendingTrade.proposerName} Menawarkan:
                </span>
                <span className="text-ym-ink">
                  {pendingTrade.offeredCash > 0 ? formatRupiahShort(pendingTrade.offeredCash) : ''}
                  {pendingTrade.offeredCash > 0 && offeredNames ? ' + ' : ''}
                  {offeredNames || (pendingTrade.offeredCash > 0 ? '' : 'Tidak ada')}
                </span>
              </div>
              <div className="rounded-lg bg-ym-surface/65 border border-ym-border/45 px-2.5 py-1.5">
                <span className="text-ym-cyan font-bold block">
                  Meminta dari {pendingTrade.targetName}:
                </span>
                <span className="text-ym-ink">
                  {pendingTrade.requestedCash > 0 ? formatRupiahShort(pendingTrade.requestedCash) : ''}
                  {pendingTrade.requestedCash > 0 && requestedNames ? ' + ' : ''}
                  {requestedNames || (pendingTrade.requestedCash > 0 ? '' : 'Tidak ada')}
                </span>
              </div>
            </div>

            {isTarget ? (
              <div className="space-y-1.5">
                {!canAccept && (
                  <p className="text-[11px] text-ym-rose font-medium">
                    {blockedByPhase
                      ? 'Selesaikan fase lelang atau pemulihan hutang terlebih dahulu.'
                      : !hasEnoughCash
                        ? `Kas kamu tidak mencukupi permintaan (${formatRupiahShort(pendingTrade.requestedCash)}).`
                        : 'Kamu belum dapat menyetujui tawaran ini.'}
                  </p>
                )}
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      run(() =>
                        respondBosTrade({
                          roomId,
                          actorUid: myUid,
                          decision: 'reject',
                        }),
                      )
                    }
                    className="min-h-[34px] px-3 rounded-lg bg-ym-surface hover:bg-ym-border/30 disabled:opacity-45 text-ym-ink font-semibold text-xs cursor-pointer disabled:cursor-not-allowed transition-colors"
                  >
                    Tolak
                  </button>
                  <button
                    type="button"
                    disabled={busy || !canAccept}
                    onClick={() =>
                      run(() =>
                        respondBosTrade({
                          roomId,
                          actorUid: myUid,
                          decision: 'accept',
                        }),
                      )
                    }
                    className="min-h-[34px] px-3.5 rounded-lg bg-ym-emerald-solid hover:opacity-90 disabled:opacity-45 text-ym-on-emerald font-black text-xs inline-flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed transition-all"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Setujui Tukar</span>
                  </button>
                </div>
              </div>
            ) : isProposer ? (
              <div className="flex items-center justify-between gap-2 text-[11px] text-ym-secondary">
                <span>Menunggu {pendingTrade.targetName} menyetujui tawaran...</span>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    run(() =>
                      respondBosTrade({
                        roomId,
                        actorUid: myUid,
                        decision: 'cancel',
                      }),
                    )
                  }
                  className="min-h-[32px] px-3 rounded-lg bg-ym-rose-solid hover:opacity-90 disabled:opacity-45 text-ym-on-rose font-semibold text-xs cursor-pointer disabled:cursor-not-allowed transition-all shrink-0"
                >
                  Batalkan
                </button>
              </div>
            ) : (
              <p className="text-[11px] text-ym-dim">
                Menunggu keputusan {pendingTrade.targetName}...
              </p>
            )}
          </div>
        );
      })()}

      {/* 1. Dismissible Kartu Nasib / Kartu Rejeki Card inside top of board */}
      {showDrawnCard && (!pendingTrade || isTradeMinimized) && state.lastDrawnCard && cardKey && (
        <div className="pointer-events-auto absolute top-2 sm:top-4 inset-x-2.5 sm:inset-x-10 rounded-xl bg-ym-bg border border-ym-violet px-3 py-2.5 sm:px-4 sm:py-3 shadow-2xl">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 space-y-0.5">
              <p className="text-[10px] sm:text-xs font-bold text-ym-violet">
                {state.lastDrawnCard.deck === 'nasib' ? 'Kartu Nasib' : 'Kartu Rejeki'}
              </p>
              <p className="text-xs sm:text-sm font-black text-ym-ink leading-snug">
                {state.lastDrawnCard.title}
              </p>
              <p className="text-[11px] sm:text-xs text-ym-secondary leading-relaxed">
                {state.lastDrawnCard.description}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDismissedCardKey(cardKey)}
              aria-label="Tutup kartu"
              className="p-1.5 rounded-lg text-ym-dim hover:text-ym-ink hover:bg-ym-surface cursor-pointer transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* 2. Single Interactive Lempar Dadu Button (Flat Layer-2 over Monas Courtyard Slot) */}
      {!stageMode &&
        state.phase === 'ROLL' &&
        isMyTurn &&
        !isAnimating &&
        onRollDice &&
        selectedTileIndex === null && (
          <div
            data-no-pan="true"
            className="pointer-events-auto absolute left-1/2 top-[57.5%] sm:top-[57%] -translate-x-1/2 -translate-y-1/2 w-[56%] max-w-[260px] flex flex-col items-center gap-1"
          >
            <button
              type="button"
              disabled={busy}
              onClick={onRollDice}
              className="w-full min-h-[34px] sm:min-h-[40px] px-3 rounded-lg bg-ym-cta hover:bg-ym-cta-hover active:scale-[0.98] disabled:opacity-45 text-ym-cta-ink font-black text-[10.5px] sm:text-xs inline-flex items-center justify-center gap-1.5 shadow-[0_6px_16px_rgba(61,44,46,0.3)] dark:shadow-[0_6px_16px_rgba(0,0,0,0.45)] cursor-pointer disabled:cursor-not-allowed transition-all"
            >
              <Dices className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span className="truncate">
                {state.pendingRethrow ? 'Lempar Ulang!' : 'Lempar Dadu'}
              </span>
            </button>
          </div>
        )}

      {/* 3. Minimized Phase Bar (when user clicked Intip Papan) */}
      {isPhaseModal && isMinimized && selectedTileIndex === null && (
        <div
          data-no-pan="true"
          className="pointer-events-auto absolute bottom-2.5 sm:bottom-4 left-1/2 -translate-x-1/2 w-[90%] max-w-[380px] rounded-xl bg-ym-bg border border-ym-accent px-3 py-2 shadow-2xl flex items-center justify-between gap-2"
        >
          <span className="text-[11px] sm:text-xs font-bold text-ym-ink truncate">
            {getMinimizedPhaseLabel()}
          </span>
          <button
            type="button"
            onClick={() => setMinimizedKey(null)}
            className="min-h-[32px] px-2.5 rounded-lg bg-ym-cta hover:bg-ym-cta-hover text-ym-cta-ink font-black text-[11px] inline-flex items-center gap-1 shrink-0 transition-colors cursor-pointer"
          >
            <Maximize2 className="w-3 h-3" />
            <span>Buka Aksi</span>
          </button>
        </div>
      )}

      {/* 4. Expanded Active Phase Card inside Board Viewport */}
      {isPhaseModal && !isMinimized && selectedTileIndex === null && (
        <div
          data-no-pan="true"
          className="pointer-events-auto absolute inset-x-2.5 sm:inset-x-10 top-1/2 -translate-y-1/2 max-h-[84%] overflow-y-auto rounded-2xl bg-ym-bg border border-ym-border/70 p-3 sm:p-4 shadow-2xl space-y-3"
        >
          {/* Header with Intip Papan toggle */}
          <div className="flex items-center justify-between gap-2 border-b border-ym-border/40 pb-2">
            <div className="flex items-center gap-1.5 min-w-0">
              {state.phase === 'GAME_OVER' ? (
                <Trophy className="w-4 h-4 text-ym-accent shrink-0" />
              ) : state.phase === 'PROPERTY_AUCTION' || state.phase === 'SAKTI_AUCTION' ? (
                <Gavel className="w-4 h-4 text-ym-accent shrink-0" />
              ) : state.phase === 'DETENTION_CHOICE' ? (
                <Lock className="w-4 h-4 text-ym-rose shrink-0" />
              ) : state.phase === 'BANKRUPTCY_RECOVERY' ? (
                <AlertTriangle className="w-4 h-4 text-ym-rose shrink-0" />
              ) : state.phase === 'SAKTI_CHOICE' ? (
                <ShieldCheck className="w-4 h-4 text-ym-cyan shrink-0" />
              ) : (
                <Landmark className="w-4 h-4 text-ym-emerald shrink-0" />
              )}
              <span className="text-[11px] sm:text-xs font-bold text-ym-ink truncate">
                {getMinimizedPhaseLabel()}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setMinimizedKey(currentPhaseKey)}
              className="min-h-[28px] px-2 rounded-lg bg-ym-surface hover:bg-ym-border/30 text-[10px] sm:text-[11px] font-semibold text-ym-ink inline-flex items-center gap-1 shrink-0 transition-colors cursor-pointer"
            >
              <Eye className="w-3 h-3" />
              <span>Intip Papan</span>
            </button>
          </div>

          {/* PHASE: LANDED_DECISION */}
          {state.phase === 'LANDED_DECISION' && state.pendingTilePrompt && (() => {
            const prompt = state.pendingTilePrompt;
            const tile = BOS_BOARD_TILES[prompt.tileIndex];
            const canAfford = Boolean(myPlayer && myPlayer.cash >= prompt.price);
            return (
              <div className="space-y-2.5">
                <div>
                  <p className="text-xs sm:text-sm font-bold text-ym-emerald">
                    #{tile.number} {tile.name}
                  </p>
                  <p className="text-[11px] sm:text-xs text-ym-secondary mt-0.5">
                    Harga:{' '}
                    <strong className="text-ym-ink font-mono-tabular">
                      {formatRupiahFull(prompt.price)}
                    </strong>{' '}
                    · Dasar sewa {formatRupiahShort(tile.baseRent ?? 0)}
                  </p>
                </div>
                {isMyTurn ? (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={busy || !canAfford}
                      onClick={() =>
                        run(() =>
                          decideBosKakiLimaTile({
                            roomId,
                            actorUid: myUid,
                            decision: 'buy',
                          }),
                        )
                      }
                      className="flex-1 min-h-[40px] px-3 rounded-xl bg-ym-emerald-solid hover:opacity-90 disabled:opacity-40 text-ym-on-emerald font-black text-xs transition-all cursor-pointer disabled:cursor-not-allowed"
                    >
                      Beli Lapak
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        run(() =>
                          decideBosKakiLimaTile({
                            roomId,
                            actorUid: myUid,
                            decision: 'auction',
                          }),
                        )
                      }
                      className="min-h-[40px] px-4 rounded-xl bg-ym-surface hover:bg-ym-border/30 text-ym-ink font-semibold text-xs transition-colors cursor-pointer disabled:cursor-not-allowed"
                    >
                      Lelang
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-ym-dim">
                    Menunggu {state.currentTurnName} memutuskan beli atau lelang...
                  </p>
                )}
              </div>
            );
          })()}

          {/* PHASE: PROPERTY_AUCTION */}
          {state.phase === 'PROPERTY_AUCTION' && state.activeAuction && (() => {
            const auc = state.activeAuction;
            const isEligible = auc.eligibleUids.includes(myUid);
            const hasPassed = auc.passedUids.includes(myUid);
            const isHighest = auc.highestBidderUid === myUid;
            const customVal = Number(customBidInput.replace(/[^0-9]/g, ''));
            return (
              <div className="space-y-2.5">
                <div className="rounded-xl bg-ym-surface/65 border border-ym-border/45 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-ym-dim">
                    Min berikutnya:{' '}
                    <strong className="font-mono-tabular text-ym-accent">
                      {formatRupiahShort(auc.minNextBid)}
                    </strong>
                  </span>
                  <span className="font-mono-tabular font-bold text-ym-emerald">
                    {auc.highestBidderName
                      ? `${auc.highestBidderName} · ${formatRupiahShort(auc.highestBid)}`
                      : 'Belum ada penawar'}
                  </span>
                </div>

                {isEligible && !hasPassed ? (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-1.5">
                      {[0, 150_000, 400_000].map((extra) => {
                        const bidAmt = auc.minNextBid + extra;
                        const canAfford = Boolean(myPlayer && myPlayer.cash >= bidAmt);
                        return (
                          <button
                            key={extra}
                            type="button"
                            disabled={busy || !canAfford}
                            onClick={() =>
                              run(() =>
                                submitBosKakiLimaAuctionBid({
                                  roomId,
                                  actorUid: myUid,
                                  action: 'bid',
                                  amount: bidAmt,
                                }),
                              )
                            }
                            className="sm:flex-1 min-h-[38px] px-2.5 rounded-xl bg-ym-cta hover:bg-ym-cta-hover disabled:opacity-40 text-ym-cta-ink font-black text-[11px] font-mono-tabular transition-colors cursor-pointer disabled:cursor-not-allowed"
                          >
                            Bid {formatRupiahShort(bidAmt)}
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        disabled={busy || isHighest}
                        onClick={() =>
                          run(() =>
                            submitBosKakiLimaAuctionBid({
                              roomId,
                              actorUid: myUid,
                              action: 'pass',
                            }),
                          )
                        }
                        className="min-h-[38px] px-3 rounded-xl bg-ym-surface hover:bg-ym-border/30 disabled:opacity-40 text-ym-ink font-semibold text-xs transition-colors cursor-pointer disabled:cursor-not-allowed"
                      >
                        Mundur
                      </button>
                    </div>

                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        inputMode="numeric"
                        placeholder={`Nominal (min ${auc.minNextBid})`}
                        value={customBidInput}
                        onChange={(e) => setCustomBidInput(e.target.value)}
                        className="flex-1 min-w-0 min-h-[36px] rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/60 px-2.5 text-xs text-ym-ink placeholder:text-ym-dim focus:outline-none focus:border-ym-ink"
                      />
                      <button
                        type="button"
                        disabled={
                          busy ||
                          !Number.isFinite(customVal) ||
                          customVal < auc.minNextBid ||
                          !myPlayer ||
                          myPlayer.cash < customVal
                        }
                        onClick={() =>
                          run(async () => {
                            await submitBosKakiLimaAuctionBid({
                              roomId,
                              actorUid: myUid,
                              action: 'bid',
                              amount: customVal,
                            });
                            setCustomBidInput('');
                          })
                        }
                        className="min-h-[36px] px-3.5 rounded-xl bg-ym-emerald-solid hover:opacity-90 disabled:opacity-40 text-ym-on-emerald font-black text-xs shrink-0 cursor-pointer disabled:cursor-not-allowed transition-all"
                      >
                        Tawar
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-ym-dim">
                    {hasPassed
                      ? 'Kamu sudah mundur dari lelang ini. Menunggu peserta lain selesai.'
                      : 'Kamu tidak ikut lelang properti ini.'}
                  </p>
                )}
              </div>
            );
          })()}

          {/* PHASE: DETENTION_CHOICE */}
          {state.phase === 'DETENTION_CHOICE' && (() => {
            const detained = state.playersByUid[state.currentTurnUid];
            const det = detained?.detention;
            const fine = det?.type === 'lapas' ? BOS_LAPAS_BAIL : BOS_SATPOL_FINE;
            const canPay = Boolean(detained && detained.cash >= fine);
            const doubleAllowed =
              !state.settings.enableSpecialDice && state.settings.diceCount === 2;
            return (
              <div className="space-y-2.5">
                <div>
                  <p className="text-xs sm:text-sm font-bold text-ym-rose">
                    {det?.type === 'lapas'
                      ? `Ditahan di Lapas (#11) · Sisa ${det.yearsRemaining} Tahun`
                      : `Ketangkep Satpol-PP (#31) · Sisa ${det?.yearsRemaining ?? 1} Tahun`}
                  </p>
                  <p className="text-[11px] text-ym-dim mt-0.5">
                    {det?.type === 'lapas'
                      ? 'Pilih Lewati Tahun gratis, Bayar Tebusan, atau pakai Kartu Sakti.'
                      : 'Ketangkep Satpol-PP berlangsung 1 Tahun (Kartu Sakti hanya berlaku di Lapas).'}
                  </p>
                </div>

                {isMyTurn ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        run(() =>
                          resolveBosKakiLimaDetention({
                            roomId,
                            actorUid: myUid,
                            choice: 'skip_year',
                          }),
                        )
                      }
                      className="min-h-[38px] px-2.5 rounded-lg bg-ym-surface hover:bg-ym-border/30 text-xs font-semibold text-ym-ink cursor-pointer disabled:cursor-not-allowed transition-colors"
                    >
                      Lewati Tahun (Gratis)
                    </button>
                    <button
                      type="button"
                      disabled={busy || !canPay}
                      onClick={() =>
                        run(() =>
                          resolveBosKakiLimaDetention({
                            roomId,
                            actorUid: myUid,
                            choice: 'pay_fine',
                          }),
                        )
                      }
                      className="min-h-[38px] px-2.5 rounded-lg bg-ym-cta hover:bg-ym-cta-hover disabled:opacity-40 text-xs font-black text-ym-cta-ink cursor-pointer disabled:cursor-not-allowed transition-colors"
                    >
                      Bayar {formatRupiahShort(fine)}
                    </button>
                    <button
                      type="button"
                      disabled={busy || !doubleAllowed}
                      onClick={() =>
                        run(() =>
                          resolveBosKakiLimaDetention({
                            roomId,
                            actorUid: myUid,
                            choice: 'try_double',
                          }),
                        )
                      }
                      className="sm:col-span-2 min-h-[36px] px-2.5 rounded-lg bg-ym-violet/15 border border-ym-violet/50 hover:bg-ym-violet/25 disabled:opacity-40 text-xs font-semibold text-ym-violet cursor-pointer disabled:cursor-not-allowed transition-colors"
                    >
                      {doubleAllowed
                        ? 'Lempar Dadu Cari Kembar'
                        : 'Cari Kembar Dinonaktifkan (Dadu Spesial Aktif)'}
                    </button>

                    {det?.type === 'lapas' && detained?.kartuSakti && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          run(() =>
                            resolveBosKakiLimaDetention({
                              roomId,
                              actorUid: myUid,
                              choice:
                                detained.kartuSakti?.type === 'cucu_presiden'
                                  ? 'use_cucu_presiden'
                                  : 'use_tahanan_rumah',
                            }),
                          )
                        }
                        className="sm:col-span-2 min-h-[38px] px-3 rounded-lg bg-ym-cyan-solid hover:opacity-90 text-ym-on-cyan font-black text-xs cursor-pointer disabled:cursor-not-allowed transition-all"
                      >
                        {detained.kartuSakti.type === 'cucu_presiden'
                          ? 'Pakai Kartu Sakti: Cucu Presiden (Keluar Gratis)'
                          : 'Pakai Kartu Sakti: Tahanan Rumah (Keluar Bersyarat)'}
                      </button>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-ym-dim">
                    Menunggu {state.currentTurnName} menentukan pilihan tahanan...
                  </p>
                )}
              </div>
            );
          })()}

          {/* PHASE: SAKTI_CHOICE */}
          {state.phase === 'SAKTI_CHOICE' && state.pendingSaktiChoice && (
            <div className="space-y-2.5">
              <p className="text-xs font-bold text-ym-cyan">
                Maksimal 1 Kartu Sakti. Pilih kartu yang dipertahankan:
              </p>
              {state.pendingSaktiChoice.actorUid === myUid ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      run(() =>
                        chooseBosKakiLimaSakti({
                          roomId,
                          actorUid: myUid,
                          keep: 'existing',
                        }),
                      )
                    }
                    className="p-2.5 rounded-xl bg-ym-cyan/15 border border-ym-cyan/60 hover:bg-ym-cyan/25 text-left text-xs cursor-pointer disabled:cursor-not-allowed transition-colors"
                  >
                    <div className="font-bold text-ym-ink">
                      Simpan: {state.pendingSaktiChoice.existingCard.title}
                    </div>
                    <div className="text-[10px] text-ym-secondary mt-0.5">Lelang kartu baru</div>
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      run(() =>
                        chooseBosKakiLimaSakti({
                          roomId,
                          actorUid: myUid,
                          keep: 'drawn',
                        }),
                      )
                    }
                    className="p-2.5 rounded-xl bg-ym-accent/15 border border-ym-accent/60 hover:bg-ym-accent/25 text-left text-xs cursor-pointer disabled:cursor-not-allowed transition-colors"
                  >
                    <div className="font-bold text-ym-ink">
                      Simpan: {state.pendingSaktiChoice.drawnCard.title}
                    </div>
                    <div className="text-[10px] text-ym-secondary mt-0.5">Lelang kartu lama</div>
                  </button>
                </div>
              ) : (
                <p className="text-xs text-ym-dim">
                  Menunggu {state.currentTurnName} memilih 1 Kartu Sakti...
                </p>
              )}
            </div>
          )}

          {/* PHASE: SAKTI_AUCTION */}
          {state.phase === 'SAKTI_AUCTION' && state.activeSaktiAuction && (() => {
            const auc = state.activeSaktiAuction;
            const isEligible = auc.eligibleBuyerUids.includes(myUid);
            const hasPassed = auc.passedUids.includes(myUid);
            const isHighest = auc.highestBidderUid === myUid;
            const minBid = auc.highestBid > 0 ? auc.highestBid + 100_000 : 200_000;
            const customVal = Number(customBidInput.replace(/[^0-9]/g, ''));

            return (
              <div className="space-y-2.5">
                <p className="text-[11px] sm:text-xs text-ym-secondary leading-relaxed">
                  Penjual: <strong className="text-ym-ink">{auc.sellerName}</strong> · Pajak{' '}
                  <strong className="text-ym-rose">{auc.taxRatePercent}%</strong> masuk Dana Patungan.
                </p>

                <div className="rounded-xl bg-ym-surface/65 border border-ym-border/45 px-3 py-2 flex items-center justify-between gap-2 text-xs">
                  <span className="text-ym-dim">Tawaran Tertinggi</span>
                  <span className="font-mono-tabular font-bold text-ym-cyan">
                    {auc.highestBidderName
                      ? `${auc.highestBidderName} · ${formatRupiahShort(auc.highestBid)}`
                      : `Mulai ${formatRupiahShort(minBid)}`}
                  </span>
                </div>

                {isEligible && !hasPassed ? (
                  <div className="space-y-2">
                    <div className="flex flex-wrap gap-1.5">
                      {[0, 200_000].map((extra) => {
                        const bidAmt = minBid + extra;
                        const canAfford = Boolean(myPlayer && myPlayer.cash >= bidAmt);
                        return (
                          <button
                            key={extra}
                            type="button"
                            disabled={busy || !canAfford}
                            onClick={() =>
                              run(() =>
                                submitBosKakiLimaSaktiBid({
                                  roomId,
                                  actorUid: myUid,
                                  action: 'bid',
                                  amount: bidAmt,
                                }),
                              )
                            }
                            className="flex-1 min-w-[105px] min-h-[38px] px-2.5 rounded-xl bg-ym-cyan-solid hover:opacity-90 disabled:opacity-40 text-ym-on-cyan font-black text-[11px] font-mono-tabular transition-all cursor-pointer disabled:cursor-not-allowed"
                          >
                            Bid {formatRupiahShort(bidAmt)}
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        disabled={busy || isHighest}
                        onClick={() =>
                          run(() =>
                            submitBosKakiLimaSaktiBid({
                              roomId,
                              actorUid: myUid,
                              action: 'pass',
                            }),
                          )
                        }
                        className="min-h-[38px] px-3 rounded-xl bg-ym-surface hover:bg-ym-border/30 disabled:opacity-40 text-ym-ink font-semibold text-xs cursor-pointer disabled:cursor-not-allowed transition-colors"
                      >
                        Pass
                      </button>
                    </div>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        inputMode="numeric"
                        placeholder={`Nominal (min ${minBid})`}
                        value={customBidInput}
                        onChange={(e) => setCustomBidInput(e.target.value)}
                        className="flex-1 min-w-0 min-h-[36px] rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/60 px-2.5 text-xs text-ym-ink placeholder:text-ym-dim focus:outline-none focus:border-ym-cyan"
                      />
                      <button
                        type="button"
                        disabled={
                          busy ||
                          !Number.isFinite(customVal) ||
                          customVal < minBid ||
                          !myPlayer ||
                          myPlayer.cash < customVal
                        }
                        onClick={() =>
                          run(async () => {
                            await submitBosKakiLimaSaktiBid({
                              roomId,
                              actorUid: myUid,
                              action: 'bid',
                              amount: customVal,
                            });
                            setCustomBidInput('');
                          })
                        }
                        className="min-h-[36px] px-3.5 rounded-xl bg-ym-emerald-solid hover:opacity-90 disabled:opacity-40 text-ym-on-emerald font-black text-xs shrink-0 cursor-pointer disabled:cursor-not-allowed transition-all"
                      >
                        Tawar
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-ym-dim">
                    {myUid === auc.sellerUid
                      ? 'Menunggu penawar dari pemain lain...'
                      : myPlayer?.kartuSakti
                        ? 'Kamu sudah memegang 1 Kartu Sakti (batas maksimal 1).'
                        : hasPassed
                          ? 'Kamu sudah lewat di Bid War ini.'
                          : 'Tidak memenuhi syarat menawar.'}
                  </p>
                )}
              </div>
            );
          })()}

          {/* PHASE: BANKRUPTCY_RECOVERY */}
          {state.phase === 'BANKRUPTCY_RECOVERY' && state.pendingDebt && (() => {
            const debt = state.pendingDebt;
            const debtor = state.playersByUid[debt.debtorUid];
            const canSettle = Boolean(debtor && debtor.cash >= debt.amount);
            return (
              <div className="space-y-2.5">
                <div>
                  <p className="text-xs sm:text-sm font-bold text-ym-rose">
                    Kekurangan Dana: {formatRupiahFull(debt.amount)}
                  </p>
                  <p className="text-[11px] text-ym-secondary mt-0.5">
                    {debt.reason}. Ketuk lapak milikmu langsung di papan untuk jual bangunan atau gadai.
                  </p>
                </div>
                {debt.debtorUid === myUid ? (
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setMinimizedKey(currentPhaseKey)}
                      className="min-h-[38px] px-3 rounded-xl bg-ym-surface hover:bg-ym-border/30 text-ym-ink font-semibold text-xs cursor-pointer transition-colors"
                    >
                      Pilih Lapak di Papan
                    </button>
                    <button
                      type="button"
                      disabled={busy || !canSettle}
                      onClick={() =>
                        run(() =>
                          manageBosKakiLimaProperty({
                            roomId,
                            actorUid: myUid,
                            op: 'settle_debt',
                          }),
                        )
                      }
                      className="flex-1 min-h-[38px] px-3 rounded-xl bg-ym-emerald-solid hover:opacity-90 disabled:opacity-40 text-ym-on-emerald font-black text-xs cursor-pointer disabled:cursor-not-allowed transition-all"
                    >
                      Lunasi Tagihan
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        run(() =>
                          manageBosKakiLimaProperty({
                            roomId,
                            actorUid: myUid,
                            op: 'declare_bankrupt',
                          }),
                        )
                      }
                      className="min-h-[38px] px-3 rounded-xl bg-ym-rose-solid hover:opacity-90 text-ym-on-rose font-bold text-xs cursor-pointer disabled:cursor-not-allowed transition-all"
                    >
                      Bangkrut
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-ym-dim">
                    Menunggu {debtor?.displayName} melunasi hutang...
                  </p>
                )}
              </div>
            );
          })()}

          {/* PHASE: GAME_OVER */}
          {state.phase === 'GAME_OVER' && (
            <div className="space-y-2.5 text-center sm:text-left">
              <p className="text-[11px] font-bold text-ym-accent">
                Permainan Selesai · Tahun Ke-{state.currentYear}
              </p>
              <h2 className="text-lg sm:text-2xl font-black text-ym-ink">
                Juara: {state.winnerNames.join(' & ')}!
              </h2>
              {state.winReason && (
                <p className="text-xs sm:text-sm text-ym-secondary leading-relaxed">
                  {state.winReason}
                </p>
              )}
              {isHost && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => run(() => returnBosKakiLimaToLobby({ roomId }))}
                  className="min-h-[40px] px-4 rounded-xl bg-ym-cta hover:bg-ym-cta-hover text-ym-cta-ink font-black text-xs sm:text-sm inline-flex items-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Kembali ke Lobi</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* 5. In-Board Tile Inspector Centered Modal */}
      {inspectedTile && (
        <div
          data-no-pan="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#3D2C2E]/55 dark:bg-black/65 backdrop-blur-sm pointer-events-auto"
          onClick={onCloseTileInspector}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Detail ${inspectedTile.name}`}
            data-no-pan="true"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-ym-bg border border-ym-border/70 p-4 shadow-2xl space-y-3 max-h-[85vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                {inspectedTile.district && (
                  <span
                    style={{
                      backgroundColor: BOS_DISTRICT_META[inspectedTile.district].headerBg,
                    }}
                    className="w-4 h-4 rounded-full shrink-0 border border-ym-ink/40"
                  />
                )}
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-ym-ink truncate">
                    {inspectedTile.name}
                  </h3>
                  <p className="text-xs text-ym-dim truncate">
                    {inspectedTile.city}
                    {inspectedTile.districtLabel
                      ? ` · Kawasan ${inspectedTile.districtLabel}`
                      : ''}
                    {inspectedOwner
                      ? ` · Milik ${inspectedOwner.displayName}${inspectedOwnership?.mortgaged ? ' (Digadai)' : ''}`
                      : inspectedTile.price
                        ? ` · Belum Dimiliki`
                        : ''}
                  </p>
                </div>
              </div>
              {onCloseTileInspector && (
                <button
                  type="button"
                  onClick={onCloseTileInspector}
                  aria-label="Tutup detail petak"
                  className="p-1.5 rounded-lg text-ym-dim hover:text-ym-ink hover:bg-ym-surface cursor-pointer transition-colors shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {(inspectedTile.kind === 'stall' || inspectedTile.kind === 'transport') && (
              <div className="space-y-1.5">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[11px]">
                  <div className="rounded-lg bg-ym-surface/65 border border-ym-border/45 px-2.5 py-1">
                    <span className="text-ym-dim block text-[9px]">Harga Beli</span>
                    <span className="font-mono-tabular font-bold text-ym-ink">
                      {formatRupiahShort(inspectedTile.price ?? 0)}
                    </span>
                  </div>
                  <div className="rounded-lg bg-ym-surface/65 border border-ym-border/45 px-2.5 py-1">
                    <span className="text-ym-dim block text-[9px]">Sewa Saat Ini</span>
                    <span className="font-mono-tabular font-bold text-ym-accent">
                      {inspectedOwnership
                        ? formatRupiahShort(
                            computeTileRent(inspectedTile.index, state.ownersByTile),
                          )
                        : formatRupiahShort(inspectedTile.baseRent ?? 0)}
                    </span>
                  </div>
                  {inspectedTile.upgradeCost && (
                    <div className="rounded-lg bg-ym-surface/65 border border-ym-border/45 px-2.5 py-1">
                      <span className="text-ym-dim block text-[9px]">Biaya Upgrade</span>
                      <span className="font-mono-tabular font-bold text-ym-cyan">
                        {formatRupiahShort(inspectedTile.upgradeCost)}
                      </span>
                    </div>
                  )}
                  <div className="rounded-lg bg-ym-surface/65 border border-ym-border/45 px-2.5 py-1">
                    <span className="text-ym-dim block text-[9px]">Tingkat Lapak</span>
                    <span className="font-semibold text-ym-ink truncate block">
                      {inspectedOwnership
                        ? inspectedTile.kind === 'transport'
                          ? 'Hub Transport'
                          : BOS_UPGRADE_LABELS[inspectedOwnership.level]
                        : 'Kosong'}
                    </span>
                  </div>
                </div>

                {/* Consistent Rent Rates by Level (Shown whether bought or not) */}
                {inspectedTile.rentsByLevel && inspectedTile.rentsByLevel.length > 0 && (
                  <div className="rounded-lg bg-ym-surface/55 border border-ym-border/45 p-2 space-y-1">
                    <span className="text-[9.5px] font-semibold text-ym-dim block">
                      Tarif Sewa Berdasarkan Tingkat:
                    </span>
                    <div className="grid grid-cols-5 gap-1 text-[10px]">
                      {inspectedTile.rentsByLevel.map((rVal, rIdx) => (
                        <div key={rIdx} className="rounded bg-ym-bg dark:bg-ym-elevated border border-ym-border/40 p-1 text-center">
                          <span className="block text-[8px] text-ym-dim truncate">
                            {rIdx === 0 ? 'Dasar' : BOS_UPGRADE_LABELS[rIdx] ?? `Lvl ${rIdx}`}
                          </span>
                          <span className="font-mono-tabular font-bold text-ym-accent">
                            {formatRupiahShort(rVal)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {!stageMode &&
            inspectedOwnership &&
            inspectedOwnership.ownerUid === myUid &&
            myPlayer &&
            !myPlayer.isBankrupt &&
            state.phase !== 'GAME_OVER' && (() => {
              const hasDistrict = Boolean(
                inspectedTile.district &&
                  ownsFullDistrict(state.ownersByTile, myUid, inspectedTile.district),
              );
              const upgradeCost = inspectedTile.upgradeCost ?? 0;
              const redeemCost = Math.round(((inspectedTile.price ?? 0) / 2) * 1.1);
              const canUpgrade =
                isMyTurn &&
                inspectedTile.kind === 'stall' &&
                hasDistrict &&
                !inspectedOwnership.mortgaged &&
                inspectedOwnership.level < 4 &&
                myPlayer.cash >= upgradeCost;

              return (
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {inspectedTile.kind === 'stall' && (
                    <button
                      type="button"
                      disabled={busy || !canUpgrade}
                      title={
                        !hasDistrict
                          ? `Kuasai seluruh ${BOS_DISTRICT_TILE_INDICES[inspectedTile.district!].length} lapak di kawasan ${inspectedTile.districtLabel} dulu`
                          : undefined
                      }
                      onClick={() =>
                        run(() =>
                          manageBosKakiLimaProperty({
                            roomId,
                            actorUid: myUid,
                            op: 'upgrade',
                            tileIndex: inspectedTile.index,
                          }),
                        )
                      }
                      className="min-h-[36px] px-2.5 rounded-lg bg-ym-emerald-solid hover:opacity-90 disabled:opacity-40 text-ym-on-emerald font-black text-[11px] inline-flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed transition-all"
                    >
                      <ArrowUpCircle className="w-3.5 h-3.5" />
                      <span>Upgrade ({formatRupiahShort(upgradeCost)})</span>
                    </button>
                  )}

                  {inspectedOwnership.level > 0 && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        run(() =>
                          manageBosKakiLimaProperty({
                            roomId,
                            actorUid: myUid,
                            op: 'downgrade',
                            tileIndex: inspectedTile.index,
                          }),
                        )
                      }
                      className="min-h-[36px] px-2.5 rounded-lg bg-ym-accent/15 border border-ym-accent/50 hover:bg-ym-accent/25 text-ym-accent font-semibold text-[11px] inline-flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed transition-colors"
                    >
                      <ArrowDownCircle className="w-3.5 h-3.5" />
                      <span>Jual Bangunan</span>
                    </button>
                  )}

                  {!inspectedOwnership.mortgaged ? (
                    <button
                      type="button"
                      disabled={busy || inspectedOwnership.level > 0}
                      onClick={() =>
                        run(() =>
                          manageBosKakiLimaProperty({
                            roomId,
                            actorUid: myUid,
                            op: 'mortgage',
                            tileIndex: inspectedTile.index,
                          }),
                        )
                      }
                      className="min-h-[36px] px-2.5 rounded-lg bg-ym-surface hover:bg-ym-border/30 disabled:opacity-40 text-ym-ink font-semibold text-[11px] inline-flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed transition-colors"
                    >
                      <Landmark className="w-3.5 h-3.5" />
                      <span>
                        Gadai (+{formatRupiahShort(Math.floor((inspectedTile.price ?? 0) / 2))})
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busy || myPlayer.cash < redeemCost}
                      onClick={() =>
                        run(() =>
                          manageBosKakiLimaProperty({
                            roomId,
                            actorUid: myUid,
                            op: 'unmortgage',
                            tileIndex: inspectedTile.index,
                          }),
                        )
                      }
                      className="min-h-[36px] px-2.5 rounded-lg bg-ym-cyan/15 border border-ym-cyan/50 hover:bg-ym-cyan/25 disabled:opacity-40 text-ym-cyan font-semibold text-[11px] inline-flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed transition-colors"
                    >
                      <Coins className="w-3.5 h-3.5" />
                      <span>Tebus ({formatRupiahShort(redeemCost)})</span>
                    </button>
                  )}
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}
