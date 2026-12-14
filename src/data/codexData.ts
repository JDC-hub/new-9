import {
  EnemyArchetype,
  EnemyTier,
  EquipSlot,
  GameState,
  GearClassVariant,
  GearItem,
  Rarity,
  SkillElement,
} from '../types/game';
import {
  CHAPTER_TRIAL_STAGES,
  GEAR_CATALOG,
  createGearFromEntry,
  getWorldBossStats,
} from './gameData';
import { CATHEDRAL_WINGS, getCathedralFloorDef } from './cathedralData';
import { CONTINENTS, HIDDEN_CHAOS_CONTINENT, PELAGOS_CONTRACTS } from './worldMapData';

export interface CodexGearEntry {
  id: string;
  slot: EquipSlot;
  tier: number;
  rarity: Rarity;
  classVariant: GearClassVariant;
  styleVariant: number;
  name: string;
  lore: string;
  dropSource: string;
  sampleItem: GearItem;
}

export const CODEX_GEAR: CodexGearEntry[] = GEAR_CATALOG.map((entry) => ({
  id: entry.id,
  slot: entry.slot,
  tier: entry.tier,
  rarity: entry.rarity,
  classVariant: entry.classVariant,
  styleVariant: entry.styleVariant,
  name: entry.name,
  lore: entry.lore,
  dropSource: entry.dropSource,
  sampleItem: createGearFromEntry(entry),
}));

export type CodexEnemyCategory =
  | 'regular'
  | 'elite'
  | 'miniboss'
  | 'boss'
  | 'continent_boss'
  | 'overlord';

export interface CodexEnemyEntry {
  id: string;
  name: string;
  category: CodexEnemyCategory;
  tier: EnemyTier;
  archetype: EnemyArchetype;
  biome: 'meadow' | 'woods' | 'ruins' | 'shrine' | 'spire';
  element: SkillElement | 'Chaos';
  bossPortraitId?: string;
  location: string;
  factionNote?: string;
  recommendedCp: number;
  hp: number;
  atk: number;
  lore: string;
  drops: string;
  aliases: string[];
}

function toCodexSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

const stageEntryMap = new Map<string, CodexEnemyEntry>();
const stageUnlockRules = new Map<string, { minStageId: number; libNodes: string[]; isBoss: boolean }>();

