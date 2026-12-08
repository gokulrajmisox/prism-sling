import { FUSION_RECIPES } from './FusionSystem';
import { ALL_RELIC_IDS, RELIC_REGISTRY } from './LevelSystem';
import { ALL_PRISM_IDS, PRISM_REGISTRY } from './PrismRegistry';
import { SeededRNG } from './rng';
import { DailyChallengeConfig, EnemyType, PlacedPrism, PrismId, RelicId, RewardOption } from './types';

export interface WaveSpawnSpec {
  type: EnemyType;
  lane: number; // 0..5 horizontal slot
  rowOffset: number; // 0..2 staggered depth
  hpScale?: number;
}

export interface WaveBlueprint {
  wave: number;
  title: string;
  subtitle: string;
  isBoss: boolean;
  shardReward: number;
  spawns: WaveSpawnSpec[];
}

/**
 * 12-Wave Campaign WaveDirector.
 * Each wave presents a distinct tactical layout forcing players to adapt
 * prism placement, orientation, and fusion choices.
 */
export const CAMPAIGN_WAVES: WaveBlueprint[] = [
  {
    wave: 1,
    title: 'Wave 1 · First Refraction',
    subtitle: 'Angle your Reflector to ricochet through the vanguard.',
    isBoss: false,
    shardReward: 24,
    spawns: [
      { type: 'basic', lane: 1, rowOffset: 0 },
      { type: 'basic', lane: 3, rowOffset: 0 },
      { type: 'basic', lane: 4, rowOffset: 1 },
      { type: 'basic', lane: 2, rowOffset: 1 },
    ],
  },
  {
    wave: 2,
    title: 'Wave 2 · Flank Rush',
    subtitle: 'Fast Darts advance quickly down the side lanes.',
    isBoss: false,
    shardReward: 28,
    spawns: [
      { type: 'fast', lane: 0, rowOffset: 0 },
      { type: 'basic', lane: 2, rowOffset: 0 },
      { type: 'basic', lane: 3, rowOffset: 0 },
      { type: 'fast', lane: 5, rowOffset: 0 },
      { type: 'basic', lane: 1, rowOffset: 1 },
      { type: 'basic', lane: 4, rowOffset: 1 },
    ],
  },
  {
    wave: 3,
    title: 'Wave 3 · Shield Wall',
    subtitle: 'Armored Brutes absorb flat damage — use Pierce or Burn.',
    isBoss: false,
    shardReward: 34,
    spawns: [
      { type: 'armored', lane: 1, rowOffset: 0 },
      { type: 'armored', lane: 4, rowOffset: 0 },
      { type: 'basic', lane: 2, rowOffset: 0 },
      { type: 'basic', lane: 3, rowOffset: 0 },
      { type: 'fast', lane: 0, rowOffset: 1 },
      { type: 'fast', lane: 5, rowOffset: 1 },
    ],
  },
  {
    wave: 4,
    title: 'Wave 4 · Crossfire',
    subtitle: 'Ranged Snipers fire at the Core from behind the front line.',
    isBoss: false,
    shardReward: 38,
    spawns: [
      { type: 'basic', lane: 1, rowOffset: 0 },
      { type: 'armored', lane: 3, rowOffset: 0 },
      { type: 'basic', lane: 4, rowOffset: 0 },
      { type: 'ranged', lane: 0, rowOffset: 1 },
      { type: 'ranged', lane: 5, rowOffset: 1 },
      { type: 'fast', lane: 2, rowOffset: 1 },
    ],
  },
  {
    wave: 5,
    title: 'Wave 5 · Volatile Swarm',
    subtitle: 'Detonate Explosive Mines to chain-blast neighboring foes.',
    isBoss: false,
    shardReward: 44,
    spawns: [
      { type: 'explosive', lane: 2, rowOffset: 0 },
      { type: 'explosive', lane: 3, rowOffset: 0 },
      { type: 'basic', lane: 1, rowOffset: 0 },
      { type: 'basic', lane: 4, rowOffset: 0 },
      { type: 'fast', lane: 0, rowOffset: 1 },
      { type: 'fast', lane: 5, rowOffset: 1 },
      { type: 'armored', lane: 2, rowOffset: 1 },
    ],
  },
  {
    wave: 6,
    title: 'Wave 6 · Boss: Aegis Warden',
    subtitle: 'Rotating shield bastion with flanking escorts.',
    isBoss: true,
    shardReward: 75,
    spawns: [
      { type: 'boss_warden', lane: 2.5, rowOffset: 0 },
      { type: 'fast', lane: 0, rowOffset: 0 },
      { type: 'fast', lane: 5, rowOffset: 0 },
      { type: 'ranged', lane: 1, rowOffset: 1 },
      { type: 'ranged', lane: 4, rowOffset: 1 },
    ],
  },
  {
    wave: 7,
    title: 'Wave 7 · Precision Siege',
    subtitle: 'Twin armored escorts guarding a triple sniper battery.',
    isBoss: false,
    shardReward: 50,
    spawns: [
      { type: 'armored', lane: 1, rowOffset: 0 },
      { type: 'armored', lane: 4, rowOffset: 0 },
      { type: 'explosive', lane: 2, rowOffset: 0 },
      { type: 'ranged', lane: 0, rowOffset: 1 },
      { type: 'ranged', lane: 3, rowOffset: 1 },
      { type: 'ranged', lane: 5, rowOffset: 1 },
      { type: 'basic', lane: 2, rowOffset: 2 },
    ],
  },
  {
    wave: 8,
    title: 'Wave 8 · Vanguard Blitz',
    subtitle: 'An Elite Sentinel leads a relentless fast flank.',
    isBoss: false,
    shardReward: 56,
    spawns: [
      { type: 'elite', lane: 2, rowOffset: 0 },
      { type: 'fast', lane: 0, rowOffset: 0 },
      { type: 'fast', lane: 1, rowOffset: 0 },
      { type: 'fast', lane: 4, rowOffset: 0 },
      { type: 'fast', lane: 5, rowOffset: 0 },
      { type: 'explosive', lane: 3, rowOffset: 1 },
      { type: 'ranged', lane: 2, rowOffset: 2 },
    ],
  },
  {
    wave: 9,
    title: 'Wave 9 · Bastion Line',
    subtitle: 'Heavy phalanx — fuse prisms for armor-piercing combos.',
    isBoss: false,
    shardReward: 62,
    spawns: [
      { type: 'armored', lane: 0, rowOffset: 0 },
      { type: 'elite', lane: 2, rowOffset: 0 },
      { type: 'armored', lane: 3, rowOffset: 0 },
      { type: 'armored', lane: 5, rowOffset: 0 },
      { type: 'ranged', lane: 1, rowOffset: 1 },
      { type: 'ranged', lane: 4, rowOffset: 1 },
      { type: 'explosive', lane: 2, rowOffset: 1 },
      { type: 'basic', lane: 3, rowOffset: 2 },
    ],
  },
  {
    wave: 10,
    title: 'Wave 10 · Twin Sentinels',
    subtitle: 'Two Elites advance with volatile mines in the center.',
    isBoss: false,
    shardReward: 70,
    spawns: [
      { type: 'elite', lane: 1, rowOffset: 0 },
      { type: 'elite', lane: 4, rowOffset: 0 },
      { type: 'explosive', lane: 2, rowOffset: 0 },
      { type: 'explosive', lane: 3, rowOffset: 0 },
      { type: 'fast', lane: 0, rowOffset: 1 },
      { type: 'fast', lane: 5, rowOffset: 1 },
      { type: 'ranged', lane: 2, rowOffset: 2 },
      { type: 'ranged', lane: 3, rowOffset: 2 },
    ],
  },
  {
    wave: 11,
    title: 'Wave 11 · The Gauntlet',
    subtitle: 'Every enemy archetype coordinates before the final throne.',
    isBoss: false,
    shardReward: 78,
    spawns: [
      { type: 'armored', lane: 1, rowOffset: 0 },
      { type: 'elite', lane: 3, rowOffset: 0 },
      { type: 'explosive', lane: 2, rowOffset: 0 },
      { type: 'fast', lane: 0, rowOffset: 0 },
      { type: 'fast', lane: 5, rowOffset: 0 },
      { type: 'ranged', lane: 0, rowOffset: 1 },
      { type: 'ranged', lane: 4, rowOffset: 1 },
      { type: 'armored', lane: 5, rowOffset: 1 },
      { type: 'elite', lane: 2, rowOffset: 2 },
    ],
  },
  {
    wave: 12,
    title: 'Wave 12 · The Refractor Sovereign',
    subtitle: 'Final Boss: Multi-phase prism titan with rotating barrier & summons.',
    isBoss: true,
    shardReward: 160,
    spawns: [
      { type: 'boss_sovereign', lane: 2.5, rowOffset: 0 },
      { type: 'armored', lane: 0, rowOffset: 0 },
      { type: 'armored', lane: 5, rowOffset: 0 },
      { type: 'ranged', lane: 1, rowOffset: 1 },
      { type: 'ranged', lane: 4, rowOffset: 1 },
      { type: 'explosive', lane: 2, rowOffset: 1 },
    ],
  },
];

