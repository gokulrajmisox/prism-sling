export type PrismCategory = 'directional' | 'damage' | 'utility' | 'advanced';

export type PrismId =
  // Directional (6)
  | 'reflector'
  | 'splitter'
  | 'refractor'
  | 'rotator'
  | 'gate'
  | 'curve'
  // Damage (6)
  | 'flame'
  | 'frost'
  | 'shock'
  | 'pierce'
  | 'burst'
  | 'critical'
  // Utility (6)
  | 'magnet'
  | 'echo'
  | 'gravity'
  | 'time'
  | 'portal'
  | 'mirror'
  // Advanced (6)
  | 'void'
  | 'nova'
  | 'chain'
  | 'bloom'
  | 'wild'
  | 'legendary';

export type OrbShellId =
  | 'standard'
  | 'ember'
  | 'frost'
  | 'shock'
  | 'split'
  | 'heavy'
  | 'void'
  | 'nova';

export type EnemyType =
  | 'basic'
  | 'fast'
  | 'armored'
  | 'ranged'
  | 'explosive'
  | 'elite'
  | 'boss_warden'
  | 'boss_sovereign';

export type GameMode = 'campaign' | 'daily';

export type GamePhase =
  | 'MENU'
  | 'BUILD'
  | 'AIMING'
  | 'SIMULATING'
  | 'ENEMY_TURN'
  | 'LEVEL_UP'
  | 'WAVE_REWARD'
  | 'PAUSED'
  | 'VICTORY'
  | 'GAME_OVER';

export interface Vec2 {
  x: number;
  y: number;
}

export interface PrismDefinition {
  id: PrismId;
  name: string;
  category: PrismCategory;
  shortDesc: string;
  detailDesc: string;
  color: string;
  accentColor: string;
  rotatable: boolean;
  rarity: 'common' | 'uncommon' | 'rare' | 'legendary';
  radius: number;
  cooldown: number;
  basePower: number;
  iconKey: string;
}

export interface FusedMetadata {
  recipeId: string;
  fusedName: string;
  secondaryPrismId: PrismId;
  bonusDesc: string;
  color: string;
}

export interface PlacedPrism {
  uid: string;
  prismId: PrismId;
  row: number;
  col: number;
  rotation: number;
  tier: number;
  fused?: FusedMetadata;
  // Runtime combat & animation state
  pulse: number;
  visualAngle: number;
  placeScale: number;
  fusionGlow: number;
  voidCharge: number;
  bloomTimer: number;
  bloomCount: number;
  portalPairUid?: string;
}

export interface InventoryPrism {
  uid: string;
  prismId: PrismId;
  tier: number;
  fused?: FusedMetadata;
}

export interface FusionRecipe {
  id: string;
  inputA: PrismId;
  inputB: PrismId;
  resultBase: PrismId;
  secondaryPrismId: PrismId;
  fusedName: string;
  bonusDesc: string;
  color: string;
}

export interface OrbShellDefinition {
  id: OrbShellId;
  name: string;
  tagline: string;
  description: string;
  synergyTip: string;
  color: string;
  glowColor: string;
  coreColor: string;
  damageMult: number;
  speedMult: number;
  radius: number;
  maxBounces: number;
  knockback: number;
  unlockCost: number;
  unlockConditionText: string;
  pitchBase: number;
}

export interface ActiveOrb {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  baseSpeed: number;
  bouncesLeft: number;
  pierceLeft: number;
  critChance: number;
  critMult: number;
  shellId: OrbShellId;
  color: string;
  isSubOrb: boolean;
  splitGen: number;
  burnStacks: number;
  frostPower: number;
  shockChains: number;
  chainMark: boolean;
  voidEnergy: number;
  curveForce: number;
  curveTimer: number;
  hitCount: number;
  age: number;
  maxAge: number;
  trail: Array<{ x: number; y: number }>;
  prismCooldowns: Map<string, number>;
  enemyHitCooldowns: Map<number, number>;
}

