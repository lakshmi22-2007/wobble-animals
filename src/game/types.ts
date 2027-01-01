export type CharacterId =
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

export type GameMode = '1p' | '2p' | 'online';

export type MapId = 'toy_ring' | 'broken_arrow' | 'typhoon' | 'ruins';

export type WeaponId =
  | 'pan'
  | 'bomb'
  | 'hammer'
  | 'lollipop'
  | 'shovel'
  | 'racket'
  | 'plunger'
  | 'taser'
  | 'nunchucks'
  | 'boomerang'
  | 'bat'
  | 'crossbow';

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
  kind: 'melee' | 'explosive' | 'ranged';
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
    id: 'dino',
    name: 'GREEN DINO',
    tagline: 'Sleepy-eyed dino with a spiky back ridge and stubby teeth',
    furHex: '#8ed14b',
    bellyHex: '#e6f5c9',
    accentHex: '#63a82c',
    ringColor: '#8ef264',
    stageBgTop: '#f8cc6b',
    stageBgBottom: '#efa23b',
    mass: 1.04,
    strength: 1.03,
    speed: 0.99,
  },
  {
    id: 'corgi',
    name: 'CORGI',
    tagline: 'Royal golden pup with pointy ears and a gold medal collar',
    furHex: '#f5a136',
    bellyHex: '#fff6e0',
    accentHex: '#d93829',
    ringColor: '#ffd447',
    stageBgTop: '#f7c15a',
    stageBgBottom: '#ec9c35',
    mass: 1.0,
    strength: 1.02,
    speed: 1.04,
  },
  {
    id: 'tiger',
    name: 'TIGER',
    tagline: 'Striped plush powerhouse with round ears and big energy',
    furHex: '#ef8c2e',
    bellyHex: '#fff3df',
    accentHex: '#4f2c14',
    ringColor: '#ff9642',
    stageBgTop: '#f8c35f',
    stageBgBottom: '#e99636',
    mass: 1.05,
    strength: 1.06,
    speed: 1.01,
  },
  {
    id: 'cat',
    name: 'ORANGE CAT',
    tagline: 'Warm ginger tabby wearing a red collar and shiny bell',
    furHex: '#f39c44',
    bellyHex: '#fff4df',
    accentHex: '#d9362b',
    ringColor: '#ff7d6b',
    stageBgTop: '#f8c868',
    stageBgBottom: '#ee9d38',
    mass: 0.95,
    strength: 0.99,
    speed: 1.07,
  },
  {
    id: 'otter',
    name: 'OTTER',
    tagline: 'Smooth tan river buddy with a big glossy oval nose',
    furHex: '#b39578',
    bellyHex: '#efe2cb',
    accentHex: '#33241a',
    ringColor: '#6be3ff',
    stageBgTop: '#f5c76e',
    stageBgBottom: '#e7a042',
    mass: 0.94,
    strength: 0.98,
    speed: 1.06,
  },
  {
    id: 'moose',
    name: 'MOOSE',
    tagline: 'Broad-antlered friend sporting a cozy red winter scarf',
    furHex: '#8d6852',
    bellyHex: '#c9a993',
    accentHex: '#d6332f',
    ringColor: '#c98aff',
    stageBgTop: '#f3be65',
    stageBgBottom: '#e39638',
    mass: 1.1,
    strength: 1.08,
    speed: 0.97,
  },
  {
    id: 'duck',
    name: 'WHITE DUCK',
    tagline: 'Goofy-eyed duck with a big orange bill and black head tufts',
    furHex: '#f7f9fc',
    bellyHex: '#eef2f7',
    accentHex: '#f7ad3b',
    ringColor: '#56d8ff',
    stageBgTop: '#f8ce72',
    stageBgBottom: '#eda443',
    mass: 0.92,
    strength: 0.96,
    speed: 1.08,
  },
  {
    id: 'croc',
    name: 'COOL CROC',
    tagline: 'Sunglasses-wearing croc flexing a chunky gold chain',
    furHex: '#7ac942',
    bellyHex: '#daf28d',
    accentHex: '#1f2329',
    ringColor: '#67f0a6',
    stageBgTop: '#f6c864',
    stageBgBottom: '#e89d39',
    mass: 1.06,
    strength: 1.06,
    speed: 1.0,
  },
  {
    id: 'bunny',
    name: 'WHITE BUNNY',
    tagline: 'Fluffy hopper with chubby cheeks and tall pink-lined ears',
    furHex: '#e6eaef',
    bellyHex: '#ffffff',
    accentHex: '#f4a4be',
    ringColor: '#a6f073',
    stageBgTop: '#f8cc70',
    stageBgBottom: '#eda140',
    mass: 0.91,
    strength: 0.95,
    speed: 1.1,
  },
  {
    id: 'pig',
    name: 'PUNK PIG',
    tagline: 'Soft pink rebel with a mohawk crest and skull bandana',
    furHex: '#f5a8a8',
    bellyHex: '#ffd7d7',
    accentHex: '#d94862',
    ringColor: '#ff7ec3',
    stageBgTop: '#f6bf66',
    stageBgBottom: '#ea943f',
    mass: 1.02,
    strength: 1.02,
    speed: 1.02,
  },
];

