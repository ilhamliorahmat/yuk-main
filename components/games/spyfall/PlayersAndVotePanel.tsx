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
    <section className="bg-[#D1CCDC] border border-[#886F68]/45 rounded-2xl p-4 sm:p-5 space-y-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-[#9F1239] shrink-0" />
          <h2 className="font-display text-sm sm:text-base font-bold text-[#3D2C2E]">
            Daftar Pemain
          </h2>
        </div>
        <span className="text-xs text-[#564B4D] font-mono-tabular font-semibold">
          {players.length} Pemain
        </span>
      </div>

      {errorMsg && (
        <div className="rounded-xl bg-[#9F1239]/10 border border-[#9F1239]/40 px-3 py-2 text-xs font-medium text-[#9F1239]">
          {errorMsg}
        </div>
      )}

      <div className="divide-y divide-[#886F68]/30 rounded-xl bg-[#F5EDF0] border border-[#886F68]/45">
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
                    className={`w-2.5 h-2.5 rounded-full border-2 border-[#F5EDF0] absolute -bottom-0.5 -right-0.5 ${
                      isOnline ? 'bg-[#166534]' : 'bg-[#886F68]'
                    }`}
                  />
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-bold text-[#3D2C2E] truncate">
                      {player.displayName}
                    </span>
                    {isMe && <span className="text-xs text-[#564B4D]">(Kamu)</span>}
                    {player.isHost && (
                      <Crown
                        className="w-3.5 h-3.5 text-[#6E514A] shrink-0"
                        aria-label="Host Ruang"
                      />
                    )}
                    {player.isNumpang && (
                      <span className="text-[11px] font-bold text-[#166534] shrink-0">
                        Numpang
                      </span>
                    )}
                  </div>

                  <div className="text-xs text-[#564B4D] flex flex-wrap items-center gap-x-2">
                    <span className="font-mono-tabular font-semibold">{player.score} Poin</span>
                    <span aria-hidden="true">·</span>
                    <span className={player.isBrb ? 'text-[#6E514A] font-bold' : ''}>
                      {player.isBrb ? 'BRB' : isOnline ? 'Aktif' : 'Offline'}
                    </span>
                    {isFirstSpeaker && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#6E514A] font-semibold inline-flex items-center gap-1">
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
                  className="min-h-[40px] px-3 rounded-xl bg-[#D1CCDC] border border-[#886F68]/50 hover:border-[#9F1239] hover:bg-[#9F1239]/10 hover:text-[#9F1239] text-xs font-semibold text-[#3D2C2E] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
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
