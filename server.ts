import express from 'express';
import http from 'http';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const VALID_CHARACTERS = new Set([
  'dino',
  'corgi',
  'tiger',
  'cat',
  'otter',
  'moose',
  'duck',
  'croc',
  'bunny',
  'pig',
]);
const VALID_MAPS = new Set(['toy_ring', 'broken_arrow', 'typhoon', 'ruins']);
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const MAX_ROOMS = 100;
const MAX_PLAYERS = 4;
const MIN_ROUNDS = 3;
const MAX_ROUNDS = 10;
const DEFAULT_ROUNDS = 5;

type CharacterIdServer =
  | 'dino'
  | 'corgi'
  | 'tiger'
  | 'cat'
  | 'otter'
  | 'moose'
  | 'duck'
  | 'croc'
  | 'bunny'
  | 'pig';

interface LobbyPlayer {
  id: string;
  slot: 1 | 2 | 3 | 4;
  name: string;
  characterId: CharacterIdServer;
  isHost: boolean;
  ws: WebSocket;
}

interface RoomState {
  code: string;
  hostId: string;
  mapId: 'toy_ring' | 'broken_arrow' | 'typhoon' | 'ruins';
  totalRounds: number;
  status: 'lobby' | 'playing';
  players: LobbyPlayer[];
  createdAt: number;
}

const rooms = new Map<string, RoomState>();
const socketMeta = new WeakMap<WebSocket, { playerId: string; roomCode: string | null }>();

function sanitizeName(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.replace(/[\x00-\x1f\x7f<>]/g, '').trim().slice(0, 16);
  return cleaned.length > 0 ? cleaned : fallback;
}

function sanitizeRoomCode(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const code = raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  return code.length >= 4 && code.length <= 6 ? code : null;
}

function sanitizeTotalRounds(raw: unknown): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return DEFAULT_ROUNDS;
  return Math.max(MIN_ROUNDS, Math.min(MAX_ROUNDS, Math.round(n)));
}