export const MAPS: MapSpec[] = [
  {
    id: 'toy_ring',
    name: 'Toy Ring',
    subtitle: 'Large Floating Wood Arena · Ice Patch, Crates & Bumpers',
    shape: 'circle',
    radius: 16.0,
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
  {
    id: 'ruins',
    name: 'Mossy Ruins',
    subtitle: 'Sunlit Stone Courtyard · Bull Gates & Pine Woods',
    shape: 'rect',
    radius: 13.5,
    halfWidth: 13.5,
    halfDepth: 9.2,
    killY: -4.2,
    frictionNormal: 0.9,
    frictionIce: 0.9,
    hazardLabel: 'SUDDEN DEATH SHRINK',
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
  {
    id: 'shovel',
    name: 'Shovel',
    role: 'Scoop & launch bonk',
    damageMultiplier: 1.55,
    knockback: 12.2,
    reach: 2.35,
    mass: 1.45,
    staminaCost: 15,
    kind: 'melee',
    durability: 6,
    accentHex: '#5a6678',
  },
  {
    id: 'racket',
    name: 'Tennis Racket',
    role: 'Bouncy volley smash',
    damageMultiplier: 1.25,
    knockback: 14.8,
    reach: 2.4,
    mass: 0.9,
    staminaCost: 11,
    kind: 'melee',
    durability: 7,
    accentHex: '#63c74d',
  },
  {
    id: 'plunger',
    name: 'Plunger',
    role: 'Goofy rubber boing',
    damageMultiplier: 1.15,
    knockback: 11.4,
    reach: 2.15,
    mass: 0.85,
    staminaCost: 10,
    kind: 'melee',
    durability: 8,
    accentHex: '#d95367',
  },
  {
    id: 'taser',
    name: 'Taser',
    role: 'Shock stun zapper',
    damageMultiplier: 1.35,
    knockback: 9.2,
    reach: 2.25,
    mass: 1.0,
    staminaCost: 13,
    kind: 'melee',
    durability: 5,
    accentHex: '#f5cf2e',
  },
  {
    id: 'nunchucks',
    name: 'Nunchucks',
    role: 'Fast combo flail',
    damageMultiplier: 1.3,
    knockback: 9.8,
    reach: 2.15,
    mass: 0.95,
    staminaCost: 9,
    kind: 'melee',
    durability: 8,
    accentHex: '#b88254',
  },
  {
    id: 'boomerang',
    name: 'Boomerang',
    role: 'Spinning throw arc',
    damageMultiplier: 1.35,
    knockback: 11.2,
    reach: 2.0,
    mass: 0.8,
    staminaCost: 12,
    kind: 'ranged',
    durability: 5,
    accentHex: '#d99a52',
  },
  {
    id: 'bat',
    name: 'Baseball Bat',
    role: 'Home-run knockback',
    damageMultiplier: 1.6,
    knockback: 15.2,
    reach: 2.45,
    mass: 1.3,
    staminaCost: 14,
    kind: 'melee',
    durability: 6,
    accentHex: '#cf9663',
  },
  {
    id: 'crossbow',
    name: 'Crossbow',
    role: 'Long-range cork bolt',
    damageMultiplier: 1.4,
    knockback: 10.6,
    reach: 2.0,
    mass: 1.35,
    staminaCost: 12,
    kind: 'ranged',
    durability: 5,
    accentHex: '#7ac74f',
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
  moveSpeed: 5.0,
  sprintMultiplier: 1.24,
  jumpVelocity: 10.6,
  dropkickSpeed: 10.4,
  dropkickLift: 5.0,
  punchReach: 1.85,
  grabReach: 2.05,
  playerRadius: 0.72,
  minRounds: 3,
  maxRounds: 10,
  totalRounds: 5, // Default customizable Rounds Per Match (3–10)
  roundDuration: 110,
  suddenDeathStart: 75,
  hitstopHeavySec: 0.055,
  baseKoThresholdSpeed: 6.2,
  koDurationSec: 2.5,
  punchKnockback: 7.4,
  heavyKnockback: 10.8,
  inputBufferSec: 0.14,
};
