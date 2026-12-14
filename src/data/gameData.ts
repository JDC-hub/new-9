import {
  ComputedStats,
  EnemyArchetype,
  EnemyKitProfile,
  EnemySkillDef,
  EnemyTier,
  EnemyUniqueMechanic,
  EquipSlot,
  FamiliarDef,
  GameState,
  GearClassVariant,
  GearItem,
  GearSubstat,
  GearSubstatId,
  GearUpgradeCost,
  HeroClassId,
  OutfitAppearance,
  QuestDef,
  Rarity,
  SkillDef,
  SkillElement,
  StageDef,
} from '../types/game';
import { CONTINENTS } from './worldMapData';
import { computeFamiliarHeroBonuses } from './familiarData';

export const MAX_CH1_LEVEL = 30;
export const MAX_CH1_RANK_INDEX = 5;
export const MAX_CH1_SLOT_LEVEL = 30;
export const MAX_CH1_SKILL_LEVEL = 20;
export const MAX_CH1_SKILL_RARITY: Rarity = 'legendary';
export const MAX_CH1_FAMILIAR_LEVEL = 10;
export const MAX_CH1_GEAR_TIER = 1;
export const MAX_HERO_LEVEL = MAX_CH1_LEVEL;

export const RANK_TIERS = [
  { name: 'Novice I', cap: 5, bonusMult: 1.0, badgeColor: '#64748B' },
  { name: 'Novice II', cap: 10, bonusMult: 1.1, badgeColor: '#64748B' },
  { name: 'Novice III', cap: 15, bonusMult: 1.21, badgeColor: '#475569' },
  { name: 'Adept I', cap: 20, bonusMult: 1.33, badgeColor: '#3B82F6' },
  { name: 'Adept II', cap: 25, bonusMult: 1.46, badgeColor: '#2563EB' },
  { name: 'Adept III', cap: 30, bonusMult: 1.6, badgeColor: '#1D4ED8' },
  { name: 'Vanguard I', cap: 35, bonusMult: 1.85, badgeColor: '#10B981' },
  { name: 'Vanguard II', cap: 40, bonusMult: 2.15, badgeColor: '#059669' },
  { name: 'Vanguard III', cap: 45, bonusMult: 2.5, badgeColor: '#047857' },
  { name: 'Expert I', cap: 50, bonusMult: 2.95, badgeColor: '#8B5CF6' },
  { name: 'Expert II', cap: 55, bonusMult: 3.45, badgeColor: '#7C3AED' },
  { name: 'Expert III', cap: 60, bonusMult: 4.05, badgeColor: '#6D28D9' },
];

export type PelagosPromoMaterialKey = 'seaGlass' | 'coralAmber' | 'abyssalPearl';

export const PELAGOS_PROMO_MATERIALS: Record<
  PelagosPromoMaterialKey,
  {
    key: PelagosPromoMaterialKey;
    name: string;
    tierRange: string;
    colorClass: string;
    accentHex: string;
    sourceHint: string;
  }
> = {
  seaGlass: {
    key: 'seaGlass',
    name: 'Sea-Glass Shard',
    tierRange: 'Ranks up to Lv.15',
    colorClass: 'text-cyan-300',
    accentHex: '#22D3EE',
    sourceHint: 'Prologue Story Missions & Pelagos Coastal POIs',
  },
  coralAmber: {
    key: 'coralAmber',
    name: 'Tide-Heart Amber',
    tierRange: 'Ranks Lv.20–25',
    colorClass: 'text-amber-300',
    accentHex: '#F59E0B',
    sourceHint: 'Pelagos I–VI Story Missions & Pelagos Shrines/Wrecks',
  },
  abyssalPearl: {
    key: 'abyssalPearl',
    name: 'Abyssal Pearl',
    tierRange: 'Rank Lv.30 Mastery',
    colorClass: 'text-fuchsia-300',
    accentHex: '#E879F9',
    sourceHint: 'Pelagos VII–XIII Story Missions & Eastern Map POIs',
  },
};

export interface RankPromotionCost {
  gold: number;
  materialKey: PelagosPromoMaterialKey;
  materialName: string;
  materialCount: number;
  nextCap: number;
}

export function getRankPromotionCost(
  currentRankIdx: number,
  maxRankIdx = MAX_CH1_RANK_INDEX
): RankPromotionCost | null {
  if (currentRankIdx < 0 || currentRankIdx >= Math.min(maxRankIdx, RANK_TIERS.length - 1)) {
    return null;
  }
  const nextRank = RANK_TIERS[currentRankIdx + 1];
  if (nextRank.cap <= 15) {
    const step = currentRankIdx + 1; // 1, 2 -> cap 10, 15
    return {
      gold: 60 + step * 80,
      materialKey: 'seaGlass',
      materialName: PELAGOS_PROMO_MATERIALS.seaGlass.name,
      materialCount: 2 + step * 2, // 4, 6
      nextCap: nextRank.cap,
    };
  }
  if (nextRank.cap <= 25) {
    const step = currentRankIdx - 1; // 1, 2 -> cap 20, 25
    return {
      gold: 260 + step * 320,
      materialKey: 'coralAmber',
      materialName: PELAGOS_PROMO_MATERIALS.coralAmber.name,
      materialCount: 3 + step * 3, // 6, 9
      nextCap: nextRank.cap,
    };
  }
  if (nextRank.cap <= 30) {
    return {
      gold: 1400,
      materialKey: 'abyssalPearl',
      materialName: PELAGOS_PROMO_MATERIALS.abyssalPearl.name,
      materialCount: 10,
      nextCap: nextRank.cap,
    };
  }
  const step = currentRankIdx - 5; // Future Ch.2+
  return {
    gold: 2400 + step * 850,
    materialKey: 'abyssalPearl',
    materialName: PELAGOS_PROMO_MATERIALS.abyssalPearl.name,
    materialCount: 12 + step * 3,
    nextCap: nextRank.cap,
  };
}

export function rollStoryPromoMaterial(
  stageId: number,
  isFinalWave: boolean,
  hasElite: boolean
): { key: PelagosPromoMaterialKey; count: number } | null {
  const dropChance = isFinalWave ? 1.0 : hasElite ? 0.55 : 0.35;
  if (Math.random() > dropChance) return null;

  const count = isFinalWave ? (stageId >= 30 ? 2 : 1) : 1;
  if (stageId <= 17) {
    return { key: 'seaGlass', count };
  }
  if (stageId <= 37) {
    if (stageId <= 21 && Math.random() < 0.25) {
      return { key: 'seaGlass', count };
    }
    return { key: 'coralAmber', count };
  }
  if (stageId <= 43 && Math.random() < 0.25) {
    return { key: 'coralAmber', count };
  }
  return { key: 'abyssalPearl', count };
}

export const ENEMY_TIER_CONFIG: Record<
  EnemyTier,
  {
    rank: number;
    label: string;
    showTag: boolean;
    badgeBg: string;
    badgeBorder: string;
    badgeText: string;
    glowHex: string;
  }
> = {
  regular: {
    rank: 1,
    label: 'Regular',
    showTag: false,
    badgeBg: 'bg-slate-800',
    badgeBorder: 'border-slate-600',
    badgeText: 'text-slate-300',
    glowHex: '#94A3B8',
  },
  elite: {
    rank: 2,
    label: 'ELITE',
    showTag: true,
    badgeBg: 'bg-emerald-950/90',
    badgeBorder: 'border-emerald-400',
    badgeText: 'text-emerald-300',
    glowHex: '#22C55E',
  },
  miniboss: {
    rank: 3,
    label: 'MINI-BOSS',
    showTag: true,
    badgeBg: 'bg-yellow-950/90',
    badgeBorder: 'border-yellow-400',
    badgeText: 'text-yellow-300',
    glowHex: '#FACC15',
  },
  boss: {
    rank: 4,
    label: 'BOSS',
    showTag: true,
    badgeBg: 'bg-orange-950/90',
    badgeBorder: 'border-orange-400',
    badgeText: 'text-orange-300',
    glowHex: '#F97316',
  },
  continent_boss: {
    rank: 5,
    label: 'CONTINENT BOSS',
    showTag: true,
    badgeBg: 'bg-red-950/90',
    badgeBorder: 'border-red-400',
    badgeText: 'text-red-300',
    glowHex: '#EF4444',
  },
  overlord: {
    rank: 6,
    label: 'OVERLORD',
    showTag: true,
    badgeBg: 'bg-purple-950/95',
    badgeBorder: 'border-fuchsia-400',
    badgeText: 'text-fuchsia-200',
    glowHex: '#C084FC',
  },
};

export const HERO_CLASSES: Record<
  HeroClassId,
  {
    id: HeroClassId;
    name: string;
    weaponType: 'Sword' | 'Staff';
    accentColor: string;
    traitPcts: { atk: number; def: number; hp: number; spd: number };
    statWeights: { atk: number; def: number; hp: number; spd: number; crit: number };
  }
> = {
  swordsman: {
    id: 'swordsman',
    name: 'Swordsman',
    weaponType: 'Sword',
    accentColor: '#EF4444',
    traitPcts: { atk: 11, def: 12, hp: 12, spd: 5 },
    statWeights: { atk: 1.11, def: 1.22, hp: 1.2, spd: 0.96, crit: 12 },
  },
  mage: {
    id: 'mage',
    name: 'Mage',
    weaponType: 'Staff',
    accentColor: '#38BDF8',
    traitPcts: { atk: 14, def: 5, hp: 5, spd: 6 },
    statWeights: { atk: 1.2, def: 0.92, hp: 0.96, spd: 1.08, crit: 14 },
  },
};

export const RARITY_ORDER: Rarity[] = [
  'common',
  'uncommon',
  'rare',
  'epic',
  'legendary',
  'mythic',
  'ancient',
  'divine',
  'unknown',
];

export const PROLOGUE_LOOT_TABLE: Rarity[] = ['common', 'uncommon', 'rare'];
export const PROLOGUE_STORY_LOOT_TABLE: Rarity[] = ['common', 'uncommon'];
export const CHAPTER1_STORY_LOOT_TABLE: Rarity[] = ['common', 'uncommon', 'rare', 'epic'];

export const LEGENDARY_PLUS_RARITIES: Rarity[] = [
  'legendary',
  'mythic',
  'ancient',
  'divine',
  'unknown',
];

export const RARITY_CONFIG: Record<
  Rarity,
  {
    label: string;
    ring: string;
    bg: string;
    text: string;
    hex: string;
    mult: number;
    sellGold: number;
    salvageOre: number;
    salvageRefinedOre: number;
    salvageShards: number;
  }
> = {
  common: {
    label: 'Common',
    ring: 'border-slate-400',
    bg: 'bg-slate-800/80',
    text: 'text-slate-300',
    hex: '#9CA3AF',
    mult: 1.0,
    sellGold: 8,
    salvageOre: 1,
    salvageRefinedOre: 0,
    salvageShards: 1,
  },
  uncommon: {
    label: 'Uncommon',
    ring: 'border-emerald-500',
    bg: 'bg-emerald-950/70',
    text: 'text-emerald-400',
    hex: '#22C55E',
    mult: 1.22,
    sellGold: 18,
    salvageOre: 2,
    salvageRefinedOre: 0,
    salvageShards: 2,
  },
  rare: {
    label: 'Rare',
    ring: 'border-blue-500',
    bg: 'bg-blue-950/70',
    text: 'text-blue-400',
    hex: '#3B82F6',
    mult: 1.48,
    sellGold: 40,
    salvageOre: 3,
    salvageRefinedOre: 0,
    salvageShards: 4,
  },
  epic: {
    label: 'Epic',
    ring: 'border-purple-500',
    bg: 'bg-purple-950/70',
    text: 'text-purple-400',
    hex: '#A855F7',
    mult: 1.8,
    sellGold: 90,
    salvageOre: 5,
    salvageRefinedOre: 1,
    salvageShards: 7,
  },
  legendary: {
    label: 'Legendary',
    ring: 'border-orange-500',
    bg: 'bg-orange-950/70',
    text: 'text-orange-400',
    hex: '#F97316',
    mult: 2.2,
    sellGold: 200,
    salvageOre: 8,
    salvageRefinedOre: 2,
    salvageShards: 12,
  },
  mythic: {
    label: 'Mythic',
    ring: 'border-yellow-400',
    bg: 'bg-yellow-950/70',
    text: 'text-yellow-300',
    hex: '#EAB308',
    mult: 2.68,
    sellGold: 420,
    salvageOre: 12,
    salvageRefinedOre: 3,
    salvageShards: 20,
  },
  ancient: {
    label: 'Ancient',
    ring: 'border-red-500',
    bg: 'bg-red-950/70',
    text: 'text-red-400',
    hex: '#EF4444',
    mult: 3.25,
    sellGold: 850,
    salvageOre: 18,
    salvageRefinedOre: 4,
    salvageShards: 32,
  },
  divine: {
    label: 'Divine',
    ring: 'border-white shadow-[0_0_12px_rgba(255,255,255,0.45)]',
    bg: 'bg-slate-100/15',
    text: 'text-white',
    hex: '#F8FAFC',
    mult: 3.95,
    sellGold: 1750,
    salvageOre: 26,
    salvageRefinedOre: 6,
    salvageShards: 48,
  },
  unknown: {
    label: '???',
    ring: 'rarity-rainbow-ring',
    bg: 'bg-slate-900',
    text: 'rarity-rainbow-text font-black',
    hex: '#F472B6',
    mult: 4.9,
    sellGold: 3500,
    salvageOre: 40,
    salvageRefinedOre: 9,
    salvageShards: 75,
  },
};

export const SEAL_SHARD_COST = 150;
export const SKILL_MAX_STARS = 5;

export const SKILLS: SkillDef[] = [
  // --- SWORDSMAN: LIGHT (PROLOGUE ENABLED) ---
  {
    id: 'sw_earth_cleave',
    name: 'Bastion Cleave',
    classType: 'swordsman',
    origin: 'Light',
    element: 'Earth',
    cooldownTurns: 3,
    flatAtk: 60,
    atkPercent: 118,
    hits: 1,
    color: '#D97706',
    unlockCostShards: 5,
  },
  {
    id: 'sw_fire_edge',
    name: 'Cinder Edge',
    classType: 'swordsman',
    origin: 'Light',
    element: 'Fire',
    cooldownTurns: 2,
    flatAtk: 52,
    atkPercent: 110,
    hits: 2,
    color: '#F97316',
    unlockCostShards: 0,
  },
  {
    id: 'sw_water_surge',
    name: 'Tidecutter',
    classType: 'swordsman',
    origin: 'Light',
    element: 'Water',
    cooldownTurns: 3,
    flatAtk: 46,
    atkPercent: 98,
    healPercent: 6,
    hits: 1,
    color: '#0EA5E9',
    unlockCostShards: 5,
  },
  {
    id: 'sw_air_flurry',
    name: 'Gale Flurry',
    classType: 'swordsman',
    origin: 'Light',
    element: 'Air',
    cooldownTurns: 3,
    flatAtk: 56,
    atkPercent: 122,
    hits: 3,
    color: '#10B981',
    unlockCostShards: 5,
  },
  // --- SWORDSMAN: PURE LIGHT ULTIMATE ---
  {
    id: 'sw_light_ult',
    name: 'Dawnbreaker',
    classType: 'swordsman',
    origin: 'Light',
    element: 'Light',
    isUltimate: true,
    cooldownTurns: 4,
    flatAtk: 82,
    atkPercent: 155,
    hits: 3,
    color: '#FACC15',
    unlockCostShards: 0,
  },

  // --- SWORDSMAN: DARK (PROLOGUE LOCKED) ---
  {
    id: 'sw_blight_rend',
    name: 'Venom Rend',
    classType: 'swordsman',
    origin: 'Dark',
    element: 'Blight',
    cooldownTurns: 3,
    flatAtk: 58,
    atkPercent: 120,
    hits: 2,
    color: '#84CC16',
    unlockCostShards: 12,
  },
  {
    id: 'sw_shadow_strike',
    name: 'Phantom Cut',
    classType: 'swordsman',
    origin: 'Dark',
    element: 'Shadow',
    cooldownTurns: 2,
    flatAtk: 54,
    atkPercent: 116,
    hits: 2,
    color: '#6366F1',
    unlockCostShards: 12,
  },
  {
    id: 'sw_ash_exec',
    name: 'Cinderbrand',
    classType: 'swordsman',
    origin: 'Dark',
    element: 'Ash',
    cooldownTurns: 3,
    flatAtk: 64,
    atkPercent: 124,
    hits: 1,
    color: '#DC2626',
    unlockCostShards: 12,
  },
  {
    id: 'sw_void_sever',
    name: 'Rift Sever',
    classType: 'swordsman',
    origin: 'Dark',
    element: 'Void',
    cooldownTurns: 4,
    flatAtk: 68,
    atkPercent: 136,
    hits: 3,
    color: '#A855F7',
    unlockCostShards: 12,
  },

  // --- MAGE: LIGHT (PROLOGUE ENABLED) ---
  {
    id: 'mg_earth_spire',
    name: 'Monolith Spire',
    classType: 'mage',
    origin: 'Light',
    element: 'Earth',
    cooldownTurns: 3,
    flatAtk: 60,
    atkPercent: 116,
    hits: 2,
    color: '#D97706',
    unlockCostShards: 5,
  },
  {
    id: 'mg_fire_orb',
    name: 'Solar Pyre',
    classType: 'mage',
    origin: 'Light',
    element: 'Fire',
    cooldownTurns: 2,
    flatAtk: 52,
    atkPercent: 110,
    hits: 1,
    color: '#F97316',
    unlockCostShards: 0,
  },
  {
    id: 'mg_water_lance',
    name: 'Glacial Lance',
    classType: 'mage',
    origin: 'Light',
    element: 'Water',
    cooldownTurns: 3,
    flatAtk: 46,
    atkPercent: 96,
    healPercent: 6,
    hits: 2,
    color: '#0EA5E9',
    unlockCostShards: 5,
  },
  {
    id: 'mg_air_vortex',
    name: 'Tempest Vortex',
    classType: 'mage',
    origin: 'Light',
    element: 'Air',
    cooldownTurns: 3,
    flatAtk: 56,
    atkPercent: 122,
    hits: 3,
    color: '#10B981',
    unlockCostShards: 5,
  },
  // --- MAGE: PURE LIGHT ULTIMATE ---
  {
    id: 'mg_light_ult',
    name: 'Astral Nova',
    classType: 'mage',
    origin: 'Light',
    element: 'Light',
    isUltimate: true,
    cooldownTurns: 4,
    flatAtk: 78,
    atkPercent: 150,
    healPercent: 5,
    hits: 3,
    color: '#FACC15',
    unlockCostShards: 0,
  },

  // --- MAGE: DARK (PROLOGUE LOCKED) ---
  {
    id: 'mg_blight_bloom',
    name: 'Miasma Bloom',
    classType: 'mage',
    origin: 'Dark',
    element: 'Blight',
    cooldownTurns: 3,
    flatAtk: 58,
    atkPercent: 120,
    hits: 3,
    color: '#84CC16',
    unlockCostShards: 12,
  },
  {
    id: 'mg_shadow_grasp',
    name: 'Eclipse Grasp',
    classType: 'mage',
    origin: 'Dark',
    element: 'Shadow',
    cooldownTurns: 2,
    flatAtk: 54,
    atkPercent: 116,
    hits: 2,
    color: '#6366F1',
    unlockCostShards: 12,
  },
  {
    id: 'mg_ash_rain',
    name: 'Ashen Rain',
    classType: 'mage',
    origin: 'Dark',
    element: 'Ash',
    cooldownTurns: 3,
    flatAtk: 64,
    atkPercent: 124,
    hits: 3,
    color: '#DC2626',
    unlockCostShards: 12,
  },
  {
    id: 'mg_void_collapse',
    name: 'Singularity',
    classType: 'mage',
    origin: 'Dark',
    element: 'Void',
    cooldownTurns: 4,
    flatAtk: 68,
    atkPercent: 138,
    hits: 3,
    color: '#A855F7',
    unlockCostShards: 12,
  },
];

