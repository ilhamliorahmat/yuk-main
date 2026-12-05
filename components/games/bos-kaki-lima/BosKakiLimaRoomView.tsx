'use client';

import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Building2,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Dices,
  LogOut,
  MessageSquare,
  Play,
  ScrollText,
  ShieldAlert,
  Store,
  Users,
} from 'lucide-react';
import { formatRupiahShort } from '@/lib/games/bos-kaki-lima/board';
import {
  BOS_DEFAULT_SETTINGS,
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
  leaveRoom,
  rollBosKakiLimaDice,
  startBosKakiLimaRound,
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

  const ownedTradeCoSeat = useMemo(() => {
    const trade = bos?.pendingTrade;
    if (!bos || !trade || room.status !== 'playing' || trade.targetUid === myUid) {
      return null;
    }
    return (
      players.find(
        (p) =>
          p.uid === trade.targetUid &&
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

  return (
    <div className="min-h-screen bg-[#F5EDF0] text-[#3D2C2E] flex flex-col">
      {/* Slim Game Header */}
      <header className="bg-[#D1CCDC]/80 border-b border-[#886F68]/45">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-6 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <p className="text-xs sm:text-sm font-bold text-[#3D2C2E] truncate">
              <span className="text-[#6E514A]">Bos Kaki Lima</span>
              <span className="text-[#886F68] mx-1.5">·</span>
              <span className="text-[#424C55]">
                {bos ? `Tahun ${bos.currentYear}` : 'Lobi Nusantara'}
              </span>
            </p>
            <button
              type="button"
              onClick={handleCopyCode}
              title="Salin Kode Ruang"
              className="min-h-[32px] px-2 rounded-lg bg-[#F5EDF0] border border-[#886F68]/55 hover:border-[#3D2C2E] text-[11px] text-[#3D2C2E] inline-flex items-center gap-1 shrink-0 transition-colors cursor-pointer"
            >
              {copiedCode ? (
                <Check className="w-3.5 h-3.5 text-[#166534]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span className="font-mono-tabular font-bold">{room.code}</span>
            </button>
            <button
              type="button"
              onClick={handleCopyLink}
              className="hidden sm:inline-flex min-h-[32px] px-2.5 rounded-lg bg-[#F5EDF0] border border-[#886F68]/55 hover:border-[#3D2C2E] text-[11px] text-[#3D2C2E] items-center gap-1 shrink-0 transition-colors cursor-pointer"
            >
              {copiedLink ? (
                <Check className="w-3.5 h-3.5 text-[#166534]" />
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
              className="min-h-[36px] px-2.5 rounded-lg bg-[#F5EDF0] border border-[#886F68]/55 hover:border-[#3D2C2E] text-xs font-semibold text-[#3D2C2E] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#6E514A]" />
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
              className="min-h-[36px] px-2.5 rounded-lg bg-[#F5EDF0] hover:bg-[#9F1239]/10 border border-[#886F68]/55 hover:border-[#9F1239]/50 text-xs font-semibold text-[#3D2C2E] hover:text-[#9F1239] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>
      </header>

      {/* Expandable Guide Drawer */}
      {guideOpen && (
        <div className="border-b border-[#886F68]/45 bg-[#D1CCDC]/60">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-[#424C55] leading-relaxed">
            <div className="space-y-1">
              <p className="font-bold text-[#6E514A]">Dadu Batang & Dadu Spesial</p>
              <p>
                Setiap giliran dihitung 1 Tahun. Jika Dadu Spesial 6-sisi aktif (Rethrow, Next Plot, Stop Move, Multiplier, +3, -3), seluruh aturan angka kembar dibatalkan termasuk opsi Cari Kembar di tahanan.
              </p>
            </div>
            <div className="space-y-1">
              <p className="font-bold text-[#9F1239]">Satpol-PP (#31) & Lapas (#11)</p>
              <p>
                Mendarat di #11 aman (sekadar menengok). Penahanan Satpol-PP hanya 1 Tahun (pelanggaran ke-4 otomatis masuk Lapas 3 Tahun). Kartu Sakti hanya bisa dipakai di Lapas (#11), dan Cucu Presiden memberi kebal pasif Satpol-PP!
              </p>
            </div>
            <div className="space-y-1">
              <p className="font-bold text-[#166534]">Dana Patungan & Pajak Penghasilan</p>
              <p>
                Semua denda, Kena Palak, pajak 5% penghasilan 1 Tahun, serta pajak Bid War Kartu Sakti terkumpul di Monas (#21). Pot baru bisa diklaim setelah seluruh 22 lapak dimiliki (4 Hub Transport tidak dihitung).
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Mobile 3-Tab Bar */}
      <div className="lg:hidden border-b border-[#886F68]/45 bg-[#D1CCDC]/55 px-3 py-1.5 grid grid-cols-3 gap-1.5">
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
              className={`min-h-[38px] rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#3D2C2E] text-[#F5EDF0]'
                  : 'bg-[#F5EDF0] text-[#424C55] border border-[#886F68]/45'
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
          <div className="mb-3 rounded-xl bg-[#9F1239]/10 border border-[#9F1239]/40 px-4 py-2.5 text-xs sm:text-sm text-[#9F1239] font-medium">
            {error}
          </div>
        )}

        {ownedTurnCoSeat && (
          <div className="mb-3 rounded-xl bg-[#2C5968]/10 border border-[#2C5968]/45 px-4 py-2.5 text-xs sm:text-sm text-[#2C5968] flex items-center justify-between gap-2">
            <span>
              Sekarang giliran kursi Numpang milikmu:{' '}
              <strong className="text-[#3D2C2E]">{ownedTurnCoSeat.displayName}</strong>. Ganti kursi di bar atas untuk bermain!
            </span>
          </div>
        )}

        {ownedTradeCoSeat && (
          <div className="mb-3 rounded-xl bg-[#6E514A]/15 border border-[#6E514A]/45 px-4 py-2.5 text-xs sm:text-sm text-[#6E514A] flex items-center justify-between gap-2">
            <span>
              Ada tawaran dagang masuk untuk kursi Numpang milikmu:{' '}
              <strong className="text-[#3D2C2E]">{ownedTradeCoSeat.displayName}</strong>. Ganti kursi di bar atas untuk merespons!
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
              <div className="bg-[#D1CCDC]/75 border border-[#886F68]/50 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-bold text-[#3D2C2E] truncate">
                    Siap Buka Lapak di Papan Nusantara?
                  </h2>
                  <p className="text-xs text-[#564B4D]">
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
                    className="min-h-[44px] px-5 rounded-xl bg-[#3D2C2E] hover:bg-[#424C55] disabled:opacity-45 text-[#F5EDF0] font-black text-sm inline-flex items-center justify-center gap-2 shrink-0 transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Mulai Bos Kaki Lima</span>
                  </button>
                ) : (
                  <span className="text-xs font-semibold text-[#6E514A]">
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
                  onCloseTileInspector={() => setSelectedTileIndex(null)}
                  stageMode
                />
              </div>
            </div>

            <aside className="lg:col-span-4 space-y-4">
              <div className={mobileTab !== 'pemain' ? 'hidden lg:block' : ''}>
                <div className="rounded-2xl bg-[#D1CCDC]/75 border border-[#886F68]/50 p-4 space-y-2.5">
                  <h3 className="text-xs font-bold text-[#3D2C2E]">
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
                              ? 'bg-[#F5EDF0]/65 border-[#6E514A]/45 opacity-65'
                              : 'bg-[#F5EDF0] border-[#886F68]/45'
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
                                className="w-3.5 h-3.5 rounded-full shrink-0 border border-[#3D2C2E]/40"
                              />
                            )}
                            <div className="min-w-0">
                              <span className="font-bold text-[#3D2C2E] truncate block">
                                {p.displayName}
                              </span>
                              <span className="text-[10px] text-[#564B4D] truncate block">
                                {pawnLabel}
                              </span>
                            </div>
                          </div>
                          <span className="text-[#564B4D] font-semibold shrink-0">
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
            {/* Unified Interactive 2D/3D Board (All Game Decisions, Cards, Auctions & Dice Inside) */}
            <div
              className={`lg:col-span-8 space-y-4 ${
                mobileTab !== 'papan' ? 'hidden lg:block' : ''
              }`}
            >
              <BosFullBoardViewport
                state={bos}
                selectedTileIndex={selectedTileIndex}
                onSelectTile={(idx) => setSelectedTileIndex(idx)}
                onCloseTileInspector={() => setSelectedTileIndex(null)}
                roomId={room.id}
                myUid={myUid}
                isHost={isHost}
                isMyTurn={isMyTurn}
                rollBusy={busy}
                myTahananRumahYears={myPlayer?.tahananRumahYears ?? 0}
                onRunAction={runAction}
                onRollDice={() =>
                  void runAction(() =>
                    rollBosKakiLimaDice({ roomId: room.id, actorUid: myUid }),
                  )
                }
              />
            </div>

            {/* Right Rail (Desktop Tabs + Mobile Tab Sections) */}
            <aside className="lg:col-span-4 space-y-4">
              {/* Desktop Rail Tabs */}
              <div className="hidden lg:grid grid-cols-3 gap-1.5 bg-[#D1CCDC]/75 border border-[#886F68]/50 rounded-xl p-1.5">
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
                      className={`min-h-[36px] rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#3D2C2E] text-[#F5EDF0]'
                          : 'text-[#424C55] hover:bg-[#F5EDF0]'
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
                <div className="rounded-2xl bg-[#D1CCDC]/75 border border-[#886F68]/50 p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#3D2C2E]">
                      Klasemen Bos ({bos.turnOrder.length})
                    </span>
                    <span className="font-mono-tabular text-[#6E514A] font-bold">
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
                <div className="rounded-2xl bg-[#D1CCDC]/75 border border-[#886F68]/50 p-4 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#3D2C2E]">
                    <Store className="w-3.5 h-3.5 text-[#6E514A]" />
                    <span>Log Kejadian Nusantara</span>
                  </div>
                  <ul className="space-y-2 text-xs text-[#424C55] max-h-[420px] overflow-y-auto pr-1">
                    {bos.eventLog.map((line, i) => (
                      <li
                        key={i}
                        className={`rounded-lg p-2.5 border ${
                          i === 0
                            ? 'bg-[#F5EDF0] border-[#6E514A] text-[#3D2C2E] font-semibold'
                            : 'bg-[#F5EDF0]/70 border-[#886F68]/40 text-[#564B4D]'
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
              <div className="hidden lg:block rounded-2xl bg-[#D1CCDC]/75 border border-[#886F68]/50 p-4 space-y-2 text-xs text-[#564B4D]">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[#3D2C2E] font-semibold">
                    <Building2 className="w-3.5 h-3.5 text-[#166534]" />
                    <span>Syarat Menang</span>
                  </span>
                  <span className="font-bold text-[#6E514A]">
                    {bos.settings.winCondition === 'last_standing'
                      ? 'Last Standing'
                      : bos.settings.winCondition === 'year_cap'
                        ? `Batas ${bos.settings.yearCapLimit} Tahun`
                        : `Target ${formatRupiahShort(bos.settings.targetWealthAmount)}`}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[#3D2C2E] font-semibold">
                    <ShieldAlert className="w-3.5 h-3.5 text-[#9F1239]" />
                    <span>Pajak Lelang Sakti</span>
                  </span>
                  <span className="font-mono-tabular text-[#424C55] font-medium">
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
