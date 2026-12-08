import { CrazyGamesService } from '../src/game/CrazyGamesService';
import { DailyChallengeSystem } from '../src/game/DailyChallengeSystem';
import { EnemySystem } from '../src/game/EnemySystem';
import { FUSION_RECIPES, FusionSystem } from '../src/game/FusionSystem';
import { ALL_RELIC_IDS, LevelSystem, RELIC_REGISTRY } from '../src/game/LevelSystem';
import { ALL_ORB_SHELL_IDS, ORB_SHELL_REGISTRY } from '../src/game/OrbShellRegistry';
import { PrismHitContext } from '../src/game/Prism';
import { ALL_PRISM_IDS, getPrismBehavior, PRISM_REGISTRY } from '../src/game/PrismRegistry';
import { PrismSystem } from '../src/game/PrismSystem';
import { SeededRNG } from '../src/game/rng';
import { SaveSystem } from '../src/game/SaveSystem';
import { PERMANENT_UPGRADES, UPGRADE_CATEGORIES, UpgradeSystem } from '../src/game/UpgradeSystem';
import { CAMPAIGN_WAVES, WaveDirector } from '../src/game/WaveDirector';
import { ActiveOrb, PlacedPrism } from '../src/game/types';

function assert(cond: unknown, msg: string): void {
  if (!cond) throw new Error(`Assertion failed: ${msg}`);
}

console.log('--- Verifying Prism Sling Core & Progression Systems ---');

// 1. Verify all 24 Prisms and their polymorphic onOrbHit behavior
assert(ALL_PRISM_IDS.length === 24, `Expected 24 prisms, found ${ALL_PRISM_IDS.length}`);
const ps = new PrismSystem();
const es = new EnemySystem();
es.spawnWave(CAMPAIGN_WAVES[0], { oneHitEnemies: false, enemySpeedMult: 1, enemyHpMult: 1 });
assert(es.enemies.every((e) => e.xpValue > 0 && e.visualHp === e.hp), 'Enemies must have positive XP and initial visualHp');

for (const pid of ALL_PRISM_IDS) {
  const def = PRISM_REGISTRY[pid];
  const behavior = getPrismBehavior(pid);
  assert(behavior.id === pid, `Behavior id mismatch for ${pid}`);
  assert(def.color.startsWith('#') && def.accentColor.startsWith('#'), `Missing colors for ${pid}`);

  const mockOrb: ActiveOrb = {
    id: 1,
    x: 200,
    y: 300,
    vx: 120,
    vy: -420,
    radius: 10,
    damage: 20,
    baseSpeed: 440,
    bouncesLeft: 8,
    pierceLeft: 0,
    critChance: 0.1,
    critMult: 1.75,
    shellId: 'standard',
    color: '#30343B',
    isSubOrb: false,
    splitGen: 0,
    burnStacks: 0,
    frostPower: 0,
    shockChains: 0,
    chainMark: false,
    voidEnergy: 0,
    curveForce: 0,
    curveTimer: 0,
    hitCount: 0,
    age: 0,
    maxAge: 8,
    trail: [],
    prismCooldowns: new Map(),
    enemyHitCooldowns: new Map(),
  };

  const mockPlaced: PlacedPrism = {
    uid: `test_${pid}`,
    prismId: pid,
    row: 1,
    col: 1,
    rotation: 1,
    tier: 1,
    pulse: 0,
    visualAngle: 0,
    placeScale: 1,
    fusionGlow: 0,
    voidCharge: 0,
    bloomTimer: 0,
    bloomCount: 0,
  };

  let spawnedChildren = 0;
  let queuedEchoes = 0;
  const ctx: PrismHitContext = {
    orb: mockOrb,
    prism: mockPlaced,
    prismPos: { x: 200, y: 300 },
    tierMult: 1,
    arenaWidth: 420,
    arenaHeight: 660,
    allPlacedPrisms: [mockPlaced],
    enemies: es.enemies,
    getPrismPos: () => ({ x: 200, y: 300 }),
    spawnChildOrb: () => {
      spawnedChildren++;
    },
    queueEcho: () => {
      queuedEchoes++;
    },
    triggerAreaBlast: () => {},
    spawnBurstParticles: () => {},
    spawnRing: () => {},
    spawnCallout: () => {},
    addScreenShake: () => {},
    playExplosionSfx: () => {},
    getPrismBehavior,
    random: () => 0.42,
  };

  behavior.onOrbHit(ctx);

  if (pid === 'reflector') assert(mockOrb.damage > 20, 'Reflector should boost damage');
  if (pid === 'splitter') assert(spawnedChildren >= 1, 'Splitter should spawn child orb');
  if (pid === 'refractor') assert(mockOrb.pierceLeft >= 1, 'Refractor should grant pierce');
  if (pid === 'flame') assert(mockOrb.burnStacks > 0, 'Flame should add burn stacks');
  if (pid === 'frost') assert(mockOrb.frostPower >= 2, 'Frost should add frost power');
  if (pid === 'echo') assert(queuedEchoes >= 1, 'Echo should queue echo orb');
}
console.log('✓ All 24 Prisms & polymorphic onOrbHit behaviors verified');

