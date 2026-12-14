import React, { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Clock,
  Crown,
  Eye,
  Home,
  Shield,
  Swords,
  Users,
  X,
} from 'lucide-react';
import { GameState, TroopUnitId } from '../types/game';
import { MAX_HUB_UPGRADE_LEVEL } from '../data/gameData';
import {
  RAID_FACTIONS,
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
  getTownWallPower,
  getTrainBatchCost,
  getTroopPower,
  normalizeTroops,
} from '../data/troopData';
import { ResourceSprite } from './ResourceArt';
import { FactionThreatLogo, UnitLogo } from './TroopArt';

export type BarracksTab = 'train' | 'directory';

interface BarracksModalProps {
  state: GameState;
  initialTab?: BarracksTab;
  showTrainTab?: boolean;
  onClose: () => void;
  onTrainTroops: (unitId: TroopUnitId, count: number) => void;
  onDistributeTroop: (townId: string, unitId: TroopUnitId, delta: number) => void;
  onBulkDistribute: (mode: 'auto_fill' | 'split' | 'recall_all') => void;
  onInspectTown?: (townId: string) => void;
  onDefendOrRecaptureTown: (townId: string) => void;
  onAssaultCapturedTown?: (townId: string) => void;
}

export const BarracksModal: React.FC<BarracksModalProps> = ({
  state,
  initialTab = 'train',
  showTrainTab = true,
  onClose,
  onTrainTroops,
  onDistributeTroop,
  onBulkDistribute,
  onInspectTown,
  onDefendOrRecaptureTown,
}) => {
  const [tab, setTab] = useState<BarracksTab>(showTrainTab ? initialTab : 'directory');
  const [selectedUnit, setSelectedUnit] = useState<TroopUnitId>('swordsman');
  const [batchSize, setBatchSize] = useState<number>(5);
  const [expandedTownId, setExpandedTownId] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 500);
    return () => clearInterval(id);
  }, []);

  const reserve = normalizeTroops(state.armyReserve);
  const reserveCount = getTotalTroopCount(reserve);
  const reservePower = getTroopPower(reserve);
  const queue = state.trainingQueue ?? [];

  const wood = state.materials.wood ?? 0;
  const stone = state.materials.stone ?? 0;
  const activeDef = TROOP_UNITS[selectedUnit];
  const batchCost = getTrainBatchCost(selectedUnit, batchSize);
  const canAffordBatch =
    state.gold >= batchCost.gold &&
    wood >= batchCost.wood &&
    stone >= batchCost.stone;

  const conqueredHubs = getAllConqueredHubs(state);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-2.5 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[92vh] overflow-hidden rounded-2xl bg-[#141A26] border-2 border-[#0B0E14] pixel-panel text-white shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 px-4 py-3 bg-[#0F141E] border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Shield className="w-4 h-4 text-amber-300 shrink-0" />
            <h3 className="text-xs sm:text-sm font-extrabold font-pixel truncate">
              {showTrainTab ? 'Crossroads Barracks · Garrison' : 'Garrison Directory'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Barracks"
            className="w-8 h-8 rounded-lg bg-[#1E2638] hover:bg-slate-700 flex items-center justify-center text-slate-300 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        {showTrainTab && (
          <div className="px-4 pt-2.5 pb-2 bg-[#101520] border-b border-slate-800 flex items-center justify-between gap-2 flex-wrap shrink-0">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setTab('train')}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold font-pixel transition ${
                  tab === 'train'
                    ? 'bg-amber-400 text-[#0B0E14]'
                    : 'bg-[#1B2233] text-slate-300 hover:text-white'
                }`}
              >
                Train T1
              </button>
              <button
                type="button"
                onClick={() => setTab('directory')}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold font-pixel transition flex items-center gap-1.5 ${
                  tab === 'directory'
                    ? 'bg-[#B9D86A] text-[#0B0E14]'
                    : 'bg-[#1B2233] text-slate-300 hover:text-white'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Garrison ({conqueredHubs.length})</span>
              </button>
            </div>

            <div className="flex items-center gap-2.5 text-[11px] font-mono-num">
              <span className="inline-flex items-center gap-1 text-amber-300 font-bold">
                <ResourceSprite kind="gold" size={13} />
                {state.gold}
              </span>
              <span className="inline-flex items-center gap-1 text-amber-400 font-bold">
                <ResourceSprite kind="wood" size={13} />
                {wood}
              </span>
              <span className="inline-flex items-center gap-1 text-slate-300 font-bold">
                <ResourceSprite kind="stone" size={13} />
                {stone}
              </span>
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
          {/* Reserve Banner (Unit Logos + T1 + Counts) */}
          <div className="rounded-xl bg-[#0F141E] border border-slate-800 p-2.5">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-[11px] font-extrabold font-pixel text-slate-200">
                Reserve Army ({reserveCount})
              </span>
              <span className="text-[11px] font-mono-num font-bold text-[#B9D86A]">
                {reservePower} PWR
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {TROOP_UNIT_IDS.map((uid) => (
                <button
                  key={uid}
                  type="button"
                  onClick={() => {
                    if (tab === 'train') setSelectedUnit(uid);
                  }}
                  className={`flex flex-col items-center p-1.5 rounded-xl border transition ${
                    tab === 'train' && selectedUnit === uid
                      ? 'bg-[#1E283D] border-amber-400'
                      : 'bg-[#151B28] border-slate-800 hover:border-slate-600'
                  }`}
                >
                  <UnitLogo unitId={uid} size={34} count={reserve[uid]} />
                  <span className="mt-1.5 text-[9px] font-bold text-slate-300 truncate max-w-full">
                    {TROOP_UNITS[uid].shortLabel}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {tab === 'train' && showTrainTab && (
            <>
              {/* Active Training Controls (RoK style batch + resource cost) */}
              <div className="rounded-xl bg-[#101521] border border-slate-700/80 p-3 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <UnitLogo unitId={selectedUnit} size={46} />
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-extrabold font-pixel text-white">
                        T1 {activeDef.name}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {activeDef.role} ·{' '}
                        <span className="text-[#B9D86A] font-mono-num font-bold">
                          {activeDef.power} PWR
                        </span>{' '}
                        · {activeDef.trainSec}s/unit
                      </div>
                    </div>
                  </div>
                </div>

                {/* Batch Selector */}
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5">
                    {[1, 5, 10, 25].map((qty) => (
                      <button
                        key={qty}
                        type="button"
                        onClick={() => setBatchSize(qty)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-extrabold font-mono-num border transition ${
                          batchSize === qty
                            ? 'bg-sky-400 text-[#0B0E14] border-[#0B0E14]'
                            : 'bg-[#1B2233] text-slate-300 border-slate-700 hover:text-white'
                        }`}
                      >
                        ×{qty}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2.5 text-xs font-mono-num font-bold">
                    <span className={state.gold >= batchCost.gold ? 'text-amber-300' : 'text-rose-400'}>
                      {batchCost.gold}G
                    </span>
                    <span
                      className={`inline-flex items-center gap-0.5 ${
                        wood >= batchCost.wood ? 'text-amber-400' : 'text-rose-400'
                      }`}
                    >
                      <ResourceSprite kind="wood" size={12} />
                      {batchCost.wood}
                    </span>
                    <span
                      className={`inline-flex items-center gap-0.5 ${
                        stone >= batchCost.stone ? 'text-slate-200' : 'text-rose-400'
                      }`}
                    >
                      <ResourceSprite kind="stone" size={12} />
                      {batchCost.stone}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!canAffordBatch || queue.length >= 4}
                  onClick={() => onTrainTroops(selectedUnit, batchSize)}
                  className="pixel-btn w-full py-2.5 rounded-xl border-2 border-[#0B0E14] bg-[#B9D86A] hover:brightness-105 disabled:bg-slate-800 disabled:text-slate-400 text-[#0B0E14] text-xs font-extrabold flex items-center justify-center gap-2"
                >
                  <Swords className="w-4 h-4" />
                  <span>
                    {queue.length >= 4
                      ? 'Queue Full (Max 4)'
                      : `Train ${batchSize} T1 ${activeDef.name} (${Math.round(
                          batchCost.durationMs / 1000
                        )}s)`}
                  </span>
                </button>
              </div>

              {/* Active Training Queue */}
              <div className="rounded-xl bg-[#0F141E] border border-slate-800 p-3 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-300">
                  <span className="flex items-center gap-1.5 font-pixel text-sky-300">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Training Queue ({queue.length}/4)</span>
                  </span>
                  <span className="text-[10px] text-slate-400">
                    Main Settlement Only
                  </span>
                </div>

                {queue.length === 0 ? (
                  <div className="text-[11px] text-slate-500 py-2 text-center">
                    No active training batches. Select a T1 class above to begin.
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {queue.map((batch) => {
                      const def = TROOP_UNITS[batch.unitId];
                      const totalMs = Math.max(1000, batch.completesAt - batch.startedAt);
                      const remMs = Math.max(0, batch.completesAt - nowMs);
                      const pct = Math.min(100, Math.round(((totalMs - remMs) / totalMs) * 100));
                      return (
                        <div
                          key={batch.id}
                          className="p-2 rounded-lg bg-[#151C2B] border border-slate-800 flex items-center gap-2.5"
                        >
                          <UnitLogo unitId={batch.unitId} size={30} count={batch.count} />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between text-[11px] font-bold">
                              <span>T1 {def.name}</span>
                              <span className="font-mono-num text-amber-300">
                                {Math.ceil(remMs / 1000)}s
                              </span>
                            </div>
                            <div className="h-1.5 mt-1 rounded-full bg-[#0B0E14] overflow-hidden">
                              <div
                                className="h-full bg-sky-400 transition-all duration-300"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}

          {tab === 'directory' && (
            <>
              {/* Unified Bulk Distribution Controls */}
              <div className="rounded-xl bg-[#101521] border border-slate-700/80 p-2.5 flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[11px] font-bold text-slate-300">
                  Manage All Towns ({conqueredHubs.length})
                </span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    disabled={reserveCount === 0 || conqueredHubs.length === 0}
                    onClick={() => onBulkDistribute('auto_fill')}
                    className="pixel-btn px-2.5 py-1.5 rounded-lg bg-[#B9D86A] disabled:bg-slate-800 disabled:text-slate-500 text-[#0B0E14] text-[11px] font-extrabold"
                  >
                    Auto-Fill
                  </button>
                  <button
                    type="button"
                    disabled={conqueredHubs.length === 0}
                    onClick={() => onBulkDistribute('split')}
                    className="pixel-btn px-2.5 py-1.5 rounded-lg bg-sky-400 disabled:bg-slate-800 disabled:text-slate-500 text-[#0B0E14] text-[11px] font-extrabold"
                  >
                    Split Evenly
                  </button>
                  <button
                    type="button"
                    disabled={conqueredHubs.length === 0}
                    onClick={() => onBulkDistribute('recall_all')}
                    className="pixel-btn px-2.5 py-1.5 rounded-lg bg-[#232B3E] hover:bg-slate-600 disabled:opacity-40 text-white text-[11px] font-bold"
                  >
                    Recall All
                  </button>
                </div>
              </div>

              {/* Per-Town List (Summary + Expandable Individual +/- Management) */}
              {conqueredHubs.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-400">
                  Conquer Valenport or Pelagos towns on the World Map to station garrisons.
                </div>
              ) : (
                <div className="space-y-2">
                  {conqueredHubs.map((hub) => {
                    const lv = Math.max(
                      1,
                      Math.min(MAX_HUB_UPGRADE_LEVEL, state.settlementLevels?.[hub.id] ?? 1)
                    );
                    const gar = normalizeTroops(
                      state.townGarrisons?.[hub.id] ?? createEmptyTroops()
                    );
                    const garCount = getTotalTroopCount(gar);
                    const cap = getTownGarrisonCap(hub.tier, lv);
                    const defPower = getTownDefenseTotal(hub.tier, lv, gar);
                    const wallPow = getTownWallPower(hub.tier, lv);
                    const threat = state.townThreats?.[hub.id];
                    const faction = threat ? RAID_FACTIONS[threat.factionId] : null;
                    const isExpanded = expandedTownId === hub.id;

                    return (
                      <div
                        key={hub.id}
                        className={`rounded-xl border p-2.5 transition ${
                          threat?.status === 'captured'
                            ? 'bg-[#1D1017] border-rose-500/70'
                            : threat?.status === 'raid'
                            ? 'bg-[#1E1512] border-amber-500/70'
                            : 'bg-[#101521] border-slate-800'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedTownId(isExpanded ? null : hub.id)
                            }
                            className="flex items-center gap-2 min-w-0 text-left flex-1"
                          >
                            {isExpanded ? (
                              <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                            ) : (
                              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                            )}
                            {hub.tier === 'capital' ? (
                              <Crown className="w-4 h-4 text-[#FEF08A] shrink-0" />
                            ) : hub.tier === 'city' ? (
                              <Shield className="w-4 h-4 text-sky-300 shrink-0" />
                            ) : (
                              <Home className="w-4 h-4 text-emerald-300 shrink-0" />
                            )}
                            <div className="min-w-0">
                              <div className="text-xs font-extrabold text-white truncate flex items-center gap-1.5">
                                <span>{hub.name}</span>
                                <span className="text-[10px] font-mono-num text-amber-300">
                                  Lv.{lv}
                                </span>
                              </div>
                              <div className="text-[10px] font-mono-num text-slate-400">
                                {garCount}/{cap} Troops · {defPower} DEF (Wall {wallPow})
                              </div>
                            </div>
                          </button>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {threat && faction && (
                              <div className="flex items-center gap-1">
                                <FactionThreatLogo factionId={faction.id} size={24} />
                                <span
                                  className="text-[9px] font-extrabold font-pixel px-1.5 py-0.5 rounded bg-[#0B0E14]"
                                  style={{ color: faction.accentHex }}
                                >
                                  {threat.status === 'captured' ? 'CAPTURED' : 'RAID'}
                                </span>
                              </div>
                            )}

                            {/* Compact Unit Logos for Non-Zero Stationed Troops */}
                            <div className="hidden sm:flex items-center gap-1">
                              {TROOP_UNIT_IDS.filter((u) => gar[u] > 0).map((uid) => (
                                <UnitLogo key={uid} unitId={uid} size={24} count={gar[uid]} />
                              ))}
                            </div>

                            {onInspectTown && (
                              <button
                                type="button"
                                onClick={() => onInspectTown(hub.id)}
                                className="p-1.5 rounded-lg bg-[#1C2436] hover:bg-slate-700 text-sky-300"
                                title="View Town & Wall"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Quick Recapture / Defend Bar if Threatened */}
                        {threat && faction && (() => {
                          const isCaptured = threat.status === 'captured';
                          const reqTroops = isCaptured
                            ? threat.requiredTroops ?? getRecaptureRequiredTroops(hub.tier, lv)
                            : 0;
                          const hasTroops = !isCaptured || reserveCount >= reqTroops;
                          const campName = getCampDisplayName(
                            threat.sourceCampId ?? getSourceCampForTown(hub.id)
                          );
                          return (
                            <div className="mt-2 pt-2 border-t border-slate-800/80 flex items-center justify-between gap-2 flex-wrap">
                              <span className="text-[10px] text-slate-300">
                                {faction.name} ({threat.power} PWR · From {campName})
                                {isCaptured ? ` · Needs ${reqTroops} Reserve Troops (${reserveCount}/${reqTroops})` : ''}
                              </span>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  disabled={!hasTroops}
                                  onClick={() => {
                                    onDefendOrRecaptureTown(hub.id);
                                    onClose();
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-rose-500 hover:bg-rose-400 disabled:bg-slate-800 disabled:text-slate-500 text-white text-[10px] font-extrabold flex items-center gap-1"
                                >
                                  <Swords className="w-3 h-3" />
                                  <span>
                                    {isCaptured
                                      ? `Recapture (${reqTroops} Troops)`
                                      : 'Defend'}
                                  </span>
                                </button>
                              </div>
                            </div>
                          );
                        })()}

                        {/* Expanded Individual Town Distribution */}
                        {isExpanded && (
                          <div className="mt-2.5 pt-2.5 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                            {TROOP_UNIT_IDS.map((uid) => {
                              const def = TROOP_UNITS[uid];
                              const stationed = gar[uid] ?? 0;
                              const avail = reserve[uid] ?? 0;
                              const canAdd =
                                threat?.status !== 'captured' &&
                                avail > 0 &&
                                garCount < cap;
                              return (
                                <div
                                  key={uid}
                                  className="flex items-center justify-between gap-2 p-1.5 rounded-lg bg-[#151C2B] border border-slate-800"
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <UnitLogo unitId={uid} size={28} count={stationed} />
                                    <span className="text-[11px] font-bold truncate">
                                      {def.name}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      type="button"
                                      disabled={stationed <= 0}
                                      onClick={() => onDistributeTroop(hub.id, uid, -1)}
                                      className="w-6 h-6 rounded bg-[#232B3E] hover:bg-slate-600 disabled:opacity-30 text-[10px] font-extrabold"
                                    >
                                      -1
                                    </button>
                                    <button
                                      type="button"
                                      disabled={!canAdd}
                                      onClick={() => onDistributeTroop(hub.id, uid, 1)}
                                      className="w-6 h-6 rounded bg-[#B9D86A] disabled:bg-slate-800 disabled:text-slate-500 text-[#0B0E14] text-[10px] font-extrabold"
                                    >
                                      +1
                                    </button>
                                    <button
                                      type="button"
                                      disabled={!canAdd}
                                      onClick={() => onDistributeTroop(hub.id, uid, 5)}
                                      className="w-6 h-6 rounded bg-sky-400 disabled:bg-slate-800 disabled:text-slate-500 text-[#0B0E14] text-[10px] font-extrabold"
                                    >
                                      +5
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
