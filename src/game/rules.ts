import {
  type AiBehaviorState,
  type FighterInput,
  type FighterPhysicsState,
  type MapSpec,
  PHYSICS_CONFIG,
  WEAPON_MAP,
  type WeaponId,
} from './types';

export interface DamageOutcome {
  damage: number;
  koTriggered: boolean;
  koDuration: number;
  isHeavyHit: boolean;
}

/**
 * Velocity-based damage & KO probability.
 * Heavy hits or weapons trigger a 2.5-second KO flop with spinning stars!
 */
export function calculateVelocityDamage(
  relativeSpeed: number,
  weaponId: WeaponId | null,
  currentHp: number,
  isHeavyMove: boolean,
  rng: () => number = Math.random,
): DamageOutcome {
  const minThreshold = PHYSICS_CONFIG.baseKoThresholdSpeed * (isHeavyMove ? 0.65 : 0.85);
  if (relativeSpeed < minThreshold) {
    return { damage: 0, koTriggered: false, koDuration: 0, isHeavyHit: false };
  }

  const weaponMult = weaponId ? WEAPON_MAP[weaponId].damageMultiplier : 1.0;
  const moveMult = isHeavyMove ? 1.45 : 1.0;
  const rawDamage = (relativeSpeed - minThreshold * 0.5) * 3.1 * weaponMult * moveMult;
  const damage = Math.min(62, Math.max(4, Math.round(rawDamage)));

  const nextHp = Math.max(0, currentHp - damage);
  const impactScore =
    (relativeSpeed / 16.0) * 0.48 +
    (1 - nextHp / 100) * 0.45 +
    (weaponId ? (weaponMult - 1) * 0.3 : 0) +
    (isHeavyMove ? 0.22 : 0);

  const koTriggered = nextHp <= 0 || impactScore >= 0.9 || rng() < Math.max(0, impactScore - 0.52);
  const koDuration = koTriggered ? PHYSICS_CONFIG.koDurationSec : 0;
  const isHeavyHit = damage >= 18 || koTriggered;

  return { damage, koTriggered, koDuration, isHeavyHit };
}

/**
 * Stamina economy for grabbing, dropkicking, and sprinting.
 * Reaching 0 stamina forces release until it regenerates above 28%.
 */
export function stepStamina(
  stamina: number,
  maxStamina: number,
  exhausted: boolean,
  drainPerSec: number,
  dt: number,
): { stamina: number; exhausted: boolean; forcedRelease: boolean } {
  let next = stamina;
  let nextExhausted = exhausted;
  let forcedRelease = false;

  if (drainPerSec > 0 && !exhausted) {
    next = Math.max(0, next - drainPerSec * dt);
    if (next <= 0) {
      nextExhausted = true;
      forcedRelease = true;
    }
  } else {
    const regenRate = exhausted ? 22 : 28;
    next = Math.min(maxStamina, next + regenRate * dt);
    if (exhausted && next >= maxStamina * 0.28) {
      nextExhausted = false;
    }
  }

  return { stamina: next, exhausted: nextExhausted, forcedRelease };
}

/**
 * Active Ragdoll upright balance spring factor (0 = full limp KO, 1 = crisp upright drive).
 */
export function computeBalanceStrength(
  koTimer: number,
  dropkickTimer: number,
  onIce: boolean,
  wobbleAmp: number,
): number {
  if (koTimer > 0) return 0;
  let strength = 1.0;
  if (dropkickTimer > 0) strength *= 0.2;
  if (onIce) strength *= 0.52;
  strength *= Math.max(0.4, 1.0 - wobbleAmp * 0.45);
  return Math.max(0, Math.min(1, strength));
}

/**
 * Sudden death shrinking begins after 75 seconds on the larger arena!
 */
export function computeShrinkRatio(elapsedRoundSec: number): number {
  if (elapsedRoundSec <= PHYSICS_CONFIG.suddenDeathStart) return 0;
  const span = Math.max(1, PHYSICS_CONFIG.roundDuration - PHYSICS_CONFIG.suddenDeathStart);
  return Math.min(0.58, ((elapsedRoundSec - PHYSICS_CONFIG.suddenDeathStart) / span) * 0.58);
}

/**
 * Checks if a world XZ point is safely on the arena deck (circular OR rectangular).
 */
export function isPointOnArena(
  x: number,
  z: number,
  map: MapSpec,
  shrinkRatio: number,
): boolean {
  const scale = 1 - shrinkRatio;
  if (map.shape === 'circle') {
    const effR = map.radius * scale;
    return x * x + z * z <= effR * effR;
  }
  return Math.abs(x) <= map.halfWidth * scale && Math.abs(z) <= map.halfDepth * scale;
}

export function isEliminatedByBounds(y: number, map: MapSpec): boolean {
  return y < map.killY;
}

/**
 * Radial explosion impulse with smooth distance falloff for Bombs & blasts.
 */
