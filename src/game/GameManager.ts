import { ArenaRenderer } from './ArenaRenderer';
import { AudioManager } from './AudioManager';
import { CrazyGamesService } from './CrazyGamesService';
import { DailyChallengeSystem } from './DailyChallengeSystem';
import { EnemySystem } from './EnemySystem';
import { FusionSystem } from './FusionSystem';
import { LevelSystem, RELIC_REGISTRY } from './LevelSystem';
import { EffectsPool } from './ObjectPool';
import { OrbController } from './OrbController';
import { ORB_SHELL_REGISTRY } from './OrbShellRegistry';
import { PhysicsController } from './PhysicsController';
import { PRISM_REGISTRY } from './PrismRegistry';
import { ARENA_HEIGHT, ARENA_WIDTH, CORE_POS, GRID_TOP, PrismSystem } from './PrismSystem';
import { SeededRNG } from './rng';
import { SaveSystem } from './SaveSystem';
import { ComputedMetaStats, UpgradeSystem } from './UpgradeSystem';
import { WaveDirector } from './WaveDirector';
import {
  DailyChallengeConfig,
  EnemyEntity,
  GameMode,
  GamePhase,
  GameSnapshot,
  LevelUpChoice,
  OrbShellId,
  PrismId,
  RelicId,
  RewardOption,
  RunObjective,
  SavedRunState,
} from './types';

export type SnapshotListener = (snapshot: GameSnapshot) => void;

export class GameManager {
  readonly audio = new AudioManager();
  readonly prismSystem = new PrismSystem();
  readonly enemySystem = new EnemySystem();
  readonly orbController = new OrbController();
  readonly effects = new EffectsPool();

  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private rafId: number | null = null;
  private lastTs = 0;
  private elapsedTime = 0;
  private listeners = new Set<SnapshotListener>();

  // Run State
  private phase: GamePhase = 'MENU';
  private phaseBeforePause: GamePhase = 'BUILD';
  private phaseBeforeLevelUp: GamePhase = 'BUILD';
  private mode: GameMode = 'campaign';
  private dailyConfig: DailyChallengeConfig | null = null;
  private rng = new SeededRNG(1337);
  private metaStats: ComputedMetaStats = UpgradeSystem.computeStats(SaveSystem.load());

  private wave = 1;
  private maxWaves = 12;
  private turn = 1;
  private hp = 100;
  private maxHp = 100;
  private coreArmor = 0;
  private score = 0;
  private runShards = 0;
  private runLevel = 1;
  private runXp = 0;
  private xpToNext = LevelSystem.xpForRunLevel(1);
  private levelUpsThisRun = 0;
  private combo = 0;
  private maxCombo = 0;
  private kills = 0;
  private shellId: OrbShellId = 'standard';

  // Run-scoped stat boosts, Relics & Objectives
  private runDamageMult = 1.0;
  private runCritBonus = 0;
  private runCritDmgBonus = 0;
  private runBounceBonus = 0;
  private runSpeedBonus = 0;
  private runBurnMult = 1.0;
  private runFrostMult = 1.0;
  private relics: RelicId[] = [];
  private objectives: RunObjective[] = [];

  // Interactive Selection, Fusion, Rewards & Level-Up State
  private selectedCell: { row: number; col: number } | null = null;
  private selectedInventoryUid: string | null = null;
  private fusionMode = false;
  private fusionSourceUid: string | null = null;
  private rewardOptions: RewardOption[] = [];
  private levelUpChoices: LevelUpChoice[] = [];
  private speedMultiplier: 1 | 2 = 1;

  // Timers, Parallax & Feedback
  private enemyTurnTimer = 0;
  private waveBanner: { title: string; subtitle: string; isBoss: boolean } | null = null;
  private waveBannerTimer = 0;
  private toastBanner: { title: string; subtitle: string; color: string } | null = null;
  private toastTimer = 0;
  private shakeStrength = 0;
  private screenFlash = { color: '#FFFFFF', alpha: 0 };
  private parallaxX = 0;
  private parallaxY = 0;
  private targetParallaxX = 0;
  private targetParallaxY = 0;
  private tutorialStep = 0;

  private runStats = {
    damageDealt: 0,
    prismsTriggered: 0,
    fusionsPerformed: 0,
    earnedMetaShards: 0,
    earnedAccountXp: 0,
    completionBonusShards: 0,
    rating: undefined as 'S' | 'A' | 'B' | 'C' | undefined,
  };

  private unsubMute: (() => void) | null = null;

  constructor() {
    const save = SaveSystem.load();
    this.audio.setConfig(save.settings.sfxEnabled, save.settings.sfxVolume);
    this.unsubMute = CrazyGamesService.onPlatformMuteChange((muted) => {
      this.audio.setPlatformMuted(muted);
    });
  }

  dispose(): void {
    this.stopLoop();
    if (this.unsubMute) {
      this.unsubMute();
      this.unsubMute = null;
    }
  }

  subscribe(listener: SnapshotListener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    const snap = this.getSnapshot();
    for (const l of this.listeners) l(snap);
  }

  attachCanvas(canvas: HTMLCanvasElement | null): void {
    this.canvas = canvas;
    if (!canvas) {
      this.ctx = null;
      this.stopLoop();
      return;
    }
    this.ctx = canvas.getContext('2d');
    this.syncCanvasResolution();
    this.startLoop();
  }