export class WaveDirector {
  static getWaveBlueprint(wave: number, dailyConfig: DailyChallengeConfig | null): WaveBlueprint {
    if (!dailyConfig) {
      const idx = Math.max(0, Math.min(CAMPAIGN_WAVES.length - 1, wave - 1));
      return CAMPAIGN_WAVES[idx];
    }

    // Daily Challenge maps waves 1..8 cleanly to escalated campaign formations ending with Boss
    const mapIdx =
      wave === dailyConfig.targetWaves
        ? 11 // Final Sovereign Boss on wave 8!
        : wave === 4
          ? 5 // Mid-Boss Aegis Warden on wave 4!
          : Math.min(10, Math.floor((wave - 1) * 1.35));
    const base = CAMPAIGN_WAVES[mapIdx];
    return {
      ...base,
      wave,
      title: `Daily Wave ${wave}/${dailyConfig.targetWaves} · ${base.title.split('·')[1]?.trim() || 'Assault'}`,
    };
  }

  /**
   * Generates 3 meaningful, varied reward choices between waves:
   * - Fresh Prisms (biased toward fusion partners when Harmonic Resonance is upgraded!)
   * - Relics, Overclocks, Healing, Shard Caches, and Orb Stat Upgrades
   */
  static generateRewards(params: {
    wave: number;
    hp: number;
    maxHp: number;
    placedPrisms: PlacedPrism[];
    ownedRelics: RelicId[];
    fusionDraftBias: number;
    rng: SeededRNG;
  }): RewardOption[] {
    const { wave, hp, maxHp, placedPrisms, ownedRelics, fusionDraftBias, rng } = params;
    const options: RewardOption[] = [];

    // Find prisms that form a valid cross-category fusion with currently placed prisms
    const fusionPartnerIds = new Set<PrismId>();
    for (const placed of placedPrisms) {
      if (placed.fused) continue;
      for (const r of FUSION_RECIPES) {
        if (r.inputA === placed.prismId) fusionPartnerIds.add(r.inputB);
        if (r.inputB === placed.prismId) fusionPartnerIds.add(r.inputA);
      }
    }

    const pickWeightedPrism = (exclude: Set<PrismId>, allowFusionBias: boolean): PrismId => {
      if (allowFusionBias && fusionPartnerIds.size > 0 && rng.next() < 0.35 + fusionDraftBias) {
        const partners = Array.from(fusionPartnerIds).filter((id) => !exclude.has(id));
        if (partners.length > 0) return rng.pick(partners);
      }
      const candidates = ALL_PRISM_IDS.filter((id) => {
        if (exclude.has(id)) return false;
        const rarity = PRISM_REGISTRY[id].rarity;
        if (wave <= 2 && (rarity === 'rare' || rarity === 'legendary')) return false;
        if (wave <= 5 && rarity === 'legendary') return false;
        return true;
      });
      if (candidates.length === 0) return rng.pick(ALL_PRISM_IDS);
      return rng.pick(candidates);
    };

    const chosenPrisms = new Set<PrismId>();

    // Option 1: Always a fresh Prism (with smart fusion-synergy detection!)
    const p1 = pickWeightedPrism(chosenPrisms, true);
    chosenPrisms.add(p1);
    const def1 = PRISM_REGISTRY[p1];
    const isPartner = fusionPartnerIds.has(p1);
    options.push({
      id: `rew_prism_${p1}_${wave}_1`,
      kind: 'prism',
      categoryLabel: isPartner ? 'Fusion Synergy' : 'New Prism',
      title: def1.name,
      subtitle: isPartner ? `${def1.shortDesc} · Fuses with your grid!` : def1.shortDesc,
      prismId: p1,
      accentColor: def1.accentColor,
    });

    // Option 2: Overclock placed prism, Relic (especially after Wave 3/6/9), or second Prism
    const upgradable = placedPrisms.filter((p) => p.tier < 3);
    const unownedRelics = ALL_RELIC_IDS.filter((r) => !ownedRelics.includes(r));

    if (unownedRelics.length > 0 && (wave === 3 || wave === 6 || wave === 9 || rng.next() < 0.25)) {
      const relicId = rng.pick(unownedRelics);
      const relic = RELIC_REGISTRY[relicId];
      options.push({
        id: `rew_relic_${relicId}_${wave}`,
        kind: 'relic',
        categoryLabel: 'Rare Relic',
        title: relic.name,
        subtitle: relic.description,
        relicId,
        accentColor: relic.accentColor,
      });
    } else if (upgradable.length > 0 && rng.next() < 0.48) {
      const target = rng.pick(upgradable);
      const tDef = PRISM_REGISTRY[target.prismId];
      const name = target.fused ? target.fused.fusedName : tDef.name;
      options.push({
        id: `rew_upg_${target.uid}_${wave}`,
        kind: 'upgrade_prism',
        categoryLabel: 'Prism Overclock',
        title: `Overclock ${name}`,
        subtitle: `Upgrade placed prism to Tier ${target.tier + 1} (+40% power).`,
        targetUid: target.uid,
        prismId: target.prismId,
        accentColor: '#8F6A14',
      });
    } else {
      const p2 = pickWeightedPrism(chosenPrisms, false);
      chosenPrisms.add(p2);
      const def2 = PRISM_REGISTRY[p2];
      options.push({
        id: `rew_prism_${p2}_${wave}_2`,
        kind: 'prism',
        categoryLabel: 'New Prism',
        title: def2.name,
        subtitle: def2.shortDesc,
        prismId: p2,
        accentColor: def2.accentColor,
      });
    }

    // Option 3: Core Repair if injured, Shard Cache, or Stat Overcharge
    if (hp < maxHp * 0.78) {
      const healAmt = Math.round(maxHp * 0.35);
      options.push({
        id: `rew_heal_${wave}`,
        kind: 'heal',
        categoryLabel: 'Core Repair',
        title: `Restore +${healAmt} Core HP`,
        subtitle: 'Mends crystal core plating before the next wave.',
        healAmount: healAmt,
        accentColor: '#367A5F',
      });
    } else {
      const roll = rng.next();
      if (roll < 0.32) {
        const shardAmt = 28 + wave * 4;
        options.push({
          id: `rew_shards_${wave}`,
          kind: 'shards',
          categoryLabel: 'Prism Shards',
          title: `Collect +${shardAmt} Shards`,
          subtitle: 'Boost your permanent upgrade economy after this run.',
          shardAmount: shardAmt,
          accentColor: '#8F6A14',
        });
      } else if (roll < 0.6) {
        options.push({
          id: `rew_dmg_${wave}`,
          kind: 'stat_boost',
          categoryLabel: 'Orb Enhancement',
          title: 'Prismatic Lens +18% DMG',
          subtitle: 'Permanently boosts orb impact damage for this run.',
          statKey: 'damage',
          statAmount: 0.18,
          accentColor: '#B55B34',
        });
      } else if (roll < 0.82) {
        options.push({
          id: `rew_crit_${wave}`,
          kind: 'stat_boost',
          categoryLabel: 'Orb Enhancement',
          title: 'Precision Polish +12% Crit',
          subtitle: 'Raises base orb critical strike chance for this run.',
          statKey: 'crit',
          statAmount: 0.12,
          accentColor: '#A14663',
        });
      } else {
        options.push({
          id: `rew_bounce_${wave}`,
          kind: 'stat_boost',
          categoryLabel: 'Orb Enhancement',
          title: 'Kinetic Tuning +2 Bounces',
          subtitle: 'Increases max ricochets per launched orb this run.',
          statKey: 'bounces',
          statAmount: 2,
          accentColor: '#3E6E99',
        });
      }
    }

    return options;
  }
}
