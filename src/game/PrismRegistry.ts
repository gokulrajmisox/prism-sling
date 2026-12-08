import {
  BloomPrism,
  BurstPrism,
  ChainPrism,
  CriticalPrism,
  CurvePrism,
  EchoPrism,
  FlamePrism,
  FrostPrism,
  GatePrism,
  GravityPrism,
  LegendaryPrism,
  MagnetPrism,
  MirrorPrism,
  NovaPrism,
  PiercePrism,
  PortalPrism,
  Prism,
  ReflectorPrism,
  RefractorPrism,
  RotatorPrism,
  ShockPrism,
  SplitterPrism,
  TimePrism,
  VoidPrism,
  WildPrism,
} from './Prism';
import { PrismCategory, PrismDefinition, PrismId } from './types';

/**
 * Data-driven registry for all 24 optical prisms styled in the curated light pastel palette:
 * - Powder Blue (#A9CBE8) & Periwinkle (#B6BFE8) -> Directional Prisms
 * - Peach (#EFC0A7), Dusty Rose (#DDAFBE), Butter Yellow (#F0D99A) -> Damage Prisms
 * - Soft Mint (#B7DCCB) & Seafoam (#A7D8D3) -> Utility Prisms
 * - Lavender (#C8B9E8) & Butter Yellow (#F0D99A) -> Advanced Prisms
 *
 * Each prism has a soft pastel body `color` and a darker refined ink `accentColor`
 * for crisp WCAG readability on the Warm Porcelain (#EEECE6) arena.
 */
