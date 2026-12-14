import { GameState, OrderBranchType, SkillElement } from '../types/game';

export interface OrderClueRequirement {
  id: string;
  label: string;
  check: (state: GameState) => boolean;
}

export interface OrderNodeDef {
  id: string;
  branch: OrderBranchType;
  slotIndex: number; // 1-based within branch
  maskedName: string;
  revealedName: string;
  title: string;
  regionLabel: string;
  continentNum: number; // 1..8
  element: SkillElement | 'Chaos';
  recommendedCp?: number;
  bossPortraitId?: string;
  parentGodId?: string; // For Harbingers -> Chaos God link
  clusterIndex?: 1 | 2 | 3; // 3 clusters of 4 Harbingers
  playableInCh1: boolean;
  mapTargetId?: string;
  isStoryRevealed?: (state: GameState) => boolean;
  huntActionKind?: 'frostcrown' | 'solstice' | 'harbinger_water' | 'malakor_envoy';
  loreMasked: string;
  loreRevealed: string;
  clues: OrderClueRequirement[];
  isDefeated: (state: GameState) => boolean;
}

export const CHAOS_GOD_NODES: OrderNodeDef[] = [
  {
    id: 'god_nyxor',
    branch: 'chaos_god',
    slotIndex: 1,
    maskedName: 'Chaos God I · ???',
    revealedName: 'Nyxor',
    title: 'Weaver of the Abyssal Veil',
    regionLabel: 'Cosmic Apex · Astralis',
    continentNum: 8,
    element: 'Chaos',
    playableInCh1: false,
    mapTargetId: 'water',
    isStoryRevealed: (s) => s.reclaimedContinents.includes('water'),
    loreMasked:
      'A primordial architect lurking above the Demon King. Unmask Harbingers I–IV beside the mechanism to pierce its veil.',
    loreRevealed:
      'Governs deception across Pelagos and the western seas, whispering false prophecies to the Demon King’s Generals.',
    clues: [
      {
        id: 'clue_nyxor_1',
        label: 'Unmask Thalassa, Harbinger I',
        check: (s) =>
          s.reclaimedContinents.includes('water') ||
          (s.revealedOrderNodes ?? []).includes('harb_thalassa') ||
          (s.discoveredLore ?? []).includes('glass_tide_cathedral'),
      },
      {
        id: 'clue_nyxor_2',
        label: 'Unmask Malakor, Rift-Mask Envoy',
        check: (s) =>
          (s.defeatedOrderNodes ?? []).includes('harb_malakor') ||
          (s.revealedOrderNodes ?? []).includes('harb_malakor'),
      },
      {
        id: 'clue_nyxor_3',
        label: 'Reclaim Pelagos (Continent I)',
        check: (s) => s.reclaimedContinents.includes('water'),
      },
    ],
    isDefeated: (s) => (s.defeatedOrderNodes ?? []).includes('god_nyxor'),
  },
  {
    id: 'god_aetherion',
    branch: 'chaos_god',
    slotIndex: 2,
    maskedName: 'Chaos God II · ???',
    revealedName: 'Aetherion',
    title: 'Architect of Ruin',
    regionLabel: 'Cosmic Apex · Astralis',
    continentNum: 8,
    element: 'Chaos',
    playableInCh1: false,
    mapTargetId: 'chaos',
    isStoryRevealed: (s) => s.reclaimedContinents.length >= 4,
    loreMasked:
      'Pulls the strings behind the Demon King’s elemental conquests. Requires Harbingers V–VIII from Astralis’ central continents.',
    loreRevealed:
      'Forged the obsidian shards used to bind Darkness Generals across central Astralis.',
    clues: [
      {
        id: 'clue_aeth_1',
        label: 'Reveal 2 Darkness Generals',
        check: (s) =>
          Number(s.liberatedNodes.includes('solstice_harbor')) +
            Number(s.frostspireNormalCleared || s.liberatedNodes.includes('frostcrown_spire')) >=
          2,
      },
      {
        id: 'clue_aeth_2',
        label: 'Unveil Harbingers V–VIII (Continents II–V)',
        check: (s) => (s.revealedOrderNodes ?? []).includes('god_aetherion'),
      },
    ],
    isDefeated: (s) => (s.defeatedOrderNodes ?? []).includes('god_aetherion'),
  },
  {
    id: 'god_khaos_vorn',
    branch: 'chaos_god',
    slotIndex: 3,
    maskedName: 'Chaos God III · ???',
    revealedName: 'Khaos-Vorn',
    title: 'Maw of Entropy',
    regionLabel: 'Hidden Eclipse Spire · Astralis',
    continentNum: 8,
    element: 'Chaos',
    playableInCh1: false,
    mapTargetId: 'chaos',
    isStoryRevealed: (s) => s.reclaimedContinents.length >= 7,
    loreMasked:
      'Sits at the highest shadow throne above Darkness itself. Bound to Harbingers IX–XII.',
    loreRevealed:
      'Consumes fallen worlds to feed the Eclipse; awaits beyond the 8th Continent of Astralis.',
    clues: [
      {
        id: 'clue_kv_1',
        label: 'Defeat Obsidian Eclipse Citadel HQ',
        check: (s) =>
          (s.raidSuppressionUntil?.darkness ?? 0) > 0 ||
          s.completedContracts.includes('contract_eclipse_hq'),
      },
      {
        id: 'clue_kv_2',
        label: 'Reclaim all 8 Continents of Astralis',
        check: (s) => s.reclaimedContinents.length >= 8,
      },
    ],
    isDefeated: (s) => (s.defeatedOrderNodes ?? []).includes('god_khaos_vorn'),
  },
];

