import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActiveMercenaryTracker,
  CharacterDrawer,
  ContinentDef,
  EquipSlot,
  FamiliarSkillNodeId,
  GameState,
  GearItem,
  HeroClassId,
  MaterialBag,
  NavTab,
  RaidFactionId,
  Rarity,
  SettlementDef,
  StageDef,
  TownThreatState,
  TrainingBatch,
  TroopUnitId,
} from './types/game';
import {
  FAMILIARS,
  FROSTCROWN_HARD_STAGE,
  FROSTCROWN_TRIAL_STAGE,
  GEAR_CATALOG,
  MAX_CH1_FAMILIAR_LEVEL,
  MAX_CH1_RANK_INDEX,
  MAX_CH1_SKILL_LEVEL,
  MAX_CH1_SKILL_RARITY,
  MAX_CH1_SLOT_LEVEL,
  MAX_HERO_LEVEL,
  MAX_HUB_UPGRADE_LEVEL,
  MAX_MATERIAL_SWEEPS_PER_DAY,
  PELAGOS_PROMO_MATERIALS,
  PROLOGUE_STORY_LOOT_TABLE,
  PelagosPromoMaterialKey,
  QUESTS,
  RARITY_CONFIG,
  RARITY_ORDER,
  RANK_TIERS,
  SEAL_SHARD_COST,
  SKILLS,
  SKILL_MAX_STARS,
  STAGES,
  autoEquipBestGear,
  autoEquipBestSkills,
  canAffordGearUpgrade,
  canEquipGear,
  computeHeroStats,
  createGearItem,
  createInitialState,
  getDefaultSkillsForClass,
  getExpForNextLevel,
  getHubUpgradeCost,
  getNextSkillRarity,
  getRankPromotionCost,
  getSkillAscendShardCost,
  getSkillStarShardCost,
  getSlotUpgradeCost,
  getSkillUpgradeEssenceCost,
  getSkillUpgradeGoldCost,
  getTodayDayKey,
  getWorldBossStats,
  isHubConquered,
  isPrologueCleared,
  isUpgradeableHubTier,
  rollLootFromTable,
} from './data/gameData';
import {
  getFamiliarNodeRank,
  getFamiliarSkillCost,
  getFamiliarSkillTree,
  getFamiliarTrainCost,
  isFamiliarMilestoneUnlocked,
  isFamiliarNodeUnlocked,
} from './data/familiarData';
import {
  CATHEDRAL_GOALS,
  CATHEDRAL_KEY_MAX,
  CATHEDRAL_TOTAL_FLOORS,
  createCathedralStageDef,
  regenCathedralKeys,
} from './data/cathedralData';
import {
  CONTINENTS,
  HIDDEN_CHAOS_CONTINENT,
  PelagosContractDef,
  getPoiAccessGate,
} from './data/worldMapData';
import {
  MEGACAMP_INFO,
  MEGACAMP_SUPPRESS_DURATION_MS,
  RAID_FACTIONS,
  RAID_ROLL_INTERVAL_MS,
  TROOP_UNITS,
  TROOP_UNIT_IDS,
  createEmptyTroops,
  getAllConqueredHubs,
  getCampDisplayName,
  getRecaptureRequiredTroops,
  getSourceCampForTown,
  getTotalTroopCount,
  getTownDefenseTotal,
  getTownGarrisonCap,
  getTrainBatchCost,
  normalizeTroops,
  resolveActiveTrainingQueue,
  rollNextTownThreat,
} from './data/troopData';
import { sound } from './utils/sound';
import { CharacterStage } from './components/CharacterStage';
import { BottomDock } from './components/BottomDock';
import { BattleArena } from './components/BattleArena';
import { DungeonCollectPayload, DungeonRunView } from './components/DungeonRunView';
import { DungeonDifficulty } from './data/dungeonData';
import { PrayerRewardItem, SanctuaryView } from './components/SanctuaryView';
import { SettlementView } from './components/SettlementView';
import { QuestsView } from './components/QuestsView';
import { TrialsView } from './components/TrialsView';
import { CodexView } from './components/CodexView';
import { MercenariesView } from './components/MercenariesView';
import { OrderView } from './components/OrderView';
import { resolveEnemyCodexIds, resolveGearCodexTokens } from './data/codexData';
import {
  MERC_TRUCE_DURATION_MS,
  MercenaryDef,
  getMercenaryBribeCost,
  getMercenaryById,
  getMercenaryScaledRewards,
  getMercenarySealPerks,
  stepActiveMercenaries,
  syncActiveMercenaries,
} from './data/mercenaryData';
import { OrderNodeDef } from './data/orderData';
import { WorldMap3D } from './components/WorldMap3D';
import { ResourceHeaderBar } from './components/ResourceHeaderBar';
import { CathedralDirectoryModal } from './components/CathedralDirectoryModal';
import {
  ClassModal,
  EquipmentModal,
  FamiliarModal,
  OutfitModal,
  ProfileModal,
  RankModal,
  SkillModal,
  StatsModal,
} from './components/Modals';

const SAVE_KEY = 'sword_x_staff_save_v3';

function migrateRarity(raw?: string): Rarity {
  if (raw && RARITY_ORDER.includes(raw as Rarity)) {
    return raw as Rarity;
  }
  return 'common';
}

function migrateGear(item: GearItem | null | undefined): GearItem | null {
  if (!item) return null;
  const catalogMatch = GEAR_CATALOG.find(
    (e) => e.id === item.templateId || e.name === item.name
  );
  const { enhanceLevel: _legacyEnh, ...rest } = item;
  return {
    ...rest,
    tier: typeof item.tier === 'number' ? item.tier : catalogMatch?.tier ?? 0,
    rarity: catalogMatch?.rarity ?? migrateRarity(item.rarity),
    classVariant: catalogMatch?.classVariant ?? item.classVariant ?? 'neutral',
  };
}

function parseSavedState(raw: string): GameState | null {
  try {
    const parsed = JSON.parse(raw) as Partial<GameState>;
    if (!parsed || typeof parsed !== 'object') return null;
    const base = createInitialState();
    const rawClass = parsed.heroClass as string | undefined;

    let heroClass: HeroClassId = base.heroClass;
    if (rawClass === 'swordsman' || rawClass === 'bladewarden') {
      heroClass = 'swordsman';
    } else if (
      rawClass === 'mage' ||
      rawClass === 'sorcerer' ||
      rawClass === 'spellblade'
    ) {
      heroClass = 'mage';
    }

    const classDefaults = getDefaultSkillsForClass(heroClass);
    const mergedUnlocked = Array.from(
      new Set([...(base.unlockedSkills ?? []), ...(parsed.unlockedSkills ?? [])])
    ).filter((id) => SKILLS.some((s) => s.id === id && s.origin === 'Light'));

    const validEquippedSkills = (parsed.equippedSkills ?? []).filter((id) =>
      SKILLS.some(
        (s) =>
          s.id === id &&
          s.classType === heroClass &&
          s.origin === 'Light' &&
          !s.isUltimate &&
          mergedUnlocked.includes(id)
      )
    );

    const equippedRaw = { ...base.equipped, ...(parsed.equipped ?? {}) };
    const equipped: Record<EquipSlot, GearItem | null> = {
      weapon: migrateGear(equippedRaw.weapon),
      offhand: migrateGear(equippedRaw.offhand),
      helm: migrateGear(equippedRaw.helm),
      armor: migrateGear(equippedRaw.armor),
      boots: migrateGear(equippedRaw.boots),
    };

    const inventory = Array.isArray(parsed.inventory)
      ? parsed.inventory.map(migrateGear).filter((g): g is GearItem => Boolean(g))
      : base.inventory;

    const slotLevels: Record<EquipSlot, number> = {
      weapon: Math.max(
        1,
        Math.min(
          MAX_CH1_SLOT_LEVEL,
          parsed.slotLevels?.weapon ?? equippedRaw.weapon?.enhanceLevel ?? base.slotLevels.weapon
        )
      ),
      offhand: Math.max(
        1,
        Math.min(
          MAX_CH1_SLOT_LEVEL,
          parsed.slotLevels?.offhand ?? equippedRaw.offhand?.enhanceLevel ?? base.slotLevels.offhand
        )
      ),
      helm: Math.max(
        1,
        Math.min(
          MAX_CH1_SLOT_LEVEL,
          parsed.slotLevels?.helm ?? equippedRaw.helm?.enhanceLevel ?? base.slotLevels.helm
        )
      ),
      armor: Math.max(
        1,
        Math.min(
          MAX_CH1_SLOT_LEVEL,
          parsed.slotLevels?.armor ?? equippedRaw.armor?.enhanceLevel ?? base.slotLevels.armor
        )
      ),
      boots: Math.max(
        1,
        Math.min(
          MAX_CH1_SLOT_LEVEL,
          parsed.slotLevels?.boots ?? equippedRaw.boots?.enhanceLevel ?? base.slotLevels.boots
        )
      ),
    };

    return {
      ...base,
      ...parsed,
      heroClass,
      energy:
        typeof parsed.energy === 'number'
          ? Math.max(0, Math.min(300, parsed.energy))
          : base.energy,
      prayerSeals: typeof parsed.prayerSeals === 'number' ? parsed.prayerSeals : base.prayerSeals,
      skillEssence:
        typeof parsed.skillEssence === 'number' ? parsed.skillEssence : base.skillEssence,
      prayersToday: typeof parsed.prayersToday === 'number' ? parsed.prayersToday : base.prayersToday,
      prayerPity: typeof parsed.prayerPity === 'number' ? parsed.prayerPity : base.prayerPity,
      prayerFocusClass:
        parsed.prayerFocusClass === 'swordsman' || parsed.prayerFocusClass === 'mage'
          ? parsed.prayerFocusClass
          : heroClass,
      classBadges: { ...base.classBadges, ...(parsed.classBadges ?? {}) },
      level: Math.max(1, Math.min(MAX_HERO_LEVEL, Math.floor(Number(parsed.level ?? base.level)))),
      materials: {
        ore: parsed.materials?.ore ?? base.materials.ore,
        refinedOre: parsed.materials?.refinedOre ?? base.materials.refinedOre,
        astralOre: parsed.materials?.astralOre ?? base.materials.astralOre,
        wood: parsed.materials?.wood ?? base.materials.wood,
        stone: parsed.materials?.stone ?? base.materials.stone,
        seaGlass: parsed.materials?.seaGlass ?? base.materials.seaGlass,
        coralAmber: parsed.materials?.coralAmber ?? base.materials.coralAmber,
        abyssalPearl: parsed.materials?.abyssalPearl ?? base.materials.abyssalPearl,
        spiritDew: parsed.materials?.spiritDew ?? base.materials.spiritDew,
        soulFruit: parsed.materials?.soulFruit ?? base.materials.soulFruit,
      },
      settlementLevels:
        parsed.settlementLevels && typeof parsed.settlementLevels === 'object'
          ? parsed.settlementLevels
          : base.settlementLevels,
      slotLevels,
      equipped,
      inventory,
      unlockedSkills: mergedUnlocked,
      equippedSkills:
        validEquippedSkills.length > 0 ? validEquippedSkills.slice(0, 3) : classDefaults.equippedSkills,
      equippedUltimate: classDefaults.equippedUltimate,
      skillShards: { ...base.skillShards, ...(parsed.skillShards ?? {}) },
      skillRarities: (() => {
        const out: Record<string, Rarity> = { ...base.skillRarities };
        const maxSkillRarIdx = RARITY_ORDER.indexOf(MAX_CH1_SKILL_RARITY);
        if (parsed.skillRarities && typeof parsed.skillRarities === 'object') {
          Object.entries(parsed.skillRarities).forEach(([k, v]) => {
            const mig = migrateRarity(v as string);
            out[k] = RARITY_ORDER.indexOf(mig) > maxSkillRarIdx ? MAX_CH1_SKILL_RARITY : mig;
          });
        }
        return out;
      })(),
      skillStars: (() => {
        const out: Record<string, number> = { ...base.skillStars };
        if (parsed.skillStars && typeof parsed.skillStars === 'object') {
          Object.entries(parsed.skillStars).forEach(([k, v]) => {
            if (typeof v === 'number') {
              out[k] = Math.max(0, Math.min(SKILL_MAX_STARS, Math.floor(v)));
            }
          });
        }
        return out;
      })(),
      skillLevels: (() => {
        const out: Record<string, number> = { ...base.skillLevels };
        if (parsed.skillLevels && typeof parsed.skillLevels === 'object') {
          Object.entries(parsed.skillLevels).forEach(([k, v]) => {
            if (typeof v === 'number') {
              out[k] = Math.max(1, Math.min(MAX_CH1_SKILL_LEVEL, Math.floor(v)));
            }
          });
        }
        return out;
      })(),
      familiarUnlocked: Boolean(
        parsed.familiarUnlocked ||
          base.familiarUnlocked ||
          (typeof parsed.highestStage === 'number' && parsed.highestStage >= 18) ||
          (Array.isArray(parsed.reclaimedContinents) &&
            parsed.reclaimedContinents.includes('water'))
      ),
      activeFamiliarId:
        parsed.activeFamiliarId ??
        base.activeFamiliarId ??
        FAMILIARS[0].id,
      ownedFamiliars: (() => {
        const out: Record<string, number> = { ...base.ownedFamiliars };
        if (parsed.ownedFamiliars && typeof parsed.ownedFamiliars === 'object') {
          Object.entries(parsed.ownedFamiliars).forEach(([k, v]) => {
            if (typeof v === 'number' && v > 0) {
              out[k] = Math.max(1, Math.min(MAX_CH1_FAMILIAR_LEVEL, Math.floor(v)));
            }
          });
        }
        const famUnlocked = Boolean(
          parsed.familiarUnlocked ||
            base.familiarUnlocked ||
            (typeof parsed.highestStage === 'number' && parsed.highestStage >= 18) ||
            (Array.isArray(parsed.reclaimedContinents) &&
              parsed.reclaimedContinents.includes('water'))
        );
        if (famUnlocked) {
          out[FAMILIARS[0].id] = Math.max(1, out[FAMILIARS[0].id] ?? 1);
        }
        return out;
      })(),
      familiarSkillTrees: (() => {
        const out: Record<string, Record<string, number>> = {};
        if (parsed.familiarSkillTrees && typeof parsed.familiarSkillTrees === 'object') {
          Object.entries(parsed.familiarSkillTrees).forEach(([famId, tree]) => {
            if (tree && typeof tree === 'object') {
              const cleanTree: Record<string, number> = {};
              Object.entries(tree as Record<string, unknown>).forEach(([nId, rk]) => {
                if (typeof rk === 'number' && Number.isFinite(rk) && rk >= 0) {
                  cleanTree[nId] = Math.floor(rk);
                }
              });
              out[famId] = cleanTree;
            }
          });
        }
        return out;
      })(),
      combatMode: 'turn_based',
      battleSpeed: parsed.battleSpeed === 2 || parsed.battleSpeed === 3 ? parsed.battleSpeed : 1,
      autoAdvance: parsed.autoAdvance ?? true,
      statsTracker: {
        kills: parsed.statsTracker?.kills ?? base.statsTracker.kills,
        enhances: parsed.statsTracker?.enhances ?? base.statsTracker.enhances,
        prayers: parsed.statsTracker?.prayers ?? base.statsTracker.prayers,
        bosses: parsed.statsTracker?.bosses ?? base.statsTracker.bosses,
      },
      reclaimedContinents: (parsed.reclaimedContinents ?? base.reclaimedContinents).filter(
        (id) => id !== 'nexus'
      ),
      activatedShrines: Array.isArray(parsed.activatedShrines)
        ? parsed.activatedShrines
        : base.activatedShrines,
      salvagedNodes:
        parsed.salvagedNodes && typeof parsed.salvagedNodes === 'object'
          ? parsed.salvagedNodes
          : base.salvagedNodes,
      completedContracts: Array.isArray(parsed.completedContracts)
        ? parsed.completedContracts
        : base.completedContracts,
      clearedOutposts: Array.isArray(parsed.clearedOutposts)
        ? parsed.clearedOutposts
        : base.clearedOutposts,
      liberatedNodes: Array.isArray(parsed.liberatedNodes)
        ? parsed.liberatedNodes
        : base.liberatedNodes,
      discoveredLore: Array.isArray(parsed.discoveredLore)
        ? parsed.discoveredLore
        : base.discoveredLore,
      localeExplored:
        parsed.localeExplored && typeof parsed.localeExplored === 'object'
          ? parsed.localeExplored
          : {},
      smugglerUnlocked: Boolean(parsed.smugglerUnlocked ?? base.smugglerUnlocked),
      currentContinentId:
        parsed.currentContinentId && CONTINENTS.some((c) => c.id === parsed.currentContinentId)
          ? parsed.currentContinentId
          : base.currentContinentId,
      rankIndex: (() => {
        const savedLv = Math.max(
          1,
          Math.min(MAX_HERO_LEVEL, Number(parsed.level ?? base.level))
        );
        if (parsed.rankTierVersion === 2 && typeof parsed.rankIndex === 'number') {
          return Math.max(0, Math.min(MAX_CH1_RANK_INDEX, Math.floor(parsed.rankIndex)));
        }
        return Math.max(0, Math.min(MAX_CH1_RANK_INDEX, Math.floor((savedLv - 1) / 5)));
      })(),
      rankTierVersion: 2,
      codexGear: Array.isArray(parsed.codexGear) ? parsed.codexGear : base.codexGear,
      codexEnemies: Array.isArray(parsed.codexEnemies) ? parsed.codexEnemies : base.codexEnemies,
      armyReserve: (() => {
        const rawReserve = normalizeTroops(parsed.armyReserve);
        const rawQueue = Array.isArray(parsed.trainingQueue)
          ? (parsed.trainingQueue as TrainingBatch[]).filter(
              (b) => b && TROOP_UNIT_IDS.includes(b.unitId) && b.count > 0
            )
          : [];
        return resolveActiveTrainingQueue(rawQueue, rawReserve, Date.now()).nextReserve;
      })(),
      trainingQueue: (() => {
        const rawReserve = normalizeTroops(parsed.armyReserve);
        const rawQueue = Array.isArray(parsed.trainingQueue)
          ? (parsed.trainingQueue as TrainingBatch[]).filter(
              (b) => b && TROOP_UNIT_IDS.includes(b.unitId) && b.count > 0
            )
          : [];
        return resolveActiveTrainingQueue(rawQueue, rawReserve, Date.now()).nextQueue;
      })(),
      townGarrisons: (() => {
        const out: Record<string, ReturnType<typeof createEmptyTroops>> = {};
        if (parsed.townGarrisons && typeof parsed.townGarrisons === 'object') {
          Object.entries(parsed.townGarrisons).forEach(([townId, counts]) => {
            out[townId] = normalizeTroops(counts);
          });
        }
        return out;
      })(),
      townThreats:
        parsed.townThreats && typeof parsed.townThreats === 'object'
          ? (parsed.townThreats as Record<string, TownThreatState>)
          : base.townThreats,
      lastRaidRollAt:
        typeof parsed.lastRaidRollAt === 'number' ? parsed.lastRaidRollAt : Date.now(),
      cathedralHighestFloor: Math.max(
        0,
        Math.min(
          CATHEDRAL_TOTAL_FLOORS,
          Math.floor(Number(parsed.cathedralHighestFloor ?? base.cathedralHighestFloor ?? 0))
        )
      ),
      cathedralAutoClimb: Boolean(
        parsed.cathedralAutoClimb ?? base.cathedralAutoClimb ?? false
      ),
      cathedralKeys: Math.max(
        0,
        Math.min(
          CATHEDRAL_KEY_MAX,
          Math.floor(Number(parsed.cathedralKeys ?? base.cathedralKeys ?? CATHEDRAL_KEY_MAX))
        )
      ),
      cathedralLastKeyAt:
        typeof parsed.cathedralLastKeyAt === 'number' ? parsed.cathedralLastKeyAt : Date.now(),
      cathedralClaimedGoals: Array.isArray(parsed.cathedralClaimedGoals)
        ? parsed.cathedralClaimedGoals.filter((n): n is number => typeof n === 'number')
        : base.cathedralClaimedGoals ?? [],
      frostspireNormalCleared: Boolean(
        parsed.frostspireNormalCleared ?? base.frostspireNormalCleared ?? false
      ),
      frostspireHardCleared: Boolean(
        parsed.frostspireHardCleared ?? base.frostspireHardCleared ?? false
      ),
      frostspireCrests: Math.max(
        0,
        Math.floor(Number(parsed.frostspireCrests ?? base.frostspireCrests ?? 0))
      ),
      clearedMaterialDungeons: Array.isArray(parsed.clearedMaterialDungeons)
        ? parsed.clearedMaterialDungeons.filter((id): id is number => typeof id === 'number')
        : base.clearedMaterialDungeons ?? [],
      materialSweepsUsedToday:
        typeof parsed.materialSweepsUsedToday === 'number' && Number.isFinite(parsed.materialSweepsUsedToday)
          ? Math.max(0, Math.floor(parsed.materialSweepsUsedToday))
          : 0,
      materialSweepsDay:
        typeof parsed.materialSweepsDay === 'string'
          ? parsed.materialSweepsDay
          : getTodayDayKey(),
      raidSuppressionUntil:
        parsed.raidSuppressionUntil && typeof parsed.raidSuppressionUntil === 'object'
          ? {
              bandits:
                typeof parsed.raidSuppressionUntil.bandits === 'number'
                  ? parsed.raidSuppressionUntil.bandits
                  : undefined,
              darkness:
                typeof parsed.raidSuppressionUntil.darkness === 'number'
                  ? parsed.raidSuppressionUntil.darkness
                  : undefined,
            }
          : undefined,
      bountyHeat: Math.max(
        0,
        Math.min(5, Math.round(Number(parsed.bountyHeat ?? base.bountyHeat ?? 1)))
      ),
      bribedMercenaries:
        parsed.bribedMercenaries && typeof parsed.bribedMercenaries === 'object'
          ? Object.fromEntries(
              Object.entries(parsed.bribedMercenaries as Record<string, unknown>).filter(
                (entry): entry is [string, number] =>
                  typeof entry[0] === 'string' &&
                  typeof entry[1] === 'number' &&
                  Number.isFinite(entry[1]) &&
                  entry[1] > 0
              )
            )
          : base.bribedMercenaries ?? {},
      mercAmbushGraceUntil:
        typeof parsed.mercAmbushGraceUntil === 'number' &&
        Number.isFinite(parsed.mercAmbushGraceUntil)
          ? parsed.mercAmbushGraceUntil
          : base.mercAmbushGraceUntil ?? 0,
      discoveredMercenaries: Array.isArray(parsed.discoveredMercenaries)
        ? parsed.discoveredMercenaries.filter((id): id is string => typeof id === 'string')
        : base.discoveredMercenaries ?? [],
      defeatedMercenaries: Array.isArray(parsed.defeatedMercenaries)
        ? parsed.defeatedMercenaries.filter((id): id is string => typeof id === 'string')
        : base.defeatedMercenaries ?? [],
      activeMercenaries: Array.isArray(parsed.activeMercenaries)
        ? (parsed.activeMercenaries as ActiveMercenaryTracker[]).filter(
            (m) => m && typeof m.id === 'string' && typeof m.x === 'number' && typeof m.z === 'number'
          )
        : base.activeMercenaries ?? [],
      trackedMercenaryId:
        typeof parsed.trackedMercenaryId === 'string' ? parsed.trackedMercenaryId : null,
      orderClues: Array.isArray(parsed.orderClues)
        ? parsed.orderClues.filter((id): id is string => typeof id === 'string')
        : base.orderClues ?? [],
      revealedOrderNodes: Array.isArray(parsed.revealedOrderNodes)
        ? parsed.revealedOrderNodes.filter((id): id is string => typeof id === 'string')
        : base.revealedOrderNodes ?? [],
      defeatedOrderNodes: Array.isArray(parsed.defeatedOrderNodes)
        ? parsed.defeatedOrderNodes.filter((id): id is string => typeof id === 'string')
        : base.defeatedOrderNodes ?? [],
      lastSavedAt: typeof parsed.lastSavedAt === 'number' ? parsed.lastSavedAt : base.lastSavedAt,
    };
  } catch {
    return null;
  }
}

