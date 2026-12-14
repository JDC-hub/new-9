import {
  EnemyArchetype,
  EnemyTier,
  EquipSlot,
  GearItem,
  HeroClassId,
  Rarity,
  SkillElement,
  StageDef,
} from '../types/game';
import {
  FROSTCROWN_HARD_STAGE,
  FROSTCROWN_TRIAL_STAGE,
  createGearItem,
} from './gameData';

export type DungeonDifficulty = 'normal' | 'hard';
export type DungeonRank = 'S' | 'A' | 'B' | 'C' | 'D';

export interface DungeonBuffTotals {
  atkPct: number;
  defPct: number;
  maxHpPct: number;
  critRate: number;
  critDmg: number;
  lightGainPct: number;
  bossDmgPct: number;
  postBattleHealPct: number;
}

export interface DungeonRelicDef {
  id: string;
  name: string;
  desc: string;
  tag: string;
  color: string;
  apply: (b: DungeonBuffTotals) => DungeonBuffTotals;
}

export interface DungeonEncounterUnit {
  name: string;
  tier: EnemyTier;
  archetype: EnemyArchetype;
  element: SkillElement | 'Chaos';
  hpMult: number;
  atkMult: number;
  isBossUnit?: boolean;
  isGeneralBoss?: boolean;
}

export interface DungeonEncounterWave {
  eventTag: string;
  isBossReward: boolean;
  isGeneralBoss?: boolean;
  units: DungeonEncounterUnit[];
}

export type DungeonNodeKind =
  | 'entry'
  | 'elite'
  | 'cache'
  | 'shrine'
  | 'gauntlet'
  | 'vault'
  | 'forge'
  | 'miniboss'
  | 'vanguard'
  | 'altar'
  | 'boss';

export interface DungeonNodeDef {
  id: string;
  stageNum: number; // 1..7
  lane: 'center' | 'top' | 'bottom';
  kind: DungeonNodeKind;
  title: string;
  subtitle: string;
  riskLabel: 'Standard' | 'High Risk' | 'Tactical' | '1st Mini-Boss' | '2nd Mini-Boss' | 'Final Boss';
  healPctOnEnter?: number;
  lightBonusOnEnter?: number;
  offersRelicChoice?: boolean;
  bonusGold: number;
  bonusEssence: number;
  bonusShards: number;
  waves: DungeonEncounterWave[];
  nextNodeIds: string[];
  recommendedBossDebuffPct?: number;
}

export interface DungeonRatingTierDef {
  rank: DungeonRank;
  minClearedStage: number;
  requirementLabel: string;
  title: string;
  color: string;
  borderColor: string;
  bgColor: string;
  legendaryChance: number; // 0..1
  epicChance: number;
  rareChance: number;
  sealChance: number;
  bonusGearChance: number;
  crests: number;
  resourceMult: number;
}

