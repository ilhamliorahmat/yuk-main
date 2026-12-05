'use client';

import { Bot, Check, FileText, PencilLine, RefreshCw, Star, ThumbsUp, Trophy } from 'lucide-react';
import type {
  BercandaAnswerCard,
  BercandaCompletedSentenceParts,
  BercandaPromptCard,
} from '@/lib/games/types';

interface BercandaPromptCardViewProps {
  promptCard: BercandaPromptCard;
  roundNumber?: number;
  previewAnswer?: string | null;
  isPreviewActive?: boolean;
  subtitle?: string;
}

/**
 * Deep-espresso Question Prompt Card shown across ALL screens (player phones + stage).
 * Renders live inline blank fill when a player previews their System or DIY card.
 */
export function BercandaPromptCardView({
  promptCard,
  roundNumber,
  previewAnswer,
  isPreviewActive = false,
  subtitle,
}: BercandaPromptCardViewProps) {
  const idx = promptCard.prompt.indexOf('_____');
  const before = idx >= 0 ? promptCard.prompt.slice(0, idx) : `${promptCard.prompt} `;
  const after = idx >= 0 ? promptCard.prompt.slice(idx + 5) : '';
  const hasPreview = Boolean(previewAnswer && previewAnswer.trim().length > 0);

  return (
    <div className="rounded-2xl bg-[#3D2C2E] border-2 border-[#3D2C2E] p-5 sm:p-6 shadow-md space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#D1CCDC]">
        <div className="flex items-center gap-2 font-semibold">
          <span className="text-[#F5EDF0] font-bold">
            Kartu Soal{roundNumber ? ` · Ronde #${roundNumber}` : ''}
          </span>
          <span aria-hidden="true">·</span>
          <span>{promptCard.packLabel}</span>
        </div>
        {subtitle && (
          <span className="text-xs font-semibold text-[#F5EDF0] tabular-nums">{subtitle}</span>
        )}
      </div>

      <p className="font-display text-lg sm:text-xl font-bold text-[#F5EDF0] leading-relaxed">
        {before}
        {hasPreview ? (
          <span
            className={`inline-block px-2.5 py-0.5 mx-1 rounded-lg border font-bold ${
              isPreviewActive
                ? 'bg-[#F5EDF0] border-[#166534] text-[#166534]'
                : 'bg-[#D1CCDC] border-[#F5EDF0]/40 text-[#3D2C2E]'
            }`}
          >
            {previewAnswer}
          </span>
        ) : (
          <span className="inline-block min-w-[110px] border-b-2 border-[#D1CCDC] text-[#D1CCDC] text-center mx-1 px-2 font-mono">
            _____
          </span>
        )}
        {after}
      </p>
    </div>
  );
}

interface BercandaHandCardProps {
  card: BercandaAnswerCard;
  selected?: boolean;
  mulliganMode?: boolean;
  markedForSwap?: boolean;
  draftText?: string;
}

/**
 * Private hand card shown ONLY on the player's own phone.
 * Visually distinguishes warm cream System Word Cards from soft lilac DIY Blank Cards.
 */
export function BercandaHandCard({
  card,
  selected = false,
  mulliganMode = false,
  markedForSwap = false,
  draftText = '',
}: BercandaHandCardProps) {
  const isDiy = card.kind === 'diy';
  const dimForMulligan = mulliganMode && isDiy;

  return (
    <div
      className={`h-full min-h-[120px] rounded-2xl border-2 p-4 flex flex-col justify-between gap-3 text-left transition-all duration-150 ${
        dimForMulligan
          ? 'bg-[#D1CCDC]/45 border-[#886F68]/30 text-[#564B4D] opacity-55'
          : markedForSwap
            ? 'bg-[#F5EDF0] border-[#6E514A] ring-2 ring-[#6E514A]/35 text-[#3D2C2E]'
            : selected
              ? 'bg-[#F5EDF0] border-[#166534] ring-2 ring-[#166534]/35 text-[#3D2C2E] shadow-md'
              : isDiy
                ? 'bg-[#D1CCDC] border-[#886F68]/70 hover:border-[#3D2C2E] text-[#3D2C2E]'
                : 'bg-[#F5EDF0] border-[#886F68]/60 hover:border-[#3D2C2E] text-[#3D2C2E]'
      }`}
    >
      <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
        <span
          className={`inline-flex items-center gap-1.5 ${
            dimForMulligan
              ? 'text-[#564B4D]'
              : isDiy
                ? 'text-[#6E514A]'
                : 'text-[#564B4D]'
          }`}
        >
          {isDiy ? <PencilLine className="w-3.5 h-3.5" /> : <FileText className="w-3.5 h-3.5" />}
          {isDiy ? 'Kartu DIY (Tulis Bebas)' : card.packLabel}
        </span>
        {markedForSwap ? (
          <span className="inline-flex items-center gap-1 text-[#6E514A] font-extrabold">
            <RefreshCw className="w-3.5 h-3.5" /> Tukar
          </span>
        ) : selected ? (
          <span className="inline-flex items-center gap-1 text-[#166534] font-extrabold">
            <Check className="w-3.5 h-3.5" /> Dipilih
          </span>
        ) : null}
      </div>

      <p
        className={`text-sm font-bold leading-snug ${
          isDiy && !draftText.trim() ? 'italic text-[#564B4D] font-semibold' : 'text-[#3D2C2E]'
        }`}
      >
        {isDiy
          ? draftText.trim()
            ? draftText.trim()
            : 'Klik untuk menulis jawabanmu sendiri...'
          : card.text}
      </p>
    </div>
  );
}

