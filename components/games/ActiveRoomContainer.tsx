'use client';

import React, { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { useRoomSession } from '@/hooks/use-room-session';
import type { RoomPlayerDoc } from '@/lib/games/types';
import { RoomControlStrip } from './session/RoomControlStrip';

const RoomLoadingFallback = () => (
  <div className="min-h-[60vh] flex items-center justify-center p-6 text-sm text-ym-secondary font-medium">
    Memuat arena permainan...
  </div>
);
const GameSwitcherModal = dynamic(
  () => import('./session/GameSwitcherModal').then((m) => m.GameSwitcherModal),
  { ssr: false },
);
const LayarPanggungView = dynamic(
  () => import('./session/LayarPanggungView').then((m) => m.LayarPanggungView),
  { ssr: false, loading: RoomLoadingFallback },
);
const NumpangModal = dynamic(
  () => import('./session/NumpangModal').then((m) => m.NumpangModal),
  { ssr: false },
);
const QrInviteModal = dynamic(
  () => import('./session/QrInviteModal').then((m) => m.QrInviteModal),
  { ssr: false },
);
const RekapPermainanOverlay = dynamic(
  () => import('./session/RekapPermainanOverlay').then((m) => m.RekapPermainanOverlay),
  { ssr: false },
);
const SpyfallRoomView = dynamic(
  () => import('./spyfall/SpyfallRoomView').then((m) => m.SpyfallRoomView),
  { ssr: false, loading: RoomLoadingFallback },
);
const KataKataRoomView = dynamic(
  () => import('./kata-kata/KataKataRoomView').then((m) => m.KataKataRoomView),
  { ssr: false, loading: RoomLoadingFallback },
);
const SatuFrekuensiRoomView = dynamic(
  () => import('./satu-frekuensi/SatuFrekuensiRoomView').then((m) => m.SatuFrekuensiRoomView),
  { ssr: false, loading: RoomLoadingFallback },
);
const FaktaHariIniRoomView = dynamic(
  () => import('./fakta-hari-ini/FaktaHariIniRoomView').then((m) => m.FaktaHariIniRoomView),
  { ssr: false, loading: RoomLoadingFallback },
);
const PelukisGadunganRoomView = dynamic(
  () => import('./pelukis-gadungan/PelukisGadunganRoomView').then((m) => m.PelukisGadunganRoomView),
  { ssr: false, loading: RoomLoadingFallback },
);
const MalamSilumanRoomView = dynamic(
  () => import('./malam-siluman/MalamSilumanRoomView').then((m) => m.MalamSilumanRoomView),
  { ssr: false, loading: RoomLoadingFallback },
);
const UlarTanggaRoomView = dynamic(
  () => import('./ular-tangga/UlarTanggaRoomView').then((m) => m.UlarTanggaRoomView),
  { ssr: false, loading: RoomLoadingFallback },
);
const CumaBercandaRoomView = dynamic(
  () => import('./cuma-bercanda/CumaBercandaRoomView').then((m) => m.CumaBercandaRoomView),
  { ssr: false, loading: RoomLoadingFallback },
);
const MejaPembohongRoomView = dynamic(
  () => import('./meja-pembohong/MejaPembohongRoomView').then((m) => m.MejaPembohongRoomView),
  { ssr: false, loading: RoomLoadingFallback },
);
const BosKakiLimaRoomView = dynamic(
  () => import('./bos-kaki-lima/BosKakiLimaRoomView').then((m) => m.BosKakiLimaRoomView),
  { ssr: false, loading: RoomLoadingFallback },
);
const SerikatDagangRoomView = dynamic(
  () => import('./serikat-dagang/SerikatDagangRoomView').then((m) => m.SerikatDagangRoomView),
  { ssr: false, loading: RoomLoadingFallback },
);

interface ActiveRoomContainerProps {
  roomId: string;
  myUid: string;
  myName: string;
  isStageDisplay?: boolean;
  onExitToHub: () => void;
}

export function ActiveRoomContainer({
  roomId,
  myUid,
  myName,
  isStageDisplay = false,
  onExitToHub,
}: ActiveRoomContainerProps) {
  const [isLeaving, setIsLeaving] = useState(false);
  const [selectedSeatUid, setSelectedSeatUid] = useState<string>(myUid);
  const [privacyCurtainTarget, setPrivacyCurtainTarget] = useState<RoomPlayerDoc | null>(null);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [numpangModalOpen, setNumpangModalOpen] = useState(false);
  const [gameSwitcherOpen, setGameSwitcherOpen] = useState(false);

  const {
    room,
    players,
    mySecret,
    revealedSecrets,
    messages,
    presence,
    loadingRoom,
    roomMissing,
  } = useRoomSession({
    roomId: isLeaving ? null : roomId,
    uid: myUid,
    displayName: myName,
    activeSeatUid: isStageDisplay ? null : selectedSeatUid,
    isStageDisplay,
  });

  // Resolve effective active seat (always fall back cleanly to device owner if a Numpang seat was removed)
  const activeSeat = useMemo(() => {
    const ownedSeats = players.filter(
      (p) => p.uid === myUid || (p.isNumpang && p.controllerUid === myUid),
    );
    return (
      ownedSeats.find((s) => s.uid === selectedSeatUid) ??
      ownedSeats.find((s) => s.uid === myUid) ??
      null
    );
  }, [players, myUid, selectedSeatUid]);

  const effectiveSeatUid = activeSeat?.uid ?? myUid;
  const effectiveSeatName = activeSeat?.displayName ?? myName;

  const handleSelectSeat = (targetSeat: RoomPlayerDoc) => {
    if (targetSeat.uid === effectiveSeatUid) return;
    const isSensitivePhase =
      Boolean(room && (room.status === 'playing' || room.status === 'voting' || room.status === 'spy_guess')) ||
      Boolean(room?.activeRecap?.tiebreakerDuel && room.activeRecap.tiebreakerDuel.status === 'picking');

    setSelectedSeatUid(targetSeat.uid);
    if (isSensitivePhase) {
      setPrivacyCurtainTarget(targetSeat);
    }
  };

  if (isLeaving) {
    return (
      <div className="min-h-screen ym-kawung-bg bg-ym-bg text-ym-ink flex items-center justify-center p-6">
        <p className="text-sm text-ym-secondary font-medium">Keluar dari ruang permainan...</p>
      </div>
    );
  }

  if (loadingRoom) {
    return (
      <div className="min-h-screen ym-kawung-bg bg-ym-bg text-ym-ink flex items-center justify-center p-6">
        <p className="text-sm text-ym-secondary font-medium">
          {isStageDisplay ? 'Menghubungkan Layar Panggung...' : 'Memuat ruang permainan Yuk Main...'}
        </p>
      </div>
    );
  }

  const handleSafeExit = () => {
    onExitToHub();
  };

  if (roomMissing || !room) {
    return (
      <div className="min-h-screen ym-kawung-bg bg-ym-bg text-ym-ink flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-ym-surface border border-ym-border/45 rounded-2xl p-6 text-center space-y-4">
          <h2 className="font-display text-lg font-bold text-ym-ink">Ruang Tidak Ditemukan</h2>
          <p className="text-sm text-ym-secondary">
            Ruang permainan ini telah ditutup atau kode undangan sudah kedaluwarsa.
          </p>
          <button
            type="button"
            onClick={handleSafeExit}
            className="w-full min-h-[44px] rounded-xl bg-ym-cta hover:bg-ym-cta-hover text-ym-cta-ink text-sm font-semibold transition-colors cursor-pointer"
          >
            Kembali ke Beranda Yuk Main
          </button>
        </div>
      </div>
    );
  }

  // Hybrid Table + Cast View (Layar Panggung): Zero secrets, big-screen TV/Laptop stage
  if (isStageDisplay) {
    return (
      <LayarPanggungView
        room={room}
        players={players}
        revealedSecrets={revealedSecrets}
        presence={presence}
        onExitStage={handleSafeExit}
      />
    );
  }

  const renderGameView = () => {
    if (room.gameType === 'kata_kata') {
      return (
        <KataKataRoomView
          room={room}
          players={players}
          mySecret={mySecret}
          revealedSecrets={revealedSecrets}
          messages={messages}
          presence={presence}
          myUid={effectiveSeatUid}
          myName={effectiveSeatName}
          deviceUid={myUid}
          deviceName={myName}
          onBeforeLeave={() => setIsLeaving(true)}
          onExitToHub={onExitToHub}
        />
      );
    }

    if (room.gameType === 'satu_frekuensi') {
      return (
        <SatuFrekuensiRoomView
          room={room}
          players={players}
          mySecret={mySecret}
          messages={messages}
          presence={presence}
          myUid={effectiveSeatUid}
          myName={effectiveSeatName}
          deviceUid={myUid}
          deviceName={myName}
          onBeforeLeave={() => setIsLeaving(true)}
          onExitToHub={onExitToHub}
        />
      );
    }

    if (room.gameType === 'fakta_hari_ini') {
      return (
        <FaktaHariIniRoomView
          room={room}
          players={players}
          mySecret={mySecret}
          messages={messages}
          presence={presence}
          myUid={effectiveSeatUid}
          myName={effectiveSeatName}
          deviceUid={myUid}
          deviceName={myName}
          onBeforeLeave={() => setIsLeaving(true)}
          onExitToHub={onExitToHub}
        />
      );
    }

    if (room.gameType === 'pelukis_gadungan') {
      return (
        <PelukisGadunganRoomView
          room={room}
          players={players}
          mySecret={mySecret}
          messages={messages}
          presence={presence}
          myUid={effectiveSeatUid}
          myName={effectiveSeatName}
          deviceUid={myUid}
          deviceName={myName}
          onBeforeLeave={() => setIsLeaving(true)}
          onExitToHub={onExitToHub}
        />
      );
    }

    if (room.gameType === 'malam_siluman') {
      return (
        <MalamSilumanRoomView
          room={room}
          players={players}
          mySecret={mySecret}
          messages={messages}
          presence={presence}
          myUid={effectiveSeatUid}
          myName={effectiveSeatName}
          deviceUid={myUid}
          deviceName={myName}
          onBeforeLeave={() => setIsLeaving(true)}
          onExitToHub={onExitToHub}
        />
      );
    }

    if (room.gameType === 'ular_tangga') {
      return (
        <UlarTanggaRoomView
          room={room}
          players={players}
          mySecret={mySecret}
          messages={messages}
          presence={presence}
          myUid={effectiveSeatUid}
          myName={effectiveSeatName}
          deviceUid={myUid}
          deviceName={myName}
          onBeforeLeave={() => setIsLeaving(true)}
          onExitToHub={onExitToHub}
        />
      );
    }

    if (room.gameType === 'cuma_bercanda') {
      return (
        <CumaBercandaRoomView
          room={room}
          players={players}
          mySecret={mySecret}
          messages={messages}
          presence={presence}
          myUid={effectiveSeatUid}
          myName={effectiveSeatName}
          deviceUid={myUid}
          deviceName={myName}
          onBeforeLeave={() => setIsLeaving(true)}
          onExitToHub={onExitToHub}
        />
      );
    }

    if (room.gameType === 'meja_pembohong') {
      return (
        <MejaPembohongRoomView
          room={room}
          players={players}
          mySecret={mySecret}
          messages={messages}
          presence={presence}
          myUid={effectiveSeatUid}
          myName={effectiveSeatName}
          deviceUid={myUid}
          deviceName={myName}
          onBeforeLeave={() => setIsLeaving(true)}
          onExitToHub={onExitToHub}
        />
      );
    }

    if (room.gameType === 'bos_kaki_lima') {
      return (
        <BosKakiLimaRoomView
          room={room}
          players={players}
          messages={messages}
          presence={presence}
          myUid={effectiveSeatUid}
          myName={effectiveSeatName}
          deviceUid={myUid}
          deviceName={myName}
          onBeforeLeave={() => setIsLeaving(true)}
          onExitToHub={onExitToHub}
        />
      );
    }

    if (room.gameType === 'serikat_dagang') {
      return (
        <SerikatDagangRoomView
          room={room}
          players={players}
          mySecret={mySecret}
          messages={messages}
          presence={presence}
          myUid={effectiveSeatUid}
          myName={effectiveSeatName}
          deviceUid={myUid}
          deviceName={myName}
          onBeforeLeave={() => setIsLeaving(true)}
          onExitToHub={onExitToHub}
        />
      );
    }

    return (
      <SpyfallRoomView
        room={room}
        players={players}
        mySecret={mySecret}
        revealedSecrets={revealedSecrets}
        messages={messages}
        presence={presence}
        myUid={effectiveSeatUid}
        myName={effectiveSeatName}
        deviceUid={myUid}
        deviceName={myName}
        onBeforeLeave={() => setIsLeaving(true)}
        onExitToHub={onExitToHub}
      />
    );
  };

  return (
    <div className="min-h-screen ym-kawung-bg bg-ym-bg text-ym-ink">
      <RoomControlStrip
        room={room}
        players={players}
        deviceUid={myUid}
        deviceName={myName}
        activeSeatUid={effectiveSeatUid}
        onSelectSeat={handleSelectSeat}
        onOpenQr={() => setQrModalOpen(true)}
        onOpenNumpang={() => setNumpangModalOpen(true)}
        onOpenGameSwitcher={() => setGameSwitcherOpen(true)}
        privacyCurtainTarget={privacyCurtainTarget}
        onDismissPrivacyCurtain={() => setPrivacyCurtainTarget(null)}
      />

      {renderGameView()}

      {qrModalOpen && (
        <QrInviteModal roomCode={room.code} onClose={() => setQrModalOpen(false)} />
      )}

      {numpangModalOpen && (
        <NumpangModal
          room={room}
          players={players}
          hostDeviceUid={myUid}
          hostDeviceName={myName}
          onClose={() => setNumpangModalOpen(false)}
          onSeatRemoved={(removedUid) => {
            if (removedUid === selectedSeatUid) {
              setSelectedSeatUid(myUid);
            }
          }}
        />
      )}

      {gameSwitcherOpen && (
        <GameSwitcherModal
          room={room}
          hostUid={myUid}
          hostName={myName}
          onClose={() => setGameSwitcherOpen(false)}
        />
      )}

      {room.activeRecap && (
        <RekapPermainanOverlay
          room={room}
          recap={room.activeRecap}
          players={players}
          deviceUid={myUid}
          deviceName={myName}
          activeSeatUid={effectiveSeatUid}
          onSelectSeat={handleSelectSeat}
        />
      )}
    </div>
  );
}