  syncCanvasResolution(): void {
    if (!this.canvas || !this.ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const targetW = Math.round(ARENA_WIDTH * dpr);
    const targetH = Math.round(ARENA_HEIGHT * dpr);
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  setParallax(normX: number, normY: number): void {
    this.targetParallaxX = Math.max(-1, Math.min(1, normX));
    this.targetParallaxY = Math.max(-1, Math.min(1, normY));
  }

  private startLoop(): void {
    if (this.rafId !== null) return;
    this.lastTs = performance.now();
    const tick = (now: number) => {
      const rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastTs) / 1000));
      this.lastTs = now;
      this.update(rawDt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private stopLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  syncSettings(): void {
    const save = SaveSystem.load();
    this.audio.setConfig(save.settings.sfxEnabled, save.settings.sfxVolume);
    this.emit();
  }

  // ============================================================================
  // RUN LIFECYCLE & CONTINUE RUN
  // ============================================================================

  startCampaign(): void {
    this.audio.unlock();
    this.audio.playUiClick();
    const save = SaveSystem.load();
    this.metaStats = UpgradeSystem.computeStats(save);
    this.mode = 'campaign';
    this.dailyConfig = null;
    this.rng = new SeededRNG(Date.now() ^ 0x5f3759df);
    this.maxWaves = 12;
    this.shellId = save.selectedShell;

    const basePrisms: PrismId[] = ['reflector', 'splitter', 'flame'];
    if (this.metaStats.bonusStartingPrisms >= 1) basePrisms.push('frost');
    if (this.metaStats.bonusStartingPrisms >= 2) basePrisms.push('refractor');

    this.initRun({
      maxHp: this.metaStats.maxHp + this.metaStats.startingHpBonus,
      maxPlaced: this.metaStats.maxPlacedPrisms,
      startingPrisms: basePrisms,
      showTutorial: !save.settings.tutorialCompleted,
    });
  }

  startDailyChallenge(dateKey?: string): void {
    this.audio.unlock();
    this.audio.playUiClick();
    const save = SaveSystem.load();
    this.metaStats = UpgradeSystem.computeStats(save);
    const config = DailyChallengeSystem.generateForDate(dateKey);

    this.mode = 'daily';
    this.dailyConfig = config;
    this.rng = new SeededRNG(config.seed);
    this.maxWaves = config.targetWaves;
    this.shellId = config.startingShell;

    this.initRun({
      maxHp: Math.max(40, Math.round((this.metaStats.maxHp + this.metaStats.startingHpBonus) * config.coreHpMult)),
      maxPlaced: config.maxPlacedPrisms,
      startingPrisms: config.startingPrisms,
      showTutorial: false,
    });
  }

  continueSavedRun(): boolean {
    const saved = SaveSystem.loadActiveRun();
    if (!saved) return false;

    this.audio.unlock();
    this.audio.playUiClick();
    const save = SaveSystem.load();
    this.metaStats = UpgradeSystem.computeStats(save);

    this.mode = saved.mode;
    this.dailyConfig =
      saved.mode === 'daily' && saved.dailyDateKey
        ? DailyChallengeSystem.generateForDate(saved.dailyDateKey)
        : null;
    this.rng = new SeededRNG((this.dailyConfig?.seed ?? Date.now()) ^ (saved.wave * 97 + saved.turn));

    this.wave = saved.wave;
    this.maxWaves = saved.maxWaves;
    this.turn = saved.turn;
    this.hp = saved.hp;
    this.maxHp = saved.maxHp;
    this.coreArmor = saved.coreArmor;
    this.score = saved.score;
    this.runShards = saved.runShards;
    this.runLevel = saved.runLevel || 1;
    this.runXp = saved.runXp || 0;
    this.xpToNext = saved.xpToNext || LevelSystem.xpForRunLevel(this.runLevel);
    this.levelUpsThisRun = Math.max(0, this.runLevel - 1);
    this.combo = 0;
    this.maxCombo = saved.maxCombo || 0;
    this.kills = saved.kills || 0;
    this.shellId = ORB_SHELL_REGISTRY[saved.shellId] ? saved.shellId : save.selectedShell;

    this.runDamageMult = saved.runDamageMult || 1;
    this.runCritBonus = saved.runCritBonus || 0;
    this.runCritDmgBonus = saved.runCritDmgBonus || 0;
    this.runBounceBonus = saved.runBounceBonus || 0;
    this.runSpeedBonus = saved.runSpeedBonus || 0;
    this.runBurnMult = saved.runBurnMult || 1;
    this.runFrostMult = saved.runFrostMult || 1;
    this.relics = Array.isArray(saved.relics) ? [...saved.relics] : [];
    this.objectives =
      Array.isArray(saved.objectives) && saved.objectives.length > 0
        ? saved.objectives.map((o) => ({ ...o }))
        : LevelSystem.createRunObjectives(saved.mode === 'daily');

    this.speedMultiplier = 1;
    this.selectedCell = null;
    this.selectedInventoryUid = null;
    this.fusionMode = false;
    this.fusionSourceUid = null;
    this.rewardOptions = [];
    this.levelUpChoices = [];
    this.tutorialStep = 0;
    this.runStats = {
      damageDealt: saved.runStats?.damageDealt || 0,
      prismsTriggered: saved.runStats?.prismsTriggered || 0,
      fusionsPerformed: saved.runStats?.fusionsPerformed || 0,
      earnedMetaShards: 0,
      earnedAccountXp: 0,
      completionBonusShards: 0,
      rating: undefined,
    };

    this.effects.clear();
    this.orbController.clear();
    this.prismSystem.restoreFromSave(saved.placedPrisms, saved.inventory, saved.maxPlacedPrisms);
    if (saved.enemies.length > 0) {
      this.enemySystem.restoreFromSave(saved.enemies);
    }
    if (this.enemySystem.enemies.length === 0) {
      this.spawnCurrentWave();
    }

    this.waveBanner = {
      title: `Resumed · Wave ${this.wave}`,
      subtitle: 'Your prism array is restored and ready to sling.',
      isBoss: false,
    };
    this.waveBannerTimer = 1.8;
    this.phase = 'BUILD';
    this.emit();
    return true;
  }

  private initRun(params: {
    maxHp: number;
    maxPlaced: number;
    startingPrisms: PrismId[];
    showTutorial: boolean;
  }): void {
    this.wave = 1;
    this.turn = 1;
    this.maxHp = params.maxHp;
    this.hp = params.maxHp;
    this.coreArmor = this.metaStats.coreArmor;
    this.score = 0;
    this.runShards = this.metaStats.startingRunShards;
    this.runLevel = 1;
    this.runXp = 0;
    this.xpToNext = LevelSystem.xpForRunLevel(1);
    this.levelUpsThisRun = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.kills = 0;
    this.runDamageMult = 1.0;
    this.runCritBonus = 0;
    this.runCritDmgBonus = 0;
    this.runBounceBonus = 0;
    this.runSpeedBonus = 0;
    this.runBurnMult = 1.0;
    this.runFrostMult = 1.0;
    this.relics = [];
    this.objectives = LevelSystem.createRunObjectives(this.mode === 'daily');
    this.speedMultiplier = 1;
    this.selectedCell = null;
    this.selectedInventoryUid = null;
    this.fusionMode = false;
    this.fusionSourceUid = null;
    this.rewardOptions = [];
    this.levelUpChoices = [];
    this.toastBanner = null;
    this.toastTimer = 0;
    this.tutorialStep = params.showTutorial ? 1 : 0;
    this.runStats = {
      damageDealt: 0,
      prismsTriggered: 0,
      fusionsPerformed: 0,
      earnedMetaShards: 0,
      earnedAccountXp: 0,
      completionBonusShards: 0,
      rating: undefined,
    };

    this.effects.clear();
    this.orbController.clear();
    this.prismSystem.reset(params.startingPrisms, params.maxPlaced);
    for (const p of params.startingPrisms) SaveSystem.recordDiscovery(p);

    this.spawnCurrentWave();
    this.phase = 'BUILD';
    this.autoSaveRun();
    this.emit();
  }

  private autoSaveRun(): void {
    if (this.hp <= 0 || this.phase === 'MENU' || this.phase === 'VICTORY' || this.phase === 'GAME_OVER') {
      return;
    }
    const state: SavedRunState = {
      version: 2,
      savedAt: Date.now(),
      mode: this.mode,
      dailyDateKey: this.dailyConfig?.dateKey,
      wave: this.wave,
      maxWaves: this.maxWaves,
      turn: this.turn,
      hp: this.hp,
      maxHp: this.maxHp,
      coreArmor: this.coreArmor,
      score: this.score,
      runShards: this.runShards,
      runLevel: this.runLevel,
      runXp: this.runXp,
      xpToNext: this.xpToNext,
      maxCombo: this.maxCombo,
      kills: this.kills,
      shellId: this.shellId,
      runDamageMult: this.runDamageMult,
      runCritBonus: this.runCritBonus,
      runCritDmgBonus: this.runCritDmgBonus,
      runBounceBonus: this.runBounceBonus,
      runSpeedBonus: this.runSpeedBonus,
      runBurnMult: this.runBurnMult,
      runFrostMult: this.runFrostMult,
      relics: [...this.relics],
      objectives: this.objectives.map((o) => ({ ...o })),
      placedPrisms: this.prismSystem.placed.map((p) => ({
        uid: p.uid,
        prismId: p.prismId,
        row: p.row,
        col: p.col,
        rotation: p.rotation,
        tier: p.tier,
        fused: p.fused,
        voidCharge: p.voidCharge,
      })),
      inventory: this.prismSystem.inventory.map((i) => ({ ...i })),
      maxPlacedPrisms: this.prismSystem.maxPlaced,
      enemies: this.enemySystem.enemies
        .filter((e) => e.hp > 0)
        .map((e) => ({
          type: e.type,
          x: e.x,
          y: e.y,
          hp: e.hp,
          maxHp: e.maxHp,
          armor: e.armor,
          damage: e.damage,
          stepDistance: e.stepDistance,
          burnDamage: e.burnDamage,
          burnTurns: e.burnTurns,
          frostTurns: e.frostTurns,
          chainMarkedTurns: e.chainMarkedTurns,
          attackCooldown: e.attackCooldown,
          shieldAngle: e.shieldAngle,
          bossPhase: e.bossPhase,
        })),
      runStats: {
        damageDealt: this.runStats.damageDealt,
        prismsTriggered: this.runStats.prismsTriggered,
        fusionsPerformed: this.runStats.fusionsPerformed,
      },
    };
    SaveSystem.saveActiveRun(state);
  }

  restartCurrentRun(): void {
    SaveSystem.clearActiveRun();
    if (this.mode === 'daily' && this.dailyConfig) {
      this.startDailyChallenge(this.dailyConfig.dateKey);
    } else {
      this.startCampaign();
    }
  }

  returnToMenu(): void {
    // Preserve active run when leaving mid-run via pause so "Continue Run" works seamlessly!
    if (
      this.hp > 0 &&
      (this.phase === 'BUILD' || this.phase === 'PAUSED' || this.phase === 'AIMING' || this.phase === 'LEVEL_UP')
    ) {
      this.autoSaveRun();
    }
    this.orbController.clear();
    this.enemySystem.clear();
    this.effects.clear();
    this.phase = 'MENU';
    this.emit();
  }

  pause(): void {
    if (
      this.phase === 'BUILD' ||
      this.phase === 'AIMING' ||
      this.phase === 'SIMULATING' ||
      this.phase === 'ENEMY_TURN'
    ) {
      this.phaseBeforePause = this.phase === 'AIMING' ? 'BUILD' : this.phase;
      this.orbController.cancelAim();
      this.phase = 'PAUSED';
      this.audio.playUiClick();
      this.emit();
    }
  }

  resume(): void {
    if (this.phase === 'PAUSED') {
      this.phase = this.phaseBeforePause;
      this.audio.playUiClick();
      this.emit();
    }
  }

  toggleSpeed(): void {
    this.speedMultiplier = this.speedMultiplier === 1 ? 2 : 1;
    this.audio.playUiClick();
    this.emit();
  }

  recallOrbs(): void {
    if (this.phase !== 'SIMULATING') return;
    this.orbController.orbs = [];
    this.orbController.echoQueue = [];
    this.audio.playUiClick();
    this.finishSimulationTurn();
  }

  dismissTutorial(): void {
    this.tutorialStep = 0;
    SaveSystem.updateSettings({ tutorialCompleted: true });
    this.emit();
  }

  replayTutorial(): void {
    SaveSystem.updateSettings({ tutorialCompleted: false });
    this.tutorialStep = 1;
    this.emit();
  }

  private spawnCurrentWave(): void {
    const bp = WaveDirector.getWaveBlueprint(this.wave, this.dailyConfig);
    this.enemySystem.spawnWave(bp, {
      oneHitEnemies: Boolean(this.dailyConfig?.oneHitEnemies),
      enemySpeedMult: this.dailyConfig?.enemySpeedMult ?? 1.0,
      enemyHpMult: this.dailyConfig?.enemyHpMult ?? 1.0,
    });
    this.waveBanner = {
      title: bp.title,
      subtitle: bp.subtitle,
      isBoss: bp.isBoss,
    };
    this.waveBannerTimer = bp.isBoss ? 2.6 : 1.9;
    if (bp.isBoss) {
      this.audio.playBossWarning();
      this.triggerScreenFlash('#F0D99A', 0.22);
    }
  }

  // ============================================================================
  // LEVEL PROGRESSION, OBJECTIVES & RELICS
  // ============================================================================

  private showToast(title: string, subtitle: string, color: string): void {
    this.toastBanner = { title, subtitle, color };
    this.toastTimer = 2.6;
  }

  private advanceObjective(objId: string, newProgress: number): void {
    const obj = this.objectives.find((o) => o.id === objId);
    if (!obj || obj.completed) return;
    obj.progress = Math.min(obj.target, newProgress);
    if (obj.progress >= obj.target) {
      obj.completed = true;
      this.runShards += obj.rewardShards;
      this.audio.playShardCollect();
      this.effects.spawnShardOrbs(ARENA_WIDTH * 0.5, 180, 5, this.isReducedMotion());
      this.showToast(`Objective Complete`, `${obj.title} · +${obj.rewardShards} Shards`, '#367A5F');
    }
  }

  private grantEnemyKillRewards(enemy: EnemyEntity, duringSimulation: boolean): void {
    const isBoss = enemy.type === 'boss_warden' || enemy.type === 'boss_sovereign';
    const hasHarmonic = this.relics.includes('harmonic_lens');
    const xpEarned = Math.max(
      4,
      Math.round(enemy.xpValue * this.metaStats.xpGainMult * (hasHarmonic ? 1.15 : 1))
    );

    this.kills += 1;
    this.score += enemy.scoreValue + this.combo * 8;
    this.runShards += enemy.shardValue;
    this.runXp += xpEarned;

    this.audio.playEnemyKill(isBoss);
    this.audio.playShardCollect();
    this.effects.spawnShardOrbs(
      enemy.x,
      enemy.y,
      isBoss ? 8 : Math.min(5, Math.max(2, Math.ceil(enemy.shardValue / 3))),
      this.isReducedMotion()
    );

    if (isBoss) {
      this.triggerScreenFlash('#F0D99A', 0.28);
      this.addShake(9);
    }

    // Shatter Catalyst Relic: launch 2 crystal shards at nearby enemies
    if (duringSimulation && this.relics.includes('shatter_catalyst')) {
      const alive = this.enemySystem.enemies.filter((e) => e.id !== enemy.id && e.hp > 0);
      for (let i = 0; i < 2; i++) {
        const target = alive[i % Math.max(1, alive.length)];
        const angle = target
          ? Math.atan2(target.y - enemy.y, target.x - enemy.x) + (i === 0 ? -0.1 : 0.1)
          : -Math.PI / 2 + (i === 0 ? -0.5 : 0.5);
        this.orbController.spawnChildOrb({
          x: enemy.x,
          y: enemy.y,
          vx: Math.cos(angle) * 520,
          vy: Math.sin(angle) * 520,
          damage: Math.max(8, Math.round(14 * this.metaStats.damageMult * this.runDamageMult)),
          color: '#B55B34',
          bouncesLeft: 2,
          isSubOrb: true,
          splitGen: 2,
        });
      }
      this.effects.spawnRing(enemy.x, enemy.y, 44, '#B55B34');
    }

    this.advanceObjective('obj_kills', this.kills);
    this.checkLevelUp();
  }

  private checkLevelUp(): void {
    if (this.phase === 'LEVEL_UP' || this.phase === 'VICTORY' || this.phase === 'GAME_OVER') return;
    if (this.runXp < this.xpToNext) return;

    // Safely pause combat and carry overflow XP cleanly!
    this.runXp -= this.xpToNext;
    this.runLevel += 1;
    this.levelUpsThisRun += 1;
    this.xpToNext = LevelSystem.xpForRunLevel(this.runLevel);

    this.phaseBeforeLevelUp =
      this.phase === 'SIMULATING' || this.phase === 'ENEMY_TURN' || this.phase === 'BUILD'
        ? this.phase
        : 'BUILD';

    this.levelUpChoices = LevelSystem.generateLevelUpChoices({
      runLevel: this.runLevel,
      wave: this.wave,
      hp: this.hp,
      maxHp: this.maxHp,
      ownedRelics: this.relics,
      rng: this.rng,
    });

    this.audio.playLevelUp();
    this.triggerScreenFlash('#A9CBE8', 0.2);
    this.effects.spawnRing(CORE_POS.x, CORE_POS.y, 120, '#3E6E99', 2.6);
    this.phase = 'LEVEL_UP';
    this.emit();
  }

  chooseLevelUp(choiceId: string): void {
    if (this.phase !== 'LEVEL_UP') return;
    const choice = this.levelUpChoices.find((c) => c.id === choiceId);
    if (!choice) return;

    this.audio.playPurchase();
    const eff = choice.effect;
    if (eff.type === 'damage') {
      this.runDamageMult += eff.amount;
    } else if (eff.type === 'crit') {
      this.runCritBonus += eff.chance;
      this.runCritDmgBonus += eff.damage;
    } else if (eff.type === 'bounces') {
      this.runBounceBonus += eff.amount;
      this.runSpeedBonus += eff.speed;
    } else if (eff.type === 'heal') {
      this.maxHp += eff.maxHpBonus;
      this.hp = Math.min(this.maxHp, this.hp + eff.amount + eff.maxHpBonus);
    } else if (eff.type === 'burn_boost') {
      this.runBurnMult += eff.amount;
    } else if (eff.type === 'frost_boost') {
      this.runFrostMult += eff.amount;
    } else if (eff.type === 'prism') {
      this.prismSystem.addToInventory(eff.prismId, 1);
      SaveSystem.recordDiscovery(eff.prismId);
    } else if (eff.type === 'relic') {
      if (!this.relics.includes(eff.relicId)) {
        this.relics.push(eff.relicId);
      }
    } else if (eff.type === 'shards') {
      this.runShards += eff.amount;
      this.effects.spawnShardOrbs(CORE_POS.x, CORE_POS.y - 40, 6, this.isReducedMotion());
    }

    this.effects.spawnText(CORE_POS.x, CORE_POS.y - 42, choice.title, choice.accentColor, true);
    this.levelUpChoices = [];

    // If overflow XP immediately qualifies for another level-up, trigger seamlessly!
    if (this.runXp >= this.xpToNext) {
      this.phase = this.phaseBeforeLevelUp;
      this.checkLevelUp();
      return;
    }

    // Resume combat safely
    this.enemySystem.pruneDead();
    if (this.enemySystem.enemies.length === 0) {
      this.orbController.clear();
      this.handleWaveCleared();
      return;
    }

    this.phase = this.phaseBeforeLevelUp;
    if (this.phase === 'BUILD') this.autoSaveRun();
    this.emit();
  }

  // ============================================================================
  // POINTER / ONE-THUMB TOUCH INPUT
  // ============================================================================

  handlePointerDown(clientX: number, clientY: number): void {
    this.audio.unlock();
    if (!this.canvas || this.phase !== 'BUILD') return;

    const pt = this.clientToArena(clientX, clientY);
    this.setParallax((pt.x / ARENA_WIDTH) * 2 - 1, (pt.y / ARENA_HEIGHT) * 2 - 1);

    // 1. Slingshot Launch Zone
    const distToCore = Math.hypot(pt.x - CORE_POS.x, pt.y - CORE_POS.y);
    if (pt.y >= GRID_TOP + 272 + 4 || distToCore <= 58) {
      this.selectedCell = null;
      this.selectedInventoryUid = null;
      this.fusionMode = false;
      this.fusionSourceUid = null;
      this.orbController.beginAim(pt.x, pt.y);
      this.phase = 'AIMING';
      this.emit();
      return;
    }

    // 2. 4x4 Prism Grid interaction
    const cell = this.prismSystem.pointToCell(pt.x, pt.y);
    if (!cell) {
      this.selectedCell = null;
      this.emit();
      return;
    }

    const existing = this.prismSystem.getAtCell(cell.row, cell.col);

    // A) Fusion Mode active
    if (this.fusionMode && this.fusionSourceUid && existing && existing.uid !== this.fusionSourceUid) {
      const res = this.prismSystem.fusePrisms(this.fusionSourceUid, existing.uid);
      if (res.ok && res.result) {
        this.onFusionSucceeded(res.result.row, res.result.col, res.result.prismId, res.resultName, res.recipeId);
        return;
      }
    }

    // B) Placing selected inventory prism
    if (this.selectedInventoryUid && !existing) {
      const res = this.prismSystem.placeFromInventory(this.selectedInventoryUid, cell.row, cell.col);
      if (res.ok && res.prism) {
        const pos = this.prismSystem.getCellCenter(cell.row, cell.col);
        this.audio.playPlacePrism();
        this.effects.spawnRing(pos.x, pos.y, 38, PRISM_REGISTRY[res.prism.prismId].accentColor);
        this.selectedInventoryUid = null;
        this.selectedCell = cell;
        if (this.tutorialStep === 1) this.tutorialStep = 2;
        this.autoSaveRun();
        this.emit();
        return;
      } else if (res.reason) {
        const pos = this.prismSystem.getCellCenter(cell.row, cell.col);
        this.effects.spawnText(pos.x, pos.y, res.reason, '#B55B34');
      }
      return;
    }

    // C) Rotate or move currently selected prism
    if (this.selectedCell) {
      const prev = this.prismSystem.getAtCell(this.selectedCell.row, this.selectedCell.col);
      if (prev) {
        if (this.selectedCell.row === cell.row && this.selectedCell.col === cell.col) {
          if (PRISM_REGISTRY[prev.prismId].rotatable) {
            this.prismSystem.rotatePlaced(prev.uid, 1);
            this.audio.playRotatePrism();
            if (this.tutorialStep === 2) this.tutorialStep = 3;
            this.autoSaveRun();
          }
          this.emit();
          return;
        } else {
          this.prismSystem.movePlaced(prev.uid, cell.row, cell.col);
          this.audio.playPlacePrism();
          this.selectedCell = cell;
          this.autoSaveRun();
          this.emit();
          return;
        }
      }
    }

    // D) Select existing prism on grid
    if (existing) {
      this.selectedCell = cell;
      this.selectedInventoryUid = null;
      this.fusionMode = false;
      this.fusionSourceUid = null;
      this.audio.playUiClick();
      this.emit();
    } else {
      this.selectedCell = null;
      this.emit();
    }
  }

  handlePointerMove(clientX: number, clientY: number): void {
    const pt = this.clientToArena(clientX, clientY);
    this.setParallax((pt.x / ARENA_WIDTH) * 2 - 1, (pt.y / ARENA_HEIGHT) * 2 - 1);
    if (this.phase !== 'AIMING') return;
    this.orbController.updateAim(pt.x, pt.y);
  }

  handlePointerUp(): void {
    if (this.phase !== 'AIMING') return;
    if (this.orbController.aim.valid) {
      const power = this.orbController.aim.power;
      const orb = this.orbController.launchPrimary({
        shellId: this.shellId,
        metaStats: this.metaStats,
        runDamageMult: this.runDamageMult,
        runCritBonus: this.runCritBonus,
        runCritDmgBonus: this.runCritDmgBonus,
        runBounceBonus: this.runBounceBonus,
        runSpeedBonus: this.runSpeedBonus,
        dailySpeedMult: this.dailyConfig?.speedMult ?? 1.0,
      });
      if (orb) {
        this.audio.playLaunch(this.shellId, power);
        this.effects.spawnRing(CORE_POS.x, CORE_POS.y, 46, orb.color);
        this.combo = 0;
        this.prismSystem.resetTurnTimers();
        this.phase = 'SIMULATING';
        if (this.tutorialStep > 0) {
          this.tutorialStep = 0;
          SaveSystem.updateSettings({ tutorialCompleted: true });
        }
        this.emit();
        return;
      }
    }
    this.orbController.cancelAim();
    this.phase = 'BUILD';
    this.emit();
  }

  cancelAim(): void {
    if (this.phase !== 'AIMING') return;
    this.orbController.cancelAim();
    this.phase = 'BUILD';
    this.emit();
  }

  private clientToArena(clientX: number, clientY: number): { x: number; y: number } {
    if (!this.canvas) return { x: ARENA_WIDTH / 2, y: ARENA_HEIGHT / 2 };
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    return {
      x: Math.max(0, Math.min(ARENA_WIDTH, ((clientX - rect.left) / w) * ARENA_WIDTH)),
      y: Math.max(0, Math.min(ARENA_HEIGHT, ((clientY - rect.top) / h) * ARENA_HEIGHT)),
    };
  }

  private onFusionSucceeded(
    row: number,
    col: number,
    prismId: PrismId,
    resultName?: string,
    recipeId?: string
  ): void {
    const pos = this.prismSystem.getCellCenter(row, col);
    this.audio.playFusion();
    this.effects.spawnBurst(pos.x, pos.y, '#F0D99A', 26, 180, this.isReducedMotion());
    this.effects.spawnRing(pos.x, pos.y, 96, '#9E781E', 2.8);
    this.effects.spawnText(pos.x, pos.y - 28, resultName || 'FUSED!', '#8F6A14', true);
    this.triggerScreenFlash('#F0D99A', 0.22);
    this.addShake(4);
    this.runStats.fusionsPerformed += 1;
    this.score += 180;
    if (recipeId) SaveSystem.recordDiscovery(prismId, recipeId);
    this.advanceObjective('obj_fusion', this.runStats.fusionsPerformed);
    this.fusionMode = false;
    this.fusionSourceUid = null;
    this.selectedInventoryUid = null;
    this.selectedCell = { row, col };
    this.autoSaveRun();
    this.emit();
  }

  // ============================================================================
  // UI ACTION HANDLERS (Inventory, Rotate, Stash, Fusion, Rewards)
  // ============================================================================

  selectInventoryPrism(uid: string): void {
    if (this.phase !== 'BUILD') return;
    this.audio.playUiClick();
    if (this.selectedInventoryUid === uid) {
      this.selectedInventoryUid = null;
      this.fusionMode = false;
      this.fusionSourceUid = null;
    } else {
      this.selectedInventoryUid = uid;
      this.selectedCell = null;
      this.fusionMode = false;
      this.fusionSourceUid = null;
    }
    this.emit();
  }

  rotateSelectedPrism(): void {
    if (this.phase !== 'BUILD' || !this.selectedCell) return;
    const p = this.prismSystem.getAtCell(this.selectedCell.row, this.selectedCell.col);
    if (p && PRISM_REGISTRY[p.prismId].rotatable) {
      this.prismSystem.rotatePlaced(p.uid, 1);
      this.audio.playRotatePrism();
      if (this.tutorialStep === 2) this.tutorialStep = 3;
      this.autoSaveRun();
      this.emit();
    }
  }

  stashSelectedPrism(): void {
    if (this.phase !== 'BUILD' || !this.selectedCell) return;
    const p = this.prismSystem.getAtCell(this.selectedCell.row, this.selectedCell.col);
    if (p) {
      this.prismSystem.stashPlaced(p.uid);
      this.selectedCell = null;
      this.fusionMode = false;
      this.fusionSourceUid = null;
      this.audio.playUiClick();
      this.autoSaveRun();
      this.emit();
    }
  }

  toggleFusionMode(): void {
    if (this.phase !== 'BUILD') return;
    this.audio.playUiClick();
    if (this.fusionMode) {
      this.fusionMode = false;
      this.fusionSourceUid = null;
      this.emit();
      return;
    }

    let sourceUid: string | null = null;
    if (this.selectedCell) {
      const p = this.prismSystem.getAtCell(this.selectedCell.row, this.selectedCell.col);
      if (p) sourceUid = p.uid;
    } else if (this.selectedInventoryUid) {
      sourceUid = this.selectedInventoryUid;
    }

    if (sourceUid) {
      this.fusionMode = true;
      this.fusionSourceUid = sourceUid;
      this.emit();
    }
  }

  executeQuickFusion(targetUid: string): void {
    if (!this.fusionSourceUid) return;
    const target = this.prismSystem.getByUid(targetUid);
    if (!target) return;
    this.fusionMode = true;
    const res = this.prismSystem.fusePrisms(this.fusionSourceUid, targetUid);
    if (res.ok && res.result) {
      this.onFusionSucceeded(res.result.row, res.result.col, res.result.prismId, res.resultName, res.recipeId);
    }
  }

  chooseWaveReward(rewardId: string): void {
    if (this.phase !== 'WAVE_REWARD') return;
    const opt = this.rewardOptions.find((r) => r.id === rewardId);
    if (!opt) return;
    this.audio.playPlacePrism();

    if (opt.kind === 'prism' && opt.prismId) {
      this.prismSystem.addToInventory(opt.prismId, 1);
      SaveSystem.recordDiscovery(opt.prismId);
    } else if (opt.kind === 'heal' && opt.healAmount) {
      this.hp = Math.min(this.maxHp, this.hp + opt.healAmount);
    } else if (opt.kind === 'upgrade_prism' && opt.targetUid) {
      this.prismSystem.upgradePlaced(opt.targetUid);
      this.audio.playFusion();
    } else if (opt.kind === 'shards' && opt.shardAmount) {
      this.runShards += opt.shardAmount;
      this.audio.playShardCollect();
      this.effects.spawnShardOrbs(CORE_POS.x, CORE_POS.y - 80, 6, this.isReducedMotion());
    } else if (opt.kind === 'relic' && opt.relicId) {
      if (!this.relics.includes(opt.relicId)) {
        this.relics.push(opt.relicId);
        const rel = RELIC_REGISTRY[opt.relicId];
        this.showToast('Relic Acquired', rel.name, rel.accentColor);
      }
      this.audio.playFusion();
    } else if (opt.kind === 'stat_boost' && opt.statKey && opt.statAmount) {
      if (opt.statKey === 'damage') this.runDamageMult += opt.statAmount;
      if (opt.statKey === 'crit') this.runCritBonus += opt.statAmount;
      if (opt.statKey === 'crit_damage') this.runCritDmgBonus += opt.statAmount;
      if (opt.statKey === 'bounces') this.runBounceBonus += opt.statAmount;
      if (opt.statKey === 'burn') this.runBurnMult += opt.statAmount;
      if (opt.statKey === 'frost') this.runFrostMult += opt.statAmount;
    }

    this.rewardOptions = [];
    this.wave += 1;
    this.turn = 1;
    this.spawnCurrentWave();
    this.phase = 'BUILD';
    this.autoSaveRun();
    this.emit();
  }

  // ============================================================================
  // UPDATE & SIMULATION TICK
  // ============================================================================

  private update(dt: number): void {
    this.elapsedTime += dt;
    const reduced = this.isReducedMotion();

    // Smoothly interpolate background parallax even during idle BUILD phase
    const pLerp = Math.min(1, dt * 4.5);
    this.parallaxX += (this.targetParallaxX - this.parallaxX) * pLerp;
    this.parallaxY += (this.targetParallaxY - this.parallaxY) * pLerp;

    if (this.phase === 'MENU' || this.phase === 'PAUSED') return;

    this.prismSystem.updateVisuals(dt, reduced);
    this.effects.update(dt);

    if (this.waveBannerTimer > 0) {
      this.waveBannerTimer -= dt;
      if (this.waveBannerTimer <= 0) {
        this.waveBanner = null;
        this.emit();
      }
    }

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toastBanner = null;
        this.emit();
      }
    }

    if (this.shakeStrength > 0) {
      this.shakeStrength = Math.max(0, this.shakeStrength - dt * 28);
    }
    if (this.screenFlash.alpha > 0) {
      this.screenFlash.alpha = Math.max(0, this.screenFlash.alpha - dt * 1.6);
    }

    // Safely freeze physics & enemy timers while Level-Up modal is open
    if (this.phase === 'LEVEL_UP' || this.phase === 'WAVE_REWARD') return;

    const simDt = dt * (this.phase === 'SIMULATING' ? this.speedMultiplier : 1);

    this.enemySystem.update(
      simDt,
      (damage, sx, sy) => this.damageCore(damage, sx, sy),
      (x, y, color, count) => this.effects.spawnBurst(x, y, color, count, 140, reduced)
    );

    if (this.phase === 'SIMULATING') {
      this.orbController.updateEchoes(simDt, (pos, color) => {
        this.effects.spawnRing(pos.x, pos.y, 34, color);
      });

      const fusionMult =
        this.metaStats.fusionBonusMult * (this.dailyConfig?.fusionBonusMult ?? 1.0);

      PhysicsController.step(
        {
          dt: simDt,
          orbs: this.orbController.orbs,
          prismSystem: this.prismSystem,
          enemySystem: this.enemySystem,
          fusionBonusMult: fusionMult,
          globalCurveForce: this.dailyConfig?.globalCurveForce ?? 0,
          maxOrbsCap: this.orbController.maxOrbsCap,
          burnMult: this.metaStats.burnMult * this.runBurnMult,
          frostMult: this.metaStats.frostMult * this.runFrostMult,
          knockbackMult: this.metaStats.knockbackMult,
          relics: new Set(this.relics),
        },
        {
          onWallBounce: (orb, x, y) => {
            this.audio.playWallBounce();
            this.effects.spawnBurst(x, y, orb.color, 4, 80, reduced);
          },
          onPrismTriggered: (_orb, prism, x, y) => {
            this.combo += 1;
            this.maxCombo = Math.max(this.maxCombo, this.combo);
            this.advanceObjective('obj_combo', this.combo);
            this.runStats.prismsTriggered += 1;
            this.score += 12 * Math.min(5, Math.ceil(this.combo / 2));
            const def = PRISM_REGISTRY[prism.prismId];
            this.audio.playPrismHit(this.combo, def.category);
            this.effects.spawnBurst(x, y, def.color, 7, 115, reduced);
          },
          onEnemyStruck: (_orb, enemy, dmg, isCrit) => {
            this.combo += 1;
            this.maxCombo = Math.max(this.maxCombo, this.combo);
            this.advanceObjective('obj_combo', this.combo);
            this.runStats.damageDealt += dmg;
            this.audio.playEnemyHit(isCrit);
            this.effects.spawnBurst(
              enemy.x,
              enemy.y,
              isCrit ? '#DDAFBE' : enemy.color,
              isCrit ? 11 : 6,
              125,
              reduced
            );
            if (isCrit) this.addShake(3.2);
          },
          onOrbExpired: (orb) => {
            this.effects.spawnBurst(orb.x, orb.y, orb.color, 6, 90, reduced);
          },
          onKill: (enemy) => {
            this.grantEnemyKillRewards(enemy, true);
          },
          onText: (x, y, text, color, isCrit) => this.effects.spawnText(x, y, text, color, isCrit),
          onBurst: (x, y, color, count) => this.effects.spawnBurst(x, y, color, count, 145, reduced),
          onRing: (x, y, maxR, color) => this.effects.spawnRing(x, y, maxR, color),
          onArc: (x1, y1, x2, y2, color) => this.effects.spawnArc(x1, y1, x2, y2, color),
          onShake: (amt) => this.addShake(amt),
          onExplosionSfx: () => this.audio.playExplosion(),
          spawnChildOrb: (params) => this.orbController.spawnChildOrb(params),
          queueEcho: (task) => this.orbController.queueEcho(task),
          random: () => this.rng.next(),
        }
      );

      // Prune defeated enemies immediately so wave-clear & level-up checks see exact living count
      this.enemySystem.pruneDead();

      // If a level-up paused combat mid-step, wait for player selection before checking wave clear
      if ((this.phase as GamePhase) === 'LEVEL_UP') return;

      if (this.enemySystem.enemies.length === 0) {
        this.orbController.clear();
        this.handleWaveCleared();
      } else if (this.orbController.orbs.length === 0 && this.orbController.echoQueue.length === 0) {
        this.finishSimulationTurn();
      }
    } else if (this.phase === 'ENEMY_TURN') {
      this.enemyTurnTimer -= dt;
      if (this.enemyTurnTimer <= 0 && this.enemySystem.projectiles.length === 0) {
        if (this.hp <= 0) {
          this.finishRun(false);
        } else if (this.enemySystem.enemies.length === 0) {
          this.handleWaveCleared();
        } else {
          this.turn += 1;
          this.phase = 'BUILD';
          this.autoSaveRun();
          this.emit();
        }
      }
    }
  }

