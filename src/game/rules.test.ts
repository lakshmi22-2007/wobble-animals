import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateVelocityDamage,
  clampTotalRounds,
  computeBalanceStrength,
  computeBotInput,
  computeExplosionImpulse,
  computeShrinkRatio,
  evaluateRoundOutcome,
  isEliminatedByBounds,
  isPointOnArena,
  pickDistinctBotCharacters,
  rankMatchStandings,
  stepStamina,
} from './rules';
import { DEFAULT_CONTROLS, findKeyConflict, formatKeyCode } from './controls';
import {
  DEFAULT_AUDIO_SETTINGS,
  sanitizeAudioSettings,
  shouldPlayWithCooldown,
} from './audioConfig';
import { CHARACTERS, MAP_MAP, PHYSICS_CONFIG, WEAPONS, type FighterPhysicsState } from './types';

function makeFighter(overrides: Partial<FighterPhysicsState> = {}): FighterPhysicsState {
  return {
    id: 1,
    name: 'CORGI',
    characterId: 'corgi',
    isPlayer: true,
    isLocalPlayer: true,
    playerSlot: 1,
    ringColor: '#ffd447',
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: 0,
    grounded: true,
    hp: 100,
    maxHp: 100,
    stamina: 100,
    maxStamina: 100,
    exhausted: false,
    koTimer: 0,
    balanceStrength: 1,
    hitFlash: 0,
    alive: true,
    heldWeaponId: null,
    grabbedFighterId: null,
    attackCooldown: 0,
    dropkickTimer: 0,
    punchAnim: 0,
    grabAnim: 0,
    aiState: 'roam',
    aiDecisionTimer: 0,
    aiTargetId: null,
    aiRoamX: 0,
    aiRoamZ: 0,
    wobblePhase: 0,
    wobbleAmp: 0,
    roundsWon: 0,
    kosDealt: 0,
    ...overrides,
  };
}

test('low-velocity bumps deal zero damage and no KO', () => {
  const result = calculateVelocityDamage(3.0, null, 100, false, () => 0.99);
  assert.equal(result.damage, 0);
  assert.equal(result.koTriggered, false);
});

test('1000T hammer heavy hit deals high damage and triggers 2.5s KO', () => {
  const result = calculateVelocityDamage(16.0, 'hammer', 60, true, () => 0.05);
  assert.ok(result.damage >= 40);
  assert.equal(result.koTriggered, true);
  assert.equal(result.koDuration, PHYSICS_CONFIG.koDurationSec);
  assert.equal(result.isHeavyHit, true);
});

test('stamina hits zero, forces release, and clears exhaustion after recovery threshold', () => {
  const drained = stepStamina(5, 100, false, 40, 0.25);
  assert.equal(drained.stamina, 0);
  assert.equal(drained.exhausted, true);
  assert.equal(drained.forcedRelease, true);

  const partial = stepStamina(10, 100, true, 0, 0.5);
  assert.equal(partial.exhausted, true);

  const recovered = stepStamina(25, 100, true, 0, 0.5);
  assert.equal(recovered.exhausted, false);
});

test('active ragdoll balance drops to zero on KO and weakens on ice or dropkick', () => {
  assert.equal(computeBalanceStrength(1.2, 0, false, 0), 0);
  assert.ok(computeBalanceStrength(0, 0, true, 0) < computeBalanceStrength(0, 0, false, 0));
  assert.ok(computeBalanceStrength(0, 0.3, false, 0) < 0.3);
});

test('sudden death starts at 75s on the enlarged 16m Toy Ring arena', () => {
  assert.equal(MAP_MAP.toy_ring.radius, 16.0);
  assert.equal(computeShrinkRatio(65), 0);
  assert.equal(computeShrinkRatio(75), 0);
  const late = computeShrinkRatio(105);
  assert.ok(late > 0.4 && late <= 0.58);

  assert.equal(isPointOnArena(0, 0, MAP_MAP.toy_ring, 0), true);
  assert.equal(isPointOnArena(14.5, 0, MAP_MAP.toy_ring, 0), true);
  assert.equal(isPointOnArena(14.5, 0, MAP_MAP.toy_ring, 0.3), false);
  assert.equal(isEliminatedByBounds(-5.5, MAP_MAP.toy_ring), true);
});

