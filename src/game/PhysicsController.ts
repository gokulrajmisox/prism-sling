import { EnemyDamageCallbacks, EnemySystem } from './EnemySystem';
import { ORB_SHELL_REGISTRY } from './OrbShellRegistry';
import { PrismHitContext } from './Prism';
import { getPrismBehavior, PRISM_REGISTRY } from './PrismRegistry';
import { ARENA_HEIGHT, ARENA_WIDTH, PrismSystem } from './PrismSystem';
import { ActiveOrb, EchoTask, EnemyEntity, PlacedPrism, Vec2 } from './types';

export interface PhysicsCallbacks extends EnemyDamageCallbacks {
  onWallBounce: (orb: ActiveOrb, x: number, y: number) => void;
  onPrismTriggered: (orb: ActiveOrb, prism: PlacedPrism, x: number, y: number) => void;
  onEnemyStruck: (orb: ActiveOrb, enemy: EnemyEntity, dmg: number, isCrit: boolean) => void;
  onOrbExpired: (orb: ActiveOrb) => void;
  spawnChildOrb: PrismHitContext['spawnChildOrb'];
  queueEcho: (task: EchoTask) => void;
  random: () => number;
}

export interface PhysicsStepConfig {
  dt: number;
  orbs: ActiveOrb[];
  prismSystem: PrismSystem;
  enemySystem: EnemySystem;
  fusionBonusMult: number;
  globalCurveForce: number;
  maxOrbsCap: number;
  burnMult?: number;
  frostMult?: number;
  knockbackMult?: number;
  relics?: Set<string>;
}

/**
 * Substepped 2D physics & collision engine.
 * Calls the polymorphic `Prism.onOrbHit(ctx)` method directly on prism collision.
 */
export class PhysicsController {
  private static readonly SUBSTEPS = 4;