export const DUNGEON_RATING_TABLES: Record<DungeonDifficulty, DungeonRatingTierDef[]> = {
  normal: [
    {
      rank: 'S',
      minClearedStage: 7,
      requirementLabel: 'Full Clear (Final Boss)',
      title: 'Apex Spire Conqueror',
      color: '#FBBF24',
      borderColor: '#F59E0B',
      bgColor: '#2A1F0B',
      legendaryChance: 0.25,
      epicChance: 0.55,
      rareChance: 0.2,
      sealChance: 0.45,
      bonusGearChance: 0.35,
      crests: 2,
      resourceMult: 1.5,
    },
    {
      rank: 'A',
      minClearedStage: 6,
      requirementLabel: '2nd Mini-Boss (Stage 6)',
      title: 'Valiant Pathfinder',
      color: '#C084FC',
      borderColor: '#A855F7',
      bgColor: '#211330',
      legendaryChance: 0.15,
      epicChance: 0.5,
      rareChance: 0.35,
      sealChance: 0.35,
      bonusGearChance: 0.2,
      crests: 1,
      resourceMult: 1.25,
    },
    {
      rank: 'B',
      minClearedStage: 4,
      requirementLabel: '1st Mini-Boss (Stage 4)',
      title: 'Steady Delver',
      color: '#38BDF8',
      borderColor: '#0EA5E9',
      bgColor: '#0C2133',
      legendaryChance: 0.08,
      epicChance: 0.42,
      rareChance: 0.5,
      sealChance: 0.25,
      bonusGearChance: 0.1,
      crests: 1,
      resourceMult: 1.0,
    },
    {
      rank: 'C',
      minClearedStage: 3,
      requirementLabel: 'Inner Wing (Stage 3)',
      title: 'Cautious Raider',
      color: '#34D399',
      borderColor: '#10B981',
      bgColor: '#0B241C',
      legendaryChance: 0.03,
      epicChance: 0.3,
      rareChance: 0.67,
      sealChance: 0.15,
      bonusGearChance: 0,
      crests: 1,
      resourceMult: 0.85,
    },
    {
      rank: 'D',
      minClearedStage: 1,
      requirementLabel: 'Outer Gate (Stages 1–2)',
      title: 'Battered Survivor',
      color: '#94A3B8',
      borderColor: '#64748B',
      bgColor: '#171E2B',
      legendaryChance: 0.01,
      epicChance: 0.19,
      rareChance: 0.8,
      sealChance: 0.08,
      bonusGearChance: 0,
      crests: 1,
      resourceMult: 0.7,
    },
  ],
  hard: [
    {
      rank: 'S',
      minClearedStage: 7,
      requirementLabel: 'Full Clear (Final Boss)',
      title: 'Abyssal Sovereign',
      color: '#FBBF24',
      borderColor: '#F59E0B',
      bgColor: '#2A1F0B',
      legendaryChance: 0.6,
      epicChance: 0.35,
      rareChance: 0.05,
      sealChance: 0.75,
      bonusGearChance: 0.5,
      crests: 3,
      resourceMult: 1.6,
    },
    {
      rank: 'A',
      minClearedStage: 6,
      requirementLabel: '2nd Mini-Boss (Stage 6)',
      title: 'Rimebreaker Elite',
      color: '#E879F9',
      borderColor: '#D946EF',
      bgColor: '#2A1230',
      legendaryChance: 0.42,
      epicChance: 0.43,
      rareChance: 0.15,
      sealChance: 0.6,
      bonusGearChance: 0.3,
      crests: 2,
      resourceMult: 1.35,
    },
    {
      rank: 'B',
      minClearedStage: 4,
      requirementLabel: '1st Mini-Boss (Stage 4)',
      title: 'Spire Challenger',
      color: '#38BDF8',
      borderColor: '#0EA5E9',
      bgColor: '#0C2133',
      legendaryChance: 0.25,
      epicChance: 0.5,
      rareChance: 0.25,
      sealChance: 0.45,
      bonusGearChance: 0.15,
      crests: 2,
      resourceMult: 1.1,
    },
    {
      rank: 'C',
      minClearedStage: 3,
      requirementLabel: 'Inner Wing (Stage 3)',
      title: 'Enduring Vanguard',
      color: '#34D399',
      borderColor: '#10B981',
      bgColor: '#0B241C',
      legendaryChance: 0.12,
      epicChance: 0.48,
      rareChance: 0.4,
      sealChance: 0.3,
      bonusGearChance: 0,
      crests: 1,
      resourceMult: 0.9,
    },
    {
      rank: 'D',
      minClearedStage: 1,
      requirementLabel: 'Outer Gate (Stages 1–2)',
      title: 'Scarred Victor',
      color: '#94A3B8',
      borderColor: '#64748B',
      bgColor: '#171E2B',
      legendaryChance: 0.05,
      epicChance: 0.35,
      rareChance: 0.6,
      sealChance: 0.15,
      bonusGearChance: 0,
      crests: 1,
      resourceMult: 0.75,
    },
  ],
};

export const INITIAL_DUNGEON_BUFFS: DungeonBuffTotals = {
  atkPct: 0,
  defPct: 0,
  maxHpPct: 0,
  critRate: 0,
  critDmg: 0,
  lightGainPct: 0,
  bossDmgPct: 0,
  postBattleHealPct: 0,
};