const STAR_SHARD_COSTS_BY_RARITY = [1, 2, 2, 3, 4, 5, 6, 8, 10];
const ASCEND_SHARD_COSTS_BY_RARITY = [2, 3, 4, 5, 6, 8, 10, 12, 0];

export function getNextSkillRarity(
  currentRarity: Rarity,
  maxRarity: Rarity = MAX_CH1_SKILL_RARITY
): Rarity | null {
  const idx = RARITY_ORDER.indexOf(currentRarity);
  const maxIdx = RARITY_ORDER.indexOf(maxRarity);
  if (idx < 0 || idx >= Math.min(maxIdx >= 0 ? maxIdx : RARITY_ORDER.length - 1, RARITY_ORDER.length - 1)) {
    return null;
  }
  return RARITY_ORDER[idx + 1];
}

export function getSkillStarShardCost(currentRarity: Rarity): number {
  const idx = Math.max(0, RARITY_ORDER.indexOf(currentRarity));
  return STAR_SHARD_COSTS_BY_RARITY[idx] ?? 10;
}

export function getSkillAscendShardCost(currentRarity: Rarity): number {
  const idx = Math.max(0, RARITY_ORDER.indexOf(currentRarity));
  return ASCEND_SHARD_COSTS_BY_RARITY[idx] ?? 0;
}

export function getSkillAscensionMultiplier(
  rarity: Rarity = 'common',
  stars = 0
): number {
  const rarityIdx = Math.max(0, RARITY_ORDER.indexOf(rarity));
  const clampedStars = Math.max(0, Math.min(SKILL_MAX_STARS, stars));
  // +5% per star (+25% across 5★) +11% per promotion (0.25 + 0.11 = +36% per rarity tier, up to 4.13x at ??? 5★)
  return 1 + rarityIdx * 0.36 + clampedStars * 0.05;
}

export function getSkillScaling(
  skill: Pick<SkillDef, 'flatAtk' | 'atkPercent' | 'healPercent'>,
  level = 1,
  rarity: Rarity = 'common',
  stars = 0
): { flatAtk: number; atkPercent: number; healPercent?: number } {
  const lv = Math.max(1, level);
  const levelMult = 1 + (lv - 1) * 0.05;
  const ascendMult = getSkillAscensionMultiplier(rarity, stars);
  const totalMult = levelMult * ascendMult;

  const rarityIdx = Math.max(0, RARITY_ORDER.indexOf(rarity));
  const clampedStars = Math.max(0, Math.min(SKILL_MAX_STARS, stars));
  const healMult = 1 + rarityIdx * 0.22 + clampedStars * 0.03;

  return {
    flatAtk: Math.round(skill.flatAtk * totalMult),
    atkPercent: Math.round(skill.atkPercent * totalMult),
    healPercent: skill.healPercent
      ? Number((skill.healPercent * healMult).toFixed(1))
      : undefined,
  };
}

export function getSkillUpgradeEssenceCost(currentLevel: number): number {
  return 10 + (currentLevel - 1) * 8;
}

export function getSkillUpgradeGoldCost(currentLevel: number): number {
  return 35 + (currentLevel - 1) * 30;
}

export function getDefaultSkillsForClass(heroClass: HeroClassId): {
  equippedSkills: string[];
  equippedUltimate: string;
} {
  if (heroClass === 'swordsman') {
    return {
      equippedSkills: ['sw_fire_edge'],
      equippedUltimate: 'sw_light_ult',
    };
  }
  return {
    equippedSkills: ['mg_fire_orb'],
    equippedUltimate: 'mg_light_ult',
  };
}

export function getElementMultiplier(
  skillElement: SkillElement,
  targetElement?: SkillElement | 'Chaos'
): number {
  if (!targetElement) return 1;
  if (skillElement === 'Light') {
    if (targetElement === 'Chaos') return 1.3;
    return targetElement === 'Blight' ||
      targetElement === 'Shadow' ||
      targetElement === 'Ash' ||
      targetElement === 'Void'
      ? 1.25
      : 1.1;
  }
  if (skillElement === 'Earth' && targetElement === 'Water') return 1.25;
  if (skillElement === 'Water' && (targetElement === 'Fire' || targetElement === 'Ash')) return 1.25;
  if (skillElement === 'Fire' && (targetElement === 'Air' || targetElement === 'Blight')) return 1.25;
  if (skillElement === 'Air' && (targetElement === 'Earth' || targetElement === 'Shadow')) return 1.25;
  if (skillElement === 'Earth' && targetElement === 'Void') return 1.2;
  if (skillElement === 'Fire' && targetElement === 'Water') return 0.9;
  return 1;
}

export const FAMILIARS: FamiliarDef[] = [
  {
    id: 'lumihorn',
    name: 'Lumihorn',
    title: 'Twilight Spirit',
    element: 'Astral',
    combatElement: 'Light',
    atkBonusPct: 12,
    defBonusPct: 6,
    hpBonusPct: 8,
    spdBonusPct: 14,
    critBonusPct: 4,
    assistName: 'Twilight Pulse',
    assistDesc: 'Strikes target for Light DMG and charges +10% Light Gauge.',
    assistCooldownTurns: 2,
    assistAtkPct: 78,
    assistLightGain: 10,
    unlockStage: 18,
    unlockLabel: 'Clear Prologue V (Stage 17)',
    hatchCost: { spiritDew: 0, soulFruit: 0, gold: 0 },
    bubbleText: 'Ready!',
    primaryColor: '#A78BFA',
    accentColor: '#DDD6FE',
  },
  {
    id: 'emberkit',
    name: 'Emberkit',
    title: 'Sunflare Lynx',
    element: 'Ember',
    combatElement: 'Fire',
    atkBonusPct: 18,
    defBonusPct: 4,
    hpBonusPct: 6,
    spdBonusPct: 8,
    critBonusPct: 8,
    assistName: 'Sunflare Pounce',
    assistDesc: 'Rakes target with Fire DMG and inflicts 2T Burn.',
    assistCooldownTurns: 2,
    assistAtkPct: 96,
    assistApplyDebuff: {
      id: 'burn',
      name: 'Sunflare Burn',
      turns: 2,
      value: 5,
      color: '#F97316',
      desc: 'Scorches enemy HP each turn',
    },
    unlockStage: 21,
    unlockLabel: 'Liberate Tidehollow (Stage 20)',
    hatchCost: { spiritDew: 6, soulFruit: 1, gold: 280 },
    bubbleText: 'Fierce!',
    primaryColor: '#F97316',
    accentColor: '#FED7AA',
  },
  {
    id: 'mossbear',
    name: 'Bramblecub',
    title: 'Meadow Guardian',
    element: 'Verdant',
    combatElement: 'Blight',
    atkBonusPct: 6,
    defBonusPct: 20,
    hpBonusPct: 22,
    spdBonusPct: 4,
    critBonusPct: 2,
    assistName: 'Bramble Bastion',
    assistDesc: 'Crushes foe for Blight DMG, Weakens foe (-15% ATK), and heals Hero 6% HP.',
    assistCooldownTurns: 3,
    assistAtkPct: 72,
    assistHealPct: 6,
    assistApplyDebuff: {
      id: 'weaken',
      name: 'Bramble Weaken',
      turns: 2,
      value: 15,
      color: '#22C55E',
      desc: '-15% enemy ATK for 2 turns',
    },
    unlockStage: 31,
    unlockLabel: 'Liberate Reef Trade City (Stage 30)',
    hatchCost: { spiritDew: 8, soulFruit: 2, gold: 420 },
    bubbleText: 'Guard!',
    primaryColor: '#22C55E',
    accentColor: '#BBF7D0',
  },
  {
    id: 'zephyrowl',
    name: 'Aeroowl',
    title: 'Skycrest Sage',
    element: 'Gale',
    combatElement: 'Air',
    atkBonusPct: 10,
    defBonusPct: 10,
    hpBonusPct: 10,
    spdBonusPct: 22,
    critBonusPct: 6,
    assistName: 'Gale Tailwind',
    assistDesc: 'Sweeps all foes with Air DMG, adds +6% Light, and grants Hero +12% Frenzy.',
    assistCooldownTurns: 2,
    assistAtkPct: 68,
    assistIsAoe: true,
    assistLightGain: 6,
    assistSelfBuff: {
      id: 'frenzy',
      name: 'Gale Tailwind',
      turns: 2,
      value: 12,
      color: '#38BDF8',
      desc: '+12% Hero ATK for 2 turns',
    },
    unlockStage: 37,
    unlockLabel: 'Liberate Stormbreak Pier (Stage 36)',
    hatchCost: { spiritDew: 10, soulFruit: 3, gold: 560 },
    bubbleText: 'Swift!',
    primaryColor: '#38BDF8',
    accentColor: '#BAE6FD',
  },
];

export const OUTFITS: OutfitAppearance[] = [
  {
    id: 'blossom_noble',
    name: 'Venetian Noble',
    hairColor: '#F3F4F6',
    cloakColor: '#B91C1C',
    tunicColor: '#1E293B',
    accessory: 'blossom',
    earStyle: 'fox',
  },
  {
    id: 'azure_scholar',
    name: 'Azure Scholar',
    hairColor: '#E0F2FE',
    cloakColor: '#2563EB',
    tunicColor: '#1E293B',
    accessory: 'ribbon',
    earStyle: 'human',
  },
  {
    id: 'suncrest_royal',
    name: 'Doge Royal',
    hairColor: '#FEF3C7',
    cloakColor: '#D97706',
    tunicColor: '#312E81',
    accessory: 'crown',
    earStyle: 'fox',
  },
  {
    id: 'verdant_ranger',
    name: 'Sea Strider',
    hairColor: '#D1FAE5',
    cloakColor: '#15803D',
    tunicColor: '#292524',
    accessory: 'feather',
    earStyle: 'human',
  },
];

interface ChapterBlueprint {
  actLabel: string;
  chapterTitle: string;
  chapterNum: number;
  name: string;
  continentId: string;
  locationId: string;
  biome: 'meadow' | 'woods' | 'ruins' | 'shrine' | 'spire';
  element: SkillElement;
  chapterKind: 'settlement' | 'city';
  levels: number;
  cpStart: number;
  cpEnd: number;
  enemyName: string;
  enemyElement: SkillElement;
  enemyArchetype: EnemyArchetype;
  eliteName: string;
  eliteElement: SkillElement;
  eliteArchetype: EnemyArchetype;
  minibossName: string;
  minibossElement: SkillElement;
  minibossArchetype: EnemyArchetype;
  bossName: string;
  bossElement: SkillElement;
  bossArchetype: EnemyArchetype;
  isGeneralBoss?: boolean;
  bossTierOverride?: EnemyTier;
  liberateOnClearId?: string;
  requiredHeroLevel?: number;
}

