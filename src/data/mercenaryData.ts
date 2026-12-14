import { ActiveMercenaryTracker, ContractSealId, GameState, SkillElement } from '../types/game';
import { CONTINENTS } from './worldMapData';

export type MercenaryWeaponStyle = 'blade' | 'bow' | 'halberd' | 'dagger' | 'staff';

export interface ContractSealMeta {
  id: ContractSealId;
  label: string;
  companyName: string;
  rankIndex: number;
  cpRange: string;
  accentHex: string;
  perkText: string;
  unlockRequirementDesc: string;
}

export interface MercenaryDef {
  id: string;
  name: string;
  title: string;
  sealId: ContractSealId;
  rankOrder: number;
  weaponStyle: MercenaryWeaponStyle;
  element: SkillElement;
  recommendedCp: number;
  revealStage: number;
  biome: 'meadow' | 'woods' | 'ruins' | 'shrine' | 'spire';
  patrolNodes: string[];
  crestPrimary: string;
  crestAccent: string;
  strengths: string[];
  weakness: string;
  clueHint: string;
  lore: string;
  rewardGold: number;
  rewardShards: number;
  rewardEssence: number;
  rewardExp: number;
}

export const CONTRACT_SEALS: ContractSealMeta[] = [
  {
    id: 'copper_1',
    label: 'Copper Seal I',
    companyName: 'The Ironhounds',
    rankIndex: 1,
    cpRange: '4.2K – 8.8K CP',
    accentHex: '#D97706',
    perkText: '+10% Bounty Gold from all Mercenary hunts',
    unlockRequirementDesc: 'Open across Pelagos once Valenport is defended',
  },
  {
    id: 'copper_2',
    label: 'Copper Seal II',
    companyName: 'The Bloodsworn',
    rankIndex: 2,
    cpRange: '10.8K – 20.5K CP',
    accentHex: '#F59E0B',
    perkText: '+15% Exp & +1 Bonus Star Shard per Contract Hunt',
    unlockRequirementDesc: 'Defeat at least 2 Copper Seal I mercenaries or clear Pelagos IV',
  },
  {
    id: 'copper_3',
    label: 'Copper Seal III',
    companyName: 'The Gilded Blades',
    rankIndex: 3,
    cpRange: '23.5K – 36.5K CP',
    accentHex: '#FBBF24',
    perkText: '+10% Rare/Epic Gear Drop Luck on Mercenary & Dungeon clears',
    unlockRequirementDesc: 'Defeat at least 2 Copper Seal II mercenaries or clear Pelagos VIII',
  },
];

