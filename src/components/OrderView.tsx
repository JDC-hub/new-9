import React, { useMemo, useState } from 'react';
import { Check, Lock, MapPin, Swords } from 'lucide-react';
import { ComputedStats, GameState } from '../types/game';
import {
  ALL_ORDER_NODES,
  CHAOS_HARBINGER_NODES,
  DARKNESS_GENERAL_NODES,
  OrderNodeDef,
  getOrderNodeProgress,
} from '../data/orderData';
import { WORLD_CONTINENT_COUNT } from '../data/worldMapData';
import { formatCompact } from '../utils/format';
import { BossPortrait } from './GameArt';

interface OrderViewProps {
  state: GameState;
  stats: ComputedStats;
  onHuntOrderNode: (node: OrderNodeDef) => void;
  onShowOnMap: (node: OrderNodeDef) => void;
}

interface NodeCoord {
  x: number; // 0..100 (%)
  y: number; // 0..100 (%)
  diameter: number; // px
}

const NODE_COORDS: Record<string, NodeCoord> = {
  // 3 Chaos Gods ABOVE Demon King (Centered)
  god_nyxor: { x: 38, y: 14, diameter: 46 },
  god_aetherion: { x: 50, y: 11, diameter: 48 },
  god_khaos_vorn: { x: 62, y: 14, diameter: 46 },

  // Demon King Center
  demon_king_sovereign: { x: 50, y: 58, diameter: 66 },

  // 8 Darkness Generals orbiting Demon King (Centered)
  gen_valkor: { x: 33, y: 40, diameter: 42 },
  gen_pyra: { x: 42, y: 34, diameter: 42 },
  gen_3: { x: 58, y: 34, diameter: 42 },
  gen_4: { x: 67, y: 40, diameter: 42 },
  gen_5: { x: 33, y: 71, diameter: 42 },
  gen_6: { x: 42, y: 84, diameter: 42 },
  gen_7: { x: 58, y: 84, diameter: 42 },
  gen_8: { x: 67, y: 71, diameter: 42 },

  // Left Side: 6 Harbinger Seals (I–VI)
  harb_thalassa: { x: 8, y: 24, diameter: 40 },
  harb_malakor: { x: 20, y: 24, diameter: 40 },
  harb_3: { x: 8, y: 52, diameter: 40 },
  harb_4: { x: 20, y: 52, diameter: 40 },
  harb_5: { x: 8, y: 80, diameter: 40 },
  harb_6: { x: 20, y: 80, diameter: 40 },

  // Right Side: 6 Harbinger Seals (VII–XII)
  harb_7: { x: 80, y: 24, diameter: 40 },
  harb_8: { x: 92, y: 24, diameter: 40 },
  harb_9: { x: 80, y: 52, diameter: 40 },
  harb_10: { x: 92, y: 52, diameter: 40 },
  harb_11: { x: 80, y: 80, diameter: 40 },
  harb_12: { x: 92, y: 80, diameter: 40 },
};

