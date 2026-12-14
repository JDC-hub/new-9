import React from 'react';
import { ContractSealId } from '../types/game';
import { MercenaryDef, MercenaryWeaponStyle } from '../data/mercenaryData';

interface MercenaryLogoProps {
  sealId: ContractSealId;
  weaponStyle: MercenaryWeaponStyle;
  crestPrimary?: string;
  crestAccent?: string;
  discovered?: boolean;
  isHunting?: boolean;
  defeated?: boolean;
  size?: number;
}

const SEAL_RING_COLORS: Record<ContractSealId, string> = {
  copper_1: '#D97706',
  copper_2: '#F59E0B',
  copper_3: '#FDE047',
};

const INK = '#0B0E14';

const Px: React.FC<{ x: number; y: number; w?: number; h?: number; f: string }> = ({
  x,
  y,
  w = 1,
  h = 1,
  f,
}) => <rect x={x} y={y} width={w} height={h} fill={f} />;

function shadeHex(hex: string, factor: number): string {
  const clean = hex.replace('#', '');
  const n = parseInt(
    clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean,
    16
  );
  if (Number.isNaN(n)) return hex;
  const r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * factor)));
  const b = Math.min(255, Math.max(0, Math.round((n & 255) * factor)));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

const SKIN_TONES = ['#FFE0CE', '#F2C1A6', '#E5B495', '#FBE2D6', '#D49E7C'];
const HAIR_TONES = ['#3B2F2F', '#7C2D12', '#E2E8F0', '#1E293B', '#D97706'];