export const DEMON_KING_NODE: OrderNodeDef = {
  id: 'demon_king_sovereign',
  branch: 'demon_king',
  slotIndex: 1,
  maskedName: 'The Demon King · ???',
  revealedName: 'The Demon King',
  title: 'Sovereign of Darkness',
  regionLabel: 'Obsidian Throne · Astralis',
  continentNum: 8,
  element: 'Void',
  recommendedCp: 48000,
  playableInCh1: false,
  mapTargetId: 'chaos',
  isStoryRevealed: (s) => s.reclaimedContinents.length >= 7,
  loreMasked:
    'Supreme commander of the 8 Generals of Darkness. Gather clues across Astralis’ 8 continents—yet whispers suggest three Chaos Gods whisper above his crown.',
  loreRevealed:
    'Supreme warlord commanding the 8 Generals of Darkness across Astralis—unwittingly steered from above by Nyxor, Aetherion, and Khaos-Vorn.',
  clues: [
    {
      id: 'clue_dk_1',
      label: 'Expose General Valkor (Frostcrown Spire)',
      check: (s) =>
        Boolean(s.frostspireNormalCleared) ||
        s.liberatedNodes.includes('frostcrown_spire') ||
        (s.revealedOrderNodes ?? []).includes('gen_valkor'),
    },
    {
      id: 'clue_dk_2',
      label: 'Expose General Pyra (Solstice Harbor)',
      check: (s) =>
        s.liberatedNodes.includes('solstice_harbor') ||
        (s.revealedOrderNodes ?? []).includes('gen_pyra'),
    },
    {
      id: 'clue_dk_3',
      label: 'Expose Generals III–VIII across Astralis',
      check: (s) => s.reclaimedContinents.length >= 8,
    },
  ],
  isDefeated: (s) => (s.defeatedOrderNodes ?? []).includes('demon_king_sovereign'),
};

