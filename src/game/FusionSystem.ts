import { PRISM_REGISTRY } from './PrismRegistry';
import { FusionRecipe, FusedMetadata, PlacedPrism, PrismId } from './types';

/**
 * Data-driven cross-category fusion recipes.
 * Additionally, any two identical non-max-tier prisms can Overclock-fuse into Tier + 1.
 */
export const FUSION_RECIPES: FusionRecipe[] = [
  {
    id: 'solar_mirror',
    inputA: 'reflector',
    inputB: 'flame',
    resultBase: 'reflector',
    secondaryPrismId: 'flame',
    fusedName: 'Solar Mirror',
    bonusDesc: 'Reflects with +35% DMG & ignites intense Solar Burn.',
    color: '#C26B46',
  },
  {
    id: 'arc_splitter',
    inputA: 'splitter',
    inputB: 'shock',
    resultBase: 'splitter',
    secondaryPrismId: 'shock',
    fusedName: 'Arc Splitter',
    bonusDesc: 'Splits orb AND supercharges every beam with Chain Lightning.',
    color: '#9E781E',
  },
  {
    id: 'cryo_lens',
    inputA: 'refractor',
    inputB: 'frost',
    resultBase: 'refractor',
    secondaryPrismId: 'frost',
    fusedName: 'Cryo Lens',
    bonusDesc: 'Bends path with +2 Pierce and infuses deep Cryo Frost.',
    color: '#3E6E99',
  },
  {
    id: 'rail_focus',
    inputA: 'critical',
    inputB: 'pierce',
    resultBase: 'critical',
    secondaryPrismId: 'pierce',
    fusedName: 'Rail Focus',
    bonusDesc: 'Grants lethal Crit surge + armor-shredding Rail Pierce.',
    color: '#A14663',
  },
  {
    id: 'supernova_matrix',
    inputA: 'burst',
    inputB: 'nova',
    resultBase: 'nova',
    secondaryPrismId: 'burst',
    fusedName: 'Supernova Matrix',
    bonusDesc: 'Detonates a wide blast wave AND launches radial micro-shards.',
    color: '#A87D20',
  },
  {
    id: 'singularity_core',
    inputA: 'gravity',
    inputB: 'void',
    resultBase: 'void',
    secondaryPrismId: 'gravity',
    fusedName: 'Singularity Core',
    bonusDesc: 'Continuously pulls foes into a rapid-charging Void Singularity.',
    color: '#665299',
  },
  {
    id: 'quantum_relay',
    inputA: 'portal',
    inputB: 'echo',
    resultBase: 'portal',
    secondaryPrismId: 'echo',
    fusedName: 'Quantum Relay',
    bonusDesc: 'Teleports the orb AND fires a delayed spectral Echo duplicate.',
    color: '#2F7D76',
  },
  {
    id: 'tesla_lattice',
    inputA: 'magnet',
    inputB: 'chain',
    resultBase: 'magnet',
    secondaryPrismId: 'chain',
    fusedName: 'Tesla Lattice',
    bonusDesc: 'Guides orbs onto enemies and tethers them with shared damage.',
    color: '#6E5AA3',
  },
  {
    id: 'chrono_garden',
    inputA: 'time',
    inputB: 'bloom',
    resultBase: 'bloom',
    secondaryPrismId: 'time',
    fusedName: 'Chrono Garden',
    bonusDesc: 'Slows enemies in field while auto-firing rapid homing petals.',
    color: '#367A5F',
  },
  {
    id: 'phase_twin',
    inputA: 'gate',
    inputB: 'mirror',
    resultBase: 'gate',
    secondaryPrismId: 'mirror',
    fusedName: 'Phase Twin',
    bonusDesc: 'One-way hyper-boost diode that also spawns a mirrored twin orb.',
    color: '#5662A3',
  },
  {
    id: 'chaos_spiral',
    inputA: 'curve',
    inputB: 'wild',
    resultBase: 'curve',
    secondaryPrismId: 'wild',
    fusedName: 'Chaos Spiral',
    bonusDesc: 'Curves orb trajectory while firing 2 random high-impact effects.',
    color: '#964964',
  },
  {
    id: 'sovereign_array',
    inputA: 'rotator',
    inputB: 'legendary',
    resultBase: 'legendary',
    secondaryPrismId: 'rotator',
    fusedName: 'Sovereign Array',
    bonusDesc: 'Precision turret aiming with Tri-Element Crit and Astral Shards.',
    color: '#8F6A14',
  },
  {
    id: 'thermal_shock',
    inputA: 'flame',
    inputB: 'frost',
    resultBase: 'flame',
    secondaryPrismId: 'frost',
    fusedName: 'Thermal Shock',
    bonusDesc: 'Simultaneously burns and chills targets for shattering damage.',
    color: '#37739C',
  },
  {
    id: 'overload_coil',
    inputA: 'burst',
    inputB: 'shock',
    resultBase: 'burst',
    secondaryPrismId: 'shock',
    fusedName: 'Overload Coil',
    bonusDesc: 'Blast wave explosion + chain lightning arcs across clustered foes.',
    color: '#B55B34',
  },
];

