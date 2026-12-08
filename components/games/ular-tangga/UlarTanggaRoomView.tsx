'use client';

import React, { useMemo, useState } from 'react';
import {
  Backpack,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Coins,
  Copy,
  Dices,
  Eye,
  Heart,
  LogOut,
  MessageSquare,
  Play,
  RotateCcw,
  ScrollText,
  Shield,
  Store,
  Swords,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { getUlarRollSignature } from '@/lib/games/ular-tangga/choreography';
import {
  getUlarScenarioPack,
  ULAR_HERO_CLASSES,
  ULAR_ITEM_IDS,
  ULAR_RPG_ITEMS,
} from '@/lib/games/ular-tangga/packs';
import type {
  ChatMessage,
  PlayerSecretDoc,
  PresenceEntry,
  RoomDoc,
  RoomPlayerDoc,
  UlarItemId,
} from '@/lib/games/types';
import {
  activateUlarTanggaItem,
  activateUlarTanggaSkill,
  leaveRoom,
  resolveUlarTanggaEncounter,
  returnUlarTanggaToLobby,
  rollUlarTanggaDice,
  startUlarTanggaRound,
} from '@/lib/platform/room-service';
import { RoomChatPanel } from '../spyfall/RoomChatPanel';
import { UlarDice3D } from './UlarDice3D';
import { UlarHeroPawn } from './UlarHeroPawn';
import { UlarTanggaBoard } from './UlarTanggaBoard';
import { UlarTanggaLobbySettings } from './UlarTanggaLobbySettings';
import { UlarTanggaPlayersPanel } from './UlarTanggaPlayersPanel';

interface UlarTanggaRoomViewProps {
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

type MobileTab = 'papan' | 'obrolan' | 'pemain';
type DesktopRailTab = 'pemain' | 'obrolan' | 'catatan';
type DockDrawer = 'none' | 'skill' | 'bag';

export function UlarTanggaRoomView({
  room,
  players,
  mySecret,
  messages,
  presence,
  myUid,
  myName,
  deviceUid,
  deviceName,
  onBeforeLeave,
  onExitToHub,
}: UlarTanggaRoomViewProps) {
  const actualDeviceUid = deviceUid ?? myUid;
  const actualDeviceName = deviceName ?? myName;

  const [mobileTab, setMobileTab] = useState<MobileTab>('papan');
  const [desktopRailTab, setDesktopRailTab] = useState<DesktopRailTab>('pemain');
  const [mobileDockDrawer, setMobileDockDrawer] = useState<DockDrawer>('none');
  const [showLobbyPreview, setShowLobbyPreview] = useState(false);
  const [showPrologue, setShowPrologue] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [targetUid, setTargetUid] = useState<string>('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isHost = room.hostUid === actualDeviceUid;
  const activePlayersCount = players.filter((p) => !p.isBrb).length;
  const uts = room.ularTanggaState;
  const scenarioPack = getUlarScenarioPack(
    uts?.scenarioId ?? room.ularTanggaSettings?.scenarioId,
  );

  const myHero = uts?.heroesByUid[myUid] ?? null;
  const myClassMeta = myHero ? ULAR_HERO_CLASSES[myHero.heroClass] : null;
  const myBag: UlarItemId[] = mySecret?.ularBag ?? [];
  const isMyTurn = Boolean(
    room.status === 'playing' && uts && uts.currentTurnUid === myUid,
  );

  const opponents = useMemo(() => {
    if (!uts) return [];
    return Object.values(uts.heroesByUid).filter((h) => h.uid !== myUid);
  }, [uts, myUid]);

  const effectiveTargetUid = useMemo(() => {
    if (targetUid && opponents.some((o) => o.uid === targetUid)) {
      return targetUid;
    }
    return opponents[0]?.uid ?? '';
  }, [targetUid, opponents]);

  const ownedTurnCoSeat = useMemo(() => {
    if (!uts || room.status !== 'playing' || uts.currentTurnUid === myUid) {
      return null;
    }
    return (
      players.find(
        (p) =>
          p.uid === uts.currentTurnUid &&
          (p.controllerUid ?? p.uid) === actualDeviceUid,
      ) ?? null
    );
  }, [uts, room.status, myUid, players, actualDeviceUid]);

  const rankedHeroes = useMemo(() => {
    if (!uts) return [];
    return Object.values(uts.heroesByUid).sort((a, b) => {
      if (b.tile !== a.tile) return b.tile - a.tile;
      if (b.gold !== a.gold) return b.gold - a.gold;
      return b.hp - a.hp;
    });
  }, [uts]);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(room.code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleCopyLink = async () => {
    try {
      const url = `${window.location.origin}?room=${room.code}`;
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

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

  const renderSkillAndBagBody = (mode: 'mobile' | 'desktop') => {
    if (!myHero || !uts || uts.phase !== 'turn_action') return null;
    const showSkill = mode === 'desktop' || mobileDockDrawer === 'skill';
    const showBag = mode === 'desktop' || mobileDockDrawer === 'bag';
    if (!showSkill && !showBag) return null;

    return (
      <div className="space-y-3 pt-2 border-t border-ym-border/35">
        {isMyTurn && opponents.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-ym-dim font-semibold">
              Sasaran Lawan:
            </span>
            <select
              value={effectiveTargetUid}
              onChange={(e) => setTargetUid(e.target.value)}
              className="flex-1 min-w-[160px] min-h-[38px] rounded-lg bg-ym-bg dark:bg-ym-elevated border border-ym-border/50 px-2.5 text-xs text-ym-ink focus:outline-none focus:border-ym-ink cursor-pointer dark:scheme-dark"
            >
              {opponents.map((opp) => (
                <option key={opp.uid} value={opp.uid}>
                  {opp.displayName} (Petak {opp.tile} · {opp.gold}G)
                </option>
              ))}
            </select>
          </div>
        )}

        {showSkill && (
          <div className="rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/40 p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-ym-ink">
                Skill: {myClassMeta?.skillName}
              </span>
              <span className="text-[11px] font-mono-tabular text-ym-dim">
                {myHero.skillCooldown > 0
                  ? `Cooldown ${myHero.skillCooldown}`
                  : 'Siap'}
              </span>
            </div>
            <p className="text-xs text-ym-secondary leading-snug">
              {myClassMeta?.skillDescription}
            </p>
            {isMyTurn && (
              <div className="flex flex-wrap gap-2">
                {myClassMeta?.needsTarget && opponents.length > 0 && (
                  <button
                    type="button"
                    disabled={
                      busy ||
                      uts.usedSkillThisTurn ||
                      myHero.skillCooldown > 0 ||
                      !effectiveTargetUid
                    }
                    onClick={() =>
                      runAction(() =>
                        activateUlarTanggaSkill({
                          roomId: room.id,
                          actorUid: myUid,
                          targetUid: effectiveTargetUid,
                        }),
                      )
                    }
                    className="flex-1 min-h-[40px] px-3 rounded-lg bg-ym-violet-solid hover:opacity-90 disabled:opacity-40 text-xs font-bold text-ym-on-violet transition-all cursor-pointer disabled:cursor-not-allowed"
                  >
                    Target Lawan
                  </button>
                )}
                <button
                  type="button"
                  disabled={
                    busy || uts.usedSkillThisTurn || myHero.skillCooldown > 0
                  }
                  onClick={() =>
                    runAction(() =>
                      activateUlarTanggaSkill({
                        roomId: room.id,
                        actorUid: myUid,
                        targetUid: null,
                      }),
                    )
                  }
                  className="flex-1 min-h-[40px] px-3 rounded-lg bg-ym-emerald-solid hover:opacity-90 disabled:opacity-40 text-xs font-bold text-ym-on-emerald transition-all cursor-pointer disabled:cursor-not-allowed"
                >
                  {myClassMeta?.needsTarget ? 'Pakai ke Diri Sendiri' : 'Aktifkan Skill'}
                </button>
              </div>
            )}
          </div>
        )}

        {showBag && (
          <div className="rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/40 p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-ym-ink inline-flex items-center gap-1.5">
                <Backpack className="w-3.5 h-3.5 text-ym-accent" />
                <span>Tas Rahasia ({myBag.length}/3)</span>
              </span>
              <span className="text-[11px] text-ym-dim">Hanya kamu yang lihat</span>
            </div>

            {myBag.length === 0 ? (
              <p className="text-xs text-ym-dim">
                Tas kosong. Mampir ke Peti Harta atau Kedai untuk isi item.
              </p>
            ) : (
              <div className="space-y-2">
                {myBag.map((itemId, idx) => {
                  const meta = ULAR_RPG_ITEMS[itemId];
                  return (
                    <div
                      key={`${itemId}-${idx}`}
                      className="flex items-center justify-between gap-2 rounded-lg bg-ym-surface/65 border border-ym-border/40 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-ym-ink truncate">
                          {meta.name}
                        </p>
                        <p className="text-[11px] text-ym-secondary truncate">
                          {meta.description}
                        </p>
                      </div>
                      {isMyTurn && (
                        <button
                          type="button"
                          disabled={busy || uts.usedItemThisTurn}
                          onClick={() =>
                            runAction(() =>
                              activateUlarTanggaItem({
                                roomId: room.id,
                                actorUid: myUid,
                                itemId,
                                targetUid: meta.needsTarget ? effectiveTargetUid : null,
                              }),
                            )
                          }
                          className="min-h-[36px] px-3 rounded-lg bg-ym-cta hover:bg-ym-cta-hover disabled:opacity-40 text-ym-cta-ink font-bold text-xs shrink-0 transition-colors cursor-pointer disabled:cursor-not-allowed"
                        >
                          Pakai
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
  };

  return (
    <div className="min-h-screen bg-ym-bg text-ym-ink flex flex-col">
      {/* Slim Non-Sticky Game Sub-Bar (avoids double sticky chrome under RoomControlStrip) */}
      <header className="bg-ym-surface/85 border-b border-ym-border/40">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold text-ym-ink truncate">
                <span className="text-ym-accent">Ular Tangga RP</span>
                <span className="text-ym-border mx-1.5">·</span>
                <span className="text-ym-ink">{scenarioPack.name}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyCode}
              title="Salin Kode Ruang"
              className="min-h-[32px] px-2 rounded-lg bg-ym-bg dark:bg-ym-elevated border border-ym-border/50 hover:border-ym-ink text-[11px] text-ym-ink inline-flex items-center gap-1 shrink-0 transition-colors cursor-pointer"
            >
              {copiedCode ? <Check className="w-3.5 h-3.5 text-ym-emerald" /> : <Copy className="w-3.5 h-3.5" />}
              <span className="font-mono-tabular font-bold">{room.code}</span>
            </button>
            <button
              type="button"
              onClick={handleCopyLink}
              className="hidden sm:inline-flex min-h-[32px] px-2.5 rounded-lg bg-ym-bg dark:bg-ym-elevated border border-ym-border/50 hover:border-ym-ink text-[11px] text-ym-ink items-center gap-1 shrink-0 transition-colors cursor-pointer"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-ym-emerald" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedLink ? 'Tautan Disalin' : 'Salin Link'}</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setGuideOpen((v) => !v)}
              className="min-h-[36px] px-2.5 rounded-lg bg-ym-bg dark:bg-ym-elevated border border-ym-border/50 hover:border-ym-ink text-xs font-semibold text-ym-ink inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-ym-accent" />
              <span className="hidden sm:inline">Kisah &amp; Panduan RP</span>
              <span className="sm:hidden">Panduan</span>
              {guideOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              onClick={handleLeave}
              className="min-h-[36px] px-2.5 rounded-lg bg-ym-bg dark:bg-ym-elevated hover:bg-ym-rose/10 border border-ym-border/50 hover:border-ym-rose/60 text-xs font-semibold text-ym-ink hover:text-ym-rose inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>
      </header>

      {/* Expandable RP Guide & Lore Drawer */}
      {guideOpen && (
        <div className="border-b border-ym-border/40 bg-ym-surface/60">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-ym-secondary">
            <div className="space-y-1">
              <p className="font-bold text-ym-accent">Prolog · {scenarioPack.name}</p>
              <p className="leading-relaxed">{scenarioPack.prologue}</p>
            </div>
            <div className="space-y-1">
              <p className="font-bold text-ym-emerald">Momen Roleplay</p>
              <p className="leading-relaxed">{scenarioPack.roleplayPrompt}</p>
            </div>
            <div className="space-y-1">
              <p className="font-bold text-ym-rose">Aturan Pingsan (Tanpa Eliminasi)</p>
              <p className="leading-relaxed">
                Jika HP menyentuh 0, petualang tidak tersingkir! Kamu mundur -8 petak, kehilangan separuh Koin, lalu bangkit lagi dengan HP penuh.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Mobile 3-Tab Switcher */}
      <div className="lg:hidden border-b border-ym-border/40 bg-ym-bg px-3 py-1.5 grid grid-cols-3 gap-1.5">
        {(
          [
            { id: 'papan', label: room.status === 'lobby' ? 'Lobi & Hero' : 'Papan & Aksi', icon: Dices },
            { id: 'pemain', label: `Petualang (${players.length})`, icon: Users },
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
                  : 'bg-ym-surface text-ym-ink border border-ym-border/40'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-3 sm:py-5">
        {error && (
          <div className="mb-3 rounded-xl bg-ym-rose/10 border border-ym-rose/45 px-4 py-2.5 text-xs sm:text-sm text-ym-rose font-medium">
            {error}
          </div>
        )}

        {/* LOBBY VIEW */}
        {room.status === 'lobby' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div
              className={`lg:col-span-8 space-y-4 ${
                mobileTab !== 'papan' ? 'hidden lg:block' : ''
              }`}
            >
              {/* Sticky Host Start Bar at top/bottom reach */}
              <div className="sticky bottom-2 z-20 lg:static bg-ym-surface border border-ym-border/55 rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg lg:shadow-none">
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-bold text-ym-ink truncate">
                    Siap Mendaki {scenarioPack.name}?
                  </h2>
                  <p className="text-xs text-ym-dim">
                    {activePlayersCount < 2
                      ? 'Minimal 2 pemain aktif (tidak BRB) untuk memulai.'
                      : `${activePlayersCount} petualang siap berebut Petak 100.`}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowLobbyPreview((v) => !v)}
                    className="lg:hidden min-h-[44px] px-3 rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/50 text-xs font-semibold text-ym-ink inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Eye className="w-4 h-4 text-ym-accent" />
                    <span>{showLobbyPreview ? 'Tutup Peta' : 'Lihat Peta'}</span>
                  </button>

                  {isHost ? (
                    <button
                      type="button"
                      disabled={busy || activePlayersCount < 2}
                      onClick={() => runAction(() => startUlarTanggaRound({ roomId: room.id }))}
                      className="flex-1 sm:flex-none min-h-[44px] px-5 rounded-xl bg-ym-cta hover:bg-ym-cta-hover disabled:opacity-45 text-ym-cta-ink font-black text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      <span>Mulai Petualangan</span>
                    </button>
                  ) : (
                    <span className="text-xs font-semibold text-ym-accent">
                      Menunggu Host memulai...
                    </span>
                  )}
                </div>
              </div>

              <UlarTanggaLobbySettings
                room={room}
                isHost={isHost}
                myUid={myUid}
                myName={myName}
              />

              {/* Preview Board: Collapsible on Mobile, Visible on Desktop */}
              <div className={showLobbyPreview ? 'block' : 'hidden lg:block'}>
                <UlarTanggaBoard
                  scenarioId={room.ularTanggaSettings?.scenarioId}
                  boardMode={room.ularTanggaSettings?.boardMode}
                  compact
                />
              </div>
            </div>

            <aside className="lg:col-span-4 space-y-4">
              <div className={mobileTab !== 'pemain' ? 'hidden lg:block' : ''}>
                <UlarTanggaPlayersPanel
                  room={room}
                  players={players}
                  presence={presence}
                  myUid={myUid}
                />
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

        {/* ACTIVE GAMEPLAY & ROUND END: TABLETOP COCKPIT */}
        {room.status !== 'lobby' && uts && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
            {/* LEFT COLUMN: Turn Strip + Interactive 10x10 Board */}
            <div
              className={`lg:col-span-7 space-y-3 ${
                mobileTab !== 'papan' ? 'hidden lg:block' : ''
              }`}
            >
              {/* Compact Turn & Last Roll Strip */}
              {room.status === 'playing' && (
                <div className="rounded-xl bg-ym-surface border border-ym-border/45 px-3.5 py-2.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                      <span className="font-mono-tabular font-bold text-ym-dim">
                        Giliran #{uts.turnNumber}
                      </span>
                      <span className="text-ym-border">·</span>
                      {isMyTurn ? (
                        <span className="font-black text-ym-accent">
                          Giliranmu ({myName})!
                        </span>
                      ) : ownedTurnCoSeat ? (
                        <span className="font-bold text-ym-emerald">
                          Giliran {ownedTurnCoSeat.displayName} (pilih kursi di strip atas)
                        </span>
                      ) : (
                        <span className="font-semibold text-ym-ink">
                          Menunggu {uts.currentTurnName}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowPrologue((v) => !v)}
                      className="text-[11px] font-semibold text-ym-accent hover:text-ym-ink inline-flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <ScrollText className="w-3 h-3" />
                      <span>{showPrologue ? 'Tutup Prolog' : 'Prolog'}</span>
                    </button>
                  </div>

                  {uts.lastRoll && (
                    <p className="text-xs text-ym-secondary leading-snug">
                      {uts.lastRoll.summary}
                    </p>
                  )}

                  {showPrologue && (
                    <p className="text-xs text-ym-secondary pt-1.5 border-t border-ym-border/35 leading-relaxed">
                      {scenarioPack.prologue}
                    </p>
                  )}
                </div>
              )}

              {/* Interactive Board (tap any tile to inspect) */}
              <UlarTanggaBoard state={uts} />
            </div>

            {/* RIGHT COLUMN / MOBILE BOTTOM DOCK: Command Cockpit + Tabbed Social/Log */}
            <div className="lg:col-span-5 space-y-4">
              {/* Mobile & Desktop Gameplay Cockpit (visible on desktop OR mobile 'papan' tab) */}
              <div className={mobileTab !== 'papan' ? 'hidden lg:block space-y-4' : 'space-y-3'}>
                {/* Round End Podium Banner */}
                {room.status === 'round_end' && (
                  <section className="rounded-2xl bg-ym-surface border border-ym-accent/65 p-4 sm:p-5 space-y-4">
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-ym-accent flex items-center gap-1.5">
                        <Trophy className="w-4 h-4" />
                        <span>Petualangan Selesai</span>
                      </p>
                      <h2 className="text-xl sm:text-2xl font-black text-ym-ink">
                        {uts.winnerName ?? 'Juara'} Menaklukkan Petak 100!
                      </h2>
                    </div>

                    {isHost && (
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            runAction(() => startUlarTanggaRound({ roomId: room.id }))
                          }
                          className="flex-1 min-h-[44px] px-4 rounded-xl bg-ym-cta hover:bg-ym-cta-hover disabled:opacity-50 text-ym-cta-ink font-black text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <RotateCcw className="w-4 h-4" />
                          <span>Main Ronde Baru</span>
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            runAction(() => returnUlarTanggaToLobby({ roomId: room.id }))
                          }
                          className="min-h-[44px] px-4 rounded-xl bg-ym-bg dark:bg-ym-elevated hover:bg-ym-surface border border-ym-border/50 text-ym-ink font-semibold text-xs sm:text-sm cursor-pointer disabled:cursor-not-allowed"
                        >
                          Ke Lobi
                        </button>
                      </div>
                    )}

                    <div className="space-y-2">
                      {rankedHeroes.map((hero, idx) => {
                        const pts = idx === 0 ? 5 : idx === 1 ? 3 : idx === 2 ? 2 : 1;
                        return (
                          <div
                            key={hero.uid}
                            className={`rounded-xl px-3 py-2 border flex items-center justify-between gap-2 ${
                              idx === 0
                                ? 'bg-ym-accent/15 border-ym-accent'
                                : 'bg-ym-bg dark:bg-ym-elevated border-ym-border/40'
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="text-xs sm:text-sm font-bold text-ym-ink truncate">
                                #{idx + 1} {hero.displayName}
                              </p>
                              <p className="text-[11px] text-ym-dim font-mono-tabular">
                                Petak {hero.tile} · {hero.gold}G · {hero.monstersDefeated} Monster
                              </p>
                            </div>
                            <span className="font-mono-tabular text-xs sm:text-sm font-black text-ym-emerald shrink-0">
                              +{pts} poin
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}

                {/* Shared Focal Encounter Stage (visible to ALL players during Monster/Shop) */}
                {room.status === 'playing' &&
                  uts.phase === 'encounter' &&
                  uts.activeEncounter && (
                    <section className="rounded-2xl bg-ym-surface border border-ym-accent p-4 space-y-3 shadow-lg">
                      {uts.activeEncounter.type === 'monster' ? (
                        <>
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-[11px] font-bold text-ym-rose">
                                Duel Monster · Petak {uts.activeEncounter.tile}
                              </p>
                              <h3 className="text-lg font-black text-ym-ink mt-0.5">
                                {uts.activeEncounter.monsterName}
                              </h3>
                              <p className="text-xs text-ym-secondary mt-1">
                                {uts.activeEncounter.monsterFlavor}
                              </p>
                            </div>
                            <div className="text-right font-mono-tabular text-xs shrink-0 space-y-0.5">
                              <p className="text-ym-rose font-bold">
                                Power {uts.activeEncounter.monsterPower}
                              </p>
                              <p className="text-ym-rose">
                                -{uts.activeEncounter.monsterDamage} HP
                              </p>
                              <p className="text-ym-accent font-semibold">
                                +{uts.activeEncounter.monsterRewardGold}G
                              </p>
                            </div>
                          </div>

                          {isMyTurn ? (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                runAction(() =>
                                  resolveUlarTanggaEncounter({
                                    roomId: room.id,
                                    actorUid: myUid,
                                    decision: 'attack',
                                  }),
                                )
                              }
                              className="w-full min-h-[48px] rounded-xl bg-ym-rose-solid hover:opacity-90 disabled:opacity-50 text-ym-on-rose font-black text-sm inline-flex items-center justify-center gap-2 transition-all cursor-pointer disabled:cursor-not-allowed"
                            >
                              <Swords className="w-4 h-4" />
                              <span>
                                Lawan! (Dadu 1–6 +{myClassMeta?.combatBonus ?? 0} Kelas)
                              </span>
                            </button>
                          ) : (
                            <p className="text-xs font-semibold text-ym-accent bg-ym-bg dark:bg-ym-elevated border border-ym-border/40 rounded-xl px-3 py-2.5 text-center">
                              {uts.currentTurnName} bersiap melawan {uts.activeEncounter.monsterName}...
                            </p>
                          )}
                        </>
                      ) : (
                        <>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p className="text-[11px] font-bold text-ym-cyan flex items-center gap-1.5">
                                <Store className="w-3.5 h-3.5" />
                                <span>{scenarioPack.merchantLabel} · Petak {uts.activeEncounter.tile}</span>
                              </p>
                              <p className="text-xs text-ym-secondary mt-0.5">
                                {isMyTurn
                                  ? `Pilih maks. 1 item ke Tas Rahasia (${myBag.length}/3 slot) atau lewati.`
                                  : `${uts.currentTurnName} sedang berbelanja item rahasia...`}
                              </p>
                            </div>
                            {isMyTurn && myHero && (
                              <span className="font-mono-tabular text-xs font-bold text-ym-accent">
                                {myHero.gold}G
                              </span>
                            )}
                          </div>

                          {isMyTurn && myHero && (
                            <>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {ULAR_ITEM_IDS.map((itemId) => {
                                  const item = ULAR_RPG_ITEMS[itemId];
                                  const canBuy = myBag.length < 3 && myHero.gold >= item.price;
                                  return (
                                    <button
                                      key={itemId}
                                      type="button"
                                      disabled={busy || !canBuy}
                                      onClick={() =>
                                        runAction(() =>
                                          resolveUlarTanggaEncounter({
                                            roomId: room.id,
                                            actorUid: myUid,
                                            decision: 'buy',
                                            buyItemId: itemId,
                                          }),
                                        )
                                      }
                                      className="text-left rounded-xl p-2.5 border border-ym-border/45 bg-ym-bg dark:bg-ym-elevated hover:border-ym-cyan disabled:opacity-40 transition-colors space-y-0.5 cursor-pointer disabled:cursor-not-allowed"
                                    >
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs font-bold text-ym-ink">{item.name}</span>
                                        <span className="font-mono-tabular text-xs font-bold text-ym-accent">
                                          {item.price}G
                                        </span>
                                      </div>
                                      <p className="text-[11px] text-ym-dim leading-snug">
                                        {item.description}
                                      </p>
                                    </button>
                                  );
                                })}
                              </div>

                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  runAction(() =>
                                    resolveUlarTanggaEncounter({
                                      roomId: room.id,
                                      actorUid: myUid,
                                      decision: 'skip',
                                    }),
                                  )
                                }
                                className="w-full min-h-[42px] rounded-xl bg-ym-bg dark:bg-ym-elevated hover:bg-ym-surface border border-ym-border/50 text-ym-ink font-bold text-xs sm:text-sm transition-colors cursor-pointer disabled:cursor-not-allowed"
                              >
                                Lewati &amp; Akhiri Giliran
                              </button>
                            </>
                          )}
                        </>
                      )}
                    </section>
                  )}

                {/* Thumb-Reach Hero Command Dock (Sticky on Mobile, Top Rail on Desktop) */}
                {myHero && room.status === 'playing' && (
                  <section className="sticky bottom-2 z-20 lg:static rounded-2xl bg-ym-surface border border-ym-border/55 p-3 sm:p-4 space-y-3 shadow-xl lg:shadow-none">
                    {/* Compact Hero Stats Header */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <UlarHeroPawn
                          heroClass={myHero.heroClass}
                          displayName={myHero.displayName}
                          avatarColor={myHero.avatarColor}
                          artStyle={scenarioPack.artStyle}
                          size="sm"
                          isTurn={isMyTurn}
                          shielded={myHero.shielded}
                          bonusSteps={myHero.bonusSteps}
                          showInitialBadge={false}
                        />
                        <div className="min-w-0">
                          <p className="text-[11px] text-ym-dim truncate">
                            {myHero.displayName}
                          </p>
                          <p className="text-sm font-black truncate text-ym-ink">
                            {myClassMeta?.name} · Petak {myHero.tile}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-end gap-2.5 text-xs font-mono-tabular shrink-0">
                        <span className="inline-flex items-center gap-1 text-ym-rose font-bold">
                          <Heart className="w-3.5 h-3.5" />
                          {myHero.hp}/{myHero.maxHp}
                        </span>
                        <span className="inline-flex items-center gap-1 text-ym-accent font-bold">
                          <Coins className="w-3.5 h-3.5" />
                          {myHero.gold}G
                        </span>
                        {myHero.shielded && (
                          <span className="inline-flex items-center gap-0.5 text-ym-cyan font-bold" title="Perisai Aktif">
                            <Shield className="w-3.5 h-3.5" />
                          </span>
                        )}
                        {myHero.bonusSteps > 0 && (
                          <span className="inline-flex items-center gap-0.5 text-ym-emerald font-bold">
                            <Zap className="w-3.5 h-3.5" />+{myHero.bonusSteps}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Unified 3D Dice + Primary Roll CTA Row */}
                    {uts.phase === 'turn_action' && (
                      <div className="flex items-center gap-3">
                        <div className="shrink-0">
                          <UlarDice3D
                            value={uts.lastRoll?.dice ?? null}
                            bonus={uts.lastRoll?.bonus ?? 0}
                            rollKey={getUlarRollSignature(uts) || 'initial'}
                            rollerName={uts.lastRoll?.displayName ?? null}
                            artStyle={scenarioPack.artStyle}
                            compact
                          />
                        </div>

                        <div className="flex-1 min-w-0 space-y-2">
                          {isMyTurn ? (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                runAction(() =>
                                  rollUlarTanggaDice({
                                    roomId: room.id,
                                    actorUid: myUid,
                                  }),
                                )
                              }
                              className="w-full min-h-[50px] px-3 rounded-xl bg-ym-cta hover:bg-ym-cta-hover disabled:opacity-50 text-ym-cta-ink font-black text-sm sm:text-base inline-flex items-center justify-center gap-2 shadow-md transition-colors cursor-pointer disabled:cursor-not-allowed"
                            >
                              <Dices className="w-5 h-5 shrink-0" />
                              <span className="truncate">
                                {busy ? 'Melempar...' : 'Lempar Dadu (1–6)'}
                                {myHero.bonusSteps > 0 ? ` +${myHero.bonusSteps}` : ''}
                              </span>
                            </button>
                          ) : (
                            <div className="min-h-[50px] rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/40 px-3 py-2 flex items-center justify-center text-center">
                              <p className="text-xs font-semibold text-ym-secondary">
                                {ownedTurnCoSeat
                                  ? `Pilih kursi ${ownedTurnCoSeat.displayName} di strip atas`
                                  : `Menunggu ${uts.currentTurnName}...`}
                              </p>
                            </div>
                          )}

                          {/* Mobile Quick Toggle Buttons for Skill & Bag */}
                          <div className="lg:hidden grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setMobileDockDrawer((prev) =>
                                  prev === 'skill' ? 'none' : 'skill',
                                )
                              }
                              className={`min-h-[38px] px-2.5 rounded-lg border text-xs font-bold inline-flex items-center justify-between gap-1 transition-colors cursor-pointer ${
                                mobileDockDrawer === 'skill'
                                  ? 'bg-ym-emerald-solid border-ym-emerald-solid text-ym-on-emerald'
                                  : 'bg-ym-bg dark:bg-ym-elevated border-ym-border/45 text-ym-ink'
                              }`}
                            >
                              <span className="truncate">Skill</span>
                              <span className={`text-[10px] font-mono-tabular ${mobileDockDrawer === 'skill' ? 'opacity-85' : 'text-ym-dim'}`}>
                                {myHero.skillCooldown > 0 ? `CD ${myHero.skillCooldown}` : 'Siap'}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                setMobileDockDrawer((prev) =>
                                  prev === 'bag' ? 'none' : 'bag',
                                )
                              }
                              className={`min-h-[38px] px-2.5 rounded-lg border text-xs font-bold inline-flex items-center justify-between gap-1 transition-colors cursor-pointer ${
                                mobileDockDrawer === 'bag'
                                  ? 'bg-ym-accent-solid border-ym-accent-solid text-ym-on-accent'
                                  : 'bg-ym-bg dark:bg-ym-elevated border-ym-border/45 text-ym-ink'
                              }`}
                            >
                              <span className="inline-flex items-center gap-1 truncate">
                                <Backpack className="w-3.5 h-3.5 shrink-0" />
                                <span>Tas</span>
                              </span>
                              <span className={`text-[10px] font-mono-tabular ${mobileDockDrawer === 'bag' ? 'opacity-85' : 'text-ym-dim'}`}>
                                {myBag.length}/3
                              </span>
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Mobile Expandable Skill/Bag Drawer */}
                    <div className="lg:hidden">{renderSkillAndBagBody('mobile')}</div>

                    {/* Desktop Inline Skill & Bag */}
                    <div className="hidden lg:block">{renderSkillAndBagBody('desktop')}</div>
                  </section>
                )}
              </div>

              {/* Desktop Tabbed Social / Party / Adventure Log Rail */}
              <div className="hidden lg:block space-y-3">
                <div className="grid grid-cols-3 gap-1.5 bg-ym-surface border border-ym-border/45 rounded-xl p-1">
                  {(
                    [
                      { id: 'pemain', label: `Petualang (${players.length})`, icon: Users },
                      { id: 'obrolan', label: `Obrolan (${messages.length})`, icon: MessageSquare },
                      { id: 'catatan', label: 'Catatan', icon: ScrollText },
                    ] as const
                  ).map((tab) => {
                    const Icon = tab.icon;
                    const active = desktopRailTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setDesktopRailTab(tab.id)}
                        className={`min-h-[36px] rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                          active
                            ? 'bg-ym-cta text-ym-cta-ink'
                            : 'text-ym-secondary hover:text-ym-ink'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                {desktopRailTab === 'pemain' && (
                  <UlarTanggaPlayersPanel
                    room={room}
                    players={players}
                    presence={presence}
                    myUid={myUid}
                  />
                )}

                {desktopRailTab === 'catatan' && (
                  <section className="bg-ym-surface border border-ym-border/45 rounded-2xl p-4 space-y-3 max-h-[420px] overflow-y-auto overscroll-contain">
                    <h3 className="text-xs font-bold text-ym-dim">
                      Catatan Petualangan
                    </h3>
                    <ul className="space-y-2 text-xs text-ym-secondary">
                      {uts.eventLog.map((line, i) => (
                        <li
                          key={i}
                          className={i === 0 ? 'text-ym-ink font-semibold' : 'text-ym-dim'}
                        >
                          {line}
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
              </div>

              {/* Mobile Players + Adventure Log Tab */}
              {mobileTab === 'pemain' && (
                <div className="lg:hidden space-y-4">
                  <UlarTanggaPlayersPanel
                    room={room}
                    players={players}
                    presence={presence}
                    myUid={myUid}
                  />

                  <section className="bg-ym-surface border border-ym-border/45 rounded-2xl p-4 space-y-3">
                    <h3 className="text-xs font-bold text-ym-dim">
                      Catatan Petualangan
                    </h3>
                    <ul className="space-y-1.5 text-xs text-ym-secondary max-h-60 overflow-y-auto overscroll-contain">
                      {uts.eventLog.map((line, i) => (
                        <li
                          key={i}
                          className={i === 0 ? 'text-ym-ink font-semibold' : 'text-ym-dim'}
                        >
                          {line}
                        </li>
                      ))}
                    </ul>
                  </section>
                </div>
              )}

              {/* Shared Chat Panel (kept mounted for both mobile 'obrolan' tab and desktop 'obrolan' rail tab) */}
              <div
                className={
                  mobileTab === 'obrolan'
                    ? desktopRailTab === 'obrolan'
                      ? 'block'
                      : 'block lg:hidden'
                    : desktopRailTab === 'obrolan'
                      ? 'hidden lg:block'
                      : 'hidden'
                }
              >
                <RoomChatPanel
                  roomId={room.id}
                  myUid={actualDeviceUid}
                  myName={actualDeviceName}
                  messages={messages}
                />
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
