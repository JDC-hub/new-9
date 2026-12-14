import React from 'react';
import { Crosshair, Shield, ShieldAlert, Swords, X } from 'lucide-react';
import {
  CombatEffect,
  EnemyArchetype,
  EnemyKitProfile,
  EnemyTier,
  SkillElement,
  StageDef,
} from '../types/game';
import { ENEMY_TIER_CONFIG } from '../data/gameData';
import { formatCompact } from '../utils/format';
import { CombatEffectLogo, EnemySkillLogo, UniqueMechanicLogo } from './EnemyLogos';
import { EnemyTierTag, MonsterSprite } from './GameArt';

export interface InspectableBattleEnemy {
  uid: string;
  name: string;
  tier: EnemyTier;
  archetype: EnemyArchetype;
  element: SkillElement | 'Chaos';
  level: number;
  estimatedCp: number;
  maxHp: number;
  hp: number;
  atk: number;
  def: number;
  maxArmor: number;
  armor: number;
  shieldElement?: SkillElement | 'Chaos';
  maxShield: number;
  shield: number;
  shieldReductionPct: number;
  effects: CombatEffect[];
  kit: EnemyKitProfile;
  isBossUnit: boolean;
}

interface EnemyInspectorModalProps {
  enemy: InspectableBattleEnemy;
  biome: StageDef['biome'];
  isFocused: boolean;
  onFocusTarget: () => void;
  onClose: () => void;
}

const ELEMENT_COLORS: Record<string, string> = {
  Blight: '#84CC16',
  Shadow: '#818CF8',
  Ash: '#F97316',
  Void: '#A855F7',
  Water: '#38BDF8',
  Chaos: '#E879F9',
  Fire: '#F97316',
  Earth: '#84CC16',
  Air: '#38BDF8',
  Light: '#FDE047',
};