  static step(cfg: PhysicsStepConfig, cb: PhysicsCallbacks): void {
    const subDt = cfg.dt / this.SUBSTEPS;
    const burnMult = cfg.burnMult ?? 1;
    const frostMult = cfg.frostMult ?? 1;
    const knockbackMult = cfg.knockbackMult ?? 1;
    const hasHarmonic = cfg.relics?.has('harmonic_lens') ?? false;
    const hasKineticBattery = cfg.relics?.has('kinetic_battery') ?? false;
    const hasGlassCapacitor = cfg.relics?.has('glass_capacitor') ?? false;

    // 1. Continuous prism field effects (Magnet, Gravity, Bloom)
    for (const prism of cfg.prismSystem.placed) {
      const pos = cfg.prismSystem.getCellCenter(prism.row, prism.col);
      const tierMult =
        (1 + (prism.tier - 1) * 0.4) *
        (prism.fused ? cfg.fusionBonusMult : 1) *
        (hasHarmonic ? 1.22 : 1);
      const primary = getPrismBehavior(prism.prismId);
      if (primary.onFieldTick) {
        primary.onFieldTick({
          dt: cfg.dt,
          prism,
          prismPos: pos,
          tierMult,
          orbs: cfg.orbs,
          enemies: cfg.enemySystem.enemies,
          spawnChildOrb: cb.spawnChildOrb,
          spawnRing: cb.onRing,
          spawnBurstParticles: (x, y, color, count) => cb.onBurst(x, y, color, count),
        });
      }
      if (prism.fused) {
        const secondary = getPrismBehavior(prism.fused.secondaryPrismId);
        if (secondary.onFieldTick) {
          secondary.onFieldTick({
            dt: cfg.dt,
            prism,
            prismPos: pos,
            tierMult,
            orbs: cfg.orbs,
            enemies: cfg.enemySystem.enemies,
            spawnChildOrb: cb.spawnChildOrb,
            spawnRing: cb.onRing,
            spawnBurstParticles: (x, y, color, count) => cb.onBurst(x, y, color, count),
          });
        }
      }
    }

    // 2. Sub-stepped orb integration & collision checks
    for (let s = 0; s < this.SUBSTEPS; s++) {
      for (let i = cfg.orbs.length - 1; i >= 0; i--) {
        const orb = cfg.orbs[i];
        orb.age += subDt;

        for (const [k, v] of orb.prismCooldowns) {
          if (v - subDt <= 0) orb.prismCooldowns.delete(k);
          else orb.prismCooldowns.set(k, v - subDt);
        }
        for (const [k, v] of orb.enemyHitCooldowns) {
          if (v - subDt <= 0) orb.enemyHitCooldowns.delete(k);
          else orb.enemyHitCooldowns.set(k, v - subDt);
        }

        const totalCurve =
          (orb.curveTimer > 0 ? orb.curveForce : 0) + cfg.globalCurveForce;
        if (orb.curveTimer > 0) orb.curveTimer = Math.max(0, orb.curveTimer - subDt);
        if (totalCurve !== 0) {
          const rot = totalCurve * subDt;
          const cos = Math.cos(rot);
          const sin = Math.sin(rot);
          const nvx = orb.vx * cos - orb.vy * sin;
          const nvy = orb.vx * sin + orb.vy * cos;
          orb.vx = nvx;
          orb.vy = nvy;
        }

        const spd = Math.hypot(orb.vx, orb.vy);
        if (spd > 1 && spd < 250) {
          const boost = 250 / spd;
          orb.vx *= boost;
          orb.vy *= boost;
        }

        orb.x += orb.vx * subDt;
        orb.y += orb.vy * subDt;

        // Wall reflections
        const r = orb.radius;
        let hitWall = false;
        if (orb.x < r + 8) {
          orb.x = r + 8;
          orb.vx = Math.abs(orb.vx);
          hitWall = true;
        } else if (orb.x > ARENA_WIDTH - r - 8) {
          orb.x = ARENA_WIDTH - r - 8;
          orb.vx = -Math.abs(orb.vx);
          hitWall = true;
        }
        if (orb.y < r + 10) {
          orb.y = r + 10;
          orb.vy = Math.abs(orb.vy);
          hitWall = true;
        } else if (orb.y > ARENA_HEIGHT - r - 12) {
          orb.y = ARENA_HEIGHT - r - 12;
          orb.vy = -Math.abs(orb.vy);
          hitWall = true;
        }

        if (hitWall) {
          orb.bouncesLeft -= 1;
          if (orb.shellId === 'void') {
            orb.voidEnergy += 1;
            orb.damage *= 1.16;
          }
          if (hasKineticBattery) {
            orb.damage *= 1.07;
          }
          cb.onWallBounce(orb, orb.x, orb.y);
        }

        // Prism Collisions -> invokes Prism.onOrbHit(ctx) polymorphically!
        for (const prism of cfg.prismSystem.placed) {
          if (orb.prismCooldowns.has(prism.uid)) continue;
          const pos = cfg.prismSystem.getCellCenter(prism.row, prism.col);
          const def = PRISM_REGISTRY[prism.prismId];
          const hitDist = orb.radius + def.radius;
          const dx = orb.x - pos.x;
          const dy = orb.y - pos.y;
          if (dx * dx + dy * dy <= hitDist * hitDist) {
            orb.prismCooldowns.set(prism.uid, def.cooldown);
            prism.pulse = 1.0;

            if (hasGlassCapacitor && orb.hitCount === 0) {
              orb.damage *= 1.35;
              cb.onText(pos.x, pos.y - 34, 'CAPACITOR +35%', '#3E6E99');
            }

            const tierMult =
              (1 + (prism.tier - 1) * 0.4) *
              (prism.fused ? cfg.fusionBonusMult : 1) *
              (hasHarmonic ? 1.22 : 1);
            const hitCtx: PrismHitContext = {
              orb,
              prism,
              prismPos: pos,
              tierMult,
              arenaWidth: ARENA_WIDTH,
              arenaHeight: ARENA_HEIGHT,
              allPlacedPrisms: cfg.prismSystem.placed,
              enemies: cfg.enemySystem.enemies,
              getPrismPos: (p) => cfg.prismSystem.getCellCenter(p.row, p.col),
              spawnChildOrb: cb.spawnChildOrb,
              queueEcho: cb.queueEcho,
              triggerAreaBlast: (bx, by, radius, dmg, color, pullIn) => {
                cb.onRing(bx, by, radius, color);
                cb.onBurst(bx, by, color, 18);
                for (const enemy of cfg.enemySystem.enemies) {
                  if (enemy.hp <= 0) continue;
                  const dist = Math.hypot(enemy.x - bx, enemy.y - by);
                  if (dist <= radius + enemy.radius) {
                    if (pullIn && dist > 12) {
                      enemy.x += ((bx - enemy.x) / dist) * 28;
                      enemy.y = Math.max(46, enemy.y + ((by - enemy.y) / dist) * 28);
                      enemy.targetY = enemy.y;
                    }
                    cfg.enemySystem.applyDamage(
                      enemy,
                      dmg,
                      { ignoreArmor: true, knockbackY: pullIn ? 0 : 18 * knockbackMult },
                      cb
                    );
                  }
                }
              },
              spawnBurstParticles: (px, py, color, count) => cb.onBurst(px, py, color, count),
              spawnRing: cb.onRing,
              spawnCallout: (tx, ty, text, color) => cb.onText(tx, ty, text, color, false),
              addScreenShake: cb.onShake,
              playExplosionSfx: cb.onExplosionSfx,
              getPrismBehavior,
              random: cb.random,
            };

            getPrismBehavior(prism.prismId).onOrbHit(hitCtx);
            if (prism.fused) {
              getPrismBehavior(prism.fused.secondaryPrismId).onOrbHit(hitCtx);
            }

            if (orb.shellId === 'void') {
              orb.voidEnergy += 1;
              orb.damage *= 1.14;
            }
            orb.hitCount += 1;
            this.maybeTriggerSplitShell(orb, cb);

            cb.onPrismTriggered(orb, prism, pos.x, pos.y);
            break;
          }
        }

        // Enemy Collisions
        for (const enemy of cfg.enemySystem.enemies) {
          if (enemy.hp <= 0) continue;
          if (orb.enemyHitCooldowns.has(enemy.id)) continue;

          const dx = orb.x - enemy.x;
          const dy = orb.y - enemy.y;
          const hitDist = orb.radius + enemy.radius;
          if (dx * dx + dy * dy <= hitDist * hitDist) {
            orb.enemyHitCooldowns.set(enemy.id, 0.12);

            let shieldMult = 1.0;
            if (enemy.type === 'boss_warden' || enemy.type === 'boss_sovereign') {
              const hitAngle = Math.atan2(dy, dx);
              let angleDiff = hitAngle - enemy.shieldAngle;
              while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
              while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
              if (Math.abs(angleDiff) < 0.72 && orb.pierceLeft <= 0) {
                shieldMult = 0.5;
                cb.onText(enemy.x, enemy.y - enemy.radius - 14, 'SHIELD', '#4E5B9E', false);
              }
            }

            const isCrit = cb.random() < orb.critChance;
            const rawDmg = orb.damage * shieldMult * (isCrit ? orb.critMult : 1);
            const shell = ORB_SHELL_REGISTRY[orb.shellId];
            const ignoreArmor = orb.pierceLeft > 0;

            const burnStacks = Math.round((orb.burnStacks + (orb.shellId === 'ember' ? 7 : 0)) * burnMult);
            const frostTurns = Math.max(orb.frostPower, orb.shellId === 'frost' ? 2 : 0);

            const dealt = cfg.enemySystem.applyDamage(
              enemy,
              rawDmg,
              {
                ignoreArmor,
                isCrit,
                knockbackY: shell.knockback * knockbackMult * (orb.isSubOrb ? 0.5 : 1),
                burnStacks,
                frostTurns,
                frostMult,
                chainMark: orb.chainMark,
              },
              cb
            );

            const totalShockChains = orb.shockChains + (orb.shellId === 'shock' ? 1 : 0);
            if (totalShockChains > 0) {
              this.triggerShockChain(enemy, Math.max(4, Math.round(dealt * 0.55)), totalShockChains, cfg.enemySystem, cb);
            }

            if (orb.shellId === 'nova' && !orb.isSubOrb) {
              cb.onRing(enemy.x, enemy.y, 75, '#9C761B');
              for (const other of cfg.enemySystem.enemies) {
                if (other.id !== enemy.id && other.hp > 0 && Math.hypot(other.x - enemy.x, other.y - enemy.y) <= 78) {
                  cfg.enemySystem.applyDamage(other, Math.round(dealt * 0.45), { ignoreArmor: true }, cb);
                }
              }
            }

            if (orb.pierceLeft > 0) {
              orb.pierceLeft -= 1;
            } else {
              const dist = Math.max(0.001, Math.hypot(dx, dy));
              const nx = dx / dist;
              const ny = dy / dist;
              const dot = orb.vx * nx + orb.vy * ny;
              if (dot < 0) {
                orb.vx -= 2 * dot * nx;
                orb.vy -= 2 * dot * ny;
              }
              orb.x = enemy.x + nx * (hitDist + 1);
              orb.y = enemy.y + ny * (hitDist + 1);
              orb.bouncesLeft -= 1;
            }

            if (orb.shellId === 'void') {
              orb.voidEnergy += 1;
              orb.damage *= 1.16;
            }
            orb.hitCount += 1;
            this.maybeTriggerSplitShell(orb, cb);

            cb.onEnemyStruck(orb, enemy, dealt, isCrit);
          }
        }

        if (orb.bouncesLeft <= 0 || orb.age >= orb.maxAge) {
          if (orb.shellId === 'nova' && !orb.isSubOrb) {
            cb.onRing(orb.x, orb.y, 92, '#8F6A14');
            cb.onBurst(orb.x, orb.y, '#F0D99A', 18);
            cb.onExplosionSfx();
            for (const other of cfg.enemySystem.enemies) {
              if (other.hp > 0 && Math.hypot(other.x - orb.x, other.y - orb.y) <= 95) {
                cfg.enemySystem.applyDamage(other, Math.round(orb.damage * 0.9), { ignoreArmor: true }, cb);
              }
            }
          }
          cb.onOrbExpired(orb);
          cfg.orbs.splice(i, 1);
        }
      }
    }

    for (const orb of cfg.orbs) {
      orb.trail.push({ x: orb.x, y: orb.y });
      const maxLen = orb.isSubOrb ? 9 : 16;
      if (orb.trail.length > maxLen) orb.trail.shift();
    }
  }

