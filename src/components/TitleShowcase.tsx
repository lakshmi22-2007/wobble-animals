import React, { useState } from 'react';
import {
  Globe,
  Keyboard,
  Minus,
  Play,
  Plus,
  SlidersHorizontal,
  User,
  Users,
  X,
} from 'lucide-react';
import {
  CHARACTERS,
  type CharacterId,
  type GameMode,
  MAPS,
  type MapId,
  PHYSICS_CONFIG,
} from '../game/types';
import { type ControlConfig, formatPlayerControlsSummary } from '../game/controls';
import { CHARACTER_PORTRAITS } from './CharacterPortraits';

interface TitleShowcaseProps {
  selectedCharacter: CharacterId;
  selectedMode: GameMode;
  selectedMap: MapId;
  totalRounds: number;
  controls: ControlConfig;
  onSelectCharacter: (id: CharacterId) => void;
  onSelectMode: (mode: GameMode) => void;
  onSelectMap: (id: MapId) => void;
  onChangeTotalRounds: (rounds: number) => void;
  onOpenControls: () => void;
  onOpenMultiplayer: () => void;
  onStart: () => void;
}

const ArenaMiniArt: React.FC<{ mapId: MapId }> = ({ mapId }) => {
  if (mapId === 'toy_ring') {
    return (
      <svg viewBox="0 0 180 86" className="w-full h-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect width="180" height="86" fill="#77ccf5" />
        <ellipse cx="42" cy="18" rx="22" ry="9" fill="#ffffff" opacity="0.88" />
        <ellipse cx="140" cy="16" rx="26" ry="10" fill="#ffffff" opacity="0.82" />
        <ellipse cx="90" cy="64" rx="74" ry="28" fill="#e8704a" />
        <ellipse cx="90" cy="58" rx="68" ry="24" fill="#f2cf88" />
        <ellipse cx="90" cy="58" rx="24" ry="10" fill="#dceefa" opacity="0.92" />
        <rect x="34" y="42" width="12" height="10" rx="2" fill="#c98e4c" />
        <rect x="132" y="42" width="12" height="10" rx="2" fill="#c98e4c" />
        <circle cx="58" cy="64" r="6" fill="#46c9b8" />
        <circle cx="122" cy="64" r="6" fill="#ff9e42" />
      </svg>
    );
  }
  if (mapId === 'broken_arrow') {
    return (
      <svg viewBox="0 0 180 86" className="w-full h-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect width="180" height="86" fill="#7eb6e6" />
        <ellipse cx="32" cy="24" rx="34" ry="12" fill="#ffffff" opacity="0.7" />
        <ellipse cx="148" cy="20" rx="38" ry="14" fill="#ffffff" opacity="0.72" />
        <polygon points="8,58 172,42 172,72 8,84" fill="#8b98a8" />
        <polygon points="8,58 172,42 172,50 8,66" fill="#b4becb" />
        <rect x="28" y="38" width="22" height="26" rx="4" fill="#637080" />
        <circle cx="39" cy="51" r="8" fill="#f2be3d" />
        <rect x="128" y="32" width="22" height="26" rx="4" fill="#637080" />
        <circle cx="139" cy="45" r="8" fill="#f2be3d" />
      </svg>
    );
  }
  if (mapId === 'typhoon') {
    return (
      <svg viewBox="0 0 180 86" className="w-full h-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect width="180" height="86" fill="#4b89b8" />
        <rect y="48" width="180" height="38" fill="#2c6794" />
        <path d="M0 54 Q30 48 60 54 T120 54 T180 54" stroke="#8fd4f5" strokeWidth="2.5" fill="none" opacity="0.7" />
        <rect x="16" y="42" width="148" height="26" rx="13" fill="#47515e" />
        <rect x="24" y="46" width="132" height="10" rx="5" fill="#667282" />
        <rect x="66" y="20" width="24" height="26" rx="4" fill="#3a434f" />
        <circle cx="118" cy="48" r="5" fill="#e6533c" />
        <circle cx="134" cy="48" r="5" fill="#e6533c" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 180 86" className="w-full h-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="180" height="86" fill="#5e9150" />
      <polygon points="0,34 40,0 74,34" fill="#3c6633" />
      <polygon points="118,38 152,2 180,38" fill="#33592a" />
      <rect x="22" y="34" width="136" height="44" rx="4" fill="#b8bfa8" />
      <rect x="28" y="40" width="124" height="32" fill="#d0d4be" />
      <path d="M28 56 H152 M62 40 V72 M90 40 V72 M118 40 V72" stroke="#84b04e" strokeWidth="2" opacity="0.65" />
      <rect x="74" y="20" width="32" height="20" rx="3" fill="#7c5636" />
      <circle cx="90" cy="30" r="6" fill="#d9a844" />
    </svg>
  );
};

const MiniLogoPlaque: React.FC = () => (
  <svg viewBox="0 0 120 46" className="h-9 w-auto shrink-0" aria-hidden="true">
    <path
      d="M14 8 L106 8 L113 24 L106 40 L14 40 L7 24 Z"
      fill="#d89948"
      stroke="#8d571f"
      strokeWidth="3"
      strokeLinejoin="round"
    />
    <text
      x="60"
      y="20"
      textAnchor="middle"
      fill="#fffdf0"
      stroke="#8d571f"
      strokeWidth="2.5"
      paintOrder="stroke fill"
      style={{ fontFamily: 'Fredoka, sans-serif', fontWeight: 700, fontSize: '13px' }}
    >
      WOBBLE
    </text>
    <text
      x="60"
      y="34"
      textAnchor="middle"
      fill="#fffdf0"
      stroke="#8d571f"
      strokeWidth="2.5"
      paintOrder="stroke fill"
      style={{ fontFamily: 'Fredoka, sans-serif', fontWeight: 700, fontSize: '13px' }}
    >
      ANIMALS
    </text>
  </svg>
);

export const TitleShowcase: React.FC<TitleShowcaseProps> = ({
  selectedCharacter,
  selectedMode,
  selectedMap,
  totalRounds,
  controls,
  onSelectCharacter,
  onSelectMode,
  onSelectMap,
  onChangeTotalRounds,
  onOpenControls,
  onOpenMultiplayer,
  onStart,
}) => {
  const [drawer, setDrawer] = useState<'none' | 'characters' | 'setup'>('none');
  const activeSpec = CHARACTERS.find((c) => c.id === selectedCharacter) ?? CHARACTERS[0];
  const cardTilts = ['-rotate-2', 'rotate-1', '-rotate-1', 'rotate-2'];

  return (
    <div className="fixed inset-0 pointer-events-none flex flex-col justify-between z-20 overflow-hidden">
      {/* Clean White Single-Row Top Bar (matching reference layout) */}
      <header className="pointer-events-auto h-14 w-full bg-white/96 border-b border-[#d5dce4] shadow-[0_2px_10px_rgba(32,54,78,0.08)] px-4 md:px-7 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-5 md:gap-7 min-w-0">
          <MiniLogoPlaque />
          <nav className="flex items-center gap-4 md:gap-6 text-[11px] md:text-xs font-extrabold uppercase tracking-[0.06em] text-[#223447]">
            <button
              type="button"
              onClick={() => setDrawer((d) => (d === 'characters' ? 'none' : 'characters'))}
              className={`cursor-pointer whitespace-nowrap shrink-0 py-1 transition-colors ${
                drawer === 'characters'
                  ? 'text-[#d97706] border-b-2 border-[#f0a800]'
                  : 'hover:text-[#d97706]'
              }`}
            >
              Characters
            </button>
            <button
              type="button"
              onClick={() => setDrawer((d) => (d === 'setup' ? 'none' : 'setup'))}
              className={`cursor-pointer whitespace-nowrap shrink-0 py-1 transition-colors ${
                drawer === 'setup'
                  ? 'text-[#d97706] border-b-2 border-[#f0a800]'
                  : 'hover:text-[#d97706]'
              }`}
            >
              Match Setup
            </button>
            <button
              type="button"
              onClick={onOpenMultiplayer}
              className="cursor-pointer whitespace-nowrap shrink-0 py-1 hover:text-[#1d85c4] transition-colors inline-flex items-center gap-1"
            >
              <Globe className="w-3.5 h-3.5" aria-hidden="true" />
              Multiplayer
            </button>
            <button
              type="button"
              onClick={onOpenControls}
              className="cursor-pointer whitespace-nowrap shrink-0 py-1 hover:text-[#223447]/70 transition-colors inline-flex items-center gap-1"
            >
              <Keyboard className="w-3.5 h-3.5" aria-hidden="true" />
              Controls
            </button>
          </nav>
        </div>

        <button
          type="button"
          onClick={onStart}
          className="rounded-full bg-[#ffe454] hover:bg-[#ffdc2e] border-2 border-[#d49600] px-5 py-1.5 font-display text-xs md:text-sm font-bold uppercase tracking-wide text-[#422a00] shadow-[0_3px_0_#d49600] active:translate-y-0.5 transition-all cursor-pointer whitespace-nowrap shrink-0"
        >
          Play Now
        </button>
      </header>

      {/* Open Center — Pure Sunny Sky + Live 3D Carved Stone Logo & Plushie Trio! */}
      <div className="relative flex-1 flex flex-col justify-end items-center pb-2 pointer-events-none">
        {/* Slide-up Characters Picker Drawer */}
        {drawer === 'characters' && (
          <div className="pointer-events-auto mb-3 w-[min(94vw,860px)] rounded-[26px] bg-[#fff9ec]/98 border-[3px] border-[#25364a] p-4 shadow-[0_10px_0_rgba(37,54,74,0.22),0_20px_40px_rgba(22,34,50,0.24)]">
            <div className="flex items-center justify-between gap-3 mb-3">
              <div className="min-w-0">
                <h2 className="font-display text-xl font-bold text-[#1f2f42] leading-none">
                  Pick Your Plushie · <span className="text-[#c77d00]">{activeSpec.name}</span>
                </h2>
                <p className="mt-1 text-xs font-bold text-[#5e7084] truncate">
                  {activeSpec.tagline}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close character picker"
                onClick={() => setDrawer('none')}
                className="w-8 h-8 rounded-xl bg-[#f2ebde] hover:bg-[#e5d9c3] flex items-center justify-center text-[#25364a] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-5 md:grid-cols-10 gap-2.5">
              {CHARACTERS.map((char) => {
                const selected = char.id === selectedCharacter;
                return (
                  <button
                    key={char.id}
                    type="button"
                    data-char={char.id}
                    aria-label={`Select ${char.name}`}
                    aria-pressed={selected}
                    onClick={() => onSelectCharacter(char.id)}
                    className="flex flex-col items-center gap-1 cursor-pointer group"
                  >
                    <div
                      className={`w-13 h-13 md:w-14 md:h-14 rounded-full overflow-hidden bg-white transition-transform ${
                        selected
                          ? 'ring-[4px] ring-[#f0b400] shadow-[0_3px_0_rgba(208,140,0,0.38)] scale-105'
                          : 'ring-2 ring-[#dcd3c2] group-hover:scale-105'
                      }`}
                    >
                      {CHARACTER_PORTRAITS[char.id]}
                    </div>
                    <span
                      className={`text-[9px] font-extrabold uppercase tracking-wide whitespace-nowrap ${
                        selected ? 'text-[#a36300]' : 'text-[#4e6073]'
                      }`}
                    >
                      {selected ? 'YOU' : char.name.split(' ').slice(-1)[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Slide-up Match Setup Drawer */}
        {drawer === 'setup' && (
          <div className="pointer-events-auto mb-3 w-[min(94vw,520px)] rounded-[26px] bg-[#fff9ec]/98 border-[3px] border-[#25364a] p-5 shadow-[0_10px_0_rgba(37,54,74,0.22),0_20px_40px_rgba(22,34,50,0.24)]">
            <div className="flex items-center justify-between mb-3.5">
              <h2 className="font-display text-xl font-bold text-[#1f2f42] leading-none">
                Match Setup
              </h2>
              <button
                type="button"
                aria-label="Close match setup"
                onClick={() => setDrawer('none')}
                className="w-8 h-8 rounded-xl bg-[#f2ebde] hover:bg-[#e5d9c3] flex items-center justify-center text-[#25364a] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-3.5">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  aria-pressed={selectedMode === '1p'}
                  onClick={() => onSelectMode('1p')}
                  className={`flex-1 inline-flex items-center justify-center gap-2 rounded-xl border-2 px-3 py-2 text-xs font-extrabold cursor-pointer whitespace-nowrap ${
                    selectedMode === '1p'
                      ? 'bg-[#ffe454] border-[#25364a] text-[#1f2f42] shadow-[0_2px_0_rgba(37,54,74,0.2)]'
                      : 'bg-[#f2ebde] border-transparent text-[#4e6073] hover:bg-[#e9decb]'
                  }`}
                >
                  <User className="w-4 h-4" />
                  1P vs 3 Bots
                </button>
                <button
                  type="button"
                  aria-pressed={selectedMode === '2p'}
                  onClick={() => onSelectMode('2p')}
                  className={`flex-1 inline-flex items-center justify-center gap-2 rounded-xl border-2 px-3 py-2 text-xs font-extrabold cursor-pointer whitespace-nowrap ${
                    selectedMode === '2p'
                      ? 'bg-[#ffe454] border-[#25364a] text-[#1f2f42] shadow-[0_2px_0_rgba(37,54,74,0.2)]'
                      : 'bg-[#f2ebde] border-transparent text-[#4e6073] hover:bg-[#e9decb]'
                  }`}
                >
                  <Users className="w-4 h-4" />
                  2P Local + 2 Bots
                </button>
              </div>

              <div className="flex items-center justify-between gap-3 rounded-xl bg-[#f2ebde] px-3.5 py-2.5">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#4e6073]">
                  Rounds
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Decrease rounds per match"
                    disabled={totalRounds <= PHYSICS_CONFIG.minRounds}
                    onClick={() =>
                      onChangeTotalRounds(Math.max(PHYSICS_CONFIG.minRounds, totalRounds - 1))
                    }
                    className="w-7 h-7 rounded-lg bg-white border border-[#cfc3ad] hover:bg-[#fff0b3] disabled:opacity-40 flex items-center justify-center text-[#1f2f42] cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <input
                    type="range"
                    aria-label="Rounds per match"
                    min={PHYSICS_CONFIG.minRounds}
                    max={PHYSICS_CONFIG.maxRounds}
                    step={1}
                    value={totalRounds}
                    onChange={(e) => onChangeTotalRounds(Number(e.target.value))}
                    className="w-32 accent-[#f0a800] cursor-pointer"
                  />
                  <button
                    type="button"
                    aria-label="Increase rounds per match"
                    disabled={totalRounds >= PHYSICS_CONFIG.maxRounds}
                    onClick={() =>
                      onChangeTotalRounds(Math.min(PHYSICS_CONFIG.maxRounds, totalRounds + 1))
                    }
                    className="w-7 h-7 rounded-lg bg-white border border-[#cfc3ad] hover:bg-[#fff0b3] disabled:opacity-40 flex items-center justify-center text-[#1f2f42] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-display text-lg font-bold tabular-nums w-7 text-center text-[#1f2f42]">
                    {totalRounds}
                  </span>
                </div>
              </div>

              <p className="text-center text-[11px] font-bold text-[#607285]">
                {formatPlayerControlsSummary(controls, selectedMode)}
              </p>
            </div>
          </div>
        )}

        {/* Primary Action Pair anchored right on the wooden deck edge (like reference!) */}
        <div className="pointer-events-auto flex items-center gap-3 md:gap-4 mb-1">
          <button
            type="button"
            onClick={() => setDrawer((d) => (d === 'characters' ? 'none' : 'characters'))}
            className="inline-flex items-center gap-2.5 rounded-full bg-[#fff9ec] hover:bg-[#fff2d2] border-[3px] border-[#d9ceb5] px-5 py-2.5 font-display text-base md:text-lg font-bold text-[#4a3922] shadow-[0_5px_0_rgba(82,62,32,0.28)] active:translate-y-0.5 transition-all cursor-pointer whitespace-nowrap"
          >
            <div className="w-6 h-6 rounded-full overflow-hidden ring-2 ring-[#f0b400] bg-white shrink-0">
              {CHARACTER_PORTRAITS[selectedCharacter]}
            </div>
            {activeSpec.name.split(' ').slice(-1)[0]}
          </button>

          <button
            type="button"
            data-start="true"
            onClick={onStart}
            className="inline-flex items-center gap-2.5 rounded-full bg-[#ffe454] hover:bg-[#ffdc2e] border-[3px] border-[#d49600] px-8 md:px-10 py-2.5 font-display text-lg md:text-xl font-bold uppercase tracking-wide text-[#4f3200] shadow-[0_5px_0_#c98c00] hover:-translate-y-0.5 active:translate-y-0.5 transition-all cursor-pointer whitespace-nowrap"
          >
            <Play className="w-5 h-5 fill-current" aria-hidden="true" />
            Play Now
          </button>

          <button
            type="button"
            aria-label="Match setup"
            onClick={() => setDrawer((d) => (d === 'setup' ? 'none' : 'setup'))}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#fff9ec]/95 hover:bg-[#fff2d2] border-[3px] border-[#d9ceb5] px-4 py-2.5 text-xs md:text-sm font-extrabold text-[#4a3922] shadow-[0_5px_0_rgba(82,62,32,0.25)] active:translate-y-0.5 transition-all cursor-pointer whitespace-nowrap"
          >
            <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
            {totalRounds}R
          </button>
        </div>
      </div>

      {/* Tilted Bottom Arena Snapshot Strip (matching the angled card collage peek in reference!) */}
      <div className="pointer-events-auto w-full px-2 md:px-4 pb-2 pt-1.5 bg-gradient-to-t from-[#2a3b52]/48 via-[#2a3b52]/16 to-transparent">
        <div className="max-w-[1380px] mx-auto grid grid-cols-4 gap-2.5 md:gap-4">
          {MAPS.map((m, idx) => {
            const active = selectedMap === m.id;
            return (
              <button
                key={m.id}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectMap(m.id)}
                className={`group relative rounded-2xl overflow-hidden bg-white p-1 transition-all cursor-pointer ${cardTilts[idx]} ${
                  active
                    ? 'ring-[4px] ring-[#ffe454] shadow-[0_8px_22px_rgba(24,42,64,0.48)] -translate-y-1.5 scale-[1.03] z-10'
                    : 'shadow-[0_6px_16px_rgba(24,42,64,0.32)] hover:-translate-y-1 hover:rotate-0'
                }`}
              >
                <div className="relative aspect-[190/76] w-full rounded-xl overflow-hidden">
                  <ArenaMiniArt mapId={m.id} />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#162436]/82 to-transparent px-2.5 py-1 flex items-center justify-between">
                    <span className="font-display text-[11px] md:text-xs font-bold text-white leading-none truncate">
                      {m.name}
                    </span>
                    {active && (
                      <span className="rounded bg-[#ffe454] px-1.5 py-0.5 text-[8px] font-extrabold text-[#1f2f42] leading-none shrink-0">
                        ACTIVE
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