// 2. Verify all 8 Orb Shells
assert(ALL_ORB_SHELL_IDS.length === 8, 'Expected 8 orb shells');
for (const sid of ALL_ORB_SHELL_IDS) {
  assert(ORB_SHELL_REGISTRY[sid].id === sid, `Shell mismatch ${sid}`);
}
console.log('✓ All 8 Orb Shells verified');

// 3. Verify Fusion Recipes & Overclock
assert(FUSION_RECIPES.length >= 14, 'Expected at least 14 fusion recipes');
for (const r of FUSION_RECIPES) {
  const m = FusionSystem.checkCompatibility({ prismId: r.inputA, tier: 1 }, { prismId: r.inputB, tier: 1 });
  assert(m && m.type === 'recipe' && m.resultName === r.fusedName, `Recipe failed for ${r.id}`);
}
const overclock = FusionSystem.checkCompatibility({ prismId: 'reflector', tier: 1 }, { prismId: 'reflector', tier: 1 });
assert(overclock && overclock.type === 'overclock' && overclock.resultTier === 2, 'Overclock Tier 2 failed');
const invalid = FusionSystem.checkCompatibility({ prismId: 'reflector', tier: 1 }, { prismId: 'bloom', tier: 1 });
assert(invalid === null, 'Invalid pair should not fuse');
console.log(`✓ All ${FUSION_RECIPES.length} Fusion Recipes + Overclock verified`);

// 4. Verify 12-Wave Campaign & Enriched Wave Rewards
assert(CAMPAIGN_WAVES.length === 12, 'Expected 12 campaign waves');
assert(WaveDirector.getWaveBlueprint(6, null).isBoss, 'Wave 6 must be Mid-Boss');
assert(WaveDirector.getWaveBlueprint(12, null).isBoss, 'Wave 12 must be Final Boss');
const rng = new SeededRNG(2026);
const rewards = WaveDirector.generateRewards({
  wave: 3,
  hp: 100,
  maxHp: 100,
  placedPrisms: [],
  ownedRelics: [],
  fusionDraftBias: 0.24,
  rng,
});
assert(rewards.length === 3, 'WaveDirector must return 3 reward options');
assert(rewards.some((r) => r.kind === 'relic'), 'Wave 3 reward should offer a Relic when unowned');
console.log('✓ 12-Wave Campaign, Boss waves & Relics verified');