  private finishSimulationTurn(): void {
    // Chromatic Mend Relic: 8x combo restores +5 Core HP at end of shot
    if (this.combo >= 8 && this.relics.includes('chromatic_mend') && this.hp < this.maxHp) {
      this.hp = Math.min(this.maxHp, this.hp + 5);
      this.effects.spawnText(CORE_POS.x, CORE_POS.y - 42, '+5 HP MEND', '#367A5F', true);
      this.effects.spawnRing(CORE_POS.x, CORE_POS.y, 58, '#367A5F');
    }

    this.phase = 'ENEMY_TURN';
    this.enemyTurnTimer = 0.48;
    const reduced = this.isReducedMotion();
    this.enemySystem.beginEnemyStep(
      { frostMult: this.metaStats.frostMult * this.runFrostMult },
      {
        onKill: (enemy) => {
          this.grantEnemyKillRewards(enemy, false);
        },
        onText: (x, y, text, color, isCrit) => this.effects.spawnText(x, y, text, color, isCrit),
        onBurst: (x, y, color, count) => this.effects.spawnBurst(x, y, color, count, 130, reduced),
        onRing: (x, y, maxR, color) => this.effects.spawnRing(x, y, maxR, color),
        onArc: (x1, y1, x2, y2, color) => this.effects.spawnArc(x1, y1, x2, y2, color),
        onShake: (amt) => this.addShake(amt),
        onExplosionSfx: () => this.audio.playExplosion(),
        onCoreHit: (dmg, attacker) => this.damageCore(dmg, attacker.x, attacker.y),
      }
    );
    this.emit();
  }