export const DARKNESS_GENERAL_NODES: OrderNodeDef[] = [
  {
    id: 'gen_valkor',
    branch: 'darkness_general',
    slotIndex: 1,
    maskedName: 'Darkness General I · ???',
    revealedName: 'Valkor',
    title: 'General of Void & Frost',
    regionLabel: 'Pelagos (Continent 1) · Frostcrown Spire',
    continentNum: 1,
    element: 'Void',
    recommendedCp: 5000,
    bossPortraitId: 'frostcrown_spire',
    playableInCh1: true,
    mapTargetId: 'frostcrown_spire',
    isStoryRevealed: (s) =>
      (s.highestStage ?? 1) >= 21 ||
      s.liberatedNodes.includes('shellcove') ||
      s.liberatedNodes.includes('tidehollow') ||
      s.liberatedNodes.includes('frostveil_outpost') ||
      s.clearedOutposts.includes('outpost_rimeblight') ||
      Boolean(s.frostspireNormalCleared) ||
      s.liberatedNodes.includes('frostcrown_spire'),
    huntActionKind: 'frostcrown',
    loreMasked:
      'Commands the frozen northern bastion of Pelagos. Clear Rimeblight Outpost or Frostveil to trace his identity.',
    loreRevealed:
      'First of the 8 Darkness Generals—sealed Frostcrown Spire with abyssal rime while answering to an unseen Chaos tether.',
    clues: [
      {
        id: 'clue_valkor_1',
        label: 'Liberate Frostveil Outpost (Pelagos VII)',
        check: (s) =>
          s.liberatedNodes.includes('frostveil_outpost') || s.reclaimedContinents.includes('water'),
      },
      {
        id: 'clue_valkor_2',
        label: 'Purge Rimeblight Outpost',
        check: (s) =>
          s.clearedOutposts.includes('outpost_rimeblight') ||
          Boolean(s.frostspireNormalCleared),
      },
      {
        id: 'clue_valkor_3',
        label: 'Ascend Frostcrown Spire',
        check: (s) =>
          Boolean(s.frostspireNormalCleared) ||
          s.liberatedNodes.includes('frostcrown_spire') ||
          (s.revealedOrderNodes ?? []).includes('gen_valkor'),
      },
    ],
    isDefeated: (s) =>
      Boolean(s.frostspireNormalCleared) ||
      s.liberatedNodes.includes('frostcrown_spire') ||
      (s.defeatedOrderNodes ?? []).includes('gen_valkor'),
  },
  {
    id: 'gen_pyra',
    branch: 'darkness_general',
    slotIndex: 2,
    maskedName: 'Darkness General II · ???',
    revealedName: 'Pyra',
    title: 'Cinder Warlord',
    regionLabel: 'Pelagos (Continent 1) · Solstice Harbor',
    continentNum: 1,
    element: 'Ash',
    recommendedCp: 32000,
    bossPortraitId: 'solstice_harbor',
    playableInCh1: true,
    mapTargetId: 'solstice_harbor',
    isStoryRevealed: (s) =>
      (s.highestStage ?? 1) >= 41 ||
      s.liberatedNodes.includes('lumenbrook') ||
      s.liberatedNodes.includes('amberfin_pier') ||
      s.liberatedNodes.includes('saltwind_reach') ||
      s.clearedOutposts.includes('outpost_gloomwake') ||
      s.liberatedNodes.includes('solstice_harbor'),
    huntActionKind: 'solstice',
    loreMasked:
      'Seized Pelagos’ eastern arsenal port. Raid Gloomwake Bastion or reach Amberfin Pier to uncover her banner.',
    loreRevealed:
      'Second of the 8 Darkness Generals—forged an ash-iron blockade at Solstice Harbor to starve Valenport’s trade fleets.',
    clues: [
      {
        id: 'clue_pyra_1',
        label: 'Liberate Amberfin Pier or Saltwind Reach',
        check: (s) =>
          s.liberatedNodes.includes('amberfin_pier') ||
          s.liberatedNodes.includes('saltwind_reach') ||
          s.reclaimedContinents.includes('water'),
      },
      {
        id: 'clue_pyra_2',
        label: 'Purge Gloomwake Bastion',
        check: (s) =>
          s.clearedOutposts.includes('outpost_gloomwake') ||
          s.liberatedNodes.includes('solstice_harbor'),
      },
      {
        id: 'clue_pyra_3',
        label: 'Breach Solstice Harbor (Pelagos XIII)',
        check: (s) =>
          s.liberatedNodes.includes('solstice_harbor') ||
          (s.revealedOrderNodes ?? []).includes('gen_pyra'),
      },
    ],
    isDefeated: (s) =>
      s.liberatedNodes.includes('solstice_harbor') ||
      s.reclaimedContinents.includes('water') ||
      (s.defeatedOrderNodes ?? []).includes('gen_pyra'),
  },
  {
    id: 'gen_3',
    branch: 'darkness_general',
    slotIndex: 3,
    maskedName: 'Darkness General III · ???',
    revealedName: 'General III',
    title: 'Warden of Continent II',
    regionLabel: 'Continent 2 of Astralis (Locked)',
    continentNum: 2,
    element: 'Ash',
    playableInCh1: false,
    isStoryRevealed: (s) => s.reclaimedContinents.length >= 1,
    loreMasked: 'Commands the volcanic Bastions beyond Pelagos. Unlocks in Chapter 2.',
    loreRevealed: 'Unlocks in Chapter 2.',
    clues: [
      {
        id: 'clue_gen3_1',
        label: 'Reclaim Pelagos to chart Continent II',
        check: (s) => s.reclaimedContinents.includes('water'),
      },
    ],
    isDefeated: (s) => (s.defeatedOrderNodes ?? []).includes('gen_3'),
  },
  {
    id: 'gen_4',
    branch: 'darkness_general',
    slotIndex: 4,
    maskedName: 'Darkness General IV · ???',
    revealedName: 'General IV',
    title: 'Warden of Continent III',
    regionLabel: 'Continent 3 of Astralis (Locked)',
    continentNum: 3,
    element: 'Blight',
    playableInCh1: false,
    loreMasked: 'Holds the sunken mire-citadels of Astralis’ third realm.',
    loreRevealed: 'Unlocks in Chapter 3.',
    clues: [
      {
        id: 'clue_gen4_1',
        label: 'Advance past Continent II',
        check: (s) => (s.defeatedOrderNodes ?? []).includes('gen_4'),
      },
    ],
    isDefeated: (s) => (s.defeatedOrderNodes ?? []).includes('gen_4'),
  },
  {
    id: 'gen_5',
    branch: 'darkness_general',
    slotIndex: 5,
    maskedName: 'Darkness General V · ???',
    revealedName: 'General V',
    title: 'Warden of Continent IV',
    regionLabel: 'Continent 4 of Astralis (Locked)',
    continentNum: 4,
    element: 'Shadow',
    playableInCh1: false,
    loreMasked: 'Rules the tempest peaks of Astralis’ fourth continent.',
    loreRevealed: 'Unlocks in Chapter 4.',
    clues: [
      {
        id: 'clue_gen5_1',
        label: 'Advance past Continent III',
        check: (s) => (s.defeatedOrderNodes ?? []).includes('gen_5'),
      },
    ],
    isDefeated: (s) => (s.defeatedOrderNodes ?? []).includes('gen_5'),
  },
  {
    id: 'gen_6',
    branch: 'darkness_general',
    slotIndex: 6,
    maskedName: 'Darkness General VI · ???',
    revealedName: 'General VI',
    title: 'Warden of Continent V',
    regionLabel: 'Continent 5 of Astralis (Locked)',
    continentNum: 5,
    element: 'Shadow',
    playableInCh1: false,
    loreMasked: 'Governs the thorn-shrouded catacombs of Continent V.',
    loreRevealed: 'Unlocks in Chapter 5.',
    clues: [
      {
        id: 'clue_gen6_1',
        label: 'Advance past Continent IV',
        check: (s) => (s.defeatedOrderNodes ?? []).includes('gen_6'),
      },
    ],
    isDefeated: (s) => (s.defeatedOrderNodes ?? []).includes('gen_6'),
  },
  {
    id: 'gen_7',
    branch: 'darkness_general',
    slotIndex: 7,
    maskedName: 'Darkness General VII · ???',
    revealedName: 'General VII',
    title: 'Warden of Continent VI',
    regionLabel: 'Continent 6 of Astralis (Locked)',
    continentNum: 6,
    element: 'Void',
    playableInCh1: false,
    loreMasked: 'Directs the iron legions of Astralis’ sixth realm.',
    loreRevealed: 'Unlocks in Chapter 6.',
    clues: [
      {
        id: 'clue_gen7_1',
        label: 'Advance past Continent V',
        check: (s) => (s.defeatedOrderNodes ?? []).includes('gen_7'),
      },
    ],
    isDefeated: (s) => (s.defeatedOrderNodes ?? []).includes('gen_7'),
  },
  {
    id: 'gen_8',
    branch: 'darkness_general',
    slotIndex: 8,
    maskedName: 'Darkness General VIII · ???',
    revealedName: 'General VIII',
    title: 'Warden of Continents VII–VIII',
    regionLabel: 'Continent 7–8 of Astralis (Locked)',
    continentNum: 7,
    element: 'Void',
    playableInCh1: false,
    loreMasked: 'Personal shield-marshal guarding the Demon King’s outer gates.',
    loreRevealed: 'Unlocks in Chapter 7.',
    clues: [
      {
        id: 'clue_gen8_1',
        label: 'Advance past Continent VI',
        check: (s) => (s.defeatedOrderNodes ?? []).includes('gen_8'),
      },
    ],
    isDefeated: (s) => (s.defeatedOrderNodes ?? []).includes('gen_8'),
  },
];

