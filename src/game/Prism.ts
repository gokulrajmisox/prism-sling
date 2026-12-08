import { ActiveOrb, EchoTask, EnemyEntity, PlacedPrism, PrismDefinition, PrismId, Vec2 } from './types';

/**
 * ScriptableObject-style immutable data container for a Prism asset.
 */
export type PrismDataAsset = Readonly<PrismDefinition>;

/**
 * Context passed from PhysicsController into Prism.onOrbHit(ctx).
 * Allows each Prism subclass to mutate orb state, spawn child orbs,
 * trigger area bursts, queue echoes, or teleport without coupling to engine internals.
 */
export interface PrismHitContext {
  orb: ActiveOrb;
  prism: PlacedPrism;
  prismPos: Vec2;
  tierMult: number;
  arenaWidth: number;
  arenaHeight: number;
  allPlacedPrisms: PlacedPrism[];
  enemies: EnemyEntity[];
  getPrismPos: (p: PlacedPrism) => Vec2;
  spawnChildOrb: (params: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    damage: number;
    color: string;
    radius?: number;
    bouncesLeft?: number;
    isSubOrb?: boolean;
    splitGen?: number;
    inheritFrom?: ActiveOrb;
  }) => void;
  queueEcho: (task: EchoTask) => void;
  triggerAreaBlast: (x: number, y: number, radius: number, damage: number, color: string, pullIn?: boolean) => void;
  spawnBurstParticles: (x: number, y: number, color: string, count: number, speed?: number) => void;
  spawnRing: (x: number, y: number, maxRadius: number, color: string) => void;
  spawnCallout: (x: number, y: number, text: string, color: string) => void;
  addScreenShake: (amount: number) => void;
  playExplosionSfx: () => void;
  getPrismBehavior: (id: PrismId) => Prism;
  random: () => number;
}

export interface PrismFieldContext {
  dt: number;
  prism: PlacedPrism;
  prismPos: Vec2;
  tierMult: number;
  orbs: ActiveOrb[];
  enemies: EnemyEntity[];
  spawnChildOrb: PrismHitContext['spawnChildOrb'];
  spawnRing: PrismHitContext['spawnRing'];
  spawnBurstParticles: PrismHitContext['spawnBurstParticles'];
}

/**
 * Abstract Base Class `Prism`
 * Every optical prism implements its own polymorphic `onOrbHit` (and optional `onFieldTick`)
 * backed by a ScriptableObject-style `PrismDataAsset`.
 */
export abstract class Prism {
  public readonly data: PrismDataAsset;

  constructor(data: PrismDataAsset) {
    this.data = Object.freeze({ ...data });
  }

  get id(): PrismId {
    return this.data.id;
  }

  /** Called directly by PhysicsController when an orb collides with this prism. */
  abstract onOrbHit(ctx: PrismHitContext): void;

  /** Optional continuous simulation tick for field/autonomous prisms (Magnet, Gravity, Time, Bloom). */
  onFieldTick?(_ctx: PrismFieldContext): void;

  /** Helper: converts a placed prism's 0..7 rotation step into radians (0 = Up / -PI/2). */
  protected getFacingAngle(prism: PlacedPrism): number {
    return (prism.rotation * Math.PI) / 4 - Math.PI / 2;
  }

  protected setOrbDirection(orb: ActiveOrb, angle: number, speedScale = 1.0): void {
    const speed = Math.max(240, Math.hypot(orb.vx, orb.vy) * speedScale);
    const capped = Math.min(860, speed);
    orb.vx = Math.cos(angle) * capped;
    orb.vy = Math.sin(angle) * capped;
  }
}

// ============================================================================
// CORE FIVE BASIC PRISMS: Reflector, Splitter, Refractor, Flame, Frost
// ============================================================================

