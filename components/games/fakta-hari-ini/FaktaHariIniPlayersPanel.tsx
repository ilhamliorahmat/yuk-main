'use client';

import React from 'react';
import { Crown, Search, ShieldCheck, Users } from 'lucide-react';
import type {
  PlayerSecretDoc,
  PresenceEntry,
  RoomDoc,
  RoomPlayerDoc,
} from '@/lib/games/types';

interface FaktaHariIniPlayersPanelProps {
  room: RoomDoc;
  players: RoomPlayerDoc[];
  mySecret: PlayerSecretDoc | null;
  presence: Record<string, PresenceEntry>;
  myUid: string;
}

export function FaktaHariIniPlayersPanel({
  room,
  players,
  mySecret,
  presence,
  myUid,
}: FaktaHariIniPlayersPanelProps) {
  const fakta = room.faktaState;
  const amIBluffer = Boolean(mySecret && mySecret.isGuesser === false);
  const visibleTruthTellerUid =
    room.status === 'round_end'
      ? fakta?.revealedTruthTellerUid
      : amIBluffer
        ? mySecret?.truthTellerUid
        : undefined;

  return (
    <section className="bg-ym-surface border border-ym-border/45 rounded-2xl p-4 sm:p-5 space-y-4 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-ym-violet shrink-0" />
          <h2 className="font-display text-sm font-bold text-ym-ink">
            Urutan &amp; Skor Pemain
          </h2>
        </div>
        <span className="text-xs font-mono-tabular font-semibold text-ym-dim">
          {players.length}/12
        </span>
      </div>

      <div className="divide-y divide-ym-border/30 rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/45">
        {players.map((player, index) => {
          const isMe = player.uid === myUid;
          const isOnline = presence[player.controllerUid ?? player.uid]?.online ?? true;
          const isGuesser = room.status !== 'lobby' && fakta?.guesserUid === player.uid;
          const isPhaseController =
            room.status === 'playing' && fakta?.phaseControllerUid === player.uid;
          const isKnownTruthTeller =
            room.status !== 'lobby' && visibleTruthTellerUid === player.uid;

          return (
            <div
              key={player.uid}
              className={`px-3.5 py-3 flex items-center justify-between gap-3 ${
                player.isBrb ? 'opacity-65' : ''
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold text-white shrink-0 font-mono-tabular shadow-xs"
                  style={{ backgroundColor: player.avatarColor || '#5B4670' }}
                >
                  {index + 1}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-sm font-bold text-ym-ink truncate">
                    <span className="truncate">{player.displayName}</span>
                    {isMe && <span className="text-[11px] font-normal text-ym-dim">(Kamu)</span>}
                    {player.isHost && (
                      <Crown className="w-3.5 h-3.5 text-ym-accent shrink-0" aria-label="Host" />
                    )}
                    {player.isNumpang && (
                      <span className="text-[11px] font-bold text-ym-emerald shrink-0">
                        Numpang
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-ym-dim flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                    {player.isBrb ? (
                      <span className="text-ym-accent font-bold">BRB</span>
                    ) : isGuesser ? (
                      <span className="text-ym-accent font-bold inline-flex items-center gap-1">
                        <Search className="w-3 h-3" />
                        <span>Penebak</span>
                      </span>
                    ) : room.status !== 'lobby' ? (
                      <span
                        className={
                          isKnownTruthTeller
                            ? 'text-ym-emerald font-bold inline-flex items-center gap-1'
                            : 'text-ym-violet font-bold'
                        }
                      >
                        {isKnownTruthTeller && <ShieldCheck className="w-3 h-3" />}
                        <span>{isKnownTruthTeller ? 'Pembawa Fakta' : 'Tim Bluffer'}</span>
                      </span>
                    ) : (
                      <span>{isOnline ? 'Siap' : 'Offline'}</span>
                    )}

                    {isPhaseController && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-ym-secondary font-medium">Pengendali Fase</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="text-right shrink-0">
                <span className="font-mono-tabular text-sm font-black text-ym-ink block">
                  {player.score}
                </span>
                <span className="text-[11px] text-ym-dim">poin</span>
              </div>
            </div>
          );
        })}
      </div>

      <p className="text-[11px] text-ym-secondary leading-relaxed">
        Urutan nomor menentukan giliran <strong className="text-ym-ink">Penebak</strong> di
        setiap ronde secara bergiliran.
      </p>
    </section>
  );
}
