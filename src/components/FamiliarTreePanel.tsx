import React, { useEffect, useState } from 'react';
import { Check, Egg, Lock, Shield, Sparkles, Swords } from 'lucide-react';
import { FamiliarSkillNodeId, GameState } from '../types/game';
import {
  FAMILIARS,
  MAX_CH1_FAMILIAR_LEVEL,
  computeHeroStats,
} from '../data/gameData';
import {
  computeFamiliarHeroBonuses,
  getFamiliarCombatProfile,
  getFamiliarNodeRank,
  getFamiliarSkillCost,
  getFamiliarSkillTree,
  getFamiliarTrainCost,
  isFamiliarMilestoneUnlocked,
  isFamiliarNodeUnlocked,
} from '../data/familiarData';
import { formatCompact } from '../utils/format';
import { FamiliarSprite } from './GameArt';
import { ResourceSprite } from './ResourceArt';

interface FamiliarTreePanelProps {
  state: GameState;
  onSelectFamiliar: (id: string) => void;
  onHatchFamiliar?: (id: string) => void;
  onTrainFamiliar: (id: string) => void;
  onUpgradeFamiliarSkill?: (familiarId: string, nodeId: FamiliarSkillNodeId) => void;
}

const NODE_COORDS: Record<FamiliarSkillNodeId, { x: number; y: number }> = {
  root: { x: 50, y: 15 },
  fam_1: { x: 24, y: 42 },
  hero_1: { x: 76, y: 42 },
  fam_2: { x: 24, y: 69 },
  hero_2: { x: 76, y: 69 },
  capstone: { x: 50, y: 90 },
};

const NODE_EDGES: Array<[FamiliarSkillNodeId, FamiliarSkillNodeId]> = [
  ['root', 'fam_1'],
  ['root', 'hero_1'],
  ['fam_1', 'fam_2'],
  ['hero_1', 'hero_2'],
  ['fam_2', 'capstone'],
  ['hero_2', 'capstone'],
];

