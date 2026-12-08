'use client';

import React from 'react';
import { Coffee, Crown, Layers, Skull, Users } from 'lucide-react';
import type { PresenceEntry, RoomDoc, RoomPlayerDoc } from '@/lib/games/types';
import { MejaChamberIndicator } from './MejaCardGraphic';

interface MejaPembohongPlayersPanelProps {
  room: RoomDoc;
  players: RoomPlayerDoc[];
  presence: Record<string, PresenceEntry>;
  myUid: string;
}

export function MejaPembohongPlayersPanel({
  room,
  players,
  presence,
  myUid,
}: MejaPembohongPlayersPanelProps) {
  const mp = room.mejaPembohongState;
  const eliminatedSet = new Set(mp?.eliminatedUids ?? []);
  const sorted = [...players].sort((a, b) => b.score - a.score);

  return (
    <div className="rounded-2xl bg-ym-surface border border-ym-border/45 p-4 space-y-3">
      <div className="flex items-center justify-between border-b border-ym-border/35 pb-2.5">
        <h3 className="text-sm font-bold text-ym-ink flex items-center gap-2">
          <Users className="w-4 h-4 text-ym-emerald" />
          Pemain di Meja
        </h3>
        <span className="text-xs text-ym-dim tabular-nums">{players.length}/12 kursi</span>
      </div>

      <div className="space-y-2">
        {sorted.map((p) => {
          const isOnline = presence[p.uid]?.online ?? true;
          const isTurn = Boolean(mp && mp.phase === 'playing' && mp.currentTurnUid === p.uid);
          const isEliminated = eliminatedSet.has(p.uid);
          const cardCount = mp?.handCountByUid[p.uid] ?? 0;
          const shotsTaken = mp?.shotsTakenByUid[p.uid] ?? 0;

          return (
            <div
              key={p.uid}
              className={`rounded-xl border px-3 py-2.5 flex items-center justify-between gap-2 ${
                isEliminated
                  ? 'bg-ym-rose/10 border-ym-rose/45 opacity-70'
                  : isTurn
                    ? 'bg-ym-emerald/12 border-ym-emerald'
                    : p.uid === myUid
                      ? 'bg-ym-cyan/10 border-ym-cyan/50'
                      : 'bg-ym-bg dark:bg-ym-elevated border-ym-border/40'
              }`}
            >
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      isOnline ? 'bg-ym-emerald' : 'bg-ym-border'
                    }`}
                  />
                  <span
                    className={`text-xs font-bold truncate ${
                      isEliminated ? 'line-through text-ym-dim' : 'text-ym-ink'
                    }`}
                  >
                    {p.displayName}
                  </span>
                  {p.isHost && <Crown className="w-3.5 h-3.5 text-ym-accent shrink-0" />}
                  {p.isBrb && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-ym-accent">
                      <Coffee className="w-3 h-3" /> BRB
                    </span>
                  )}
                </div>

                {mp && mp.participantUids.includes(p.uid) && (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ym-dim">
                    {isEliminated ? (
                      <span className="inline-flex items-center gap-1 text-ym-rose font-semibold">
                        <Skull className="w-3 h-3" />
                        Tersingkir
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-ym-ink font-mono tabular-nums">
                        <Layers className="w-3 h-3 text-ym-emerald" />
                        {cardCount} kartu
                      </span>
                    )}

                    {mp.mode === 'silinder' && (
                      <MejaChamberIndicator
                        shotsTaken={shotsTaken}
                        eliminated={isEliminated}
                        compact
                      />
                    )}
                  </div>
                )}
              </div>

              <div className="text-right shrink-0">
                <span className="font-mono text-sm font-black text-ym-accent tabular-nums block">
                  {p.score} pt
                </span>
                {isTurn && (
                  <span className="text-[10px] font-bold text-ym-emerald">
                    Giliran
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