const CHAPTER_BLUEPRINTS: ChapterBlueprint[] = [
  // ==================== PROLOGUE (VALENPORT) ====================
  {
    actLabel: 'Prologue',
    chapterTitle: 'Prologue I',
    chapterNum: 1,
    name: 'Valenport Inner Circle',
    continentId: 'water',
    locationId: 'valenport_inner',
    biome: 'meadow',
    element: 'Blight',
    chapterKind: 'settlement',
    levels: 3,
    cpStart: 250,
    cpEnd: 480,
    enemyName: 'Blight-Creep Thrall',
    enemyElement: 'Blight',
    enemyArchetype: 'thrall',
    eliteName: 'Rotten Pikebearer',
    eliteElement: 'Blight',
    eliteArchetype: 'thrall',
    minibossName: 'Gutter-Mire Captain',
    minibossElement: 'Blight',
    minibossArchetype: 'beast',
    bossName: 'Gutter-Mire Captain',
    bossElement: 'Blight',
    bossArchetype: 'beast',
    requiredHeroLevel: 1,
  },
  {
    actLabel: 'Prologue',
    chapterTitle: 'Prologue II',
    chapterNum: 2,
    name: 'Valenport Market',
    continentId: 'water',
    locationId: 'valenport_market',
    biome: 'meadow',
    element: 'Shadow',
    chapterKind: 'settlement',
    levels: 3,
    cpStart: 540,
    cpEnd: 840,
    enemyName: 'Black-Sail Corsair',
    enemyElement: 'Shadow',
    enemyArchetype: 'corsair',
    eliteName: 'Bazaar Shade-Cut',
    eliteElement: 'Shadow',
    eliteArchetype: 'corsair',
    minibossName: 'Razorfin Raider',
    minibossElement: 'Blight',
    minibossArchetype: 'beast',
    bossName: 'Razorfin Raider',
    bossElement: 'Blight',
    bossArchetype: 'beast',
    requiredHeroLevel: 1,
  },
  {
    actLabel: 'Prologue',
    chapterTitle: 'Prologue III',
    chapterNum: 3,
    name: 'Valenport Courtyard',
    continentId: 'water',
    locationId: 'valenport_courtyard',
    biome: 'meadow',
    element: 'Blight',
    chapterKind: 'settlement',
    levels: 3,
    cpStart: 950,
    cpEnd: 1380,
    enemyName: 'Blight-Creep Thrall',
    enemyElement: 'Blight',
    enemyArchetype: 'thrall',
    eliteName: 'Rotten Pikebearer',
    eliteElement: 'Blight',
    eliteArchetype: 'thrall',
    minibossName: 'Gutter-Mire Captain',
    minibossElement: 'Blight',
    minibossArchetype: 'beast',
    bossName: 'Gutter-Mire Captain',
    bossElement: 'Blight',
    bossArchetype: 'beast',
    requiredHeroLevel: 3,
  },
  {
    actLabel: 'Prologue',
    chapterTitle: 'Prologue IV',
    chapterNum: 4,
    name: 'Valenport Outskirts',
    continentId: 'water',
    locationId: 'aqueduct_steps',
    biome: 'woods',
    element: 'Ash',
    chapterKind: 'settlement',
    levels: 3,
    cpStart: 1520,
    cpEnd: 2050,
    enemyName: 'Aqueduct Scout',
    enemyElement: 'Shadow',
    enemyArchetype: 'corsair',
    eliteName: 'Iron-Prow Enforcer',
    eliteElement: 'Ash',
    eliteArchetype: 'siege',
    minibossName: 'Gutter-Mire Captain',
    minibossElement: 'Blight',
    minibossArchetype: 'beast',
    bossName: 'Gutter-Mire Captain',
    bossElement: 'Blight',
    bossArchetype: 'beast',
    requiredHeroLevel: 5,
  },
  {
    actLabel: 'Prologue',
    chapterTitle: 'Prologue V',
    chapterNum: 5,
    name: 'Valenport Port',
    continentId: 'water',
    locationId: 'valenport',
    biome: 'ruins',
    element: 'Ash',
    chapterKind: 'city',
    levels: 5,
    cpStart: 2180,
    cpEnd: 2800,
    enemyName: 'Black-Sail Corsair',
    enemyElement: 'Shadow',
    enemyArchetype: 'corsair',
    eliteName: 'Iron-Prow Enforcer',
    eliteElement: 'Ash',
    eliteArchetype: 'siege',
    minibossName: 'Gutter-Mire Captain',
    minibossElement: 'Blight',
    minibossArchetype: 'beast',
    bossName: 'Siegebreaker Vorn',
    bossElement: 'Ash',
    bossArchetype: 'siege',
    bossTierOverride: 'boss',
    liberateOnClearId: 'valenport_prologue',
    requiredHeroLevel: 7,
  },

  // ==================== ACT 1 · PELAGOS (I - XIII) ====================
  {
    actLabel: 'Act 1 · Pelagos',
    chapterTitle: 'Pelagos I',
    chapterNum: 1,
    name: 'Mistwatch',
    continentId: 'water',
    locationId: 'mistwatch',
    biome: 'woods',
    element: 'Shadow',
    chapterKind: 'settlement',
    levels: 3,
    cpStart: 3500,
    cpEnd: 4400,
    enemyName: 'Aqueduct Scout',
    enemyElement: 'Shadow',
    enemyArchetype: 'corsair',
    eliteName: 'Bazaar Shade-Cut',
    eliteElement: 'Shadow',
    eliteArchetype: 'corsair',
    minibossName: 'Razorfin Raider',
    minibossElement: 'Blight',
    minibossArchetype: 'beast',
    bossName: 'Razorfin Raider',
    bossElement: 'Blight',
    bossArchetype: 'beast',
    liberateOnClearId: 'mistwatch',
    requiredHeroLevel: 10,
  },
  {
    actLabel: 'Act 1 · Pelagos',
    chapterTitle: 'Pelagos II',
    chapterNum: 2,
    name: 'Shellcove',
    continentId: 'water',
    locationId: 'shellcove',
    biome: 'ruins',
    element: 'Blight',
    chapterKind: 'settlement',
    levels: 3,
    cpStart: 4800,
    cpEnd: 5900,
    enemyName: 'Reef Sea-Drake',
    enemyElement: 'Blight',
    enemyArchetype: 'beast',
    eliteName: 'Coral-Spine Lurker',
    eliteElement: 'Blight',
    eliteArchetype: 'beast',
    minibossName: 'Razorfin Raider',
    minibossElement: 'Blight',
    minibossArchetype: 'beast',
    bossName: 'Razorfin Raider',
    bossElement: 'Blight',
    bossArchetype: 'beast',
    liberateOnClearId: 'shellcove',
    requiredHeroLevel: 12,
  },
  {
    actLabel: 'Act 1 · Pelagos',
    chapterTitle: 'Pelagos III',
    chapterNum: 3,
    name: 'Tidehollow',
    continentId: 'water',
    locationId: 'tidehollow',
    biome: 'woods',
    element: 'Void',
    chapterKind: 'settlement',
    levels: 3,
    cpStart: 6300,
    cpEnd: 7600,
    enemyName: 'Fjord Hollow-Shade',
    enemyElement: 'Shadow',
    enemyArchetype: 'thrall',
    eliteName: 'Frostveil Spellblade',
    eliteElement: 'Void',
    eliteArchetype: 'rime',
    minibossName: 'Vaelor, Reef Occupier',
    minibossElement: 'Blight',
    minibossArchetype: 'corsair',
    bossName: 'Vaelor, Reef Occupier',
    bossElement: 'Blight',
    bossArchetype: 'corsair',
    liberateOnClearId: 'tidehollow',
    requiredHeroLevel: 14,
  },
  {
    actLabel: 'Act 1 · Pelagos',
    chapterTitle: 'Pelagos IV',
    chapterNum: 4,
    name: 'Reef Trade City - Outskirts',
    continentId: 'water',
    locationId: 'reef_trade_city',
    biome: 'ruins',
    element: 'Blight',
    chapterKind: 'settlement',
    levels: 3,
    cpStart: 8100,
    cpEnd: 9700,
    enemyName: 'Reef Sea-Drake',
    enemyElement: 'Blight',
    enemyArchetype: 'beast',
    eliteName: 'Rotten Pikebearer',
    eliteElement: 'Blight',
    eliteArchetype: 'thrall',
    minibossName: 'Razorfin Raider',
    minibossElement: 'Blight',
    minibossArchetype: 'beast',
    bossName: 'Razorfin Raider',
    bossElement: 'Blight',
    bossArchetype: 'beast',
    requiredHeroLevel: 16,
  },
  {
    actLabel: 'Act 1 · Pelagos',
    chapterTitle: 'Pelagos V',
    chapterNum: 5,
    name: 'Reef Trade City - Cityscape',
    continentId: 'water',
    locationId: 'reef_trade_city',
    biome: 'ruins',
    element: 'Blight',
    chapterKind: 'city',
    levels: 5,
    cpStart: 10300,
    cpEnd: 12500,
    enemyName: 'Black-Sail Corsair',
    enemyElement: 'Shadow',
    enemyArchetype: 'corsair',
    eliteName: 'Coral-Spine Lurker',
    eliteElement: 'Blight',
    eliteArchetype: 'beast',
    minibossName: 'Razorfin Raider',
    minibossElement: 'Blight',
    minibossArchetype: 'beast',
    bossName: 'Vaelor, Reef Occupier',
    bossElement: 'Blight',
    bossArchetype: 'corsair',
    bossTierOverride: 'miniboss',
    liberateOnClearId: 'reef_trade_city',
    requiredHeroLevel: 18,
  },
  {
    actLabel: 'Act 1 · Pelagos',
    chapterTitle: 'Pelagos VI',
    chapterNum: 6,
    name: 'Reedford',
    continentId: 'water',
    locationId: 'reedford',
    biome: 'meadow',
    element: 'Ash',
    chapterKind: 'settlement',
    levels: 3,
    cpStart: 13200,
    cpEnd: 15000,
    enemyName: 'Fordland Marauder',
    enemyElement: 'Shadow',
    enemyArchetype: 'siege',
    eliteName: 'Iron-Prow Enforcer',
    eliteElement: 'Ash',
    eliteArchetype: 'siege',
    minibossName: 'Bridgebreaker Orc',
    minibossElement: 'Ash',
    minibossArchetype: 'siege',
    bossName: 'Bridgebreaker Orc',
    bossElement: 'Ash',
    bossArchetype: 'siege',
    liberateOnClearId: 'reedford',
    requiredHeroLevel: 20,
  },
  {
    actLabel: 'Act 1 · Pelagos',
    chapterTitle: 'Pelagos VII',
    chapterNum: 7,
    name: 'Frostveil Outpost',
    continentId: 'water',
    locationId: 'frostveil_outpost',
    biome: 'spire',
    element: 'Void',
    chapterKind: 'settlement',
    levels: 3,
    cpStart: 15800,
    cpEnd: 17800,
    enemyName: 'Frostveil Sentry',
    enemyElement: 'Void',
    enemyArchetype: 'rime',
    eliteName: 'Frostveil Spellblade',
    eliteElement: 'Void',
    eliteArchetype: 'rime',
    minibossName: 'Bridgebreaker Orc',
    minibossElement: 'Ash',
    minibossArchetype: 'siege',
    bossName: 'Bridgebreaker Orc',
    bossElement: 'Ash',
    bossArchetype: 'siege',
    liberateOnClearId: 'frostveil_outpost',
    requiredHeroLevel: 22,
  },
  {
    actLabel: 'Act 1 · Pelagos',
    chapterTitle: 'Pelagos VIII',
    chapterNum: 8,
    name: 'Lumenbrook',
    continentId: 'water',
    locationId: 'lumenbrook',
    biome: 'meadow',
    element: 'Shadow',
    chapterKind: 'settlement',
    levels: 3,
    cpStart: 18600,
    cpEnd: 20800,
    enemyName: 'Fjord Hollow-Shade',
    enemyElement: 'Shadow',
    enemyArchetype: 'thrall',
    eliteName: 'Coral-Spine Lurker',
    eliteElement: 'Blight',
    eliteArchetype: 'beast',
    minibossName: 'Bridgebreaker Orc',
    minibossElement: 'Ash',
    minibossArchetype: 'siege',
    bossName: 'Bridgebreaker Orc',
    bossElement: 'Ash',
    bossArchetype: 'siege',
    liberateOnClearId: 'lumenbrook',
    requiredHeroLevel: 24,
  },
  {
    actLabel: 'Act 1 · Pelagos',
    chapterTitle: 'Pelagos IX',
    chapterNum: 9,
    name: 'Amberfin Pier',
    continentId: 'water',
    locationId: 'amberfin_pier',
    biome: 'ruins',
    element: 'Shadow',
    chapterKind: 'settlement',
    levels: 3,
    cpStart: 21600,
    cpEnd: 23800,
    enemyName: 'Black-Sail Corsair',
    enemyElement: 'Shadow',
    enemyArchetype: 'corsair',
    eliteName: 'Bazaar Shade-Cut',
    eliteElement: 'Shadow',
    eliteArchetype: 'corsair',
    minibossName: 'Bridgebreaker Orc',
    minibossElement: 'Ash',
    minibossArchetype: 'siege',
    bossName: 'Bridgebreaker Orc',
    bossElement: 'Ash',
    bossArchetype: 'siege',
    liberateOnClearId: 'amberfin_pier',
    requiredHeroLevel: 25,
  },
  {
    actLabel: 'Act 1 · Pelagos',
    chapterTitle: 'Pelagos X',
    chapterNum: 10,
    name: 'Saltwind Reach',
    continentId: 'water',
    locationId: 'saltwind_reach',
    biome: 'shrine',
    element: 'Ash',
    chapterKind: 'settlement',
    levels: 3,
    cpStart: 24600,
    cpEnd: 26800,
    enemyName: 'Cliffside Ash-Raider',
    enemyElement: 'Ash',
    enemyArchetype: 'corsair',
    eliteName: 'Brine-Flame Arbalist',
    eliteElement: 'Ash',
    eliteArchetype: 'siege',
    minibossName: 'Bridgebreaker Orc',
    minibossElement: 'Ash',
    minibossArchetype: 'siege',
    bossName: 'Bridgebreaker Orc',
    bossElement: 'Ash',
    bossArchetype: 'siege',
    liberateOnClearId: 'saltwind_reach',
    requiredHeroLevel: 27,
  },
  {
    actLabel: 'Act 1 · Pelagos',
    chapterTitle: 'Pelagos XI',
    chapterNum: 11,
    name: 'Solstice Harbor - Pier',
    continentId: 'water',
    locationId: 'solstice_pier',
    biome: 'shrine',
    element: 'Ash',
    chapterKind: 'settlement',
    levels: 3,
    cpStart: 27400,
    cpEnd: 28800,
    enemyName: 'Pyre-Oath Marine',
    enemyElement: 'Ash',
    enemyArchetype: 'corsair',
    eliteName: 'Brine-Flame Arbalist',
    eliteElement: 'Ash',
    eliteArchetype: 'siege',
    minibossName: 'Bridgebreaker Orc',
    minibossElement: 'Ash',
    minibossArchetype: 'siege',
    bossName: 'Bridgebreaker Orc',
    bossElement: 'Ash',
    bossArchetype: 'siege',
    requiredHeroLevel: 28,
  },
  {
    actLabel: 'Act 1 · Pelagos',
    chapterTitle: 'Pelagos XII',
    chapterNum: 12,
    name: 'Solstice Harbor - Suburbs',
    continentId: 'water',
    locationId: 'solstice_suburbs',
    biome: 'shrine',
    element: 'Ash',
    chapterKind: 'settlement',
    levels: 3,
    cpStart: 29200,
    cpEnd: 30400,
    enemyName: 'Fordland Marauder',
    enemyElement: 'Shadow',
    enemyArchetype: 'siege',
    eliteName: 'Arsenal War-Smith',
    eliteElement: 'Ash',
    eliteArchetype: 'siege',
    minibossName: 'Bridgebreaker Orc',
    minibossElement: 'Ash',
    minibossArchetype: 'siege',
    bossName: 'Bridgebreaker Orc',
    bossElement: 'Ash',
    bossArchetype: 'siege',
    requiredHeroLevel: 29,
  },
  {
    actLabel: 'Act 1 · Pelagos',
    chapterTitle: 'Pelagos XIII',
    chapterNum: 13,
    name: 'Solstice Harbor - City Hall',
    continentId: 'water',
    locationId: 'solstice_city_hall',
    biome: 'shrine',
    element: 'Ash',
    chapterKind: 'city',
    levels: 5,
    cpStart: 30800,
    cpEnd: 32000,
    enemyName: 'Cinder-Guard Halberdier',
    enemyElement: 'Ash',
    enemyArchetype: 'siege',
    eliteName: 'Arsenal War-Smith',
    eliteElement: 'Ash',
    eliteArchetype: 'siege',
    minibossName: 'Bridgebreaker Orc',
    minibossElement: 'Ash',
    minibossArchetype: 'siege',
    bossName: 'Pyra, Cinder Warlord',
    bossElement: 'Ash',
    bossArchetype: 'general',
    bossTierOverride: 'boss',
    isGeneralBoss: true,
    liberateOnClearId: 'solstice_harbor',
    requiredHeroLevel: 30,
  },
];

export const STORY_TOWN_GATES: Record<string, { chapterTitle: string; stageId: number }> = {
  valenport: { chapterTitle: 'Prologue V', stageId: 13 },
  mistwatch: { chapterTitle: 'Pelagos I', stageId: 18 },
  shellcove: { chapterTitle: 'Pelagos II', stageId: 21 },
  tidehollow: { chapterTitle: 'Pelagos III', stageId: 24 },
  reef_trade_city: { chapterTitle: 'Pelagos V', stageId: 30 },
  reedford: { chapterTitle: 'Pelagos VI', stageId: 35 },
  frostveil_outpost: { chapterTitle: 'Pelagos VII', stageId: 38 },
  lumenbrook: { chapterTitle: 'Pelagos VIII', stageId: 41 },
  amberfin_pier: { chapterTitle: 'Pelagos IX', stageId: 44 },
  saltwind_reach: { chapterTitle: 'Pelagos X', stageId: 47 },
  solstice_harbor: { chapterTitle: 'Pelagos XIII', stageId: 56 },
};

export function getTownStoryGate(
  settlementId: string
): { chapterTitle: string; stageId: number } | null {
  return STORY_TOWN_GATES[settlementId] ?? null;
}

let nextStageAutoId = 1;

export const STAGES: StageDef[] = CHAPTER_BLUEPRINTS.flatMap((ch) => {
  return Array.from({ length: ch.levels }, (_, idx) => {
    const id = nextStageAutoId++;
    const levelInChapter = idx + 1;
    const isFinalLevel = levelInChapter === ch.levels;
    const t = ch.levels > 1 ? idx / (ch.levels - 1) : 1;
    const cp = Math.round(ch.cpStart + (ch.cpEnd - ch.cpStart) * t);
    const wavePreset: StageDef['wavePreset'] = !isFinalLevel
      ? 'standard'
      : ch.chapterKind === 'city'
      ? 'city_end'
      : 'settlement_end';
    const isCityBoss = wavePreset === 'city_end';

    // Early Prologue (Stages 1-6) stays accessible; Stage 7+ ramps smoothly up to Pelagos XIII (32k CP)
    const p = id <= 6 ? 0 : (id - 6) / 54;
    const enemyHp =
      id <= 6
        ? Math.max(70, Math.round(cp * 0.34))
        : Math.max(150, Math.round(cp * (0.36 + p * 0.16)));
    const enemyAtk =
      id <= 6
        ? Math.max(10, Math.round(cp * 0.042))
        : Math.max(20, Math.round(cp * (0.045 + p * 0.015)));

    return {
      id,
      code: `${ch.chapterNum}-${levelInChapter}`,
      name: ch.name,
      actLabel: ch.actLabel,
      chapterTitle: ch.chapterTitle,
      levelInChapter,
      chapterTotalLevels: ch.levels,
      chapterKind: ch.chapterKind,
      wavePreset,
      liberateOnClearId: isFinalLevel ? ch.liberateOnClearId : undefined,
      continentId: ch.continentId,
      locationId: ch.locationId,
      biome: ch.biome,
      element: ch.element,
      recommendedCp: cp,
      enemyName: ch.enemyName,
      enemyElement: ch.enemyElement,
      enemyArchetype: ch.enemyArchetype,
      eliteName: ch.eliteName,
      eliteElement: ch.eliteElement,
      eliteArchetype: ch.eliteArchetype,
      minibossName: ch.minibossName,
      minibossElement: ch.minibossElement,
      minibossArchetype: ch.minibossArchetype,
      bossName: isCityBoss ? ch.bossName : ch.minibossName,
      bossElement: isCityBoss ? ch.bossElement : ch.minibossElement,
      bossTier: isCityBoss ? (ch.bossTierOverride ?? 'boss') : 'miniboss',
      bossArchetype: isCityBoss ? ch.bossArchetype : ch.minibossArchetype,
      isGeneralBoss: isCityBoss && Boolean(ch.isGeneralBoss),
      enemyHp,
      enemyAtk,
      goldReward: Math.max(12, Math.round(cp * 0.022)),
      expReward: Math.max(22, Math.round(cp * 0.036)),
      shardReward: isCityBoss ? (id >= 56 ? 11 : 7) : isFinalLevel ? 4 : 2,
      requiredHeroLevel: ch.requiredHeroLevel ?? 1,
    };
  });
});

export const FROSTCROWN_TRIAL_STAGE: StageDef = {
  id: 98,
  code: 'SPIRE',
  name: 'Frostcrown Spire',
  actLabel: 'Normal',
  chapterTitle: 'Frostcrown Spire · Normal',
  continentId: 'water',
  locationId: 'frostcrown_spire',
  biome: 'spire',
  element: 'Void',
  recommendedCp: 5000,
  liberateOnClearId: 'frostcrown_spire',
  dungeonDifficulty: 'normal',
  legendaryDropChance: 0.25,
  enemyName: 'Rime-Bound Sentinel',
  enemyElement: 'Void',
  enemyArchetype: 'rime',
  eliteName: 'Frostveil Spellblade',
  eliteElement: 'Void',
  eliteArchetype: 'rime',
  minibossName: 'Rime-Shade Brute',
  minibossElement: 'Void',
  minibossArchetype: 'rime',
  bossName: 'Valkor, Void-Warden',
  bossElement: 'Void',
  bossTier: 'boss',
  bossArchetype: 'general',
  isGeneralBoss: true,
  enemyHp: 2100,
  enemyAtk: 240,
  goldReward: 210,
  expReward: 780,
  shardReward: 12,
  woodReward: 0,
  stoneReward: 10,
};

