'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  Coins,
  Handshake,
  Layers,
  Minus,
  Plus,
  Ship,
  Sparkles,
  X,
} from 'lucide-react';
import {
  canAffordBundle,
  emptyResourceBundle,
  getHarborRateForPlayer,
  getSerikatTopology,
  SERIKAT_COSTS,
  SERIKAT_DEV_CARD_META,
  SERIKAT_RESOURCES,
  SERIKAT_RESOURCE_META,
  totalResources,
} from '@/lib/games/serikat-dagang/board';
import type {
  SerikatDagangState,
  SerikatDevCard,
  SerikatResourceBundle,
  SerikatResourceId,
} from '@/lib/games/types';
import {
  buySerikatCard,
  playSerikatCard,
  proposeSerikatTrade,
  respondSerikatTrade,
  tradeSerikatBank,
} from '@/lib/platform/room-service';

interface SerikatTradeAndNiagaPanelProps {
  roomId: string;
  state: SerikatDagangState;
  myUid: string;
  myHand: SerikatDevCard[];
  busy: boolean;
  runAction: (fn: () => Promise<void>) => Promise<void>;
}

export function SerikatTradeAndNiagaPanel({
  roomId,
  state,
  myUid,
  myHand,
  busy,
  runAction,
}: SerikatTradeAndNiagaPanelProps) {
  const [tab, setTab] = useState<'pelabuhan' | 'barter' | 'niaga'>('pelabuhan');
  const [giveRes, setGiveRes] = useState<SerikatResourceId>('kayu');
  const [recvRes, setRecvRes] = useState<SerikatResourceId>('emas');

  const [barterTargetUid, setBarterTargetUid] = useState<string>('all');
  const [offerBundle, setOfferBundle] = useState<SerikatResourceBundle>(emptyResourceBundle);
  const [requestBundle, setRequestBundle] = useState<SerikatResourceBundle>(emptyResourceBundle);

  const [activeCardPicker, setActiveCardPicker] = useState<SerikatDevCard | null>(null);
  const [pickerRes1, setPickerRes1] = useState<SerikatResourceId>('rempah');
  const [pickerRes2, setPickerRes2] = useState<SerikatResourceId>('emas');

  const topology = useMemo(
    () => getSerikatTopology(state.activeBoardSize),
    [state.activeBoardSize],
  );
  const myPlayer = state.playersByUid[myUid] ?? null;
  const isMyTurn = state.currentTurnUid === myUid && state.phase !== 'GAME_OVER';
  const isMainActions = isMyTurn && state.phase === 'MAIN_ACTIONS';

  const bankRates = useMemo(() => {
    const out: Record<SerikatResourceId, number> = {
      kayu: 4,
      batu: 4,
      rempah: 4,
      padi: 4,
      emas: 4,
    };
    if (!myPlayer) return out;
    for (const r of SERIKAT_RESOURCES) {
      out[r] = getHarborRateForPlayer(topology, myUid, r, state.ownersByVertex);
    }
    return out;
  }, [topology, myUid, myPlayer, state.ownersByVertex]);

  const giveRate = bankRates[giveRes] ?? 4;
  const canTradeBank = Boolean(
    isMainActions &&
      myPlayer &&
      giveRes !== recvRes &&
      myPlayer.resources[giveRes] >= giveRate,
  );

  const canBuyCard = Boolean(
    isMainActions &&
      myPlayer &&
      state.devDeckRemaining > 0 &&
      canAffordBundle(myPlayer.resources, SERIKAT_COSTS.kartu_niaga),
  );

  const pendingTrade = state.pendingTrade;
  const isTradeProposer = pendingTrade?.proposerUid === myUid;
  const canRespondTrade = Boolean(
    pendingTrade &&
      myPlayer &&
      !isTradeProposer &&
      (pendingTrade.targetUid === null || pendingTrade.targetUid === myUid) &&
      !pendingTrade.declinedByUids.includes(myUid),
  );
  const canAcceptTrade = Boolean(
    canRespondTrade &&
      pendingTrade &&
      myPlayer &&
      canAffordBundle(myPlayer.resources, pendingTrade.request),
  );

  const adjustOffer = (res: SerikatResourceId, delta: number) => {
    if (!myPlayer) return;
    setOfferBundle((prev) => {
      const nextVal = Math.max(0, Math.min(myPlayer.resources[res], prev[res] + delta));
      return { ...prev, [res]: nextVal };
    });
    if (delta > 0) {
      setRequestBundle((prev) => ({ ...prev, [res]: 0 }));
    }
  };

  const adjustRequest = (res: SerikatResourceId, delta: number) => {
    setRequestBundle((prev) => {
      const nextVal = Math.max(0, Math.min(9, prev[res] + delta));
      return { ...prev, [res]: nextVal };
    });
    if (delta > 0) {
      setOfferBundle((prev) => ({ ...prev, [res]: 0 }));
    }
  };

  const otherPlayers = state.turnOrder
    .filter((u) => u !== myUid)
    .map((u) => state.playersByUid[u])
    .filter(Boolean);

  if (!myPlayer) return null;

  return (
    <div className="rounded-2xl bg-ym-surface/80 border border-ym-border/50 p-4 space-y-3.5">
      {/* Live Incoming / Outgoing Barter Banner */}
      {pendingTrade && (
        <div className="rounded-xl border border-ym-accent/60 bg-ym-accent/12 p-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-ym-ink">
              <Handshake className="w-4 h-4 text-ym-accent" />
              <span>
                Tawaran Barter dari {pendingTrade.proposerName}
                {pendingTrade.targetUid
                  ? ` untuk ${state.playersByUid[pendingTrade.targetUid]?.displayName ?? 'Pemain'}`
                  : ' (Terbuka ke Meja)'}
              </span>
            </div>
            {isTradeProposer && (
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  void runAction(() =>
                    respondSerikatTrade({
                      roomId,
                      actorUid: myUid,
                      decision: 'cancel',
                    }),
                  )
                }
                className="min-h-[36px] px-3 rounded-lg bg-ym-rose-solid text-ym-on-rose text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
              >
                <X className="w-3.5 h-3.5" />
                <span>Batalkan</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            <div className="rounded-lg bg-ym-bg dark:bg-ym-elevated border border-ym-border/40 px-2.5 py-2">
              <span className="text-ym-dim font-semibold">Memberi: </span>
              <span className="font-bold text-ym-ink">
                {SERIKAT_RESOURCES.filter((r) => pendingTrade.offer[r] > 0)
                  .map((r) => `${pendingTrade.offer[r]} ${SERIKAT_RESOURCE_META[r].shortLabel}`)
                  .join(', ')}
              </span>
            </div>
            <div className="rounded-lg bg-ym-bg dark:bg-ym-elevated border border-ym-border/40 px-2.5 py-2">
              <span className="text-ym-dim font-semibold">Meminta: </span>
              <span className="font-bold text-ym-ink">
                {SERIKAT_RESOURCES.filter((r) => pendingTrade.request[r] > 0)
                  .map((r) => `${pendingTrade.request[r]} ${SERIKAT_RESOURCE_META[r].shortLabel}`)
                  .join(', ')}
              </span>
            </div>
          </div>

          {canRespondTrade && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy || !canAcceptTrade}
                onClick={() =>
                  void runAction(() =>
                    respondSerikatTrade({
                      roomId,
                      actorUid: myUid,
                      decision: 'accept',
                    }),
                  )
                }
                className="min-h-[40px] px-3.5 rounded-lg bg-ym-emerald-solid text-ym-on-emerald text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{canAcceptTrade ? 'Sepakat & Tukar' : 'Stokmu Belum Cukup'}</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  void runAction(() =>
                    respondSerikatTrade({
                      roomId,
                      actorUid: myUid,
                      decision: 'reject',
                    }),
                  )
                }
                className="min-h-[40px] px-3.5 rounded-lg bg-ym-bg dark:bg-ym-elevated border border-ym-border/55 text-ym-secondary text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <X className="w-3.5 h-3.5" />
                <span>Tolak</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-ym-bg dark:bg-ym-elevated p-1 border border-ym-border/40">
        <button
          type="button"
          onClick={() => setTab('pelabuhan')}
          className={`min-h-[40px] px-2 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
            tab === 'pelabuhan'
              ? 'bg-ym-cta text-ym-cta-ink'
              : 'text-ym-secondary hover:text-ym-ink'
          }`}
        >
          <Ship className="w-3.5 h-3.5" />
          <span>Pelabuhan</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('barter')}
          className={`min-h-[40px] px-2 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
            tab === 'barter'
              ? 'bg-ym-cta text-ym-cta-ink'
              : 'text-ym-secondary hover:text-ym-ink'
          }`}
        >
          <Handshake className="w-3.5 h-3.5" />
          <span>Barter</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('niaga')}
          className={`min-h-[40px] px-2 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
            tab === 'niaga'
              ? 'bg-ym-cta text-ym-cta-ink'
              : 'text-ym-secondary hover:text-ym-ink'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Niaga ({myHand.length})</span>
        </button>
      </div>

      {/* TAB 1: PELABUHAN / BANK TRADE */}
      {tab === 'pelabuhan' && (
        <div className="space-y-3">
          <p className="text-xs text-ym-dim">
            Tukar komoditas ke Bank. Bangun Pos Kampung di pesisir Pelabuhan untuk memangkas kurs jadi 3:1 atau 2:1.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold text-ym-secondary">
                Serahkan ({giveRate} kartu)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {SERIKAT_RESOURCES.map((r) => {
                  const active = giveRes === r;
                  const rate = bankRates[r];
                  return (
                    <button
                      key={`give_${r}`}
                      type="button"
                      onClick={() => {
                        setGiveRes(r);
                        if (recvRes === r) {
                          const alt = SERIKAT_RESOURCES.find((x) => x !== r);
                          if (alt) setRecvRes(alt);
                        }
                      }}
                      className={`min-h-[38px] px-2.5 rounded-lg border text-xs font-bold transition-colors cursor-pointer ${
                        active
                          ? 'bg-ym-cyan-solid border-ym-cyan-solid text-ym-on-cyan'
                          : 'bg-ym-bg dark:bg-ym-elevated border-ym-border/45 text-ym-ink'
                      }`}
                    >
                      {SERIKAT_RESOURCE_META[r].shortLabel} ({rate}:1)
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-bold text-ym-secondary">
                Terima (1 kartu)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {SERIKAT_RESOURCES.map((r) => {
                  const active = recvRes === r;
                  return (
                    <button
                      key={`recv_${r}`}
                      type="button"
                      disabled={r === giveRes}
                      onClick={() => setRecvRes(r)}
                      className={`min-h-[38px] px-2.5 rounded-lg border text-xs font-bold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                        active
                          ? 'bg-ym-emerald-solid border-ym-emerald-solid text-ym-on-emerald'
                          : 'bg-ym-bg dark:bg-ym-elevated border-ym-border/45 text-ym-ink'
                      }`}
                    >
                      {SERIKAT_RESOURCE_META[r].shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={busy || !canTradeBank}
            onClick={() =>
              void runAction(() =>
                tradeSerikatBank({
                  roomId,
                  actorUid: myUid,
                  giveResource: giveRes,
                  receiveResource: recvRes,
                }),
              )
            }
            className="w-full min-h-[44px] rounded-xl bg-ym-cta hover:bg-ym-cta-hover text-ym-cta-ink text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ArrowLeftRight className="w-4 h-4" />
            <span>
              Tukar {giveRate} {SERIKAT_RESOURCE_META[giveRes].shortLabel} jadi 1{' '}
              {SERIKAT_RESOURCE_META[recvRes].shortLabel}
            </span>
          </button>
        </div>
      )}

      {/* TAB 2: P2P BARTER COMPOSER */}
      {tab === 'barter' && (
        <div className="space-y-3">
          {!isMainActions ? (
            <p className="text-xs text-ym-dim py-2">
              Tawaran barter baru hanya dapat dibuka oleh pemain aktif pada fase Aksi Utama.
            </p>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <label className="text-xs font-bold text-ym-secondary">Tujuan:</label>
                <select
                  value={barterTargetUid}
                  onChange={(e) => setBarterTargetUid(e.target.value)}
                  className="min-h-[40px] rounded-lg bg-ym-bg dark:bg-ym-elevated border border-ym-border/55 px-3 text-xs font-semibold text-ym-ink"
                >
                  <option value="all">Terbuka untuk Semua Lawan</option>
                  {otherPlayers.map((op) => (
                    <option key={op.uid} value={op.uid}>
                      Khusus {op.displayName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/45 p-3 space-y-2">
                  <p className="text-xs font-bold text-ym-ink">Kamu Tawarkan</p>
                  {SERIKAT_RESOURCES.map((r) => (
                    <div key={`off_${r}`} className="flex items-center justify-between gap-2">
                      <span className="text-xs text-ym-secondary">
                        {SERIKAT_RESOURCE_META[r].shortLabel} (stok {myPlayer.resources[r]})
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => adjustOffer(r, -1)}
                          className="w-8 h-8 rounded-lg border border-ym-border/50 bg-ym-surface flex items-center justify-center cursor-pointer"
                          aria-label={`Kurangi tawaran ${r}`}
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="font-mono-tabular w-6 text-center text-xs font-bold">
                          {offerBundle[r]}
                        </span>
                        <button
                          type="button"
                          onClick={() => adjustOffer(r, 1)}
                          className="w-8 h-8 rounded-lg border border-ym-border/50 bg-ym-surface flex items-center justify-center cursor-pointer"
                          aria-label={`Tambah tawaran ${r}`}
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/45 p-3 space-y-2">
                  <p className="text-xs font-bold text-ym-ink">Kamu Minta</p>
                  {SERIKAT_RESOURCES.map((r) => (
                    <div key={`req_${r}`} className="flex items-center justify-between gap-2">
                      <span className="text-xs text-ym-secondary">
                        {SERIKAT_RESOURCE_META[r].shortLabel}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => adjustRequest(r, -1)}
                          className="w-8 h-8 rounded-lg border border-ym-border/50 bg-ym-surface flex items-center justify-center cursor-pointer"
                          aria-label={`Kurangi permintaan ${r}`}
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="font-mono-tabular w-6 text-center text-xs font-bold">
                          {requestBundle[r]}
                        </span>
                        <button
                          type="button"
                          onClick={() => adjustRequest(r, 1)}
                          className="w-8 h-8 rounded-lg border border-ym-border/50 bg-ym-surface flex items-center justify-center cursor-pointer"
                          aria-label={`Tambah permintaan ${r}`}
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                disabled={
                  busy ||
                  totalResources(offerBundle) === 0 ||
                  totalResources(requestBundle) === 0
                }
                onClick={() =>
                  void runAction(async () => {
                    await proposeSerikatTrade({
                      roomId,
                      actorUid: myUid,
                      targetUid: barterTargetUid === 'all' ? null : barterTargetUid,
                      offer: offerBundle,
                      request: requestBundle,
                    });
                    setOfferBundle(emptyResourceBundle());
                    setRequestBundle(emptyResourceBundle());
                  })
                }
                className="w-full min-h-[44px] rounded-xl bg-ym-cta hover:bg-ym-cta-hover text-ym-cta-ink text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Handshake className="w-4 h-4" />
                <span>Kirim Tawaran Barter</span>
              </button>
            </>
          )}
        </div>
      )}

      {/* TAB 3: KARTU NIAGA RAHASIA */}
      {tab === 'niaga' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-ym-dim">
              Sisa dek di Bank: <strong className="text-ym-ink font-mono-tabular">{state.devDeckRemaining}</strong> kartu.
            </div>
            <button
              type="button"
              disabled={busy || !canBuyCard}
              onClick={() =>
                void runAction(() =>
                  buySerikatCard({ roomId, actorUid: myUid }),
                )
              }
              className="min-h-[44px] px-4 rounded-xl bg-ym-emerald-solid text-ym-on-emerald text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Coins className="w-3.5 h-3.5" />
              <span>Beli Kartu Niaga (1 Rempah + 1 Padi + 1 Emas)</span>
            </button>
          </div>

          {activeCardPicker && (
            <div className="rounded-xl border border-ym-accent bg-ym-accent/12 p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-ym-ink">
                  Pilih Komoditas untuk {SERIKAT_DEV_CARD_META[activeCardPicker.type].title}
                </p>
                <button
                  type="button"
                  onClick={() => setActiveCardPicker(null)}
                  className="text-xs text-ym-dim hover:text-ym-ink cursor-pointer"
                >
                  Batal
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <select
                  value={pickerRes1}
                  onChange={(e) => setPickerRes1(e.target.value as SerikatResourceId)}
                  className="min-h-[40px] rounded-lg bg-ym-bg dark:bg-ym-elevated border border-ym-border/55 px-3 text-xs font-semibold text-ym-ink"
                >
                  {SERIKAT_RESOURCES.map((r) => (
                    <option key={r} value={r}>
                      {SERIKAT_RESOURCE_META[r].label}
                    </option>
                  ))}
                </select>
                {activeCardPicker.type === 'panen_melimpah' && (
                  <select
                    value={pickerRes2}
                    onChange={(e) => setPickerRes2(e.target.value as SerikatResourceId)}
                    className="min-h-[40px] rounded-lg bg-ym-bg dark:bg-ym-elevated border border-ym-border/55 px-3 text-xs font-semibold text-ym-ink"
                  >
                    {SERIKAT_RESOURCES.map((r) => (
                      <option key={r} value={r}>
                        {SERIKAT_RESOURCE_META[r].label}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  void runAction(async () => {
                    const cardToPlay = activeCardPicker;
                    await playSerikatCard({
                      roomId,
                      actorUid: myUid,
                      cardId: cardToPlay.id,
                      resource: pickerRes1,
                      secondResource:
                        cardToPlay.type === 'panen_melimpah' ? pickerRes2 : undefined,
                    });
                    setActiveCardPicker(null);
                  })
                }
                className="min-h-[40px] px-4 rounded-lg bg-ym-cta text-ym-cta-ink text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                Aktifkan Kartu
              </button>
            </div>
          )}

          {myHand.length === 0 ? (
            <div className="rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/40 p-4 text-center text-xs text-ym-dim">
              Kamu belum memiliki Kartu Niaga di tangan.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {myHand.map((card) => {
                const meta = SERIKAT_DEV_CARD_META[card.type];
                const isPassive = card.type === 'piagam_kejayaan';
                const boughtThisTurn = card.boughtTurn === state.turnNumber;
                const phaseAllows =
                  state.phase === 'MAIN_ACTIONS' ||
                  (state.phase === 'ROLL' && card.type === 'kawal_armada');
                const canPlay =
                  isMyTurn &&
                  !isPassive &&
                  !boughtThisTurn &&
                  !state.devCardPlayedThisTurn &&
                  phaseAllows;

                return (
                  <div
                    key={card.id}
                    className="rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/45 p-3 flex flex-col justify-between gap-2.5"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-ym-ink">{meta.title}</p>
                        {isPassive && (
                          <span className="text-[10px] font-bold text-ym-violet inline-flex items-center gap-0.5">
                            <Sparkles className="w-3 h-3" />
                            +1 VP
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-ym-dim leading-relaxed">
                        {meta.description}
                      </p>
                    </div>

                    {!isPassive && (
                      <button
                        type="button"
                        disabled={busy || !canPlay}
                        onClick={() => {
                          if (card.type === 'panen_melimpah' || card.type === 'monopoli') {
                            setActiveCardPicker(card);
                          } else {
                            void runAction(() =>
                              playSerikatCard({
                                roomId,
                                actorUid: myUid,
                                cardId: card.id,
                              }),
                            );
                          }
                        }}
                        className="min-h-[38px] px-3 rounded-lg bg-ym-cta text-ym-cta-ink text-xs font-bold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                      >
                        {boughtThisTurn
                          ? 'Baru dibeli (tunggu giliran)'
                          : state.devCardPlayedThisTurn
                            ? 'Sudah pakai 1 kartu'
                            : 'Mainkan Kartu'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