export interface EnemyEntity {
  id: number;
  type: EnemyType;
  name: string;
  x: number;
  y: number;
  targetY: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  visualHp: number;
  maxHp: number;
  armor: number;
  damage: number;
  stepDistance: number;
  scoreValue: number;
  shardValue: number;
  xpValue: number;
  color: string;
  burnDamage: number;
  burnTurns: number;
  frostTurns: number;
  chainMarkedTurns: number;
  hitFlash: number;
  recoil: number;
  spawnScale: number;
  attackCooldown: number;
  shieldAngle: number;
  bossPhase: number;
  telegraphing: boolean;
}

export interface EnemyProjectile {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  color: string;
}

export interface EchoTask {
  delay: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  shellId: OrbShellId;
  color: string;
  burnStacks: number;
  frostPower: number;
  shockChains: number;
  critChance: number;
  critMult: number;
  pierceLeft: number;
  chainMark: boolean;
}

export type RelicId =
  | 'glass_capacitor'
  | 'chromatic_mend'
  | 'kinetic_battery'
  | 'shatter_catalyst'
  | 'harmonic_lens';

export interface RelicDefinition {
  id: RelicId;
  name: string;
  description: string;
  accentColor: string;
}

export interface RewardOption {
  id: string;
  kind: 'prism' | 'heal' | 'upgrade_prism' | 'stat_boost' | 'shards' | 'relic' | 'fusion_kit';
  title: string;
  subtitle: string;
  categoryLabel?: string;
  prismId?: PrismId;
  secondaryPrismId?: PrismId;
  targetUid?: string;
  healAmount?: number;
  shardAmount?: number;
  relicId?: RelicId;
  statKey?: 'damage' | 'crit' | 'crit_damage' | 'bounces' | 'burn' | 'frost';
  statAmount?: number;
  accentColor: string;
}

export interface LevelUpChoice {
  id: string;
  title: string;
  subtitle: string;
  tag: string;
  accentColor: string;
  effect:
    | { type: 'damage'; amount: number }
    | { type: 'crit'; chance: number; damage: number }
    | { type: 'bounces'; amount: number; speed: number }
    | { type: 'heal'; amount: number; maxHpBonus: number }
    | { type: 'burn_boost'; amount: number }
    | { type: 'frost_boost'; amount: number }
    | { type: 'prism'; prismId: PrismId }
    | { type: 'relic'; relicId: RelicId }
    | { type: 'shards'; amount: number };
}

export interface RunObjective {
  id: string;
  title: string;
  progress: number;
  target: number;
  rewardShards: number;
  completed: boolean;
}

export type UpgradeCategory = 'offensive' | 'defensive' | 'utility';

export type PermanentUpgradeId =
  // Offensive (7)
  | 'orb_damage'
  | 'crit_chance'
  | 'crit_damage'
  | 'launch_power'
  | 'orb_speed'
  | 'burn_damage'
  | 'frost_power'
  // Defensive (5)
  | 'max_hp'
  | 'starting_hp'
  | 'core_armor'
  | 'enemy_knockback'
  | 'wave_recovery'
  // Utility (6)
  | 'starting_shards'
  | 'xp_gain'
  | 'starting_prism'
  | 'fusion_bonus'
  | 'reward_bonus'
  | 'prism_capacity';

export interface PermanentUpgradeDef {
  id: PermanentUpgradeId;
  category: UpgradeCategory;
  name: string;
  description: string;
  iconName: string;
  maxLevel: number;
  baseCost: number;
  costStep: number;
  formatValue: (level: number) => string;
}

export type DailyModifierId =
  | 'double_speed'
  | 'limited_prisms'
  | 'random_loadout'
  | 'fast_enemies'
  | 'one_hit_enemies'
  | 'fragile_core'
  | 'curved_physics'
  | 'fusion_surge';

export interface DailyChallengeConfig {
  dateKey: string;
  seed: number;
  title: string;
  subtitle: string;
  modifiers: Array<{
    id: DailyModifierId;
    name: string;
    description: string;
  }>;
  startingShell: OrbShellId;
  startingPrisms: PrismId[];
  maxPlacedPrisms: number;
  targetWaves: number;
  objectiveText: string;
  speedMult: number;
  enemySpeedMult: number;
  enemyHpMult: number;
  oneHitEnemies: boolean;
  coreHpMult: number;
  globalCurveForce: number;
  fusionBonusMult: number;
  rewardMultiplier: number;
  completionBonusShards: number;
}