  private static maybeTriggerSplitShell(orb: ActiveOrb, cb: PhysicsCallbacks): void {
    if (orb.shellId === 'split' && orb.splitGen === 0 && orb.hitCount === 2) {
      orb.splitGen = 1;
      const baseAngle = Math.atan2(orb.vy, orb.vx);
      const speed = Math.hypot(orb.vx, orb.vy);
      cb.spawnChildOrb({
        x: orb.x,
        y: orb.y,
        vx: Math.cos(baseAngle + 0.42) * speed,
        vy: Math.sin(baseAngle + 0.42) * speed,
        damage: orb.damage * 0.72,
        color: '#2E7A73',
        bouncesLeft: Math.max(4, orb.bouncesLeft),
        isSubOrb: true,
        splitGen: 1,
        inheritFrom: orb,
      });
      cb.onRing(orb.x, orb.y, 38, '#2E7A73');
    }
  }

  private static triggerShockChain(
    source: EnemyEntity,
    damage: number,
    jumps: number,
    enemySystem: EnemySystem,
    cb: PhysicsCallbacks
  ): void {
    const visited = new Set<number>([source.id]);
    let current = source;
    for (let j = 0; j < jumps; j++) {
      let nearest: EnemyEntity | null = null;
      let bestDist = 148;
      for (const cand of enemySystem.enemies) {
        if (cand.hp <= 0 || visited.has(cand.id)) continue;
        const d = Math.hypot(cand.x - current.x, cand.y - current.y);
        if (d < bestDist) {
          bestDist = d;
          nearest = cand;
        }
      }
      if (!nearest) break;
      visited.add(nearest.id);
      cb.onArc(current.x, current.y, nearest.x, nearest.y, '#9E781E');
      enemySystem.applyDamage(nearest, damage, { ignoreArmor: true }, cb);
      current = nearest;
    }
  }