const WEB_EDGES: Array<{ from: string; to: string; tone: 'chaos' | 'darkness' | 'harbinger' | 'tether' }> = [
  // Chaos Gods -> Demon King
  { from: 'god_nyxor', to: 'demon_king_sovereign', tone: 'chaos' },
  { from: 'god_aetherion', to: 'demon_king_sovereign', tone: 'chaos' },
  { from: 'god_khaos_vorn', to: 'demon_king_sovereign', tone: 'chaos' },
  // Chaos God triad
  { from: 'god_nyxor', to: 'god_aetherion', tone: 'chaos' },
  { from: 'god_aetherion', to: 'god_khaos_vorn', tone: 'chaos' },

  // Demon King -> 8 Generals
  { from: 'demon_king_sovereign', to: 'gen_valkor', tone: 'darkness' },
  { from: 'demon_king_sovereign', to: 'gen_pyra', tone: 'darkness' },
  { from: 'demon_king_sovereign', to: 'gen_3', tone: 'darkness' },
  { from: 'demon_king_sovereign', to: 'gen_4', tone: 'darkness' },
  { from: 'demon_king_sovereign', to: 'gen_5', tone: 'darkness' },
  { from: 'demon_king_sovereign', to: 'gen_6', tone: 'darkness' },
  { from: 'demon_king_sovereign', to: 'gen_7', tone: 'darkness' },
  { from: 'demon_king_sovereign', to: 'gen_8', tone: 'darkness' },

  // Outer Darkness ring
  { from: 'gen_valkor', to: 'gen_pyra', tone: 'darkness' },
  { from: 'gen_pyra', to: 'gen_3', tone: 'darkness' },
  { from: 'gen_3', to: 'gen_4', tone: 'darkness' },
  { from: 'gen_4', to: 'gen_8', tone: 'darkness' },
  { from: 'gen_8', to: 'gen_7', tone: 'darkness' },
  { from: 'gen_7', to: 'gen_6', tone: 'darkness' },
  { from: 'gen_6', to: 'gen_5', tone: 'darkness' },
  { from: 'gen_5', to: 'gen_valkor', tone: 'darkness' },

  // Tethers from Center Mechanism -> Left 6 Seals
  { from: 'god_nyxor', to: 'harb_malakor', tone: 'tether' },
  { from: 'gen_valkor', to: 'harb_4', tone: 'tether' },
  { from: 'gen_5', to: 'harb_6', tone: 'tether' },

  // Left 6 Seals Web
  { from: 'harb_thalassa', to: 'harb_malakor', tone: 'harbinger' },
  { from: 'harb_3', to: 'harb_4', tone: 'harbinger' },
  { from: 'harb_5', to: 'harb_6', tone: 'harbinger' },
  { from: 'harb_thalassa', to: 'harb_3', tone: 'harbinger' },
  { from: 'harb_3', to: 'harb_5', tone: 'harbinger' },
  { from: 'harb_malakor', to: 'harb_4', tone: 'harbinger' },
  { from: 'harb_4', to: 'harb_6', tone: 'harbinger' },

  // Tethers from Center Mechanism -> Right 6 Seals
  { from: 'god_khaos_vorn', to: 'harb_7', tone: 'tether' },
  { from: 'gen_4', to: 'harb_9', tone: 'tether' },
  { from: 'gen_8', to: 'harb_11', tone: 'tether' },

  // Right 6 Seals Web
  { from: 'harb_7', to: 'harb_8', tone: 'harbinger' },
  { from: 'harb_9', to: 'harb_10', tone: 'harbinger' },
  { from: 'harb_11', to: 'harb_12', tone: 'harbinger' },
  { from: 'harb_7', to: 'harb_9', tone: 'harbinger' },
  { from: 'harb_9', to: 'harb_11', tone: 'harbinger' },
  { from: 'harb_8', to: 'harb_10', tone: 'harbinger' },
  { from: 'harb_10', to: 'harb_12', tone: 'harbinger' },
];

const CircleEmblem: React.FC<{
  node: OrderNodeDef;
  unmasked: boolean;
  defeated: boolean;
  size: number;
}> = ({ node, unmasked, defeated, size }) => {
  const accent =
    defeated
      ? '#34D399'
      : node.branch === 'chaos_god'
      ? '#E879F9'
      : node.branch === 'demon_king'
      ? '#F43F5E'
      : node.branch === 'chaos_harbinger'
      ? '#38BDF8'
      : '#FB923C';

  if (unmasked && node.bossPortraitId) {
    return (
      <div
        className={`rounded-full overflow-hidden flex items-center justify-center ${
          defeated ? 'grayscale opacity-75' : ''
        }`}
        style={{ width: size - 6, height: size - 6 }}
      >
        <BossPortrait bossId={node.bossPortraitId} size={size - 4} />
      </div>
    );
  }

  return (
    <svg width={size - 6} height={size - 6} viewBox="0 0 32 32" aria-hidden="true">
      {unmasked ? (
        <>
          <polygon points="16,4 26,16 16,28 6,16" fill={accent} opacity="0.25" />
          <path d="M10 14 L16 6 L22 14 L19 25 L13 25 Z" fill={accent} />
        </>
      ) : (
        <text
          x="16"
          y="21.5"
          textAnchor="middle"
          fontSize={node.branch === 'demon_king' ? '18' : '15'}
          fontWeight="800"
          fill={accent}
          fontFamily="monospace"
        >
          ?
        </text>
      )}
    </svg>
  );
};

function getShortNodeLabel(node: OrderNodeDef, isUnmasked: boolean): string {
  if (!isUnmasked) return '?';
  if (node.id === 'demon_king_sovereign') return 'Demon King';
  return node.revealedName.split(' ')[0];
}