interface BercandaCompletedSentenceCardProps {
  completedParts: BercandaCompletedSentenceParts;
  entryNumber?: number;
  selected?: boolean;
  owned?: boolean;
  isWinner?: boolean;
  revealed?: boolean;
  authorLabel?: string | null;
  answerKind?: 'system' | 'diy' | null;
  isSystemGhost?: boolean;
}

/**
 * Completed Sentence Card rendered during Anonymous Voting & Reveal (and Layar Panggung).
 * Strictly uniform during `voting` so System vs DIY vs System Ghost cannot be distinguished!
 */
export function BercandaCompletedSentenceCard({
  completedParts,
  entryNumber,
  selected = false,
  owned = false,
  isWinner = false,
  revealed = false,
  authorLabel = null,
  answerKind = null,
  isSystemGhost = false,
}: BercandaCompletedSentenceCardProps) {
  return (
    <div
      className={`rounded-2xl border-2 p-4 space-y-2.5 transition-all duration-150 ${
        revealed && isWinner
          ? 'bg-[#F5EDF0] border-[#6E514A] ring-2 ring-[#6E514A]/35 text-[#3D2C2E]'
          : selected
            ? 'bg-[#F5EDF0] border-[#166534] ring-2 ring-[#166534]/30 text-[#3D2C2E]'
            : owned
              ? 'bg-[#D1CCDC] border-[#2C5968] text-[#3D2C2E]'
              : 'bg-[#F5EDF0] border-[#886F68]/55 text-[#3D2C2E]'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#564B4D]">
        <span>{entryNumber ? `Jawaban #${entryNumber}` : 'Kalimat Lengkap'}</span>
        {revealed ? (
          <span className="inline-flex items-center gap-1.5 font-bold text-[#3D2C2E]">
            {isWinner && <Trophy className="w-3.5 h-3.5 text-[#6E514A]" />}
            {isSystemGhost && <Bot className="w-3.5 h-3.5 text-[#2C5968]" />}
            <span>{authorLabel ?? 'Pemain'}</span>
            <span aria-hidden="true">·</span>
            <span className="text-[11px] font-semibold text-[#564B4D]">
              {isSystemGhost
                ? 'Kartu Acak Sistem'
                : answerKind === 'diy'
                  ? 'Kartu DIY'
                  : 'Kartu Sistem'}
            </span>
          </span>
        ) : owned ? (
          <span className="text-[#2C5968] font-extrabold">Karyamu Sendiri</span>
        ) : selected ? (
          <span className="text-[#166534] font-extrabold">Pilihanmu</span>
        ) : (
          <span className="text-[#564B4D]">Anonim</span>
        )}
      </div>

      <p className="text-sm sm:text-base font-bold text-[#3D2C2E] leading-relaxed">
        {completedParts.before}
        <span className="inline-block px-2 py-0.5 mx-0.5 rounded-md bg-[#3D2C2E] text-[#F5EDF0] font-bold">
          {completedParts.blank}
        </span>
        {completedParts.after}
      </p>
    </div>
  );
}

export function VoteScoreBadge({
  standardCount,
  goldenCount,
  totalPoints,
}: {
  standardCount: number;
  goldenCount: number;
  totalPoints: number;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs font-bold tabular-nums">
      <span className="inline-flex items-center gap-1 text-[#166534]">
        <ThumbsUp className="w-3.5 h-3.5" /> {standardCount} Biasa
      </span>
      {goldenCount > 0 && (
        <>
          <span aria-hidden="true" className="text-[#886F68]">·</span>
          <span className="inline-flex items-center gap-1 text-[#6E514A]">
            <Star className="w-3.5 h-3.5" /> {goldenCount} Golden
          </span>
        </>
      )}
      <span className="ml-auto font-mono text-sm font-black text-[#3D2C2E]">
        +{totalPoints} poin
      </span>
    </div>
  );
}
