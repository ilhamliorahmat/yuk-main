'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeftRight, Check, Store, X } from 'lucide-react';
import {
  BOS_BOARD_TILES,
  BOS_DISTRICT_META,
  BOS_UPGRADE_LABELS,
  formatRupiahFull,
  formatRupiahShort,
} from '@/lib/games/bos-kaki-lima/board';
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

function parseDigitsCash(raw: string): number {
  const digits = raw.replace(/[^0-9]/g, '');
  if (!digits) return 0;
  const parsed = Number(digits);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return Math.min(1_000_000_000, Math.round(parsed));
}

export function BosTradeModal({
  open,
  onClose,
  state,
  myUid,
  onProposeTrade,
}: BosTradeModalProps) {
  const [targetUid, setTargetUid] = useState<string>('');
  const [offeredCashStr, setOfferedCashStr] = useState<string>('');
  const [requestedCashStr, setRequestedCashStr] = useState<string>('');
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

  const myPlayer = state.playersByUid[myUid] ?? null;
  const otherPlayers = useMemo(
    () =>
      Object.values(state.playersByUid).filter(
        (p) => p.uid !== myUid && !p.isBankrupt,
      ),
    [state.playersByUid, myUid],
  );
  const targetPlayer =
    targetUid && state.playersByUid[targetUid] && !state.playersByUid[targetUid].isBankrupt
      ? state.playersByUid[targetUid]
      : null;

  const myTiles = useMemo(
    () =>
      Object.entries(state.ownersByTile)
        .filter(([, own]) => own.ownerUid === myUid && !own.mortgaged)
        .map(([idxStr]) => Number(idxStr)),
    [state.ownersByTile, myUid],
  );

  const targetTiles = useMemo(
    () =>
      targetPlayer
        ? Object.entries(state.ownersByTile)
            .filter(([, own]) => own.ownerUid === targetPlayer.uid && !own.mortgaged)
            .map(([idxStr]) => Number(idxStr))
        : [],
    [state.ownersByTile, targetPlayer],
  );

  // Prune selections if board state changes while modal stays open
  const validOfferedTiles = useMemo(
    () => offeredTiles.filter((idx) => myTiles.includes(idx)),
    [offeredTiles, myTiles],
  );
  const validRequestedTiles = useMemo(
    () => requestedTiles.filter((idx) => targetTiles.includes(idx)),
    [requestedTiles, targetTiles],
  );

  if (!open || typeof document === 'undefined') return null;

  const offeredCash = parseDigitsCash(offeredCashStr);
  const requestedCash = parseDigitsCash(requestedCashStr);

  const toggleOfferedTile = (idx: number) => {
    setErrorMsg(null);
    setOfferedTiles((prev) => {
      const clean = prev.filter((i) => myTiles.includes(i));
      return clean.includes(idx) ? clean.filter((i) => i !== idx) : [...clean, idx];
    });
  };

  const toggleRequestedTile = (idx: number) => {
    setErrorMsg(null);
    setRequestedTiles((prev) => {
      const clean = prev.filter((i) => targetTiles.includes(i));
      return clean.includes(idx) ? clean.filter((i) => i !== idx) : [...clean, idx];
    });
  };

  const addOfferedCash = (delta: number) => {
    setErrorMsg(null);
    const next = offeredCash + delta;
    setOfferedCashStr(next > 0 ? String(next) : '');
  };

  const addRequestedCash = (delta: number) => {
    setErrorMsg(null);
    const next = requestedCash + delta;
    setRequestedCashStr(next > 0 ? String(next) : '');
  };

  const hasNonEmptyTerms =
    offeredCash > 0 ||
    requestedCash > 0 ||
    validOfferedTiles.length > 0 ||
    validRequestedTiles.length > 0;

  const myCashExceed = offeredCash > (myPlayer?.cash ?? 0);
  const targetCashExceed = Boolean(targetPlayer && requestedCash > targetPlayer.cash);

  const handleSubmit = async () => {
    if (!targetPlayer) {
      setErrorMsg('Pilih pemain rekan dagang yang masih aktif terlebih dahulu.');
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
        targetUid: targetPlayer.uid,
        offeredCash,
        offeredTileIndices: validOfferedTiles,
        requestedCash,
        requestedTileIndices: validRequestedTiles,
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

  const renderTileButton = (
    idx: number,
    selected: boolean,
    onToggle: () => void,
    tone: 'amber' | 'cyan',
  ) => {
    const t = BOS_BOARD_TILES[idx];
    const own = state.ownersByTile[String(idx)];
    const district = t?.district ? BOS_DISTRICT_META[t.district] : null;
    const levelLabel =
      t?.kind === 'transport'
        ? 'Hub'
        : own && own.level > 0
          ? BOS_UPGRADE_LABELS[own.level]
          : null;

    return (
      <button
        key={idx}
        type="button"
        onClick={onToggle}
        className={`w-full text-left p-2 rounded-lg border text-[11px] flex items-center justify-between gap-2 cursor-pointer transition-colors ${
          selected
            ? tone === 'amber'
              ? 'bg-ym-accent/15 border-ym-accent text-ym-ink'
              : 'bg-ym-cyan/15 border-ym-cyan text-ym-ink'
            : 'bg-ym-bg dark:bg-ym-elevated border-ym-border/45 text-ym-secondary hover:border-ym-ink'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span
            style={{ backgroundColor: district?.borderHex ?? '#886F68' }}
            className="w-2.5 h-2.5 rounded-full shrink-0 border border-ym-ink/25"
          />
          <div className="min-w-0">
            <span className="font-semibold truncate block text-ym-ink">{t?.name}</span>
            <span className="text-[10px] text-ym-dim truncate block">
              {t?.price ? formatRupiahShort(t.price) : t?.city}
              {levelLabel ? ` · ${levelLabel}` : ''}
            </span>
          </div>
        </div>
        {selected && (
          <Check
            className={`w-3.5 h-3.5 shrink-0 ${
              tone === 'amber' ? 'text-ym-accent' : 'text-ym-cyan'
            }`}
          />
        )}
      </button>
    );
  };

  return createPortal(
    <div
      data-no-pan="true"
      className="fixed inset-0 z-[70] pointer-events-auto flex items-center justify-center p-3 sm:p-4 bg-[#3D2C2E]/55 dark:bg-black/65 backdrop-blur-sm"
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
        className="w-full max-w-xl rounded-2xl bg-ym-bg border border-ym-border/60 p-4 sm:p-5 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between border-b border-ym-border/40 pb-3">
          <div className="flex items-center gap-2 min-w-0">
            <ArrowLeftRight className="w-5 h-5 text-ym-accent shrink-0" />
            <h3 className="text-base font-bold text-ym-ink truncate">Bursa Dagang Antar Boss</h3>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Tutup bursa dagang"
            className="min-w-[36px] min-h-[36px] p-1.5 rounded-lg text-ym-dim hover:text-ym-ink hover:bg-ym-surface flex items-center justify-center cursor-pointer disabled:cursor-not-allowed transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-lg bg-ym-rose/10 border border-ym-rose/40 text-ym-rose font-medium text-xs">
            {errorMsg}
          </div>
        )}

        <div className="space-y-3 text-xs">
          <div>
            <label htmlFor="bos-trade-target" className="block text-ym-ink mb-1.5 font-semibold">
              Pilih Rekan Dagang
            </label>
            <select
              id="bos-trade-target"
              value={targetPlayer?.uid ?? ''}
              onChange={(e) => {
                setTargetUid(e.target.value);
                setRequestedTiles([]);
                setErrorMsg(null);
              }}
              className="w-full min-h-[40px] bg-ym-bg dark:bg-ym-elevated border border-ym-border/60 rounded-lg px-3 py-2 text-ym-ink font-medium cursor-pointer focus:outline-none focus:border-ym-ink dark:scheme-dark"
            >
              <option value="">-- Pilih Pemain Lain --</option>
              {otherPlayers.map((p) => (
                <option key={p.uid} value={p.uid}>
                  {p.displayName} (Kas: {formatRupiahShort(p.cash)})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-1">
            {/* My Offer */}
            <div className="space-y-2.5 rounded-xl bg-ym-surface/55 border border-ym-border/45 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-ym-accent">Tawaran Kamu</span>
                <span className="text-[10px] font-mono-tabular text-ym-dim">
                  Saldo: {formatRupiahShort(myPlayer?.cash ?? 0)}
                </span>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="bos-offer-cash" className="text-[10px] text-ym-dim">
                    Tawaran Kas (Rp)
                  </label>
                  <span className="text-[10px] font-mono-tabular font-semibold text-ym-accent">
                    {formatRupiahFull(offeredCash)}
                  </span>
                </div>
                <input
                  id="bos-offer-cash"
                  type="text"
                  inputMode="numeric"
                  placeholder="0"
                  value={offeredCashStr}
                  onChange={(e) => {
                    setErrorMsg(null);
                    setOfferedCashStr(e.target.value.replace(/[^0-9]/g, ''));
                  }}
                  className="w-full min-h-[36px] bg-ym-bg dark:bg-ym-elevated border border-ym-border/60 rounded-lg px-2.5 py-1.5 text-ym-ink placeholder:text-ym-dim font-mono-tabular text-xs focus:outline-none focus:border-ym-ink"
                />
                <div className="flex flex-wrap gap-1">
                  {[
                    { label: '+100rb', val: 100_000 },
                    { label: '+500rb', val: 500_000 },
                    { label: '+1jt', val: 1_000_000 },
                  ].map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => addOfferedCash(chip.val)}
                      className="px-2 py-1 rounded bg-ym-bg dark:bg-ym-elevated border border-ym-border/45 hover:bg-ym-surface text-[10px] font-semibold text-ym-accent cursor-pointer transition-colors"
                    >
                      {chip.label}
                    </button>
                  ))}
                  {offeredCash > 0 && (
                    <button
                      type="button"
                      onClick={() => setOfferedCashStr('')}
                      className="px-2 py-1 rounded bg-ym-surface hover:bg-ym-border/30 text-[10px] text-ym-ink cursor-pointer transition-colors"
                    >
                      Reset
                    </button>
                  )}
                </div>
                {myCashExceed && (
                  <p className="text-[10px] text-ym-rose font-medium">
                    Melebihi saldo kamu ({formatRupiahShort(myPlayer?.cash ?? 0)}).
                  </p>
                )}
              </div>
              <div>
                <span className="text-[10px] text-ym-dim block mb-1">
                  Lapak Kamu yang Ditawarkan ({validOfferedTiles.length})
                </span>
                <div className="max-h-36 overflow-y-auto space-y-1 pr-0.5">
                  {myTiles.length === 0 ? (
                    <p className="text-[10px] text-ym-dim py-1">Tidak ada lapak aktif.</p>
                  ) : (
                    myTiles.map((idx) =>
                      renderTileButton(
                        idx,
                        validOfferedTiles.includes(idx),
                        () => toggleOfferedTile(idx),
                        'amber',
                      ),
                    )
                  )}
                </div>
              </div>
            </div>

            {/* Requested from Partner */}
            <div className="space-y-2.5 rounded-xl bg-ym-surface/55 border border-ym-border/45 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-ym-cyan truncate">
                  Minta dari {targetPlayer?.displayName ?? 'Rekan'}
                </span>
                {targetPlayer && (
                  <span className="text-[10px] font-mono-tabular text-ym-dim shrink-0">
                    Kas: {formatRupiahShort(targetPlayer.cash)}
                  </span>
                )}
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="bos-req-cash" className="text-[10px] text-ym-dim">
                    Minta Kas (Rp)
                  </label>
                  <span className="text-[10px] font-mono-tabular font-semibold text-ym-cyan">
                    {formatRupiahFull(requestedCash)}
                  </span>
                </div>
                <input
                  id="bos-req-cash"
                  type="text"
                  inputMode="numeric"
                  placeholder="0"
                  disabled={!targetPlayer}
                  value={requestedCashStr}
                  onChange={(e) => {
                    setErrorMsg(null);
                    setRequestedCashStr(e.target.value.replace(/[^0-9]/g, ''));
                  }}
                  className="w-full min-h-[36px] bg-ym-bg dark:bg-ym-elevated border border-ym-border/60 disabled:opacity-50 rounded-lg px-2.5 py-1.5 text-ym-ink placeholder:text-ym-dim font-mono-tabular text-xs focus:outline-none focus:border-ym-cyan"
                />
                <div className="flex flex-wrap gap-1">
                  {[
                    { label: '+100rb', val: 100_000 },
                    { label: '+500rb', val: 500_000 },
                    { label: '+1jt', val: 1_000_000 },
                  ].map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      disabled={!targetPlayer}
                      onClick={() => addRequestedCash(chip.val)}
                      className="px-2 py-1 rounded bg-ym-bg dark:bg-ym-elevated border border-ym-border/45 hover:bg-ym-surface disabled:opacity-40 text-[10px] font-semibold text-ym-cyan cursor-pointer disabled:cursor-not-allowed transition-colors"
                    >
                      {chip.label}
                    </button>
                  ))}
                  {requestedCash > 0 && (
                    <button
                      type="button"
                      onClick={() => setRequestedCashStr('')}
                      className="px-2 py-1 rounded bg-ym-surface hover:bg-ym-border/30 text-[10px] text-ym-ink cursor-pointer transition-colors"
                    >
                      Reset
                    </button>
                  )}
                </div>
                {targetCashExceed && targetPlayer && (
                  <p className="text-[10px] text-ym-rose font-medium">
                    Melebihi kas {targetPlayer.displayName} ({formatRupiahShort(targetPlayer.cash)}).
                  </p>
                )}
              </div>
              <div>
                <span className="text-[10px] text-ym-dim block mb-1">
                  Lapak yang Diminta ({validRequestedTiles.length})
                </span>
                <div className="max-h-36 overflow-y-auto space-y-1 pr-0.5">
                  {!targetPlayer ? (
                    <p className="text-[10px] text-ym-dim py-1">Pilih pemain terlebih dahulu.</p>
                  ) : targetTiles.length === 0 ? (
                    <p className="text-[10px] text-ym-dim py-1">
                      Rekan dagang belum memiliki lapak aktif.
                    </p>
                  ) : (
                    targetTiles.map((idx) =>
                      renderTileButton(
                        idx,
                        validRequestedTiles.includes(idx),
                        () => toggleRequestedTile(idx),
                        'cyan',
                      ),
                    )
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-ym-border/40">
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-ym-surface hover:bg-ym-border/30 text-ym-ink font-semibold text-xs cursor-pointer disabled:cursor-not-allowed transition-colors"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={
              busy || !targetPlayer || !hasNonEmptyTerms || myCashExceed || targetCashExceed
            }
            onClick={() => void handleSubmit()}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-ym-cta hover:bg-ym-cta-hover disabled:opacity-40 text-ym-cta-ink font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed transition-colors"
          >
            <Store className="w-4 h-4" />
            <span>{busy ? 'Mengirim...' : 'Kirim Tawaran Dagang'}</span>
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
