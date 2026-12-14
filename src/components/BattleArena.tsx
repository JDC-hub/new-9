import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Eye,
  FastForward,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
} from 'lucide-react';
import {
  BattleSpeed,
  CombatEffect,
  ComputedStats,
  EnemyArchetype,
  EnemyKitProfile,
  EnemySkillDef,
  EnemyTier,
  GameState,
  GearItem,
  SkillDef,
  SkillElement,
  StageDef,
} from '../types/game';
import {
  CHAPTER1_STORY_LOOT_TABLE,
  ENEMY_TIER_CONFIG,
  FAMILIARS,
  HERO_CLASSES,
  PELAGOS_PROMO_MATERIALS,
  PROLOGUE_STORY_LOOT_TABLE,
  PelagosPromoMaterialKey,
  SKILLS,
  STAGES,
  buildEnemyKitProfile,
  createGearItem,
  getChaosAgentForStage,
  getDefaultSkillsForClass,
  getElementMultiplier,
  getSkillScaling,
  isPrologueCleared,
  rollLootFromTable,
  rollStoryPromoMaterial,
} from '../data/gameData';
import { getCathedralFloorDef, rollCathedralGear } from '../data/cathedralData';
import { DungeonBuffTotals, DungeonEncounterWave } from '../data/dungeonData';
import { FamiliarCombatProfile, getFamiliarCombatProfile } from '../data/familiarData';
import { resolveBattleScene } from '../pixel/pixelBattleScenery';
import { formatCompact } from '../utils/format';
import { sound } from '../utils/sound';
import { EnemyInspectorModal, InspectableBattleEnemy } from './EnemyInspectorModal';
import { CombatEffectLogo, EnemySkillLogo } from './EnemyLogos';
import { EnemyTierTag, FamiliarSprite, HeroSprite, MonsterSprite } from './GameArt';
import { PixelBattleScenery } from './PixelBattleScenery';
import { SkillEmblem } from './SkillEmblem';
import { ActiveSkillVfx, SkillBattleVfx } from './SkillBattleVfx';

interface FloatingText {
  id: number;
  text: string;
  isCrit?: boolean;
  isHeal?: boolean;
  isWeak?: boolean;
  xOffset: number;
  yOffset: number;
  side: 'hero' | 'enemy';
  targetUid?: string;
}

interface EnemyIntentState {
  kind: 'strike' | 'heavy' | 'skill';
  skill?: EnemySkillDef;
}

interface EncounterUnitBlueprint {
  name: string;
  tier: EnemyTier;
  archetype: EnemyArchetype;
  element: SkillElement | 'Chaos';
  hpMult: number;
  atkMult: number;
  isBossUnit?: boolean;
  isChaosIntrusion?: boolean;
  isGeneralBoss?: boolean;
}

interface ActiveEncounterWave {
  eventTag: string;
  isBossReward: boolean;
  isChaosIntrusion?: boolean;
  isGeneralBoss?: boolean;
  units: EncounterUnitBlueprint[];
}

interface BattleEnemyUnit {
  uid: string;
  name: string;
  tier: EnemyTier;
  archetype: EnemyArchetype;
  element: SkillElement | 'Chaos';
  maxHp: number;
  hp: number;
  atkMult: number;
  maxArmor: number;
  armor: number;
  shieldElement?: SkillElement | 'Chaos';
  maxShield: number;
  shield: number;
  shieldReductionPct: number;
  kit: EnemyKitProfile;
  turnCount: number;
  isBossUnit: boolean;
  isChaosIntrusion?: boolean;
  isGeneralBoss?: boolean;
  effects: CombatEffect[];
  intent: EnemyIntentState;
  chaosTetherTriggered: boolean;
  permafrostTriggered: boolean;
  pos: { x: number; y: number };
  isHit: boolean;
  slashColor: string | null;
  attackPhase: 'idle' | 'windup' | 'lunge';
  attackGlowColor: string | null;
}

function pickNextIntentForUnit(
  tier: EnemyTier,
  kit: EnemyKitProfile
): EnemyIntentState {
  const pool = kit.skills;
  const skillChance =
    tier === 'overlord' || tier === 'continent_boss' || tier === 'boss'
      ? 0.85
      : tier === 'miniboss'
      ? 0.78
      : tier === 'elite'
      ? 0.68
      : 0.42;

  if (pool.length > 0 && Math.random() < skillChance) {
    // Weighted pick so Regular buffs/debuffs remain rare while higher tiers use them reliably
    const weighted: EnemySkillDef[] = [];
    pool.forEach((sk) => {
      const hasStatus = Boolean(sk.selfBuff || sk.applyDebuff);
      if (!hasStatus) {
        weighted.push(sk, sk, sk);
      } else {
        const procW = sk.applyDebuff ? kit.debuffProcChance : kit.buffProcChance;
        if (Math.random() < procW) {
          weighted.push(sk, sk);
        } else {
          weighted.push(sk);
        }
      }
    });
    const source = weighted.length > 0 ? weighted : pool;
    const picked = source[Math.floor(Math.random() * source.length)];
    return { kind: 'skill', skill: picked };
  }
  return { kind: tier !== 'regular' && Math.random() < 0.35 ? 'heavy' : 'strike' };
}

function getBlueprintFrontPriority(bp: EncounterUnitBlueprint): number {
  const tierRank =
    bp.tier === 'overlord'
      ? 60
      : bp.tier === 'continent_boss'
      ? 55
      : bp.tier === 'boss'
      ? 50
      : bp.tier === 'miniboss'
      ? 40
      : bp.tier === 'elite'
      ? 25
      : 10;
  const roleBonus =
    bp.archetype === 'general' ||
    bp.archetype === 'harbinger' ||
    bp.archetype === 'overlord'
      ? 8
      : bp.archetype === 'siege' || bp.archetype === 'beast'
      ? 5
      : 0;
  return tierRank + roleBonus;
}

function getUnitFrontPriority(unit: BattleEnemyUnit): number {
  const tierRank =
    unit.tier === 'overlord'
      ? 60
      : unit.tier === 'continent_boss'
      ? 55
      : unit.tier === 'boss'
      ? 50
      : unit.tier === 'miniboss'
      ? 40
      : unit.tier === 'elite'
      ? 25
      : 10;
  const roleBonus =
    unit.archetype === 'general' ||
    unit.archetype === 'harbinger' ||
    unit.archetype === 'overlord'
      ? 8
      : unit.archetype === 'siege' || unit.archetype === 'beast'
      ? 5
      : 0;
  return tierRank + roleBonus;
}

/**
 * Staggered Battle Formation:
 * - 1 enemy: center
 * - 2 enemies: staggered diagonal (1 front, 1 back)
 * - 3 enemies: 1 Front Line, 2 Back Line
 * - 4 enemies: 2 Front Line, 2 Back Line
 * - 5 enemies: 2 Front Line (max 2), 3 Back Line (max 3)
 */
function getActionSpawnPos(idx: number, total: number): { x: number; y: number } {
  if (total <= 1) return { x: 75, y: 54 };
  const presets: Record<number, Array<{ x: number; y: number }>> = {
    2: [
      { x: 67, y: 44 },
      { x: 80, y: 66 },
    ],
    3: [
      { x: 66, y: 54 },
      { x: 82, y: 34 },
      { x: 82, y: 74 },
    ],
    4: [
      { x: 65, y: 40 },
      { x: 66, y: 68 },
      { x: 82, y: 33 },
      { x: 83, y: 73 },
    ],
    5: [
      { x: 64, y: 41 },
      { x: 65, y: 67 },
      { x: 82, y: 28 },
      { x: 84, y: 52 },
      { x: 82, y: 76 },
    ],
  };
  const group = presets[Math.min(5, total)] ?? presets[5];
  return group[idx] ?? { x: 75, y: 54 };
}

function buildEncounterQueue(stage: StageDef, isTrialMode: boolean): ActiveEncounterWave[] {
  const baseName = stage.enemyName;
  const baseEl = stage.enemyElement ?? stage.element ?? 'Blight';
  const baseArch = stage.enemyArchetype ?? 'thrall';
  const eliteName = stage.eliteName ?? `${baseName} Specialist`;
  const eliteEl = stage.eliteElement ?? stage.element ?? 'Shadow';
  const eliteArch = stage.eliteArchetype ?? baseArch;

  const makeRegular = (index: number, hpMult = 0.28, atkMult = 0.36): EncounterUnitBlueprint => ({
    name: index % 2 === 0 ? baseName : `${baseName} Skirmisher`,
    tier: 'regular',
    archetype: index % 2 === 0 ? baseArch : 'corsair',
    element: baseEl,
    hpMult,
    atkMult,
  });

  const makeElite = (index: number, hpMult = 0.56, atkMult = 0.72): EncounterUnitBlueprint => ({
    name: index === 0 ? eliteName : `${eliteName} Guard`,
    tier: 'elite',
    archetype: eliteArch,
    element: eliteEl,
    hpMult,
    atkMult,
  });

  if (isTrialMode) {
    const resolvedTier: EnemyTier =
      stage.enemyTier ?? stage.bossTier ?? (stage.id >= 18 ? 'boss' : 'miniboss');

    if (resolvedTier === 'regular') {
      const patrolCount = 4;
      return [
        {
          eventTag: 'Patrol Squad',
          isBossReward: false,
          units: Array.from({ length: patrolCount }, (_, i) => makeRegular(i, 0.29, 0.42)),
        },
      ];
    }

    const bossHpMult =
      resolvedTier === 'continent_boss' || resolvedTier === 'overlord'
        ? 2.45
        : resolvedTier === 'boss'
        ? 2.15
        : resolvedTier === 'miniboss'
        ? 1.82
        : 1.15;
    const bossAtkMult =
      resolvedTier === 'continent_boss' || resolvedTier === 'overlord'
        ? 1.36
        : resolvedTier === 'boss'
        ? 1.28
        : resolvedTier === 'miniboss'
        ? 1.18
        : 1.04;
    const guardCount = 3;
    const bossArch = stage.bossArchetype ?? (stage.isGeneralBoss ? 'general' : baseArch);
    const bossEl = stage.bossElement ?? stage.element ?? 'Shadow';

    if (stage.isMultiWaveTrial) {
      return [
        {
          eventTag: 'HQ Outer Vanguard',
          isBossReward: false,
          units: Array.from({ length: 4 }, (_, i) => makeRegular(i, 0.28, 0.36)),
        },
        {
          eventTag: 'HQ Elite Guard',
          isBossReward: false,
          units: [
            {
              name: stage.minibossName ?? `${stage.enemyName} Commander`,
              tier: 'miniboss',
              archetype: eliteArch,
              element: bossEl,
              hpMult: 1.55,
              atkMult: 1.15,
              isBossUnit: true,
            },
            makeElite(0, 0.48, 0.56),
            ...Array.from({ length: 2 }, (_, i) => makeRegular(i, 0.25, 0.34)),
          ],
        },
        {
          eventTag: 'HQ Warlord Summit',
          isBossReward: true,
          isGeneralBoss: stage.isGeneralBoss,
          units: [
            {
              name: stage.bossName,
              tier: resolvedTier,
              archetype: bossArch,
              element: bossEl,
              hpMult: bossHpMult,
              atkMult: bossAtkMult,
              isBossUnit: true,
              isGeneralBoss: stage.isGeneralBoss,
            },
            makeElite(0, 0.52, 0.62),
            ...Array.from({ length: 2 }, (_, i) => makeRegular(i, 0.28, 0.36)),
          ],
        },
      ];
    }

    return [
      {
        eventTag:
          resolvedTier === 'continent_boss'
            ? 'Realm Harbinger'
            : resolvedTier === 'overlord'
            ? 'Overlord Threat'
            : stage.isGeneralBoss
            ? 'Darkness General'
            : 'Command Squad',
        isBossReward: resolvedTier !== 'elite',
        isGeneralBoss: stage.isGeneralBoss,
        units: [
          {
            name: stage.bossName,
            tier: resolvedTier,
            archetype: bossArch,
            element: bossEl,
            hpMult: bossHpMult,
            atkMult: bossAtkMult,
            isBossUnit: true,
            isGeneralBoss: stage.isGeneralBoss,
          },
          makeElite(0, 0.48, 0.56),
          ...Array.from({ length: guardCount - 1 }, (_, i) => makeRegular(i, 0.25, 0.34)),
        ],
      },
    ];
  }

  const preset = stage.wavePreset ?? 'standard';
  const earlyPrologue = stage.id <= 3;

  // WAVE 1 (Every level): Regular vanguard (3-5 enemies)
  const w1Count = earlyPrologue ? 3 : stage.id <= 12 ? 4 : Math.random() < 0.55 ? 5 : 4;
  const w1PerHp = Number((1.12 / w1Count).toFixed(2));
  const wave1: ActiveEncounterWave = {
    eventTag: 'Regular Vanguard',
    isBossReward: false,
    units: Array.from({ length: w1Count }, (_, i) =>
      makeRegular(i, w1PerHp, w1Count >= 5 ? 0.36 : w1Count === 4 ? 0.4 : 0.44)
    ),
  };

  // WAVE 2:
  // - city_end: Mini-Boss (+ escorts)
  // - standard / settlement_end: Elite + Regular mixed squad (or rare Chaos Rift Intrusion)
  let wave2: ActiveEncounterWave;
  if (preset === 'city_end') {
    const miniEscorts = 3;
    wave2 = {
      eventTag: 'Mini-Boss Guard',
      isBossReward: false,
      units: [
        {
          name: stage.minibossName ?? stage.bossName,
          tier: 'miniboss',
          archetype: stage.minibossArchetype ?? 'siege',
          element: stage.minibossElement ?? stage.element ?? 'Shadow',
          hpMult: 1.48,
          atkMult: 1.12,
          isBossUnit: true,
        },
        makeElite(0, 0.42, 0.5),
        ...Array.from({ length: miniEscorts - 1 }, (_, i) => makeRegular(i, 0.24, 0.32)),
      ],
    };
  } else if (stage.id >= 4 && Math.random() < 0.11) {
    const agent = getChaosAgentForStage(stage.id);
    wave2 = {
      eventTag: 'Chaos Rift Intrusion',
      isBossReward: true,
      isChaosIntrusion: true,
      units: [
        {
          name: agent.name,
          tier: agent.tier,
          archetype: agent.archetype,
          element: agent.element,
          hpMult: 1.32,
          atkMult: 1.1,
          isBossUnit: true,
          isChaosIntrusion: true,
        },
        {
          name: 'Chaos Rift-Thrall',
          tier: 'regular',
          archetype: 'thrall',
          element: 'Chaos',
          hpMult: 0.26,
          atkMult: 0.34,
        },
        {
          name: 'Chaos Rift-Corsair',
          tier: 'regular',
          archetype: 'corsair',
          element: 'Chaos',
          hpMult: 0.26,
          atkMult: 0.34,
        },
        {
          name: 'Chaos Rift-Thrall',
          tier: 'regular',
          archetype: 'thrall',
          element: 'Chaos',
          hpMult: 0.26,
          atkMult: 0.34,
        },
      ],
    };
  } else {
    const eliteCount = stage.id >= 18 ? 2 : 1;
    const totalW2 = earlyPrologue ? 4 : Math.random() < 0.5 ? 5 : 4;
    const regCount = Math.max(1, totalW2 - eliteCount);
    wave2 = {
      eventTag: 'Elite & Regular Mix',
      isBossReward: false,
      units: [
        ...Array.from({ length: eliteCount }, (_, i) =>
          makeElite(i, eliteCount === 2 ? 0.46 : 0.64, 0.62)
        ),
        ...Array.from({ length: regCount }, (_, i) => makeRegular(i, 0.24, 0.32)),
      ],
    };
  }

  // WAVE 3:
  let wave3: ActiveEncounterWave;
  if (preset === 'city_end') {
    const guards = stage.id >= 30 ? 4 : 3;
    wave3 = {
      eventTag: stage.isGeneralBoss ? 'Darkness General' : 'City Boss',
      isBossReward: true,
      isGeneralBoss: stage.isGeneralBoss,
      units: [
        {
          name: stage.bossName,
          tier: 'boss',
          archetype: stage.bossArchetype ?? (stage.isGeneralBoss ? 'general' : 'siege'),
          element: stage.bossElement ?? stage.element ?? 'Ash',
          hpMult: 1.98,
          atkMult: 1.24,
          isBossUnit: true,
          isGeneralBoss: stage.isGeneralBoss,
        },
        makeElite(0, 0.44, 0.5),
        ...Array.from({ length: guards - 1 }, (_, i) => makeRegular(i, 0.22, 0.3)),
      ],
    };
  } else if (preset === 'settlement_end') {
    const guards = stage.id >= 18 ? 3 : 2;
    wave3 = {
      eventTag: 'Mini-Boss',
      isBossReward: true,
      units: [
        {
          name: stage.minibossName ?? stage.bossName,
          tier: 'miniboss',
          archetype: stage.minibossArchetype ?? 'siege',
          element: stage.minibossElement ?? stage.element ?? 'Shadow',
          hpMult: 1.65,
          atkMult: 1.15,
          isBossUnit: true,
        },
        makeElite(0, 0.4, 0.48),
        ...Array.from({ length: guards - 1 }, (_, i) => makeRegular(i, 0.24, 0.32)),
      ],
    };
  } else {
    const eliteSquadCount = earlyPrologue ? 3 : stage.id >= 18 ? 4 : 3;
    wave3 = {
      eventTag: 'Elite Squadron',
      isBossReward: true,
      units: Array.from({ length: eliteSquadCount }, (_, i) =>
        makeElite(i, Number((1.36 / eliteSquadCount).toFixed(2)), eliteSquadCount >= 4 ? 0.56 : 0.64)
      ),
    };
  }

  return [wave1, wave2, wave3];
}