function generateRoomCode(): string {
  for (let attempt = 0; attempt < 50; attempt++) {
    let code = '';
    for (let i = 0; i < 5; i++) {
      code += CODE_ALPHABET[crypto.randomInt(0, CODE_ALPHABET.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return crypto.randomBytes(3).toString('hex').toUpperCase().slice(0, 5);
}

function sendJson(ws: WebSocket, payload: Record<string, unknown>): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function serializeRoom(room: RoomState) {
  return {
    code: room.code,
    hostId: room.hostId,
    mapId: room.mapId,
    totalRounds: room.totalRounds,
    status: room.status,
    players: room.players.map((p) => ({
      id: p.id,
      slot: p.slot,
      name: p.name,
      characterId: p.characterId,
      isHost: p.id === room.hostId,
    })),
  };
}

function broadcastRoom(room: RoomState, payload: Record<string, unknown>, excludeId?: string): void {
  const encoded = JSON.stringify(payload);
  for (const p of room.players) {
    if (excludeId && p.id === excludeId) continue;
    if (p.ws.readyState === WebSocket.OPEN) {
      p.ws.send(encoded);
    }
  }
}

function assignFreeSlot(room: RoomState): 1 | 2 | 3 | 4 | null {
  const used = new Set(room.players.map((p) => p.slot));
  for (const slot of [1, 2, 3, 4] as const) {
    if (!used.has(slot)) return slot;
  }
  return null;
}

function leaveCurrentRoom(ws: WebSocket): void {
  const meta = socketMeta.get(ws);
  if (!meta || !meta.roomCode) return;
  const room = rooms.get(meta.roomCode);
  meta.roomCode = null;
  if (!room) return;

  const idx = room.players.findIndex((p) => p.id === meta.playerId);
  if (idx >= 0) {
    room.players.splice(idx, 1);
  }

  if (room.players.length === 0) {
    rooms.delete(room.code);
    return;
  }

  if (room.hostId === meta.playerId) {
    room.hostId = room.players[0].id;
    for (const p of room.players) {
      p.isHost = p.id === room.hostId;
    }
  }

  broadcastRoom(room, { type: 'room_update', room: serializeRoom(room) });
  broadcastRoom(room, { type: 'peer_left', playerId: meta.playerId });
}

function pruneIdleRooms(): void {
  const now = Date.now();
  for (const [code, room] of rooms.entries()) {
    // Drop disconnected sockets immediately
    for (let i = room.players.length - 1; i >= 0; i--) {
      if (room.players[i].ws.readyState !== WebSocket.OPEN && room.players[i].ws.readyState !== WebSocket.CONNECTING) {
        room.players.splice(i, 1);
      }
    }
    if (room.players.length === 0 || now - room.createdAt > 1000 * 60 * 60 * 6) {
      rooms.delete(code);
    } else if (!room.players.some((p) => p.id === room.hostId)) {
      room.hostId = room.players[0].id;
      for (const p of room.players) p.isHost = p.id === room.hostId;
      broadcastRoom(room, { type: 'room_update', room: serializeRoom(room) });
    }
  }
}

function isValidStateSyncPayload(raw: unknown): raw is Record<string, unknown> {
  if (!raw || typeof raw !== 'object') return false;
  const s = raw as Record<string, unknown>;
  if (!Array.isArray(s.fighters) || s.fighters.length > MAX_PLAYERS) return false;
  if (!Array.isArray(s.weapons) || s.weapons.length > 6) return false;
  return true;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, rooms: rooms.size });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const clientDist = path.resolve(__dirname);
    app.use(express.static(clientDist));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(clientDist, 'index.html'));
    });
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({
    server,
    path: '/ws',
    maxPayload: 32 * 1024,
  });

  const aliveSockets = new WeakMap<WebSocket, boolean>();
  const heartbeatInterval = setInterval(() => {
    for (const ws of wss.clients) {
      if (aliveSockets.get(ws) === false) {
        leaveCurrentRoom(ws);
        try {
          ws.terminate();
        } catch {
          // ignore
        }
        continue;
      }
      aliveSockets.set(ws, false);
      try {
        ws.ping();
      } catch {
        leaveCurrentRoom(ws);
      }
    }
    pruneIdleRooms();
  }, 30000);

  wss.on('close', () => {
    clearInterval(heartbeatInterval);
  });

  wss.on('connection', (ws) => {
    const playerId = crypto.randomUUID().slice(0, 12);
    aliveSockets.set(ws, true);
    socketMeta.set(ws, { playerId, roomCode: null });
    sendJson(ws, { type: 'welcome', playerId });

    ws.on('pong', () => {
      aliveSockets.set(ws, true);
    });

    ws.on('error', () => {
      leaveCurrentRoom(ws);
    });

    ws.on('message', (raw) => {
      try {
        const meta = socketMeta.get(ws);
        if (!meta) return;

        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(String(raw)) as Record<string, unknown>;
          if (!msg || typeof msg !== 'object') return;
        } catch {
          return;
        }

        const type = msg.type;
        if (typeof type !== 'string') return;

      if (type === 'create_room') {
        pruneIdleRooms();
        if (rooms.size >= MAX_ROOMS) {
          sendJson(ws, { type: 'error', message: 'Server is full of rooms right now. Try again shortly.' });
          return;
        }
        leaveCurrentRoom(ws);

        const code = generateRoomCode();
        const characterId = VALID_CHARACTERS.has(String(msg.characterId))
          ? (String(msg.characterId) as LobbyPlayer['characterId'])
          : 'corgi';
        const mapId = VALID_MAPS.has(String(msg.mapId))
          ? (String(msg.mapId) as RoomState['mapId'])
          : 'toy_ring';
        const name = sanitizeName(msg.name, 'Player 1');

        const totalRounds = sanitizeTotalRounds(msg.totalRounds);

        const room: RoomState = {
          code,
          hostId: playerId,
          mapId,
          totalRounds,
          status: 'lobby',
          players: [{ id: playerId, slot: 1, name, characterId, isHost: true, ws }],
          createdAt: Date.now(),
        };
        rooms.set(code, room);
        meta.roomCode = code;
        sendJson(ws, { type: 'room_joined', youId: playerId, room: serializeRoom(room) });
        return;
      }

      if (type === 'join_room') {
        const code = sanitizeRoomCode(msg.code);
        if (!code) {
          sendJson(ws, { type: 'error', message: 'Enter a valid 4-6 character party code.' });
          return;
        }
        const room = rooms.get(code);
        if (!room) {
          sendJson(ws, { type: 'error', message: `Party code "${code}" was not found.` });
          return;
        }
        if (room.players.length >= MAX_PLAYERS) {
          sendJson(ws, { type: 'error', message: 'This party is already full (4/4 players).' });
          return;
        }
        if (room.status === 'playing') {
          sendJson(ws, { type: 'error', message: 'That match has already started. Wait for the next lobby.' });
          return;
        }
        leaveCurrentRoom(ws);
        const slot = assignFreeSlot(room);
        if (!slot) {
          sendJson(ws, { type: 'error', message: 'No open slot in that party.' });
          return;
        }

        const characterId = VALID_CHARACTERS.has(String(msg.characterId))
          ? (String(msg.characterId) as LobbyPlayer['characterId'])
          : 'duck';
        const name = sanitizeName(msg.name, `Player ${slot}`);

        room.players.push({ id: playerId, slot, name, characterId, isHost: false, ws });
        meta.roomCode = code;
        sendJson(ws, { type: 'room_joined', youId: playerId, room: serializeRoom(room) });
        broadcastRoom(room, { type: 'room_update', room: serializeRoom(room) }, playerId);
        return;
      }

      if (type === 'leave_room') {
        leaveCurrentRoom(ws);
        return;
      }

      const room = meta.roomCode ? rooms.get(meta.roomCode) : null;
      if (!room) return;
      const member = room.players.find((p) => p.id === meta.playerId);
      if (!member) return;

      if (type === 'update_profile') {
        if (typeof msg.name === 'string') {
          member.name = sanitizeName(msg.name, member.name);
        }
        if (VALID_CHARACTERS.has(String(msg.characterId))) {
          member.characterId = String(msg.characterId) as LobbyPlayer['characterId'];
        }
        broadcastRoom(room, { type: 'room_update', room: serializeRoom(room) });
        return;
      }

      if (type === 'set_map' && VALID_MAPS.has(String(msg.mapId))) {
        if (room.hostId !== playerId) {
          sendJson(ws, { type: 'error', message: 'Only the party host can change the arena.' });
          return;
        }
        room.mapId = String(msg.mapId) as RoomState['mapId'];
        broadcastRoom(room, { type: 'room_update', room: serializeRoom(room) });
        return;
      }

      if (type === 'set_rounds') {
        if (room.hostId !== playerId) {
          sendJson(ws, { type: 'error', message: 'Only the party host can change the round count.' });
          return;
        }
        room.totalRounds = sanitizeTotalRounds(msg.totalRounds);
        broadcastRoom(room, { type: 'room_update', room: serializeRoom(room) });
        return;
      }

      if (type === 'start_match') {
        if (room.hostId !== playerId) {
          sendJson(ws, { type: 'error', message: 'Only the party host can start the match.' });
          return;
        }
        room.status = 'playing';
        broadcastRoom(room, { type: 'match_started', room: serializeRoom(room) });
        return;
      }

      if (type === 'return_lobby' && room.hostId === playerId) {
        room.status = 'lobby';
        broadcastRoom(room, { type: 'room_update', room: serializeRoom(room) });
        return;
      }

      if (type === 'client_input' && room.status === 'playing' && msg.input && typeof msg.input === 'object') {
        const host = room.players.find((p) => p.id === room.hostId);
        if (host && host.id !== playerId) {
          const rawIn = msg.input as Record<string, unknown>;
          const clampAxis = (v: unknown) => {
            const n = Number(v);
            return Number.isFinite(n) ? Math.max(-1, Math.min(1, n)) : 0;
          };
          sendJson(host.ws, {
            type: 'remote_input',
            playerId,
            slot: member.slot,
            input: {
              moveX: clampAxis(rawIn.moveX),
              moveZ: clampAxis(rawIn.moveZ),
              jump: Boolean(rawIn.jump),
              punch: Boolean(rawIn.punch),
              dropkick: Boolean(rawIn.dropkick),
              grab: Boolean(rawIn.grab),
              sprint: Boolean(rawIn.sprint),
            },
          });
        }
        return;
      }

      if (type === 'state_sync' && room.hostId === playerId && room.status === 'playing' && isValidStateSyncPayload(msg.state)) {
        broadcastRoom(room, { type: 'state_sync', state: msg.state }, playerId);
        return;
      }

      if (type === 'sfx_event' && room.hostId === playerId && room.status === 'playing' && typeof msg.event === 'string') {
        const event = msg.event.slice(0, 32);
        broadcastRoom(room, { type: 'sfx_event', event }, playerId);
        return;
      }
      } catch {
        // Never allow a single malformed packet or disconnected peer to crash the server
      }
    });

    ws.on('close', () => {
      leaveCurrentRoom(ws);
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Wobble Animals server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