export const FROSTCROWN_HARD_STAGE: StageDef = {
  id: 97,
  code: 'SPIRE+',
  name: 'Frostcrown Spire',
  actLabel: 'Hard',
  chapterTitle: 'Frostcrown Spire · Hard',
  continentId: 'water',
  locationId: 'frostcrown_spire',
  biome: 'spire',
  element: 'Chaos',
  recommendedCp: 15000,
  liberateOnClearId: 'frostcrown_spire',
  dungeonDifficulty: 'hard',
  legendaryDropChance: 0.6,
  enemyName: 'Abyssal Rime-Sentinel',
  enemyElement: 'Void',
  enemyArchetype: 'rime',
  eliteName: 'Void-Tethered Spellblade',
  eliteElement: 'Chaos',
  eliteArchetype: 'rime',
  minibossName: 'Frost-Eclipse Juggernaut',
  minibossElement: 'Chaos',
  minibossArchetype: 'siege',
  bossName: 'Valkor, Abyssal Void-Warden',
  bossElement: 'Chaos',
  bossTier: 'boss',
  bossArchetype: 'general',
  enemyTier: 'boss',
  isGeneralBoss: true,
  enemyHp: 6800,
  enemyAtk: 780,
  goldReward: 420,
  expReward: 1550,
  shardReward: 20,
  woodReward: 0,
  stoneReward: 16,
};

export const WOOD_DUNGEON_STAGES: StageDef[] = [
  {
    id: 91,
    code: 'WOOD-I',
    name: 'Timberwatch Grove',
    actLabel: 'Wood Realm · Pelagos',
    chapterTitle: 'Timberwatch Grove',
    continentId: 'water',
    locationId: 'valenport',
    biome: 'woods',
    element: 'Blight',
    recommendedCp: 1200,
    wavePreset: 'city_end',
    enemyName: 'Blight-Bark Stalker',
    enemyElement: 'Blight',
    enemyArchetype: 'beast',
    eliteName: 'Moss-Golem Guard',
    eliteElement: 'Blight',
    eliteArchetype: 'siege',
    minibossName: 'Hollow-Oak Brute',
    minibossElement: 'Blight',
    minibossArchetype: 'siege',
    bossName: 'Gnarled Warden',
    bossElement: 'Blight',
    bossTier: 'boss',
    bossArchetype: 'siege',
    enemyHp: 420,
    enemyAtk: 34,
    goldReward: 65,
    expReward: 120,
    shardReward: 4,
    woodReward: 9,
    stoneReward: 0,
  },
  {
    id: 94,
    code: 'WOOD-II',
    name: 'Whispering Lumberyard',
    actLabel: 'Wood Realm · Pelagos',
    chapterTitle: 'Whispering Lumberyard',
    continentId: 'water',
    locationId: 'shellcove',
    biome: 'woods',
    element: 'Blight',
    recommendedCp: 6500,
    wavePreset: 'city_end',
    enemyName: 'Sap-Wraith Stalker',
    enemyElement: 'Blight',
    enemyArchetype: 'corsair',
    eliteName: 'Ironwood Chopper',
    eliteElement: 'Blight',
    eliteArchetype: 'siege',
    minibossName: 'Rootbound Goliath',
    minibossElement: 'Blight',
    minibossArchetype: 'beast',
    bossName: 'Sylvan Saw-Captain',
    bossElement: 'Blight',
    bossTier: 'boss',
    bossArchetype: 'general',
    enemyHp: 2150,
    enemyAtk: 170,
    goldReward: 150,
    expReward: 420,
    shardReward: 6,
    woodReward: 18,
    stoneReward: 0,
  },
  {
    id: 95,
    code: 'WOOD-III',
    name: 'Elder-Bough Sanctuary',
    actLabel: 'Wood Realm · Pelagos',
    chapterTitle: 'Elder-Bough Sanctuary',
    continentId: 'water',
    locationId: 'lumenbrook',
    biome: 'woods',
    element: 'Shadow',
    recommendedCp: 16000,
    wavePreset: 'city_end',
    enemyName: 'Gloom-Cedar Creeper',
    enemyElement: 'Shadow',
    enemyArchetype: 'beast',
    eliteName: 'Thorn-Heart Sentinel',
    eliteElement: 'Blight',
    eliteArchetype: 'siege',
    minibossName: 'Blight-Canopy Titan',
    minibossElement: 'Blight',
    minibossArchetype: 'siege',
    bossName: 'Oakhallow Sovereign',
    bossElement: 'Shadow',
    bossTier: 'boss',
    bossArchetype: 'general',
    enemyHp: 5300,
    enemyAtk: 410,
    goldReward: 275,
    expReward: 950,
    shardReward: 10,
    woodReward: 28,
    stoneReward: 0,
  },
];

export const STONE_DUNGEON_STAGES: StageDef[] = [
  {
    id: 92,
    code: 'STONE-I',
    name: 'Driftwood Stoneworks',
    actLabel: 'Stone Realm · Pelagos',
    chapterTitle: 'Driftwood Stoneworks',
    continentId: 'water',
    locationId: 'mistwatch',
    biome: 'ruins',
    element: 'Shadow',
    recommendedCp: 1800,
    wavePreset: 'city_end',
    enemyName: 'Drowned Quarryman',
    enemyElement: 'Shadow',
    enemyArchetype: 'rime',
    eliteName: 'Silt-Stone Sentinel',
    eliteElement: 'Shadow',
    eliteArchetype: 'corsair',
    minibossName: 'Brine-Vault Colossus',
    minibossElement: 'Shadow',
    minibossArchetype: 'siege',
    bossName: 'Vespera of the Locks',
    bossElement: 'Shadow',
    bossTier: 'boss',
    bossArchetype: 'general',
    enemyHp: 620,
    enemyAtk: 50,
    goldReward: 85,
    expReward: 170,
    shardReward: 5,
    woodReward: 0,
    stoneReward: 9,
  },
  {
    id: 93,
    code: 'STONE-II',
    name: 'Basalt Tide-Quarry',
    actLabel: 'Stone Realm · Pelagos',
    chapterTitle: 'Basalt Tide-Quarry',
    continentId: 'water',
    locationId: 'reedford',
    biome: 'shrine',
    element: 'Ash',
    recommendedCp: 8500,
    wavePreset: 'city_end',
    enemyName: 'Basalt Cinder-Mite',
    enemyElement: 'Ash',
    enemyArchetype: 'beast',
    eliteName: 'Quarry Forge-Raider',
    eliteElement: 'Ash',
    eliteArchetype: 'corsair',
    minibossName: 'Granite-Jaw Drake',
    minibossElement: 'Ash',
    minibossArchetype: 'beast',
    bossName: 'Cinder-Kiln Overseer',
    bossElement: 'Ash',
    bossTier: 'boss',
    bossArchetype: 'general',
    enemyHp: 2800,
    enemyAtk: 220,
    goldReward: 185,
    expReward: 560,
    shardReward: 8,
    woodReward: 0,
    stoneReward: 18,
  },
  {
    id: 96,
    code: 'STONE-III',
    name: 'Granite Vault-Depths',
    actLabel: 'Stone Realm · Pelagos',
    chapterTitle: 'Granite Vault-Depths',
    continentId: 'water',
    locationId: 'saltwind_reach',
    biome: 'spire',
    element: 'Ash',
    recommendedCp: 19000,
    wavePreset: 'city_end',
    enemyName: 'Obsidian Mason',
    enemyElement: 'Ash',
    enemyArchetype: 'cenotaph',
    eliteName: 'Iron-Chisel Brute',
    eliteElement: 'Ash',
    eliteArchetype: 'siege',
    minibossName: 'Monolith Breaker',
    minibossElement: 'Void',
    minibossArchetype: 'siege',
    bossName: 'Magma-Vein Warden',
    bossElement: 'Ash',
    bossTier: 'boss',
    bossArchetype: 'general',
    enemyHp: 6200,
    enemyAtk: 470,
    goldReward: 310,
    expReward: 1120,
    shardReward: 12,
    woodReward: 0,
    stoneReward: 28,
  },
];

export const DUNGEON_STAGES: StageDef[] = [
  ...WOOD_DUNGEON_STAGES,
  ...STONE_DUNGEON_STAGES,
  FROSTCROWN_TRIAL_STAGE,
  FROSTCROWN_HARD_STAGE,
];

export const CHAPTER_TRIAL_STAGES: StageDef[] = [
  ...STAGES.filter((st) => st.wavePreset !== 'standard'),
  FROSTCROWN_TRIAL_STAGE,
  FROSTCROWN_HARD_STAGE,
];

const PELAGOS_MONSTER_TRIAL_NAMES = [
  'Siegebreaker Vorn',
  'Razorfin Raider',
  'Vaelor, Reef Occupier',
  'Bridgebreaker Orc',
  'Pyra, Cinder Warlord',
];

const PELAGOS_TRIAL_STAGE_IDS = [17, 23, 34, 43, 60];

export const PELAGOS_BOSS_TRIAL_NAMES = PELAGOS_MONSTER_TRIAL_NAMES;

export const PELAGOS_BOSS_TRIAL_STAGES: StageDef[] = PELAGOS_TRIAL_STAGE_IDS
  .map((id) => STAGES.find((st) => st.id === id))
  .filter((st): st is StageDef => Boolean(st));


export const ENEMY_SKILLS_BY_ELEMENT: Record<string, EnemySkillDef[]> = {
  Blight: [
    {
      id: 'en_blight_lash',
      name: 'Kelp Whip',
      element: 'Blight',
      atkMult: 1.05,
      description: 'Lashes the hero with mire-soaked tendrils.',
    },
    {
      id: 'en_blight_barrage',
      name: 'Barnacle Volley',
      element: 'Blight',
      atkMult: 1.15,
      hits: 2,
      description: 'Fires twin jagged shell shards at the target.',
    },
    {
      id: 'en_blight_spit',
      name: 'Mire Spittle',
      element: 'Blight',
      atkMult: 1.05,
      description: 'Coats the hero in corrosive bog venom.',
      applyDebuff: {
        id: 'poison',
        name: 'Poison',
        turns: 3,
        value: 5,
        color: '#84CC16',
        desc: '5% max HP damage per turn',
      },
    },
    {
      id: 'en_blight_crush',
      name: 'Abyssal Crush',
      element: 'Blight',
      atkMult: 1.25,
      isHeavy: true,
      description: 'Smashes downward to fracture armor plating.',
      applyDebuff: {
        id: 'armor_break',
        name: 'Armor Break',
        turns: 2,
        value: 25,
        color: '#F59E0B',
        desc: '-25% DEF',
      },
    },
    {
      id: 'en_blight_shell',
      name: 'Tide-Carapace',
      element: 'Blight',
      atkMult: 0.9,
      description: 'Hardens barnacle scales to blunt incoming blows.',
      selfBuff: {
        id: 'aegis',
        name: 'Aegis',
        turns: 2,
        value: 25,
        color: '#38BDF8',
        desc: '-25% damage taken',
      },
    },
    {
      id: 'en_blight_briar',
      name: 'Reef Briar Guard',
      element: 'Blight',
      atkMult: 1.0,
      description: 'Sprouts razor spines while surging with swamp fury.',
      selfBuff: {
        id: 'thorns',
        name: 'Thorns',
        turns: 2,
        value: 10,
        color: '#FB7185',
        desc: 'Reflects chip damage',
      },
      applyDebuff: {
        id: 'weaken',
        name: 'Weaken',
        turns: 2,
        value: 18,
        color: '#84CC16',
        desc: '-18% Hero ATK',
      },
    },
  ],
  Shadow: [
    {
      id: 'en_shadow_cut',
      name: 'Eclipse Slash',
      element: 'Shadow',
      atkMult: 1.12,
      hits: 2,
      description: 'Carves twin shadow arcs across the hero.',
    },
    {
      id: 'en_shadow_dart',
      name: 'Dusk Bolt',
      element: 'Shadow',
      atkMult: 1.04,
      description: 'Launches a swift lance of condensed gloom.',
    },
    {
      id: 'en_shadow_mark',
      name: 'Nightfall Mark',
      element: 'Shadow',
      atkMult: 1.0,
      description: 'Etches a shadow sigil that amplifies incoming wounds.',
      applyDebuff: {
        id: 'marked',
        name: 'Marked',
        turns: 2,
        value: 20,
        color: '#A855F7',
        desc: '+20% damage taken',
      },
    },
    {
      id: 'en_shadow_veil',
      name: 'Umbral Surge',
      element: 'Shadow',
      atkMult: 0.95,
      description: 'Channels darkness to heighten strike ferocity.',
      selfBuff: {
        id: 'frenzy',
        name: 'Frenzy',
        turns: 2,
        value: 22,
        color: '#F43F5E',
        desc: '+22% ATK',
      },
    },
    {
      id: 'en_shadow_drain',
      name: 'Gloom Siphon',
      element: 'Shadow',
      atkMult: 1.22,
      isHeavy: true,
      description: 'Drains resolve while shrouding the caster.',
      selfBuff: {
        id: 'aegis',
        name: 'Umbral Ward',
        turns: 2,
        value: 20,
        color: '#818CF8',
        desc: '-20% damage taken',
      },
      applyDebuff: {
        id: 'weaken',
        name: 'Weaken',
        turns: 2,
        value: 20,
        color: '#6366F1',
        desc: '-20% Hero ATK',
      },
    },
  ],
  Ash: [
    {
      id: 'en_ash_flurry',
      name: 'Ember Cleave',
      element: 'Ash',
      atkMult: 1.18,
      hits: 2,
      description: 'Delivers a scorching two-hit weapon sweep.',
    },
    {
      id: 'en_ash_spark',
      name: 'Cinder Toss',
      element: 'Ash',
      atkMult: 1.04,
      description: 'Hurls blazing furnace embers at the hero.',
    },
    {
      id: 'en_ash_brand',
      name: 'Cinderbrand',
      element: 'Ash',
      atkMult: 1.1,
      description: 'Sears flesh with lingering ash-fire.',
      applyDebuff: {
        id: 'burn',
        name: 'Burn',
        turns: 3,
        value: 6,
        color: '#F97316',
        desc: '6% max HP burn per turn',
      },
    },
    {
      id: 'en_ash_mortar',
      name: 'Slag Mortar',
      element: 'Ash',
      atkMult: 1.28,
      isHeavy: true,
      description: 'Crushes shields with molten iron force.',
      applyDebuff: {
        id: 'armor_break',
        name: 'Armor Break',
        turns: 2,
        value: 25,
        color: '#F59E0B',
        desc: '-25% DEF',
      },
    },
    {
      id: 'en_ash_spikes',
      name: 'Cinderplate',
      element: 'Ash',
      atkMult: 0.95,
      description: 'Envelops armor in red-hot retaliatory shards.',
      selfBuff: {
        id: 'thorns',
        name: 'Thorns',
        turns: 2,
        value: 12,
        color: '#FB7185',
        desc: 'Reflects chip damage',
      },
    },
    {
      id: 'en_ash_war_cry',
      name: 'Furnace Warcry',
      element: 'Ash',
      atkMult: 1.14,
      description: 'Stokes battle fury while scorching nearby foes.',
      selfBuff: {
        id: 'frenzy',
        name: 'Frenzy',
        turns: 2,
        value: 22,
        color: '#EF4444',
        desc: '+22% ATK',
      },
      applyDebuff: {
        id: 'burn',
        name: 'Burn',
        turns: 2,
        value: 5,
        color: '#F97316',
        desc: '5% max HP burn per turn',
      },
    },
  ],
  Void: [
    {
      id: 'en_void_lance',
      name: 'Rime-Void Lance',
      element: 'Void',
      atkMult: 1.16,
      hits: 2,
      description: 'Pierces defenses with twin frost-void spears.',
    },
    {
      id: 'en_void_shard',
      name: 'Null Frost',
      element: 'Void',
      atkMult: 1.05,
      description: 'Fires a biting shard of abyssal rime.',
    },
    {
      id: 'en_void_lock',
      name: 'Null Stasis',
      element: 'Void',
      atkMult: 1.0,
      description: 'Chills radiance, slowing Light Charge buildup.',
      applyDebuff: {
        id: 'light_lock',
        name: 'Slowed',
        turns: 2,
        value: 40,
        color: '#818CF8',
        desc: '-40% Light Charge gain',
      },
    },
    {
      id: 'en_void_regen',
      name: 'Glacial Bastion',
      element: 'Void',
      atkMult: 0.92,
      description: 'Knit frost crystals restore vitality each turn.',
      selfBuff: {
        id: 'regen',
        name: 'Regen',
        turns: 3,
        value: 5,
        color: '#34D399',
        desc: 'Restores 5% HP/turn',
      },
    },
    {
      id: 'en_void_collapse',
      name: 'Frostcrown Rupture',
      element: 'Void',
      atkMult: 1.32,
      isHeavy: true,
      description: 'Detonates abyssal ice while fortifying armor.',
      selfBuff: {
        id: 'aegis',
        name: 'Rime Aegis',
        turns: 2,
        value: 25,
        color: '#38BDF8',
        desc: '-25% damage taken',
      },
      applyDebuff: {
        id: 'marked',
        name: 'Marked',
        turns: 2,
        value: 25,
        color: '#C084FC',
        desc: '+25% damage taken',
      },
    },
  ],
  Water: [
    {
      id: 'en_water_lash',
      name: 'Riptide Lash',
      element: 'Water',
      atkMult: 1.1,
      hits: 2,
      description: 'Whips twin high-pressure sea currents.',
    },
    {
      id: 'en_water_dirge',
      name: 'Abyssal Dirge',
      element: 'Water',
      atkMult: 1.15,
      description: 'Saps strength with a haunting siren resonance.',
      applyDebuff: {
        id: 'weaken',
        name: 'Weaken',
        turns: 2,
        value: 20,
        color: '#38BDF8',
        desc: '-20% Hero ATK',
      },
    },
    {
      id: 'en_water_surge',
      name: 'Tidal Undertow',
      element: 'Water',
      atkMult: 1.28,
      isHeavy: true,
      description: 'Drags the hero beneath heavy swells.',
      applyDebuff: {
        id: 'light_lock',
        name: 'Undertow',
        turns: 2,
        value: 35,
        color: '#0EA5E9',
        desc: '-35% Light Charge gain',
      },
    },
    {
      id: 'en_water_ward',
      name: 'Siren Tide-Veil',
      element: 'Water',
      atkMult: 0.95,
      description: 'Surrounds the caster in restorative seawater.',
      selfBuff: {
        id: 'regen',
        name: 'Tide Mend',
        turns: 3,
        value: 5,
        color: '#38BDF8',
        desc: 'Restores 5% HP/turn',
      },
    },
    {
      id: 'en_water_maelstrom',
      name: 'Sovereign Maelstrom',
      element: 'Water',
      atkMult: 1.3,
      isHeavy: true,
      description: 'Conjures a crushing whirlpool and abyssal guard.',
      selfBuff: {
        id: 'aegis',
        name: 'Abyssal Veil',
        turns: 2,
        value: 25,
        color: '#0284C7',
        desc: '-25% damage taken',
      },
      applyDebuff: {
        id: 'armor_break',
        name: 'Brine Crush',
        turns: 2,
        value: 25,
        color: '#F59E0B',
        desc: '-25% DEF',
      },
    },
  ],
  Chaos: [
    {
      id: 'en_chaos_slash',
      name: 'Rift Cleave',
      element: 'Chaos',
      atkMult: 1.15,
      hits: 2,
      description: 'Strikes cleanly along a fracturing void seam.',
    },
    {
      id: 'en_chaos_rift',
      name: 'Eclipse Fracture',
      element: 'Chaos',
      atkMult: 1.25,
      hits: 2,
      description: 'Tears reality to expose weak points.',
      applyDebuff: {
        id: 'marked',
        name: 'Rift Scar',
        turns: 2,
        value: 25,
        color: '#E879F9',
        desc: '+25% damage taken',
      },
    },
    {
      id: 'en_chaos_tether',
      name: 'Chaos Marionette',
      element: 'Chaos',
      atkMult: 1.08,
      description: 'Empowers strike power with erratic rift energy.',
      selfBuff: {
        id: 'frenzy',
        name: 'Chaos Surge',
        turns: 3,
        value: 25,
        color: '#EC4899',
        desc: '+25% ATK',
      },
    },
    {
      id: 'en_chaos_decree',
      name: 'God-Seed Collapse',
      element: 'Chaos',
      atkMult: 1.38,
      isHeavy: true,
      description: 'Shatters guard while raising an eclipse ward.',
      selfBuff: {
        id: 'aegis',
        name: 'Eclipse Aegis',
        turns: 2,
        value: 25,
        color: '#A855F7',
        desc: '-25% damage taken',
      },
      applyDebuff: {
        id: 'armor_break',
        name: 'Shattered Guard',
        turns: 2,
        value: 30,
        color: '#F43F5E',
        desc: '-30% DEF',
      },
    },
  ],
};

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function getEnemyArchetypeLabel(archetype: EnemyArchetype): string {
  switch (archetype) {
    case 'thrall':
      return 'Blight Thrall';
    case 'corsair':
      return 'Raider / Corsair';
    case 'siege':
      return 'Armored Siege Brute';
    case 'beast':
      return 'Abyssal Beast';
    case 'rime':
      return 'Rime Sentinel';
    case 'general':
      return 'Darkness Commander';
    case 'harbinger':
      return 'Realm Harbinger';
    case 'overlord':
      return 'Chaos Overlord';
    case 'acolyte':
      return 'Choir Acolyte';
    case 'cenotaph':
      return 'Armored Cenotaph';
    case 'cantor':
      return 'Eclipse Cantor';
    case 'pontiff':
      return 'Cathedral Pontiff';
    default:
      return 'Hostile';
  }
}