export const MERCENARIES: MercenaryDef[] = [
  // ================= COPPER SEAL I (5 Humans) =================
  {
    id: 'merc_c1_garrick',
    name: 'Garrick Thorne',
    title: 'The Salt-Blade',
    sealId: 'copper_1',
    rankOrder: 1,
    weaponStyle: 'blade',
    element: 'Blight',
    recommendedCp: 4200,
    revealStage: 14,
    biome: 'ruins',
    patrolNodes: ['mistwatch', 'shellcove', 'valenport'],
    crestPrimary: '#B45309',
    crestAccent: '#38BDF8',
    strengths: ['Quick Counter-Riposte', 'Salt-Poison Edge'],
    weakness: 'Vulnerable to Pure Light burst combos',
    clueHint: 'Patrols the southern docks between Valenport and Shellcove.',
    lore: 'A disgraced Pelagos marine officer who now collects privateer blood-writs along the harbor roads.',
    rewardGold: 160,
    rewardShards: 6,
    rewardEssence: 4,
    rewardExp: 260,
  },
  {
    id: 'merc_c1_mira',
    name: 'Mira Vance',
    title: 'Ash-Quiver',
    sealId: 'copper_1',
    rankOrder: 2,
    weaponStyle: 'bow',
    element: 'Ash',
    recommendedCp: 5300,
    revealStage: 18,
    biome: 'woods',
    patrolNodes: ['shellcove', 'reedford', 'outpost_ashen_fang'],
    crestPrimary: '#9A3412',
    crestAccent: '#FDBA74',
    strengths: ['Burn-Tipped Volley', 'High Evasion Opening'],
    weakness: 'Low armor rating against heavy melee skills',
    clueHint: 'Ambushes supply convoys near Shellcove and Ashen Fang Camp.',
    lore: 'Once a border scout of Astralis, Mira tracks targets by campfire smoke and sells their gear to highest bidders.',
    rewardGold: 195,
    rewardShards: 7,
    rewardEssence: 5,
    rewardExp: 340,
  },
  {
    id: 'merc_c1_tovin',
    name: 'Tovin Halberd',
    title: 'The Dock-Breaker',
    sealId: 'copper_1',
    rankOrder: 3,
    weaponStyle: 'halberd',
    element: 'Shadow',
    recommendedCp: 6400,
    revealStage: 21,
    biome: 'ruins',
    patrolNodes: ['tidehollow', 'reef_trade_city', 'mistwatch'],
    crestPrimary: '#78350F',
    crestAccent: '#94A3B8',
    strengths: ['Heavy Shield-Crush', 'High HP Pool'],
    weakness: 'Slow speed; weak against sustained Fire/Arcane DoTs',
    clueHint: 'Walks the misty fjord stoneways outside Tidehollow.',
    lore: 'A towering ex-dockyard enforcer who wears riveted ship-plate forged from salvaged galleon hulls.',
    rewardGold: 230,
    rewardShards: 8,
    rewardEssence: 5,
    rewardExp: 420,
  },
  {
    id: 'merc_c1_sera',
    name: 'Sera Vane',
    title: 'The Lantern-Cut',
    sealId: 'copper_1',
    rankOrder: 4,
    weaponStyle: 'dagger',
    element: 'Shadow',
    recommendedCp: 7600,
    revealStage: 25,
    biome: 'ruins',
    patrolNodes: ['reef_trade_city', 'outpost_dreadreef', 'mistwatch'],
    crestPrimary: '#92400E',
    crestAccent: '#A78BFA',
    strengths: ['Twin Bleed Strikes', 'Crit-Heavy Ambush'],
    weakness: 'Fragile once Aegis or Defense buffs are active',
    clueHint: 'Lurks near Reef Trade City alleys and Dreadreef cliff paths.',
    lore: 'A quiet guild assassin hired by Pelagos black-market syndicates to silence meddlesome adventurers.',
    rewardGold: 270,
    rewardShards: 9,
    rewardEssence: 6,
    rewardExp: 520,
  },
  {
    id: 'merc_c1_hector',
    name: 'Hector Pike',
    title: 'Ironhound Captain',
    sealId: 'copper_1',
    rankOrder: 5,
    weaponStyle: 'halberd',
    element: 'Ash',
    recommendedCp: 8800,
    revealStage: 30,
    biome: 'meadow',
    patrolNodes: ['reedford', 'valenport', 'lumenbrook'],
    crestPrimary: '#B45309',
    crestAccent: '#F87171',
    strengths: ['War-Cry Frenzy', 'Disciplined Guard'],
    weakness: 'Leaves openings immediately after heavy swings',
    clueHint: 'Commands Ironhound patrols crossing the central Reedford bridge.',
    lore: 'Leader of the Copper I Ironhounds, Hector treats every contract on Astralis as a formal military campaign.',
    rewardGold: 320,
    rewardShards: 10,
    rewardEssence: 7,
    rewardExp: 650,
  },

  // ================= COPPER SEAL II (5 Humans) =================
  {
    id: 'merc_c2_alden',
    name: 'Alden Mercer',
    title: 'Glass-Eye Arbalist',
    sealId: 'copper_2',
    rankOrder: 6,
    weaponStyle: 'bow',
    element: 'Void',
    recommendedCp: 10800,
    revealStage: 30,
    biome: 'ruins',
    patrolNodes: ['reef_trade_city', 'glass_tide_cathedral', 'tidehollow'],
    crestPrimary: '#D97706',
    crestAccent: '#67E8F9',
    strengths: ['Armor-Piercing Bolts', 'Marked Target Focus'],
    weakness: 'Struggles when rushed by high-SPD duelists',
    clueHint: 'Scouts the rim above Glass-Tide Cathedral with a brass spyglass.',
    lore: 'Replaced his lost eye with polished sea-glass from the Cathedral crater; never misses a bounty mark.',
    rewardGold: 390,
    rewardShards: 12,
    rewardEssence: 8,
    rewardExp: 840,
  },
  {
    id: 'merc_c2_isolde',
    name: 'Isolde Vey',
    title: 'Ember-Vein Renegade',
    sealId: 'copper_2',
    rankOrder: 7,
    weaponStyle: 'staff',
    element: 'Ash',
    recommendedCp: 12900,
    revealStage: 35,
    biome: 'shrine',
    patrolNodes: ['frostveil_outpost', 'outpost_ashen_fang', 'reedford'],
    crestPrimary: '#EA580C',
    crestAccent: '#FDE047',
    strengths: ['Cinder Barrage', 'Self-Ignite Buffs'],
    weakness: 'Water & Ice skills extinguish her ember shield',
    clueHint: 'Tracks travelers along the mountain passes below Frostveil.',
    lore: 'Expelled from the Valenport Arcanum for illegal cinder dueling, now sells spells to the highest writ.',
    rewardGold: 460,
    rewardShards: 13,
    rewardEssence: 9,
    rewardExp: 1050,
  },
  {
    id: 'merc_c2_bramwell',
    name: 'Bramwell Cross',
    title: 'The Toll-Collector',
    sealId: 'copper_2',
    rankOrder: 8,
    weaponStyle: 'halberd',
    element: 'Blight',
    recommendedCp: 15200,
    revealStage: 38,
    biome: 'meadow',
    patrolNodes: ['lumenbrook', 'reedford', 'amberfin_pier'],
    crestPrimary: '#CA8A04',
    crestAccent: '#A3E635',
    strengths: ['Thorns Plate', 'Regenerating Tonic'],
    weakness: 'High burst or Armor Break cuts through his plating',
    clueHint: 'Holds illegal roadblocks near Lumenbrook and Amberfin Pier.',
    lore: 'A bloated war-profiteer draped in gilded mail, collecting "passage tariffs" across war-torn roads.',
    rewardGold: 540,
    rewardShards: 15,
    rewardEssence: 10,
    rewardExp: 1320,
  },
  {
    id: 'merc_c2_nyxia',
    name: 'Nyxia Crow',
    title: 'Night-Bell Stalker',
    sealId: 'copper_2',
    rankOrder: 9,
    weaponStyle: 'dagger',
    element: 'Shadow',
    recommendedCp: 17800,
    revealStage: 41,
    biome: 'woods',
    patrolNodes: ['lumenbrook', 'outpost_gloomwake', 'amberfin_pier'],
    crestPrimary: '#B45309',
    crestAccent: '#F472B6',
    strengths: ['Multi-Hit Shadow Flurry', 'Light-Lock Poison'],
    weakness: 'Thorns and counter-defense punish her rapid hits',
    clueHint: 'Stalks targets on dusk roads around Gloomwake and Lumenbrook.',
    lore: 'Leaves a silver bell beside every fallen mark; rumored to trade intel with Darkness scouts.',
    rewardGold: 620,
    rewardShards: 16,
    rewardEssence: 11,
    rewardExp: 1620,
  },
  {
    id: 'merc_c2_rowan',
    name: 'Sir Rowan Black',
    title: 'The Oathbreaker',
    sealId: 'copper_2',
    rankOrder: 10,
    weaponStyle: 'blade',
    element: 'Void',
    recommendedCp: 20500,
    revealStage: 43,
    biome: 'spire',
    patrolNodes: ['frostveil_outpost', 'outpost_rimeblight', 'frostcrown_spire'],
    crestPrimary: '#D97706',
    crestAccent: '#C084FC',
    strengths: ['Aegis Bastion', 'Void-Steel Cleave'],
    weakness: 'Pure Light Ultimates shatter his oath-breaker guard',
    clueHint: 'Patrols the alpine snowline between Frostveil and Rimeblight.',
    lore: 'A former Vanguard knight who tore off his crest to captain the Copper II Bloodsworn.',
    rewardGold: 720,
    rewardShards: 18,
    rewardEssence: 12,
    rewardExp: 1980,
  },

  // ================= COPPER SEAL III (5 Humans) =================
  {
    id: 'merc_c3_cassian',
    name: 'Cassian Bell',
    title: 'Gilded Duelist',
    sealId: 'copper_3',
    rankOrder: 11,
    weaponStyle: 'blade',
    element: 'Ash',
    recommendedCp: 23500,
    revealStage: 45,
    biome: 'ruins',
    patrolNodes: ['amberfin_pier', 'saltwind_reach', 'valenport'],
    crestPrimary: '#F59E0B',
    crestAccent: '#FEF08A',
    strengths: ['Precision Parry', 'Crit Surge Buff'],
    weakness: 'Sustained elemental pressure wears down his stance',
    clueHint: 'Challenges rising heroes along Amberfin Pier and coastal plazas.',
    lore: 'Flamboyant Pelagos fencing champion whose gilded rapier has ended twenty high-profile bounties.',
    rewardGold: 840,
    rewardShards: 20,
    rewardEssence: 14,
    rewardExp: 2350,
  },
  {
    id: 'merc_c3_vespera',
    name: 'Vespera Solis',
    title: 'The Bell-Mage',
    sealId: 'copper_3',
    rankOrder: 12,
    weaponStyle: 'staff',
    element: 'Void',
    recommendedCp: 26500,
    revealStage: 47,
    biome: 'shrine',
    patrolNodes: ['saltwind_reach', 'solstice_harbor', 'tide_shrine_east'],
    crestPrimary: '#EAB308',
    crestAccent: '#38BDF8',
    strengths: ['Arcane Echo Shield', 'Triple Resonance Cast'],
    weakness: 'High-SPD physical rushes interrupt her ritual tempo',
    clueHint: 'Rings corrupted sanctuary bells near Saltwind Reach.',
    lore: 'Scholar of Astralis bell-towers turned hunter, weaving Void resonance into golden chimes.',
    rewardGold: 960,
    rewardShards: 22,
    rewardEssence: 15,
    rewardExp: 2780,
  },
  {
    id: 'merc_c3_darius',
    name: 'Darius Gale',
    title: 'Tempest Lancer',
    sealId: 'copper_3',
    rankOrder: 13,
    weaponStyle: 'halberd',
    element: 'Blight',
    recommendedCp: 29800,
    revealStage: 50,
    biome: 'ruins',
    patrolNodes: ['solstice_harbor', 'outpost_gloomwake', 'saltwind_reach'],
    crestPrimary: '#FBBF24',
    crestAccent: '#34D399',
    strengths: ['Relentless Charge', 'Armor-Break Thrust'],
    weakness: 'Defending with high DEF/Healing stalls his blitz',
    clueHint: 'Hunts along the eastern sea-wall road outside Solstice Harbor.',
    lore: 'Rides ahead of Redhand & guild warbands across Pelagos, taking only the richest contracts.',
    rewardGold: 1100,
    rewardShards: 24,
    rewardEssence: 17,
    rewardExp: 3250,
  },
  {
    id: 'merc_c3_morgana',
    name: 'Lady Morgana Vale',
    title: 'Crimson Inquisitor',
    sealId: 'copper_3',
    rankOrder: 14,
    weaponStyle: 'staff',
    element: 'Ash',
    recommendedCp: 33000,
    revealStage: 53,
    biome: 'shrine',
    patrolNodes: ['solstice_harbor', 'megacamp_eclipse', 'frostcrown_spire'],
    crestPrimary: '#F59E0B',
    crestAccent: '#FB7185',
    strengths: ['Pyre Judgment', 'Weaken & Burn Hexes'],
    weakness: 'Pure Light Ultimates purge and overwhelm her hexes',
    clueHint: 'Escorts high-value writs between Solstice Harbor and Eclipse Citadel.',
    lore: 'A cold noble inquisitor who treats Astralis contracts as a purge of rival champions.',
    rewardGold: 1260,
    rewardShards: 26,
    rewardEssence: 19,
    rewardExp: 3750,
  },
  {
    id: 'merc_c3_kaelen',
    name: 'Kaelen Houndmaster',
    title: 'Copper III Sovereign',
    sealId: 'copper_3',
    rankOrder: 15,
    weaponStyle: 'blade',
    element: 'Void',
    recommendedCp: 36500,
    revealStage: 55,
    biome: 'spire',
    patrolNodes: ['megacamp_redhand', 'solstice_harbor', 'valenport'],
    crestPrimary: '#FBBF24',
    crestAccent: '#F43F5E',
    strengths: ['Apex War-Frenzy', 'Tactical Counter & Regen'],
    weakness: 'Requires full Light Ultimate & upgraded gear synergy',
    clueHint: 'Roams freely across Pelagos roads hunting top-ranked heroes.',
    lore: 'Undefeated champion of the Copper III Gilded Blades—the supreme human hunter of Chapter 1.',
    rewardGold: 1500,
    rewardShards: 32,
    rewardEssence: 24,
    rewardExp: 4400,
  },
];

