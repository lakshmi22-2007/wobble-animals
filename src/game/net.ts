import type { CharacterId, FighterInput, GamePhase, MapId, WeaponId } from './types';

export interface OnlinePlayerInfo {
  id: string;
  slot: 1 | 2 | 3 | 4;
  name: string;
  characterId: CharacterId;
  isHost: boolean;
}

export interface OnlineRoomInfo {
  code: string;
  hostId: string;
  mapId: MapId;
  totalRounds: number;
  status: 'lobby' | 'playing';
  players: OnlinePlayerInfo[];
}

export interface SyncedFighterState {
  id: number;
  slot: 1 | 2 | 3 | 4;
  x: number;
  y: number;
  z: number;
  ry: number;
  vx: number;
  vy: number;
  vz: number;
  state: 'idle' | 'ko' | 'dropkick' | 'out';
  stamina: number;
  hp: number;
  w?: WeaponId | null;
  g?: number | null;
  pa?: number;
  ga?: number;
  hf?: number;
  wp?: number;
  wa?: number;
  ex?: boolean;
  rw?: number;
  kd?: number;
}

export interface SyncedWeaponState {
  id: number;
  weaponId: WeaponId;
  x: number;
  y: number;
  z: number;
  rotY: number;
  fuseTimer: number;
  fallingWithChute: boolean;
}

export interface SyncedMatchState {
  phase: GamePhase;
  mapId: MapId;
  roundNumber: number;
  totalRounds: number;
  countdownTimer: number;
  roundElapsed: number;
  shrinkRatio: number;
  hazardActive: boolean;
  hazardWarning: string;
  hitBanner: string | null;
  roundWinnerName: string | null;
  roundWinnerCharacter: CharacterId | null;
  matchWinnerName: string | null;
  matchWinnerCharacter: CharacterId | null;
  fighters: SyncedFighterState[];
  weapons: SyncedWeaponState[];
}

export interface NetCallbacks {
  onWelcome?: (playerId: string) => void;
  onRoomJoined?: (youId: string, room: OnlineRoomInfo) => void;
  onRoomUpdate?: (room: OnlineRoomInfo) => void;
  onMatchStarted?: (room: OnlineRoomInfo) => void;
  onRemoteInput?: (slot: 1 | 2 | 3 | 4, input: FighterInput) => void;
  onStateSync?: (state: SyncedMatchState) => void;
  onSfxEvent?: (event: string) => void;
  onPeerLeft?: (playerId: string) => void;
  onError?: (message: string) => void;
  onClose?: () => void;
}

/**
 * Lightweight WebSocket party client connecting to the same-origin /ws endpoint.
 */
export class PartyNetClient {
  private ws: WebSocket | null = null;
  private callbacks: NetCallbacks;
  public connected = false;
  public playerId: string | null = null;
  private pendingQueue: Array<Record<string, unknown>> = [];

  constructor(callbacks: NetCallbacks) {
    this.callbacks = callbacks;
  }

  public setCallbacks(callbacks: NetCallbacks): void {
    this.callbacks = callbacks;
  }

  public connect(): void {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${window.location.host}/ws`;
    const ws = new WebSocket(url);
    this.ws = ws;

    ws.onopen = () => {
      this.connected = true;
      while (this.pendingQueue.length > 0) {
        const msg = this.pendingQueue.shift()!;
        ws.send(JSON.stringify(msg));
      }
    };

    ws.onmessage = (ev) => {
      let data: Record<string, unknown>;
      try {
        data = JSON.parse(String(ev.data)) as Record<string, unknown>;
      } catch {
        return;
      }
      switch (data.type) {
        case 'welcome':
          this.playerId = String(data.playerId);
          this.callbacks.onWelcome?.(this.playerId);
          break;
        case 'room_joined':
          this.playerId = String(data.youId);
          this.callbacks.onRoomJoined?.(this.playerId, data.room as OnlineRoomInfo);
          break;
        case 'room_update':
          this.callbacks.onRoomUpdate?.(data.room as OnlineRoomInfo);
          break;
        case 'match_started':
          this.callbacks.onMatchStarted?.(data.room as OnlineRoomInfo);
          break;
        case 'remote_input':
          this.callbacks.onRemoteInput?.(data.slot as 1 | 2 | 3 | 4, data.input as FighterInput);
          break;
        case 'state_sync':
          this.callbacks.onStateSync?.(data.state as SyncedMatchState);
          break;
        case 'sfx_event':
          this.callbacks.onSfxEvent?.(String(data.event));
          break;
        case 'peer_left':
          this.callbacks.onPeerLeft?.(String(data.playerId));
          break;
        case 'error':
          this.callbacks.onError?.(String(data.message ?? 'Connection error.'));
          break;
      }
    };

    ws.onclose = () => {
      if (this.ws !== ws) return;
      this.connected = false;
      this.ws = null;
      this.callbacks.onClose?.();
    };

    ws.onerror = () => {
      if (this.ws !== ws) return;
      this.callbacks.onError?.('Unable to connect to party server. Check your connection.');
    };
  }

  public send(payload: Record<string, unknown>): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
      return;
    }
    this.pendingQueue.push(payload);
    this.connect();
  }

  public createRoom(name: string, characterId: CharacterId, mapId: MapId, totalRounds: number): void {
    this.send({ type: 'create_room', name, characterId, mapId, totalRounds });
  }

  public joinRoom(code: string, name: string, characterId: CharacterId): void {
    this.send({ type: 'join_room', code, name, characterId });
  }

  public updateProfile(name: string, characterId: CharacterId): void {
    this.send({ type: 'update_profile', name, characterId });
  }

  public setMap(mapId: MapId): void {
    this.send({ type: 'set_map', mapId });
  }

  public setTotalRounds(totalRounds: number): void {
    this.send({ type: 'set_rounds', totalRounds });
  }

  public startMatch(): void {
    this.send({ type: 'start_match' });
  }

  public leaveRoom(): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'leave_room' }));
    }
  }

  public sendInput(input: FighterInput): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'client_input', input }));
    }
  }

  public sendStateSync(state: SyncedMatchState): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'state_sync', state }));
    }
  }

  public sendSfxEvent(event: string): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'sfx_event', event }));
    }
  }

  public disconnect(): void {
    this.pendingQueue = [];
    if (this.ws) {
      const old = this.ws;
      this.ws = null;
      old.onopen = null;
      old.onmessage = null;
      old.onclose = null;
      old.onerror = null;
      try {
        old.close();
      } catch {
        // ignore close errors
      }
    }
    this.connected = false;
  }
}
