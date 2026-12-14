import {
  ComputedStats,
  FamiliarDef,
  FamiliarSkillNodeDef,
  FamiliarSkillNodeId,
  GameState,
} from '../types/game';

/**
 * Familiar Skill Trees — Each Familiar has 6 interconnected nodes across 2 branches:
 * - Left Branch (Companion): boosts Familiar Assist power, Crit Rate, Crit DMG, and reduces cooldown.
 * - Right Branch (Hero Bond): directly boosts Hero offensive/defensive stats & Light Charge gain.
 * - Root & Capstone: empower BOTH the Familiar and the Hero.
 *
 * Non-active hatched Familiars also contribute 25% of their Hero Bond skill-tree bonuses
 * via passive Roster Resonance, giving players a reason to hatch & invest in multiple companions.
 */
export const FAMILIAR_SKILL_TREES: Record<string, FamiliarSkillNodeDef[]> = {
  lumihorn: [
    {
      id: 'root',
      name: 'Astral Attunement',
      branch: 'core',
      maxRank: 3,
      costDewBase: 2,
      costDewStep: 1,
      summary: 'Familiar Assist +12% DMG & +2 Light · Hero +3% ATK & +3% SPD per rank',
      famPowerPctPerRank: 12,
      famBonusLightPerRank: 2,
      heroAtkPctPerRank: 3,
      heroSpdPctPerRank: 3,
    },
    {
      id: 'fam_1',
      name: 'Prism Pulse',
      branch: 'familiar',
      maxRank: 3,
      requires: [{ nodeId: 'root', minRank: 1 }],
      costDewBase: 3,
      costDewStep: 2,
      summary: 'Familiar Assist +18% DMG & +7% Familiar Crit Rate per rank',
      famPowerPctPerRank: 18,
      famCritRatePerRank: 7,
    },
    {
      id: 'fam_2',
      name: 'Starlight Resonance',
      branch: 'familiar',
      maxRank: 2,
      requires: [{ nodeId: 'fam_1', minRank: 1 }],
      costDewBase: 4,
      costDewStep: 3,
      costFruitBase: 1,
      costFruitStep: 1,
      summary: '+25% Familiar Crit DMG & +3 Assist Light Charge per rank (Max: -1 Assist Turn)',
      famCritDmgPerRank: 25,
      famBonusLightPerRank: 3,
      famCooldownReduceAtMax: 1,
    },
    {
      id: 'hero_1',
      name: 'Twilight Conduit',
      branch: 'hero',
      maxRank: 3,
      requires: [{ nodeId: 'root', minRank: 1 }],
      costDewBase: 3,
      costDewStep: 2,
      summary: 'Hero +4% ATK & +6% Light Charge Gain per rank',
      heroAtkPctPerRank: 4,
      heroLightGainPerRank: 6,
    },
    {
      id: 'hero_2',
      name: 'Moonlit Precision',
      branch: 'hero',
      maxRank: 3,
      requires: [{ nodeId: 'hero_1', minRank: 1 }],
      costDewBase: 4,
      costDewStep: 2,
      costFruitBase: 1,
      costFruitStep: 1,
      summary: 'Hero +3% Crit Rate & +8% Crit DMG per rank',
      heroCritRatePerRank: 3,
      heroCritDmgPerRank: 8,
    },
    {
      id: 'capstone',
      name: 'Synchronized Eclipse',
      branch: 'capstone',
      maxRank: 2,
      requires: [
        { nodeId: 'fam_2', minRank: 1 },
        { nodeId: 'hero_2', minRank: 1 },
      ],
      costDewBase: 6,
      costDewStep: 4,
      costFruitBase: 2,
      costFruitStep: 2,
      costShardsBase: 5,
      summary: 'Familiar +25% Assist DMG · Hero +4% All Stats (ATK/DEF/HP/SPD) per rank',
      famPowerPctPerRank: 25,
      heroAtkPctPerRank: 4,
      heroDefPctPerRank: 4,
      heroHpPctPerRank: 4,
      heroSpdPctPerRank: 4,
    },
  ],

  emberkit: [
    {
      id: 'root',
      name: 'Kindled Fang',
      branch: 'core',
      maxRank: 3,
      costDewBase: 2,
      costDewStep: 1,
      summary: 'Familiar Assist +14% DMG · Hero +4% ATK & +2% Crit Rate per rank',
      famPowerPctPerRank: 14,
      heroAtkPctPerRank: 4,
      heroCritRatePerRank: 2,
    },
    {
      id: 'fam_1',
      name: 'Wildfire Claw',
      branch: 'familiar',
      maxRank: 3,
      requires: [{ nodeId: 'root', minRank: 1 }],
      costDewBase: 3,
      costDewStep: 2,
      summary: 'Familiar Assist +20% DMG & +8% Familiar Crit Rate per rank',
      famPowerPctPerRank: 20,
      famCritRatePerRank: 8,
    },
    {
      id: 'fam_2',
      name: 'Solar Blitz',
      branch: 'familiar',
      maxRank: 2,
      requires: [{ nodeId: 'fam_1', minRank: 1 }],
      costDewBase: 4,
      costDewStep: 3,
      costFruitBase: 1,
      costFruitStep: 1,
      summary: '+30% Familiar Crit DMG per rank (Max: -1 Assist Turn)',
      famCritDmgPerRank: 30,
      famCooldownReduceAtMax: 1,
    },
    {
      id: 'hero_1',
      name: 'Blazing Pact',
      branch: 'hero',
      maxRank: 3,
      requires: [{ nodeId: 'root', minRank: 1 }],
      costDewBase: 3,
      costDewStep: 2,
      summary: 'Hero +5% ATK & +10% Crit DMG per rank',
      heroAtkPctPerRank: 5,
      heroCritDmgPerRank: 10,
    },
    {
      id: 'hero_2',
      name: 'Scorched Tempo',
      branch: 'hero',
      maxRank: 3,
      requires: [{ nodeId: 'hero_1', minRank: 1 }],
      costDewBase: 4,
      costDewStep: 2,
      costFruitBase: 1,
      costFruitStep: 1,
      summary: 'Hero +3% Crit Rate & +4% SPD per rank',
      heroCritRatePerRank: 3,
      heroSpdPctPerRank: 4,
    },
    {
      id: 'capstone',
      name: 'Sunflare Synchronization',
      branch: 'capstone',
      maxRank: 2,
      requires: [
        { nodeId: 'fam_2', minRank: 1 },
        { nodeId: 'hero_2', minRank: 1 },
      ],
      costDewBase: 6,
      costDewStep: 4,
      costFruitBase: 2,
      costFruitStep: 2,
      costShardsBase: 5,
      summary: 'Familiar +30% Assist DMG · Hero +5% ATK, +4% DEF/HP & +8% Crit DMG per rank',
      famPowerPctPerRank: 30,
      heroAtkPctPerRank: 5,
      heroDefPctPerRank: 4,
      heroHpPctPerRank: 4,
      heroCritDmgPerRank: 8,
    },
  ],

  mossbear: [
    {
      id: 'root',
      name: 'Earthen Fur',
      branch: 'core',
      maxRank: 3,
      costDewBase: 2,
      costDewStep: 1,
      summary: 'Familiar Assist +12% DMG & +2% Heal · Hero +4% DEF & +4% Max HP per rank',
      famPowerPctPerRank: 12,
      famBonusHealPctPerRank: 2,
      heroDefPctPerRank: 4,
      heroHpPctPerRank: 4,
    },
    {
      id: 'fam_1',
      name: 'Bramble Slam',
      branch: 'familiar',
      maxRank: 3,
      requires: [{ nodeId: 'root', minRank: 1 }],
      costDewBase: 3,
      costDewStep: 2,
      summary: 'Familiar Assist +18% DMG & +2% Hero Heal per rank',
      famPowerPctPerRank: 18,
      famBonusHealPctPerRank: 2,
    },
    {
      id: 'fam_2',
      name: 'Verdant Shelter',
      branch: 'familiar',
      maxRank: 2,
      requires: [{ nodeId: 'fam_1', minRank: 1 }],
      costDewBase: 4,
      costDewStep: 3,
      costFruitBase: 1,
      costFruitStep: 1,
      summary: '+25% Familiar Crit DMG & +3% Hero Heal per rank (Max: -1 Assist Turn)',
      famCritDmgPerRank: 25,
      famBonusHealPctPerRank: 3,
      famCooldownReduceAtMax: 1,
    },
    {
      id: 'hero_1',
      name: 'Bulwark Bond',
      branch: 'hero',
      maxRank: 3,
      requires: [{ nodeId: 'root', minRank: 1 }],
      costDewBase: 3,
      costDewStep: 2,
      summary: 'Hero +6% DEF & +5% Max HP per rank',
      heroDefPctPerRank: 6,
      heroHpPctPerRank: 5,
    },
    {
      id: 'hero_2',
      name: 'Living Root',
      branch: 'hero',
      maxRank: 3,
      requires: [{ nodeId: 'hero_1', minRank: 1 }],
      costDewBase: 4,
      costDewStep: 2,
      costFruitBase: 1,
      costFruitStep: 1,
      summary: 'Hero +3% ATK & +5% Light Charge Gain per rank',
      heroAtkPctPerRank: 3,
      heroLightGainPerRank: 5,
    },
    {
      id: 'capstone',
      name: 'Grove Bastion',
      branch: 'capstone',
      maxRank: 2,
      requires: [
        { nodeId: 'fam_2', minRank: 1 },
        { nodeId: 'hero_2', minRank: 1 },
      ],
      costDewBase: 6,
      costDewStep: 4,
      costFruitBase: 2,
      costFruitStep: 2,
      costShardsBase: 5,
      summary: 'Familiar +22% DMG & +3% Heal · Hero +4% All Stats per rank',
      famPowerPctPerRank: 22,
      famBonusHealPctPerRank: 3,
      heroAtkPctPerRank: 4,
      heroDefPctPerRank: 4,
      heroHpPctPerRank: 4,
      heroSpdPctPerRank: 4,
    },
  ],

  zephyrowl: [
    {
      id: 'root',
      name: 'Gale Feather',
      branch: 'core',
      maxRank: 3,
      costDewBase: 2,
      costDewStep: 1,
      summary: 'Familiar Assist +12% DMG & +2 Light · Hero +5% SPD & +2% ATK per rank',
      famPowerPctPerRank: 12,
      famBonusLightPerRank: 2,
      heroSpdPctPerRank: 5,
      heroAtkPctPerRank: 2,
    },
    {
      id: 'fam_1',
      name: 'Tempest Swoop',
      branch: 'familiar',
      maxRank: 3,
      requires: [{ nodeId: 'root', minRank: 1 }],
      costDewBase: 3,
      costDewStep: 2,
      summary: 'Familiar Assist +18% AoE DMG & +7% Familiar Crit Rate per rank',
      famPowerPctPerRank: 18,
      famCritRatePerRank: 7,
    },
    {
      id: 'fam_2',
      name: 'Cyclone Cadence',
      branch: 'familiar',
      maxRank: 2,
      requires: [{ nodeId: 'fam_1', minRank: 1 }],
      costDewBase: 4,
      costDewStep: 3,
      costFruitBase: 1,
      costFruitStep: 1,
      summary: '+25% Familiar Crit DMG & +3 Assist Light Charge per rank (Max: -1 Assist Turn)',
      famCritDmgPerRank: 25,
      famBonusLightPerRank: 3,
      famCooldownReduceAtMax: 1,
    },
    {
      id: 'hero_1',
      name: 'Tailwind Stride',
      branch: 'hero',
      maxRank: 3,
      requires: [{ nodeId: 'root', minRank: 1 }],
      costDewBase: 3,
      costDewStep: 2,
      summary: 'Hero +6% SPD & +4% Light Charge Gain per rank',
      heroSpdPctPerRank: 6,
      heroLightGainPerRank: 4,
    },
    {
      id: 'hero_2',
      name: 'Keen Talons',
      branch: 'hero',
      maxRank: 3,
      requires: [{ nodeId: 'hero_1', minRank: 1 }],
      costDewBase: 4,
      costDewStep: 2,
      costFruitBase: 1,
      costFruitStep: 1,
      summary: 'Hero +4% ATK & +8% Crit DMG per rank',
      heroAtkPctPerRank: 4,
      heroCritDmgPerRank: 8,
    },
    {
      id: 'capstone',
      name: 'Skycrest Covenant',
      branch: 'capstone',
      maxRank: 2,
      requires: [
        { nodeId: 'fam_2', minRank: 1 },
        { nodeId: 'hero_2', minRank: 1 },
      ],
      costDewBase: 6,
      costDewStep: 4,
      costFruitBase: 2,
      costFruitStep: 2,
      costShardsBase: 5,
      summary: 'Familiar +25% AoE DMG · Hero +4% All Stats & +3% Crit Rate per rank',
      famPowerPctPerRank: 25,
      heroAtkPctPerRank: 4,
      heroDefPctPerRank: 4,
      heroHpPctPerRank: 4,
      heroSpdPctPerRank: 4,
      heroCritRatePerRank: 3,
    },
  ],
};