export interface FusionMatch {
  type: 'recipe' | 'overclock';
  recipe?: FusionRecipe;
  resultName: string;
  resultTier: number;
  resultBase: PrismId;
  fusedMeta?: FusedMetadata;
  description: string;
}

export class FusionSystem {
  static findRecipe(a: PrismId, b: PrismId): FusionRecipe | undefined {
    return FUSION_RECIPES.find(
      (r) => (r.inputA === a && r.inputB === b) || (r.inputA === b && r.inputB === a)
    );
  }

  static checkCompatibility(
    source: { prismId: PrismId; tier: number; fused?: FusedMetadata },
    target: { prismId: PrismId; tier: number; fused?: FusedMetadata }
  ): FusionMatch | null {
    // 1. Check cross-category synergy recipe (only when neither is already a different fused hybrid, or allow upgrading same hybrid)
    if (!source.fused && !target.fused) {
      const recipe = this.findRecipe(source.prismId, target.prismId);
      if (recipe) {
        const nextTier = Math.min(3, Math.max(source.tier, target.tier) + 1);
        return {
          type: 'recipe',
          recipe,
          resultName: recipe.fusedName,
          resultTier: nextTier,
          resultBase: recipe.resultBase,
          fusedMeta: {
            recipeId: recipe.id,
            fusedName: recipe.fusedName,
            secondaryPrismId: recipe.secondaryPrismId,
            bonusDesc: recipe.bonusDesc,
            color: recipe.color,
          },
          description: recipe.bonusDesc,
        };
      }
    }

    // 2. Check same-prism Overclock fusion (Tier 1+1 -> Tier 2, Tier 2+2 -> Tier 3)
    const sameBase = source.prismId === target.prismId;
    const sameHybrid = (source.fused?.recipeId ?? '') === (target.fused?.recipeId ?? '');
    if (sameBase && sameHybrid && source.tier < 3 && target.tier < 3) {
      const nextTier = Math.min(3, Math.max(source.tier, target.tier) + 1);
      const baseDef = PRISM_REGISTRY[source.prismId];
      const baseName = source.fused ? source.fused.fusedName : baseDef.name;
      return {
        type: 'overclock',
        resultName: `${baseName} Mk.${nextTier}`,
        resultTier: nextTier,
        resultBase: source.prismId,
        fusedMeta: source.fused,
        description: `Overclocked Tier ${nextTier}: +40% prism potency and enhanced radius.`,
      };
    }

    return null;
  }

  static getCompatiblePlacedTargets(
    source: { uid: string; prismId: PrismId; tier: number; fused?: FusedMetadata },
    placed: PlacedPrism[]
  ): Array<{ uid: string; label: string; isRecipe: boolean; match: FusionMatch }> {
    const results: Array<{ uid: string; label: string; isRecipe: boolean; match: FusionMatch }> = [];
    for (const p of placed) {
      if (p.uid === source.uid) continue;
      const match = this.checkCompatibility(source, p);
      if (match) {
        results.push({
          uid: p.uid,
          label: match.resultName,
          isRecipe: match.type === 'recipe',
          match,
        });
      }
    }
    return results;
  }
}
