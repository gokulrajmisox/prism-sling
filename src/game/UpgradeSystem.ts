import { PermanentUpgradeDef, PermanentUpgradeId, SaveData, UpgradeCategory } from './types';

export const UPGRADE_CATEGORIES: Array<{
  id: UpgradeCategory;
  label: string;
  subtitle: string;
  pastel: string;
  ink: string;
}> = [
  {
    id: 'offensive',
    label: 'Offensive',
    subtitle: 'Damage, crits, velocity & elements',
    pastel: '#EFC0A7',
    ink: '#B55B34',
  },
  {
    id: 'defensive',
    label: 'Defensive',
    subtitle: 'Core vitality, armor & knockback',
    pastel: '#B7DCCB',
    ink: '#367A5F',
  },
  {
    id: 'utility',
    label: 'Utility',
    subtitle: 'Economy, XP, grid & fusion resonance',
    pastel: '#C8B9E8',
    ink: '#665299',
  },
];

export const PERMANENT_UPGRADES: PermanentUpgradeDef[] = [
  // ================= OFFENSIVE (7) =================
  {
    id: 'orb_damage',
    category: 'offensive',
    name: 'Refractive Core',
    description: 'Boosts base orb impact damage across every shot.',
    iconName: 'zap',
    maxLevel: 6,
    baseCost: 55,
    costStep: 50,
    formatValue: (lvl) => `+${lvl * 10}% DMG`,
  },
  {
    id: 'crit_chance',
    category: 'offensive',
    name: 'Focal Calibration',
    description: 'Raises baseline critical-hit chance on all launched orbs.',
    iconName: 'target',
    maxLevel: 5,
    baseCost: 60,
    costStep: 55,
    formatValue: (lvl) => `${8 + lvl * 4}% Crit`,
  },
  {
    id: 'crit_damage',
    category: 'offensive',
    name: 'Facet Amplifier',
    description: 'Increases the damage multiplier of every critical strike.',
    iconName: 'flame',
    maxLevel: 5,
    baseCost: 65,
    costStep: 60,
    formatValue: (lvl) => `${Math.round((1.75 + lvl * 0.15) * 100)}% Crit DMG`,
  },
  {
    id: 'launch_power',
    category: 'offensive',
    name: 'Sling Tension',
    description: 'Adds ricochet endurance and launch impulse to every orb.',
    iconName: 'arrow-up-right',
    maxLevel: 5,
    baseCost: 55,
    costStep: 50,
    formatValue: (lvl) => `+${lvl} Bnc · +${lvl * 4}% Pwr`,
  },
  {
    id: 'orb_speed',
    category: 'offensive',
    name: 'Photon Drive',
    description: 'Increases projectile speed for snappier ricochet chains.',
    iconName: 'wind',
    maxLevel: 5,
    baseCost: 45,
    costStep: 42,
    formatValue: (lvl) => `+${lvl * 5}% Speed`,
  },
  {
    id: 'burn_damage',
    category: 'offensive',
    name: 'Solar Tempering',
    description: 'Amplifies Burn DoT inflicted by Flame prisms and Ember Orb.',
    iconName: 'sun',
    maxLevel: 5,
    baseCost: 50,
    costStep: 45,
    formatValue: (lvl) => `+${lvl * 18}% Burn`,
  },
  {
    id: 'frost_power',
    category: 'offensive',
    name: 'Cryo Lattice',
    description: 'Deepens Frost slow and increases shatter damage on chilled foes.',
    iconName: 'snowflake',
    maxLevel: 5,
    baseCost: 50,
    costStep: 45,
    formatValue: (lvl) => `+${lvl * 15}% Frost`,
  },

  // ================= DEFENSIVE (5) =================
  {
    id: 'max_hp',
    category: 'defensive',
    name: 'Core Integrity',
    description: 'Raises maximum Player Core HP for every run.',
    iconName: 'heart',
    maxLevel: 6,
    baseCost: 50,
    costStep: 45,
    formatValue: (lvl) => `${100 + lvl * 15} Max HP`,
  },
  {
    id: 'starting_hp',
    category: 'defensive',
    name: 'Porcelain Buffer',
    description: 'Grants extra bonus starting shield HP at the beginning of each run.',
    iconName: 'shield-plus',
    maxLevel: 5,
    baseCost: 55,
    costStep: 50,
    formatValue: (lvl) => `+${lvl * 10} Start HP`,
  },
  {
    id: 'core_armor',
    category: 'defensive',
    name: 'Aegis Plating',
    description: 'Reduces incoming enemy damage to the Core by a flat amount.',
    iconName: 'shield',
    maxLevel: 5,
    baseCost: 65,
    costStep: 60,
    formatValue: (lvl) => `-${lvl * 2} DMG taken`,
  },
  {
    id: 'enemy_knockback',
    category: 'defensive',
    name: 'Kinetic Repulsion',
    description: 'Pushes enemies further back from the defense line on orb impact.',
    iconName: 'move-up',
    maxLevel: 5,
    baseCost: 50,
    costStep: 48,
    formatValue: (lvl) => `+${lvl * 14}% Knockback`,
  },
  {
    id: 'wave_recovery',
    category: 'defensive',
    name: 'Luminous Mend',
    description: 'Automatically repairs the Core after every cleared wave.',
    iconName: 'sparkles',
    maxLevel: 5,
    baseCost: 60,
    costStep: 55,
    formatValue: (lvl) => `+${lvl * 6} HP / Wave`,
  },

  // ================= UTILITY (6) =================
  {
    id: 'starting_shards',
    category: 'utility',
    name: 'Crystal Reserve',
    description: 'Begin every run with bonus Prism Shards already collected.',
    iconName: 'gem',
    maxLevel: 5,
    baseCost: 50,
    costStep: 48,
    formatValue: (lvl) => `+${lvl * 15} Start Shards`,
  },
  {
    id: 'xp_gain',
    category: 'utility',
    name: 'Prism Attunement',
    description: 'Increases XP gained from enemies for faster in-run level-ups.',
    iconName: 'trending-up',
    maxLevel: 5,
    baseCost: 55,
    costStep: 50,
    formatValue: (lvl) => `+${lvl * 12}% XP Gain`,
  },
  {
    id: 'prism_capacity',
    category: 'utility',
    name: 'Grid Capacitors',
    description: 'Expands maximum simultaneous prisms active on the 4×4 grid.',
    iconName: 'grid',
    maxLevel: 4,
    baseCost: 80,
    costStep: 80,
    formatValue: (lvl) => `${5 + lvl} Max Prisms`,
  },
  {
    id: 'starting_prism',
    category: 'utility',
    name: 'Tactical Reserve',
    description: 'Adds extra starting prisms to your tray at Wave 1.',
    iconName: 'layers',
    maxLevel: 2,
    baseCost: 110,
    costStep: 145,
    formatValue: (lvl) => `${3 + lvl} Start Prisms`,
  },
  {
    id: 'fusion_bonus',
    category: 'utility',
    name: 'Harmonic Resonance',
    description: 'Amplifies fused prism power and raises fusion-partner draft odds.',
    iconName: 'merge',
    maxLevel: 5,
    baseCost: 70,
    costStep: 65,
    formatValue: (lvl) => `+${lvl * 14}% Fusion`,
  },
  {
    id: 'reward_bonus',
    category: 'utility',
    name: 'Shard Harvester',
    description: 'Multiplies permanent Prism Shards earned at the end of runs.',
    iconName: 'coins',
    maxLevel: 5,
    baseCost: 60,
    costStep: 55,
    formatValue: (lvl) => `+${lvl * 12}% Rewards`,
  },
];

