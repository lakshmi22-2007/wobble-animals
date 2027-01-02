import React, { useEffect, useRef } from 'react';
import { Music, Volume2, VolumeX, X } from 'lucide-react';
import { type AudioSettings, SOUND_PRESETS, type SoundPreset } from '../game/audioConfig';

interface AudioSettingsPanelProps {
  settings: AudioSettings;
  onChange: (next: AudioSettings, preview?: boolean) => void;
}

export const AudioSettingsControls: React.FC<AudioSettingsPanelProps> = ({
  settings,
  onChange,
}) => {
  const sfxPct = Math.round(settings.sfxVolume * 100);
  const musicPct = Math.round(settings.musicVolume * 100);

  return (
    <div className="flex flex-col gap-3 text-left">
      {/* Master Mute Toggle */}
      <button
        type="button"
        onClick={() => onChange({ ...settings, muted: !settings.muted })}
        className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 border-2 text-xs font-extrabold transition-colors cursor-pointer ${
          settings.muted
            ? 'bg-[#ffe4e0] border-[#d94a3c] text-[#9e261b]'
            : 'bg-[#e6f9ed] border-[#2da864] text-[#175e36]'
        }`}
      >
        <span className="flex items-center gap-2">
          {settings.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          Master Sound
        </span>
        <span className="text-[10px] uppercase tracking-wider">
          {settings.muted ? 'Muted' : 'On'}
        </span>
      </button>

      {/* SFX Volume */}
      <label className="flex flex-col gap-1">
        <div className="flex items-center justify-between text-[11px] font-extrabold text-[#384b60]">
          <span className="flex items-center gap-1.5">
            <Volume2 className="w-3.5 h-3.5 text-[#c77d00]" />
            SFX Volume
          </span>
          <span className="font-mono tabular-nums text-[#1f2f42]">{sfxPct}%</span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          aria-label="SFX Volume"
          value={sfxPct}
          onChange={(e) =>
            onChange({ ...settings, sfxVolume: Number(e.target.value) / 100, muted: false })
          }
          className="w-full h-2 accent-[#f0a800] cursor-pointer"
        />
      </label>

      {/* Music Volume */}
      <label className="flex flex-col gap-1">
        <div className="flex items-center justify-between text-[11px] font-extrabold text-[#384b60]">
          <span className="flex items-center gap-1.5">
            <Music className="w-3.5 h-3.5 text-[#3b82c4]" />
            Music Volume
          </span>
          <span className="font-mono tabular-nums text-[#1f2f42]">{musicPct}%</span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          aria-label="Music Volume"
          value={musicPct}
          onChange={(e) =>
            onChange({ ...settings, musicVolume: Number(e.target.value) / 100, muted: false })
          }
          className="w-full h-2 accent-[#3b82c4] cursor-pointer"
        />
      </label>

      {/* Sound Preset Switcher */}
      <div className="flex flex-col gap-1.5">
        <span className="text-[11px] font-extrabold text-[#384b60]">Sound Preset</span>
        <div className="grid grid-cols-3 gap-1.5">
          {SOUND_PRESETS.map((p) => {
            const active = settings.preset === p.id;
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  onChange({ ...settings, preset: p.id as SoundPreset, muted: false }, true)
                }
                className={`rounded-xl px-2 py-1.5 text-[11px] font-extrabold border-2 transition-all cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#ffe454] border-[#25364a] text-[#1f2f42] shadow-[0_2px_0_rgba(37,54,74,0.25)]'
                    : 'bg-[#f2ebde] border-transparent text-[#4e6073] hover:bg-[#ebe1ce]'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface AudioSettingsPopoverProps {
  settings: AudioSettings;
  onChange: (next: AudioSettings, preview?: boolean) => void;
  onClose: () => void;
}

export const AudioSettingsPopover: React.FC<AudioSettingsPopoverProps> = ({
  settings,
  onChange,
  onClose,
}) => {
  const boxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (boxRef.current && target && !boxRef.current.contains(target)) {
        const trigger = (target as HTMLElement)?.closest?.('[data-audio-trigger="true"]');
        if (!trigger) onClose();
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [onClose]);

  return (
    <div
      ref={boxRef}
      role="dialog"
      aria-label="Sound settings"
      className="absolute top-12 right-0 w-[264px] rounded-[22px] bg-[#fff9ec]/98 border-2 border-[#25364a] p-4 text-[#1f2f42] shadow-[0_8px_0_rgba(37,54,74,0.24),0_18px_36px_rgba(22,34,50,0.25)] pointer-events-auto z-40"
    >
      <div className="flex items-center justify-between mb-3">
        <span className="font-display text-base font-bold leading-none text-[#1f2f42]">
          Sound Settings
        </span>
        <button
          type="button"
          aria-label="Close sound settings"
          onClick={onClose}
          className="w-7 h-7 rounded-lg bg-[#f2ebde] hover:bg-[#e5d9c3] flex items-center justify-center text-[#384b60] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <AudioSettingsControls settings={settings} onChange={onChange} />
    </div>
  );
};
