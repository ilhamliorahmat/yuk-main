'use client';

import React, { useMemo } from 'react';
import { Vote } from 'lucide-react';
import type { VoteState } from '@/lib/games/types';
import { evaluateMajorityVoteProgress } from '@/lib/games/voting/engine';

interface AccusationVoteBannerProps {
  activeVote: VoteState;
  eligibleVoterUids: readonly string[];
  myUid: string;
  isHost: boolean;
  isBrb?: boolean;
  isEliminated?: boolean;
  actionBusy: boolean;
  title: string;
  yesButtonLabel: string;
  noButtonLabel?: string;
  yesRecordedLabel: string;
  noRecordedLabel?: string;
  accentBorderClassName?: string;
  onCastVote: (choice: 'yes' | 'no') => void;
  onCancelVote: () => void;
}

export function AccusationVoteBanner({
  activeVote,
  eligibleVoterUids,
  myUid,
  isHost,
  isBrb = false,
  isEliminated = false,
  actionBusy,
  title,
  yesButtonLabel,
  noButtonLabel = 'Tidak Setuju',
  yesRecordedLabel,
  noRecordedLabel = 'Tidak Setuju',
  accentBorderClassName = 'border-[#886F68]/60',
  onCastVote,
  onCancelVote,
}: AccusationVoteBannerProps) {
  const progress = useMemo(
    () => evaluateMajorityVoteProgress(activeVote.votes, eligibleVoterUids),
    [activeVote.votes, eligibleVoterUids],
  );

  const isTargetOfVote = activeVote.targetUid === myUid;
  const myVoteChoice = activeVote.votes[myUid];
  const progressPct =
    progress.requiredYes > 0
      ? Math.min(100, Math.round((progress.yesCount / progress.requiredYes) * 100))
      : 0;

  return (
    <section
      className={`bg-[#D1CCDC] border ${accentBorderClassName} rounded-2xl p-4 sm:p-5 space-y-3.5`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <Vote className="w-5 h-5 text-[#9F1239] shrink-0 mt-0.5" />
          <div>
            <h2 className="font-display text-sm sm:text-base font-bold text-[#3D2C2E]">{title}</h2>
            <p className="text-xs text-[#424C55] mt-0.5">
              Diajukan oleh {activeVote.initiatorName} ·{' '}
              <span className="font-mono-tabular text-[#9F1239] font-bold">
                {progress.yesCount}/{progress.requiredYes} Setuju
              </span>{' '}
              (Mayoritas 50% + 1 dari {progress.totalEligible} pemilih)
            </p>
          </div>
        </div>

        {isHost && (
          <button
            type="button"
            disabled={actionBusy}
            onClick={onCancelVote}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#F5EDF0] border border-[#886F68]/45 text-xs font-semibold text-[#3D2C2E] hover:bg-[#E5DDE3] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            Batalkan Voting
          </button>
        )}
      </div>

      {/* Live 50% + 1 Tally Progress Bar */}
      <div className="rounded-xl bg-[#F5EDF0] border border-[#886F68]/40 px-3.5 py-2.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-tabular">
          <span className="text-[#9F1239] font-bold">
            Setuju: {progress.yesCount}/{progress.requiredYes}
          </span>
          <div className="flex items-center gap-3 text-[#424C55]">
            <span>Tolak: {progress.noCount}</span>
            <span>Belum memilih: {progress.remainingCount}</span>
          </div>
        </div>
        <div className="h-2 w-full rounded-full bg-[#D1CCDC] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#9F1239] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {isEliminated ? (
        <p className="text-xs text-[#424C55] bg-[#F5EDF0] border border-[#886F68]/40 rounded-xl px-3.5 py-2.5">
          Kamu sudah tereliminasi dan berstatus penonton. Tunggu pemain yang bertahan menyelesaikan voting.
        </p>
      ) : isBrb ? (
        <p className="text-xs text-[#424C55] bg-[#F5EDF0] border border-[#886F68]/40 rounded-xl px-3.5 py-2.5">
          Kamu sedang berstatus BRB sehingga tidak masuk hitungan pemilih pada voting ini.
        </p>
      ) : isTargetOfVote ? (
        <p className="text-xs text-[#6E514A] font-medium bg-[#F5EDF0] border border-[#6E514A]/45 rounded-xl px-3.5 py-2.5">
          Kamu sedang dituduh! Tunggu hasil suara pemain lain.
        </p>
      ) : myVoteChoice ? (
        <p className="text-xs text-[#166534] font-medium bg-[#F5EDF0] border border-[#166534]/45 rounded-xl px-3.5 py-2.5">
          Suaramu ({myVoteChoice === 'yes' ? yesRecordedLabel : noRecordedLabel}) telah tercatat. Menunggu suara pemain lain...
        </p>
      ) : (
        <div className="flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            disabled={actionBusy}
            onClick={() => onCastVote('yes')}
            className="flex-1 min-h-[44px] rounded-xl bg-[#9F1239] hover:bg-[#3D2C2E] text-[#F5EDF0] text-sm font-semibold transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            {yesButtonLabel}
          </button>
          <button
            type="button"
            disabled={actionBusy}
            onClick={() => onCastVote('no')}
            className="flex-1 min-h-[44px] rounded-xl bg-[#F5EDF0] border border-[#886F68]/50 hover:border-[#3D2C2E] text-[#3D2C2E] text-sm font-semibold transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            {noButtonLabel}
          </button>
        </div>
      )}
    </section>
  );
}