export class ReflectorPrism extends Prism {
  onOrbHit(ctx: PrismHitContext): void {
    const { orb, prism, tierMult } = ctx;
    // Mirror plane normal aligned with prism facing angle
    const angle = this.getFacingAngle(prism);
    let nx = Math.cos(angle);
    let ny = Math.sin(angle);
    const dot = orb.vx * nx + orb.vy * ny;
    // Always reflect off whichever face the orb struck
    if (dot > 0) {
      nx = -nx;
      ny = -ny;
    }
    const d = orb.vx * nx + orb.vy * ny;
    const rx = orb.vx - 2 * d * nx;
    const ry = orb.vy - 2 * d * ny;
    const outAngle = Math.atan2(ry, rx);

    this.setOrbDirection(orb, outAngle, 1.12);
    orb.damage *= 1 + 0.2 * tierMult;
    ctx.spawnRing(ctx.prismPos.x, ctx.prismPos.y, 44, this.data.accentColor);
    ctx.spawnCallout(ctx.prismPos.x, ctx.prismPos.y - 24, 'REFLECT', this.data.accentColor);
  }
}

export class SplitterPrism extends Prism {
  onOrbHit(ctx: PrismHitContext): void {
    const { orb, prism, tierMult } = ctx;
    if (orb.splitGen >= 2) {
      orb.damage *= 1 + 0.1 * tierMult;
      return;
    }

    const baseAngle = Math.atan2(orb.vy, orb.vx);
    const speed = Math.hypot(orb.vx, orb.vy);
    const spread = 0.38; // ~22 deg
    const childDmg = orb.damage * (0.76 + (tierMult - 1) * 0.12);

    // Primary orb shifts left
    this.setOrbDirection(orb, baseAngle - spread, 1.02);
    orb.damage = childDmg;
    orb.splitGen += 1;

    // Spawn diverging right twin
    ctx.spawnChildOrb({
      x: ctx.prismPos.x + Math.cos(baseAngle + spread) * 14,
      y: ctx.prismPos.y + Math.sin(baseAngle + spread) * 14,
      vx: Math.cos(baseAngle + spread) * speed * 1.02,
      vy: Math.sin(baseAngle + spread) * speed * 1.02,
      damage: childDmg,
      color: this.data.accentColor,
      bouncesLeft: Math.max(4, orb.bouncesLeft - 1),
      isSubOrb: true,
      splitGen: orb.splitGen,
      inheritFrom: orb,
    });

    // Tier 2+ adds a 3rd center beam!
    if (prism.tier >= 2) {
      ctx.spawnChildOrb({
        x: ctx.prismPos.x + Math.cos(baseAngle) * 14,
        y: ctx.prismPos.y + Math.sin(baseAngle) * 14,
        vx: Math.cos(baseAngle) * speed * 1.06,
        vy: Math.sin(baseAngle) * speed * 1.06,
        damage: childDmg * 0.9,
        color: this.data.accentColor,
        bouncesLeft: Math.max(4, orb.bouncesLeft - 1),
        isSubOrb: true,
        splitGen: orb.splitGen,
        inheritFrom: orb,
      });
    }

    ctx.spawnRing(ctx.prismPos.x, ctx.prismPos.y, 48, this.data.accentColor);
    ctx.spawnCallout(ctx.prismPos.x, ctx.prismPos.y - 24, prism.tier >= 2 ? 'SPLIT ×3' : 'SPLIT ×2', this.data.accentColor);
  }
}

export class RefractorPrism extends Prism {
  onOrbHit(ctx: PrismHitContext): void {
    const { orb, prism, tierMult } = ctx;
    const curAngle = Math.atan2(orb.vy, orb.vx);
    const bendSign = prism.rotation % 2 === 0 ? 1 : -1;
    const bendRad = bendSign * (35 * Math.PI) / 180;
    this.setOrbDirection(orb, curAngle + bendRad, 1.08);
    orb.pierceLeft += prism.tier >= 2 ? 2 : 1;
    orb.damage *= 1 + 0.16 * tierMult;
    ctx.spawnRing(ctx.prismPos.x, ctx.prismPos.y, 42, this.data.accentColor);
    ctx.spawnCallout(ctx.prismPos.x, ctx.prismPos.y - 24, 'REFRACT', this.data.accentColor);
  }
}

