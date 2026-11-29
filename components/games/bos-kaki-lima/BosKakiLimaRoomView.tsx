'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownCircle,
  ArrowUpCircle,
  BookOpen,
  Building2,
  Check,
  ChevronDown,
  ChevronUp,
  Coins,
  Copy,
  Dices,
  Gavel,
  Landmark,
  Lock,
  LogOut,
  MessageSquare,
  Play,
  RotateCcw,
  ScrollText,
  ShieldAlert,
  Store,
  Trophy,
  Users,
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
import {
  BOS_DEFAULT_SETTINGS,
  computeTileRent,
  ownsFullDistrict,
  sanitizeBosKakiLimaSettings,
} from '@/lib/games/bos-kaki-lima/engine';
import type {
  BosKakiLimaState,
  ChatMessage,
  PresenceEntry,
  RoomDoc,
  RoomPlayerDoc,
} from '@/lib/games/types';
import {
  chooseBosKakiLimaSakti,
  decideBosKakiLimaTile,
  leaveRoom,
  manageBosKakiLimaProperty,
  resolveBosKakiLimaDetention,
  returnBosKakiLimaToLobby,
  rollBosKakiLimaDice,
  startBosKakiLimaRound,
  submitBosKakiLimaAuctionBid,
  submitBosKakiLimaSaktiBid,
} from '@/lib/platform/room-service';
import { BOS_PAWNS } from '@/lib/games/bos-kaki-lima/pawns';
import { RoomChatPanel } from '../spyfall/RoomChatPanel';
import { BosFullBoardViewport } from './BosFullBoardViewport';
import { BosHeroPawn } from './BosHeroPawn';
import { BosKakiLimaLobbySettings } from './BosKakiLimaLobbySettings';
import { BosKakiLimaPlayersPanel } from './BosKakiLimaPlayersPanel';

interface BosKakiLimaRoomViewProps {
  room: RoomDoc;
  players: RoomPlayerDoc[];
  messages: ChatMessage[];
  presence: Record<string, PresenceEntry>;
  myUid: string;
  myName: string;
  deviceUid?: string;
  deviceName?: string;
  onBeforeLeave: () => void;
  onExitToHub: () => void;
}

type MobileTab = 'papan' | 'pemain' | 'obrolan';
type DesktopRailTab = 'pemain' | 'log' | 'obrolan';

