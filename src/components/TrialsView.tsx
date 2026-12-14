import React, { useState } from 'react';
import {
  ArrowLeft,
  Compass,
  Crown,
  FastForward,
  Flame,
  Hammer,
  KeyRound,
  Lock,
  Pickaxe,
  ShieldAlert,
  Sparkles,
  Swords,
  Trees,
} from 'lucide-react';
import { ComputedStats, GameState, StageDef } from '../types/game';
import {
  FROSTCROWN_HARD_STAGE,
  FROSTCROWN_TRIAL_STAGE,
  MAX_MATERIAL_SWEEPS_PER_DAY,
  PELAGOS_BOSS_TRIAL_STAGES,
  STONE_DUNGEON_STAGES,
  WOOD_DUNGEON_STAGES,
  getTodayDayKey,
} from '../data/gameData';
import { CATHEDRAL_KEY_MAX, regenCathedralKeys } from '../data/cathedralData';
import { formatCompact } from '../utils/format';
import { EnemyTierTag, MonsterSprite } from './GameArt';
import { ResourceSprite } from './ResourceArt';

interface TrialsViewProps {
  state: GameState;
  stats: ComputedStats;
  highestStage: number;
  onChallengeBoss: (stage: StageDef) => void;
  onSweepMaterialDungeon?: (stage: StageDef) => void;
  onOpenCathedral: () => void;
  onCraftFrostspireLegendary: () => void;
  onOpenWorldMap?: () => void;
  onChallengeHarbinger?: () => void;
}

type DirectorySection = 'directory' | 'gear' | 'materials' | 'bosses';