export const PRISM_REGISTRY: Record<PrismId, PrismDefinition> = {
  // ================= DIRECTIONAL PRISMS (6) =================
  reflector: {
    id: 'reflector',
    name: 'Reflector',
    category: 'directional',
    shortDesc: 'Mirrors orb angle +20% DMG',
    detailDesc:
      'Precision frosted mirror plane. Ricochets incoming orbs cleanly across its angled facet while boosting speed by 12% and damage by 20%.',
    color: '#A9CBE8',
    accentColor: '#3E6E99',
    rotatable: true,
    rarity: 'common',
    radius: 22,
    cooldown: 0.14,
    basePower: 1.2,
    iconKey: 'reflector',
  },
  splitter: {
    id: 'splitter',
    name: 'Splitter',
    category: 'directional',
    shortDesc: 'Splits orb into 2 beams',
    detailDesc:
      'Divides any passing orb into 2 diverging projectiles at ±22° (3 beams at Tier 2+). Essential for clearing wide enemy formations.',
    color: '#A7D8D3',
    accentColor: '#2E7A73',
    rotatable: true,
    rarity: 'common',
    radius: 22,
    cooldown: 0.25,
    basePower: 0.78,
    iconKey: 'splitter',
  },
  refractor: {
    id: 'refractor',
    name: 'Refractor',
    category: 'directional',
    shortDesc: 'Bends path +35° & +1 Pierce',
    detailDesc:
      'Bends an orb trajectory by 35° in its oriented direction and hardens the beam with +1 enemy penetration and +16% damage.',
    color: '#B6BFE8',
    accentColor: '#4E5B9E',
    rotatable: true,
    rarity: 'common',
    radius: 22,
    cooldown: 0.18,
    basePower: 1.16,
    iconKey: 'refractor',
  },
  rotator: {
    id: 'rotator',
    name: 'Rotator',
    category: 'directional',
    shortDesc: 'Redirects orb along arrow',
    detailDesc:
      'Captures any incoming orb regardless of approach angle and routes it cleanly along the prism arrow with +15% velocity.',
    color: '#A9CBE8',
    accentColor: '#35638A',
    rotatable: true,
    rarity: 'common',
    radius: 22,
    cooldown: 0.18,
    basePower: 1.15,
    iconKey: 'rotator',
  },
  gate: {
    id: 'gate',
    name: 'Gate Prism',
    category: 'directional',
    shortDesc: 'One-way boost or bounce',
    detailDesc:
      'Optical diode: orbs entering with the arrow pass through with +32% speed and +35% damage; orbs hitting the reverse face reflect sharply.',
    color: '#B6BFE8',
    accentColor: '#5662A3',
    rotatable: true,
    rarity: 'uncommon',
    radius: 22,
    cooldown: 0.16,
    basePower: 1.35,
    iconKey: 'gate',
  },
  curve: {
    id: 'curve',
    name: 'Curve Prism',
    category: 'directional',
    shortDesc: 'Applies smooth curved arc',
    detailDesc:
      'Imparts continuous lateral spin so the orb arcs smoothly left or right (set by rotation) to bend around shields and flank backlines.',
    color: '#A9CBE8',
    accentColor: '#426F96',
    rotatable: true,
    rarity: 'uncommon',
    radius: 22,
    cooldown: 0.22,
    basePower: 1.15,
    iconKey: 'curve',
  },

  // ================= DAMAGE PRISMS (6) =================
  flame: {
    id: 'flame',
    name: 'Flame Prism',
    category: 'damage',
    shortDesc: 'Ignites orb with Burn DoT',
    detailDesc:
      'Infuses passing orbs with warm solar heat. Struck enemies burn for damage over 3 enemy turns, bypassing armor.',
    color: '#EFC0A7',
    accentColor: '#B55B34',
    rotatable: false,
    rarity: 'common',
    radius: 22,
    cooldown: 0.2,
    basePower: 9,
    iconKey: 'flame',
  },
  frost: {
    id: 'frost',
    name: 'Frost Prism',
    category: 'damage',
    shortDesc: 'Chills & slows enemies 45%',
    detailDesc:
      'Coats the orb in pale glacial crystals. Struck enemies are chilled for 2 turns, cutting their advance distance by 45%.',
    color: '#A9CBE8',
    accentColor: '#37739C',
    rotatable: false,
    rarity: 'common',
    radius: 22,
    cooldown: 0.2,
    basePower: 1.1,
    iconKey: 'frost',
  },
  shock: {
    id: 'shock',
    name: 'Shock Prism',
    category: 'damage',
    shortDesc: 'Chains arcs to 2 foes',
    detailDesc:
      'Supercharges the orb so hits arc bright voltaic sparks to up to 2 nearby enemies (more at higher tiers) for 55% damage.',
    color: '#F0D99A',
    accentColor: '#9E781E',
    rotatable: false,
    rarity: 'uncommon',
    radius: 22,
    cooldown: 0.2,
    basePower: 2,
    iconKey: 'shock',
  },
  pierce: {
    id: 'pierce',
    name: 'Pierce Prism',
    category: 'damage',
    shortDesc: '+3 Pierce & shreds Armor',
    detailDesc:
      'Hones the orb into a focused glass lance that slices straight through 3 enemies without deflecting and ignores enemy armor.',
    color: '#DDAFBE',
    accentColor: '#9C4A66',
    rotatable: false,
    rarity: 'uncommon',
    radius: 22,
    cooldown: 0.22,
    basePower: 3,
    iconKey: 'pierce',
  },
  burst: {
    id: 'burst',
    name: 'Burst Prism',
    category: 'damage',
    shortDesc: 'Detonates 98px blast wave',
    detailDesc:
      'Whenever an orb triggers this prism, it releases a concussive radial wave dealing area damage and knocking nearby enemies back.',
    color: '#EFC0A7',
    accentColor: '#B85D3B',
    rotatable: false,
    rarity: 'uncommon',
    radius: 22,
    cooldown: 0.24,
    basePower: 24,
    iconKey: 'burst',
  },
  critical: {
    id: 'critical',
    name: 'Critical Prism',
    category: 'damage',
    shortDesc: '+45% Crit & +60% Crit DMG',
    detailDesc:
      'Focuses orb energy into razor-sharp precision, dramatically raising critical strike chance and critical damage multiplier.',
    color: '#DDAFBE',
    accentColor: '#A14663',
    rotatable: false,
    rarity: 'uncommon',
    radius: 22,
    cooldown: 0.22,
    basePower: 0.45,
    iconKey: 'critical',
  },

  // ================= UTILITY PRISMS (6) =================
  magnet: {
    id: 'magnet',
    name: 'Magnet Prism',
    category: 'utility',
    shortDesc: 'Pulls orbs & homes on foes',
    detailDesc:
      'Projects a gentle attractive field that guides nearby orbs into the prism and steers them toward the closest enemy.',
    color: '#B7DCCB',
    accentColor: '#367A5F',
    rotatable: false,
    rarity: 'common',
    radius: 22,
    cooldown: 0.2,
    basePower: 140,
    iconKey: 'magnet',
  },
  echo: {
    id: 'echo',
    name: 'Echo Prism',
    category: 'utility',
    shortDesc: 'Repeats orb after 0.3s',
    detailDesc:
      'Captures the passing orb signature and fires a delayed translucent duplicate along the exact same vector 0.3 seconds later.',
    color: '#A7D8D3',
    accentColor: '#2F7D76',
    rotatable: false,
    rarity: 'uncommon',
    radius: 22,
    cooldown: 0.35,
    basePower: 0.72,
    iconKey: 'echo',
  },
  gravity: {
    id: 'gravity',
    name: 'Gravity Prism',
    category: 'utility',
    shortDesc: 'Pulls or repels enemies',
    detailDesc:
      'Alters local gravity around its cell. Pulls enemies together for AoE combos—or rotate 180° to switch into Repel mode and shove foes back.',
    color: '#B7DCCB',
    accentColor: '#32735B',
    rotatable: true,
    rarity: 'uncommon',
    radius: 22,
    cooldown: 0.22,
    basePower: 155,
    iconKey: 'gravity',
  },
  time: {
    id: 'time',
    name: 'Time Prism',
    category: 'utility',
    shortDesc: 'Slows field & +1 Bounce',
    detailDesc:
      'Creates a 155px calm chrono field that chills enemies inside and grants passing orbs +1 extra ricochet bounce and +16% damage.',
    color: '#A7D8D3',
    accentColor: '#2D7670',
    rotatable: false,
    rarity: 'rare',
    radius: 22,
    cooldown: 0.24,
    basePower: 155,
    iconKey: 'time',
  },
  portal: {
    id: 'portal',
    name: 'Portal Prism',
    category: 'utility',
    shortDesc: 'Warps orb to linked Portal',
    detailDesc:
      'Teleports the orb instantaneously to another Portal on the grid (or a mirrored exit if solo) with +25% damage.',
    color: '#B7DCCB',
    accentColor: '#2E785D',
    rotatable: true,
    rarity: 'rare',
    radius: 22,
    cooldown: 0.32,
    basePower: 1.25,
    iconKey: 'portal',
  },
  mirror: {
    id: 'mirror',
    name: 'Mirror Prism',
    category: 'utility',
    shortDesc: 'Spawns mirrored twin orb',
    detailDesc:
      'Manifests a symmetric twin projectile on the opposite side of the arena with mirrored horizontal velocity at 78% power.',
    color: '#A7D8D3',
    accentColor: '#357D77',
    rotatable: false,
    rarity: 'rare',
    radius: 22,
    cooldown: 0.3,
    basePower: 0.78,
    iconKey: 'mirror',
  },

  // ================= ADVANCED PRISMS (6) =================
  void: {
    id: 'void',
    name: 'Void Prism',
    category: 'advanced',
    shortDesc: 'Stores 3 hits → Void Wave',
    detailDesc:
      'Absorbs kinetic charge from passing orbs. Every 3rd charge unleashes a wide 185px Void Wave pulling and damaging enemies.',
    color: '#C8B9E8',
    accentColor: '#665299',
    rotatable: false,
    rarity: 'rare',
    radius: 22,
    cooldown: 0.18,
    basePower: 46,
    iconKey: 'void',
  },
  nova: {
    id: 'nova',
    name: 'Nova Prism',
    category: 'advanced',
    shortDesc: 'Fires 6 radial micro-shards',
    detailDesc:
      'Erupts with 6 high-velocity crystal micro-shards in a full 360° ring whenever struck by a primary orb.',
    color: '#F0D99A',
    accentColor: '#9C761B',
    rotatable: false,
    rarity: 'rare',
    radius: 22,
    cooldown: 0.35,
    basePower: 6,
    iconKey: 'nova',
  },
  chain: {
    id: 'chain',
    name: 'Chain Prism',
    category: 'advanced',
    shortDesc: 'Links struck foes (45% share)',
    detailDesc:
      'Marks struck enemies with Resonance Tethers for 2 turns. Damage dealt to any tethered foe echoes 45% to every other tethered foe.',
    color: '#C8B9E8',
    accentColor: '#6E5AA3',
    rotatable: false,
    rarity: 'rare',
    radius: 22,
    cooldown: 0.22,
    basePower: 0.45,
    iconKey: 'chain',
  },
  bloom: {
    id: 'bloom',
    name: 'Bloom Prism',
    category: 'advanced',
    shortDesc: 'Auto-fires seeking petals',
    detailDesc:
      'Pulses automatically during orb flight, spawning up to 3 homing crystal petals toward the closest enemies each turn.',
    color: '#DDAFBE',
    accentColor: '#964964',
    rotatable: false,
    rarity: 'rare',
    radius: 22,
    cooldown: 0.25,
    basePower: 3,
    iconKey: 'bloom',
  },
  wild: {
    id: 'wild',
    name: 'Wild Prism',
    category: 'advanced',
    shortDesc: 'Triggers 2 random effects',
    detailDesc:
      'Playful refractive crystal that channels 2 random high-impact effects (Flame, Frost, Shock, Burst, Crit, Split, or Nova) on every hit.',
    color: '#C8B9E8',
    accentColor: '#75539E',
    rotatable: false,
    rarity: 'rare',
    radius: 22,
    cooldown: 0.26,
    basePower: 2,
    iconKey: 'wild',
  },
  legendary: {
    id: 'legendary',
    name: 'Astral Prism',
    category: 'advanced',
    shortDesc: 'Tri-Element + Crit + Mini-Nova',
    detailDesc:
      'Legendary apex crystal: boosts damage +30%, adds +28% crit, imbues Flame + Frost + Shock simultaneously, and emits 4 astral shards.',
    color: '#F0D99A',
    accentColor: '#8F6A14',
    rotatable: false,
    rarity: 'legendary',
    radius: 23,
    cooldown: 0.28,
    basePower: 1.3,
    iconKey: 'legendary',
  },
};

