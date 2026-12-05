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
    <div className="rounded-2xl bg-[#D1CCDC] border border-[#886F68]/45 p-4 space-y-3">
      <div className="flex items-center justify-between border-b border-[#886F68]/35 pb-2.5">
        <h3 className="text-sm font-bold text-[#3D2C2E] flex items-center gap-2">
          <Users className="w-4 h-4 text-[#166534]" />
          Pemain di Meja
        </h3>
        <span className="text-xs text-[#564B4D] tabular-nums">{players.length}/12 kursi</span>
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
                  ? 'bg-[#9F1239]/8 border-[#9F1239]/45 opacity-70'
                  : isTurn
                    ? 'bg-[#166534]/12 border-[#166534]'
                    : p.uid === myUid
                      ? 'bg-[#2C5968]/10 border-[#2C5968]/50'
                      : 'bg-[#F5EDF0] border-[#886F68]/40'
              }`}
            >
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      isOnline ? 'bg-[#166534]' : 'bg-[#886F68]'
                    }`}
                  />
                  <span
                    className={`text-xs font-bold truncate ${
                      isEliminated ? 'line-through text-[#564B4D]' : 'text-[#3D2C2E]'
                    }`}
                  >
                    {p.displayName}
                  </span>
                  {p.isHost && <Crown className="w-3.5 h-3.5 text-[#6E514A] shrink-0" />}
                  {p.isBrb && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#6E514A]">
                      <Coffee className="w-3 h-3" /> BRB
                    </span>
                  )}
                </div>

                {mp && mp.participantUids.includes(p.uid) && (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#564B4D]">
                    {isEliminated ? (
                      <span className="inline-flex items-center gap-1 text-[#9F1239] font-semibold">
                        <Skull className="w-3 h-3" />
                        Tersingkir
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[#3D2C2E] font-mono tabular-nums">
                        <Layers className="w-3 h-3 text-[#166534]" />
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
                <span className="font-mono text-sm font-black text-[#6E514A] tabular-nums block">
                  {p.score} pt
                </span>
                {isTurn && (
                  <span className="text-[10px] font-bold text-[#166534]">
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
