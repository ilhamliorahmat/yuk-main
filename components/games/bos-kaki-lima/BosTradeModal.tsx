'use client';

import React, { useEffect, useState } from 'react';
import { ArrowLeftRight, Check, Store, X } from 'lucide-react';
import { BOS_BOARD_TILES, formatRupiahShort } from '@/lib/games/bos-kaki-lima/board';
import type { BosKakiLimaState } from '@/lib/games/types';

interface BosTradeModalProps {
  open: boolean;
  onClose: () => void;
  state: BosKakiLimaState;
  myUid: string;
  onProposeTrade: (params: {
    targetUid: string;
    offeredCash: number;
    offeredTileIndices: number[];
    requestedCash: number;
    requestedTileIndices: number[];
  }) => Promise<void>;
}

export function BosTradeModal({
  open,
  onClose,
  state,
  myUid,
  onProposeTrade,
}: BosTradeModalProps) {
  const [targetUid, setTargetUid] = useState<string>('');
  const [offeredCash, setOfferedCash] = useState<number>(0);
  const [requestedCash, setRequestedCash] = useState<number>(0);
  const [offeredTiles, setOfferedTiles] = useState<number[]>([]);
  const [requestedTiles, setRequestedTiles] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, busy, onClose]);

  if (!open) return null;

  const myPlayer = state.playersByUid[myUid];
  const otherPlayers = Object.values(state.playersByUid).filter(
    (p) => p.uid !== myUid && !p.isBankrupt,
  );
  const targetPlayer = targetUid ? state.playersByUid[targetUid] : null;

  // My owned active (unmortgaged) tiles
  const myTiles = Object.entries(state.ownersByTile)
    .filter(([, own]) => own.ownerUid === myUid && !own.mortgaged)
    .map(([idxStr]) => Number(idxStr));

  // Target owned active (unmortgaged) tiles
  const targetTiles = targetUid
    ? Object.entries(state.ownersByTile)
        .filter(([, own]) => own.ownerUid === targetUid && !own.mortgaged)
        .map(([idxStr]) => Number(idxStr))
    : [];

  const toggleOfferedTile = (idx: number) => {
    setOfferedTiles((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx],
    );
  };

  const toggleRequestedTile = (idx: number) => {
    setRequestedTiles((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx],
    );
  };

  const parseCashInput = (raw: string): number => {
    if (!raw.trim()) return 0;
    const n = Number(raw);
    if (!Number.isFinite(n) || n < 0) return 0;
    return Math.round(n);
  };

  const hasNonEmptyTerms =
    offeredCash > 0 ||
    requestedCash > 0 ||
    offeredTiles.length > 0 ||
    requestedTiles.length > 0;

  const myCashExceed = offeredCash > (myPlayer?.cash ?? 0);
  const targetCashExceed = Boolean(targetPlayer && requestedCash > targetPlayer.cash);

  const handleSubmit = async () => {
    if (!targetUid || !targetPlayer) {
      setErrorMsg('Pilih pemain rekan dagang terlebih dahulu.');
      return;
    }
    if (!hasNonEmptyTerms) {
      setErrorMsg('Isi minimal satu tawaran atau permintaan kas/lapak.');
      return;
    }
    if (myCashExceed) {
      setErrorMsg('Uang tunai kamu tidak cukup untuk tawaran ini.');
      return;
    }
    if (targetCashExceed) {
      setErrorMsg(`Kas ${targetPlayer.displayName} tidak mencukupi permintaan ini.`);
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    try {
      await onProposeTrade({
        targetUid,
        offeredCash,
        offeredTileIndices: offeredTiles,
        requestedCash,
        requestedTileIndices: requestedTiles,
      });
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal mengirim tawaran perdagangan.',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={() => {
        if (!busy) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Bursa Dagang Antar Boss"
        data-no-pan="true"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-2xl bg-[#0B121DFB] border border-slate-700/90 p-5 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="w-5 h-5 text-amber-400" />
            <h3 className="text-base font-bold text-white">Bursa Dagang Antar Boss</h3>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Tutup bursa dagang"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer disabled:cursor-not-allowed transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-lg bg-rose-500/20 border border-rose-500/50 text-rose-200 text-xs">
            {errorMsg}
          </div>
        )}

        <div className="space-y-3 text-xs">
          <div>
            <label className="block text-slate-400 mb-1 font-semibold">Pilih Rekan Dagang</label>
            <select
              value={targetUid}
              onChange={(e) => {
                setTargetUid(e.target.value);
                setRequestedTiles([]);
                setErrorMsg(null);
              }}
              className="w-full bg-[#070C14] border border-slate-700 rounded-lg p-2 text-white font-medium"
            >
              <option value="">-- Pilih Pemain Lain --</option>
              {otherPlayers.map((p) => (
                <option key={p.uid} value={p.uid}>
                  {p.displayName} (Kas: {formatRupiahShort(p.cash)})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            {/* My Offer */}
            <div className="space-y-2 rounded-xl bg-[#070C14] border border-slate-800 p-3">
              <span className="font-bold text-amber-400 block">Tawaran Kamu</span>
              <div>
                <label className="text-[10px] text-slate-400 block">Tawaran Kas (Rp)</label>
                <input
                  type="number"
                  min={0}
                  step={100000}
                  value={offeredCash}
                  onChange={(e) => setOfferedCash(parseCashInput(e.target.value))}
                  className="w-full bg-[#0B121D] border border-slate-700 rounded p-1.5 text-white font-mono-tabular text-xs"
                />
                {myCashExceed && (
                  <p className="text-[10px] text-rose-300 mt-1">
                    Melebihi saldo kamu ({formatRupiahShort(myPlayer?.cash ?? 0)}).
                  </p>
                )}
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block mb-1">
                  Pilih Lapak Kamu yang Ditawarkan
                </span>
                <div className="max-h-32 overflow-y-auto space-y-1">
                  {myTiles.length === 0 ? (
                    <p className="text-[10px] text-slate-400">Tidak ada lapak aktif.</p>
                  ) : (
                    myTiles.map((idx) => {
                      const t = BOS_BOARD_TILES[idx];
                      const selected = offeredTiles.includes(idx);
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => toggleOfferedTile(idx)}
                          className={`w-full text-left p-1.5 rounded border text-[11px] flex items-center justify-between cursor-pointer transition-colors ${
                            selected
                              ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                              : 'bg-[#0B121D] border-slate-800 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          <span className="truncate">{t?.name}</span>
                          {selected && <Check className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            {/* Requested from Partner */}
            <div className="space-y-2 rounded-xl bg-[#070C14] border border-slate-800 p-3">
              <span className="font-bold text-cyan-400 block">
                Permintaan dari {targetPlayer?.displayName ?? 'Rekan'}
              </span>
              <div>
                <label className="text-[10px] text-slate-400 block">Minta Kas (Rp)</label>
                <input
                  type="number"
                  min={0}
                  step={100000}
                  value={requestedCash}
                  onChange={(e) => setRequestedCash(parseCashInput(e.target.value))}
                  className="w-full bg-[#0B121D] border border-slate-700 rounded p-1.5 text-white font-mono-tabular text-xs"
                />
                {targetCashExceed && targetPlayer && (
                  <p className="text-[10px] text-rose-300 mt-1">
                    Melebihi kas {targetPlayer.displayName} ({formatRupiahShort(targetPlayer.cash)}).
                  </p>
                )}
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block mb-1">
                  Pilih Lapak yang Diminta
                </span>
                <div className="max-h-32 overflow-y-auto space-y-1">
                  {!targetUid ? (
                    <p className="text-[10px] text-slate-400">Pilih pemain terlebih dahulu.</p>
                  ) : targetTiles.length === 0 ? (
                    <p className="text-[10px] text-slate-400">
                      Rekan dagang belum memiliki lapak aktif.
                    </p>
                  ) : (
                    targetTiles.map((idx) => {
                      const t = BOS_BOARD_TILES[idx];
                      const selected = requestedTiles.includes(idx);
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => toggleRequestedTile(idx)}
                          className={`w-full text-left p-1.5 rounded border text-[11px] flex items-center justify-between cursor-pointer transition-colors ${
                            selected
                              ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                              : 'bg-[#0B121D] border-slate-800 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          <span className="truncate">{t?.name}</span>
                          {selected && <Check className="w-3.5 h-3.5 text-cyan-400 shrink-0" />}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs cursor-pointer disabled:cursor-not-allowed"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={
              busy || !targetUid || !hasNonEmptyTerms || myCashExceed || targetCashExceed
            }
            onClick={() => void handleSubmit()}
            className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
          >
            <Store className="w-4 h-4" />
            <span>{busy ? 'Mengirim...' : 'Kirim Tawaran Dagang'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
