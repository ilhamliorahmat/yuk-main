'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  Flame,
  HeartPulse,
  Info,
  Moon,
  Shield,
  Sliders,
  Swords,
  Users,
} from 'lucide-react';
import {
  buildMalamSilumanDeck,
  sanitizeMalamSilumanSettings,
} from '@/lib/games/malam-siluman/engine';
import {
  MALAM_SILUMAN_OPTIONAL_ORDER,
  MALAM_SILUMAN_ROLES,
} from '@/lib/games/malam-siluman/roles-id';
import type {
  MalamSilumanRoleToggles,
  MalamSilumanSettings,
  MalamSilumanWolfCountMode,
  RoomDoc,
  WerewolfRoleId,
} from '@/lib/games/types';
import { updateMalamSilumanSettings } from '@/lib/platform/room-service';

interface MalamSilumanLobbySettingsProps {
  room: RoomDoc;
  isHost: boolean;
  activePlayersCount: number;
}

const WOLF_COUNT_OPTIONS: Array<{
  id: MalamSilumanWolfCountMode;
  label: string;
  hint: string;
}> = [
  { id: 'auto', label: 'Otomatis', hint: '4-5p:1 · 6-8p:2 · 9+:3' },
  { id: 1, label: '1 Siluman', hint: 'Desa lebih aman' },
  { id: 2, label: '2 Siluman', hint: 'Butuh >=6 pemain' },
  { id: 3, label: '3 Siluman', hint: 'Butuh >=7 pemain' },
];

function getRoleIcon(roleId: WerewolfRoleId) {
  switch (roleId) {
    case 'siluman':
    case 'siluman_bayangan':
      return Moon;
    case 'penerawang':
      return Eye;
    case 'tabib':
      return HeartPulse;
    case 'pemburu':
      return Swords;
    case 'pak_rt':
      return Shield;
    case 'tumbal':
      return Flame;
    default:
      return Users;
  }
}

