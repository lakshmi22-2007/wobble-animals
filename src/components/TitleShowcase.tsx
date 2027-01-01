import React from 'react';
import { ChevronLeft, ChevronRight, Globe, Keyboard, Play, User, Users } from 'lucide-react';
import {
  CHARACTERS,
  type CharacterId,
  type GameMode,
  MAPS,
  type MapId,
  PHYSICS_CONFIG,
} from '../game/types';
import { type ControlConfig, formatPlayerControlsSummary } from '../game/controls';

interface TitleShowcaseProps {
  selectedCharacter: CharacterId;
  selectedMode: GameMode;
  selectedMap: MapId;
  controls: ControlConfig;
  onSelectCharacter: (id: CharacterId) => void;
  onSelectMode: (mode: GameMode) => void;
  onSelectMap: (id: MapId) => void;
  onOpenControls: () => void;
  onOpenMultiplayer: () => void;
  onStart: () => void;
}

const ANIMAL_AVATARS: Record<CharacterId, React.ReactNode> = {
  corgi: (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <circle cx="32" cy="34" r="22" fill="#f5a136" />
      <ellipse cx="12" cy="30" rx="7" ry="13" transform="rotate(28 12 30)" fill="#f5a136" />
      <ellipse cx="52" cy="30" rx="7" ry="13" transform="rotate(-28 52 30)" fill="#f5a136" />
      <ellipse cx="32" cy="40" rx="15" ry="11" fill="#fff6e0" />
      <rect x="28" y="16" width="8" height="19" rx="4" fill="#fff6e0" />
      <circle cx="23" cy="29" r="3.6" fill="#231c1a" />
      <circle cx="41" cy="29" r="3.6" fill="#231c1a" />
      <ellipse cx="32" cy="37" rx="5.2" ry="3.8" fill="#231c1a" />
    </svg>
  ),
  duck: (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <circle cx="32" cy="35" r="22" fill="#ffd83d" />
      <path d="M26 14 L32 6 L38 14" stroke="#ffd83d" strokeWidth="5" fill="none" strokeLinecap="round" />
      <circle cx="23" cy="29" r="3.6" fill="#231c1a" />
      <circle cx="41" cy="29" r="3.6" fill="#231c1a" />
      <ellipse cx="32" cy="41" rx="13" ry="6.5" fill="#f47b20" />
    </svg>
  ),
  cat: (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <circle cx="32" cy="35" r="22" fill="#a8b0be" />
      <circle cx="20" cy="28" r="9" fill="#eb8d34" opacity="0.85" />
      <polygon points="12,26 16,8 28,21" fill="#8b94a3" />
      <polygon points="52,26 48,8 36,21" fill="#eb8d34" />
      <polygon points="16,24 19,13 25,21" fill="#f495b3" />
      <polygon points="48,24 45,13 39,21" fill="#f495b3" />
      <ellipse cx="25" cy="41" rx="9" ry="7" fill="#f5f2eb" />
      <ellipse cx="39" cy="41" rx="9" ry="7" fill="#f5f2eb" />
      <circle cx="23" cy="31" r="3.6" fill="#231c1a" />
      <circle cx="41" cy="31" r="3.6" fill="#231c1a" />
      <ellipse cx="32" cy="38" rx="3" ry="2.2" fill="#f495b3" />
    </svg>
  ),
  bunny: (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <rect x="17" y="4" width="11" height="28" rx="5.5" fill="#f59eb9" />
      <rect x="36" y="4" width="11" height="28" rx="5.5" fill="#f59eb9" />
      <rect x="20" y="9" width="5" height="18" rx="2.5" fill="#fff9fb" />
      <rect x="39" y="9" width="5" height="18" rx="2.5" fill="#fff9fb" />
      <circle cx="32" cy="38" r="20" fill="#f59eb9" />
      <circle cx="24" cy="35" r="3.4" fill="#231c1a" />
      <circle cx="40" cy="35" r="3.4" fill="#231c1a" />
      <ellipse cx="32" cy="41" rx="3.2" ry="2.2" fill="#e6638f" />
    </svg>
  ),
};