test('explosion impulse scales down with distance and stops outside radius', () => {
  const close = computeExplosionImpulse(0, 0, 0, 1, 0, 0, 5, 20);
  const far = computeExplosionImpulse(0, 0, 0, 4, 0, 0, 5, 20);
  const outside = computeExplosionImpulse(0, 0, 0, 6, 0, 0, 5, 20);

  assert.ok(close.ix > far.ix);
  assert.ok(close.iy > 0);
  assert.equal(outside.falloff, 0);
});

test('AI bot runs away from ticking bombs before chasing', () => {
  const bot = makeFighter({ id: 2, isPlayer: false, x: 1, z: 0 });
  const target = makeFighter({ id: 1, x: -1, z: 0 });
  const decision = computeBotInput(
    bot,
    [bot, target],
    MAP_MAP.toy_ring,
    0,
    [{ x: 0, z: 0 }],
    () => 0.5,
  );
  assert.equal(decision.nextState, 'flee_bomb');
  assert.ok(decision.input.moveX > 0);
  assert.equal(decision.input.sprint, true);
});

test('AI bot prioritizes edge recovery over chasing', () => {
  const bot = makeFighter({ id: 2, isPlayer: false, x: 14.5, z: 0 });
  const target = makeFighter({ id: 1, x: 15.2, z: 0 });
  const decision = computeBotInput(bot, [bot, target], MAP_MAP.toy_ring, 0, [], () => 0.5);
  assert.equal(decision.nextState, 'avoid_edge');
  assert.ok(decision.input.moveX < 0);
});

test('10-round match plays all 10 rounds and ranks podium with KO tie-breaker', () => {
  const midRound = evaluateRoundOutcome(
    [
      { id: 1, alive: true, roundsWon: 4, kosDealt: 2, isPlayer: true },
      { id: 2, alive: false, roundsWon: 0, kosDealt: 0, isPlayer: false },
    ],
    5,
    10,
    40,
  );
  assert.equal(midRound.finished, true);
  assert.equal(midRound.matchFinished, false);

  const finalRound = evaluateRoundOutcome(
    [
      { id: 1, alive: true, roundsWon: 3, kosDealt: 5, isPlayer: true },
      { id: 2, alive: false, roundsWon: 4, kosDealt: 2, isPlayer: false },
      { id: 3, alive: false, roundsWon: 2, kosDealt: 1, isPlayer: false },
    ],
    10,
    10,
    25,
  );
  assert.equal(finalRound.finished, true);
  assert.equal(finalRound.matchFinished, true);
  // Winner of round 10 reaches 4 wins and beats id 2 (4 wins) via KOs (5 vs 2)!
  assert.equal(finalRound.matchWinnerId, 1);

  const podium = rankMatchStandings([
    { id: 3, roundsWon: 2, kosDealt: 1, isPlayer: false },
    { id: 2, roundsWon: 4, kosDealt: 2, isPlayer: false },
    { id: 1, roundsWon: 4, kosDealt: 5, isPlayer: true },
  ]);
  assert.deepEqual(
    podium.map((p) => p.id),
    [1, 2, 3],
  );
});

test('controls conflict detection prevents duplicate bindings across P1 and P2', () => {
  const conflictP1 = findKeyConflict(DEFAULT_CONTROLS, 'KeyJ', 'p1', 'jump');
  assert.ok(conflictP1);
  assert.equal(conflictP1.slot, 'p1');
  assert.equal(conflictP1.action, 'punch');

  const conflictCross = findKeyConflict(DEFAULT_CONTROLS, 'ArrowUp', 'p1', 'jump');
  assert.ok(conflictCross);
  assert.equal(conflictCross.slot, 'p2');

  assert.equal(findKeyConflict(DEFAULT_CONTROLS, 'KeyU', 'p1', 'jump'), null);
  assert.equal(formatKeyCode('KeyW'), 'W');
  assert.equal(formatKeyCode('Numpad1'), 'Num 1');
});