CHAPTER_TRIAL_STAGES.forEach((st) => {
  const isStory = st.id <= 60;
  const sourceLabel = isStory
    ? `${st.chapterTitle ?? `Stage ${st.code}`} · ${st.name}`
    : `${st.chapterTitle ?? st.name} (Dungeon)`;

  // 1. Regular
  const regId = `mob_${toCodexSlug(st.enemyName)}`;
  if (!stageEntryMap.has(regId)) {
    stageEntryMap.set(regId, {
      id: regId,
      name: st.enemyName,
      category: 'regular',
      tier: 'regular',
      archetype: st.enemyArchetype ?? 'thrall',
      biome: st.biome,
      element: st.enemyElement ?? st.element ?? 'Blight',
      location: sourceLabel,
      factionNote: isStory ? 'Pelagos Story · Regular' : 'Frostcrown Spire · Dungeon Regular',
      recommendedCp: st.recommendedCp,
      hp: st.enemyHp,
      atk: st.enemyAtk,
      lore: isStory
        ? `Rank-and-file Darkness foot soldier deployed across ${st.name} and Pelagos approaches.`
        : `Frostbound sentinel guarding the outer gates and frozen halls of Frostcrown Spire.`,
      drops: `${st.goldReward}G · Forging Ore · Gear`,
      aliases: [st.enemyName.toLowerCase()],
    });
    stageUnlockRules.set(regId, {
      minStageId: isStory ? st.id : 999,
      libNodes: st.liberateOnClearId ? [st.liberateOnClearId] : [],
      isBoss: false,
    });
  } else {
    const existing = stageEntryMap.get(regId)!;
    if (!existing.location.includes(st.chapterTitle ?? st.name)) {
      existing.location = `${existing.location} / ${st.chapterTitle ?? st.name}`;
    }
    const rule = stageUnlockRules.get(regId)!;
    if (isStory) rule.minStageId = Math.min(rule.minStageId, st.id);
    if (st.liberateOnClearId) rule.libNodes.push(st.liberateOnClearId);
  }

  // 2. Elite
  const eliteName = st.eliteName ?? `${st.enemyName} Elite`;
  const eliteId = `elite_${toCodexSlug(eliteName)}`;
  if (!stageEntryMap.has(eliteId)) {
    stageEntryMap.set(eliteId, {
      id: eliteId,
      name: eliteName,
      category: 'elite',
      tier: 'elite',
      archetype: st.eliteArchetype ?? st.enemyArchetype ?? 'corsair',
      biome: st.biome,
      element: st.eliteElement ?? st.element ?? 'Shadow',
      location: sourceLabel,
      factionNote: isStory ? 'Pelagos Story · Elite' : 'Frostcrown Spire · Dungeon Elite',
      recommendedCp: Math.round(st.recommendedCp * 1.05),
      hp: Math.round(st.enemyHp * 1.45),
      atk: Math.round(st.enemyAtk * 1.18),
      lore: `Trained Darkness specialist rotating elemental skills across Pelagos battlefields.`,
      drops: `${Math.round(st.goldReward * 0.9)}G · Skill Essence · Ore`,
      aliases: [eliteName.toLowerCase()],
    });
    stageUnlockRules.set(eliteId, {
      minStageId: isStory ? st.id : 999,
      libNodes: st.liberateOnClearId ? [st.liberateOnClearId] : [],
      isBoss: false,
    });
  } else {
    const existing = stageEntryMap.get(eliteId)!;
    if (!existing.location.includes(st.chapterTitle ?? st.name)) {
      existing.location = `${existing.location} / ${st.chapterTitle ?? st.name}`;
    }
    const rule = stageUnlockRules.get(eliteId)!;
    if (isStory) rule.minStageId = Math.min(rule.minStageId, st.id);
    if (st.liberateOnClearId) rule.libNodes.push(st.liberateOnClearId);
  }

  // 3. Mini-Boss (distinct from final boss if chapter has both)
  if (st.minibossName && st.minibossName !== st.bossName) {
    const miniId = `miniboss_${toCodexSlug(st.minibossName)}`;
    if (!stageEntryMap.has(miniId)) {
      stageEntryMap.set(miniId, {
        id: miniId,
        name: st.minibossName,
        category: 'miniboss',
        tier: 'miniboss',
        archetype: st.minibossArchetype ?? 'siege',
        biome: st.biome,
        element: st.minibossElement ?? st.element ?? 'Shadow',
        location: sourceLabel,
        factionNote: isStory ? 'Pelagos Story · Mini-Boss' : 'Frostcrown Spire · Dungeon Mini-Boss',
        recommendedCp: st.recommendedCp,
        hp: Math.round(st.enemyHp * 2.2),
        atk: Math.round(st.enemyAtk * 1.25),
        lore: `Formidable Darkness garrison captain commanding forward assaults across Pelagos.`,
        drops: `${Math.round(st.goldReward * 1.3)}G · Star Shards · Rare Gear`,
        aliases: [st.minibossName.toLowerCase()],
      });
      stageUnlockRules.set(miniId, {
        minStageId: isStory ? st.id : 999,
        libNodes: st.liberateOnClearId ? [st.liberateOnClearId] : [],
        isBoss: true,
      });
    }
  }

  // 4. Chapter End Encounter (Mini-Boss or Boss)
  const bossTier: EnemyTier = st.bossTier ?? (st.id >= 56 || st.id === 17 || st.id >= 97 ? 'boss' : 'miniboss');
  const bossId = `${bossTier}_${toCodexSlug(st.bossName)}`;
  if (!stageEntryMap.has(bossId)) {
    stageEntryMap.set(bossId, {
      id: bossId,
      name: st.bossName,
      category: bossTier,
      tier: bossTier,
      archetype: st.bossArchetype ?? (st.isGeneralBoss ? 'general' : 'siege'),
      biome: st.biome,
      element: st.bossElement ?? st.element ?? 'Ash',
      bossPortraitId:
        st.locationId === 'valenport'
          ? 'valenport_prologue'
          : st.locationId === 'reef_trade_city'
          ? 'reef_trade_city'
          : st.locationId?.startsWith('solstice')
          ? 'solstice_harbor'
          : st.locationId === 'frostcrown_spire'
          ? 'frostcrown_spire'
          : undefined,
      location: sourceLabel,
      factionNote: st.isGeneralBoss
        ? st.id >= 97
          ? 'Darkness General I (Frostcrown Spire Boss)'
          : 'Darkness General II (Pelagos Story Boss)'
        : bossTier === 'boss'
        ? 'Pelagos Story · Major Boss'
        : 'Pelagos Story · Mini-Boss',
      recommendedCp: st.recommendedCp,
      hp: Math.round(st.enemyHp * (bossTier === 'boss' ? 2.8 : 2.35)),
      atk: Math.round(st.enemyAtk * (bossTier === 'boss' ? 1.45 : 1.32)),
      lore: st.isGeneralBoss
        ? `One of the Demon King's 8 Darkness Generals—wielding layered buffs, debuffs, and an unseen Chaos tether.`
        : `Formidable Darkness commander holding ${st.name} with defensive wards and debilitating strikes.`,
      drops: `${Math.round(st.goldReward * 1.5)}G · Prayer Seal · Ore · Rare Gear`,
      aliases: [st.bossName.toLowerCase()],
    });
    stageUnlockRules.set(bossId, {
      minStageId: isStory ? st.id : 999,
      libNodes: st.liberateOnClearId ? [st.liberateOnClearId] : [],
      isBoss: true,
    });
  } else {
    const existing = stageEntryMap.get(bossId)!;
    if (!existing.location.includes(st.chapterTitle ?? st.name)) {
      existing.location = `${existing.location} / ${st.chapterTitle ?? st.name}`;
    }
    const rule = stageUnlockRules.get(bossId)!;
    if (isStory) rule.minStageId = Math.min(rule.minStageId, st.id);
    if (st.liberateOnClearId) rule.libNodes.push(st.liberateOnClearId);
  }
});

