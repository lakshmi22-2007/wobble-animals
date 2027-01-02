import React, { useEffect, useRef, useState } from 'react';
import { WobbleAnimalsEngine } from './game/engine';
import {
  type CharacterId,
  type GameMode,
  type HudSnapshot,
  type MapId,
  PHYSICS_CONFIG,
} from './game/types';
import { clampTotalRounds } from './game/rules';
import { type AudioSettings, loadAudioSettings, saveAudioSettings } from './game/audioConfig';
import { type ControlConfig, loadControls } from './game/controls';
import { type OnlineRoomInfo, PartyNetClient } from './game/net';
import { TitleShowcase } from './components/TitleShowcase';
import { GameHUD } from './components/GameHUD';
import { GameModals } from './components/GameModals';
import { ControlsModal } from './components/ControlsModal';
import { MultiplayerLobby } from './components/MultiplayerLobby';

const DISPLAY_NAME_KEY = 'wobble_animals_name_v1';
const TOTAL_ROUNDS_KEY = 'wobble_animals_rounds_v1';

function loadTotalRounds(): number {
  if (typeof window === 'undefined') return PHYSICS_CONFIG.totalRounds;
  try {
    const saved = window.localStorage.getItem(TOTAL_ROUNDS_KEY);
    if (saved !== null) return clampTotalRounds(Number(saved));
  } catch {
    // ignore storage errors
  }
  return PHYSICS_CONFIG.totalRounds;
}

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  mode: '1p',
  mapId: 'toy_ring',
  roundNumber: 1,
  totalRounds: PHYSICS_CONFIG.totalRounds,
  countdownValue: 3,
  timeRemaining: PHYSICS_CONFIG.roundDuration,
  suddenDeath: false,
  shrinkRatio: 0,
  hazardActive: false,
  hazardWarning: '',
  aliveCount: 4,
  playerHp: 100,
  playerMaxHp: 100,
  playerStamina: 100,
  playerExhausted: false,
  playerKO: false,
  playerWeapon: null,
  playerWeaponRole: 'Fists · Punch / Grab',
  playerGrabbing: false,
  player2Hp: null,
  player2Stamina: null,
  player2Weapon: null,
  roundWinnerName: null,
  roundWinnerCharacter: null,
  matchWinnerName: null,
  matchWinnerCharacter: null,
  scoreboard: [],
  podium: [],
  projectedFighters: [],
  hitBanner: null,
};