export class FlamePrism extends Prism {
  onOrbHit(ctx: PrismHitContext): void {
    const { orb, tierMult } = ctx;
    orb.burnStacks += Math.round(9 * tierMult);
    orb.damage *= 1 + 0.14 * tierMult;
    orb.color = this.data.accentColor;
    ctx.spawnBurstParticles(ctx.prismPos.x, ctx.prismPos.y, this.data.color, 12, 130);
    ctx.spawnCallout(ctx.prismPos.x, ctx.prismPos.y - 24, 'IGNITE', this.data.accentColor);
  }
}

export class FrostPrism extends Prism {
  onOrbHit(ctx: PrismHitContext): void {
    const { orb, tierMult } = ctx;
    orb.frostPower = Math.max(orb.frostPower, 2 + (tierMult > 1.2 ? 1 : 0));
    orb.damage *= 1 + 0.1 * tierMult;
    orb.color = this.data.accentColor;
    ctx.spawnRing(ctx.prismPos.x, ctx.prismPos.y, 50, this.data.color);
    ctx.spawnCallout(ctx.prismPos.x, ctx.prismPos.y - 24, 'FROST', this.data.accentColor);
  }
}

// ============================================================================
// REMAINING 19 PRISM CLASSES (Directional, Damage, Utility, Advanced)
// ============================================================================

export class RotatorPrism extends Prism {
  onOrbHit(ctx: PrismHitContext): void {
    const { orb, prism, tierMult } = ctx;
    const angle = this.getFacingAngle(prism);
    this.setOrbDirection(orb, angle, 1.15);
    orb.x = ctx.prismPos.x + Math.cos(angle) * 12;
    orb.y = ctx.prismPos.y + Math.sin(angle) * 12;
    orb.damage *= 1 + 0.14 * tierMult;
    ctx.spawnRing(ctx.prismPos.x, ctx.prismPos.y, 40, this.data.accentColor);
  }
}

export class GatePrism extends Prism {
  onOrbHit(ctx: PrismHitContext): void {
    const { orb, prism, tierMult } = ctx;
    const angle = this.getFacingAngle(prism);
    const fx = Math.cos(angle);
    const fy = Math.sin(angle);
    const alignment = orb.vx * fx + orb.vy * fy;

    if (alignment >= 0) {
      // Forward pass: optical boost diode!
      this.setOrbDirection(orb, Math.atan2(orb.vy, orb.vx), 1.32);
      orb.damage *= 1 + 0.35 * tierMult;
      ctx.spawnCallout(ctx.prismPos.x, ctx.prismPos.y - 24, 'BOOST +35%', this.data.accentColor);
    } else {
      // Reverse barrier: sharp reflection!
      const d = orb.vx * fx + orb.vy * fy;
      const rx = orb.vx - 2 * d * fx;
      const ry = orb.vy - 2 * d * fy;
      this.setOrbDirection(orb, Math.atan2(ry, rx), 1.05);
      ctx.spawnCallout(ctx.prismPos.x, ctx.prismPos.y - 24, 'GATE BOUNCE', this.data.accentColor);
    }
    ctx.spawnRing(ctx.prismPos.x, ctx.prismPos.y, 44, this.data.accentColor);
  }
}

export class CurvePrism extends Prism {
  onOrbHit(ctx: PrismHitContext): void {
    const { orb, prism, tierMult } = ctx;
    const dir = prism.rotation < 4 ? 1 : -1;
    orb.curveForce = dir * (2.6 + (tierMult - 1) * 0.7);
    orb.curveTimer = 1.65;
    orb.damage *= 1 + 0.15 * tierMult;
    ctx.spawnCallout(ctx.prismPos.x, ctx.prismPos.y - 24, dir > 0 ? 'ARC ↻' : 'ARC ↺', this.data.accentColor);
  }
}

export class ShockPrism extends Prism {
  onOrbHit(ctx: PrismHitContext): void {
    const { orb, prism, tierMult } = ctx;
    orb.shockChains += 2 + (prism.tier - 1);
    orb.damage *= 1 + 0.1 * tierMult;
    orb.color = this.data.accentColor;
    ctx.spawnBurstParticles(ctx.prismPos.x, ctx.prismPos.y, this.data.color, 10, 150);
    ctx.spawnCallout(ctx.prismPos.x, ctx.prismPos.y - 24, 'SHOCK', this.data.accentColor);
  }
}