export const CHAOS_HARBINGER_NODES: OrderNodeDef[] = [
  // Cluster 1 -> Nyxor (Harbingers 1–4)
  {
    id: 'harb_thalassa',
    branch: 'chaos_harbinger',
    slotIndex: 1,
    clusterIndex: 1,
    parentGodId: 'god_nyxor',
    maskedName: 'Harbinger I · ???',
    revealedName: 'Thalassa',
    title: 'The Drowned Siren',
    regionLabel: 'Pelagos · Maritime Dominion',
    continentNum: 1,
    element: 'Water',
    recommendedCp: 40000,
    bossPortraitId: 'water',
    playableInCh1: true,
    mapTargetId: 'water',
    isStoryRevealed: (s) =>
      (s.highestStage ?? 1) >= 47 ||
      s.liberatedNodes.includes('saltwind_reach') ||
      s.liberatedNodes.includes('solstice_harbor') ||
      s.reclaimedContinents.includes('water'),
    huntActionKind: 'harbinger_water',
    loreMasked:
      'Sovereign Tide Harbinger of Pelagos, corrupted from above. Explore Glass-Tide Cathedral or awaken shrines to locate her.',
    loreRevealed:
      'Driven to abyssal fury by Chaos God Nyxor’s tether, Thalassa binds the storms around Pelagos until defeated in battle.',
    clues: [
      {
        id: 'clue_thal_1',
        label: 'Explore Glass-Tide Cathedral Lore',
        check: (s) =>
          (s.discoveredLore ?? []).includes('glass_tide_cathedral') ||
          (s.cathedralHighestFloor ?? 0) >= 5,
      },
      {
        id: 'clue_thal_2',
        label: 'Awaken at least 1 Ancient Tide Shrine',
        check: (s) => (s.activatedShrines ?? []).length >= 1,
      },
      {
        id: 'clue_thal_3',
        label: 'Defeat Pelagos Continent Boss',
        check: (s) =>
          s.reclaimedContinents.includes('water') ||
          (s.revealedOrderNodes ?? []).includes('harb_thalassa'),
      },
    ],
    isDefeated: (s) =>
      s.reclaimedContinents.includes('water') ||
      (s.defeatedOrderNodes ?? []).includes('harb_thalassa'),
  },
  {
    id: 'harb_malakor',
    branch: 'chaos_harbinger',
    slotIndex: 2,
    clusterIndex: 1,
    parentGodId: 'god_nyxor',
    maskedName: 'Harbinger II · ???',
    revealedName: 'Malakor',
    title: 'Rift-Mask Envoy',
    regionLabel: 'Pelagos · Rift Intrusion',
    continentNum: 1,
    element: 'Chaos',
    recommendedCp: 16500,
    playableInCh1: true,
    mapTargetId: 'megacamp_eclipse',
    isStoryRevealed: (s) =>
      (s.highestStage ?? 1) >= 27 ||
      s.liberatedNodes.includes('reef_trade_city') ||
      (s.clearedOutposts ?? []).length >= 2 ||
      (s.cathedralHighestFloor ?? 0) >= 10,
    huntActionKind: 'malakor_envoy',
    loreMasked:
      'A masked Chaos envoy covertly feeding Darkness Generals across Pelagos. Clear 2 Pelagos outposts or defeat 3 Mercenaries for clues.',
    loreRevealed:
      'Slipping through astral rifts in Pelagos, Malakor supplies Void artifacts to General Valkor and intercepts bounty hunters.',
    clues: [
      {
        id: 'clue_mal_1',
        label: 'Purge 2 Pelagos Outposts',
        check: (s) => (s.clearedOutposts ?? []).length >= 2,
      },
      {
        id: 'clue_mal_2',
        label: 'Defeat 3 Copper Seal Mercenaries',
        check: (s) => (s.defeatedMercenaries ?? []).length >= 3,
      },
      {
        id: 'clue_mal_3',
        label: 'Reach Cathedral Floor 10',
        check: (s) =>
          (s.cathedralHighestFloor ?? 0) >= 10 ||
          (s.revealedOrderNodes ?? []).includes('harb_malakor'),
      },
    ],
    isDefeated: (s) => (s.defeatedOrderNodes ?? []).includes('harb_malakor'),
  },
  ...[3, 4].map((num): OrderNodeDef => ({
    id: `harb_${num}`,
    branch: 'chaos_harbinger',
    slotIndex: num,
    clusterIndex: 1,
    parentGodId: 'god_nyxor',
    maskedName: `Harbinger ${['III', 'IV'][num - 3]} · ???`,
    revealedName: `Harbinger ${num}`,
    title: 'Veiled Nyxor Seal',
    regionLabel: `Continent ${num - 1} of Astralis (Locked)`,
    continentNum: num - 1,
    element: 'Chaos',
    playableInCh1: false,
    loreMasked: 'Sealed Chaos Harbinger tied to Nyxor across Astralis.',
    loreRevealed: 'Unlocks in upcoming Astralis continents.',
    clues: [
      {
        id: `clue_h${num}`,
        label: `Unlock Continent ${num - 1} of Astralis`,
        check: (s) => (s.defeatedOrderNodes ?? []).includes(`harb_${num}`),
      },
    ],
    isDefeated: (s) => (s.defeatedOrderNodes ?? []).includes(`harb_${num}`),
  })),

  // Cluster 2 -> Aetherion (Harbingers 5–8)
  ...[5, 6, 7, 8].map((num): OrderNodeDef => ({
    id: `harb_${num}`,
    branch: 'chaos_harbinger',
    slotIndex: num,
    clusterIndex: 2,
    parentGodId: 'god_aetherion',
    maskedName: `Harbinger ${['V', 'VI', 'VII', 'VIII'][num - 5]} · ???`,
    revealedName: `Harbinger ${num}`,
    title: 'Veiled Aetherion Seal',
    regionLabel: `Continent ${Math.min(8, num - 2)} of Astralis (Locked)`,
    continentNum: Math.min(8, num - 2),
    element: 'Chaos',
    playableInCh1: false,
    loreMasked: 'Sealed Chaos Harbinger fueling Aetherion in central Astralis.',
    loreRevealed: 'Unlocks in upcoming Astralis continents.',
    clues: [
      {
        id: `clue_h${num}`,
        label: `Unlock Continent ${Math.min(8, num - 2)} of Astralis`,
        check: (s) => (s.defeatedOrderNodes ?? []).includes(`harb_${num}`),
      },
    ],
    isDefeated: (s) => (s.defeatedOrderNodes ?? []).includes(`harb_${num}`),
  })),

  // Cluster 3 -> Khaos-Vorn (Harbingers 9–12)
  ...[9, 10, 11, 12].map((num): OrderNodeDef => ({
    id: `harb_${num}`,
    branch: 'chaos_harbinger',
    slotIndex: num,
    clusterIndex: 3,
    parentGodId: 'god_khaos_vorn',
    maskedName: `Harbinger ${['IX', 'X', 'XI', 'XII'][num - 9]} · ???`,
    revealedName: `Harbinger ${num}`,
    title: 'Veiled Khaos-Vorn Seal',
    regionLabel: `Continent ${Math.min(8, num - 4)} of Astralis (Locked)`,
    continentNum: Math.min(8, num - 4),
    element: 'Chaos',
    playableInCh1: false,
    loreMasked: 'Apex Chaos Harbinger guarding Khaos-Vorn beyond the 8th Continent.',
    loreRevealed: 'Unlocks in endgame Astralis continents.',
    clues: [
      {
        id: `clue_h${num}`,
        label: `Unlock Continent ${Math.min(8, num - 4)} of Astralis`,
        check: (s) => (s.defeatedOrderNodes ?? []).includes(`harb_${num}`),
      },
    ],
    isDefeated: (s) => (s.defeatedOrderNodes ?? []).includes(`harb_${num}`),
  })),
];

