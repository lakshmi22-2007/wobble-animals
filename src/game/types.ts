export type CharacterId = 'corgi' | 'duck' | 'cat' | 'bunny';

export type GameMode = '1p' | '2p' | 'online';

export type MapId = 'toy_ring' | 'broken_arrow' | 'typhoon';

export type WeaponId = 'pan' | 'bomb' | 'hammer' | 'lollipop';

export type GamePhase = 'title' | 'countdown' | 'playing' | 'paused' | 'round_end' | 'gameover';

export type AiBehaviorState =
  | 'roam'
  | 'chase'
  | 'attack'
  | 'grab_throw'
  | 'recover'
  | 'avoid_edge'
  | 'flee_bomb';

export interface CharacterSpec {
  id: CharacterId;
  name: string;
  tagline: string;
  furHex: string;
  bellyHex: string;
  accentHex: string;
  ringColor: string;
  stageBgTop: string;
  stageBgBottom: string;
  mass: number;
  strength: number;
  speed: number;
}

export interface MapSpec {
  id: MapId;
  name: string;
  subtitle: string;
  shape: 'circle' | 'rect';
  radius: number;
  halfWidth: number;
  halfDepth: number;
  killY: number;
  frictionNormal: number;
  frictionIce: number;
  hazardLabel: string;
}

export interface WeaponSpec {
  id: WeaponId;
  name: string;
  role: string;
  damageMultiplier: number;
  knockback: number;
  reach: number;
  mass: number;
  staminaCost: number;
  kind: 'melee' | 'explosive';
  durability: number;
  accentHex: string;
}

export interface FighterInput {
  moveX: number;
  moveZ: number;
  jump: boolean;
  punch: boolean;
  dropkick: boolean;
  grab: boolean;
  sprint: boolean;
}

export interface FighterPhysicsState {
  id: number;
  name: string;
  characterId: CharacterId;
  isPlayer: boolean;
  isLocalPlayer: boolean;
  playerSlot: 1 | 2 | 3 | 4;
  ringColor: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  grounded: boolean;
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  exhausted: boolean;
  koTimer: number;
  balanceStrength: number;
  hitFlash: number;
  alive: boolean;
  heldWeaponId: WeaponId | null;
  grabbedFighterId: number | null;
  attackCooldown: number;
  dropkickTimer: number;
  punchAnim: number;
  grabAnim: number;
  aiState: AiBehaviorState;
  aiDecisionTimer: number;
  aiTargetId: number | null;
  aiRoamX: number;
  aiRoamZ: number;
  wobblePhase: number;
  wobbleAmp: number;
  roundsWon: number;
  kosDealt: number;
}

export interface ProjectedFighterHUD {
  id: number;
  name: string;
  badgeLabel: string | null;
  ringColor: string;
  screenX: number;
  screenY: number;
  visible: boolean;
  isPlayer: boolean;
  isLocalPlayer: boolean;
  playerSlot: 1 | 2 | 3 | 4;
  alive: boolean;
  hpRatio: number;
  staminaRatio: number;
  isKO: boolean;
  exhausted: boolean;
  heldWeapon: WeaponId | null;
}

export interface ScoreboardEntry {
  id: number;
  name: string;
  characterId: CharacterId;
  ringColor: string;
  roundsWon: number;
  kosDealt: number;
  alive: boolean;
  isPlayer: boolean;
  isLocalPlayer: boolean;
  playerSlot: 1 | 2 | 3 | 4;
}

export interface HudSnapshot {
  phase: GamePhase;
  mode: GameMode;
  mapId: MapId;
  roundNumber: number;
  totalRounds: number;
  countdownValue: number;
  timeRemaining: number;
  suddenDeath: boolean;
  shrinkRatio: number;
  hazardActive: boolean;
  hazardWarning: string;
  aliveCount: number;
  playerHp: number;
  playerMaxHp: number;
  playerStamina: number;
  playerExhausted: boolean;
  playerKO: boolean;
  playerWeapon: WeaponId | null;
  playerWeaponRole: string;
  playerGrabbing: boolean;
  player2Hp: number | null;
  player2Stamina: number | null;
  player2Weapon: WeaponId | null;
  roundWinnerName: string | null;
  roundWinnerCharacter: CharacterId | null;
  matchWinnerName: string | null;
  matchWinnerCharacter: CharacterId | null;
  scoreboard: ScoreboardEntry[];
  podium: ScoreboardEntry[];
  projectedFighters: ProjectedFighterHUD[];
  hitBanner: string | null;
}