export function getFamiliarSkillTree(familiarId: string): FamiliarSkillNodeDef[] {
  return FAMILIAR_SKILL_TREES[familiarId] ?? FAMILIAR_SKILL_TREES.lumihorn;
}

export function getFamiliarNodeRank(
  trees: GameState['familiarSkillTrees'] | undefined,
  familiarId: string,
  nodeId: FamiliarSkillNodeId
): number {
  return Math.max(0, trees?.[familiarId]?.[nodeId] ?? 0);
}

export function isFamiliarNodeUnlocked(
  familiarId: string,
  nodeDef: FamiliarSkillNodeDef,
  trees: GameState['familiarSkillTrees'] | undefined
): boolean {
  if (!nodeDef.requires || nodeDef.requires.length === 0) return true;
  return nodeDef.requires.every(
    (req) => getFamiliarNodeRank(trees, familiarId, req.nodeId) >= req.minRank
  );
}

export function getFamiliarSkillCost(
  nodeDef: FamiliarSkillNodeDef,
  currentRank: number
): { spiritDew: number; soulFruit: number; starShards: number } {
  const rank = Math.max(0, Math.floor(currentRank));
  return {
    spiritDew: nodeDef.costDewBase + rank * nodeDef.costDewStep,
    soulFruit: nodeDef.costFruitBase
      ? nodeDef.costFruitBase + rank * (nodeDef.costFruitStep ?? 0)
      : 0,
    starShards: nodeDef.costShardsBase ? nodeDef.costShardsBase * (rank + 1) : 0,
  };
}

