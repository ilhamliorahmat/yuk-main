'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Anchor,
  BookOpen,
  Castle,
  Check,
  Copy,
  Dices,
  Home,
  LogOut,
  MessageSquare,
  Play,
  Route,
  ScrollText,
  Skull,
  SkipForward,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import {
  canAffordBundle,
  emptyResourceBundle,
  SERIKAT_COSTS,
  SERIKAT_RESOURCES,
  SERIKAT_RESOURCE_META,
  totalResources,
} from '@/lib/games/serikat-dagang/board';
import {
  createSerikatDagangMatch,
  DEFAULT_SERIKAT_SETTINGS,
  sanitizeSerikatDagangSettings,
} from '@/lib/games/serikat-dagang/engine';
import type {
  ChatMessage,
  PlayerSecretDoc,
  PresenceEntry,
  RoomDoc,
  RoomPlayerDoc,
  SerikatDagangState,
  SerikatResourceBundle,
  SerikatResourceId,
} from '@/lib/games/types';
import {
  buildSerikatStructure,
  discardSerikatResources,
  endSerikatTurn,
  leaveRoom,
  moveSerikatPirate,
  placeSerikatInitial,
  returnSerikatDagangToLobby,
  rollSerikatDice,
  startSerikatDagangRound,
} from '@/lib/platform/room-service';
import { RoomChatPanel } from '../spyfall/RoomChatPanel';
import {
  SerikatDagangBoard,
  type SerikatBoardInteractionMode,
} from './SerikatDagangBoard';
import { SerikatDagangLobbySettings } from './SerikatDagangLobbySettings';
import { SerikatDagangPlayersPanel } from './SerikatDagangPlayersPanel';
import { SerikatTradeAndNiagaPanel } from './SerikatTradeAndNiagaPanel';

