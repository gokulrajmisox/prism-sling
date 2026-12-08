import { ALL_PRISM_IDS, PRISM_REGISTRY } from './PrismRegistry';
import { SeededRNG } from './rng';
import { LevelUpChoice, PrismId, RelicDefinition, RelicId, RunObjective } from './types';

export const RELIC_REGISTRY: Record<RelicId, RelicDefinition> = {
  glass_capacitor: {
    id: 'glass_capacitor',
    name: 'Glass Capacitor',
    description: 'First prism hit each shot amplifies orb damage by +35%.',
    accentColor: '#3E6E99',
  },
  chromatic_mend: {
    id: 'chromatic_mend',
    name: 'Chromatic Mend',
    description: 'Reaching an 8× combo restores +5 Core HP at the end of the shot.',
    accentColor: '#367A5F',
  },
  kinetic_battery: {
    id: 'kinetic_battery',
    name: 'Kinetic Battery',
    description: 'Every wall bounce increases orb damage by +7% during its flight.',
    accentColor: '#9E781E',
  },
  shatter_catalyst: {
    id: 'shatter_catalyst',
    name: 'Shatter Catalyst',
    description: 'Defeating an enemy launches 2 crystal shards at nearby foes.',
    accentColor: '#B55B34',
  },
  harmonic_lens: {
    id: 'harmonic_lens',
    name: 'Harmonic Lens',
    description: 'All prisms gain +22% potency and enemies grant +15% bonus XP.',
    accentColor: '#665299',
  },
};

export const ALL_RELIC_IDS: RelicId[] = Object.keys(RELIC_REGISTRY) as RelicId[];

export class LevelSystem {
  /** Balanced in-run XP curve: early levels arrive quickly, later levels scale meaningfully */
  static xpForRunLevel(level: number): number {
    return Math.round(42 + (level - 1) * 30 + Math.pow(level - 1, 1.52) * 14);
  }

  /** Persistent Player Account XP curve */
  static xpForAccountLevel(level: number): number {
    return Math.round(140 + (level - 1) * 95 + Math.pow(level - 1, 1.45) * 40);
  }

  /** Creates 3 optional tactical objectives for a run that reward bonus Prism Shards */
  static createRunObjectives(isDaily: boolean): RunObjective[] {
    return [
      {
        id: 'obj_combo',
        title: 'Reach a 10× Combo',
        progress: 0,
        target: 10,
        rewardShards: isDaily ? 28 : 20,
        completed: false,
      },
      {
        id: 'obj_fusion',
        title: 'Craft 1 Prism Fusion',
        progress: 0,
        target: 1,
        rewardShards: isDaily ? 34 : 24,
        completed: false,
      },
      {
        id: 'obj_kills',
        title: 'Shatter 20 Enemies',
        progress: 0,
        target: 20,
        rewardShards: isDaily ? 32 : 22,
        completed: false,
      },
    ];
  }

  /** Generates 3 varied, meaningful upgrade choices when leveling up mid-run */
  static generateLevelUpChoices(params: {
    runLevel: number;
    wave: number;
    hp: number;
    maxHp: number;
    ownedRelics: RelicId[];
    rng: SeededRNG;
  }): LevelUpChoice[] {
    const { runLevel, wave, hp, maxHp, ownedRelics, rng } = params;
    const pool: LevelUpChoice[] = [
      {
        id: `lu_dmg_${runLevel}`,
        title: 'Refractive Surge',
        subtitle: '+18% orb base damage for the rest of this run.',
        tag: 'Offense',
        accentColor: '#B55B34',
        effect: { type: 'damage', amount: 0.18 },
      },
      {
        id: `lu_crit_${runLevel}`,
        title: 'Diamond Edge',
        subtitle: '+10% Critical chance and +25% Critical damage.',
        tag: 'Precision',
        accentColor: '#A14663',
        effect: { type: 'crit', chance: 0.1, damage: 0.25 },
      },
      {
        id: `lu_bounce_${runLevel}`,
        title: 'Elastic Resonance',
        subtitle: '+2 max orb bounces and +8% projectile velocity.',
        tag: 'Mobility',
        accentColor: '#3E6E99',
        effect: { type: 'bounces', amount: 2, speed: 0.08 },
      },
      {
        id: `lu_burn_${runLevel}`,
        title: 'Solar Intensity',
        subtitle: '+35% Burn damage from Flame prisms & Ember shell.',
        tag: 'Elemental',
        accentColor: '#C26B46',
        effect: { type: 'burn_boost', amount: 0.35 },
      },
      {
        id: `lu_frost_${runLevel}`,
        title: 'Glacial Shatter',
        subtitle: '+35% Frost chill & shatter bonus damage.',
        tag: 'Elemental',
        accentColor: '#37739C',
        effect: { type: 'frost_boost', amount: 0.35 },
      },
      {
        id: `lu_shards_${runLevel}`,
        title: 'Shard Vein',
        subtitle: 'Immediately collect +28 Prism Shards.',
        tag: 'Economy',
        accentColor: '#8F6A14',
        effect: { type: 'shards', amount: 28 },
      },
    ];

    // Add healing / max HP option (prioritized when injured)
    const healChoice: LevelUpChoice = {
      id: `lu_heal_${runLevel}`,
      title: 'Porcelain Mend',
      subtitle: 'Restore +26 Core HP and gain +10 Max HP.',
      tag: 'Defense',
      accentColor: '#367A5F',
      effect: { type: 'heal', amount: 26, maxHpBonus: 10 },
    };

    // Add a fresh prism card option
    const eligiblePrisms = ALL_PRISM_IDS.filter((id) => {
      const r = PRISM_REGISTRY[id].rarity;
      if (wave <= 2 && r === 'legendary') return false;
      return true;
    });
    const pickedPrism: PrismId = rng.pick(eligiblePrisms);
    const pDef = PRISM_REGISTRY[pickedPrism];
    const prismChoice: LevelUpChoice = {
      id: `lu_prism_${pickedPrism}_${runLevel}`,
      title: `Draft ${pDef.name}`,
      subtitle: `${pDef.shortDesc} — added to your tray immediately.`,
      tag: 'New Prism',
      accentColor: pDef.accentColor,
      effect: { type: 'prism', prismId: pickedPrism },
    };

    // Offer an unowned Relic every other level or at random
    const unownedRelics = ALL_RELIC_IDS.filter((r) => !ownedRelics.includes(r));
    const result: LevelUpChoice[] = [];

    if (unownedRelics.length > 0 && (runLevel % 2 === 0 || rng.next() < 0.45)) {
      const relicId = rng.pick(unownedRelics);
      const relic = RELIC_REGISTRY[relicId];
      result.push({
        id: `lu_relic_${relicId}_${runLevel}`,
        title: relic.name,
        subtitle: relic.description,
        tag: 'Relic',
        accentColor: relic.accentColor,
        effect: { type: 'relic', relicId },
      });
    } else {
      result.push(prismChoice);
    }

    if (hp < maxHp * 0.72) {
      result.push(healChoice);
    } else {
      pool.push(healChoice);
    }

    const shuffled = rng.shuffle(pool);
    for (const cand of shuffled) {
      if (result.length >= 3) break;
      result.push(cand);
    }

    return result.slice(0, 3);
  }
}