export function getFamiliarTrainCost(currentLevel: number): {
  gold: number;
  spiritDew: number;
} {
  const lv = Math.max(1, Math.floor(currentLevel));
  return {
    gold: 180 * lv,
    spiritDew: Math.max(1, Math.ceil(lv * 0.75)),
  };
}

export function isFamiliarMilestoneUnlocked(
  fam: FamiliarDef,
  state: Pick<GameState, 'familiarUnlocked' | 'highestStage' | 'liberatedNodes'>
): boolean {
  if (!state.familiarUnlocked && (state.highestStage ?? 1) < 18) return false;
  if (fam.unlockStage <= 18) return true;
  if ((state.highestStage ?? 1) >= fam.unlockStage) return true;
  if (fam.id === 'emberkit' && state.liberatedNodes.includes('tidehollow')) return true;
  if (fam.id === 'mossbear' && state.liberatedNodes.includes('reef_trade_city')) return true;
  if (fam.id === 'zephyrowl' && state.liberatedNodes.includes('stormbreak_pier')) return true;
  return false;
}

export interface FamiliarTreeSummary {
  famPowerPct: number;
  famCritRate: number;
  famCritDmg: number;
  famCooldownReduce: number;
  famBonusLight: number;
  famBonusHealPct: number;
  heroAtkPct: number;
  heroDefPct: number;
  heroHpPct: number;
  heroSpdPct: number;
  heroCritRate: number;
  heroCritDmg: number;
  heroLightGain: number;
}