function buildWaveUnits(stage: StageDef, wave: ActiveEncounterWave): BattleEnemyUnit[] {
  const ordered = [...wave.units]
    .slice(0, 5)
    .sort((a, b) => getBlueprintFrontPriority(b) - getBlueprintFrontPriority(a));
  const total = ordered.length;
  return ordered.map((bp, idx) => {
    const maxHp = Math.max(18, Math.round(stage.enemyHp * bp.hpMult));
    const kit = buildEnemyKitProfile({
      name: bp.name,
      tier: bp.tier,
      archetype: bp.archetype,
      element: bp.element,
      stageId: stage.id,
      isGeneralBoss: bp.isGeneralBoss,
      locationId: stage.locationId,
      biome: stage.biome,
    });
    const maxArmor = kit.armorRatio > 0 ? Math.max(10, Math.round(maxHp * kit.armorRatio)) : 0;
    const maxShield =
      kit.shieldRatio && kit.shieldRatio > 0
        ? Math.max(10, Math.round(maxHp * kit.shieldRatio))
        : 0;

    return {
      uid: `en_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
      name: bp.name,
      tier: bp.tier,
      archetype: bp.archetype,
      element: bp.element,
      maxHp,
      hp: maxHp,
      atkMult: bp.atkMult,
      maxArmor,
      armor: maxArmor,
      shieldElement: kit.shieldElement,
      maxShield,
      shield: maxShield,
      shieldReductionPct: kit.shieldReductionPct ?? 65,
      kit,
      turnCount: 0,
      isBossUnit: Boolean(bp.isBossUnit),
      isChaosIntrusion: bp.isChaosIntrusion,
      isGeneralBoss: bp.isGeneralBoss,
      effects: [],
      intent: pickNextIntentForUnit(bp.tier, kit),
      chaosTetherTriggered: false,
      permafrostTriggered: false,
      pos: getActionSpawnPos(idx, total),
      isHit: false,
      slashColor: null,
      attackPhase: 'idle',
      attackGlowColor: null,
    };
  });
}

function upsertEffect(list: CombatEffect[], next: CombatEffect): CombatEffect[] {
  const existing = list.find((e) => e.id === next.id);
  if (existing) {
    return list.map((e) => (e.id === next.id ? { ...next, turns: Math.max(e.turns, next.turns) } : e));
  }
  return [...list.slice(-3), next];
}

function tickEffectsList(list: CombatEffect[]): CombatEffect[] {
  return list
    .map((e) => ({ ...e, turns: e.turns - 1 }))
    .filter((e) => e.turns > 0);
}

export interface DungeonRoomConfig {
  roomKey: string;
  roomLabel: string;
  waves: DungeonEncounterWave[];
  initialHeroHp: number;
  initialLightCharge: number;
  buffs: DungeonBuffTotals;
  bossHpScale?: number;
  onRoomVictory: (result: {
    remainingHp: number;
    remainingLight: number;
    turnsTaken: number;
    revived: boolean;
    defeatedNames: string[];
  }) => void;
  onRetreat: () => void;
}

interface BattleArenaProps {
  state: GameState;
  stats: ComputedStats;
  trialStage: StageDef | null;
  dungeonRoom?: DungeonRoomConfig | null;
  onExitTrial: () => void;
  onToggleAuto: () => void;
  onToggleAutoAdvance: () => void;
  onSetBattleSpeed: (speed: BattleSpeed) => void;
  onSelectStage: (stageId: number) => void;
  onVictoryRewards: (rewards: {
    gold: number;
    exp: number;
    shards: number;
    essence?: number;
    ore?: number;
    refinedOre?: number;
    wood?: number;
    stone?: number;
    astralOre?: number;
    seals?: number;
    spiritDew?: number;
    soulFruit?: number;
    promoMaterial?: { key: PelagosPromoMaterialKey; count: number };
    isBoss: boolean;
    stageClearedId?: number;
    cathedralFloorCleared?: number;
    frostspireDifficulty?: 'normal' | 'hard';
    frostspireCrests?: number;
    droppedGear?: GearItem;
    isTrial?: boolean;
    defeatedEnemyName?: string;
  }) => void;
  onBattleDefeat?: (info: {
    isMercenary: boolean;
    mercenaryId?: string;
    isAmbush?: boolean;
    enemyName: string;
  }) => {
    goldLost: number;
    oreLost: number;
    woodLost: number;
    stoneLost: number;
  } | null | void;
  onKillCount: () => void;
  onOpenDirectory?: () => void;
}

export const BattleArena: React.FC<BattleArenaProps> = ({
  state,
  stats,
  trialStage,
  dungeonRoom = null,
  onExitTrial,
  onToggleAuto,
  onToggleAutoAdvance,
  onSetBattleSpeed,
  onSelectStage,
  onVictoryRewards,
  onBattleDefeat,
  onKillCount,
  onOpenDirectory,
}) => {
  const activeStage: StageDef =
    trialStage ?? STAGES.find((s) => s.id === state.currentStage) ?? STAGES[0];
  const battleSpeed: BattleSpeed = state.battleSpeed ?? 1;
  const waitMs = useCallback(
    (baseMs: number) => Math.max(70, Math.round(baseMs / battleSpeed)),
    [battleSpeed]
  );

  const effectiveStats = useMemo<ComputedStats>(() => {
    if (!dungeonRoom) return stats;
    const b = dungeonRoom.buffs;
    return {
      ...stats,
      atk: Math.round(stats.atk * (1 + b.atkPct / 100)),
      def: Math.round(stats.def * (1 + b.defPct / 100)),
      maxHp: Math.round(stats.maxHp * (1 + b.maxHpPct / 100)),
      critRate: Math.min(95, stats.critRate + b.critRate),
      critDmg: stats.critDmg + b.critDmg,
      lightGainBonus: stats.lightGainBonus + b.lightGainPct,
    };
  }, [dungeonRoom, stats]);

  const buildDungeonWaves = useCallback(
    (room: DungeonRoomConfig): ActiveEncounterWave[] =>
      room.waves.map((w) => ({
        eventTag: w.eventTag,
        isBossReward: w.isBossReward,
        isGeneralBoss: w.isGeneralBoss,
        units: w.units.map((u) => ({
          ...u,
          hpMult:
            u.tier === 'boss' && room.bossHpScale
              ? Number((u.hpMult * room.bossHpScale).toFixed(2))
              : u.hpMult,
        })),
      })),
    []
  );

  const [encounterPlan, setEncounterPlan] = useState<ActiveEncounterWave[]>(() =>
    dungeonRoom
      ? buildDungeonWaves(dungeonRoom)
      : buildEncounterQueue(activeStage, Boolean(trialStage))
  );
  const [waveIdx, setWaveIdx] = useState<number>(0);

  const activeWave: ActiveEncounterWave = encounterPlan[waveIdx] ?? encounterPlan[0];
  const totalWaves = encounterPlan.length;
  const isFinalWave = waveIdx >= totalWaves - 1;

  const [enemies, setEnemies] = useState<BattleEnemyUnit[]>(() =>
    buildWaveUnits(activeStage, activeWave)
  );
  const [focusedUid, setFocusedUid] = useState<string | null>(null);
  const [inspectedUid, setInspectedUid] = useState<string | null>(null);

  const [heroHp, setHeroHp] = useState<number>(() =>
    dungeonRoom
      ? Math.max(1, Math.min(effectiveStats.maxHp, dungeonRoom.initialHeroHp))
      : effectiveStats.maxHp
  );
  const [cooldowns, setCooldowns] = useState<Record<string, number>>({});
  const [lightCharge, setLightCharge] = useState<number>(() =>
    dungeonRoom ? Math.max(0, Math.min(100, dungeonRoom.initialLightCharge)) : 0
  );
  const [guarding, setGuarding] = useState<boolean>(false);
  const [turnPhase, setTurnPhase] = useState<'hero' | 'enemy'>('hero');
  const [heroEffects, setHeroEffects] = useState<CombatEffect[]>([]);

  const [heroAction, setHeroAction] = useState<'idle' | 'windup' | 'attack' | 'hit'>('idle');
  const [heroGlowColor, setHeroGlowColor] = useState<string | null>(null);
  const [familiarCharge, setFamiliarCharge] = useState<number>(0);
  const [familiarAction, setFamiliarAction] = useState<'idle' | 'windup' | 'attack'>('idle');
  const [familiarCallout, setFamiliarCallout] = useState<{
    id: number;
    name: string;
    skillName: string;
    color: string;
    element: SkillElement;
  } | null>(null);
  const [isUltimateCast, setIsUltimateCast] = useState<boolean>(false);
  const [activeVfx, setActiveVfx] = useState<ActiveSkillVfx | null>(null);
  const [enemySlashVfx, setEnemySlashVfx] = useState<{ id: number; color: string } | null>(null);
  const [arenaShake, setArenaShake] = useState<'none' | 'hit' | 'ult'>('none');
  const [skillCallout, setSkillCallout] = useState<{ id: number; skill: SkillDef } | null>(null);
  const [enemyCallout, setEnemyCallout] = useState<{
    id: number;
    name: string;
    color: string;
    skill: EnemySkillDef;
  } | null>(null);
  const [ultCutIn, setUltCutIn] = useState<{ id: number; skill: SkillDef } | null>(null);
  const [popups, setPopups] = useState<FloatingText[]>([]);
  const [battleLog, setBattleLog] = useState<string>('Ready');
  const [defeated, setDefeated] = useState<boolean>(false);
  const [defeatLossSummary, setDefeatLossSummary] = useState<{
    goldLost: number;
    oreLost: number;
    woodLost: number;
    stoneLost: number;
  } | null>(null);
  const [stagePickerOpen, setStagePickerOpen] = useState<boolean>(false);

  const activeFamiliar = useMemo(
    () =>
      state.familiarUnlocked && state.activeFamiliarId
        ? FAMILIARS.find((f) => f.id === state.activeFamiliarId) ?? null
        : null,
    [state.activeFamiliarId, state.familiarUnlocked]
  );
  const activeFamiliarLevel = activeFamiliar
    ? Math.max(1, state.ownedFamiliars[activeFamiliar.id] ?? 1)
    : 0;
  const familiarProfile = useMemo(
    () =>
      activeFamiliar
        ? getFamiliarCombatProfile(
            activeFamiliar,
            activeFamiliarLevel,
            state.familiarSkillTrees,
            effectiveStats
          )
        : null,
    [activeFamiliar, activeFamiliarLevel, effectiveStats, state.familiarSkillTrees]
  );

  const defeatReportedRef = useRef(false);
  const popupCounter = useRef(1);
  const vfxCounter = useRef(1);
  const statsRef = useRef(effectiveStats);
  statsRef.current = effectiveStats;
  const familiarChargeRef = useRef(familiarCharge);
  familiarChargeRef.current = familiarCharge;
  const familiarProfileRef = useRef(familiarProfile);
  familiarProfileRef.current = familiarProfile;
  const heroHpRef = useRef(heroHp);
  heroHpRef.current = heroHp;
  const lightChargeRef = useRef(lightCharge);
  lightChargeRef.current = lightCharge;
  const roomTurnsRef = useRef(0);
  const roomRevivedRef = useRef(false);
  const roomDefeatedNamesRef = useRef<Set<string>>(new Set());
  const enemiesRef = useRef(enemies);
  enemiesRef.current = enemies;
  const focusedUidRef = useRef(focusedUid);
  focusedUidRef.current = focusedUid;
  const heroEffectsRef = useRef(heroEffects);
  heroEffectsRef.current = heroEffects;
  const victoryLockRef = useRef(false);
  const countedDeadRef = useRef<Set<string>>(new Set());

  const aliveEnemies = useMemo(() => enemies.filter((e) => e.hp > 0), [enemies]);

  const focusedEnemy = useMemo(() => {
    const matched = aliveEnemies.find((e) => e.uid === focusedUid);
    return matched ?? aliveEnemies[0] ?? enemies[0];
  }, [aliveEnemies, enemies, focusedUid]);

  const leadAttacker = useMemo(() => {
    if (aliveEnemies.length === 0) return enemies[0];
    return [...aliveEnemies].sort(
      (a, b) => ENEMY_TIER_CONFIG[b.tier].rank - ENEMY_TIER_CONFIG[a.tier].rank
    )[0];
  }, [aliveEnemies, enemies]);

  const sceneInfo = useMemo(
    () =>
      resolveBattleScene({
        continentId: activeStage.continentId ?? 'water',
        locationId: activeStage.locationId,
        biome: activeStage.biome,
        stageName: activeStage.name,
        isChaosEncounter:
          Boolean(activeWave.isChaosIntrusion) ||
          enemies.some((e) => e.tier === 'overlord' || e.isChaosIntrusion),
        isHarbinger: enemies.some((e) => e.tier === 'continent_boss'),
      }),
    [activeStage.biome, activeStage.continentId, activeStage.locationId, activeStage.name, activeWave.isChaosIntrusion, enemies]
  );

  const activeLoadout = useMemo(() => {
    const fallback = getDefaultSkillsForClass(state.heroClass);
    const elemSkills = state.equippedSkills
      .map((id) =>
        SKILLS.find((s) => s.id === id && s.classType === state.heroClass && !s.isUltimate)
      )
      .filter((s): s is SkillDef => Boolean(s))
      .slice(0, 3);
    const resolvedElems =
      elemSkills.length > 0
        ? elemSkills
        : fallback.equippedSkills
            .map((id) => SKILLS.find((s) => s.id === id))
            .filter((s): s is SkillDef => Boolean(s));
    const ult =
      SKILLS.find((s) => s.id === state.equippedUltimate && s.classType === state.heroClass) ??
      SKILLS.find((s) => s.id === fallback.equippedUltimate)!;
    return { elemSkills: resolvedElems, ult };
  }, [state.equippedSkills, state.equippedUltimate, state.heroClass]);

  const spawnWave = useCallback((stageObj: StageDef, wave: ActiveEncounterWave) => {
    const units = buildWaveUnits(stageObj, wave);
    victoryLockRef.current = false;
    countedDeadRef.current = new Set();
    setEnemies(units);
    setFocusedUid(units[0]?.uid ?? null);
    setTurnPhase('hero');
  }, []);

  const dungeonRoomKey = dungeonRoom?.roomKey ?? null;

  useEffect(() => {
    const plan = dungeonRoom
      ? buildDungeonWaves(dungeonRoom)
      : buildEncounterQueue(activeStage, Boolean(trialStage));
    setEncounterPlan(plan);
    setWaveIdx(0);
    roomTurnsRef.current = 0;
    roomRevivedRef.current = false;
    roomDefeatedNamesRef.current = new Set();
    setHeroHp(
      dungeonRoom
        ? Math.max(1, Math.min(statsRef.current.maxHp, dungeonRoom.initialHeroHp))
        : statsRef.current.maxHp
    );
    setDefeated(false);
    setDefeatLossSummary(null);
    defeatReportedRef.current = false;
    setCooldowns({});
    setLightCharge(
      dungeonRoom ? Math.max(0, Math.min(100, dungeonRoom.initialLightCharge)) : 0
    );
    setGuarding(false);
    setHeroEffects([]);
    setFamiliarCharge(0);
    familiarChargeRef.current = 0;
    setFamiliarAction('idle');
    spawnWave(activeStage, plan[0]);
    setBattleLog(
      dungeonRoom
        ? dungeonRoom.roomLabel
        : trialStage
        ? `${trialStage.bossName}`
        : `${activeStage.code} · ${activeStage.name}`
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeStage, trialStage, dungeonRoomKey, spawnWave]);

  useEffect(() => {
    if (!defeated || defeatReportedRef.current) return;
    defeatReportedRef.current = true;
    if (onBattleDefeat) {
      const loss = onBattleDefeat({
        isMercenary: Boolean(activeStage.mercenaryId),
        mercenaryId: activeStage.mercenaryId,
        isAmbush: Boolean(activeStage.isMercenaryAmbush),
        enemyName: activeStage.bossName || activeStage.enemyName,
      });
      if (loss) {
        setDefeatLossSummary(loss);
      }
    }
  }, [
    activeStage.bossName,
    activeStage.enemyName,
    activeStage.isMercenaryAmbush,
    activeStage.mercenaryId,
    defeated,
    onBattleDefeat,
  ]);

  useEffect(() => {
    setHeroHp((prev) => Math.min(prev, effectiveStats.maxHp));
  }, [effectiveStats.maxHp]);

  const addPopup = useCallback(
    (
      text: string,
      side: 'hero' | 'enemy',
      isCrit = false,
      isHeal = false,
      isWeak = false,
      xOffset?: number,
      yOffset?: number,
      targetUid?: string
    ) => {
      const id = popupCounter.current++;
      const resolvedX = xOffset ?? Math.round((Math.random() - 0.5) * 18);
      const resolvedY = yOffset ?? Math.round((Math.random() - 0.5) * 8);
      setPopups((prev) => [
        ...prev.slice(-14),
        { id, text, side, isCrit, isHeal, isWeak, xOffset: resolvedX, yOffset: resolvedY, targetUid },
      ]);
      window.setTimeout(() => {
        setPopups((prev) => prev.filter((p) => p.id !== id));
      }, 860);
    },
    []
  );

  const rollLootDrop = useCallback(
    (isBoss: boolean): GearItem | undefined => {
      const prologueCleared = isPrologueCleared(state);

      if (activeStage.cathedralFloor) {
        return (
          rollCathedralGear(activeStage.cathedralFloor, state.heroClass, false, prologueCleared) ??
          undefined
        );
      }
      const slots = ['weapon', 'offhand', 'helm', 'armor', 'boots'] as const;
      const slot = slots[Math.floor(Math.random() * slots.length)];

      // Frostspire Spire: Normal (10% Legendary) & Hard (25% Legendary), gated to Chapter 1
      if (trialStage?.legendaryDropChance !== undefined) {
        if (!prologueCleared) {
          return rollLootFromTable(PROLOGUE_STORY_LOOT_TABLE, slot, 1, state.heroClass, 0);
        }
        if (Math.random() < trialStage.legendaryDropChance) {
          return createGearItem(slot, 'legendary', 1, state.heroClass, 1);
        }
        return rollLootFromTable(['rare', 'epic'], slot, 1, state.heroClass, 1);
      }

      const chance = trialStage ? 0.55 : isBoss ? 0.35 : 0.1;
      if (Math.random() > chance) return undefined;

      // Story & random fights NEVER drop the chapter's final rarity:
      // Prologue (Stages 1-17, or any trial before clearing Stage 17): T0 Common / Uncommon only
      // Chapter 1 (Stage 18+ after Prologue is cleared): T1 Common / Uncommon / Rare / Epic only
      const isChapter1 = trialStage
        ? prologueCleared &&
          activeStage.id !== 17 &&
          activeStage.code !== 'PRLG' &&
          activeStage.liberateOnClearId !== 'valenport_prologue' &&
          activeStage.recommendedCp >= 2900
        : prologueCleared && activeStage.id >= 18;
      const table = isChapter1 ? CHAPTER1_STORY_LOOT_TABLE : PROLOGUE_STORY_LOOT_TABLE;
      const tier = isChapter1 ? 1 : 0;
      return rollLootFromTable(table, slot, 1, state.heroClass, tier);
    },
    [
      activeStage.cathedralFloor,
      activeStage.id,
      activeStage.recommendedCp,
      state.heroClass,
      state.highestStage,
      trialStage,
    ]
  );

  const handleWaveCleared = useCallback(() => {
    if (victoryLockRef.current) return;
    victoryLockRef.current = true;

    const unitCount = enemiesRef.current.length;
    const packBonus = 1 + Math.min(0.22, Math.max(0, unitCount - 1) * 0.05);
    const isBossClear = Boolean(trialStage) || isFinalWave;
    const isChaosBonus = Boolean(activeWave.isChaosIntrusion);
    const hasElite = enemiesRef.current.some((e) => e.tier === 'elite');
    const bossEnemy = enemiesRef.current.find((e) => e.isBossUnit) ?? enemiesRef.current[0];

    const cathedralDef = activeStage.cathedralFloor
      ? getCathedralFloorDef(activeStage.cathedralFloor)
      : null;

    const goldMult =
      (trialStage ? 1.8 : isBossClear ? 1.55 : isChaosBonus ? 1.25 : hasElite ? 0.9 : 0.65) *
      packBonus;
    const expMult =
      (trialStage ? 1.9 : isBossClear ? 1.55 : isChaosBonus ? 1.35 : hasElite ? 0.98 : 0.78) *
      packBonus;

    const gold = cathedralDef
      ? cathedralDef.goldReward
      : Math.round(activeStage.goldReward * goldMult);
    const exp = cathedralDef
      ? cathedralDef.expReward
      : Math.round(activeStage.expReward * expMult);
    const shards = cathedralDef
      ? cathedralDef.shardReward
      : isBossClear
      ? Math.max(1, Math.round(activeStage.shardReward * (trialStage ? 1.2 : 0.7)))
      : isChaosBonus
      ? 3
      : Math.random() < (hasElite ? 0.55 : 0.35)
      ? 1
      : 0;
    const essence = cathedralDef
      ? cathedralDef.essenceReward
      : isBossClear
      ? 2 + Math.ceil(activeStage.id * 0.7)
      : isChaosBonus
      ? 3
      : hasElite
      ? 1
      : Math.random() < 0.65
      ? 1
      : 0;
    const ore = cathedralDef
      ? cathedralDef.oreReward
      : isBossClear || isChaosBonus
      ? 1
      : Math.random() < 0.32
      ? 1
      : 0;
    const refinedOre = cathedralDef
      ? cathedralDef.refinedOreReward
      : (isBossClear || isChaosBonus) && activeStage.id >= 3 && Math.random() < 0.42
      ? 1
      : 0;
    const astralOre = cathedralDef
      ? cathedralDef.astralOreReward
      : trialStage?.dungeonDifficulty === 'hard'
      ? 2
      : trialStage?.dungeonDifficulty === 'normal'
      ? 1
      : 0;
    const seals =
      activeStage.sealReward !== undefined
        ? activeStage.sealReward
        : cathedralDef
        ? cathedralDef.sealReward
        : isBossClear
        ? trialStage
          ? Math.random() < (trialStage.dungeonDifficulty === 'hard' ? 0.55 : 0.25)
            ? 1
            : 0
          : Math.random() < (activeStage.id >= 4 ? 0.12 : 0.08)
          ? 1
          : 0
        : isChaosBonus && Math.random() < 0.22
        ? 1
        : 0;
    const droppedGear = rollLootDrop(isBossClear || isChaosBonus);
    const storyWood =
      !trialStage && isFinalWave
        ? activeStage.wavePreset === 'city_end' || activeStage.isGeneralBoss
          ? 2
          : 1
        : 0;
    const storyStone =
      !trialStage && isFinalWave
        ? activeStage.wavePreset === 'city_end' || activeStage.isGeneralBoss
          ? 2
          : 1
        : 0;
    const wood = (isBossClear ? activeStage.woodReward ?? 0 : 0) + storyWood;
    const stone = (isBossClear ? activeStage.stoneReward ?? 0 : 0) + storyStone;

    const prologueCleared = isPrologueCleared(state);
    let spiritDew = 0;
    let soulFruit = 0;
    if (cathedralDef) {
      spiritDew = cathedralDef.spiritDewReward;
      soulFruit = cathedralDef.soulFruitReward;
    } else if (!trialStage && activeStage.id >= 18) {
      if (isBossClear) {
        spiritDew =
          activeStage.wavePreset === 'city_end' || activeStage.isGeneralBoss ? 2 : 1;
        if (
          activeStage.wavePreset === 'city_end' ||
          activeStage.isGeneralBoss ||
          (activeStage.wavePreset === 'settlement_end' && Math.random() < 0.35)
        ) {
          soulFruit = 1;
        }
      } else if (isChaosBonus || (hasElite && Math.random() < 0.45)) {
        spiritDew = 1;
      }
    } else if (trialStage && prologueCleared) {
      if (trialStage.dungeonDifficulty === 'hard') {
        spiritDew = 3;
        soulFruit = 1;
      } else if (trialStage.dungeonDifficulty === 'normal') {
        spiritDew = 2;
        soulFruit = Math.random() < 0.35 ? 1 : 0;
      } else if (activeStage.id >= 91 && activeStage.id <= 96) {
        spiritDew = activeStage.recommendedCp >= 10000 ? 2 : 1;
        soulFruit = activeStage.recommendedCp >= 15000 && Math.random() < 0.3 ? 1 : 0;
      } else if (activeStage.id >= 18) {
        spiritDew = 2;
        soulFruit = Math.random() < 0.45 ? 1 : 0;
      }
    }

    const frostspireDifficulty = trialStage?.dungeonDifficulty;
    const frostspireCrests =
      frostspireDifficulty === 'hard' ? 2 : frostspireDifficulty === 'normal' ? 1 : 0;
    const promoMaterial = !trialStage
      ? rollStoryPromoMaterial(activeStage.id, isFinalWave, hasElite)
      : null;

    onVictoryRewards({
      gold,
      exp,
      shards,
      essence,
      ore,
      refinedOre,
      astralOre,
      wood,
      stone,
      seals,
      spiritDew,
      soulFruit,
      promoMaterial: promoMaterial ?? undefined,
      isBoss: isBossClear || bossEnemy?.tier === 'miniboss',
      stageClearedId: !trialStage && isFinalWave ? activeStage.id : undefined,
      cathedralFloorCleared: activeStage.cathedralFloor,
      frostspireDifficulty,
      frostspireCrests,
      droppedGear,
      isTrial: Boolean(trialStage),
      defeatedEnemyName: bossEnemy?.name,
    });

    const lootSummary = [
      `+${formatCompact(gold)}G`,
      wood > 0 ? `+${wood} Wood` : null,
      stone > 0 ? `+${stone} Stone` : null,
      ore > 0 ? `+${ore} Ore` : null,
      refinedOre > 0 ? `+${refinedOre} Ref` : null,
      astralOre > 0 ? `+${astralOre} Astral` : null,
      spiritDew > 0 ? `+${spiritDew} Dew` : null,
      soulFruit > 0 ? `+${soulFruit} Fruit` : null,
      promoMaterial
        ? `+${promoMaterial.count} ${PELAGOS_PROMO_MATERIALS[promoMaterial.key].name}`
        : null,
      `+${essence} Ess`,
      seals > 0 ? `+${seals} Seal` : null,
    ]
      .filter(Boolean)
      .join(' · ');

    setBattleLog(
      droppedGear
        ? `Drop: [T${droppedGear.tier}] ${droppedGear.name}${wood > 0 ? ` (+${wood}W/${stone}S)` : promoMaterial ? ` (+${promoMaterial.count} ${PELAGOS_PROMO_MATERIALS[promoMaterial.key].name})` : ore > 0 ? ` (+${ore} Ore)` : ''}`
        : lootSummary
    );

    enemiesRef.current.forEach((u) => roomDefeatedNamesRef.current.add(u.name));

    if (dungeonRoom) {
      if (!isFinalWave) {
        sound.playClick();
        const nextIdx = waveIdx + 1;
        setWaveIdx(nextIdx);
        spawnWave(activeStage, encounterPlan[nextIdx]);
        return;
      }
      sound.playUpgrade();
      const postHeal =
        dungeonRoom.buffs.postBattleHealPct > 0
          ? Math.round((statsRef.current.maxHp * dungeonRoom.buffs.postBattleHealPct) / 100)
          : 0;
      const finalHp = Math.min(
        statsRef.current.maxHp,
        Math.max(1, heroHpRef.current + postHeal)
      );
      dungeonRoom.onRoomVictory({
        remainingHp: finalHp,
        remainingLight: lightChargeRef.current,
        turnsTaken: roomTurnsRef.current,
        revived: roomRevivedRef.current,
        defeatedNames: Array.from(roomDefeatedNamesRef.current),
      });
      return;
    }

    if (trialStage) {
      sound.playUpgrade();
      if (
        activeStage.cathedralFloor &&
        state.cathedralAutoClimb &&
        activeStage.cathedralFloor < 100
      ) {
        return;
      }
      onExitTrial();
      return;
    }

    if (isFinalWave) {
      const nextStoryStage = STAGES.find((s) => s.id === activeStage.id + 1);
      const canAutoAdvanceNext =
        (state.autoAdvance ?? true) &&
        Boolean(nextStoryStage) &&
        state.level >= (nextStoryStage?.requiredHeroLevel ?? 1);
      if (canAutoAdvanceNext) {
        sound.playUpgrade();
        return;
      }
      const freshPlan = buildEncounterQueue(activeStage, false);
      setEncounterPlan(freshPlan);
      setWaveIdx(0);
      setHeroEffects([]);
      setHeroHp((hp) =>
        Math.min(statsRef.current.maxHp, hp + Math.round(statsRef.current.maxHp * 0.45))
      );
      spawnWave(activeStage, freshPlan[0]);
    } else {
      const nextIdx = waveIdx + 1;
      setWaveIdx(nextIdx);
      setHeroHp((hp) =>
        Math.min(statsRef.current.maxHp, hp + Math.round(statsRef.current.maxHp * 0.2))
      );
      spawnWave(activeStage, encounterPlan[nextIdx]);
    }
  }, [
    activeStage,
    activeWave.isChaosIntrusion,
    dungeonRoom,
    encounterPlan,
    isFinalWave,
    onExitTrial,
    onVictoryRewards,
    rollLootDrop,
    spawnWave,
    state.autoAdvance,
    state.cathedralAutoClimb,
    state.level,
    trialStage,
    waveIdx,
  ]);

  const computeHitAgainstUnit = (
    unit: BattleEnemyUnit,
    multiplier: number,
    flatBonus: number,
    element: SkillDef['element'] | undefined,
    isUltimate: boolean,
    simShield: number,
    simArmor: number
  ) => {
    const s = statsRef.current;
    const weakened = heroEffectsRef.current.find((e) => e.id === 'weaken');
    const frenzy = heroEffectsRef.current.find((e) => e.id === 'frenzy');
    const heroAtkMult =
      (weakened ? 1 - (weakened.value ?? 20) / 100 : 1) *
      (frenzy ? 1 + (frenzy.value ?? 12) / 100 : 1);

    const isCrit = Math.random() * 100 < s.critRate;
    const critMult = isCrit ? s.critDmg / 100 : 1;
    const elMult = element ? getElementMultiplier(element, unit.element) : 1;
    const isWeak = elMult > 1.05;

    const hasTether = unit.effects.some((e) => e.id === 'chaos_tether');
    const hasAegis = unit.effects.find((e) => e.id === 'aegis');
    const shatterTether = hasTether && (isUltimate || isWeak);

    // Elemental Shield strongly resists matching element damage
    const isShieldResisted = Boolean(
      simShield > 0 && unit.shieldElement && element && element === unit.shieldElement
    );

    let enemyDrMult = 1;
    if (hasAegis) enemyDrMult *= 1 - (hasAegis.value ?? 25) / 100;
    if (simArmor > 0) enemyDrMult *= 0.58; // Steel Armor mitigates 42% until shattered
    if (isShieldResisted) enemyDrMult *= 1 - unit.shieldReductionPct / 100;
    if (hasTether && !shatterTether) enemyDrMult *= 0.72;
    if (shatterTether) enemyDrMult *= 1.35;

    const variance = 0.94 + Math.random() * 0.12;
    const isBossUnit = unit.tier === 'miniboss' || unit.tier === 'boss' || unit.tier === 'continent_boss' || unit.tier === 'overlord';
    const bossSlayerMult =
      dungeonRoom && isBossUnit ? 1 + dungeonRoom.buffs.bossDmgPct / 100 : 1;
    const baseRaw = (flatBonus + s.atk * heroAtkMult * multiplier) * bossSlayerMult;
    const stageDefBase = Math.max(8, Math.round(activeStage.recommendedCp * 0.055));
    const unitDef = Math.round(stageDefBase * (0.75 + unit.atkMult * 0.35));
    const defMitigation = Math.max(0.18, baseRaw / (baseRaw + unitDef * 0.85));
    const baseDmg = baseRaw * defMitigation;
    const rawDmg = Math.max(4, Math.round(baseDmg * critMult * elMult * enemyDrMult * variance));

    // Distribute hit into Elemental Shield -> Steel Armor -> HP
    let rem = rawDmg;
    let shieldDmg = 0;
    let armorDmg = 0;
    let hpDmg = 0;
    let brokeShield = false;
    let brokeArmor = false;

    if (simShield > 0) {
      const shieldBreakMult = isUltimate || isWeak ? 1.65 : isShieldResisted ? 0.45 : 1.15;
      const effectiveShieldHit = Math.max(2, Math.round(rem * shieldBreakMult));
      shieldDmg = Math.min(simShield, effectiveShieldHit);
      if (shieldDmg >= simShield) {
        brokeShield = true;
      }
      rem = Math.max(0, Math.round(rem * 0.35)); // 35% bleeds into Armor/HP while shield holds
    }

    if (rem > 0 && simArmor > 0) {
      armorDmg = Math.min(simArmor, rem);
      if (armorDmg >= simArmor) {
        brokeArmor = true;
        rem = Math.round((rem - armorDmg) * 1.2);
      } else {
        rem = Math.max(1, Math.round(rem * 0.45));
      }
    }

    hpDmg = Math.max(1, rem);

    return {
      dmg: rawDmg,
      shieldDmg,
      armorDmg,
      hpDmg,
      brokeShield,
      brokeArmor,
      isResisted: isShieldResisted,
      isCrit,
      isWeak,
      shatterTether,
    };
  };

  const dealDamageToEnemies = useCallback(
    (
      multiplier: number,
      flatBonus = 0,
      color?: string,
      hits = 1,
      element?: SkillDef['element'],
      isSkill = false,
      isUltimate = false
    ) => {
      if (defeated || victoryLockRef.current) return;

      const currentAlive = enemiesRef.current.filter((e) => e.hp > 0);
      if (currentAlive.length === 0) return;

      const primary =
        currentAlive.find((e) => e.uid === focusedUidRef.current) ?? currentAlive[0];
      const vfxColor = color ?? HERO_CLASSES[state.heroClass].accentColor;
      const hitCount = Math.max(1, hits);

      const unitHpTotals = new Map<string, number>();
      const unitArmorTotals = new Map<string, number>();
      const unitShieldTotals = new Map<string, number>();
      const unitFlags = new Map<
        string,
        { isCrit: boolean; isWeak: boolean; shattered: boolean; brokeArmor: boolean; brokeShield: boolean }
      >();
      const workingHp = new Map<string, number>(currentAlive.map((u) => [u.uid, u.hp]));
      const workingArmor = new Map<string, number>(currentAlive.map((u) => [u.uid, u.armor]));
      const workingShield = new Map<string, number>(currentAlive.map((u) => [u.uid, u.shield]));

      const applySimHit = (
        target: BattleEnemyUnit,
        partMult: number,
        partFlat: number,
        delayMs: number,
        xOff: number,
        yOff: number
      ) => {
        const curShield = workingShield.get(target.uid) ?? 0;
        const curArmor = workingArmor.get(target.uid) ?? 0;
        const res = computeHitAgainstUnit(
          target,
          partMult,
          partFlat,
          element,
          isUltimate,
          curShield,
          curArmor
        );
        const curHp = workingHp.get(target.uid) ?? 0;
        workingShield.set(target.uid, Math.max(0, curShield - res.shieldDmg));
        workingArmor.set(target.uid, Math.max(0, curArmor - res.armorDmg));
        workingHp.set(target.uid, Math.max(0, curHp - res.hpDmg));

        unitShieldTotals.set(target.uid, (unitShieldTotals.get(target.uid) ?? 0) + res.shieldDmg);
        unitArmorTotals.set(target.uid, (unitArmorTotals.get(target.uid) ?? 0) + res.armorDmg);
        unitHpTotals.set(target.uid, (unitHpTotals.get(target.uid) ?? 0) + res.hpDmg);

        const prevFlag = unitFlags.get(target.uid);
        unitFlags.set(target.uid, {
          isCrit: Boolean(prevFlag?.isCrit || res.isCrit),
          isWeak: Boolean(prevFlag?.isWeak || res.isWeak),
          shattered: Boolean(prevFlag?.shattered || res.shatterTether),
          brokeArmor: Boolean(prevFlag?.brokeArmor || res.brokeArmor),
          brokeShield: Boolean(prevFlag?.brokeShield || res.brokeShield),
        });

        const spawn = () => {
          sound.playHit(res.isCrit);
          const prefix = res.isResisted
            ? 'RESIST '
            : res.isCrit
            ? 'CRIT '
            : res.isWeak
            ? 'WEAK '
            : '';
          const suffix = res.isCrit || res.isWeak ? '!' : '';
          addPopup(
            `${prefix}${formatCompact(res.hpDmg)}${suffix}`,
            'enemy',
            res.isCrit,
            false,
            res.isWeak,
            xOff,
            yOff,
            target.uid
          );
          if (res.brokeShield) {
            addPopup('SHIELD BROKEN!', 'enemy', false, false, true, 0, -16, target.uid);
          }
          if (res.brokeArmor) {
            addPopup('ARMOR SHATTERED!', 'enemy', true, false, false, 0, -24, target.uid);
          }
          if (res.shatterTether) {
            addPopup('TETHER SHATTERED!', 'enemy', true, false, false, 0, -14, target.uid);
          }
        };
        if (delayMs === 0) spawn();
        else window.setTimeout(spawn, delayMs);
      };

      const xStaggers = [-16, 16, -4, 12];

      if (isUltimate) {
        currentAlive.forEach((unit, uIdx) => {
          const perMult = multiplier / hitCount;
          const perFlat = flatBonus / hitCount;
          for (let h = 0; h < hitCount; h++) {
            applySimHit(
              unit,
              perMult,
              perFlat,
              waitMs(h * 140 + uIdx * 45),
              xStaggers[h % xStaggers.length],
              -h * 6
            );
          }
        });
      } else if (isSkill) {
        const perMult = multiplier / hitCount;
        const perFlat = flatBonus / hitCount;
        for (let h = 0; h < hitCount; h++) {
          const nextAlive =
            (workingHp.get(primary.uid) ?? 0) > 0
              ? primary
              : currentAlive.find((u) => (workingHp.get(u.uid) ?? 0) > 0) ?? primary;
          applySimHit(
            nextAlive,
            perMult,
            perFlat,
            waitMs(h * 150),
            xStaggers[h % xStaggers.length],
            -h * 7
          );
        }
        const others = currentAlive.filter((u) => u.uid !== primary.uid && (workingHp.get(u.uid) ?? 0) > 0);
        others.forEach((other, idx) => {
          applySimHit(other, multiplier * 0.45, flatBonus * 0.45, waitMs(120 + idx * 50), 0, -4);
        });
      } else {
        applySimHit(primary, multiplier, flatBonus, 0, 0, 0);
        const adjacent = currentAlive.find((u) => u.uid !== primary.uid);
        if (adjacent) {
          applySimHit(adjacent, multiplier * 0.4, 0, waitMs(110), 10, -4);
        }
      }

      const anyCrit = Array.from(unitFlags.values()).some((f) => f.isCrit);
      setHeroAction('attack');
      if (isSkill || isUltimate) {
        const vfxId = vfxCounter.current++;
        setHeroGlowColor(vfxColor);
        setIsUltimateCast(isUltimate);
        setActiveVfx({
          id: vfxId,
          color: vfxColor,
          element: element ?? 'Light',
          classType: state.heroClass,
          hits: hitCount,
          isUltimate,
          isCrit: anyCrit,
        });
        setArenaShake(isUltimate ? 'ult' : 'hit');

        window.setTimeout(() => {
          setHeroGlowColor(null);
          setIsUltimateCast(false);
        }, waitMs(isUltimate ? 760 : 520));
        window.setTimeout(() => {
          setActiveVfx((cur) => (cur?.id === vfxId ? null : cur));
        }, waitMs(isUltimate ? 740 : 540));
        window.setTimeout(() => {
          setArenaShake('none');
        }, waitMs(isUltimate ? 440 : 280));
      } else if (anyCrit) {
        setArenaShake('hit');
        window.setTimeout(() => setArenaShake('none'), waitMs(260));
      }

      window.setTimeout(() => {
        setHeroAction('idle');
      }, waitMs(isUltimate ? 520 : 340));

      const thorns = primary.effects.find((e) => e.id === 'thorns');
      const primaryTotal = unitHpTotals.get(primary.uid) ?? 0;
      if (thorns && primaryTotal > 0) {
        const chip = Math.max(4, Math.round(primaryTotal * 0.08));
        setHeroHp((hp) => Math.max(1, hp - chip));
        addPopup(`-${chip} THORNS`, 'hero');
      }

      let allDeadAfter = false;
      const newlySlain: string[] = [];

      setEnemies((prev) => {
        const updated = prev.map((unit) => {
          const dealtHp = unitHpTotals.get(unit.uid) ?? 0;
          const dealtArm = unitArmorTotals.get(unit.uid) ?? 0;
          const dealtSh = unitShieldTotals.get(unit.uid) ?? 0;
          if (dealtHp <= 0 && dealtArm <= 0 && dealtSh <= 0) return unit;

          const flag = unitFlags.get(unit.uid);
          const nextHp = Math.max(0, unit.hp - dealtHp);
          const nextArmor = Math.max(0, unit.armor - dealtArm);
          let nextShield = Math.max(0, unit.shield - dealtSh);

          if (nextHp <= 0 && !countedDeadRef.current.has(unit.uid)) {
            countedDeadRef.current.add(unit.uid);
            newlySlain.push(unit.uid);
          }

          let nextEffects = unit.effects;
          if (flag?.shattered) {
            nextEffects = nextEffects.filter((e) => e.id !== 'chaos_tether');
          }

          let triggeredTether = unit.chaosTetherTriggered;
          if (
            nextHp > 0 &&
            !triggeredTether &&
            unit.tier === 'overlord' &&
            nextHp <= unit.maxHp * 0.55
          ) {
            triggeredTether = true;
            nextEffects = upsertEffect(nextEffects, {
              id: 'chaos_tether',
              name: 'Chaos Tether',
              kind: 'buff',
              turns: 3,
              value: 20,
              color: '#E879F9',
              desc: '+20% ATK & -28% DMG taken (Break with Light/Weak!)',
            });
            addPopup('CHAOS TETHER!', 'enemy', true, false, false, 0, -18, unit.uid);
          }

          let triggeredPermafrost = unit.permafrostTriggered;
          if (
            nextHp > 0 &&
            !triggeredPermafrost &&
            unit.kit.uniqueMechanic?.id === 'permafrost_ward' &&
            nextHp <= unit.maxHp * 0.55
          ) {
            triggeredPermafrost = true;
            if (unit.maxShield > 0) {
              nextShield = Math.min(unit.maxShield, nextShield + Math.round(unit.maxShield * 0.5));
            }
            nextEffects = upsertEffect(nextEffects, {
              id: 'aegis',
              name: 'Permafrost Ward',
              kind: 'buff',
              turns: 2,
              value: 25,
              color: '#818CF8',
              desc: '-25% damage taken',
            });
            addPopup('PERMAFROST WARD!', 'enemy', false, true, false, 0, -18, unit.uid);
          }

          return {
            ...unit,
            hp: nextHp,
            armor: nextArmor,
            shield: nextShield,
            effects: nextEffects,
            chaosTetherTriggered: triggeredTether,
            permafrostTriggered: triggeredPermafrost,
            isHit: true,
            slashColor: vfxColor,
          };
        });

        allDeadAfter = updated.every((u) => u.hp <= 0);
        return updated;
      });

      window.setTimeout(() => {
        setEnemies((prev) => prev.map((u) => ({ ...u, isHit: false, slashColor: null })));
      }, waitMs(isUltimate ? 460 : 280));

      window.setTimeout(() => {
        newlySlain.forEach(() => onKillCount());
        if (allDeadAfter) {
          handleWaveCleared();
        } else {
          setFocusedUid((cur) => {
            const curUnit = enemiesRef.current.find((u) => u.uid === cur);
            if (curUnit && curUnit.hp > 0) return cur;
            return enemiesRef.current.find((u) => u.hp > 0)?.uid ?? null;
          });
        }
      }, waitMs(Math.min(340, 120 + (hitCount - 1) * 75)));
    },
    [addPopup, defeated, handleWaveCleared, onKillCount, state.heroClass, waitMs]
  );

  const applyEnemyTurnToHero = useCallback(
    (guardActive = false) => {
      if (defeated || victoryLockRef.current) return;
      const alive = enemiesRef.current.filter((e) => e.hp > 0);
      if (alive.length === 0) return;

      const sorted = [...alive].sort(
        (a, b) => ENEMY_TIER_CONFIG[b.tier].rank - ENEMY_TIER_CONFIG[a.tier].rank
      );
      const leader = sorted[0];
      const flanker = sorted.length >= 2 ? sorted[1] : null;
      const intent = leader.intent;

      const leadColor =
        intent.kind === 'skill' && intent.skill
          ? intent.skill.selfBuff?.color ?? intent.skill.applyDebuff?.color ?? '#F43F5E'
          : intent.kind === 'heavy'
          ? '#F97316'
          : '#EF4444';

      // Phase 1: Lead Enemy Wind-up + Skill Callout
      setEnemies((prev) =>
        prev.map((u) =>
          u.uid === leader.uid
            ? { ...u, attackPhase: 'windup', attackGlowColor: leadColor }
            : u
        )
      );

      if (intent.kind === 'skill' && intent.skill) {
        const sk = intent.skill;
        const callId = vfxCounter.current++;
        setEnemyCallout({
          id: callId,
          name: `${leader.name.split(',')[0]}: ${sk.name}`,
          color: leadColor,
          skill: sk,
        });
        window.setTimeout(() => {
          setEnemyCallout((cur) => (cur?.id === callId ? null : cur));
        }, waitMs(920));
      }

      // Phase 2: Lead Enemy Lunge + Impact
      window.setTimeout(() => {
        if (defeated || victoryLockRef.current) return;

        setEnemies((prev) =>
          prev.map((u) =>
            u.uid === leader.uid
              ? { ...u, attackPhase: 'lunge', attackGlowColor: leadColor }
              : u
          )
        );

        const frenzy = leader.effects.find((e) => e.id === 'frenzy');
        const tether = leader.effects.find((e) => e.id === 'chaos_tether');
        const eclipseActiveBonus =
          leader.kit.uniqueMechanic?.id === 'abyssal_eclipse' &&
          leader.effects.some((e) => e.kind === 'buff')
            ? 15
            : 0;
        const enemyAtkBuff =
          1 + ((frenzy?.value ?? 0) + (tether?.value ?? 0) + eclipseActiveBonus) / 100;

        const armorBreak = heroEffectsRef.current.find((e) => e.id === 'armor_break');
        const marked = heroEffectsRef.current.find((e) => e.id === 'marked');
        const effectiveDef =
          statsRef.current.def * (armorBreak ? 1 - (armorBreak.value ?? 25) / 100 : 1);
        const markedMult = marked ? 1 + (marked.value ?? 20) / 100 : 1;

        const actionMult =
          intent.kind === 'skill' && intent.skill
            ? intent.skill.atkMult
            : intent.kind === 'heavy'
            ? 1.32
            : 1.0;

        let leadSelfBuff: CombatEffect | null = null;
        if (intent.kind === 'skill' && intent.skill) {
          const sk = intent.skill;
          if (sk.selfBuff) {
            leadSelfBuff = {
              id: sk.selfBuff.id,
              name: sk.selfBuff.name,
              kind: 'buff',
              turns: sk.selfBuff.turns,
              value: sk.selfBuff.value,
              color: sk.selfBuff.color,
              desc: sk.selfBuff.desc,
            };
            addPopup(`${sk.selfBuff.name.toUpperCase()}!`, 'enemy', false, true, false, 0, -10, leader.uid);
          }

          if (sk.applyDebuff && !guardActive) {
            setHeroEffects((prev) =>
              upsertEffect(prev, {
                id: sk.applyDebuff!.id,
                name: sk.applyDebuff!.name,
                kind: 'debuff',
                turns: sk.applyDebuff!.turns,
                value: sk.applyDebuff!.value,
                color: sk.applyDebuff!.color,
                desc: sk.applyDebuff!.desc,
              })
            );
            addPopup(sk.applyDebuff.name.toUpperCase(), 'hero');
          }
        }

        const guardMult = guardActive ? 0.45 : 1;
        const packLeadFactor = flanker ? 0.86 : 1.0;
        const leadRaw =
          activeStage.enemyAtk * leader.atkMult * packLeadFactor * enemyAtkBuff * actionMult;
        const mitigation = Math.max(0.24, leadRaw / (leadRaw + effectiveDef * 0.72));
        const leadDmg = Math.max(
          3,
          Math.round(leadRaw * mitigation * markedMult * guardMult * (0.92 + Math.random() * 0.16))
        );

        const slashId = vfxCounter.current++;
        setEnemySlashVfx({ id: slashId, color: leadColor });
        window.setTimeout(() => {
          setEnemySlashVfx((cur) => (cur?.id === slashId ? null : cur));
        }, waitMs(360));

        setHeroAction('hit');
        window.setTimeout(() => setHeroAction('idle'), waitMs(220));
        sound.playHit(false);
        addPopup(guardActive ? `-${formatCompact(leadDmg)} GUARD` : `-${formatCompact(leadDmg)}`, 'hero');

        let dotTotal = 0;
        heroEffectsRef.current.forEach((eff) => {
          if (eff.id === 'poison' || eff.id === 'burn') {
            dotTotal += Math.max(3, Math.round((statsRef.current.maxHp * (eff.value ?? 5)) / 100));
          }
        });
        if (dotTotal > 0) {
          addPopup(`-${formatCompact(dotTotal)} DOT`, 'hero', false, false, false, -14, 10);
        }

        const leadTotal = leadDmg + dotTotal;
        setHeroHp((prev) => {
          const next = prev - leadTotal;
          if (next <= 0) {
            setDefeated(true);
            setBattleLog('Fallen · Revive to retry');
            return 0;
          }
          return next;
        });

        // Reset lead attackPhase & apply optional flanker follow-up
        window.setTimeout(() => {
          setEnemies((prev) =>
            prev.map((u) =>
              u.uid === leader.uid ? { ...u, attackPhase: 'idle', attackGlowColor: null } : u
            )
          );

          if (flanker && !defeated && !victoryLockRef.current) {
            setEnemies((prev) =>
              prev.map((u) =>
                u.uid === flanker.uid
                  ? { ...u, attackPhase: 'lunge', attackGlowColor: '#FB7185' }
                  : u
              )
            );
            const flankRaw = activeStage.enemyAtk * flanker.atkMult * 0.55;
            const flankDmg = Math.max(
              2,
              Math.round(flankRaw * mitigation * markedMult * guardMult * (0.9 + Math.random() * 0.2))
            );
            setHeroAction('hit');
            addPopup(`-${formatCompact(flankDmg)}`, 'hero', false, false, false, 18, -8);
            setHeroHp((prev) => {
              const next = prev - flankDmg;
              if (next <= 0) {
                setDefeated(true);
                setBattleLog('Fallen · Revive to retry');
                return 0;
              }
              return next;
            });
            window.setTimeout(() => setHeroAction('idle'), waitMs(200));
            window.setTimeout(() => {
              setEnemies((prev) =>
                prev.map((u) =>
                  u.uid === flanker.uid
                    ? { ...u, attackPhase: 'idle', attackGlowColor: null }
                    : u
                )
              );
            }, waitMs(240));
          }
        }, waitMs(320));

        // Phase 3: End-of-turn Unique Boss Mechanics, Regen & Intent Refresh
        window.setTimeout(() => {
          setHeroEffects((prev) => tickEffectsList(prev));
          setEnemies((prev) =>
            prev.map((unit) => {
              if (unit.hp <= 0) return unit;
              const nextTurnCount = unit.turnCount + 1;
              let nextEff =
                unit.uid === leader.uid && leadSelfBuff
                  ? upsertEffect(unit.effects, leadSelfBuff)
                  : unit.effects;
              let nextHp = unit.hp;

              // Unique Boss Mechanics cadence
              const mechId = unit.kit.uniqueMechanic?.id;
              if (mechId === 'tidal_undertow' && nextTurnCount % 2 === 0) {
                setLightCharge((c) => Math.max(0, c - 12));
                addPopup('TIDAL UNDERTOW (-12% ✦)', 'hero', false, false, false, 0, -14);
                if (nextHp < unit.maxHp * 0.6) {
                  const heal = Math.max(8, Math.round(unit.maxHp * 0.04));
                  nextHp = Math.min(unit.maxHp, nextHp + heal);
                  addPopup(`+${formatCompact(heal)}`, 'enemy', false, true, false, 0, -14, unit.uid);
                }
              } else if (mechId === 'liturgical_choir' && nextTurnCount % 2 === 0) {
                if (unit.maxArmor === 0 || unit.armor > 0) {
                  const heal = Math.max(6, Math.round(unit.maxHp * 0.03));
                  nextHp = Math.min(unit.maxHp, nextHp + heal);
                  addPopup('CHOIR HYMN', 'enemy', false, true, false, 0, -16, unit.uid);
                }
              } else if (mechId === 'warlord_bastion' && nextTurnCount % 2 === 0 && unit.armor > 0) {
                nextEff = upsertEffect(nextEff, {
                  id: 'thorns',
                  name: 'Warlord Spikes',
                  kind: 'buff',
                  turns: 2,
                  value: 10,
                  color: '#F97316',
                  desc: 'Reflects chip damage',
                });
                addPopup('WARLORD STANCE!', 'enemy', false, true, false, 0, -14, unit.uid);
              } else if (mechId === 'abyssal_eclipse' && nextTurnCount % 3 === 0 && !guardActive) {
                setHeroEffects((hpEff) =>
                  upsertEffect(hpEff, {
                    id: 'marked',
                    name: 'Eclipse Mark',
                    kind: 'debuff',
                    turns: 2,
                    value: 20,
                    color: '#F43F5E',
                    desc: '+20% damage taken',
                  })
                );
                addPopup('ECLIPSE MARK', 'hero', false, false, false, 0, -12);
              } else if (
                mechId === 'commanders_banner' &&
                nextTurnCount % 2 === 0 &&
                nextHp <= unit.maxHp * 0.5
              ) {
                nextEff = upsertEffect(nextEff, {
                  id: 'aegis',
                  name: 'Banner Guard',
                  turns: 2,
                  kind: 'buff',
                  value: 20,
                  color: '#FBBF24',
                  desc: '-20% damage taken',
                });
                addPopup('BANNER GUARD!', 'enemy', false, true, false, 0, -14, unit.uid);
              }

              const regenBuff = nextEff.find((e) => e.id === 'regen');
              if (regenBuff) {
                const healAmt = Math.max(5, Math.round((unit.maxHp * (regenBuff.value ?? 5)) / 100));
                nextHp = Math.min(unit.maxHp, nextHp + healAmt);
                addPopup(`+${formatCompact(healAmt)}`, 'enemy', false, true, false, 0, -10, unit.uid);
              }
              const dotDebuffs = nextEff.filter((e) => e.id === 'burn' || e.id === 'poison');
              if (dotDebuffs.length > 0 && nextHp > 1) {
                let dotAmt = 0;
                dotDebuffs.forEach((d) => {
                  dotAmt += Math.max(4, Math.round((unit.maxHp * (d.value ?? 5)) / 100));
                });
                nextHp = Math.max(1, nextHp - dotAmt);
                addPopup(`-${formatCompact(dotAmt)} BURN`, 'enemy', false, false, true, 0, -12, unit.uid);
              }
              return {
                ...unit,
                hp: nextHp,
                turnCount: nextTurnCount,
                effects: tickEffectsList(nextEff),
                intent: pickNextIntentForUnit(unit.tier, unit.kit),
                attackPhase: 'idle',
                attackGlowColor: null,
              };
            })
          );
          setGuarding(false);
          setTurnPhase('hero');
        }, waitMs(660));
      }, waitMs(340));
    },
    [activeStage.enemyAtk, addPopup, defeated, waitMs]
  );

  const performFamiliarAssist = useCallback(
    (profile: FamiliarCombatProfile, onDone: () => void) => {
      if (defeated || victoryLockRef.current) {
        onDone();
        return;
      }
      const currentAlive = enemiesRef.current.filter((e) => e.hp > 0);
      if (currentAlive.length === 0) {
        onDone();
        return;
      }

      const fam = profile.familiar;
      const primary =
        currentAlive.find((e) => e.uid === focusedUidRef.current) ?? currentAlive[0];
      const targets = fam.assistIsAoe ? currentAlive : [primary];

      setFamiliarAction('windup');
      const callId = vfxCounter.current++;
      setFamiliarCallout({
        id: callId,
        name: fam.name,
        skillName: fam.assistName,
        color: fam.primaryColor,
        element: fam.combatElement,
      });
      window.setTimeout(() => {
        setFamiliarCallout((cur) => (cur?.id === callId ? null : cur));
      }, waitMs(840));

      window.setTimeout(() => {
        if (defeated || victoryLockRef.current) {
          setFamiliarAction('idle');
          return;
        }
        setFamiliarAction('attack');
        sound.playSkill(fam.combatElement === 'Light' ? 'light' : 'mage');

        const s = statsRef.current;
        const unitHpTotals = new Map<string, number>();
        const unitArmorTotals = new Map<string, number>();
        const unitShieldTotals = new Map<string, number>();
        const debuffTargetIds = new Set<string>();

        targets.forEach((unit) => {
          const isCrit = Math.random() * 100 < profile.critRate;
          const critMult = isCrit ? profile.critDmg / 100 : 1;
          const elMult = getElementMultiplier(fam.combatElement, unit.element);
          const isWeak = elMult > 1.05;
          const hasAegis = unit.effects.find((e) => e.id === 'aegis');
          const isShieldResisted = Boolean(
            unit.shield > 0 && unit.shieldElement && fam.combatElement === unit.shieldElement
          );
          let drMult = 1;
          if (hasAegis) drMult *= 1 - (hasAegis.value ?? 25) / 100;
          if (unit.armor > 0) drMult *= 0.6;
          if (isShieldResisted) drMult *= 1 - unit.shieldReductionPct / 100;

          const bossMult =
            dungeonRoom &&
            (unit.tier === 'miniboss' ||
              unit.tier === 'boss' ||
              unit.tier === 'continent_boss' ||
              unit.tier === 'overlord')
              ? 1 + dungeonRoom.buffs.bossDmgPct / 100
              : 1;
          const rawBase = s.atk * (profile.effectiveAtkPct / 100) * bossMult;
          const stageDefBase = Math.max(8, Math.round(activeStage.recommendedCp * 0.055));
          const unitDef = Math.round(stageDefBase * (0.75 + unit.atkMult * 0.35));
          const defMit = Math.max(0.2, rawBase / (rawBase + unitDef * 0.85));
          const variance = 0.94 + Math.random() * 0.12;
          const rawDmg = Math.max(4, Math.round(rawBase * defMit * critMult * elMult * drMult * variance));

          let rem = rawDmg;
          let shDmg = 0;
          let armDmg = 0;
          if (unit.shield > 0) {
            shDmg = Math.min(unit.shield, Math.max(2, Math.round(rem * (isWeak ? 1.55 : 1.1))));
            rem = Math.max(0, Math.round(rem * 0.35));
          }
          if (rem > 0 && unit.armor > 0) {
            armDmg = Math.min(unit.armor, rem);
            rem = armDmg >= unit.armor ? Math.round((rem - armDmg) * 1.15) : Math.max(1, Math.round(rem * 0.45));
          }
          const hpDmg = Math.max(1, rem);

          unitShieldTotals.set(unit.uid, shDmg);
          unitArmorTotals.set(unit.uid, armDmg);
          unitHpTotals.set(unit.uid, hpDmg);
          debuffTargetIds.add(unit.uid);

          addPopup(
            `${isCrit ? 'FAM CRIT ' : 'FAM '}${formatCompact(hpDmg)}${isCrit ? '!' : ''}`,
            'enemy',
            isCrit,
            false,
            isWeak,
            0,
            -10,
            unit.uid
          );
        });

        if (profile.lightGain > 0) {
          setLightCharge((c) => Math.min(100, c + profile.lightGain));
          addPopup(`+${profile.lightGain}% ✦`, 'hero', false, true, false, -10, -8);
        }
        if (profile.healPct > 0) {
          const healAmt = Math.max(4, Math.round((s.maxHp * profile.healPct) / 100));
          setHeroHp((hp) => Math.min(s.maxHp, hp + healAmt));
          addPopup(`+${formatCompact(healAmt)}`, 'hero', false, true, false, 10, -12);
        }
        if (fam.assistSelfBuff) {
          setHeroEffects((prev) =>
            upsertEffect(prev, {
              id: fam.assistSelfBuff!.id,
              name: fam.assistSelfBuff!.name,
              kind: 'buff',
              turns: fam.assistSelfBuff!.turns,
              value: fam.assistSelfBuff!.value,
              color: fam.assistSelfBuff!.color,
              desc: fam.assistSelfBuff!.desc,
            })
          );
          addPopup(fam.assistSelfBuff.name.toUpperCase(), 'hero', false, true);
        }

        let allDeadAfter = false;
        const newlySlain: string[] = [];

        setEnemies((prev) => {
          const updated = prev.map((unit) => {
            const dHp = unitHpTotals.get(unit.uid) ?? 0;
            const dArm = unitArmorTotals.get(unit.uid) ?? 0;
            const dSh = unitShieldTotals.get(unit.uid) ?? 0;
            if (dHp <= 0 && dArm <= 0 && dSh <= 0) return unit;

            const nextHp = Math.max(0, unit.hp - dHp);
            const nextArmor = Math.max(0, unit.armor - dArm);
            const nextShield = Math.max(0, unit.shield - dSh);

            if (nextHp <= 0 && !countedDeadRef.current.has(unit.uid)) {
              countedDeadRef.current.add(unit.uid);
              newlySlain.push(unit.uid);
            }

            let nextEffects = unit.effects;
            if (nextHp > 0 && fam.assistApplyDebuff && debuffTargetIds.has(unit.uid)) {
              nextEffects = upsertEffect(nextEffects, {
                id: fam.assistApplyDebuff.id,
                name: fam.assistApplyDebuff.name,
                kind: 'debuff',
                turns: fam.assistApplyDebuff.turns,
                value: fam.assistApplyDebuff.value,
                color: fam.assistApplyDebuff.color,
                desc: fam.assistApplyDebuff.desc,
              });
            }

            return {
              ...unit,
              hp: nextHp,
              armor: nextArmor,
              shield: nextShield,
              effects: nextEffects,
              isHit: true,
              slashColor: fam.primaryColor,
            };
          });
          allDeadAfter = updated.every((u) => u.hp <= 0);
          return updated;
        });

        setBattleLog(`${fam.name}: ${fam.assistName}`);

        window.setTimeout(() => {
          setFamiliarAction('idle');
          setEnemies((prev) => prev.map((u) => ({ ...u, isHit: false, slashColor: null })));
        }, waitMs(250));

        window.setTimeout(() => {
          newlySlain.forEach(() => onKillCount());
          if (allDeadAfter) {
            handleWaveCleared();
          } else {
            onDone();
          }
        }, waitMs(320));
      }, waitMs(160));
    },
    [
      activeStage.recommendedCp,
      addPopup,
      defeated,
      dungeonRoom,
      handleWaveCleared,
      onKillCount,
      waitMs,
    ]
  );

  const advanceTurnAfterHeroAction = useCallback(
    (guardUsed = false, justCastSkillId?: string, heroLeadDelayMs = 660) => {
      roomTurnsRef.current += 1;
      setTurnPhase('enemy');
      setCooldowns((prev) => {
        const next: Record<string, number> = {};
        Object.keys(prev).forEach((k) => {
          if (k === justCastSkillId) {
            next[k] = prev[k];
          } else if (prev[k] > 1) {
            next[k] = prev[k] - 1;
          }
        });
        return next;
      });

      window.setTimeout(() => {
        const stillAlive = enemiesRef.current.some((e) => e.hp > 0);
        if (!stillAlive || victoryLockRef.current) {
          setTurnPhase('hero');
          setGuarding(false);
          return;
        }
        const famProf = familiarProfileRef.current;
        if (famProf) {
          const nextCharge = familiarChargeRef.current + 1;
          if (nextCharge >= famProf.cooldownTurns) {
            familiarChargeRef.current = 0;
            setFamiliarCharge(0);
            performFamiliarAssist(famProf, () => applyEnemyTurnToHero(guardUsed));
            return;
          }
          familiarChargeRef.current = nextCharge;
          setFamiliarCharge(nextCharge);
        }
        applyEnemyTurnToHero(guardUsed);
      }, waitMs(heroLeadDelayMs));
    },
    [applyEnemyTurnToHero, performFamiliarAssist, waitMs]
  );

  const chargeGain = useCallback((base: number) => {
    const slowed = heroEffectsRef.current.find((e) => e.id === 'light_lock');
    const slowMult = slowed ? 1 - (slowed.value ?? 35) / 100 : 1;
    return Math.max(
      2,
      Math.round(base * (1 + (statsRef.current.lightGainBonus ?? 0) / 100) * slowMult)
    );
  }, []);

  const handleBasicStrike = useCallback(() => {
    if (defeated || turnPhase !== 'hero') return;
    setTurnPhase('enemy');
    setHeroAction('windup');
    window.setTimeout(() => {
      dealDamageToEnemies(0.55, 0, HERO_CLASSES[state.heroClass].accentColor, 1);
      const gain = chargeGain(12);
      setLightCharge((c) => Math.min(100, c + gain));
      setBattleLog(`Strike (+${gain}% Light)`);
      advanceTurnAfterHeroAction(false, undefined, 580);
    }, waitMs(170));
  }, [
    advanceTurnAfterHeroAction,
    chargeGain,
    dealDamageToEnemies,
    defeated,
    state.heroClass,
    turnPhase,
    waitMs,
  ]);

  const handleGuard = useCallback(() => {
    if (defeated || turnPhase !== 'hero') return;
    sound.playClick();
    setGuarding(true);
    let cleansedMsg = '';
    if (heroEffectsRef.current.length > 0) {
      const removed = heroEffectsRef.current[0];
      setHeroEffects((prev) => prev.slice(1));
      cleansedMsg = ` · Cleansed ${removed.name}`;
    }
    const gain = chargeGain(20);
    setLightCharge((c) => Math.min(100, c + gain));
    addPopup(`GUARD +${gain}% ✦`, 'hero', false, true);
    setBattleLog(`Guard (-55% DMG · +${gain}% Light${cleansedMsg})`);
    advanceTurnAfterHeroAction(true, undefined, 520);
  }, [addPopup, advanceTurnAfterHeroAction, chargeGain, defeated, turnPhase]);

  const castSkill = useCallback(
    (skill: SkillDef) => {
      if (defeated || victoryLockRef.current || turnPhase !== 'hero') return;

      if (skill.isUltimate) {
        if (lightCharge < 100) return;
      } else if ((cooldowns[skill.id] ?? 0) > 0) {
        return;
      }

      setTurnPhase('enemy');
      setHeroAction('windup');
      setHeroGlowColor(skill.color);

      const lv = state.skillLevels[skill.id] ?? 1;
      const rarity = state.skillRarities?.[skill.id] ?? 'common';
      const stars = state.skillStars?.[skill.id] ?? 0;
      const scaled = getSkillScaling(skill, lv, rarity, stars);
      sound.playSkill(skill.isUltimate ? 'light' : skill.classType);

      const calloutId = vfxCounter.current++;
      if (skill.isUltimate) {
        setUltCutIn({ id: calloutId, skill });
        window.setTimeout(() => {
          setUltCutIn((cur) => (cur?.id === calloutId ? null : cur));
        }, waitMs(960));
      } else {
        setSkillCallout({ id: calloutId, skill });
        window.setTimeout(() => {
          setSkillCallout((cur) => (cur?.id === calloutId ? null : cur));
        }, waitMs(860));
      }

      if (skill.isUltimate) {
        setLightCharge(0);
      } else {
        setCooldowns((prev) => ({ ...prev, [skill.id]: skill.cooldownTurns }));
        setLightCharge((c) => Math.min(100, c + chargeGain(15)));
      }
      setBattleLog(skill.name);

      window.setTimeout(() => {
        if (scaled.healPercent) {
          const healAmt = Math.round((statsRef.current.maxHp * scaled.healPercent) / 100);
          setHeroHp((hp) => Math.min(statsRef.current.maxHp, hp + healAmt));
          if (heroEffectsRef.current.some((e) => e.id === 'poison' || e.id === 'burn')) {
            setHeroEffects((prev) => prev.filter((e) => e.id !== 'poison' && e.id !== 'burn'));
            addPopup(`+${formatCompact(healAmt)} CLEANSE`, 'hero', false, true);
          } else {
            addPopup(`+${formatCompact(healAmt)}`, 'hero', false, true);
          }
        }

        dealDamageToEnemies(
          scaled.atkPercent / 100,
          scaled.flatAtk,
          skill.color,
          skill.hits,
          skill.element,
          true,
          skill.isUltimate
        );
        advanceTurnAfterHeroAction(
          false,
          skill.isUltimate ? undefined : skill.id,
          skill.isUltimate ? 760 : 620
        );
      }, waitMs(skill.isUltimate ? 280 : 210));
    },
    [
      addPopup,
      advanceTurnAfterHeroAction,
      chargeGain,
      cooldowns,
      dealDamageToEnemies,
      defeated,
      lightCharge,
      state.skillLevels,
      state.skillRarities,
      state.skillStars,
      turnPhase,
      waitMs,
    ]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;
      if (e.key === '1' || e.key === '2' || e.key === '3') {
        const sk = activeLoadout.elemSkills[Number(e.key) - 1];
        if (sk) castSkill(sk);
      } else if (e.key === '4') {
        castSkill(activeLoadout.ult);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeLoadout, castSkill]);

  useEffect(() => {
    if (!state.autoBattle || defeated || turnPhase !== 'hero' || inspectedUid !== null) {
      return;
    }
    const timer = window.setTimeout(() => {
      if (lightCharge >= 100) {
        castSkill(activeLoadout.ult);
        return;
      }
      const ready = activeLoadout.elemSkills.find((s) => (cooldowns[s.id] ?? 0) <= 0);
      if (ready) {
        castSkill(ready);
      } else {
        handleBasicStrike();
      }
    }, waitMs(860));
    return () => window.clearTimeout(timer);
  }, [
    activeLoadout,
    castSkill,
    cooldowns,
    defeated,
    handleBasicStrike,
    inspectedUid,
    lightCharge,
    state.autoBattle,
    turnPhase,
    waitMs,
  ]);

  const handleRevive = () => {
    defeatReportedRef.current = false;
    setDefeatLossSummary(null);
    if (dungeonRoom) {
      roomRevivedRef.current = true;
      const plan = buildDungeonWaves(dungeonRoom);
      setEncounterPlan(plan);
      setWaveIdx(0);
      setHeroHp(effectiveStats.maxHp);
      setDefeated(false);
      setGuarding(false);
      setHeroEffects([]);
      spawnWave(activeStage, plan[0]);
      setBattleLog('Restored (-Score)');
      return;
    }
    const plan = buildEncounterQueue(activeStage, Boolean(trialStage));
    setEncounterPlan(plan);
    setWaveIdx(0);
    setHeroHp(effectiveStats.maxHp);
    setDefeated(false);
    setGuarding(false);
    setHeroEffects([]);
    setFamiliarCharge(0);
    familiarChargeRef.current = 0;
    setFamiliarAction('idle');
    spawnWave(activeStage, plan[0]);
    setBattleLog('Restored');
  };

  const heroHpPct = Math.max(0, Math.min(100, (heroHp / effectiveStats.maxHp) * 100));
  const isTurnReady = turnPhase === 'hero' && !defeated;

  const leadIntent = leadAttacker?.intent ?? { kind: 'strike' as const };
  const intentText =
    leadIntent.kind === 'skill' && leadIntent.skill
      ? `${leadIntent.skill.name}${
          leadIntent.skill.applyDebuff
            ? ` (${leadIntent.skill.applyDebuff.name})`
            : leadIntent.skill.selfBuff
            ? ` (${leadIntent.skill.selfBuff.name})`
            : ''
        }`
      : leadIntent.kind === 'heavy'
      ? 'Heavy Strike'
      : 'Strike';

  // Split alive enemies into staggered Turn-Based rows:
  // Max 2 Front Line (Boss / Mini-Boss / Siege / Beast priority) & Max 3 Back Line
  const sortedAliveEnemies = useMemo(
    () => [...aliveEnemies].sort((a, b) => getUnitFrontPriority(b) - getUnitFrontPriority(a)),
    [aliveEnemies]
  );
  const frontLimit =
    sortedAliveEnemies.length <= 2
      ? sortedAliveEnemies.length
      : sortedAliveEnemies.length === 3
      ? 1
      : 2;
  const frontRowEnemies = sortedAliveEnemies.slice(0, frontLimit);
  const backRowEnemies = sortedAliveEnemies.slice(frontLimit, frontLimit + 3);

  const storyChapters = useMemo(() => {
    const groups: Array<{
      chapterTitle: string;
      actLabel: string;
      name: string;
      stages: StageDef[];
    }> = [];
    STAGES.forEach((st) => {
      const title = st.chapterTitle ?? st.code;
      const existing = groups.find((g) => g.chapterTitle === title);
      if (existing) {
        existing.stages.push(st);
      } else {
        groups.push({
          chapterTitle: title,
          actLabel: st.actLabel ?? 'Act 1 · Pelagos',
          name: st.name,
          stages: [st],
        });
      }
    });
    return groups;
  }, []);

  const inspectedEnemyData: InspectableBattleEnemy | null = useMemo(() => {
    if (!inspectedUid) return null;
    const unit = enemies.find((u) => u.uid === inspectedUid);
    if (!unit) return null;
    const baseLevel = Math.max(
      1,
      Math.min(30, Math.round(Math.sqrt(activeStage.recommendedCp / 42)))
    );
    const tierLvBonus =
      unit.tier === 'overlord'
        ? 4
        : unit.tier === 'continent_boss' || unit.tier === 'boss'
        ? 2
        : unit.tier === 'miniboss'
        ? 1
        : 0;
    const unitAtk = Math.max(4, Math.round(activeStage.enemyAtk * unit.atkMult));
    const stageDefBase = Math.max(8, Math.round(activeStage.recommendedCp * 0.055));
    const unitDef = Math.round(stageDefBase * (0.75 + unit.atkMult * 0.35));
    const estimatedCp = Math.max(
      60,
      Math.round(unit.maxHp * 0.44 + unitAtk * 4.2 + unit.maxArmor * 0.1 + unit.maxShield * 0.1)
    );
    return {
      uid: unit.uid,
      name: unit.name,
      tier: unit.tier,
      archetype: unit.archetype,
      element: unit.element,
      level: baseLevel + tierLvBonus,
      estimatedCp,
      maxHp: unit.maxHp,
      hp: unit.hp,
      atk: unitAtk,
      def: unitDef,
      maxArmor: unit.maxArmor,
      armor: unit.armor,
      shieldElement: unit.shieldElement,
      maxShield: unit.maxShield,
      shield: unit.shield,
      shieldReductionPct: unit.shieldReductionPct,
      effects: unit.effects,
      kit: unit.kit,
      isBossUnit: unit.isBossUnit,
    };
  }, [activeStage.enemyAtk, activeStage.recommendedCp, enemies, inspectedUid]);

  const renderTurnUnitCard = (unit: BattleEnemyUnit) => {
    const isFocused = focusedEnemy?.uid === unit.uid;
    const hpPct = Math.max(0, Math.min(100, (unit.hp / unit.maxHp) * 100));
    const armorPct = unit.maxArmor > 0 ? Math.max(0, Math.min(100, (unit.armor / unit.maxArmor) * 100)) : 0;
    const shieldPct = unit.maxShield > 0 ? Math.max(0, Math.min(100, (unit.shield / unit.maxShield) * 100)) : 0;
    const count = aliveEnemies.length;
    const spriteSize =
      count === 1
        ? unit.isBossUnit
          ? 122
          : 102
        : count <= 3
        ? unit.isBossUnit
          ? 80
          : 64
        : count === 4
        ? unit.isBossUnit
          ? 68
          : 54
        : unit.isBossUnit
        ? 64
        : 48;

    return (
      <div key={unit.uid} className="relative flex flex-col items-center group">
        {/* Per-unit Damage Popups */}
        <div className="absolute -top-8 left-1/2 -translate-x-1/2 pointer-events-none z-30 flex flex-col items-center">
          {popups
            .filter((p) => p.side === 'enemy' && p.targetUid === unit.uid)
            .map((p) => (
              <div
                key={p.id}
                style={{ transform: `translate(${p.xOffset}px, ${p.yOffset}px)` }}
              >
                <span
                  className={`animate-damage-pop pixel-dmg-text block font-extrabold whitespace-nowrap ${
                    p.isCrit
                      ? 'text-amber-300 text-base sm:text-lg'
                      : p.isWeak
                      ? 'text-cyan-300 text-xs sm:text-sm'
                      : 'text-white text-xs sm:text-sm'
                  }`}
                >
                  {p.text}
                </span>
              </div>
            ))}
        </div>

        {/* Slash VFX on hit */}
        {unit.slashColor && !activeVfx && (
          <svg
            width={Math.round(spriteSize * 0.8)}
            height={Math.round(spriteSize * 0.8)}
            viewBox="0 0 16 16"
            shapeRendering="crispEdges"
            className="pixelated absolute inset-0 m-auto pointer-events-none z-20 animate-slash"
            style={{ filter: `drop-shadow(0 0 8px ${unit.slashColor})` }}
          >
            <rect x="11" y="2" width="3" height="3" fill={unit.slashColor} />
            <rect x="8" y="5" width="4" height="3" fill="#FFFFFF" />
            <rect x="5" y="8" width="4" height="3" fill={unit.slashColor} />
            <rect x="2" y="11" width="4" height="3" fill={unit.slashColor} />
          </svg>
        )}

        {/* Focus Reticle + Quick Inspect Button */}
        {isFocused && aliveEnemies.length > 1 && (
          <span
            aria-hidden="true"
            className="absolute -top-2 right-5 z-20 text-amber-300 drop-shadow pointer-events-none"
          >
            <Crosshair className="w-3.5 h-3.5" />
          </span>
        )}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setFocusedUid(unit.uid);
            setInspectedUid(unit.uid);
          }}
          title={`Inspect ${unit.name}`}
          aria-label={`Inspect ${unit.name}`}
          className="absolute -top-2 right-0 z-25 w-5 h-5 rounded-md bg-[#0B0E14]/90 border border-slate-600 hover:border-amber-300 text-slate-200 hover:text-amber-300 flex items-center justify-center"
        >
          <Eye className="w-3 h-3" />
        </button>

        {/* Main Enemy Click Target (Targets first; clicking focused or sole enemy opens Inspector) */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (isFocused || aliveEnemies.length <= 1) {
              setFocusedUid(unit.uid);
              setInspectedUid(unit.uid);
            } else {
              setFocusedUid(unit.uid);
            }
          }}
          className={`flex flex-col items-center focus-visible:outline-none transition-transform ${
            isFocused ? 'scale-[1.04]' : 'opacity-90 hover:opacity-100'
          }`}
          title={`Click to ${isFocused || aliveEnemies.length <= 1 ? 'inspect' : 'target'} ${unit.name}`}
        >
          {/* Per-Unit Tier & General Badge */}
          {(unit.tier !== 'regular' || unit.isGeneralBoss) && (
            <div className="mb-0.5 flex items-center justify-center gap-1 pointer-events-none">
              <EnemyTierTag tier={unit.tier} compact />
              {unit.isGeneralBoss && (
                <span className="px-1 py-0.5 rounded bg-rose-950/90 border border-rose-500/60 text-rose-200 text-[8px] font-extrabold font-pixel leading-none">
                  GENERAL
                </span>
              )}
            </div>
          )}

          <MonsterSprite
            biome={activeStage.biome}
            isBoss={unit.isBossUnit || unit.tier !== 'regular'}
            tier={unit.tier}
            archetype={unit.archetype}
            element={unit.element}
            isHit={unit.isHit}
            hitColor={unit.slashColor}
            attackPhase={unit.attackPhase}
            attackGlowColor={unit.attackGlowColor}
            size={spriteSize}
          />

          <div className={count >= 4 ? 'w-20 sm:w-24 mt-0.5' : count >= 2 ? 'w-24 sm:w-28 mt-0.5' : 'w-40 mt-1'}>
            <div className="flex justify-between items-center text-[9px] sm:text-[10px] font-bold text-slate-100 font-mono-num gap-1 drop-shadow">
              <span className="truncate">{unit.name.split(',')[0]}</span>
              <span>{formatCompact(unit.hp)}</span>
            </div>

            {/* Elemental Shield Bar */}
            {unit.shield > 0 && (
              <div
                className="h-1.5 rounded-xs bg-[#0B0E14] border border-cyan-500/70 p-[1px] overflow-hidden mb-0.5"
                title={`${unit.shieldElement} Shield (${unit.shield}/${unit.maxShield})`}
              >
                <div
                  className="h-full bg-cyan-400 transition-all duration-200"
                  style={{ width: `${shieldPct}%` }}
                />
              </div>
            )}

            {/* Steel Armor Bar */}
            {unit.armor > 0 && (
              <div
                className="h-1.5 rounded-xs bg-[#0B0E14] border border-slate-400/70 p-[1px] overflow-hidden mb-0.5"
                title={`Steel Armor (${unit.armor}/${unit.maxArmor})`}
              >
                <div
                  className="h-full bg-slate-300 transition-all duration-200"
                  style={{ width: `${armorPct}%` }}
                />
              </div>
            )}

            {/* HP Bar */}
            <div
              className={`h-2 rounded-xs bg-[#0B0E14] border p-[1px] overflow-hidden ${
                isFocused ? 'border-amber-400' : 'border-slate-700'
              }`}
            >
              <div
                className={`h-full transition-all duration-200 ${
                  unit.tier === 'overlord'
                    ? 'bg-fuchsia-500'
                    : unit.tier === 'boss' || unit.tier === 'continent_boss'
                    ? 'bg-orange-500'
                    : unit.tier === 'miniboss'
                    ? 'bg-amber-400'
                    : unit.tier === 'elite'
                    ? 'bg-emerald-400'
                    : 'bg-rose-500'
                }`}
                style={{ width: `${hpPct}%` }}
              />
            </div>
            {unit.effects.length > 0 && (
              <div className="mt-0.5 flex flex-wrap justify-end gap-0.5">
                {unit.effects.map((ef) => (
                  <span
                    key={ef.id}
                    title={`${ef.name} (${ef.turns}T) · ${ef.desc}`}
                    className="inline-flex items-center gap-0.5 px-1 py-0.5 rounded bg-[#0B0E14]/90 border text-[8px] font-bold font-mono-num"
                    style={{ borderColor: ef.color, color: ef.color }}
                  >
                    <CombatEffectLogo effectId={ef.id} color={ef.color} size={11} framed={false} />
                    <span>
                      {ef.name} {ef.turns}T
                    </span>
                  </span>
                ))}
              </div>
            )}
          </div>
        </button>
      </div>
    );
  };

  return (
    <div className="flex flex-col bg-[#1B202C] rounded-2xl border-2 border-[#0B0E14] pixel-panel overflow-hidden">
      {/* Header Bar with Continent & Location + Combat Mode Switch */}
      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 bg-[#10141C] border-b border-slate-800 text-white flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          {dungeonRoom ? (
            <button
              type="button"
              onClick={dungeonRoom.onRetreat}
              className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold whitespace-nowrap"
            >
              Map
            </button>
          ) : trialStage ? (
            <button
              type="button"
              onClick={onExitTrial}
              className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold whitespace-nowrap"
            >
              Exit
            </button>
          ) : (
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={state.currentStage <= 1}
                onClick={() => onSelectStage(state.currentStage - 1)}
                className="w-7 h-7 rounded-lg bg-[#1D2330] border border-slate-700 hover:border-slate-500 disabled:opacity-35 flex items-center justify-center"
                aria-label="Previous stage"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={
                  state.currentStage >= state.highestStage ||
                  state.level <
                    (STAGES.find((s) => s.id === state.currentStage + 1)?.requiredHeroLevel ?? 1)
                }
                onClick={() => onSelectStage(state.currentStage + 1)}
                className="w-7 h-7 rounded-lg bg-[#1D2330] border border-slate-700 hover:border-slate-500 disabled:opacity-35 flex items-center justify-center"
                aria-label="Next stage"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="relative min-w-0">
            {dungeonRoom ? (
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-bold truncate font-pixel text-cyan-200">
                  {dungeonRoom.roomLabel}
                </div>
                <div className="text-[10px] text-slate-400 font-mono-num truncate">
                  Wave {waveIdx + 1}/{totalWaves} · {activeWave.eventTag}
                </div>
              </div>
            ) : trialStage ? (
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs sm:text-sm font-bold truncate font-pixel text-white">
                    {trialStage.code} - {trialStage.name}
                  </span>
                  {trialStage.isMercenaryAmbush && (
                    <span className="px-1.5 py-0.5 rounded bg-rose-600/90 border border-rose-300 text-[9px] font-extrabold font-pixel text-white shrink-0">
                      AMBUSH!
                    </span>
                  )}
                </div>
                <div className="text-[10px] text-slate-400 font-mono-num truncate">
                  {trialStage.chapterTitle ?? sceneInfo.locationLabel} · {trialStage.bossName} · {activeWave.eventTag}
                </div>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setStagePickerOpen((prev) => !prev)}
                  className="text-left group flex items-center gap-1.5 min-w-0 focus-visible:outline-none"
                  title="Select chapter or level"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1 text-xs sm:text-sm font-bold truncate font-pixel text-white group-hover:text-amber-200 transition-colors">
                      <span className="truncate">
                        {activeStage.code} - {activeStage.name}
                      </span>
                      <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono-num truncate">
                      {activeStage.chapterTitle ?? sceneInfo.locationLabel} · Wave {waveIdx + 1}/{totalWaves} ·{' '}
                      {activeWave.eventTag}
                    </div>
                  </div>
                </button>

                {stagePickerOpen && (
                  <div className="absolute left-0 top-full mt-2 z-40 w-[300px] sm:w-[360px] max-h-[340px] overflow-y-auto rounded-xl bg-[#111622] border-2 border-slate-700 shadow-2xl p-2.5 space-y-2.5">
                    {storyChapters.map((ch) => {
                      const isCurrentChapter = ch.stages.some((s) => s.id === activeStage.id);
                      const chapterReqLv = ch.stages[0]?.requiredHeroLevel ?? 1;
                      const levelLocked = state.level < chapterReqLv;
                      return (
                        <div
                          key={ch.chapterTitle}
                          className={`rounded-lg p-2 border ${
                            isCurrentChapter
                              ? 'bg-[#1D2537] border-amber-400/60'
                              : 'bg-[#171C28] border-slate-800'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <span className="text-[10px] font-bold text-amber-200 font-pixel flex items-center gap-1.5">
                              <span>{ch.chapterTitle}</span>
                              {chapterReqLv > 1 && (
                                <span
                                  className={`font-mono-num text-[9px] px-1 py-0.5 rounded ${
                                    levelLocked
                                      ? 'bg-rose-950 text-rose-300 border border-rose-500/40'
                                      : 'bg-emerald-950/60 text-emerald-300'
                                  }`}
                                >
                                  {levelLocked ? `🔒 Lv.${chapterReqLv}` : `Lv.${chapterReqLv}+`}
                                </span>
                              )}
                            </span>
                            <span className="text-[10px] text-slate-400 truncate">
                              {ch.name}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {ch.stages.map((st) => {
                              const reqLv = st.requiredHeroLevel ?? 1;
                              const unlocked = st.id <= state.highestStage && state.level >= reqLv;
                              const isCurrent = st.id === activeStage.id;
                              return (
                                <button
                                  key={st.id}
                                  type="button"
                                  disabled={!unlocked}
                                  onClick={() => {
                                    onSelectStage(st.id);
                                    setStagePickerOpen(false);
                                  }}
                                  className={`px-2 py-1 rounded text-[10px] font-mono-num font-bold transition-colors ${
                                    isCurrent
                                      ? 'bg-amber-400 text-[#0B0E14]'
                                      : unlocked
                                      ? 'bg-[#252D40] text-slate-100 hover:bg-sky-600'
                                      : 'bg-[#0F131C] text-slate-600 cursor-not-allowed'
                                  }`}
                                >
                                  {st.code}
                                  {!unlocked && st.levelInChapter === 1 ? ' 🔒' : ''}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Speed, Auto & Advance */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center rounded-lg bg-[#0B0E14] border border-slate-700 p-0.5">
            {([1, 2, 3] as BattleSpeed[]).map((spd) => (
              <button
                key={spd}
                type="button"
                onClick={() => onSetBattleSpeed(spd)}
                className={`px-2 py-1 rounded-md text-[10px] font-mono-num font-extrabold transition-colors ${
                  battleSpeed === spd
                    ? 'bg-amber-400 text-[#0B0E14]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onToggleAuto}
            className={`pixel-btn flex items-center gap-1 px-2.5 py-1.5 rounded-lg border-2 border-[#0B0E14] text-[11px] font-extrabold whitespace-nowrap ${
              state.autoBattle
                ? 'bg-[#B9D86A] text-[#0B0E14]'
                : 'bg-[#252B3B] text-white hover:bg-[#2F374B]'
            }`}
          >
            {state.autoBattle ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            <span>AUTO</span>
          </button>

          {!trialStage && (
            <button
              type="button"
              onClick={onToggleAutoAdvance}
              title="Automatically proceed to the next level/chapter once cleared"
              className={`pixel-btn flex items-center gap-1 px-2 py-1.5 rounded-lg border-2 border-[#0B0E14] text-[10px] font-extrabold whitespace-nowrap ${
                state.autoAdvance ?? true
                  ? 'bg-sky-400 text-[#0B0E14]'
                  : 'bg-[#252B3B] text-slate-300 hover:bg-[#2F374B]'
              }`}
            >
              <FastForward className="w-3 h-3" />
              <span>{(state.autoAdvance ?? true) ? 'NEXT' : 'FARM'}</span>
            </button>
          )}
          {!trialStage && onOpenDirectory && (
            <button
              type="button"
              onClick={onOpenDirectory}
              title="Open Fight Directory (Dungeons, Material Realms, Cathedral, Bosses)"
              className="pixel-btn flex items-center gap-1 px-2.5 py-1.5 rounded-lg border-2 border-[#0B0E14] bg-amber-400 hover:bg-amber-300 text-[#0B0E14] text-[10px] font-extrabold whitespace-nowrap"
            >
              <Swords className="w-3 h-3" />
              <span>Directory</span>
            </button>
          )}
        </div>
      </div>

      {/* Combat Canvas with Pixel Continent & Location Scenery */}
      <div
        className={`relative h-[272px] sm:h-[330px] bg-[#0B0E14] p-2.5 sm:p-4 flex flex-col justify-between overflow-hidden ${
          arenaShake === 'ult'
            ? 'animate-arena-mega-shake'
            : arenaShake === 'hit'
            ? 'animate-arena-shake'
            : ''
        }`}
      >
        <PixelBattleScenery
          theme={sceneInfo.theme}
          chaosRiftOverlay={sceneInfo.chaosRiftOverlay}
        />

        {/* Spotlight Dim during Ultimate Cut-In */}
        {ultCutIn && (
          <div className="absolute inset-0 bg-[#050811]/60 pointer-events-none z-25 transition-opacity" />
        )}

        <div className="relative z-20 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono-num font-bold text-slate-100 drop-shadow pointer-events-none">
              {turnPhase === 'hero' ? 'Your Turn' : 'Enemy Turn'}
            </span>
            {focusedEnemy && (
              <button
                type="button"
                onClick={() => setInspectedUid(focusedEnemy.uid)}
                className="px-2 py-0.5 rounded-md bg-[#0B0E14]/85 border border-slate-600 hover:border-amber-300 text-[10px] font-bold text-amber-200 flex items-center gap-1"
              >
                <Eye className="w-3 h-3" />
                <span>Inspect</span>
              </button>
            )}
          </div>
          <div className="flex items-center gap-1.5 text-[10px] font-bold font-mono-num text-amber-200 max-w-[230px] drop-shadow pointer-events-none">
            {leadIntent.kind === 'skill' && leadIntent.skill && (
              <EnemySkillLogo skill={leadIntent.skill} size={18} />
            )}
            <span className="truncate">
              Intent: {intentText}
              {aliveEnemies.length >= 2 ? ' (+Flank)' : ''}
            </span>
          </div>
        </div>

        {/* Enemy Skill Callout */}
        {enemyCallout && !ultCutIn && (
          <div
            key={enemyCallout.id}
            className="absolute top-12 right-4 z-30 pointer-events-none"
          >
            <div
              className="animate-skill-callout px-2.5 py-1 rounded-xl bg-[#0B0E14]/90 border-2 flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wide whitespace-nowrap shadow-lg"
              style={{
                borderColor: enemyCallout.color,
                color: enemyCallout.color,
                boxShadow: `0 0 14px ${enemyCallout.color}66`,
              }}
            >
              <EnemySkillLogo skill={enemyCallout.skill} size={22} />
              <span>{enemyCallout.name}</span>
            </div>
          </div>
        )}

        {/* Standard Skill Callout Pop-up */}
        {skillCallout && !ultCutIn && (
          <div
            key={skillCallout.id}
            className="absolute top-10 left-1/2 -translate-x-1/2 z-30 pointer-events-none"
          >
            <div
              className="animate-skill-callout px-3 py-1.5 rounded-xl bg-[#0B0E14]/90 border-2 flex items-center gap-2 shadow-xl whitespace-nowrap"
              style={{
                borderColor: skillCallout.skill.color,
                boxShadow: `0 0 16px ${skillCallout.skill.color}88`,
              }}
            >
              <SkillEmblem
                skill={skillCallout.skill}
                size={22}
                rarity={state.skillRarities?.[skillCallout.skill.id] ?? 'common'}
                stars={state.skillStars?.[skillCallout.skill.id] ?? 0}
              />
              <span
                className="pixel-dmg-text text-xs sm:text-sm font-extrabold uppercase tracking-wide"
                style={{ color: skillCallout.skill.color }}
              >
                {skillCallout.skill.name}
              </span>
            </div>
          </div>
        )}

        {/* SAO-Style Ultimate Cut-In Banner */}
        {ultCutIn && (
          <div
            key={ultCutIn.id}
            className="absolute inset-x-0 top-1/2 -translate-y-1/2 z-35 pointer-events-none px-2"
          >
            <div
              className="animate-ult-cutin relative overflow-hidden rounded-xl border-y-4 border-x-2 py-2 px-4 flex items-center justify-between gap-3 bg-[#080C17]/95"
              style={{
                borderColor: ultCutIn.skill.color,
                boxShadow: `0 0 28px ${ultCutIn.skill.color}`,
              }}
            >
              <div
                className="absolute inset-0 opacity-25 animate-speed-lines"
                style={{
                  backgroundImage: `repeating-linear-gradient(90deg, transparent 0px, transparent 18px, ${ultCutIn.skill.color} 18px, ${ultCutIn.skill.color} 22px)`,
                }}
              />
              <div className="relative z-10 flex items-center gap-3 min-w-0">
                <div className="shrink-0 -my-3">
                  <HeroSprite
                    heroClass={state.heroClass}
                    outfitId={state.outfitId}
                    equipped={state.equipped}
                    action="attack"
                    skillGlowColor={ultCutIn.skill.color}
                    isUltimateCast
                    size={68}
                  />
                </div>
                <div className="min-w-0">
                  <div className="text-[9px] sm:text-[10px] font-pixel font-extrabold text-amber-200 tracking-widest uppercase">
                    ✦ Light Ultimate ✦
                  </div>
                  <div className="pixel-dmg-text text-base sm:text-xl font-extrabold text-white truncate">
                    {ultCutIn.skill.name.toUpperCase()}
                  </div>
                </div>
              </div>
              <div className="relative z-10 shrink-0">
                <SkillEmblem
                  skill={ultCutIn.skill}
                  size={42}
                  rarity={state.skillRarities?.[ultCutIn.skill.id] ?? 'common'}
                  stars={state.skillStars?.[ultCutIn.skill.id] ?? 0}
                />
              </div>
            </div>
          </div>
        )}

        {/* OA Skill VFX Overlay */}
        {activeVfx && (
          <SkillBattleVfx
            vfx={activeVfx}
            heroAnchor={{ x: 22, y: 58 }}
            enemyAnchor={{ x: 74, y: 52 }}
          />
        )}

        {/* Turn-Based Fighters Stage */}
        <div className="relative z-10 flex items-end justify-between px-1 sm:px-4 my-auto gap-2">
            {/* Hero Side */}
            <div className="relative flex flex-col items-center shrink-0">
              {enemySlashVfx && (
                <svg
                  key={enemySlashVfx.id}
                  width="96"
                  height="96"
                  viewBox="0 0 16 16"
                  shapeRendering="crispEdges"
                  className="pixelated absolute inset-0 m-auto pointer-events-none z-25 animate-slash"
                  style={{ filter: `drop-shadow(0 0 10px ${enemySlashVfx.color})` }}
                >
                  <rect x="2" y="2" width="3" height="3" fill={enemySlashVfx.color} />
                  <rect x="5" y="5" width="4" height="3" fill="#FFFFFF" />
                  <rect x="8" y="8" width="4" height="3" fill={enemySlashVfx.color} />
                  <rect x="11" y="11" width="3" height="3" fill={enemySlashVfx.color} />
                </svg>
              )}

              <div className="absolute -top-8 left-1/2 -translate-x-1/2 pointer-events-none z-30 flex flex-col items-center">
                {popups
                  .filter((p) => p.side === 'hero')
                  .map((p) => (
                    <div
                      key={p.id}
                      style={{ transform: `translate(${p.xOffset}px, ${p.yOffset}px)` }}
                    >
                      <span
                        className={`animate-damage-pop pixel-dmg-text block font-extrabold text-sm whitespace-nowrap ${
                          p.isHeal ? 'text-emerald-300' : 'text-rose-400'
                        }`}
                      >
                        {p.text}
                      </span>
                    </div>
                  ))}
              </div>

              {familiarCallout && (
                <div
                  key={familiarCallout.id}
                  className="animate-skill-callout absolute -top-11 left-0 z-30 pointer-events-none"
                >
                  <div
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0B0E14]/95 border-2 shadow-xl whitespace-nowrap"
                    style={{
                      borderColor: familiarCallout.color,
                      boxShadow: `0 0 12px ${familiarCallout.color}66`,
                    }}
                  >
                    <Sparkles className="w-3 h-3 shrink-0" style={{ color: familiarCallout.color }} />
                    <span className="text-[10px] font-extrabold font-pixel text-white">
                      {familiarCallout.name} · {familiarCallout.skillName}
                    </span>
                  </div>
                </div>
              )}

              <div className="flex items-end">
                {activeFamiliar && familiarProfile && (
                  <div className="-mr-4 mb-1 flex flex-col items-center">
                    <div
                      className={`transition-transform duration-150 ${
                        familiarAction === 'windup'
                          ? '-translate-x-1 scale-105'
                          : familiarAction === 'attack'
                          ? 'translate-x-6 -translate-y-2 scale-115'
                          : ''
                      }`}
                      style={
                        familiarAction === 'attack'
                          ? { filter: `drop-shadow(0 0 10px ${activeFamiliar.primaryColor})` }
                          : undefined
                      }
                    >
                      <FamiliarSprite familiarId={activeFamiliar.id} size={48} />
                    </div>
                    <div className="flex items-center gap-0.5 mt-0.5 px-1 py-0.5 rounded bg-[#0B0E14]/85 border border-slate-700/80">
                      {Array.from({ length: familiarProfile.cooldownTurns }, (_, idx) => {
                        const filled = idx < familiarCharge;
                        return (
                          <span
                            key={idx}
                            className="w-2 h-1 rounded-xs transition-colors"
                            style={{
                              backgroundColor: filled
                                ? activeFamiliar.primaryColor
                                : '#334155',
                            }}
                          />
                        );
                      })}
                    </div>
                  </div>
                )}
                <HeroSprite
                  heroClass={state.heroClass}
                  outfitId={state.outfitId}
                  equipped={state.equipped}
                  action={heroAction}
                  skillGlowColor={heroGlowColor}
                  isUltimateCast={isUltimateCast}
                  size={112}
                />
              </div>

              <div className="w-32 sm:w-36 mt-1">
                <div className="flex justify-between text-[10px] font-bold text-slate-100 font-mono-num drop-shadow">
                  <span>{state.heroName}{guarding ? ' 🛡' : ''}</span>
                  <span>{formatCompact(heroHp)}</span>
                </div>
                <div className="h-2.5 rounded-xs bg-[#0B0E14] border border-slate-700 p-[1px] overflow-hidden">
                  <div
                    className="h-full bg-emerald-400 transition-all duration-200"
                    style={{ width: `${heroHpPct}%` }}
                  />
                </div>
                {heroEffects.length > 0 && (
                  <div className="mt-1 flex flex-wrap gap-1">
                    {heroEffects.map((ef) => (
                      <span
                        key={ef.id}
                        title={`${ef.name} (${ef.turns}T) · ${ef.desc}`}
                        className="inline-flex items-center gap-1 px-1 py-0.5 rounded bg-[#0B0E14]/90 border text-[8px] font-bold font-mono-num"
                        style={{ borderColor: ef.color, color: ef.color }}
                      >
                        <CombatEffectLogo effectId={ef.id} color={ef.color} size={12} framed={false} />
                        <span>
                          {ef.name} {ef.turns}T
                        </span>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Enemy Pack Formation: Staggered 2-Row (Max 3 Back Line, Max 2 Front Line) */}
            <div className="flex flex-col items-end justify-end gap-1 flex-1 min-w-0">
              {backRowEnemies.length > 0 && (
                <div className="flex items-end justify-center gap-2 sm:gap-3.5 pl-4 sm:pl-10 pr-1 -mb-1 opacity-95">
                  {backRowEnemies.map(renderTurnUnitCard)}
                </div>
              )}
              <div className="flex items-end justify-center gap-2.5 sm:gap-4 pr-3 sm:pr-8 relative z-10">
                {frontRowEnemies.map(renderTurnUnitCard)}
              </div>
            </div>
          </div>

        {defeated && (
          <div className="absolute inset-0 z-30 bg-[#0B0E14]/88 flex flex-col items-center justify-center p-4 text-white text-center">
            <div className="text-base font-extrabold font-pixel text-rose-400">Defeated</div>
            {defeatLossSummary &&
              (defeatLossSummary.goldLost > 0 ||
                defeatLossSummary.oreLost > 0 ||
                defeatLossSummary.woodLost > 0 ||
                defeatLossSummary.stoneLost > 0) && (
                <div className="mt-1.5 px-3 py-1 rounded-lg bg-rose-950/75 border border-rose-500/60 text-[11px] font-mono-num text-rose-200">
                  Plundered:{' '}
                  {[
                    defeatLossSummary.goldLost > 0 ? `-${defeatLossSummary.goldLost}G` : null,
                    defeatLossSummary.oreLost > 0 ? `-${defeatLossSummary.oreLost} Ore` : null,
                    defeatLossSummary.woodLost > 0 ? `-${defeatLossSummary.woodLost} Wood` : null,
                    defeatLossSummary.stoneLost > 0 ? `-${defeatLossSummary.stoneLost} Stone` : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </div>
              )}
            <div className="mt-3 flex items-center gap-2">
              {trialStage && (
                <button
                  type="button"
                  onClick={onExitTrial}
                  className="pixel-btn flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1D2434] border-2 border-[#0B0E14] text-slate-200 hover:text-white text-xs font-extrabold"
                >
                  <span>Retreat</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleRevive}
                className="pixel-btn flex items-center gap-2 px-4 py-2 rounded-xl bg-[#B9D86A] border-2 border-[#0B0E14] text-[#0B0E14] text-xs font-extrabold"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Revive</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Mode Controls Strip + Light Meter */}
      <div className="px-3.5 py-2 bg-[#141822] border-t border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span className="text-xs font-medium text-slate-300 truncate">{battleLog}</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[10px] font-bold font-mono-num text-yellow-300">
            Light {lightCharge}%
          </span>
          <button
            type="button"
            disabled={!isTurnReady}
            onClick={handleBasicStrike}
            className="px-2.5 py-1 rounded-lg bg-[#252B3B] border border-slate-600 hover:border-amber-300 text-xs font-extrabold text-white flex items-center gap-1 disabled:opacity-40"
          >
            <Swords className="w-3.5 h-3.5 text-amber-300" />
            <span>Strike</span>
          </button>
          <button
            type="button"
            disabled={!isTurnReady}
            onClick={handleGuard}
            className="px-2.5 py-1 rounded-lg bg-[#252B3B] border border-slate-600 hover:border-sky-300 text-xs font-extrabold text-white flex items-center gap-1 disabled:opacity-40"
          >
            <Shield className="w-3.5 h-3.5 text-sky-300" />
            <span>Guard</span>
          </button>
        </div>
      </div>

      {/* 3 Elemental Skills + 1 Pure Light Class Ultimate */}
      <div className="p-3 bg-[#1B202C] border-t border-slate-800 grid grid-cols-4 gap-2">
        {[0, 1, 2].map((index) => {
          const skill = activeLoadout.elemSkills[index];
          if (!skill) {
            return (
              <div
                key={`empty_${index}`}
                className="relative flex flex-col items-center justify-center p-2 rounded-xl border-2 border-dashed border-slate-700 bg-[#131722]/70 opacity-75"
              >
                <span className="absolute top-1 left-1.5 text-[10px] font-bold text-slate-500 font-mono-num">
                  {index + 1}
                </span>
                <Lock className="w-4 h-4 text-slate-500 mb-1" />
                <span className="text-[10px] font-bold text-slate-500 text-center">Pray</span>
              </div>
            );
          }

          const cd = cooldowns[skill.id] ?? 0;
          const lv = state.skillLevels[skill.id] ?? 1;
          const rarity = state.skillRarities?.[skill.id] ?? 'common';
          const stars = state.skillStars?.[skill.id] ?? 0;
          const scaled = getSkillScaling(skill, lv, rarity, stars);
          const cdLabel = `${skill.cooldownTurns}T`;
          const ready = cd <= 0 && !defeated && turnPhase === 'hero';

          return (
            <button
              key={skill.id}
              type="button"
              onClick={() => castSkill(skill)}
              disabled={!ready}
              title={`${skill.name} · ${scaled.flatAtk} + ${scaled.atkPercent}% ATK · ${cdLabel} CD`}
              className={`pixel-btn relative flex flex-col items-center justify-center p-2 rounded-xl border-2 transition-all ${
                ready
                  ? 'bg-[#252B3B] border-[#0B0E14] hover:border-slate-500'
                  : 'bg-[#141822] border-[#0B0E14] opacity-65 cursor-not-allowed'
              }`}
            >
              <span className="absolute top-1 left-1.5 text-[10px] font-bold text-slate-400 font-mono-num">
                {index + 1}
              </span>
              <span className="absolute top-1 right-1.5 text-[9px] font-bold text-slate-400 font-mono-num">
                {cdLabel}
              </span>
              <SkillEmblem
                skill={skill}
                size={42}
                level={lv}
                rarity={rarity}
                stars={stars}
              />
              <span className="mt-1 text-[10px] font-bold text-slate-100 leading-tight text-center line-clamp-1">
                {skill.name}
              </span>
              {cd > 0 && (
                <div className="absolute inset-0 rounded-xl bg-[#0B0E14]/80 flex items-center justify-center text-amber-300 font-mono-num font-extrabold text-sm">
                  {Math.ceil(cd)}T
                </div>
              )}
            </button>
          );
        })}

        {/* Pure Light Class Ultimate (Slot 4) */}
        {(() => {
          const ult = activeLoadout.ult;
          const ultReady = lightCharge >= 100 && !defeated && turnPhase === 'hero';
          return (
            <button
              key={ult.id}
              type="button"
              onClick={() => castSkill(ult)}
              disabled={!ultReady}
              className={`pixel-btn relative flex flex-col items-center justify-center p-2 rounded-xl border-2 transition-all ${
                ultReady
                  ? 'bg-[#2D2514] border-yellow-400 hover:brightness-110'
                  : 'bg-[#141822] border-[#0B0E14] opacity-75 cursor-not-allowed'
              }`}
            >
              <span className="absolute top-1 left-1.5 text-[10px] font-bold text-yellow-300 font-mono-num">
                4
              </span>
              <SkillEmblem
                skill={ult}
                size={42}
                level={state.skillLevels[ult.id] ?? 1}
                rarity={state.skillRarities?.[ult.id] ?? 'common'}
                stars={state.skillStars?.[ult.id] ?? 0}
              />
              <span className="mt-1 text-[10px] font-bold text-yellow-200 leading-tight text-center line-clamp-1">
                {ult.name}
              </span>
              {lightCharge < 100 && (
                <div className="absolute inset-0 rounded-xl bg-[#0B0E14]/75 flex items-center justify-center text-yellow-300 font-mono-num font-extrabold text-xs">
                  {lightCharge}%
                </div>
              )}
            </button>
          );
        })()}
      </div>

      {inspectedEnemyData && (
        <EnemyInspectorModal
          enemy={inspectedEnemyData}
          biome={activeStage.biome}
          isFocused={focusedEnemy?.uid === inspectedEnemyData.uid}
          onFocusTarget={() => setFocusedUid(inspectedEnemyData.uid)}
          onClose={() => setInspectedUid(null)}
        />
      )}
    </div>
  );
};