export function MalamSilumanLobbySettings({
  room,
  isHost,
  activePlayersCount,
}: MalamSilumanLobbySettingsProps) {
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [expandedGuides, setExpandedGuides] = useState<Record<string, boolean>>({
    siluman_bayangan: true,
    tumbal: true,
  });

  const settings = useMemo(
    () => sanitizeMalamSilumanSettings(room.malamSilumanSettings),
    [room.malamSilumanSettings],
  );

  const deckPreview = useMemo(
    () => buildMalamSilumanDeck(Math.max(4, activePlayersCount), settings),
    [activePlayersCount, settings],
  );

  const deckCounts = useMemo(() => {
    const counts: Array<{ roleId: WerewolfRoleId; count: number }> = [];
    const seen = new Map<WerewolfRoleId, number>();
    for (const r of deckPreview.deck) {
      seen.set(r, (seen.get(r) ?? 0) + 1);
    }
    for (const [roleId, count] of seen.entries()) {
      counts.push({ roleId, count });
    }
    return counts;
  }, [deckPreview.deck]);

  const anyOptionalEnabled = Object.values(settings.enabledRoles).some(Boolean);

  const saveSettings = async (next: MalamSilumanSettings) => {
    setBusy(true);
    setErrorMsg(null);
    try {
      await updateMalamSilumanSettings({
        roomId: room.id,
        settings: next,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleRole = (key: keyof MalamSilumanRoleToggles) => {
    if (!isHost || busy) return;
    void saveSettings({
      ...settings,
      enabledRoles: {
        ...settings.enabledRoles,
        [key]: !settings.enabledRoles[key],
      },
    });
  };

  const toggleGuideOpen = (roleId: string) => {
    setExpandedGuides((prev) => ({ ...prev, [roleId]: !prev[roleId] }));
  };

  return (
    <section className="bg-[#D1CCDC] border border-[#886F68]/45 rounded-2xl p-5 space-y-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-[#9F1239] shrink-0" />
          <h2 className="font-display text-sm font-bold text-[#3D2C2E]">
            Pengaturan Malam Siluman
          </h2>
        </div>
        <span className="text-xs font-medium text-[#564B4D]">Narator Otomatis</span>
      </div>

      {errorMsg && (
        <div className="rounded-xl bg-[#9F1239]/10 border border-[#9F1239]/40 px-3.5 py-2.5 text-xs font-medium text-[#9F1239] leading-relaxed">
          {errorMsg}
        </div>
      )}

      {/* Wolf Count Mode */}
      <div className="space-y-2">
        <p className="text-xs font-semibold text-[#3D2C2E]">Jumlah Kawanan Siluman</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {WOLF_COUNT_OPTIONS.map((opt) => {
            const active = settings.wolfCountMode === opt.id;
            return (
              <button
                key={String(opt.id)}
                type="button"
                disabled={!isHost || busy}
                onClick={() =>
                  void saveSettings({
                    ...settings,
                    wolfCountMode: opt.id,
                  })
                }
                className={`min-h-[48px] px-2.5 py-2 rounded-xl border text-left transition-colors cursor-pointer disabled:cursor-not-allowed ${
                  active
                    ? 'bg-[#F5EDF0] border-[#9F1239] text-[#3D2C2E] ring-1 ring-[#9F1239]/20'
                    : 'bg-[#F5EDF0]/65 border-[#886F68]/40 text-[#424C55] hover:border-[#886F68]'
                } disabled:opacity-75`}
              >
                <span className="text-xs font-bold text-[#3D2C2E] block">{opt.label}</span>
                <span className="text-[10px] text-[#564B4D] block mt-0.5">{opt.hint}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Reveal Role On Death */}
      <button
        type="button"
        disabled={!isHost || busy}
        onClick={() =>
          void saveSettings({
            ...settings,
            revealRoleOnDeath: !settings.revealRoleOnDeath,
          })
        }
        className={`w-full text-left rounded-xl border p-3.5 flex items-start justify-between gap-3 transition-colors cursor-pointer disabled:cursor-not-allowed ${
          settings.revealRoleOnDeath
            ? 'bg-[#F5EDF0] border-[#6E514A] text-[#3D2C2E] ring-1 ring-[#6E514A]/20'
            : 'bg-[#F5EDF0]/65 border-[#886F68]/40 text-[#424C55] hover:border-[#886F68]'
        } disabled:opacity-75`}
      >
        <div className="min-w-0">
          <p className="text-sm font-bold text-[#3D2C2E]">Buka Peran Saat Gugur</p>
          <p className="text-xs text-[#424C55] mt-0.5 leading-relaxed">
            Jika aktif, peran pemain yang gugur diumumkan ke seluruh desa (lebih cepat terdeduksi).
          </p>
        </div>
        <span
          className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${
            settings.revealRoleOnDeath
              ? 'bg-[#6E514A] border-[#6E514A] text-[#F5EDF0]'
              : 'border-[#886F68]/60 bg-[#D1CCDC]'
          }`}
        >
          {settings.revealRoleOnDeath && <Check className="w-3.5 h-3.5" />}
        </span>
      </button>

      {/* Mandatory Base Roles */}
      <div className="space-y-2 pt-3 border-t border-[#886F68]/35">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold text-[#3D2C2E]">Peran Wajib (Selalu Aktif)</p>
          <span className="text-[11px] font-medium text-[#564B4D]">Dasar Permainan</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {(['siluman', 'warga'] as const).map((roleId) => {
            const role = MALAM_SILUMAN_ROLES[roleId];
            const isWolf = roleId === 'siluman';
            return (
              <div
                key={roleId}
                className={`rounded-xl border p-3.5 space-y-1 bg-[#F5EDF0] ${
                  isWolf ? 'border-[#9F1239]/55' : 'border-[#166534]/55'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[#3D2C2E]">{role.name}</span>
                  <span
                    className={`text-[11px] font-bold ${
                      isWolf ? 'text-[#9F1239]' : 'text-[#166534]'
                    }`}
                  >
                    Wajib
                  </span>
                </div>
                <p className="text-xs text-[#424C55] leading-relaxed">{role.summary}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Optional Toggleable Roles */}
      <div className="space-y-2.5 pt-3 border-t border-[#886F68]/35">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold text-[#3D2C2E]">Peran Opsional (Bisa Diaktifkan Host)</p>
          <span className="text-[11px] font-medium text-[#564B4D]">Matikan semua = Klasik</span>
        </div>

        <div className="space-y-2.5">
          {MALAM_SILUMAN_OPTIONAL_ORDER.map(({ roleId, toggleKey }) => {
            const role = MALAM_SILUMAN_ROLES[roleId];
            const enabled = settings.enabledRoles[toggleKey];
            const isDetailed = role.explanationTier === 'detailed' && Boolean(role.detailedGuide);
            const isGuideOpen = Boolean(expandedGuides[roleId]);
            const Icon = getRoleIcon(roleId);

            const accentColor =
              role.team === 'siluman'
                ? 'text-[#9F1239]'
                : role.team === 'netral'
                  ? 'text-[#6E514A]'
                  : 'text-[#2C5968]';

            const activeBorder =
              role.team === 'siluman'
                ? 'bg-[#F5EDF0] border-[#9F1239]'
                : role.team === 'netral'
                  ? 'bg-[#F5EDF0] border-[#6E514A]'
                  : 'bg-[#F5EDF0] border-[#2C5968]';

            return (
              <div
                key={roleId}
                className={`rounded-xl border transition-colors ${
                  enabled ? activeBorder : 'bg-[#F5EDF0]/65 border-[#886F68]/45'
                }`}
              >
                <div className="p-3.5 flex items-start justify-between gap-3">
                  <button
                    type="button"
                    disabled={!isHost || busy}
                    onClick={() => handleToggleRole(toggleKey)}
                    className="flex-1 text-left flex items-start gap-2.5 min-w-0 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${accentColor}`} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="text-sm font-bold text-[#3D2C2E]">{role.name}</span>
                        <span className="text-[11px] font-medium text-[#564B4D]">
                          · {role.teamLabel}
                        </span>
                      </div>
                      <p className="text-xs text-[#424C55] mt-1 leading-relaxed">{role.summary}</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    disabled={!isHost || busy}
                    onClick={() => handleToggleRole(toggleKey)}
                    aria-label={`Aktifkan peran ${role.name}`}
                    className={`w-6 h-6 rounded-md border flex items-center justify-center shrink-0 mt-0.5 transition-colors cursor-pointer disabled:cursor-not-allowed ${
                      enabled
                        ? role.team === 'siluman'
                          ? 'bg-[#9F1239] border-[#9F1239] text-[#F5EDF0]'
                          : role.team === 'netral'
                            ? 'bg-[#6E514A] border-[#6E514A] text-[#F5EDF0]'
                            : 'bg-[#2C5968] border-[#2C5968] text-[#F5EDF0]'
                        : 'border-[#886F68]/60 bg-[#D1CCDC]'
                    } disabled:opacity-65`}
                  >
                    {enabled && <Check className="w-3.5 h-3.5" />}
                  </button>
                </div>

                {isDetailed && role.detailedGuide && (
                  <div className="border-t border-[#886F68]/30 px-3.5 py-2.5 bg-[#D1CCDC]/40 rounded-b-xl space-y-2.5">
                    <button
                      type="button"
                      onClick={() => toggleGuideOpen(roleId)}
                      className="w-full flex items-center justify-between gap-2 text-xs font-bold text-[#3D2C2E] hover:text-[#6E514A] transition-colors cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <BookOpen className={`w-3.5 h-3.5 ${accentColor}`} />
                        <span>Panduan Lengkap: {role.detailedGuide.tagline}</span>
                      </span>
                      {isGuideOpen ? (
                        <ChevronUp className="w-4 h-4 text-[#564B4D] shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-[#564B4D] shrink-0" />
                      )}
                    </button>

                    {isGuideOpen && (
                      <div className="space-y-2.5 text-xs text-[#424C55] leading-relaxed pt-1">
                        <div>
                          <p className="text-xs font-bold text-[#3D2C2E] mb-1">
                            Cara Kerja Peran
                          </p>
                          <ul className="list-disc pl-4 space-y-1">
                            {role.detailedGuide.mechanics.map((line, i) => (
                              <li key={i}>{line}</li>
                            ))}
                          </ul>
                        </div>

                        <div className="rounded-lg bg-[#F5EDF0] border border-[#886F68]/45 px-3 py-2">
                          <span className="text-xs font-bold text-[#6E514A] block">
                            Syarat Menang
                          </span>
                          <span className="text-[#3D2C2E]">{role.detailedGuide.winCondition}</span>
                        </div>

                        <div>
                          <p className="text-xs font-bold text-[#166534] mb-1">
                            Tips Bermain
                          </p>
                          <ul className="list-disc pl-4 space-y-1">
                            {role.detailedGuide.tips.map((line, i) => (
                              <li key={i}>{line}</li>
                            ))}
                          </ul>
                        </div>

                        <div>
                          <p className="text-xs font-bold text-[#9F1239] mb-1">
                            Cara Menghadapi (Counterplay)
                          </p>
                          <ul className="list-disc pl-4 space-y-1">
                            {role.detailedGuide.counterplay.map((line, i) => (
                              <li key={i}>{line}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Live Deck Composition Preview */}
      <div className="rounded-xl bg-[#F5EDF0] border border-[#886F68]/45 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-bold text-[#3D2C2E]">
            Komposisi Peran Aktif ({Math.max(4, activePlayersCount)} Pemain)
          </p>
          <span className="text-[11px] font-mono-tabular font-semibold text-[#564B4D]">
            {deckPreview.wolfTotal} Siluman
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
          {deckCounts.map(({ roleId, count }, idx) => {
            const meta = MALAM_SILUMAN_ROLES[roleId];
            return (
              <React.Fragment key={roleId}>
                {idx > 0 && (
                  <span aria-hidden="true" className="text-[#886F68]">
                    ·
                  </span>
                )}
                <span
                  className={`font-bold ${
                    meta.team === 'siluman'
                      ? 'text-[#9F1239]'
                      : meta.team === 'netral'
                        ? 'text-[#6E514A]'
                        : 'text-[#3D2C2E]'
                  }`}
                >
                  {count}x {meta.name}
                </span>
              </React.Fragment>
            );
          })}
        </div>

        {!anyOptionalEnabled && (
          <div className="flex items-start gap-2 text-[11px] font-medium text-[#166534] pt-1">
            <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>
              Mode Klasik Murni: hanya peran <strong>Siluman</strong> dan <strong>Warga</strong> yang aktif.
            </span>
          </div>
        )}

        {settings.enabledRoles.stealthWolf && !deckPreview.stealthWolfApplied && (
          <div className="flex items-start gap-2 text-[11px] font-medium text-[#6E514A] pt-1">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>
              Siluman Bayangan butuh minimal <strong>2 Siluman</strong> (saat ini hanya 1 Siluman untuk {Math.max(4, activePlayersCount)} pemain), sehingga slot otomatis menjadi Siluman biasa.
            </span>
          </div>
        )}

        {deckPreview.droppedOptionalRoles.length > 0 && (
          <div className="flex items-start gap-2 text-[11px] font-medium text-[#6E514A] pt-1">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>
              Karena jumlah pemain saat ini {Math.max(4, activePlayersCount)}, peran berikut tidak mendapat slot (minimal 1 Warga tetap dijaga):{' '}
              <strong>
                {deckPreview.droppedOptionalRoles.map((r) => MALAM_SILUMAN_ROLES[r].name).join(', ')}
              </strong>
              .
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
