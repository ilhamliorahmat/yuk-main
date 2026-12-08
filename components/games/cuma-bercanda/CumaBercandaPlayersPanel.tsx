'use client';

import { CheckCircle2, Clock, Coffee, Crown, RefreshCw, Star, Users } from 'lucide-react';
import { BERCANDA_PLAY_MODES } from '@/lib/games/cuma-bercanda/packs';
import type { PresenceEntry, RoomDoc, RoomPlayerDoc } from '@/lib/games/types';

interface CumaBercandaPlayersPanelProps {
  room: RoomDoc;
  players: RoomPlayerDoc[];
  presence: Record<string, PresenceEntry>;
  myUid: string;
}

export function CumaBercandaPlayersPanel({
  room,
  players,
  presence,
  myUid,
}: CumaBercandaPlayersPanelProps) {
  const cb = room.cumaBercandaState;
  const sorted = [...players].sort((a, b) => b.score - a.score);
  const goldenUsedSet = new Set(cb?.goldenUsedByUid ?? []);
  const submittedSet = new Set(cb?.submittedUids ?? []);
  const mulliganSet = new Set(cb?.mulliganUsedUids ?? []);
  const votedSet = new Set(cb?.votedUids ?? []);
  const activeMode = cb?.playMode ?? room.cumaBercandaSettings?.playMode ?? 'standar';

  return (
    <div className="rounded-2xl bg-ym-surface border border-ym-border/45 p-4 space-y-3 shadow-sm">
      <div className="flex items-center justify-between border-b border-ym-border/35 pb-2.5 gap-2">
        <div className="min-w-0">
          <h3 className="font-display text-sm font-bold text-ym-ink flex items-center gap-2">
            <Users className="w-4 h-4 text-ym-accent shrink-0" />
            Pemain &amp; Skor Upvote
          </h3>
          <p className="text-[11px] font-medium text-ym-dim truncate mt-0.5">
            {BERCANDA_PLAY_MODES[activeMode].label}
          </p>
        </div>
        <span className="text-xs font-mono-tabular font-semibold text-ym-dim shrink-0">
          {players.length} kursi
        </span>
      </div>

      <div className="space-y-2">
        {sorted.map((p) => {
          const isOnline = presence[p.uid]?.online ?? true;
          const isParticipant = cb?.participantUids.includes(p.uid) ?? false;
          const hasSubmitted = submittedSet.has(p.uid);
          const usedMulligan = mulliganSet.has(p.uid);
          const hasVoted = votedSet.has(p.uid);
          const spentGolden = goldenUsedSet.has(p.uid);

          return (
            <div
              key={p.uid}
              className={`rounded-xl border px-3 py-2.5 flex items-center justify-between gap-2 ${
                p.uid === myUid
                  ? 'bg-ym-bg dark:bg-ym-elevated border-ym-cyan ring-1 ring-ym-cyan/20'
                  : p.isBrb
                    ? 'bg-ym-bg/55 dark:bg-ym-elevated/45 border-ym-border/30 opacity-70'
                    : 'bg-ym-bg dark:bg-ym-elevated border-ym-border/45'
              }`}
            >
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-2">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      isOnline ? 'bg-ym-emerald' : 'bg-ym-border'
                    }`}
                  />
                  <span className="text-xs font-bold text-ym-ink truncate">
                    {p.displayName}
                  </span>
                  {p.isHost && (
                    <Crown className="w-3.5 h-3.5 text-ym-accent shrink-0" />
                  )}
                  {p.isBrb && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-ym-accent">
                      <Coffee className="w-3 h-3" /> BRB
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[11px] text-ym-dim">
                  {cb && isParticipant && cb.phase === 'picking' && (
                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${
                        hasSubmitted ? 'text-ym-emerald' : 'text-ym-dim'
                      }`}
                    >
                      {hasSubmitted ? (
                        <>
                          <CheckCircle2 className="w-3 h-3" /> Sudah Kirim
                        </>
                      ) : (
                        <>
                          <Clock className="w-3 h-3" /> Pilih Kata
                        </>
                      )}
                    </span>
                  )}
                  {cb && isParticipant && cb.phase === 'picking' && usedMulligan && (
                    <span className="inline-flex items-center gap-1 text-ym-dim">
                      <RefreshCw className="w-3 h-3" /> Tukar 1x
                    </span>
                  )}
                  {cb && isParticipant && cb.phase === 'voting' && (
                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${
                        hasVoted ? 'text-ym-emerald' : 'text-ym-accent'
                      }`}
                    >
                      {hasVoted ? (
                        <>
                          <CheckCircle2 className="w-3 h-3" /> Sudah Vote
                        </>
                      ) : (
                        <>
                          <Clock className="w-3 h-3" /> Menilai Kalimat
                        </>
                      )}
                    </span>
                  )}
                  {cb?.allowGoldenUpvote && (
                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${
                        spentGolden ? 'text-ym-dim line-through' : 'text-ym-accent'
                      }`}
                    >
                      <Star className="w-3 h-3" />
                      {spentGolden ? 'Emas Terpakai' : 'Emas 1x'}
                    </span>
                  )}
                </div>
              </div>

              <span className="font-mono text-sm font-black text-ym-accent tabular-nums shrink-0">
                {p.score} pt
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