export function computeExplosionImpulse(
  originX: number,
  originY: number,
  originZ: number,
  targetX: number,
  targetY: number,
  targetZ: number,
  radius: number,
  maxForce: number,
): { ix: number; iy: number; iz: number; falloff: number } {
  const dx = targetX - originX;
  const dy = targetY - originY;
  const dz = targetZ - originZ;
  const dist = Math.hypot(dx, dy, dz);
  if (dist >= radius) {
    return { ix: 0, iy: 0, iz: 0, falloff: 0 };
  }
  const falloff = 1 - dist / radius;
  const horiz = Math.hypot(dx, dz) || 0.001;
  const force = maxForce * (0.35 + 0.65 * falloff);
  return {
    ix: (dx / horiz) * force,
    iy: force * 0.62,
    iz: (dz / horiz) * force,
    falloff,
  };
}

/**
 * Smart AI Bot controller outputting the exact same FighterInput packet as human players.
 * Priorities: Recover -> Flee Ticking Bombs -> Avoid Edge -> Grab & Throw KO'd Opponents -> Chase/Attack!
 */
export function computeBotInput(
  bot: FighterPhysicsState,
  fighters: FighterPhysicsState[],
  map: MapSpec,
  shrinkRatio: number,
  tickingBombs: Array<{ x: number; z: number }>,
  rng: () => number = Math.random,
): { input: FighterInput; nextState: AiBehaviorState; nextTargetId: number | null } {
  const empty: FighterInput = {
    moveX: 0,
    moveZ: 0,
    jump: false,
    punch: false,
    dropkick: false,
    grab: false,
    sprint: false,
  };

  if (!bot.alive || bot.koTimer > 0) {
    return { input: empty, nextState: 'recover', nextTargetId: null };
  }

  // Priority 1: Run away from any ticking bomb!
  for (const bomb of tickingBombs) {
    const bdx = bot.x - bomb.x;
    const bdz = bot.z - bomb.z;
    const bdist = Math.hypot(bdx, bdz);
    if (bdist < 4.5) {
      const len = bdist || 1;
      // Blend away-from-bomb with inward-toward-center so bots don't blindly jump off
      const rx = bdx / len - bot.x * 0.08;
      const rz = bdz / len - bot.z * 0.08;
      const rlen = Math.hypot(rx, rz) || 1;
      return {
        input: {
          ...empty,
          moveX: rx / rlen,
          moveZ: rz / rlen,
          sprint: true,
        },
        nextState: 'flee_bomb',
        nextTargetId: null,
      };
    }
  }

  // Priority 2: Avoid falling off the edge (circular or rectangular!)
  const safeScale = 1 - shrinkRatio;
  const nearEdge =
    map.shape === 'circle'
      ? Math.hypot(bot.x, bot.z) > map.radius * safeScale * 0.78
      : Math.abs(bot.x) > map.halfWidth * safeScale * 0.78 ||
        Math.abs(bot.z) > map.halfDepth * safeScale * 0.76;

  if (nearEdge) {
    const dx = -bot.x;
    const dz = -bot.z;
    const len = Math.hypot(dx, dz) || 1;
    const veryClose =
      map.shape === 'circle'
        ? Math.hypot(bot.x, bot.z) > map.radius * safeScale * 0.9
        : Math.abs(bot.x) > map.halfWidth * safeScale * 0.9;
    return {
      input: {
        ...empty,
        moveX: dx / len,
        moveZ: dz / len,
        sprint: true,
        jump: veryClose,
      },
      nextState: 'avoid_edge',
      nextTargetId: null,
    };
  }

  // If holding a knocked-out enemy, carry toward edge & throw!
  if (bot.grabbedFighterId !== null) {
    const len = Math.hypot(bot.x, bot.z) || 1;
    const outX = bot.x / len;
    const outZ = bot.z / len;
    const closeToThrow =
      map.shape === 'circle'
        ? Math.hypot(bot.x, bot.z) >= map.radius * safeScale * 0.68
        : Math.abs(bot.x) >= map.halfWidth * safeScale * 0.68;
    return {
      input: {
        ...empty,
        moveX: outX,
        moveZ: outZ,
        grab: !closeToThrow,
        punch: closeToThrow,
      },
      nextState: 'grab_throw',
      nextTargetId: bot.grabbedFighterId,
    };
  }

  // Find nearest alive opponent
  let nearest: FighterPhysicsState | null = null;
  let nearestDist = Infinity;
  for (const f of fighters) {
    if (f.id === bot.id || !f.alive) continue;
    const d = Math.hypot(f.x - bot.x, f.z - bot.z);
    if (d < nearestDist) {
      nearestDist = d;
      nearest = f;
    }
  }

  if (!nearest) {
    const dx = bot.aiRoamX - bot.x;
    const dz = bot.aiRoamZ - bot.z;
    const len = Math.hypot(dx, dz) || 1;
    return {
      input: { ...empty, moveX: dx / len, moveZ: dz / len },
      nextState: 'roam',
      nextTargetId: null,
    };
  }

  const dx = nearest.x - bot.x;
  const dz = nearest.z - bot.z;
  const dist = Math.hypot(dx, dz) || 1;
  const dirX = dx / dist;
  const dirZ = dz / dist;

  if (nearestDist < 2.25 && bot.attackCooldown <= 0) {
    const roll = rng();
    if (nearest.koTimer > 0 && roll < 0.55) {
      return {
        input: { ...empty, moveX: dirX, moveZ: dirZ, grab: true },
        nextState: 'grab_throw',
        nextTargetId: nearest.id,
      };
    }
    return {
      input: {
        ...empty,
        moveX: dirX * 0.65,
        moveZ: dirZ * 0.65,
        punch: roll < 0.72,
        dropkick: roll >= 0.72,
      },
      nextState: 'attack',
      nextTargetId: nearest.id,
    };
  }

  const wantsDropkick = nearestDist > 3.1 && nearestDist < 5.5 && bot.stamina > 45 && rng() < 0.025;
  return {
    input: {
      ...empty,
      moveX: dirX,
      moveZ: dirZ,
      sprint: nearestDist > 4.2 && bot.stamina > 30,
      dropkick: wantsDropkick,
    },
    nextState: 'chase',
    nextTargetId: nearest.id,
  };
}