export const ALL_ORDER_NODES: OrderNodeDef[] = [
  ...CHAOS_GOD_NODES,
  DEMON_KING_NODE,
  ...DARKNESS_GENERAL_NODES,
  ...CHAOS_HARBINGER_NODES,
];

export type OrderRevealStatus = 'veiled' | 'clues_found' | 'revealed' | 'defeated';

export function getOrderNodeProgress(node: OrderNodeDef, state: GameState): {
  status: OrderRevealStatus;
  cluesMet: number;
  cluesTotal: number;
  isUnmasked: boolean;
} {
  const defeated = node.isDefeated(state);
  const cluesMet = node.clues.filter((c) => c.check(state)).length;
  const cluesTotal = node.clues.length;
  const storyRevealed =
    Boolean(node.isStoryRevealed?.(state)) ||
    (!node.playableInCh1 &&
      node.branch !== 'chaos_god' &&
      node.branch !== 'demon_king' &&
      state.reclaimedContinents.length >= Math.max(1, node.continentNum - 1));
  const isUnmasked =
    defeated || storyRevealed || (node.playableInCh1 && cluesMet >= cluesTotal);

  const status: OrderRevealStatus = defeated
    ? 'defeated'
    : isUnmasked
    ? 'revealed'
    : cluesMet > 0
    ? 'clues_found'
    : 'veiled';

  return { status, cluesMet, cluesTotal, isUnmasked };
}