// Ensure Dungeon-unique elite Rime-Forged Sentinel is cataloged once
stageEntryMap.set('elite_rime_forged_sentinel', {
  id: 'elite_rime_forged_sentinel',
  name: 'Rime-Forged Sentinel',
  category: 'elite',
  tier: 'elite',
  archetype: 'cenotaph',
  biome: 'spire',
  element: 'Void',
  location: 'Frostcrown Spire · Dungeon',
  factionNote: 'Frostcrown Spire · Dungeon Elite',
  recommendedCp: 5000,
  hp: 1550,
  atk: 195,
  lore: 'Animated rime-iron sentinel forged inside Frostcrown Spire to guard Valkor’s vaults.',
  drops: 'Dungeon Relics · Refined Ore · Crests',
  aliases: ['rime-forged sentinel'],
});

const stageEntries: CodexEnemyEntry[] = Array.from(stageEntryMap.values());

const pelagosWorldBosses: CodexEnemyEntry[] = [
  {
    id: 'boss_seadrake',
    name: 'Razorfin Matriarch',
    category: 'miniboss',
    tier: 'miniboss',
    archetype: 'beast',
    biome: 'ruins',
    element: 'Blight',
    bossPortraitId: 'outpost_dreadreef',
    location: 'Pelagos Contract · Shellcove',
    factionNote: 'Tide-Blighted Leviathan',
    recommendedCp: PELAGOS_CONTRACTS[0].recommendedCp,
    hp: getWorldBossStats(PELAGOS_CONTRACTS[0].recommendedCp).bossBattleHp,
    atk: getWorldBossStats(PELAGOS_CONTRACTS[0].recommendedCp).bossBattleAtk,
    lore: 'Blight-tainted reef drake leading coastal raids against Shellcove pearl skiffs.',
    drops: 'Gold · Star Shards · Prayer Seal · T0 Gear',
    aliases: ['razorfin matriarch', 'reef sea-drake'],
  },
  {
    id: 'boss_outpost_ashen_fang',
    name: 'Vexar, Ashen Fang Raider',
    category: 'miniboss',
    tier: 'miniboss',
    archetype: 'corsair',
    biome: 'ruins',
    element: 'Ash',
    bossPortraitId: 'outpost_ashen_fang',
    location: 'Ashen Fang Camp · Pelagos',
    factionNote: 'Darkness Raid Captain',
    recommendedCp: 1050,
    hp: getWorldBossStats(1050).bossBattleHp,
    atk: getWorldBossStats(1050).bossBattleAtk,
    lore: 'Obsidian-armored ambush captain commanding the Darkness palisade east of Valenport.',
    drops: 'Gold · Star Shards · Prayer Seal · Outpost Liberation',
    aliases: ['vexar, ashen fang raider', 'eclipse marauder'],
  },
  {
    id: 'boss_outpost_dreadreef',
    name: 'Mordak, Tide-Reaver',
    category: 'miniboss',
    tier: 'miniboss',
    archetype: 'corsair',
    biome: 'ruins',
    element: 'Blight',
    bossPortraitId: 'outpost_dreadreef',
    location: 'Dreadreef Encampment · Pelagos',
    factionNote: 'Darkness Corsair Captain',
    recommendedCp: 2100,
    hp: getWorldBossStats(2100).bossBattleHp,
    atk: getWorldBossStats(2100).bossBattleAtk,
    lore: 'Corsair reaver holding the western sea-cliffs outside Reef Trade City.',
    drops: 'Gold · Star Shards · Prayer Seal · Outpost Liberation',
    aliases: ['mordak, tide-reaver'],
  },
  {
    id: 'boss_smugglers_cove',
    name: 'Captain Marlowe, Black-Sail',
    category: 'miniboss',
    tier: 'miniboss',
    archetype: 'corsair',
    biome: 'ruins',
    element: 'Shadow',
    bossPortraitId: 'smugglers_cove',
    location: "Smuggler's Cove · Offshore Pelagos",
    factionNote: 'Shadow Privateer',
    recommendedCp: 2300,
    hp: getWorldBossStats(2300).bossBattleHp,
    atk: getWorldBossStats(2300).bossBattleAtk,
    lore: 'Infamous black-market buccaneer stashing salvaged relics on a hidden southwestern isle.',
    drops: 'Gold · Star Shards · Prayer Seal · Black-Market T0 Gear',
    aliases: ['captain marlowe, black-sail', 'corsair cutthroat'],
  },
  {
    id: 'boss_outpost_rimeblight',
    name: 'Kaelis, Rimeblight Herald',
    category: 'miniboss',
    tier: 'miniboss',
    archetype: 'rime',
    biome: 'shrine',
    element: 'Void',
    bossPortraitId: 'outpost_rimeblight',
    location: 'Rimeblight Outpost · Alpine Pass',
    factionNote: 'Darkness Frost-Acolyte',
    recommendedCp: 3300,
    hp: getWorldBossStats(3300).bossBattleHp,
    atk: getWorldBossStats(3300).bossBattleAtk,
    lore: 'Masked frost-cult herald guarding the eastern pass beneath General Valkor’s spire.',
    drops: 'Gold · Star Shards · Prayer Seal · Outpost Liberation',
    aliases: ['kaelis, rimeblight herald'],
  },
  {
    id: 'boss_outpost_gloomwake',
    name: 'Malrik, Gloomwake Warden',
    category: 'miniboss',
    tier: 'miniboss',
    archetype: 'siege',
    biome: 'shrine',
    element: 'Shadow',
    bossPortraitId: 'outpost_gloomwake',
    location: 'Gloomwake Bastion · Eastern Hills',
    factionNote: 'Darkness Bastion Commander',
    recommendedCp: 3500,
    hp: getWorldBossStats(3500).bossBattleHp,
    atk: getWorldBossStats(3500).bossBattleAtk,
    lore: 'Abyssal watchtower commander intercepting trade convoys along the Solstice road.',
    drops: 'Gold · Star Shards · Prayer Seal · Outpost Liberation',
    aliases: ['malrik, gloomwake warden'],
  },
];