export function summarizeFamiliarTree(
  familiarId: string,
  trees: GameState['familiarSkillTrees'] | undefined
): FamiliarTreeSummary {
  const nodes = getFamiliarSkillTree(familiarId);
  const out: FamiliarTreeSummary = {
    famPowerPct: 0,
    famCritRate: 0,
    famCritDmg: 0,
    famCooldownReduce: 0,
    famBonusLight: 0,
    famBonusHealPct: 0,
    heroAtkPct: 0,
    heroDefPct: 0,
    heroHpPct: 0,
    heroSpdPct: 0,
    heroCritRate: 0,
    heroCritDmg: 0,
    heroLightGain: 0,
  };

  nodes.forEach((node) => {
    const rank = Math.min(node.maxRank, getFamiliarNodeRank(trees, familiarId, node.id));
    if (rank <= 0) return;
    out.famPowerPct += (node.famPowerPctPerRank ?? 0) * rank;
    out.famCritRate += (node.famCritRatePerRank ?? 0) * rank;
    out.famCritDmg += (node.famCritDmgPerRank ?? 0) * rank;
    if (node.famCooldownReduceAtMax && rank >= node.maxRank) {
      out.famCooldownReduce += node.famCooldownReduceAtMax;
    }
    out.famBonusLight += (node.famBonusLightPerRank ?? 0) * rank;
    out.famBonusHealPct += (node.famBonusHealPctPerRank ?? 0) * rank;
    out.heroAtkPct += (node.heroAtkPctPerRank ?? 0) * rank;
    out.heroDefPct += (node.heroDefPctPerRank ?? 0) * rank;
    out.heroHpPct += (node.heroHpPctPerRank ?? 0) * rank;
    out.heroSpdPct += (node.heroSpdPctPerRank ?? 0) * rank;
    out.heroCritRate += (node.heroCritRatePerRank ?? 0) * rank;
    out.heroCritDmg += (node.heroCritDmgPerRank ?? 0) * rank;
    out.heroLightGain += (node.heroLightGainPerRank ?? 0) * rank;
  });

  return out;
}

