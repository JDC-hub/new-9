import { ContinentDef } from '../types/game';

export const WORLD_NAME = 'Astralis';
export const WORLD_CONTINENT_COUNT = 8;

export interface PelagosContractDef {
  id: string;
  title: string;
  hubName: string;
  description: string;
  kind: 'battle' | 'supply' | 'dungeon';
  recommendedCp: number;
  enemyName?: string;
  bossName?: string;
  goldCost?: number;
  rewardGold: number;
  rewardShards: number;
  rewardExp: number;
}

export const PELAGOS_CONTRACTS: PelagosContractDef[] = [
  {
    id: 'contract_seadrakes',
    title: 'Clear Sea-Drakes near Shellcove',
    hubName: 'Shellcove',
    description: 'Drive off coastal drakes raiding the southern pearl skiffs.',
    kind: 'battle',
    recommendedCp: 5900,
    enemyName: 'Reef Sea-Drake',
    bossName: 'Razorfin Matriarch',
    rewardGold: 165,
    rewardShards: 7,
    rewardExp: 420,
  },
  {
    id: 'contract_timber',
    title: 'Escort Timber to Saltwind Reach',
    hubName: 'Saltwind Reach',
    description: 'Fund & guard a lantern-timber convoy across Lumenbrook to the eastern cliff shipyards.',
    kind: 'supply',
    recommendedCp: 4500,
    goldCost: 140,
    rewardGold: 260,
    rewardShards: 7,
    rewardExp: 380,
  },
  {
    id: 'contract_quarry_raiders',
    title: 'Clear Quarry Corsair Raiders',
    hubName: 'Reedford',
    description: 'Rout corsair scavengers hijacking masonry stone barges along the central ford.',
    kind: 'battle',
    recommendedCp: 11000,
    enemyName: 'Black-Sail Deckhand',
    bossName: 'Quartermaster Vane',
    rewardGold: 280,
    rewardShards: 10,
    rewardExp: 880,
  },
  {
    id: 'contract_cathedral_vigil',
    title: 'Purge Cathedral Choir Sanctum',
    hubName: 'Glass-Tide Cathedral',
    description: 'Cleanse corrupted cantors gathering in the sunken marble vaults.',
    kind: 'battle',
    recommendedCp: 16500,
    enemyName: 'Cinder-Hymn Cantor',
    bossName: 'Choir-Master Kaelen',
    rewardGold: 380,
    rewardShards: 12,
    rewardExp: 1350,
  },
  {
    id: 'contract_ashenfang',
    title: 'Purge Ashen Fang Camp',
    hubName: 'Ashen Fang Camp',
    description: 'Assault the fortified Darkness raid bastion west of the Pelagos river.',
    kind: 'battle',
    recommendedCp: 24000,
    enemyName: 'Eclipse Marauder',
    bossName: 'Vexar, Ashen Fang Raider',
    rewardGold: 460,
    rewardShards: 16,
    rewardExp: 1950,
  },
  {
    id: 'contract_frostcrown',
    title: 'Conquer Frostcrown Spire',
    hubName: 'Frostcrown Spire',
    description: 'Ascend the frozen northern mountain and shatter the Frostcrown Warden.',
    kind: 'dungeon',
    recommendedCp: 35000,
    enemyName: 'Rime-Bound Sentinel',
    bossName: 'Valkor, Void-Warden',
    rewardGold: 620,
    rewardShards: 20,
    rewardExp: 2900,
  },
  {
    id: 'contract_redhand_hq',
    title: 'Storm Redhand Fortress (Bandit HQ)',
    hubName: 'Redhand Fortress',
    description: 'Breach the rugged southern cliffside stronghold and topple Warchief Garrick Redhand.',
    kind: 'battle',
    recommendedCp: 37500,
    enemyName: 'Iron-Cutthroat Raider',
    bossName: 'Warchief Garrick Redhand',
    rewardGold: 740,
    rewardShards: 24,
    rewardExp: 3400,
  },
  {
    id: 'contract_eclipse_hq',
    title: 'Siege Obsidian Eclipse Citadel (Darkness HQ)',
    hubName: 'Obsidian Eclipse Citadel',
    description: 'Smash the northern Darkness headquarters and break Dread Marshal Kael.',
    kind: 'battle',
    recommendedCp: 40000,
    enemyName: 'Abyssal Vanguard',
    bossName: 'Dread Marshal Kael',
    rewardGold: 880,
    rewardShards: 28,
    rewardExp: 4100,
  },
];

