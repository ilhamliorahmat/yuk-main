'use client';

import React from 'react';
import { Award, Route, Shield, Sparkles, UserCheck } from 'lucide-react';
import { totalResources } from '@/lib/games/serikat-dagang/board';
import type { RoomPlayerDoc, SerikatDagangState } from '@/lib/games/types';

interface SerikatDagangPlayersPanelProps {
  state: SerikatDagangState;
  roomPlayers: RoomPlayerDoc[];
  myUid: string;
}

export function SerikatDagangPlayersPanel({
  state,
  roomPlayers,
  myUid,
}: SerikatDagangPlayersPanelProps) {
  const roomByUid = new Map(roomPlayers.map((rp) => [rp.uid, rp]));

  return (
    <div className="space-y-2.5">
      {state.turnOrder.map((uid) => {
        const p = state.playersByUid[uid];
        if (!p) return null;
        const rp = roomByUid.get(uid);
        const isTurn = state.phase !== 'GAME_OVER' && state.currentTurnUid === uid;
        const isMe = uid === myUid;
        const resTotal = totalResources(p.resources);
        const revealedSecret = state.revealedSecretVpByUid?.[uid] ?? 0;
        const shownVp =
          state.phase === 'GAME_OVER'
            ? p.visibleVp + revealedSecret
            : isMe
              ? p.visibleVp + p.secretVpCount
              : p.visibleVp;
        const mustDiscard =
          state.phase === 'DISCARD_WAIT' && state.pendingDiscardUids.includes(uid);

        return (
          <div
            key={uid}
            className={`rounded-xl border p-3 transition-colors ${
              isTurn
                ? 'bg-ym-accent/15 border-ym-accent'
                : 'bg-ym-bg dark:bg-ym-elevated border-ym-border/45'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-3.5 h-3.5 rounded-full border border-ym-ink/30 shrink-0"
                  style={{ backgroundColor: p.avatarColor || '#F59E0B' }}
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="text-xs sm:text-sm font-bold text-ym-ink truncate">
                      {p.displayName}
                    </p>
                    {isMe && (
                      <span className="text-[10px] font-bold text-ym-emerald inline-flex items-center gap-0.5 shrink-0">
                        <UserCheck className="w-3 h-3" />
                        Anda
                      </span>
                    )}
                    {rp?.isNumpang && (
                      <span className="text-[10px] font-semibold text-ym-dim shrink-0">
                        (Numpang)
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-ym-dim font-mono-tabular">
                    {resTotal} kartu stok · {p.devCardCount} niaga · {p.kampungCount}K/{p.bentengCount}B/{p.jalurCount}J
                  </p>
                </div>
              </div>

              <div className="text-right shrink-0">
                <div className="font-mono-tabular text-sm font-black text-ym-ink">
                  {shownVp} / {state.settings.targetVp} VP
                </div>
                {isMe && p.secretVpCount > 0 && state.phase !== 'GAME_OVER' && (
                  <div className="text-[10px] font-semibold text-ym-violet">
                    +{p.secretVpCount} rahasia
                  </div>
                )}
                {state.phase === 'GAME_OVER' && revealedSecret > 0 && (
                  <div className="text-[10px] font-semibold text-ym-violet">
                    +{revealedSecret} piagam
                  </div>
                )}
              </div>
            </div>

            {(p.hasLongestRoute || p.hasLargestFleet || isTurn || mustDiscard || rp?.isBrb) && (
              <div className="mt-2 pt-2 border-t border-ym-border/30 flex flex-wrap items-center gap-2 text-[11px]">
                {isTurn && (
                  <span className="font-bold text-ym-accent inline-flex items-center gap-1">
                    <Sparkles className="w-3 h-3" />
                    Sedang Giliran
                  </span>
                )}
                {mustDiscard && (
                  <span className="font-bold text-ym-rose">
                    Wajib buang separuh kartu
                  </span>
                )}
                {p.hasLongestRoute && (
                  <span className="font-bold text-ym-emerald inline-flex items-center gap-1">
                    <Route className="w-3 h-3" />
                    Raja Jalur ({p.longestRouteLength}) +2 VP
                  </span>
                )}
                {p.hasLargestFleet && (
                  <span className="font-bold text-ym-cyan inline-flex items-center gap-1">
                    <Shield className="w-3 h-3" />
                    Armada Terbesar ({p.knightsPlayed}) +2 VP
                  </span>
                )}
                {!p.hasLongestRoute && p.longestRouteLength > 0 && (
                  <span className="text-ym-dim inline-flex items-center gap-1">
                    <Award className="w-3 h-3" />
                    Jalur terpanjang: {p.longestRouteLength}
                  </span>
                )}
                {rp?.isBrb && (
                  <span className="font-bold text-ym-rose">BRB</span>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