export const FUTURE_SEAL_PREVIEW = [
  { label: 'Iron Seals I–III', regions: 'Continents II–IV of Astralis', count: 15 },
  { label: 'Silver Seals I–III', regions: 'Continents V–VI of Astralis', count: 15 },
  { label: 'Crimson & Crown Seals', regions: 'Continents VII–VIII Apex', count: 10 },
];

export const MERC_TRUCE_DURATION_MS = 12 * 60 * 1000;

export function getMercenaryBribeCost(merc: MercenaryDef): number {
  return Math.max(90, Math.round(merc.rewardGold * 0.65));
}

export function getMercenaryScaledRewards(
  merc: MercenaryDef,
  bountyHeat: number,
  huntingCount: number
): {
  multiplier: number;
  gold: number;
  shards: number;
  essence: number;
  exp: number;
  seals: number;
  ore: number;
  refinedOre: number;
  spiritDew: number;
  soulFruit: number;
} {
  const safeHeat = Math.max(0, Math.min(5, Math.round(bountyHeat)));
  const safeHunting = Math.max(0, Math.round(huntingCount));
  const multiplier = Number(
    (1 + Math.max(0, safeHeat - 1) * 0.25 + Math.max(0, safeHunting - 1) * 0.18).toFixed(2)
  );
  const baseSeals = merc.sealId === 'copper_3' ? 3 : merc.sealId === 'copper_2' ? 2 : 1;
  return {
    multiplier,
    gold: Math.round(merc.rewardGold * 2 * multiplier),
    shards: Math.round(merc.rewardShards * 2 * multiplier),
    essence: Math.round(merc.rewardEssence * 2 * multiplier),
    exp: Math.round(merc.rewardExp * 2 * multiplier),
    seals: Math.max(2, Math.round(baseSeals * 2 * multiplier)),
    ore: Math.max(4, Math.round((merc.rankOrder * 0.6 + 2) * 2 * multiplier)),
    refinedOre:
      merc.sealId === 'copper_3'
        ? Math.max(2, Math.round(4 * multiplier))
        : merc.sealId === 'copper_2'
        ? Math.max(2, Math.round(2 * multiplier))
        : 0,
    spiritDew:
      merc.revealStage >= 18
        ? Math.max(2, Math.round((merc.sealId === 'copper_3' ? 4 : 2) * multiplier))
        : 0,
    soulFruit:
      merc.sealId === 'copper_3'
        ? Math.max(1, Math.round(multiplier))
        : merc.sealId === 'copper_2' && merc.rankOrder >= 4
        ? 1
        : 0,
  };
}