  private damageCore(rawDamage: number, sourceX: number, sourceY: number): void {
    if (this.phase === 'VICTORY' || this.phase === 'GAME_OVER' || this.phase === 'MENU') return;
    const actual = Math.max(2, rawDamage - this.coreArmor);
    this.hp = Math.max(0, this.hp - actual);
    this.audio.playCoreDamage();
    this.addShake(7);
    this.triggerScreenFlash('#DDAFBE', 0.25);
    this.effects.spawnText(CORE_POS.x, CORE_POS.y - 34, `-${actual} HP`, '#B55B34', true);
    this.effects.spawnRing(sourceX, sourceY, 55, '#B55B34');
    if (this.hp <= 0) {
      this.finishRun(false);
    } else {
      this.emit();
    }
  }

  private handleWaveCleared(): void {
    const bp = WaveDirector.getWaveBlueprint(this.wave, this.dailyConfig);
    this.audio.playWaveClear();
    this.runShards += bp.shardReward;
    this.score += 220 + this.wave * 60;
    this.triggerScreenFlash('#B7DCCB', 0.22);
    this.effects.spawnShardOrbs(ARENA_WIDTH * 0.5, 210, 6, this.isReducedMotion());

    // Luminous Mend permanent upgrade: heal Core after each cleared wave
    if (this.metaStats.waveRecoveryHp > 0 && this.hp < this.maxHp) {
      const healed = Math.min(this.maxHp - this.hp, this.metaStats.waveRecoveryHp);
      this.hp += healed;
      if (healed > 0) {
        this.effects.spawnText(CORE_POS.x, CORE_POS.y - 38, `+${healed} HP`, '#367A5F');
      }
    }

    if (this.wave >= this.maxWaves) {
      this.finishRun(true);
      return;
    }

    this.rewardOptions = WaveDirector.generateRewards({
      wave: this.wave,
      hp: this.hp,
      maxHp: this.maxHp,
      placedPrisms: this.prismSystem.placed,
      ownedRelics: this.relics,
      fusionDraftBias: this.metaStats.fusionDraftBias,
      rng: this.rng,
    });
    this.phase = 'WAVE_REWARD';
    this.emit();
  }