export const DUNGEON_RELICS: DungeonRelicDef[] = [
  {
    id: 'shatter_edge',
    name: 'Shatter Edge',
    desc: '+18% Hero ATK for the rest of this dungeon run.',
    tag: 'Offense',
    color: '#F97316',
    apply: (b) => ({ ...b, atkPct: b.atkPct + 18 }),
  },
  {
    id: 'solar_prism',
    name: 'Solar Prism',
    desc: '+12% Crit Rate and +25% Crit DMG.',
    tag: 'Precision',
    color: '#FBBF24',
    apply: (b) => ({ ...b, critRate: b.critRate + 12, critDmg: b.critDmg + 25 }),
  },
  {
    id: 'glacial_ward',
    name: 'Glacial Ward',
    desc: '+22% DEF and +18% Max HP.',
    tag: 'Defense',
    color: '#38BDF8',
    apply: (b) => ({ ...b, defPct: b.defPct + 22, maxHpPct: b.maxHpPct + 18 }),
  },
  {
    id: 'luminous_core',
    name: 'Luminous Core',
    desc: '+40% Light Charge gain on Strikes, Skills & Guard.',
    tag: 'Ultimate',
    color: '#FACC15',
    apply: (b) => ({ ...b, lightGainPct: b.lightGainPct + 40 }),
  },
  {
    id: 'bossbane_sigil',
    name: 'Bossbane Sigil',
    desc: '+28% Damage dealt against Mini-Bosses and Bosses.',
    tag: 'Slayer',
    color: '#F43F5E',
    apply: (b) => ({ ...b, bossDmgPct: b.bossDmgPct + 28 }),
  },
  {
    id: 'vampiric_rune',
    name: 'Vitality Conduit',
    desc: 'Recover +14% Max HP after clearing each stage.',
    tag: 'Sustain',
    color: '#34D399',
    apply: (b) => ({ ...b, postBattleHealPct: b.postBattleHealPct + 14 }),
  },
];

export function getDungeonBaseStage(difficulty: DungeonDifficulty): StageDef {
  return difficulty === 'hard' ? FROSTCROWN_HARD_STAGE : FROSTCROWN_TRIAL_STAGE;
}

