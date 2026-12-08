import { CrazyGamesService } from './CrazyGamesService';
import { ENEMY_ARCHETYPES } from './EnemySystem';
import { LevelSystem } from './LevelSystem';
import { ALL_ORB_SHELL_IDS, ORB_SHELL_REGISTRY } from './OrbShellRegistry';
import { ALL_PRISM_IDS } from './PrismRegistry';
import { PERMANENT_UPGRADES, UpgradeSystem } from './UpgradeSystem';
import {
  DailyRecord,
  GameSettings,
  OrbShellId,
  PermanentUpgradeId,
  PrismId,
  SaveData,
  SavedRunState,
} from './types';

const SAVE_KEY = 'prism_sling_save_v2';
const LEGACY_SAVE_KEY = 'prism_sling_save_v1';
const ACTIVE_RUN_KEY = 'prism_sling_active_run_v2';
const CURRENT_VERSION = 2;
const MAX_DAILY_RECORDS = 90;

const VALID_SHELL_SET = new Set<string>(ALL_ORB_SHELL_IDS);
const VALID_PRISM_SET = new Set<string>(ALL_PRISM_IDS);

function createDefaultUpgrades(): Record<PermanentUpgradeId, number> {
  return {
    orb_damage: 0,
    crit_chance: 0,
    crit_damage: 0,
    launch_power: 0,
    orb_speed: 0,
    burn_damage: 0,
    frost_power: 0,
    max_hp: 0,
    starting_hp: 0,
    core_armor: 0,
    enemy_knockback: 0,
    wave_recovery: 0,
    starting_shards: 0,
    xp_gain: 0,
    starting_prism: 0,
    fusion_bonus: 0,
    reward_bonus: 0,
    prism_capacity: 0,
  };
}

export function createDefaultSave(): SaveData {
  return {
    version: CURRENT_VERSION,
    shards: 0,
    totalShardsEarned: 0,
    playerLevel: 1,
    playerXp: 0,
    selectedShell: 'standard',
    unlockedShells: ['standard'],
    upgrades: createDefaultUpgrades(),
    highestWave: 0,
    totalRuns: 0,
    totalWins: 0,
    totalKills: 0,
    totalFusions: 0,
    totalLevelUps: 0,
    bestScore: 0,
    discoveredPrisms: ['reflector', 'splitter', 'flame'],
    discoveredRecipes: [],
    dailyRecords: {},
    settings: {
      sfxEnabled: true,
      sfxVolume: 0.7,
      screenShake: true,
      reducedMotion: false,
      trajectoryAssist: true,
      tutorialCompleted: false,
    },
  };
}

export class SaveSystem {
  private static cache: SaveData | null = null;

  static reload(): SaveData {
    this.cache = null;
    return this.load();
  }

