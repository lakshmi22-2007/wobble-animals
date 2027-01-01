import React, { useRef } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Globe,
  Keyboard,
  Minus,
  Play,
  Plus,
  User,
  Users,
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
  const carouselRef = useRef<HTMLDivElement | null>(null);
  const activeSpec = CHARACTERS.find((c) => c.id === selectedCharacter) ?? CHARACTERS[0];
  const activeIndex = CHARACTERS.findIndex((c) => c.id === selectedCharacter);

  const cycle = (dir: -1 | 1) => {
    const nextIdx = (activeIndex + dir + CHARACTERS.length) % CHARACTERS.length;
    const nextId = CHARACTERS[nextIdx].id;
    onSelectCharacter(nextId);
    const btn = carouselRef.current?.querySelector(`[data-char="${nextId}"]`) as HTMLElement | null;
    btn?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  };

  const scrollCarousel = (dir: -1 | 1) => {
    carouselRef.current?.scrollBy({ left: dir * 260, behavior: 'smooth' });
  };

  return (
    <div className="fixed inset-0 pointer-events-none flex flex-col justify-between z-20">
      {/* Top Brand Header + Controls Button */}
      <div className="flex items-center justify-between gap-4 px-6 pt-5 md:px-10 md:pt-6">
        <div className="font-display text-lg font-bold tracking-wide text-white/95 drop-shadow">
          {totalRounds}-Round Match · Party Arena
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

      {/* Left Focal Stack: Title, Selected Badge, Mode, Arena, Rounds Per Match, PLAY */}
      <div className="flex flex-col items-start max-w-xl my-auto px-6 md:px-14">
        <h1 className="font-display font-bold text-[#fff8e1] text-[clamp(2.9rem,5.8vw,4.9rem)] leading-[0.94] tracking-tight text-stroke-title">
          Wobble Animals
        </h1>

        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-[#ffe454] px-3 py-0.5 text-xs font-extrabold uppercase tracking-wide text-[#243447] shadow">
            Selected: {activeSpec.name}
          </span>
          <span className="text-white text-xs md:text-sm font-extrabold drop-shadow-[0_2px_4px_rgba(92,50,8,0.65)]">
            {activeSpec.tagline}
          </span>
        </div>

        {/* Mode Picker */}
        <div className="mt-4 pointer-events-auto flex flex-wrap gap-2">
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
        <div className="mt-2.5 pointer-events-auto flex flex-wrap gap-2">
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

        {/* Editable Match Length: 3 to 10 Rounds Per Match */}
        <div className="mt-2.5 pointer-events-auto inline-flex items-center gap-2.5 rounded-full bg-[#163452]/70 px-3.5 py-1.5 text-white shadow">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#ffe454] whitespace-nowrap">
            Rounds
          </span>
          <button
            type="button"
            aria-label="Decrease rounds per match"
            disabled={totalRounds <= PHYSICS_CONFIG.minRounds}
            onClick={() => onChangeTotalRounds(Math.max(PHYSICS_CONFIG.minRounds, totalRounds - 1))}
            className="w-6 h-6 rounded-full bg-white/15 hover:bg-white/25 disabled:opacity-35 flex items-center justify-center cursor-pointer disabled:cursor-not-allowed"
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
            className="w-24 accent-[#ffe454] cursor-pointer"
          />
          <button
            type="button"
            aria-label="Increase rounds per match"
            disabled={totalRounds >= PHYSICS_CONFIG.maxRounds}
            onClick={() => onChangeTotalRounds(Math.min(PHYSICS_CONFIG.maxRounds, totalRounds + 1))}
            className="w-6 h-6 rounded-full bg-white/15 hover:bg-white/25 disabled:opacity-35 flex items-center justify-center cursor-pointer disabled:cursor-not-allowed"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <span className="font-mono text-sm font-extrabold tabular-nums min-w-[2.2rem] text-center text-[#fff8e1]">
            {totalRounds}
          </span>
        </div>

        {/* Big Bouncy PLAY Button */}
        <button
          type="button"
          data-start="true"
          onClick={onStart}
          className="mt-5 pointer-events-auto inline-flex items-center gap-3 rounded-full bg-[#ff6f4a] px-10 py-3.5 font-display text-2xl font-bold text-white shadow-[0_7px_0_#c24426] hover:translate-y-[-2px] active:translate-y-[3px] active:shadow-[0_3px_0_#c24426] transition-all cursor-pointer"
        >
          <Play className="w-6 h-6 fill-current" />
          PLAY
        </button>
      </div>

      {/* Bottom Golden-Yellow Gradient Carousel Bar — All 10 Circular Portrait Badges */}
      <div className="pointer-events-auto w-full bg-[linear-gradient(180deg,rgba(247,199,96,0.94)_0%,rgba(235,158,52,0.98)_100%)] border-t-2 border-[#ffe8a3]/80 shadow-[0_-6px_24px_rgba(104,60,12,0.22)] pt-3 pb-2.5 px-3 md:px-6">
        <div className="max-w-6xl mx-auto flex items-center gap-2 md:gap-3">
          <button
            type="button"
            aria-label="Scroll animals left"
            onClick={() => {
              scrollCarousel(-1);
              cycle(-1);
            }}
            className="w-10 h-10 rounded-full flex items-center justify-center text-[#fff7c9] hover:bg-[#c97e1b]/35 transition-colors cursor-pointer shrink-0"
          >
            <ChevronLeft className="w-8 h-8 stroke-[3]" />
          </button>

          <div
            ref={carouselRef}
            className="flex-1 flex items-center gap-3.5 md:gap-4 overflow-x-auto px-2 py-1.5 scroll-smooth"
            style={{ scrollbarWidth: 'none' }}
          >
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
                  className="flex flex-col items-center gap-1 shrink-0 cursor-pointer group focus:outline-none"
                >
                  <div
                    className={`relative rounded-full overflow-hidden transition-transform ${
                      selected
                        ? 'w-16 h-16 md:w-[74px] md:h-[74px] ring-[5px] ring-[#fff4a8] shadow-[0_0_0_4px_#ffe047,0_0_22px_rgba(255,240,120,0.95)] scale-105 bg-[#fff9e8]'
                        : 'w-14 h-14 md:w-16 md:h-16 ring-[4px] ring-[#fff4d4] shadow-[0_4px_10px_rgba(122,74,16,0.28)] bg-[#fff9e8] group-hover:scale-105'
                    }`}
                  >
                    {CHARACTER_PORTRAITS[char.id]}
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold tracking-wide leading-none whitespace-nowrap ${
                      selected
                        ? 'bg-[#22354d] text-[#ffe454] shadow'
                        : 'bg-[#8f5511]/45 text-[#fffaf0]'
                    }`}
                  >
                    {selected ? 'YOU' : char.name.split(' ').slice(-1)[0]}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            aria-label="Scroll animals right"
            onClick={() => {
              scrollCarousel(1);
              cycle(1);
            }}
            className="w-10 h-10 rounded-full flex items-center justify-center text-[#fff7c9] hover:bg-[#c97e1b]/35 transition-colors cursor-pointer shrink-0"
          >
            <ChevronRight className="w-8 h-8 stroke-[3]" />
          </button>
        </div>

        <p className="mt-1 text-center text-[11px] font-extrabold tracking-wide text-[#4f2f08]/90">
          {formatPlayerControlsSummary(controls, selectedMode)}
        </p>
      </div>
    </div>
  );
};