export function createDungeonRunNodes(difficulty: DungeonDifficulty): DungeonNodeDef[] {
  const base = getDungeonBaseStage(difficulty);
  const isHard = difficulty === 'hard';
  const mainEl: SkillElement | 'Chaos' = isHard ? 'Chaos' : 'Void';
  const secEl: SkillElement | 'Chaos' = 'Void';

  const regName = 'Rime-Bound Sentinel';
  const storyRegA = 'Frostveil Sentry';
  const storyRegB = 'Fjord Hollow-Shade';
  const eliteName = 'Frostveil Spellblade';
  const dungeonElite = 'Rime-Forged Sentinel';
  const firstMiniName = 'Rime-Shade Brute';
  const secondMiniNameA = 'Bridgebreaker Orc';
  const secondMiniNameB = 'Rime-Tide Executioner';
  const bossName = base.bossName;

  return [
    // STAGE 1 — ENTRY (Branches into 3 paths!)
    {
      id: 'n1_entry',
      stageNum: 1,
      lane: 'center',
      kind: 'entry',
      title: 'Spire Outer Gate',
      subtitle: 'Breach the outer Frostcrown sentry line.',
      riskLabel: 'Standard',
      bonusGold: isHard ? 90 : 50,
      bonusEssence: isHard ? 3 : 2,
      bonusShards: 1,
      nextNodeIds: ['n2_elite', 'n2_cache', 'n2_shrine'],
      waves: [
        {
          eventTag: 'Gate Sentries',
          isBossReward: false,
          units: [
            { name: regName, tier: 'regular', archetype: 'rime', element: secEl, hpMult: 0.42, atkMult: 0.46 },
            { name: storyRegA, tier: 'regular', archetype: 'rime', element: secEl, hpMult: 0.36, atkMult: 0.42 },
            { name: storyRegB, tier: 'regular', archetype: 'thrall', element: 'Shadow', hpMult: 0.38, atkMult: 0.44 },
          ],
        },
        {
          eventTag: 'Gatekeeper Elite',
          isBossReward: false,
          units: [
            { name: eliteName, tier: 'elite', archetype: 'rime', element: mainEl, hpMult: 0.72, atkMult: 0.74 },
            { name: regName, tier: 'regular', archetype: 'rime', element: secEl, hpMult: 0.36, atkMult: 0.42 },
            { name: storyRegA, tier: 'regular', archetype: 'rime', element: secEl, hpMult: 0.34, atkMult: 0.4 },
          ],
        },
      ],
    },

    // STAGE 2 — 3-WAY PATHWAY CHOICE
    {
      id: 'n2_elite',
      stageNum: 2,
      lane: 'top',
      kind: 'elite',
      title: 'Rimeblade Ambush',
      subtitle: 'Elite squad · Relic Boon & extra Star Shards.',
      riskLabel: 'High Risk',
      offersRelicChoice: true,
      bonusGold: isHard ? 140 : 80,
      bonusEssence: isHard ? 5 : 3,
      bonusShards: 2,
      nextNodeIds: ['n3_gauntlet', 'n3_vault', 'n3_forge'],
      waves: [
        {
          eventTag: 'Rimeblade Vanguard',
          isBossReward: false,
          units: [
            { name: eliteName, tier: 'elite', archetype: 'rime', element: mainEl, hpMult: 0.78, atkMult: 0.76 },
            { name: storyRegA, tier: 'regular', archetype: 'rime', element: secEl, hpMult: 0.42, atkMult: 0.46 },
            { name: storyRegB, tier: 'regular', archetype: 'thrall', element: 'Shadow', hpMult: 0.36, atkMult: 0.44 },
          ],
        },
        {
          eventTag: 'Twin Spellblades',
          isBossReward: false,
          units: [
            { name: eliteName, tier: 'elite', archetype: 'rime', element: mainEl, hpMult: 0.84, atkMult: 0.8 },
            { name: dungeonElite, tier: 'elite', archetype: 'cenotaph', element: mainEl, hpMult: 0.76, atkMult: 0.76 },
            { name: regName, tier: 'regular', archetype: 'rime', element: secEl, hpMult: 0.36, atkMult: 0.44 },
          ],
        },
      ],
    },
    {
      id: 'n2_cache',
      stageNum: 2,
      lane: 'center',
      kind: 'cache',
      title: 'Glacial Supply Depot',
      subtitle: 'Balanced patrol · Extra Gold, Essence & +20% Light.',
      riskLabel: 'Standard',
      lightBonusOnEnter: 20,
      bonusGold: isHard ? 165 : 100,
      bonusEssence: isHard ? 6 : 4,
      bonusShards: 2,
      nextNodeIds: ['n3_gauntlet', 'n3_vault', 'n3_forge'],
      waves: [
        {
          eventTag: 'Depot Raiders',
          isBossReward: false,
          units: [
            { name: dungeonElite, tier: 'elite', archetype: 'cenotaph', element: mainEl, hpMult: 0.74, atkMult: 0.72 },
            { name: storyRegA, tier: 'regular', archetype: 'rime', element: secEl, hpMult: 0.4, atkMult: 0.44 },
            { name: regName, tier: 'regular', archetype: 'rime', element: secEl, hpMult: 0.36, atkMult: 0.42 },
          ],
        },
      ],
    },
    {
      id: 'n2_shrine',
      stageNum: 2,
      lane: 'bottom',
      kind: 'shrine',
      title: 'Frozen Wayshrine',
      subtitle: 'Shorter patrol · Heal 25% HP & choose Relic.',
      riskLabel: 'Tactical',
      healPctOnEnter: 25,
      offersRelicChoice: true,
      bonusGold: isHard ? 95 : 55,
      bonusEssence: isHard ? 3 : 2,
      bonusShards: 1,
      nextNodeIds: ['n3_gauntlet', 'n3_vault', 'n3_forge'],
      waves: [
        {
          eventTag: 'Shrine Wardens',
          isBossReward: false,
          units: [
            { name: dungeonElite, tier: 'elite', archetype: 'cenotaph', element: secEl, hpMult: 0.66, atkMult: 0.68 },
            { name: regName, tier: 'regular', archetype: 'rime', element: secEl, hpMult: 0.36, atkMult: 0.42 },
            { name: storyRegB, tier: 'regular', archetype: 'thrall', element: 'Shadow', hpMult: 0.34, atkMult: 0.4 },
          ],
        },
      ],
    },

    // STAGE 3 — 3-WAY PATHWAY CHOICE (Clear -> Rank C)
    {
      id: 'n3_gauntlet',
      stageNum: 3,
      lane: 'top',
      kind: 'gauntlet',
      title: 'Shattered Armory',
      subtitle: 'Heavy siege waves · High Essence & Shards.',
      riskLabel: 'High Risk',
      bonusGold: isHard ? 150 : 90,
      bonusEssence: isHard ? 6 : 4,
      bonusShards: 3,
      nextNodeIds: ['n4_miniboss'],
      waves: [
        {
          eventTag: 'Ironclad Line',
          isBossReward: false,
          units: [
            { name: dungeonElite, tier: 'elite', archetype: 'cenotaph', element: mainEl, hpMult: 0.85, atkMult: 0.78 },
            { name: 'Fordland Marauder', tier: 'regular', archetype: 'siege', element: 'Shadow', hpMult: 0.44, atkMult: 0.48 },
            { name: regName, tier: 'regular', archetype: 'rime', element: secEl, hpMult: 0.38, atkMult: 0.46 },
          ],
        },
        {
          eventTag: 'Armory Champions',
          isBossReward: false,
          units: [
            { name: 'Iron-Prow Enforcer', tier: 'elite', archetype: 'siege', element: 'Ash', hpMult: 0.9, atkMult: 0.84 },
            { name: eliteName, tier: 'elite', archetype: 'rime', element: secEl, hpMult: 0.72, atkMult: 0.76 },
            { name: regName, tier: 'regular', archetype: 'rime', element: secEl, hpMult: 0.38, atkMult: 0.46 },
          ],
        },
      ],
    },
    {
      id: 'n3_vault',
      stageNum: 3,
      lane: 'center',
      kind: 'vault',
      title: 'Frostbound Reliquary',
      subtitle: 'Claim a Relic Boon & +25% Light before 1st Mini-Boss.',
      riskLabel: 'Standard',
      lightBonusOnEnter: 25,
      offersRelicChoice: true,
      bonusGold: isHard ? 130 : 80,
      bonusEssence: isHard ? 5 : 3,
      bonusShards: 2,
      nextNodeIds: ['n4_miniboss'],
      waves: [
        {
          eventTag: 'Reliquary Guard',
          isBossReward: false,
          units: [
            { name: eliteName, tier: 'elite', archetype: 'rime', element: mainEl, hpMult: 0.8, atkMult: 0.76 },
            { name: dungeonElite, tier: 'elite', archetype: 'cenotaph', element: secEl, hpMult: 0.7, atkMult: 0.72 },
            { name: storyRegB, tier: 'regular', archetype: 'thrall', element: 'Shadow', hpMult: 0.36, atkMult: 0.42 },
          ],
        },
      ],
    },
    {
      id: 'n3_forge',
      stageNum: 3,
      lane: 'bottom',
      kind: 'forge',
      title: 'Rime-Touched Forge',
      subtitle: 'Heal 40% HP & gain +35% Light before 1st Mini-Boss.',
      riskLabel: 'Tactical',
      healPctOnEnter: 40,
      lightBonusOnEnter: 35,
      bonusGold: isHard ? 105 : 65,
      bonusEssence: isHard ? 4 : 2,
      bonusShards: 1,
      nextNodeIds: ['n4_miniboss'],
      waves: [
        {
          eventTag: 'Forge Construct',
          isBossReward: false,
          units: [
            { name: dungeonElite, tier: 'elite', archetype: 'cenotaph', element: secEl, hpMult: 0.76, atkMult: 0.72 },
            { name: regName, tier: 'regular', archetype: 'rime', element: secEl, hpMult: 0.38, atkMult: 0.44 },
          ],
        },
      ],
    },

    // STAGE 4 — 1ST MINI-BOSS (Clear -> Rank B, Branches into 3 paths!)
    {
      id: 'n4_miniboss',
      stageNum: 4,
      lane: 'center',
      kind: 'miniboss',
      title: firstMiniName,
      subtitle: '1st Mini-Boss · Clear for Rank B & Relic Boon.',
      riskLabel: '1st Mini-Boss',
      offersRelicChoice: true,
      bonusGold: isHard ? 240 : 140,
      bonusEssence: isHard ? 7 : 4,
      bonusShards: isHard ? 4 : 3,
      nextNodeIds: ['n5_abyss', 'n5_altar', 'n5_fountain'],
      waves: [
        {
          eventTag: 'Inner Keep Guard',
          isBossReward: false,
          units: [
            { name: eliteName, tier: 'elite', archetype: 'rime', element: mainEl, hpMult: 0.78, atkMult: 0.78 },
            { name: 'Fordland Marauder', tier: 'regular', archetype: 'siege', element: 'Shadow', hpMult: 0.42, atkMult: 0.48 },
            { name: storyRegB, tier: 'regular', archetype: 'thrall', element: 'Shadow', hpMult: 0.38, atkMult: 0.45 },
          ],
        },
        {
          eventTag: '1st Mini-Boss',
          isBossReward: true,
          units: [
            {
              name: firstMiniName,
              tier: 'miniboss',
              archetype: 'rime',
              element: mainEl,
              hpMult: isHard ? 2.05 : 1.88,
              atkMult: isHard ? 1.18 : 1.12,
              isBossUnit: true,
            },
            { name: eliteName, tier: 'elite', archetype: 'rime', element: mainEl, hpMult: 0.62, atkMult: 0.66 },
            { name: regName, tier: 'regular', archetype: 'rime', element: secEl, hpMult: 0.34, atkMult: 0.4 },
          ],
        },
      ],
    },

    // STAGE 5 — 3-WAY PATHWAY CHOICE
    {
      id: 'n5_abyss',
      stageNum: 5,
      lane: 'top',
      kind: 'gauntlet',
      title: 'Void-Touched Hall',
      subtitle: 'Fierce abyssal vanguard · Bonus Shards & Essence.',
      riskLabel: 'High Risk',
      bonusGold: isHard ? 175 : 105,
      bonusEssence: isHard ? 6 : 4,
      bonusShards: 3,
      nextNodeIds: ['n6_vanguard_mb', 'n6_sentinel_mb'],
      waves: [
        {
          eventTag: 'Void Choir',
          isBossReward: false,
          units: [
            { name: dungeonElite, tier: 'elite', archetype: 'cenotaph', element: mainEl, hpMult: 0.86, atkMult: 0.84 },
            { name: eliteName, tier: 'elite', archetype: 'rime', element: secEl, hpMult: 0.74, atkMult: 0.78 },
            { name: storyRegA, tier: 'regular', archetype: 'rime', element: secEl, hpMult: 0.4, atkMult: 0.46 },
          ],
        },
        {
          eventTag: 'Abyssal Phalanx',
          isBossReward: false,
          units: [
            { name: dungeonElite, tier: 'elite', archetype: 'cenotaph', element: mainEl, hpMult: 0.92, atkMult: 0.86 },
            { name: eliteName, tier: 'elite', archetype: 'rime', element: mainEl, hpMult: 0.78, atkMult: 0.8 },
            { name: regName, tier: 'regular', archetype: 'rime', element: secEl, hpMult: 0.4, atkMult: 0.48 },
          ],
        },
      ],
    },
    {
      id: 'n5_altar',
      stageNum: 5,
      lane: 'center',
      kind: 'altar',
      title: 'Altar of Valor',
      subtitle: 'Gain +40% Light & claim a Relic Boon.',
      riskLabel: 'Standard',
      lightBonusOnEnter: 40,
      offersRelicChoice: true,
      bonusGold: isHard ? 130 : 80,
      bonusEssence: isHard ? 5 : 3,
      bonusShards: 2,
      nextNodeIds: ['n6_vanguard_mb', 'n6_sentinel_mb'],
      waves: [
        {
          eventTag: 'Altar Sentinel',
          isBossReward: false,
          units: [
            { name: dungeonElite, tier: 'elite', archetype: 'cenotaph', element: secEl, hpMult: 0.78, atkMult: 0.74 },
            { name: eliteName, tier: 'elite', archetype: 'rime', element: mainEl, hpMult: 0.7, atkMult: 0.72 },
            { name: regName, tier: 'regular', archetype: 'rime', element: secEl, hpMult: 0.38, atkMult: 0.44 },
          ],
        },
      ],
    },
    {
      id: 'n5_fountain',
      stageNum: 5,
      lane: 'bottom',
      kind: 'shrine',
      title: 'Twilight Spring',
      subtitle: 'Restore 45% HP & +50% Light Charge.',
      riskLabel: 'Tactical',
      healPctOnEnter: 45,
      lightBonusOnEnter: 50,
      bonusGold: isHard ? 110 : 65,
      bonusEssence: isHard ? 4 : 2,
      bonusShards: 1,
      nextNodeIds: ['n6_vanguard_mb', 'n6_sentinel_mb'],
      waves: [
        {
          eventTag: 'Spring Spirit Pack',
          isBossReward: false,
          units: [
            { name: eliteName, tier: 'elite', archetype: 'rime', element: secEl, hpMult: 0.72, atkMult: 0.72 },
            { name: regName, tier: 'regular', archetype: 'rime', element: secEl, hpMult: 0.4, atkMult: 0.44 },
          ],
        },
      ],
    },

    // STAGE 6 — 2ND MINI-BOSS (2 Paths, Clear -> Rank A)
    {
      id: 'n6_vanguard_mb',
      stageNum: 6,
      lane: 'top',
      kind: 'miniboss',
      title: secondMiniNameA,
      subtitle: '2nd Mini-Boss · Clear for Rank A & Weaken Valkor (-12% HP).',
      riskLabel: '2nd Mini-Boss',
      recommendedBossDebuffPct: 12,
      bonusGold: isHard ? 210 : 125,
      bonusEssence: isHard ? 7 : 5,
      bonusShards: 3,
      nextNodeIds: ['n7_boss'],
      waves: [
        {
          eventTag: 'Summit Outer Shield',
          isBossReward: false,
          units: [
            { name: dungeonElite, tier: 'elite', archetype: 'cenotaph', element: mainEl, hpMult: 0.88, atkMult: 0.84 },
            { name: eliteName, tier: 'elite', archetype: 'rime', element: mainEl, hpMult: 0.78, atkMult: 0.8 },
            { name: storyRegA, tier: 'regular', archetype: 'rime', element: secEl, hpMult: 0.4, atkMult: 0.46 },
          ],
        },
        {
          eventTag: '2nd Mini-Boss',
          isBossReward: true,
          units: [
            {
              name: secondMiniNameA,
              tier: 'miniboss',
              archetype: 'siege',
              element: 'Ash',
              hpMult: isHard ? 2.15 : 1.96,
              atkMult: isHard ? 1.2 : 1.14,
              isBossUnit: true,
            },
            { name: dungeonElite, tier: 'elite', archetype: 'cenotaph', element: secEl, hpMult: 0.72, atkMult: 0.74 },
          ],
        },
      ],
    },
    {
      id: 'n6_sentinel_mb',
      stageNum: 6,
      lane: 'bottom',
      kind: 'miniboss',
      title: secondMiniNameB,
      subtitle: '2nd Mini-Boss · Clear for Rank A, Relic Boon & +30% Light.',
      riskLabel: '2nd Mini-Boss',
      lightBonusOnEnter: 30,
      offersRelicChoice: true,
      bonusGold: isHard ? 185 : 110,
      bonusEssence: isHard ? 6 : 4,
      bonusShards: 2,
      nextNodeIds: ['n7_boss'],
      waves: [
        {
          eventTag: 'Sanctum Gatekeepers',
          isBossReward: false,
          units: [
            { name: eliteName, tier: 'elite', archetype: 'rime', element: mainEl, hpMult: 0.82, atkMult: 0.78 },
            { name: regName, tier: 'regular', archetype: 'rime', element: secEl, hpMult: 0.42, atkMult: 0.46 },
          ],
        },
        {
          eventTag: '2nd Mini-Boss',
          isBossReward: true,
          units: [
            {
              name: secondMiniNameB,
              tier: 'miniboss',
              archetype: 'rime',
              element: mainEl,
              hpMult: isHard ? 2.08 : 1.9,
              atkMult: isHard ? 1.18 : 1.12,
              isBossUnit: true,
            },
            { name: eliteName, tier: 'elite', archetype: 'rime', element: secEl, hpMult: 0.68, atkMult: 0.7 },
          ],
        },
      ],
    },

    // STAGE 7 — FINAL STAGE (FULL CLEAR -> Rank S)
    {
      id: 'n7_boss',
      stageNum: 7,
      lane: 'center',
      kind: 'boss',
      title: bossName,
      subtitle: 'Final Boss · Full Clear guarantees S-Rank.',
      riskLabel: 'Final Boss',
      bonusGold: isHard ? 260 : 150,
      bonusEssence: isHard ? 8 : 5,
      bonusShards: isHard ? 5 : 3,
      nextNodeIds: [],
      waves: [
        {
          eventTag: 'Throne Retinue',
          isBossReward: false,
          units: [
            { name: eliteName, tier: 'elite', archetype: 'rime', element: mainEl, hpMult: 0.82, atkMult: 0.8 },
            { name: storyRegA, tier: 'regular', archetype: 'rime', element: secEl, hpMult: 0.42, atkMult: 0.48 },
            { name: regName, tier: 'regular', archetype: 'rime', element: secEl, hpMult: 0.4, atkMult: 0.46 },
          ],
        },
        {
          eventTag: 'Final Spire Boss',
          isBossReward: true,
          isGeneralBoss: true,
          units: [
            {
              name: bossName,
              tier: 'boss',
              archetype: base.bossArchetype ?? 'general',
              element: base.bossElement ?? mainEl,
              hpMult: isHard ? 2.48 : 2.28,
              atkMult: isHard ? 1.28 : 1.2,
              isBossUnit: true,
              isGeneralBoss: true,
            },
            { name: eliteName, tier: 'elite', archetype: 'rime', element: mainEl, hpMult: 0.68, atkMult: 0.7 },
            { name: regName, tier: 'regular', archetype: 'rime', element: secEl, hpMult: 0.36, atkMult: 0.44 },
          ],
        },
      ],
    },
  ];
}