export function BosKakiLimaRoomView({
  room,
  players,
  messages,
  myUid,
  myName,
  deviceUid,
  deviceName,
  onBeforeLeave,
  onExitToHub,
}: BosKakiLimaRoomViewProps) {
  const actualDeviceUid = deviceUid ?? myUid;
  const actualDeviceName = deviceName ?? myName;
  const isHost = room.hostUid === actualDeviceUid;

  const [mobileTab, setMobileTab] = useState<MobileTab>('papan');
  const [desktopRailTab, setDesktopRailTab] = useState<DesktopRailTab>('pemain');
  const [selectedTileIndex, setSelectedTileIndex] = useState<number | null>(null);
  const [customBidInput, setCustomBidInput] = useState<string>('');
  const [guideOpen, setGuideOpen] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const bos = room.bosKakiLimaState ?? null;
  const lobbySettings = sanitizeBosKakiLimaSettings(
    room.bosKakiLimaSettings ?? BOS_DEFAULT_SETTINGS,
  );
  const activePlayers = players.filter((p) => !p.isBrb);
  const activeCount = activePlayers.length;

  const myRoomPlayer = players.find((p) => p.uid === myUid) ?? null;
  const myPlayer = bos?.playersByUid[myUid] ?? null;
  const isMyTurn = Boolean(
    room.status === 'playing' && bos && bos.currentTurnUid === myUid && bos.phase !== 'GAME_OVER',
  );

  const ownedTurnCoSeat = useMemo(() => {
    if (!bos || room.status !== 'playing' || bos.currentTurnUid === myUid) {
      return null;
    }
    return (
      players.find(
        (p) =>
          p.uid === bos.currentTurnUid &&
          (p.controllerUid ?? p.uid) === actualDeviceUid,
      ) ?? null
    );
  }, [bos, room.status, myUid, players, actualDeviceUid]);

  // Lightweight preview state for Lobby desktop inspection
  const lobbyPreviewState: BosKakiLimaState = useMemo(
    () => ({
      phase: 'ROLL',
      settings: lobbySettings,
      currentYear: 1,
      turnOrder: [],
      currentTurnIndex: 0,
      currentTurnUid: '',
      currentTurnName: 'Belum Dimulai',
      potDanaPatungan: 0,
      saktiAuctionCount: 0,
      pendingRethrow: false,
      pendingNextPlotAfterResolve: false,
      canEndTurnAfterActions: false,
      playersByUid: {},
      ownersByTile: {},
      nasibDeckIds: [],
      rejekiDeckIds: [],
      lastRoll: null,
      lastDrawnCard: null,
      pendingTilePrompt: null,
      activeAuction: null,
      pendingSaktiChoice: null,
      activeSaktiAuction: null,
      pendingDebt: null,
      winnerUids: [],
      winnerNames: [],
      winReason: null,
      eventLog: ['Papan Nusantara siap dimainkan (40 petak, 8 kawasan kuliner).'],
    }),
    [lobbySettings],
  );

  const runAction = async (fn: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Aksi gagal diproses.');
    } finally {
      setBusy(false);
    }
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(room.code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Ignore
    }
  };

  const handleCopyLink = async () => {
    try {
      const url = `${window.location.origin}?room=${room.code}`;
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // Ignore
    }
  };

  const handleLeave = async () => {
    onBeforeLeave();
    try {
      await leaveRoom({
        room,
        uid: actualDeviceUid,
        displayName: actualDeviceName,
        players,
      });
    } finally {
      onExitToHub();
    }
  };

  const effectiveSelectedTile = useMemo(() => {
    if (selectedTileIndex !== null) return selectedTileIndex;
    if (bos?.pendingTilePrompt) return bos.pendingTilePrompt.tileIndex;
    if (bos?.activeAuction) return bos.activeAuction.tileIndex;
    if (myPlayer) return myPlayer.position;
    return null;
  }, [selectedTileIndex, bos, myPlayer]);

  const inspectedTile =
    effectiveSelectedTile !== null ? BOS_BOARD_TILES[effectiveSelectedTile] ?? null : null;
  const inspectedOwnership =
    inspectedTile && bos ? bos.ownersByTile[String(inspectedTile.index)] ?? null : null;
  const inspectedOwner =
    inspectedOwnership && bos ? bos.playersByUid[inspectedOwnership.ownerUid] ?? null : null;

  const renderAuctionPanel = () => {
    if (!bos) return null;
    if (bos.phase === 'PROPERTY_AUCTION' && bos.activeAuction) {
      const auc = bos.activeAuction;
      const isEligible = auc.eligibleUids.includes(myUid);
      const hasPassed = auc.passedUids.includes(myUid);
      const isHighest = auc.highestBidderUid === myUid;
      const customVal = Number(customBidInput.replace(/[^0-9]/g, ''));

      return (
        <div className="rounded-2xl bg-[#131A24] border border-amber-400/50 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Gavel className="w-4 h-4 text-amber-400" />
              <h3 className="text-sm font-bold text-white">
                Lelang Terbuka: {auc.tileName}
              </h3>
            </div>
            <span className="font-mono-tabular text-xs font-bold text-amber-300">
              Min: {formatRupiahShort(auc.minNextBid)}
            </span>
          </div>

          <div className="rounded-xl bg-[#0B1018] border border-slate-800 px-3.5 py-2.5 flex items-center justify-between text-xs">
            <span className="text-slate-400">Tawaran Tertinggi</span>
            <span className="font-mono-tabular font-bold text-emerald-300">
              {auc.highestBidderName
                ? `${auc.highestBidderName} · ${formatRupiahFull(auc.highestBid)}`
                : 'Belum ada penawar'}
            </span>
          </div>

          {isEligible && !hasPassed ? (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2">
                {[0, 150_000, 400_000].map((extra) => {
                  const bidAmt = auc.minNextBid + extra;
                  const canAfford = Boolean(myPlayer && myPlayer.cash >= bidAmt);
                  return (
                    <button
                      key={extra}
                      type="button"
                      disabled={busy || !canAfford}
                      onClick={() =>
                        runAction(() =>
                          submitBosKakiLimaAuctionBid({
                            roomId: room.id,
                            actorUid: myUid,
                            action: 'bid',
                            amount: bidAmt,
                          }),
                        )
                      }
                      className="flex-1 min-w-[110px] min-h-[40px] px-3 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 font-bold text-xs font-mono-tabular transition-colors"
                    >
                      Bid {formatRupiahShort(bidAmt)}
                    </button>
                  );
                })}
                <button
                  type="button"
                  disabled={busy || isHighest}
                  onClick={() =>
                    runAction(() =>
                      submitBosKakiLimaAuctionBid({
                        roomId: room.id,
                        actorUid: myUid,
                        action: 'pass',
                      }),
                    )
                  }
                  className="min-h-[40px] px-4 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 font-semibold text-xs transition-colors"
                >
                  Mundur (Pass)
                </button>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder={`Nominal bebas (min ${auc.minNextBid})`}
                  value={customBidInput}
                  onChange={(e) => setCustomBidInput(e.target.value)}
                  className="flex-1 min-h-[38px] rounded-xl bg-[#0B1018] border border-slate-700 px-3 text-xs text-white focus:outline-none focus:border-amber-400"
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
                    runAction(async () => {
                      await submitBosKakiLimaAuctionBid({
                        roomId: room.id,
                        actorUid: myUid,
                        action: 'bid',
                        amount: customVal,
                      });
                      setCustomBidInput('');
                    })
                  }
                  className="min-h-[38px] px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-bold text-xs"
                >
                  Tawar
                </button>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-400">
              {hasPassed
                ? 'Kamu sudah mundur dari lelang ini. Menunggu peserta lain selesai.'
                : 'Kamu tidak ikut lelang properti ini.'}
            </p>
          )}
        </div>
      );
    }

    if (bos.phase === 'SAKTI_AUCTION' && bos.activeSaktiAuction) {
      const auc = bos.activeSaktiAuction;
      const isEligible = auc.eligibleBuyerUids.includes(myUid);
      const hasPassed = auc.passedUids.includes(myUid);
      const isHighest = auc.highestBidderUid === myUid;
      const minBid = auc.highestBid > 0 ? auc.highestBid + 100_000 : 200_000;
      const customVal = Number(customBidInput.replace(/[^0-9]/g, ''));

      return (
        <div className="rounded-2xl bg-[#131A24] border border-cyan-400/50 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Gavel className="w-4 h-4 text-cyan-400" />
              <h3 className="text-sm font-bold text-white">
                Bid War Kartu Sakti: {auc.card.title}
              </h3>
            </div>
            <span className="font-mono-tabular text-xs font-bold text-rose-300">
              Pajak {auc.taxRatePercent}% → Dana Patungan
            </span>
          </div>

          <p className="text-xs text-slate-300 leading-relaxed">
            Penjual: <strong>{auc.sellerName}</strong>. Pemain yang sudah memegang 1 Kartu Sakti tidak boleh menawar.{' '}
            {auc.taxRatePercent}% harga jual masuk ke Dana Patungan!
          </p>

          <div className="rounded-xl bg-[#0B1018] border border-slate-800 px-3.5 py-2.5 flex items-center justify-between text-xs">
            <span className="text-slate-400">Tawaran Tertinggi</span>
            <span className="font-mono-tabular font-bold text-cyan-300">
              {auc.highestBidderName
                ? `${auc.highestBidderName} · ${formatRupiahFull(auc.highestBid)}`
                : `Belum ada (Mulai ${formatRupiahShort(minBid)})`}
            </span>
          </div>

          {isEligible && !hasPassed ? (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2">
                {[0, 200_000].map((extra) => {
                  const bidAmt = minBid + extra;
                  const canAfford = Boolean(myPlayer && myPlayer.cash >= bidAmt);
                  return (
                    <button
                      key={extra}
                      type="button"
                      disabled={busy || !canAfford}
                      onClick={() =>
                        runAction(() =>
                          submitBosKakiLimaSaktiBid({
                            roomId: room.id,
                            actorUid: myUid,
                            action: 'bid',
                            amount: bidAmt,
                          }),
                        )
                      }
                      className="flex-1 min-w-[120px] min-h-[40px] px-3 rounded-xl bg-cyan-400 hover:bg-cyan-300 disabled:opacity-40 text-slate-950 font-bold text-xs font-mono-tabular transition-colors"
                    >
                      Bid {formatRupiahShort(bidAmt)}
                    </button>
                  );
                })}
                <button
                  type="button"
                  disabled={busy || isHighest}
                  onClick={() =>
                    runAction(() =>
                      submitBosKakiLimaSaktiBid({
                        roomId: room.id,
                        actorUid: myUid,
                        action: 'pass',
                      }),
                    )
                  }
                  className="min-h-[40px] px-4 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 font-semibold text-xs"
                >
                  Pass
                </button>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder={`Nominal bid (min ${minBid})`}
                  value={customBidInput}
                  onChange={(e) => setCustomBidInput(e.target.value)}
                  className="flex-1 min-h-[38px] rounded-xl bg-[#0B1018] border border-slate-700 px-3 text-xs text-white focus:outline-none focus:border-cyan-400"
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
                    runAction(async () => {
                      await submitBosKakiLimaSaktiBid({
                        roomId: room.id,
                        actorUid: myUid,
                        action: 'bid',
                        amount: customVal,
                      });
                      setCustomBidInput('');
                    })
                  }
                  className="min-h-[38px] px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-bold text-xs"
                >
                  Tawar
                </button>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-400">
              {myUid === auc.sellerUid
                ? 'Menunggu penawar dari pemain lain...'
                : myPlayer?.kartuSakti
                  ? 'Kamu sudah memiliki 1 Kartu Sakti (batas maksimal 1), sehingga tidak dapat menawar.'
                  : hasPassed
                    ? 'Kamu sudah lewat di Bid War ini.'
                    : 'Tidak memenuhi syarat menawar.'}
            </p>
          )}
        </div>
      );
    }

    return null;
  };

  return (
    <div className="min-h-screen bg-[#0B1018] text-slate-100 flex flex-col">
      {/* Slim Game Header */}
      <header className="bg-[#0B1018] border-b border-slate-800/80">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-6 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <p className="text-xs sm:text-sm font-bold text-white truncate">
              <span className="text-amber-400">Bos Kaki Lima</span>
              <span className="text-slate-500 mx-1.5">·</span>
              <span className="text-slate-200">
                {bos ? `Tahun ${bos.currentYear}` : 'Lobi Nusantara'}
              </span>
            </p>
            <button
              type="button"
              onClick={handleCopyCode}
              title="Salin Kode Ruang"
              className="min-h-[32px] px-2 rounded-lg bg-[#131A24] border border-slate-800 hover:border-slate-600 text-[11px] text-slate-300 inline-flex items-center gap-1 shrink-0 transition-colors"
            >
              {copiedCode ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span className="font-mono-tabular font-bold">{room.code}</span>
            </button>
            <button
              type="button"
              onClick={handleCopyLink}
              className="hidden sm:inline-flex min-h-[32px] px-2.5 rounded-lg bg-[#131A24] border border-slate-800 hover:border-slate-600 text-[11px] text-slate-300 items-center gap-1 shrink-0 transition-colors"
            >
              {copiedLink ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedLink ? 'Tautan Disalin' : 'Salin Link'}</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setGuideOpen((v) => !v)}
              className="min-h-[36px] px-2.5 rounded-lg bg-[#131A24] border border-slate-800 hover:border-amber-400/60 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">Panduan & Aturan</span>
              <span className="sm:hidden">Aturan</span>
              {guideOpen ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={handleLeave}
              className="min-h-[36px] px-2.5 rounded-lg bg-slate-800/90 hover:bg-rose-600/20 border border-slate-700 hover:border-rose-500/40 text-xs font-semibold text-slate-200 hover:text-rose-200 inline-flex items-center gap-1.5 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>
      </header>

      {/* Expandable Guide Drawer */}
      {guideOpen && (
        <div className="border-b border-slate-800 bg-[#111824]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-slate-300 leading-relaxed">
            <div className="space-y-1">
              <p className="font-bold text-amber-300">Dadu Batang & Dadu Spesial</p>
              <p>
                Setiap giliran dihitung 1 Tahun. Jika Dadu Spesial 6-sisi aktif (Rethrow, Next Plot, Stop Move, Multiplier, +3, -3), seluruh aturan angka kembar dibatalkan termasuk opsi Cari Kembar di tahanan.
              </p>
            </div>
            <div className="space-y-1">
              <p className="font-bold text-rose-300">Satpol-PP (#31) & Lapas (#11)</p>
              <p>
                Mendarat di #11 aman (sekadar menengok). Penahanan Satpol-PP hanya 1 Tahun (pelanggaran ke-4 otomatis masuk Lapas 3 Tahun). Kartu Sakti hanya bisa dipakai di Lapas (#11), dan Cucu Presiden memberi kebal pasif Satpol-PP!
              </p>
            </div>
            <div className="space-y-1">
              <p className="font-bold text-emerald-300">Dana Patungan & Pajak Penghasilan</p>
              <p>
                Semua denda, Kena Palak, pajak 5% penghasilan 1 Tahun, serta pajak Bid War Kartu Sakti terkumpul di Monas (#21). Pot baru bisa diklaim setelah seluruh 22 lapak dimiliki (4 Hub Transport tidak dihitung).
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Mobile 3-Tab Bar */}
      <div className="lg:hidden border-b border-slate-800 bg-[#0D131E] px-3 py-1.5 grid grid-cols-3 gap-1.5">
        {(
          [
            {
              id: 'papan',
              label: room.status === 'lobby' ? 'Lobi & Aturan' : 'Papan & Aksi',
              icon: Dices,
            },
            { id: 'pemain', label: `Pemain (${players.length})`, icon: Users },
            { id: 'obrolan', label: 'Obrolan', icon: MessageSquare },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = mobileTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMobileTab(tab.id)}
              className={`min-h-[38px] rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                active
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-[#131A24] text-slate-300 border border-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main Content */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-2 sm:px-6 py-3 sm:py-5">
        {error && (
          <div className="mb-3 rounded-xl bg-rose-500/15 border border-rose-500/40 px-4 py-2.5 text-xs sm:text-sm text-rose-200">
            {error}
          </div>
        )}

        {ownedTurnCoSeat && (
          <div className="mb-3 rounded-xl bg-cyan-500/15 border border-cyan-400/50 px-4 py-2.5 text-xs sm:text-sm text-cyan-100 flex items-center justify-between gap-2">
            <span>
              Sekarang giliran kursi Numpang milikmu:{' '}
              <strong className="text-white">{ownedTurnCoSeat.displayName}</strong>. Ganti kursi di bar atas untuk bermain!
            </span>
          </div>
        )}

        {/* LOBBY STATE */}
        {room.status === 'lobby' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div
              className={`lg:col-span-8 space-y-4 ${
                mobileTab !== 'papan' ? 'hidden lg:block' : ''
              }`}
            >
              <div className="bg-[#131A24] border border-amber-500/35 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-bold text-white truncate">
                    Siap Buka Lapak di Papan Nusantara?
                  </h2>
                  <p className="text-xs text-slate-400">
                    {activeCount < 2
                      ? 'Minimal 2 pemain aktif (tidak BRB) untuk memulai.'
                      : activeCount > 8
                        ? 'Maksimal 8 pemain aktif (tandai beberapa pemain BRB terlebih dahulu).'
                        : `${activeCount} Bos siap bersaing mengumpulkan kekayaan!`}
                  </p>
                </div>

                {isHost ? (
                  <button
                    type="button"
                    disabled={busy || activeCount < 2 || activeCount > 8}
                    onClick={() => runAction(() => startBosKakiLimaRound({ roomId: room.id }))}
                    className="min-h-[44px] px-5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-45 text-slate-950 font-black text-sm inline-flex items-center justify-center gap-2 shrink-0 transition-colors"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Mulai Bos Kaki Lima</span>
                  </button>
                ) : (
                  <span className="text-xs font-semibold text-amber-300">
                    Menunggu Host memulai...
                  </span>
                )}
              </div>

              <BosKakiLimaLobbySettings
                roomId={room.id}
                isHost={isHost}
                myUid={myUid}
                myName={myRoomPlayer?.displayName ?? myName}
                myAvatarColor={myRoomPlayer?.avatarColor ?? '#F59E0B'}
                settings={room.bosKakiLimaSettings}
              />

              <div className="hidden lg:block">
                <BosFullBoardViewport
                  state={lobbyPreviewState}
                  selectedTileIndex={selectedTileIndex}
                  onSelectTile={setSelectedTileIndex}
                  stageMode
                />
              </div>
            </div>

            <aside className="lg:col-span-4 space-y-4">
              <div className={mobileTab !== 'pemain' ? 'hidden lg:block' : ''}>
                <div className="rounded-2xl bg-[#131A24] border border-slate-800 p-4 space-y-2.5">
                  <h3 className="text-xs font-bold text-slate-400">
                    Daftar Pemain ({players.length}/8 Aktif)
                  </h3>
                  <div className="space-y-2">
                    {players.map((p) => {
                      const picked = lobbySettings.pawnSelectionByUid?.[p.uid] ?? 'acak';
                      const pawnLabel =
                        picked === 'acak' ? 'Pion Acak' : BOS_PAWNS[picked]?.name ?? 'Pion Acak';
                      return (
                        <div
                          key={p.uid}
                          className={`rounded-xl border px-3 py-2 flex items-center justify-between text-xs ${
                            p.isBrb
                              ? 'bg-[#0B1018]/60 border-amber-500/30 opacity-65'
                              : 'bg-[#0B1018] border-slate-800'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {picked !== 'acak' ? (
                              <BosHeroPawn
                                pawnId={picked}
                                displayName={p.displayName}
                                avatarColor={p.avatarColor}
                                size="xs"
                                showInitialBadge={false}
                              />
                            ) : (
                              <span
                                style={{ backgroundColor: p.avatarColor }}
                                className="w-3.5 h-3.5 rounded-full shrink-0 border border-white/50"
                              />
                            )}
                            <div className="min-w-0">
                              <span className="font-bold text-white truncate block">
                                {p.displayName}
                              </span>
                              <span className="text-[10px] text-slate-400 truncate block">
                                {pawnLabel}
                              </span>
                            </div>
                          </div>
                          <span className="text-slate-400 shrink-0">
                            {p.isBrb ? 'BRB' : p.isHost ? 'Host' : 'Siap'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className={mobileTab !== 'obrolan' ? 'hidden lg:block' : ''}>
                <RoomChatPanel
                  roomId={room.id}
                  myUid={actualDeviceUid}
                  myName={actualDeviceName}
                  messages={messages}
                />
              </div>
            </aside>
          </div>
        )}

        {/* PLAYING / ROUND_END VIEW */}
        {room.status !== 'lobby' && bos && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Board & Action Dock */}
            <div
              className={`lg:col-span-8 space-y-4 ${
                mobileTab !== 'papan' ? 'hidden lg:block' : ''
              }`}
            >
              {/* GAME OVER BANNER */}
              {bos.phase === 'GAME_OVER' && (
                <div className="rounded-2xl bg-gradient-to-br from-amber-500/20 via-[#131A24] to-[#131A24] border border-amber-400/60 p-5 space-y-3">
                  <div className="flex items-center gap-2 text-amber-300 text-xs font-bold">
                    <Trophy className="w-4 h-4" />
                    <span>Permainan Selesai · Tahun {bos.currentYear}</span>
                  </div>
                  <h2 className="text-2xl font-black text-white">
                    Juara: {bos.winnerNames.join(' & ')}!
                  </h2>
                  {bos.winReason && (
                    <p className="text-sm text-slate-300 leading-relaxed">{bos.winReason}</p>
                  )}
                  {isHost && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        runAction(() => returnBosKakiLimaToLobby({ roomId: room.id }))
                      }
                      className="min-h-[44px] px-5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm inline-flex items-center gap-2 transition-colors"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Kembali ke Lobi</span>
                    </button>
                  )}
                </div>
              )}

              {/* Full Interactive Spacious 2D/3D Board with In-Board Dice Arena */}
              <BosFullBoardViewport
                state={bos}
                selectedTileIndex={effectiveSelectedTile}
                onSelectTile={(idx) => setSelectedTileIndex(idx)}
                isMyTurn={isMyTurn}
                rollBusy={busy}
                myTahananRumahYears={myPlayer?.tahananRumahYears ?? 0}
                onRollDice={() =>
                  void runAction(() =>
                    rollBosKakiLimaDice({ roomId: room.id, actorUid: myUid }),
                  )
                }
              />

              {/* Turn Decision & Prompt Dock (Dice throw renders inside the board center) */}
              <div className="rounded-xl bg-[#0D141F] border border-slate-800/90 p-3.5 flex flex-col justify-between gap-3">
                {bos.phase === 'ROLL' && (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-0.5 min-w-0">
                      <p className="text-xs font-bold text-amber-400">
                        {bos.pendingRethrow
                          ? `Lempar Ulang! · ${bos.currentTurnName}`
                          : `Giliran: ${bos.currentTurnName}`}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {isMyTurn
                          ? 'Ketuk tombol di tengah papan Monas (atau di samping) untuk melempar dadu ke meja.'
                          : `Menunggu ${bos.currentTurnName} melempar dadu di papan...`}
                      </p>
                      {bos.lastRoll?.summary && (
                        <p className="text-[11px] text-slate-300">{bos.lastRoll.summary}</p>
                      )}
                    </div>
                    {isMyTurn && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          runAction(() =>
                            rollBosKakiLimaDice({ roomId: room.id, actorUid: myUid }),
                          )
                        }
                        className="min-h-[42px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-45 text-slate-950 font-black text-xs inline-flex items-center justify-center gap-2 shrink-0 transition-colors"
                      >
                        <Dices className="w-4 h-4" />
                        <span>{bos.pendingRethrow ? 'Lempar Ulang' : 'Lempar Dadu'}</span>
                      </button>
                    )}
                  </div>
                )}

                  {bos.phase === 'LANDED_DECISION' && bos.pendingTilePrompt && (() => {
                    const prompt = bos.pendingTilePrompt;
                    const tile = BOS_BOARD_TILES[prompt.tileIndex];
                    const canAfford = Boolean(myPlayer && myPlayer.cash >= prompt.price);
                    return (
                      <div className="space-y-2.5">
                        <div>
                          <p className="text-xs font-bold text-emerald-300">
                            Lapak Tersedia: #{tile.number} {tile.name}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            Harga: <strong className="text-white font-mono-tabular">{formatRupiahFull(prompt.price)}</strong> · Dasar sewa {formatRupiahShort(tile.baseRent ?? 0)}
                          </p>
                        </div>
                        {isMyTurn ? (
                          <div className="flex gap-2">
                            <button
                              type="button"
                              disabled={busy || !canAfford}
                              onClick={() =>
                                runAction(() =>
                                  decideBosKakiLimaTile({
                                    roomId: room.id,
                                    actorUid: myUid,
                                    decision: 'buy',
                                  }),
                                )
                              }
                              className="flex-1 min-h-[42px] px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-bold text-xs"
                            >
                              Beli Lapak
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                runAction(() =>
                                  decideBosKakiLimaTile({
                                    roomId: room.id,
                                    actorUid: myUid,
                                    decision: 'auction',
                                  }),
                                )
                              }
                              className="min-h-[42px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs"
                            >
                              Lelang
                            </button>
                          </div>
                        ) : (
                          <p className="text-xs text-slate-400">
                            Menunggu {bos.currentTurnName} memutuskan...
                          </p>
                        )}
                      </div>
                    );
                  })()}

                  {bos.phase === 'DETENTION_CHOICE' && (() => {
                    const detained = bos.playersByUid[bos.currentTurnUid];
                    const det = detained?.detention;
                    const fine = det?.type === 'lapas' ? BOS_LAPAS_BAIL : BOS_SATPOL_FINE;
                    const canPay = Boolean(detained && detained.cash >= fine);
                    const doubleAllowed =
                      !bos.settings.enableSpecialDice && bos.settings.diceCount === 2;
                    return (
                      <div className="space-y-2.5">
                        <div className="flex items-start gap-2">
                          <Lock className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                          <div>
                            <p className="text-xs font-bold text-rose-300">
                              {det?.type === 'lapas'
                                ? `Ditahan di Lapas (#11) · Sisa ${det.yearsRemaining} Tahun`
                                : `Ketangkep Satpol-PP (#31) · Sisa ${det?.yearsRemaining ?? 1} Tahun`}
                            </p>
                            <p className="text-[11px] text-slate-400">
                              {det?.type === 'lapas'
                                ? 'Pilih Lewati Tahun gratis, Bayar Tebusan, atau pakai Kartu Sakti.'
                                : 'Ketangkep Satpol-PP berlangsung 1 Tahun (Kartu Sakti hanya berlaku di Lapas).'}
                            </p>
                          </div>
                        </div>

                        {isMyTurn ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                runAction(() =>
                                  resolveBosKakiLimaDetention({
                                    roomId: room.id,
                                    actorUid: myUid,
                                    choice: 'skip_year',
                                  }),
                                )
                              }
                              className="min-h-[38px] px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white"
                            >
                              Lewati Tahun (Gratis)
                            </button>
                            <button
                              type="button"
                              disabled={busy || !canPay}
                              onClick={() =>
                                runAction(() =>
                                  resolveBosKakiLimaDetention({
                                    roomId: room.id,
                                    actorUid: myUid,
                                    choice: 'pay_fine',
                                  }),
                                )
                              }
                              className="min-h-[38px] px-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-xs font-bold text-slate-950"
                            >
                              Bayar {formatRupiahShort(fine)}
                            </button>
                            <button
                              type="button"
                              disabled={busy || !doubleAllowed}
                              title={
                                doubleAllowed
                                  ? 'Lempar dadu cari kembar'
                                  : 'Tidak tersedia saat Dadu Spesial aktif / hanya 1 dadu'
                              }
                              onClick={() =>
                                runAction(() =>
                                  resolveBosKakiLimaDetention({
                                    roomId: room.id,
                                    actorUid: myUid,
                                    choice: 'try_double',
                                  }),
                                )
                              }
                              className="sm:col-span-2 min-h-[36px] px-2.5 rounded-lg bg-indigo-500/20 border border-indigo-400/50 hover:bg-indigo-500/30 disabled:opacity-35 text-xs font-semibold text-indigo-200"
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
                                  runAction(() =>
                                    resolveBosKakiLimaDetention({
                                      roomId: room.id,
                                      actorUid: myUid,
                                      choice:
                                        detained.kartuSakti?.type === 'cucu_presiden'
                                          ? 'use_cucu_presiden'
                                          : 'use_tahanan_rumah',
                                    }),
                                  )
                                }
                                className="sm:col-span-2 min-h-[40px] px-3 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-xs"
                              >
                                {detained.kartuSakti.type === 'cucu_presiden'
                                  ? 'Pakai Kartu Sakti: Cucu Presiden (Keluar Gratis)'
                                  : 'Pakai Kartu Sakti: Tahanan Rumah (Keluar Bersyarat)'}
                              </button>
                            )}
                          </div>
                        ) : (
                          <p className="text-xs text-slate-400">
                            Menunggu {bos.currentTurnName} menentukan pilihan tahanan...
                          </p>
                        )}
                      </div>
                    );
                  })()}

                  {bos.phase === 'SAKTI_CHOICE' && bos.pendingSaktiChoice && (
                    <div className="space-y-2.5">
                      <p className="text-xs font-bold text-cyan-300">
                        Maksimal 1 Kartu Sakti! Pilih kartu yang dipertahankan:
                      </p>
                      {bos.pendingSaktiChoice.actorUid === myUid ? (
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              runAction(() =>
                                chooseBosKakiLimaSakti({
                                  roomId: room.id,
                                  actorUid: myUid,
                                  keep: 'existing',
                                }),
                              )
                            }
                            className="p-2.5 rounded-xl bg-cyan-500/20 border border-cyan-400/60 hover:bg-cyan-500/30 text-left text-xs"
                          >
                            <div className="font-bold text-white">
                              Simpan: {bos.pendingSaktiChoice.existingCard.title}
                            </div>
                            <div className="text-[10px] text-slate-300 mt-0.5">
                              Lelang kartu baru
                            </div>
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              runAction(() =>
                                chooseBosKakiLimaSakti({
                                  roomId: room.id,
                                  actorUid: myUid,
                                  keep: 'drawn',
                                }),
                              )
                            }
                            className="p-2.5 rounded-xl bg-amber-500/20 border border-amber-400/60 hover:bg-amber-500/30 text-left text-xs"
                          >
                            <div className="font-bold text-white">
                              Simpan: {bos.pendingSaktiChoice.drawnCard.title}
                            </div>
                            <div className="text-[10px] text-slate-300 mt-0.5">
                              Lelang kartu lama
                            </div>
                          </button>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400">
                          Menunggu {bos.currentTurnName} memilih 1 Kartu Sakti...
                        </p>
                      )}
                    </div>
                  )}

                  {bos.phase === 'BANKRUPTCY_RECOVERY' && bos.pendingDebt && (() => {
                    const debt = bos.pendingDebt;
                    const debtor = bos.playersByUid[debt.debtorUid];
                    const canSettle = Boolean(debtor && debtor.cash >= debt.amount);
                    return (
                      <div className="space-y-2.5">
                        <div className="flex items-start gap-2">
                          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                          <div>
                            <p className="text-xs font-bold text-rose-300">
                              Kekurangan Dana: {formatRupiahFull(debt.amount)}
                            </p>
                            <p className="text-[11px] text-slate-400">
                              {debt.reason}. Klik lapak milikmu di papan untuk jual bangunan atau gadai.
                            </p>
                          </div>
                        </div>
                        {debt.debtorUid === myUid ? (
                          <div className="flex gap-2">
                            <button
                              type="button"
                              disabled={busy || !canSettle}
                              onClick={() =>
                                runAction(() =>
                                  manageBosKakiLimaProperty({
                                    roomId: room.id,
                                    actorUid: myUid,
                                    op: 'settle_debt',
                                  }),
                                )
                              }
                              className="flex-1 min-h-[40px] px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-bold text-xs"
                            >
                              Lunasi Tagihan
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                runAction(() =>
                                  manageBosKakiLimaProperty({
                                    roomId: room.id,
                                    actorUid: myUid,
                                    op: 'declare_bankrupt',
                                  }),
                                )
                              }
                              className="min-h-[40px] px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs"
                            >
                              Bangkrut
                            </button>
                          </div>
                        ) : (
                          <p className="text-xs text-slate-400">
                            Menunggu {debtor?.displayName} melunasi hutang...
                          </p>
                        )}
                      </div>
                    );
                  })()}

                  {(bos.phase === 'PROPERTY_AUCTION' || bos.phase === 'SAKTI_AUCTION') && (
                    <p className="text-xs text-slate-300">
                      Sesi lelang terbuka sedang berlangsung di panel bawah papan.
                    </p>
                  )}

                  {bos.phase === 'GAME_OVER' && (
                    <p className="text-xs text-amber-300 font-semibold">
                      Pertandingan selesai! Lihat klasemen pemenang di atas.
                    </p>
                  )}
              </div>

              {/* Active Auctions Panel */}
              {renderAuctionPanel()}

              {/* Last Drawn Scene Card Toast */}
              {bos.lastDrawnCard && (
                <div className="rounded-2xl bg-[#131A24] border border-violet-500/40 p-4 space-y-1">
                  <p className="text-[11px] font-bold text-violet-300">
                    {bos.lastDrawnCard.deck === 'nasib' ? 'Kartu Nasib' : 'Kartu Rejeki'}
                  </p>
                  <p className="text-sm font-bold text-white">{bos.lastDrawnCard.title}</p>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {bos.lastDrawnCard.description}
                  </p>
                </div>
              )}

              {/* Selected Tile Inspector & Management Controls */}
              {inspectedTile && (
                <div className="rounded-2xl bg-[#131A24] border border-slate-800 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      {inspectedTile.district && (
                        <span
                          style={{
                            backgroundColor: BOS_DISTRICT_META[inspectedTile.district].headerBg,
                          }}
                          className="w-3.5 h-3.5 rounded shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-white truncate">
                          #{inspectedTile.number} {inspectedTile.name}
                        </h3>
                        <p className="text-[11px] text-slate-400">
                          {inspectedTile.city}
                          {inspectedTile.districtLabel
                            ? ` · Kawasan ${inspectedTile.districtLabel}`
                            : ''}
                        </p>
                      </div>
                    </div>

                    {inspectedOwner ? (
                      <span className="text-xs font-semibold text-amber-300">
                        Milik: {inspectedOwner.displayName}
                        {inspectedOwnership?.mortgaged ? ' (Digadai)' : ''}
                      </span>
                    ) : inspectedTile.price ? (
                      <span className="font-mono-tabular text-xs font-bold text-emerald-300">
                        Belum Dimiliki · {formatRupiahFull(inspectedTile.price)}
                      </span>
                    ) : null}
                  </div>

                  {(inspectedTile.kind === 'stall' || inspectedTile.kind === 'transport') && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                      <div className="rounded-xl bg-[#0B1018] border border-slate-800 p-2.5">
                        <span className="text-slate-400 block text-[10px]">Harga Beli</span>
                        <span className="font-mono-tabular font-bold text-white">
                          {formatRupiahShort(inspectedTile.price ?? 0)}
                        </span>
                      </div>
                      <div className="rounded-xl bg-[#0B1018] border border-slate-800 p-2.5">
                        <span className="text-slate-400 block text-[10px]">Beli Jajanan Saat Ini</span>
                        <span className="font-mono-tabular font-bold text-amber-300">
                          {inspectedOwnership
                            ? formatRupiahShort(
                                computeTileRent(inspectedTile.index, bos.ownersByTile),
                              )
                            : formatRupiahShort(inspectedTile.baseRent ?? 0)}
                        </span>
                      </div>
                      {inspectedTile.upgradeCost && (
                        <div className="rounded-xl bg-[#0B1018] border border-slate-800 p-2.5">
                          <span className="text-slate-400 block text-[10px]">Biaya Upgrade</span>
                          <span className="font-mono-tabular font-bold text-cyan-300">
                            {formatRupiahShort(inspectedTile.upgradeCost)}
                          </span>
                        </div>
                      )}
                      <div className="rounded-xl bg-[#0B1018] border border-slate-800 p-2.5">
                        <span className="text-slate-400 block text-[10px]">Tingkat Lapak</span>
                        <span className="font-semibold text-slate-200">
                          {inspectedOwnership
                            ? inspectedTile.kind === 'transport'
                              ? 'Hub Transport'
                              : BOS_UPGRADE_LABELS[inspectedOwnership.level]
                            : 'Kosong'}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Owner Management Actions */}
                  {inspectedOwnership &&
                    inspectedOwnership.ownerUid === myUid &&
                    myPlayer &&
                    !myPlayer.isBankrupt &&
                    bos.phase !== 'GAME_OVER' && (() => {
                      const hasDistrict = Boolean(
                        inspectedTile.district &&
                          ownsFullDistrict(bos.ownersByTile, myUid, inspectedTile.district),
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
                        <div className="flex flex-wrap gap-2 pt-1">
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
                                runAction(() =>
                                  manageBosKakiLimaProperty({
                                    roomId: room.id,
                                    actorUid: myUid,
                                    op: 'upgrade',
                                    tileIndex: inspectedTile.index,
                                  }),
                                )
                              }
                              className="min-h-[38px] px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5"
                            >
                              <ArrowUpCircle className="w-3.5 h-3.5" />
                              <span>
                                Upgrade ({formatRupiahShort(upgradeCost)})
                              </span>
                            </button>
                          )}

                          {inspectedOwnership.level > 0 && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                runAction(() =>
                                  manageBosKakiLimaProperty({
                                    roomId: room.id,
                                    actorUid: myUid,
                                    op: 'downgrade',
                                    tileIndex: inspectedTile.index,
                                  }),
                                )
                              }
                              className="min-h-[38px] px-3 rounded-xl bg-amber-500/20 border border-amber-400/50 hover:bg-amber-500/30 text-amber-200 font-semibold text-xs inline-flex items-center gap-1.5"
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
                                runAction(() =>
                                  manageBosKakiLimaProperty({
                                    roomId: room.id,
                                    actorUid: myUid,
                                    op: 'mortgage',
                                    tileIndex: inspectedTile.index,
                                  }),
                                )
                              }
                              className="min-h-[38px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 font-semibold text-xs inline-flex items-center gap-1.5"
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
                                runAction(() =>
                                  manageBosKakiLimaProperty({
                                    roomId: room.id,
                                    actorUid: myUid,
                                    op: 'unmortgage',
                                    tileIndex: inspectedTile.index,
                                  }),
                                )
                              }
                              className="min-h-[38px] px-3 rounded-xl bg-cyan-500/20 border border-cyan-400/50 hover:bg-cyan-500/30 disabled:opacity-40 text-cyan-200 font-semibold text-xs inline-flex items-center gap-1.5"
                            >
                              <Coins className="w-3.5 h-3.5" />
                              <span>Tebus Gadai ({formatRupiahShort(redeemCost)})</span>
                            </button>
                          )}
                        </div>
                      );
                    })()}
                </div>
              )}
            </div>

            {/* Right Rail (Desktop Tabs + Mobile Tab Sections) */}
            <aside className="lg:col-span-4 space-y-4">
              {/* Desktop Rail Tabs */}
              <div className="hidden lg:grid grid-cols-3 gap-1.5 bg-[#131A24] border border-slate-800 rounded-xl p-1.5">
                {(
                  [
                    { id: 'pemain', label: 'Pemain', icon: Users },
                    { id: 'log', label: 'Catatan', icon: ScrollText },
                    { id: 'obrolan', label: 'Obrolan', icon: MessageSquare },
                  ] as const
                ).map((t) => {
                  const Icon = t.icon;
                  const active = desktopRailTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setDesktopRailTab(t.id)}
                      className={`min-h-[36px] rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                        active
                          ? 'bg-amber-400 text-slate-950'
                          : 'text-slate-300 hover:bg-slate-800/70'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Players Tab */}
              <div
                className={`${mobileTab === 'pemain' ? 'block' : 'hidden'} ${
                  desktopRailTab === 'pemain' ? 'lg:block' : 'lg:hidden'
                }`}
              >
                <div className="rounded-2xl bg-[#131A24] border border-slate-800 p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-400">
                      Klasemen Bos ({bos.turnOrder.length})
                    </span>
                    <span className="font-mono-tabular text-amber-300 font-semibold">
                      Pot: {formatRupiahShort(bos.potDanaPatungan)}
                    </span>
                  </div>
                  <BosKakiLimaPlayersPanel
                    state={bos}
                    roomPlayers={players}
                    myUid={myUid}
                  />
                </div>
              </div>

              {/* Event Log Tab */}
              <div
                className={`hidden ${
                  desktopRailTab === 'log' ? 'lg:block' : 'lg:hidden'
                }`}
              >
                <div className="rounded-2xl bg-[#131A24] border border-slate-800 p-4 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-400">
                    <Store className="w-3.5 h-3.5 text-amber-400" />
                    <span>Log Kejadian Nusantara</span>
                  </div>
                  <ul className="space-y-2 text-xs text-slate-300 max-h-[420px] overflow-y-auto pr-1">
                    {bos.eventLog.map((line, i) => (
                      <li
                        key={i}
                        className={`rounded-lg p-2.5 border ${
                          i === 0
                            ? 'bg-amber-500/10 border-amber-400/40 text-white font-semibold'
                            : 'bg-[#0B1018] border-slate-800/80 text-slate-400'
                        }`}
                      >
                        {line}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Chat Tab */}
              <div
                className={`${mobileTab === 'obrolan' ? 'block' : 'hidden'} ${
                  desktopRailTab === 'obrolan' ? 'lg:block' : 'lg:hidden'
                }`}
              >
                <RoomChatPanel
                  roomId={room.id}
                  myUid={actualDeviceUid}
                  myName={actualDeviceName}
                  messages={messages}
                />
              </div>

              {/* Quick Summary Card (always helpful on desktop under rail) */}
              <div className="hidden lg:block rounded-2xl bg-[#131A24] border border-slate-800 p-4 space-y-2 text-xs text-slate-400">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-slate-200 font-semibold">
                    <Building2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Syarat Menang</span>
                  </span>
                  <span className="font-semibold text-amber-300">
                    {bos.settings.winCondition === 'last_standing'
                      ? 'Last Standing'
                      : bos.settings.winCondition === 'year_cap'
                        ? `Batas ${bos.settings.yearCapLimit} Tahun`
                        : `Target ${formatRupiahShort(bos.settings.targetWealthAmount)}`}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-slate-200 font-semibold">
                    <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
                    <span>Pajak Lelang Sakti</span>
                  </span>
                  <span className="font-mono-tabular text-slate-300">
                    {bos.settings.saktiTaxMode === 'progressive'
                      ? `Progresif (${bos.settings.saktiBaseTaxPercent}% + 5% × ${bos.saktiAuctionCount})`
                      : `Tetap ${bos.settings.saktiBaseTaxPercent}%`}
                  </span>
                </div>
              </div>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}