export function getMercenaryById(id: string): MercenaryDef | undefined {
  return MERCENARIES.find((m) => m.id === id);
}

export function getMercenarySealPerks(defeatedIds: string[]) {
  const c1Done = MERCENARIES.filter((m) => m.sealId === 'copper_1' && defeatedIds.includes(m.id)).length;
  const c2Done = MERCENARIES.filter((m) => m.sealId === 'copper_2' && defeatedIds.includes(m.id)).length;
  const c3Done = MERCENARIES.filter((m) => m.sealId === 'copper_3' && defeatedIds.includes(m.id)).length;
  return {
    c1Done,
    c2Done,
    c3Done,
    goldBonusPct: c1Done >= 5 ? 10 : c1Done * 2,
    shardBonus: c2Done >= 5 ? 2 : c2Done >= 2 ? 1 : 0,
    lootLuckPct: c3Done >= 5 ? 10 : c3Done * 2,
  };
}

export function isSealUnlocked(sealId: ContractSealId, state: GameState): boolean {
  if (sealId === 'copper_1') return true;
  const defeated = state.defeatedMercenaries ?? [];
  if (sealId === 'copper_2') {
    const c1Count = MERCENARIES.filter(
      (m) => m.sealId === 'copper_1' && defeated.includes(m.id)
    ).length;
    return c1Count >= 2 || state.highestStage >= 24;
  }
  const c2Count = MERCENARIES.filter(
    (m) => m.sealId === 'copper_2' && defeated.includes(m.id)
  ).length;
  return c2Count >= 2 || state.highestStage >= 40;
}

