'use client';

import React, { useState } from 'react';
import { Crown, Gavel, MessageCircleQuestion, Users } from 'lucide-react';
import type { PresenceEntry, RoomDoc, RoomPlayerDoc } from '@/lib/games/types';
import { initiateAccusationVote } from '@/lib/platform/room-service';

interface PlayersAndVotePanelProps {
  room: RoomDoc;
  players: RoomPlayerDoc[];
  presence: Record<string, PresenceEntry>;
  myUid: string;
  myName: string;
}

export function PlayersAndVotePanel({
  room,
  players,
  presence,
  myUid,
  myName,
}: PlayersAndVotePanelProps) {
  const [accusingUid, setAccusingUid] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleAccuse = async (target: RoomPlayerDoc) => {
    if (room.status !== 'playing' || accusingUid) return;
    setAccusingUid(target.uid);
    setErrorMsg(null);
    try {
      await initiateAccusationVote({
        roomId: room.id,
        initiatorUid: myUid,
        initiatorName: myName,
        targetUid: target.uid,
        targetName: target.displayName,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memulai voting.');
    } finally {
      setAccusingUid(null);
    }
  };

  const sortedPlayers = [...players].sort((a, b) => b.score - a.score);

  return (
    <section className="bg-ym-surface border border-ym-border/45 rounded-2xl p-4 sm:p-5 space-y-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-ym-rose shrink-0" />
          <h2 className="font-display text-sm sm:text-base font-bold text-ym-ink">
            Daftar Pemain
          </h2>
        </div>
        <span className="text-xs text-ym-dim font-mono-tabular font-semibold">
          {players.length} Pemain
        </span>
      </div>

      {errorMsg && (
        <div className="rounded-xl bg-ym-rose/10 border border-ym-rose/40 px-3 py-2 text-xs font-medium text-ym-rose">
          {errorMsg}
        </div>
      )}

      <div className="divide-y divide-ym-border/30 rounded-xl bg-ym-bg dark:bg-ym-elevated border border-ym-border/45">
        {sortedPlayers.map((player) => {
          const isMe = player.uid === myUid;
          const isOnline = presence[player.controllerUid ?? player.uid]?.online ?? true;
          const isFirstSpeaker =
            room.status !== 'lobby' && room.firstSpeakerUid === player.uid;

          return (
            <div
              key={player.uid}
              className={`p-3.5 flex items-center justify-between gap-3 ${
                player.isBrb ? 'opacity-65' : ''
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold text-white shrink-0 relative shadow-xs"
                  style={{ backgroundColor: player.avatarColor }}
                >
                  <span>{player.displayName.slice(0, 2).toUpperCase()}</span>
                  <span
                    title={isOnline ? 'Aktif (RTDB)' : 'Terputus'}
                    className={`w-2.5 h-2.5 rounded-full border-2 border-ym-bg dark:border-ym-elevated absolute -bottom-0.5 -right-0.5 ${
                      isOnline ? 'bg-ym-emerald-solid' : 'bg-ym-border'
                    }`}
                  />
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-bold text-ym-ink truncate">
                      {player.displayName}
                    </span>
                    {isMe && <span className="text-xs text-ym-dim">(Kamu)</span>}
                    {player.isHost && (
                      <Crown
                        className="w-3.5 h-3.5 text-ym-accent shrink-0"
                        aria-label="Host Ruang"
                      />
                    )}
                    {player.isNumpang && (
                      <span className="text-[11px] font-bold text-ym-emerald shrink-0">
                        Numpang
                      </span>
                    )}
                  </div>

                  <div className="text-xs text-ym-dim flex flex-wrap items-center gap-x-2">
                    <span className="font-mono-tabular font-semibold">{player.score} Poin</span>
                    <span aria-hidden="true">·</span>
                    <span className={player.isBrb ? 'text-ym-accent font-bold' : ''}>
                      {player.isBrb ? 'BRB' : isOnline ? 'Aktif' : 'Offline'}
                    </span>
                    {isFirstSpeaker && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-ym-accent font-semibold inline-flex items-center gap-1">
                          <MessageCircleQuestion className="w-3 h-3" />
                          Penanya Pertama
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {room.status === 'playing' && !isMe && !player.isBrb && (
                <button
                  type="button"
                  disabled={accusingUid !== null}
                  onClick={() => void handleAccuse(player)}
                  className="min-h-[40px] px-3 rounded-xl bg-ym-surface border border-ym-border/50 hover:border-ym-rose hover:bg-ym-rose/10 hover:text-ym-rose text-xs font-semibold text-ym-ink inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Gavel className="w-3.5 h-3.5" />
                  <span>{accusingUid === player.uid ? 'Proses...' : 'Tuduh'}</span>
                </button>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
