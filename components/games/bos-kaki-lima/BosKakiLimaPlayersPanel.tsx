'use client';

import React from 'react';
import { Crown, KeyRound, Lock, ShieldAlert } from 'lucide-react';
import { BOS_BOARD_TILES, formatRupiahShort } from '@/lib/games/bos-kaki-lima/board';
import { computePlayerNetWorth } from '@/lib/games/bos-kaki-lima/engine';
import { BOS_PAWNS, resolveBosPawnId } from '@/lib/games/bos-kaki-lima/pawns';
import type { BosKakiLimaState, RoomPlayerDoc } from '@/lib/games/types';
import { BosHeroPawn } from './BosHeroPawn';

interface BosKakiLimaPlayersPanelProps {
  state: BosKakiLimaState;
  roomPlayers: RoomPlayerDoc[];
  myUid: string;
}

export function BosKakiLimaPlayersPanel({
  state,
  roomPlayers,
  myUid,
}: BosKakiLimaPlayersPanelProps) {
  const hostUid = roomPlayers.find((p) => p.isHost)?.uid;
  const rankedUids = [...state.turnOrder].sort((a, b) => {
    const pa = state.playersByUid[a];
    const pb = state.playersByUid[b];
    if (Boolean(pa?.isBankrupt) !== Boolean(pb?.isBankrupt)) {
      return pa?.isBankrupt ? 1 : -1;
    }
    return computePlayerNetWorth(state, b) - computePlayerNetWorth(state, a);
  });

  return (
    <div className="space-y-2.5">
      {rankedUids.map((uid, idx) => {
        const p = state.playersByUid[uid];
        if (!p) return null;
        const netWorth = computePlayerNetWorth(state, uid);
        const tile = BOS_BOARD_TILES[p.position];
        const isCurrent = state.currentTurnUid === uid && state.phase !== 'GAME_OVER';
        const isMe = uid === myUid;
        const pawnId = p.pawnId ?? resolveBosPawnId(undefined, idx);
        const pawnDef = BOS_PAWNS[pawnId];

        const ownedCount = Object.values(state.ownersByTile).filter(
          (o) => o.ownerUid === uid,
        ).length;

        return (
          <div
            key={uid}
            className={`rounded-xl border p-3 space-y-2 transition-colors ${
              isCurrent
                ? 'bg-[#6E514A]/15 border-[#3D2C2E]'
                : p.isBankrupt
                  ? 'bg-[#F5EDF0]/60 border-[#886F68]/35 opacity-60'
                  : 'bg-[#F5EDF0] border-[#886F68]/45'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="shrink-0">
                  <BosHeroPawn
                    pawnId={pawnId}
                    displayName={p.displayName}
                    avatarColor={p.avatarColor}
                    size="xs"
                    isTurn={isCurrent}
                    showInitialBadge={false}
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-bold text-[#3D2C2E] truncate">
                      {p.displayName}
                      {isMe ? ' (Kamu)' : ''}
                    </span>
                    {uid === hostUid && <Crown className="w-3.5 h-3.5 text-[#6E514A] shrink-0" />}
                  </div>
                  <p className="text-[10px] text-[#564B4D] truncate">{pawnDef.name}</p>
                </div>
              </div>

              <div className="text-right shrink-0">
                <p
                  className={`font-mono-tabular text-xs font-bold ${
                    p.isBankrupt ? 'text-[#9F1239]' : 'text-[#166534]'
                  }`}
                >
                  {p.isBankrupt ? 'BANGKRUT' : formatRupiahShort(p.cash)}
                </p>
                {!p.isBankrupt && (
                  <p className="font-mono-tabular text-[10px] text-[#564B4D]">
                    Total {formatRupiahShort(netWorth)}
                  </p>
                )}
              </div>
            </div>

            {!p.isBankrupt && (
              <div className="text-[11px] text-[#564B4D] flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="font-medium text-[#424C55]">{tile.name}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular">{ownedCount} aset</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular">
                  Omzet Thn: {formatRupiahShort(p.yearlyEarnings)}
                </span>
              </div>
            )}

            {/* Status Alerts: Satpol Strikes, Detention, Tahanan Rumah, Kartu Sakti */}
            {!p.isBankrupt && (
              <div className="space-y-1 text-[11px]">
                <div className="flex items-center justify-between text-[#564B4D]">
                  <span className="inline-flex items-center gap-1">
                    <ShieldAlert className="w-3 h-3 text-[#9F1239]" />
                    <span>Rekam Satpol-PP:</span>
                  </span>
                  <span className="font-mono-tabular font-semibold text-[#3D2C2E]">
                    {p.satpolCount}/3
                  </span>
                </div>

                {p.detention && (
                  <div className="flex items-center gap-1.5 text-[#9F1239] font-semibold">
                    <Lock className="w-3 h-3 shrink-0" />
                    <span>
                      {p.detention.type === 'lapas' ? 'Ditahan Lapas (#11)' : 'Ditahan Satpol-PP (#31)'}{' '}
                      · Sisa {p.detention.yearsRemaining} Tahun
                    </span>
                  </div>
                )}

                {p.tahananRumahYears > 0 && (
                  <div className="text-[#6E514A] font-semibold">
                    Tahanan Rumah ({p.tahananRumahYears} Thn tersisa) · -3 Langkah · 50% Sewa · No CFD
                  </div>
                )}

                {p.kartuSakti && (
                  <div className="flex items-center gap-1.5 text-[#2C5968] font-semibold">
                    <KeyRound className="w-3 h-3 shrink-0" />
                    <span>
                      Kartu Sakti: {p.kartuSakti.title}
                      {p.kartuSakti.type === 'cucu_presiden' ? ' (Kebal Satpol-PP)' : ''}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