export interface DailyRecord {
  dateKey: string;
  bestScore: number;
  bestWave: number;
  rating: 'S' | 'A' | 'B' | 'C';
  completed: boolean;
  bonusClaimed?: boolean;
}

export interface GameSettings {
  sfxEnabled: boolean;
  sfxVolume: number;
  screenShake: boolean;
  reducedMotion: boolean;
  trajectoryAssist: boolean;
  tutorialCompleted: boolean;
}

export interface SavedRunState {
  version: number;
  savedAt: number;
  mode: GameMode;
  dailyDateKey?: string;
  wave: number;
  maxWaves: number;
  turn: number;
  hp: number;
  maxHp: number;
  coreArmor: number;
  score: number;
  runShards: number;
  runLevel: number;
  runXp: number;
  xpToNext: number;
  maxCombo: number;
  kills: number;
  shellId: OrbShellId;
  runDamageMult: number;
  runCritBonus: number;
  runCritDmgBonus: number;
  runBounceBonus: number;
  runSpeedBonus: number;
  runBurnMult: number;
  runFrostMult: number;
  relics: RelicId[];
  objectives: RunObjective[];
  placedPrisms: Array<Pick<PlacedPrism, 'uid' | 'prismId' | 'row' | 'col' | 'rotation' | 'tier' | 'fused' | 'voidCharge'>>;
  inventory: InventoryPrism[];
  maxPlacedPrisms: number;
  enemies: Array<
    Pick<
      EnemyEntity,
      'type' | 'x' | 'y' | 'hp' | 'maxHp' | 'armor' | 'damage' | 'stepDistance' | 'burnDamage' | 'burnTurns' | 'frostTurns' | 'chainMarkedTurns' | 'attackCooldown' | 'shieldAngle' | 'bossPhase'
    >
  >;
  runStats: {
    damageDealt: number;
    prismsTriggered: number;
    fusionsPerformed: number;
  };
}

export interface SaveData {
  version: number;
  shards: number;
  totalShardsEarned: number;
  playerLevel: number;
  playerXp: number;
  selectedShell: OrbShellId;
  unlockedShells: OrbShellId[];
  upgrades: Record<PermanentUpgradeId, number>;
  highestWave: number;
  totalRuns: number;
  totalWins: number;
  totalKills: number;
  totalFusions: number;
  totalLevelUps: number;
  bestScore: number;
  discoveredPrisms: PrismId[];
  discoveredRecipes: string[];
  dailyRecords: Record<string, DailyRecord>;
  settings: GameSettings;
}

export interface GameSnapshot {
  phase: GamePhase;
  mode: GameMode;
  wave: number;
  maxWaves: number;
  turn: number;
  hp: number;
  maxHp: number;
  coreArmor: number;
  score: number;
  runShards: number;
  runLevel: number;
  runXp: number;
  xpToNext: number;
  combo: number;
  maxCombo: number;
  kills: number;
  shellId: OrbShellId;
  relics: RelicId[];
  objectives: RunObjective[];
  placedPrisms: PlacedPrism[];
  inventory: InventoryPrism[];
  maxPlacedPrisms: number;
  selectedCell: { row: number; col: number } | null;
  selectedInventoryUid: string | null;
  fusionMode: boolean;
  fusionSourceUid: string | null;
  compatibleTargets: Array<{ uid: string; label: string; isRecipe: boolean }>;
  rewardOptions: RewardOption[];
  levelUpChoices: LevelUpChoice[];
  speedMultiplier: 1 | 2;
  activeOrbCount: number;
  enemyCount: number;
  waveBanner: { title: string; subtitle: string; isBoss: boolean } | null;
  toastBanner: { title: string; subtitle: string; color: string } | null;
  dailyConfig: DailyChallengeConfig | null;
  runStats: {
    damageDealt: number;
    prismsTriggered: number;
    fusionsPerformed: number;
    earnedMetaShards: number;
    earnedAccountXp: number;
    completionBonusShards: number;
    rating?: 'S' | 'A' | 'B' | 'C';
  };
  tutorialStep: number;
}