export const MercenarySprite: React.FC<{
  merc: MercenaryDef;
  discovered: boolean;
  isHunting?: boolean;
  defeated?: boolean;
  size?: number;
}> = ({ merc, discovered, isHunting = false, defeated = false, size = 88 }) => {
  const ringColor = SEAL_RING_COLORS[merc.sealId];

  // Generic shrouded human mercenary sprite with '?' in the middle
  if (!discovered) {
    const qColor = isHunting ? '#FB7185' : '#FBBF24';
    const cloakTone = '#1E293B';
    const cloakShade = '#0F172A';
    const cloakEdge = isHunting ? '#9F1239' : '#334155';

    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 96 96"
        shapeRendering="crispEdges"
        className="pixelated select-none overflow-visible"
        aria-hidden="true"
      >
        {/* Ground shadow */}
        <Px x={28} y={88} w={40} h={2} f="rgba(0,0,0,0.35)" />
        <Px x={33} y={90} w={30} h={2} f="rgba(0,0,0,0.22)" />

        {/* Shrouded cloak & shoulders */}
        <Px x={28} y={44} w={40} h={34} f={INK} />
        <Px x={25} y={52} w={46} h={24} f={INK} />
        <Px x={30} y={46} w={36} h={30} f={cloakTone} />
        <Px x={27} y={53} w={42} h={21} f={cloakTone} />
        <Px x={30} y={46} w={5} h={28} f={cloakEdge} />
        <Px x={61} y={46} w={5} h={28} f={cloakShade} />

        {/* Boots */}
        <Px x={36} y={76} w={9} h={13} f={INK} />
        <Px x={51} y={76} w={9} h={13} f={INK} />
        <Px x={38} y={77} w={5} h={10} f="#334155" />
        <Px x={53} y={77} w={5} h={10} f="#334155" />

        {/* Hooded Human Head Silhouette */}
        <Px x={31} y={14} w={34} h={31} f={INK} />
        <Px x={28} y={20} w={40} h={22} f={INK} />
        <Px x={38} y={11} w={20} h={4} f={INK} />
        <Px x={33} y={16} w={30} h={27} f={cloakTone} />
        <Px x={30} y={21} w={36} h={19} f={cloakTone} />
        <Px x={40} y={13} w={16} h={4} f={cloakEdge} />
        {/* Deep shadow under hood */}
        <Px x={35} y={24} w={26} h={18} f="#070A10" />
        <Px x={39} y={32} w={5} h={2} f={isHunting ? '#FB7185' : '#475569'} />
        <Px x={52} y={32} w={5} h={2} f={isHunting ? '#FB7185' : '#475569'} />

        {/* Center '?' Emblem on Torso */}
        <rect x={37} y={48} width={22} height={24} rx={3} fill="#0B0E14" stroke={qColor} strokeWidth={2} />
        <text
          x="48"
          y="66"
          textAnchor="middle"
          fontSize="18"
          fontWeight="900"
          fill={qColor}
          fontFamily="monospace"
        >
          ?
        </text>
      </svg>
    );
  }

  // Revealed unique human mercenary sprite
  const idx = (merc.rankOrder - 1) % 5;
  const skin = SKIN_TONES[idx];
  const skinShade = shadeHex(skin, 0.85);
  const hair = HAIR_TONES[(merc.rankOrder + idx) % HAIR_TONES.length];
  const hairLight = shadeHex(hair, 1.18);
  const primary = merc.crestPrimary;
  const primaryLight = shadeHex(primary, 1.22);
  const primaryDark = shadeHex(primary, 0.65);
  const accent = merc.crestAccent;
  const accentLight = shadeHex(accent, 1.22);

  const isArmoredHelm = merc.weaponStyle === 'halberd';
  const isHoodedRanger = merc.weaponStyle === 'bow';
  const isMasked = merc.weaponStyle === 'dagger';
  const isDuelistHat = merc.weaponStyle === 'blade';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      shapeRendering="crispEdges"
      className={`pixelated select-none overflow-visible ${defeated ? 'grayscale opacity-70' : ''}`}
      aria-hidden="true"
    >
      {/* Ground shadow */}
      <Px x={28} y={88} w={40} h={2} f="rgba(0,0,0,0.35)" />
      <Px x={32} y={90} w={32} h={2} f="rgba(0,0,0,0.22)" />

      {/* Back Cloak */}
      <Px x={27} y={48} w={42} h={26} f={INK} />
      <Px x={24} y={56} w={48} h={19} f={INK} />
      <Px x={29} y={50} w={38} h={22} f={primaryDark} />
      <Px x={26} y={57} w={44} h={16} f={primaryDark} />
      <Px x={29} y={50} w={5} h={18} f={primary} />
      <Px x={62} y={50} w={5} h={18} f={primary} />

      {/* Legs & Boots */}
      <Px x={35} y={72} w={10} h={17} f={INK} />
      <Px x={51} y={72} w={10} h={17} f={INK} />
      <Px x={37} y={73} w={6} h={6} f="#334155" />
      <Px x={53} y={73} w={6} h={6} f="#334155" />
      <Px x={37} y={78} w={6} h={9} f={isArmoredHelm ? '#94A3B8' : '#573B2A'} />
      <Px x={53} y={78} w={6} h={9} f={isArmoredHelm ? '#94A3B8' : '#573B2A'} />
      <Px x={37} y={78} w={6} h={2} f={accent} />
      <Px x={53} y={78} w={6} h={2} f={accent} />

      {/* Torso / Armor */}
      <Px x={33} y={47} w={30} h={25} f={INK} />
      <Px x={35} y={49} w={26} h={21} f={primary} />
      <Px x={35} y={49} w={4} h={18} f={primaryLight} />
      <Px x={57} y={49} w={4} h={18} f={primaryDark} />
      {/* Chest Plate / Tabard Trim */}
      <Px x={42} y={50} w={12} h={13} f={isArmoredHelm ? '#CBD5E1' : accent} />
      <Px x={45} y={52} w={6} h={7} f={isArmoredHelm ? accent : accentLight} />
      {/* Belt & Buckle */}
      <Px x={35} y={64} w={26} h={3} f="#451A03" />
      <Px x={45} y={63} w={6} h={5} f={INK} />
      <Px x={46} y={64} w={4} h={3} f={ringColor} />

      {/* Shoulder Pauldrons */}
      <Px x={28} y={46} w={10} h={9} f={INK} />
      <Px x={58} y={46} w={10} h={9} f={INK} />
      <Px x={30} y={48} w={6} h={5} f={isArmoredHelm ? '#E2E8F0' : accent} />
      <Px x={60} y={48} w={6} h={5} f={isArmoredHelm ? '#E2E8F0' : accent} />

      {/* Hands */}
      <Px x={28} y={56} w={7} h={7} f={INK} />
      <Px x={30} y={58} w={3} h={3} f={skin} />
      <Px x={61} y={56} w={7} h={7} f={INK} />
      <Px x={63} y={58} w={3} h={3} f={skin} />

      {/* Weapon by Mercenary Style */}
      {merc.weaponStyle === 'blade' && (
        <g>
          <Px x={65} y={56} w={7} h={7} f={INK} />
          <Px x={67} y={58} w={3} h={3} f={ringColor} />
          <Px x={68} y={48} w={6} h={10} f={INK} />
          <Px x={70} y={40} w={6} h={10} f={INK} />
          <Px x={72} y={32} w={6} h={10} f={INK} />
          <Px x={74} y={24} w={5} h={9} f={INK} />
          <Px x={70} y={49} w={3} h={7} f="#F1F5F9" />
          <Px x={72} y={41} w={3} h={7} f="#F8FAFC" />
          <Px x={74} y={33} w={3} h={7} f="#FFFFFF" />
          <Px x={76} y={26} w={2} h={6} f={accentLight} />
        </g>
      )}

      {merc.weaponStyle === 'bow' && (
        <g>
          {/* Recurve Bow on right */}
          <Px x={72} y={26} w={5} h={42} f={INK} />
          <Px x={75} y={22} w={4} h={8} f={INK} />
          <Px x={75} y={64} w={4} h={8} f={INK} />
          <Px x={73} y={28} w={3} h={38} f="#B45309" />
          <Px x={76} y={24} w={2} h={5} f={accent} />
          <Px x={76} y={65} w={2} h={5} f={accent} />
          {/* Bowstring & Arrow */}
          <Px x={70} y={26} w={1} h={42} f="#CBD5E1" />
          <Px x={64} y={46} w={18} h={3} f={INK} />
          <Px x={65} y={47} w={15} h={1} f="#E2E8F0" />
          <Px x={80} y={45} w={4} h={5} f={accentLight} />
        </g>
      )}

      {merc.weaponStyle === 'halberd' && (
        <g>
          {/* Tall Halberd Shaft */}
          <Px x={71} y={16} w={5} h={72} f={INK} />
          <Px x={72} y={18} w={3} h={68} f="#78350F" />
          {/* Spear Tip & Axe Blade */}
          <Px x={70} y={8} w={7} h={12} f={INK} />
          <Px x={72} y={10} w={3} h={8} f="#E2E8F0" />
          <Px x={62} y={18} w={12} h={14} f={INK} />
          <Px x={64} y={20} w={8} h={10} f="#CBD5E1" />
          <Px x={64} y={20} w={3} h={10} f={accentLight} />
        </g>
      )}

      {merc.weaponStyle === 'dagger' && (
        <g>
          {/* Twin Daggers */}
          <Px x={18} y={46} w={6} h={14} f={INK} />
          <Px x={20} y={48} w={2} h={9} f="#E2E8F0" />
          <Px x={20} y={48} w={2} h={3} f={accent} />
          <Px x={72} y={46} w={6} h={14} f={INK} />
          <Px x={74} y={48} w={2} h={9} f="#E2E8F0" />
          <Px x={74} y={48} w={2} h={3} f={accent} />
        </g>
      )}

      {merc.weaponStyle === 'staff' && (
        <g>
          <Px x={71} y={22} w={5} h={65} f={INK} />
          <Px x={72} y={24} w={3} h={61} f="#92400E" />
          <Px x={67} y={12} w={13} h={13} f={INK} />
          <Px x={69} y={14} w={9} h={9} f="#FBBF24" />
          <Px x={71} y={16} w={5} h={5} f={accentLight} />
          <Px x={72} y={17} w={2} h={2} f="#FFFFFF" />
        </g>
      )}

      {/* Head / Face / Helmet */}
      {isArmoredHelm ? (
        <g>
          {/* Steel Knight Greathelm + Plume */}
          <Px x={43} y={7} w={10} h={9} f={INK} />
          <Px x={45} y={8} w={6} h={6} f={accent} />
          <Px x={30} y={15} w={36} h={31} f={INK} />
          <Px x={32} y={17} w={32} h={27} f="#CBD5E1" />
          <Px x={34} y={18} w={28} h={5} f="#F8FAFC" />
          <Px x={34} y={29} w={28} h={5} f={INK} />
          <Px x={37} y={30} w={6} h={3} f={accentLight} />
          <Px x={53} y={30} w={6} h={3} f={accentLight} />
          <Px x={46} y={33} w={4} h={10} f={INK} />
        </g>
      ) : (
        <g>
          {/* Hair / Hood Base */}
          <Px x={30} y={15} w={36} h={31} f={INK} />
          <Px x={27} y={20} w={42} h={22} f={INK} />
          <Px x={32} y={17} w={32} h={27} f={isHoodedRanger ? primary : hair} />
          <Px x={29} y={21} w={38} h={19} f={isHoodedRanger ? primary : hair} />

          {/* Human Face */}
          <Px x={34} y={27} w={28} h={16} f={skin} />
          <Px x={36} y={42} w={24} h={2} f={skinShade} />

          {/* Top Hair / Hood Brim */}
          <Px x={32} y={17} w={32} h={10} f={isHoodedRanger ? primaryDark : hair} />
          <Px x={35} y={19} w={26} h={3} f={isHoodedRanger ? primaryLight : hairLight} />

          {/* Duelist Hat / Headband / Circlet */}
          {isDuelistHat && (
            <g>
              <Px x={24} y={16} w={48} h={5} f={INK} />
              <Px x={26} y={17} w={44} h={3} f={primary} />
              <Px x={34} y={10} w={26} h={7} f={INK} />
              <Px x={36} y={11} w={22} h={5} f={primaryDark} />
              <Px x={56} y={9} w={9} h={6} f={accent} />
            </g>
          )}
          {merc.weaponStyle === 'staff' && (
            <g>
              <Px x={32} y={21} w={32} h={4} f={INK} />
              <Px x={33} y={22} w={30} h={2} f="#FBBF24" />
              <Px x={45} y={19} w={6} h={6} f={accentLight} />
            </g>
          )}

          {/* Eyes */}
          <Px x={37} y={31} w={5} h={5} f={INK} />
          <Px x={38} y={32} w={3} h={3} f="#FFFFFF" />
          <Px x={39} y={33} w={2} h={2} f={accent} />

          <Px x={54} y={31} w={5} h={5} f={INK} />
          <Px x={55} y={32} w={3} h={3} f="#FFFFFF" />
          <Px x={55} y={33} w={2} h={2} f={accent} />

          {/* Ranger Goggles OR Assassin Mask OR Mouth */}
          {isHoodedRanger && (
            <g>
              <Px x={35} y={22} w={10} h={5} f={INK} />
              <Px x={51} y={22} w={10} h={5} f={INK} />
              <Px x={37} y={23} w={6} h={3} f={accentLight} />
              <Px x={53} y={23} w={6} h={3} f={accentLight} />
            </g>
          )}

          {isMasked ? (
            <g>
              <Px x={34} y={36} w={28} h={8} f={INK} />
              <Px x={35} y={37} w={26} h={6} f={primaryDark} />
              <Px x={42} y={38} w={12} h={2} f={accent} />
            </g>
          ) : (
            <Px x={45} y={39} w={6} h={2} f="#7C2D12" />
          )}
        </g>
      )}
      {defeated && (
        <g pointerEvents="none">
          <line
            x1="14"
            y1="14"
            x2="82"
            y2="82"
            stroke="#0B0E14"
            strokeWidth="12"
            strokeLinecap="round"
            opacity="0.85"
          />
          <line
            x1="82"
            y1="14"
            x2="14"
            y2="82"
            stroke="#0B0E14"
            strokeWidth="12"
            strokeLinecap="round"
            opacity="0.85"
          />
          <line
            x1="14"
            y1="14"
            x2="82"
            y2="82"
            stroke="#EF4444"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <line
            x1="82"
            y1="14"
            x2="14"
            y2="82"
            stroke="#EF4444"
            strokeWidth="7"
            strokeLinecap="round"
          />
        </g>
      )}
    </svg>
  );
};