const harbingersAndOverlords: CodexEnemyEntry[] = [
  {
    id: 'harbinger_water',
    name: `${CONTINENTS[0].harbingerName}, The Drowned Siren`,
    category: 'continent_boss',
    tier: 'continent_boss',
    archetype: 'harbinger',
    biome: CONTINENTS[0].biome,
    element: 'Water',
    bossPortraitId: 'water',
    location: `${CONTINENTS[0].name} Finale · Maritime Dominion`,
    factionNote: 'Pelagos Continent Boss',
    recommendedCp: CONTINENTS[0].recommendedCp,
    hp: getWorldBossStats(CONTINENTS[0].recommendedCp).bossBattleHp,
    atk: getWorldBossStats(CONTINENTS[0].recommendedCp).bossBattleAtk,
    lore: 'The sovereign Tide Harbinger whose abyssal song binds the storms of Pelagos—driven to fury by an unseen Chaos tether.',
    drops: 'Pelagos Reclamation · Prayer Seal · Star Shards · T0 Rare Gear',
    aliases: ['thalassa, the drowned siren', 'thalassa'],
  },
  {
    id: 'overlord_chaos_agent',
    name: 'Agent of Chaos · Rift-Mask Emissary',
    category: 'boss',
    tier: 'boss',
    archetype: 'harbinger',
    biome: 'spire',
    element: 'Chaos',
    location: 'Dynamic Rift Intrusion · Pelagos & Beyond',
    factionNote: 'Chaos God Envoy (Manipulator of Darkness)',
    recommendedCp: 1650,
    hp: 980,
    atk: 68,
    lore: 'A masked envoy of the Chaos Gods who slips through battlefield rifts, covertly pulling the strings of the Demon King’s Generals.',
    drops: 'Guaranteed Star Shards · Skill Essence · High Prayer Seal Chance',
    aliases: ['agent of chaos', 'malakor, agent of chaos', 'vespera, rift-mask emissary', 'nihil, voice of the eclipse'],
  },
  {
    id: 'overlord_demon_king',
    name: 'The Demon King · Sovereign of Darkness',
    category: 'overlord',
    tier: 'overlord',
    archetype: 'general',
    biome: 'spire',
    element: 'Void',
    location: 'Obsidian Throne (Commanding 8 Generals)',
    factionNote: 'Master of the 8 Darkness Generals',
    recommendedCp: 32000,
    hp: getWorldBossStats(32000).bossBattleHp,
    atk: getWorldBossStats(32000).bossBattleAtk,
    lore: 'Supreme warlord of Darkness commanding eight Elemental Generals across the world—unwittingly steered from the shadows by the Chaos Gods.',
    drops: 'Endgame Chronicle · Relic Spoils',
    aliases: ['the demon king', 'demon king'],
  },
  {
    id: 'harbinger_chaos',
    name: HIDDEN_CHAOS_CONTINENT.harbingerName,
    category: 'overlord',
    tier: 'overlord',
    archetype: 'overlord',
    biome: HIDDEN_CHAOS_CONTINENT.biome,
    element: 'Chaos',
    bossPortraitId: 'chaos',
    location: `${HIDDEN_CHAOS_CONTINENT.name} Finale`,
    factionNote: 'True Puppetmasters of the Eclipse',
    recommendedCp: HIDDEN_CHAOS_CONTINENT.recommendedCp,
    hp: getWorldBossStats(HIDDEN_CHAOS_CONTINENT.recommendedCp).bossBattleHp,
    atk: getWorldBossStats(HIDDEN_CHAOS_CONTINENT.recommendedCp).bossBattleAtk,
    lore: HIDDEN_CHAOS_CONTINENT.lore,
    drops: 'Eclipse Throne Triumph · Endgame Relics',
    aliases: ['the chaos gods', 'architects of the eclipse'],
  },
];

