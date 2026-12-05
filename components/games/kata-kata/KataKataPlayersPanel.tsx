'use client';

import React, { useState } from 'react';
import { Crown, Gavel, MessageCircleQuestion, ShieldAlert, UserX, Users } from 'lucide-react';
import type { PresenceEntry, RoomDoc, RoomPlayerDoc } from '@/lib/games/types';
import { initiateKataKataVote } from '@/lib/platform/room-service';

interface KataKataPlayersPanelProps {
  room: RoomDoc;
  players: RoomPlayerDoc[];
  presence: Record<string, PresenceEntry>;
  myUid: string;
  myName: string;
}

export function KataKataPlayersPanel({
  room,
  players,
  presence,
  myUid,
  myName,
}: KataKataPlayersPanelProps) {
  const [accusingUid, setAccusingUid] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const eliminatedSet = new Set(room.eliminatedUids ?? []);
  const eliminationByUid = new Map(
    (room.eliminationLog ?? []).map((entry) => [entry.uid, entry]),
  );
  const amIEliminated = eliminatedSet.has(myUid);

  const handleAccuse = async (target: RoomPlayerDoc) => {
    if (room.status !== 'playing' || accusingUid || amIEliminated) return;
    setAccusingUid(target.uid);
    setErrorMsg(null);
    try {
      await initiateKataKataVote({
        roomId: room.id,
        initiatorUid: myUid,
        initiatorName: myName,
        targetUid: target.uid,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memulai voting.');
    } finally {
      setAccusingUid(null);
    }
  };

  const sortedPlayers = [...players].sort((a, b) => {
    const aElim = eliminatedSet.has(a.uid) ? 1 : 0;
    const bElim = eliminatedSet.has(b.uid) ? 1 : 0;
    if (aElim !== bElim) return aElim - bElim;
    return b.score - a.score;
  });

  const aliveCount = players.filter((p) => !eliminatedSet.has(p.uid)).length;

  return (
    <section className="bg-[#D1CCDC] border border-[#886F68]/45 rounded-2xl p-4 sm:p-5 space-y-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-[#6E514A] shrink-0" />
          <h2 className="font-display text-sm sm:text-base font-bold text-[#3D2C2E]">
            Daftar Pemain
          </h2>
        </div>
        <span className="text-xs text-[#564B4D] font-mono-tabular font-semibold">
          {room.status === 'lobby' || room.status === 'round_end'
            ? `${players.length} Pemain`
            : `${aliveCount}/${players.length} Bertahan`}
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
          const isEliminated =
            room.status !== 'lobby' && eliminatedSet.has(player.uid);
          const elimEntry = eliminationByUid.get(player.uid);
          const isFirstSpeaker =
            room.status !== 'lobby' &&
            room.status !== 'round_end' &&
            !isEliminated &&
            room.firstSpeakerUid === player.uid;

          return (
            <div
              key={player.uid}
              className={`p-3.5 flex items-center justify-between gap-3 ${
                isEliminated || player.isBrb ? 'opacity-65' : ''
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold text-white shrink-0 relative shadow-xs"
                  style={{ backgroundColor: isEliminated ? '#886F68' : player.avatarColor }}
                >
                  {isEliminated ? (
                    <UserX className="w-4 h-4 text-[#F5EDF0]" />
                  ) : (
                    <span>{player.displayName.slice(0, 2).toUpperCase()}</span>
                  )}
                  <span
                    title={isOnline ? 'Aktif (RTDB)' : 'Terputus'}
                    className={`w-2.5 h-2.5 rounded-full border-2 border-[#F5EDF0] absolute -bottom-0.5 -right-0.5 ${
                      isOnline ? 'bg-[#166534]' : 'bg-[#886F68]'
                    }`}
                  />
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`text-sm font-bold truncate ${
                        isEliminated ? 'text-[#564B4D] line-through' : 'text-[#3D2C2E]'
                      }`}
                    >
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
                    {player.isBrb ? (
                      <span className="text-[#6E514A] font-bold">BRB</span>
                    ) : isEliminated && elimEntry ? (
                      <span
                        className={`font-bold inline-flex items-center gap-1 ${
                          elimEntry.wasSpy ? 'text-[#9F1239]' : 'text-[#166534]'
                        }`}
                      >
                        {elimEntry.wasSpy && <ShieldAlert className="w-3 h-3" />}
                        <span>
                          Tereliminasi ({elimEntry.wasSpy ? 'Penyusup' : 'Warga'})
                        </span>
                      </span>
                    ) : (
                      <span>{isOnline ? 'Aktif' : 'Offline'}</span>
                    )}
                    {isFirstSpeaker && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#6E514A] font-semibold inline-flex items-center gap-1">
                          <MessageCircleQuestion className="w-3 h-3" />
                          Petunjuk Pertama
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {room.status === 'playing' && !isMe && !isEliminated && !amIEliminated && !player.isBrb && (
                <button
                  type="button"
                  disabled={accusingUid !== null}
                  onClick={() => void handleAccuse(player)}
                  className="min-h-[40px] px-3 rounded-xl bg-[#D1CCDC] border border-[#886F68]/50 hover:border-[#6E514A] hover:bg-[#6E514A]/12 hover:text-[#6E514A] text-xs font-semibold text-[#3D2C2E] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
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