/**
 * Runtime registry mapping every PrismId to its polymorphic `Prism` class instance.
 * PhysicsController invokes `PRISM_BEHAVIOR_REGISTRY[id].onOrbHit(ctx)` directly.
 */
export const PRISM_BEHAVIOR_REGISTRY: Record<PrismId, Prism> = {
  // Core 5 Basic Prisms
  reflector: new ReflectorPrism(PRISM_REGISTRY.reflector),
  splitter: new SplitterPrism(PRISM_REGISTRY.splitter),
  refractor: new RefractorPrism(PRISM_REGISTRY.refractor),
  flame: new FlamePrism(PRISM_REGISTRY.flame),
  frost: new FrostPrism(PRISM_REGISTRY.frost),
  // Remaining 19 Prisms
  rotator: new RotatorPrism(PRISM_REGISTRY.rotator),
  gate: new GatePrism(PRISM_REGISTRY.gate),
  curve: new CurvePrism(PRISM_REGISTRY.curve),
  shock: new ShockPrism(PRISM_REGISTRY.shock),
  pierce: new PiercePrism(PRISM_REGISTRY.pierce),
  burst: new BurstPrism(PRISM_REGISTRY.burst),
  critical: new CriticalPrism(PRISM_REGISTRY.critical),
  magnet: new MagnetPrism(PRISM_REGISTRY.magnet),
  echo: new EchoPrism(PRISM_REGISTRY.echo),
  gravity: new GravityPrism(PRISM_REGISTRY.gravity),
  time: new TimePrism(PRISM_REGISTRY.time),
  portal: new PortalPrism(PRISM_REGISTRY.portal),
  mirror: new MirrorPrism(PRISM_REGISTRY.mirror),
  void: new VoidPrism(PRISM_REGISTRY.void),
  nova: new NovaPrism(PRISM_REGISTRY.nova),
  chain: new ChainPrism(PRISM_REGISTRY.chain),
  bloom: new BloomPrism(PRISM_REGISTRY.bloom),
  wild: new WildPrism(PRISM_REGISTRY.wild),
  legendary: new LegendaryPrism(PRISM_REGISTRY.legendary),
};

export function getPrismBehavior(id: PrismId): Prism {
  return PRISM_BEHAVIOR_REGISTRY[id];
}

export const ALL_PRISM_IDS: PrismId[] = Object.keys(PRISM_REGISTRY) as PrismId[];

export const PRISM_CATEGORIES: Array<{
  id: PrismCategory;
  label: string;
  color: string;
  inkColor: string;
  shapeLabel: string;
}> = [
  { id: 'directional', label: 'Directional', color: '#A9CBE8', inkColor: '#3E6E99', shapeLabel: 'Diamond' },
  { id: 'damage', label: 'Damage', color: '#EFC0A7', inkColor: '#B55B34', shapeLabel: 'Triangle' },
  { id: 'utility', label: 'Utility', color: '#B7DCCB', inkColor: '#367A5F', shapeLabel: 'Hexagon' },
  { id: 'advanced', label: 'Advanced', color: '#C8B9E8', inkColor: '#665299', shapeLabel: 'Octagon' },
];

export function getPrismsByCategory(category: PrismCategory): PrismDefinition[] {
  return ALL_PRISM_IDS.map((id) => PRISM_REGISTRY[id]).filter((p) => p.category === category);
}