// Deduplicated Tower (Glass-Tide Cathedral) unique entries — skips mobs already in Story
const cathedralEntryMap = new Map<string, CodexEnemyEntry>();
const cathedralUnlockFloor = new Map<string, { minFloor: number; isBoss: boolean }>();

CATHEDRAL_WINGS.forEach((wing) => {
  const floorDefMin = getCathedralFloorDef(wing.floorMin);
  const floorDefMax = getCathedralFloorDef(wing.floorMax);

  const candidates: Array<{
    name: string;
    category: CodexEnemyCategory;
    tier: EnemyTier;
    archetype: EnemyArchetype;
    floor: number;
    hp: number;
    atk: number;
    cp: number;
    note: string;
    lore: string;
    drops: string;
    isBoss: boolean;
  }> = [
    {
      name: wing.regularName,
      category: 'regular',
      tier: 'regular',
      archetype: wing.regularArchetype,
      floor: wing.floorMin,
      hp: Math.round(floorDefMin.enemyHp),
      atk: Math.round(floorDefMin.enemyAtk),
      cp: floorDefMin.recommendedCp,
      note: 'Glass-Tide Cathedral · Tower Regular',
      lore: `Darkness-corrupted choir thrall haunting the sunken depths of Glass-Tide Cathedral.`,
      drops: 'Forging Ore · Gold · Skill Essence',
      isBoss: false,
    },
    {
      name: wing.eliteName,
      category: 'elite',
      tier: 'elite',
      archetype: wing.eliteArchetype,
      floor: wing.floorMin,
      hp: Math.round(floorDefMin.enemyHp * 1.45),
      atk: Math.round(floorDefMin.enemyAtk * 1.18),
      cp: Math.round(floorDefMin.recommendedCp * 1.05),
      note: 'Glass-Tide Cathedral · Tower Elite',
      lore: `Armored sentinel and choir caster defending the sacred vaults of Glass-Tide Cathedral.`,
      drops: 'Refined Ore · Skill Essence · Gear',
      isBoss: false,
    },
    {
      name: wing.minibossName,
      category: 'miniboss',
      tier: 'miniboss',
      archetype: wing.minibossArchetype,
      floor: wing.floorMin + 4,
      hp: Math.round(floorDefMax.enemyHp * 1.85),
      atk: Math.round(floorDefMax.enemyAtk * 1.25),
      cp: floorDefMax.recommendedCp,
      note: 'Glass-Tide Cathedral · Tower Mini-Boss',
      lore: `High-ranking choir prelate patrolling milestone floors of Glass-Tide Cathedral.`,
      drops: 'Refined Ore · Star Shards · Cathedral Gear',
      isBoss: true,
    },
    {
      name: wing.bossName,
      category: 'boss',
      tier: 'boss',
      archetype: wing.bossArchetype,
      floor: wing.floorMax,
      hp: Math.round(floorDefMax.enemyHp * 2.5),
      atk: Math.round(floorDefMax.enemyAtk * 1.4),
      cp: floorDefMax.recommendedCp,
      note:
        wing.bossName === 'Fallen Pontiff Thalor'
          ? 'Glass-Tide Cathedral · Tower Final Boss'
          : 'Glass-Tide Cathedral · Tower Mid-Boss',
      lore: `Sunken prelate commanding ${wing.name}, guarding vaults of Refined Ore, Astral Ore, and ancient relics.`,
      drops:
        wing.floorMax >= 80
          ? 'Astral Ore · Refined Ore · Prayer Seal · Legendary Chance'
          : 'Refined Ore · Prayer Seal · Cathedral Relic Gear',
      isBoss: true,
    },
  ];

  candidates.forEach((c) => {
    const slug = toCodexSlug(c.name);
    const alreadyInStage = Array.from(stageEntryMap.values()).some(
      (se) => toCodexSlug(se.name) === slug
    );
    if (alreadyInStage) return;

    const id = `cathedral_${c.category}_${slug}`;
    if (!cathedralEntryMap.has(id)) {
      cathedralEntryMap.set(id, {
        id,
        name: c.name,
        category: c.category,
        tier: c.tier,
        archetype: c.archetype,
        biome: 'shrine',
        element: wing.element,
        bossPortraitId: c.isBoss ? 'glass_tide_cathedral' : undefined,
        location: `Glass-Tide Cathedral · ${wing.name} (${wing.subtitle})`,
        factionNote: c.note,
        recommendedCp: c.cp,
        hp: c.hp,
        atk: c.atk,
        lore: c.lore,
        drops: c.drops,
        aliases: [c.name.toLowerCase()],
      });
      cathedralUnlockFloor.set(id, { minFloor: c.floor, isBoss: c.isBoss });
    }
  });
});