export const MercenaryLogo: React.FC<MercenaryLogoProps> = ({
  sealId,
  weaponStyle,
  crestPrimary = '#B45309',
  crestAccent = '#38BDF8',
  discovered = true,
  isHunting = false,
  defeated = false,
  size = 28,
}) => {
  const ringColor = SEAL_RING_COLORS[sealId];

  if (!discovered) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        className="shrink-0 drop-shadow"
        aria-hidden="true"
      >
        <polygon
          points="16,2 28,9 28,23 16,30 4,23 4,9"
          fill="#111622"
          stroke={isHunting ? '#F43F5E' : ringColor}
          strokeWidth="2.2"
        />
        <circle cx="16" cy="14" r="5" fill="#1E293B" stroke="#475569" strokeWidth="1.2" />
        <text
          x="16"
          y="21"
          textAnchor="middle"
          fontSize="13"
          fontWeight="800"
          fill={isHunting ? '#FB7185' : '#CBD5E1'}
          fontFamily="monospace"
        >
          ?
        </text>
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      className="shrink-0 drop-shadow"
      aria-hidden="true"
    >
      <polygon
        points="16,2 28,9 28,23 16,30 4,23 4,9"
        fill="#0F172A"
        stroke={isHunting ? '#F43F5E' : ringColor}
        strokeWidth="2.3"
      />
      <polygon
        points="16,4.5 25.5,10 25.5,22 16,27.5 6.5,22 6.5,10"
        fill={crestPrimary}
        opacity="0.32"
      />
      <path
        d="M10 14 C10 9.5, 22 9.5, 22 14 L22 22 L18.5 22 L18.5 17 L16 18.5 L13.5 17 L13.5 22 L10 22 Z"
        fill="#E2E8F0"
      />
      <path d="M14.5 6.5 L17.5 6.5 L18.5 10.5 L13.5 10.5 Z" fill={crestAccent} />
      <rect x="12" y="13.5" width="8" height="2.2" rx="0.8" fill="#0B0E14" />

      {weaponStyle === 'blade' && (
        <path d="M23 7 L26 10 L21 15 L19.5 13.5 Z" fill={crestAccent} />
      )}
      {weaponStyle === 'bow' && (
        <path d="M23 8 Q27 16 23 24" fill="none" stroke={crestAccent} strokeWidth="1.8" />
      )}
      {weaponStyle === 'halberd' && (
        <path d="M24 7 L24 23 M22 8 L26 10 L24 12" fill="none" stroke={crestAccent} strokeWidth="1.7" />
      )}
      {weaponStyle === 'dagger' && (
        <path d="M6 10 L10 14 M26 10 L22 14" stroke={crestAccent} strokeWidth="1.8" />
      )}
      {weaponStyle === 'staff' && (
        <circle cx="24" cy="10" r="2.2" fill={crestAccent} />
      )}
      {defeated && (
        <g pointerEvents="none">
          <line x1="5" y1="5" x2="27" y2="27" stroke="#0B0E14" strokeWidth="5" strokeLinecap="round" />
          <line x1="27" y1="5" x2="5" y2="27" stroke="#0B0E14" strokeWidth="5" strokeLinecap="round" />
          <line x1="5" y1="5" x2="27" y2="27" stroke="#EF4444" strokeWidth="3" strokeLinecap="round" />
          <line x1="27" y1="5" x2="5" y2="27" stroke="#EF4444" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
};
