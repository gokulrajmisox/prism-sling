import { ALL_ORB_SHELL_IDS } from './OrbShellRegistry';
import { ALL_PRISM_IDS } from './PrismRegistry';
import { getLocalDateKey, hashString, SeededRNG } from './rng';
import { DailyChallengeConfig, DailyModifierId, OrbShellId, PrismId } from './types';

interface ModifierTemplate {
  id: DailyModifierId;
  name: string;
  description: string;
  titlePrefix: string;
  rewardBoost: number;
}

const MODIFIER_POOL: ModifierTemplate[] = [
  {
    id: 'double_speed',
    name: 'Hypervelocity',
    description: 'Orbs travel at 1.6× velocity with extra bounces.',
    titlePrefix: 'Photon Rush',
    rewardBoost: 0.2,
  },
  {
    id: 'limited_prisms',
    name: 'Minimalist Grid',
    description: 'Maximum 4 prisms allowed on the 4×4 grid at once.',
    titlePrefix: 'Sparse Optics',
    rewardBoost: 0.3,
  },
  {
    id: 'random_loadout',
    name: 'Wild Draft',
    description: 'Start with 4 unusual randomized prisms including an Advanced crystal.',
    titlePrefix: 'Prismatic Draft',
    rewardBoost: 0.2,
  },
  {
    id: 'fast_enemies',
    name: 'Blitz Advance',
    description: 'Enemies march 35% farther per turn and have +15% HP.',
    titlePrefix: 'Vanguard Blitz',
    rewardBoost: 0.35,
  },
  {
    id: 'one_hit_enemies',
    name: 'Glass Arena',
    description: 'Non-boss enemies shatter in 1 hit, but Core HP is halved.',
    titlePrefix: 'Shatterpoint',
    rewardBoost: 0.25,
  },
  {
    id: 'fragile_core',
    name: 'Thin Shield',
    description: 'Core starts at 60% HP — protect the defense line carefully.',
    titlePrefix: 'Last Line',
    rewardBoost: 0.3,
  },
  {
    id: 'curved_physics',
    name: 'Gravity Drift',
    description: 'All orbs experience a subtle lateral optical curve in flight.',
    titlePrefix: 'Coriolis Arc',
    rewardBoost: 0.25,
  },
  {
    id: 'fusion_surge',
    name: 'Harmonic Surge',
    description: 'Fused prisms deal +60% bonus power; start with a ready fusion pair.',
    titlePrefix: 'Fusion Crucible',
    rewardBoost: 0.2,
  },
];

const FUSION_READY_PAIRS: Array<[PrismId, PrismId]> = [
  ['reflector', 'flame'],
  ['splitter', 'shock'],
  ['refractor', 'frost'],
  ['critical', 'pierce'],
  ['burst', 'nova'],
  ['gravity', 'void'],
  ['portal', 'echo'],
];

export class DailyChallengeSystem {
  static getTodayKey(): string {
    return getLocalDateKey(new Date());
  }

  static generateForDate(dateKey: string = this.getTodayKey()): DailyChallengeConfig {
    const seed = hashString(`PRISM_SLING_DAILY_${dateKey}`);
    const rng = new SeededRNG(seed);

    const shuffledMods = rng.shuffle(MODIFIER_POOL);
    const primaryMod = shuffledMods[0];
    const secondaryMod =
      shuffledMods.find(
        (m) =>
          m.id !== primaryMod.id &&
          !(
            (primaryMod.id === 'one_hit_enemies' && m.id === 'fragile_core') ||
            (primaryMod.id === 'fragile_core' && m.id === 'one_hit_enemies')
          )
      ) || shuffledMods[1];

    const mods = [primaryMod, secondaryMod];
    const modIds = new Set(mods.map((m) => m.id));

    const startingShell: OrbShellId = rng.pick(ALL_ORB_SHELL_IDS);

    let startingPrisms: PrismId[];
    if (modIds.has('fusion_surge')) {
      const pair = rng.pick(FUSION_READY_PAIRS);
      const third = rng.pick(ALL_PRISM_IDS.filter((p) => p !== pair[0] && p !== pair[1]));
      startingPrisms = [pair[0], pair[1], third];
    } else if (modIds.has('random_loadout')) {
      const pool = rng.shuffle(ALL_PRISM_IDS);
      startingPrisms = pool.slice(0, 4);
    } else {
      const directional: PrismId[] = ['reflector', 'splitter', 'refractor', 'rotator', 'gate', 'curve'];
      const damage: PrismId[] = ['flame', 'frost', 'shock', 'pierce', 'burst', 'critical'];
      const utilAdv: PrismId[] = ['magnet', 'echo', 'gravity', 'time', 'portal', 'mirror', 'void', 'nova', 'chain', 'bloom'];
      startingPrisms = [rng.pick(directional), rng.pick(damage), rng.pick(utilAdv)];
    }

    const targetWaves = 8;
    const maxPlacedPrisms = modIds.has('limited_prisms') ? 4 : 7;
    const speedMult = modIds.has('double_speed') ? 1.6 : 1.0;
    const enemySpeedMult = modIds.has('fast_enemies') ? 1.35 : 1.0;
    const enemyHpMult = modIds.has('fast_enemies') ? 1.15 : 1.1;
    const oneHitEnemies = modIds.has('one_hit_enemies');
    const coreHpMult = modIds.has('one_hit_enemies') ? 0.5 : modIds.has('fragile_core') ? 0.6 : 1.0;
    const globalCurveForce = modIds.has('curved_physics') ? (rng.next() > 0.5 ? 1.2 : -1.2) : 0;
    const fusionBonusMult = modIds.has('fusion_surge') ? 1.6 : 1.0;
    const rewardMultiplier = Number((1.15 + primaryMod.rewardBoost + secondaryMod.rewardBoost).toFixed(2));
    const completionBonusShards = Math.round(90 * rewardMultiplier);

    return {
      dateKey,
      seed,
      title: `${primaryMod.titlePrefix} · ${dateKey}`,
      subtitle: `${primaryMod.name} + ${secondaryMod.name}`,
      modifiers: mods.map((m) => ({ id: m.id, name: m.name, description: m.description })),
      startingShell,
      startingPrisms,
      maxPlacedPrisms,
      targetWaves,
      objectiveText: `Clear all ${targetWaves} seeded waves for ${rewardMultiplier}× Shards and a +${completionBonusShards} first-clear bonus.`,
      speedMult,
      enemySpeedMult,
      enemyHpMult,
      oneHitEnemies,
      coreHpMult,
      globalCurveForce,
      fusionBonusMult,
      rewardMultiplier,
      completionBonusShards,
    };
  }

  static computeRating(params: {
    won: boolean;
    wave: number;
    targetWaves: number;
    hpRatio: number;
    score: number;
  }): 'S' | 'A' | 'B' | 'C' {
    if (params.won && params.hpRatio >= 0.65 && params.score >= 3500) return 'S';
    if (params.won) return 'A';
    if (params.wave >= Math.ceil(params.targetWaves * 0.6)) return 'B';
    return 'C';
  }
}