/** Crisp pixel-art backdrops matching the staggered Bento directory cards */
const PixelCardArt: React.FC<{
  scene: 'portal' | 'cathedral' | 'mapgate' | 'coliseum' | 'raids' | 'materials' | 'harbinger';
}> = ({ scene }) => {
  if (scene === 'portal') {
    return (
      <svg viewBox="0 0 120 96" shapeRendering="crispEdges" className="w-full h-full object-cover pixelated">
        <rect width="120" height="96" fill="#132238" />
        <rect y="64" width="120" height="32" fill="#1E3A2F" />
        <rect x="0" y="54" width="24" height="16" fill="#0F291E" />
        <rect x="92" y="50" width="28" height="20" fill="#0F291E" />
        {/* Stone Archway */}
        <rect x="34" y="22" width="52" height="52" fill="#334155" />
        <rect x="38" y="18" width="44" height="8" fill="#475569" />
        <rect x="44" y="30" width="32" height="44" fill="#0B1324" />
        {/* Swirling Cyan Portal */}
        <rect x="48" y="34" width="24" height="36" fill="#0284C7" />
        <rect x="52" y="38" width="16" height="28" fill="#38BDF8" />
        <rect x="56" y="44" width="8" height="16" fill="#E0F2FE" />
        {/* Moss & Stone Highlights */}
        <rect x="34" y="22" width="12" height="6" fill="#4ADE80" />
        <rect x="74" y="26" width="12" height="5" fill="#22C55E" />
        <rect x="46" y="72" width="28" height="4" fill="#64748B" />
      </svg>
    );
  }
  if (scene === 'cathedral') {
    return (
      <svg viewBox="0 0 120 96" shapeRendering="crispEdges" className="w-full h-full object-cover pixelated">
        <rect width="120" height="96" fill="#0D192B" />
        <rect x="18" y="12" width="84" height="84" fill="#162944" />
        <rect x="28" y="20" width="64" height="76" fill="#0B1322" />
        {/* Stained Glass Arch & Pillars */}
        <rect x="34" y="24" width="8" height="64" fill="#1E3A5F" />
        <rect x="78" y="24" width="8" height="64" fill="#1E3A5F" />
        <rect x="46" y="18" width="28" height="56" fill="#0284C7" />
        <rect x="50" y="22" width="20" height="48" fill="#7DD3FC" />
        <rect x="56" y="30" width="8" height="34" fill="#E0F2FE" />
        {/* Glowing Steps */}
        <rect x="36" y="76" width="48" height="6" fill="#38BDF8" opacity="0.45" />
        <rect x="26" y="82" width="68" height="14" fill="#1E293B" />
      </svg>
    );
  }
  if (scene === 'mapgate') {
    return (
      <svg viewBox="0 0 120 64" shapeRendering="crispEdges" className="w-full h-full object-cover pixelated">
        <rect width="120" height="64" fill="#162A24" />
        <rect y="46" width="120" height="18" fill="#1E3B2B" />
        <rect x="34" y="8" width="52" height="44" fill="#475569" />
        <rect x="40" y="12" width="40" height="36" fill="#1E293B" />
        <rect x="48" y="18" width="24" height="24" fill="#0EA5E9" />
        <rect x="54" y="24" width="12" height="12" fill="#BAE6FD" />
        <rect x="20" y="26" width="16" height="22" fill="#166534" />
        <rect x="84" y="22" width="18" height="26" fill="#15803D" />
      </svg>
    );
  }
  if (scene === 'coliseum') {
    return (
      <svg viewBox="0 0 120 90" shapeRendering="crispEdges" className="w-full h-full object-cover pixelated">
        <rect width="120" height="90" fill="#2A201A" />
        <rect y="58" width="120" height="32" fill="#574332" />
        <rect x="10" y="24" width="100" height="38" fill="#78614B" />
        {/* Coliseum Arches & Red War Banners */}
        <rect x="22" y="30" width="12" height="26" fill="#1E1712" />
        <rect x="44" y="30" width="12" height="26" fill="#1E1712" />
        <rect x="66" y="30" width="12" height="26" fill="#1E1712" />
        <rect x="88" y="30" width="12" height="26" fill="#1E1712" />
        <rect x="34" y="18" width="8" height="24" fill="#DC2626" />
        <rect x="78" y="18" width="8" height="24" fill="#DC2626" />
        <rect x="54" y="20" width="12" height="10" fill="#FBBF24" />
      </svg>
    );
  }
  if (scene === 'raids') {
    return (
      <svg viewBox="0 0 120 96" shapeRendering="crispEdges" className="w-full h-full object-cover pixelated">
        <rect width="120" height="96" fill="#1E1B33" />
        <rect y="64" width="120" height="32" fill="#2B243F" />
        {/* Citadel Keep */}
        <rect x="14" y="42" width="44" height="36" fill="#475569" />
        <rect x="20" y="32" width="14" height="46" fill="#64748B" />
        {/* Wyvern / Dragon & Fireball */}
        <rect x="72" y="14" width="28" height="10" fill="#B45309" />
        <rect x="64" y="20" width="20" height="8" fill="#D97706" />
        <rect x="86" y="22" width="18" height="6" fill="#92400E" />
        <rect x="26" y="24" width="14" height="14" fill="#A855F7" />
        <rect x="30" y="28" width="6" height="6" fill="#FDE047" />
        <rect x="52" y="22" width="10" height="4" fill="#F97316" />
      </svg>
    );
  }
  if (scene === 'materials') {
    return (
      <svg viewBox="0 0 120 84" shapeRendering="crispEdges" className="w-full h-full object-cover pixelated">
        {/* Left half Timber Woods, Right half Stone Mine */}
        <rect width="60" height="84" fill="#172A1E" />
        <rect x="60" width="60" height="84" fill="#231D18" />
        <rect y="58" width="120" height="26" fill="#3B2F24" />
        {/* Timber Logs & Trees */}
        <rect x="12" y="18" width="18" height="26" fill="#15803D" />
        <rect x="18" y="42" width="6" height="18" fill="#78350F" />
        <rect x="34" y="48" width="18" height="10" fill="#B45309" />
        {/* Stone Quarry & Gold/Crystal Cart */}
        <rect x="68" y="16" width="44" height="44" fill="#44403C" />
        <rect x="74" y="24" width="32" height="36" fill="#1C1917" />
        <rect x="82" y="44" width="16" height="12" fill="#64748B" />
        <rect x="85" y="40" width="10" height="5" fill="#FBBF24" />
      </svg>
    );
  }
  // harbinger
  return (
    <svg viewBox="0 0 120 96" shapeRendering="crispEdges" className="w-full h-full object-cover pixelated">
      <rect width="120" height="96" fill="#18122B" />
      <rect y="48" width="120" height="48" fill="#0F172A" />
      <rect x="44" y="14" width="32" height="32" fill="#0284C7" opacity="0.35" />
      <rect x="52" y="22" width="16" height="28" fill="#38BDF8" />
      <rect x="56" y="14" width="8" height="8" fill="#FEF08A" />
      {/* Wave Crests */}
      <rect x="0" y="64" width="120" height="6" fill="#0EA5E9" opacity="0.5" />
      <rect x="12" y="76" width="96" height="4" fill="#7DD3FC" opacity="0.35" />
    </svg>
  );
};

