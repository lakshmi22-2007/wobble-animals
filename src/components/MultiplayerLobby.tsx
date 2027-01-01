import React, { useState } from 'react';
import { Check, Copy, Crown, LogOut, Minus, Play, Plus, Users, X } from 'lucide-react';
import { CHARACTERS, type CharacterId, MAPS, type MapId, PHYSICS_CONFIG } from '../game/types';
import type { OnlineRoomInfo } from '../game/net';
import { CHARACTER_PORTRAITS } from './CharacterPortraits';

interface MultiplayerLobbyProps {
  room: OnlineRoomInfo | null;
  youId: string | null;
  displayName: string;
  selectedCharacter: CharacterId;
  selectedMap: MapId;
  totalRounds: number;
  errorMsg: string | null;
  onChangeName: (name: string) => void;
  onSelectCharacter: (id: CharacterId) => void;
  onSelectMap: (id: MapId) => void;
  onChangeTotalRounds: (rounds: number) => void;
  onCreateParty: () => void;
  onJoinParty: (code: string) => void;
  onStartMatch: () => void;
  onLeave: () => void;
  onClose: () => void;
}

export const MultiplayerLobby: React.FC<MultiplayerLobbyProps> = ({
  room,
  youId,
  displayName,
  selectedCharacter,
  selectedMap,
  totalRounds,
  errorMsg,
  onChangeName,
  onSelectCharacter,
  onSelectMap,
  onChangeTotalRounds,
  onCreateParty,
  onJoinParty,
  onStartMatch,
  onLeave,
  onClose,
}) => {
  const [joinCode, setJoinCode] = useState('');
  const [copied, setCopied] = useState(false);

  const isHost = Boolean(room && youId && room.hostId === youId);
  const activeRounds = room ? room.totalRounds : totalRounds;

  const handleCopy = async () => {
    if (!room) return;
    try {
      await navigator.clipboard.writeText(room.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 p-4">
      <div className="w-full max-w-2xl max-h-[92dvh] overflow-y-auto rounded-3xl bg-[#fff8e8] p-5 md:p-6 text-[#2c3442] shadow-2xl">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#2799d6] text-white flex items-center justify-center shadow">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-display text-3xl font-bold leading-none">Online Party</h2>
              <p className="text-xs font-bold text-[#6e7b8e] mt-1">
                {activeRounds}-round match · Empty slots fill with random AI animals
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close multiplayer lobby"
            onClick={room ? onLeave : onClose}
            className="w-9 h-9 rounded-full bg-[#e8dcc2] text-[#453a2a] hover:bg-[#dacba9] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Display Name & Rounds Control */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl bg-[#f4ebd4] p-3.5">
          <div>
            <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#6e6452] mb-1">
              Your Name
            </label>
            <input
              type="text"
              maxLength={16}
              value={displayName}
              onChange={(e) => onChangeName(e.target.value)}
              placeholder="Player name"
              className="w-full rounded-xl bg-white px-3 py-2 text-sm font-bold text-[#22354d] outline-none ring-2 ring-[#e0d2b0] focus:ring-[#2799d6]"
            />
          </div>

          <div>
            <span className="block text-[11px] font-extrabold uppercase tracking-wider text-[#6e6452] mb-1">
              Rounds Per Match (3–10)
            </span>
            <div className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-1.5 ring-2 ring-[#e0d2b0]">
              <button
                type="button"
                aria-label="Decrease lobby rounds"
                disabled={Boolean(room && !isHost) || activeRounds <= PHYSICS_CONFIG.minRounds}
                onClick={() => onChangeTotalRounds(Math.max(PHYSICS_CONFIG.minRounds, activeRounds - 1))}
                className="w-7 h-7 rounded-full bg-[#f4ebd4] hover:bg-[#e5d4ae] disabled:opacity-40 flex items-center justify-center cursor-pointer disabled:cursor-not-allowed"
              >
                <Minus className="w-4 h-4 text-[#4a3519]" />
              </button>
              <input
                type="range"
                aria-label="Lobby rounds per match"
                min={PHYSICS_CONFIG.minRounds}
                max={PHYSICS_CONFIG.maxRounds}
                step={1}
                disabled={Boolean(room && !isHost)}
                value={activeRounds}
                onChange={(e) => onChangeTotalRounds(Number(e.target.value))}
                className="flex-1 accent-[#ff6f4a] cursor-pointer disabled:cursor-default"
              />
              <button
                type="button"
                aria-label="Increase lobby rounds"
                disabled={Boolean(room && !isHost) || activeRounds >= PHYSICS_CONFIG.maxRounds}
                onClick={() => onChangeTotalRounds(Math.min(PHYSICS_CONFIG.maxRounds, activeRounds + 1))}
                className="w-7 h-7 rounded-full bg-[#f4ebd4] hover:bg-[#e5d4ae] disabled:opacity-40 flex items-center justify-center cursor-pointer disabled:cursor-not-allowed"
              >
                <Plus className="w-4 h-4 text-[#4a3519]" />
              </button>
              <span className="font-mono text-sm font-extrabold tabular-nums min-w-[2.4rem] text-center text-[#22354d]">
                {activeRounds}R
              </span>
            </div>
          </div>
        </div>

        {/* Golden 10-Animal Portrait Picker showing each joined player's badge */}
        <div className="mt-3 rounded-2xl bg-[linear-gradient(180deg,#f7c760_0%,#eb9e34_100%)] p-3 shadow-inner">
          <div className="flex items-center justify-between mb-1.5 px-1">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#543207]">
              Pick Your Animal ({CHARACTERS.length} Available)
            </span>
            {room && (
              <span className="text-[10px] font-bold text-[#543207]/85">
                Badges show joined players
              </span>
            )}
          </div>
          <div className="flex items-center gap-2.5 overflow-x-auto pb-1 px-1" style={{ scrollbarWidth: 'none' }}>
            {CHARACTERS.map((c) => {
              const isMine = c.id === selectedCharacter;
              const owners = room ? room.players.filter((p) => p.characterId === c.id) : [];
              const otherOwner = owners.find((p) => p.id !== youId);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onSelectCharacter(c.id)}
                  className="flex flex-col items-center gap-1 shrink-0 cursor-pointer group"
                >
                  <div
                    className={`relative w-12 h-12 rounded-full overflow-hidden transition-transform ${
                      isMine
                        ? 'ring-[4px] ring-[#fff4a8] shadow-[0_0_0_2px_#22354d] scale-105'
                        : 'ring-[3px] ring-[#fff4d4] group-hover:scale-105'
                    }`}
                  >
                    {CHARACTER_PORTRAITS[c.id]}
                  </div>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[9px] font-extrabold leading-none max-w-[56px] truncate ${
                      isMine
                        ? 'bg-[#22354d] text-[#ffe454]'
                        : otherOwner
                        ? 'bg-[#2799d6] text-white'
                        : 'bg-[#7d490c]/45 text-[#fffaf0]'
                    }`}
                  >
                    {isMine ? 'YOU' : otherOwner ? otherOwner.name.slice(0, 6) : c.name.split(' ').slice(-1)[0]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {errorMsg && (
          <div className="mt-3 rounded-xl bg-[#ffebe8] px-4 py-2 text-xs font-extrabold text-[#b8281c]">
            {errorMsg}
          </div>
        )}

        {!room ? (
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="rounded-2xl bg-[#eaf6ff] p-4 flex flex-col justify-between gap-4">
              <div>
                <h3 className="font-display text-xl font-bold text-[#184c73]">Create Party</h3>
                <p className="text-xs font-bold text-[#4a6f8c] mt-1">
                  Start a private room and share the code with friends.
                </p>
              </div>
              <button
                type="button"
                onClick={onCreateParty}
                className="w-full rounded-full bg-[#ff6f4a] px-5 py-3 font-display text-lg font-bold text-white shadow-[0_4px_0_#c24426] hover:bg-[#f25d37] cursor-pointer"
              >
                Create Party
              </button>
            </div>

            <div className="rounded-2xl bg-[#f4ebd4] p-4 flex flex-col justify-between gap-3">
              <div>
                <h3 className="font-display text-xl font-bold text-[#4a3519]">Join Party</h3>
                <p className="text-xs font-bold text-[#78613d] mt-1">
                  Enter a friend&apos;s private room code.
                </p>
                <input
                  type="text"
                  maxLength={6}
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="e.g. W7K9P"
                  className="mt-2 w-full rounded-xl bg-white px-3 py-2 text-center font-mono text-lg font-extrabold tracking-widest uppercase text-[#22354d] outline-none ring-2 ring-[#e0d2b0] focus:ring-[#2799d6]"
                />
              </div>
              <button
                type="button"
                disabled={joinCode.trim().length < 4}
                onClick={() => onJoinParty(joinCode.trim())}
                className="w-full rounded-full bg-[#2799d6] disabled:opacity-45 px-5 py-3 font-display text-lg font-bold text-white shadow-[0_4px_0_#1a6e9c] hover:bg-[#2088bf] cursor-pointer disabled:cursor-not-allowed"
              >
                Join Party
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-4 flex flex-col gap-3.5">
            {/* Room Code Banner */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#183a59] px-5 py-3 text-white">
              <div>
                <div className="text-[10px] font-extrabold uppercase tracking-widest text-[#9fd2fa]">
                  Private Party Code · {room.totalRounds} Rounds
                </div>
                <div className="font-mono text-3xl font-extrabold tracking-[0.22em] leading-none mt-0.5">
                  {room.code}
                </div>
              </div>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-2 rounded-full bg-[#ffe454] px-4 py-2 text-xs font-extrabold text-[#183a59] hover:bg-[#ffdc30] cursor-pointer"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Copied!' : 'Copy Code'}
              </button>
            </div>

            {/* Arena selector (host can change) */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#6e6452] mr-1">
                Arena:
              </span>
              {MAPS.map((m) => {
                const active = room.mapId === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    disabled={!isHost}
                    onClick={() => onSelectMap(m.id)}
                    className={`px-3 py-1 rounded-full text-xs font-extrabold transition-all ${
                      active
                        ? 'bg-[#2799d6] text-white shadow'
                        : 'bg-[#e8dcc2] text-[#4c3c27] disabled:opacity-60'
                    } ${isHost ? 'cursor-pointer' : 'cursor-default'}`}
                  >
                    {m.name}
                  </button>
                );
              })}
            </div>

            {/* 4-Slot Lobby List */}
            <div className="grid grid-cols-2 gap-2.5">
              {([1, 2, 3, 4] as const).map((slot) => {
                const p = room.players.find((pl) => pl.slot === slot);
                const isMe = p?.id === youId;
                return (
                  <div
                    key={slot}
                    className={`rounded-2xl px-3.5 py-2.5 flex items-center gap-2.5 ${
                      isMe
                        ? 'bg-[#fff0a8] ring-2 ring-[#e39a12]'
                        : p
                        ? 'bg-white shadow-sm'
                        : 'bg-[#f0e7d0] opacity-75'
                    }`}
                  >
                    {p && (
                      <div className="w-9 h-9 rounded-full overflow-hidden ring-2 ring-white shrink-0">
                        {CHARACTER_PORTRAITS[p.characterId]}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        {p?.isHost && <Crown className="w-3.5 h-3.5 text-[#e39a12] shrink-0" />}
                        <span className="text-sm font-extrabold truncate">
                          {p ? p.name : 'AI Bot Slot'}
                        </span>
                        {isMe && (
                          <span className="rounded bg-[#e39a12] px-1.5 py-0.5 text-[9px] font-extrabold text-white">
                            YOU
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] font-bold text-[#6e7b8e]">
                        {p ? p.characterId.toUpperCase() : `Slot ${slot} · Random Animal`}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={onLeave}
                className="inline-flex items-center gap-2 rounded-full bg-[#e8dcc2] px-5 py-2.5 text-sm font-extrabold text-[#4c3c27] hover:bg-[#dccba7] cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Leave
              </button>
              {isHost ? (
                <button
                  type="button"
                  onClick={onStartMatch}
                  className="inline-flex items-center gap-2 rounded-full bg-[#ff6f4a] px-7 py-3 font-display text-xl font-bold text-white shadow-[0_5px_0_#c24426] hover:bg-[#f25d37] cursor-pointer"
                >
                  <Play className="w-5 h-5 fill-current" />
                  Start Match
                </button>
              ) : (
                <div className="text-sm font-extrabold text-[#4a6f8c]">
                  Waiting for host to start...
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