interface SerikatDagangRoomViewProps {
  room: RoomDoc;
  players: RoomPlayerDoc[];
  mySecret: PlayerSecretDoc | null;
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

export function SerikatDagangRoomView({
  room,
  players,
  mySecret,
  messages,
  myUid,
  myName,
  deviceUid,
  deviceName,
  onBeforeLeave,
  onExitToHub,
}: SerikatDagangRoomViewProps) {
  const actualDeviceUid = deviceUid ?? myUid;
  const actualDeviceName = deviceName ?? myName;
  const isHost = room.hostUid === actualDeviceUid;

  const [mobileTab, setMobileTab] = useState<MobileTab>('papan');
  const [desktopRailTab, setDesktopRailTab] = useState<DesktopRailTab>('pemain');
  const [buildMode, setBuildMode] = useState<'none' | 'jalur' | 'kampung' | 'benteng'>('none');
  const [discardSelection, setDiscardSelection] = useState<SerikatResourceBundle>(
    emptyResourceBundle,
  );
  const [pendingPirateHex, setPendingPirateHex] = useState<{
    hexIndex: number;
    candidates: Array<{ uid: string; name: string; cards: number }>;
  } | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setGuideOpen(false);
        setPendingPirateHex(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const serikat = room.serikatDagangState ?? null;
  const lobbySettings = sanitizeSerikatDagangSettings(
    room.serikatDagangSettings ?? DEFAULT_SERIKAT_SETTINGS,
  );
  const activePlayers = players.filter((p) => !p.isBrb);
  const activeCount = activePlayers.length;

  const lobbyPreviewState: SerikatDagangState = useMemo(() => {
    const dummyPlayers: RoomPlayerDoc[] = [
      {
        uid: 'preview_1',
        roomId: room.id,
        displayName: 'Nakhoda 1',
        avatarColor: '#F59E0B',
        isHost: true,
        score: 0,
        isReady: true,
        joinedAt: 0,
        updatedAt: 0,
      },
      {
        uid: 'preview_2',
        roomId: room.id,
        displayName: 'Nakhoda 2',
        avatarColor: '#10B981',
        isHost: false,
        score: 0,
        isReady: true,
        joinedAt: 0,
        updatedAt: 0,
      },
    ];
    return createSerikatDagangMatch({
      players: dummyPlayers,
      settings: lobbySettings,
      shuffleFn: (arr) => [...arr],
    }).state;
  }, [room.id, lobbySettings]);

  const myPlayer = serikat?.playersByUid[myUid] ?? null;
  const isMyTurn = Boolean(
    room.status === 'playing' &&
      serikat &&
      serikat.currentTurnUid === myUid &&
      serikat.phase !== 'GAME_OVER',
  );

  // Co-seat detection for Numpang convenience (e.g., player on same phone)
  const ownedTurnCoSeat = useMemo(() => {
    if (!serikat || room.status !== 'playing' || serikat.currentTurnUid === myUid) {
      return null;
    }
    return (
      players.find(
        (p) =>
          p.uid === serikat.currentTurnUid &&
          (p.controllerUid ?? p.uid) === actualDeviceUid,
      ) ?? null
    );
  }, [serikat, room.status, myUid, players, actualDeviceUid]);

  const myHand = useMemo(
    () => (mySecret?.gameType === 'serikat_dagang' ? mySecret.serikatHand ?? [] : []),
    [mySecret],
  );

  const effectiveDiscardUid = useMemo(() => {
    if (!serikat || serikat.phase !== 'DISCARD_WAIT') return null;
    if (serikat.pendingDiscardUids.includes(myUid)) return myUid;
    const owned = players.find(
      (p) =>
        serikat.pendingDiscardUids.includes(p.uid) &&
        (p.controllerUid ?? p.uid) === actualDeviceUid,
    );
    return owned?.uid ?? null;
  }, [serikat, myUid, players, actualDeviceUid]);

  const discardPlayer = effectiveDiscardUid
    ? serikat?.playersByUid[effectiveDiscardUid] ?? null
    : null;
  const requiredDiscardCount = discardPlayer
    ? Math.floor(totalResources(discardPlayer.resources) / 2)
    : 0;
  const currentDiscardTotal = totalResources(discardSelection);

  const effectiveBuildMode: SerikatBoardInteractionMode = useMemo(() => {
    if (!serikat || !isMyTurn) return 'none';
    if (serikat.phase === 'SETUP_PLACE_SETTLEMENT') return 'setup_settlement';
    if (serikat.phase === 'SETUP_PLACE_ROAD') return 'setup_road';
    if (serikat.phase === 'MOVE_PIRATE') return 'move_pirate';
    if (serikat.phase === 'MAIN_ACTIONS') {
      if (buildMode === 'jalur') return 'build_jalur';
      if (buildMode === 'kampung') return 'build_kampung';
      if (buildMode === 'benteng') return 'build_benteng';
    }
    return 'none';
  }, [serikat, isMyTurn, buildMode]);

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
      // Ignore clipboard failure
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

  const handleBoardSelectVertex = (vertexId: number) => {
    if (!serikat || !isMyTurn) return;
    if (serikat.phase === 'SETUP_PLACE_SETTLEMENT') {
      void runAction(() =>
        placeSerikatInitial({ roomId: room.id, actorUid: myUid, targetId: vertexId }),
      );
      return;
    }
    if (serikat.phase === 'MAIN_ACTIONS' && (buildMode === 'kampung' || buildMode === 'benteng')) {
      const chosenKind = buildMode;
      void runAction(async () => {
        await buildSerikatStructure({
          roomId: room.id,
          actorUid: myUid,
          kind: chosenKind,
          targetId: vertexId,
        });
        setBuildMode('none');
      });
    }
  };

  const handleBoardSelectEdge = (edgeId: number) => {
    if (!serikat || !isMyTurn) return;
    if (serikat.phase === 'SETUP_PLACE_ROAD') {
      void runAction(() =>
        placeSerikatInitial({ roomId: room.id, actorUid: myUid, targetId: edgeId }),
      );
      return;
    }
    if (serikat.phase === 'MAIN_ACTIONS' && buildMode === 'jalur') {
      void runAction(async () => {
        await buildSerikatStructure({
          roomId: room.id,
          actorUid: myUid,
          kind: 'jalur',
          targetId: edgeId,
        });
        if (serikat.freeRoadsRemaining <= 1) {
          setBuildMode('none');
        }
      });
    }
  };

  const handleBoardSelectHex = (hexIndex: number) => {
    if (!serikat || !isMyTurn || serikat.phase !== 'MOVE_PIRATE') return;
    const targetHex = serikat.hexes[hexIndex];
    if (!targetHex) return;

    const candidateUids = new Set<string>();
    for (const vid of targetHex.vertexIds) {
      const slot = serikat.ownersByVertex[String(vid)];
      if (!slot || slot.ownerUid === myUid) continue;
      const p = serikat.playersByUid[slot.ownerUid];
      if (!p || totalResources(p.resources) <= 0) continue;
      if (
        serikat.settings.friendlyPirate &&
        serikat.turnNumber <= serikat.turnOrder.length * 2 &&
        p.visibleVp <= 2
      ) {
        continue;
      }
      candidateUids.add(slot.ownerUid);
    }

    const candidates = Array.from(candidateUids).map((uid) => ({
      uid,
      name: serikat.playersByUid[uid]?.displayName ?? 'Pemain',
      cards: totalResources(serikat.playersByUid[uid].resources),
    }));

    if (candidates.length <= 1) {
      void runAction(() =>
        moveSerikatPirate({
          roomId: room.id,
          actorUid: myUid,
          hexIndex,
          victimUid: candidates[0]?.uid ?? null,
        }),
      );
      return;
    }

    setPendingPirateHex({ hexIndex, candidates });
  };

  const adjustDiscard = (res: SerikatResourceId, delta: number) => {
    if (!discardPlayer) return;
    setDiscardSelection((prev) => {
      const maxForRes = discardPlayer.resources[res];
      const nextVal = Math.max(0, Math.min(maxForRes, prev[res] + delta));
      return { ...prev, [res]: nextVal };
    });
  };

  const autoPickDiscardHalf = () => {
    if (!discardPlayer) return;
    const target = Math.floor(totalResources(discardPlayer.resources) / 2);
    const next = emptyResourceBundle();
    let remaining = target;
    const ordered = [...SERIKAT_RESOURCES].sort(
      (a, b) => discardPlayer.resources[b] - discardPlayer.resources[a],
    );
    for (const r of ordered) {
      if (remaining <= 0) break;
      const take = Math.min(remaining, discardPlayer.resources[r]);
      next[r] = take;
      remaining -= take;
    }
    setDiscardSelection(next);
  };

  const phaseHeadline = useMemo(() => {
    if (!serikat) return 'Lobi Serikat Dagang';
    if (serikat.phase === 'GAME_OVER') {
      return `${serikat.winnerNames.join(' & ') || 'Juara'} Menang!`;
    }
    if (serikat.phase === 'SETUP_PLACE_SETTLEMENT') {
      return isMyTurn
        ? 'Pilih titik sudut pulau untuk mendirikan Pos Kampung awal'
        : `Menunggu ${serikat.currentTurnName} mendirikan Pos Kampung`;
    }
    if (serikat.phase === 'SETUP_PLACE_ROAD') {
      return isMyTurn
        ? 'Pilih garis pesisir untuk menyambungkan Jalur Perahu awal'
        : `Menunggu ${serikat.currentTurnName} menyambungkan Jalur Perahu`;
    }
    if (serikat.phase === 'ROLL') {
      return isMyTurn
        ? 'Giliranmu! Lempar 2 dadu untuk panen Nusantara'
        : `Menunggu ${serikat.currentTurnName} melempar dadu`;
    }
    if (serikat.phase === 'DISCARD_WAIT') {
      return `Serangan 7! ${serikat.pendingDiscardUids.length} pemain membuang separuh kartu`;
    }
    if (serikat.phase === 'MOVE_PIRATE') {
      return isMyTurn
        ? 'Klik pulau tujuan Bajak Laut (selain pulau saat ini)'
        : `${serikat.currentTurnName} memindahkan Bajak Laut`;
    }
    return isMyTurn
      ? 'Aksi Utama: Bangun, barter, tukar pelabuhan, atau akhiri giliran'
      : `Giliran ${serikat.currentTurnName} melakukan aksi dagang`;
  }, [serikat, isMyTurn]);

  return (
    <div className="min-h-screen bg-ym-bg text-ym-ink flex flex-col">
      {/* Slim Game Header */}
      <header className="bg-ym-surface/80 border-b border-ym-border/45">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-6 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <p className="text-xs sm:text-sm font-bold text-ym-ink truncate">
              <span className="text-ym-accent">Serikat Dagang</span>
              <span className="text-ym-border mx-1.5">·</span>
              <span className="text-ym-secondary">
                {serikat ? `Putaran #${serikat.turnNumber} (${serikat.settings.targetVp} VP)` : 'Lobi Kepulauan'}
              </span>
            </p>
            <button
              type="button"
              onClick={handleCopyCode}
              title="Salin Kode Ruang"
              className="min-h-[34px] px-2 rounded-lg bg-ym-bg dark:bg-ym-elevated border border-ym-border/55 hover:border-ym-ink text-[11px] text-ym-ink inline-flex items-center gap-1 shrink-0 transition-colors cursor-pointer"
            >
              {copiedCode ? (
                <Check className="w-3.5 h-3.5 text-ym-emerald" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span className="font-mono-tabular font-bold">{room.code}</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              className="min-h-[38px] px-2.5 rounded-lg bg-ym-bg dark:bg-ym-elevated border border-ym-border/55 hover:border-ym-ink text-xs font-semibold text-ym-ink inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Panduan</span>
            </button>
            <button
              type="button"
              onClick={() => void handleLeave()}
              className="min-h-[38px] px-2.5 rounded-lg bg-ym-rose-solid hover:opacity-90 text-ym-on-rose text-xs font-semibold inline-flex items-center gap-1.5 transition-opacity cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Layout */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-3 sm:px-6 py-4 space-y-4">
        {error && (
          <div
            role="alert"
            className="rounded-xl bg-ym-rose/12 border border-ym-rose/45 px-4 py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm font-semibold text-ym-rose"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError(null)}
              className="p-1 cursor-pointer"
              aria-label="Tutup pesan galat"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* LOBBY VIEW */}
        {room.status === 'lobby' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 space-y-4">
              <SerikatDagangLobbySettings
                roomId={room.id}
                isHost={isHost}
                playerCount={activeCount}
                settings={lobbySettings}
              />

              {activeCount > 6 && (
                <div className="rounded-xl border border-ym-accent/55 bg-ym-accent/12 p-3.5 text-xs text-ym-ink">
                  Ruang memiliki {activeCount} pemain aktif. Maksimal 6 nakhoda bertanding di papan kepulauan; pemain berikutnya ikut menonton dan memberi semangat.
                </div>
              )}

              {isHost ? (
                <button
                  type="button"
                  disabled={busy || activeCount < 2}
                  onClick={() =>
                    void runAction(() => startSerikatDagangRound({ roomId: room.id }))
                  }
                  className="w-full min-h-[50px] rounded-xl bg-ym-cta hover:bg-ym-cta-hover text-ym-cta-ink text-sm font-black inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Play className="w-4 h-4" />
                  <span>
                    {activeCount < 2
                      ? `Butuh Minimal 2 Pemain Aktif (${activeCount}/2)`
                      : `Mulai Pelayaran Serikat Dagang (${Math.min(6, activeCount)} Pemain)`}
                  </span>
                </button>
              ) : (
                <div className="rounded-xl bg-ym-surface/75 border border-ym-border/45 p-4 text-center text-xs sm:text-sm font-semibold text-ym-secondary">
                  Menunggu Host memulai pelayaran Serikat Dagang...
                </div>
              )}
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div className="space-y-1.5">
                <p className="text-xs font-bold text-ym-dim">
                  Pratinjau Kepulauan ({lobbyPreviewState.activeBoardSize === 'raya' ? '29 Heks' : '19 Heks'})
                </p>
                <SerikatDagangBoard
                  state={lobbyPreviewState}
                  interactionMode="none"
                />
              </div>

              <div className="rounded-2xl bg-ym-surface/80 border border-ym-border/50 p-4 space-y-2.5">
                <p className="text-xs font-bold text-ym-ink flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-ym-emerald" />
                  <span>Daftar Pemain di Lobi ({players.length})</span>
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {players.map((p) => (
                    <div
                      key={p.uid}
                      className="rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/40 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="font-bold text-ym-ink truncate">
                        {p.displayName}
                        {p.uid === myUid ? ' (Anda)' : ''}
                      </span>
                      <span className="text-[11px] font-semibold text-ym-dim shrink-0">
                        {p.isBrb ? 'BRB' : p.isHost ? 'Host' : 'Siap'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ACTIVE MATCH / ROUND_END VIEW */}
        {room.status !== 'lobby' && serikat && (
          <>
            {/* Mobile Tabs */}
            <div className="lg:hidden grid grid-cols-3 gap-1.5 rounded-xl bg-ym-surface p-1 border border-ym-border/45">
              <button
                type="button"
                onClick={() => setMobileTab('papan')}
                className={`min-h-[42px] rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  mobileTab === 'papan' ? 'bg-ym-cta text-ym-cta-ink' : 'text-ym-secondary'
                }`}
              >
                <Anchor className="w-3.5 h-3.5" />
                <span>Papan</span>
              </button>
              <button
                type="button"
                onClick={() => setMobileTab('pemain')}
                className={`min-h-[42px] rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  mobileTab === 'pemain' ? 'bg-ym-cta text-ym-cta-ink' : 'text-ym-secondary'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Pemain</span>
              </button>
              <button
                type="button"
                onClick={() => setMobileTab('obrolan')}
                className={`min-h-[42px] rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  mobileTab === 'obrolan' ? 'bg-ym-cta text-ym-cta-ink' : 'text-ym-secondary'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Obrolan</span>
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left / Center Column: Status, Board, Action Strip, Trade & Niaga */}
              <div
                className={`lg:col-span-8 space-y-4 ${
                  mobileTab === 'papan' ? 'block' : 'hidden lg:block'
                }`}
              >
                {/* Turn & Roll Banner */}
                <div className="rounded-2xl bg-ym-surface/85 border border-ym-border/50 p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0 flex-1">
                    <p className="text-xs font-bold text-ym-accent">
                      {serikat.phase === 'GAME_OVER'
                        ? 'Pertandingan Selesai'
                        : isMyTurn
                          ? `Giliran Anda (${myName})`
                          : `Giliran ${serikat.currentTurnName}`}
                    </p>
                    <p className="text-sm sm:text-base font-black text-ym-ink">
                      {phaseHeadline}
                    </p>
                    {serikat.lastRoll && (
                      <p className="text-xs text-ym-secondary">
                        Dadu terakhir: <strong className="font-mono-tabular">{serikat.lastRoll.d1} + {serikat.lastRoll.d2} = {serikat.lastRoll.sum}</strong> · {serikat.lastRoll.summary}
                      </p>
                    )}
                    {ownedTurnCoSeat && (
                      <p className="text-[11px] font-semibold text-ym-emerald">
                        Kursi Numpang di HP ini ({ownedTurnCoSeat.displayName}) sedang mendapat giliran. Pindah kursi lewat strip atas untuk bermain.
                      </p>
                    )}
                  </div>

                  {serikat.phase === 'ROLL' && isMyTurn && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void runAction(() =>
                          rollSerikatDice({ roomId: room.id, actorUid: myUid }),
                        )
                      }
                      className="min-h-[46px] px-5 rounded-xl bg-ym-cta hover:bg-ym-cta-hover text-ym-cta-ink text-sm font-black inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Dices className="w-4 h-4" />
                      <span>Lempar 2 Dadu</span>
                    </button>
                  )}
                </div>

                {/* Victory Banner */}
                {serikat.phase === 'GAME_OVER' && (
                  <div className="rounded-2xl border border-ym-emerald/60 bg-ym-emerald/12 p-5 space-y-3">
                    <div className="flex items-center gap-2.5 text-ym-emerald">
                      <Trophy className="w-6 h-6" />
                      <h2 className="font-display text-lg sm:text-xl font-black text-ym-ink">
                        {serikat.winnerNames.join(' & ')} Meraih Kejayaan Serikat Dagang!
                      </h2>
                    </div>
                    {isHost && (
                      <div className="flex flex-wrap gap-2.5">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void runAction(() =>
                              startSerikatDagangRound({ roomId: room.id }),
                            )
                          }
                          className="min-h-[44px] px-4 rounded-xl bg-ym-cta text-ym-cta-ink text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          <Play className="w-4 h-4" />
                          <span>Main Putaran Baru</span>
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void runAction(() =>
                              returnSerikatDagangToLobby({ roomId: room.id }),
                            )
                          }
                          className="min-h-[44px] px-4 rounded-xl bg-ym-surface border border-ym-border/55 text-ym-ink text-xs sm:text-sm font-bold cursor-pointer disabled:opacity-50"
                        >
                          Kembali ke Lobi
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Roll-7 Discard Prompt */}
                {effectiveDiscardUid && discardPlayer && (
                  <div className="rounded-2xl border border-ym-rose/60 bg-ym-rose/10 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs sm:text-sm font-black text-ym-rose">
                          Serangan Bajak Laut! ({discardPlayer.displayName}) Wajib Buang {requiredDiscardCount} Kartu
                        </p>
                        <p className="text-xs text-ym-secondary">
                          Dipilih: <strong className="font-mono-tabular">{currentDiscardTotal}/{requiredDiscardCount}</strong>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={autoPickDiscardHalf}
                        className="min-h-[38px] px-3 rounded-lg bg-ym-bg dark:bg-ym-elevated border border-ym-border/50 text-xs font-bold text-ym-ink cursor-pointer"
                      >
                        Pilih Otomatis
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                      {SERIKAT_RESOURCES.map((r) => (
                        <div
                          key={`disc_${r}`}
                          className="rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/45 p-2.5 text-center space-y-1.5"
                        >
                          <p className="text-[11px] font-bold text-ym-ink">
                            {SERIKAT_RESOURCE_META[r].shortLabel} ({discardPlayer.resources[r]})
                          </p>
                          <div className="flex items-center justify-center gap-2">
                            <button
                              type="button"
                              onClick={() => adjustDiscard(r, -1)}
                              className="w-8 h-8 rounded-lg bg-ym-surface border border-ym-border/45 text-xs font-bold cursor-pointer"
                            >
                              -
                            </button>
                            <span className="font-mono-tabular text-sm font-black w-5">
                              {discardSelection[r]}
                            </span>
                            <button
                              type="button"
                              onClick={() => adjustDiscard(r, 1)}
                              className="w-8 h-8 rounded-lg bg-ym-surface border border-ym-border/45 text-xs font-bold cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    <button
                      type="button"
                      disabled={busy || currentDiscardTotal !== requiredDiscardCount}
                      onClick={() =>
                        void runAction(async () => {
                          await discardSerikatResources({
                            roomId: room.id,
                            actorUid: effectiveDiscardUid,
                            discard: discardSelection,
                          });
                          setDiscardSelection(emptyResourceBundle());
                        })
                      }
                      className="w-full min-h-[44px] rounded-xl bg-ym-rose-solid text-ym-on-rose text-xs sm:text-sm font-bold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Buang {currentDiscardTotal}/{requiredDiscardCount} Komoditas
                    </button>
                  </div>
                )}

                {/* Pirate Victim Selector (when clicked hex has >1 eligible opponent) */}
                {pendingPirateHex && (
                  <div className="rounded-2xl border border-ym-accent/70 bg-ym-accent/12 p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs sm:text-sm font-black text-ym-ink inline-flex items-center gap-1.5">
                        <Skull className="w-4 h-4 text-ym-rose" />
                        <span>Pilih Kapal Lawan untuk Disita di Heks #{pendingPirateHex.hexIndex + 1}</span>
                      </p>
                      <button
                        type="button"
                        onClick={() => setPendingPirateHex(null)}
                        className="text-xs text-ym-dim hover:text-ym-ink cursor-pointer"
                      >
                        Batal
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {pendingPirateHex.candidates.map((c) => (
                        <button
                          key={c.uid}
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void runAction(async () => {
                              const hx = pendingPirateHex.hexIndex;
                              setPendingPirateHex(null);
                              await moveSerikatPirate({
                                roomId: room.id,
                                actorUid: myUid,
                                hexIndex: hx,
                                victimUid: c.uid,
                              });
                            })
                          }
                          className="min-h-[44px] px-4 rounded-xl bg-ym-cta text-ym-cta-ink text-xs font-bold cursor-pointer disabled:opacity-50"
                        >
                          Sita 1 Kartu dari {c.name} ({c.cards} stok)
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Hex Archipelago Map */}
                <SerikatDagangBoard
                  state={serikat}
                  actorUid={myUid}
                  interactionMode={effectiveBuildMode}
                  busy={busy}
                  onSelectVertex={handleBoardSelectVertex}
                  onSelectEdge={handleBoardSelectEdge}
                  onSelectHex={handleBoardSelectHex}
                />

                {/* My Commodity Stock + Main Action Build Toolbar */}
                {myPlayer && (
                  <div className="rounded-2xl bg-ym-surface/80 border border-ym-border/50 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-bold text-ym-ink">
                        Gudang Komoditas ({totalResources(myPlayer.resources)} kartu)
                      </p>
                      {serikat.freeRoadsRemaining > 0 && isMyTurn && (
                        <span className="text-xs font-bold text-ym-emerald">
                          Gratis {serikat.freeRoadsRemaining} Jalur Perahu (Ekspedisi Phinisi)
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
                      {SERIKAT_RESOURCES.map((r) => (
                        <div
                          key={`stock_${r}`}
                          className="rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/45 px-2 py-2 text-center"
                        >
                          <div className="font-mono-tabular text-base sm:text-lg font-black text-ym-ink">
                            {myPlayer.resources[r]}
                          </div>
                          <div className="text-[10px] sm:text-xs font-bold text-ym-secondary truncate">
                            {SERIKAT_RESOURCE_META[r].shortLabel}
                          </div>
                        </div>
                      ))}
                    </div>

                    {isMyTurn && serikat.phase === 'MAIN_ACTIONS' && (
                      <div className="pt-1 flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={
                            busy ||
                            (serikat.freeRoadsRemaining <= 0 &&
                              !canAffordBundle(myPlayer.resources, SERIKAT_COSTS.jalur))
                          }
                          onClick={() =>
                            setBuildMode((m) => (m === 'jalur' ? 'none' : 'jalur'))
                          }
                          className={`min-h-[44px] px-3.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                            buildMode === 'jalur'
                              ? 'bg-ym-cta border-ym-cta text-ym-cta-ink'
                              : 'bg-ym-bg dark:bg-ym-elevated border-ym-border/50 text-ym-ink'
                          }`}
                        >
                          <Route className="w-3.5 h-3.5" />
                          <span>
                            {serikat.freeRoadsRemaining > 0
                              ? `Jalur Gratis (${serikat.freeRoadsRemaining})`
                              : 'Jalur (1K+1B)'}
                          </span>
                        </button>

                        <button
                          type="button"
                          disabled={
                            busy || !canAffordBundle(myPlayer.resources, SERIKAT_COSTS.kampung)
                          }
                          onClick={() =>
                            setBuildMode((m) => (m === 'kampung' ? 'none' : 'kampung'))
                          }
                          className={`min-h-[44px] px-3.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                            buildMode === 'kampung'
                              ? 'bg-ym-cta border-ym-cta text-ym-cta-ink'
                              : 'bg-ym-bg dark:bg-ym-elevated border-ym-border/50 text-ym-ink'
                          }`}
                        >
                          <Home className="w-3.5 h-3.5" />
                          <span>Kampung (1K+1B+1R+1P)</span>
                        </button>

                        <button
                          type="button"
                          disabled={
                            busy || !canAffordBundle(myPlayer.resources, SERIKAT_COSTS.benteng)
                          }
                          onClick={() =>
                            setBuildMode((m) => (m === 'benteng' ? 'none' : 'benteng'))
                          }
                          className={`min-h-[44px] px-3.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                            buildMode === 'benteng'
                              ? 'bg-ym-cta border-ym-cta text-ym-cta-ink'
                              : 'bg-ym-bg dark:bg-ym-elevated border-ym-border/50 text-ym-ink'
                          }`}
                        >
                          <Castle className="w-3.5 h-3.5" />
                          <span>Benteng (2P+3E)</span>
                        </button>

                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            setBuildMode('none');
                            void runAction(() =>
                              endSerikatTurn({ roomId: room.id, actorUid: myUid }),
                            );
                          }}
                          className="ml-auto min-h-[44px] px-4 rounded-xl bg-ym-emerald-solid text-ym-on-emerald text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          <SkipForward className="w-3.5 h-3.5" />
                          <span>Akhiri Giliran</span>
                        </button>
                      </div>
                    )}

                    {buildMode !== 'none' && isMyTurn && serikat.phase === 'MAIN_ACTIONS' && (
                      <p className="text-xs font-semibold text-ym-accent">
                        Mode bangun aktif: pilih titik atau jalur bertanda di peta kepulauan untuk menempatkan {buildMode}.
                      </p>
                    )}
                  </div>
                )}

                {/* Trade, Pelabuhan & Secret Kartu Niaga Drawer */}
                {myPlayer && serikat.phase !== 'GAME_OVER' && (
                  <SerikatTradeAndNiagaPanel
                    roomId={room.id}
                    state={serikat}
                    myUid={myUid}
                    myHand={myHand}
                    busy={busy}
                    runAction={runAction}
                  />
                )}
              </div>

              {/* Right Column: Players, Event Log, Chat */}
              <div
                className={`lg:col-span-4 space-y-4 ${
                  mobileTab === 'papan' ? 'hidden lg:block' : 'block'
                }`}
              >
                <div className="hidden lg:grid grid-cols-3 gap-1.5 rounded-xl bg-ym-surface p-1 border border-ym-border/45">
                  <button
                    type="button"
                    onClick={() => setDesktopRailTab('pemain')}
                    className={`min-h-[40px] rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${
                      desktopRailTab === 'pemain' ? 'bg-ym-cta text-ym-cta-ink' : 'text-ym-secondary'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>Nakhoda</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDesktopRailTab('log')}
                    className={`min-h-[40px] rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${
                      desktopRailTab === 'log' ? 'bg-ym-cta text-ym-cta-ink' : 'text-ym-secondary'
                    }`}
                  >
                    <ScrollText className="w-3.5 h-3.5" />
                    <span>Catatan</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDesktopRailTab('obrolan')}
                    className={`min-h-[40px] rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${
                      desktopRailTab === 'obrolan' ? 'bg-ym-cta text-ym-cta-ink' : 'text-ym-secondary'
                    }`}
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Obrolan</span>
                  </button>
                </div>

                {/* Players Panel */}
                <div
                  className={`${
                    mobileTab === 'pemain' ? 'block lg:hidden' : 'hidden'
                  } ${desktopRailTab === 'pemain' ? 'lg:block' : 'lg:hidden'}`}
                >
                  <div className="rounded-2xl bg-ym-surface/80 border border-ym-border/50 p-4 space-y-3">
                    <h3 className="text-xs font-bold text-ym-ink">
                      Papan Nakhoda (Target {serikat.settings.targetVp} VP)
                    </h3>
                    <SerikatDagangPlayersPanel
                      state={serikat}
                      roomPlayers={players}
                      myUid={myUid}
                    />
                  </div>
                </div>

                {/* Event Log (Desktop Log tab + always visible summary below players on mobile) */}
                <div
                  className={`${
                    mobileTab === 'pemain' ? 'block lg:hidden' : 'hidden'
                  } ${desktopRailTab === 'log' ? 'lg:block' : 'lg:hidden'}`}
                >
                  <div className="rounded-2xl bg-ym-surface/80 border border-ym-border/50 p-4 space-y-2.5">
                    <h3 className="text-xs font-bold text-ym-ink">Catatan Kepulauan</h3>
                    <ul className="space-y-1.5 text-xs">
                      {serikat.eventLog.map((line, idx) => (
                        <li
                          key={idx}
                          className={
                            idx === 0 ? 'font-bold text-ym-ink' : 'text-ym-secondary'
                          }
                        >
                          {line}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Room Chat Panel */}
                <div
                  className={`${
                    mobileTab === 'obrolan' ? 'block lg:hidden' : 'hidden'
                  } ${desktopRailTab === 'obrolan' ? 'lg:block' : 'lg:hidden'}`}
                >
                  <RoomChatPanel
                    roomId={room.id}
                    myUid={myUid}
                    myName={myName}
                    messages={messages}
                  />
                </div>
              </div>
            </div>
          </>
        )}
      </main>

      {/* Guide Modal */}
      {guideOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="serikat-guide-title"
          className="fixed inset-0 z-50 bg-ym-scrim/60 flex items-center justify-center p-4"
          onClick={() => setGuideOpen(false)}
        >
          <div
            className="max-w-lg w-full rounded-2xl bg-ym-bg border border-ym-border/60 p-5 sm:p-6 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-ym-border/40 pb-3">
              <h2 id="serikat-guide-title" className="font-display text-lg font-black text-ym-ink">
                Panduan Serikat Dagang
              </h2>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className="min-h-[36px] min-w-[36px] rounded-lg bg-ym-surface flex items-center justify-center text-ym-ink cursor-pointer"
                aria-label="Tutup panduan"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs sm:text-sm text-ym-secondary leading-relaxed">
              <p>
                <strong className="text-ym-ink">1. Panen Kepulauan:</strong> Setiap giliran dimulai dengan melempar 2 dadu. Semua Pos Kampung (+1) dan Benteng Kota (+2) yang mengelilingi heks dengan angka cocok ikut memanen serentak, kecuali yang diblokir Bajak Laut.
              </p>
              <p>
                <strong className="text-ym-ink">2. Serangan 7 & Bajak Laut:</strong> Saat dadu berjumlah 7, siapa pun yang memegang lebih dari 7 komoditas wajib membuang separuh. Pemain aktif memindahkan Bajak Laut dan menyita 1 kartu lawan.
              </p>
              <p>
                <strong className="text-ym-ink">3. Pelabuhan & Barter:</strong> Pos di tepi Pelabuhan memberi kurs 3:1 umum atau 2:1 khusus komoditas. Kamu juga dapat membuka barter meja langsung dengan pemain lain.
              </p>
              <p>
                <strong className="text-ym-ink">4. Poin Kejayaan (VP):</strong> Pos Kampung (1 VP), Benteng Kota (2 VP), Raja Jalur di 5+ jalur tersambung (+2 VP), Armada Terbesar di 3+ Kawal Armada (+2 VP), dan kartu rahasia Piagam Kejayaan (+1 VP).
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