  static load(): SaveData {
    if (this.cache) return this.cache;
    const fallback = createDefaultSave();
    try {
      const raw =
        CrazyGamesService.getDataItem(SAVE_KEY) || CrazyGamesService.getDataItem(LEGACY_SAVE_KEY);
      if (!raw) {
        this.cache = fallback;
        return fallback;
      }
      const parsed = JSON.parse(raw) as unknown;
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        this.cache = fallback;
        return fallback;
      }
      const partial = parsed as Partial<SaveData>;
      const validated = this.validate(partial);
      this.cache = validated;

      // Persist migrated v1->v2 schema only when parsed payload is a genuine prior version save
      if (typeof partial.version === 'number' && partial.version >= 1 && partial.version < CURRENT_VERSION) {
        this.save(validated);
      }
      return validated;
    } catch {
      // Never overwrite potentially recoverable storage on parse/read failure
      this.cache = fallback;
      return fallback;
    }
  }

  static validate(raw: Partial<SaveData>): SaveData {
    const def = createDefaultSave();

    const unlockedShells: OrbShellId[] = Array.isArray(raw.unlockedShells)
      ? (Array.from(
          new Set(['standard', ...raw.unlockedShells.filter((s) => VALID_SHELL_SET.has(s))])
        ) as OrbShellId[])
      : ['standard'];

    const selectedShell: OrbShellId =
      raw.selectedShell && unlockedShells.includes(raw.selectedShell)
        ? raw.selectedShell
        : 'standard';

    const upgrades = createDefaultUpgrades();
    if (raw.upgrades && typeof raw.upgrades === 'object') {
      for (const uDef of PERMANENT_UPGRADES) {
        const val = Number(raw.upgrades[uDef.id]);
        upgrades[uDef.id] = Number.isFinite(val)
          ? Math.max(0, Math.min(uDef.maxLevel, Math.floor(val)))
          : 0;
      }
    }

    const filteredPrisms = Array.isArray(raw.discoveredPrisms)
      ? (Array.from(new Set(raw.discoveredPrisms.filter((p) => VALID_PRISM_SET.has(p)))) as PrismId[])
      : [];
    const discoveredPrisms: PrismId[] =
      filteredPrisms.length > 0 ? filteredPrisms : def.discoveredPrisms;

    const discoveredRecipes: string[] = Array.isArray(raw.discoveredRecipes)
      ? Array.from(new Set(raw.discoveredRecipes.filter((r) => typeof r === 'string')))
      : [];

    const dailyRecords: Record<string, DailyRecord> = {};
    if (raw.dailyRecords && typeof raw.dailyRecords === 'object' && !Array.isArray(raw.dailyRecords)) {
      const entries = Object.entries(raw.dailyRecords)
        .filter(([k, rec]) => {
          return (
            typeof k === 'string' &&
            rec &&
            typeof rec === 'object' &&
            typeof rec.bestScore === 'number' &&
            Number.isFinite(rec.bestScore)
          );
        })
        .sort(([a], [b]) => b.localeCompare(a))
        .slice(0, MAX_DAILY_RECORDS);

      for (const [k, rec] of entries) {
        const bestWaveNum = Number(rec.bestWave);
        dailyRecords[k] = {
          dateKey: k,
          bestScore: Math.max(0, Math.floor(rec.bestScore)),
          bestWave: Number.isFinite(bestWaveNum)
            ? Math.max(1, Math.min(12, Math.floor(bestWaveNum)))
            : 1,
          rating: ['S', 'A', 'B', 'C'].includes(rec.rating) ? rec.rating : 'C',
          completed: Boolean(rec.completed),
          bonusClaimed: Boolean(rec.bonusClaimed),
        };
      }
    }

    const s = (raw.settings && typeof raw.settings === 'object' ? raw.settings : {}) as Partial<GameSettings>;
    const settings: GameSettings = {
      sfxEnabled: typeof s.sfxEnabled === 'boolean' ? s.sfxEnabled : def.settings.sfxEnabled,
      sfxVolume:
        typeof s.sfxVolume === 'number' && Number.isFinite(s.sfxVolume)
          ? Math.max(0, Math.min(1, s.sfxVolume))
          : def.settings.sfxVolume,
      screenShake: typeof s.screenShake === 'boolean' ? s.screenShake : def.settings.screenShake,
      reducedMotion:
        typeof s.reducedMotion === 'boolean' ? s.reducedMotion : def.settings.reducedMotion,
      trajectoryAssist:
        typeof s.trajectoryAssist === 'boolean'
          ? s.trajectoryAssist
          : def.settings.trajectoryAssist,
      tutorialCompleted:
        typeof s.tutorialCompleted === 'boolean'
          ? s.tutorialCompleted
          : def.settings.tutorialCompleted,
    };

    const shardsRaw = Number(raw.shards);
    const shards = Number.isFinite(shardsRaw) ? Math.max(0, Math.floor(shardsRaw)) : 0;
    const totalEarnedRaw = Number(raw.totalShardsEarned);
    const playerLevelRaw = Number(raw.playerLevel);
    const playerXpRaw = Number(raw.playerXp);
    const highestWaveRaw = Number(raw.highestWave);
    const totalRunsRaw = Number(raw.totalRuns);
    const totalWinsRaw = Number(raw.totalWins);
    const totalKillsRaw = Number(raw.totalKills);
    const totalFusionsRaw = Number(raw.totalFusions);
    const totalLevelUpsRaw = Number(raw.totalLevelUps);
    const bestScoreRaw = Number(raw.bestScore);

    return {
      version: CURRENT_VERSION,
      shards,
      totalShardsEarned: Number.isFinite(totalEarnedRaw)
        ? Math.max(shards, Math.floor(totalEarnedRaw))
        : shards,
      playerLevel: Number.isFinite(playerLevelRaw) ? Math.max(1, Math.floor(playerLevelRaw)) : 1,
      playerXp: Number.isFinite(playerXpRaw) ? Math.max(0, Math.floor(playerXpRaw)) : 0,
      selectedShell,
      unlockedShells,
      upgrades,
      highestWave: Number.isFinite(highestWaveRaw)
        ? Math.max(0, Math.min(12, Math.floor(highestWaveRaw)))
        : 0,
      totalRuns: Number.isFinite(totalRunsRaw) ? Math.max(0, Math.floor(totalRunsRaw)) : 0,
      totalWins: Number.isFinite(totalWinsRaw) ? Math.max(0, Math.floor(totalWinsRaw)) : 0,
      totalKills: Number.isFinite(totalKillsRaw) ? Math.max(0, Math.floor(totalKillsRaw)) : 0,
      totalFusions: Number.isFinite(totalFusionsRaw) ? Math.max(0, Math.floor(totalFusionsRaw)) : 0,
      totalLevelUps: Number.isFinite(totalLevelUpsRaw)
        ? Math.max(0, Math.floor(totalLevelUpsRaw))
        : 0,
      bestScore: Number.isFinite(bestScoreRaw) ? Math.max(0, Math.floor(bestScoreRaw)) : 0,
      discoveredPrisms,
      discoveredRecipes,
      dailyRecords,
      settings,
    };
  }

  static save(data: SaveData): void {
    this.cache = data;
    try {
      CrazyGamesService.setDataItem(SAVE_KEY, JSON.stringify(data));
    } catch {
      // Gracefully ignore serialization/storage errors
    }
  }

  static reset(): SaveData {
    const fresh = createDefaultSave();
    this.clearActiveRun();
    this.save(fresh);
    return fresh;
  }

  // ============================================================================
  // ACTIVE RUN PERSISTENCE ("Continue Run" Support)
  // ============================================================================

  static saveActiveRun(run: SavedRunState): void {
    try {
      CrazyGamesService.setDataItem(ACTIVE_RUN_KEY, JSON.stringify(run));
    } catch {
      // ignore storage errors
    }
  }

  static loadActiveRun(): SavedRunState | null {
    try {
      const raw = CrazyGamesService.getDataItem(ACTIVE_RUN_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<SavedRunState>;
      if (
        !parsed ||
        typeof parsed !== 'object' ||
        parsed.version !== CURRENT_VERSION ||
        (parsed.mode !== 'campaign' && parsed.mode !== 'daily') ||
        typeof parsed.wave !== 'number' ||
        !Number.isFinite(parsed.wave) ||
        parsed.wave < 1 ||
        parsed.wave > 12 ||
        typeof parsed.maxWaves !== 'number' ||
        !Number.isFinite(parsed.maxWaves) ||
        parsed.maxWaves < 1 ||
        typeof parsed.hp !== 'number' ||
        !Number.isFinite(parsed.hp) ||
        parsed.hp <= 0 ||
        typeof parsed.maxHp !== 'number' ||
        !Number.isFinite(parsed.maxHp) ||
        parsed.maxHp <= 0 ||
        !Array.isArray(parsed.placedPrisms) ||
        !Array.isArray(parsed.inventory) ||
        !Array.isArray(parsed.enemies)
      ) {
        return null;
      }

      const validPlaced = parsed.placedPrisms.filter(
        (p) =>
          p &&
          typeof p.uid === 'string' &&
          VALID_PRISM_SET.has(p.prismId) &&
          Number.isInteger(p.row) &&
          p.row >= 0 &&
          p.row < 4 &&
          Number.isInteger(p.col) &&
          p.col >= 0 &&
          p.col < 4
      );

      const validInventory = parsed.inventory.filter(
        (i) => i && typeof i.uid === 'string' && VALID_PRISM_SET.has(i.prismId)
      );

      const validEnemies = parsed.enemies.filter(
        (e) =>
          e &&
          Boolean(ENEMY_ARCHETYPES[e.type]) &&
          typeof e.x === 'number' &&
          Number.isFinite(e.x) &&
          typeof e.y === 'number' &&
          Number.isFinite(e.y) &&
          typeof e.hp === 'number' &&
          Number.isFinite(e.hp) &&
          e.hp > 0
      );

      const shellId: OrbShellId =
        parsed.shellId && VALID_SHELL_SET.has(parsed.shellId) ? parsed.shellId : 'standard';

      return {
        ...(parsed as SavedRunState),
        shellId,
        placedPrisms: validPlaced,
        inventory: validInventory,
        enemies: validEnemies,
      };
    } catch {
      return null;
    }
  }

  static clearActiveRun(): void {
    try {
      CrazyGamesService.removeDataItem(ACTIVE_RUN_KEY);
    } catch {
      // ignore
    }
  }

  static updateSettings(partial: Partial<GameSettings>): SaveData {
    const data = this.load();
    const updated: SaveData = {
      ...data,
      settings: { ...data.settings, ...partial },
    };
    this.save(updated);
    return updated;
  }

  static purchaseUpgrade(id: PermanentUpgradeId): { ok: boolean; data: SaveData } {
    const data = this.load();
    const def = PERMANENT_UPGRADES.find((u) => u.id === id);
    if (!def) return { ok: false, data };
    const current = data.upgrades[id] || 0;
    if (current >= def.maxLevel) return { ok: false, data };
    const cost = UpgradeSystem.getCost(def, current);
    if (data.shards < cost) return { ok: false, data };

    const updated: SaveData = {
      ...data,
      shards: data.shards - cost,
      upgrades: { ...data.upgrades, [id]: current + 1 },
    };
    this.save(updated);
    return { ok: true, data: updated };
  }

  static unlockOrSelectShell(
    shellId: OrbShellId
  ): { ok: boolean; action: 'selected' | 'unlocked' | 'insufficient'; data: SaveData } {
    const data = this.load();
    if (data.unlockedShells.includes(shellId)) {
      const updated: SaveData = { ...data, selectedShell: shellId };
      this.save(updated);
      return { ok: true, action: 'selected', data: updated };
    }

    const def = ORB_SHELL_REGISTRY[shellId];
    if (data.shards < def.unlockCost) {
      return { ok: false, action: 'insufficient', data };
    }

    const updated: SaveData = {
      ...data,
      shards: data.shards - def.unlockCost,
      unlockedShells: [...data.unlockedShells, shellId],
      selectedShell: shellId,
    };
    this.save(updated);
    return { ok: true, action: 'unlocked', data: updated };
  }

  static recordDiscovery(prismId?: PrismId, recipeId?: string): SaveData {
    const data = this.load();
    let changed = false;
    const discoveredPrisms = [...data.discoveredPrisms];
    const discoveredRecipes = [...data.discoveredRecipes];
    if (prismId && !discoveredPrisms.includes(prismId)) {
      discoveredPrisms.push(prismId);
      changed = true;
    }
    if (recipeId && !discoveredRecipes.includes(recipeId)) {
      discoveredRecipes.push(recipeId);
      changed = true;
    }
    if (!changed) return data;
    const updated: SaveData = { ...data, discoveredPrisms, discoveredRecipes };
    this.save(updated);
    return updated;
  }

  static recordRunOutcome(params: {
    mode: 'campaign' | 'daily';
    dailyDateKey?: string;
    dailyCompletionBonus?: number;
    wave: number;
    won: boolean;
    score: number;
    kills: number;
    fusions: number;
    levelUps: number;
    earnedShards: number;
    earnedAccountXp: number;
    rating?: 'S' | 'A' | 'B' | 'C';
  }): { data: SaveData; newlyUnlockedShells: OrbShellId[]; dailyBonusGranted: number } {
    this.clearActiveRun();
    const data = this.load();
    const unlockedShells = [...data.unlockedShells];
    const newlyUnlockedShells: OrbShellId[] = [];

    if (params.wave >= 4 && !unlockedShells.includes('ember')) {
      unlockedShells.push('ember');
      newlyUnlockedShells.push('ember');
    }
    if (params.won && params.mode === 'campaign' && !unlockedShells.includes('nova')) {
      unlockedShells.push('nova');
      newlyUnlockedShells.push('nova');
    }

    let dailyBonusGranted = 0;
    const dailyRecords = { ...data.dailyRecords };
    if (params.mode === 'daily' && params.dailyDateKey) {
      const prev = dailyRecords[params.dailyDateKey];
      const rankOrder = { C: 1, B: 2, A: 3, S: 4 };
      const newRating = params.rating || 'C';
      if (params.won && !prev?.bonusClaimed && params.dailyCompletionBonus) {
        dailyBonusGranted = params.dailyCompletionBonus;
      }
      dailyRecords[params.dailyDateKey] = {
        dateKey: params.dailyDateKey,
        bestScore: Math.max(prev?.bestScore || 0, params.score),
        bestWave: Math.max(prev?.bestWave || 1, params.wave),
        rating:
          prev && rankOrder[prev.rating] > rankOrder[newRating] ? prev.rating : newRating,
        completed: Boolean(prev?.completed || params.won),
        bonusClaimed: Boolean(prev?.bonusClaimed || dailyBonusGranted > 0),
      };
    }

    // Account level progression (carry overflow cleanly)
    let playerLevel = data.playerLevel;
    let playerXp = data.playerXp + params.earnedAccountXp;
    while (playerXp >= LevelSystem.xpForAccountLevel(playerLevel)) {
      playerXp -= LevelSystem.xpForAccountLevel(playerLevel);
      playerLevel += 1;
    }

    const totalNewShards = params.earnedShards + dailyBonusGranted;

    const updated: SaveData = this.validate({
      ...data,
      shards: data.shards + totalNewShards,
      totalShardsEarned: data.totalShardsEarned + totalNewShards,
      playerLevel,
      playerXp,
      unlockedShells,
      highestWave: Math.max(data.highestWave, params.wave),
      totalRuns: data.totalRuns + 1,
      totalWins: data.totalWins + (params.won ? 1 : 0),
      totalKills: data.totalKills + params.kills,
      totalFusions: data.totalFusions + params.fusions,
      totalLevelUps: data.totalLevelUps + params.levelUps,
      bestScore: Math.max(data.bestScore, params.score),
      dailyRecords,
    });
    this.save(updated);
    return { data: updated, newlyUnlockedShells, dailyBonusGranted };
  }
}