function loadSavedState(): GameState {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return createInitialState();
    return parseSavedState(raw) ?? createInitialState();
  } catch {
    return createInitialState();
  }
}

interface ActiveEncounter extends StageDef {
  continentId?: string;
  isContinentBoss?: boolean;
  encounterLabel?: string;
  contractId?: string;
  outpostId?: string;
  suppressFaction?: 'bandits' | 'darkness';
  liberateNodeId?: string;
  threatTownId?: string;
  threatFactionId?: RaidFactionId;
  threatRecaptureTroops?: number;
  mercenaryId?: string;
  isMercenaryAmbush?: boolean;
  mercenaryRewardMult?: number;
  orderNodeId?: string;
}

export default function App() {
  const [state, setState] = useState<GameState>(() => {
    const initial = loadSavedState();
    return {
      ...initial,
      activeMercenaries: syncActiveMercenaries(initial),
    };
  });
  const [activeTab, setActiveTab] = useState<NavTab>('settlement');
  const [focusedWorldTownId, setFocusedWorldTownId] = useState<string | null>(null);
  const [trackedMercenaryId, setTrackedMercenaryId] = useState<string | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<EquipSlot | null>(null);
  const [drawer, setDrawer] = useState<CharacterDrawer>('none');
  const [showProfile, setShowProfile] = useState(false);
  const [cathedralModalOpen, setCathedralModalOpen] = useState(false);
  const [trialStage, setTrialStage] = useState<ActiveEncounter | null>(null);
  const [activeDungeonRun, setActiveDungeonRun] = useState<{
    difficulty: DungeonDifficulty;
    runKey: number;
  } | null>(null);
  const [mapExpanded, setMapExpanded] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const lastMercStepRef = useRef<number>(0);
  const lastAmbushTriggerRef = useRef<number>(0);
  const canAmbushRef = useRef<boolean>(false);
  const huntMercenaryRef = useRef<((merc: MercenaryDef, opts?: { isAmbush?: boolean }) => void) | null>(null);

  canAmbushRef.current =
    activeTab !== 'portal' &&
    !activeDungeonRun &&
    !cathedralModalOpen &&
    drawer === 'none' &&
    !showProfile &&
    !selectedSlot;

  useEffect(() => {
    sound.enabled = state.soundEnabled;
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2500);
  }, []);

  // Background loop: resolve Barracks training queue + town raid timers & new threat rolls
  useEffect(() => {
    const allSettlements = CONTINENTS.flatMap((c) => c.settlements ?? []);
    const interval = window.setInterval(() => {
      const now = Date.now();
      let pendingMsg: string | null = null;
      let pendingAmbushMercId: string | null = null;

      setState((prev) => {
        let changed = false;
        let nextGold = prev.gold;
        let nextWood = prev.materials.wood ?? 0;
        let nextStone = prev.materials.stone ?? 0;
        let nextGarrisons = prev.townGarrisons ?? {};
        let nextThreats = prev.townThreats ?? {};

        const queueRes = resolveActiveTrainingQueue(
          prev.trainingQueue ?? [],
          normalizeTroops(prev.armyReserve),
          now
        );
        let nextQueue = prev.trainingQueue ?? [];
        let nextReserve = prev.armyReserve;
        if (queueRes.completedCount > 0) {
          changed = true;
          nextQueue = queueRes.nextQueue;
          nextReserve = queueRes.nextReserve;
          pendingMsg = `+${queueRes.completedCount} T1 Troops ready in Reserve!`;
        }

        const threatEntries = Object.values(nextThreats);
        for (const threat of threatEntries) {
          if (threat.status === 'raid' && now >= threat.expiresAt) {
            changed = true;
            if (nextThreats === prev.townThreats) nextThreats = { ...nextThreats };
            const hub = allSettlements.find((s) => s.id === threat.townId);
            const hubLv = prev.settlementLevels?.[threat.townId] ?? 1;
            const defensePower = getTownDefenseTotal(
              hub?.tier ?? 'settlement',
              hubLv,
              nextGarrisons[threat.townId]
            );
            if (defensePower >= threat.power) {
              delete nextThreats[threat.townId];
              nextGold += 15;
              nextWood += 2;
              nextStone += 2;
              pendingMsg = `Garrison repelled raid at ${hub?.name ?? threat.townId}!`;
            } else {
              nextThreats[threat.townId] = { ...threat, status: 'captured' };
              if (nextGarrisons === prev.townGarrisons) nextGarrisons = { ...nextGarrisons };
              nextGarrisons[threat.townId] = createEmptyTroops();
              pendingMsg = `${hub?.name ?? threat.townId} was CAPTURED!`;
            }
          }
        }

        let nextRollAt = prev.lastRaidRollAt ?? now;
        if (now - nextRollAt >= RAID_ROLL_INTERVAL_MS) {
          nextRollAt = now;
          changed = true;
          const nextThreat = rollNextTownThreat(
            { ...prev, townThreats: nextThreats },
            now
          );
          if (nextThreat) {
            if (nextThreats === prev.townThreats) nextThreats = { ...nextThreats };
            nextThreats[nextThreat.townId] = nextThreat;
            const hub = allSettlements.find((s) => s.id === nextThreat.townId);
            const faction = RAID_FACTIONS[nextThreat.factionId];
            pendingMsg = `${faction.name} incoming at ${hub?.name ?? nextThreat.townId}!`;
          }
        }

        const keyRegen = regenCathedralKeys(prev.cathedralKeys, prev.cathedralLastKeyAt, now);
        if (
          keyRegen.keys !== (prev.cathedralKeys ?? CATHEDRAL_KEY_MAX) ||
          prev.cathedralLastKeyAt === undefined
        ) {
          changed = true;
        }

        let nextActiveMercs = prev.activeMercenaries ?? [];
        let nextGraceUntil = prev.mercAmbushGraceUntil ?? 0;
        const heatForStep = Math.max(0, Math.min(5, Math.round(prev.bountyHeat ?? 1)));
        if (
          (heatForStep > 0 && nextActiveMercs.length === 0) ||
          now - lastMercStepRef.current >= 8000
        ) {
          lastMercStepRef.current = now;
          const allowAmbushNow =
            canAmbushRef.current && now - lastAmbushTriggerRef.current >= 25000;
          const stepRes = stepActiveMercenaries(
            { ...prev, townThreats: nextThreats },
            now,
            allowAmbushNow
          );
          nextActiveMercs = stepRes.trackers;
          changed = true;
          if (stepRes.ambushMercId && allowAmbushNow) {
            pendingAmbushMercId = stepRes.ambushMercId;
            nextGraceUntil = now + 240_000;
          } else if (!pendingMsg && stepRes.alertEvent) {
            pendingMsg =
              stepRes.alertEvent.level === 2
                ? `URGENT ALERT: Mercenary ${stepRes.alertEvent.mercName} is closing in for an ambush!`
                : `ALERT: Mercenary ${stepRes.alertEvent.mercName} spotted hunting nearby!`;
          } else if (!pendingMsg && stepRes.huntingWarningName) {
            pendingMsg = `Mercenary ${stepRes.huntingWarningName} is hunting near your hub!`;
          }
        }

        if (!changed) return prev;
        return {
          ...prev,
          gold: nextGold,
          materials: {
            ...prev.materials,
            wood: nextWood,
            stone: nextStone,
          },
          armyReserve: nextReserve,
          trainingQueue: nextQueue,
          townGarrisons: nextGarrisons,
          townThreats: nextThreats,
          lastRaidRollAt: nextRollAt,
          cathedralKeys: keyRegen.keys,
          cathedralLastKeyAt: keyRegen.lastKeyAt,
          activeMercenaries: nextActiveMercs,
          mercAmbushGraceUntil: nextGraceUntil,
        };
      });

      if (pendingAmbushMercId && now - lastAmbushTriggerRef.current >= 25000) {
        const ambushMerc = getMercenaryById(pendingAmbushMercId);
        if (ambushMerc && canAmbushRef.current) {
          lastAmbushTriggerRef.current = now;
          window.setTimeout(() => {
            huntMercenaryRef.current?.(ambushMerc, { isAmbush: true });
            showToast(`AMBUSH! ${ambushMerc.name} cornered you!`);
          }, 0);
        }
      } else if (pendingMsg) {
        const msg = pendingMsg;
        window.setTimeout(() => showToast(msg), 0);
      }
    }, 1500);
    return () => window.clearInterval(interval);
  }, [showToast]);

  const stats = useMemo(() => computeHeroStats(state), [state]);

  const applyExpAndRewards = useCallback(
    (prev: GameState, addGold: number, addExp: number, addShards: number): GameState => {
      const rank = RANK_TIERS[Math.min(prev.rankIndex, MAX_CH1_RANK_INDEX)];
      const maxCap = Math.min(rank.cap, MAX_HERO_LEVEL);
      const shrineMult = 1 + (prev.activatedShrines?.length ?? 0) * 0.05;
      const scaledGold = Math.round(addGold * shrineMult);
      const scaledExp = Math.round(addExp * shrineMult);

      let lv = Math.min(prev.level, MAX_HERO_LEVEL);
      let exp = prev.exp + scaledExp;

      while (lv < maxCap) {
        const needed = getExpForNextLevel(lv);
        if (exp >= needed) {
          exp -= needed;
          lv += 1;
        } else {
          break;
        }
      }
      if (lv >= MAX_HERO_LEVEL) {
        lv = MAX_HERO_LEVEL;
        exp = 0;
      }

      return {
        ...prev,
        gold: prev.gold + scaledGold,
        starShards: prev.starShards + addShards,
        level: lv,
        exp,
      };
    },
    []
  );

  const handleVictoryRewards = useCallback(
    (rewards: {
      gold: number;
      exp: number;
      shards: number;
      essence?: number;
      ore?: number;
      refinedOre?: number;
      astralOre?: number;
      wood?: number;
      stone?: number;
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
    }) => {
      const defeatedContinentId = trialStage?.isContinentBoss ? trialStage.continentId : undefined;
      const completedContractId = trialStage?.contractId;
      const clearedOutpostId = trialStage?.outpostId;
      const suppressFaction = trialStage?.suppressFaction;
      const isMegacamp = Boolean(clearedOutpostId && clearedOutpostId.startsWith('megacamp_'));
      const liberatedNodeId = trialStage?.liberateNodeId;
      const trialLiberateOnClearId = trialStage?.liberateOnClearId;
      const clearedThreatTownId = trialStage?.threatTownId;
      const recaptureTroops = trialStage?.threatRecaptureTroops ?? 0;
      const defeatedMercenaryId = trialStage?.mercenaryId;
      const defeatedOrderNodeId = trialStage?.orderNodeId;
      const encounterLabel = trialStage?.encounterLabel;
      const trialStageName = trialStage?.name;
      const frostspireDifficulty = rewards.frostspireDifficulty ?? trialStage?.dungeonDifficulty;
      const autoClimbCathedral = Boolean(
        rewards.cathedralFloorCleared &&
          rewards.cathedralFloorCleared < CATHEDRAL_TOTAL_FLOORS &&
          state.cathedralAutoClimb
      );
      const predictedUpdated = applyExpAndRewards(state, rewards.gold, rewards.exp, rewards.shards);

      setState((prev) => {
        const updated = applyExpAndRewards(prev, rewards.gold, rewards.exp, rewards.shards);
        const stageClearedId = rewards.stageClearedId;
        const nextHighest =
          stageClearedId !== undefined && stageClearedId >= prev.highestStage
            ? Math.min(STAGES.length, stageClearedId + 1)
            : prev.highestStage;
        const nextStoryStage =
          stageClearedId !== undefined
            ? STAGES.find((s) => s.id === stageClearedId + 1)
            : undefined;
        const canAdvanceByLevel =
          Boolean(nextStoryStage) && updated.level >= (nextStoryStage?.requiredHeroLevel ?? 1);
        const shouldAutoAdvance =
          stageClearedId !== undefined &&
          (prev.autoAdvance ?? true) &&
          canAdvanceByLevel &&
          stageClearedId < STAGES.length;
        const nextCurrentStage = shouldAutoAdvance
          ? Math.min(nextHighest, (stageClearedId ?? prev.currentStage) + 1)
          : prev.currentStage;
        const nextInventory = rewards.droppedGear
          ? [rewards.droppedGear, ...prev.inventory].slice(0, 40)
          : prev.inventory;
        const nextReclaimed =
          defeatedContinentId && !prev.reclaimedContinents.includes(defeatedContinentId)
            ? [...prev.reclaimedContinents, defeatedContinentId]
            : prev.reclaimedContinents;
        const nextContracts =
          completedContractId && !prev.completedContracts.includes(completedContractId)
            ? [...prev.completedContracts, completedContractId]
            : prev.completedContracts;
        const nextOutposts =
          clearedOutpostId && !isMegacamp && !prev.clearedOutposts.includes(clearedOutpostId)
            ? [...prev.clearedOutposts, clearedOutpostId]
            : prev.clearedOutposts;

        const clearedStoryStage = rewards.stageClearedId
          ? STAGES.find((s) => s.id === rewards.stageClearedId)
          : undefined;

        const newlyFreed: string[] = [];
        if (liberatedNodeId && !isMegacamp) newlyFreed.push(liberatedNodeId);
        if (trialLiberateOnClearId) newlyFreed.push(trialLiberateOnClearId);
        if (clearedOutpostId && !isMegacamp) newlyFreed.push(clearedOutpostId);
        if (clearedStoryStage?.liberateOnClearId) newlyFreed.push(clearedStoryStage.liberateOnClearId);
        if (completedContractId === 'contract_frostcrown') newlyFreed.push('frostcrown_spire');
        if (clearedThreatTownId) {
          newlyFreed.push(clearedThreatTownId === 'valenport' ? 'valenport_prologue' : clearedThreatTownId);
        }
        const nextLiberated = Array.from(new Set([...prev.liberatedNodes, ...newlyFreed]));

        const shouldUnlockFamiliar = !prev.familiarUnlocked && nextHighest >= 18;
        const nextFamiliarUnlocked = prev.familiarUnlocked || shouldUnlockFamiliar;
        const nextOwnedFamiliars = shouldUnlockFamiliar
          ? {
              ...prev.ownedFamiliars,
              [FAMILIARS[0].id]: Math.max(1, prev.ownedFamiliars[FAMILIARS[0].id] ?? 0),
            }
          : prev.ownedFamiliars;
        const nextActiveFamiliarId = shouldUnlockFamiliar
          ? prev.activeFamiliarId ?? FAMILIARS[0].id
          : prev.activeFamiliarId;

        const nextRaidSuppressionUntil =
          isMegacamp && suppressFaction
            ? {
                ...(prev.raidSuppressionUntil ?? {}),
                [suppressFaction]: Date.now() + MEGACAMP_SUPPRESS_DURATION_MS,
              }
            : prev.raidSuppressionUntil;

        let nextTownThreats = prev.townThreats ?? {};
        if (clearedThreatTownId && nextTownThreats[clearedThreatTownId]) {
          nextTownThreats = { ...nextTownThreats };
          delete nextTownThreats[clearedThreatTownId];
        }
        if (clearedOutpostId) {
          const filtered: Record<string, TownThreatState> = {};
          Object.entries(nextTownThreats).forEach(([tId, th]) => {
            if (isMegacamp && suppressFaction && th.status === 'raid') {
              if (
                suppressFaction === 'bandits' &&
                th.factionId === 'bandits'
              ) {
                return;
              }
              if (
                suppressFaction === 'darkness' &&
                (th.factionId === 'darkness' || th.factionId === 'chaos_control')
              ) {
                return;
              }
            }
            const source = th.sourceCampId ?? getSourceCampForTown(tId);
            if (!isMegacamp && th.status === 'raid' && source === clearedOutpostId) {
              return;
            }
            filtered[tId] = th;
          });
          nextTownThreats = filtered;
        }

        // Deduct required Reserve T1 troops when recapturing a fallen town (half survive into garrison)
        let nextArmyReserve = prev.armyReserve;
        let nextTownGarrisons = prev.townGarrisons ?? {};
        if (clearedThreatTownId && recaptureTroops > 0) {
          const res = normalizeTroops(prev.armyReserve);
          const garr = { ...nextTownGarrisons };
          const curTownGar = normalizeTroops(garr[clearedThreatTownId]);
          const deployed = createEmptyTroops();
          let rem = recaptureTroops;
          const unitPriority: TroopUnitId[] = ['swordsman', 'ranger', 'mage', 'assassin', 'cavalry'];
          for (const uid of unitPriority) {
            if (rem <= 0) break;
            const take = Math.min(res[uid], rem);
            if (take > 0) {
              res[uid] -= take;
              deployed[uid] += take;
              rem -= take;
            }
          }
          const hubObj = CONTINENTS.flatMap((c) => c.settlements ?? []).find(
            (s) => s.id === clearedThreatTownId
          );
          const cap = getTownGarrisonCap(
            hubObj?.tier ?? 'settlement',
            prev.settlementLevels?.[clearedThreatTownId] ?? 1
          );
          let townCount = getTotalTroopCount(curTownGar);
          for (const uid of TROOP_UNIT_IDS) {
            const survivors = Math.floor(deployed[uid] * 0.5);
            const room = Math.max(0, cap - townCount);
            const addGar = Math.min(survivors, room);
            curTownGar[uid] += addGar;
            townCount += addGar;
          }
          garr[clearedThreatTownId] = curTownGar;
          nextArmyReserve = res;
          nextTownGarrisons = garr;
        }

        const badgeGain = rewards.isBoss ? 2 : 0;
        const newGearTokens = rewards.droppedGear
          ? resolveGearCodexTokens(rewards.droppedGear)
          : [];
        const newEnemyIds = rewards.defeatedEnemyName
          ? resolveEnemyCodexIds(rewards.defeatedEnemyName)
          : [];
        const nextCodexGear =
          newGearTokens.length > 0
            ? Array.from(new Set([...(prev.codexGear ?? []), ...newGearTokens]))
            : prev.codexGear ?? [];
        const nextCodexEnemies =
          newEnemyIds.length > 0
            ? Array.from(new Set([...(prev.codexEnemies ?? []), ...newEnemyIds]))
            : prev.codexEnemies ?? [];

        const nextCathedralHighest = rewards.cathedralFloorCleared
          ? Math.max(prev.cathedralHighestFloor ?? 0, rewards.cathedralFloorCleared)
          : prev.cathedralHighestFloor ?? 0;

        const promoAdd = rewards.promoMaterial;

        const nextDefeatedMercenaries =
          defeatedMercenaryId && !(prev.defeatedMercenaries ?? []).includes(defeatedMercenaryId)
            ? [...(prev.defeatedMercenaries ?? []), defeatedMercenaryId]
            : prev.defeatedMercenaries ?? [];
        const nextDiscoveredMercenaries =
          defeatedMercenaryId && !(prev.discoveredMercenaries ?? []).includes(defeatedMercenaryId)
            ? [...(prev.discoveredMercenaries ?? []), defeatedMercenaryId]
            : prev.discoveredMercenaries ?? [];

        const mercPerks = getMercenarySealPerks(nextDefeatedMercenaries);
        const mercDef = defeatedMercenaryId ? getMercenaryById(defeatedMercenaryId) : undefined;
        const prevHeatForMerc = Math.max(0, Math.min(5, Math.round(prev.bountyHeat ?? 1)));
        const huntingCountForMerc = (prev.activeMercenaries ?? []).filter(
          (m) => m.mode === 'hunting'
        ).length;
        const mercScaled = mercDef
          ? getMercenaryScaledRewards(mercDef, prevHeatForMerc, huntingCountForMerc)
          : null;

        const bonusMercGold = defeatedMercenaryId
          ? Math.round((rewards.gold * mercPerks.goldBonusPct) / 100)
          : 0;
        const bonusMercShards = defeatedMercenaryId ? mercPerks.shardBonus : 0;
        const finalSealsGain = mercScaled
          ? Math.max(rewards.seals ?? 0, mercScaled.seals)
          : rewards.seals ?? 0;
        const finalEssenceGain = mercScaled
          ? Math.max(rewards.essence ?? 0, mercScaled.essence)
          : rewards.essence ?? 0;
        const finalOreGain = mercScaled
          ? Math.max(rewards.ore ?? 0, mercScaled.ore)
          : rewards.ore ?? 0;
        const finalRefinedOreGain = mercScaled
          ? Math.max(rewards.refinedOre ?? 0, mercScaled.refinedOre)
          : rewards.refinedOre ?? 0;
        const finalSpiritDewGain = (rewards.spiritDew ?? 0) + (mercScaled?.spiritDew ?? 0);
        const finalSoulFruitGain = (rewards.soulFruit ?? 0) + (mercScaled?.soulFruit ?? 0);
        const clearedMaterialId =
          trialStage && trialStage.id >= 91 && trialStage.id <= 96 ? trialStage.id : null;
        const nextClearedMaterialDungeons =
          clearedMaterialId !== null &&
          !(prev.clearedMaterialDungeons ?? []).includes(clearedMaterialId)
            ? [...(prev.clearedMaterialDungeons ?? []), clearedMaterialId]
            : prev.clearedMaterialDungeons ?? [];

        let finalInventory = nextInventory;
        let finalCodexGear = nextCodexGear;
        if (
          defeatedMercenaryId &&
          !rewards.droppedGear &&
          mercPerks.lootLuckPct > 0 &&
          Math.random() * 100 < mercPerks.lootLuckPct
        ) {
          const bonusSlots: EquipSlot[] = ['weapon', 'offhand', 'helm', 'armor', 'boots'];
          const bonusSlot = bonusSlots[Math.floor(Math.random() * bonusSlots.length)];
          const allowChapter1Gear = nextHighest >= 18;
          const bonusDrop = rollLootFromTable(
            allowChapter1Gear ? ['rare', 'epic'] : PROLOGUE_STORY_LOOT_TABLE,
            bonusSlot,
            1,
            updated.heroClass,
            allowChapter1Gear ? 1 : 0
          );
          finalInventory = [bonusDrop, ...finalInventory].slice(0, 40);
          finalCodexGear = Array.from(
            new Set([...finalCodexGear, ...resolveGearCodexTokens(bonusDrop)])
          );
        }

        let nextBountyHeat = Math.max(0, Math.min(5, Math.round(prev.bountyHeat ?? 1)));
        if (defeatedMercenaryId) {
          nextBountyHeat = Math.max(0, nextBountyHeat - 1);
        } else if (clearedOutpostId) {
          nextBountyHeat = Math.min(5, nextBountyHeat + 1);
        }

        const nextActiveMercs =
          defeatedMercenaryId || clearedOutpostId
            ? syncActiveMercenaries({
                ...updated,
                bountyHeat: nextBountyHeat,
                defeatedMercenaries: nextDefeatedMercenaries,
                activeMercenaries: (prev.activeMercenaries ?? []).filter(
                  (m) => m.id !== defeatedMercenaryId
                ),
              })
            : prev.activeMercenaries ?? [];

        const nextRevealedOrderNodes =
          defeatedOrderNodeId && !(prev.revealedOrderNodes ?? []).includes(defeatedOrderNodeId)
            ? [...(prev.revealedOrderNodes ?? []), defeatedOrderNodeId]
            : prev.revealedOrderNodes ?? [];
        const nextDefeatedOrderNodes =
          defeatedOrderNodeId && !(prev.defeatedOrderNodes ?? []).includes(defeatedOrderNodeId)
            ? [...(prev.defeatedOrderNodes ?? []), defeatedOrderNodeId]
            : prev.defeatedOrderNodes ?? [];

        return {
          ...updated,
          gold: updated.gold + bonusMercGold,
          starShards: updated.starShards + bonusMercShards,
          prayerSeals: updated.prayerSeals + finalSealsGain,
          skillEssence: updated.skillEssence + finalEssenceGain,
          materials: {
            ...updated.materials,
            ore: updated.materials.ore + finalOreGain,
            refinedOre: updated.materials.refinedOre + finalRefinedOreGain,
            astralOre: (updated.materials.astralOre ?? 0) + (rewards.astralOre ?? 0),
            wood: (updated.materials.wood ?? 0) + (rewards.wood ?? 0),
            stone: (updated.materials.stone ?? 0) + (rewards.stone ?? 0),
            seaGlass:
              (updated.materials.seaGlass ?? 0) +
              (promoAdd?.key === 'seaGlass' ? promoAdd.count : 0),
            coralAmber:
              (updated.materials.coralAmber ?? 0) +
              (promoAdd?.key === 'coralAmber' ? promoAdd.count : 0),
            abyssalPearl:
              (updated.materials.abyssalPearl ?? 0) +
              (promoAdd?.key === 'abyssalPearl' ? promoAdd.count : 0),
            spiritDew: (updated.materials.spiritDew ?? 0) + finalSpiritDewGain,
            soulFruit: (updated.materials.soulFruit ?? 0) + finalSoulFruitGain,
          },
          currentStage: nextCurrentStage,
          highestStage: nextHighest,
          inventory: finalInventory,
          reclaimedContinents: nextReclaimed,
          completedContracts: nextContracts,
          clearedOutposts: nextOutposts,
          liberatedNodes: nextLiberated,
          familiarUnlocked: nextFamiliarUnlocked,
          ownedFamiliars: nextOwnedFamiliars,
          activeFamiliarId: nextActiveFamiliarId,
          raidSuppressionUntil: nextRaidSuppressionUntil,
          townThreats: nextTownThreats,
          armyReserve: nextArmyReserve,
          townGarrisons: nextTownGarrisons,
          codexGear: finalCodexGear,
          codexEnemies: nextCodexEnemies,
          cathedralHighestFloor: nextCathedralHighest,
          frostspireNormalCleared: Boolean(
            prev.frostspireNormalCleared ||
              frostspireDifficulty === 'normal' ||
              frostspireDifficulty === 'hard'
          ),
          frostspireHardCleared: Boolean(
            prev.frostspireHardCleared || frostspireDifficulty === 'hard'
          ),
          frostspireCrests: (prev.frostspireCrests ?? 0) + (rewards.frostspireCrests ?? 0),
          clearedMaterialDungeons: nextClearedMaterialDungeons,
          bountyHeat: nextBountyHeat,
          discoveredMercenaries: nextDiscoveredMercenaries,
          defeatedMercenaries: nextDefeatedMercenaries,
          activeMercenaries: nextActiveMercs,
          revealedOrderNodes: nextRevealedOrderNodes,
          defeatedOrderNodes: nextDefeatedOrderNodes,
          classBadges: {
            ...updated.classBadges,
            [updated.heroClass]: (updated.classBadges[updated.heroClass] ?? 0) + badgeGain,
          },
          statsTracker: {
            ...updated.statsTracker,
            bosses: updated.statsTracker.bosses + (rewards.isBoss ? 1 : 0),
          },
        };
      });

      if (
        autoClimbCathedral &&
        rewards.cathedralFloorCleared &&
        rewards.cathedralFloorCleared < CATHEDRAL_TOTAL_FLOORS
      ) {
        const nextFloor = rewards.cathedralFloorCleared + 1;
        setTrialStage({
          ...createCathedralStageDef(nextFloor),
          continentId: 'water',
        });
      }

      if (defeatedMercenaryId) {
        const merc = getMercenaryById(defeatedMercenaryId);
        showToast(
          merc
            ? `Bounty Claimed: ${merc.name}! (+${merc.rewardGold}G · +${merc.rewardShards}✦)`
            : 'Mercenary Contract Completed!'
        );
      } else if (rewards.cathedralFloorCleared) {
        const gearNote = rewards.droppedGear
          ? ` · [${RARITY_CONFIG[rewards.droppedGear.rarity].label}] ${rewards.droppedGear.name}`
          : '';
        const climbNote =
          autoClimbCathedral && rewards.cathedralFloorCleared < CATHEDRAL_TOTAL_FLOORS
            ? ` -> Climbing F${rewards.cathedralFloorCleared + 1}`
            : '';
        showToast(`Cathedral F${rewards.cathedralFloorCleared} Cleared!${gearNote}${climbNote}`);
      } else if (frostspireDifficulty) {
        const crestNote = rewards.frostspireCrests ? ` · +${rewards.frostspireCrests} Crest` : '';
        const gearNote = rewards.droppedGear
          ? ` · [${RARITY_CONFIG[rewards.droppedGear.rarity].label}] ${rewards.droppedGear.name}`
          : '';
        showToast(
          `Frostspire (${frostspireDifficulty === 'hard' ? 'Hard' : 'Normal'}) Cleared!${crestNote}${gearNote}`
        );
      } else if (defeatedContinentId) {
        const allList = [...CONTINENTS, HIDDEN_CHAOS_CONTINENT];
        const c = allList.find((item) => item.id === defeatedContinentId);
        if (c) showToast(`Reclaimed ${c.name}!`);
      } else if (encounterLabel) {
        const matParts: string[] = [];
        if (rewards.wood) matParts.push(`+${rewards.wood} Wood`);
        if (rewards.stone) matParts.push(`+${rewards.stone} Stone`);
        if (recaptureTroops > 0) matParts.push(`-${recaptureTroops} Reserve Troops`);
        showToast(matParts.length > 0 ? `${encounterLabel} (${matParts.join(' · ')})` : encounterLabel);
      } else if (rewards.stageClearedId) {
        const clearedStage = STAGES.find((s) => s.id === rewards.stageClearedId);
        const nextStage = STAGES.find((s) => s.id === rewards.stageClearedId! + 1);
        const reqLv = nextStage?.requiredHeroLevel ?? 1;
        const canLevelAdvance = Boolean(nextStage) && predictedUpdated.level >= reqLv;
        const autoAdvancing = (state.autoAdvance ?? true) && canLevelAdvance;
        if ((state.autoAdvance ?? true) && nextStage && !canLevelAdvance) {
          showToast(`Reach Lv.${reqLv} to unlock ${nextStage.chapterTitle}!`);
        } else if (autoAdvancing && clearedStage && nextStage) {
          if (clearedStage.liberateOnClearId) {
            showToast(
              `Liberated ${clearedStage.name}! Advancing to ${nextStage.chapterTitle}: ${nextStage.name}`
            );
          } else if (nextStage.chapterTitle !== clearedStage.chapterTitle) {
            showToast(
              `Cleared ${clearedStage.chapterTitle}! Advancing to ${nextStage.chapterTitle}: ${nextStage.name}`
            );
          }
        }
      } else if (rewards.wood || rewards.stone) {
        const matParts: string[] = [];
        if (rewards.wood) matParts.push(`+${rewards.wood} Wood`);
        if (rewards.stone) matParts.push(`+${rewards.stone} Stone`);
        if (rewards.spiritDew) matParts.push(`+${rewards.spiritDew} Dew`);
        showToast(`Cleared ${trialStageName ?? 'Dungeon'}! ${matParts.join(' · ')}`);
      }
    },
    [
      applyExpAndRewards,
      showToast,
      state,
      trialStage?.continentId,
      trialStage?.isContinentBoss,
      trialStage?.contractId,
      trialStage?.outpostId,
      trialStage?.suppressFaction,
      trialStage?.liberateNodeId,
      trialStage?.liberateOnClearId,
      trialStage?.threatTownId,
      trialStage?.threatRecaptureTroops,
      trialStage?.mercenaryId,
      trialStage?.orderNodeId,
      trialStage?.encounterLabel,
      trialStage?.name,
      trialStage?.dungeonDifficulty,
    ]
  );

  const handleKillCount = useCallback(() => {
    setState((prev) => ({
      ...prev,
      statsTracker: { ...prev.statsTracker, kills: prev.statsTracker.kills + 1 },
    }));
  }, []);

  const handleEnhanceSlot = (slot: EquipSlot) => {
    const slotLv = state.slotLevels?.[slot] ?? 1;
    if (slotLv >= MAX_CH1_SLOT_LEVEL) {
      showToast(`Slot at Ch.1 Max (+${MAX_CH1_SLOT_LEVEL})`);
      return;
    }
    const cost = getSlotUpgradeCost(slotLv);
    if (!canAffordGearUpgrade(cost, state.materials, state.gold)) {
      if (cost.astralOre > state.materials.astralOre) {
        showToast('Need Astral Ore');
      } else if (cost.refinedOre > state.materials.refinedOre) {
        showToast(`Need ${cost.refinedOre} Refined Ore for +${slotLv + 1}`);
      } else if (cost.ore > state.materials.ore) {
        showToast(`Need ${cost.ore} Ore`);
      } else {
        showToast(`Need ${cost.gold}G`);
      }
      return;
    }

    sound.playUpgrade();
    setState((prev) => {
      const curLv = Math.min(MAX_CH1_SLOT_LEVEL, prev.slotLevels?.[slot] ?? 1);
      if (curLv >= MAX_CH1_SLOT_LEVEL) return prev;
      return {
        ...prev,
        gold: prev.gold - cost.gold,
        materials: {
          ...prev.materials,
          ore: prev.materials.ore - cost.ore,
          refinedOre: prev.materials.refinedOre - cost.refinedOre,
          astralOre: prev.materials.astralOre - cost.astralOre,
        },
        slotLevels: {
          ...prev.slotLevels,
          [slot]: curLv + 1,
        },
        statsTracker: { ...prev.statsTracker, enhances: prev.statsTracker.enhances + 1 },
      };
    });
    const slotLabel = slot.charAt(0).toUpperCase() + slot.slice(1);
    showToast(`${slotLabel} +${slotLv + 1}`);
  };

  // Quick Upgrade Gear: upgrades strictly the lowest-level slots until equalized,
  // then proceeds level-by-level until Ore / Refined Ore / Astral Ore / Gold runs out.
  const handleQuickUpgradeGear = () => {
    const slots: EquipSlot[] = ['weapon', 'offhand', 'helm', 'armor', 'boots'];
    const nextSlotLevels: Record<EquipSlot, number> = {
      weapon: Math.min(MAX_CH1_SLOT_LEVEL, state.slotLevels?.weapon ?? 1),
      offhand: Math.min(MAX_CH1_SLOT_LEVEL, state.slotLevels?.offhand ?? 1),
      helm: Math.min(MAX_CH1_SLOT_LEVEL, state.slotLevels?.helm ?? 1),
      armor: Math.min(MAX_CH1_SLOT_LEVEL, state.slotLevels?.armor ?? 1),
      boots: Math.min(MAX_CH1_SLOT_LEVEL, state.slotLevels?.boots ?? 1),
    };
    const nextMaterials: MaterialBag = { ...state.materials };
    let nextGold = state.gold;
    let upgradedCount = 0;

    if (slots.every((s) => nextSlotLevels[s] >= MAX_CH1_SLOT_LEVEL)) {
      showToast(`All Gear Slots at Ch.1 Max (+${MAX_CH1_SLOT_LEVEL})`);
      return;
    }

    while (upgradedCount < 500) {
      const minLv = Math.min(...slots.map((s) => nextSlotLevels[s]));
      if (minLv >= MAX_CH1_SLOT_LEVEL) break;
      const targetSlot = slots.find((s) => nextSlotLevels[s] === minLv);
      if (!targetSlot) break;
      const cost = getSlotUpgradeCost(minLv);
      if (!canAffordGearUpgrade(cost, nextMaterials, nextGold)) break;

      nextGold -= cost.gold;
      nextMaterials.ore -= cost.ore;
      nextMaterials.refinedOre -= cost.refinedOre;
      nextMaterials.astralOre -= cost.astralOre;
      nextSlotLevels[targetSlot] = minLv + 1;
      upgradedCount += 1;
    }

    if (upgradedCount === 0) {
      const minLv = Math.min(...slots.map((s) => nextSlotLevels[s]));
      const need = getSlotUpgradeCost(minLv);
      if (need.astralOre > state.materials.astralOre) {
        showToast(`Need ${need.astralOre} Astral Ore for +${minLv + 1}`);
      } else if (need.refinedOre > state.materials.refinedOre) {
        showToast(`Need ${need.refinedOre} Refined Ore for +${minLv + 1}`);
      } else if (need.ore > state.materials.ore) {
        showToast(`Need ${need.ore} Ore for +${minLv + 1}`);
      } else {
        showToast(`Need ${need.gold}G for +${minLv + 1}`);
      }
      return;
    }

    sound.playUpgrade();
    setState((prev) => ({
      ...prev,
      gold: nextGold,
      materials: nextMaterials,
      slotLevels: nextSlotLevels,
      statsTracker: {
        ...prev.statsTracker,
        enhances: prev.statsTracker.enhances + upgradedCount,
      },
    }));

    const minAfter = Math.min(...slots.map((s) => nextSlotLevels[s]));
    const maxAfter = Math.max(...slots.map((s) => nextSlotLevels[s]));
    const rangeLabel = minAfter === maxAfter ? `All +${minAfter}` : `+${minAfter}~+${maxAfter}`;
    showToast(`Quick Forge: +${upgradedCount} lv (${rangeLabel})`);
  };

  const handleUnequipSlot = (slot: EquipSlot) => {
    const current = state.equipped[slot];
    if (!current) return;
    sound.playClick();
    setState((prev) => {
      const eq = prev.equipped[slot];
      if (!eq) return prev;
      return {
        ...prev,
        equipped: { ...prev.equipped, [slot]: null },
        inventory: [eq, ...prev.inventory].slice(0, 40),
      };
    });
    showToast(`Unequipped ${current.name}`);
  };

  const handleEquipItem = (item: GearItem) => {
    if (!canEquipGear(item, state.heroClass)) {
      showToast(
        item.classVariant === 'swordsman'
          ? 'Locked: Swordsman gear only'
          : 'Locked: Mage gear only'
      );
      return;
    }
    sound.playClick();
    setState((prev) => {
      const oldItem = prev.equipped[item.slot];
      const nextInventory = prev.inventory.filter((g) => g.uid !== item.uid);
      if (oldItem) {
        nextInventory.unshift(oldItem);
      }
      return {
        ...prev,
        equipped: { ...prev.equipped, [item.slot]: item },
        inventory: nextInventory.slice(0, 40),
      };
    });
    showToast(`Equipped ${item.name}`);
  };

  const handleAutoEquip = () => {
    const { nextState, changedCount } = autoEquipBestGear(state);
    if (changedCount === 0) {
      sound.playClick();
      showToast('Best compatible gear equipped');
      return;
    }
    sound.playUpgrade();
    setState(nextState);
    showToast(`Auto-equipped ${changedCount} upgrade${changedCount > 1 ? 's' : ''}!`);
  };

  const handleSellItem = (uid: string) => {
    sound.playClick();
    setState((prev) => {
      const target = prev.inventory.find((g) => g.uid === uid);
      if (!target) return prev;
      const rar = RARITY_CONFIG[target.rarity];
      return {
        ...prev,
        gold: prev.gold + rar.sellGold,
        inventory: prev.inventory.filter((g) => g.uid !== uid),
      };
    });
  };

  const handleSellAllLower = () => {
    let count = 0;
    let totalGold = 0;
    setState((prev) => {
      const kept: GearItem[] = [];
      prev.inventory.forEach((item) => {
        const eq = prev.equipped[item.slot];
        const isOffClass = !canEquipGear(item, prev.heroClass);
        const isLower =
          eq !== null && RARITY_ORDER.indexOf(item.rarity) < RARITY_ORDER.indexOf(eq.rarity);
        if (isOffClass || isLower || (eq !== null && item.rarity === 'common')) {
          count += 1;
          totalGold += RARITY_CONFIG[item.rarity].sellGold;
        } else {
          kept.push(item);
        }
      });
      if (count === 0) return prev;
      sound.playUpgrade();
      return {
        ...prev,
        gold: prev.gold + totalGold,
        inventory: kept,
      };
    });
    return { count, gold: totalGold };
  };

  const handleSalvageItem = (uid: string) => {
    sound.playClick();
    setState((prev) => {
      const target = prev.inventory.find((g) => g.uid === uid);
      if (!target) return prev;
      const rar = RARITY_CONFIG[target.rarity];
      return {
        ...prev,
        starShards: prev.starShards + rar.salvageShards,
        materials: {
          ...prev.materials,
          ore: prev.materials.ore + rar.salvageOre,
          refinedOre: prev.materials.refinedOre + rar.salvageRefinedOre,
        },
        inventory: prev.inventory.filter((g) => g.uid !== uid),
      };
    });
  };

  const handleSalvageAllLower = () => {
    let count = 0;
    let totalOre = 0;
    let totalRefinedOre = 0;
    let totalShards = 0;
    setState((prev) => {
      const kept: GearItem[] = [];
      prev.inventory.forEach((item) => {
        const eq = prev.equipped[item.slot];
        const isOffClass = !canEquipGear(item, prev.heroClass);
        const isLower =
          eq !== null && RARITY_ORDER.indexOf(item.rarity) < RARITY_ORDER.indexOf(eq.rarity);
        if (isOffClass || isLower || (eq !== null && item.rarity === 'common')) {
          count += 1;
          const rar = RARITY_CONFIG[item.rarity];
          totalOre += rar.salvageOre;
          totalRefinedOre += rar.salvageRefinedOre;
          totalShards += rar.salvageShards;
        } else {
          kept.push(item);
        }
      });
      if (count === 0) return prev;
      sound.playUpgrade();
      return {
        ...prev,
        starShards: prev.starShards + totalShards,
        materials: {
          ...prev.materials,
          ore: prev.materials.ore + totalOre,
          refinedOre: prev.materials.refinedOre + totalRefinedOre,
        },
        inventory: kept,
      };
    });
    return { count, ore: totalOre, refinedOre: totalRefinedOre, shards: totalShards };
  };

  const handleSmeltRefinedOre = () => {
    if (state.materials.ore < 8 || state.gold < 90) {
      showToast('Need 8 Ore & 90G');
      return;
    }
    sound.playUpgrade();
    setState((prev) => ({
      ...prev,
      gold: prev.gold - 90,
      materials: {
        ...prev.materials,
        ore: prev.materials.ore - 8,
        refinedOre: prev.materials.refinedOre + 1,
      },
    }));
    showToast('Smelted +1 Refined Ore');
  };

  const handleBuyOre = () => {
    if (state.gold < 120) {
      showToast('Need 120G');
      return;
    }
    sound.playUpgrade();
    setState((prev) => ({
      ...prev,
      gold: prev.gold - 120,
      materials: {
        ...prev.materials,
        ore: prev.materials.ore + 2,
      },
    }));
    showToast('Bought +2 Ore');
  };

  const handleSwitchClass = (cls: HeroClassId) => {
    sound.playUpgrade();
    setState((prev) => {
      const defaults = getDefaultSkillsForClass(cls);
      const ownedForClass = prev.unlockedSkills.filter((id) =>
        SKILLS.some(
          (s) => s.id === id && s.classType === cls && s.origin === 'Light' && !s.isUltimate
        )
      );
      const nextEquippedSkills =
        ownedForClass.length > 0 ? ownedForClass.slice(0, 3) : defaults.equippedSkills;

      const nextEquipped = { ...prev.equipped };
      const returned: GearItem[] = [];
      (Object.keys(nextEquipped) as EquipSlot[]).forEach((slot) => {
        const g = nextEquipped[slot];
        if (g && !canEquipGear(g, cls)) {
          returned.push(g);
          nextEquipped[slot] = null;
        }
      });

      return {
        ...prev,
        heroClass: cls,
        equipped: nextEquipped,
        inventory: [...returned, ...prev.inventory].slice(0, 40),
        equippedSkills: nextEquippedSkills,
        equippedUltimate: defaults.equippedUltimate,
      };
    });
    setDrawer('none');
    showToast(`Class: ${cls === 'swordsman' ? 'Swordsman' : 'Mage'}`);
  };

  // Skill upgrades consume Skill Essence + Gold
  const handleUpgradeSkill = (skillId: string) => {
    const sk = SKILLS.find((s) => s.id === skillId);
    if (!sk || sk.origin === 'Dark') return;
    if (!state.unlockedSkills.includes(skillId)) return;
    const lv = state.skillLevels[skillId] ?? 1;
    if (lv >= MAX_CH1_SKILL_LEVEL) {
      showToast(`${sk.name} at Ch.1 Max (Lv.${MAX_CH1_SKILL_LEVEL})`);
      return;
    }
    const essenceCost = getSkillUpgradeEssenceCost(lv);
    const goldCost = getSkillUpgradeGoldCost(lv);
    if (state.skillEssence < essenceCost || state.gold < goldCost) {
      showToast(
        state.skillEssence < essenceCost
          ? `Need ${essenceCost} Essence`
          : `Need ${goldCost}G`
      );
      return;
    }
    sound.playUpgrade();

    setState((prev) => ({
      ...prev,
      gold: prev.gold - goldCost,
      skillEssence: prev.skillEssence - essenceCost,
      skillLevels: {
        ...prev.skillLevels,
        [skillId]: Math.min(MAX_CH1_SKILL_LEVEL, lv + 1),
      },
    }));
    showToast(`${sk.name} → Lv.${lv + 1}`);
  };

  // Quick Upgrade Skills: upgrades strictly the lowest-level unlocked skills for the active/focused class
  // until all are equal in level, then proceeds upward until Essence or Gold is exhausted.
  const handleQuickUpgradeSkills = (targetClass: HeroClassId = state.heroClass) => {
    const pool = SKILLS.filter(
      (s) =>
        s.origin === 'Light' &&
        s.classType === targetClass &&
        state.unlockedSkills.includes(s.id)
    );
    if (pool.length === 0) {
      showToast('No unlocked skills to upgrade');
      return;
    }

    const nextLevels: Record<string, number> = { ...state.skillLevels };
    let nextEssence = state.skillEssence;
    let nextGold = state.gold;
    let upgradedCount = 0;

    if (pool.every((sk) => (nextLevels[sk.id] ?? 1) >= MAX_CH1_SKILL_LEVEL)) {
      showToast(`All skills at Ch.1 Max (Lv.${MAX_CH1_SKILL_LEVEL})`);
      return;
    }

    while (upgradedCount < 500) {
      const minLv = Math.min(...pool.map((sk) => Math.min(MAX_CH1_SKILL_LEVEL, nextLevels[sk.id] ?? 1)));
      if (minLv >= MAX_CH1_SKILL_LEVEL) break;
      const targetSkill = pool.find((sk) => (nextLevels[sk.id] ?? 1) === minLv);
      if (!targetSkill) break;

      const essenceCost = getSkillUpgradeEssenceCost(minLv);
      const goldCost = getSkillUpgradeGoldCost(minLv);
      if (nextEssence < essenceCost || nextGold < goldCost) break;

      nextEssence -= essenceCost;
      nextGold -= goldCost;
      nextLevels[targetSkill.id] = minLv + 1;
      upgradedCount += 1;
    }

    if (upgradedCount === 0) {
      const minLv = Math.min(...pool.map((sk) => Math.min(MAX_CH1_SKILL_LEVEL, nextLevels[sk.id] ?? 1)));
      const needEss = getSkillUpgradeEssenceCost(minLv);
      const needGold = getSkillUpgradeGoldCost(minLv);
      showToast(
        state.skillEssence < needEss
          ? `Need ${needEss} Essence for Lv.${minLv + 1}`
          : `Need ${needGold}G for Lv.${minLv + 1}`
      );
      return;
    }

    sound.playUpgrade();
    setState((prev) => ({
      ...prev,
      gold: nextGold,
      skillEssence: nextEssence,
      skillLevels: nextLevels,
    }));

    const minAfter = Math.min(...pool.map((sk) => nextLevels[sk.id] ?? 1));
    const maxAfter = Math.max(...pool.map((sk) => nextLevels[sk.id] ?? 1));
    const rangeLabel = minAfter === maxAfter ? `All Lv.${minAfter}` : `Lv.${minAfter}–${maxAfter}`;
    showToast(`Quick Skill Upgrade: +${upgradedCount} lv (${rangeLabel})`);
  };

  const handleAutoEquipSkills = () => {
    const res = autoEquipBestSkills(state);
    if (!res.changed) {
      showToast('Already using strongest skills');
      return;
    }
    sound.playUpgrade();
    setState(res.nextState);
    showToast('Equipped best skills for class');
  };

  // Unlocking new Light skills uses Skill Shards if any exist from legacy saves
  const handleUnlockSkillWithShards = (skillId: string) => {
    const sk = SKILLS.find((s) => s.id === skillId);
    if (!sk || sk.origin === 'Dark') return;
    if (state.unlockedSkills.includes(skillId)) return;
    const curShards = state.skillShards[skillId] ?? 0;
    const unlockCost = sk.unlockCostShards || 5;
    if (curShards < unlockCost) return;
    sound.playUpgrade();

    setState((prev) => {
      let nextEquipped = prev.equippedSkills;
      if (
        !sk.isUltimate &&
        sk.classType === prev.heroClass &&
        nextEquipped.length < 3 &&
        !nextEquipped.includes(skillId)
      ) {
        nextEquipped = [...nextEquipped, skillId];
      }
      return {
        ...prev,
        skillShards: { ...prev.skillShards, [skillId]: curShards - unlockCost },
        unlockedSkills: [...prev.unlockedSkills, skillId],
        equippedSkills: nextEquipped,
        skillLevels: {
          ...prev.skillLevels,
          [skillId]: 1,
        },
        skillRarities: {
          ...prev.skillRarities,
          [skillId]: prev.skillRarities?.[skillId] ?? 'common',
        },
        skillStars: {
          ...prev.skillStars,
          [skillId]: prev.skillStars?.[skillId] ?? 0,
        },
      };
    });
    showToast(`Unlocked ${sk.name}!`);
  };

  // Skill Shards (from duplicate skill pulls) add Stars (0->5) and Ascend Rarity (Common->???)
  const handleAscendSkill = (skillId: string) => {
    const sk = SKILLS.find((s) => s.id === skillId);
    if (!sk || sk.origin === 'Dark') return;
    if (!state.unlockedSkills.includes(skillId)) return;

    const rarity = state.skillRarities?.[skillId] ?? 'common';
    const stars = state.skillStars?.[skillId] ?? 0;
    const curShards = state.skillShards[skillId] ?? 0;

    if (stars < SKILL_MAX_STARS) {
      const cost = getSkillStarShardCost(rarity);
      if (curShards < cost) {
        showToast(`Need ${cost} ${sk.name} Shards`);
        return;
      }
      sound.playUpgrade();
      const nextStars = stars + 1;
      setState((prev) => ({
        ...prev,
        skillShards: { ...prev.skillShards, [skillId]: (prev.skillShards[skillId] ?? 0) - cost },
        skillStars: { ...prev.skillStars, [skillId]: nextStars },
      }));
      showToast(`${sk.name} → ${RARITY_CONFIG[rarity].label} ★${nextStars}`);
      return;
    }

    const nextRarity = getNextSkillRarity(rarity);
    if (!nextRarity) {
      showToast(`${sk.name} is at Ch.1 Max Ascension (Legendary ★5)`);
      return;
    }

    const ascendCost = getSkillAscendShardCost(rarity);
    if (curShards < ascendCost) {
      showToast(`Need ${ascendCost} ${sk.name} Shards to Ascend`);
      return;
    }
    sound.playUpgrade();
    setState((prev) => ({
      ...prev,
      skillShards: { ...prev.skillShards, [skillId]: (prev.skillShards[skillId] ?? 0) - ascendCost },
      skillRarities: { ...prev.skillRarities, [skillId]: nextRarity },
      skillStars: { ...prev.skillStars, [skillId]: 0 },
    }));
    showToast(`${sk.name} Ascended → ${RARITY_CONFIG[nextRarity].label}!`);
  };

  const handleToggleEquipSkill = (skillId: string) => {
    const sk = SKILLS.find((s) => s.id === skillId);
    if (!sk || sk.origin === 'Dark' || sk.isUltimate || sk.classType !== state.heroClass) return;
    sound.playClick();
    setState((prev) => {
      const exists = prev.equippedSkills.includes(skillId);
      if (exists) {
        if (prev.equippedSkills.length <= 1) return prev;
        return { ...prev, equippedSkills: prev.equippedSkills.filter((id) => id !== skillId) };
      }
      const next = [...prev.equippedSkills, skillId].slice(-3);
      return { ...prev, equippedSkills: next };
    });
  };

  const handleSelectFamiliar = (id: string) => {
    if (!state.familiarUnlocked || (state.ownedFamiliars[id] ?? 0) <= 0) return;
    sound.playClick();
    setState((prev) => ({ ...prev, activeFamiliarId: id }));
  };

  const handleHatchFamiliar = (id: string) => {
    const fam = FAMILIARS.find((f) => f.id === id);
    if (!fam) return;
    if ((state.ownedFamiliars[id] ?? 0) > 0) return;
    if (!isFamiliarMilestoneUnlocked(fam, state)) {
      showToast(`Reach ${fam.unlockLabel} first!`);
      return;
    }
    const needDew = fam.hatchCost.spiritDew ?? 0;
    const needFruit = fam.hatchCost.soulFruit ?? 0;
    const needGold = fam.hatchCost.gold ?? 0;
    if ((state.materials.spiritDew ?? 0) < needDew) {
      showToast(`Need ${needDew} Spirit Dew to hatch ${fam.name}`);
      return;
    }
    if ((state.materials.soulFruit ?? 0) < needFruit) {
      showToast(`Need ${needFruit} Soul Fruit to hatch ${fam.name}`);
      return;
    }
    if (state.gold < needGold) {
      showToast(`Need ${needGold}G to hatch ${fam.name}`);
      return;
    }
    sound.playUpgrade();
    setState((prev) => ({
      ...prev,
      familiarUnlocked: true,
      gold: prev.gold - needGold,
      materials: {
        ...prev.materials,
        spiritDew: Math.max(0, (prev.materials.spiritDew ?? 0) - needDew),
        soulFruit: Math.max(0, (prev.materials.soulFruit ?? 0) - needFruit),
      },
      ownedFamiliars: {
        ...prev.ownedFamiliars,
        [id]: 1,
      },
      activeFamiliarId: prev.activeFamiliarId ?? id,
    }));
    showToast(`Hatched ${fam.name}!`);
  };

  const handleTrainFamiliar = (id: string) => {
    if (!state.familiarUnlocked) return;
    const lv = state.ownedFamiliars[id] ?? 0;
    if (lv <= 0) {
      showToast('Hatch this familiar first');
      return;
    }
    if (lv >= MAX_CH1_FAMILIAR_LEVEL) {
      showToast(`Familiar at Ch.1 Max (Lv.${MAX_CH1_FAMILIAR_LEVEL})`);
      return;
    }
    const cost = getFamiliarTrainCost(lv);
    if (state.gold < cost.gold) {
      showToast(`Need ${cost.gold}G`);
      return;
    }
    if ((state.materials.spiritDew ?? 0) < cost.spiritDew) {
      showToast(`Need ${cost.spiritDew} Spirit Dew`);
      return;
    }
    const fam = FAMILIARS.find((f) => f.id === id);
    sound.playUpgrade();
    setState((prev) => ({
      ...prev,
      gold: prev.gold - cost.gold,
      materials: {
        ...prev.materials,
        spiritDew: Math.max(0, (prev.materials.spiritDew ?? 0) - cost.spiritDew),
      },
      ownedFamiliars: {
        ...prev.ownedFamiliars,
        [id]: Math.min(MAX_CH1_FAMILIAR_LEVEL, lv + 1),
      },
    }));
    showToast(`${fam?.name ?? 'Familiar'} Lv.${lv + 1}!`);
  };

  const handleUpgradeFamiliarSkill = (familiarId: string, nodeId: FamiliarSkillNodeId) => {
    if (!state.familiarUnlocked) return;
    if ((state.ownedFamiliars[familiarId] ?? 0) <= 0) {
      showToast('Hatch this familiar first!');
      return;
    }
    const tree = getFamiliarSkillTree(familiarId);
    const nodeDef = tree.find((n) => n.id === nodeId);
    if (!nodeDef) return;
    if (!isFamiliarNodeUnlocked(familiarId, nodeDef, state.familiarSkillTrees)) {
      showToast('Unlock prerequisite node first!');
      return;
    }
    const curRank = getFamiliarNodeRank(state.familiarSkillTrees, familiarId, nodeId);
    if (curRank >= nodeDef.maxRank) {
      showToast(`${nodeDef.name} is at max rank`);
      return;
    }
    const cost = getFamiliarSkillCost(nodeDef, curRank);
    if ((state.materials.spiritDew ?? 0) < cost.spiritDew) {
      showToast(`Need ${cost.spiritDew} Spirit Dew`);
      return;
    }
    if ((state.materials.soulFruit ?? 0) < cost.soulFruit) {
      showToast(`Need ${cost.soulFruit} Soul Fruit`);
      return;
    }
    if (state.starShards < cost.starShards) {
      showToast(`Need ${cost.starShards} Star Shards`);
      return;
    }
    sound.playUpgrade();
    setState((prev) => {
      const prevTree = prev.familiarSkillTrees?.[familiarId] ?? {};
      return {
        ...prev,
        starShards: prev.starShards - cost.starShards,
        materials: {
          ...prev.materials,
          spiritDew: Math.max(0, (prev.materials.spiritDew ?? 0) - cost.spiritDew),
          soulFruit: Math.max(0, (prev.materials.soulFruit ?? 0) - cost.soulFruit),
        },
        familiarSkillTrees: {
          ...(prev.familiarSkillTrees ?? {}),
          [familiarId]: {
            ...prevTree,
            [nodeId]: curRank + 1,
          },
        },
      };
    });
    showToast(`${nodeDef.name} Rank ${curRank + 1}!`);
  };

  const handlePromoteRank = () => {
    const rankIdx = Math.min(state.rankIndex, MAX_CH1_RANK_INDEX);
    const rank = RANK_TIERS[rankIdx];
    const promoCost = getRankPromotionCost(rankIdx);
    if (!promoCost || rankIdx >= MAX_CH1_RANK_INDEX) {
      showToast(`Already at max Pelagos rank (Lv.${MAX_HERO_LEVEL})`);
      return;
    }
    if (state.level < rank.cap) {
      showToast(`Reach Lv.${rank.cap} before promoting!`);
      return;
    }
    if (state.gold < promoCost.gold) {
      showToast(`Need ${promoCost.gold}G to promote`);
      return;
    }
    const haveMat = state.materials[promoCost.materialKey] ?? 0;
    if (haveMat < promoCost.materialCount) {
      showToast(`Need ${promoCost.materialCount}× ${promoCost.materialName}`);
      return;
    }

    sound.playUpgrade();

    const nextRankIdx = Math.min(MAX_CH1_RANK_INDEX, state.rankIndex + 1);
    const nextRank = RANK_TIERS[nextRankIdx];
    const maxNextCap = Math.min(nextRank.cap, MAX_HERO_LEVEL);
    let previewLv = state.level;
    let previewExp = state.exp;
    while (previewLv < maxNextCap) {
      const needed = getExpForNextLevel(previewLv);
      if (previewExp >= needed) {
        previewExp -= needed;
        previewLv += 1;
      } else {
        break;
      }
    }
    if (previewLv >= MAX_HERO_LEVEL) {
      previewLv = MAX_HERO_LEVEL;
      previewExp = 0;
    }

    setState((prev) => {
      const curIdx = Math.min(prev.rankIndex, MAX_CH1_RANK_INDEX);
      const curRank = RANK_TIERS[curIdx];
      const cost = getRankPromotionCost(curIdx);
      if (!cost || prev.level < curRank.cap || curIdx >= MAX_CH1_RANK_INDEX) return prev;
      if (prev.gold < cost.gold || (prev.materials[cost.materialKey] ?? 0) < cost.materialCount) {
        return prev;
      }
      const targetIdx = curIdx + 1;
      const targetRank = RANK_TIERS[targetIdx];
      const nextCap = Math.min(targetRank.cap, MAX_HERO_LEVEL);
      let lv = prev.level;
      let exp = prev.exp;
      while (lv < nextCap) {
        const needed = getExpForNextLevel(lv);
        if (exp >= needed) {
          exp -= needed;
          lv += 1;
        } else {
          break;
        }
      }
      if (lv >= MAX_HERO_LEVEL) {
        lv = MAX_HERO_LEVEL;
        exp = 0;
      }
      return {
        ...prev,
        gold: prev.gold - cost.gold,
        materials: {
          ...prev.materials,
          [cost.materialKey]: (prev.materials[cost.materialKey] ?? 0) - cost.materialCount,
        },
        rankIndex: targetIdx,
        level: lv,
        exp,
      };
    });

    const gained = previewLv - state.level;
    showToast(
      gained > 0
        ? `Promoted to ${nextRank.name}! (Lv.${state.level} → Lv.${previewLv})`
        : `Promoted to ${nextRank.name}!`
    );
  };

  const handleCollectIdle = (
    gold: number,
    exp: number,
    extras?: { ore?: number; essence?: number; shards?: number }
  ) => {
    const ore = extras?.ore ?? 0;
    const essence = extras?.essence ?? 0;
    const shards = extras?.shards ?? 0;
    sound.playUpgrade();
    setState((prev) => ({
      ...applyExpAndRewards(prev, gold, exp, shards),
      skillEssence: prev.skillEssence + essence,
      materials: {
        ...prev.materials,
        ore: prev.materials.ore + ore,
      },
      lastIdleCollectAt: Date.now(),
    }));
    const parts = [`${gold}G`, `${exp} EXP`];
    if (ore > 0) parts.push(`+${ore} Ore`);
    if (essence > 0) parts.push(`+${essence} Ess`);
    if (shards > 0) parts.push(`+${shards}✦`);
    showToast(`Collected: ${parts.join(' · ')}`);
  };

  const handleUpgradeSettlement = (settlementId: string) => {
    const hub = CONTINENTS.flatMap((c) => c.settlements ?? []).find((s) => s.id === settlementId);
    if (!hub || !isUpgradeableHubTier(hub.tier)) return;
    if (!isHubConquered(hub.id, hub.tier, state)) {
      showToast('Conquer this location first');
      return;
    }
    if (state.townThreats?.[hub.id]?.status === 'captured') {
      showToast('Recapture this town first');
      return;
    }
    const curLv = Math.max(1, Math.min(MAX_HUB_UPGRADE_LEVEL, state.settlementLevels?.[hub.id] ?? 1));
    if (curLv >= MAX_HUB_UPGRADE_LEVEL) {
      showToast(`${hub.name} is Max Lv.${MAX_HUB_UPGRADE_LEVEL}`);
      return;
    }
    const cost = getHubUpgradeCost(hub.tier, curLv);
    if ((state.materials.wood ?? 0) < cost.wood) {
      showToast(`Need ${cost.wood} Wood (Dungeons)`);
      return;
    }
    if ((state.materials.stone ?? 0) < cost.stone) {
      showToast(`Need ${cost.stone} Stone (Dungeons)`);
      return;
    }
    if (state.gold < cost.gold) {
      showToast(`Need ${cost.gold}G`);
      return;
    }
    sound.playUpgrade();
    setState((prev) => ({
      ...prev,
      gold: prev.gold - cost.gold,
      materials: {
        ...prev.materials,
        wood: Math.max(0, (prev.materials.wood ?? 0) - cost.wood),
        stone: Math.max(0, (prev.materials.stone ?? 0) - cost.stone),
      },
      settlementLevels: {
        ...(prev.settlementLevels ?? {}),
        [hub.id]: curLv + 1,
      },
    }));
    showToast(`${hub.name} Lv.${curLv + 1} (+Wagon)`);
  };

  const handleRestCampfire = () => {
    sound.playUpgrade();
    setState((prev) => ({ ...prev, energy: 300 }));
    showToast('Rested at Campfire (300 Energy)');
  };

  const handleSetPrayerFocus = (cls: HeroClassId) => {
    sound.playClick();
    setState((prev) => ({ ...prev, prayerFocusClass: cls }));
  };

  const handleExchangeSeal = () => {
    if (state.starShards < SEAL_SHARD_COST) return;
    sound.playUpgrade();
    setState((prev) => ({
      ...prev,
      starShards: prev.starShards - SEAL_SHARD_COST,
      prayerSeals: prev.prayerSeals + 1,
    }));
    showToast(`Converted ${SEAL_SHARD_COST.toLocaleString()}✦ → 1 Prayer Seal`);
  };

  const handlePray = (count: 1 | 10): PrayerRewardItem[] | null => {
    if (state.prayerSeals < count) return null;
    sound.playUpgrade();

    const focusClass = state.prayerFocusClass ?? state.heroClass;
    const pool = SKILLS.filter((s) => s.classType === focusClass && s.origin === 'Light');
    const results: PrayerRewardItem[] = [];

    let nextPity = state.prayerPity;
    const nextShards = { ...state.skillShards };
    let nextUnlocked = [...state.unlockedSkills];
    let nextEquippedSkills = [...state.equippedSkills];
    const nextLevels = { ...state.skillLevels };
    const nextRarities = { ...state.skillRarities };
    const nextStars = { ...state.skillStars };

    for (let i = 0; i < count; i++) {
      nextPity += 1;
      const isPityTrigger = nextPity >= 50;
      if (isPityTrigger) nextPity = 0;

      const lockedPool = pool.filter((s) => !nextUnlocked.includes(s.id));
      const picked =
        lockedPool.length > 0 && (isPityTrigger || Math.random() < 0.22)
          ? lockedPool[Math.floor(Math.random() * lockedPool.length)]
          : pool[Math.floor(Math.random() * pool.length)];

      const alreadyUnlocked = nextUnlocked.includes(picked.id);
      let shardsGained = 0;
      const essenceGained = 0;
      let unlockedNow = false;

      if (alreadyUnlocked) {
        // Duplicate skill pulls convert strictly into Skill Shards (NOT Skill Essence)
        shardsGained = isPityTrigger ? 3 : Math.random() < 0.15 ? 2 : 1;
        nextShards[picked.id] = (nextShards[picked.id] ?? 0) + shardsGained;
      } else {
        // Unlocks the new skill directly at Common 0★ Lv.1
        nextUnlocked.push(picked.id);
        nextLevels[picked.id] = nextLevels[picked.id] ?? 1;
        nextRarities[picked.id] = nextRarities[picked.id] ?? 'common';
        nextStars[picked.id] = nextStars[picked.id] ?? 0;
        unlockedNow = true;
        if (
          !picked.isUltimate &&
          picked.classType === state.heroClass &&
          nextEquippedSkills.length < 3 &&
          !nextEquippedSkills.includes(picked.id)
        ) {
          nextEquippedSkills.push(picked.id);
        }
      }

      results.push({
        skillId: picked.id,
        name: picked.name,
        element: picked.element,
        shardsGained,
        essenceGained,
        unlockedNow,
        isFeatured: isPityTrigger || unlockedNow,
      });
    }

    setState((prev) => ({
      ...prev,
      prayerSeals: prev.prayerSeals - count,
      prayersToday: prev.prayersToday + count,
      prayerPity: nextPity,
      skillShards: nextShards,
      skillRarities: nextRarities,
      skillStars: nextStars,
      unlockedSkills: nextUnlocked,
      equippedSkills: nextEquippedSkills,
      skillLevels: nextLevels,
      statsTracker: { ...prev.statsTracker, prayers: prev.statsTracker.prayers + count },
    }));

    return results;
  };

  const handleClaimQuest = (questId: string) => {
    const q = QUESTS.find((item) => item.id === questId);
    if (!q || state.claimedQuests.includes(questId)) return;
    sound.playUpgrade();
    setState((prev) => ({
      ...applyExpAndRewards(prev, q.rewardGold, q.rewardExp, q.rewardShards),
      prayerSeals: prev.prayerSeals + (q.rewardSeals ?? 0),
      skillEssence: prev.skillEssence + (q.rewardEssence ?? 0),
      materials: {
        ...prev.materials,
        ore: prev.materials.ore + (q.rewardOre ?? 0),
      },
      claimedQuests: [...prev.claimedQuests, questId],
    }));
    showToast(`Claimed ${q.title}`);
  };

  const handleChallengeBoss = (stage: StageDef) => {
    sound.playSkill(state.heroClass);
    if (stage.id === FROSTCROWN_TRIAL_STAGE.id || stage.dungeonDifficulty === 'normal') {
      setTrialStage(null);
      setActiveDungeonRun({ difficulty: 'normal', runKey: Date.now() });
      setActiveTab('portal');
      return;
    }
    if (stage.id === FROSTCROWN_HARD_STAGE.id || stage.dungeonDifficulty === 'hard') {
      setTrialStage(null);
      setActiveDungeonRun({ difficulty: 'hard', runKey: Date.now() });
      setActiveTab('portal');
      return;
    }
    setActiveDungeonRun(null);
    setTrialStage(stage);
    setActiveTab('portal');
  };

  const handleTravelToContinent = (continentId: string) => {
    setState((prev) => ({ ...prev, currentContinentId: continentId }));
  };

  const handleUseContinentFunction = (continent: ContinentDef) => {
    const fn = continent.specialFunction;
    if (!fn || state.currentContinentId !== continent.id) return;
    if (state.gold < fn.goldCost) {
      showToast(`Need ${fn.goldCost}G`);
      return;
    }

    if (fn.id === 'sunforge_temper') {
      const allSlots: EquipSlot[] = ['weapon', 'offhand', 'helm', 'armor', 'boots'];
      const upgradable = allSlots.filter(
        (sl) => (state.slotLevels?.[sl] ?? 1) < MAX_CH1_SLOT_LEVEL
      );
      if (upgradable.length === 0) {
        showToast(`All gear slots already at Ch.1 Max (+${MAX_CH1_SLOT_LEVEL})`);
        return;
      }
      const pickedSlot = upgradable[Math.floor(Math.random() * upgradable.length)];
      const nextLv = Math.min(MAX_CH1_SLOT_LEVEL, (state.slotLevels?.[pickedSlot] ?? 1) + 1);
      sound.playUpgrade();
      setState((prev) => ({
        ...prev,
        gold: prev.gold - fn.goldCost,
        slotLevels: {
          ...prev.slotLevels,
          [pickedSlot]: Math.min(
            MAX_CH1_SLOT_LEVEL,
            (prev.slotLevels?.[pickedSlot] ?? 1) + 1
          ),
        },
        statsTracker: { ...prev.statsTracker, enhances: prev.statsTracker.enhances + 1 },
      }));
      const slotLabel = pickedSlot.charAt(0).toUpperCase() + pickedSlot.slice(1);
      showToast(`Tempered ${slotLabel} → +${nextLv}`);
    } else if (fn.id === 'tidal_charter') {
      sound.playUpgrade();
      setState((prev) => ({
        ...applyExpAndRewards(prev, 0, 60, 5),
        skillEssence: prev.skillEssence + 5,
        gold: prev.gold - fn.goldCost,
      }));
      showToast('Charter: +5 Essence · +5✦ · +60 EXP');
    }
  };

  const handleBattleContinent = (continent: ContinentDef) => {
    sound.playSkill(state.heroClass);
    setMapExpanded(false);
    setState((prev) => ({ ...prev, currentContinentId: continent.id }));
    const cp = continent.recommendedCp;
    const bossStats = getWorldBossStats(cp);
    const isChaos = continent.id === 'chaos';
    setTrialStage({
      id: 99,
      code: continent.name.slice(0, 4).toUpperCase(),
      name: `${continent.name} Finale`,
      chapterTitle: `${continent.name} Finale`,
      biome: continent.biome,
      element: isChaos ? 'Chaos' : 'Water',
      recommendedCp: cp,
      enemyName: isChaos ? 'Chaos-Rift Vanguard' : 'Reef Sea-Drake',
      bossName: `${continent.harbingerName}, ${continent.harbingerTitle.replace('Harbinger · ', '')}`,
      enemyHp: bossStats.enemyHp,
      enemyAtk: bossStats.enemyAtk,
      goldReward: Math.max(35, Math.round(cp * 0.04)),
      expReward: Math.max(45, Math.round(cp * 0.05)),
      shardReward: 8,
      continentId: continent.id,
      isContinentBoss: true,
      encounterLabel: `${continent.name} Finale · ${continent.harbingerName} Vanquished!`,
      locationId: isChaos ? 'chaos_spire' : 'pelagos_sanctuary',
      enemyTier: isChaos ? 'overlord' : 'continent_boss',
      bossTier: isChaos ? 'overlord' : 'continent_boss',
      bossArchetype: isChaos ? 'overlord' : 'harbinger',
      bossElement: isChaos ? 'Chaos' : 'Water',
    });
    setActiveTab('portal');
  };

  const handleEnterDungeonDifficulty = (
    _settlement: SettlementDef,
    difficulty: 'normal' | 'hard'
  ) => {
    const normalUnlocked = Boolean(
      state.frostspireNormalCleared || state.liberatedNodes.includes('frostcrown_spire')
    );
    if (difficulty === 'hard' && !normalUnlocked) {
      showToast('Clear Frostspire Normal first!');
      return;
    }
    sound.playSkill(state.heroClass);
    setMapExpanded(false);
    setTrialStage(null);
    setState((prev) => ({ ...prev, currentContinentId: 'water' }));
    setActiveDungeonRun({ difficulty, runKey: Date.now() });
    setActiveTab('portal');
  };

  const handleEnterDungeon = (settlement: SettlementDef) => {
    handleEnterDungeonDifficulty(settlement, 'normal');
  };

  const handleStartEscort = (settlement: SettlementDef) => {
    sound.playSkill(state.heroClass);
    setMapExpanded(false);
    setState((prev) => ({ ...prev, currentContinentId: 'water' }));
    const cp = settlement.recommendedCp ?? 1050;
    const escortStats = getWorldBossStats(Math.round(cp * 0.9));
    setTrialStage({
      id: 4,
      code: 'ESCT',
      name: `${settlement.name} Route`,
      biome: 'ruins',
      element: 'Shadow',
      recommendedCp: cp,
      enemyName: 'Corsair Sea-Raider',
      bossName: `${settlement.name} Ambush Captain`,
      enemyHp: escortStats.enemyHp,
      enemyAtk: escortStats.enemyAtk,
      goldReward: Math.max(25, Math.round(cp * 0.038)),
      expReward: Math.max(30, Math.round(cp * 0.046)),
      shardReward: 4,
      continentId: 'water',
      locationId: settlement.id,
      encounterLabel: `${settlement.name} Secured!`,
      enemyTier: 'miniboss',
      bossTier: 'miniboss',
      bossArchetype: 'corsair',
      bossElement: 'Shadow',
    });
    setActiveTab('portal');
  };

  const handleUseHubMarket = (settlement: SettlementDef) => {
    if (state.currentContinentId !== 'water') {
      showToast('Travel to Pelagos first');
      return;
    }

    if (settlement.id === 'valenport') {
      if (state.gold < 150) {
        showToast('Need 150G');
        return;
      }
      sound.playUpgrade();
      setState((prev) => ({
        ...applyExpAndRewards(prev, 0, 60, 5),
        skillEssence: prev.skillEssence + 5,
        gold: prev.gold - 150,
      }));
      showToast('Charter: +5 Essence · +5✦ · +60 EXP');
    } else if (settlement.id === 'reef_trade_city') {
      if (!state.familiarUnlocked) {
        showToast('Familiars unlock in Chapter 1');
        return;
      }
      if (state.gold < 180) {
        showToast('Need 180G');
        return;
      }
      sound.playUpgrade();
      setState((prev) => ({
        ...prev,
        gold: prev.gold - 180,
        materials: {
          ...prev.materials,
          spiritDew: (prev.materials.spiritDew ?? 0) + 3,
          soulFruit: (prev.materials.soulFruit ?? 0) + 1,
        },
      }));
      showToast('Reef Grove: +3 Spirit Dew · +1 Soul Fruit');
    } else if (settlement.id === 'solstice_harbor') {
      if (state.gold < 150) {
        showToast('Need 150G');
        return;
      }
      const slots: EquipSlot[] = ['weapon', 'offhand', 'helm', 'armor', 'boots'];
      const slot = slots[Math.floor(Math.random() * slots.length)];
      const forged = rollLootFromTable(
        PROLOGUE_STORY_LOOT_TABLE,
        slot,
        1,
        state.heroClass,
        0
      );
      sound.playUpgrade();
      setState((prev) => ({
        ...prev,
        gold: prev.gold - 150,
        inventory: [forged, ...prev.inventory].slice(0, 40),
        codexGear: Array.from(new Set([...(prev.codexGear ?? []), ...resolveGearCodexTokens(forged)])),
      }));
      showToast(`Smithy Crafted: [T${forged.tier}] ${forged.name}`);
    }
  };

  const getPoiPromoMaterial = (settlementId: string): PelagosPromoMaterialKey => {
    if (
      settlementId === 'abyss_shrine' ||
      settlementId === 'tide_shrine_east' ||
      settlementId === 'wreck_schooner' ||
      settlementId === 'glass_tide_cathedral'
    ) {
      return 'abyssalPearl';
    }
    if (
      settlementId === 'coral_shrine' ||
      settlementId === 'tide_shrine_north' ||
      settlementId === 'wreck_barge' ||
      settlementId === 'pearl_cavern' ||
      settlementId === 'sunken_lore'
    ) {
      return 'coralAmber';
    }
    return 'seaGlass';
  };

  const getPoiTier = (settlementId: string): 1 | 2 | 3 => {
    if (
      settlementId === 'wreck_schooner' ||
      settlementId === 'tide_shrine_east' ||
      settlementId === 'glass_tide_cathedral'
    ) {
      return 3;
    }
    if (settlementId === 'wreck_barge' || settlementId === 'tide_shrine_north') {
      return 2;
    }
    return 1;
  };

  const handleActivateShrine = (settlement: SettlementDef) => {
    const gate = getPoiAccessGate(settlement.id, state);
    if (!gate.unlocked) {
      showToast(`Clear ${gate.requirementLabel} first!`);
      return;
    }
    if (state.activatedShrines.includes(settlement.id)) return;
    const tier = getPoiTier(settlement.id);
    const matKey = getPoiPromoMaterial(settlement.id);
    const matName = PELAGOS_PROMO_MATERIALS[matKey].name;
    const rewardGold = tier === 3 ? 650 : tier === 2 ? 450 : 280;
    const rewardExp = tier === 3 ? 400 : tier === 2 ? 280 : 180;
    const rewardShards = tier === 3 ? 18 : tier === 2 ? 14 : 10;
    const rewardEssence = tier === 3 ? 18 : tier === 2 ? 14 : 10;
    const rewardRefined = tier === 3 ? 8 : tier === 2 ? 5 : 3;
    const rewardAstral = tier === 3 ? 4 : tier === 2 ? 2 : 0;
    const rewardMat = tier === 3 ? 5 : tier === 2 ? 4 : 3;
    sound.playUpgrade();
    setState((prev) => ({
      ...applyExpAndRewards(prev, rewardGold, rewardExp, rewardShards),
      skillEssence: prev.skillEssence + rewardEssence,
      prayerSeals: prev.prayerSeals + 1,
      materials: {
        ...prev.materials,
        refinedOre: prev.materials.refinedOre + rewardRefined,
        astralOre: prev.materials.astralOre + rewardAstral,
        [matKey]: (prev.materials[matKey] ?? 0) + rewardMat,
      },
      activatedShrines: [...prev.activatedShrines, settlement.id],
    }));
    showToast(
      `${settlement.name} Awakened! +${rewardGold}G · +${rewardShards}✦ · +${rewardEssence} Ess · +${rewardMat} ${matName} · +1 Seal`
    );
  };

  const handleSalvageWreck = (settlement: SettlementDef) => {
    const gate = getPoiAccessGate(settlement.id, state);
    if (!gate.unlocked) {
      showToast(`Clear ${gate.requirementLabel} first!`);
      return;
    }
    const now = Date.now();
    const last = state.salvagedNodes[settlement.id] ?? 0;
    const remMs = 90_000 - (now - last);
    if (remMs > 0) {
      showToast(`Recovers in ${Math.ceil(remMs / 1000)}s`);
      return;
    }
    const tier = getPoiTier(settlement.id);
    const randInt = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1));
    const foundGold = tier === 3 ? randInt(720, 950) : tier === 2 ? randInt(450, 600) : randInt(240, 340);
    const foundExp = tier === 3 ? 400 : tier === 2 ? 260 : 140;
    const foundShards = tier === 3 ? randInt(12, 17) : tier === 2 ? randInt(9, 13) : randInt(6, 8);
    const foundEssence = tier === 3 ? randInt(14, 20) : tier === 2 ? randInt(10, 15) : randInt(6, 10);
    const foundWood = tier === 3 ? randInt(30, 44) : tier === 2 ? randInt(22, 32) : randInt(14, 22);
    const foundStone = tier === 3 ? randInt(22, 34) : tier === 2 ? randInt(16, 24) : randInt(10, 16);
    const foundOre = tier === 3 ? randInt(16, 24) : tier === 2 ? randInt(12, 18) : randInt(8, 12);
    const foundRefined = tier === 3 ? randInt(6, 10) : tier === 2 ? randInt(4, 7) : randInt(2, 4);
    const foundAstral = tier === 3 ? randInt(4, 7) : tier === 2 ? randInt(2, 4) : Math.random() < 0.5 ? 1 : 0;
    const foundSeals = tier === 3 ? 1 : tier === 2 ? (Math.random() < 0.65 ? 1 : 0) : Math.random() < 0.4 ? 1 : 0;
    const matKey = getPoiPromoMaterial(settlement.id);
    const matCount = tier === 3 ? randInt(5, 8) : tier === 2 ? randInt(4, 6) : randInt(3, 5);
    const matName = PELAGOS_PROMO_MATERIALS[matKey].name;
    sound.playUpgrade();
    setState((prev) => ({
      ...applyExpAndRewards(prev, foundGold, foundExp, foundShards),
      skillEssence: prev.skillEssence + foundEssence,
      prayerSeals: prev.prayerSeals + foundSeals,
      materials: {
        ...prev.materials,
        wood: prev.materials.wood + foundWood,
        stone: prev.materials.stone + foundStone,
        ore: prev.materials.ore + foundOre,
        refinedOre: prev.materials.refinedOre + foundRefined,
        astralOre: prev.materials.astralOre + foundAstral,
        [matKey]: (prev.materials[matKey] ?? 0) + matCount,
      },
      salvagedNodes: { ...prev.salvagedNodes, [settlement.id]: now },
    }));
    showToast(
      `Salvaged +${foundGold}G · +${foundWood} Wood · +${foundStone} Stone · +${foundOre} Ore · +${foundRefined} Ref.Ore${
        foundAstral > 0 ? ` · +${foundAstral} Astral` : ''
      } · +${matCount} ${matName} · +${foundShards}✦ · +${foundEssence} Ess${
        foundSeals > 0 ? ` · +${foundSeals} Seal` : ''
      }`
    );
  };

  const handleGatherPoi = (settlement: SettlementDef) => {
    const gate = getPoiAccessGate(settlement.id, state);
    if (!gate.unlocked) {
      showToast(`Clear ${gate.requirementLabel} first!`);
      return;
    }
    const now = Date.now();
    const last = state.salvagedNodes[settlement.id] ?? 0;
    const remMs = 90_000 - (now - last);
    if (remMs > 0) {
      showToast(`Recharges in ${Math.ceil(remMs / 1000)}s`);
      return;
    }
    const tier = getPoiTier(settlement.id);
    const matKey = getPoiPromoMaterial(settlement.id);
    const matCount = tier === 3 ? 5 : tier === 2 ? 4 : 3;
    const matName = PELAGOS_PROMO_MATERIALS[matKey].name;
    const rewardGold = tier === 3 ? 480 : tier === 2 ? 320 : 180;
    const rewardExp = tier === 3 ? 320 : tier === 2 ? 220 : 130;
    const rewardShards = tier === 3 ? 11 : tier === 2 ? 8 : 5;
    const rewardEssence = tier === 3 ? 14 : tier === 2 ? 10 : 6;
    const rewardWood = tier === 3 ? 14 : tier === 2 ? 10 : 6;
    const rewardStone = tier === 3 ? 14 : tier === 2 ? 10 : 6;
    const rewardOre = tier === 3 ? 12 : tier === 2 ? 8 : 5;
    const rewardRefined = tier === 3 ? 6 : tier === 2 ? 4 : 2;
    const rewardAstral = tier === 3 ? 4 : tier === 2 ? 2 : 0;
    sound.playUpgrade();
    setState((prev) => ({
      ...applyExpAndRewards(prev, rewardGold, rewardExp, rewardShards),
      skillEssence: prev.skillEssence + rewardEssence,
      materials: {
        ...prev.materials,
        wood: prev.materials.wood + rewardWood,
        stone: prev.materials.stone + rewardStone,
        ore: prev.materials.ore + rewardOre,
        refinedOre: prev.materials.refinedOre + rewardRefined,
        astralOre: prev.materials.astralOre + rewardAstral,
        [matKey]: (prev.materials[matKey] ?? 0) + matCount,
      },
      salvagedNodes: { ...prev.salvagedNodes, [settlement.id]: now },
    }));
    showToast(
      `Gathered +${rewardGold}G · +${matCount} ${matName} · +${rewardOre} Ore · +${rewardRefined} Ref.Ore · +${rewardShards}✦ · +${rewardEssence} Ess`
    );
  };

  const handleInteractSmuggler = (action: 'unlock' | 'raid' | 'buy') => {
    const gate = getPoiAccessGate('smugglers_cove', state);
    if (!gate.unlocked) {
      showToast(`Clear ${gate.requirementLabel} first!`);
      return;
    }
    if (action === 'unlock') {
      if (state.gold < 100) {
        showToast('Need 100G');
        return;
      }
      sound.playUpgrade();
      setState((prev) => ({
        ...prev,
        gold: prev.gold - 100,
        smugglerUnlocked: true,
      }));
      showToast("Smuggler's Cove unlocked!");
    } else if (action === 'buy') {
      if (!state.smugglerUnlocked) return;
      if (state.gold < 140) {
        showToast('Need 140G');
        return;
      }
      const slots: EquipSlot[] = ['weapon', 'offhand', 'helm', 'armor', 'boots'];
      const slot = slots[Math.floor(Math.random() * slots.length)];
      const relic = rollLootFromTable(
        PROLOGUE_STORY_LOOT_TABLE,
        slot,
        1,
        state.heroClass,
        0
      );
      sound.playUpgrade();
      setState((prev) => ({
        ...prev,
        gold: prev.gold - 140,
        inventory: [relic, ...prev.inventory].slice(0, 40),
        codexGear: Array.from(new Set([...(prev.codexGear ?? []), ...resolveGearCodexTokens(relic)])),
      }));
      showToast(`Bought: [T${relic.tier}] ${relic.name}`);
    } else {
      sound.playSkill(state.heroClass);
      setMapExpanded(false);
      setState((prev) => ({ ...prev, currentContinentId: 'water' }));
      const coveStats = getWorldBossStats(2300);
      setTrialStage({
        id: 5,
        code: 'COVE',
        name: "Smuggler's Cove",
        biome: 'ruins',
        element: 'Shadow',
        recommendedCp: 2300,
        enemyName: 'Corsair Cutthroat',
        bossName: 'Captain Marlowe, Black-Sail',
        enemyHp: coveStats.enemyHp,
        enemyAtk: coveStats.enemyAtk,
        goldReward: 260,
        expReward: 200,
        shardReward: 12,
        continentId: 'water',
        locationId: 'smugglers_cove',
        liberateNodeId: 'smugglers_cove',
        encounterLabel: "Smuggler's Cove Plundered!",
        enemyTier: 'miniboss',
        bossTier: 'miniboss',
        bossArchetype: 'corsair',
        bossElement: 'Shadow',
      });
      setActiveTab('portal');
    }
  };

  const handleRunContract = (contract: PelagosContractDef) => {
    if (state.completedContracts.includes(contract.id)) return;

    if (contract.kind === 'supply') {
      const cost = contract.goldCost ?? 100;
      if (state.gold < cost) {
        showToast(`Need ${cost}G`);
        return;
      }
      sound.playUpgrade();
      setState((prev) => ({
        ...applyExpAndRewards(prev, contract.rewardGold, contract.rewardExp, contract.rewardShards),
        materials: { ...prev.materials, ore: prev.materials.ore + 1 },
        gold: prev.gold - cost,
        completedContracts: [...prev.completedContracts, contract.id],
      }));
      showToast(`Completed: ${contract.hubName}`);
      return;
    }

    sound.playSkill(state.heroClass);
    setMapExpanded(false);
    setState((prev) => ({ ...prev, currentContinentId: 'water' }));
    const contractStats = getWorldBossStats(contract.recommendedCp);
    const isDungeon = contract.kind === 'dungeon';
    const isSeadrake = contract.id === 'contract_seadrakes';
    const contractElement = isDungeon ? 'Void' : isSeadrake ? 'Blight' : 'Ash';
    setTrialStage({
      id: isDungeon ? 6 : 4,
      code: isDungeon ? 'FROS' : 'CNTR',
      name: contract.hubName,
      biome: isDungeon ? 'shrine' : 'ruins',
      element: contractElement,
      recommendedCp: contract.recommendedCp,
      enemyName: contract.enemyName ?? 'Pelagos Raider',
      bossName: contract.bossName ?? contract.hubName,
      enemyHp: contractStats.enemyHp,
      enemyAtk: contractStats.enemyAtk,
      goldReward: Math.max(30, Math.round(contract.rewardGold / 2)),
      expReward: Math.max(40, Math.round(contract.rewardExp / 2)),
      shardReward: Math.max(3, Math.round(contract.rewardShards / 2)),
      woodReward: isDungeon ? 8 : undefined,
      stoneReward: isDungeon ? 8 : undefined,
      contractId: contract.id,
      continentId: 'water',
      locationId:
        contract.id === 'contract_frostcrown'
          ? 'frostcrown_spire'
          : contract.id === 'contract_seadrakes'
          ? 'shellcove'
          : 'outpost_ashen_fang',
      outpostId: contract.id === 'contract_ashenfang' ? 'outpost_ashen_fang' : undefined,
      liberateNodeId:
        contract.id === 'contract_frostcrown'
          ? 'frostcrown_spire'
          : contract.id === 'contract_ashenfang'
          ? 'outpost_ashen_fang'
          : undefined,
      encounterLabel: `Contract Complete: ${contract.hubName}`,
      enemyTier: isDungeon ? 'boss' : 'miniboss',
      bossTier: isDungeon ? 'boss' : 'miniboss',
      bossArchetype: isDungeon ? 'general' : isSeadrake ? 'beast' : 'corsair',
      bossElement: contractElement,
      isGeneralBoss: isDungeon,
    });
    setActiveTab('portal');
  };

  const handleRaidOutpost = (settlement: SettlementDef) => {
    sound.playSkill(state.heroClass);
    setMapExpanded(false);
    setState((prev) => ({ ...prev, currentContinentId: 'water' }));
    const megaInfo = MEGACAMP_INFO[settlement.id];
    const cp = settlement.recommendedCp ?? 36000;
    const bossStats = getWorldBossStats(cp);

    if (settlement.tier === 'megacamp' || megaInfo) {
      const factionKey = settlement.megacampFaction ?? megaInfo?.faction ?? 'bandits';
      const isBandit = factionKey === 'bandits';
      setTrialStage({
        id: 6,
        code: isBandit ? 'BHQ' : 'DHQ',
        name: settlement.name,
        biome: isBandit ? 'ruins' : 'shrine',
        element: isBandit ? 'Ash' : 'Shadow',
        recommendedCp: cp,
        isMultiWaveTrial: true,
        suppressFaction: factionKey,
        enemyName: isBandit ? 'Redhand Marauder' : 'Eclipse Void-Knight',
        minibossName: isBandit ? 'Redhand Siege Captain' : 'Eclipse Null-Magus',
        bossName: settlement.bossName ?? settlement.name,
        enemyHp: bossStats.enemyHp,
        enemyAtk: bossStats.enemyAtk,
        goldReward: Math.max(420, Math.round(cp * 0.014)),
        expReward: Math.max(900, Math.round(cp * 0.032)),
        shardReward: isBandit ? 20 : 24,
        woodReward: isBandit ? 16 : 12,
        stoneReward: isBandit ? 16 : 12,
        continentId: 'water',
        locationId: settlement.id,
        outpostId: settlement.id,
        encounterLabel: `${settlement.name} Overthrown! ${
          isBandit ? 'Bandit' : 'Darkness'
        } raids suppressed for 15m.`,
        enemyTier: 'boss',
        bossTier: 'boss',
        bossArchetype: isBandit ? 'siege' : 'general',
        bossElement: isBandit ? 'Ash' : 'Chaos',
        isGeneralBoss: !isBandit,
      });
      setActiveTab('portal');
      return;
    }

    const outpostElement =
      settlement.id === 'outpost_rimeblight'
        ? 'Blight'
        : settlement.id === 'outpost_ashen_fang'
        ? 'Ash'
        : settlement.id === 'outpost_gloomwake'
        ? 'Chaos'
        : 'Shadow';
    const outpostArch =
      settlement.id === 'outpost_rimeblight'
        ? 'rime'
        : settlement.id === 'outpost_gloomwake'
        ? 'general'
        : 'corsair';
    const outpostTier = settlement.id === 'outpost_gloomwake' ? 'boss' : 'miniboss';
    setTrialStage({
      id: 6,
      code: 'CAMP',
      name: settlement.name,
      biome: 'shrine',
      element: outpostElement === 'Chaos' ? 'Void' : outpostElement,
      recommendedCp: cp,
      enemyName:
        settlement.id === 'outpost_gloomwake'
          ? 'Gloomwake Dread-Knight'
          : 'Eclipse Shadow-Raider',
      bossName: settlement.bossName ?? settlement.name,
      enemyHp: bossStats.enemyHp,
      enemyAtk: bossStats.enemyAtk,
      goldReward: Math.max(160, Math.round(cp * 0.012)),
      expReward: Math.max(320, Math.round(cp * 0.025)),
      shardReward: 14,
      continentId: 'water',
      locationId: settlement.id,
      outpostId: settlement.id,
      liberateNodeId: settlement.id,
      contractId: settlement.id === 'outpost_ashen_fang' ? 'contract_ashenfang' : undefined,
      encounterLabel: `${settlement.name} Purged! Settlement raids halted.`,
      enemyTier: outpostTier,
      bossTier: outpostTier,
      bossArchetype: outpostArch,
      bossElement: outpostElement,
      isGeneralBoss: settlement.id === 'outpost_gloomwake',
    });
    setActiveTab('portal');
  };

  const handleLiberateNode = (settlement: SettlementDef) => {
    sound.playSkill(state.heroClass);
    setMapExpanded(false);
    setState((prev) => ({ ...prev, currentContinentId: 'water' }));
    const cp = settlement.recommendedCp ?? (settlement.tier === 'city' ? 1800 : 1050);
    const nodeStats = getWorldBossStats(cp);
    const isSolstice = settlement.id === 'solstice_harbor';
    const isReef = settlement.id === 'reef_trade_city';
    const nodeElem = isSolstice
      ? 'Ash'
      : isReef
      ? 'Blight'
      : settlement.id === 'frostveil_outpost'
      ? 'Void'
      : 'Shadow';
    const nodeTier = settlement.tier === 'city' ? 'boss' : 'miniboss';
    const nodeArch = isSolstice
      ? 'general'
      : isReef
      ? 'corsair'
      : settlement.id === 'frostveil_outpost'
      ? 'rime'
      : settlement.id === 'lumenbrook'
      ? 'beast'
      : 'corsair';
    setTrialStage({
      id: cp >= 2800 ? 6 : cp >= 1600 ? 5 : 4,
      code: settlement.tier === 'city' ? 'CITY' : 'TOWN',
      name: settlement.name,
      biome: cp >= 2500 ? 'shrine' : 'ruins',
      element: nodeElem,
      recommendedCp: cp,
      enemyName: settlement.tier === 'city' ? 'Abyssal Vanguard' : 'Darkness Occupier',
      bossName: settlement.bossName ?? `${settlement.name} Warlord`,
      enemyHp: nodeStats.enemyHp,
      enemyAtk: nodeStats.enemyAtk,
      goldReward: Math.max(32, Math.round(cp * 0.04)),
      expReward: Math.max(42, Math.round(cp * 0.05)),
      shardReward: settlement.tier === 'city' ? 8 : 5,
      continentId: 'water',
      locationId: settlement.id,
      liberateNodeId: settlement.id,
      encounterLabel: `${settlement.name} Liberated!`,
      enemyTier: nodeTier,
      bossTier: nodeTier,
      bossArchetype: nodeArch,
      bossElement: nodeElem,
      isGeneralBoss: isSolstice,
    });
    setActiveTab('portal');
  };

  const handleReadLore = (settlement: SettlementDef) => {
    const gate = getPoiAccessGate(settlement.id, state);
    if (!gate.unlocked) {
      showToast(`Clear ${gate.requirementLabel} first!`);
      return;
    }
    if (state.discoveredLore.includes(settlement.id)) return;
    const matKey = getPoiPromoMaterial(settlement.id);
    const matName = PELAGOS_PROMO_MATERIALS[matKey].name;
    sound.playUpgrade();
    setState((prev) => ({
      ...applyExpAndRewards(prev, 450, 300, 12),
      skillEssence: prev.skillEssence + 15,
      prayerSeals: prev.prayerSeals + 1,
      materials: {
        ...prev.materials,
        refinedOre: prev.materials.refinedOre + 6,
        astralOre: prev.materials.astralOre + 5,
        [matKey]: (prev.materials[matKey] ?? 0) + 5,
      },
      discoveredLore: [...prev.discoveredLore, settlement.id],
    }));
    showToast(`Chronicle Discovered! +450G · +5 ${matName} · +5 Astral Ore · +15 Ess · +12✦ · +1 Seal`);
  };

  const handleDefendPrologue = () => {
    sound.playSkill(state.heroClass);
    setMapExpanded(false);
    setState((prev) => ({ ...prev, currentContinentId: 'water' }));
    const cp = 2800;
    const prologueStats = getWorldBossStats(cp);
    setTrialStage({
      id: 3,
      code: 'PRLG',
      name: 'Valenport Siege',
      biome: 'ruins',
      element: 'Ash',
      recommendedCp: cp,
      enemyName: 'Darkness Siegebreaker',
      bossName: 'Siegebreaker Vorn',
      enemyHp: prologueStats.enemyHp,
      enemyAtk: prologueStats.enemyAtk,
      goldReward: 120,
      expReward: 180,
      shardReward: 8,
      continentId: 'water',
      locationId: 'valenport',
      liberateNodeId: 'valenport_prologue',
      encounterLabel: 'Valenport Defended!',
      enemyTier: 'miniboss',
      bossTier: 'miniboss',
      bossArchetype: 'siege',
      bossElement: 'Ash',
    });
    setActiveTab('portal');
  };

  const handleEnterCathedralFloor = (floor: number) => {
    const highest = state.cathedralHighestFloor ?? 0;
    if (highest >= CATHEDRAL_TOTAL_FLOORS) {
      showToast('All 100 Cathedral floors cleared!');
      return;
    }
    const activeFloor = highest + 1;
    if (floor !== activeFloor) {
      showToast(
        floor <= highest
          ? `Floor ${floor} already cleared (one-time only)`
          : `Clear Floor ${activeFloor} first!`
      );
      return;
    }
    sound.playSkill(state.heroClass);
    setCathedralModalOpen(false);
    setMapExpanded(false);
    setState((prev) => ({ ...prev, currentContinentId: 'water' }));
    setTrialStage({
      ...createCathedralStageDef(floor),
      continentId: 'water',
    });
    setActiveTab('portal');
  };

  const handleSweepMaterialDungeon = (stage: StageDef) => {
    const today = getTodayDayKey();
    const usedToday =
      state.materialSweepsDay === today ? state.materialSweepsUsedToday ?? 0 : 0;
    if (usedToday >= MAX_MATERIAL_SWEEPS_PER_DAY) {
      showToast(`Daily Sweep limit reached (${MAX_MATERIAL_SWEEPS_PER_DAY}/${MAX_MATERIAL_SWEEPS_PER_DAY})`);
      return;
    }
    if (!(state.clearedMaterialDungeons ?? []).includes(stage.id)) {
      showToast(`Clear ${stage.name} manually once to unlock Sweep!`);
      return;
    }
    const goldGain = Math.round(stage.goldReward * 1.4);
    const expGain = stage.expReward;
    const shardGain = stage.shardReward;
    const woodGain = stage.woodReward ?? 0;
    const stoneGain = stage.stoneReward ?? 0;
    const dewGain = isPrologueCleared(state)
      ? stage.recommendedCp >= 10000
        ? 2
        : 1
      : 0;
    sound.playUpgrade();
    setState((prev) => {
      const updated = applyExpAndRewards(prev, goldGain, expGain, shardGain);
      const curUsed =
        prev.materialSweepsDay === today ? prev.materialSweepsUsedToday ?? 0 : 0;
      return {
        ...updated,
        materials: {
          ...updated.materials,
          wood: (updated.materials.wood ?? 0) + woodGain,
          stone: (updated.materials.stone ?? 0) + stoneGain,
          spiritDew: (updated.materials.spiritDew ?? 0) + dewGain,
        },
        materialSweepsDay: today,
        materialSweepsUsedToday: curUsed + 1,
      };
    });
    const parts: string[] = [];
    if (woodGain > 0) parts.push(`+${woodGain} Wood`);
    if (stoneGain > 0) parts.push(`+${stoneGain} Stone`);
    if (dewGain > 0) parts.push(`+${dewGain} Dew`);
    parts.push(`+${goldGain}G`);
    showToast(
      `Swept ${stage.name} (${usedToday + 1}/${MAX_MATERIAL_SWEEPS_PER_DAY}): ${parts.join(' · ')}`
    );
  };

  const handleClaimCathedralGoal = (floor: number) => {
    const goal = CATHEDRAL_GOALS.find((g) => g.floor === floor);
    if (!goal) return;
    if ((state.cathedralHighestFloor ?? 0) < floor) {
      showToast(`Clear Floor ${floor} first!`);
      return;
    }
    if ((state.cathedralClaimedGoals ?? []).includes(floor)) return;

    const slots: EquipSlot[] = ['weapon', 'offhand', 'helm', 'armor', 'boots'];
    const slot = slots[Math.floor(Math.random() * slots.length)];
    const allowT1 = isPrologueCleared(state);
    const goalTier = allowT1 ? goal.guaranteedGearTier ?? 1 : 0;
    const goalRarity: Rarity | undefined = goal.guaranteedGearRarity
      ? allowT1 || goal.guaranteedGearRarity === 'common' || goal.guaranteedGearRarity === 'uncommon' || goal.guaranteedGearRarity === 'rare'
        ? goal.guaranteedGearRarity
        : 'rare'
      : undefined;
    const bonusGear = goalRarity
      ? createGearItem(slot, goalRarity, 1, state.heroClass, goalTier)
      : null;

    sound.playUpgrade();
    setState((prev) => {
      const updated = applyExpAndRewards(prev, goal.gold, 0, goal.shards);
      const gearTokens = bonusGear ? resolveGearCodexTokens(bonusGear) : [];
      return {
        ...updated,
        prayerSeals: updated.prayerSeals + goal.seals,
        skillEssence: updated.skillEssence + goal.essence,
        materials: {
          ...updated.materials,
          ore: updated.materials.ore + goal.ore,
          refinedOre: updated.materials.refinedOre + goal.refinedOre,
          astralOre: (updated.materials.astralOre ?? 0) + goal.astralOre,
          spiritDew: (updated.materials.spiritDew ?? 0) + (goal.spiritDew ?? 0),
          soulFruit: (updated.materials.soulFruit ?? 0) + (goal.soulFruit ?? 0),
        },
        inventory: bonusGear ? [bonusGear, ...prev.inventory].slice(0, 40) : prev.inventory,
        codexGear:
          gearTokens.length > 0
            ? Array.from(new Set([...(prev.codexGear ?? []), ...gearTokens]))
            : prev.codexGear ?? [],
        cathedralClaimedGoals: [...(prev.cathedralClaimedGoals ?? []), floor],
      };
    });

    showToast(
      bonusGear
        ? `Goal F${floor}: [${RARITY_CONFIG[bonusGear.rarity].label}] ${bonusGear.name}!`
        : `Claimed Cathedral Goal F${floor}!`
    );
  };

  const handleToggleCathedralAutoClimb = () => {
    sound.playClick();
    setState((prev) => ({
      ...prev,
      cathedralAutoClimb: !(prev.cathedralAutoClimb ?? false),
    }));
  };

  const handleCraftFrostspireLegendary = () => {
    const crests = state.frostspireCrests ?? 0;
    if (crests < 10) {
      showToast('Need 10 Frostspire Crests!');
      return;
    }
    const slots: EquipSlot[] = ['weapon', 'offhand', 'helm', 'armor', 'boots'];
    const slot = slots[Math.floor(Math.random() * slots.length)];
    const forged = createGearItem(slot, 'legendary', 1, state.heroClass, 1);
    sound.playUpgrade();
    setState((prev) => ({
      ...prev,
      frostspireCrests: Math.max(0, (prev.frostspireCrests ?? 0) - 10),
      inventory: [forged, ...prev.inventory].slice(0, 40),
      codexGear: Array.from(
        new Set([...(prev.codexGear ?? []), ...resolveGearCodexTokens(forged)])
      ),
    }));
    showToast(`Forged T1 Legendary: ${forged.name}!`);
  };

  const handleCollectDungeonRewards = useCallback(
    (payload: DungeonCollectPayload) => {
      const { difficulty, rewards, defeatedEnemyNames } = payload;
      const newGear = [rewards.primaryGear, ...(rewards.bonusGear ? [rewards.bonusGear] : [])];

      setState((prev) => {
        const updated = applyExpAndRewards(prev, rewards.gold, rewards.exp, rewards.shards);
        const gearTokens = newGear.flatMap((g) => resolveGearCodexTokens(g));
        const enemyTokens = defeatedEnemyNames.flatMap((n) => resolveEnemyCodexIds(n));

        const nextLiberated = Array.from(
          new Set([...prev.liberatedNodes, 'frostcrown_spire'])
        );
        const nextContracts = Array.from(
          new Set([...prev.completedContracts, 'contract_frostcrown'])
        );

        return {
          ...updated,
          prayerSeals: updated.prayerSeals + rewards.seals,
          skillEssence: updated.skillEssence + rewards.essence,
          materials: {
            ...updated.materials,
            ore: updated.materials.ore + rewards.ore,
            refinedOre: updated.materials.refinedOre + rewards.refinedOre,
            astralOre: (updated.materials.astralOre ?? 0) + rewards.astralOre,
            stone: (updated.materials.stone ?? 0) + rewards.stone,
            spiritDew: (updated.materials.spiritDew ?? 0) + (rewards.spiritDew ?? 0),
            soulFruit: (updated.materials.soulFruit ?? 0) + (rewards.soulFruit ?? 0),
          },
          inventory: [...newGear, ...prev.inventory].slice(0, 40),
          liberatedNodes: nextLiberated,
          completedContracts: nextContracts,
          codexGear: Array.from(new Set([...(prev.codexGear ?? []), ...gearTokens])),
          codexEnemies: Array.from(new Set([...(prev.codexEnemies ?? []), ...enemyTokens])),
          frostspireNormalCleared: Boolean(
            prev.frostspireNormalCleared || difficulty === 'normal' || difficulty === 'hard'
          ),
          frostspireHardCleared: Boolean(prev.frostspireHardCleared || difficulty === 'hard'),
          frostspireCrests: (prev.frostspireCrests ?? 0) + rewards.crests,
          classBadges: {
            ...updated.classBadges,
            [updated.heroClass]: (updated.classBadges[updated.heroClass] ?? 0) + 2,
          },
          statsTracker: {
            ...updated.statsTracker,
            bosses: updated.statsTracker.bosses + 1,
          },
        };
      });

      const gearSummary = newGear
        .map((g) => `[${RARITY_CONFIG[g.rarity].label}] ${g.name}`)
        .join(' + ');
      showToast(
        `Rank ${rewards.breakdown.rank} Collected! +${rewards.crests} Crest · ${gearSummary}`
      );
    },
    [applyExpAndRewards, showToast]
  );

  const handleTrainTroops = (unitId: TroopUnitId, count: number) => {
    const qty = Math.max(1, Math.floor(count));
    const cost = getTrainBatchCost(unitId, qty);
    if (state.gold < cost.gold) {
      showToast(`Need ${cost.gold}G`);
      return;
    }
    if ((state.materials.wood ?? 0) < cost.wood) {
      showToast(`Need ${cost.wood} Wood`);
      return;
    }
    if ((state.materials.stone ?? 0) < cost.stone) {
      showToast(`Need ${cost.stone} Stone`);
      return;
    }
    sound.playUpgrade();
    const now = Date.now();
    setState((prev) => {
      const queue = prev.trainingQueue ?? [];
      const queueTail = queue.reduce((mx, b) => Math.max(mx, b.completesAt), now);
      const batch: TrainingBatch = {
        id: `${now}_${Math.random().toString(36).slice(2, 6)}`,
        unitId,
        count: qty,
        startedAt: queueTail,
        completesAt: queueTail + cost.durationMs,
      };
      return {
        ...prev,
        gold: prev.gold - cost.gold,
        materials: {
          ...prev.materials,
          wood: Math.max(0, (prev.materials.wood ?? 0) - cost.wood),
          stone: Math.max(0, (prev.materials.stone ?? 0) - cost.stone),
        },
        trainingQueue: [...queue, batch],
      };
    });
    showToast(`Training ${qty}× T1 ${TROOP_UNITS[unitId].name}`);
  };

  const handleDistributeTroop = (townId: string, unitId: TroopUnitId, delta: number) => {
    if (delta === 0) return;
    if (state.townThreats?.[townId]?.status === 'captured') {
      showToast('Recapture this town before garrisoning');
      return;
    }
    const hub = CONTINENTS.flatMap((c) => c.settlements ?? []).find((s) => s.id === townId);
    if (!hub || !isHubConquered(hub.id, hub.tier, state)) return;
    const lv = state.settlementLevels?.[townId] ?? 1;
    const cap = getTownGarrisonCap(hub.tier, lv);

    sound.playClick();
    setState((prev) => {
      const reserve = normalizeTroops(prev.armyReserve);
      const garrisons = { ...(prev.townGarrisons ?? {}) };
      const townTroops = normalizeTroops(garrisons[townId]);
      const currentTotal = TROOP_UNIT_IDS.reduce((s, id) => s + townTroops[id], 0);

      if (delta > 0) {
        const room = Math.max(0, cap - currentTotal);
        const move = Math.min(delta, reserve[unitId], room);
        if (move <= 0) return prev;
        reserve[unitId] -= move;
        townTroops[unitId] += move;
      } else {
        const move = Math.min(Math.abs(delta), townTroops[unitId]);
        if (move <= 0) return prev;
        townTroops[unitId] -= move;
        reserve[unitId] += move;
      }

      garrisons[townId] = townTroops;
      return {
        ...prev,
        armyReserve: reserve,
        townGarrisons: garrisons,
      };
    });
  };

  const handleBulkDistribute = (mode: 'auto_fill' | 'split' | 'recall_all') => {
    const hubs = getAllConqueredHubs(state).filter(
      (h) => state.townThreats?.[h.id]?.status !== 'captured'
    );
    if (hubs.length === 0) return;
    sound.playUpgrade();

    setState((prev) => {
      const nextReserve = normalizeTroops(prev.armyReserve);
      const nextGarrisons: Record<string, ReturnType<typeof createEmptyTroops>> = {};
      Object.entries(prev.townGarrisons ?? {}).forEach(([id, counts]) => {
        nextGarrisons[id] = normalizeTroops(counts);
      });

      if (mode === 'recall_all' || mode === 'split') {
        for (const [id, counts] of Object.entries(nextGarrisons)) {
          for (const uid of TROOP_UNIT_IDS) {
            nextReserve[uid] += counts[uid];
          }
          nextGarrisons[id] = createEmptyTroops();
        }
        if (mode === 'recall_all') {
          return { ...prev, armyReserve: nextReserve, townGarrisons: nextGarrisons };
        }
      }

      if (mode === 'split') {
        const caps: Record<string, number> = {};
        for (const h of hubs) {
          caps[h.id] = getTownGarrisonCap(h.tier, prev.settlementLevels?.[h.id] ?? 1);
          nextGarrisons[h.id] = createEmptyTroops();
        }
        let cursor = 0;
        for (const uid of TROOP_UNIT_IDS) {
          while (nextReserve[uid] > 0) {
            let placed = false;
            for (let step = 0; step < hubs.length; step++) {
              const target = hubs[(cursor + step) % hubs.length];
              const curSum = TROOP_UNIT_IDS.reduce((s, u) => s + nextGarrisons[target.id][u], 0);
              if (curSum < caps[target.id]) {
                nextGarrisons[target.id][uid] += 1;
                nextReserve[uid] -= 1;
                cursor = (cursor + step + 1) % hubs.length;
                placed = true;
                break;
              }
            }
            if (!placed) break;
          }
        }
        return { ...prev, armyReserve: nextReserve, townGarrisons: nextGarrisons };
      }

      // auto_fill: prioritize towns currently under raid, fill up to cap with strongest reserve units
      const sortedHubs = [...hubs].sort((a, b) => {
        const aThreat = prev.townThreats?.[a.id]?.status === 'raid' ? 0 : 1;
        const bThreat = prev.townThreats?.[b.id]?.status === 'raid' ? 0 : 1;
        return aThreat - bThreat;
      });
      const priorityUnits: TroopUnitId[] = ['cavalry', 'assassin', 'mage', 'ranger', 'swordsman'];
      for (const h of sortedHubs) {
        const cap = getTownGarrisonCap(h.tier, prev.settlementLevels?.[h.id] ?? 1);
        const cur = nextGarrisons[h.id] ?? createEmptyTroops();
        let total = TROOP_UNIT_IDS.reduce((s, u) => s + cur[u], 0);
        for (const uid of priorityUnits) {
          if (total >= cap) break;
          const move = Math.min(nextReserve[uid], cap - total);
          if (move > 0) {
            cur[uid] += move;
            nextReserve[uid] -= move;
            total += move;
          }
        }
        nextGarrisons[h.id] = cur;
      }

      return { ...prev, armyReserve: nextReserve, townGarrisons: nextGarrisons };
    });

    showToast(
      mode === 'recall_all'
        ? 'Recalled all garrisons to Reserve'
        : mode === 'split'
        ? 'Distributed troops evenly across towns'
        : 'Auto-filled town garrisons'
    );
  };

  const handleDefendOrRecaptureTown = (townId: string) => {
    const threat = state.townThreats?.[townId];
    if (!threat) return;
    const hub = CONTINENTS.flatMap((c) => c.settlements ?? []).find((s) => s.id === townId);
    const hubLv = state.settlementLevels?.[townId] ?? 1;
    const isCaptured = threat.status === 'captured';
    const reqTroops = isCaptured
      ? threat.requiredTroops ?? getRecaptureRequiredTroops(hub?.tier ?? 'settlement', hubLv)
      : 0;
    if (isCaptured) {
      const reserveCount = getTotalTroopCount(normalizeTroops(state.armyReserve));
      if (reserveCount < reqTroops) {
        showToast(
          `Need ${reqTroops} Reserve T1 Troops to recapture ${hub?.name ?? townId} (Have ${reserveCount})`
        );
        return;
      }
    }

    const faction = RAID_FACTIONS[threat.factionId];
    const campName = getCampDisplayName(threat.sourceCampId ?? getSourceCampForTown(townId));
    const cp = Math.max(
      550,
      Math.round((hub?.recommendedCp ?? 950) * (isCaptured ? 1.05 : 0.9))
    );
    const bossStats = getWorldBossStats(cp);
    sound.playSkill(state.heroClass);
    setMapExpanded(false);
    setState((prev) => ({ ...prev, currentContinentId: 'water' }));
    setTrialStage({
      id: 4,
      code: isCaptured ? 'RCAP' : 'RAID',
      name: hub?.name ?? townId,
      biome: 'ruins',
      element: faction.element === 'Chaos' ? 'Shadow' : faction.element,
      recommendedCp: cp,
      enemyName: faction.enemyName,
      bossName: faction.bossName,
      enemyHp: bossStats.enemyHp,
      enemyAtk: bossStats.enemyAtk,
      goldReward: Math.max(30, Math.round(cp * 0.04)),
      expReward: Math.max(40, Math.round(cp * 0.05)),
      shardReward: 5,
      woodReward: 4,
      stoneReward: 4,
      continentId: 'water',
      locationId: townId,
      threatTownId: townId,
      threatFactionId: threat.factionId,
      threatRecaptureTroops: isCaptured ? reqTroops : 0,
      encounterLabel: isCaptured
        ? `Recaptured ${hub?.name ?? 'Town'} from ${campName}!`
        : `Defended ${hub?.name ?? 'Town'}!`,
      enemyTier: faction.tier,
      bossTier: faction.tier,
      bossArchetype: faction.archetype,
      bossElement: faction.element,
    });
    setActiveTab('portal');
  };

  const handleDiscoverMercenary = useCallback((mercId: string) => {
    setState((prev) => {
      if ((prev.discoveredMercenaries ?? []).includes(mercId)) return prev;
      return {
        ...prev,
        discoveredMercenaries: [...(prev.discoveredMercenaries ?? []), mercId],
      };
    });
  }, []);

  const handleHuntMercenary = (merc: MercenaryDef, opts?: { isAmbush?: boolean }) => {
    sound.playSkill(state.heroClass);
    setMapExpanded(false);
    setActiveDungeonRun(null);
    const heat = Math.max(0, Math.min(5, Math.round(state.bountyHeat ?? 1)));
    const huntingCount = (state.activeMercenaries ?? []).filter((m) => m.mode === 'hunting').length;
    const scaled = getMercenaryScaledRewards(merc, heat, huntingCount);

    setState((prev) => ({
      ...prev,
      currentContinentId: 'water',
      discoveredMercenaries: (prev.discoveredMercenaries ?? []).includes(merc.id)
        ? prev.discoveredMercenaries
        : [...(prev.discoveredMercenaries ?? []), merc.id],
    }));
    const bossStats = getWorldBossStats(merc.recommendedCp);
    const sealCode =
      merc.sealId === 'copper_1' ? 'CS-I' : merc.sealId === 'copper_2' ? 'CS-II' : 'CS-III';
    setTrialStage({
      id: 22,
      code: sealCode,
      name: opts?.isAmbush ? `${merc.name} Ambush` : `${merc.name} Contract`,
      biome: merc.biome,
      element: merc.element,
      recommendedCp: merc.recommendedCp,
      enemyName: 'Guild Sell-Sword',
      bossName: `${merc.name}, ${merc.title}`,
      enemyHp: bossStats.enemyHp,
      enemyAtk: bossStats.enemyAtk,
      goldReward: scaled.gold,
      expReward: scaled.exp,
      shardReward: scaled.shards,
      sealReward: scaled.seals,
      continentId: 'water',
      locationId: merc.patrolNodes[0] ?? 'valenport',
      mercenaryId: merc.id,
      isMercenaryAmbush: Boolean(opts?.isAmbush),
      mercenaryRewardMult: scaled.multiplier,
      encounterLabel: `Mercenary Vanquished: ${merc.name}! (+${scaled.gold}G · +${scaled.seals} Seals · ${scaled.multiplier}×)`,
      enemyTier: 'boss',
      bossTier: 'boss',
      bossArchetype: 'corsair',
      bossElement: merc.element,
    });
    setActiveTab('portal');
  };
  huntMercenaryRef.current = handleHuntMercenary;

  const handleBribeMercenary = (merc: MercenaryDef) => {
    const cost = getMercenaryBribeCost(merc);
    if (state.gold < cost) {
      showToast(`Need ${cost}G to pay off ${merc.name}`);
      return;
    }
    const truceUntil = Date.now() + MERC_TRUCE_DURATION_MS;
    sound.playUpgrade();
    setState((prev) => {
      const nextBribed = {
        ...(prev.bribedMercenaries ?? {}),
        [merc.id]: truceUntil,
      };
      const nextTrackers = (prev.activeMercenaries ?? []).map((t) =>
        t.id === merc.id ? { ...t, mode: 'truce' as const, alertLevel: 0 as const } : t
      );
      return {
        ...prev,
        gold: prev.gold - cost,
        bribedMercenaries: nextBribed,
        activeMercenaries: nextTrackers,
      };
    });
    showToast(`Truce sealed! ${merc.name} won't target you for 12m.`);
  };

  const handlePayOffBounty = () => {
    const heat = Math.max(0, Math.min(5, Math.round(state.bountyHeat ?? 1)));
    const cost = Math.max(0, heat * 110);
    if (heat <= 0 || state.gold < cost) {
      if (state.gold < cost) showToast(`Need ${cost}G to clear bounty`);
      return;
    }
    sound.playUpgrade();
    setState((prev) => {
      const nextState: GameState = {
        ...prev,
        gold: prev.gold - cost,
        bountyHeat: 0,
      };
      return {
        ...nextState,
        activeMercenaries: syncActiveMercenaries(nextState),
      };
    });
    showToast('All Bounties Cleared! Heat dropped to 0/5.');
  };

  const handleProvokeBounty = () => {
    const heat = Math.max(0, Math.min(5, Math.round(state.bountyHeat ?? 1)));
    if (heat >= 5) return;
    sound.playClick();
    const nextHeat = Math.min(5, heat + 1);
    setState((prev) => {
      const nextState: GameState = {
        ...prev,
        bountyHeat: nextHeat,
      };
      return {
        ...nextState,
        activeMercenaries: syncActiveMercenaries(nextState),
      };
    });
    showToast(`Bounty Heat raised (${nextHeat}/5 active hunters on World Map)!`);
  };

  const handleBattleDefeat = useCallback(
    (info: {
      isMercenary: boolean;
      mercenaryId?: string;
      isAmbush?: boolean;
      enemyName: string;
    }) => {
      if (!info.isMercenary) {
        return { goldLost: 0, oreLost: 0, woodLost: 0, stoneLost: 0 };
      }
      const goldLost = Math.min(Math.round(state.gold * 0.08), 450);
      const oreLost = Math.min(Math.floor(state.materials.ore * 0.08), 6);
      const woodLost = Math.min(Math.floor((state.materials.wood ?? 0) * 0.06), 12);
      const stoneLost = Math.min(Math.floor((state.materials.stone ?? 0) * 0.06), 12);
      const now = Date.now();
      setState((prev) => ({
        ...prev,
        gold: Math.max(0, prev.gold - goldLost),
        materials: {
          ...prev.materials,
          ore: Math.max(0, prev.materials.ore - oreLost),
          wood: Math.max(0, (prev.materials.wood ?? 0) - woodLost),
          stone: Math.max(0, (prev.materials.stone ?? 0) - stoneLost),
        },
        mercAmbushGraceUntil: now + 240_000,
        activeMercenaries: (prev.activeMercenaries ?? []).map((t) => ({
          ...t,
          alertLevel: 0,
        })),
      }));
      return { goldLost, oreLost, woodLost, stoneLost };
    },
    [state.gold, state.materials.ore, state.materials.stone, state.materials.wood]
  );

  const handleTrackMercenaryOnMap = (mercId: string) => {
    sound.playClick();
    setTrackedMercenaryId(mercId);
    setActiveTab('map');
  };

  const handleHuntOrderNode = (node: OrderNodeDef) => {
    if (node.huntActionKind === 'frostcrown') {
      handleChallengeBoss(FROSTCROWN_TRIAL_STAGE);
      return;
    }
    if (node.huntActionKind === 'harbinger_water') {
      handleBattleContinent(CONTINENTS[0]);
      return;
    }
    if (node.huntActionKind === 'solstice') {
      const solsticeSettlement = CONTINENTS[0].settlements?.find((s) => s.id === 'solstice_harbor');
      if (
        solsticeSettlement &&
        (state.highestStage >= 35 ||
          state.liberatedNodes.includes('amberfin_pier') ||
          state.liberatedNodes.includes('solstice_harbor'))
      ) {
        sound.playSkill(state.heroClass);
        setMapExpanded(false);
        setActiveDungeonRun(null);
        const cp = solsticeSettlement.recommendedCp ?? 32000;
        const bossStats = getWorldBossStats(cp);
        setTrialStage({
          id: 37,
          code: 'ORD-II',
          name: solsticeSettlement.name,
          biome: 'shrine',
          element: 'Ash',
          recommendedCp: cp,
          enemyName: 'Pyrebound Vanguard',
          bossName: solsticeSettlement.bossName ?? 'Pyra, Cinder Warlord',
          enemyHp: bossStats.enemyHp,
          enemyAtk: bossStats.enemyAtk,
          goldReward: Math.max(240, Math.round(cp * 0.015)),
          expReward: Math.max(420, Math.round(cp * 0.028)),
          shardReward: 16,
          continentId: 'water',
          locationId: solsticeSettlement.id,
          liberateNodeId: solsticeSettlement.id,
          orderNodeId: node.id,
          encounterLabel: 'Darkness General II Pyra Vanquished!',
          enemyTier: 'boss',
          bossTier: 'boss',
          bossArchetype: 'general',
          bossElement: 'Ash',
          isGeneralBoss: true,
        });
        setActiveTab('portal');
        return;
      }
      setFocusedWorldTownId('solstice_harbor');
      setActiveTab('map');
      showToast('Reach Amberfin Pier or Pelagos XIII to breach Solstice Harbor!');
      return;
    }
    if (node.huntActionKind === 'malakor_envoy') {
      sound.playSkill(state.heroClass);
      setMapExpanded(false);
      setActiveDungeonRun(null);
      const cp = node.recommendedCp ?? 16500;
      const bossStats = getWorldBossStats(cp);
      setTrialStage({
        id: 28,
        code: 'HARB',
        name: 'Astral Rift Ambush',
        biome: 'shrine',
        element: 'Void',
        recommendedCp: cp,
        enemyName: 'Rift-Tethered Cultist',
        bossName: `${node.revealedName}, ${node.title}`,
        enemyHp: bossStats.enemyHp,
        enemyAtk: bossStats.enemyAtk,
        goldReward: Math.max(220, Math.round(cp * 0.016)),
        expReward: Math.max(380, Math.round(cp * 0.025)),
        shardReward: 14,
        continentId: 'water',
        locationId: 'glass_tide_cathedral',
        orderNodeId: node.id,
        encounterLabel: `Harbinger ${node.revealedName} Unmasked & Vanquished!`,
        enemyTier: 'boss',
        bossTier: 'boss',
        bossArchetype: 'general',
        bossElement: 'Chaos',
        isGeneralBoss: true,
      });
      setActiveTab('portal');
    }
  };

  const handleManualSave = () => {
    const savedAt = Date.now();
    const stamped: GameState = { ...state, lastSavedAt: savedAt };
    setState(stamped);
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(stamped));
    } catch {
      // ignore quota
    }
    sound.playUpgrade();
    showToast('Progress saved!');
  };

  const handleSaveSlot = (slot: number) => {
    const savedAt = Date.now();
    const stamped: GameState = { ...state, lastSavedAt: savedAt };
    setState(stamped);
    try {
      localStorage.setItem(`sword_x_staff_slot_${slot}`, JSON.stringify(stamped));
      localStorage.setItem(SAVE_KEY, JSON.stringify(stamped));
    } catch {
      // ignore quota
    }
    sound.playUpgrade();
    showToast(`Saved to Slot ${slot}`);
  };

  const handleLoadSlot = (slot: number) => {
    try {
      const raw = localStorage.getItem(`sword_x_staff_slot_${slot}`);
      if (!raw) {
        showToast(`Slot ${slot} is empty`);
        return;
      }
      const loaded = parseSavedState(raw);
      if (!loaded) {
        showToast(`Slot ${slot} data invalid`);
        return;
      }
      setState(loaded);
      setTrialStage(null);
      sound.playUpgrade();
      showToast(`Loaded Slot ${slot}`);
    } catch {
      showToast('Failed to load slot');
    }
  };

  const handleImportSave = (rawJson: string): boolean => {
    const loaded = parseSavedState(rawJson);
    if (!loaded) return false;
    const stamped = { ...loaded, lastSavedAt: Date.now() };
    setState(stamped);
    setTrialStage(null);
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(stamped));
    } catch {
      // ignore
    }
    sound.playUpgrade();
    showToast('Save restored!');
    return true;
  };

  const canUpgradeAnySkill = SKILLS.some((s) => {
    if (s.origin === 'Dark' || s.classType !== state.heroClass) return false;
    const unlocked = state.unlockedSkills.includes(s.id);
    if (unlocked) {
      const lv = state.skillLevels[s.id] ?? 1;
      const canLevel =
        lv < MAX_CH1_SKILL_LEVEL &&
        state.skillEssence >= getSkillUpgradeEssenceCost(lv) &&
        state.gold >= getSkillUpgradeGoldCost(lv);
      const rarity = state.skillRarities?.[s.id] ?? 'common';
      const stars = state.skillStars?.[s.id] ?? 0;
      const shards = state.skillShards[s.id] ?? 0;
      const canAscend =
        stars < SKILL_MAX_STARS
          ? shards >= getSkillStarShardCost(rarity)
          : Boolean(getNextSkillRarity(rarity)) && shards >= getSkillAscendShardCost(rarity);
      return canLevel || canAscend;
    }
    const shardCost = s.unlockCostShards || 5;
    return (state.skillShards[s.id] ?? 0) >= shardCost;
  });

  const canUpgradeFamiliar =
    state.familiarUnlocked &&
    FAMILIARS.some((fam) => {
      const lv = state.ownedFamiliars[fam.id] ?? 0;
      if (lv <= 0) {
        return (
          isFamiliarMilestoneUnlocked(fam, state) &&
          (state.materials.spiritDew ?? 0) >= (fam.hatchCost.spiritDew ?? 0) &&
          (state.materials.soulFruit ?? 0) >= (fam.hatchCost.soulFruit ?? 0) &&
          state.gold >= (fam.hatchCost.gold ?? 0)
        );
      }
      if (lv < MAX_CH1_FAMILIAR_LEVEL) {
        const trainCost = getFamiliarTrainCost(lv);
        if (
          state.gold >= trainCost.gold &&
          (state.materials.spiritDew ?? 0) >= trainCost.spiritDew
        ) {
          return true;
        }
      }
      return getFamiliarSkillTree(fam.id).some((node) => {
        if (!isFamiliarNodeUnlocked(fam.id, node, state.familiarSkillTrees)) return false;
        const rank = getFamiliarNodeRank(state.familiarSkillTrees, fam.id, node.id);
        if (rank >= node.maxRank) return false;
        const cost = getFamiliarSkillCost(node, rank);
        return (
          (state.materials.spiritDew ?? 0) >= cost.spiritDew &&
          (state.materials.soulFruit ?? 0) >= cost.soulFruit &&
          state.starShards >= cost.starShards
        );
      });
    });

  const hasQuestAlert = QUESTS.some((q) => {
    if (state.claimedQuests.includes(q.id)) return false;
    const metricVal =
      q.metric === 'kills'
        ? state.statsTracker.kills
        : q.metric === 'enhances'
        ? state.statsTracker.enhances
        : q.metric === 'prayers'
        ? state.statsTracker.prayers
        : q.metric === 'bosses'
        ? state.statsTracker.bosses
        : state.highestStage;
    return metricVal >= q.target;
  });

  const hasSanctuaryAlert =
    state.prayerSeals > 0 || Date.now() - state.lastIdleCollectAt > 30 * 1000;
  const hasWorldAlert = Object.keys(state.townThreats ?? {}).length > 0;
  const isMapViewVisible = activeTab === 'map';
  const isWorldMapPaused =
    !isMapViewVisible ||
    Boolean(trialStage) ||
    Boolean(activeDungeonRun) ||
    drawer !== 'none' ||
    Boolean(selectedSlot);

  return (
    <div className="min-h-screen bg-[#131720] bg-halftone-dark text-[#EEF2F7] pb-24 lg:pb-8">
      <header className="hidden lg:flex max-w-5xl mx-auto px-6 pt-5 pb-3 items-center justify-between gap-8">
        <span className="text-lg font-extrabold tracking-tight font-pixel text-white whitespace-nowrap shrink-0">
          Sword X Staff
        </span>

        <nav className="flex items-center gap-6 text-xs font-bold font-pixel text-slate-400">
          <button
            type="button"
            onClick={() => setActiveTab('character')}
            className={`whitespace-nowrap shrink-0 ${
              activeTab === 'character' ? 'text-[#B9D86A]' : 'hover:text-[#B9D86A]'
            }`}
          >
            Hero
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('map')}
            className={`whitespace-nowrap shrink-0 ${
              activeTab === 'map' ? 'text-sky-300' : 'hover:text-[#B9D86A]'
            }`}
          >
            World Map
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('settlement')}
            className={`whitespace-nowrap shrink-0 ${
              activeTab === 'settlement' || activeTab === 'sanctuary'
                ? 'text-pink-300'
                : 'hover:text-[#B9D86A]'
            }`}
          >
            Town
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('arena')}
            className={`whitespace-nowrap shrink-0 ${
              activeTab === 'arena' ? 'text-amber-300' : 'text-amber-200/80 hover:text-amber-300'
            }`}
          >
            Directory
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('tome')}
            className={`whitespace-nowrap shrink-0 ${
              activeTab === 'tome' ||
              activeTab === 'codex' ||
              activeTab === 'mercenaries' ||
              activeTab === 'order'
                ? 'text-[#B9D86A]'
                : 'hover:text-[#B9D86A]'
            }`}
          >
            Tome
          </button>
        </nav>

        <button
          type="button"
          onClick={() => {
            sound.playClick();
            setActiveTab('portal');
          }}
          className="px-4 py-1.5 rounded-lg bg-[#B9D86A] text-[#0B0E14] text-xs font-extrabold font-pixel whitespace-nowrap shrink-0"
        >
          Battle
        </button>
      </header>

      <ResourceHeaderBar state={state} />

      <main className="max-w-5xl mx-auto px-3 pt-3 lg:px-6 lg:pt-4">
        {activeTab !== 'portal' && (() => {
          const alertHunters = (state.activeMercenaries ?? []).filter(
            (t) => t.mode === 'hunting' && (t.alertLevel ?? 0) >= 1
          );
          if (alertHunters.length === 0) return null;
          const topHunter = [...alertHunters].sort(
            (a, b) => (b.alertLevel ?? 0) - (a.alertLevel ?? 0)
          )[0];
          const mercDef = getMercenaryById(topHunter.id);
          if (!mercDef) return null;
          const isUrgent = (topHunter.alertLevel ?? 0) >= 2;
          const bribeCost = getMercenaryBribeCost(mercDef);
          return (
            <div
              className={`mb-3 rounded-xl border-2 px-3 py-2 flex items-center justify-between gap-2 flex-wrap shadow-lg ${
                isUrgent
                  ? 'bg-rose-950/90 border-rose-500 text-rose-100'
                  : 'bg-amber-950/85 border-amber-400/85 text-amber-100'
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-extrabold font-pixel truncate">
                  {isUrgent
                    ? `⚠ DANGER 2/2: ${mercDef.name} closing in!`
                    : `⚠ ALERT 1/2: ${mercDef.name} nearby`}
                </div>
                <div className="text-[10px] font-mono-num opacity-85 truncate">
                  {mercDef.recommendedCp.toLocaleString()} CP
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={state.gold < bribeCost}
                  onClick={() => handleBribeMercenary(mercDef)}
                  className="px-2.5 py-1 rounded-lg bg-cyan-950 border border-cyan-400/70 text-cyan-200 hover:bg-cyan-900 disabled:opacity-45 text-[10px] font-extrabold whitespace-nowrap"
                >
                  Pay Off ({bribeCost}G)
                </button>
                <button
                  type="button"
                  onClick={() => handleHuntMercenary(mercDef)}
                  className="px-2.5 py-1 rounded-lg bg-[#B9D86A] border border-[#0B0E14] text-[#0B0E14] text-[10px] font-extrabold whitespace-nowrap"
                >
                  Intercept
                </button>
              </div>
            </div>
          );
        })()}

        {activeTab === 'character' && (
          <div className="max-w-xl mx-auto">
            <CharacterStage
              state={state}
              stats={stats}
              onSelectSlot={(slot) => {
                sound.playClick();
                setSelectedSlot(slot);
              }}
              onOpenSkill={() => {
                sound.playClick();
                setDrawer('skill');
              }}
              onOpenClass={() => {
                sound.playClick();
                setDrawer('class');
              }}
              onOpenFamiliar={() => {
                sound.playClick();
                setDrawer('familiar');
              }}
              onOpenOutfit={() => {
                sound.playClick();
                setDrawer('outfit');
              }}
              onOpenStatsDetail={() => {
                sound.playClick();
                setDrawer('stats');
              }}
              onOpenProfile={() => {
                sound.playClick();
                setShowProfile(true);
              }}
              onOpenRank={() => {
                sound.playClick();
                setDrawer('rank');
              }}
              onAutoEquip={handleAutoEquip}
              onQuickUpgradeGear={handleQuickUpgradeGear}
              onToggleSound={() => setState((p) => ({ ...p, soundEnabled: !p.soundEnabled }))}
              canUpgradeAnySkill={canUpgradeAnySkill}
              canUpgradeFamiliar={canUpgradeFamiliar}
            />
          </div>
        )}

        <div className="lg:hidden">
          <BottomDock
            activeTab={activeTab}
            onSelectTab={(tab) => {
              sound.playClick();
              setActiveTab(tab);
            }}
            heroClass={state.heroClass}
            outfitId={state.outfitId}
            equipped={state.equipped}
            hasSanctuaryAlert={hasSanctuaryAlert}
            hasQuestAlert={hasQuestAlert}
            hasWorldAlert={hasWorldAlert}
          />
        </div>

        <div>
          <div className={isMapViewVisible ? 'block' : 'hidden'}>
            <WorldMap3D
              gameState={state}
              currentContinentId={state.currentContinentId}
              reclaimedContinents={state.reclaimedContinents}
              activatedShrines={state.activatedShrines}
              salvagedNodes={state.salvagedNodes}
              completedContracts={state.completedContracts}
              clearedOutposts={state.clearedOutposts}
              liberatedNodes={state.liberatedNodes}
              discoveredLore={state.discoveredLore}
              smugglerUnlocked={state.smugglerUnlocked}
              heroClass={state.heroClass}
              outfitId={state.outfitId}
              equipped={state.equipped}
              combatPower={stats.combatPower}
              gold={state.gold}
              wood={state.materials.wood ?? 0}
              stone={state.materials.stone ?? 0}
              settlementLevels={state.settlementLevels ?? {}}
              focusedTownId={focusedWorldTownId}
              onClearFocusedTown={() => setFocusedWorldTownId(null)}
              isExpanded={mapExpanded}
              isPaused={isWorldMapPaused}
              onToggleExpand={() => setMapExpanded((v) => !v)}
              onTravelToContinent={handleTravelToContinent}
              onBattleContinent={handleBattleContinent}
              onUseContinentFunction={handleUseContinentFunction}
              onEnterDungeon={handleEnterDungeon}
              onEnterDungeonDifficulty={handleEnterDungeonDifficulty}
              onOpenCathedral={() => {
                const gate = getPoiAccessGate('glass_tide_cathedral', state);
                if (!gate.unlocked) {
                  showToast(`Clear ${gate.requirementLabel} first!`);
                  return;
                }
                setMapExpanded(false);
                setCathedralModalOpen(true);
              }}
              onStartEscort={handleStartEscort}
              onUseHubMarket={handleUseHubMarket}
              onActivateShrine={handleActivateShrine}
              onSalvageWreck={handleSalvageWreck}
              onGatherPoi={handleGatherPoi}
              onInteractSmuggler={handleInteractSmuggler}
              onRunContract={handleRunContract}
              onRaidOutpost={handleRaidOutpost}
              onLiberateNode={handleLiberateNode}
              onReadLore={handleReadLore}
              onDefendPrologue={handleDefendPrologue}
              onGoToStory={(stageId) => {
                sound.playClick();
                setMapExpanded(false);
                setTrialStage(null);
                setActiveTab('portal');
                const target = STAGES.find((s) => s.id === stageId);
                const reqLv = target?.requiredHeroLevel ?? 1;
                if (stageId <= state.highestStage && state.level >= reqLv) {
                  setState((p) => ({ ...p, currentStage: stageId }));
                } else {
                  const highestPlayable =
                    [...STAGES]
                      .reverse()
                      .find((s) => s.id <= state.highestStage && state.level >= (s.requiredHeroLevel ?? 1))
                      ?.id ?? 1;
                  setState((p) => ({ ...p, currentStage: highestPlayable }));
                  showToast(
                    `Advance Story to ${target?.chapterTitle ?? `Stage ${stageId}`} to unlock!`
                  );
                }
              }}
              onUpgradeSettlement={handleUpgradeSettlement}
              onDistributeTroop={handleDistributeTroop}
              onBulkDistribute={handleBulkDistribute}
              onDefendOrRecaptureTown={handleDefendOrRecaptureTown}
              trackedMercenaryId={trackedMercenaryId}
              onClearTrackedMercenary={() => setTrackedMercenaryId(null)}
              onHuntMercenary={handleHuntMercenary}
              onBribeMercenary={handleBribeMercenary}
              onDiscoverMercenary={handleDiscoverMercenary}
              onOpenMercenaries={() => {
                sound.playClick();
                setMapExpanded(false);
                setActiveTab('mercenaries');
              }}
              onOpenOrder={() => {
                sound.playClick();
                setMapExpanded(false);
                setActiveTab('order');
              }}
            />
          </div>

          {(activeTab === 'tome' ||
            activeTab === 'mercenaries' ||
            activeTab === 'order' ||
            activeTab === 'arena' ||
            activeTab === 'codex') && (
            <div className="flex items-center gap-2 flex-wrap mb-3">
              <button
                type="button"
                onClick={() => setActiveTab('tome')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold font-pixel whitespace-nowrap ${
                  activeTab === 'tome'
                    ? 'bg-[#B9D86A] text-[#0B0E14]'
                    : 'bg-[#1B202C] border border-slate-700 text-slate-300 hover:text-white'
                }`}
              >
                Quests
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('mercenaries')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold font-pixel whitespace-nowrap ${
                  activeTab === 'mercenaries'
                    ? 'bg-amber-400 text-[#0B0E14]'
                    : 'bg-[#1B202C] border border-slate-700 text-amber-200 hover:text-white'
                }`}
              >
                Mercenaries
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('order')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold font-pixel whitespace-nowrap ${
                  activeTab === 'order'
                    ? 'bg-fuchsia-400 text-[#0B0E14]'
                    : 'bg-[#1B202C] border border-slate-700 text-fuchsia-200 hover:text-white'
                }`}
              >
                Order
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('arena')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold font-pixel whitespace-nowrap ${
                  activeTab === 'arena'
                    ? 'bg-[#B9D86A] text-[#0B0E14]'
                    : 'bg-[#1B202C] border border-slate-700 text-slate-300 hover:text-white'
                }`}
              >
                Fight Directory
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('codex')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold font-pixel whitespace-nowrap ${
                  activeTab === 'codex'
                    ? 'bg-[#B9D86A] text-[#0B0E14]'
                    : 'bg-[#1B202C] border border-slate-700 text-slate-300 hover:text-white'
                }`}
              >
                Codex
              </button>
            </div>
          )}

          {activeTab === 'tome' && (
            <QuestsView state={state} onClaimQuest={handleClaimQuest} />
          )}

          {activeTab === 'mercenaries' && (
            <MercenariesView
              state={state}
              stats={stats}
              onHuntMercenary={handleHuntMercenary}
              onBribeMercenary={handleBribeMercenary}
              onTrackOnMap={handleTrackMercenaryOnMap}
              onPayOffBounty={handlePayOffBounty}
              onProvokeBounty={handleProvokeBounty}
            />
          )}

          {activeTab === 'order' && (
            <OrderView
              state={state}
              stats={stats}
              onHuntOrderNode={handleHuntOrderNode}
              onShowOnMap={(node) => {
                sound.playClick();
                setFocusedWorldTownId(node.mapTargetId ?? 'water');
                setActiveTab('map');
              }}
            />
          )}

          {activeTab === 'settlement' && (
            <SettlementView
              state={state}
              stats={stats}
              onCollectIdle={handleCollectIdle}
              onRestCampfire={handleRestCampfire}
              onUpgradeSettlement={handleUpgradeSettlement}
              onPray={handlePray}
              onSetPrayerFocus={handleSetPrayerFocus}
              onExchangeSeal={handleExchangeSeal}
              onUnlockSkillWithShards={handleUnlockSkillWithShards}
              onUpgradeSkill={handleUpgradeSkill}
              onQuickUpgradeSkills={handleQuickUpgradeSkills}
              onAscendSkill={handleAscendSkill}
              onSmeltRefinedOre={handleSmeltRefinedOre}
              onBuyOre={handleBuyOre}
              onQuickUpgradeGear={handleQuickUpgradeGear}
              onEquipItem={handleEquipItem}
              onSellItem={handleSellItem}
              onSalvageItem={handleSalvageItem}
              onAutoEquip={handleAutoEquip}
              onSellAllLower={handleSellAllLower}
              onSalvageAllLower={handleSalvageAllLower}
              onTrainTroops={handleTrainTroops}
              onDistributeTroop={handleDistributeTroop}
              onBulkDistribute={handleBulkDistribute}
              onDefendOrRecaptureTown={handleDefendOrRecaptureTown}
              onOpenWorldTown={(townId) => {
                sound.playClick();
                setFocusedWorldTownId(townId);
                setActiveTab('map');
              }}
              onOpenFamiliar={() => {
                sound.playClick();
                setDrawer('familiar');
              }}
              onNavigate={(tab) => {
                sound.playClick();
                setActiveTab(tab);
              }}
            />
          )}

          {activeTab === 'sanctuary' && (
            <SanctuaryView
              state={state}
              onBackToSettlement={() => setActiveTab('settlement')}
              onCollectIdle={handleCollectIdle}
              onRestCampfire={handleRestCampfire}
              onPray={handlePray}
              onSetPrayerFocus={handleSetPrayerFocus}
              onExchangeSeal={handleExchangeSeal}
              onUnlockSkillWithShards={handleUnlockSkillWithShards}
              onUpgradeSkill={handleUpgradeSkill}
              onQuickUpgradeSkills={handleQuickUpgradeSkills}
              onAutoEquipSkills={handleAutoEquipSkills}
              onAscendSkill={handleAscendSkill}
              onSmeltRefinedOre={handleSmeltRefinedOre}
              onBuyOre={handleBuyOre}
              onEquipItem={handleEquipItem}
              onSellItem={handleSellItem}
              onSalvageItem={handleSalvageItem}
              onAutoEquip={handleAutoEquip}
              onSellAllLower={handleSellAllLower}
              onSalvageAllLower={handleSalvageAllLower}
              onSelectFamiliar={handleSelectFamiliar}
              onHatchFamiliar={handleHatchFamiliar}
              onTrainFamiliar={handleTrainFamiliar}
              onUpgradeFamiliarSkill={handleUpgradeFamiliarSkill}
            />
          )}

          {activeTab === 'arena' && (
            <TrialsView
              state={state}
              stats={stats}
              highestStage={state.highestStage}
              onChallengeBoss={handleChallengeBoss}
              onSweepMaterialDungeon={handleSweepMaterialDungeon}
              onOpenCathedral={() => setCathedralModalOpen(true)}
              onCraftFrostspireLegendary={handleCraftFrostspireLegendary}
              onOpenWorldMap={() => setActiveTab('map')}
              onChallengeHarbinger={() => handleBattleContinent(CONTINENTS[0])}
            />
          )}

          {activeTab === 'codex' && <CodexView state={state} />}

          {activeTab === 'portal' && activeDungeonRun ? (
            <DungeonRunView
              key={activeDungeonRun.runKey}
              state={state}
              stats={stats}
              difficulty={activeDungeonRun.difficulty}
              onToggleAuto={() => setState((p) => ({ ...p, autoBattle: !p.autoBattle }))}
              onToggleAutoAdvance={() =>
                setState((p) => ({ ...p, autoAdvance: !(p.autoAdvance ?? true) }))
              }
              onSetBattleSpeed={(battleSpeed) => setState((p) => ({ ...p, battleSpeed }))}
              onKillCount={handleKillCount}
              onCollectRewards={handleCollectDungeonRewards}
              onRestartRun={(diff) =>
                setActiveDungeonRun({ difficulty: diff, runKey: Date.now() })
              }
              onExitDungeon={() => {
                setActiveDungeonRun(null);
                setActiveTab('arena');
              }}
            />
          ) : activeTab === 'portal' ? (
            <BattleArena
              state={state}
              stats={stats}
              trialStage={trialStage}
              onOpenDirectory={() => setActiveTab('arena')}
              onExitTrial={() => {
                const wasCathedral = Boolean(trialStage?.cathedralFloor);
                setTrialStage(null);
                if (wasCathedral) {
                  setCathedralModalOpen(true);
                }
              }}
              onToggleAuto={() => setState((p) => ({ ...p, autoBattle: !p.autoBattle }))}
              onToggleAutoAdvance={() =>
                setState((p) => ({ ...p, autoAdvance: !(p.autoAdvance ?? true) }))
              }
              onSetBattleSpeed={(battleSpeed) => setState((p) => ({ ...p, battleSpeed }))}
              onSelectStage={(stageId) => {
                const targetStage = STAGES.find((s) => s.id === stageId);
                const reqLv = targetStage?.requiredHeroLevel ?? 1;
                if (state.level < reqLv) {
                  showToast(`Reach Lv.${reqLv} to unlock ${targetStage?.chapterTitle ?? 'this chapter'}!`);
                  return;
                }
                setTrialStage(null);
                setState((p) => ({
                  ...p,
                  currentStage: Math.max(1, Math.min(STAGES.length, stageId)),
                }));
              }}
              onVictoryRewards={handleVictoryRewards}
              onBattleDefeat={handleBattleDefeat}
              onKillCount={handleKillCount}
            />
          ) : null}
        </div>
      </main>

      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-[#10141C] text-[#B9D86A] text-xs font-bold font-pixel shadow-xl border-2 border-[#B9D86A] pointer-events-none">
          {toast}
        </div>
      )}

      {selectedSlot && (
        <EquipmentModal
          slot={selectedSlot}
          state={state}
          onClose={() => setSelectedSlot(null)}
          onEnhance={handleEnhanceSlot}
          onQuickUpgradeGear={handleQuickUpgradeGear}
          onUnequip={handleUnequipSlot}
          onEquip={handleEquipItem}
          onAutoEquip={handleAutoEquip}
          onSell={handleSellItem}
          onSalvage={handleSalvageItem}
          onOpenCodex={() => {
            sound.playClick();
            setSelectedSlot(null);
            setActiveTab('codex');
          }}
        />
      )}

      {drawer === 'class' && (
        <ClassModal state={state} onClose={() => setDrawer('none')} onSwitchClass={handleSwitchClass} />
      )}

      {drawer === 'skill' && (
        <SkillModal
          state={state}
          onClose={() => setDrawer('none')}
          onUpgradeSkill={handleUpgradeSkill}
          onQuickUpgradeSkills={() => handleQuickUpgradeSkills(state.heroClass)}
          onAutoEquipSkills={handleAutoEquipSkills}
          onAscendSkill={handleAscendSkill}
          onUnlockSkillWithShards={handleUnlockSkillWithShards}
          onToggleEquipSkill={handleToggleEquipSkill}
        />
      )}

      {drawer === 'familiar' && (
        <FamiliarModal
          state={state}
          onClose={() => setDrawer('none')}
          onSelectFamiliar={handleSelectFamiliar}
          onHatchFamiliar={handleHatchFamiliar}
          onTrainFamiliar={handleTrainFamiliar}
          onUpgradeFamiliarSkill={handleUpgradeFamiliarSkill}
        />
      )}

      {drawer === 'outfit' && (
        <OutfitModal
          state={state}
          onClose={() => setDrawer('none')}
          onSelectOutfit={(id) => {
            sound.playClick();
            setState((p) => ({ ...p, outfitId: id }));
          }}
        />
      )}

      {drawer === 'stats' && (
        <StatsModal stats={stats} state={state} onClose={() => setDrawer('none')} />
      )}

      {drawer === 'rank' && (
        <RankModal
          state={state}
          onClose={() => setDrawer('none')}
          onPromoteRank={handlePromoteRank}
        />
      )}

      {showProfile && (
        <ProfileModal
          state={state}
          onClose={() => setShowProfile(false)}
          onRename={(name) => setState((p) => ({ ...p, heroName: name }))}
          onResetSave={() => {
            const fresh = createInitialState();
            setState(fresh);
            setTrialStage(null);
            showToast('Started fresh at Lv.1');
          }}
          onManualSave={handleManualSave}
          onSaveSlot={handleSaveSlot}
          onLoadSlot={handleLoadSlot}
          onImportSave={handleImportSave}
        />
      )}
      {cathedralModalOpen && (
        <CathedralDirectoryModal
          state={state}
          heroCp={stats.combatPower}
          onClose={() => setCathedralModalOpen(false)}
          onChallengeFloor={handleEnterCathedralFloor}
          onClaimGoal={handleClaimCathedralGoal}
          onToggleAutoClimb={handleToggleCathedralAutoClimb}
        />
      )}
    </div>
  );
}
