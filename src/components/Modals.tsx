import React, { useState } from 'react';
import {
  ArrowUp,
  BookOpen,
  Check,
  Hammer,
  Lock,
  Shield,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';
import { ComputedStats, EquipSlot, FamiliarSkillNodeId, GameState, GearItem, HeroClassId } from '../types/game';
import {
  HERO_CLASSES,
  MAX_CH1_RANK_INDEX,
  MAX_CH1_SKILL_LEVEL,
  MAX_CH1_SLOT_LEVEL,
  MAX_HERO_LEVEL,
  OUTFITS,
  PELAGOS_PROMO_MATERIALS,
  RANK_TIERS,
  RARITY_CONFIG,
  SKILLS,
  SKILL_MAX_STARS,
  canAffordGearUpgrade,
  canEquipGear,
  getDefaultSkillsForClass,
  getGearStats,
  getNextSkillRarity,
  getRankPromotionCost,
  getSkillAscendShardCost,
  getSkillStarShardCost,
  getSkillScaling,
  getSlotUpgradeCost,
  getSkillUpgradeEssenceCost,
  getSkillUpgradeGoldCost,
} from '../data/gameData';
import { formatCompact } from '../utils/format';
import { GearIcon, HeroSprite } from './GameArt';
import { FamiliarTreePanel } from './FamiliarTreePanel';
import { SkillEmblem } from './SkillEmblem';
import { OreLogo, ResourceSprite } from './ResourceArt';

interface ModalWrapperProps {
  title: string;
  onClose: () => void;
  wide?: boolean;
  children: React.ReactNode;
}

const ModalWrapper: React.FC<ModalWrapperProps> = ({ title, onClose, wide = false, children }) => (
  <div className="fixed inset-0 z-50 bg-black/75 flex items-end sm:items-center justify-center p-0 sm:p-4">
    <div
      className={`w-full ${
        wide ? 'sm:max-w-2xl' : 'sm:max-w-lg'
      } bg-[#1B202C] rounded-t-3xl sm:rounded-2xl border-2 border-[#0B0E14] shadow-2xl max-h-[88vh] flex flex-col overflow-hidden text-white`}
    >
      <div className="flex items-center justify-between px-5 py-3.5 bg-[#10141C] border-b border-slate-800">
        <h3 className="text-sm font-extrabold font-pixel text-white">{title}</h3>
        <button
          type="button"
          onClick={onClose}
          className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center"
          aria-label="Close modal"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="p-4 overflow-y-auto flex-1">{children}</div>
    </div>
  </div>
);

export const EquipmentModal: React.FC<{
  slot: EquipSlot;
  state: GameState;
  onClose: () => void;
  onEnhance: (slot: EquipSlot) => void;
  onQuickUpgradeGear?: () => void;
  onUnequip: (slot: EquipSlot) => void;
  onEquip: (item: GearItem) => void;
  onAutoEquip: () => void;
  onSell: (uid: string) => void;
  onSalvage: (uid: string) => void;
  onOpenCodex?: () => void;
}> = ({
  slot,
  state,
  onClose,
  onEnhance,
  onQuickUpgradeGear,
  onUnequip,
  onEquip,
  onAutoEquip,
  onSell,
  onSalvage,
  onOpenCodex,
}) => {
  const item = state.equipped[slot];
  const compatible = state.inventory.filter((g) => g.slot === slot);
  const slotTitle = slot.charAt(0).toUpperCase() + slot.slice(1);
  const slotLv = Math.min(MAX_CH1_SLOT_LEVEL, state.slotLevels?.[slot] ?? 1);
  const isSlotMax = slotLv >= MAX_CH1_SLOT_LEVEL;
  const upgradeCost = getSlotUpgradeCost(slotLv);
  const canUpgrade = !isSlotMax && canAffordGearUpgrade(upgradeCost, state.materials, state.gold);

  return (
    <ModalWrapper title={slotTitle} onClose={onClose}>
      {/* Current Ore Stocks */}
      <div className="grid grid-cols-3 gap-1.5 mb-3 text-[11px] font-mono-num">
        <div className="p-2 rounded-xl bg-[#131722] border border-amber-700/50 flex items-center gap-2 text-amber-200">
          <OreLogo tier="ore" size={28} />
          <div className="leading-tight">
            <div className="text-[10px] text-slate-400">Ore</div>
            <div className="font-extrabold text-white">{state.materials.ore}</div>
          </div>
        </div>
        <div className="p-2 rounded-xl bg-[#131722] border border-sky-700/60 flex items-center gap-2 text-sky-300">
          <OreLogo tier="refinedOre" size={28} />
          <div className="leading-tight">
            <div className="text-[10px] text-slate-400">Refined</div>
            <div className="font-extrabold">{state.materials.refinedOre}</div>
          </div>
        </div>
        <div className="p-2 rounded-xl bg-[#131722] border border-purple-700/50 flex items-center gap-2 text-purple-300">
          <OreLogo tier="astralOre" size={28} />
          <div className="leading-tight">
            <div className="text-[10px] text-slate-400">Astral</div>
            <div className="font-extrabold">{state.materials.astralOre}</div>
          </div>
        </div>
      </div>

      {item ? (
        (() => {
          const rar = RARITY_CONFIG[item.rarity];
          const itemStats = getGearStats(item, slotLv);
          const statRows = [
            itemStats.atk > 0 ? { label: 'ATK', val: itemStats.atk } : null,
            itemStats.def > 0 ? { label: 'DEF', val: itemStats.def } : null,
            itemStats.hp > 0 ? { label: 'HP', val: itemStats.hp } : null,
            itemStats.spd > 0 ? { label: 'SPD', val: itemStats.spd } : null,
          ].filter((r): r is { label: string; val: number } => Boolean(r));

          return (
            <div className="rounded-2xl bg-[#131722] border border-slate-700 p-4">
              <div className="flex items-center gap-3.5">
                <div
                  className={`relative w-16 h-16 rounded-2xl border-[3px] ${rar.ring} bg-[#0B0E14] flex items-center justify-center shrink-0`}
                >
                  <GearIcon slot={slot} variant={item.styleVariant} tier={item.tier ?? 0} size={44} />
                  <span className="absolute -bottom-1.5 -right-1.5 px-1.5 py-0.5 rounded bg-[#0B0E14] text-amber-200 text-[10px] font-bold font-mono-num leading-none border border-slate-600">
                    +{slotLv}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-xs font-extrabold">
                    <span className={rar.text}>{rar.label}</span>
                    <span className="text-slate-400 font-mono-num">· T{item.tier ?? 0}</span>
                    {item.classVariant !== 'neutral' && (
                      <span className="text-slate-400">
                        · {item.classVariant === 'swordsman' ? 'Sword' : 'Staff'}
                      </span>
                    )}
                  </div>
                  <div className="text-sm font-extrabold text-white truncate">
                    {item.name}
                  </div>
                  {isSlotMax ? (
                    <div className="text-[10px] font-bold text-amber-300 mt-0.5">
                      Chapter 1 Slot Max (+{MAX_CH1_SLOT_LEVEL}) · Resonance Mastered
                    </div>
                  ) : upgradeCost.isMilestone5 ? (
                    <div className="text-[10px] font-bold text-sky-300 mt-0.5">
                      +{slotLv + 1} Milestone · Requires Refined Ore
                    </div>
                  ) : null}
                </div>
              </div>

              <div
                className={`grid gap-2 mt-3.5 p-2.5 rounded-xl bg-[#1D2332] border border-slate-700/80 text-center font-mono-num ${
                  statRows.length <= 2 ? 'grid-cols-2' : 'grid-cols-4'
                }`}
              >
                {statRows.map((row) => (
                  <div key={row.label}>
                    <div className="text-[10px] font-bold text-slate-400">{row.label}</div>
                    <div className="text-xs font-extrabold text-white">
                      +{formatCompact(row.val)}
                    </div>
                  </div>
                ))}
              </div>

              {item.substats && item.substats.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {item.substats.map((sub) => (
                    <span
                      key={sub.id}
                      className="px-2 py-0.5 rounded bg-orange-950/60 border border-orange-500/40 text-orange-300 text-[10px] font-bold font-mono-num"
                    >
                      {sub.label} +{sub.value}%
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  disabled={!canUpgrade}
                  onClick={() => onEnhance(slot)}
                  className="pixel-btn flex-1 py-2.5 px-2 rounded-xl bg-[#B9D86A] border-2 border-[#0B0E14] text-[#0B0E14] text-xs font-extrabold flex items-center justify-center gap-1.5 disabled:opacity-40"
                >
                  <ArrowUp className="w-4 h-4 shrink-0" />
                  {isSlotMax ? (
                    <span className="font-mono-num">MAX +{MAX_CH1_SLOT_LEVEL} (Ch.1)</span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 font-mono-num">
                      <span>+{slotLv + 1}</span>
                      <span className="inline-flex items-center gap-0.5">
                        <ResourceSprite kind="gold" size={14} />
                        <span>{upgradeCost.gold}</span>
                      </span>
                      <span className="inline-flex items-center gap-0.5">
                        <ResourceSprite kind="ore" size={14} />
                        <span>{upgradeCost.ore}</span>
                      </span>
                      {upgradeCost.refinedOre > 0 && (
                        <span className="inline-flex items-center gap-0.5">
                          <ResourceSprite kind="refinedOre" size={14} />
                          <span>{upgradeCost.refinedOre}</span>
                        </span>
                      )}
                      {upgradeCost.astralOre > 0 && (
                        <span className="inline-flex items-center gap-0.5">
                          <ResourceSprite kind="astralOre" size={14} />
                          <span>{upgradeCost.astralOre}</span>
                        </span>
                      )}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onUnequip(slot)}
                  className="pixel-btn px-3 py-2.5 rounded-xl bg-[#252B3B] border-2 border-[#0B0E14] text-slate-200 text-xs font-extrabold whitespace-nowrap hover:border-slate-500"
                >
                  Unequip
                </button>
                <button
                  type="button"
                  onClick={onAutoEquip}
                  className="pixel-btn px-3 py-2.5 rounded-xl bg-sky-500 border-2 border-[#0B0E14] text-white text-xs font-extrabold whitespace-nowrap"
                >
                  Auto
                </button>
              </div>
              {onQuickUpgradeGear && (
                <button
                  type="button"
                  onClick={onQuickUpgradeGear}
                  className="pixel-btn mt-2 w-full py-2 px-3 rounded-xl bg-[#1D2436] hover:bg-[#242D42] border border-sky-500/60 text-sky-200 text-[11px] font-extrabold flex items-center justify-center gap-1.5"
                >
                  <ArrowUp className="w-3.5 h-3.5 text-sky-400" />
                  <span>Quick Upgrade All Gear (Equalize Lowest First)</span>
                </button>
              )}
            </div>
          );
        })()
      ) : (
        <div className="rounded-2xl bg-[#131722] border-2 border-dashed border-slate-700 p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="relative w-12 h-12 rounded-xl border-2 border-dashed border-slate-600 bg-[#0B0E14] flex items-center justify-center shrink-0">
                <span className="text-[10px] font-bold text-slate-500 font-mono-num uppercase">
                  {slot.slice(0, 3)}
                </span>
                <span className="absolute -bottom-1.5 -right-1.5 px-1.5 py-0.5 rounded bg-[#0B0E14] text-amber-200 text-[10px] font-bold font-mono-num leading-none border border-slate-600">
                  +{slotLv}
                </span>
              </div>
              <div>
                <div className="text-xs font-extrabold font-pixel text-slate-300">Empty</div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  Equip a {slot} from your bag or loot gear in combat.
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onAutoEquip}
              className="pixel-btn px-3.5 py-2 rounded-xl bg-sky-500 border-2 border-[#0B0E14] text-white text-xs font-extrabold shrink-0"
            >
              Auto-Equip
            </button>
          </div>
          <button
            type="button"
            disabled={!canUpgrade}
            onClick={() => onEnhance(slot)}
            className="pixel-btn w-full py-2 px-3 rounded-xl bg-[#B9D86A] border-2 border-[#0B0E14] text-[#0B0E14] text-xs font-extrabold flex items-center justify-center gap-1.5 disabled:opacity-40"
          >
            <ArrowUp className="w-4 h-4 shrink-0" />
            {isSlotMax ? (
              <span className="font-mono-num">MAX +{MAX_CH1_SLOT_LEVEL} (Ch.1)</span>
            ) : (
              <span className="inline-flex items-center gap-1.5 font-mono-num">
                <span>+{slotLv + 1}</span>
                <span className="inline-flex items-center gap-0.5">
                  <ResourceSprite kind="gold" size={14} />
                  <span>{upgradeCost.gold}</span>
                </span>
                <span className="inline-flex items-center gap-0.5">
                  <ResourceSprite kind="ore" size={14} />
                  <span>{upgradeCost.ore}</span>
                </span>
                {upgradeCost.refinedOre > 0 && (
                  <span className="inline-flex items-center gap-0.5">
                    <ResourceSprite kind="refinedOre" size={14} />
                    <span>{upgradeCost.refinedOre}</span>
                  </span>
                )}
                {upgradeCost.astralOre > 0 && (
                  <span className="inline-flex items-center gap-0.5">
                    <ResourceSprite kind="astralOre" size={14} />
                    <span>{upgradeCost.astralOre}</span>
                  </span>
                )}
              </span>
            )}
          </button>
          {onQuickUpgradeGear && (
            <button
              type="button"
              onClick={onQuickUpgradeGear}
              className="pixel-btn w-full py-2 px-3 rounded-xl bg-[#1D2436] hover:bg-[#242D42] border border-sky-500/60 text-sky-200 text-[11px] font-extrabold flex items-center justify-center gap-1.5"
            >
              <ArrowUp className="w-3.5 h-3.5 text-sky-400" />
              <span>Quick Upgrade All Gear (Equalize Lowest First)</span>
            </button>
          )}
        </div>
      )}

      <div className="mt-4">
        <div className="flex items-center justify-between gap-2 mb-2">
          <h4 className="text-xs font-extrabold text-slate-400">
            Bag · {slotTitle} ({compatible.length})
          </h4>
          {onOpenCodex && (
            <button
              type="button"
              onClick={onOpenCodex}
              className="px-2.5 py-1 rounded-lg bg-[#131722] border border-slate-700 hover:border-[#B9D86A] text-[#B9D86A] text-[10px] font-extrabold font-pixel inline-flex items-center gap-1"
            >
              <BookOpen className="w-3 h-3" />
              <span>Codex</span>
            </button>
          )}
        </div>
        {compatible.length === 0 ? (
          <div className="text-xs text-slate-400 bg-[#131722] rounded-xl p-4 border border-slate-800 text-center">
            No {slot} spares in bag.
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {compatible.map((g) => {
              const gRar = RARITY_CONFIG[g.rarity];
              const gStat = getGearStats(g, slotLv);
              const canEquip = canEquipGear(g, state.heroClass);
              const statParts = [
                gStat.atk > 0 ? `ATK +${gStat.atk}` : null,
                gStat.def > 0 ? `DEF +${gStat.def}` : null,
                gStat.hp > 0 ? `HP +${gStat.hp}` : null,
                gStat.spd > 0 ? `SPD +${gStat.spd}` : null,
              ].filter(Boolean);

              return (
                <div
                  key={g.uid}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#131722] border border-slate-700"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl border-2 ${gRar.ring} bg-[#0B0E14] flex items-center justify-center shrink-0`}
                    >
                      <GearIcon slot={g.slot} variant={g.styleVariant} tier={g.tier ?? 0} size={28} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-white truncate">
                          {g.name}
                        </span>
                        {!canEquip && (
                          <span className="px-1.5 py-0.5 rounded bg-rose-950 text-rose-300 border border-rose-500/40 text-[9px] font-bold shrink-0">
                            {g.classVariant === 'swordsman' ? 'Sword Only' : 'Staff Only'}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-mono-num text-slate-400">
                        <span className={`font-bold ${gRar.text}`}>{gRar.label}</span>
                        {' · '}
                        {statParts.join(' · ')}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onSell(g.uid)}
                      className="px-2 py-1 rounded-lg bg-[#252B3B] text-amber-300 text-[11px] font-bold hover:bg-amber-900/60 flex items-center gap-1"
                      title={`Sell for ${gRar.sellGold}G`}
                    >
                      <ResourceSprite kind="gold" size={13} />
                      <span>{gRar.sellGold}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSalvage(g.uid)}
                      className="px-2 py-1 rounded-lg bg-[#252B3B] text-slate-300 text-[11px] font-bold hover:bg-rose-900 hover:text-white"
                      title={`Salvage for ${gRar.salvageOre} Ore${
                        gRar.salvageRefinedOre ? ` + ${gRar.salvageRefinedOre} Refined` : ''
                      } + ${gRar.salvageShards}✦`}
                    >
                      <Hammer className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      disabled={!canEquip}
                      onClick={() => onEquip(g)}
                      className="px-2.5 py-1 rounded-lg bg-[#B9D86A] text-[#0B0E14] text-[11px] font-extrabold disabled:opacity-30"
                    >
                      Equip
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </ModalWrapper>
  );
};

const TraitDiamond: React.FC<{
  pcts: { atk: number; def: number; hp: number; spd: number };
  color: string;
}> = ({ pcts, color }) => {
  const max = 16;
  const cx = 42;
  const cy = 42;
  const rMax = 24;
  const topY = cy - (Math.min(max, pcts.atk) / max) * rMax;
  const rightX = cx + (Math.min(max, pcts.spd) / max) * rMax;
  const botY = cy + (Math.min(max, pcts.hp) / max) * rMax;
  const leftX = cx - (Math.min(max, pcts.def) / max) * rMax;

  return (
    <svg width="84" height="84" viewBox="0 0 84 84" className="shrink-0">
      <polygon
        points={`${cx},${cy - rMax} ${cx + rMax},${cy} ${cx},${cy + rMax} ${cx - rMax},${cy}`}
        fill="#0E131D"
        stroke="#334155"
        strokeWidth="1"
      />
      <line x1={cx} y1={cy - rMax} x2={cx} y2={cy + rMax} stroke="#334155" strokeWidth="0.8" />
      <line x1={cx - rMax} y1={cy} x2={cx + rMax} y2={cy} stroke="#334155" strokeWidth="0.8" />
      <polygon
        points={`${cx},${topY} ${rightX},${cy} ${cx},${botY} ${leftX},${cy}`}
        fill={color}
        fillOpacity="0.4"
        stroke={color}
        strokeWidth="1.8"
      />
      <text x={cx} y="10" textAnchor="middle" fill="#CBD5E1" fontSize="7" fontWeight="700">
        ATK {pcts.atk}%
      </text>
      <text x={cx} y="79" textAnchor="middle" fill="#CBD5E1" fontSize="7" fontWeight="700">
        HP {pcts.hp}%
      </text>
      <text x="2" y="44" textAnchor="start" fill="#CBD5E1" fontSize="7" fontWeight="700">
        DEF {pcts.def}%
      </text>
      <text x="82" y="44" textAnchor="end" fill="#CBD5E1" fontSize="7" fontWeight="700">
        SPD {pcts.spd}%
      </text>
    </svg>
  );
};

export const ClassModal: React.FC<{
  state: GameState;
  onClose: () => void;
  onSwitchClass: (cls: HeroClassId) => void;
}> = ({ state, onClose, onSwitchClass }) => (
  <ModalWrapper title="Select Class" onClose={onClose}>
    <div className="flex flex-col gap-3">
      {(Object.keys(HERO_CLASSES) as HeroClassId[]).map((clsId) => {
        const cls = HERO_CLASSES[clsId];
        const active = state.heroClass === clsId;

        return (
          <button
            key={clsId}
            type="button"
            onClick={() => onSwitchClass(clsId)}
            className={`text-left p-3.5 rounded-2xl border-2 transition flex items-center gap-3 ${
              active
                ? 'bg-[#252B3B] border-[#B9D86A]'
                : 'bg-[#131722] border-slate-700 hover:border-slate-500'
            }`}
          >
            <div className="w-16 h-16 rounded-xl bg-[#1A223A] border border-slate-700 flex items-center justify-center shrink-0 overflow-hidden">
              <HeroSprite heroClass={clsId} outfitId={state.outfitId} size={62} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                {clsId === 'swordsman' ? (
                  <Swords className="w-4 h-4 text-rose-400 shrink-0" />
                ) : (
                  <Sparkles className="w-4 h-4 text-sky-400 shrink-0" />
                )}
                <span className="text-sm font-extrabold font-pixel text-white">{cls.name}</span>
                {active && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#B9D86A]">
                    <Check className="w-3.5 h-3.5" /> Active
                  </span>
                )}
              </div>
              <div className="text-xs font-semibold text-slate-300 mt-1">
                Weapon: {cls.weaponType} · Badges ×{state.classBadges[clsId] ?? 0}
              </div>
            </div>
            <TraitDiamond pcts={cls.traitPcts} color={cls.accentColor} />
          </button>
        );
      })}
    </div>
  </ModalWrapper>
);

export const SkillModal: React.FC<{
  state: GameState;
  onClose: () => void;
  onUpgradeSkill: (skillId: string) => void;
  onQuickUpgradeSkills?: () => void;
  onAutoEquipSkills?: () => void;
  onAscendSkill: (skillId: string) => void;
  onUnlockSkillWithShards: (skillId: string) => void;
  onToggleEquipSkill: (skillId: string) => void;
}> = ({
  state,
  onClose,
  onUpgradeSkill,
  onQuickUpgradeSkills,
  onAutoEquipSkills,
  onAscendSkill,
  onUnlockSkillWithShards,
  onToggleEquipSkill,
}) => {
  const cls = HERO_CLASSES[state.heroClass];
  const classSkills = SKILLS.filter((s) => s.classType === state.heroClass);
  const lightSkills = classSkills.filter((s) => s.origin === 'Light' && !s.isUltimate);
  const ultSkill = classSkills.find((s) => s.isUltimate);
  const darkSkills = classSkills.filter((s) => s.origin === 'Dark');

  const fallback = getDefaultSkillsForClass(state.heroClass);
  const activeElemIds = state.equippedSkills.filter((id) =>
    lightSkills.some((s) => s.id === id)
  );
  const displaySlots = activeElemIds.length > 0 ? activeElemIds : fallback.equippedSkills;

  return (
    <ModalWrapper title={`${cls.name} · Skills`} onClose={onClose}>
      <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#131722] border border-slate-700 mb-3 text-xs">
        <span className="font-bold text-slate-200">
          {cls.name} · {cls.weaponType}
        </span>
        <div className="flex items-center gap-3 font-mono-num font-extrabold">
          <span className="inline-flex items-center gap-1 text-amber-300">
            <ResourceSprite kind="gold" size={15} />
            <span>{formatCompact(state.gold)}</span>
          </span>
          <span className="inline-flex items-center gap-1 text-emerald-300">
            <ResourceSprite kind="skillEssence" size={15} />
            <span>{formatCompact(state.skillEssence)}</span>
          </span>
        </div>
      </div>

      {/* Active Loadout: 3 Elemental + 1 Pure Light Ultimate */}
      <div className="rounded-xl bg-[#131722] border border-slate-700 p-3 mb-4">
        <div className="text-[11px] font-bold text-slate-400 mb-2">
          Active Loadout (3 Elemental + 1 Light Ultimate)
        </div>
        <div className="grid grid-cols-4 gap-2">
          {[0, 1, 2].map((idx) => {
            const sk = SKILLS.find((s) => s.id === displaySlots[idx]);
            return (
              <div
                key={idx}
                className="flex flex-col items-center justify-center p-2 rounded-xl bg-[#1B202C] border border-slate-700 min-h-[76px]"
              >
                {sk ? (
                  <>
                    <SkillEmblem
                      skill={sk}
                      size={44}
                      level={state.skillLevels[sk.id] ?? 1}
                      rarity={state.skillRarities?.[sk.id] ?? 'common'}
                      stars={state.skillStars?.[sk.id] ?? 0}
                      equipped
                    />
                    <span className="text-[10px] font-bold text-white mt-1 truncate max-w-full">
                      {sk.name}
                    </span>
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4 text-slate-500 mb-1" />
                    <span className="text-[10px] text-slate-500">Pray</span>
                  </>
                )}
              </div>
            );
          })}

          {ultSkill && (
            <div className="flex flex-col items-center justify-center p-2 rounded-xl bg-[#272013] border border-yellow-500/70 min-h-[76px]">
              <SkillEmblem
                skill={ultSkill}
                size={44}
                level={state.skillLevels[ultSkill.id] ?? 1}
                rarity={state.skillRarities?.[ultSkill.id] ?? 'common'}
                stars={state.skillStars?.[ultSkill.id] ?? 0}
                equipped
              />
              <span className="text-[10px] font-bold text-yellow-200 mt-1 truncate max-w-full">
                {ultSkill.name}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Light Skills */}
      <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
        <div className="text-xs font-extrabold font-pixel text-amber-200">
          Light Arsenal
        </div>
        <div className="flex items-center gap-1.5">
          {onAutoEquipSkills && (
            <button
              type="button"
              onClick={onAutoEquipSkills}
              title="Auto-equip the highest-power unlocked Light skills for your active class"
              className="pixel-btn px-2.5 py-1 rounded-lg bg-[#B9D86A] border border-[#0B0E14] text-[#0B0E14] text-[11px] font-extrabold inline-flex items-center gap-1 whitespace-nowrap"
            >
              <Sparkles className="w-3 h-3" />
              <span>Equip Best</span>
            </button>
          )}
          {onQuickUpgradeSkills && (
            <button
              type="button"
              onClick={onQuickUpgradeSkills}
              title="Automatically spend Essence & Gold upgrading lowest-level skills equally"
              className="pixel-btn px-2.5 py-1 rounded-lg bg-emerald-400 border border-[#0B0E14] text-[#0B0E14] text-[11px] font-extrabold inline-flex items-center gap-1 whitespace-nowrap"
            >
              <ArrowUp className="w-3 h-3 stroke-[3]" />
              <span>Quick Upgrade</span>
            </button>
          )}
        </div>
      </div>
      <div className="grid grid-cols-1 gap-2 mb-4">
        {[...lightSkills, ...(ultSkill ? [ultSkill] : [])].map((sk) => {
          const unlocked = state.unlockedSkills.includes(sk.id);
          const equipped = sk.isUltimate
            ? state.equippedUltimate === sk.id
            : displaySlots.includes(sk.id);
          const lv = Math.min(MAX_CH1_SKILL_LEVEL, state.skillLevels[sk.id] ?? 1);
          const isSkillMaxLv = lv >= MAX_CH1_SKILL_LEVEL;
          const rarity = state.skillRarities?.[sk.id] ?? 'common';
          const stars = state.skillStars?.[sk.id] ?? 0;
          const rarCfg = RARITY_CONFIG[rarity];
          const nextRarity = getNextSkillRarity(rarity);
          const starCost = getSkillStarShardCost(rarity);
          const ascendCost = getSkillAscendShardCost(rarity);
          const isMaxAscended = stars >= SKILL_MAX_STARS && !nextRarity;

          const scaled = getSkillScaling(sk, lv, rarity, stars);
          const shards = state.skillShards[sk.id] ?? 0;
          const unlockShards = sk.unlockCostShards || 5;
          const essenceCost = getSkillUpgradeEssenceCost(lv);
          const goldCost = getSkillUpgradeGoldCost(lv);
          const canAscendClick =
            stars < SKILL_MAX_STARS
              ? shards >= starCost
              : Boolean(nextRarity) && shards >= ascendCost;

          return (
            <div
              key={sk.id}
              className="rounded-xl bg-[#131722] border border-slate-700 p-2.5 flex flex-col gap-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <SkillEmblem
                    skill={sk}
                    size={44}
                    level={lv}
                    rarity={rarity}
                    stars={stars}
                    unlocked={unlocked}
                    equipped={equipped}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-white truncate flex items-center gap-1.5 flex-wrap">
                      <span>{sk.name}</span>
                      {unlocked && (
                        <>
                          <span className={`text-[10px] font-extrabold ${rarCfg.text}`}>
                            {rarCfg.label}
                          </span>
                          <span className="text-[10px] text-yellow-300 font-mono-num">
                            {'★'.repeat(stars)}
                            {'☆'.repeat(SKILL_MAX_STARS - stars)}
                          </span>
                          <span className="text-amber-300 font-mono-num">Lv.{lv}</span>
                        </>
                      )}
                    </div>
                    <div className="text-[11px] font-mono-num text-slate-400 flex items-center gap-1.5 flex-wrap">
                      <span>
                        {sk.element} · {scaled.flatAtk}+{scaled.atkPercent}% · {sk.cooldownTurns}T
                      </span>
                      {scaled.healPercent ? <span>· +{scaled.healPercent}% HP</span> : null}
                      {unlocked ? (
                        <span className="text-sky-300 font-bold">· Shards {shards}</span>
                      ) : (
                        <span className="text-slate-400">· Pray to Unlock</span>
                      )}
                    </div>
                  </div>
                </div>

                {unlocked && !sk.isUltimate && (
                  <button
                    type="button"
                    onClick={() => onToggleEquipSkill(sk.id)}
                    className={`px-2 py-1.5 rounded-lg text-[10px] font-bold shrink-0 ${
                      equipped
                        ? 'bg-amber-400 text-[#0B0E14]'
                        : 'bg-[#252B3B] text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {equipped ? 'On' : 'Equip'}
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5 flex-wrap justify-end">
                {unlocked ? (
                  <>
                    {isSkillMaxLv ? (
                      <span className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-emerald-300 text-[10px] font-extrabold font-mono-num">
                        MAX Lv.{MAX_CH1_SKILL_LEVEL}
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={state.skillEssence < essenceCost || state.gold < goldCost}
                        onClick={() => onUpgradeSkill(sk.id)}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-400 text-[#0B0E14] text-[11px] font-extrabold font-mono-num inline-flex items-center gap-1.5 disabled:opacity-35 whitespace-nowrap"
                      >
                        <span>Lv+1</span>
                        <span className="inline-flex items-center gap-0.5">
                          <ResourceSprite kind="skillEssence" size={13} />
                          <span>{essenceCost}</span>
                        </span>
                        <span className="inline-flex items-center gap-0.5">
                          <ResourceSprite kind="gold" size={13} />
                          <span>{goldCost}</span>
                        </span>
                      </button>
                    )}

                    {isMaxAscended ? (
                      <span className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-amber-300 text-[10px] font-extrabold font-mono-num">
                        Ch.1 MAX · {rarCfg.label} ★{SKILL_MAX_STARS}
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAscendClick}
                        onClick={() => onAscendSkill(sk.id)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold font-mono-num inline-flex items-center gap-1 disabled:opacity-35 whitespace-nowrap ${
                          stars >= SKILL_MAX_STARS
                            ? 'bg-amber-400 text-[#0B0E14]'
                            : 'bg-sky-500 text-white'
                        }`}
                      >
                        {stars >= SKILL_MAX_STARS && nextRarity ? (
                          <span>
                            Ascend → {RARITY_CONFIG[nextRarity].label} ({ascendCost})
                          </span>
                        ) : (
                          <span>★+1 ({starCost} Shards)</span>
                        )}
                      </button>
                    )}
                  </>
                ) : shards >= unlockShards ? (
                  <button
                    type="button"
                    onClick={() => onUnlockSkillWithShards(sk.id)}
                    className="px-2.5 py-1.5 rounded-lg bg-sky-500 text-white text-[11px] font-extrabold font-mono-num inline-flex items-center gap-1 whitespace-nowrap"
                  >
                    <span>Unlock ({unlockShards})</span>
                  </button>
                ) : (
                  <span className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-slate-400 text-[11px] font-bold">
                    Locked
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Dark Skills (Prologue Sealed) */}
      <div className="text-xs font-extrabold font-pixel text-slate-400 mb-2 flex items-center gap-1.5">
        <Shield className="w-3.5 h-3.5 text-purple-400" />
        <span>Dark Arts (Sealed in Prologue)</span>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {darkSkills.map((sk) => (
          <div
            key={sk.id}
            className="rounded-xl bg-[#10141C] border border-slate-800 p-2 flex flex-col items-center text-center"
          >
            <SkillEmblem skill={sk} size={46} sealed />
            <span className="mt-1 text-[10px] font-bold text-slate-400 truncate max-w-full">
              {sk.name}
            </span>
            <span className="text-[9px] text-slate-500">{sk.element}</span>
          </div>
        ))}
      </div>
    </ModalWrapper>
  );
};

export const FamiliarModal: React.FC<{
  state: GameState;
  onClose: () => void;
  onSelectFamiliar: (id: string) => void;
  onHatchFamiliar?: (id: string) => void;
  onTrainFamiliar: (id: string) => void;
  onUpgradeFamiliarSkill?: (familiarId: string, nodeId: FamiliarSkillNodeId) => void;
}> = ({
  state,
  onClose,
  onSelectFamiliar,
  onHatchFamiliar,
  onTrainFamiliar,
  onUpgradeFamiliarSkill,
}) => (
  <ModalWrapper title="Familiars & Skill Trees" onClose={onClose} wide>
    <FamiliarTreePanel
      state={state}
      onSelectFamiliar={onSelectFamiliar}
      onHatchFamiliar={onHatchFamiliar}
      onTrainFamiliar={onTrainFamiliar}
      onUpgradeFamiliarSkill={onUpgradeFamiliarSkill}
    />
  </ModalWrapper>
);

export const OutfitModal: React.FC<{
  state: GameState;
  onClose: () => void;
  onSelectOutfit: (id: string) => void;
}> = ({ state, onClose, onSelectOutfit }) => (
  <ModalWrapper title="Wardrobe" onClose={onClose}>
    <div className="grid grid-cols-2 gap-3">
      {OUTFITS.map((o) => {
        const active = state.outfitId === o.id;
        return (
          <button
            key={o.id}
            type="button"
            onClick={() => onSelectOutfit(o.id)}
            className={`p-3 rounded-2xl border-2 flex flex-col items-center transition ${
              active
                ? 'bg-[#252B3B] border-[#B9D86A]'
                : 'bg-[#131722] border-slate-700 hover:border-slate-500'
            }`}
          >
            <HeroSprite heroClass={state.heroClass} outfitId={o.id} size={92} />
            <div className="mt-1 text-xs font-extrabold font-pixel text-white">{o.name}</div>
          </button>
        );
      })}
    </div>
  </ModalWrapper>
);

export const StatsModal: React.FC<{
  stats: ComputedStats;
  state: GameState;
  onClose: () => void;
}> = ({ stats, state, onClose }) => (
  <ModalWrapper title="Hero Stats & Resources" onClose={onClose}>
    <div className="rounded-2xl bg-[#131722] border border-slate-700 p-4 flex flex-col gap-2 text-sm font-mono-num">
      <div className="flex justify-between py-1.5 border-b border-slate-800">
        <span className="text-slate-400 font-sans font-semibold">Combat Power</span>
        <span className="font-extrabold text-amber-300">{stats.combatPower.toLocaleString()}</span>
      </div>
      <div className="flex justify-between py-1.5 border-b border-slate-800">
        <span className="text-slate-400 font-sans font-semibold">ATK / DEF</span>
        <span className="font-bold text-white">
          {stats.atk.toLocaleString()} / {stats.def.toLocaleString()}
        </span>
      </div>
      <div className="flex justify-between py-1.5 border-b border-slate-800">
        <span className="text-slate-400 font-sans font-semibold">HP / SPD</span>
        <span className="font-bold text-white">
          {stats.maxHp.toLocaleString()} / {stats.spd.toLocaleString()}
        </span>
      </div>
      <div className="flex justify-between py-1.5 border-b border-slate-800">
        <span className="text-slate-400 font-sans font-semibold">Crit Rate / DMG</span>
        <span className="font-bold text-amber-300">
          {stats.critRate}% / {stats.critDmg}%
        </span>
      </div>
      {stats.lightGainBonus > 0 && (
        <div className="flex justify-between py-1.5 border-b border-slate-800">
          <span className="text-slate-400 font-sans font-semibold">Light Charge Bonus</span>
          <span className="font-bold text-yellow-300">+{stats.lightGainBonus}%</span>
        </div>
      )}
      <div className="flex justify-between items-center py-1.5 border-b border-slate-800">
        <span className="inline-flex items-center gap-1.5 text-slate-300 font-sans font-semibold">
          <ResourceSprite kind="gold" size={16} />
          <span>Gold</span>
        </span>
        <span className="font-bold text-amber-300">{state.gold.toLocaleString()}</span>
      </div>
      <div className="flex justify-between items-center py-1.5 border-b border-slate-800">
        <span className="inline-flex items-center gap-1.5 text-slate-300 font-sans font-semibold">
          <ResourceSprite kind="skillEssence" size={16} />
          <span>Skill Essence</span>
        </span>
        <span className="font-bold text-emerald-300">{state.skillEssence.toLocaleString()}</span>
      </div>
      <div className="flex justify-between items-center py-1.5 border-b border-slate-800">
        <span className="inline-flex items-center gap-1.5 text-slate-300 font-sans font-semibold">
          <ResourceSprite kind="ore" size={16} />
          <span>Ore</span>
        </span>
        <span className="font-bold text-amber-200">{state.materials.ore.toLocaleString()}</span>
      </div>
      <div className="flex justify-between items-center py-1.5 border-b border-slate-800">
        <span className="inline-flex items-center gap-1.5 text-slate-300 font-sans font-semibold">
          <ResourceSprite kind="refinedOre" size={16} />
          <span>Refined Ore</span>
        </span>
        <span className="font-bold text-sky-300">{state.materials.refinedOre.toLocaleString()}</span>
      </div>
      <div className="flex justify-between items-center py-1.5 border-b border-slate-800">
        <span className="inline-flex items-center gap-1.5 text-slate-300 font-sans font-semibold">
          <ResourceSprite kind="astralOre" size={16} />
          <span>Astral Ore</span>
        </span>
        <span className="font-bold text-purple-300">{state.materials.astralOre.toLocaleString()}</span>
      </div>
      <div className="flex justify-between items-center py-1.5 border-b border-slate-800">
        <span className="inline-flex items-center gap-1.5 text-slate-300 font-sans font-semibold">
          <ResourceSprite kind="starShards" size={16} />
          <span>Star Shards</span>
        </span>
        <span className="font-bold text-orange-300">{state.starShards.toLocaleString()}</span>
      </div>
      <div className="flex justify-between items-center py-1.5 border-b border-slate-800">
        <span className="inline-flex items-center gap-1.5 text-slate-300 font-sans font-semibold">
          <ResourceSprite kind="spiritDew" size={16} />
          <span>Spirit Dew</span>
        </span>
        <span className="font-bold text-cyan-300">{(state.materials.spiritDew ?? 0).toLocaleString()}</span>
      </div>
      <div className="flex justify-between items-center py-1.5 border-b border-slate-800">
        <span className="inline-flex items-center gap-1.5 text-slate-300 font-sans font-semibold">
          <ResourceSprite kind="soulFruit" size={16} />
          <span>Soul Fruit</span>
        </span>
        <span className="font-bold text-fuchsia-300">{(state.materials.soulFruit ?? 0).toLocaleString()}</span>
      </div>
      <div className="flex justify-between py-1.5 border-b border-slate-800">
        <span className="text-slate-400 font-sans font-semibold">Prayers</span>
        <span className="font-bold text-sky-300">{state.statsTracker.prayers}</span>
      </div>
      <div className="flex justify-between py-1.5">
        <span className="text-slate-400 font-sans font-semibold">Kills</span>
        <span className="font-bold text-white">{state.statsTracker.kills.toLocaleString()}</span>
      </div>
    </div>
  </ModalWrapper>
);

interface SaveSlotMeta {
  heroName: string;
  level: number;
  stage: number;
  savedAt: number;
}

function readSlotMeta(slot: number): SaveSlotMeta | null {
  try {
    const raw = localStorage.getItem(`sword_x_staff_slot_${slot}`);
    if (!raw) return null;
    const p = JSON.parse(raw) as Partial<GameState>;
    return {
      heroName: p.heroName ?? 'Hero',
      level: p.level ?? 1,
      stage: p.currentStage ?? 1,
      savedAt: p.lastSavedAt ?? Date.now(),
    };
  } catch {
    return null;
  }
}

export const ProfileModal: React.FC<{
  state: GameState;
  onClose: () => void;
  onRename: (name: string) => void;
  onResetSave: () => void;
  onManualSave: () => void;
  onSaveSlot: (slot: number) => void;
  onLoadSlot: (slot: number) => void;
  onImportSave: (rawJson: string) => boolean;
}> = ({
  state,
  onClose,
  onRename,
  onResetSave,
  onManualSave,
  onSaveSlot,
  onLoadSlot,
  onImportSave,
}) => {
  const [nameInput, setNameInput] = useState(state.heroName);
  const [confirmReset, setConfirmReset] = useState(false);
  const [importText, setImportText] = useState('');
  const [saveNote, setSaveNote] = useState<string | null>(null);
  const [slotTick, setSlotTick] = useState(0);

  const slotMetas = [1, 2, 3].map((slot) => ({
    slot,
    meta: readSlotMeta(slot),
  }));
  void slotTick;

  const notify = (msg: string) => {
    setSaveNote(msg);
    window.setTimeout(() => setSaveNote((cur) => (cur === msg ? null : cur)), 2500);
  };

  const handleExportJson = () => {
    const payload = JSON.stringify({ ...state, lastSavedAt: Date.now() }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sword-x-staff-${state.heroName.toLowerCase().replace(/[^a-z0-9]/g, '_') || 'save'}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Exported save .json file');
  };

  const handleCopyCode = async () => {
    try {
      const payload = JSON.stringify({ ...state, lastSavedAt: Date.now() });
      await navigator.clipboard.writeText(payload);
      notify('Copied save data to clipboard');
    } catch {
      notify('Clipboard unavailable — use Export .json');
    }
  };

  return (
    <ModalWrapper title="Profile & Save Manager" onClose={onClose}>
      <div className="rounded-2xl bg-[#131722] border border-slate-700 p-3.5 flex flex-col gap-3.5 max-h-[75vh] overflow-y-auto">
        {saveNote && (
          <div className="px-3 py-1.5 rounded-lg bg-emerald-950/80 border border-emerald-500/60 text-xs font-bold text-emerald-300">
            {saveNote}
          </div>
        )}

        <div>
          <label className="block text-xs font-bold text-slate-300 mb-1.5">Hero Name</label>
          <div className="flex gap-2">
            <input
              type="text"
              maxLength={16}
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              className="flex-1 px-3 py-2 rounded-xl bg-[#1B202C] border border-slate-600 text-sm font-bold text-white focus:outline-none focus:ring-2 focus:ring-sky-400"
            />
            <button
              type="button"
              onClick={() => {
                if (nameInput.trim()) onRename(nameInput.trim());
                notify('Name updated');
              }}
              className="px-4 py-2 rounded-xl bg-[#B9D86A] text-[#0B0E14] text-xs font-extrabold"
            >
              Rename
            </button>
          </div>
        </div>

        {/* Instant Save + Backup Controls */}
        <div className="pt-3 border-t border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <div className="text-xs font-extrabold font-pixel text-amber-200">
                Quick Save &amp; Backup
              </div>
              <div className="text-[10px] font-mono-num text-slate-400">
                Last saved:{' '}
                {state.lastSavedAt
                  ? new Date(state.lastSavedAt).toLocaleTimeString()
                  : 'Auto-saved'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                onManualSave();
                notify('Progress saved locally');
              }}
              className="pixel-btn px-3.5 py-2 rounded-xl bg-[#B9D86A] border border-[#0B0E14] text-[#0B0E14] text-xs font-extrabold"
            >
              Save Now
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleExportJson}
              className="px-3 py-2 rounded-xl bg-[#1D2538] hover:bg-[#26314A] border border-slate-700 text-xs font-bold text-sky-300"
            >
              Export .json
            </button>
            <button
              type="button"
              onClick={handleCopyCode}
              className="px-3 py-2 rounded-xl bg-[#1D2538] hover:bg-[#26314A] border border-slate-700 text-xs font-bold text-amber-300"
            >
              Copy Save Code
            </button>
          </div>
        </div>

        {/* Manual Save Slots (Never Lose Progress Across Updates) */}
        <div className="pt-3 border-t border-slate-800 space-y-2">
          <div className="text-xs font-extrabold font-pixel text-slate-200">
            Save Slots
          </div>
          {slotMetas.map(({ slot, meta }) => (
            <div
              key={slot}
              className="p-2.5 rounded-xl bg-[#181E2B] border border-slate-800 flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="text-xs font-bold text-white truncate">
                  Slot {slot}: {meta ? `${meta.heroName} · Lv.${meta.level} (St.${meta.stage})` : 'Empty'}
                </div>
                {meta && (
                  <div className="text-[10px] font-mono-num text-slate-400">
                    {new Date(meta.savedAt).toLocaleString()}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    onSaveSlot(slot);
                    setSlotTick((t) => t + 1);
                    notify(`Saved to Slot ${slot}`);
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-white text-[11px] font-extrabold"
                >
                  Save
                </button>
                <button
                  type="button"
                  disabled={!meta}
                  onClick={() => {
                    onLoadSlot(slot);
                    notify(`Loaded Slot ${slot}`);
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-[#252D40] hover:bg-slate-600 disabled:opacity-30 text-white text-[11px] font-bold"
                >
                  Load
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Restore from .json or Save Code */}
        <div className="pt-3 border-t border-slate-800 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-300">Restore Backup</span>
            <label className="px-2.5 py-1 rounded-lg bg-[#1D2538] hover:bg-[#26314A] border border-slate-700 text-[11px] font-bold text-emerald-300 cursor-pointer">
              Upload .json
              <input
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    const text = typeof reader.result === 'string' ? reader.result : '';
                    if (onImportSave(text)) {
                      notify('Save restored from file');
                    } else {
                      notify('Invalid save file');
                    }
                  };
                  reader.readAsText(file);
                }}
              />
            </label>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder="Paste save code JSON..."
              className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#1B202C] border border-slate-700 text-xs text-white focus:outline-none"
            />
            <button
              type="button"
              disabled={!importText.trim()}
              onClick={() => {
                if (onImportSave(importText)) {
                  setImportText('');
                  notify('Save restored!');
                } else {
                  notify('Invalid JSON save data');
                }
              }}
              className="px-3 py-1.5 rounded-lg bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-[#0B0E14] text-xs font-extrabold"
            >
              Restore
            </button>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
          <span className="text-xs text-slate-400">Auto-saves on every action</span>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="text-xs font-bold text-rose-400 hover:underline"
            >
              Reset Save
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                onResetSave();
                onClose();
              }}
              className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold"
            >
              Confirm Reset
            </button>
          )}
        </div>
      </div>
    </ModalWrapper>
  );
};

export const RankModal: React.FC<{
  state: GameState;
  onClose: () => void;
  onPromoteRank: () => void;
}> = ({ state, onClose, onPromoteRank }) => {
  const rankIdx = Math.min(state.rankIndex, MAX_CH1_RANK_INDEX);
  const currentRank = RANK_TIERS[rankIdx];
  const isMaxRank = rankIdx >= MAX_CH1_RANK_INDEX;
  const nextRank = !isMaxRank ? RANK_TIERS[rankIdx + 1] : null;
  const promoCost = !isMaxRank ? getRankPromotionCost(rankIdx) : null;

  const matInfo = promoCost ? PELAGOS_PROMO_MATERIALS[promoCost.materialKey] : null;
  const haveMat = promoCost ? state.materials[promoCost.materialKey] ?? 0 : 0;
  const haveGold = state.gold;
  const atLevelCap = state.level >= currentRank.cap;
  const canAfford =
    Boolean(promoCost) &&
    atLevelCap &&
    haveGold >= (promoCost?.gold ?? 0) &&
    haveMat >= (promoCost?.materialCount ?? 0);

  return (
    <ModalWrapper title="Pelagos Rank Promotion" onClose={onClose}>
      <div className="space-y-3">
        <div className="rounded-2xl bg-[#131722] border border-slate-700 p-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className="w-11 h-11 rounded-xl flex items-center justify-center text-white font-bold text-lg border border-black/40 shrink-0"
              style={{ backgroundColor: currentRank.badgeColor }}
            >
              ⚔
            </div>
            <div>
              <div className="text-[11px] font-bold text-slate-400">Current Rank</div>
              <div className="text-sm font-extrabold font-pixel text-white">
                {currentRank.name}
              </div>
              <div className="text-[11px] font-mono-num text-amber-300 mt-0.5">
                Lv.{state.level} / {currentRank.cap} Cap · ×{currentRank.bonusMult.toFixed(2)} Stats
              </div>
            </div>
          </div>
          {nextRank && (
            <div className="text-right">
              <div className="text-[10px] font-bold text-slate-400">Next Rank</div>
              <div className="text-xs font-extrabold font-pixel text-violet-300">
                {nextRank.name}
              </div>
              <div className="text-[11px] font-mono-num text-emerald-300">
                Cap Lv.{nextRank.cap} · ×{nextRank.bonusMult.toFixed(2)}
              </div>
            </div>
          )}
        </div>

        {/* Pelagos Promotion Materials Stock */}
        <div className="rounded-xl bg-[#131722] border border-slate-800 p-3">
          <div className="text-[11px] font-extrabold font-pixel text-slate-300 mb-2">
            Pelagos Awakening Materials (Cap Lv.{MAX_HERO_LEVEL})
          </div>
          <div className="grid grid-cols-3 gap-2">
            {(['seaGlass', 'coralAmber', 'abyssalPearl'] as const).map((key) => {
              const info = PELAGOS_PROMO_MATERIALS[key];
              const count = state.materials[key] ?? 0;
              return (
                <div
                  key={key}
                  className="p-2 rounded-xl bg-[#0F131D] border border-slate-800 flex flex-col items-center text-center gap-1"
                >
                  <ResourceSprite kind={key} size={24} />
                  <div className={`text-[10px] font-extrabold ${info.colorClass} leading-tight`}>
                    {info.name}
                  </div>
                  <div className="text-[9px] text-slate-400">{info.tierRange}</div>
                  <div className="text-xs font-extrabold font-mono-num text-white">{count}</div>
                </div>
              );
            })}
          </div>
        </div>

        {isMaxRank || !promoCost || !nextRank || !matInfo ? (
          <div className="rounded-2xl bg-violet-950/35 border border-violet-500/50 p-4 text-center">
            <div className="text-sm font-extrabold font-pixel text-violet-200">
              Maximum Pelagos Rank Reached (Lv.{MAX_HERO_LEVEL})
            </div>
            <p className="text-xs text-slate-300 mt-1">
              You have mastered all Pelagos ranks! Future continent ranks unlock in Chapter 2.
            </p>
          </div>
        ) : (
          <div className="rounded-2xl bg-[#131722] border border-slate-700 p-3.5 space-y-3">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-slate-300">Required to Promote</span>
              <span className="text-violet-300 font-mono-num">
                {atLevelCap ? 'Level Cap Ready!' : `Reach Lv.${currentRank.cap} first`}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs font-mono-num">
              <div className="p-2.5 rounded-xl bg-[#0F131D] border border-slate-800 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-amber-300 font-bold">
                  <ResourceSprite kind="gold" size={16} />
                  <span>Gold</span>
                </span>
                <span className={haveGold >= promoCost.gold ? 'text-emerald-300 font-extrabold' : 'text-rose-400 font-extrabold'}>
                  {formatCompact(haveGold)}/{formatCompact(promoCost.gold)}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-[#0F131D] border border-slate-800 flex items-center justify-between">
                <span className={`inline-flex items-center gap-1.5 font-bold ${matInfo.colorClass}`}>
                  <ResourceSprite kind={promoCost.materialKey} size={16} />
                  <span className="truncate">{matInfo.name}</span>
                </span>
                <span className={haveMat >= promoCost.materialCount ? 'text-emerald-300 font-extrabold' : 'text-rose-400 font-extrabold'}>
                  {haveMat}/{promoCost.materialCount}
                </span>
              </div>
            </div>

            <div className="text-[11px] text-slate-400">
              Farm {matInfo.name}: <span className="text-slate-200">{matInfo.sourceHint}</span>
            </div>

            <button
              type="button"
              disabled={!canAfford}
              onClick={onPromoteRank}
              className="pixel-btn w-full py-2.5 px-3 rounded-xl bg-violet-500 hover:bg-violet-400 disabled:bg-slate-800 disabled:text-slate-500 border-2 border-[#0B0E14] text-white text-xs font-extrabold flex items-center justify-center gap-2"
            >
              <ArrowUp className="w-4 h-4" />
              <span>
                {!atLevelCap
                  ? `Reach Lv.${currentRank.cap} to Promote`
                  : `Promote to ${nextRank.name}`}
              </span>
            </button>
          </div>
        )}
      </div>
    </ModalWrapper>
  );
};