export const FamiliarTreePanel: React.FC<FamiliarTreePanelProps> = ({
  state,
  onSelectFamiliar,
  onHatchFamiliar,
  onTrainFamiliar,
  onUpgradeFamiliarSkill,
}) => {
  const [selectedFamId, setSelectedFamId] = useState<string>(
    state.activeFamiliarId ?? FAMILIARS[0].id
  );
  const [selectedNodeId, setSelectedNodeId] = useState<FamiliarSkillNodeId>('root');

  useEffect(() => {
    if (state.activeFamiliarId && !selectedFamId) {
      setSelectedFamId(state.activeFamiliarId);
    }
  }, [selectedFamId, state.activeFamiliarId]);

  const spiritDew = state.materials.spiritDew ?? 0;
  const soulFruit = state.materials.soulFruit ?? 0;

  if (!state.familiarUnlocked) {
    return (
      <div className="rounded-2xl bg-[#131722] border-2 border-[#0B0E14] p-6 text-center flex flex-col items-center gap-3">
        <div className="w-14 h-14 rounded-2xl bg-[#1B202C] border border-slate-700 flex items-center justify-center text-slate-400">
          <Lock className="w-6 h-6" />
        </div>
        <div>
          <div className="text-sm font-extrabold font-pixel text-emerald-300">
            Clear Prologue V to Awaken
          </div>
          <p className="text-xs text-slate-400 mt-1.5 max-w-xs leading-relaxed">
            Clear <span className="text-white font-bold">Prologue V (Stage 17)</span> to hatch
            Lumihorn, unlock Spirit Dew &amp; Soul Fruit drops, and awaken Familiar Skill Trees.
          </p>
        </div>
      </div>
    );
  }

  const selectedFam = FAMILIARS.find((f) => f.id === selectedFamId) ?? FAMILIARS[0];
  const famLv = Math.min(MAX_CH1_FAMILIAR_LEVEL, state.ownedFamiliars[selectedFam.id] ?? 0);
  const isOwned = famLv > 0;
  const isActive = state.activeFamiliarId === selectedFam.id;
  const milestoneReady = isFamiliarMilestoneUnlocked(selectedFam, state);
  const isFamMax = famLv >= MAX_CH1_FAMILIAR_LEVEL;
  const trainCost = getFamiliarTrainCost(Math.max(1, famLv));
  const canTrain =
    isOwned && !isFamMax && state.gold >= trainCost.gold && spiritDew >= trainCost.spiritDew;

  const canHatch =
    !isOwned &&
    milestoneReady &&
    spiritDew >= selectedFam.hatchCost.spiritDew &&
    soulFruit >= selectedFam.hatchCost.soulFruit &&
    state.gold >= selectedFam.hatchCost.gold;

  const heroStats = computeHeroStats(state);
  const famProfile = getFamiliarCombatProfile(
    selectedFam,
    Math.max(1, famLv || 1),
    state.familiarSkillTrees,
    heroStats
  );
  const heroBonds = computeFamiliarHeroBonuses(
    {
      familiarUnlocked: state.familiarUnlocked,
      activeFamiliarId: selectedFam.id,
      ownedFamiliars: {
        ...state.ownedFamiliars,
        [selectedFam.id]: Math.max(1, famLv),
      },
      familiarSkillTrees: state.familiarSkillTrees,
    },
    FAMILIARS
  );

  const treeNodes = getFamiliarSkillTree(selectedFam.id);
  const selectedNode =
    treeNodes.find((n) => n.id === selectedNodeId) ?? treeNodes[0];
  const nodeRank = getFamiliarNodeRank(
    state.familiarSkillTrees,
    selectedFam.id,
    selectedNode.id
  );
  const nodeUnlocked =
    isOwned && isFamiliarNodeUnlocked(selectedFam.id, selectedNode, state.familiarSkillTrees);
  const nodeMaxed = nodeRank >= selectedNode.maxRank;
  const nodeCost = getFamiliarSkillCost(selectedNode, nodeRank);
  const canUpgradeNode =
    Boolean(onUpgradeFamiliarSkill) &&
    isOwned &&
    nodeUnlocked &&
    !nodeMaxed &&
    spiritDew >= nodeCost.spiritDew &&
    soulFruit >= nodeCost.soulFruit &&
    state.starShards >= nodeCost.starShards;

  return (
    <div className="flex flex-col gap-3">
      {/* Familiar Materials Strip */}
      <div className="rounded-xl bg-[#0B0E14] border border-slate-800 px-3 py-2 flex items-center justify-between gap-2 flex-wrap text-xs font-mono-num">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-cyan-300 font-bold">
            <ResourceSprite kind="spiritDew" size={16} />
            <span>{formatCompact(spiritDew)} Spirit Dew</span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-fuchsia-300 font-bold">
            <ResourceSprite kind="soulFruit" size={16} />
            <span>{formatCompact(soulFruit)} Soul Fruit</span>
          </span>
        </div>
        <div className="flex items-center gap-3 text-slate-300">
          <span className="inline-flex items-center gap-1 font-bold text-orange-300">
            <ResourceSprite kind="starShards" size={14} />
            <span>{formatCompact(state.starShards)}</span>
          </span>
          <span className="inline-flex items-center gap-1 font-bold text-amber-300">
            <ResourceSprite kind="gold" size={14} />
            <span>{formatCompact(state.gold)}</span>
          </span>
        </div>
      </div>

      {/* Companion Selector Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {FAMILIARS.map((fam) => {
          const lv = Math.min(MAX_CH1_FAMILIAR_LEVEL, state.ownedFamiliars[fam.id] ?? 0);
          const owned = lv > 0;
          const active = state.activeFamiliarId === fam.id;
          const selected = selectedFam.id === fam.id;
          const unlocked = isFamiliarMilestoneUnlocked(fam, state);
          return (
            <button
              key={fam.id}
              type="button"
              onClick={() => {
                setSelectedFamId(fam.id);
              }}
              className={`rounded-xl border-2 p-2 text-left transition flex items-center gap-2 ${
                selected
                  ? 'bg-[#222838] border-amber-400'
                  : active
                  ? 'bg-[#192130] border-[#B9D86A]/70'
                  : 'bg-[#131722] border-slate-800 hover:border-slate-600'
              }`}
            >
              <div
                className={`w-10 h-10 rounded-lg bg-[#0B0E14] border border-slate-700 flex items-center justify-center shrink-0 ${
                  owned ? '' : unlocked ? 'opacity-80' : 'grayscale opacity-45'
                }`}
              >
                <FamiliarSprite familiarId={fam.id} size={34} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-extrabold font-pixel text-white truncate">
                  {fam.name}
                </div>
                <div className="text-[10px] font-mono-num truncate">
                  {active ? (
                    <span className="text-[#B9D86A] font-bold">Active · Lv.{lv}</span>
                  ) : owned ? (
                    <span className="text-cyan-300">Lv.{lv}/{MAX_CH1_FAMILIAR_LEVEL}</span>
                  ) : unlocked ? (
                    <span className="text-amber-300 font-bold">Ready to Hatch</span>
                  ) : (
                    <span className="text-slate-500">Locked</span>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Familiar Overview + Train / Hatch / Deploy */}
      <div className="rounded-2xl bg-[#131722] border-2 border-slate-700/80 p-3 flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-14 h-14 rounded-xl bg-[#0B0E14] border-2 flex items-center justify-center shrink-0"
              style={{ borderColor: selectedFam.primaryColor }}
            >
              <FamiliarSprite familiarId={selectedFam.id} size={48} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-extrabold font-pixel text-white">
                  {selectedFam.name}
                </span>
                <span
                  className="px-1.5 py-0.5 rounded text-[10px] font-extrabold border"
                  style={{
                    borderColor: selectedFam.primaryColor,
                    color: selectedFam.accentColor,
                  }}
                >
                  {selectedFam.element} · {selectedFam.combatElement}
                </span>
                {isOwned && (
                  <span className="text-xs font-extrabold font-mono-num text-violet-300">
                    Lv.{famLv}/{MAX_CH1_FAMILIAR_LEVEL}
                  </span>
                )}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">{selectedFam.title}</div>
              <div className="text-[11px] font-mono-num text-emerald-300 mt-1">
                Hero Bond: +{heroBonds.heroAtkPct}% ATK · +{heroBonds.heroDefPct}% DEF · +{heroBonds.heroHpPct}% HP · +{heroBonds.heroSpdPct}% SPD
                {heroBonds.heroCritRate > 0 ? ` · +${heroBonds.heroCritRate}% Crit` : ''}
                {heroBonds.heroLightGain > 0 ? ` · +${heroBonds.heroLightGain}% ✦` : ''}
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            {isOwned ? (
              <>
                {!isFamMax ? (
                  <button
                    type="button"
                    disabled={!canTrain}
                    onClick={() => onTrainFamiliar(selectedFam.id)}
                    className="pixel-btn px-3 py-1.5 rounded-xl bg-[#B9D86A] border-2 border-[#0B0E14] text-[#0B0E14] text-[11px] font-extrabold font-mono-num inline-flex items-center gap-1.5 disabled:opacity-40"
                  >
                    <span>Train</span>
                    <ResourceSprite kind="spiritDew" size={13} />
                    <span>{trainCost.spiritDew}</span>
                    <ResourceSprite kind="gold" size={13} />
                    <span>{formatCompact(trainCost.gold)}</span>
                  </button>
                ) : (
                  <span className="px-2.5 py-1.5 rounded-xl bg-slate-800 text-amber-300 text-[11px] font-extrabold font-mono-num">
                    MAX Lv.{MAX_CH1_FAMILIAR_LEVEL}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => onSelectFamiliar(selectedFam.id)}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold border-2 border-[#0B0E14] flex items-center gap-1 ${
                    isActive
                      ? 'bg-sky-500 text-white'
                      : 'bg-[#1D2436] text-slate-200 hover:border-sky-400'
                  }`}
                >
                  {isActive && <Check className="w-3.5 h-3.5" />}
                  <span>{isActive ? 'Deployed' : 'Deploy'}</span>
                </button>
              </>
            ) : milestoneReady && onHatchFamiliar ? (
              <button
                type="button"
                disabled={!canHatch}
                onClick={() => onHatchFamiliar(selectedFam.id)}
                className="pixel-btn px-3 py-1.5 rounded-xl bg-amber-400 border-2 border-[#0B0E14] text-[#0B0E14] text-[11px] font-extrabold font-mono-num inline-flex items-center gap-1.5 disabled:opacity-40"
              >
                <Egg className="w-3.5 h-3.5" />
                <span>Hatch</span>
                {selectedFam.hatchCost.spiritDew > 0 && (
                  <span className="inline-flex items-center gap-0.5">
                    <ResourceSprite kind="spiritDew" size={12} />
                    {selectedFam.hatchCost.spiritDew}
                  </span>
                )}
                {selectedFam.hatchCost.soulFruit > 0 && (
                  <span className="inline-flex items-center gap-0.5">
                    <ResourceSprite kind="soulFruit" size={12} />
                    {selectedFam.hatchCost.soulFruit}
                  </span>
                )}
                {selectedFam.hatchCost.gold > 0 && (
                  <span className="inline-flex items-center gap-0.5">
                    <ResourceSprite kind="gold" size={12} />
                    {selectedFam.hatchCost.gold}
                  </span>
                )}
              </button>
            ) : (
              <span className="px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-[11px] font-bold text-slate-400 flex items-center gap-1">
                <Lock className="w-3 h-3" />
                <span>{selectedFam.unlockLabel}</span>
              </span>
            )}
          </div>
        </div>

        {/* Companion Battle Assist Card */}
        <div className="rounded-xl bg-[#0B0E14] border border-slate-800 p-2.5 flex items-center justify-between gap-3 flex-wrap">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-200">
              <Swords className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>
                Battle Assist: {selectedFam.assistName} (Every {famProfile.cooldownTurns}T)
              </span>
            </div>
            <div className="text-[11px] text-slate-300 mt-0.5">{selectedFam.assistDesc}</div>
          </div>
          <div className="text-[11px] font-mono-num text-right shrink-0">
            <div className="font-extrabold text-cyan-300">
              {famProfile.effectiveAtkPct}% ATK ({formatCompact(famProfile.effectiveAtk)})
            </div>
            <div className="text-slate-400">
              Crit {famProfile.critRate}% / {famProfile.critDmg}%
              {famProfile.healPct > 0 ? ` · +${famProfile.healPct}% Heal` : ''}
            </div>
          </div>
        </div>
      </div>

      {/* Interactive 6-Node Skill Tree */}
      <div className="rounded-2xl bg-[#131722] border-2 border-slate-700/80 p-3 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-cyan-300" />
            <span className="text-xs font-extrabold font-pixel text-white">
              {selectedFam.name} Skill Tree
            </span>
          </div>
          <span className="text-[10px] text-slate-400 font-semibold">
            Benched hatched Familiars grant 25% of their Hero Bond nodes
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-stretch">
          {/* Tree Graph Canvas */}
          <div className="sm:col-span-3 relative h-[235px] rounded-xl bg-[#0B0E14] border border-slate-800 overflow-hidden">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
              {NODE_EDGES.map(([fromId, toId]) => {
                const a = NODE_COORDS[fromId];
                const b = NODE_COORDS[toId];
                const fromRank = getFamiliarNodeRank(state.familiarSkillTrees, selectedFam.id, fromId);
                const toRank = getFamiliarNodeRank(state.familiarSkillTrees, selectedFam.id, toId);
                const lit = fromRank > 0 && toRank > 0;
                const avail = fromRank > 0;
                return (
                  <line
                    key={`${fromId}-${toId}`}
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke={lit ? selectedFam.primaryColor : avail ? '#64748B' : '#1E293B'}
                    strokeWidth={lit ? '1.8' : '1.2'}
                    strokeDasharray={lit ? undefined : '2 1.5'}
                  />
                );
              })}
            </svg>

            {treeNodes.map((node) => {
              const pos = NODE_COORDS[node.id];
              const rank = getFamiliarNodeRank(state.familiarSkillTrees, selectedFam.id, node.id);
              const unlocked =
                isOwned && isFamiliarNodeUnlocked(selectedFam.id, node, state.familiarSkillTrees);
              const isSelected = selectedNode.id === node.id;
              const branchColor =
                node.branch === 'familiar'
                  ? '#F59E0B'
                  : node.branch === 'hero'
                  ? '#10B981'
                  : node.branch === 'capstone'
                  ? '#E879F9'
                  : '#38BDF8';

              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => setSelectedNodeId(node.id)}
                  style={{
                    left: `${pos.x}%`,
                    top: `${pos.y}%`,
                    transform: 'translate(-50%, -50%)',
                    borderColor: isSelected
                      ? '#FFFFFF'
                      : rank > 0
                      ? branchColor
                      : unlocked
                      ? '#64748B'
                      : '#1E293B',
                  }}
                  className={`absolute px-2 py-1 rounded-lg border-2 min-w-[82px] max-w-[108px] text-center transition ${
                    rank > 0
                      ? 'bg-[#172133]'
                      : unlocked
                      ? 'bg-[#121723]'
                      : 'bg-[#090C12] opacity-60'
                  }`}
                >
                  <div
                    className="text-[9px] font-extrabold truncate"
                    style={{ color: rank > 0 || unlocked ? branchColor : '#64748B' }}
                  >
                    {node.branch === 'familiar'
                      ? 'COMPANION'
                      : node.branch === 'hero'
                      ? 'HERO BOND'
                      : node.branch === 'capstone'
                      ? 'CAPSTONE'
                      : 'CORE'}
                  </div>
                  <div className="text-[10px] font-bold text-white truncate leading-tight">
                    {node.name}
                  </div>
                  <div className="text-[9px] font-mono-num text-slate-300">
                    {rank}/{node.maxRank}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Node Inspector */}
          <div className="sm:col-span-2 rounded-xl bg-[#0B0E14] border border-slate-800 p-3 flex flex-col justify-between gap-2.5">
            <div>
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-extrabold font-pixel text-white">
                  {selectedNode.name}
                </span>
                <span className="text-[11px] font-mono-num font-bold text-cyan-300">
                  {nodeRank}/{selectedNode.maxRank}
                </span>
              </div>
              <p className="text-[11px] text-slate-300 mt-1.5 leading-relaxed">
                {selectedNode.summary}
              </p>
            </div>

            {!isOwned ? (
              <div className="px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-slate-400 text-center font-semibold">
                Hatch {selectedFam.name} to upgrade nodes
              </div>
            ) : nodeMaxed ? (
              <div className="px-2.5 py-2 rounded-lg bg-emerald-950/60 border border-emerald-500/40 text-[11px] text-emerald-300 text-center font-extrabold">
                Node Mastered
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-num">
                  <span
                    className={`inline-flex items-center gap-1 font-bold ${
                      spiritDew >= nodeCost.spiritDew ? 'text-cyan-300' : 'text-rose-400'
                    }`}
                  >
                    <ResourceSprite kind="spiritDew" size={14} />
                    <span>{nodeCost.spiritDew}</span>
                  </span>
                  {nodeCost.soulFruit > 0 && (
                    <span
                      className={`inline-flex items-center gap-1 font-bold ${
                        soulFruit >= nodeCost.soulFruit ? 'text-fuchsia-300' : 'text-rose-400'
                      }`}
                    >
                      <ResourceSprite kind="soulFruit" size={14} />
                      <span>{nodeCost.soulFruit}</span>
                    </span>
                  )}
                  {nodeCost.starShards > 0 && (
                    <span
                      className={`inline-flex items-center gap-1 font-bold ${
                        state.starShards >= nodeCost.starShards ? 'text-orange-300' : 'text-rose-400'
                      }`}
                    >
                      <ResourceSprite kind="starShards" size={14} />
                      <span>{nodeCost.starShards}</span>
                    </span>
                  )}
                </div>

                {onUpgradeFamiliarSkill && (
                  <button
                    type="button"
                    disabled={!canUpgradeNode}
                    onClick={() => onUpgradeFamiliarSkill(selectedFam.id, selectedNode.id)}
                    className="pixel-btn w-full py-2 px-3 rounded-xl bg-cyan-400 border-2 border-[#0B0E14] text-[#0B0E14] text-xs font-extrabold disabled:opacity-35 flex items-center justify-center gap-1.5"
                  >
                    {!nodeUnlocked ? (
                      <>
                        <Lock className="w-3.5 h-3.5" />
                        <span>Unlock Prior Node</span>
                      </>
                    ) : (
                      <>
                        <Shield className="w-3.5 h-3.5" />
                        <span>Upgrade Rank {nodeRank + 1}</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