export class PiercePrism extends Prism {
  onOrbHit(ctx: PrismHitContext): void {
    const { orb, prism, tierMult } = ctx;
    orb.pierceLeft += 3 + (prism.tier - 1) * 2;
    orb.damage *= 1 + 0.16 * tierMult;
    ctx.spawnRing(ctx.prismPos.x, ctx.prismPos.y, 44, this.data.accentColor);
    ctx.spawnCallout(ctx.prismPos.x, ctx.prismPos.y - 24, 'PIERCE +3', this.data.accentColor);
  }
}

export class BurstPrism extends Prism {
  onOrbHit(ctx: PrismHitContext): void {
    const { orb, tierMult } = ctx;
    const radius = 98 + (tierMult - 1) * 26;
    const dmg = Math.round((24 + orb.damage * 0.6) * tierMult);
    ctx.triggerAreaBlast(ctx.prismPos.x, ctx.prismPos.y, radius, dmg, this.data.accentColor, false);
    ctx.playExplosionSfx();
    ctx.addScreenShake(5);
    ctx.spawnCallout(ctx.prismPos.x, ctx.prismPos.y - 26, 'BURST', this.data.accentColor);
  }
}

export class CriticalPrism extends Prism {
  onOrbHit(ctx: PrismHitContext): void {
    const { orb, tierMult } = ctx;
    orb.critChance = Math.min(1, orb.critChance + 0.45 * tierMult);
    orb.critMult += 0.6 * tierMult;
    ctx.spawnRing(ctx.prismPos.x, ctx.prismPos.y, 46, this.data.accentColor);
    ctx.spawnCallout(ctx.prismPos.x, ctx.prismPos.y - 24, 'CRIT SURGE', this.data.accentColor);
  }
}

export class MagnetPrism extends Prism {
  onOrbHit(ctx: PrismHitContext): void {
    const { orb, enemies, tierMult } = ctx;
    // Home gently toward closest enemy!
    if (enemies.length > 0) {
      let best = enemies[0];
      let bestDist = Infinity;
      for (const e of enemies) {
        const d = Math.hypot(e.x - orb.x, e.y - orb.y);
        if (d < bestDist) {
          bestDist = d;
          best = e;
        }
      }
      const aim = Math.atan2(best.y - orb.y, best.x - orb.x);
      this.setOrbDirection(orb, aim, 1.06);
    }
    orb.damage *= 1 + 0.1 * tierMult;
    ctx.spawnCallout(ctx.prismPos.x, ctx.prismPos.y - 24, 'HOMING', this.data.accentColor);
  }

  onFieldTick(ctx: PrismFieldContext): void {
    const radius = 130 * (0.9 + ctx.tierMult * 0.15);
    for (const orb of ctx.orbs) {
      if (orb.prismCooldowns.has(ctx.prism.uid)) continue;
      const dx = ctx.prismPos.x - orb.x;
      const dy = ctx.prismPos.y - orb.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 22 && dist < radius) {
        const pull = (1 - dist / radius) * 340 * ctx.dt;
        orb.vx += (dx / dist) * pull;
        orb.vy += (dy / dist) * pull;
      }
    }
  }
}

export class EchoPrism extends Prism {
  onOrbHit(ctx: PrismHitContext): void {
    const { orb, prism, tierMult } = ctx;
    if (orb.splitGen >= 2) return;
    ctx.queueEcho({
      delay: 0.3,
      x: ctx.prismPos.x,
      y: ctx.prismPos.y,
      vx: orb.vx,
      vy: orb.vy,
      damage: orb.damage * (0.72 + (tierMult - 1) * 0.14),
      shellId: orb.shellId,
      color: this.data.accentColor,
      burnStacks: orb.burnStacks,
      frostPower: orb.frostPower,
      shockChains: orb.shockChains,
      critChance: orb.critChance,
      critMult: orb.critMult,
      pierceLeft: orb.pierceLeft,
      chainMark: orb.chainMark,
    });
    if (prism.tier >= 2) {
      ctx.queueEcho({
        delay: 0.56,
        x: ctx.prismPos.x,
        y: ctx.prismPos.y,
        vx: orb.vx,
        vy: orb.vy,
        damage: orb.damage * 0.6,
        shellId: orb.shellId,
        color: this.data.accentColor,
        burnStacks: orb.burnStacks,
        frostPower: orb.frostPower,
        shockChains: orb.shockChains,
        critChance: orb.critChance,
        critMult: orb.critMult,
        pierceLeft: orb.pierceLeft,
        chainMark: orb.chainMark,
      });
    }
    ctx.spawnRing(ctx.prismPos.x, ctx.prismPos.y, 46, this.data.accentColor);
    ctx.spawnCallout(ctx.prismPos.x, ctx.prismPos.y - 24, 'ECHO', this.data.accentColor);
  }
}