export interface PelagosCampaignStep {
  id: string;
  settlementId: string;
  orderLabel: string;
  title: string;
  bossName: string;
  recommendedCp: number;
}

export const PELAGOS_CAMPAIGN: PelagosCampaignStep[] = [
  {
    id: 'valenport_prologue',
    settlementId: 'valenport',
    orderLabel: 'PROLOGUE',
    title: 'Valenport I–V',
    bossName: 'Siegebreaker Vorn',
    recommendedCp: 2800,
  },
  {
    id: 'mistwatch',
    settlementId: 'mistwatch',
    orderLabel: 'I',
    title: 'Mistwatch',
    bossName: 'Razorfin Raider',
    recommendedCp: 4400,
  },
  {
    id: 'shellcove',
    settlementId: 'shellcove',
    orderLabel: 'II',
    title: 'Shellcove',
    bossName: 'Razorfin Raider',
    recommendedCp: 5900,
  },
  {
    id: 'tidehollow',
    settlementId: 'tidehollow',
    orderLabel: 'III',
    title: 'Tidehollow',
    bossName: 'Vaelor, Reef Occupier',
    recommendedCp: 7600,
  },
  {
    id: 'reef_trade_city',
    settlementId: 'reef_trade_city',
    orderLabel: 'IV–V',
    title: 'Reef City',
    bossName: 'Vaelor, Reef Occupier',
    recommendedCp: 12500,
  },
  {
    id: 'reedford',
    settlementId: 'reedford',
    orderLabel: 'VI',
    title: 'Reedford',
    bossName: 'Bridgebreaker Orc',
    recommendedCp: 15000,
  },
  {
    id: 'frostveil_outpost',
    settlementId: 'frostveil_outpost',
    orderLabel: 'VII',
    title: 'Frostveil',
    bossName: 'Bridgebreaker Orc',
    recommendedCp: 17800,
  },
  {
    id: 'lumenbrook',
    settlementId: 'lumenbrook',
    orderLabel: 'VIII',
    title: 'Lumenbrook',
    bossName: 'Bridgebreaker Orc',
    recommendedCp: 20800,
  },
  {
    id: 'amberfin_pier',
    settlementId: 'amberfin_pier',
    orderLabel: 'IX',
    title: 'Amberfin Pier',
    bossName: 'Bridgebreaker Orc',
    recommendedCp: 23800,
  },
  {
    id: 'saltwind_reach',
    settlementId: 'saltwind_reach',
    orderLabel: 'X',
    title: 'Saltwind Reach',
    bossName: 'Bridgebreaker Orc',
    recommendedCp: 26800,
  },
  {
    id: 'solstice_harbor',
    settlementId: 'solstice_harbor',
    orderLabel: 'XI–XIII',
    title: 'Solstice Harbor',
    bossName: 'Pyra, Cinder Warlord',
    recommendedCp: 32000,
  },
  {
    id: 'frostcrown_spire',
    settlementId: 'frostcrown_spire',
    orderLabel: 'SPIRE',
    title: 'Frostcrown',
    bossName: 'Valkor, Void-Warden',
    recommendedCp: 35000,
  },
];

/**
 * Chapter 1: Pelagos (Massive Maritime Trade Dominion) — spanning the entire landmass
 * from Reef Trade City in the far northwest to Solstice Harbor in the far northeast,
 * anchored by Valenport (Capital), Frostcrown Spire (Frozen Dungeon), Glass-Tide Cathedral
 * (Water/Ice Lore Sanctuary), 8 spaced settlements, and 4 Darkness enemy outposts.
 */
