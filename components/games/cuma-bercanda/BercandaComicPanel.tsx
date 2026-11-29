'use client';

import { Bot, Check, FileText, PencilLine, RefreshCw, Sparkles, ThumbsUp, Trophy } from 'lucide-react';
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
 * Obsidian-black Question Prompt Card shown across ALL screens (player phones + stage).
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
    <div className="rounded-2xl bg-[#0B1018] border border-slate-700/90 p-5 sm:p-6 shadow-md space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <div className="flex items-center gap-2 font-semibold">
          <span className="text-amber-300 font-extrabold uppercase tracking-wider">
            Kartu Soal{roundNumber ? ` · Ronde #${roundNumber}` : ''}
          </span>
          <span aria-hidden="true">·</span>
          <span>{promptCard.packLabel}</span>
        </div>
        {subtitle && (
          <span className="text-xs font-semibold text-slate-300 tabular-nums">{subtitle}</span>
        )}
      </div>

      <p className="text-lg sm:text-xl font-extrabold text-white leading-relaxed">
        {before}
        {hasPreview ? (
          <span
            className={`inline-block px-2.5 py-0.5 mx-1 rounded-lg border font-black ${
              isPreviewActive
                ? 'bg-emerald-500/20 border-emerald-400/70 text-emerald-200'
                : 'bg-amber-400/20 border-amber-400/60 text-amber-200'
            }`}
          >
            {previewAnswer}
          </span>
        ) : (
          <span className="inline-block min-w-[110px] border-b-2 border-amber-400 text-amber-300 text-center mx-1 px-2 font-mono">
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
 * Visually distinguishes crisp ivory System Word Cards from warm DIY Blank Cards.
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
          ? 'bg-slate-900/50 border-slate-800 text-slate-500 opacity-50'
          : markedForSwap
            ? 'bg-amber-50 border-amber-500 ring-2 ring-amber-400/50 text-slate-950'
            : selected
              ? 'bg-[#FFFDF7] border-emerald-500 ring-2 ring-emerald-400/50 text-slate-950 shadow-md'
              : isDiy
                ? 'bg-[#FFF8E7] border-amber-300/90 hover:border-amber-400 text-slate-950'
                : 'bg-[#FFFDF7] border-slate-300 hover:border-slate-400 text-slate-950'
      }`}
    >
      <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
        <span
          className={`inline-flex items-center gap-1.5 ${
            dimForMulligan
              ? 'text-slate-500'
              : isDiy
                ? 'text-amber-800'
                : 'text-slate-500'
          }`}
        >
          {isDiy ? <PencilLine className="w-3.5 h-3.5" /> : <FileText className="w-3.5 h-3.5" />}
          {isDiy ? 'Kartu DIY (Tulis Bebas)' : card.packLabel}
        </span>
        {markedForSwap ? (
          <span className="inline-flex items-center gap-1 text-amber-700 font-extrabold">
            <RefreshCw className="w-3.5 h-3.5" /> Tukar
          </span>
        ) : selected ? (
          <span className="inline-flex items-center gap-1 text-emerald-700 font-extrabold">
            <Check className="w-3.5 h-3.5" /> Dipilih
          </span>
        ) : null}
      </div>

      <p
        className={`text-sm font-extrabold leading-snug ${
          isDiy && !draftText.trim() ? 'italic text-amber-900/75 font-semibold' : ''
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
          ? 'bg-amber-50 border-amber-400 ring-2 ring-amber-400/50 text-slate-950'
          : selected
            ? 'bg-[#FFFDF7] border-emerald-500 ring-2 ring-emerald-400/40 text-slate-950'
            : owned
              ? 'bg-[#EEF2FF] border-indigo-400 text-slate-950'
              : 'bg-[#FFFDF7] border-slate-300 text-slate-950'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-600">
        <span>{entryNumber ? `Jawaban #${entryNumber}` : 'Kalimat Lengkap'}</span>
        {revealed ? (
          <span className="inline-flex items-center gap-1.5 font-extrabold text-slate-900">
            {isWinner && <Trophy className="w-3.5 h-3.5 text-amber-600" />}
            {isSystemGhost && <Bot className="w-3.5 h-3.5 text-sky-700" />}
            <span>{authorLabel ?? 'Pemain'}</span>
            <span aria-hidden="true">·</span>
            <span className="text-[11px] font-semibold text-slate-600">
              {isSystemGhost
                ? 'Kartu Acak Sistem'
                : answerKind === 'diy'
                  ? 'Kartu DIY'
                  : 'Kartu Sistem'}
            </span>
          </span>
        ) : owned ? (
          <span className="text-indigo-700 font-extrabold">Karyamu Sendiri</span>
        ) : selected ? (
          <span className="text-emerald-700 font-extrabold">Pilihanmu</span>
        ) : (
          <span className="text-slate-500">Anonim</span>
        )}
      </div>

      <p className="text-sm sm:text-base font-bold text-slate-900 leading-relaxed">
        {completedParts.before}
        <span className="inline-block px-2 py-0.5 mx-0.5 rounded-md bg-slate-900 text-amber-200 font-extrabold">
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
      <span className="inline-flex items-center gap-1 text-emerald-300">
        <ThumbsUp className="w-3.5 h-3.5" /> {standardCount} Biasa
      </span>
      {goldenCount > 0 && (
        <>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className="inline-flex items-center gap-1 text-amber-300">
            <Sparkles className="w-3.5 h-3.5" /> {goldenCount} Golden
          </span>
        </>
      )}
      <span className="ml-auto font-mono text-sm font-black text-white">
        +{totalPoints} poin
      </span>
    </div>
  );
}
