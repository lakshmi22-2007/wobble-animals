import React, { useState } from 'react';
import { Crown, Home, Keyboard, Play, RotateCcw, Trophy, Volume2 } from 'lucide-react';
import type { HudSnapshot, ScoreboardEntry } from '../game/types';
import type { AudioSettings } from '../game/audioConfig';
import { CHARACTER_PORTRAITS } from './CharacterPortraits';
import { AudioSettingsControls } from './AudioSettingsPopover';

interface GameModalsProps {
  hud: HudSnapshot;
  isOnlineHost: boolean;
  audioSettings: AudioSettings;
  onChangeAudioSettings: (next: AudioSettings, preview?: boolean) => void;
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
  audioSettings,
  onChangeAudioSettings,
  onResume,
  onRestart,
  onOpenControls,
  onPlayAgain,
  onReturnTitle,
}) => {
  const [showPauseAudio, setShowPauseAudio] = useState(false);

  if (hud.phase === 'paused') {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/50 p-4">
        <div className="w-full max-w-sm rounded-3xl bg-[#fff6df] border-[3px] border-[#25364a] p-6 text-[#1f2f42] shadow-[0_10px_0_rgba(37,54,74,0.28)] text-center">
          <h2 className="font-display text-4xl font-bold tracking-tight">Paused</h2>
          <p className="mt-1 text-sm font-bold text-[#7c562e]">
            Round {hud.roundNumber} / {hud.totalRounds} · {hud.aliveCount} alive
          </p>
          <div className="mt-5 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onResume}
              className="flex items-center justify-center gap-2 rounded-full bg-[#ff6f4a] border-2 border-[#9d3317] px-6 py-3 font-display text-lg font-bold text-white shadow-[0_4px_0_#9d3317] hover:bg-[#f25d37] cursor-pointer"
            >
              <Play className="w-5 h-5 fill-current" />
              Resume
            </button>
            <button
              type="button"
              aria-expanded={showPauseAudio}
              onClick={() => setShowPauseAudio((v) => !v)}
              className={`flex items-center justify-center gap-2 rounded-full px-6 py-2.5 font-bold cursor-pointer border-2 transition-colors ${
                showPauseAudio
                  ? 'bg-[#ffe454] border-[#25364a] text-[#1f2f42]'
                  : 'bg-[#fff9ec] border-[#d8ceb9] text-[#22354d] hover:bg-[#f5ebd4]'
              }`}
            >
              <Volume2 className="w-4 h-4" />
              Sound Settings
            </button>
            {showPauseAudio && (
              <div className="rounded-2xl bg-[#fffdf7] border-2 border-[#dfd5c3] p-3.5">
                <AudioSettingsControls
                  settings={audioSettings}
                  onChange={onChangeAudioSettings}
                />
              </div>
            )}
            <button
              type="button"
              onClick={onOpenControls}
              className="flex items-center justify-center gap-2 rounded-full bg-[#e6eef7] px-6 py-2.5 font-bold text-[#22354d] hover:bg-[#d3e2f2] cursor-pointer"
            >
              <Keyboard className="w-4 h-4" />
              Controls
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="flex items-center justify-center gap-2 rounded-full bg-[#f0e0ba] px-6 py-2.5 font-bold text-[#5d3310] hover:bg-[#e5d2a4] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Restart Round
            </button>
            <button
              type="button"
              onClick={onReturnTitle}
              className="flex items-center justify-center gap-2 rounded-full px-6 py-2 font-bold text-[#855228] hover:bg-[#f0e0ba]/60 cursor-pointer"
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
    const winnerEntry =
      hud.scoreboard.find((e) => hud.roundWinnerName && e.name === hud.roundWinnerName) ?? null;
    const winnerChar = hud.roundWinnerCharacter ?? winnerEntry?.characterId ?? null;
    const maxWins = hud.scoreboard.reduce((m, e) => Math.max(m, e.roundsWon), 0);

    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center pointer-events-none p-4">
        <div className="relative rounded-[30px] bg-[#fff9ec]/97 border-[3px] border-[#25364a] px-7 pt-10 pb-6 text-center text-[#1f2f42] shadow-[0_10px_0_rgba(37,54,74,0.28),0_22px_44px_rgba(22,34,50,0.34)] max-w-[460px] w-full">
          {/* Floating Gold Crown Badge */}
          <div className="absolute -top-6 left-1/2 -translate-x-1/2 w-12 h-12 rounded-2xl bg-[#ffe454] border-[3px] border-[#25364a] flex items-center justify-center shadow-[0_4px_0_rgba(37,54,74,0.28)]">
            <Crown className="w-6 h-6 text-[#8c5200] fill-[#fff3b0]" aria-hidden="true" />
          </div>

          {/* Winner Spotlight Header */}
          <div className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#b36b12]">
            Round {hud.roundNumber} / {hud.totalRounds} Winner
          </div>

          <div className="mt-3 flex items-center justify-center gap-3.5">
            {winnerChar && (
              <div
                className="w-16 h-16 rounded-full overflow-hidden bg-white shrink-0 border-[3px] border-[#f0b400] shadow-[0_4px_0_rgba(208,140,0,0.32)]"
              >
                {CHARACTER_PORTRAITS[winnerChar]}
              </div>
            )}
            <div className="font-display text-4xl md:text-5xl font-bold tracking-tight text-[#1f2f42] leading-none">
              {hud.roundWinnerName ?? 'Draw'}
            </div>
          </div>

          {/* Standings Strip with Animal Portraits */}
          <div className="mt-5 grid grid-cols-4 gap-2.5">
            {hud.scoreboard.map((entry) => {
              const isRoundWinner = winnerEntry ? entry.id === winnerEntry.id : false;
              const isLeader = maxWins > 0 && entry.roundsWon === maxWins;
              return (
                <div
                  key={entry.id}
                  className={`relative rounded-[18px] px-2 pt-2.5 pb-2 flex flex-col items-center border-2 ${
                    isRoundWinner
                      ? 'bg-[#fff0b3] border-[#f0b400] shadow-[0_3px_0_rgba(208,140,0,0.28)]'
                      : entry.isLocalPlayer
                      ? 'bg-[#fff5cc] border-[#e6be44]'
                      : 'bg-[#f2ebde] border-[#dfd5c3]'
                  }`}
                >
                  {isLeader && (
                    <Crown
                      className="w-3.5 h-3.5 text-[#c77d00] fill-[#ffe454] absolute -top-2.5 right-1.5"
                      aria-hidden="true"
                    />
                  )}
                  <div
                    className="w-11 h-11 rounded-[12px] overflow-hidden bg-white mb-1.5"
                    style={{ boxShadow: `0 0 0 2.5px ${entry.ringColor}` }}
                  >
                    {CHARACTER_PORTRAITS[entry.characterId]}
                  </div>
                  <span
                    className={`text-[10px] font-extrabold uppercase tracking-wide truncate max-w-full leading-tight ${
                      entry.isLocalPlayer ? 'text-[#8c5a00]' : 'text-[#4e6073]'
                    }`}
                  >
                    {entry.isLocalPlayer ? 'YOU' : entry.name.split(' ').slice(-1)[0]}
                  </span>
                  <div className="flex items-baseline gap-0.5 mt-0.5">
                    <span className="font-display text-2xl font-bold leading-none tabular-nums text-[#1f2f42]">
                      {entry.roundsWon}
                    </span>
                    <span className="text-[10px] font-extrabold text-[#758699]">W</span>
                  </div>
                </div>
              );
            })}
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
        <div className="rounded-[26px] bg-[#fff9ec]/96 border-[3px] border-[#25364a] px-7 py-3 text-center text-[#1f2f42] shadow-[0_6px_0_rgba(37,54,74,0.24)] flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#ffe454] border-2 border-[#25364a] flex items-center justify-center shrink-0">
            <Trophy className="w-6 h-6 text-[#8c5200]" aria-hidden="true" />
          </div>
          <div className="text-left">
            <div className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#b36b12]">
              {hud.totalRounds}-Round Final Standings
            </div>
            <h2 className="font-display text-2xl md:text-3xl font-bold leading-none text-[#1f2f42]">
              {hud.matchWinnerName ?? topThree[0]?.name ?? 'Champions'} Wins!
            </h2>
          </div>
        </div>

        {/* Bottom 1st / 2nd / 3rd Podium Strip + Play Again */}
        <div className="pointer-events-auto w-full max-w-4xl flex flex-col items-center gap-3.5">
          <div className="w-full grid grid-cols-3 gap-2.5 md:gap-3.5">
            {topThree.map((entry, idx) => {
              const st = PLACE_STYLES[idx] ?? PLACE_STYLES[2];
              return (
                <div
                  key={entry.id}
                  className={`rounded-[20px] px-3 py-2.5 border-2 shadow-[0_5px_0_rgba(37,54,74,0.2)] flex items-center gap-2.5 ${
                    entry.isLocalPlayer
                      ? 'bg-[#fff2b3] border-[#e6a800]'
                      : 'bg-[#fff9ec]/96 border-[#25364a]/85'
                  }`}
                >
                  <div
                    className="w-10 h-10 rounded-[12px] overflow-hidden bg-white shrink-0"
                    style={{ boxShadow: `0 0 0 2.5px ${entry.ringColor}` }}
                  >
                    {CHARACTER_PORTRAITS[entry.characterId]}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="rounded-md px-1.5 py-0.5 font-display text-[10px] font-bold leading-none shrink-0"
                        style={{
                          backgroundColor: st.bg,
                          color: st.ink,
                          boxShadow: `inset 0 0 0 1px ${st.ring}`,
                        }}
                      >
                        {st.label}
                      </span>
                      <span className="text-xs md:text-sm font-extrabold text-[#1f2f42] truncate">
                        {entry.name}
                      </span>
                      {entry.isLocalPlayer && (
                        <span className="rounded bg-[#25364a] px-1.5 py-0.5 text-[9px] font-extrabold text-[#ffe454] shrink-0">
                          YOU
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] font-bold text-[#6c5838] font-mono tabular-nums">
                      {entry.roundsWon}W · {entry.kosDealt} KO
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            {fourth && (
              <span className="rounded-full bg-[#fff9ec]/95 border-2 border-[#25364a]/75 px-4 py-2 text-xs font-extrabold text-[#1f2f42] shadow-[0_3px_0_rgba(37,54,74,0.18)] tabular-nums">
                4th: {fourth.name}
                {fourth.isLocalPlayer ? ' (YOU)' : ''} · {fourth.roundsWon}W · {fourth.kosDealt} KO
              </span>
            )}
            {canRematch ? (
              <button
                type="button"
                data-start="true"
                onClick={onPlayAgain}
                className="inline-flex items-center gap-2 rounded-full bg-[#ff6f4a] border-2 border-[#9d3317] px-8 py-3 font-display text-xl font-bold text-white shadow-[0_5px_0_#9d3317] hover:bg-[#f25d37] active:translate-y-0.5 transition-all cursor-pointer"
              >
                <Play className="w-5 h-5 fill-current" />
                Play Again
              </button>
            ) : (
              <span className="rounded-full bg-[#fff9ec]/95 border-2 border-[#25364a]/75 px-5 py-2.5 text-xs font-extrabold text-[#1f2f42] shadow-[0_3px_0_rgba(37,54,74,0.18)]">
                Waiting for host to rematch...
              </span>
            )}
            <button
              type="button"
              onClick={onReturnTitle}
              className="inline-flex items-center gap-2 rounded-full bg-[#fff9ec]/96 border-2 border-[#25364a]/85 px-6 py-3 font-bold text-[#1f2f42] shadow-[0_4px_0_rgba(37,54,74,0.2)] hover:bg-[#fff0b3] active:translate-y-0.5 transition-all cursor-pointer"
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