export const CONTINENTS: ContinentDef[] = [
  {
    id: 'water',
    name: 'Pelagos',
    regionTitle: 'Chapter I · Maritime Trade Republic',
    element: 'Water',
    origin: 'Light',
    harbingerName: 'Thalassa',
    harbingerTitle: 'Harbinger · The Drowned Siren',
    lore: 'A grand Venetian-maritime merchant republic built on stone sea-walls, canals, arched aqueducts, and tall bell towers, anchored by Valenport’s Golden Horn and crowned in the northern peaks by the Alpine citadel of Frostcrown Spire.',
    position: [-58, 48],
    primaryColor: 0x1e5c78,
    secondaryColor: 0x3b4d63,
    glowColor: 0x38bdf8,
    hexColor: '#38BDF8',
    recommendedCp: 40000,
    biome: 'ruins',
    links: [],
    specialFunction: {
      id: 'tidal_charter',
      title: 'Pelagos Merchant Exchange',
      actionLabel: 'Trade Charter (150g)',
      description: 'Back a merchant fleet out of Valenport to earn +5 Star Shards, +5 Essence, and +60 EXP.',
      goldCost: 150,
    },
    settlements: [
      {
        id: 'valenport',
        name: 'Valenport',
        tier: 'capital',
        role: 'Last Standing Maritime Capital',
        description: 'A marble-walled Venetian citadel crowning a peninsula beside the Golden Horn—guarded by twin chain towers, arched aqueducts, canals, a towering Campanile bell tower, and the domed Grand Exchange Basilica.',
        position: [-58, 48],
        color: '#FEF08A',
        recommendedCp: 2800,
      },
      {
        id: 'reef_trade_city',
        name: 'Reef Trade City',
        tier: 'city',
        role: 'Occupied Walled Lagoon Port',
        description: 'Northwestern walled port city of stone bastions, lagoon canals, a harbor clock tower, stone warehouses, and terracotta-roofed guild halls—currently occupied by Abyssal raiders.',
        position: [-106, -16],
        color: '#F43F5E',
        occupiedByDarkness: true,
        recommendedCp: 12500,
        bossName: 'Vaelor, Reef Occupier',
      },
      {
        id: 'solstice_harbor',
        name: 'Solstice Harbor',
        tier: 'city',
        role: 'Occupied Waterfront Arsenal Port',
        description: 'Eastern coastal fortress-port overlooking the open Solstice Bay—with sea-wall bastions, terracotta guild halls, a harbor clock tower, and stone docks seized by Darkness General Pyra.',
        position: [64, -26],
        color: '#F43F5E',
        occupiedByDarkness: true,
        recommendedCp: 32000,
        bossName: 'Pyra, Cinder Warlord',
      },
      {
        id: 'frostcrown_spire',
        name: 'Frostcrown Spire',
        tier: 'dungeon',
        role: 'Alpine Citadel Dungeon',
        description: 'A high Alpine stone citadel and granite viaduct crowning the frozen northern peaks above Pelagos, sealed by Darkness General Valkor. Source of Pelagos Legendary gear with Normal and Hard difficulties.',
        position: [-16, -54],
        color: '#A5F3FC',
        occupiedByDarkness: true,
        recommendedCp: 5000,
        bossName: 'Valkor, Void-Warden',
      },
      {
        id: 'glass_tide_cathedral',
        name: 'Glass-Tide Cathedral',
        tier: 'lore',
        role: 'Sunken 100-Floor Abyssal Cathedral',
        description: 'A crystal mirror-lake crater where a sunken marble cathedral of the First Tide Dynasty descends 100 grindable Darkness floors brimming with corrupted acolytes, gear caches, and astral ore vaults.',
        position: [-68, -46],
        color: '#7DD3FC',
        loreEntry:
          'Long before the Valenport Charter, the First Tide Kings raised this alabaster cathedral over a glacier spring. When the Eternal Freeze swept down from Frostcrown, the tide froze mid-surge—preserving 100 sunken vaults now overrun by Abyssal acolytes, cenotaph knights, and Fallen Pontiff Thalor.',
      },
      {
        id: 'mistwatch',
        name: 'Mistwatch',
        tier: 'settlement',
        role: 'Occupied Cape Town',
        description: 'Western lighthouse cape overrun by shadow corsairs.',
        position: [-96, 42],
        color: '#F87171',
        occupiedByDarkness: true,
        recommendedCp: 4400,
        bossName: 'Gloomstalker Captain',
      },
      {
        id: 'tidehollow',
        name: 'Tidehollow',
        tier: 'settlement',
        role: 'Occupied Fjord Town',
        description: 'Mist-shrouded cove village damaged and held by Frost Wraiths.',
        position: [-114, -44],
        color: '#F87171',
        occupiedByDarkness: true,
        recommendedCp: 7600,
        bossName: 'Fjord Shadow-Wraith',
      },
      {
        id: 'frostveil_outpost',
        name: 'Frostveil Outpost',
        tier: 'settlement',
        role: 'Occupied Alpine Town',
        description: 'Mountain camp below Frostcrown captured by Rime-Shade brutes.',
        position: [-26, -24],
        color: '#F87171',
        occupiedByDarkness: true,
        recommendedCp: 17800,
        bossName: 'Rime-Shade Brute',
      },
      {
        id: 'reedford',
        name: 'Reedford',
        tier: 'settlement',
        role: 'Occupied Bridge Town',
        description: 'Central river crossing seized by Darkness vanguard forces.',
        position: [-14, 18],
        color: '#F87171',
        occupiedByDarkness: true,
        recommendedCp: 15000,
        bossName: 'Bridgebreaker Orc',
      },
      {
        id: 'lumenbrook',
        name: 'Lumenbrook',
        tier: 'settlement',
        role: 'Occupied Basin Town',
        description: 'Riverside granary town ransacked and garrisoned by Void hounds.',
        position: [24, 6],
        color: '#F87171',
        occupiedByDarkness: true,
        recommendedCp: 20800,
        bossName: 'Blight-Hound Alpha',
      },
      {
        id: 'shellcove',
        name: 'Shellcove',
        tier: 'settlement',
        role: 'Occupied Pearl Town',
        description: 'Southern sandspit raided and occupied by coastal drakes and marauders.',
        position: [-48, 76],
        color: '#F87171',
        occupiedByDarkness: true,
        recommendedCp: 5900,
        bossName: 'Razorfin Raider',
      },
      {
        id: 'saltwind_reach',
        name: 'Saltwind Reach',
        tier: 'settlement',
        role: 'Occupied Cliff Town',
        description: 'Eastern salt-terrace village scorched and occupied by Darkness raiders.',
        position: [82, -6],
        color: '#F87171',
        occupiedByDarkness: true,
        recommendedCp: 26800,
        bossName: 'Salt-Ash Reaver',
      },
      {
        id: 'amberfin_pier',
        name: 'Amberfin Pier',
        tier: 'settlement',
        role: 'Occupied Ferry Town',
        description: 'Southeastern customs pier blockaded by black-sail corsairs.',
        position: [46, 38],
        color: '#F87171',
        occupiedByDarkness: true,
        recommendedCp: 23800,
        bossName: 'Dusk-Corsair Mate',
      },
      {
        id: 'outpost_ashen_fang',
        name: 'Ashen Fang Camp',
        tier: 'outpost',
        role: 'Faction Raid Camp',
        description: 'A fortified cliffside camp launching raids across Shellcove and Reedford. Clearing it stops raids from this camp.',
        position: [-34, 16],
        color: '#C084FC',
        occupiedByDarkness: true,
        recommendedCp: 24000,
        bossName: 'Vexar, Ashen Fang Raider',
      },
      {
        id: 'outpost_dreadreef',
        name: 'Dreadreef Encampment',
        tier: 'outpost',
        role: 'Faction Raid Camp',
        description: 'A sea-cliff corsair war-bastion launching raids against Mistwatch, Tidehollow, and Reef Trade City.',
        position: [-84, -10],
        color: '#C084FC',
        occupiedByDarkness: true,
        recommendedCp: 28000,
        bossName: 'Mordak, Tide-Reaver',
      },
      {
        id: 'outpost_rimeblight',
        name: 'Rimeblight Outpost',
        tier: 'outpost',
        role: 'Faction Raid Fort',
        description: 'An abyssal frost-citadel feeding raids into Frostveil Outpost and Solstice Harbor.',
        position: [12, -38],
        color: '#C084FC',
        occupiedByDarkness: true,
        recommendedCp: 31000,
        bossName: 'Kaelis, Rimeblight Herald',
      },
      {
        id: 'outpost_gloomwake',
        name: 'Gloomwake Bastion',
        tier: 'outpost',
        role: 'Faction Raid Bastion',
        description: 'An eastern Abyssal bastion launching raids toward Lumenbrook, Amberfin Pier, and Saltwind Reach.',
        position: [38, 12],
        color: '#C084FC',
        occupiedByDarkness: true,
        recommendedCp: 34000,
        bossName: 'Malrik, Gloomwake Warden',
      },
      {
        id: 'megacamp_redhand',
        name: 'Redhand Fortress',
        tier: 'megacamp',
        megacampFaction: 'bandits',
        role: 'Human Bandit Headquarters',
        description: 'A timber-and-iron cliffside war stockade bristling with watchtowers, war-banners, and siege wagons. Assault this 3-wave Bandit HQ to rout Warchief Garrick Redhand, loot Timber/Stone/Ore, and suppress Bandit raids for 15 minutes.',
        position: [10, 40],
        color: '#F97316',
        occupiedByDarkness: true,
        recommendedCp: 37500,
        bossName: 'Warchief Garrick Redhand',
      },
      {
        id: 'megacamp_eclipse',
        name: 'Obsidian Eclipse Citadel',
        tier: 'megacamp',
        megacampFaction: 'darkness',
        role: 'Darkness Faction Headquarters',
        description: 'A spiked obsidian bastion crowned with dark crystal spires on the northern ridge. Assault this 3-wave Darkness HQ to defeat Dread Marshal Kael, earn Star Shards/Astral Ore, shrink Eclipse corruption, and suppress Darkness raids for 15 minutes.',
        position: [-44, -44],
        color: '#E879F9',
        occupiedByDarkness: true,
        recommendedCp: 40000,
        bossName: 'Dread Marshal Kael',
      },
      {
        id: 'smugglers_cove',
        name: "Smuggler's Cove",
        tier: 'cove',
        role: 'Hidden Offshore Island',
        description: 'A secluded rocky island far southwest of Mistwatch Cape where corsair quartermasters stash black-market relics.',
        position: [-124, 62],
        color: '#F472B6',
        recommendedCp: 6500,
        bossName: 'Captain Marlowe, Black-Sail',
      },
      {
        id: 'tide_shrine_north',
        name: 'Highland Tide Shrine',
        tier: 'shrine',
        role: 'Ancient Tide Obelisk',
        description: 'An ancient sea-stone obelisk overlooking the central foothills. Awakening it grants a rich cache of Gold, Star Shards, Essence, Ore, Coral Amber & a Prayer Seal, plus +4% All Stats and +5% Gold & EXP.',
        position: [-42, -16],
        color: '#34D399',
      },
      {
        id: 'tide_shrine_west',
        name: 'Coral Cliff Shrine',
        tier: 'shrine',
        role: 'Ancient Tide Obelisk',
        description: 'A windswept coastal obelisk between Mistwatch and Reef Trade City. Awakening it grants Gold, Star Shards, Essence, Refined Ore, Sea-Glass & a Prayer Seal, plus +4% All Stats and +5% Gold & EXP.',
        position: [-84, 14],
        color: '#34D399',
      },
      {
        id: 'tide_shrine_east',
        name: 'Emerald Bay Shrine',
        tier: 'shrine',
        role: 'Ancient Tide Obelisk',
        description: 'A mossy cliffside shrine overlooking Solstice Harbor in the eastern highlands. Awakening it grants a grand cache of Gold, Shards, Essence, Astral Ore, Abyssal Pearl & a Prayer Seal, plus +4% All Stats and +5% Gold & EXP.',
        position: [44, -8],
        color: '#34D399',
      },
      {
        id: 'wreck_galleon',
        name: 'Gilded Dawn Wreck',
        tier: 'wreck',
        role: 'Sunken Merchant Shipwreck',
        description: 'A half-submerged treasure galleon resting off the southern Valenport reef. Salvage for substantial Gold, Timber, Stone, Ore, Star Shards, Skill Essence, Sea-Glass & Prayer Seals.',
        position: [-78, 70],
        color: '#FBBF24',
      },
      {
        id: 'wreck_schooner',
        name: 'Siren Shoal Wreck',
        tier: 'wreck',
        role: 'Sunken Merchant Shipwreck',
        description: 'A shattered spice schooner near the eastern Saltwind Reach bay. Salvage for a massive haul of Gold, Timber, Stone, Refined & Astral Ore, Star Shards, Essence, Abyssal Pearls & a Prayer Seal.',
        position: [84, 24],
        color: '#FBBF24',
      },
      {
        id: 'wreck_barge',
        name: 'Pearl Barge Wreck',
        tier: 'wreck',
        role: 'Sunken Merchant Shipwreck',
        description: 'An overturned coral barge off Reef Trade City’s outer lagoon. Salvage for hefty Gold, Timber, Stone, Refined & Astral Ore, Star Shards, Essence, Coral Amber & Prayer Seals.',
        position: [-126, 6],
        color: '#FBBF24',
      },
    ],
  },
];