export const TrialsView: React.FC<TrialsViewProps> = ({
  state,
  stats,
  highestStage,
  onChallengeBoss,
  onSweepMaterialDungeon,
  onOpenCathedral,
  onCraftFrostspireLegendary,
  onOpenWorldMap,
  onChallengeHarbinger,
}) => {
  const [section, setSection] = useState<DirectorySection>('directory');
  const [materialTab, setMaterialTab] = useState<'wood' | 'stone'>('wood');

  const { keys: cathedralKeys } = regenCathedralKeys(
    state.cathedralKeys,
    state.cathedralLastKeyAt
  );
  const cathedralFloor = state.cathedralHighestFloor ?? 0;
  const crests = state.frostspireCrests ?? 0;
  const normalCleared = Boolean(
    state.frostspireNormalCleared || state.liberatedNodes.includes('frostcrown_spire')
  );
  const woodStock = state.materials.wood ?? 0;
  const stoneStock = state.materials.stone ?? 0;

  const bossTrialsList = PELAGOS_BOSS_TRIAL_STAGES;

  if (section === 'directory') {
    return (
      <div className="flex flex-col gap-3">
        {/* Compact Header Strip */}
        <div className="rounded-2xl bg-[#10141C] border-2 border-[#0B0E14] pixel-panel px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Swords className="w-5 h-5 text-amber-300 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-extrabold font-pixel text-white truncate">
                Battle &amp; Realm Directory
              </h2>
            </div>
          </div>
          <div className="flex items-center gap-2.5 text-[11px] font-mono-num shrink-0">
            <span className="inline-flex items-center gap-1 text-amber-300 font-bold">
              <ResourceSprite kind="wood" size={14} />
              {woodStock}
            </span>
            <span className="inline-flex items-center gap-1 text-slate-200 font-bold">
              <ResourceSprite kind="stone" size={14} />
              {stoneStock}
            </span>
          </div>
        </div>

        {/* Staggered 2-Column Pixelated Directory (Matching Reference Layout) */}
        <div className="grid grid-cols-2 gap-3 items-stretch">
          {/* LEFT COLUMN */}
          <div className="flex flex-col gap-3">
            {/* 1. Gear Dungeons (Frostcrown Spire) */}
            <button
              type="button"
              onClick={() => setSection('gear')}
              className="group relative h-[185px] sm:h-[215px] rounded-2xl overflow-hidden border-2 border-[#0B0E14] hover:border-cyan-400 pixel-panel text-left transition-all"
            >
              <PixelCardArt scene="portal" />
              <div className="absolute inset-0 bg-gradient-to-b from-[#070B14]/85 via-transparent to-[#070B14]/70" />
              <div className="absolute top-2.5 left-2.5 right-2.5 flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs sm:text-sm font-extrabold font-pixel text-white drop-shadow">
                    Gear Dungeon
                  </div>
                  <div className="text-[10px] font-mono-num text-cyan-200 font-bold mt-0.5">
                    Spire · 5k / 15k
                  </div>
                </div>
                <span className="w-7 h-7 rounded-lg bg-[#0B1220]/90 border border-cyan-400/60 flex items-center justify-center shrink-0">
                  <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
                </span>
              </div>
              <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between text-[10px] font-mono-num text-amber-200 font-bold">
                <span>Frostcrown</span>
                <span>{crests}/10 Crests</span>
              </div>
            </button>

            {/* 2. Map Exploration */}
            <button
              type="button"
              onClick={() => (onOpenWorldMap ? onOpenWorldMap() : setSection('bosses'))}
              className="group relative h-[108px] sm:h-[124px] rounded-2xl overflow-hidden border-2 border-[#0B0E14] hover:border-emerald-400 pixel-panel text-left transition-all"
            >
              <PixelCardArt scene="mapgate" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#070B14]/90 via-[#070B14]/25 to-transparent" />
              <div className="absolute top-2.5 right-2.5 w-7 h-7 rounded-lg bg-[#0B1220]/90 border border-emerald-400/60 flex items-center justify-center">
                <Compass className="w-3.5 h-3.5 text-emerald-300" />
              </div>
              <div className="absolute bottom-2.5 left-2.5 right-2.5">
                <div className="text-xs sm:text-sm font-extrabold font-pixel text-white drop-shadow">
                  Map Exploration
                </div>
                <div className="text-[10px] font-mono-num text-emerald-200 font-bold">
                  Pelagos World
                </div>
              </div>
            </button>

            {/* 3. Boss Trials */}
            <button
              type="button"
              onClick={() => setSection('bosses')}
              className="group relative h-[148px] sm:h-[168px] rounded-2xl overflow-hidden border-2 border-[#0B0E14] hover:border-amber-400 pixel-panel text-left transition-all"
            >
              <PixelCardArt scene="coliseum" />
              <div className="absolute inset-0 bg-gradient-to-b from-[#070B14]/85 via-transparent to-[#070B14]/75" />
              <div className="absolute top-2.5 left-2.5 right-2.5 flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs sm:text-sm font-extrabold font-pixel text-white drop-shadow">
                    Boss Trials
                  </div>
                  <div className="text-[10px] font-mono-num text-amber-200 font-bold mt-0.5">
                    {bossTrialsList.length} Bosses
                  </div>
                </div>
                <span className="w-7 h-7 rounded-lg bg-[#0B1220]/90 border border-amber-400/60 flex items-center justify-center shrink-0">
                  <Crown className="w-3.5 h-3.5 text-amber-300" />
                </span>
              </div>
            </button>

            {/* 4. Material Realms (Wood & Stone) */}
            <button
              type="button"
              onClick={() => setSection('materials')}
              className="group relative h-[142px] sm:h-[162px] rounded-2xl overflow-hidden border-2 border-[#0B0E14] hover:border-amber-300 pixel-panel text-left transition-all"
            >
              <PixelCardArt scene="materials" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#070B14]/90 via-[#070B14]/25 to-transparent" />
              <div className="absolute top-2.5 right-2.5 flex items-center gap-1">
                <span className="w-7 h-7 rounded-lg bg-[#0B1220]/90 border border-amber-500/60 flex items-center justify-center">
                  <Trees className="w-3.5 h-3.5 text-amber-300" />
                </span>
                <span className="w-7 h-7 rounded-lg bg-[#0B1220]/90 border border-slate-400/60 flex items-center justify-center">
                  <Pickaxe className="w-3.5 h-3.5 text-slate-200" />
                </span>
              </div>
              <div className="absolute bottom-2.5 left-2.5 right-2.5">
                <div className="flex items-center gap-2 text-[10px] font-mono-num font-bold text-amber-200 mb-0.5">
                  <span className="inline-flex items-center gap-1">
                    <ResourceSprite kind="wood" size={12} />
                    {woodStock}
                  </span>
                  <span className="inline-flex items-center gap-1 text-slate-200">
                    <ResourceSprite kind="stone" size={12} />
                    {stoneStock}
                  </span>
                </div>
                <div className="text-xs sm:text-sm font-extrabold font-pixel text-white drop-shadow">
                  Material Realms
                </div>
              </div>
            </button>
          </div>

          {/* RIGHT COLUMN */}
          <div className="flex flex-col gap-3">
            {/* 1. Glass-Tide Cathedral */}
            <button
              type="button"
              onClick={onOpenCathedral}
              className="group relative h-[196px] sm:h-[228px] rounded-2xl overflow-hidden border-2 border-[#0B0E14] hover:border-sky-400 pixel-panel text-left transition-all"
            >
              <PixelCardArt scene="cathedral" />
              <div className="absolute inset-0 bg-gradient-to-b from-[#070B14]/85 via-transparent to-[#070B14]/80" />
              <div className="absolute top-2.5 left-2.5 right-2.5 flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs sm:text-sm font-extrabold font-pixel text-white drop-shadow">
                    Cathedral
                  </div>
                  <div className="text-[10px] font-mono-num text-sky-200 font-bold mt-0.5">
                    Floor {cathedralFloor}/100
                  </div>
                </div>
                <span className="w-7 h-7 rounded-lg bg-[#0B1220]/90 border border-sky-400/60 flex items-center justify-center shrink-0">
                  <KeyRound className="w-3.5 h-3.5 text-amber-300" />
                </span>
              </div>
              <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between text-[10px] font-mono-num text-amber-200 font-bold">
                <span>Glass-Tide</span>
                <span>
                  {cathedralKeys}/{CATHEDRAL_KEY_MAX} Keys
                </span>
              </div>
            </button>

            {/* 2. Realm Camps & HQs */}
            <button
              type="button"
              onClick={() => (onOpenWorldMap ? onOpenWorldMap() : setSection('bosses'))}
              className="group relative h-[192px] sm:h-[218px] rounded-2xl overflow-hidden border-2 border-[#0B0E14] hover:border-rose-400 pixel-panel text-left transition-all"
            >
              <PixelCardArt scene="raids" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#070B14]/90 via-transparent to-[#070B14]/45" />
              <div className="absolute top-2.5 right-2.5 w-7 h-7 rounded-lg bg-[#0B1220]/90 border border-rose-400/60 flex items-center justify-center">
                <Flame className="w-3.5 h-3.5 text-rose-300" />
              </div>
              <div className="absolute bottom-2.5 left-2.5 right-2.5">
                <div className="text-xs sm:text-sm font-extrabold font-pixel text-white drop-shadow">
                  Realm Raids
                </div>
                <div className="text-[10px] font-mono-num text-rose-200 font-bold">
                  Camps &amp; HQs
                </div>
              </div>
            </button>

            {/* 3. Pelagos Harbinger Trial */}
            <button
              type="button"
              onClick={() => (onChallengeHarbinger ? onChallengeHarbinger() : setSection('bosses'))}
              className="group relative flex-1 min-h-[180px] rounded-2xl overflow-hidden border-2 border-[#0B0E14] hover:border-indigo-400 pixel-panel text-left transition-all"
            >
              <PixelCardArt scene="harbinger" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#070B14]/90 via-transparent to-[#070B14]/45" />
              <div className="absolute top-2.5 right-2.5 w-7 h-7 rounded-lg bg-[#0B1220]/90 border border-indigo-400/60 flex items-center justify-center">
                <ShieldAlert className="w-3.5 h-3.5 text-indigo-300" />
              </div>
              <div className="absolute bottom-2.5 left-2.5 right-2.5">
                <div className="text-[10px] font-mono-num text-sky-300 font-bold">
                  Pelagos Finale
                </div>
                <div className="text-xs sm:text-sm font-extrabold font-pixel text-white drop-shadow">
                  Thalassa · Finale
                </div>
              </div>
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* =====================================================================
   * SUB-VIEW 1: GEAR DUNGEON (Frostcrown Spire — Normal 5k / Hard 15k)
   * ===================================================================== */
  if (section === 'gear') {
    const normalUnlocked = highestStage >= 22 || normalCleared;
    const hardUnlocked = normalCleared;
    const spireDifficulties = [
      {
        key: 'normal' as const,
        label: 'Normal',
        stage: FROSTCROWN_TRIAL_STAGE,
        unlocked: normalUnlocked,
        lockLabel: 'Clear Stg 22',
        lootRates: [
          { label: 'Rare (S)', pct: '20%', color: 'text-sky-300' },
          { label: 'Epic (S)', pct: '55%', color: 'text-purple-300' },
          { label: 'Legendary (S)', pct: '25%', color: 'text-orange-300' },
        ],
        accentBorder: 'border-cyan-500/60',
        crestsGain: '1–2',
        sealChance: '8%–45%',
      },
      {
        key: 'hard' as const,
        label: 'Hard',
        stage: FROSTCROWN_HARD_STAGE,
        unlocked: hardUnlocked,
        lockLabel: 'Clear Normal',
        lootRates: [
          { label: 'Rare (S)', pct: '5%', color: 'text-sky-300' },
          { label: 'Epic (S)', pct: '35%', color: 'text-purple-300' },
          { label: 'Legendary (S)', pct: '60%', color: 'text-orange-300' },
        ],
        accentBorder: 'border-fuchsia-500/60',
        crestsGain: '1–3',
        sealChance: '15%–75%',
      },
    ];

    return (
      <div className="flex flex-col gap-3">
        <div className="rounded-2xl bg-[#10141C] border-2 border-[#0B0E14] pixel-panel text-white p-3.5 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSection('directory')}
              className="px-2.5 py-1.5 rounded-xl bg-[#1C2333] hover:bg-[#273147] border border-slate-700 text-xs font-bold flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Directory</span>
            </button>
            <div>
              <h2 className="text-sm sm:text-base font-extrabold font-pixel text-cyan-300">
                Frostcrown Spire
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono-num text-orange-200 font-bold">
              Crests: {crests}/10
            </span>
            <button
              type="button"
              disabled={crests < 10}
              onClick={onCraftFrostspireLegendary}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-extrabold border transition flex items-center gap-1 ${
                crests >= 10
                  ? 'bg-orange-500 hover:bg-orange-400 text-slate-950 border-orange-300'
                  : 'bg-slate-800/80 text-slate-500 border-slate-700 cursor-not-allowed'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Forge Legendary</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {spireDifficulties.map((entry) => {
            const cpReady = stats.combatPower >= entry.stage.recommendedCp * 0.8;
            return (
              <div
                key={entry.key}
                className={`rounded-2xl bg-[#1B202C] border-2 ${entry.accentBorder} pixel-panel p-4 flex flex-col justify-between gap-3`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-xl bg-[#121620] border border-slate-700 flex items-center justify-center shrink-0">
                    <MonsterSprite
                      biome={entry.stage.biome}
                      isBoss
                      tier="boss"
                      archetype={entry.stage.bossArchetype}
                      element={entry.stage.bossElement}
                      size={50}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-extrabold font-pixel text-white">
                        {entry.label} Difficulty
                      </span>
                      <EnemyTierTag tier="boss" compact />
                    </div>
                    <div className="text-xs font-bold text-slate-300 truncate mt-0.5">
                      {entry.stage.bossName}
                    </div>
                    <div className="text-[11px] font-mono-num text-slate-400 mt-0.5">
                      Recommended CP:{' '}
                      <span className={cpReady ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                        {formatCompact(entry.stage.recommendedCp)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Rating-Dependent Loot Table Breakdown */}
                <div className="rounded-xl bg-[#111622] border border-slate-800 p-2.5 space-y-1.5">
                  <div className="text-[10px] font-extrabold uppercase tracking-wide text-slate-400 flex items-center justify-between">
                    <span>S-Rank Drop Chances</span>
                    <span className="text-amber-300 font-mono-num">D–S Rating</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 text-[11px] font-mono-num">
                    {entry.lootRates.map((rate) => (
                      <div
                        key={rate.label}
                        className="rounded-lg bg-[#0B0E14] border border-slate-800 px-2 py-1 text-center"
                      >
                        <div className={`font-extrabold ${rate.color}`}>{rate.pct}</div>
                        <div className="text-[9px] text-slate-400">{rate.label}</div>
                      </div>
                    ))}
                  </div>
                  <div className="text-[10px] font-mono-num text-slate-400 flex items-center justify-between pt-0.5">
                    <span>+{entry.crestsGain} Frostspire Crests</span>
                    <span>Prayer Seal: {entry.sealChance}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-slate-800 text-[11px] font-mono-num">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex items-center gap-1 text-amber-300 font-bold">
                      <ResourceSprite kind="gold" size={14} />
                      <span>{formatCompact(Math.round(entry.stage.goldReward * 1.4))}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 text-slate-300 font-bold">
                      <ResourceSprite kind="stone" size={14} />
                      <span>+{entry.stage.stoneReward ?? 0}</span>
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={!entry.unlocked}
                    onClick={() => onChallengeBoss(entry.stage)}
                    className="pixel-btn flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-400 border-2 border-[#0B0E14] text-[#0B0E14] text-xs font-extrabold disabled:opacity-35"
                  >
                    {entry.unlocked ? <Swords className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                    <span>{entry.unlocked ? 'Enter' : entry.lockLabel}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  /* =====================================================================
   * SUB-VIEW 2: MATERIAL REALMS (Separated Wood & Stone Dungeons)
   * ===================================================================== */
  if (section === 'materials') {
    const activeStages = materialTab === 'wood' ? WOOD_DUNGEON_STAGES : STONE_DUNGEON_STAGES;
    const isWood = materialTab === 'wood';
    const todayKey = getTodayDayKey();
    const usedSweeps =
      state.materialSweepsDay === todayKey ? state.materialSweepsUsedToday ?? 0 : 0;
    const sweepsLeft = Math.max(0, MAX_MATERIAL_SWEEPS_PER_DAY - usedSweeps);
    const clearedList = state.clearedMaterialDungeons ?? [];

    return (
      <div className="flex flex-col gap-3">
        <div className="rounded-2xl bg-[#10141C] border-2 border-[#0B0E14] pixel-panel text-white p-3.5 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSection('directory')}
              className="px-2.5 py-1.5 rounded-xl bg-[#1C2333] hover:bg-[#273147] border border-slate-700 text-xs font-bold flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Directory</span>
            </button>
            <div>
              <h2 className="text-sm sm:text-base font-extrabold font-pixel text-amber-300">
                Material Realms
              </h2>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-[#0B0E14] border border-emerald-500/40 text-[11px] font-mono-num font-bold text-emerald-300 flex items-center gap-1">
              <FastForward className="w-3 h-3" />
              Sweeps {sweepsLeft}/{MAX_MATERIAL_SWEEPS_PER_DAY}
            </span>
          </div>

          {/* Wood vs Stone Switch */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0B0E14] border border-slate-800">
            <button
              type="button"
              onClick={() => setMaterialTab('wood')}
              className={`px-3 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition-colors ${
                isWood
                  ? 'bg-amber-500 text-[#0B0E14]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Trees className="w-3.5 h-3.5" />
              <span>Wood Realms</span>
            </button>
            <button
              type="button"
              onClick={() => setMaterialTab('stone')}
              className={`px-3 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition-colors ${
                !isWood
                  ? 'bg-slate-200 text-[#0B0E14]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Hammer className="w-3.5 h-3.5" />
              <span>Stone Realms</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {activeStages.map((stage, idx) => {
            const unlockReq = isWood
              ? idx === 0
                ? 1
                : idx === 1
                ? 16
                : 32
              : idx === 0
              ? 6
              : idx === 1
              ? 20
              : 36;
            const unlocked = highestStage >= unlockReq;
            const isClearedOnce = clearedList.includes(stage.id);
            const canSweep = Boolean(
              onSweepMaterialDungeon && unlocked && isClearedOnce && sweepsLeft > 0
            );
            const cpReady = stats.combatPower >= stage.recommendedCp * 0.8;

            return (
              <div
                key={stage.id}
                className={`rounded-2xl bg-[#1B202C] border-2 pixel-panel p-4 flex flex-col justify-between gap-3 ${
                  isWood ? 'border-amber-600/50' : 'border-slate-500/50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-xl bg-[#121620] border border-slate-700 flex items-center justify-center shrink-0">
                    <MonsterSprite
                      biome={stage.biome}
                      isBoss
                      tier="boss"
                      archetype={stage.bossArchetype}
                      element={stage.bossElement ?? stage.element}
                      size={50}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-bold text-slate-400">
                      {stage.code}
                    </div>
                    <div className="text-xs sm:text-sm font-extrabold font-pixel text-white truncate">
                      {stage.name}
                    </div>
                    <div className="text-[11px] font-mono-num text-slate-400 mt-0.5">
                      CP{' '}
                      <span className={cpReady ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                        {formatCompact(stage.recommendedCp)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-slate-800 text-[11px] font-mono-num flex-wrap">
                  <div className="flex items-center gap-2.5">
                    {isWood ? (
                      <span className="inline-flex items-center gap-1 text-amber-300 font-bold">
                        <ResourceSprite kind="wood" size={14} />
                        <span>+{stage.woodReward ?? 0}</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-slate-200 font-bold">
                        <ResourceSprite kind="stone" size={14} />
                        <span>+{stage.stoneReward ?? 0}</span>
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 text-amber-200">
                      <ResourceSprite kind="gold" size={14} />
                      <span>{formatCompact(Math.round(stage.goldReward * 1.4))}</span>
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {unlocked && onSweepMaterialDungeon && (
                      <button
                        type="button"
                        disabled={!canSweep}
                        onClick={() => onSweepMaterialDungeon(stage)}
                        title={
                          !isClearedOnce
                            ? 'Clear manually once to unlock Sweep'
                            : sweepsLeft <= 0
                            ? 'Daily sweep limit reached (3/day)'
                            : `Skip battle & claim rewards (${sweepsLeft}/${MAX_MATERIAL_SWEEPS_PER_DAY} left today)`
                        }
                        className="pixel-btn flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-sky-400 border-2 border-[#0B0E14] text-[#0B0E14] text-[11px] font-extrabold disabled:opacity-35"
                      >
                        <FastForward className="w-3 h-3" />
                        <span>{isClearedOnce ? 'Sweep' : '1st Clear'}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={!unlocked}
                      onClick={() => onChallengeBoss(stage)}
                      className="pixel-btn flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#B9D86A] border-2 border-[#0B0E14] text-[#0B0E14] text-xs font-extrabold disabled:opacity-35"
                    >
                      {unlocked ? <Swords className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                      <span>{unlocked ? 'Enter' : `Stg ${unlockReq}`}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  /* =====================================================================
   * SUB-VIEW 3: BOSS TRIALS (Chapter Rematches)
   * ===================================================================== */
  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-2xl bg-[#10141C] border-2 border-[#0B0E14] pixel-panel text-white p-3.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setSection('directory')}
            className="px-2.5 py-1.5 rounded-xl bg-[#1C2333] hover:bg-[#273147] border border-slate-700 text-xs font-bold flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Directory</span>
          </button>
          <div>
            <h2 className="text-sm sm:text-base font-extrabold font-pixel text-amber-300">
              Boss Trials
            </h2>
          </div>
        </div>
        <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {bossTrialsList.map((stage, idx) => {
          const unlocked = stage.id <= highestStage + 2;
          const cpReady = stats.combatPower >= stage.recommendedCp * 0.8;
          const bossTier = stage.bossTier ?? 'miniboss';

          return (
            <div
              key={stage.id}
              className="rounded-2xl bg-[#1B202C] border-2 border-[#0B0E14] pixel-panel p-4 flex flex-col justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-xl bg-[#121620] border border-slate-700 flex items-center justify-center shrink-0">
                  <MonsterSprite
                    biome={stage.biome}
                    isBoss
                    tier={bossTier}
                    archetype={stage.bossArchetype}
                    element={stage.bossElement ?? stage.element}
                    size={50}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[11px] font-mono-num font-bold text-amber-300">
                      #{idx + 1}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-400">
                      {stage.chapterTitle ?? `Trial ${stage.code}`} · {stage.name}
                    </span>
                    <EnemyTierTag tier={bossTier} compact />
                  </div>
                  <div className="text-xs sm:text-sm font-extrabold font-pixel text-white truncate mt-0.5">
                    {stage.bossName}
                  </div>
                  <div className="text-[11px] font-mono-num mt-0.5 text-slate-400">
                    CP{' '}
                    <span className={cpReady ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                      {formatCompact(stage.recommendedCp)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2.5 border-t border-slate-800 text-[11px] font-mono-num text-slate-300">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex items-center gap-1 text-amber-300 font-bold">
                    <ResourceSprite kind="gold" size={14} />
                    <span>{formatCompact(Math.round(stage.goldReward * 1.8))}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-orange-300 font-bold">
                    <ResourceSprite kind="starShards" size={14} />
                    <span>{Math.max(1, Math.round(stage.shardReward * 1.2))}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-sky-300 font-bold">
                    <ResourceSprite kind="prayerSeals" size={14} />
                    <span>25%</span>
                  </span>
                </div>
                <button
                  type="button"
                  disabled={!unlocked}
                  onClick={() => onChallengeBoss(stage)}
                  className="pixel-btn flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#B9D86A] border-2 border-[#0B0E14] text-[#0B0E14] text-xs font-extrabold disabled:opacity-35"
                >
                  <Swords className="w-3.5 h-3.5" />
                  <span>{unlocked ? 'Challenge' : 'Locked'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