export interface ComputedFamiliarHeroBonuses {
  heroAtkPct: number;
  heroDefPct: number;
  heroHpPct: number;
  heroSpdPct: number;
  heroCritRate: number;
  heroCritDmg: number;
  heroLightGain: number;
  resonanceCount: number;
  activeTree: FamiliarTreeSummary;
}

export function computeFamiliarHeroBonuses(
  state: Pick<
    GameState,
    'familiarUnlocked' | 'activeFamiliarId' | 'ownedFamiliars' | 'familiarSkillTrees'
  >,
  familiars: FamiliarDef[]
): ComputedFamiliarHeroBonuses {
  const emptyTree = summarizeFamiliarTree('lumihorn', undefined);
  if (!state.familiarUnlocked) {
    return {
      heroAtkPct: 0,
      heroDefPct: 0,
      heroHpPct: 0,
      heroSpdPct: 0,
      heroCritRate: 0,
      heroCritDmg: 0,
      heroLightGain: 0,
      resonanceCount: 0,
      activeTree: emptyTree,
    };
  }

  const activeFam = state.activeFamiliarId
    ? familiars.find((f) => f.id === state.activeFamiliarId) ?? null
    : null;
  const activeLv = activeFam ? Math.max(1, state.ownedFamiliars[activeFam.id] ?? 1) : 0;
  const activeScale = activeFam ? 1 + (activeLv - 1) * 0.08 : 0;
  const activeTree = activeFam
    ? summarizeFamiliarTree(activeFam.id, state.familiarSkillTrees)
    : emptyTree;

  let heroAtkPct = activeFam ? activeFam.atkBonusPct * activeScale + activeTree.heroAtkPct : 0;
  let heroDefPct = activeFam ? activeFam.defBonusPct * activeScale + activeTree.heroDefPct : 0;
  let heroHpPct = activeFam ? activeFam.hpBonusPct * activeScale + activeTree.heroHpPct : 0;
  let heroSpdPct = activeFam ? activeFam.spdBonusPct * activeScale + activeTree.heroSpdPct : 0;
  let heroCritRate = activeFam
    ? activeFam.critBonusPct * activeScale * 0.5 + activeTree.heroCritRate
    : 0;
  let heroCritDmg = activeFam ? activeTree.heroCritDmg : 0;
  let heroLightGain = activeFam ? activeTree.heroLightGain : 0;

  // Passive Roster Resonance: benched hatched familiars share 25% of their Hero Bond skill tree bonuses
  let resonanceCount = 0;
  familiars.forEach((fam) => {
    if (fam.id === activeFam?.id) return;
    if ((state.ownedFamiliars[fam.id] ?? 0) <= 0) return;
    resonanceCount += 1;
    const t = summarizeFamiliarTree(fam.id, state.familiarSkillTrees);
    heroAtkPct += t.heroAtkPct * 0.25;
    heroDefPct += t.heroDefPct * 0.25;
    heroHpPct += t.heroHpPct * 0.25;
    heroSpdPct += t.heroSpdPct * 0.25;
    heroCritRate += t.heroCritRate * 0.25;
    heroCritDmg += t.heroCritDmg * 0.25;
    heroLightGain += t.heroLightGain * 0.25;
  });

  return {
    heroAtkPct: Number(heroAtkPct.toFixed(1)),
    heroDefPct: Number(heroDefPct.toFixed(1)),
    heroHpPct: Number(heroHpPct.toFixed(1)),
    heroSpdPct: Number(heroSpdPct.toFixed(1)),
    heroCritRate: Number(heroCritRate.toFixed(1)),
    heroCritDmg: Math.round(heroCritDmg),
    heroLightGain: Math.round(heroLightGain),
    resonanceCount,
    activeTree,
  };
}