const cathedralEntries: CodexEnemyEntry[] = Array.from(cathedralEntryMap.values());

export const CODEX_ENEMIES: CodexEnemyEntry[] = [
  ...stageEntries,
  ...cathedralEntries,
  ...pelagosWorldBosses,
  ...harbingersAndOverlords,
];

export function resolveGearCodexTokens(item: GearItem): string[] {
  const byName = GEAR_CATALOG.find(
    (entry) => entry.id === item.templateId || entry.name === item.name
  );
  return byName ? [byName.id] : [item.templateId];
}

export function collectDiscoveredGearTokens(state: GameState): Set<string> {
  const set = new Set<string>(state.codexGear ?? []);
  (Object.values(state.equipped) as Array<GearItem | null>).forEach((item) => {
    if (item) {
      resolveGearCodexTokens(item).forEach((tok) => set.add(tok));
    }
  });
  state.inventory.forEach((item) => {
    resolveGearCodexTokens(item).forEach((tok) => set.add(tok));
  });
  return set;
}

export function resolveEnemyCodexIds(name: string): string[] {
  const norm = name.trim().toLowerCase();
  if (!norm) return [];
  return CODEX_ENEMIES.filter(
    (e) => e.name.toLowerCase() === norm || e.aliases.some((a) => norm.includes(a))
  ).map((e) => e.id);
}