  /**
   * Computes a readable dotted predictive trajectory while the player drags to aim,
   * accurately previewing wall reflections AND first directional prism bounce!
   */
  static predictTrajectory(
    start: Vec2,
    dir: Vec2,
    prismSystem: PrismSystem,
    maxDistance = 520
  ): Vec2[] {
    const pts: Vec2[] = [{ x: start.x, y: start.y }];
    let x = start.x;
    let y = start.y;
    let vx = dir.x;
    let vy = dir.y;
    const step = 6;
    let traveled = 0;
    let bounces = 0;
    const hitPrisms = new Set<string>();

    while (traveled < maxDistance && bounces < 2) {
      x += vx * step;
      y += vy * step;
      traveled += step;

      // Wall bounce
      if (x < 18) {
        x = 18;
        vx = Math.abs(vx);
        bounces++;
        pts.push({ x, y });
      } else if (x > ARENA_WIDTH - 18) {
        x = ARENA_WIDTH - 18;
        vx = -Math.abs(vx);
        bounces++;
        pts.push({ x, y });
      }
      if (y < 20) {
        y = 20;
        vy = Math.abs(vy);
        bounces++;
        pts.push({ x, y });
      }

      // First directional prism preview
      for (const p of prismSystem.placed) {
        if (hitPrisms.has(p.uid)) continue;
        const pos = prismSystem.getCellCenter(p.row, p.col);
        const d = Math.hypot(x - pos.x, y - pos.y);
        if (d <= 26) {
          hitPrisms.add(p.uid);
          pts.push({ x: pos.x, y: pos.y });
          if (p.prismId === 'reflector') {
            const ang = (p.rotation * Math.PI) / 4 - Math.PI / 2;
            let nx = Math.cos(ang);
            let ny = Math.sin(ang);
            if (vx * nx + vy * ny > 0) {
              nx = -nx;
              ny = -ny;
            }
            const dot = vx * nx + vy * ny;
            vx -= 2 * dot * nx;
            vy -= 2 * dot * ny;
            bounces++;
          } else if (p.prismId === 'rotator') {
            const ang = (p.rotation * Math.PI) / 4 - Math.PI / 2;
            vx = Math.cos(ang);
            vy = Math.sin(ang);
            bounces++;
          } else if (p.prismId === 'refractor') {
            const cur = Math.atan2(vy, vx);
            const sign = p.rotation % 2 === 0 ? 1 : -1;
            const nxt = cur + sign * ((35 * Math.PI) / 180);
            vx = Math.cos(nxt);
            vy = Math.sin(nxt);
            bounces++;
          }
          break;
        }
      }
    }

    pts.push({ x, y });
    return pts;
  }
}