export class GravityPrism extends Prism {
  onOrbHit(ctx: PrismHitContext): void {
    const { prism, tierMult } = ctx;
    const repel = prism.rotation >= 4;
    const radius = 155 * (0.9 + tierMult * 0.12);
    for (const e of ctx.enemies) {
      const dx = ctx.prismPos.x - e.x;
      const dy = ctx.prismPos.y - e.y;
      const d = Math.hypot(dx, dy);
      if (d > 6 && d < radius) {
        const force = (1 - d / radius) * (repel ? -42 : 34) * tierMult;
        e.x = Math.max(28, Math.min(ctx.arenaWidth - 28, e.x + (dx / d) * force));
        e.y = Math.max(40, Math.min(520, e.y + (dy / d) * force));
      }
    }
    ctx.spawnRing(ctx.prismPos.x, ctx.prismPos.y, radius * 0.65, this.data.accentColor);
    ctx.spawnCallout(ctx.prismPos.x, ctx.prismPos.y - 24, repel ? 'REPEL' : 'PULL', this.data.accentColor);
  }

  onFieldTick(ctx: PrismFieldContext): void {
    const repel = ctx.prism.rotation >= 4;
    const radius = 148;
    for (const e of ctx.enemies) {
      const dx = ctx.prismPos.x - e.x;
      const dy = ctx.prismPos.y - e.y;
      const d = Math.hypot(dx, dy);
      if (d > 24 && d < radius) {
        const pull = (repel ? -22 : 18) * ctx.dt;
        e.x = Math.max(28, Math.min(392, e.x + (dx / d) * pull));
        e.y = Math.max(40, Math.min(520, e.y + (dy / d) * pull));
      }
    }
  }
}

export class TimePrism extends Prism {
  onOrbHit(ctx: PrismHitContext): void {
    const { orb, tierMult } = ctx;
    orb.bouncesLeft += 1 + (ctx.prism.tier >= 2 ? 1 : 0);
    orb.damage *= 1 + 0.16 * tierMult;
    for (const e of ctx.enemies) {
      if (Math.hypot(e.x - ctx.prismPos.x, e.y - ctx.prismPos.y) <= 155) {
        e.frostTurns = Math.max(e.frostTurns, 2);
      }
    }
    ctx.spawnRing(ctx.prismPos.x, ctx.prismPos.y, 85, this.data.accentColor);
    ctx.spawnCallout(ctx.prismPos.x, ctx.prismPos.y - 24, 'TIME +1', this.data.accentColor);
  }
}

export class PortalPrism extends Prism {
  onOrbHit(ctx: PrismHitContext): void {
    const { orb, prism, allPlacedPrisms, tierMult } = ctx;
    const otherPortals = allPlacedPrisms.filter(
      (p) => p.uid !== prism.uid && (p.prismId === 'portal' || p.fused?.secondaryPrismId === 'portal')
    );

    let dest: Vec2;
    if (otherPortals.length > 0) {
      const target = otherPortals[0];
      dest = ctx.getPrismPos(target);
      orb.prismCooldowns.set(target.uid, 0.36);
      target.pulse = 1;
    } else {
      // Solo portal creates a quantum anchor across the mirrored horizontal cell
      dest = { x: ctx.arenaWidth - ctx.prismPos.x, y: Math.max(95, ctx.prismPos.y - 115) };
    }

    ctx.spawnRing(ctx.prismPos.x, ctx.prismPos.y, 40, this.data.accentColor);
    orb.x = dest.x;
    orb.y = dest.y;
    orb.trail = [{ x: dest.x, y: dest.y }];
    orb.damage *= 1 + 0.25 * tierMult;
    ctx.spawnRing(dest.x, dest.y, 46, this.data.accentColor);
    ctx.spawnCallout(dest.x, dest.y - 24, 'WARP', this.data.accentColor);
  }
}