  private finishRun(won: boolean): void {
    if (this.phase === 'VICTORY' || this.phase === 'GAME_OVER' || this.phase === 'MENU') return;
    this.orbController.clear();
    const dailyMult = this.mode === 'daily' && this.dailyConfig ? this.dailyConfig.rewardMultiplier : 1.0;
    const baseShards = this.runShards + (won ? 85 : 14);
    const earnedMetaShards = Math.round(baseShards * this.metaStats.shardGainMult * dailyMult);
    const earnedAccountXp = Math.round(
      this.kills * 6 + this.wave * 24 + (won ? 140 : 25) + this.levelUpsThisRun * 18
    );

    const rating =
      this.mode === 'daily' && this.dailyConfig
        ? DailyChallengeSystem.computeRating({
            won,
            wave: this.wave,
            targetWaves: this.dailyConfig.targetWaves,
            hpRatio: this.hp / Math.max(1, this.maxHp),
            score: this.score,
          })
        : undefined;

    const outcome = SaveSystem.recordRunOutcome({
      mode: this.mode,
      dailyDateKey: this.dailyConfig?.dateKey,
      dailyCompletionBonus: this.dailyConfig?.completionBonusShards,
      wave: this.wave,
      won,
      score: this.score,
      kills: this.kills,
      fusions: this.runStats.fusionsPerformed,
      levelUps: this.levelUpsThisRun,
      earnedShards: earnedMetaShards,
      earnedAccountXp,
      rating,
    });

    this.runStats.earnedMetaShards = earnedMetaShards;
    this.runStats.earnedAccountXp = earnedAccountXp;
    this.runStats.completionBonusShards = outcome.dailyBonusGranted;
    this.runStats.rating = rating;

    if (won) {
      CrazyGamesService.happytime();
    }

    this.phase = won ? 'VICTORY' : 'GAME_OVER';
    this.emit();
  }