test('editable match length clamps between 3 and 10 rounds and ends match on selected round', () => {
  assert.equal(clampTotalRounds(1), 3);
  assert.equal(clampTotalRounds(3), 3);
  assert.equal(clampTotalRounds(6.4), 6);
  assert.equal(clampTotalRounds(14), 10);
  assert.equal(clampTotalRounds(Number.NaN), PHYSICS_CONFIG.totalRounds);

  const customEnd = evaluateRoundOutcome(
    [
      { id: 1, alive: true, roundsWon: 2, kosDealt: 1, isPlayer: true },
      { id: 2, alive: false, roundsWon: 1, kosDealt: 0, isPlayer: false },
    ],
    4,
    4,
    30,
  );
  assert.equal(customEnd.finished, true);
  assert.equal(customEnd.matchFinished, true);
  assert.equal(customEnd.matchWinnerId, 1);
});

test('10-animal roster assigns distinct unselected animals to AI bots', () => {
  assert.equal(CHARACTERS.length, 10);
  const allIds = CHARACTERS.map((c) => c.id);
  const bots = pickDistinctBotCharacters(['corgi', 'pig'], allIds, 2, () => 0.35);
  assert.equal(bots.length, 2);
  assert.equal(bots.includes('corgi'), false);
  assert.equal(bots.includes('pig'), false);
  assert.notEqual(bots[0], bots[1]);
});

test('new Mossy Ruins map defines valid rectangular bounds and kill floor', () => {
  assert.equal(MAP_MAP.ruins.name, 'Mossy Ruins');
  assert.equal(MAP_MAP.ruins.shape, 'rect');
  assert.equal(isPointOnArena(0, 0, MAP_MAP.ruins, 0), true);
  assert.equal(isPointOnArena(12.5, 8.2, MAP_MAP.ruins, 0), true);
  assert.equal(isPointOnArena(14.5, 0, MAP_MAP.ruins, 0), false);
  assert.equal(isEliminatedByBounds(-4.8, MAP_MAP.ruins), true);
});

test('all 12 toy equipment items define valid unique stats and deal damage on impact', () => {
  assert.equal(WEAPONS.length, 12);
  const expectedIds = [
    'pan', 'bomb', 'hammer', 'lollipop',
    'shovel', 'racket', 'plunger', 'taser',
    'nunchucks', 'boomerang', 'bat', 'crossbow',
  ];
  const ids = WEAPONS.map((w) => w.id);
  for (const id of expectedIds) {
    assert.equal(ids.includes(id as typeof ids[number]), true, `missing weapon ${id}`);
  }
  for (const w of WEAPONS) {
    assert.ok(w.damageMultiplier > 1);
    assert.ok(w.knockback > 0);
    assert.ok(w.reach >= 2.0);
    assert.ok(w.durability >= 1);
    const hit = calculateVelocityDamage(11.5, w.id, 100, false, () => 0.99);
    assert.ok(hit.damage > 0, `${w.id} should deal damage`);
  }
});

test('audio settings clamp volume bounds and fall back cleanly for invalid presets', () => {
  const clean = sanitizeAudioSettings({
    muted: 1,
    sfxVolume: 1.8,
    musicVolume: -0.4,
    preset: 'invalid_preset',
  });
  assert.equal(clean.muted, true);
  assert.equal(clean.sfxVolume, 1);
  assert.equal(clean.musicVolume, 0);
  assert.equal(clean.preset, DEFAULT_AUDIO_SETTINGS.preset);

  const retro = sanitizeAudioSettings({ muted: false, sfxVolume: 0.55, musicVolume: 0.25, preset: 'retro' });
  assert.equal(retro.preset, 'retro');
  assert.equal(retro.sfxVolume, 0.55);
  assert.equal(retro.musicVolume, 0.25);
});

test('sound cooldown rate limiter blocks stacked rapid hits within 60ms window', () => {
  const map = new Map<string, number>();
  assert.equal(shouldPlayWithCooldown(map, 'hit_pan', 1000, 60), true);
  assert.equal(shouldPlayWithCooldown(map, 'hit_pan', 1030, 60), false);
  assert.equal(shouldPlayWithCooldown(map, 'jump', 1030, 60), true);
  assert.equal(shouldPlayWithCooldown(map, 'hit_pan', 1065, 60), true);
});



