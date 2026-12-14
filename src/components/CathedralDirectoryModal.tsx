import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  FastForward,
  KeyRound,
  Lock,
  Sparkles,
  Swords,
  Trophy,
  X,
} from 'lucide-react';
import { GameState, Rarity } from '../types/game';
import {
  CATHEDRAL_GOALS,
  CATHEDRAL_KEY_MAX,
  CATHEDRAL_TOTAL_FLOORS,
  CathedralFloorDef,
  CathedralOrbKind,
  getCathedralFloorDef,
  regenCathedralKeys,
} from '../data/cathedralData';
import { RARITY_CONFIG } from '../data/gameData';
import { HeroSprite, MonsterSprite } from './GameArt';
import { ResourceSprite } from './ResourceArt';

interface CathedralDirectoryModalProps {
  state: GameState;
  heroCp: number;
  onClose: () => void;
  onChallengeFloor: (floor: number) => void;
  onClaimGoal: (floor: number) => void;
  onToggleAutoClimb: () => void;
}

type DirectoryTab = 'ascent' | 'goals';

function orbRingColor(rarity: Rarity): string {
  return RARITY_CONFIG[rarity]?.hex ?? '#94A3B8';
}

function renderOrbIcon(kind: CathedralOrbKind) {
  switch (kind) {
    case 'ore':
      return <ResourceSprite kind="ore" size={26} />;
    case 'refinedOre':
      return <ResourceSprite kind="refinedOre" size={26} />;
    case 'astralOre':
      return <ResourceSprite kind="astralOre" size={26} />;
    case 'gold':
      return <ResourceSprite kind="gold" size={26} />;
    case 'shards':
      return <ResourceSprite kind="starShards" size={26} />;
    case 'essence':
      return <ResourceSprite kind="skillEssence" size={26} />;
    case 'seals':
      return <ResourceSprite kind="prayerSeals" size={26} />;
    case 'gear':
    default:
      return (
        <div className="w-6 h-6 rounded-full bg-gradient-to-br from-amber-300 via-orange-400 to-purple-500 flex items-center justify-center shadow-inner">
          <Sparkles className="w-3.5 h-3.5 text-slate-950" />
        </div>
      );
  }
}

function formatCpShort(cp: number): string {
  if (cp >= 1000) {
    const k = cp / 1000;
    return `${k >= 10 ? k.toFixed(1).replace(/\.0$/, '') : k.toFixed(1)}K`;
  }
  return cp.toLocaleString();
}