export interface ComputedMetaStats {
  maxHp: number;
  startingHpBonus: number;
  damageMult: number;
  critDamageMult: number;
  bonusBounces: number;
  launchPowerMult: number;
  speedMult: number;
  baseCritChance: number;
  burnMult: number;
  frostMult: number;
  knockbackMult: number;
  waveRecoveryHp: number;
  maxPlacedPrisms: number;
  startingRunShards: number;
  xpGainMult: number;
  shardGainMult: number;
  fusionBonusMult: number;
  fusionDraftBias: number;
  coreArmor: number;
  bonusStartingPrisms: number;
}

export class UpgradeSystem {
  static getCost(def: PermanentUpgradeDef, currentLevel: number): number {
    if (currentLevel >= def.maxLevel) return 0;
    return Math.round(def.baseCost + currentLevel * def.costStep + currentLevel * currentLevel * 9);
  }

  static getByCategory(category: UpgradeCategory): PermanentUpgradeDef[] {
    return PERMANENT_UPGRADES.filter((u) => u.category === category);
  }

  static countAffordable(save: SaveData): number {
    let count = 0;
    for (const def of PERMANENT_UPGRADES) {
      const lvl = save.upgrades[def.id] || 0;
      if (lvl < def.maxLevel && save.shards >= this.getCost(def, lvl)) count++;
    }
    return count;
  }

  static computeStats(save: SaveData): ComputedMetaStats {
    const u = save.upgrades;
    return {
      maxHp: 100 + (u.max_hp || 0) * 15,
      startingHpBonus: (u.starting_hp || 0) * 10,
      damageMult: 1 + (u.orb_damage || 0) * 0.1,
      critDamageMult: 1.75 + (u.crit_damage || 0) * 0.15,
      bonusBounces: u.launch_power || 0,
      launchPowerMult: 1 + (u.launch_power || 0) * 0.04,
      speedMult: 1 + (u.orb_speed || 0) * 0.05,
      baseCritChance: 0.08 + (u.crit_chance || 0) * 0.04,
      burnMult: 1 + (u.burn_damage || 0) * 0.18,
      frostMult: 1 + (u.frost_power || 0) * 0.15,
      knockbackMult: 1 + (u.enemy_knockback || 0) * 0.14,
      waveRecoveryHp: (u.wave_recovery || 0) * 6,
      maxPlacedPrisms: 5 + (u.prism_capacity || 0),
      startingRunShards: (u.starting_shards || 0) * 15,
      xpGainMult: 1 + (u.xp_gain || 0) * 0.12,
      shardGainMult: 1 + (u.reward_bonus || 0) * 0.12,
      fusionBonusMult: 1 + (u.fusion_bonus || 0) * 0.14,
      fusionDraftBias: (u.fusion_bonus || 0) * 0.12,
      coreArmor: (u.core_armor || 0) * 2,
      bonusStartingPrisms: u.starting_prism || 0,
    };
  }
}
