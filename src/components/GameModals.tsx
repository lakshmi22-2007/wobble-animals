import React from 'react';
import { Home, Keyboard, Play, RotateCcw, Trophy } from 'lucide-react';
import type { HudSnapshot, ScoreboardEntry } from '../game/types';

interface GameModalsProps {
  hud: HudSnapshot;
  isOnlineHost: boolean;
  onResume: () => void;
  onRestart: () => void;
  onOpenControls: () => void;
  onPlayAgain: () => void;
  onReturnTitle: () => void;
}

const PLACE_STYLES = [
  { label: '1ST', bg: '#ffe454', ink: '#3b2500', ring: '#e09d0b' },
  { label: '2ND', bg: '#e3ebf5', ink: '#1e2c3d', ring: '#9cb0c9' },
  { label: '3RD', bg: '#e8a87c', ink: '#3d1c06', ring: '#b86e39' },
];

export const GameModals: React.FC<GameModalsProps> = ({
  hud,
  isOnlineHost,
  onResume,
  onRestart,
  onOpenControls,
  onPlayAgain,
  onReturnTitle,
}) => {
  if (hud.phase === 'paused') {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/50 p-4">
        <div className="w-full max-w-sm rounded-3xl bg-[#fff6df] p-7 text-[#45240a] shadow-2xl text-center">
          <h2 className="font-display text-4xl font-bold tracking-tight">Paused</h2>
          <p className="mt-1 text-sm font-bold text-[#855228]">
            Round {hud.roundNumber} / {hud.totalRounds} · {hud.aliveCount} alive
          </p>
          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onResume}
              className="flex items-center justify-center gap-2 rounded-full bg-[#ff6f4a] px-6 py-3 font-display text-lg font-bold text-white shadow-[0_4px_0_#c24426] hover:bg-[#f25d37] cursor-pointer"
            >
              <Play className="w-5 h-5 fill-current" />
              Resume
            </button>
            <button
              type="button"
              onClick={onOpenControls}
              className="flex items-center justify-center gap-2 rounded-full bg-[#e6eef7] px-6 py-3 font-bold text-[#22354d] hover:bg-[#d3e2f2] cursor-pointer"
            >
              <Keyboard className="w-4 h-4" />
              Controls
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="flex items-center justify-center gap-2 rounded-full bg-[#f0e0ba] px-6 py-3 font-bold text-[#5d3310] hover:bg-[#e5d2a4] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Restart Round
            </button>
            <button
              type="button"
              onClick={onReturnTitle}
              className="flex items-center justify-center gap-2 rounded-full px-6 py-2.5 font-bold text-[#855228] hover:bg-[#f0e0ba]/60 cursor-pointer"
            >
              <Home className="w-4 h-4" />
              Character Select
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (hud.phase === 'round_end') {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center pointer-events-none p-4">
        <div className="rounded-3xl bg-[#18283b]/90 px-8 py-6 text-center text-white shadow-2xl max-w-md w-full">
          <div className="text-xs font-extrabold uppercase tracking-widest text-[#ffe45e]">
            Round {hud.roundNumber} / {hud.totalRounds} Winner
          </div>
          <div className="mt-1 font-display text-4xl md:text-5xl font-bold tracking-tight">
            {hud.roundWinnerName ?? 'Draw'}
          </div>
          <div className="mt-4 grid grid-cols-4 gap-2">
            {hud.scoreboard.map((entry) => (
              <div
                key={entry.id}
                className={`rounded-xl px-2 py-2 flex flex-col items-center ${
                  entry.isLocalPlayer
                    ? 'bg-[#ffe454]/22 ring-2 ring-[#ffe454]'
                    : 'bg-white/10'
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full mb-1"
                  style={{ backgroundColor: entry.ringColor }}
                />
                <span
                  className={`text-[10px] font-extrabold truncate max-w-full ${
                    entry.isLocalPlayer ? 'text-[#ffe454]' : 'text-white/90'
                  }`}
                >
                  {entry.isLocalPlayer ? 'YOU' : entry.name}
                </span>
                <span className="font-mono text-lg font-extrabold leading-tight tabular-nums">
                  {entry.roundsWon}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (hud.phase === 'gameover') {
    const standings: ScoreboardEntry[] =
      hud.podium.length > 0
        ? hud.podium
        : [...hud.scoreboard].sort(
            (a, b) =>
              b.roundsWon - a.roundsWon ||
              b.kosDealt - a.kosDealt ||
              Number(b.isPlayer) - Number(a.isPlayer) ||
              a.id - b.id,
          );
    const topThree = standings.slice(0, 3);
    const fourth = standings[3];
    const canRematch = hud.mode !== 'online' || isOnlineHost;

    return (
      <div className="fixed inset-0 z-30 pointer-events-none flex flex-col justify-between items-center p-5 md:p-7">
        {/* Top Banner — leaves the live 3D stepped podium completely unobstructed */}
        <div className="rounded-3xl bg-[#18283b]/88 px-8 py-3 text-center text-white shadow-xl flex items-center gap-4">
          <Trophy className="w-8 h-8 text-[#ffe454] shrink-0" />
          <div className="text-left">
            <div className="text-[10px] font-extrabold uppercase tracking-widest text-[#9cd4ff]">
              {hud.totalRounds}-Round Final Standings
            </div>
            <h2 className="font-display text-2xl md:text-3xl font-bold leading-none text-[#ffe454]">
              {hud.matchWinnerName ?? topThree[0]?.name ?? 'Champions'} Wins!
            </h2>
          </div>
        </div>

        {/* Bottom 1st / 2nd / 3rd Podium Strip + Play Again */}
        <div className="pointer-events-auto w-full max-w-3xl flex flex-col items-center gap-3">
          <div className="w-full grid grid-cols-3 gap-2.5 md:gap-4">
            {topThree.map((entry, idx) => {
              const st = PLACE_STYLES[idx] ?? PLACE_STYLES[2];
              return (
                <div
                  key={entry.id}
                  className={`rounded-2xl px-3.5 py-2.5 shadow-lg flex items-center justify-between gap-2 ${
                    entry.isLocalPlayer
                      ? 'bg-[#fff3b0] ring-4 ring-[#ffe454]'
                      : 'bg-[#fff8e8]/95'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="rounded-lg px-2 py-1 font-display text-xs font-bold shrink-0"
                      style={{
                        backgroundColor: st.bg,
                        color: st.ink,
                        boxShadow: `inset 0 0 0 1px ${st.ring}`,
                      }}
                    >
                      {st.label}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-extrabold text-[#22354d] truncate">
                          {entry.name}
                        </span>
                        {entry.isLocalPlayer && (
                          <span className="rounded bg-[#22354d] px-1.5 py-0.5 text-[9px] font-extrabold text-[#ffe454] shrink-0">
                            YOU
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] font-bold text-[#6c5838] font-mono tabular-nums">
                        {entry.roundsWon}W · {entry.kosDealt} KO
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            {fourth && (
              <span className="rounded-full bg-[#18283b]/80 px-4 py-1.5 text-xs font-bold text-white/90">
                4th: {fourth.name}
                {fourth.isLocalPlayer ? ' (YOU)' : ''} · {fourth.roundsWon}W · {fourth.kosDealt} KO
              </span>
            )}
            {canRematch ? (
              <button
                type="button"
                data-start="true"
                onClick={onPlayAgain}
                className="inline-flex items-center gap-2 rounded-full bg-[#ff6f4a] px-8 py-3 font-display text-xl font-bold text-white shadow-[0_5px_0_#c24426] hover:bg-[#f25d37] cursor-pointer"
              >
                <Play className="w-5 h-5 fill-current" />
                Play Again
              </button>
            ) : (
              <span className="rounded-full bg-[#18283b]/82 px-5 py-2.5 text-xs font-extrabold text-white">
                Waiting for host to rematch...
              </span>
            )}
            <button
              type="button"
              onClick={onReturnTitle}
              className="inline-flex items-center gap-2 rounded-full bg-[#fff6df] px-6 py-3 font-bold text-[#5d3310] shadow hover:bg-[#f0e0ba] cursor-pointer"
            >
              <Home className="w-4 h-4" />
              Lobby
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
};
