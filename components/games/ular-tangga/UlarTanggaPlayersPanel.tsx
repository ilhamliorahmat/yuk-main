'use client';

import React, { useMemo } from 'react';
import { Coins, Crown, Shield, Swords, Users } from 'lucide-react';
import {
  getUlarScenarioPack,
  sanitizeUlarTanggaSettings,
  ULAR_HERO_CLASSES,
} from '@/lib/games/ular-tangga/packs';
import type { PresenceEntry, RoomDoc, RoomPlayerDoc } from '@/lib/games/types';
import { UlarHeroPawn } from './UlarHeroPawn';

interface UlarTanggaPlayersPanelProps {
  room: RoomDoc;
  players: RoomPlayerDoc[];
  presence: Record<string, PresenceEntry>;
  myUid: string;
}

export function UlarTanggaPlayersPanel({
  room,
  players,
  presence,
  myUid,
}: UlarTanggaPlayersPanelProps) {
  const uts = room.ularTanggaState;
  const settings = sanitizeUlarTanggaSettings(room.ularTanggaSettings);
  const scenarioPack = getUlarScenarioPack(uts?.scenarioId ?? settings.scenarioId);

  const orderedPlayers = useMemo(() => {
    if (!uts || room.status === 'lobby') return players;
    return [...players].sort((a, b) => {
      const ha = uts.heroesByUid[a.uid];
      const hb = uts.heroesByUid[b.uid];
      if (!ha && !hb) return b.score - a.score;
      if (!ha) return 1;
      if (!hb) return -1;
      if (hb.tile !== ha.tile) return hb.tile - ha.tile;
      return hb.gold - ha.gold;
    });
  }, [players, uts, room.status]);

  return (
    <section className="bg-ym-surface border border-ym-border/45 rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-ym-accent shrink-0" />
          <h2 className="text-sm font-bold text-ym-ink">Petualang &amp; Posisi</h2>
        </div>
        <span className="text-xs font-mono-tabular text-ym-dim">
          {players.length}/12
        </span>
      </div>

      <div className="divide-y divide-ym-border/35 rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/40">
        {orderedPlayers.map((player) => {
          const isMe = player.uid === myUid;
          const isOnline = presence[player.controllerUid ?? player.uid]?.online ?? true;
          const hero = uts?.heroesByUid[player.uid];
          const isCurrentTurn =
            room.status === 'playing' && uts?.currentTurnUid === player.uid;
          const lobbyChoice = settings.classSelectionByUid[player.uid] ?? 'acak';
          const classLabel = hero
            ? ULAR_HERO_CLASSES[hero.heroClass].name
            : lobbyChoice === 'acak'
              ? 'Kelas Acak'
              : ULAR_HERO_CLASSES[lobbyChoice]?.name ?? 'Kelas Acak';

          return (
            <div
              key={player.uid}
              className={`px-3.5 py-3 space-y-2 transition-colors ${
                isCurrentTurn
                  ? 'bg-ym-accent/12'
                  : player.isBrb
                    ? 'opacity-65'
                    : ''
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="relative shrink-0">
                    {hero || (lobbyChoice !== 'acak' && lobbyChoice in ULAR_HERO_CLASSES) ? (
                      <UlarHeroPawn
                        heroClass={hero ? hero.heroClass : (lobbyChoice as Exclude<typeof lobbyChoice, 'acak'>)}
                        displayName={player.displayName}
                        avatarColor={player.avatarColor || '#6E514A'}
                        artStyle={scenarioPack.artStyle}
                        size="sm"
                        isTurn={isCurrentTurn}
                        shielded={Boolean(hero?.shielded)}
                        bonusSteps={hero?.bonusSteps ?? 0}
                      />
                    ) : (
                      <div
                        className={`w-9 h-9 rounded-lg flex items-center justify-center text-xs font-bold text-white border ${
                          isCurrentTurn ? 'border-ym-ink ring-2 ring-ym-ink/30' : 'border-ym-border/40'
                        }`}
                        style={{ backgroundColor: player.avatarColor || '#6E514A' }}
                      >
                        {player.displayName.slice(0, 1).toUpperCase()}
                      </div>
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-sm font-semibold text-ym-ink truncate">
                      <span className="truncate">{player.displayName}</span>
                      {isMe && <span className="text-[11px] font-normal text-ym-cyan">(Kamu)</span>}
                      {player.isHost && (
                        <Crown className="w-3.5 h-3.5 text-ym-accent shrink-0" aria-label="Host" />
                      )}
                      {player.isNumpang && (
                        <span className="text-[11px] font-medium text-ym-emerald shrink-0">
                          Numpang
                        </span>
                      )}
                    </div>

                    <div className="text-xs text-ym-dim flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                      <span>{classLabel}</span>
                      {!isOnline && (
                        <>
                          <span>·</span>
                          <span className="text-ym-dim font-medium">Offline</span>
                        </>
                      )}
                      {player.isBrb && (
                        <>
                          <span>·</span>
                          <span className="text-ym-accent font-semibold">BRB</span>
                        </>
                      )}
                      {isCurrentTurn && (
                        <>
                          <span>·</span>
                          <span className="text-ym-accent font-bold">Giliran Aktif</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  {hero && room.status !== 'lobby' ? (
                    <>
                      <span className="font-mono-tabular text-sm font-black text-ym-accent block">
                        Petak {hero.tile}
                      </span>
                      <span className="text-[11px] font-mono-tabular text-ym-dim">
                        {player.score} poin
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="font-mono-tabular text-sm font-bold text-ym-ink block">
                        {player.score}
                      </span>
                      <span className="text-[11px] text-ym-dim">poin</span>
                    </>
                  )}
                </div>
              </div>

              {hero && room.status !== 'lobby' && (
                <div className="space-y-1.5 pl-10">
                  <div className="flex items-center justify-between text-[11px] font-mono-tabular">
                    <span className="text-ym-rose font-semibold">
                      HP {hero.hp}/{hero.maxHp}
                    </span>
                    <div className="flex items-center gap-2.5">
                      {hero.shielded && (
                        <span className="inline-flex items-center gap-0.5 text-ym-cyan font-semibold">
                          <Shield className="w-3 h-3" /> Perisai
                        </span>
                      )}
                      {hero.monstersDefeated > 0 && (
                        <span className="inline-flex items-center gap-0.5 text-ym-rose">
                          <Swords className="w-3 h-3" /> {hero.monstersDefeated}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-0.5 text-ym-accent font-bold">
                        <Coins className="w-3 h-3" /> {hero.gold}G
                      </span>
                    </div>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-ym-surface overflow-hidden">
                    <div
                      className="h-full rounded-full bg-ym-rose-solid transition-all duration-300"
                      style={{
                        width: `${Math.max(0, Math.min(100, (hero.hp / Math.max(1, hero.maxHp)) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
