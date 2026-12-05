'use client';

import React, { useState } from 'react';
import {
  Check,
  Dices,
  Flame,
  Heart,
  MapPin,
  ScrollText,
  Shield,
  Swords,
} from 'lucide-react';
import {
  getUlarScenarioPack,
  sanitizeUlarTanggaSettings,
  ULAR_HERO_CLASSES,
  ULAR_HERO_CLASS_ORDER,
  ULAR_SCENARIO_ORDER,
  ULAR_SCENARIO_PACKS,
} from '@/lib/games/ular-tangga/packs';
import type {
  RoomDoc,
  UlarBoardMode,
  UlarHeroClassId,
  UlarScenarioId,
} from '@/lib/games/types';
import {
  selectUlarTanggaClass,
  updateUlarTanggaSettings,
} from '@/lib/platform/room-service';
import { UlarHeroPawn } from './UlarHeroPawn';

interface UlarTanggaLobbySettingsProps {
  room: RoomDoc;
  isHost: boolean;
  myUid: string;
  myName: string;
}

const SCENARIO_SWATCH: Record<UlarScenarioId, string> = {
  menara_nusantara: 'bg-[#6E514A]/14 border-[#6E514A]',
  distrik_neon: 'bg-[#2C5968]/14 border-[#2C5968]',
  pasar_mistis: 'bg-[#5B4670]/14 border-[#5B4670]',
};