export function isMercenaryRevealed(merc: MercenaryDef, state: GameState): boolean {
  if ((state.discoveredMercenaries ?? []).includes(merc.id)) return true;
  if ((state.defeatedMercenaries ?? []).includes(merc.id)) return true;
  if ((state.highestStage ?? 1) >= merc.revealStage) return true;
  if (merc.sealId === 'copper_1' && state.liberatedNodes.includes('valenport_prologue') && merc.rankOrder === 1) {
    return true;
  }
  if (
    merc.patrolNodes.some(
      (id) => state.liberatedNodes.includes(id) || state.clearedOutposts.includes(id)
    )
  ) {
    return true;
  }
  return false;
}

export function getSettlementCoords(nodeId: string, continentId = 'water'): [number, number] {
  const cont = CONTINENTS.find((c) => c.id === continentId) ?? CONTINENTS[0];
  const found = cont.settlements?.find((s) => s.id === nodeId);
  if (found) return [found.position[0], found.position[1]];
  return [cont.position[0], cont.position[1]];
}

export function getHeroMapTargetCoords(state: GameState): [number, number] {
  const cont = CONTINENTS.find((c) => c.id === state.currentContinentId) ?? CONTINENTS[0];
  if (cont.id === 'water') {
    const liberated = state.liberatedNodes ?? [];
    const latestHub = [...(cont.settlements ?? [])]
      .reverse()
      .find((s) => (s.tier === 'settlement' || s.tier === 'city' ? liberated.includes(s.id) : false));
    if (latestHub) return [latestHub.position[0], latestHub.position[1]];
    return [-58, 48];
  }
  return [cont.position[0], cont.position[1]];
}