function getUniqueMechanicForBoss(params: {
  name: string;
  tier: EnemyTier;
  archetype: EnemyArchetype;
  element: SkillElement | 'Chaos';
  locationId?: string;
  isGeneralBoss?: boolean;
}): EnemyUniqueMechanic | undefined {
  const { name, tier, archetype, element, locationId, isGeneralBoss } = params;
  if (tier !== 'boss' && tier !== 'continent_boss' && tier !== 'overlord') {
    return undefined;
  }
  if (tier === 'overlord') {
    return {
      id: 'chaos_singularity',
      name: 'Chaos Singularity',
      color: '#E879F9',
      description:
        'At 55% HP, weaves a Chaos Tether (+20% ATK & -28% DMG taken) and surges every 2nd turn until shattered by Light or Elemental Weakness.',
    };
  }
  if (tier === 'continent_boss' || locationId === 'pelagos_sanctuary') {
    return {
      id: 'tidal_undertow',
      name: 'Tidal Undertow',
      color: '#38BDF8',
      description:
        'Every 2nd enemy turn, crashes a deep-sea wave that drains 12% Light Charge and restores 4% HP when below 60% HP.',
    };
  }
  if (locationId === 'frostcrown_spire' || element === 'Void') {
    return {
      id: 'permafrost_ward',
      name: 'Permafrost Ward',
      color: '#818CF8',
      description:
        'Reforges a Frost-Void Aegis below 55% HP and chills Light Charge gain on heavy strikes.',
    };
  }
  if (locationId === 'glass_tide_cathedral' || archetype === 'pontiff') {
    return {
      id: 'liturgical_choir',
      name: 'Liturgical Choir',
      color: '#C084FC',
      description:
        'Chants an Abyssal Hymn every 2nd turn, restoring 3% Max HP and bolstering defense unless armor is shattered.',
    };
  }
  if (locationId === 'megacamp_redhand' || archetype === 'siege') {
    return {
      id: 'warlord_bastion',
      name: 'Warlord Counter-Stance',
      color: '#F97316',
      description:
        'Every 2nd turn, raises iron spikes (Thorns) and builds +15% Frenzy ATK while Armor holds.',
    };
  }
  if (isGeneralBoss || archetype === 'general' || name.toLowerCase().includes('kael')) {
    return {
      id: 'abyssal_eclipse',
      name: 'Abyssal Eclipse',
      color: '#F43F5E',
      description:
        'Marks the hero every 3rd turn (+20% DMG taken) and empowers its blade whenever a self-buff is active.',
    };
  }
  return {
    id: 'commanders_banner',
    name: "Commander's Banner",
    color: '#FBBF24',
    description:
      'Rallies every 2nd turn with an Aegis guard and empowers heavy strikes below 50% HP.',
  };
}

export function buildEnemyKitProfile(params: {
  name: string;
  tier: EnemyTier;
  archetype: EnemyArchetype;
  element: SkillElement | 'Chaos';
  stageId: number;
  isGeneralBoss?: boolean;
  locationId?: string;
  biome?: StageDef['biome'];
}): EnemyKitProfile {
  const { name, tier, archetype, element, stageId, isGeneralBoss, locationId } = params;
  const seed = hashSeed(`${name}|${tier}|${archetype}|${element}|${stageId}`);
  const pool = ENEMY_SKILLS_BY_ELEMENT[element] ?? ENEMY_SKILLS_BY_ELEMENT.Shadow;
  const chaosPool = ENEMY_SKILLS_BY_ELEMENT.Chaos;
  const secondaryEl: Record<string, SkillElement | 'Chaos'> = {
    Blight: 'Shadow',
    Shadow: 'Ash',
    Ash: 'Shadow',
    Void: 'Water',
    Water: 'Void',
    Chaos: 'Void',
  };
  const altPool = ENEMY_SKILLS_BY_ELEMENT[secondaryEl[element] ?? 'Shadow'] ?? pool;

  const pureStrikes = pool.filter((s) => !s.selfBuff && !s.applyDebuff);
  const buffSkills = [...pool, ...altPool].filter((s) => Boolean(s.selfBuff));
  const debuffSkills = [...pool, ...altPool, ...chaosPool].filter((s) => Boolean(s.applyDebuff));

  const picked: EnemySkillDef[] = [];
  const pushUnique = (sk?: EnemySkillDef) => {
    if (sk && !picked.some((p) => p.id === sk.id)) {
      picked.push(sk);
    }
  };

  let buffProcChance = 0.15;
  let debuffProcChance = 0.12;

  if (tier === 'regular') {
    // Regular: 1-3 skills, 0-2 buffs, 0-1 debuff (rare!)
    const targetCount = 1 + (seed % 3); // 1, 2, or 3
    pushUnique(pureStrikes[seed % Math.max(1, pureStrikes.length)] ?? pool[0]);
    if (targetCount >= 2) {
      if (seed % 2 === 0 && pureStrikes.length > 1) {
        pushUnique(pureStrikes[(seed + 1) % pureStrikes.length]);
      } else {
        pushUnique(buffSkills[seed % buffSkills.length]);
      }
    }
    if (targetCount >= 3) {
      if (seed % 3 === 0) {
        pushUnique(debuffSkills.find((s) => !s.selfBuff) ?? debuffSkills[0]);
      } else {
        pushUnique(buffSkills[(seed + 1) % buffSkills.length]);
      }
    }
    buffProcChance = 0.16;
    debuffProcChance = 0.12;
  } else if (tier === 'elite') {
    // Elite: 2-3 skills, 0-2 buffs, 0-1 debuff (moderate frequency)
    const targetCount = 2 + (seed % 2); // 2 or 3
    pushUnique(pureStrikes[seed % Math.max(1, pureStrikes.length)] ?? pool[0]);
    pushUnique(buffSkills[seed % buffSkills.length]);
    if (targetCount >= 3) {
      if (seed % 2 === 0) {
        pushUnique(debuffSkills.find((s) => !s.selfBuff) ?? debuffSkills[0]);
      } else {
        pushUnique(buffSkills[(seed + 2) % buffSkills.length]);
      }
    }
    buffProcChance = 0.44;
    debuffProcChance = 0.38;
  } else if (tier === 'miniboss') {
    // Mini-Boss: 2-4 skills, 1-2 buffs, 1-2 debuffs
    const targetCount = 2 + (seed % 3); // 2, 3, or 4
    pushUnique(buffSkills[seed % buffSkills.length]);
    pushUnique(debuffSkills.find((s) => !s.selfBuff) ?? debuffSkills[0]);
    if (targetCount >= 3) pushUnique(pureStrikes[0] ?? pool[0]);
    if (targetCount >= 4) {
      pushUnique(
        buffSkills.find((s) => !picked.some((p) => p.id === s.id)) ??
          debuffSkills[(seed + 1) % debuffSkills.length]
      );
    }
    buffProcChance = 0.62;
    debuffProcChance = 0.56;
  } else if (tier === 'boss' || tier === 'continent_boss') {
    // Boss: 3-5 skills, 2-4 buffs, 2-3 debuffs + Unique Mechanic
    const targetCount = Math.min(5, 3 + (seed % 3)); // 3, 4, or 5
    const hybridPool = [...pool, ...altPool, ...chaosPool].filter(
      (s) => Boolean(s.selfBuff) && Boolean(s.applyDebuff)
    );
    pushUnique(hybridPool[seed % Math.max(1, hybridPool.length)]);
    pushUnique(buffSkills[seed % buffSkills.length]);
    pushUnique(debuffSkills.find((s) => !s.selfBuff && !picked.some((p) => p.id === s.id)));
    if (targetCount >= 4) {
      pushUnique(hybridPool[(seed + 1) % Math.max(1, hybridPool.length)]);
    }
    if (targetCount >= 5) {
      pushUnique(pureStrikes[0] ?? chaosPool[0]);
    }
    buffProcChance = 0.78;
    debuffProcChance = 0.72;
  } else {
    // Overlord (Ch.2+): 4-5 skills, 2-5 buffs, 3-4 debuffs + Signature Mechanic
    const hybridPool = [...chaosPool, ...pool, ...altPool].filter(
      (s) => Boolean(s.selfBuff) && Boolean(s.applyDebuff)
    );
    hybridPool.slice(0, 3).forEach((s) => pushUnique(s));
    pushUnique(buffSkills.find((s) => !picked.some((p) => p.id === s.id)));
    pushUnique(debuffSkills.find((s) => !picked.some((p) => p.id === s.id)));
    buffProcChance = 0.88;
    debuffProcChance = 0.82;
  }

  // Armor calculation: armored archetypes always carry steel armor; mid/late elite+ can also roll armor
  const alwaysArmored =
    archetype === 'siege' ||
    archetype === 'general' ||
    archetype === 'cenotaph' ||
    archetype === 'pontiff';
  const rollArmored =
    alwaysArmored ||
    (stageId >= 8 &&
      tier !== 'regular' &&
      (archetype === 'rime' || archetype === 'corsair') &&
      seed % 3 === 0);

  const armorRatio = !rollArmored
    ? 0
    : tier === 'overlord'
    ? 0.55
    : tier === 'boss' || tier === 'continent_boss'
    ? 0.45
    : tier === 'miniboss'
    ? 0.36
    : tier === 'elite'
    ? 0.28
    : 0.22;

  // Elemental Shield calculation: casters, harbingers, or elemental champions carry elemental barrier
  const casterArch =
    archetype === 'acolyte' ||
    archetype === 'cantor' ||
    archetype === 'pontiff' ||
    archetype === 'harbinger' ||
    archetype === 'overlord';
  const hasElemShield =
    tier === 'continent_boss' ||
    tier === 'overlord' ||
    (tier === 'boss' && (casterArch || seed % 2 === 0)) ||
    (tier === 'miniboss' && (casterArch || (stageId >= 15 && seed % 3 === 0))) ||
    (tier === 'elite' && casterArch);

  const shieldRatio = !hasElemShield
    ? 0
    : tier === 'overlord' || tier === 'continent_boss'
    ? 0.38
    : tier === 'boss'
    ? 0.3
    : tier === 'miniboss'
    ? 0.24
    : 0.18;

  const shieldReductionPct =
    tier === 'overlord' || tier === 'continent_boss' ? 75 : tier === 'boss' ? 70 : 60;

  const archetypeLabel = getEnemyArchetypeLabel(archetype);
  const uniqueMechanic = getUniqueMechanicForBoss({
    name,
    tier,
    archetype,
    element,
    locationId,
    isGeneralBoss,
  });

  const armorNote =
    armorRatio > 0 ? ' Protected by heavy Steel Armor that blunts blows until shattered.' : '';
  const shieldNote = hasElemShield
    ? ` Surrounded by a ${element} Barrier reducing ${element} damage by ${shieldReductionPct}%.`
    : '';
  const tierFlavor =
    tier === 'overlord'
      ? 'Sovereign entity commanding warped Eclipse power.'
      : tier === 'continent_boss'
      ? 'Apex regional guardian bound by dark currents.'
      : tier === 'boss'
      ? 'Formidable warlord leading fortified Pelagos forces.'
      : tier === 'miniboss'
      ? 'Veteran champion anchoring the enemy vanguard.'
      : tier === 'elite'
      ? 'Hardened specialist trained in elemental combat arts.'
      : 'Frontline rank-and-file combatant.';

  return {
    skills: picked.slice(0, 5),
    uniqueMechanic,
    buffProcChance,
    debuffProcChance,
    armorRatio,
    shieldElement: hasElemShield ? element : undefined,
    shieldRatio: hasElemShield ? shieldRatio : undefined,
    shieldReductionPct: hasElemShield ? shieldReductionPct : undefined,
    archetypeLabel,
    description: `${archetypeLabel} (${element}). ${tierFlavor}${armorNote}${shieldNote}`,
  };
}

export function getEnemySkillsForTarget(
  element: SkillElement | 'Chaos',
  tier: EnemyTier
): EnemySkillDef[] {
  return buildEnemyKitProfile({
    name: `${element}_${tier}`,
    tier,
    archetype: tier === 'boss' ? 'general' : tier === 'elite' ? 'corsair' : 'thrall',
    element,
    stageId: 18,
  }).skills;
}

export function getChaosAgentForStage(stageId: number): {
  name: string;
  tier: EnemyTier;
  archetype: EnemyArchetype;
  element: 'Chaos';
} {
  const agents = [
    'Malakor, Rift Herald',
    'Vespera, Rift-Mask Emissary',
    'Nihil, Voice of the Eclipse',
  ];
  return {
    name: agents[stageId % agents.length],
    tier: stageId >= 18 ? 'boss' : 'miniboss',
    archetype: 'harbinger',
    element: 'Chaos',
  };
}

export const QUESTS: QuestDef[] = [
  {
    id: 'q_slime_10',
    title: 'Clear 10 Enemies',
    target: 10,
    metric: 'kills',
    rewardGold: 45,
    rewardShards: 4,
    rewardEssence: 6,
    rewardOre: 2,
    rewardExp: 55,
  },
  {
    id: 'q_enhance_5',
    title: 'Upgrade Slots ×5',
    target: 5,
    metric: 'enhances',
    rewardGold: 70,
    rewardShards: 5,
    rewardEssence: 8,
    rewardOre: 2,
    rewardExp: 85,
  },
  {
    id: 'q_stage_2',
    title: 'Clear Stage 1-2',
    target: 3,
    metric: 'stage',
    rewardGold: 110,
    rewardShards: 7,
    rewardEssence: 10,
    rewardOre: 3,
    rewardSeals: 1,
    rewardExp: 130,
  },
  {
    id: 'q_prayer_3',
    title: 'Pray at Altar ×3',
    target: 3,
    metric: 'prayers',
    rewardGold: 60,
    rewardShards: 5,
    rewardEssence: 8,
    rewardOre: 2,
    rewardExp: 75,
  },
  {
    id: 'q_boss_5',
    title: 'Defeat 15 Bosses',
    target: 15,
    metric: 'bosses',
    rewardGold: 260,
    rewardShards: 18,
    rewardEssence: 20,
    rewardOre: 5,
    rewardSeals: 2,
    rewardExp: 320,
  },
];

export interface GearCatalogEntry {
  id: string;
  name: string;
  slot: EquipSlot;
  tier: number; // 0 = Prologue T0, 1 = Chapter 1 T1
  rarity: Rarity;
  classVariant: GearClassVariant;
  styleVariant: number;
  baseAtk: number;
  baseDef: number;
  baseHp: number;
  baseSpd: number;
  lore: string;
  dropSource: string;
}