// 5. Verify Level Progression System & Run Objectives
assert(ALL_RELIC_IDS.length === 5, 'Expected 5 run relics');
for (const rid of ALL_RELIC_IDS) {
  assert(RELIC_REGISTRY[rid].id === rid, `Relic mismatch ${rid}`);
}
assert(
  LevelSystem.xpForRunLevel(1) < LevelSystem.xpForRunLevel(2) &&
    LevelSystem.xpForRunLevel(2) < LevelSystem.xpForRunLevel(5),
  'Run XP curve must strictly increase'
);
assert(
  LevelSystem.xpForAccountLevel(1) < LevelSystem.xpForAccountLevel(3),
  'Account XP curve must strictly increase'
);
const levelChoices = LevelSystem.generateLevelUpChoices({
  runLevel: 2,
  wave: 2,
  hp: 60,
  maxHp: 100,
  ownedRelics: [],
  rng,
});
assert(levelChoices.length === 3, 'Level-up must generate 3 choices');
assert(LevelSystem.createRunObjectives(false).length === 3, 'Expected 3 optional run objectives');
console.log('✓ LevelSystem XP curves, Level-Up choices, Relics & Objectives verified');

// 6. Verify Daily Challenge determinism & reward multipliers
const d1 = DailyChallengeSystem.generateForDate('2026-11-30');
const d2 = DailyChallengeSystem.generateForDate('2026-11-30');
const d3 = DailyChallengeSystem.generateForDate('2026-12-01');
assert(
  d1.seed === d2.seed &&
    d1.startingShell === d2.startingShell &&
    d1.title === d2.title &&
    d1.rewardMultiplier === d2.rewardMultiplier,
  'Daily challenge must be deterministic'
);
assert(d1.seed !== d3.seed, 'Different dates must produce different seeds');
assert(d1.rewardMultiplier >= 1.25 && d1.completionBonusShards >= 60, 'Daily challenge must include reward multiplier and completion bonus');
console.log('✓ Daily Challenge determinism & reward multipliers verified');

// 7. Verify SaveSystem v2 Validation & 18 Categorized Permanent Upgrades
assert(PERMANENT_UPGRADES.length === 18, `Expected 18 permanent upgrades, found ${PERMANENT_UPGRADES.length}`);
assert(UPGRADE_CATEGORIES.length === 3, 'Expected 3 upgrade categories');
assert(UpgradeSystem.getByCategory('offensive').length === 7, 'Expected 7 offensive upgrades');
assert(UpgradeSystem.getByCategory('defensive').length === 5, 'Expected 5 defensive upgrades');
assert(UpgradeSystem.getByCategory('utility').length === 6, 'Expected 6 utility upgrades');

const sanitized = SaveSystem.validate({
  version: 1,
  shards: -50,
  selectedShell: 'invalid' as any,
  upgrades: { max_hp: 99, xp_gain: 3, starting_shards: 2 } as any,
});
assert(
  sanitized.version === 2 &&
    sanitized.shards === 0 &&
    sanitized.selectedShell === 'standard' &&
    sanitized.upgrades.max_hp === 6 &&
    sanitized.upgrades.xp_gain === 3 &&
    sanitized.playerLevel === 1,
  'Save v2 sanitization & v1 migration failed'
);
const stats = UpgradeSystem.computeStats(sanitized);
assert(stats.maxHp === 190 && stats.startingRunShards === 30 && stats.xpGainMult > 1.3, 'Computed meta stats mismatch');
ps.reset(['reflector', 'splitter', 'flame'], stats.maxPlacedPrisms);
assert(ps.placed.length === 1 && ps.inventory.length === 2, 'PrismSystem reset mismatch');
console.log('✓ SaveSystem v2 migration & 18 Categorized Permanent Upgrades verified');

// 8. Verify UID uniqueness after SaveSystem restore & CrazyGamesService safe fallback
ps.restoreFromSave(
  [{ uid: 'p_42', prismId: 'reflector', row: 1, col: 1, rotation: 1, tier: 1, voidCharge: 0 }],
  [{ uid: 'p_99', prismId: 'flame', tier: 1 }],
  6
);
const extra = ps.addToInventory('frost', 1);
assert(extra.uid === 'p_100', `Expected restored UID counter > 99, got ${extra.uid}`);
assert(!CrazyGamesService.isSdkActive(), 'CrazyGamesService must safely stay inactive in Node');
assert(SaveSystem.load().version === 2, 'SaveSystem.load must fall back safely without window');
console.log('✓ UID monotonicity on restore & CrazyGames safe fallback verified');

console.log('ALL PRISM SLING SYSTEM TESTS PASSED!');
