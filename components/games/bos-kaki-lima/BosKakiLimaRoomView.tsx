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
    <div className="min-h-screen bg-ym-bg text-ym-ink flex flex-col">
      {/* Slim Game Header */}
      <header className="bg-ym-surface/80 border-b border-ym-border/45">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-6 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <p className="text-xs sm:text-sm font-bold text-ym-ink truncate">
              <span className="text-ym-accent">Bos Kaki Lima</span>
              <span className="text-ym-border mx-1.5">·</span>
              <span className="text-ym-secondary">
                {bos ? `Tahun ${bos.currentYear}` : 'Lobi Nusantara'}
              </span>
            </p>
            <button
              type="button"
              onClick={handleCopyCode}
              title="Salin Kode Ruang"
              className="min-h-[32px] px-2 rounded-lg bg-ym-bg dark:bg-ym-elevated border border-ym-border/55 hover:border-ym-ink text-[11px] text-ym-ink inline-flex items-center gap-1 shrink-0 transition-colors cursor-pointer"
            >
              {copiedCode ? (
                <Check className="w-3.5 h-3.5 text-ym-emerald" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span className="font-mono-tabular font-bold">{room.code}</span>
            </button>
            <button
              type="button"
              onClick={handleCopyLink}
              className="hidden sm:inline-flex min-h-[32px] px-2.5 rounded-lg bg-ym-bg dark:bg-ym-elevated border border-ym-border/55 hover:border-ym-ink text-[11px] text-ym-ink items-center gap-1 shrink-0 transition-colors cursor-pointer"
            >
              {copiedLink ? (
                <Check className="w-3.5 h-3.5 text-ym-emerald" />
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
              className="min-h-[36px] px-2.5 rounded-lg bg-ym-bg dark:bg-ym-elevated border border-ym-border/55 hover:border-ym-ink text-xs font-semibold text-ym-ink inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-ym-accent" />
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
              className="min-h-[36px] px-2.5 rounded-lg bg-ym-bg dark:bg-ym-elevated hover:bg-ym-rose/10 border border-ym-border/55 hover:border-ym-rose/50 text-xs font-semibold text-ym-ink hover:text-ym-rose inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>
      </header>

      {/* Expandable Guide Drawer */}
      {guideOpen && (
        <div className="border-b border-ym-border/45 bg-ym-surface/60">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-ym-secondary leading-relaxed">
            <div className="space-y-1">
              <p className="font-bold text-ym-accent">Dadu Batang & Dadu Spesial</p>
              <p>
                Setiap giliran dihitung 1 Tahun. Jika Dadu Spesial 6-sisi aktif (Rethrow, Next Plot, Stop Move, Multiplier, +3, -3), seluruh aturan angka kembar dibatalkan termasuk opsi Cari Kembar di tahanan.
              </p>
            </div>
            <div className="space-y-1">
              <p className="font-bold text-ym-rose">Satpol-PP (#31) & Lapas (#11)</p>
              <p>
                Mendarat di #11 aman (sekadar menengok). Penahanan Satpol-PP hanya 1 Tahun (pelanggaran ke-4 otomatis masuk Lapas 3 Tahun). Kartu Sakti hanya bisa dipakai di Lapas (#11), dan Cucu Presiden memberi kebal pasif Satpol-PP!
              </p>
            </div>
            <div className="space-y-1">
              <p className="font-bold text-ym-emerald">Dana Patungan & Pajak Penghasilan</p>
              <p>
                Semua denda, Kena Palak, pajak 5% penghasilan 1 Tahun, serta pajak Bid War Kartu Sakti terkumpul di Monas (#21). Pot baru bisa diklaim setelah seluruh 22 lapak dimiliki (4 Hub Transport tidak dihitung).
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Mobile 3-Tab Bar */}
      <div className="lg:hidden border-b border-ym-border/45 bg-ym-surface/55 px-3 py-1.5 grid grid-cols-3 gap-1.5">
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
                  ? 'bg-ym-cta text-ym-cta-ink'
                  : 'bg-ym-bg dark:bg-ym-elevated text-ym-secondary border border-ym-border/45'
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
          <div className="mb-3 rounded-xl bg-ym-rose/10 border border-ym-rose/40 px-4 py-2.5 text-xs sm:text-sm text-ym-rose font-medium">
            {error}
          </div>
        )}

        {ownedTurnCoSeat && (
          <div className="mb-3 rounded-xl bg-ym-cyan/10 border border-ym-cyan/45 px-4 py-2.5 text-xs sm:text-sm text-ym-cyan flex items-center justify-between gap-2">
            <span>
              Sekarang giliran kursi Numpang milikmu:{' '}
              <strong className="text-ym-ink">{ownedTurnCoSeat.displayName}</strong>. Ganti kursi di bar atas untuk bermain!
            </span>
          </div>
        )}

        {ownedTradeCoSeat && (
          <div className="mb-3 rounded-xl bg-ym-accent/15 border border-ym-accent/45 px-4 py-2.5 text-xs sm:text-sm text-ym-accent flex items-center justify-between gap-2">
            <span>
              Ada tawaran dagang masuk untuk kursi Numpang milikmu:{' '}
              <strong className="text-ym-ink">{ownedTradeCoSeat.displayName}</strong>. Ganti kursi di bar atas untuk merespons!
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
              <div className="bg-ym-surface/75 border border-ym-border/50 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-bold text-ym-ink truncate">
                    Siap Buka Lapak di Papan Nusantara?
                  </h2>
                  <p className="text-xs text-ym-dim">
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
                    className="min-h-[44px] px-5 rounded-xl bg-ym-cta hover:bg-ym-cta-hover disabled:opacity-45 text-ym-cta-ink font-black text-sm inline-flex items-center justify-center gap-2 shrink-0 transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Mulai Bos Kaki Lima</span>
                  </button>
                ) : (
                  <span className="text-xs font-semibold text-ym-accent">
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
                <div className="rounded-2xl bg-ym-surface/75 border border-ym-border/50 p-4 space-y-2.5">
                  <h3 className="text-xs font-bold text-ym-ink">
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
                              ? 'bg-ym-bg/65 dark:bg-ym-elevated/65 border-ym-accent/45 opacity-65'
                              : 'bg-ym-bg dark:bg-ym-elevated border-ym-border/45'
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
                                className="w-3.5 h-3.5 rounded-full shrink-0 border border-ym-ink/40"
                              />
                            )}
                            <div className="min-w-0">
                              <span className="font-bold text-ym-ink truncate block">
                                {p.displayName}
                              </span>
                              <span className="text-[10px] text-ym-dim truncate block">
                                {pawnLabel}
                              </span>
                            </div>
                          </div>
                          <span className="text-ym-dim font-semibold shrink-0">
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
              <div className="hidden lg:grid grid-cols-3 gap-1.5 bg-ym-surface/75 border border-ym-border/50 rounded-xl p-1.5">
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
                          ? 'bg-ym-cta text-ym-cta-ink'
                          : 'text-ym-secondary hover:bg-ym-bg dark:hover:bg-ym-elevated'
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
                <div className="rounded-2xl bg-ym-surface/75 border border-ym-border/50 p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-ym-ink">
                      Klasemen Bos ({bos.turnOrder.length})
                    </span>
                    <span className="font-mono-tabular text-ym-accent font-bold">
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
                <div className="rounded-2xl bg-ym-surface/75 border border-ym-border/50 p-4 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-ym-ink">
                    <Store className="w-3.5 h-3.5 text-ym-accent" />
                    <span>Log Kejadian Nusantara</span>
                  </div>
                  <ul className="space-y-2 text-xs text-ym-secondary max-h-[420px] overflow-y-auto pr-1">
                    {bos.eventLog.map((line, i) => (
                      <li
                        key={i}
                        className={`rounded-lg p-2.5 border ${
                          i === 0
                            ? 'bg-ym-bg dark:bg-ym-elevated border-ym-accent text-ym-ink font-semibold'
                            : 'bg-ym-bg/70 dark:bg-ym-elevated/70 border-ym-border/40 text-ym-dim'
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
              <div className="hidden lg:block rounded-2xl bg-ym-surface/75 border border-ym-border/50 p-4 space-y-2 text-xs text-ym-dim">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-ym-ink font-semibold">
                    <Building2 className="w-3.5 h-3.5 text-ym-emerald" />
                    <span>Syarat Menang</span>
                  </span>
                  <span className="font-bold text-ym-accent">
                    {bos.settings.winCondition === 'last_standing'
                      ? 'Last Standing'
                      : bos.settings.winCondition === 'year_cap'
                        ? `Batas ${bos.settings.yearCapLimit} Tahun`
                        : `Target ${formatRupiahShort(bos.settings.targetWealthAmount)}`}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-ym-ink font-semibold">
                    <ShieldAlert className="w-3.5 h-3.5 text-ym-rose" />
                    <span>Pajak Lelang Sakti</span>
                  </span>
                  <span className="font-mono-tabular text-ym-secondary font-medium">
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