  private addShake(amount: number): void {
    const s = SaveSystem.load().settings;
    if (!s.screenShake || s.reducedMotion) return;
    this.shakeStrength = Math.min(12, this.shakeStrength + amount);
  }

  private triggerScreenFlash(color: string, alpha: number): void {
    if (this.isReducedMotion()) return;
    this.screenFlash = { color, alpha };
  }

  private isReducedMotion(): boolean {
    return SaveSystem.load().settings.reducedMotion;
  }

  private render(): void {
    if (!this.ctx || this.phase === 'MENU') return;
    const shakeX = this.shakeStrength > 0.1 ? (Math.random() - 0.5) * this.shakeStrength : 0;
    const shakeY = this.shakeStrength > 0.1 ? (Math.random() - 0.5) * this.shakeStrength : 0;

    const compatibleSet = new Set(this.computeCompatibleTargets().map((t) => t.uid));

    ArenaRenderer.draw(this.ctx, {
      phase: this.phase,
      time: this.elapsedTime,
      shellId: this.shellId,
      hp: this.hp,
      maxHp: this.maxHp,
      prismSystem: this.prismSystem,
      enemySystem: this.enemySystem,
      orbController: this.orbController,
      effects: this.effects,
      selectedCell: this.selectedCell,
      compatibleTargetUids: compatibleSet,
      fusionSourceUid: this.fusionMode ? this.fusionSourceUid : null,
      trajectoryAssist: SaveSystem.load().settings.trajectoryAssist,
      shakeX,
      shakeY,
      parallaxX: this.parallaxX,
      parallaxY: this.parallaxY,
      screenFlash: this.screenFlash,
      reducedMotion: this.isReducedMotion(),
    });
  }