export class MirrorPrism extends Prism {
  onOrbHit(ctx: PrismHitContext): void {
    const { orb, tierMult } = ctx;
    if (orb.splitGen >= 2) return;
    const mirrorX = Math.max(24, Math.min(ctx.arenaWidth - 24, ctx.arenaWidth - ctx.prismPos.x));
    ctx.spawnChildOrb({
      x: mirrorX,
      y: ctx.prismPos.y,
      vx: -orb.vx,
      vy: orb.vy,
      damage: orb.damage * (0.78 + (tierMult - 1) * 0.14),
      color: this.data.accentColor,
      bouncesLeft: Math.max(4, orb.bouncesLeft - 1),
      isSubOrb: true,
      splitGen: orb.splitGen + 1,
      inheritFrom: orb,
    });
    ctx.spawnRing(mirrorX, ctx.prismPos.y, 40, this.data.accentColor);
    ctx.spawnCallout(ctx.prismPos.x, ctx.prismPos.y - 24, 'MIRROR', this.data.accentColor);
  }
}

export class VoidPrism extends Prism {
  onOrbHit(ctx: PrismHitContext): void {
    const { prism, orb, tierMult } = ctx;
    prism.voidCharge += 1;
    orb.damage *= 1.12;
    const needed = prism.tier >= 2 ? 2 : 3;

    if (prism.voidCharge >= needed) {
      prism.voidCharge = 0;
      const radius = 185 + (tierMult - 1) * 30;
      const dmg = Math.round((46 + orb.damage * 0.9) * tierMult);
      ctx.triggerAreaBlast(ctx.prismPos.x, ctx.prismPos.y, radius, dmg, this.data.accentColor, true);
      ctx.playExplosionSfx();
      ctx.addScreenShake(7);
      ctx.spawnCallout(ctx.prismPos.x, ctx.prismPos.y - 28, 'VOID WAVE!', this.data.accentColor);
    } else {
      ctx.spawnRing(ctx.prismPos.x, ctx.prismPos.y, 38, this.data.accentColor);
      ctx.spawnCallout(ctx.prismPos.x, ctx.prismPos.y - 24, `VOID ${prism.voidCharge}/${needed}`, this.data.accentColor);
    }
  }
}

export class NovaPrism extends Prism {
  onOrbHit(ctx: PrismHitContext): void {
    const { orb, prism, tierMult } = ctx;
    if (orb.isSubOrb && orb.splitGen >= 2) return;
    const count = 6 + (prism.tier - 1) * 2;
    const shardDmg = Math.max(8, orb.damage * 0.45 * tierMult);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      ctx.spawnChildOrb({
        x: ctx.prismPos.x + Math.cos(a) * 16,
        y: ctx.prismPos.y + Math.sin(a) * 16,
        vx: Math.cos(a) * 440,
        vy: Math.sin(a) * 440,
        damage: shardDmg,
        color: this.data.accentColor,
        radius: 6.5,
        bouncesLeft: 3,
        isSubOrb: true,
        splitGen: 2,
        inheritFrom: orb,
      });
    }
    ctx.spawnRing(ctx.prismPos.x, ctx.prismPos.y, 65, this.data.accentColor);
    ctx.addScreenShake(4);
    ctx.spawnCallout(ctx.prismPos.x, ctx.prismPos.y - 24, `NOVA ×${count}`, this.data.accentColor);
  }
}

export class ChainPrism extends Prism {
  onOrbHit(ctx: PrismHitContext): void {
    const { orb, tierMult } = ctx;
    orb.chainMark = true;
    orb.damage *= 1 + 0.14 * tierMult;
    ctx.spawnRing(ctx.prismPos.x, ctx.prismPos.y, 48, this.data.accentColor);
    ctx.spawnCallout(ctx.prismPos.x, ctx.prismPos.y - 24, 'TETHER', this.data.accentColor);
  }
}