export function collectDiscoveredEnemyIds(state: GameState): Set<string> {
  const set = new Set<string>(state.codexEnemies ?? []);

  stageUnlockRules.forEach((rule, id) => {
    const reached = rule.isBoss
      ? rule.minStageId < state.highestStage
      : rule.minStageId <= state.currentStage || rule.minStageId < state.highestStage;
    const libCleared = rule.libNodes.some((n) => state.liberatedNodes.includes(n));
    if (reached || libCleared) {
      set.add(id);
    }
  });

  if (
    state.liberatedNodes.includes('frostcrown_spire') ||
    state.completedContracts.includes('contract_frostcrown') ||
    state.frostspireNormalCleared
  ) {
    set.add('mob_rime_bound_sentinel');
    set.add('elite_rime_forged_sentinel');
    set.add('miniboss_rime_shade_brute');
    set.add('boss_valkor_void_warden');
  }
  if (state.frostspireHardCleared) {
    set.add('boss_valkor_abyssal_void_warden');
  }

  const catFloor = state.cathedralHighestFloor ?? 0;
  cathedralUnlockFloor.forEach((rule, id) => {
    if (catFloor >= rule.minFloor && catFloor > 0) {
      set.add(id);
    }
  });

  if (state.completedContracts.includes('contract_seadrakes')) set.add('boss_seadrake');
  if (
    state.clearedOutposts.includes('outpost_ashen_fang') ||
    state.completedContracts.includes('contract_ashenfang')
  ) {
    set.add('boss_outpost_ashen_fang');
  }
  if (state.clearedOutposts.includes('outpost_dreadreef')) set.add('boss_outpost_dreadreef');
  if (state.clearedOutposts.includes('outpost_rimeblight')) set.add('boss_outpost_rimeblight');
  if (state.clearedOutposts.includes('outpost_gloomwake')) set.add('boss_outpost_gloomwake');
  if (state.reclaimedContinents.includes('water')) set.add('harbinger_water');
  if (state.reclaimedContinents.includes('chaos')) set.add('harbinger_chaos');

  return set;
}