export interface DungeonScoreBreakdown {
  clearedStages: number;
  maxClearedStageNum: number;
  milestoneLabel: string;
  rank: DungeonRank;
  ratingTier: DungeonRatingTierDef;
  elapsedSec: number;
  remainingHpPct: number;
  revives: number;
}

export function getDungeonRatingForStage(
  difficulty: DungeonDifficulty,
  maxClearedStageNum: number
): DungeonRatingTierDef {
  const table = DUNGEON_RATING_TABLES[difficulty];
  return (
    table.find((row) => maxClearedStageNum >= row.minClearedStage) ??
    table[table.length - 1]
  );
}

export function evaluateDungeonRank(params: {
  difficulty: DungeonDifficulty;
  clearedStages: number;
  maxClearedStageNum: number;
  elapsedSec: number;
  remainingHpPct: number;
  revives: number;
}): DungeonScoreBreakdown {
  const ratingTier = getDungeonRatingForStage(params.difficulty, params.maxClearedStageNum);
  return {
    clearedStages: params.clearedStages,
    maxClearedStageNum: params.maxClearedStageNum,
    milestoneLabel: ratingTier.requirementLabel,
    rank: ratingTier.rank,
    ratingTier,
    elapsedSec: params.elapsedSec,
    remainingHpPct: Math.round(params.remainingHpPct),
    revives: params.revives,
  };
}