function loadDisplayName(): string {
  if (typeof window === 'undefined') return 'Player';
  try {
    const saved = window.localStorage.getItem(DISPLAY_NAME_KEY);
    if (saved && saved.trim().length > 0) return saved.trim().slice(0, 16);
  } catch {
    // ignore storage errors
  }
  return 'Player';
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<WobbleAnimalsEngine | null>(null);
  const netRef = useRef<PartyNetClient | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [selectedCharacter, setSelectedCharacter] = useState<CharacterId>('corgi');
  const [selectedMode, setSelectedMode] = useState<GameMode>('1p');
  const [selectedMap, setSelectedMap] = useState<MapId>('toy_ring');
  const [totalRounds, setTotalRounds] = useState<number>(() => loadTotalRounds());
  const [audioSettings, setAudioSettings] = useState<AudioSettings>(() => loadAudioSettings());

  const [controls, setControls] = useState<ControlConfig>(() => loadControls());
  const [showControls, setShowControls] = useState(false);
  const [showMultiplayer, setShowMultiplayer] = useState(false);

  const [displayName, setDisplayName] = useState<string>(() => loadDisplayName());
  const [onlineRoom, setOnlineRoom] = useState<OnlineRoomInfo | null>(null);
  const [onlineYouId, setOnlineYouId] = useState<string | null>(null);
  const [netError, setNetError] = useState<string | null>(null);

  const selectedCharRef = useRef(selectedCharacter);
  const selectedModeRef = useRef(selectedMode);
  const selectedMapRef = useRef(selectedMap);
  const totalRoundsRef = useRef(totalRounds);
  const controlsRef = useRef(controls);
  const onlineYouIdRef = useRef(onlineYouId);
  const showModalRef = useRef(false);
  const hudPhaseRef = useRef(hud.phase);

  selectedCharRef.current = selectedCharacter;
  selectedModeRef.current = selectedMode;
  selectedMapRef.current = selectedMap;
  totalRoundsRef.current = totalRounds;
  controlsRef.current = controls;
  onlineYouIdRef.current = onlineYouId;
  showModalRef.current = showControls || showMultiplayer;
  hudPhaseRef.current = hud.phase;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new WobbleAnimalsEngine(container, (snapshot) => {
      setHud(snapshot);
    });
    engine.setControls(controlsRef.current);
    engine.setTotalRounds(totalRoundsRef.current);
    engine.setAudioSettings(loadAudioSettings());
    engine.onAudioSettingsChange = (next) => {
      setAudioSettings(next);
    };
    engineRef.current = engine;

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      engine.startMatch(
        selectedCharRef.current,
        selectedMapRef.current,
        selectedModeRef.current,
        totalRoundsRef.current,
      );
    }

    return () => {
      if (netRef.current) {
        netRef.current.setCallbacks({});
        netRef.current.disconnect();
        netRef.current = null;
      }
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Suspend gameplay keyboard listeners when Controls or Multiplayer modal is open
  useEffect(() => {
    engineRef.current?.setInputSuspended(showControls || showMultiplayer);
  }, [showControls, showMultiplayer]);

  // Title Screen Enter/Space quick start (suppressed while modals are open)
  useEffect(() => {
    if (hud.phase !== 'title') return;
    const onKey = (e: KeyboardEvent) => {
      if (showModalRef.current) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        engineRef.current?.startMatch(
          selectedCharRef.current,
          selectedMapRef.current,
          selectedModeRef.current,
          totalRoundsRef.current,
        );
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hud.phase]);

  const ensureNetClient = (): PartyNetClient => {
    if (netRef.current) return netRef.current;
    const client = new PartyNetClient({
      onWelcome: (playerId) => {
        setOnlineYouId(playerId);
        onlineYouIdRef.current = playerId;
      },
      onRoomJoined: (youId, room) => {
        setOnlineYouId(youId);
        onlineYouIdRef.current = youId;
        setOnlineRoom(room);
        setTotalRounds(clampTotalRounds(room.totalRounds));
        engineRef.current?.setTotalRounds(room.totalRounds);
        setNetError(null);
      },
      onRoomUpdate: (room) => {
        setOnlineRoom(room);
        setTotalRounds(clampTotalRounds(room.totalRounds));
        engineRef.current?.setTotalRounds(room.totalRounds);
      },
      onMatchStarted: (room) => {
        setOnlineRoom(room);
        setShowMultiplayer(false);
        setShowControls(false);
        setNetError(null);
        setSelectedMode('online');
        const youId = onlineYouIdRef.current ?? netRef.current?.playerId;
        if (youId && engineRef.current && netRef.current) {
          engineRef.current.startOnlineMatch(room, youId, netRef.current);
        }
      },
      onRemoteInput: (slot, input) => {
        engineRef.current?.applyRemoteInput(slot, input);
      },
      onStateSync: (state) => {
        engineRef.current?.applySyncedState(state);
      },
      onSfxEvent: (event) => {
        engineRef.current?.playSyncedSfx(event);
      },
      onPeerLeft: (playerId) => {
        engineRef.current?.handlePeerLeft(playerId);
      },
      onError: (message) => {
        setNetError(message);
      },
      onClose: () => {
        setOnlineRoom(null);
        if (selectedModeRef.current === 'online' || hudPhaseRef.current !== 'title') {
          setNetError('Connection lost — Returning to Lobby');
          setSelectedMode('1p');
          setShowMultiplayer(true);
          engineRef.current?.returnToTitle();
        }
      },
    });
    netRef.current = client;
    client.connect();
    return client;
  };

  const handleControlsChange = (next: ControlConfig) => {
    setControls(next);
    engineRef.current?.setControls(next);
  };

  const handleSelectCharacter = (id: CharacterId) => {
    setSelectedCharacter(id);
    engineRef.current?.setSelectedCharacter(id);
    if (onlineRoom && netRef.current) {
      netRef.current.updateProfile(displayName.trim() || 'Player', id);
    }
  };

  const handleChangeDisplayName = (name: string) => {
    const clean = name.slice(0, 16);
    setDisplayName(clean);
    try {
      window.localStorage.setItem(DISPLAY_NAME_KEY, clean);
    } catch {
      // ignore storage errors
    }
    if (onlineRoom && netRef.current && clean.trim().length > 0) {
      netRef.current.updateProfile(clean.trim(), selectedCharacter);
    }
  };

  const handleSelectMode = (mode: GameMode) => {
    setSelectedMode(mode);
    engineRef.current?.setMode(mode);
  };

  const handleSelectMap = (id: MapId) => {
    setSelectedMap(id);
    engineRef.current?.setMap(id);
    if (onlineRoom && netRef.current && onlineYouId && onlineRoom.hostId === onlineYouId) {
      netRef.current.setMap(id);
    }
  };

  const handleChangeTotalRounds = (nextRounds: number) => {
    const clean = clampTotalRounds(nextRounds);
    setTotalRounds(clean);
    engineRef.current?.setTotalRounds(clean);
    try {
      window.localStorage.setItem(TOTAL_ROUNDS_KEY, String(clean));
    } catch {
      // ignore storage errors
    }
    if (onlineRoom && netRef.current && onlineYouId && onlineRoom.hostId === onlineYouId) {
      netRef.current.setTotalRounds(clean);
    }
  };

  const handleStart = () => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    const localMode: GameMode = selectedMode === 'online' ? '1p' : selectedMode;
    setSelectedMode(localMode);
    engineRef.current?.startMatch(selectedCharacter, selectedMap, localMode, totalRounds);
  };

  const handlePlayAgain = () => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    if (hud.mode === 'online' && onlineRoom && netRef.current) {
      if (onlineYouId && onlineRoom.hostId === onlineYouId) {
        netRef.current.startMatch();
      }
      return;
    }
    handleStart();
  };

  const handleLeaveOnline = () => {
    netRef.current?.leaveRoom();
    setOnlineRoom(null);
    setNetError(null);
    setSelectedMode('1p');
    engineRef.current?.returnToTitle();
  };

  const handleChangeAudioSettings = (next: AudioSettings, preview = false) => {
    setAudioSettings(next);
    saveAudioSettings(next);
    engineRef.current?.unlockAudio();
    engineRef.current?.setAudioSettings(next);
    if (preview) {
      engineRef.current?.previewAudioPreset();
    }
  };

  const handleOpenMultiplayer = () => {
    setNetError(null);
    setShowMultiplayer(true);
    ensureNetClient();
  };

  const handleCreateParty = () => {
    setNetError(null);
    const client = ensureNetClient();
    client.createRoom(displayName.trim() || 'Player', selectedCharacter, selectedMap, totalRounds);
  };

  const handleJoinParty = (code: string) => {
    setNetError(null);
    const client = ensureNetClient();
    client.joinRoom(code.trim().toUpperCase(), displayName.trim() || 'Player', selectedCharacter);
  };

  const handleStartOnlineMatch = () => {
    setNetError(null);
    netRef.current?.startMatch();
  };

  const isOnlineHost = Boolean(onlineRoom && onlineYouId && onlineRoom.hostId === onlineYouId);

  return (
    <main className="relative w-screen h-[100dvh] overflow-hidden">
      <div ref={mountRef} data-testid="game-canvas" className="w-full h-full" />

      {hud.phase === 'title' && (
        <TitleShowcase
          selectedCharacter={selectedCharacter}
          selectedMode={selectedMode === 'online' ? '1p' : selectedMode}
          selectedMap={selectedMap}
          totalRounds={totalRounds}
          controls={controls}
          onSelectCharacter={handleSelectCharacter}
          onSelectMode={handleSelectMode}
          onSelectMap={handleSelectMap}
          onChangeTotalRounds={handleChangeTotalRounds}
          onOpenControls={() => setShowControls(true)}
          onOpenMultiplayer={handleOpenMultiplayer}
          onStart={handleStart}
        />
      )}

      {(hud.phase === 'countdown' || hud.phase === 'playing' || hud.phase === 'paused') && (
        <GameHUD
          hud={hud}
          audioSettings={audioSettings}
          controls={controls}
          onChangeAudioSettings={handleChangeAudioSettings}
          onTogglePause={() => engineRef.current?.togglePause()}
          onRestart={() => engineRef.current?.restartRound()}
          onLeaveOnline={handleLeaveOnline}
        />
      )}

      <GameModals
        hud={hud}
        isOnlineHost={isOnlineHost}
        audioSettings={audioSettings}
        onChangeAudioSettings={handleChangeAudioSettings}
        onResume={() => engineRef.current?.togglePause()}
        onRestart={() => engineRef.current?.restartRound()}
        onOpenControls={() => setShowControls(true)}
        onPlayAgain={handlePlayAgain}
        onReturnTitle={() => {
          if (hud.mode === 'online') {
            handleLeaveOnline();
          } else {
            engineRef.current?.returnToTitle();
          }
        }}
      />

      {showControls && (
        <ControlsModal
          controls={controls}
          onChange={handleControlsChange}
          onClose={() => setShowControls(false)}
        />
      )}

      {showMultiplayer && (
        <MultiplayerLobby
          room={onlineRoom}
          youId={onlineYouId}
          displayName={displayName}
          selectedCharacter={selectedCharacter}
          selectedMap={selectedMap}
          totalRounds={totalRounds}
          errorMsg={netError}
          onChangeName={handleChangeDisplayName}
          onSelectCharacter={handleSelectCharacter}
          onSelectMap={handleSelectMap}
          onChangeTotalRounds={handleChangeTotalRounds}
          onCreateParty={handleCreateParty}
          onJoinParty={handleJoinParty}
          onStartMatch={handleStartOnlineMatch}
          onLeave={handleLeaveOnline}
          onClose={() => {
            setShowMultiplayer(false);
            setNetError(null);
          }}
        />
      )}
    </main>
  );
}