  private computeCompatibleTargets(): Array<{ uid: string; label: string; isRecipe: boolean }> {
    let source: { uid: string; prismId: PrismId; tier: number; fused?: any } | null = null;
    if (this.fusionMode && this.fusionSourceUid) {
      source =
        this.prismSystem.getByUid(this.fusionSourceUid) ||
        this.prismSystem.inventory.find((i) => i.uid === this.fusionSourceUid) ||
        null;
    } else if (this.selectedCell) {
      source = this.prismSystem.getAtCell(this.selectedCell.row, this.selectedCell.col) || null;
    } else if (this.selectedInventoryUid) {
      source = this.prismSystem.inventory.find((i) => i.uid === this.selectedInventoryUid) || null;
    }

    if (!source) return [];
    return FusionSystem.getCompatiblePlacedTargets(source, this.prismSystem.placed).map((t) => ({
      uid: t.uid,
      label: t.label,
      isRecipe: t.isRecipe,
    }));
  }

  getSnapshot(): GameSnapshot {
    return {
      phase: this.phase,
      mode: this.mode,
      wave: this.wave,
      maxWaves: this.maxWaves,
      turn: this.turn,
      hp: this.hp,
      maxHp: this.maxHp,
      coreArmor: this.coreArmor,
      score: this.score,
      runShards: this.runShards,
      runLevel: this.runLevel,
      runXp: this.runXp,
      xpToNext: this.xpToNext,
      combo: this.combo,
      maxCombo: this.maxCombo,
      kills: this.kills,
      shellId: this.shellId,
      relics: [...this.relics],
      objectives: this.objectives.map((o) => ({ ...o })),
      placedPrisms: this.prismSystem.placed.map((p) => ({ ...p })),
      inventory: this.prismSystem.inventory.map((i) => ({ ...i })),
      maxPlacedPrisms: this.prismSystem.maxPlaced,
      selectedCell: this.selectedCell ? { ...this.selectedCell } : null,
      selectedInventoryUid: this.selectedInventoryUid,
      fusionMode: this.fusionMode,
      fusionSourceUid: this.fusionSourceUid,
      compatibleTargets: this.computeCompatibleTargets(),
      rewardOptions: [...this.rewardOptions],
      levelUpChoices: [...this.levelUpChoices],
      speedMultiplier: this.speedMultiplier,
      activeOrbCount: this.orbController.orbs.length,
      enemyCount: this.enemySystem.enemies.length,
      waveBanner: this.waveBanner ? { ...this.waveBanner } : null,
      toastBanner: this.toastBanner ? { ...this.toastBanner } : null,
      dailyConfig: this.dailyConfig,
      runStats: { ...this.runStats },
      tutorialStep: this.tutorialStep,
    };
  }
}
