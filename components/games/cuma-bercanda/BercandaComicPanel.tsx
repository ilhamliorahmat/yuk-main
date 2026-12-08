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
    <div className="rounded-2xl bg-[#3D2C2E] dark:bg-ym-elevated border-2 border-[#3D2C2E] dark:border-ym-accent/70 p-5 sm:p-6 shadow-md space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#D1CCDC] dark:text-ym-secondary">
        <div className="flex items-center gap-2 font-semibold">
          <span className="text-[#F5EDF0] dark:text-ym-ink font-bold">
            Kartu Soal{roundNumber ? ` · Ronde #${roundNumber}` : ''}
          </span>
          <span aria-hidden="true">·</span>
          <span>{promptCard.packLabel}</span>
        </div>
        {subtitle && (
          <span className="text-xs font-semibold text-[#F5EDF0] dark:text-ym-ink tabular-nums">{subtitle}</span>
        )}
      </div>

      <p className="font-display text-lg sm:text-xl font-bold text-[#F5EDF0] dark:text-ym-ink leading-relaxed">
        {before}
        {hasPreview ? (
          <span
            className={`inline-block px-2.5 py-0.5 mx-1 rounded-lg border font-bold ${
              isPreviewActive
                ? 'bg-[#F5EDF0] dark:bg-ym-bg border-ym-emerald text-ym-emerald'
                : 'bg-[#D1CCDC] dark:bg-ym-surface border-[#F5EDF0]/40 dark:border-ym-border/60 text-[#3D2C2E] dark:text-ym-ink'
            }`}
          >
            {previewAnswer}
          </span>
        ) : (
          <span className="inline-block min-w-[110px] border-b-2 border-[#D1CCDC] dark:border-ym-accent text-[#D1CCDC] dark:text-ym-accent text-center mx-1 px-2 font-mono">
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
          ? 'bg-ym-surface/45 border-ym-border/30 text-ym-dim opacity-55'
          : markedForSwap
            ? 'bg-ym-bg dark:bg-ym-elevated border-ym-accent ring-2 ring-ym-accent/35 text-ym-ink'
            : selected
              ? 'bg-ym-bg dark:bg-ym-elevated border-ym-emerald ring-2 ring-ym-emerald/35 text-ym-ink shadow-md'
              : isDiy
                ? 'bg-ym-surface dark:bg-[#1E2540] border-ym-border/70 hover:border-ym-ink text-ym-ink'
                : 'bg-ym-bg dark:bg-ym-elevated border-ym-border/60 hover:border-ym-ink text-ym-ink'
      }`}
    >
      <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
        <span
          className={`inline-flex items-center gap-1.5 ${
            dimForMulligan
              ? 'text-ym-dim'
              : isDiy
                ? 'text-ym-accent'
                : 'text-ym-dim'
          }`}
        >
          {isDiy ? <PencilLine className="w-3.5 h-3.5" /> : <FileText className="w-3.5 h-3.5" />}
          {isDiy ? 'Kartu DIY (Tulis Bebas)' : card.packLabel}
        </span>
        {markedForSwap ? (
          <span className="inline-flex items-center gap-1 text-ym-accent font-extrabold">
            <RefreshCw className="w-3.5 h-3.5" /> Tukar
          </span>
        ) : selected ? (
          <span className="inline-flex items-center gap-1 text-ym-emerald font-extrabold">
            <Check className="w-3.5 h-3.5" /> Dipilih
          </span>
        ) : null}
      </div>

      <p
        className={`text-sm font-bold leading-snug ${
          isDiy && !draftText.trim() ? 'italic text-ym-dim font-semibold' : 'text-ym-ink'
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
          ? 'bg-ym-bg dark:bg-ym-elevated border-ym-accent ring-2 ring-ym-accent/35 text-ym-ink'
          : selected
            ? 'bg-ym-bg dark:bg-ym-elevated border-ym-emerald ring-2 ring-ym-emerald/30 text-ym-ink'
            : owned
              ? 'bg-ym-surface border-ym-cyan text-ym-ink'
              : 'bg-ym-bg dark:bg-ym-elevated border-ym-border/55 text-ym-ink'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-ym-dim">
        <span>{entryNumber ? `Jawaban #${entryNumber}` : 'Kalimat Lengkap'}</span>
        {revealed ? (
          <span className="inline-flex items-center gap-1.5 font-bold text-ym-ink">
            {isWinner && <Trophy className="w-3.5 h-3.5 text-ym-accent" />}
            {isSystemGhost && <Bot className="w-3.5 h-3.5 text-ym-cyan" />}
            <span>{authorLabel ?? 'Pemain'}</span>
            <span aria-hidden="true">·</span>
            <span className="text-[11px] font-semibold text-ym-dim">
              {isSystemGhost
                ? 'Kartu Acak Sistem'
                : answerKind === 'diy'
                  ? 'Kartu DIY'
                  : 'Kartu Sistem'}
            </span>
          </span>
        ) : owned ? (
          <span className="text-ym-cyan font-extrabold">Karyamu Sendiri</span>
        ) : selected ? (
          <span className="text-ym-emerald font-extrabold">Pilihanmu</span>
        ) : (
          <span className="text-ym-dim">Anonim</span>
        )}
      </div>

      <p className="text-sm sm:text-base font-bold text-ym-ink leading-relaxed">
        {completedParts.before}
        <span className="inline-block px-2 py-0.5 mx-0.5 rounded-md bg-ym-cta text-ym-cta-ink font-bold">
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
      <span className="inline-flex items-center gap-1 text-ym-emerald">
        <ThumbsUp className="w-3.5 h-3.5" /> {standardCount} Biasa
      </span>
      {goldenCount > 0 && (
        <>
          <span aria-hidden="true" className="text-ym-border">·</span>
          <span className="inline-flex items-center gap-1 text-ym-accent">
            <Star className="w-3.5 h-3.5" /> {goldenCount} Golden
          </span>
        </>
      )}
      <span className="ml-auto font-mono text-sm font-black text-ym-ink">
        +{totalPoints} poin
      </span>
    </div>
  );
}