export const CHARACTERS: CharacterSpec[] = [
  {
    id: 'corgi',
    name: 'CORGI',
    tagline: 'Golden & bouncy with floppy ears and a stubby wagging tail',
    furHex: '#f5a136',
    bellyHex: '#fff6e0',
    accentHex: '#e04231',
    ringColor: '#ffd447',
    stageBgTop: '#6ec7f7',
    stageBgBottom: '#3e9ce0',
    mass: 1.0,
    strength: 1.02,
    speed: 1.04,
  },
  {
    id: 'duck',
    name: 'DUCK',
    tagline: 'Sunny yellow troublemaker with tiny flapping wings',
    furHex: '#ffd83d',
    bellyHex: '#fff3a1',
    accentHex: '#f47b20',
    ringColor: '#6be3ff',
    stageBgTop: '#6ad1f0',
    stageBgBottom: '#38a6cf',
    mass: 0.94,
    strength: 0.98,
    speed: 1.08,
  },
  {
    id: 'cat',
    name: 'CAT',
    tagline: 'Mischievous calico-gray brawler with sharp ears & long tail',
    furHex: '#9da5b4',
    bellyHex: '#f5f2eb',
    accentHex: '#eb8d34',
    ringColor: '#ff7d6b',
    stageBgTop: '#7cbff5',
    stageBgBottom: '#4b92db',
    mass: 0.96,
    strength: 1.0,
    speed: 1.07,
  },
  {
    id: 'bunny',
    name: 'BUNNY',
    tagline: 'Pink & white hopper with tall ears and giant dropkicks',
    furHex: '#f59eb9',
    bellyHex: '#fff9fb',
    accentHex: '#e6638f',
    ringColor: '#9af274',
    stageBgTop: '#8ccbf7',
    stageBgBottom: '#579fe0',
    mass: 0.92,
    strength: 0.96,
    speed: 1.1,
  },
];

export const MAPS: MapSpec[] = [
  {
    id: 'toy_ring',
    name: 'Toy Ring',
    subtitle: 'Large Floating Wood Arena · Ice Patch, Crates & Bumpers',
    shape: 'circle',
    radius: 16.0, // ~1.86x larger than before!
    halfWidth: 16.0,
    halfDepth: 16.0,
    killY: -4.8,
    frictionNormal: 0.86,
    frictionIce: 0.14,
    hazardLabel: 'SUDDEN DEATH SHRINK',
  },
  {
    id: 'broken_arrow',
    name: 'Bomber Wing',
    subtitle: 'Wide Sky Wing · Crosswind & Ice',
    shape: 'rect',
    radius: 14.5,
    halfWidth: 14.5,
    halfDepth: 8.4,
    killY: -5.2,
    frictionNormal: 0.85,
    frictionIce: 0.16,
    hazardLabel: 'WING TILT & CROSSWIND',
  },
  {
    id: 'typhoon',
    name: 'Submarine Deck',
    subtitle: 'Big Ocean Hull · Steam & Waves',
    shape: 'rect',
    radius: 14.0,
    halfWidth: 14.0,
    halfDepth: 8.4,
    killY: -3.6,
    frictionNormal: 0.82,
    frictionIce: 0.18,
    hazardLabel: 'MISSILE STEAM BLAST',
  },
];

export const WEAPONS: WeaponSpec[] = [
  {
    id: 'pan',
    name: 'Frying Pan',
    role: 'High knockback clang',
    damageMultiplier: 1.7,
    knockback: 12.6,
    reach: 2.15,
    mass: 1.5,
    staminaCost: 14,
    kind: 'melee',
    durability: 6,
    accentHex: '#4f5a69',
  },
  {
    id: 'bomb',
    name: 'Bomb',
    role: 'Blinking fuse blast',
    damageMultiplier: 2.2,
    knockback: 15.8,
    reach: 5.0,
    mass: 1.4,
    staminaCost: 10,
    kind: 'explosive',
    durability: 1,
    accentHex: '#e03b2f',
  },
  {
    id: 'hammer',
    name: '1000T Hammer',
    role: 'Heavy slam KO',
    damageMultiplier: 2.0,
    knockback: 14.5,
    reach: 2.3,
    mass: 2.1,
    staminaCost: 22,
    kind: 'melee',
    durability: 4,
    accentHex: '#454857',
  },
  {
    id: 'lollipop',
    name: 'Lollipop',
    role: 'Big candy bonk',
    damageMultiplier: 1.45,
    knockback: 10.8,
    reach: 2.15,
    mass: 1.2,
    staminaCost: 14,
    kind: 'melee',
    durability: 6,
    accentHex: '#d92848',
  },
];

export const WEAPON_MAP: Record<WeaponId, WeaponSpec> = WEAPONS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<WeaponId, WeaponSpec>,
);

export const CHARACTER_MAP: Record<CharacterId, CharacterSpec> = CHARACTERS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<CharacterId, CharacterSpec>,
);

export const MAP_MAP: Record<MapId, MapSpec> = MAPS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<MapId, MapSpec>,
);

export const PHYSICS_CONFIG = {
  fixedDt: 1 / 60,
  gravity: -26.0,
  moveSpeed: 5.0, // Slower, deliberate, tactical wobbly pacing!
  sprintMultiplier: 1.24,
  jumpVelocity: 10.6,
  dropkickSpeed: 10.4,
  dropkickLift: 5.0,
  punchReach: 1.85,
  grabReach: 2.05,
  playerRadius: 0.72,
  totalRounds: 10, // Full 10-round match!
  roundDuration: 110,
  suddenDeathStart: 75, // Sudden Death starts shrinking after 75s!
  hitstopHeavySec: 0.055,
  baseKoThresholdSpeed: 6.2,
  koDurationSec: 2.5,
  punchKnockback: 7.4,
  heavyKnockback: 10.8,
  inputBufferSec: 0.14,
};