/**
 * Hidden Endgame Continent: stays hidden until all 8 realms exist and are reclaimed.
 */
export const HIDDEN_CHAOS_CONTINENT: ContinentDef = {
  id: 'chaos',
  name: 'Abyssal Chaos Spire',
  regionTitle: 'Hidden Seat of the Eclipse',
  element: 'Chaos',
  origin: 'Nexus',
  harbingerName: 'The Chaos Gods',
  harbingerTitle: 'Architects of the Eclipse',
  lore: 'Beyond the shattered eastern horizon lies the hidden throne of the Chaos Gods.',
  position: [130, -64],
  primaryColor: 0x3b1b32,
  secondaryColor: 0x1a0f1f,
  glowColor: 0xf43f5e,
  hexColor: '#F43F5E',
  recommendedCp: 50000,
  biome: 'spire',
  links: [],
};

export interface PoiAccessGateResult {
  unlocked: boolean;
  requirementLabel: string;
  stageId: number;
}

export function getPoiAccessGate(
  settlementId: string,
  progress: {
    reclaimedContinents: string[];
    liberatedNodes: string[];
    clearedOutposts: string[];
  }
): PoiAccessGateResult {
  if (progress.reclaimedContinents.includes('water')) {
    return { unlocked: true, requirementLabel: 'Pelagos', stageId: 1 };
  }
  const hasLib = (id: string) =>
    progress.liberatedNodes.includes(id) || progress.clearedOutposts.includes(id);

  switch (settlementId) {
    case 'wreck_galleon':
      return {
        unlocked: hasLib('valenport_prologue') && hasLib('mistwatch'),
        requirementLabel: 'Mistwatch (Pelagos I)',
        stageId: 18,
      };
    case 'smugglers_cove':
      return {
        unlocked: hasLib('mistwatch'),
        requirementLabel: 'Mistwatch (Pelagos I)',
        stageId: 18,
      };
    case 'tide_shrine_west':
      return {
        unlocked: hasLib('tidehollow'),
        requirementLabel: 'Tidehollow (Pelagos III)',
        stageId: 24,
      };
    case 'glass_tide_cathedral':
      return {
        unlocked: hasLib('tidehollow') || hasLib('reef_trade_city'),
        requirementLabel: 'Tidehollow (Pelagos III)',
        stageId: 24,
      };
    case 'wreck_barge':
      return {
        unlocked: hasLib('reef_trade_city'),
        requirementLabel: 'Reef City (Pelagos V)',
        stageId: 30,
      };
    case 'tide_shrine_north':
      return {
        unlocked: hasLib('reedford'),
        requirementLabel: 'Reedford (Pelagos VI)',
        stageId: 35,
      };
    case 'wreck_schooner':
      return {
        unlocked: hasLib('amberfin_pier') || hasLib('saltwind_reach'),
        requirementLabel: 'Amberfin Pier (Pelagos IX)',
        stageId: 44,
      };
    case 'tide_shrine_east':
      return {
        unlocked: hasLib('saltwind_reach') || hasLib('solstice_harbor'),
        requirementLabel: 'Saltwind Reach (Pelagos X)',
        stageId: 47,
      };
    default:
      return { unlocked: true, requirementLabel: 'Pelagos', stageId: 1 };
  }
}