export const GEAR_CATALOG: GearCatalogEntry[] = [
  // ==================== T0 · PROLOGUE (PELAGOS) ====================
  // WEAPONS (T0)
  {
    id: 't0_wpn_traveler',
    name: 'Traveler Armament',
    slot: 'weapon',
    tier: 0,
    rarity: 'common',
    classVariant: 'neutral',
    styleVariant: 2,
    baseAtk: 24,
    baseDef: 0,
    baseHp: 0,
    baseSpd: 10,
    lore: 'A balanced iron-forged halberd-blade issued to crossroads scouts patrolling Valenport walls.',
    dropSource: 'Prologue · Stages 1-1 to 3-1 & Smithy',
  },
  {
    id: 't0_wpn_halberd',
    name: 'Quayside Halberd',
    slot: 'weapon',
    tier: 0,
    rarity: 'uncommon',
    classVariant: 'neutral',
    styleVariant: 3,
    baseAtk: 31,
    baseDef: 0,
    baseHp: 0,
    baseSpd: 12,
    lore: 'Bronze-collared dockside polearm tempered to break corsair boarding pikes.',
    dropSource: 'Prologue · Stage Clears, Outposts & Smithy',
  },
  {
    id: 't0_wpn_broadsword',
    name: 'Venetian Broadsword',
    slot: 'weapon',
    tier: 0,
    rarity: 'rare',
    classVariant: 'swordsman',
    styleVariant: 1,
    baseAtk: 40,
    baseDef: 0,
    baseHp: 0,
    baseSpd: 14,
    lore: 'Forged in Valenport shipyards, its crimson fuller slices cleanly through salt-soaked corsair mail.',
    dropSource: 'Prologue · Boss Trials & Rare Chests',
  },
  {
    id: 't0_wpn_sunruby',
    name: 'Sun-Ruby Staff',
    slot: 'weapon',
    tier: 0,
    rarity: 'rare',
    classVariant: 'mage',
    styleVariant: 0,
    baseAtk: 44,
    baseDef: 0,
    baseHp: 0,
    baseSpd: 16,
    lore: 'A gilded ashwood stave crowned with a cut sun-ruby that focuses radiant Light spells.',
    dropSource: 'Prologue · Boss Trials & Rare Chests',
  },

  // OFFHANDS (T0)
  {
    id: 't0_off_buckler',
    name: 'Harbor Buckler',
    slot: 'offhand',
    tier: 0,
    rarity: 'common',
    classVariant: 'neutral',
    styleVariant: 2,
    baseAtk: 10,
    baseDef: 14,
    baseHp: 0,
    baseSpd: 0,
    lore: 'Riveted oak and harbor-iron targe carried by Pelagos dockwardens against coastal raids.',
    dropSource: 'Prologue · Stages 1-1 to 3-1 & Smithy',
  },
  {
    id: 't0_off_targe',
    name: 'Tidewatch Targe',
    slot: 'offhand',
    tier: 0,
    rarity: 'uncommon',
    classVariant: 'neutral',
    styleVariant: 3,
    baseAtk: 13,
    baseDef: 18,
    baseHp: 0,
    baseSpd: 0,
    lore: 'Banded steel-rimmed shield painted in turquoise sea-beacon stripes.',
    dropSource: 'Prologue · Stage Clears, Outposts & Smithy',
  },
  {
    id: 't0_off_aegis',
    name: 'Aegis Kite Shield',
    slot: 'offhand',
    tier: 0,
    rarity: 'rare',
    classVariant: 'swordsman',
    styleVariant: 1,
    baseAtk: 16,
    baseDef: 24,
    baseHp: 0,
    baseSpd: 0,
    lore: 'Towering kite shield emblazoned with the Vanguard crest, built to weather siegebreaker blows.',
    dropSource: 'Prologue · Boss Trials & Rare Chests',
  },
  {
    id: 't0_off_grimoire',
    name: 'Sapphire Grimoire',
    slot: 'offhand',
    tier: 0,
    rarity: 'rare',
    classVariant: 'mage',
    styleVariant: 0,
    baseAtk: 20,
    baseDef: 20,
    baseHp: 0,
    baseSpd: 0,
    lore: 'Azure-bound spellcodex inscribed with First Tide runes that orbit its wielder in battle.',
    dropSource: 'Prologue · Boss Trials & Rare Chests',
  },

  // HELMS (T0)
  {
    id: 't0_hlm_hood',
    name: 'Sailor Hood',
    slot: 'helm',
    tier: 0,
    rarity: 'common',
    classVariant: 'neutral',
    styleVariant: 2,
    baseAtk: 0,
    baseDef: 12,
    baseHp: 85,
    baseSpd: 0,
    lore: 'Sturdy storm-cloth hood and leather cowl favored along Mistwatch cliffs and Valenport quays.',
    dropSource: 'Prologue · Stages 1-1 to 3-1 & Smithy',
  },
  {
    id: 't0_hlm_sallet',
    name: 'Aqueduct Sallet',
    slot: 'helm',
    tier: 0,
    rarity: 'uncommon',
    classVariant: 'neutral',
    styleVariant: 3,
    baseAtk: 0,
    baseDef: 16,
    baseHp: 110,
    baseSpd: 0,
    lore: 'Open-faced bridge guard sallet brushed with salt-resistant brass.',
    dropSource: 'Prologue · Stage Clears, Outposts & Smithy',
  },
  {
    id: 't0_hlm_visor',
    name: 'Vanguard Visor',
    slot: 'helm',
    tier: 0,
    rarity: 'rare',
    classVariant: 'swordsman',
    styleVariant: 1,
    baseAtk: 0,
    baseDef: 21,
    baseHp: 145,
    baseSpd: 0,
    lore: 'Plumed steel bascinet with an angular brow guard forged for front-line vanguard captains.',
    dropSource: 'Prologue · Boss Trials & Rare Chests',
  },
  {
    id: 't0_hlm_circlet',
    name: 'Skywing Circlet',
    slot: 'helm',
    tier: 0,
    rarity: 'rare',
    classVariant: 'mage',
    styleVariant: 0,
    baseAtk: 0,
    baseDef: 18,
    baseHp: 128,
    baseSpd: 0,
    lore: 'Winged silver circlet set with a sky-gem that sharpens arcane clarity during long sieges.',
    dropSource: 'Prologue · Boss Trials & Rare Chests',
  },

  // ARMOR (T0)
  {
    id: 't0_arm_doublet',
    name: 'Linen Doublet',
    slot: 'armor',
    tier: 0,
    rarity: 'common',
    classVariant: 'neutral',
    styleVariant: 2,
    baseAtk: 0,
    baseDef: 22,
    baseHp: 140,
    baseSpd: 0,
    lore: 'Layered quilted linen reinforced with brass buckles for agile travel between settlements.',
    dropSource: 'Prologue · Stages 1-1 to 3-1 & Smithy',
  },
  {
    id: 't0_arm_jerkin',
    name: 'Vanguard Jerkin',
    slot: 'armor',
    tier: 0,
    rarity: 'uncommon',
    classVariant: 'neutral',
    styleVariant: 3,
    baseAtk: 0,
    baseDef: 28,
    baseHp: 180,
    baseSpd: 0,
    lore: 'Studded sea-leather vest lined with chain links to blunt stray blades.',
    dropSource: 'Prologue · Stage Clears, Outposts & Smithy',
  },
  {
    id: 't0_arm_brigandine',
    name: 'Noble Brigandine',
    slot: 'armor',
    tier: 0,
    rarity: 'rare',
    classVariant: 'swordsman',
    styleVariant: 1,
    baseAtk: 0,
    baseDef: 38,
    baseHp: 238,
    baseSpd: 0,
    lore: 'Articulated silver brigandine worn over a crimson surcoat by defenders of the Golden Horn.',
    dropSource: 'Prologue · Boss Trials & Rare Chests',
  },
  {
    id: 't0_arm_robe',
    name: 'Cloudweaver Robe',
    slot: 'armor',
    tier: 0,
    rarity: 'rare',
    classVariant: 'mage',
    styleVariant: 0,
    baseAtk: 0,
    baseDef: 32,
    baseHp: 208,
    baseSpd: 0,
    lore: 'Silk-woven mantle threaded with astral filaments that deflect incoming elemental strikes.',
    dropSource: 'Prologue · Boss Trials & Rare Chests',
  },

  // BOOTS (T0)
  {
    id: 't0_bts_dock',
    name: 'Dock Boots',
    slot: 'boots',
    tier: 0,
    rarity: 'common',
    classVariant: 'neutral',
    styleVariant: 2,
    baseAtk: 0,
    baseDef: 0,
    baseHp: 65,
    baseSpd: 22,
    lore: 'Tar-sealed leather boots made to keep footing steady on slick harbor flagstones.',
    dropSource: 'Prologue · Stages 1-1 to 3-1 & Smithy',
  },
  {
    id: 't0_bts_cobble',
    name: 'Cobble Striders',
    slot: 'boots',
    tier: 0,
    rarity: 'uncommon',
    classVariant: 'neutral',
    styleVariant: 3,
    baseAtk: 0,
    baseDef: 0,
    baseHp: 84,
    baseSpd: 28,
    lore: 'Supple calfskin courier boots reinforced at heel and toe for swift marches.',
    dropSource: 'Prologue · Stage Clears, Outposts & Smithy',
  },
  {
    id: 't0_bts_greaves',
    name: 'Meadow Greaves',
    slot: 'boots',
    tier: 0,
    rarity: 'rare',
    classVariant: 'swordsman',
    styleVariant: 1,
    baseAtk: 0,
    baseDef: 0,
    baseHp: 110,
    baseSpd: 33,
    lore: 'Iron-shod greaves padded for rapid charges across broken bridges and stone courtyards.',
    dropSource: 'Prologue · Boss Trials & Rare Chests',
  },
  {
    id: 't0_bts_cobalt',
    name: 'Cobalt Striders',
    slot: 'boots',
    tier: 0,
    rarity: 'rare',
    classVariant: 'mage',
    styleVariant: 0,
    baseAtk: 0,
    baseDef: 0,
    baseHp: 96,
    baseSpd: 37,
    lore: 'Feather-trimmed cobalt boots enchanted with a gentle gale step for swift spellcasting.',
    dropSource: 'Prologue · Boss Trials & Rare Chests',
  },

  // ==================== T1 · CHAPTER 1 ====================
  // WEAPONS (T1)
  {
    id: 't1_wpn_pike',
    name: 'Pelagic Mariner Pike',
    slot: 'weapon',
    tier: 1,
    rarity: 'common',
    classVariant: 'neutral',
    styleVariant: 2,
    baseAtk: 38,
    baseDef: 0,
    baseHp: 0,
    baseSpd: 14,
    lore: 'Salt-tempered iron pike issued to Pelagos harbor regulars guarding reclaimed sea-walls.',
    dropSource: 'Chapter 1 · Story Stages & Cathedral Vaults',
  },
  {
    id: 't1_wpn_harpoon',
    name: 'Reef-Iron Glaive',
    slot: 'weapon',
    tier: 1,
    rarity: 'uncommon',
    classVariant: 'neutral',
    styleVariant: 3,
    baseAtk: 47,
    baseDef: 0,
    baseHp: 0,
    baseSpd: 16,
    lore: 'Barbed brass-and-steel sea glaive forged to pierce coral carapaces and corsair mail.',
    dropSource: 'Chapter 1 · Story Stages & Cathedral Vaults',
  },
  {
    id: 't1_wpn_cutlass',
    name: 'Tempest Cutlass',
    slot: 'weapon',
    tier: 1,
    rarity: 'rare',
    classVariant: 'neutral',
    styleVariant: 4,
    baseAtk: 56,
    baseDef: 0,
    baseHp: 0,
    baseSpd: 18,
    lore: 'Curved sea-steel saber forged for Chapter 1 maritime expeditions beyond Pelagos.',
    dropSource: 'Chapter 1 · Open Sea Expeditions',
  },
  {
    id: 't1_wpn_claymore',
    name: 'Solstice Claymore',
    slot: 'weapon',
    tier: 1,
    rarity: 'epic',
    classVariant: 'swordsman',
    styleVariant: 5,
    baseAtk: 74,
    baseDef: 0,
    baseHp: 0,
    baseSpd: 20,
    lore: 'Two-handed solar blade whose tempered fuller hums with ember heat on every cleave.',
    dropSource: 'Chapter 1 · Elite Trials & Citadel Bosses',
  },
  {
    id: 't1_wpn_astralrod',
    name: 'Astral Spire Scepter',
    slot: 'weapon',
    tier: 1,
    rarity: 'epic',
    classVariant: 'mage',
    styleVariant: 6,
    baseAtk: 82,
    baseDef: 0,
    baseHp: 0,
    baseSpd: 24,
    lore: 'Crystalline frost-and-starlight rod channeling high-tier elemental invocations.',
    dropSource: 'Chapter 1 · Elite Trials & Citadel Bosses',
  },
  {
    id: 't1_wpn_dawnblade',
    name: 'Sovereign Dawnblade',
    slot: 'weapon',
    tier: 1,
    rarity: 'legendary',
    classVariant: 'swordsman',
    styleVariant: 7,
    baseAtk: 98,
    baseDef: 0,
    baseHp: 0,
    baseSpd: 24,
    lore: 'Ancient sunlit greatsword carrying dormant Vanguard blessings and a bonus substat seal.',
    dropSource: 'Frostcrown Spire (Normal/Hard) & Cathedral Milestones',
  },
  {
    id: 't1_wpn_celestia',
    name: 'Celestial Starwand',
    slot: 'weapon',
    tier: 1,
    rarity: 'legendary',
    classVariant: 'mage',
    styleVariant: 8,
    baseAtk: 108,
    baseDef: 0,
    baseHp: 0,
    baseSpd: 28,
    lore: 'Astral-forged conduit crowned with a twin-halo star core, awakening bonus substats.',
    dropSource: 'Frostcrown Spire (Normal/Hard) & Cathedral Milestones',
  },

  // OFFHANDS (T1)
  {
    id: 't1_off_driftwood',
    name: 'Breakwater Roundshield',
    slot: 'offhand',
    tier: 1,
    rarity: 'common',
    classVariant: 'neutral',
    styleVariant: 2,
    baseAtk: 15,
    baseDef: 21,
    baseHp: 0,
    baseSpd: 0,
    lore: 'Iron-banded cedar shield salvaged from Pelagos patrol cutters.',
    dropSource: 'Chapter 1 · Story Stages & Cathedral Vaults',
  },
  {
    id: 't1_off_seaguard',
    name: 'Seawatch Heater Shield',
    slot: 'offhand',
    tier: 1,
    rarity: 'uncommon',
    classVariant: 'neutral',
    styleVariant: 3,
    baseAtk: 18,
    baseDef: 25,
    baseHp: 0,
    baseSpd: 0,
    lore: 'Riveted bronze-edged guard carried by coastal garrison defenders.',
    dropSource: 'Chapter 1 · Story Stages & Cathedral Vaults',
  },
  {
    id: 't1_off_coral',
    name: 'Coral Bulwark',
    slot: 'offhand',
    tier: 1,
    rarity: 'rare',
    classVariant: 'neutral',
    styleVariant: 4,
    baseAtk: 22,
    baseDef: 30,
    baseHp: 0,
    baseSpd: 0,
    lore: 'Calcified deep-reef shield stronger than iron yet light enough for agile parries.',
    dropSource: 'Chapter 1 · Open Sea Expeditions',
  },
  {
    id: 't1_off_lionwall',
    name: 'Lioncrest Tower Shield',
    slot: 'offhand',
    tier: 1,
    rarity: 'epic',
    classVariant: 'swordsman',
    styleVariant: 5,
    baseAtk: 28,
    baseDef: 42,
    baseHp: 0,
    baseSpd: 0,
    lore: 'Gilded fortress shield cast for vanguard champions holding Chapter 1 breaches.',
    dropSource: 'Chapter 1 · Elite Trials & Citadel Bosses',
  },
  {
    id: 't1_off_starcodex',
    name: "Siren's Star-Codex",
    slot: 'offhand',
    tier: 1,
    rarity: 'epic',
    classVariant: 'mage',
    styleVariant: 6,
    baseAtk: 36,
    baseDef: 34,
    baseHp: 0,
    baseSpd: 0,
    lore: 'Floating obsidian-and-sapphire tome bound with tide-silver clasps.',
    dropSource: 'Chapter 1 · Elite Trials & Citadel Bosses',
  },
  {
    id: 't1_off_aegis_sovereign',
    name: 'Dawnwall Bastion Shield',
    slot: 'offhand',
    tier: 1,
    rarity: 'legendary',
    classVariant: 'swordsman',
    styleVariant: 7,
    baseAtk: 38,
    baseDef: 58,
    baseHp: 0,
    baseSpd: 0,
    lore: 'Radiant sun-crest pavilion shield forged in Frostcrown’s ancient foundry.',
    dropSource: 'Frostcrown Spire (Normal/Hard) & Cathedral Milestones',
  },
  {
    id: 't1_off_astral_lexicon',
    name: 'Celestial Tide-Lexicon',
    slot: 'offhand',
    tier: 1,
    rarity: 'legendary',
    classVariant: 'mage',
    styleVariant: 8,
    baseAtk: 48,
    baseDef: 46,
    baseHp: 0,
    baseSpd: 0,
    lore: 'Golden-ringed astral treatise preserving First Tide liturgy and bonus substat seals.',
    dropSource: 'Frostcrown Spire (Normal/Hard) & Cathedral Milestones',
  },

  // HELMS (T1)
  {
    id: 't1_hlm_mariner',
    name: 'Mariner Coif',
    slot: 'helm',
    tier: 1,
    rarity: 'common',
    classVariant: 'neutral',
    styleVariant: 2,
    baseAtk: 0,
    baseDef: 18,
    baseHp: 120,
    baseSpd: 0,
    lore: 'Salt-cured chain coif worn under woolen watch caps along windy piers.',
    dropSource: 'Chapter 1 · Story Stages & Cathedral Vaults',
  },
  {
    id: 't1_hlm_seahelm',
    name: 'Tidecrest Barbute',
    slot: 'helm',
    tier: 1,
    rarity: 'uncommon',
    classVariant: 'neutral',
    styleVariant: 3,
    baseAtk: 0,
    baseDef: 22,
    baseHp: 148,
    baseSpd: 0,
    lore: 'Fluted steel helm shaped to deflect salt-spray and corsair arrows.',
    dropSource: 'Chapter 1 · Story Stages & Cathedral Vaults',
  },
  {
    id: 't1_hlm_galecrest',
    name: 'Gale-Crest Helm',
    slot: 'helm',
    tier: 1,
    rarity: 'rare',
    classVariant: 'neutral',
    styleVariant: 4,
    baseAtk: 0,
    baseDef: 26,
    baseHp: 175,
    baseSpd: 0,
    lore: 'Aerodynamic steel helm worn by Chapter 1 sky-scouts crossing storm ridges.',
    dropSource: 'Chapter 1 · Open Sea Expeditions',
  },
  {
    id: 't1_hlm_crimson',
    name: 'Crimson Plate Helm',
    slot: 'helm',
    tier: 1,
    rarity: 'epic',
    classVariant: 'swordsman',
    styleVariant: 5,
    baseAtk: 0,
    baseDef: 36,
    baseHp: 235,
    baseSpd: 0,
    lore: 'Horned scarlet-lacquered greathelm forged for frontline vanguard knights.',
    dropSource: 'Chapter 1 · Elite Trials & Citadel Bosses',
  },
  {
    id: 't1_hlm_diadem',
    name: 'Starlight Diadem',
    slot: 'helm',
    tier: 1,
    rarity: 'epic',
    classVariant: 'mage',
    styleVariant: 6,
    baseAtk: 0,
    baseDef: 30,
    baseHp: 205,
    baseSpd: 0,
    lore: 'Filigree platinum crown set with twin astral prisms to amplify mana flow.',
    dropSource: 'Chapter 1 · Elite Trials & Citadel Bosses',
  },
  {
    id: 't1_hlm_dawn_crown',
    name: 'Sovereign Dawn Greathelm',
    slot: 'helm',
    tier: 1,
    rarity: 'legendary',
    classVariant: 'swordsman',
    styleVariant: 7,
    baseAtk: 0,
    baseDef: 48,
    baseHp: 315,
    baseSpd: 0,
    lore: 'Sun-crowned vanguard helm tempered to withstand Frostspire abyssal strikes.',
    dropSource: 'Frostcrown Spire (Normal/Hard) & Cathedral Milestones',
  },
  {
    id: 't1_hlm_celestial_halo',
    name: 'Celestial Star-Crown',
    slot: 'helm',
    tier: 1,
    rarity: 'legendary',
    classVariant: 'mage',
    styleVariant: 8,
    baseAtk: 0,
    baseDef: 40,
    baseHp: 275,
    baseSpd: 0,
    lore: 'Floating halo crown pulsing with First Tide starlight and bonus substats.',
    dropSource: 'Frostcrown Spire (Normal/Hard) & Cathedral Milestones',
  },

  // ARMOR (T1)
  {
    id: 't1_arm_corslet',
    name: 'Pelagos Ringmail',
    slot: 'armor',
    tier: 1,
    rarity: 'common',
    classVariant: 'neutral',
    styleVariant: 2,
    baseAtk: 0,
    baseDef: 32,
    baseHp: 205,
    baseSpd: 0,
    lore: 'Oiled iron-ring hauberk issued to coastal escort squads.',
    dropSource: 'Chapter 1 · Story Stages & Cathedral Vaults',
  },
  {
    id: 't1_arm_garrison',
    name: 'Harbor Cuirass',
    slot: 'armor',
    tier: 1,
    rarity: 'uncommon',
    classVariant: 'neutral',
    styleVariant: 3,
    baseAtk: 0,
    baseDef: 39,
    baseHp: 245,
    baseSpd: 0,
    lore: 'Segmented breastplate lacquered against frost-wind and sea-salt.',
    dropSource: 'Chapter 1 · Story Stages & Cathedral Vaults',
  },
  {
    id: 't1_arm_reefscale',
    name: 'Reefscale Hauberk',
    slot: 'armor',
    tier: 1,
    rarity: 'rare',
    classVariant: 'neutral',
    styleVariant: 4,
    baseAtk: 0,
    baseDef: 46,
    baseHp: 285,
    baseSpd: 0,
    lore: 'Overlapping sea-drake scale coat shrugging off arrows and cold salt.',
    dropSource: 'Chapter 1 · Open Sea Expeditions',
  },
  {
    id: 't1_arm_solstice',
    name: 'Solstice Plate Mail',
    slot: 'armor',
    tier: 1,
    rarity: 'epic',
    classVariant: 'swordsman',
    styleVariant: 5,
    baseAtk: 0,
    baseDef: 64,
    baseHp: 385,
    baseSpd: 0,
    lore: 'Sun-etched chestplate with reinforced pauldrons built for fortress assaults.',
    dropSource: 'Chapter 1 · Elite Trials & Citadel Bosses',
  },
  {
    id: 't1_arm_astral',
    name: 'Astral Vestments',
    slot: 'armor',
    tier: 1,
    rarity: 'epic',
    classVariant: 'mage',
    styleVariant: 6,
    baseAtk: 0,
    baseDef: 52,
    baseHp: 330,
    baseSpd: 0,
    lore: 'Layered midnight-silk vestments woven with shimmering constellation wards.',
    dropSource: 'Chapter 1 · Elite Trials & Citadel Bosses',
  },
  {
    id: 't1_arm_dawnplate',
    name: 'Sovereign Dawnplate',
    slot: 'armor',
    tier: 1,
    rarity: 'legendary',
    classVariant: 'swordsman',
    styleVariant: 7,
    baseAtk: 0,
    baseDef: 86,
    baseHp: 515,
    baseSpd: 0,
    lore: 'Gilded fortress armor etched with radiant runes from Frostcrown’s high sanctum.',
    dropSource: 'Frostcrown Spire (Normal/Hard) & Cathedral Milestones',
  },
  {
    id: 't1_arm_celestial_mantle',
    name: 'Celestial Star-Mantle',
    slot: 'armor',
    tier: 1,
    rarity: 'legendary',
    classVariant: 'mage',
    styleVariant: 8,
    baseAtk: 0,
    baseDef: 72,
    baseHp: 445,
    baseSpd: 0,
    lore: 'Astral-woven archmage mantle sealing starry wards and bonus substats within its seams.',
    dropSource: 'Frostcrown Spire (Normal/Hard) & Cathedral Milestones',
  },

  // BOOTS (T1)
  {
    id: 't1_bts_deck',
    name: 'Seawall Boots',
    slot: 'boots',
    tier: 1,
    rarity: 'common',
    classVariant: 'neutral',
    styleVariant: 2,
    baseAtk: 0,
    baseDef: 0,
    baseHp: 95,
    baseSpd: 32,
    lore: 'Hobnailed leather patrol boots built for wet stone breakwaters.',
    dropSource: 'Chapter 1 · Story Stages & Cathedral Vaults',
  },
  {
    id: 't1_bts_skirmisher',
    name: 'Gale-Stitch Striders',
    slot: 'boots',
    tier: 1,
    rarity: 'uncommon',
    classVariant: 'neutral',
    styleVariant: 3,
    baseAtk: 0,
    baseDef: 0,
    baseHp: 115,
    baseSpd: 37,
    lore: 'Supple ridge-runner boots braced with bronze ankle plates.',
    dropSource: 'Chapter 1 · Story Stages & Cathedral Vaults',
  },
  {
    id: 't1_bts_windrunner',
    name: 'Windrunner Boots',
    slot: 'boots',
    tier: 1,
    rarity: 'rare',
    classVariant: 'neutral',
    styleVariant: 4,
    baseAtk: 0,
    baseDef: 0,
    baseHp: 135,
    baseSpd: 42,
    lore: 'Wing-stitched frontier boots crafted for swift flank maneuvers.',
    dropSource: 'Chapter 1 · Open Sea Expeditions',
  },
  {
    id: 't1_bts_sabatons',
    name: 'Titan Sabatons',
    slot: 'boots',
    tier: 1,
    rarity: 'epic',
    classVariant: 'swordsman',
    styleVariant: 5,
    baseAtk: 0,
    baseDef: 0,
    baseHp: 180,
    baseSpd: 48,
    lore: 'Articulated war-greaves with golden knee-cops that anchor devastating charges.',
    dropSource: 'Chapter 1 · Elite Trials & Citadel Bosses',
  },
  {
    id: 't1_bts_starstep',
    name: 'Starstep Slippers',
    slot: 'boots',
    tier: 1,
    rarity: 'epic',
    classVariant: 'mage',
    styleVariant: 6,
    baseAtk: 0,
    baseDef: 0,
    baseHp: 155,
    baseSpd: 56,
    lore: 'Weightless indigo boots inlaid with silver stardust that glide across any terrain.',
    dropSource: 'Chapter 1 · Elite Trials & Citadel Bosses',
  },
  {
    id: 't1_bts_dawn_greaves',
    name: 'Sovereign Dawn Greaves',
    slot: 'boots',
    tier: 1,
    rarity: 'legendary',
    classVariant: 'swordsman',
    styleVariant: 7,
    baseAtk: 0,
    baseDef: 0,
    baseHp: 240,
    baseSpd: 58,
    lore: 'Sun-forged champion greaves carrying swiftness seals across frozen spires.',
    dropSource: 'Frostcrown Spire (Normal/Hard) & Cathedral Milestones',
  },
  {
    id: 't1_bts_celestial_treads',
    name: 'Celestial Star-Treads',
    slot: 'boots',
    tier: 1,
    rarity: 'legendary',
    classVariant: 'mage',
    styleVariant: 8,
    baseAtk: 0,
    baseDef: 0,
    baseHp: 210,
    baseSpd: 68,
    lore: 'Hovering astral slippers threaded with comet silk and bonus substats.',
    dropSource: 'Frostcrown Spire (Normal/Hard) & Cathedral Milestones',
  },
];

