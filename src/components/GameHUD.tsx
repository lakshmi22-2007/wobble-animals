import React, { useState } from 'react';
import { Crown, LogOut, Pause, RotateCcw, Volume2, VolumeX, Zap } from 'lucide-react';
import { type HudSnapshot, MAP_MAP, WEAPON_MAP, type WeaponId } from '../game/types';
import { type AudioSettings } from '../game/audioConfig';
import { type ControlConfig, formatPlayerControlsSummary } from '../game/controls';
import { CHARACTER_PORTRAITS } from './CharacterPortraits';
import { AudioSettingsPopover } from './AudioSettingsPopover';

interface GameHUDProps {
  hud: HudSnapshot;
  audioSettings: AudioSettings;
  controls: ControlConfig;
  onChangeAudioSettings: (next: AudioSettings, preview?: boolean) => void;
  onTogglePause: () => void;
  onRestart: () => void;
  onLeaveOnline: () => void;
}

function getShortName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  return parts[parts.length - 1].slice(0, 6);
}

const WeaponMiniIcon: React.FC<{ weaponId: WeaponId | null }> = ({ weaponId }) => {
  if (!weaponId) {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
        <rect x="4" y="8" width="16" height="11" rx="5" fill="#ffd9a8" stroke="#25364a" strokeWidth="2" />
        <path d="M9 8V13M13 8V13M17 9V13" stroke="#25364a" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }
  const accent = WEAPON_MAP[weaponId]?.accentHex ?? '#4f5a69';
  switch (weaponId) {
    case 'pan':
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
          <circle cx="10" cy="11" r="6.5" fill={accent} stroke="#25364a" strokeWidth="2" />
          <path d="M15 15.5L21 20.5" stroke="#25364a" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M7.5 8.5A3.5 3.5 0 0 1 11 7" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" opacity="0.65" />
        </svg>
      );
    case 'bomb':
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
          <circle cx="11" cy="14" r="7" fill="#2c3542" stroke="#18202c" strokeWidth="1.8" />
          <path d="M14 7.5C15.5 5 18 5 19.5 6" stroke="#c98b49" strokeWidth="2" strokeLinecap="round" fill="none" />
          <circle cx="20" cy="6" r="2.2" fill="#ff6038" />
        </svg>
      );
    case 'hammer':
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
          <path d="M12 11V21" stroke="#6c5238" strokeWidth="3" strokeLinecap="round" />
          <rect x="4" y="4" width="16" height="9" rx="3" fill={accent} stroke="#25364a" strokeWidth="1.8" />
          <line x1="7" y1="6.8" x2="17" y2="6.8" stroke="#ffffff" strokeWidth="1.2" opacity="0.5" strokeLinecap="round" />
        </svg>
      );
    case 'lollipop':
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
          <path d="M12 13V21" stroke="#b57a62" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="12" cy="9" r="6" fill={accent} stroke="#25364a" strokeWidth="1.8" />
          <path d="M9.5 8.5A2.5 2.5 0 0 1 13.5 6.5" stroke="#fff3f5" strokeWidth="1.4" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'taser':
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
          <path d="M13 2L5.5 13H12L10.5 22L18.5 10.5H12L13 2Z" fill={accent} stroke="#25364a" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
          <path d="M5 19L17.5 6.5" stroke={accent} strokeWidth="4.2" strokeLinecap="round" />
          <path d="M5 19L17.5 6.5" stroke="#25364a" strokeWidth="1.6" strokeLinecap="round" opacity="0.35" />
          <circle cx="17.5" cy="6.5" r="2.6" fill={accent} stroke="#25364a" strokeWidth="1.6" />
        </svg>
      );
  }
};

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  audioSettings,
  controls,
  onChangeAudioSettings,
  onTogglePause,
  onRestart,
  onLeaveOnline,
}) => {
  const [audioOpen, setAudioOpen] = useState(false);
  const muted = audioSettings.muted;
  const mapSpec = MAP_MAP[hud.mapId];
  const weaponName = hud.playerWeapon ? WEAPON_MAP[hud.playerWeapon].name : 'Fists';
  const p2WeaponName = hud.player2Weapon ? WEAPON_MAP[hud.player2Weapon].name : 'Fists';
  const isOnline = hud.mode === 'online';

  const localEntry = hud.scoreboard.find((s) => s.isLocalPlayer) ?? hud.scoreboard[0];
  const p2Entry =
    hud.mode === '2p'
      ? hud.scoreboard.find((s) => s.playerSlot === 2 && s.isPlayer) ?? hud.scoreboard[1]
      : undefined;
  const maxWins = hud.scoreboard.reduce((m, s) => Math.max(m, s.roundsWon), 0);

  const playerHpPct = Math.max(0, Math.min(100, Math.round((hud.playerHp / hud.playerMaxHp) * 100)));
  const playerLowHp = playerHpPct <= 30;
  const p2HpPct = hud.player2Hp !== null ? Math.max(0, Math.min(100, Math.round(hud.player2Hp))) : 100;

  return (
    <div className="fixed inset-0 pointer-events-none z-10 overflow-hidden">
      {/* World-projected floating identity badge, HP/stamina & KO stars */}
      {hud.projectedFighters.map((f) => {
        if (!f.visible) return null;
        const badgeBg = f.badgeLabel === 'P2' ? '#ff7d6b' : '#ffe454';
        const badgeText = f.badgeLabel === 'P2' ? '#ffffff' : '#1b2b3d';
        return (
          <div
            key={f.id}
            style={{
              transform: `translate(${Math.round(f.screenX)}px, ${Math.round(f.screenY)}px) translate(-50%, -100%)`,
            }}
            className="absolute top-0 left-0 flex flex-col items-center gap-0.5 will-change-transform transition-transform duration-150 ease-out"
          >
            {f.isKO && (
              <span className="font-display text-xs font-bold text-[#ffe454] text-stroke-dark tracking-wide">
                KO!
              </span>
            )}
            {f.badgeLabel && (
              <div className="flex flex-col items-center mb-0.5 leading-none">
                <span
                  className="rounded-full px-2 py-0.5 text-[10px] font-extrabold leading-none tracking-wide shadow"
                  style={{ backgroundColor: badgeBg, color: badgeText }}
                >
                  {f.badgeLabel}
                </span>
                <span
                  className="-mt-px w-0 h-0 border-l-[4px] border-r-[4px] border-t-[5px] border-l-transparent border-r-transparent"
                  style={{ borderTopColor: badgeBg }}
                />
              </div>
            )}
            <span
              className="text-[11px] font-extrabold leading-none text-stroke-dark"
              style={{ color: f.isLocalPlayer ? '#ffe668' : '#ffffff' }}
            >
              {f.name}
            </span>
            <div className="w-12 h-1.5 rounded-full bg-black/55 overflow-hidden">
              <div
                className="h-full transition-all duration-75"
                style={{
                  width: `${Math.round(f.hpRatio * 100)}%`,
                  backgroundColor: f.ringColor,
                }}
              />
            </div>
            {(f.isLocalPlayer || (hud.mode === '2p' && f.isPlayer)) && (
              <div className="w-10 h-1 rounded-full bg-black/45 overflow-hidden">
                <div
                  className="h-full transition-all duration-75"
                  style={{
                    width: `${Math.round(f.staminaRatio * 100)}%`,
                    backgroundColor: f.exhausted ? '#ff595e' : '#7ef2a5',
                  }}
                />
              </div>
            )}
          </div>
        );
      })}

      {/* Top-Left: Toy-Box Plushie Scoreboard, Round Timer & Fighter Portraits */}
      <div className="absolute top-4 left-4 flex flex-col items-start gap-2">
        <div className="flex items-center gap-3 rounded-[22px] bg-[#fff9ec]/96 border-2 border-[#25364a]/90 px-3.5 py-2 text-[#1f2f42] shadow-[0_5px_0_rgba(37,54,74,0.26)]">
          {/* Round + Countdown Block */}
          <div className="flex flex-col min-w-[84px] pr-1">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#62758a] leading-none">
              Round {hud.roundNumber} / {hud.totalRounds}
            </span>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span
                className={`font-display text-[26px] font-bold leading-none tabular-nums ${
                  hud.suddenDeath ? 'text-[#e03e2f]' : 'text-[#1f2f42]'
                }`}
              >
                {Math.ceil(hud.timeRemaining)}s
              </span>
              <span className="text-[10px] font-bold text-[#62758a] whitespace-nowrap">
                · {hud.aliveCount} left
              </span>
            </div>
          </div>

          <div className="h-10 w-[2px] rounded-full bg-[#25364a]/12" />

          {/* Fighter Avatar Win Tiles */}
          <div className="flex items-center gap-2">
            {hud.scoreboard.map((s) => {
              const isLeader = maxWins > 0 && s.roundsWon === maxWins;
              return (
                <div
                  key={s.id}
                  className={`relative flex items-center gap-1.5 rounded-[14px] pr-2.5 pl-1 py-1 transition-opacity ${
                    s.isLocalPlayer
                      ? 'bg-[#fff0b3] ring-2 ring-[#f0b400]'
                      : isLeader
                      ? 'bg-[#f4ece0] ring-2 ring-[#f0b400]/75'
                      : 'bg-[#f2ebde]'
                  } ${s.alive ? 'opacity-100' : 'opacity-45 grayscale-[0.4]'}`}
                >
                  {isLeader && (
                    <Crown
                      className="w-3.5 h-3.5 text-[#d48b00] fill-[#ffe454] absolute -top-2 left-2.5 drop-shadow-[0_1px_0_rgba(37,54,74,0.3)]"
                      aria-hidden="true"
                    />
                  )}
                  <div
                    className="w-8 h-8 rounded-[10px] overflow-hidden shrink-0 bg-white"
                    style={{ boxShadow: `0 0 0 2.5px ${s.ringColor}` }}
                  >
                    {CHARACTER_PORTRAITS[s.characterId]}
                  </div>
                  <div className="flex flex-col leading-none min-w-[26px]">
                    <span
                      className={`text-[9px] font-extrabold uppercase tracking-wide truncate max-w-[42px] ${
                        s.isLocalPlayer ? 'text-[#8c5a00]' : 'text-[#55677b]'
                      }`}
                    >
                      {s.isLocalPlayer ? 'YOU' : getShortName(s.name)}
                    </span>
                    <span className="font-display text-[17px] font-bold tabular-nums leading-tight text-[#1f2f42]">
                      {s.roundsWon}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Clean Unboxed Arena Name + Conditional Hazard Alert */}
        <div className="flex items-center gap-2.5 pl-1.5">
          <span className="font-display text-[13px] font-bold tracking-wide text-white text-stroke-dark">
            {mapSpec.name}
          </span>
          {(hud.suddenDeath || hud.hazardWarning) && (
            <div className="rounded-xl bg-[#e03e2f] border-2 border-[#7a1911] px-3 py-0.5 font-display text-xs font-bold tracking-wide text-white shadow-[0_3px_0_rgba(122,25,17,0.45)]">
              {hud.suddenDeath ? 'SUDDEN DEATH SHRINK' : hud.hazardWarning}
            </div>
          )}
        </div>
      </div>

      {/* Top-Right: Matching Cream Toy Utility Controls + Live Audio Popover */}
      <div className="absolute top-4 right-4 flex items-center gap-2 pointer-events-auto">
        <div className="relative">
          <button
            type="button"
            tabIndex={-1}
            data-audio-trigger="true"
            aria-label="Audio settings"
            aria-expanded={audioOpen}
            onClick={(e) => {
              e.currentTarget.blur();
              setAudioOpen((prev) => !prev);
            }}
            className={`w-10 h-10 rounded-[14px] border-2 border-[#25364a]/90 flex items-center justify-center cursor-pointer shadow-[0_4px_0_rgba(37,54,74,0.22)] active:translate-y-0.5 transition-all ${
              audioOpen
                ? 'bg-[#ffe454] text-[#1f2f42]'
                : muted
                ? 'bg-[#ffe4e0] text-[#b83226] hover:bg-[#ffd4ce]'
                : 'bg-[#fff9ec]/96 text-[#1f2f42] hover:bg-[#fff0b3]'
            }`}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          {audioOpen && (
            <AudioSettingsPopover
              settings={audioSettings}
              onChange={onChangeAudioSettings}
              onClose={() => setAudioOpen(false)}
            />
          )}
        </div>
        {!isOnline ? (
          <>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Restart round"
              onClick={(e) => {
                e.currentTarget.blur();
                onRestart();
              }}
              className="w-10 h-10 rounded-[14px] bg-[#fff9ec]/96 border-2 border-[#25364a]/90 text-[#1f2f42] hover:bg-[#fff0b3] flex items-center justify-center cursor-pointer shadow-[0_4px_0_rgba(37,54,74,0.22)] active:translate-y-0.5 transition-all"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Pause game"
              onClick={(e) => {
                e.currentTarget.blur();
                onTogglePause();
              }}
              className="w-10 h-10 rounded-[14px] bg-[#fff9ec]/96 border-2 border-[#25364a]/90 text-[#1f2f42] hover:bg-[#fff0b3] flex items-center justify-center cursor-pointer shadow-[0_4px_0_rgba(37,54,74,0.22)] active:translate-y-0.5 transition-all"
            >
              <Pause className="w-4 h-4" />
            </button>
          </>
        ) : (
          <button
            type="button"
            tabIndex={-1}
            aria-label="Leave online match"
            onClick={(e) => {
              e.currentTarget.blur();
              onLeaveOnline();
            }}
            className="h-10 px-3.5 rounded-[14px] bg-[#fff9ec]/96 border-2 border-[#25364a]/90 text-[#1f2f42] hover:bg-[#ff6d6d] hover:text-white flex items-center gap-1.5 text-xs font-extrabold cursor-pointer shadow-[0_4px_0_rgba(37,54,74,0.22)] active:translate-y-0.5 transition-all"
          >
            <LogOut className="w-4 h-4" />
            Leave
          </button>
        )}
      </div>

      {/* Center Countdown / Action Banner */}
      {hud.phase === 'countdown' && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="font-display text-8xl font-bold text-[#ffe65c] text-stroke-dark tabular-nums">
            {hud.countdownValue > 0 ? hud.countdownValue : 'GO!'}
          </div>
        </div>
      )}
      {hud.hitBanner && hud.phase === 'playing' && (
        <div className="absolute top-24 left-1/2 -translate-x-1/2 font-display text-4xl font-bold text-[#ffe65c] text-stroke-dark tracking-wide whitespace-nowrap">
          {hud.hitBanner}
        </div>
      )}

      {/* Bottom-Left: Local Player Plushie Status Card */}
      <div className="absolute bottom-4 left-4 flex items-center gap-3 rounded-[22px] bg-[#fff9ec]/96 border-2 border-[#25364a]/90 p-2.5 pr-4 text-[#1f2f42] shadow-[0_5px_0_rgba(37,54,74,0.26)] min-w-[260px]">
        {/* Framed Character Avatar */}
        <div className="relative shrink-0">
          <div
            className="w-13 h-13 rounded-[14px] overflow-hidden bg-white"
            style={{
              boxShadow: `0 0 0 3px ${localEntry?.ringColor ?? '#ffd447'}, 0 2px 0 3px rgba(37,54,74,0.14)`,
            }}
          >
            {localEntry ? CHARACTER_PORTRAITS[localEntry.characterId] : null}
          </div>
          <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 rounded-full bg-[#ffe454] border border-[#25364a]/80 px-1.5 py-0.5 text-[9px] font-extrabold leading-none text-[#1f2f42]">
            {hud.mode === '2p' ? 'P1' : 'YOU'}
          </span>
        </div>

        {/* Status, Weapon & Vitality/Stamina Meters */}
        <div className="flex-1 flex flex-col gap-1.5 min-w-[162px]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <WeaponMiniIcon weaponId={hud.playerWeapon} />
              <span
                className={`text-[12px] font-extrabold truncate leading-none ${
                  hud.playerKO
                    ? 'text-[#d9362b]'
                    : hud.playerExhausted
                    ? 'text-[#c95610]'
                    : 'text-[#2b3e52]'
                }`}
              >
                {hud.playerKO ? 'KO!' : hud.playerExhausted ? 'Tired' : hud.playerGrabbing ? 'Grabbing' : weaponName}
              </span>
            </div>
            <span
              className={`font-display text-[22px] font-bold leading-none tabular-nums ${
                playerLowHp ? 'text-[#d9362b]' : 'text-[#1f2f42]'
              }`}
            >
              {hud.playerHp}
            </span>
          </div>

          {/* Glossy Chunky HP Bar */}
          <div className="w-full h-3.5 rounded-full bg-[#e4dcd0] border border-[#25364a]/25 overflow-hidden p-[1px]">
            <div
              className="relative h-full rounded-full transition-all duration-100 overflow-hidden"
              style={{
                width: `${playerHpPct}%`,
                backgroundColor: playerLowHp ? '#ef4b3f' : '#f7ba2a',
              }}
            >
              <div className="h-[38%] w-full bg-white/38 rounded-full" />
            </div>
          </div>

          {/* Stamina Bar */}
          <div className="flex items-center gap-1.5">
            <Zap
              className={`w-3 h-3 shrink-0 ${
                hud.playerExhausted ? 'text-[#d9362b] fill-[#d9362b]' : 'text-[#25a864] fill-[#34c97d]'
              }`}
              aria-hidden="true"
            />
            <div className="flex-1 h-2 rounded-full bg-[#e4dcd0] border border-[#25364a]/20 overflow-hidden">
              <div
                className="relative h-full rounded-full transition-all duration-75"
                style={{
                  width: `${hud.playerStamina}%`,
                  backgroundColor: hud.playerExhausted ? '#ef4b3f' : '#34c97d',
                }}
              >
                <div className="h-[40%] w-full bg-white/35 rounded-full" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom-Right: Player 2 Card (only in 2P Local mode) */}
      {hud.mode === '2p' && hud.player2Hp !== null && (
        <div className="absolute bottom-4 right-4 flex items-center gap-3 rounded-[22px] bg-[#fff9ec]/96 border-2 border-[#25364a]/90 p-2.5 pl-4 text-[#1f2f42] shadow-[0_5px_0_rgba(37,54,74,0.26)] min-w-[240px]">
          <div className="flex-1 flex flex-col gap-1.5 min-w-[146px]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <WeaponMiniIcon weaponId={hud.player2Weapon} />
                <span className="text-[12px] font-extrabold text-[#2b3e52] truncate leading-none">
                  {p2WeaponName}
                </span>
              </div>
              <span className="font-display text-[22px] font-bold leading-none tabular-nums text-[#1f2f42]">
                {hud.player2Hp}
              </span>
            </div>
            <div className="w-full h-3.5 rounded-full bg-[#e4dcd0] border border-[#25364a]/25 overflow-hidden p-[1px]">
              <div
                className="h-full rounded-full bg-[#ff6d6d] transition-all duration-100 overflow-hidden"
                style={{ width: `${p2HpPct}%` }}
              >
                <div className="h-[38%] w-full bg-white/35 rounded-full" />
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <Zap className="w-3 h-3 shrink-0 text-[#25a864] fill-[#34c97d]" aria-hidden="true" />
              <div className="flex-1 h-2 rounded-full bg-[#e4dcd0] border border-[#25364a]/20 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#34c97d] transition-all duration-75"
                  style={{ width: `${hud.player2Stamina ?? 100}%` }}
                />
              </div>
            </div>
          </div>

          <div className="relative shrink-0">
            <div
              className="w-13 h-13 rounded-[14px] overflow-hidden bg-white"
              style={{
                boxShadow: `0 0 0 3px ${p2Entry?.ringColor ?? '#ff6d6d'}`,
              }}
            >
              {p2Entry ? CHARACTER_PORTRAITS[p2Entry.characterId] : null}
            </div>
            <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 rounded-full bg-[#ff7d6b] border border-[#25364a]/80 px-1.5 py-0.5 text-[9px] font-extrabold leading-none text-white">
              P2
            </span>
          </div>
        </div>
      )}

      {/* Bottom-Center Quiet Controls Line */}
      <div className="hidden xl:block absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-[#fff9ec]/92 border-2 border-[#25364a]/75 px-4 py-1 text-[11px] font-extrabold text-[#1f2f42] whitespace-nowrap shadow-[0_3px_0_rgba(37,54,74,0.18)]">
        {formatPlayerControlsSummary(controls, hud.mode)}
      </div>
    </div>
  );
};