export function UlarTanggaLobbySettings({
  room,
  isHost,
  myUid,
  myName,
}: UlarTanggaLobbySettingsProps) {
  const settings = sanitizeUlarTanggaSettings(room.ularTanggaSettings);
  const activeScenario = getUlarScenarioPack(settings.scenarioId);
  const mySelectedClass = settings.classSelectionByUid[myUid] ?? 'acak';

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lobbySection, setLobbySection] = useState<'scenario' | 'hero'>('hero');

  const handleUpdateScenario = async (scenarioId: UlarScenarioId) => {
    if (!isHost || saving) return;
    setSaving(true);
    setError(null);
    try {
      await updateUlarTanggaSettings({
        roomId: room.id,
        settings: { ...settings, scenarioId },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui skenario.');
    } finally {
      setSaving(false);
    }
  };

  const handleBoardMode = async (boardMode: UlarBoardMode) => {
    if (!isHost || saving) return;
    setSaving(true);
    setError(null);
    try {
      await updateUlarTanggaSettings({
        roomId: room.id,
        settings: { ...settings, boardMode },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengubah mode papan.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleBounce = async () => {
    if (!isHost || saving) return;
    setSaving(true);
    setError(null);
    try {
      await updateUlarTanggaSettings({
        roomId: room.id,
        settings: { ...settings, exactFinishBounce: !settings.exactFinishBounce },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui aturan Petak 100.');
    } finally {
      setSaving(false);
    }
  };

  const handlePickClass = async (heroClass: UlarHeroClassId | 'acak') => {
    if (saving) return;
    setSaving(true);
    setError(null);
    try {
      await selectUlarTanggaClass({
        roomId: room.id,
        actorUid: myUid,
        heroClass,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memilih kelas hero.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Mobile Section Toggle so Lobby fits comfortably without heavy scroll */}
      <div className="md:hidden grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setLobbySection('hero')}
          className={`min-h-[42px] rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
            lobbySection === 'hero'
              ? 'bg-[#3D2C2E] border-[#3D2C2E] text-[#F5EDF0]'
              : 'bg-[#D1CCDC] border-[#886F68]/45 text-[#3D2C2E]'
          }`}
        >
          1. Kelas Hero ({mySelectedClass === 'acak' ? 'Acak' : ULAR_HERO_CLASSES[mySelectedClass]?.name})
        </button>
        <button
          type="button"
          onClick={() => setLobbySection('scenario')}
          className={`min-h-[42px] rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
            lobbySection === 'scenario'
              ? 'bg-[#3D2C2E] border-[#3D2C2E] text-[#F5EDF0]'
              : 'bg-[#D1CCDC] border-[#886F68]/45 text-[#3D2C2E]'
          }`}
        >
          2. Skenario ({activeScenario.name})
        </button>
      </div>

      {/* 1. Bundle Pack Skenario & Art Style */}
      <section
        className={`bg-[#D1CCDC] border border-[#886F68]/45 rounded-2xl p-4 sm:p-5 space-y-3.5 ${
          lobbySection === 'scenario' ? 'block' : 'hidden md:block'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[#6E514A]" />
            <h2 className="text-sm sm:text-base font-bold text-[#3D2C2E]">
              Skenario &amp; Aturan Papan
            </h2>
          </div>
          {!isHost && (
            <span className="text-xs text-[#564B4D]">Diatur oleh Host</span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          {ULAR_SCENARIO_ORDER.map((id) => {
            const pack = ULAR_SCENARIO_PACKS[id];
            const isSelected = settings.scenarioId === id;
            return (
              <button
                key={id}
                type="button"
                disabled={!isHost || saving}
                onClick={() => handleUpdateScenario(id)}
                className={`text-left rounded-xl p-3.5 border transition-all space-y-1.5 cursor-pointer disabled:cursor-default ${
                  isSelected
                    ? `${SCENARIO_SWATCH[id]} ring-1 ring-[#3D2C2E]/25`
                    : 'bg-[#F5EDF0] border-[#886F68]/40 hover:border-[#3D2C2E]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-[#3D2C2E]">{pack.name}</p>
                    <p className="text-[11px] font-semibold text-[#6E514A] mt-0.5">
                      {pack.genre}
                    </p>
                  </div>
                  {isSelected && <Check className="w-4 h-4 text-[#3D2C2E] shrink-0" />}
                </div>
                <p className="text-xs text-[#424C55] leading-snug line-clamp-2">
                  {pack.prologue}
                </p>
              </button>
            );
          })}
        </div>

        {/* Selected Scenario Lore & RP Prompt Preview */}
        <div className="rounded-xl bg-[#F5EDF0] border border-[#886F68]/40 p-3.5 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-[#6E514A]">
              {activeScenario.name}
            </span>
            <span className="text-[#564B4D] text-[11px]">
              {activeScenario.ladderLabel} · {activeScenario.snakeLabel}
            </span>
          </div>
          <p className="text-xs text-[#2C5968] flex items-start gap-1.5">
            <ScrollText className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>
              <strong>Momen RP:</strong> {activeScenario.roleplayPrompt}
            </span>
          </p>
        </div>

        {/* Board Mode & Petak 100 Rule */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="rounded-xl bg-[#F5EDF0] border border-[#886F68]/40 p-3 space-y-2">
            <p className="text-xs font-bold text-[#3D2C2E] flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-[#9F1239]" />
              <span>Kesulitan Papan</span>
            </p>
            <div className="grid grid-cols-2 gap-2">
              {(['standar', 'brutal'] as UlarBoardMode[]).map((mode) => {
                const active = settings.boardMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    disabled={!isHost || saving}
                    onClick={() => handleBoardMode(mode)}
                    className={`min-h-[40px] rounded-lg border px-2.5 text-xs font-bold transition-colors cursor-pointer disabled:cursor-default ${
                      active
                        ? mode === 'brutal'
                          ? 'bg-[#9F1239] border-[#9F1239] text-[#F5EDF0]'
                          : 'bg-[#3D2C2E] border-[#3D2C2E] text-[#F5EDF0]'
                        : 'bg-[#D1CCDC]/65 border-[#886F68]/40 text-[#424C55] hover:text-[#3D2C2E]'
                    }`}
                  >
                    {mode === 'standar' ? 'Standar (7 Ular)' : 'Brutal (9 Ular +1)'}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl bg-[#F5EDF0] border border-[#886F68]/40 p-3 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-[#3D2C2E]">Pantul Balik Petak 100</p>
              <p className="text-[11px] text-[#564B4D] mt-0.5 leading-snug">
                {settings.exactFinishBounce
                  ? 'Aktif: Dadu berlebih memantul mundur.'
                  : 'Mati: Lewat 100 langsung finish.'}
              </p>
            </div>
            <button
              type="button"
              disabled={!isHost || saving}
              onClick={handleToggleBounce}
              className={`min-h-[40px] px-3.5 rounded-lg border text-xs font-bold shrink-0 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${
                settings.exactFinishBounce
                  ? 'bg-[#166534] border-[#166534] text-[#F5EDF0]'
                  : 'bg-[#D1CCDC] border-[#886F68]/50 text-[#3D2C2E]'
              }`}
            >
              {settings.exactFinishBounce ? 'Aktif' : 'Mati'}
            </button>
          </div>
        </div>
      </section>

      {/* 2. Per-Seat Hero Class Picker */}
      <section
        className={`bg-[#D1CCDC] border border-[#886F68]/45 rounded-2xl p-4 sm:p-5 space-y-3.5 ${
          lobbySection === 'hero' ? 'block' : 'hidden md:block'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Swords className="w-4 h-4 text-[#166534]" />
            <h2 className="text-sm sm:text-base font-bold text-[#3D2C2E]">
              Pilih Kelas Hero ({myName})
            </h2>
          </div>
          <span className="text-xs text-[#564B4D]">
            Atau ganti kursi Numpang di strip atas
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            disabled={saving}
            onClick={() => handlePickClass('acak')}
            className={`sm:col-span-2 text-left rounded-xl p-3.5 border flex items-center justify-between gap-3 transition-all cursor-pointer disabled:cursor-not-allowed ${
              mySelectedClass === 'acak'
                ? 'bg-[#6E514A]/14 border-[#3D2C2E] ring-1 ring-[#3D2C2E]/25'
                : 'bg-[#F5EDF0] border-[#886F68]/40 hover:border-[#3D2C2E]'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#6E514A]/15 border border-[#6E514A]/40 flex items-center justify-center shrink-0">
                <Dices className="w-5 h-5 text-[#6E514A]" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#3D2C2E]">Acak Saat Mulai (Default)</p>
                <p className="text-xs text-[#564B4D]">
                  Biarkan takdir menentukan kelas petualangmu saat ronde dimulai.
                </p>
              </div>
            </div>
            {mySelectedClass === 'acak' && <Check className="w-4 h-4 text-[#3D2C2E] shrink-0" />}
          </button>

          {ULAR_HERO_CLASS_ORDER.map((cid) => {
            const cls = ULAR_HERO_CLASSES[cid];
            const isSelected = mySelectedClass === cid;
            return (
              <button
                key={cid}
                type="button"
                disabled={saving}
                onClick={() => handlePickClass(cid)}
                className={`text-left rounded-xl p-4 border space-y-2 transition-all cursor-pointer disabled:cursor-not-allowed ${
                  isSelected
                    ? 'bg-[#6E514A]/14 border-[#3D2C2E] ring-1 ring-[#3D2C2E]/25'
                    : 'bg-[#F5EDF0] border-[#886F68]/40 hover:border-[#3D2C2E]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <UlarHeroPawn
                      heroClass={cid}
                      artStyle={activeScenario.artStyle}
                      size="sm"
                      showInitialBadge={false}
                      avatarColor={
                        cid === 'ksatria'
                          ? '#92400E'
                          : cid === 'pencuri'
                            ? '#166534'
                            : cid === 'penyihir'
                              ? '#5B4670'
                              : '#2C5968'
                      }
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#3D2C2E]">
                        {cls.name}
                      </p>
                      <p className="text-[11px] text-[#564B4D]">{cls.archetype}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-mono-tabular text-[#9F1239] font-bold shrink-0">
                    <span className="inline-flex items-center gap-1">
                      <Heart className="w-3.5 h-3.5" />
                      {cls.maxHp}
                    </span>
                    {isSelected && <Check className="w-4 h-4 text-[#3D2C2E]" />}
                  </div>
                </div>

                <p className="text-xs text-[#424C55] leading-snug">
                  <strong className="text-[#3D2C2E]">{cls.skillName}:</strong> {cls.skillDescription}
                </p>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#564B4D] pt-0.5">
                  {cls.combatBonus > 0 && (
                    <span className="inline-flex items-center gap-1 text-[#9F1239] font-semibold">
                      <Swords className="w-3 h-3" />+{cls.combatBonus} Duel
                    </span>
                  )}
                  {cls.damageReduction > 0 && (
                    <span className="inline-flex items-center gap-1 text-[#2C5968] font-semibold">
                      <Shield className="w-3 h-3" />-{cls.damageReduction} Damage
                    </span>
                  )}
                  {cls.chestGoldBonus > 0 && <span>+{cls.chestGoldBonus}G Peti</span>}
                  {cls.ladderHealBonus > 0 && <span>+{cls.ladderHealBonus} HP Tangga</span>}
                  <span>Cooldown {cls.skillCooldown} giliran</span>
                </div>
              </button>
            );
          })}
        </div>

        {error && (
          <p className="text-xs text-[#9F1239] bg-[#9F1239]/10 border border-[#9F1239]/35 rounded-xl px-3 py-2">
            {error}
          </p>
        )}
      </section>
    </div>
  );
}
