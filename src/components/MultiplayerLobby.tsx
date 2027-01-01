import React, { useState } from 'react';
import { Check, Copy, Crown, LogOut, Play, Users, X } from 'lucide-react';
import { CHARACTERS, type CharacterId, MAPS, type MapId } from '../game/types';
import type { OnlineRoomInfo } from '../game/net';

interface MultiplayerLobbyProps {
  room: OnlineRoomInfo | null;
  youId: string | null;
  displayName: string;
  selectedCharacter: CharacterId;
  selectedMap: MapId;
  errorMsg: string | null;
  onChangeName: (name: string) => void;
  onSelectCharacter: (id: CharacterId) => void;
  onSelectMap: (id: MapId) => void;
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
  errorMsg,
  onChangeName,
  onSelectCharacter,
  onSelectMap,
  onCreateParty,
  onJoinParty,
  onStartMatch,
  onLeave,
  onClose,
}) => {
  const [joinCode, setJoinCode] = useState('');
  const [copied, setCopied] = useState(false);

  const isHost = Boolean(room && youId && room.hostId === youId);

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
      <div className="w-full max-w-xl max-h-[90dvh] overflow-y-auto rounded-3xl bg-[#fff8e8] p-6 md:p-7 text-[#2c3442] shadow-2xl">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#2799d6] text-white flex items-center justify-center shadow">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-display text-3xl font-bold leading-none">Online Party</h2>
              <p className="text-xs font-bold text-[#6e7b8e] mt-1">
                10-round match with friends · Empty slots fill with AI bots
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

        {/* Display Name & Animal Picker */}
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl bg-[#f4ebd4] p-4">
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
              Your Animal
            </span>
            <div className="flex gap-1.5">
              {CHARACTERS.map((c) => {
                const active = c.id === selectedCharacter;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onSelectCharacter(c.id)}
                    className={`flex-1 rounded-xl px-2 py-2 text-xs font-extrabold transition-all cursor-pointer ${
                      active
                        ? 'bg-[#ffe454] text-[#22354d] ring-2 ring-[#e39a12]'
                        : 'bg-white/80 text-[#596475] hover:bg-white'
                    }`}
                  >
                    {c.name.slice(0, 5)}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {errorMsg && (
          <div className="mt-3 rounded-xl bg-[#ffebe8] px-4 py-2 text-xs font-extrabold text-[#b8281c]">
            {errorMsg}
          </div>
        )}

        {!room ? (
          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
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
          <div className="mt-5 flex flex-col gap-4">
            {/* Room Code Banner */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#183a59] px-5 py-3 text-white">
              <div>
                <div className="text-[10px] font-extrabold uppercase tracking-widest text-[#9fd2fa]">
                  Private Party Code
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
                    className={`rounded-2xl px-4 py-3 flex items-center justify-between ${
                      isMe
                        ? 'bg-[#fff0a8] ring-2 ring-[#e39a12]'
                        : p
                        ? 'bg-white shadow-sm'
                        : 'bg-[#f0e7d0] opacity-70'
                    }`}
                  >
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
                        {p ? p.characterId.toUpperCase() : `Slot ${slot} · Auto-filled`}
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
