'use client';

import React, { useState } from 'react';
import {
  ArrowRightLeft,
  Coffee,
  Eye,
  Lock,
  QrCode,
  Smartphone,
  Trophy,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { RoomDoc, RoomPlayerDoc } from '@/lib/games/types';
import { openSessionRecap, togglePlayerBrb } from '@/lib/platform/room-service';

interface RoomControlStripProps {
  room: RoomDoc;
  players: RoomPlayerDoc[];
  deviceUid: string;
  deviceName: string;
  activeSeatUid: string;
  onSelectSeat: (targetSeat: RoomPlayerDoc) => void;
  onOpenQr: () => void;
  onOpenNumpang: () => void;
  onOpenGameSwitcher: () => void;
  privacyCurtainTarget: RoomPlayerDoc | null;
  onDismissPrivacyCurtain: () => void;
}

export function RoomControlStrip({
  room,
  players,
  deviceUid,
  deviceName,
  activeSeatUid,
  onSelectSeat,
  onOpenQr,
  onOpenNumpang,
  onOpenGameSwitcher,
  privacyCurtainTarget,
  onDismissPrivacyCurtain,
}: RoomControlStripProps) {
  const [brbBusy, setBrbBusy] = useState(false);
  const [recapBusy, setRecapBusy] = useState(false);
  const [stripError, setStripError] = useState<string | null>(null);

  const isHost = room.hostUid === deviceUid;
  const deviceSeats = players.filter(
    (p) => p.uid === deviceUid || (p.isNumpang && p.controllerUid === deviceUid),
  );
  const hasSharedPhone = deviceSeats.length > 1;
  const activeSeat =
    deviceSeats.find((s) => s.uid === activeSeatUid) ??
    players.find((p) => p.uid === deviceUid) ??
    null;

  const isActiveSeatBrb = Boolean(activeSeat?.isBrb);
  const completedCount = room.completedGames?.length ?? 0;
  const hasRecapEligibleData =
    completedCount > 0 || (room.currentMatchRounds ?? 0) > 0;
  const canHostTriggerRecap =
    isHost &&
    (room.status === 'lobby' || room.status === 'round_end') &&
    hasRecapEligibleData;

  const handleToggleBrb = async () => {
    if (!activeSeat || brbBusy) return;
    setBrbBusy(true);
    setStripError(null);
    try {
      await togglePlayerBrb({
        roomId: room.id,
        targetUid: activeSeat.uid,
        targetName: activeSeat.displayName,
        actorUid: deviceUid,
        isBrb: !isActiveSeatBrb,
      });
    } catch (err) {
      setStripError(err instanceof Error ? err.message : 'Gagal mengubah status BRB.');
    } finally {
      setBrbBusy(false);
    }
  };

  const handleOpenRecap = async () => {
    if (!canHostTriggerRecap || recapBusy) return;
    setRecapBusy(true);
    setStripError(null);
    try {
      await openSessionRecap({
        roomId: room.id,
        hostUid: deviceUid,
        hostName: deviceName,
      });
    } catch (err) {
      setStripError(err instanceof Error ? err.message : 'Gagal membuka Rekap Permainan.');
    } finally {
      setRecapBusy(false);
    }
  };

  return (
    <>
      <div className="bg-[#D1CCDC] border-b border-[#886F68]/40">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2">
          {/* Selective Numpang Seat Switcher: ONLY rendered on phones with co-seat players */}
          {hasSharedPhone ? (
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] font-bold text-[#166534] mr-1 flex items-center gap-1">
                <Smartphone className="w-3.5 h-3.5" />
                Giliran HP:
              </span>
              {deviceSeats.map((seat) => {
                const isSelected = seat.uid === activeSeat?.uid;
                return (
                  <button
                    key={seat.uid}
                    type="button"
                    onClick={() => onSelectSeat(seat)}
                    className={`min-h-[36px] px-3 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors border cursor-pointer ${
                      isSelected
                        ? 'bg-[#3D2C2E] text-[#F5EDF0] border-[#3D2C2E]'
                        : 'bg-[#F5EDF0] text-[#3D2C2E] border-[#886F68]/45 hover:border-[#3D2C2E]'
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: seat.avatarColor }}
                    />
                    <span className="max-w-[110px] truncate">{seat.displayName}</span>
                    {seat.isBrb && (
                      <span className={`text-[10px] font-semibold ${isSelected ? 'text-[#D1CCDC]' : 'text-[#6E514A]'}`}>
                        BRB
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs text-[#424C55]">
              <span className="font-mono-tabular font-extrabold text-[#3D2C2E] tracking-wider">
                {room.code}
              </span>
              <span className="text-[#886F68]" aria-hidden="true">·</span>
              <span className="tabular-nums font-medium">
                {completedCount > 0
                  ? `${completedCount} game terekap`
                  : `${room.currentMatchRounds ?? 0} ronde`}
              </span>
            </div>
          )}

          {/* Utility Controls */}
          <div className="flex items-center gap-1.5 flex-wrap ml-auto">
            {activeSeat && (
              <button
                type="button"
                disabled={brbBusy}
                onClick={handleToggleBrb}
                className={`min-h-[36px] px-2.5 rounded-lg text-xs font-semibold border flex items-center gap-1.5 transition-colors cursor-pointer ${
                  isActiveSeatBrb
                    ? 'bg-[#6E514A] text-[#F5EDF0] border-[#6E514A]'
                    : 'bg-[#F5EDF0] text-[#3D2C2E] border-[#886F68]/45 hover:border-[#3D2C2E]'
                }`}
              >
                <Coffee className="w-3.5 h-3.5" />
                <span>{isActiveSeatBrb ? 'Sudah Balik' : 'BRB'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenNumpang}
              className="min-h-[36px] px-2.5 rounded-lg text-xs font-semibold bg-[#F5EDF0] text-[#3D2C2E] border border-[#886F68]/45 hover:border-[#3D2C2E] flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Smartphone className="w-3.5 h-3.5 text-[#166534]" />
              <span>Numpang{hasSharedPhone ? ` (${deviceSeats.length - 1})` : ''}</span>
            </button>

            <button
              type="button"
              onClick={onOpenQr}
              className="min-h-[36px] px-2.5 rounded-lg text-xs font-semibold bg-[#F5EDF0] text-[#3D2C2E] border border-[#886F68]/45 hover:border-[#3D2C2E] flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <QrCode className="w-3.5 h-3.5 text-[#3D2C2E]" />
              <span className="hidden sm:inline">QR / TV</span>
            </button>

            {isHost && (
              <button
                type="button"
                disabled={room.status === 'playing'}
                onClick={onOpenGameSwitcher}
                className="min-h-[36px] px-2.5 rounded-lg text-xs font-semibold bg-[#F5EDF0] text-[#3D2C2E] border border-[#886F68]/45 hover:border-[#3D2C2E] disabled:opacity-40 flex items-center gap-1.5 transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <ArrowRightLeft className="w-3.5 h-3.5 text-[#2C5968]" />
                <span>Ganti Game</span>
              </button>
            )}

            {isHost && (
              <button
                type="button"
                disabled={!canHostTriggerRecap || recapBusy}
                onClick={handleOpenRecap}
                className="min-h-[36px] px-3 rounded-lg text-xs font-bold bg-[#3D2C2E] hover:bg-[#424C55] disabled:opacity-35 text-[#F5EDF0] flex items-center gap-1.5 transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>{recapBusy ? 'Membuka...' : 'Rekap Permainan'}</span>
              </button>
            )}
          </div>
        </div>

        {stripError && (
          <div className="max-w-7xl mx-auto px-3 sm:px-6 pb-2">
            <p className="text-xs font-medium text-[#9F1239]">{stripError}</p>
          </div>
        )}
      </div>

      {/* Mandatory Privacy Curtain when switching Numpang seats during active play or Suit Duel */}
      <AnimatePresence>
        {privacyCurtainTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            className="fixed inset-0 z-[70] bg-[#F5EDF0] flex flex-col items-center justify-center p-6 text-center"
          >
            <div className="max-w-sm w-full space-y-6">
              <div className="w-16 h-16 rounded-2xl bg-[#D1CCDC] border border-[#166534]/45 flex items-center justify-center mx-auto">
                <Lock className="w-8 h-8 text-[#166534]" />
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold text-[#166534]">
                  Tirai Privasi Numpang
                </p>
                <h2 className="font-display text-2xl font-extrabold text-[#3D2C2E]">
                  Serahkan HP ke {privacyCurtainTarget.displayName}
                </h2>
                <p className="text-sm text-[#424C55] leading-relaxed">
                  Pastikan pemain sebelumnya tidak melihat layar sebelum membuka kartu rahasia atau pilihan giliran.
                </p>
              </div>

              <button
                type="button"
                onClick={onDismissPrivacyCurtain}
                className="w-full min-h-[52px] rounded-xl bg-[#3D2C2E] hover:bg-[#424C55] text-[#F5EDF0] font-bold text-base flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Eye className="w-5 h-5" />
                Saya {privacyCurtainTarget.displayName}: Buka Layar
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