export interface RoundOutcome {
  finished: boolean;
  winnerId: number | null;
  matchFinished: boolean;
  matchWinnerId: number | null;
}

export interface RankableFighter {
  id: number;
  roundsWon: number;
  kosDealt: number;
  isPlayer: boolean;
}

/**
 * Deterministic podium ranking: total round wins -> KOs dealt -> human priority -> slot id.
 */
export function rankMatchStandings<T extends RankableFighter>(fighters: T[]): T[] {
  return [...fighters].sort(
    (a, b) =>
      b.roundsWon - a.roundsWon ||
      b.kosDealt - a.kosDealt ||
      Number(b.isPlayer) - Number(a.isPlayer) ||
      a.id - b.id,
  );
}

/**
 * Evaluates Last Animal Standing across a full 10-round match!
 * On timeout, the highest-HP surviving fighter wins the round.
 */
export function evaluateRoundOutcome(
  fighters: Array<{ id: number; alive: boolean; hp?: number; roundsWon: number; kosDealt?: number; isPlayer?: boolean }>,
  roundNumber: number,
  totalRounds: number,
  timeRemaining: number,
): RoundOutcome {
  const alive = fighters.filter((f) => f.alive);
  if (alive.length > 1 && timeRemaining > 0) {
    return { finished: false, winnerId: null, matchFinished: false, matchWinnerId: null };
  }

  let winner = alive[0] ?? null;
  if (alive.length > 1 && timeRemaining <= 0) {
    winner = [...alive].sort((a, b) => (b.hp ?? 0) - (a.hp ?? 0) || a.id - b.id)[0] ?? null;
  } else if (!winner) {
    winner = fighters[0] ?? null;
  }

  if (!winner) {
    return { finished: true, winnerId: null, matchFinished: roundNumber >= totalRounds, matchWinnerId: null };
  }

  const matchFinished = roundNumber >= totalRounds;
  let matchWinnerId: number | null = null;
  if (matchFinished) {
    const projected = fighters.map((f) => ({
      id: f.id,
      roundsWon: f.roundsWon + (f.id === winner!.id ? 1 : 0),
      kosDealt: f.kosDealt ?? 0,
      isPlayer: Boolean(f.isPlayer),
    }));
    matchWinnerId = rankMatchStandings(projected)[0]?.id ?? winner.id;
  }

  return {
    finished: true,
    winnerId: winner.id,
    matchFinished,
    matchWinnerId,
  };
}

/** Clamps match length strictly to the editable 3–10 round range. */
export function clampTotalRounds(raw: number): number {
  if (!Number.isFinite(raw)) return PHYSICS_CONFIG.totalRounds;
  return Math.max(
    PHYSICS_CONFIG.minRounds,
    Math.min(PHYSICS_CONFIG.maxRounds, Math.round(raw)),
  );
}

/** Randomly selects distinct characters not already taken by human players. */
export function pickDistinctBotCharacters<T extends string>(
  taken: readonly T[],
  allCharacters: readonly T[],
  count: number,
  rng: () => number = Math.random,
): T[] {
  const takenSet = new Set<T>(taken);
  const pool = allCharacters.filter((id) => !takenSet.has(id));
  // Fisher-Yates shuffle
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const picked: T[] = [];
  for (let i = 0; i < count; i++) {
    if (i < pool.length) {
      picked.push(pool[i]);
    } else {
      picked.push(allCharacters[i % allCharacters.length]);
    }
  }
  return picked;
}