export class BloomPrism extends Prism {
  onOrbHit(ctx: PrismHitContext): void {
    const { orb, tierMult } = ctx;
    orb.damage *= 1 + 0.12 * tierMult;
    this.emitPetal(ctx.prismPos, ctx.enemies, orb.damage * 0.6 * tierMult, ctx.spawnChildOrb, ctx.spawnRing);
    ctx.spawnCallout(ctx.prismPos.x, ctx.prismPos.y - 24, 'BLOOM', this.data.accentColor);
  }

  onFieldTick(ctx: PrismFieldContext): void {
    const maxBlooms = 3 + (ctx.prism.tier - 1);
    if (ctx.prism.bloomCount >= maxBlooms || ctx.enemies.length === 0) return;
    ctx.prism.bloomTimer += ctx.dt;
    if (ctx.prism.bloomTimer >= 0.62) {
      ctx.prism.bloomTimer = 0;
      ctx.prism.bloomCount += 1;
      ctx.prism.pulse = 0.85;
      this.emitPetal(ctx.prismPos, ctx.enemies, 16 * ctx.tierMult, ctx.spawnChildOrb, ctx.spawnRing);
    }
  }

  private emitPetal(
    pos: Vec2,
    enemies: EnemyEntity[],
    dmg: number,
    spawnChildOrb: PrismHitContext['spawnChildOrb'],
    spawnRing: PrismHitContext['spawnRing']
  ): void {
    if (enemies.length === 0) return;
    let best = enemies[0];
    let bestD = Infinity;
    for (const e of enemies) {
      const d = Math.hypot(e.x - pos.x, e.y - pos.y);
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
    const angle = Math.atan2(best.y - pos.y, best.x - pos.x);
    spawnChildOrb({
      x: pos.x + Math.cos(angle) * 14,
      y: pos.y + Math.sin(angle) * 14,
      vx: Math.cos(angle) * 460,
      vy: Math.sin(angle) * 460,
      damage: dmg,
      color: this.data.accentColor,
      radius: 7,
      bouncesLeft: 3,
      isSubOrb: true,
      splitGen: 2,
    });
    spawnRing(pos.x, pos.y, 34, this.data.color);
  }
}

export class WildPrism extends Prism {
  onOrbHit(ctx: PrismHitContext): void {
    const pool: PrismId[] = ['flame', 'frost', 'shock', 'burst', 'critical', 'splitter', 'nova'];
    const first = pool[Math.floor(ctx.random() * pool.length)];
    const secondPool = pool.filter((p) => p !== first);
    const second = secondPool[Math.floor(ctx.random() * secondPool.length)];
    ctx.getPrismBehavior(first).onOrbHit(ctx);
    ctx.getPrismBehavior(second).onOrbHit(ctx);
    ctx.spawnCallout(ctx.prismPos.x, ctx.prismPos.y - 38, 'WILD ×2', this.data.accentColor);
  }
}

export class LegendaryPrism extends Prism {
  onOrbHit(ctx: PrismHitContext): void {
    const { orb, tierMult } = ctx;
    orb.damage *= 1 + 0.3 * tierMult;
    orb.critChance = Math.min(1, orb.critChance + 0.28);
    orb.burnStacks += Math.round(8 * tierMult);
    orb.frostPower = Math.max(orb.frostPower, 2);
    orb.shockChains += 2;

    if (!orb.isSubOrb) {
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        ctx.spawnChildOrb({
          x: ctx.prismPos.x + Math.cos(a) * 16,
          y: ctx.prismPos.y + Math.sin(a) * 16,
          vx: Math.cos(a) * 470,
          vy: Math.sin(a) * 470,
          damage: orb.damage * 0.42,
          color: this.data.accentColor,
          radius: 7,
          bouncesLeft: 3,
          isSubOrb: true,
          splitGen: 2,
          inheritFrom: orb,
        });
      }
    }
    ctx.spawnRing(ctx.prismPos.x, ctx.prismPos.y, 75, this.data.accentColor);
    ctx.addScreenShake(5);
    ctx.spawnCallout(ctx.prismPos.x, ctx.prismPos.y - 26, 'ASTRAL TRIAD', this.data.accentColor);
  }
}