export const EnemyInspectorModal: React.FC<EnemyInspectorModalProps> = ({
  enemy,
  biome,
  isFocused,
  onFocusTarget,
  onClose,
}) => {
  const tierCfg = ENEMY_TIER_CONFIG[enemy.tier];
  const elColor = ELEMENT_COLORS[enemy.element] ?? '#94A3B8';
  const buffCount = enemy.kit.skills.filter((s) => Boolean(s.selfBuff)).length;
  const debuffCount = enemy.kit.skills.filter((s) => Boolean(s.applyDebuff)).length;

  const procCadenceLabel =
    enemy.tier === 'regular'
      ? 'Rare Buffs & Debuffs'
      : enemy.tier === 'elite'
      ? 'Moderate Buffs & Debuffs'
      : enemy.tier === 'miniboss'
      ? 'Frequent Buffs & Debuffs'
      : 'High-Pressure Kit + Unique Mechanic';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-2.5 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-[#141925] border-2 border-[#0B0E14] pixel-panel text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-2 px-4 py-3 bg-[#0E131D] border-b border-slate-800 sticky top-0 z-10">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs sm:text-sm font-extrabold font-pixel text-amber-200 truncate">
              Enemy Profile
            </span>
            <EnemyTierTag tier={enemy.tier} compact />
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Enemy Profile"
            className="w-8 h-8 rounded-lg bg-[#1D2536] hover:bg-slate-700 flex items-center justify-center text-slate-300 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3.5">
          {/* Portrait + Identity Summary */}
          <div className="flex items-center gap-3.5 bg-[#0F141F] border border-slate-800 rounded-xl p-3">
            <div className="w-20 h-20 rounded-xl bg-[#090D16] border border-slate-700 flex items-center justify-center shrink-0">
              <MonsterSprite
                biome={biome}
                isBoss={enemy.isBossUnit || enemy.tier !== 'regular'}
                tier={enemy.tier}
                archetype={enemy.archetype}
                element={enemy.element}
                size={74}
              />
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="text-sm sm:text-base font-extrabold font-pixel text-white leading-tight truncate">
                {enemy.name}
              </div>
              <div className="flex items-center gap-1.5 text-[11px] font-mono-num text-slate-300 flex-wrap">
                <span className="font-bold text-amber-300">Lv.{enemy.level}</span>
                <span aria-hidden="true">·</span>
                <span>{tierCfg.label}</span>
                <span aria-hidden="true">·</span>
                <span>{enemy.kit.archetypeLabel}</span>
              </div>
              <div className="flex items-center gap-2 text-[11px] font-mono-num flex-wrap">
                <span className="font-bold" style={{ color: elColor }}>
                  Element: {enemy.element}
                </span>
                <span aria-hidden="true" className="text-slate-600">
                  ·
                </span>
                <span className="text-slate-300">
                  Est. CP {formatCompact(enemy.estimatedCp)}
                </span>
              </div>
            </div>
          </div>

          {/* Description */}
          <div className="text-xs text-slate-300 leading-relaxed bg-[#101520] border border-slate-800/80 rounded-xl p-3">
            {enemy.kit.description}
          </div>

          {/* Combat Stats Grid */}
          <div className="grid grid-cols-3 gap-2 text-xs font-mono-num">
            <div className="rounded-xl bg-[#0F141F] border border-slate-800 p-2.5">
              <div className="text-[10px] text-slate-400 uppercase">Health</div>
              <div className="font-extrabold text-rose-300 mt-0.5">
                {formatCompact(enemy.hp)} / {formatCompact(enemy.maxHp)}
              </div>
            </div>
            <div className="rounded-xl bg-[#0F141F] border border-slate-800 p-2.5">
              <div className="text-[10px] text-slate-400 uppercase">Attack</div>
              <div className="font-extrabold text-amber-300 mt-0.5">
                {formatCompact(enemy.atk)}
              </div>
            </div>
            <div className="rounded-xl bg-[#0F141F] border border-slate-800 p-2.5">
              <div className="text-[10px] text-slate-400 uppercase">Defense</div>
              <div className="font-extrabold text-sky-300 mt-0.5">
                {formatCompact(enemy.def)}
              </div>
            </div>
          </div>

          {/* Armor & Elemental Shield Readout */}
          {(enemy.maxArmor > 0 || enemy.maxShield > 0) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {enemy.maxArmor > 0 && (
                <div className="rounded-xl bg-[#161B28] border border-slate-600/80 p-2.5">
                  <div className="flex items-center justify-between gap-1 text-[11px] font-bold text-slate-200">
                    <span className="flex items-center gap-1.5">
                      <Shield className="w-3.5 h-3.5 text-slate-300" />
                      Steel Armor
                    </span>
                    <span className="font-mono-num text-slate-300">
                      {formatCompact(enemy.armor)} / {formatCompact(enemy.maxArmor)}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1 leading-snug">
                    Absorbs strikes and cuts incoming damage by 45% until broken.
                  </p>
                </div>
              )}

              {enemy.maxShield > 0 && enemy.shieldElement && (
                <div className="rounded-xl bg-[#141A2E] border border-sky-500/50 p-2.5">
                  <div className="flex items-center justify-between gap-1 text-[11px] font-bold text-sky-200">
                    <span className="flex items-center gap-1.5">
                      <ShieldAlert className="w-3.5 h-3.5 text-cyan-300" />
                      {enemy.shieldElement} Shield
                    </span>
                    <span className="font-mono-num text-cyan-300">
                      {formatCompact(enemy.shield)} / {formatCompact(enemy.maxShield)}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-300 mt-1 leading-snug">
                    Reduces {enemy.shieldElement} damage by {enemy.shieldReductionPct}%. Use Light or opposing elements to shatter faster.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Active Effects */}
          {enemy.effects.length > 0 && (
            <div className="rounded-xl bg-[#0F141F] border border-slate-800 p-2.5">
              <div className="text-[10px] text-slate-400 uppercase font-bold mb-1.5">
                Active Status Effects
              </div>
              <div className="flex flex-wrap gap-1.5">
                {enemy.effects.map((ef) => (
                  <span
                    key={ef.id}
                    className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[#090D16] border text-[10px] font-bold font-mono-num"
                    style={{ borderColor: ef.color, color: ef.color }}
                  >
                    <CombatEffectLogo effectId={ef.id} color={ef.color} size={16} framed={false} />
                    <span>
                      {ef.name} ({ef.turns}T) · {ef.desc}
                    </span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Unique Boss / Overlord Mechanic */}
          {enemy.kit.uniqueMechanic && (
            <div
              className="rounded-xl bg-[#1A1224] border p-3 flex items-start gap-3"
              style={{ borderColor: `${enemy.kit.uniqueMechanic.color}88` }}
            >
              <UniqueMechanicLogo
                mechanicId={enemy.kit.uniqueMechanic.id}
                color={enemy.kit.uniqueMechanic.color}
                size={34}
              />
              <div className="min-w-0 flex-1">
                <div
                  className="text-xs font-extrabold font-pixel"
                  style={{ color: enemy.kit.uniqueMechanic.color }}
                >
                  Unique Mechanic · {enemy.kit.uniqueMechanic.name}
                </div>
                <p className="text-[11px] text-slate-200 mt-1 leading-relaxed">
                  {enemy.kit.uniqueMechanic.description}
                </p>
              </div>
            </div>
          )}

          {/* Enemy Skills List */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="text-xs font-extrabold font-pixel text-white flex items-center gap-1.5">
                <Swords className="w-3.5 h-3.5 text-rose-400" />
                <span>Skills ({enemy.kit.skills.length})</span>
              </div>
              <div className="text-[10px] font-mono-num text-slate-400">
                {buffCount} Buff{buffCount === 1 ? '' : 's'} · {debuffCount} Debuff
                {debuffCount === 1 ? '' : 's'} · {procCadenceLabel}
              </div>
            </div>

            <div className="space-y-1.5">
              {enemy.kit.skills.map((sk) => {
                const skColor = ELEMENT_COLORS[sk.element] ?? '#F43F5E';
                return (
                  <div
                    key={sk.id}
                    className="rounded-xl bg-[#0F141F] border border-slate-800 p-2.5 flex items-start gap-2.5"
                  >
                    <EnemySkillLogo skill={sk} size={36} />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="text-xs font-extrabold truncate"
                            style={{ color: skColor }}
                          >
                            {sk.name}
                          </span>
                          <span className="text-[10px] font-mono-num text-slate-400">
                            {sk.element}
                          </span>
                        </div>
                        <span className="text-[10px] font-mono-num font-bold text-amber-200 shrink-0">
                          {Math.round(sk.atkMult * 100)}% ATK
                          {sk.hits && sk.hits > 1 ? ` · ${sk.hits} Hits` : ''}
                        </span>
                      </div>

                      {sk.description && (
                        <div className="text-[11px] text-slate-300 leading-snug">
                          {sk.description}
                        </div>
                      )}

                      {(sk.selfBuff || sk.applyDebuff) && (
                        <div className="flex items-center gap-2.5 pt-0.5 text-[10px] font-mono-num flex-wrap">
                          {sk.selfBuff && (
                            <span
                              className="inline-flex items-center gap-1"
                              style={{ color: sk.selfBuff.color }}
                            >
                              <CombatEffectLogo
                                effectId={sk.selfBuff.id}
                                color={sk.selfBuff.color}
                                size={14}
                                framed={false}
                              />
                              <span>
                                Self-Buff: {sk.selfBuff.name} ({sk.selfBuff.turns}T · {sk.selfBuff.desc})
                              </span>
                            </span>
                          )}
                          {sk.applyDebuff && (
                            <span
                              className="inline-flex items-center gap-1"
                              style={{ color: sk.applyDebuff.color }}
                            >
                              <CombatEffectLogo
                                effectId={sk.applyDebuff.id}
                                color={sk.applyDebuff.color}
                                size={14}
                                framed={false}
                              />
                              <span>
                                Inflicts: {sk.applyDebuff.name} ({sk.applyDebuff.turns}T · {sk.applyDebuff.desc})
                              </span>
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Footer Action */}
          <div className="flex items-center justify-end gap-2 pt-1">
            {!isFocused && (
              <button
                type="button"
                onClick={() => {
                  onFocusTarget();
                  onClose();
                }}
                className="pixel-btn px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 border border-[#0B0E14] text-[#0B0E14] text-xs font-extrabold flex items-center gap-1.5"
              >
                <Crosshair className="w-3.5 h-3.5" />
                <span>Set Primary Target</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-[#1D2536] hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