const SUBSTAT_POOL: { id: GearSubstatId; label: string; min: number; max: number }[] = [
  { id: 'critRate', label: 'Crit Rate', min: 3, max: 6 },
  { id: 'critDmg', label: 'Crit DMG', min: 8, max: 18 },
  { id: 'lightGain', label: 'Light Gain', min: 6, max: 14 },
];

function rollSubstats(rarity: Rarity): GearSubstat[] | undefined {
  if (!LEGENDARY_PLUS_RARITIES.includes(rarity)) return undefined;
  const count =
    rarity === 'legendary'
      ? 1
      : rarity === 'mythic' || rarity === 'ancient'
      ? 2
      : 3;
  const rarScale =
    rarity === 'unknown'
      ? 1.8
      : rarity === 'divine'
      ? 1.5
      : rarity === 'ancient'
      ? 1.3
      : rarity === 'mythic'
      ? 1.15
      : 1;
  const shuffled = [...SUBSTAT_POOL].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count).map((entry) => {
    const val = Math.round(
      (entry.min + Math.random() * (entry.max - entry.min)) * rarScale
    );
    return { id: entry.id, label: entry.label, value: val };
  });
}

export function createGearFromEntry(entry: GearCatalogEntry): GearItem {
  return {
    uid: `${entry.id}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    templateId: entry.id,
    name: entry.name,
    slot: entry.slot,
    tier: entry.tier,
    rarity: entry.rarity,
    classVariant: entry.classVariant,
    baseAtk: entry.baseAtk,
    baseDef: entry.baseDef,
    baseHp: entry.baseHp,
    baseSpd: entry.baseSpd,
    substats: rollSubstats(entry.rarity),
    styleVariant: entry.styleVariant,
  };
}

export function createGearItem(
  slot: EquipSlot,
  rarity: Rarity,
  _enhanceLevel = 1,
  classVariant: GearClassVariant = 'neutral',
  tier = 0
): GearItem {
  const match =
    GEAR_CATALOG.find(
      (e) =>
        e.tier === tier &&
        e.slot === slot &&
        e.rarity === rarity &&
        e.classVariant === classVariant
    ) ??
    GEAR_CATALOG.find(
      (e) => e.tier === tier && e.slot === slot && e.rarity === rarity
    ) ??
    GEAR_CATALOG.find((e) => e.slot === slot)!;

  return createGearFromEntry(match);
}

/**
 * Each catalog item has its own fixed Tier (T0 Prologue, T1 Chapter 1...) and Rarity.
 * Rolls a rarity from the given loot table and selects a matching unique item.
 */
export function rollLootFromTable(
  lootTable: Rarity[],
  slot: EquipSlot,
  _enhanceLevel = 1,
  preferredClass?: HeroClassId,
  tier = 0
): GearItem {
  const idxRoll = Math.random();
  let rarity = lootTable[0];
  if (lootTable.length === 3) {
    rarity = idxRoll > 0.8 ? lootTable[2] : idxRoll > 0.44 ? lootTable[1] : lootTable[0];
  } else if (lootTable.length >= 4) {
    const t = Math.floor(Math.pow(idxRoll, 1.45) * lootTable.length);
    rarity = lootTable[Math.min(lootTable.length - 1, t)];
  } else if (lootTable.length === 2) {
    rarity = idxRoll > 0.68 ? lootTable[1] : lootTable[0];
  }

  const candidates = GEAR_CATALOG.filter(
    (e) => e.tier === tier && e.slot === slot && e.rarity === rarity
  );
  if (candidates.length === 0) {
    return createGearItem(slot, rarity, 1, preferredClass ?? 'neutral', tier);
  }
  if (candidates.length === 1) {
    return createGearFromEntry(candidates[0]);
  }
  if (preferredClass && Math.random() < 0.65) {
    const classMatch = candidates.find((c) => c.classVariant === preferredClass);
    if (classMatch) return createGearFromEntry(classMatch);
  }
  return createGearFromEntry(candidates[Math.floor(Math.random() * candidates.length)]);
}

export function canEquipGear(item: GearItem, heroClass: HeroClassId): boolean {
  return item.classVariant === 'neutral' || item.classVariant === heroClass;
}

export function getSlotResonanceMult(slotLevel = 1): number {
  return 1 + Math.floor(Math.max(0, slotLevel) / 10) * 0.14;
}

export function getTierGearScale(tier = 0): number {
  if (tier <= 0) return 1.0;
  if (tier === 1) return 1.08;
  return 1.08 * Math.pow(1.65, tier - 1);
}

export function getGearStats(item: GearItem, slotLevel = 1) {
  const linearScale = 1 + Math.max(0, slotLevel - 1) * 0.125;
  const scale = linearScale * getSlotResonanceMult(slotLevel) * getTierGearScale(item.tier ?? 0);
  return {
    atk: item.baseAtk > 0 ? Math.round(item.baseAtk * scale) : 0,
    def: item.baseDef > 0 ? Math.round(item.baseDef * scale) : 0,
    hp: item.baseHp > 0 ? Math.round(item.baseHp * scale) : 0,
    spd: item.baseSpd > 0 ? Math.round(item.baseSpd * scale) : 0,
  };
}

export function getGearPower(item: GearItem, activeClass: HeroClassId): number {
  if (!canEquipGear(item, activeClass)) return -1;
  const s = getGearStats(item, 1);
  const w = HERO_CLASSES[activeClass]?.statWeights ?? HERO_CLASSES.mage.statWeights;
  const matchBonus = item.classVariant === activeClass ? 1.08 : 1;
  const subBonus = (item.substats ?? []).reduce((sum, sub) => {
    if (sub.id === 'critRate') return sum + sub.value * 4.5;
    if (sub.id === 'critDmg') return sum + sub.value * 1.6;
    return sum + sub.value * 1.8;
  }, 0);
  return (
    (s.atk * w.atk * 3.1 +
      s.def * w.def * 2.4 +
      s.hp * w.hp * 0.48 +
      s.spd * w.spd * 1.8) *
      matchBonus +
    subBonus
  );
}

export function autoEquipBestGear(state: GameState): {
  nextState: GameState;
  changedCount: number;
} {
  const slots: EquipSlot[] = ['weapon', 'offhand', 'helm', 'armor', 'boots'];
  const nextEquipped = { ...state.equipped };
  let pool = [...state.inventory];
  let changedCount = 0;

  slots.forEach((slot) => {
    const current = nextEquipped[slot];
    const candidates = pool.filter(
      (g) => g.slot === slot && canEquipGear(g, state.heroClass)
    );
    if (candidates.length === 0) return;

    let best: GearItem | null = current && canEquipGear(current, state.heroClass) ? current : null;
    let bestScore = best ? getGearPower(best, state.heroClass) : 0;

    candidates.forEach((cand) => {
      const score = getGearPower(cand, state.heroClass);
      if (score > bestScore + 0.5) {
        best = cand;
        bestScore = score;
      }
    });

    if (best && (!current || best.uid !== current.uid)) {
      changedCount += 1;
      pool = pool.filter((g) => g.uid !== best!.uid);
      if (current) {
        pool.unshift(current);
      }
      nextEquipped[slot] = best;
    }
  });

  if (changedCount === 0) {
    return { nextState: state, changedCount: 0 };
  }

  return {
    changedCount,
    nextState: {
      ...state,
      equipped: nextEquipped,
      inventory: pool.slice(0, 40),
    },
  };
}

export function getSkillCombatScore(
  skill: SkillDef,
  level = 1,
  rarity: Rarity = 'common',
  stars = 0
): number {
  const rarityIdx = Math.max(0, RARITY_ORDER.indexOf(rarity));
  const clampedStars = Math.max(0, Math.min(SKILL_MAX_STARS, stars));
  const scaled = getSkillScaling(skill, level, rarity, clampedStars);
  const dmgScore = scaled.flatAtk * 1.2 + scaled.atkPercent * 1.9;
  const hitMult = 1 + Math.max(0, skill.hits - 1) * 0.05;
  const healScore = (scaled.healPercent ?? 0) * 1.5;
  const cdDiv = Math.max(1, 0.85 + skill.cooldownTurns * 0.18);
  // Prioritize skill rarity tier & ascension stars first so Uncommon 1★ always beats Common 2★
  const rarityTierWeight = rarityIdx * 750 + clampedStars * 110;
  return rarityTierWeight + (dmgScore * hitMult + healScore) / cdDiv;
}

export function autoEquipBestSkills(state: GameState): {
  nextState: GameState;
  changed: boolean;
} {
  const unlockedLight = SKILLS.filter(
    (s) =>
      s.origin === 'Light' &&
      s.classType === state.heroClass &&
      state.unlockedSkills.includes(s.id)
  );

  const rankedElem = unlockedLight
    .filter((s) => !s.isUltimate)
    .sort((a, b) => {
      const scoreB = getSkillCombatScore(
        b,
        state.skillLevels?.[b.id] ?? 1,
        state.skillRarities?.[b.id] ?? 'common',
        state.skillStars?.[b.id] ?? 0
      );
      const scoreA = getSkillCombatScore(
        a,
        state.skillLevels?.[a.id] ?? 1,
        state.skillRarities?.[a.id] ?? 'common',
        state.skillStars?.[a.id] ?? 0
      );
      return scoreB - scoreA;
    });

  const bestElemIds = rankedElem.slice(0, 3).map((s) => s.id);
  const rankedUlt = unlockedLight
    .filter((s) => s.isUltimate)
    .sort((a, b) => {
      const scoreB = getSkillCombatScore(
        b,
        state.skillLevels?.[b.id] ?? 1,
        state.skillRarities?.[b.id] ?? 'common',
        state.skillStars?.[b.id] ?? 0
      );
      const scoreA = getSkillCombatScore(
        a,
        state.skillLevels?.[a.id] ?? 1,
        state.skillRarities?.[a.id] ?? 'common',
        state.skillStars?.[a.id] ?? 0
      );
      return scoreB - scoreA;
    });

  const bestUltId = rankedUlt[0]?.id ?? state.equippedUltimate;
  const elemSame =
    bestElemIds.length === state.equippedSkills.length &&
    bestElemIds.every((id, idx) => state.equippedSkills[idx] === id);
  const ultSame = bestUltId === state.equippedUltimate;

  if (elemSame && ultSame) {
    return { nextState: state, changed: false };
  }

  return {
    changed: true,
    nextState: {
      ...state,
      equippedSkills: bestElemIds,
      equippedUltimate: bestUltId,
    },
  };
}

/**
 * Slot upgrades apply to the Gear Slot itself (persisting across all gear swaps)
 * and consume scarce Ore (plus Refined Ore every 5th slot level).
 */
export function getSlotUpgradeCost(slotLevel: number): GearUpgradeCost {
  const nextLv = slotLevel + 1;
  const isMilestone5 = nextLv % 5 === 0;

  const gold = 30 + slotLevel * 25;
  const ore = Math.max(2, 1 + slotLevel * 2);
  const refinedOre = isMilestone5 ? Math.max(1, Math.floor(nextLv / 5)) : 0;

  return {
    gold,
    ore,
    refinedOre,
    astralOre: 0,
    isMilestone5,
  };
}

export function canAffordGearUpgrade(
  cost: GearUpgradeCost,
  materials: GameState['materials'],
  gold = Infinity
): boolean {
  return (
    gold >= cost.gold &&
    materials.ore >= cost.ore &&
    materials.refinedOre >= cost.refinedOre &&
    materials.astralOre >= cost.astralOre
  );
}

const CONTINENT_EXP_MULTIPLIERS = [1, 18, 280, 4200, 64000, 960000, 14400000];

export function getExpForNextLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  const rankTierIdx = Math.floor((safeLevel - 1) / 5);
  const continentIdx = Math.floor(rankTierIdx / 3);
  const subRankInContinent = rankTierIdx % 3;
  const posInContinent = (safeLevel - 1) % 15;

  const continentMult =
    continentIdx < CONTINENT_EXP_MULTIPLIERS.length
      ? CONTINENT_EXP_MULTIPLIERS[continentIdx]
      : CONTINENT_EXP_MULTIPLIERS[CONTINENT_EXP_MULTIPLIERS.length - 1] *
        Math.pow(15, continentIdx - (CONTINENT_EXP_MULTIPLIERS.length - 1));

  return Math.round(
    160 * continentMult * Math.pow(1.24, subRankInContinent) * Math.pow(1.18, posInContinent)
  );
}

export function computeHeroStats(state: GameState): ComputedStats {
  const cls = HERO_CLASSES[state.heroClass] ?? HERO_CLASSES.mage;
  const rank = RANK_TIERS[Math.min(state.rankIndex, RANK_TIERS.length - 1)];

  const famBonuses = computeFamiliarHeroBonuses(state, FAMILIARS);

  let rawAtk = 18 + (state.level - 1) * 20;
  let rawDef = 9 + (state.level - 1) * 10;
  let rawHp = 135 + (state.level - 1) * 100;
  let rawSpd = 38 + (state.level - 1) * 7.5;
  let subCritRate = 0;
  let subCritDmg = 0;
  let subLightGain = 0;

  (Object.keys(state.equipped) as EquipSlot[]).forEach((slot) => {
    const item = state.equipped[slot];
    if (!item) return;
    const slotLv = state.slotLevels?.[slot] ?? 1;
    const g = getGearStats(item, slotLv);
    const matchBonus = item.classVariant === state.heroClass ? 1.08 : 1;
    rawAtk += g.atk * matchBonus;
    rawDef += g.def * matchBonus;
    rawHp += g.hp * matchBonus;
    rawSpd += g.spd * matchBonus;
    item.substats?.forEach((sub) => {
      if (sub.id === 'critRate') subCritRate += sub.value;
      else if (sub.id === 'critDmg') subCritDmg += sub.value;
      else if (sub.id === 'lightGain') subLightGain += sub.value;
    });
  });

  const shrineCount = Math.min(3, state.activatedShrines?.length ?? 0);
  const shrineStatMult = 1 + shrineCount * 0.04;

  const famAtkMult = 1 + famBonuses.heroAtkPct / 100;
  const famDefMult = 1 + famBonuses.heroDefPct / 100;
  const famHpMult = 1 + famBonuses.heroHpPct / 100;
  const famSpdMult = 1 + famBonuses.heroSpdPct / 100;

  const atk = Math.round(rawAtk * cls.statWeights.atk * rank.bonusMult * shrineStatMult * famAtkMult);
  const def = Math.round(rawDef * cls.statWeights.def * rank.bonusMult * shrineStatMult * famDefMult);
  const maxHp = Math.round(rawHp * cls.statWeights.hp * rank.bonusMult * shrineStatMult * famHpMult);
  const spd = Math.round(rawSpd * cls.statWeights.spd * rank.bonusMult * shrineStatMult * famSpdMult);
  const critRate = Math.min(75, Math.round(cls.statWeights.crit + subCritRate + famBonuses.heroCritRate));
  const critDmg = 150 + Math.round(state.rankIndex * 3) + subCritDmg + famBonuses.heroCritDmg;
  const totalLightGain = subLightGain + famBonuses.heroLightGain;

  const critFactor = 1 + (critRate / 100) * ((critDmg - 100) / 100);
  const lightFactor = 1 + totalLightGain / 400;

  let skillPower = 0;
  const countedElem = state.equippedSkills.slice(0, 3);
  countedElem.forEach((id) => {
    const sk = SKILLS.find((s) => s.id === id && s.classType === state.heroClass && !s.isUltimate);
    if (!sk) return;
    const lv = Math.max(1, state.skillLevels?.[id] ?? 1);
    const rar = state.skillRarities?.[id] ?? 'common';
    const stars = state.skillStars?.[id] ?? 0;
    const mult = getSkillAscensionMultiplier(rar, stars) * (1 + (lv - 1) * 0.05);
    skillPower += Math.round(14 * Math.pow(mult, 2.9));
  });
  const ultSkill = SKILLS.find(
    (s) => s.id === state.equippedUltimate && s.classType === state.heroClass && s.isUltimate
  );
  if (ultSkill) {
    const lv = Math.max(1, state.skillLevels?.[ultSkill.id] ?? 1);
    const rar = state.skillRarities?.[ultSkill.id] ?? 'common';
    const stars = state.skillStars?.[ultSkill.id] ?? 0;
    const mult = getSkillAscensionMultiplier(rar, stars) * (1 + (lv - 1) * 0.05);
    skillPower += Math.round(22 * Math.pow(mult, 2.9));
  }

  const combatPower = Math.round(
    atk * 3.1 * critFactor * lightFactor +
      def * 2.4 +
      maxHp * 0.48 +
      spd * 1.8 +
      skillPower
  );

  return {
    atk,
    def,
    maxHp,
    spd,
    critRate,
    critDmg,
    lightGainBonus: totalLightGain,
    combatPower,
  };
}

export function getWorldBossStats(recommendedCp: number): {
  enemyHp: number;
  enemyAtk: number;
  bossBattleHp: number;
  bossBattleAtk: number;
} {
  const p = Math.min(1, Math.max(0, (recommendedCp - 1500) / 38500));
  const enemyHp = Math.max(180, Math.round(recommendedCp * (0.36 + p * 0.16)));
  const enemyAtk = Math.max(20, Math.round(recommendedCp * (0.044 + p * 0.014)));
  return {
    enemyHp,
    enemyAtk,
    bossBattleHp: Math.round(enemyHp * 2.45),
    bossBattleAtk: Math.round(enemyAtk * 1.36),
  };
}

export const MAX_HUB_UPGRADE_LEVEL = 5;

export type UpgradeableHubTier = 'capital' | 'city' | 'settlement';

export function isUpgradeableHubTier(tier: string): tier is UpgradeableHubTier {
  return tier === 'capital' || tier === 'city' || tier === 'settlement';
}

export function isHubConquered(
  settlementId: string,
  tier: string,
  state: Pick<GameState, 'liberatedNodes' | 'reclaimedContinents'>
): boolean {
  if (!isUpgradeableHubTier(tier)) return false;
  if (state.reclaimedContinents.includes('water')) return true;
  if (settlementId === 'valenport') {
    return state.liberatedNodes.includes('valenport_prologue');
  }
  return state.liberatedNodes.includes(settlementId);
}

export const MAX_MATERIAL_SWEEPS_PER_DAY = 3;

export function getTodayDayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function isPrologueCleared(state: Pick<GameState, 'highestStage'>): boolean {
  return (state.highestStage ?? 1) >= 18;
}

/**
 * Intentionally very small fixed passive income per conquered hub (since many exist across continents).
 */
export function getHubWagonRates(
  tier: UpgradeableHubTier,
  level: number
): { goldPerMin: number; expPerMin: number } {
  const lv = Math.max(1, Math.min(MAX_HUB_UPGRADE_LEVEL, Math.round(level)));
  if (tier === 'capital') {
    return { goldPerMin: lv * 2, expPerMin: 1 + lv * 2 };
  }
  if (tier === 'city') {
    return { goldPerMin: lv * 2, expPerMin: lv * 2 };
  }
  return { goldPerMin: lv, expPerMin: lv };
}

export function getHubUpgradeCost(
  tier: UpgradeableHubTier,
  currentLevel: number
): { gold: number; wood: number; stone: number } {
  const lv = Math.max(1, Math.round(currentLevel));
  if (tier === 'settlement') {
    return { gold: 55 * lv, wood: 2 * lv, stone: 2 * lv };
  }
  return { gold: 85 * lv, wood: 3 * lv, stone: 3 * lv };
}

export interface ConqueredHubSummary {
  id: string;
  name: string;
  tier: UpgradeableHubTier;
  level: number;
  goldPerMin: number;
  expPerMin: number;
  isCaptured?: boolean;
  nextCost: { gold: number; wood: number; stone: number } | null;
}

export interface WagonIncomeSummary {
  elapsedMinutes: number;
  effectiveMinutes: number;
  baseGoldPerMin: number;
  baseExpPerMin: number;
  territoryGoldPerMin: number;
  territoryExpPerMin: number;
  totalGoldPerMin: number;
  totalExpPerMin: number;
  pendingGold: number;
  pendingExp: number;
  pendingOre: number;
  pendingEssence: number;
  pendingShards: number;
  conqueredHubs: ConqueredHubSummary[];
}

export function getWagonIncomeSummary(
  state: GameState,
  nowMs = Date.now()
): WagonIncomeSummary {
  const elapsedSec = Math.max(
    0,
    Math.min(8 * 3600, Math.floor((nowMs - state.lastIdleCollectAt) / 1000))
  );
  const elapsedMinutes = elapsedSec / 60;
  const effectiveMinutes = elapsedMinutes;
  const baseGoldPerMin = 2 + state.highestStage * 2;
  const baseExpPerMin = 3 + state.highestStage * 2;

  let territoryGoldPerMin = 0;
  let territoryExpPerMin = 0;
  const conqueredHubs: ConqueredHubSummary[] = [];

  for (const continent of CONTINENTS) {
    for (const hub of continent.settlements ?? []) {
      if (!isUpgradeableHubTier(hub.tier)) continue;
      if (!isHubConquered(hub.id, hub.tier, state)) continue;
      const isCaptured = state.townThreats?.[hub.id]?.status === 'captured';
      const level = Math.max(
        1,
        Math.min(MAX_HUB_UPGRADE_LEVEL, state.settlementLevels?.[hub.id] ?? 1)
      );
      const rates = getHubWagonRates(hub.tier, level);
      if (!isCaptured) {
        territoryGoldPerMin += rates.goldPerMin;
        territoryExpPerMin += rates.expPerMin;
      }
      conqueredHubs.push({
        id: hub.id,
        name: hub.name,
        tier: hub.tier,
        level,
        goldPerMin: isCaptured ? 0 : rates.goldPerMin,
        expPerMin: isCaptured ? 0 : rates.expPerMin,
        isCaptured,
        nextCost:
          level < MAX_HUB_UPGRADE_LEVEL ? getHubUpgradeCost(hub.tier, level) : null,
      });
    }
  }

  const totalGoldPerMin = baseGoldPerMin + territoryGoldPerMin;
  const totalExpPerMin = baseExpPerMin + territoryExpPerMin;

  return {
    elapsedMinutes,
    effectiveMinutes,
    baseGoldPerMin,
    baseExpPerMin,
    territoryGoldPerMin,
    territoryExpPerMin,
    totalGoldPerMin,
    totalExpPerMin,
    pendingGold: Math.floor(effectiveMinutes * totalGoldPerMin),
    pendingExp: Math.floor(effectiveMinutes * totalExpPerMin),
    pendingOre: Math.min(5, Math.floor(elapsedSec / 600)),
    pendingEssence: Math.min(5, Math.floor(elapsedSec / 720)),
    pendingShards: Math.min(2, Math.floor(elapsedSec / 3600)),
    conqueredHubs,
  };
}

export function createInitialState(): GameState {
  const initialClass: HeroClassId = 'mage';
  const defaults = getDefaultSkillsForClass(initialClass);

  return {
    heroName: 'Aiden',
    heroClass: initialClass,
    level: 1,
    exp: 0,
    rankIndex: 0,
    gold: 40,
    starShards: 10,
    prayerSeals: 1,
    skillEssence: 4,
    prayersToday: 0,
    prayerPity: 0,
    prayerFocusClass: initialClass,
    energy: 300,
    classBadges: {
      swordsman: 0,
      mage: 0,
    },
    materials: {
      ore: 1,
      refinedOre: 0,
      astralOre: 0,
      wood: 0,
      stone: 0,
      seaGlass: 0,
      coralAmber: 0,
      abyssalPearl: 0,
      spiritDew: 0,
      soulFruit: 0,
    },
    settlementLevels: {},
    slotLevels: {
      weapon: 1,
      offhand: 1,
      helm: 1,
      armor: 1,
      boots: 1,
    },
    equipped: {
      weapon: null,
      offhand: null,
      helm: null,
      armor: null,
      boots: null,
    },
    inventory: [],
    equippedSkills: defaults.equippedSkills,
    equippedUltimate: defaults.equippedUltimate,
    skillLevels: {
      mg_fire_orb: 1,
      mg_light_ult: 1,
      sw_fire_edge: 1,
      sw_light_ult: 1,
    },
    skillShards: {},
    skillRarities: {
      mg_fire_orb: 'common',
      mg_light_ult: 'common',
      sw_fire_edge: 'common',
      sw_light_ult: 'common',
    },
    skillStars: {
      mg_fire_orb: 0,
      mg_light_ult: 0,
      sw_fire_edge: 0,
      sw_light_ult: 0,
    },
    unlockedSkills: [
      'mg_fire_orb',
      'mg_light_ult',
      'sw_fire_edge',
      'sw_light_ult',
    ],
    familiarUnlocked: false,
    activeFamiliarId: null,
    ownedFamiliars: {},
    familiarSkillTrees: {},
    outfitId: 'blossom_noble',
    currentStage: 1,
    highestStage: 1,
    currentContinentId: 'water',
    reclaimedContinents: [],
    activatedShrines: [],
    salvagedNodes: {},
    completedContracts: [],
    clearedOutposts: [],
    liberatedNodes: [],
    discoveredLore: [],
    smugglerUnlocked: false,
    armyReserve: {
      swordsman: 0,
      ranger: 0,
      mage: 0,
      cavalry: 0,
      assassin: 0,
    },
    townGarrisons: {},
    trainingQueue: [],
    townThreats: {},
    lastRaidRollAt: Date.now(),
    lastSavedAt: Date.now(),
    combatMode: 'turn_based',
    autoBattle: false,
    autoAdvance: true,
    soundEnabled: true,
    lastIdleCollectAt: Date.now(),
    claimedQuests: [],
    statsTracker: {
      kills: 0,
      enhances: 0,
      prayers: 0,
      bosses: 0,
    },
    codexGear: [],
    codexEnemies: [],
    rankTierVersion: 2,
    cathedralHighestFloor: 0,
    cathedralAutoClimb: false,
    cathedralKeys: 8,
    cathedralLastKeyAt: Date.now(),
    cathedralClaimedGoals: [],
    frostspireNormalCleared: false,
    frostspireHardCleared: false,
    frostspireCrests: 0,
    clearedMaterialDungeons: [],
    materialSweepsUsedToday: 0,
    materialSweepsDay: getTodayDayKey(),
    bountyHeat: 1,
    activeMercenaries: [],
    discoveredMercenaries: [],
    defeatedMercenaries: [],
    bribedMercenaries: {},
    mercAmbushGraceUntil: 0,
    trackedMercenaryId: null,
    orderClues: [],
    revealedOrderNodes: [],
    defeatedOrderNodes: [],
  };
}