export const CathedralDirectoryModal: React.FC<CathedralDirectoryModalProps> = ({
  state,
  heroCp,
  onClose,
  onChallengeFloor,
  onClaimGoal,
  onToggleAutoClimb,
}) => {
  const [tab, setTab] = useState<DirectoryTab>('ascent');
  const highestCleared = Math.max(0, Math.min(CATHEDRAL_TOTAL_FLOORS, state.cathedralHighestFloor ?? 0));
  const activeFloor = Math.min(CATHEDRAL_TOTAL_FLOORS, highestCleared + 1);
  const autoClimb = Boolean(state.cathedralAutoClimb);
  const claimedGoals = state.cathedralClaimedGoals ?? [];

  const { keys: liveKeys, nextKeyInMs } = useMemo(
    () => regenCathedralKeys(state.cathedralKeys, state.cathedralLastKeyAt),
    [state.cathedralKeys, state.cathedralLastKeyAt]
  );

  const floorsDesc: CathedralFloorDef[] = useMemo(() => {
    return Array.from({ length: CATHEDRAL_TOTAL_FLOORS }, (_, idx) =>
      getCathedralFloorDef(CATHEDRAL_TOTAL_FLOORS - idx)
    );
  }, []);

  const hasUnclaimedGoal = useMemo(
    () => CATHEDRAL_GOALS.some((g) => highestCleared >= g.floor && !claimedGoals.includes(g.floor)),
    [highestCleared, claimedGoals]
  );

  const activeRowRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (tab !== 'ascent') return;
    const t = setTimeout(() => {
      activeRowRef.current?.scrollIntoView({ behavior: 'auto', block: 'center' });
    }, 40);
    return () => clearTimeout(t);
  }, [tab, activeFloor]);

  const nextKeyMin = Math.ceil(nextKeyInMs / 60000);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-2 sm:p-4">
      <div className="relative w-full max-w-[480px] h-[92vh] max-h-[820px] flex flex-col rounded-2xl bg-[#0B0F17] border border-sky-400/30 shadow-[0_0_50px_rgba(56,189,248,0.2)] overflow-hidden text-slate-100">
        {/* Top Directory Header */}
        <div className="px-4 pt-3.5 pb-2.5 bg-[#0E131D] border-b border-white/10 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-white border-b-2 border-white/70 inline-block pb-0.5">
                Glass-Tide Cathedral
              </h2>
              <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-300">
                <span className="font-mono-num text-sky-300 font-bold">
                  Cleared: {highestCleared}/{CATHEDRAL_TOTAL_FLOORS}F
                </span>
                <span className="text-slate-500">·</span>
                <span className="font-mono-num text-amber-200 flex items-center gap-1 font-bold">
                  <KeyRound className="w-3 h-3 text-amber-300" />
                  {liveKeys}/{CATHEDRAL_KEY_MAX} Keys
                  {liveKeys < CATHEDRAL_KEY_MAX && (
                    <span className="text-[10px] text-slate-400 font-normal">({nextKeyMin}m)</span>
                  )}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={onToggleAutoClimb}
                title="Automatically advance to the next Cathedral floor after each win"
                className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold border transition flex items-center gap-1 ${
                  autoClimb
                    ? 'bg-[#D8F274] text-[#141A0C] border-[#D8F274] shadow-[0_0_10px_rgba(216,242,116,0.35)]'
                    : 'bg-slate-800/80 text-slate-300 border-slate-600/70 hover:border-sky-400/50'
                }`}
              >
                <FastForward className="w-3 h-3" />
                Auto-Climb {autoClimb ? 'ON' : 'OFF'}
              </button>
              <button
                onClick={onClose}
                className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 border border-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* MAIN CONTENT AREA */}
        {tab === 'ascent' && (
          <div className="flex-1 overflow-y-auto px-2 py-2 space-y-2 bg-[#080B12]">
            {floorsDesc.map((f) => {
              const isCleared = f.floor <= highestCleared;
              const isCurrent = f.floor === activeFloor && highestCleared < CATHEDRAL_TOTAL_FLOORS;
              const isLocked = f.floor > activeFloor;
              const pal = f.wing.palette;
              const canMeetCp = heroCp >= f.recommendedCp * 0.72;

              return (
                <div
                  key={f.floor}
                  ref={isCurrent ? activeRowRef : undefined}
                  className={`relative h-[126px] rounded-xl overflow-hidden transition-all ${
                    isCurrent
                      ? 'border-2 border-[#C8EB6B] shadow-[0_0_24px_rgba(200,235,107,0.32)]'
                      : 'border border-white/10'
                  }`}
                  style={{
                    background: `linear-gradient(135deg, ${pal.skyTop} 0%, ${pal.skyMid} 52%, ${pal.archDark} 100%)`,
                  }}
                >
                  {/* Sunken Gothic Cathedral Corridor Architectural Art */}
                  <svg
                    viewBox="0 0 420 126"
                    preserveAspectRatio="none"
                    className="absolute inset-0 w-full h-full pointer-events-none opacity-80"
                  >
                    {/* Vaulted stone arches & central glowing stained-glass lancets */}
                    <rect x="0" y="96" width="420" height="30" fill="#0B1222" opacity="0.7" />
                    <path d="M 165 100 L 165 26 Q 210 2 255 26 L 255 100 Z" fill={pal.stainedGlass} opacity="0.22" />
                    <path d="M 180 96 L 180 34 Q 210 12 240 34 L 240 96 Z" fill={pal.stainedGlass} opacity="0.32" />
                    <path d="M 92 100 L 92 42 Q 112 24 132 42 L 132 100 Z" fill={pal.stainedGlass} opacity="0.16" />
                    <path d="M 288 100 L 288 42 Q 308 24 328 42 L 328 100 Z" fill={pal.stainedGlass} opacity="0.16" />
                    {/* Colonnade pillars */}
                    <rect x="64" y="0" width="16" height="110" fill={pal.archDark} opacity="0.9" />
                    <rect x="144" y="0" width="14" height="104" fill={pal.archDark} opacity="0.85" />
                    <rect x="262" y="0" width="14" height="104" fill={pal.archDark} opacity="0.85" />
                    <rect x="342" y="0" width="16" height="110" fill={pal.archDark} opacity="0.9" />
                    {/* Hanging candle/censer glow */}
                    <circle cx="210" cy="48" r="22" fill={pal.candleGlow} opacity="0.14" />
                  </svg>

                  {/* Dim overlay for cleared or locked */}
                  {isCleared && <div className="absolute inset-0 bg-slate-950/60 pointer-events-none" />}
                  {isLocked && <div className="absolute inset-0 bg-slate-950/40 pointer-events-none" />}

                  {/* Row Contents */}
                  <div className="relative z-10 h-full flex items-center justify-between px-3 py-2">
                    {/* Left Column: F# Badge + 3 Reward Orbs */}
                    <div className="h-full flex flex-col justify-between items-start">
                      <div className="flex items-center gap-1.5">
                        <span className="px-2.5 py-0.5 rounded bg-[#E7EFE4] text-slate-900 font-extrabold text-xs font-mono-num shadow">
                          F{f.floor}
                        </span>
                        {f.isBossFloor && (
                          <span className="px-1.5 py-0.5 rounded bg-rose-950/90 border border-rose-400/60 text-rose-200 text-[9px] font-extrabold uppercase">
                            Boss
                          </span>
                        )}
                        {f.isMiniBossFloor && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-950/90 border border-amber-400/60 text-amber-200 text-[9px] font-extrabold uppercase">
                            Elite
                          </span>
                        )}
                      </div>

                      {/* 3 Circular Reward Badges */}
                      <div className="flex items-center gap-2">
                        {f.displayOrbs.map((orb, idx) => (
                          <div
                            key={idx}
                            title={`${orb.label} ×${orb.count}`}
                            className="relative w-11 h-11 rounded-full bg-[#090D15]/95 flex items-center justify-center shadow-md"
                            style={{ border: `2px solid ${orbRingColor(orb.rarityHint)}` }}
                          >
                            {renderOrbIcon(orb.kind)}
                            <span className="absolute -bottom-0.5 -right-0.5 px-1 rounded bg-black/90 text-white text-[10px] font-extrabold font-mono-num leading-tight border border-white/15">
                              {orb.count}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Center Status / Sprite */}
                    {isCurrent && (
                      <div className="flex flex-col items-center justify-center pointer-events-none -mx-2">
                        <div className="text-[11px] font-bold text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)] whitespace-nowrap mb-0.5">
                          Ahead of {f.aheadPercent}% of Players
                        </div>
                        <div className="flex items-end gap-1">
                          <HeroSprite
                            heroClass={state.heroClass}
                            outfitId={state.outfitId}
                            equipped={state.equipped}
                            size={72}
                          />
                        </div>
                      </div>
                    )}

                    {isCleared && (
                      <div className="flex flex-col items-center justify-center">
                        <span className="text-sm font-extrabold text-white/90 tracking-wide drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
                          Cleared
                        </span>
                        <span className="text-[10px] text-slate-300/80 mt-0.5">{f.wing.name}</span>
                      </div>
                    )}

                    {isLocked && (
                      <div className="flex flex-col items-center justify-center opacity-80">
                        <div className="scale-90 opacity-85">
                          <MonsterSprite
                            biome="shrine"
                            isBoss={f.isBossFloor}
                            tier={f.isBossFloor ? 'boss' : f.isMiniBossFloor ? 'miniboss' : 'regular'}
                            archetype={f.isBossFloor ? f.wing.bossArchetype : f.wing.regularArchetype}
                            element={f.wing.element}
                            size={58}
                          />
                        </div>
                      </div>
                    )}

                    {/* Right Column: CP + Action Button */}
                    <div className="h-full flex flex-col justify-end items-end gap-1.5 min-w-[104px]">
                      {isCurrent && (
                        <>
                          <div className="flex items-center gap-1 text-xs font-extrabold text-amber-200 drop-shadow">
                            <Sparkles className="w-3 h-3 text-amber-300" />
                            <Swords className="w-3 h-3 text-slate-200" />
                            <span className={`font-mono-num ${canMeetCp ? 'text-white' : 'text-rose-300'}`}>
                              {formatCpShort(f.recommendedCp)}
                            </span>
                            <Sparkles className="w-3 h-3 text-amber-300" />
                          </div>
                          <button
                            onClick={() => onChallengeFloor(f.floor)}
                            className="px-4 py-1.5 rounded-full bg-[#D8F274] hover:bg-[#E5FC8B] active:scale-95 text-[#13180B] font-extrabold text-xs shadow-[0_2px_12px_rgba(216,242,116,0.4)] transition"
                          >
                            Challenge
                          </button>
                        </>
                      )}

                      {isCleared && (
                        <>
                          <div className="text-[10px] font-mono-num text-slate-300/80">
                            ⚔ {formatCpShort(f.recommendedCp)}
                          </div>
                          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 text-[11px] font-extrabold">
                            <Check className="w-3 h-3" />
                            Cleared
                          </span>
                        </>
                      )}

                      {isLocked && (
                        <div className="flex flex-col items-end gap-1">
                          <span className="text-[10px] text-slate-300/90 font-semibold text-right leading-tight max-w-[115px] truncate">
                            {f.isBossFloor ? f.bossName : f.wing.name}
                          </span>
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-900/80 border border-slate-600/70 text-[10px] font-mono-num text-slate-300">
                            <Lock className="w-3 h-3 text-slate-400" />
                            ⚔ {formatCpShort(f.recommendedCp)}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* GOALS / MILESTONES TAB */}
        {tab === 'goals' && (
          <div className="flex-1 overflow-y-auto p-3 space-y-2 bg-[#080B12]">
            {CATHEDRAL_GOALS.map((goal) => {
              const reached = highestCleared >= goal.floor;
              const claimed = claimedGoals.includes(goal.floor);
              return (
                <div
                  key={goal.floor}
                  className={`rounded-xl border p-3 flex items-center justify-between gap-3 ${
                    claimed
                      ? 'bg-slate-900/40 border-white/5 opacity-70'
                      : reached
                      ? 'bg-emerald-950/35 border-[#C8EB6B]/60'
                      : 'bg-[#101522] border-white/10'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-[#E7EFE4] text-slate-950 font-extrabold text-[10px] font-mono-num">
                        F{goal.floor}
                      </span>
                      <span className="text-xs font-extrabold text-white truncate">{goal.title}</span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px] font-mono-num text-slate-300">
                      <span className="text-amber-300">+{goal.gold}G</span>
                      <span>+{goal.ore} Ore</span>
                      {goal.refinedOre > 0 && <span className="text-sky-300">+{goal.refinedOre} Refined</span>}
                      {goal.astralOre > 0 && <span className="text-purple-300">+{goal.astralOre} Astral</span>}
                      <span className="text-orange-300">+{goal.shards} Shards</span>
                      <span className="text-sky-200">+{goal.seals} Seal</span>
                      {goal.spiritDew > 0 && <span className="text-cyan-300">+{goal.spiritDew} Dew</span>}
                      {goal.soulFruit > 0 && <span className="text-fuchsia-300">+{goal.soulFruit} Fruit</span>}
                      {goal.guaranteedGearRarity && (
                        <span
                          className={`px-1.5 py-0.2 rounded border font-bold uppercase ${
                            RARITY_CONFIG[goal.guaranteedGearRarity].bg
                          } ${RARITY_CONFIG[goal.guaranteedGearRarity].ring} ${
                            RARITY_CONFIG[goal.guaranteedGearRarity].text
                          }`}
                        >
                          Guaranteed T{goal.guaranteedGearTier ?? 1} {goal.guaranteedGearRarity}
                        </span>
                      )}
                    </div>
                  </div>

                  {claimed ? (
                    <span className="px-3 py-1.5 rounded-full bg-slate-800 text-slate-400 text-[11px] font-bold flex items-center gap-1 shrink-0">
                      <Check className="w-3.5 h-3.5" />
                      Claimed
                    </span>
                  ) : reached ? (
                    <button
                      onClick={() => onClaimGoal(goal.floor)}
                      className="px-4 py-1.5 rounded-full bg-[#D8F274] hover:bg-[#E7FC90] text-[#13180B] text-xs font-extrabold shadow shrink-0 flex items-center gap-1"
                    >
                      <Trophy className="w-3.5 h-3.5" />
                      Claim
                    </button>
                  ) : (
                    <span className="px-3 py-1.5 rounded-full bg-slate-900 border border-slate-700 text-slate-400 text-[11px] font-mono-num shrink-0">
                      {highestCleared}/{goal.floor}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Bottom Persistent Capsule Navigation Bar (matches reference screenshot) */}
        <div className="px-3 py-2.5 bg-[#0A0E16] border-t border-white/10 flex items-center gap-2.5 shrink-0">
          <button
            onClick={onClose}
            aria-label="Back"
            className="w-11 h-11 rounded-full bg-[#242832] hover:bg-[#313744] text-white flex items-center justify-center border border-white/10 shrink-0 transition"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <div className="flex-1 rounded-full bg-[#1C2029] border border-white/10 p-1 grid grid-cols-2 gap-1">
            <button
              onClick={() => setTab('ascent')}
              className={`py-2 px-2 rounded-full text-[11px] sm:text-xs font-extrabold transition truncate ${
                tab === 'ascent'
                  ? 'bg-[#D8F274] text-[#141A0C] shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Cathedral Ascent
            </button>
            <button
              onClick={() => setTab('goals')}
              className={`relative py-2 px-2 rounded-full text-[11px] sm:text-xs font-extrabold transition truncate ${
                tab === 'goals'
                  ? 'bg-[#D8F274] text-[#141A0C] shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Goals
              {hasUnclaimedGoal && (
                <span className="absolute -top-1 right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-extrabold flex items-center justify-center shadow">
                  !
                </span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