export function isMercenaryBribed(mercId: string, state: GameState, now = Date.now()): boolean {
  const until = state.bribedMercenaries?.[mercId] ?? 0;
  return until > now;
}

/**
 * Ensures 0 to 5 mercenaries are active on the World Map at any time, matching bountyHeat (0..5).
 */
export function syncActiveMercenaries(state: GameState, now = Date.now()): ActiveMercenaryTracker[] {
  const targetCount = Math.max(0, Math.min(5, Math.round(state.bountyHeat ?? 1)));
  if (targetCount === 0) return [];

  const defeated = state.defeatedMercenaries ?? [];
  const bribed = state.bribedMercenaries ?? {};
  const existing = (state.activeMercenaries ?? [])
    .filter((t) => MERCENARIES.some((m) => m.id === t.id) && !defeated.includes(t.id))
    .map((t) => {
      const hasTruce = (bribed[t.id] ?? 0) > now;
      if (hasTruce) {
        return { ...t, mode: 'truce' as const, alertLevel: 0 as const };
      }
      if (t.mode === 'truce') {
        return { ...t, mode: 'patrolling' as const, alertLevel: 0 as const };
      }
      return t;
    });

  // Pick undefeated, non-bribed mercenaries ordered near the player's current highest unlocked seal
  const availablePool = MERCENARIES.filter((m) => {
    if (defeated.includes(m.id)) return false;
    if ((bribed[m.id] ?? 0) > now) return false;
    if (existing.some((e) => e.id === m.id)) return false;
    return isSealUnlocked(m.sealId, state);
  });

  // Fallback if player cleared all 15 Pelagos mercenaries: allow undefeated or veteran patrols
  const fallbackPool =
    availablePool.length > 0
      ? availablePool
      : MERCENARIES.filter((m) => !existing.some((e) => e.id === m.id) && (bribed[m.id] ?? 0) <= now);

  const [heroX, heroZ] = getHeroMapTargetCoords(state);
  const next = existing.slice(0, targetCount);
  while (next.length < targetCount && fallbackPool.length > 0) {
    const idx = Math.floor(Math.random() * Math.min(fallbackPool.length, 6));
    const chosen = fallbackPool.splice(idx, 1)[0];
    // Prefer a patrol node farthest from the hero's current hub so hunters don't spawn right on top of you
    const sortedNodes = [...chosen.patrolNodes].sort((a, b) => {
      const [ax, az] = getSettlementCoords(a, 'water');
      const [bx, bz] = getSettlementCoords(b, 'water');
      return Math.hypot(bx - heroX, bz - heroZ) - Math.hypot(ax - heroX, az - heroZ);
    });
    const startNode = sortedNodes[0] ?? 'valenport';
    const [sx, sz] = getSettlementCoords(startNode, 'water');
    const outAngle = Math.atan2(sz - heroZ, sx - heroX) + (next.length - 1) * 0.45;
    next.push({
      id: chosen.id,
      continentId: 'water',
      x: Number((sx + Math.cos(outAngle) * 18).toFixed(2)),
      z: Number((sz + Math.sin(outAngle) * 18).toFixed(2)),
      targetNodeId: chosen.patrolNodes[0] ?? 'valenport',
      mode: next.length === 0 ? 'hunting' : 'patrolling',
      lastMovedAt: now,
      alertLevel: 0,
      lastAlertAt: 0,
    });
  }

  return next;
}