export const TitleShowcase: React.FC<TitleShowcaseProps> = ({
  selectedCharacter,
  selectedMode,
  selectedMap,
  controls,
  onSelectCharacter,
  onSelectMode,
  onSelectMap,
  onOpenControls,
  onOpenMultiplayer,
  onStart,
}) => {
  const activeSpec = CHARACTERS.find((c) => c.id === selectedCharacter) ?? CHARACTERS[0];
  const activeIndex = CHARACTERS.findIndex((c) => c.id === selectedCharacter);

  const cycle = (dir: -1 | 1) => {
    const nextIdx = (activeIndex + dir + CHARACTERS.length) % CHARACTERS.length;
    onSelectCharacter(CHARACTERS[nextIdx].id);
  };

  return (
    <div className="fixed inset-0 pointer-events-none flex flex-col justify-between p-6 md:p-10 z-20">
      {/* Top Brand Header + Controls Button */}
      <div className="flex items-center justify-between gap-4">
        <div className="font-display text-lg font-bold tracking-wide text-white/95 drop-shadow">
          {PHYSICS_CONFIG.totalRounds}-Round Match · Party Arena
        </div>
        <button
          type="button"
          onClick={onOpenControls}
          className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-[#163452]/75 px-4 py-2 text-xs font-extrabold text-white shadow hover:bg-[#163452]/92 transition-colors cursor-pointer"
        >
          <Keyboard className="w-4 h-4" />
          Controls
        </button>
      </div>

      {/* Left Focal Stack: Title, Selected Badge, Mode Picker, Arena Picker, Big PLAY */}
      <div className="flex flex-col items-start max-w-xl my-auto pl-2 md:pl-6">
        <h1 className="font-display font-bold text-[#fff8e1] text-[clamp(3.1rem,6.2vw,5.2rem)] leading-[0.94] tracking-tight text-stroke-title">
          Wobble Animals
        </h1>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-[#ffe454] px-3 py-0.5 text-xs font-extrabold uppercase tracking-wide text-[#243447] shadow">
            Selected: {activeSpec.name}
          </span>
          <span className="text-white text-xs md:text-sm font-extrabold drop-shadow-[0_2px_4px_rgba(25,70,115,0.45)]">
            {activeSpec.tagline}
          </span>
        </div>

        {/* Mode Picker: 1P vs 3 Bots / 2P Local + 2 Bots / Online Multiplayer */}
        <div className="mt-5 pointer-events-auto flex flex-wrap gap-2">
          <button
            type="button"
            aria-pressed={selectedMode === '1p'}
            onClick={() => onSelectMode('1p')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs md:text-sm font-extrabold transition-all cursor-pointer whitespace-nowrap ${
              selectedMode === '1p'
                ? 'bg-[#ffe454] text-[#2a3b4f] shadow-[0_4px_0_rgba(32,68,108,0.28)] scale-[1.03]'
                : 'bg-[#1d4c77]/55 text-white hover:bg-[#1d4c77]/75'
            }`}
          >
            <User className="w-4 h-4" />
            1P vs 3 Bots
          </button>
          <button
            type="button"
            aria-pressed={selectedMode === '2p'}
            onClick={() => onSelectMode('2p')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs md:text-sm font-extrabold transition-all cursor-pointer whitespace-nowrap ${
              selectedMode === '2p'
                ? 'bg-[#ffe454] text-[#2a3b4f] shadow-[0_4px_0_rgba(32,68,108,0.28)] scale-[1.03]'
                : 'bg-[#1d4c77]/55 text-white hover:bg-[#1d4c77]/75'
            }`}
          >
            <Users className="w-4 h-4" />
            2P Local + 2 Bots
          </button>
          <button
            type="button"
            onClick={onOpenMultiplayer}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs md:text-sm font-extrabold transition-all cursor-pointer whitespace-nowrap bg-[#2799d6] text-white shadow-[0_4px_0_rgba(18,77,112,0.5)] hover:bg-[#1f89c2]"
          >
            <Globe className="w-4 h-4" />
            Multiplayer
          </button>
        </div>

        {/* Arena Picker */}
        <div className="mt-3 pointer-events-auto flex flex-wrap gap-2">
          {MAPS.map((m) => {
            const active = selectedMap === m.id;
            return (
              <button
                key={m.id}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectMap(m.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold transition-all cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-white text-[#235687] shadow'
                    : 'bg-[#1d4c77]/45 text-white/95 hover:bg-[#1d4c77]/70'
                }`}
              >
                {m.name}
              </button>
            );
          })}
        </div>

        {/* Big Bouncy PLAY Button */}
        <button
          type="button"
          data-start="true"
          onClick={onStart}
          className="mt-6 pointer-events-auto inline-flex items-center gap-3 rounded-full bg-[#ff6f4a] px-10 py-4 font-display text-2xl font-bold text-white shadow-[0_7px_0_#c24426] hover:translate-y-[-2px] active:translate-y-[3px] active:shadow-[0_3px_0_#c24426] transition-all cursor-pointer"
        >
          <Play className="w-6 h-6 fill-current" />
          PLAY
        </button>
      </div>

      {/* Bottom 4-Animal Circular Selector */}
      <div className="flex flex-col items-center gap-2.5">
        <div className="pointer-events-auto flex items-center gap-2 md:gap-4">
          <button
            type="button"
            aria-label="Previous animal"
            onClick={() => cycle(-1)}
            className="w-10 h-10 rounded-full flex items-center justify-center text-white hover:bg-black/15 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-7 h-7" />
          </button>

          <div className="flex items-end gap-3 md:gap-5">
            {CHARACTERS.map((char) => {
              const selected = char.id === selectedCharacter;
              return (
                <button
                  key={char.id}
                  type="button"
                  aria-label={`Select ${char.name}`}
                  aria-pressed={selected}
                  onClick={() => onSelectCharacter(char.id)}
                  className="flex flex-col items-center gap-1 cursor-pointer group"
                >
                  <div
                    className={`relative rounded-full overflow-hidden transition-transform ${
                      selected
                        ? 'w-16 h-16 md:w-20 md:h-20 ring-4 ring-[#ffe454] shadow-[0_0_24px_rgba(255,228,84,0.85)] scale-105 bg-[#fff9e8]'
                        : 'w-13 h-13 md:w-16 md:h-16 ring-2 ring-white/85 bg-[#fff9e8]/90 group-hover:scale-105'
                    }`}
                  >
                    {ANIMAL_AVATARS[char.id]}
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold tracking-wide leading-none ${
                      selected
                        ? 'bg-[#ffe454] text-[#22354d] shadow'
                        : 'bg-[#163452]/55 text-white/90'
                    }`}
                  >
                    {selected ? `YOU · ${char.name}` : char.name}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            aria-label="Next animal"
            onClick={() => cycle(1)}
            className="w-10 h-10 rounded-full flex items-center justify-center text-white hover:bg-black/15 transition-colors cursor-pointer"
          >
            <ChevronRight className="w-7 h-7" />
          </button>
        </div>

        <p className="rounded-full bg-[#163452]/76 px-4 py-1 text-[11px] md:text-xs font-extrabold tracking-wide text-white text-center shadow">
          {formatPlayerControlsSummary(controls, selectedMode)}
        </p>
      </div>
    </div>
  );
};