export interface FamiliarCombatProfile {
  familiar: FamiliarDef;
  level: number;
  powerMult: number;
  cooldownTurns: number;
  effectiveAtkPct: number;
  effectiveAtk: number;
  critRate: number;
  critDmg: number;
  lightGain: number;
  healPct: number;
  tree: FamiliarTreeSummary;
}

export function getFamiliarCombatProfile(
  fam: FamiliarDef,
  level: number,
  trees: GameState['familiarSkillTrees'] | undefined,
  heroStats: Pick<ComputedStats, 'atk' | 'critRate' | 'critDmg'>
): FamiliarCombatProfile {
  const safeLv = Math.max(1, level);
  const tree = summarizeFamiliarTree(fam.id, trees);
  const levelScale = 1 + (safeLv - 1) * 0.08;
  const powerMult = levelScale * (1 + tree.famPowerPct / 100);
  const cooldownTurns = Math.max(1, fam.assistCooldownTurns - tree.famCooldownReduce);
  const effectiveAtkPct = Math.round(fam.assistAtkPct * powerMult);
  const effectiveAtk = Math.max(8, Math.round((heroStats.atk * effectiveAtkPct) / 100));
  const critRate = Math.min(85, Math.round(12 + fam.critBonusPct + tree.famCritRate));
  const critDmg = Math.round(145 + tree.famCritDmg);
  const lightGain = (fam.assistLightGain ?? 0) + tree.famBonusLight;
  const healPct = (fam.assistHealPct ?? 0) + tree.famBonusHealPct;

  return {
    familiar: fam,
    level: safeLv,
    powerMult,
    cooldownTurns,
    effectiveAtkPct,
    effectiveAtk,
    critRate,
    critDmg,
    lightGain,
    healPct,
    tree,
  };
}