export const OrderView: React.FC<OrderViewProps> = ({
  state,
  stats,
  onHuntOrderNode,
  onShowOnMap,
}) => {
  const [selectedId, setSelectedId] = useState<string>('gen_valkor');

  const progressMap = useMemo(() => {
    const out: Record<string, ReturnType<typeof getOrderNodeProgress>> = {};
    ALL_ORDER_NODES.forEach((n) => {
      out[n.id] = getOrderNodeProgress(n, state);
    });
    return out;
  }, [state]);

  const defeatedGenerals = DARKNESS_GENERAL_NODES.filter(
    (n) => progressMap[n.id]?.status === 'defeated'
  ).length;
  const defeatedHarbingers = CHAOS_HARBINGER_NODES.filter(
    (n) => progressMap[n.id]?.status === 'defeated'
  ).length;

  const selectedNode =
    ALL_ORDER_NODES.find((n) => n.id === selectedId) ?? DARKNESS_GENERAL_NODES[0];
  const selProg = progressMap[selectedNode.id];

  return (
    <div className="flex flex-col gap-3 pb-4">
      {/* Minimal Header */}
      <div className="rounded-2xl bg-[#10141C] border-2 border-[#0B0E14] pixel-panel px-4 py-2.5 text-white flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm sm:text-base font-extrabold font-pixel text-fuchsia-300">
          The Order
        </h2>
        <div className="flex items-center gap-3 text-[11px] font-mono-num">
          <span className="text-orange-300 font-bold">Generals {defeatedGenerals}/8</span>
          <span className="text-slate-700">·</span>
          <span className="text-sky-300 font-bold">Harbingers {defeatedHarbingers}/12</span>
          <span className="text-slate-700">·</span>
          <span className="text-fuchsia-300 font-bold">
            Continents {state.reclaimedContinents.length}/{WORLD_CONTINENT_COUNT}
          </span>
        </div>
      </div>

      {/* Conspiracy Constellation Web: Lines Connected to Circles */}
      <div className="rounded-2xl bg-[#0B0E16] border-2 border-[#0B0E14] pixel-panel overflow-x-auto">
        <div className="relative min-w-[740px] h-[470px] sm:h-[510px] w-full select-none">
          {/* Subtle Ambient Radial Backdrops */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 50% 58%, rgba(244,63,94,0.1), transparent 34%), radial-gradient(circle at 50% 13%, rgba(217,70,239,0.08), transparent 26%), radial-gradient(circle at 14% 52%, rgba(56,189,248,0.07), transparent 26%), radial-gradient(circle at 86% 52%, rgba(56,189,248,0.07), transparent 26%)',
            }}
          />

          {/* Subtle Branch Group Labels */}
          <span className="absolute left-3 top-2.5 text-[9px] font-extrabold uppercase tracking-widest text-sky-400/60 pointer-events-none">
            6 Seals
          </span>
          <span className="absolute left-1/2 -translate-x-1/2 top-2 text-[9px] font-extrabold uppercase tracking-widest text-fuchsia-400/60 pointer-events-none">
            Chaos Gods
          </span>
          <span className="absolute left-1/2 -translate-x-1/2 bottom-2 text-[9px] font-extrabold uppercase tracking-widest text-orange-400/60 pointer-events-none">
            Darkness
          </span>
          <span className="absolute right-3 top-2.5 text-[9px] font-extrabold uppercase tracking-widest text-sky-400/60 pointer-events-none">
            6 Seals
          </span>

          {/* SVG Connection Lines */}
          <svg
            viewBox="0 0 1000 540"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full pointer-events-none"
          >
            {WEB_EDGES.map((edge, idx) => {
              const a = NODE_COORDS[edge.from];
              const b = NODE_COORDS[edge.to];
              if (!a || !b) return null;
              const isHighlighted =
                selectedId === edge.from || selectedId === edge.to;

              const stroke = isHighlighted
                ? '#FBBF24'
                : edge.tone === 'chaos'
                ? 'rgba(217,70,239,0.45)'
                : edge.tone === 'darkness'
                ? 'rgba(251,146,60,0.42)'
                : edge.tone === 'harbinger'
                ? 'rgba(56,189,248,0.42)'
                : 'rgba(148,163,184,0.24)';

              return (
                <line
                  key={`${edge.from}_${edge.to}_${idx}`}
                  x1={a.x * 10}
                  y1={a.y * 5.4}
                  x2={b.x * 10}
                  y2={b.y * 5.4}
                  stroke={stroke}
                  strokeWidth={isHighlighted ? 2.4 : edge.tone === 'tether' ? 1.3 : 1.7}
                  strokeDasharray={edge.tone === 'tether' && !isHighlighted ? '5 5' : undefined}
                />
              );
            })}
          </svg>

          {/* Circular Enemy Nodes */}
          {ALL_ORDER_NODES.map((node) => {
            const coord = NODE_COORDS[node.id];
            if (!coord) return null;
            const prog = progressMap[node.id];
            const isSel = selectedNode.id === node.id;
            const isDef = prog.status === 'defeated';
            const isRev = prog.isUnmasked;

            const ringColor = isSel
              ? '#FBBF24'
              : isDef
              ? '#34D399'
              : isRev
              ? '#F43F5E'
              : prog.cluesMet > 0
              ? '#F59E0B'
              : node.branch === 'chaos_god'
              ? '#A855F7'
              : node.branch === 'demon_king'
              ? '#E11D48'
              : node.branch === 'chaos_harbinger'
              ? '#0284C7'
              : '#475569';

            return (
              <div
                key={node.id}
                style={{
                  left: `${coord.x}%`,
                  top: `${coord.y}%`,
                  transform: 'translate(-50%, -50%)',
                }}
                className="absolute flex flex-col items-center"
              >
                <button
                  type="button"
                  onClick={() => setSelectedId(node.id)}
                  title={isRev ? node.revealedName : node.maskedName}
                  style={{
                    width: coord.diameter,
                    height: coord.diameter,
                    borderColor: ringColor,
                    boxShadow: isSel
                      ? '0 0 18px rgba(251,191,36,0.55)'
                      : isRev && !isDef
                      ? '0 0 12px rgba(244,63,94,0.35)'
                      : undefined,
                  }}
                  className={`relative rounded-full border-2 bg-[#111622] flex items-center justify-center transition-transform duration-150 hover:scale-110 ${
                    isSel ? 'scale-110 z-20' : 'z-10'
                  }`}
                >
                  <CircleEmblem
                    node={node}
                    unmasked={isRev}
                    defeated={isDef}
                    size={coord.diameter}
                  />
                  {isDef && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 border border-[#0B0E14] flex items-center justify-center">
                      <Check className="w-2.5 h-2.5 text-[#0B0E14]" strokeWidth={3} />
                    </span>
                  )}
                </button>
                <span
                  className={`mt-1 text-[10px] font-extrabold font-pixel leading-none whitespace-nowrap px-1 rounded ${
                    isSel
                      ? 'text-amber-300 bg-[#0B0E16]/90'
                      : isDef
                      ? 'text-emerald-300'
                      : isRev
                      ? 'text-white bg-[#0B0E16]/80'
                      : 'text-slate-500'
                  }`}
                >
                  {getShortNodeLabel(node, isRev)}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Minimal Selected Circle Bar */}
      <div className="rounded-2xl bg-[#161C28] border-2 border-[#0B0E14] pixel-panel px-4 py-3 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div
            className={`w-12 h-12 rounded-full border-2 bg-[#0B0E14] flex items-center justify-center shrink-0 ${
              selProg.status === 'defeated'
                ? 'border-emerald-400'
                : selProg.isUnmasked
                ? 'border-rose-400'
                : 'border-amber-400/70'
            }`}
          >
            <CircleEmblem
              node={selectedNode}
              unmasked={selProg.isUnmasked}
              defeated={selProg.status === 'defeated'}
              size={46}
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-extrabold font-pixel text-white">
                {selProg.isUnmasked ? selectedNode.revealedName : '???'}
              </span>
              <span className="text-[11px] text-slate-400">
                {selProg.isUnmasked ? selectedNode.title : `Continent ${selectedNode.continentNum}`}
              </span>
              {selectedNode.recommendedCp && (
                <span className="text-[11px] font-mono-num text-amber-300 font-bold">
                  · {formatCompact(selectedNode.recommendedCp)} CP
                </span>
              )}
              {selProg.status === 'defeated' && (
                <span className="text-[10px] font-extrabold text-emerald-400">· Defeated</span>
              )}
            </div>

            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
              {selectedNode.clues.map((clue) => {
                const met = clue.check(state);
                return (
                  <span
                    key={clue.id}
                    className={`inline-flex items-center gap-1 ${
                      met ? 'text-emerald-300 font-semibold' : 'text-slate-400'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        met ? 'bg-emerald-400' : 'bg-slate-600'
                      }`}
                    />
                    <span>{clue.label}</span>
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {selProg.isUnmasked && (
            <button
              type="button"
              onClick={() => onShowOnMap(selectedNode)}
              className="pixel-btn px-3 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>Show on Map</span>
            </button>
          )}

          {selectedNode.playableInCh1 && selectedNode.huntActionKind ? (
            <button
              type="button"
              onClick={() => onHuntOrderNode(selectedNode)}
              className={`pixel-btn px-4 py-2 rounded-xl border-2 border-[#0B0E14] text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap ${
                selProg.status === 'defeated'
                  ? 'bg-emerald-400 text-[#0B0E14]'
                  : stats.combatPower >= (selectedNode.recommendedCp ?? 5000) * 0.75
                  ? 'bg-[#B9D86A] text-[#0B0E14]'
                  : 'bg-rose-500 text-white'
              }`}
            >
              <Swords className="w-3.5 h-3.5" />
              <span>{selProg.status === 'defeated' ? 'Rematch' : 'Challenge'}</span>
            </button>
          ) : !selectedNode.playableInCh1 ? (
            <div className="px-3 py-2 rounded-xl bg-[#1B2232] border border-slate-700 text-slate-300 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap">
              <Lock className="w-3.5 h-3.5 text-slate-400" />
              <span>Continent {selectedNode.continentNum}</span>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};
