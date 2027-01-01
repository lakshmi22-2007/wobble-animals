import React from 'react';
import { LogOut, Pause, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { type HudSnapshot, MAP_MAP, WEAPON_MAP } from '../game/types';
import { type ControlConfig, formatPlayerControlsSummary } from '../game/controls';

interface GameHUDProps {
  hud: HudSnapshot;
  muted: boolean;
  controls: ControlConfig;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onRestart: () => void;
  onLeaveOnline: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  muted,
  controls,
  onToggleMute,
  onTogglePause,
  onRestart,
  onLeaveOnline,
}) => {
  const mapSpec = MAP_MAP[hud.mapId];
  const weaponName = hud.playerWeapon ? WEAPON_MAP[hud.playerWeapon].name : 'Fists';
  const p2WeaponName = hud.player2Weapon ? WEAPON_MAP[hud.player2Weapon].name : 'Fists';
  const isOnline = hud.mode === 'online';

  return (
    <div className="fixed inset-0 pointer-events-none z-10 overflow-hidden">
      {/* World-projected floating identity badge, HP/stamina & KO stars */}
      {hud.projectedFighters.map((f) => {
        if (!f.visible) return null;
        const badgeBg =
          f.badgeLabel === 'P2' ? '#ff7d6b' : '#ffe454';
        const badgeText =
          f.badgeLabel === 'P2' ? '#ffffff' : '#1b2b3d';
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

      {/* Top-Left: Persistent 10-Round Scoreboard, Timer & Alive Count */}
      <div className="absolute top-4 left-4 flex flex-col gap-2">
        <div className="flex items-center gap-3 rounded-2xl bg-[#18283b]/88 px-4 py-2 text-white shadow-lg">
          <div className="flex flex-col min-w-[92px]">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#9cd4ff]">
              Round {hud.roundNumber} / {hud.totalRounds}
            </span>
            <div className="flex items-baseline gap-2">
              <span
                className={`font-display text-2xl font-bold leading-none tabular-nums ${
                  hud.suddenDeath ? 'text-[#ff6a5c]' : 'text-white'
                }`}
              >
                {Math.ceil(hud.timeRemaining)}s
              </span>
              <span className="text-[10px] font-bold text-white/70 whitespace-nowrap">
                {hud.aliveCount} alive
              </span>
            </div>
          </div>

          <div className="h-9 w-px bg-white/20" />

          <div className="flex items-center gap-1.5">
            {hud.scoreboard.map((s) => (
              <div
                key={s.id}
                className={`flex flex-col items-center rounded-xl px-2 py-1 min-w-[46px] transition-opacity ${
                  s.isLocalPlayer
                    ? 'bg-[#ffe454]/20 ring-1 ring-[#ffe454]'
                    : 'bg-white/5'
                } ${s.alive ? 'opacity-100' : 'opacity-45'}`}
              >
                <div className="flex items-center gap-1">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: s.ringColor }}
                  />
                  <span
                    className={`text-[9px] font-extrabold leading-none truncate max-w-[38px] ${
                      s.isLocalPlayer ? 'text-[#ffe454]' : 'text-white/85'
                    }`}
                  >
                    {s.isLocalPlayer ? 'YOU' : s.name.split(' ').slice(-1)[0].slice(0, 6)}
                  </span>
                </div>
                <span className="font-mono text-sm font-extrabold tabular-nums leading-tight mt-0.5">
                  {s.roundsWon}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-lg bg-[#18283b]/70 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white/85">
            {mapSpec.name}
          </span>
          {(hud.suddenDeath || hud.hazardWarning) && (
            <div className="rounded-lg bg-[#e03e2f] px-3 py-0.5 font-display text-xs font-bold tracking-wide text-white shadow">
              {hud.suddenDeath ? 'SUDDEN DEATH SHRINK' : hud.hazardWarning}
            </div>
          )}
        </div>
      </div>

      {/* Top-Right: Mute / Restart / Pause (or Leave in Online) */}
      <div className="absolute top-4 right-4 flex items-center gap-2 pointer-events-auto">
        <button
          type="button"
          tabIndex={-1}
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          className="w-10 h-10 rounded-xl bg-[#18283b]/86 text-white hover:bg-[#18283b] flex items-center justify-center cursor-pointer shadow"
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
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
              className="w-10 h-10 rounded-xl bg-[#18283b]/86 text-white hover:bg-[#18283b] flex items-center justify-center cursor-pointer shadow"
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
              className="w-10 h-10 rounded-xl bg-[#18283b]/86 text-white hover:bg-[#18283b] flex items-center justify-center cursor-pointer shadow"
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
            className="h-10 px-3 rounded-xl bg-[#18283b]/86 text-white hover:bg-[#c63b2f] flex items-center gap-1.5 text-xs font-extrabold cursor-pointer shadow"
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

      {/* Bottom-Left: Local Player Card */}
      <div className="absolute bottom-4 left-4 flex flex-col gap-1.5 rounded-2xl bg-[#18283b]/86 px-4 py-3 text-white shadow-lg min-w-[210px]">
        <div className="flex items-baseline justify-between gap-4">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#ffe454]">
            {hud.mode === '2p' ? 'P1' : 'YOU'} ·{' '}
            {hud.playerKO ? 'KO!' : hud.playerExhausted ? 'Tired' : hud.playerGrabbing ? 'Grabbing' : weaponName}
          </span>
          <span className="font-display text-xl font-bold leading-none tabular-nums">
            {hud.playerHp}
          </span>
        </div>
        <div className="w-full h-2.5 rounded-full bg-black/50 overflow-hidden">
          <div
            className="h-full bg-[#ffd447] transition-all duration-100"
            style={{ width: `${Math.round((hud.playerHp / hud.playerMaxHp) * 100)}%` }}
          />
        </div>
        <div className="w-full h-1.5 rounded-full bg-black/50 overflow-hidden">
          <div
            className="h-full transition-all duration-75"
            style={{
              width: `${hud.playerStamina}%`,
              backgroundColor: hud.playerExhausted ? '#ff595e' : '#6ef09c',
            }}
          />
        </div>
      </div>

      {/* Bottom-Right: Player 2 Card (only in 2P Local mode) */}
      {hud.mode === '2p' && hud.player2Hp !== null && (
        <div className="absolute bottom-4 right-4 flex flex-col gap-1.5 rounded-2xl bg-[#18283b]/86 px-4 py-3 text-white shadow-lg min-w-[195px]">
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#ff7d6b]">
              P2 · {p2WeaponName}
            </span>
            <span className="font-display text-xl font-bold leading-none tabular-nums">
              {hud.player2Hp}
            </span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-black/50 overflow-hidden">
            <div
              className="h-full bg-[#ff6d6d] transition-all duration-100"
              style={{ width: `${hud.player2Hp}%` }}
            />
          </div>
          <div className="w-full h-1.5 rounded-full bg-black/50 overflow-hidden">
            <div
              className="h-full bg-[#6ef09c] transition-all duration-75"
              style={{ width: `${hud.player2Stamina ?? 100}%` }}
            />
          </div>
        </div>
      )}

      {/* Bottom-Center Quiet Controls Line */}
      <div className="hidden xl:block absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-[#18283b]/78 px-4 py-1 text-[11px] font-extrabold text-white/95 whitespace-nowrap shadow">
        {formatPlayerControlsSummary(controls, hud.mode)}
      </div>
    </div>
  );
};