export interface MercenaryProximityAlert {
  level: 1 | 2;
  mercId: string;
  mercName: string;
  dist: number;
}

/**
 * Advances roaming mercenaries across Pelagos / Astralis toward either the player's hub (hunting)
 * or patrol settlements (patrolling / truce), emitting multi-stage proximity alerts before forcing an ambush.
 */
export function stepActiveMercenaries(
  state: GameState,
  now = Date.now(),
  allowAmbush = true
): {
  trackers: ActiveMercenaryTracker[];
  huntingWarningName: string | null;
  alertEvent: MercenaryProximityAlert | null;
  ambushMercId: string | null;
} {
  const synced = syncActiveMercenaries(state, now);
  if (synced.length === 0) {
    return { trackers: [], huntingWarningName: null, alertEvent: null, ambushMercId: null };
  }

  const [heroX, heroZ] = getHeroMapTargetCoords(state);
  const heat = Math.max(0, Math.min(5, Math.round(state.bountyHeat ?? 1)));
  const bribed = state.bribedMercenaries ?? {};
  const inGrace = now < (state.mercAmbushGraceUntil ?? 0);

  let huntingWarningName: string | null = null;
  let alertEvent: MercenaryProximityAlert | null = null;
  let ambushMercId: string | null = null;

  const maxActiveHunters = heat <= 2 ? 1 : heat <= 4 ? 2 : 3;

  const stepped = synced.map((tracker, idx) => {
    const def = getMercenaryById(tracker.id);
    if (!def) return tracker;

    const hasTruce = (bribed[tracker.id] ?? 0) > now;
    const isHunting = !hasTruce && idx < maxActiveHunters;
    const mode: 'hunting' | 'patrolling' | 'truce' = hasTruce
      ? 'truce'
      : isHunting
      ? 'hunting'
      : 'patrolling';

    const [destX, destZ] = isHunting
      ? [heroX, heroZ]
      : getSettlementCoords(tracker.targetNodeId, tracker.continentId);

    const dx = destX - tracker.x;
    const dz = destZ - tracker.z;
    const dist = Math.hypot(dx, dz);

    let nextX = tracker.x;
    let nextZ = tracker.z;
    let nextTarget = tracker.targetNodeId;
    let nextAlertLevel: 0 | 1 | 2 = hasTruce || inGrace ? 0 : tracker.alertLevel ?? 0;
    let nextAlertAt = tracker.lastAlertAt ?? 0;

    if (mode === 'hunting') {
      const heroDist = Math.hypot(heroX - tracker.x, heroZ - tracker.z);

      if (inGrace) {
        // Keep a wide buffer during grace cooldown and back away if too close
        if (heroDist < 20) {
          const angle = heroDist > 0.1 ? Math.atan2(tracker.z - heroZ, tracker.x - heroX) : idx * 1.3;
          const stepOut = Math.min(2.4, 21 - heroDist);
          nextX = Number((tracker.x + Math.cos(angle) * stepOut).toFixed(2));
          nextZ = Number((tracker.z + Math.sin(angle) * stepOut).toFixed(2));
        }
        nextAlertLevel = 0;
      } else {
        const minStopDist = 2.2;
        if (heroDist > minStopDist) {
          const speed = heat >= 4 ? 1.15 : 0.85;
          const step = Math.min(heroDist - minStopDist, speed);
          nextX = Number((tracker.x + ((heroX - tracker.x) / heroDist) * step).toFixed(2));
          nextZ = Number((tracker.z + ((heroZ - tracker.z) / heroDist) * step).toFixed(2));
        }

        const postDist = Math.hypot(heroX - nextX, heroZ - nextZ);

        // Escalating multi-warning system with wider spacing and slower cadence before forced battle
        if (postDist >= 14) {
          nextAlertLevel = 0;
        } else if (postDist < 11.5 && nextAlertLevel < 1) {
          nextAlertLevel = 1;
          nextAlertAt = now;
          if (!alertEvent) {
            alertEvent = { level: 1, mercId: def.id, mercName: def.name, dist: postDist };
          }
          huntingWarningName = def.name;
        } else if (postDist < 7.0 && nextAlertLevel === 1 && now - nextAlertAt >= 15000) {
          nextAlertLevel = 2;
          nextAlertAt = now;
          if (!alertEvent) {
            alertEvent = { level: 2, mercId: def.id, mercName: def.name, dist: postDist };
          }
          huntingWarningName = def.name;
        } else if (
          allowAmbush &&
          !ambushMercId &&
          postDist < 3.4 &&
          nextAlertLevel >= 2 &&
          now - nextAlertAt >= 15000
        ) {
          ambushMercId = def.id;
          // Push hunter far back after ambush trigger so they cannot crowd the player again soon
          const pushAngle =
            postDist > 0.1 ? Math.atan2(nextZ - heroZ, nextX - heroX) : idx * 1.4 + 0.5;
          nextX = Number((heroX + Math.cos(pushAngle) * 24).toFixed(2));
          nextZ = Number((heroZ + Math.sin(pushAngle) * 24).toFixed(2));
          nextAlertLevel = 0;
          nextAlertAt = now;
        }
      }
    } else {
      if (dist < 2.4) {
        const nodes = def.patrolNodes;
        const curIdx = nodes.indexOf(tracker.targetNodeId);
        nextTarget = nodes[(curIdx + 1) % nodes.length] ?? nodes[0];
      } else {
        const speed = 1.0;
        const step = Math.min(dist, speed);
        nextX = Number((tracker.x + (dx / dist) * step).toFixed(2));
        nextZ = Number((tracker.z + (dz / dist) * step).toFixed(2));
      }
    }

    return {
      ...tracker,
      x: nextX,
      z: nextZ,
      targetNodeId: nextTarget,
      mode,
      lastMovedAt: now,
      alertLevel: nextAlertLevel,
      lastAlertAt: nextAlertAt,
    };
  });

  return { trackers: stepped, huntingWarningName, alertEvent, ambushMercId };
}