export interface DungeonRolledRewards {
  gold: number;
  exp: number;
  shards: number;
  essence: number;
  ore: number;
  refinedOre: number;
  astralOre: number;
  stone: number;
  seals: number;
  crests: number;
  spiritDew: number;
  soulFruit: number;
  primaryGear: GearItem;
  bonusGear?: GearItem;
  breakdown: DungeonScoreBreakdown;
}

function rollGearByRatingTier(
  tierDef: DungeonRatingTierDef,
  heroClass: HeroClassId
): GearItem {
  const slots: EquipSlot[] = ['weapon', 'offhand', 'helm', 'armor', 'boots'];
  const slot = slots[Math.floor(Math.random() * slots.length)];
  const r = Math.random();
  let rarity: Rarity = 'rare';
  if (r < tierDef.legendaryChance) {
    rarity = 'legendary';
  } else if (r < tierDef.legendaryChance + tierDef.epicChance) {
    rarity = 'epic';
  } else {
    rarity = 'rare';
  }
  return createGearItem(slot, rarity, 1, heroClass, 1);
}

export function rollDungeonCompletionRewards(params: {
  difficulty: DungeonDifficulty;
  heroClass: HeroClassId;
  routeBonusGold: number;
  routeBonusEssence: number;
  routeBonusShards: number;
  breakdown: DungeonScoreBreakdown;
}): DungeonRolledRewards {
  const base = getDungeonBaseStage(params.difficulty);
  const t = params.breakdown.ratingTier;
  const clearRatio = Math.max(0.2, Math.min(1, params.breakdown.maxClearedStageNum / 7));
  const mult = t.resourceMult * clearRatio;

  const gold = Math.round(base.goldReward * 1.45 * mult + params.routeBonusGold);
  const exp = Math.round(base.expReward * 1.65 * mult);
  const shards = Math.max(
    1,
    Math.round(base.shardReward * 0.65 * mult + params.routeBonusShards)
  );
  const essence = Math.max(
    1,
    Math.round(8 * mult + params.routeBonusEssence)
  );
  const ore = Math.max(1, Math.round((params.difficulty === 'hard' ? 6 : 4) * mult));
  const refinedOre = Math.max(1, Math.round((params.difficulty === 'hard' ? 3 : 2) * mult));
  const astralOre =
    t.rank === 'S'
      ? params.difficulty === 'hard'
        ? 3
        : 2
      : t.rank === 'A' || params.difficulty === 'hard'
      ? 1
      : 0;
  const stone = Math.max(2, Math.round((base.stoneReward ?? 10) * mult));
  const seals = Math.random() < t.sealChance ? 1 : 0;
  const spiritDew = Math.max(1, Math.round((params.difficulty === 'hard' ? 5 : 3) * mult));
  const soulFruit =
    t.rank === 'S'
      ? params.difficulty === 'hard'
        ? 2
        : 1
      : t.rank === 'A' && params.difficulty === 'hard'
      ? 1
      : 0;

  const primaryGear = rollGearByRatingTier(t, params.heroClass);
  const bonusGear =
    t.bonusGearChance > 0 && Math.random() < t.bonusGearChance
      ? rollGearByRatingTier(t, params.heroClass)
      : undefined;

  return {
    gold,
    exp,
    shards,
    essence,
    ore,
    refinedOre,
    astralOre,
    stone,
    seals,
    crests: t.crests,
    spiritDew,
    soulFruit,
    primaryGear,
    bonusGear,
    breakdown: params.breakdown,
  };
}
