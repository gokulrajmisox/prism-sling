import { ARENA_WIDTH, CORE_POS, DANGER_LINE_Y } from './PrismSystem';
import { WaveBlueprint } from './WaveDirector';
import { EnemyEntity, EnemyProjectile, EnemyType, SavedRunState } from './types';

let nextEnemyId = 1;
let nextEnemyProjId = 1;

interface EnemyArchetype {
  name: string;
  baseHp: number;
  armor: number;
  damage: number;
  radius: number;
  stepDistance: number;
  scoreValue: number;
  shardValue: number;
  xpValue: number;
  color: string;
}

export const ENEMY_ARCHETYPES: Record<EnemyType, EnemyArchetype> = {
  basic: {
    name: 'Facet Scout',
    baseHp: 38,
    armor: 0,
    damage: 10,
    radius: 17,
    stepDistance: 46,
    scoreValue: 80,
    shardValue: 3,
    xpValue: 18,
    color: '#6E7A8A',
  },
  fast: {
    name: 'Glint Dart',
    baseHp: 26,
    armor: 0,
    damage: 9,
    radius: 14,
    stepDistance: 72,
    scoreValue: 95,
    shardValue: 4,
    xpValue: 20,
    color: '#3E6E99',
  },
  armored: {
    name: 'Slate Bastion',
    baseHp: 74,
    armor: 7,
    damage: 14,
    radius: 21,
    stepDistance: 36,
    scoreValue: 135,
    shardValue: 6,
    xpValue: 28,
    color: '#525A66',
  },
  ranged: {
    name: 'Lens Sniper',
    baseHp: 34,
    armor: 0,
    damage: 10,
    radius: 16,
    stepDistance: 32,
    scoreValue: 120,
    shardValue: 5,
    xpValue: 24,
    color: '#665299',
  },
  explosive: {
    name: 'Amber Mine',
    baseHp: 28,
    armor: 0,
    damage: 22,
    radius: 16,
    stepDistance: 50,
    scoreValue: 110,
    shardValue: 5,
    xpValue: 22,
    color: '#B55B34',
  },
  elite: {
    name: 'Crown Sentinel',
    baseHp: 138,
    armor: 5,
    damage: 18,
    radius: 23,
    stepDistance: 42,
    scoreValue: 260,
    shardValue: 14,
    xpValue: 56,
    color: '#9C4A66',
  },
  boss_warden: {
    name: 'Aegis Warden',
    baseHp: 460,
    armor: 6,
    damage: 22,
    radius: 35,
    stepDistance: 24,
    scoreValue: 900,
    shardValue: 48,
    xpValue: 160,
    color: '#4E5B9E',
  },
  boss_sovereign: {
    name: 'Refractor Sovereign',
    baseHp: 820,
    armor: 8,
    damage: 28,
    radius: 40,
    stepDistance: 22,
    scoreValue: 1800,
    shardValue: 95,
    xpValue: 260,
    color: '#8F6A14',
  },
};

export interface EnemyDamageCallbacks {
  onKill: (enemy: EnemyEntity) => void;
  onText: (x: number, y: number, text: string, color: string, isCrit?: boolean) => void;
  onBurst: (x: number, y: number, color: string, count: number) => void;
  onRing: (x: number, y: number, maxRadius: number, color: string) => void;
  onArc: (x1: number, y1: number, x2: number, y2: number, color: string) => void;
  onShake: (amount: number) => void;
  onExplosionSfx: () => void;
}

export class EnemySystem {
  enemies: EnemyEntity[] = [];
  projectiles: EnemyProjectile[] = [];

  clear(): void {
    this.enemies = [];
    this.projectiles = [];
  }

  spawnWave(
    blueprint: WaveBlueprint,
    options: { oneHitEnemies: boolean; enemySpeedMult: number; enemyHpMult?: number }
  ): void {
    this.enemies = [];
    this.projectiles = [];
    const waveScale = (1 + (blueprint.wave - 1) * 0.16) * (options.enemyHpMult ?? 1);

    for (const s of blueprint.spawns) {
      const arch = ENEMY_ARCHETYPES[s.type];
      const isBoss = s.type === 'boss_warden' || s.type === 'boss_sovereign';
      const x = 44 + (s.lane / 5) * (ARENA_WIDTH - 88);
      const y = 64 + s.rowOffset * 48;
      const computedHp =
        options.oneHitEnemies && !isBoss
          ? 1
          : Math.round(arch.baseHp * waveScale * (s.hpScale || 1));

      this.enemies.push({
        id: nextEnemyId++,
        type: s.type,
        name: arch.name,
        x,
        y,
        targetY: y,
        vx: 0,
        vy: 0,
        radius: arch.radius,
        hp: computedHp,
        visualHp: computedHp,
        maxHp: computedHp,
        armor: options.oneHitEnemies && !isBoss ? 0 : arch.armor,
        damage: Math.round(arch.damage * (1 + (blueprint.wave - 1) * 0.04)),
        stepDistance: arch.stepDistance * options.enemySpeedMult,
        scoreValue: arch.scoreValue,
        shardValue: arch.shardValue,
        xpValue: arch.xpValue,
        color: arch.color,
        burnDamage: 0,
        burnTurns: 0,
        frostTurns: 0,
        chainMarkedTurns: 0,
        hitFlash: 0,
        recoil: 0,
        spawnScale: 0.2,
        attackCooldown: s.type === 'ranged' ? 2 : isBoss ? 2 : 0,
        shieldAngle: Math.PI / 2,
        bossPhase: 1,
        telegraphing: false,
      });
    }
  }

  restoreFromSave(savedEnemies: SavedRunState['enemies']): void {
    this.enemies = [];
    this.projectiles = [];
    for (const se of savedEnemies) {
      const arch = ENEMY_ARCHETYPES[se.type];
      if (!arch) continue;
      this.enemies.push({
        id: nextEnemyId++,
        type: se.type,
        name: arch.name,
        x: se.x,
        y: se.y,
        targetY: se.y,
        vx: 0,
        vy: 0,
        radius: arch.radius,
        hp: se.hp,
        visualHp: se.hp,
        maxHp: se.maxHp,
        armor: se.armor,
        damage: se.damage,
        stepDistance: se.stepDistance,
        scoreValue: arch.scoreValue,
        shardValue: arch.shardValue,
        xpValue: arch.xpValue,
        color: arch.color,
        burnDamage: se.burnDamage,
        burnTurns: se.burnTurns,
        frostTurns: se.frostTurns,
        chainMarkedTurns: se.chainMarkedTurns,
        hitFlash: 0,
        recoil: 0,
        spawnScale: 0.5,
        attackCooldown: se.attackCooldown,
        shieldAngle: se.shieldAngle,
        bossPhase: se.bossPhase,
        telegraphing: se.attackCooldown === 1 && (se.type === 'ranged' || se.type.startsWith('boss')),
      });
    }
  }

  applyDamage(
    enemy: EnemyEntity,
    rawDamage: number,
    options: {
      ignoreArmor?: boolean;
      isCrit?: boolean;
      fromChain?: boolean;
      knockbackY?: number;
      burnStacks?: number;
      frostTurns?: number;
      frostMult?: number;
      chainMark?: boolean;
    },
    cb: EnemyDamageCallbacks
  ): number {
    if (enemy.hp <= 0) return 0;

    let dmg = rawDamage;
    if (options.frostTurns && enemy.frostTurns > 0) {
      dmg *= 1 + 0.2 * (options.frostMult ?? 1);
    }

    const armorReduction = options.ignoreArmor ? 0 : enemy.armor;
    const finalDmg = Math.max(1, Math.round(dmg - armorReduction));

    enemy.hp -= finalDmg;
    enemy.hitFlash = 1.0;
    enemy.recoil = 1.0;

    if (options.burnStacks && options.burnStacks > 0) {
      enemy.burnDamage = Math.max(enemy.burnDamage, options.burnStacks);
      enemy.burnTurns = 3;
    }
    if (options.frostTurns && options.frostTurns > 0) {
      enemy.frostTurns = Math.max(enemy.frostTurns, options.frostTurns);
    }
    if (options.chainMark) {
      enemy.chainMarkedTurns = 2;
    }

    if (options.knockbackY) {
      const isBoss = enemy.type === 'boss_warden' || enemy.type === 'boss_sovereign';
      const kb = isBoss ? options.knockbackY * 0.22 : options.knockbackY;
      enemy.y = Math.max(46, enemy.y - kb);
      enemy.targetY = enemy.y;
    }

    cb.onText(
      enemy.x,
      enemy.y - enemy.radius - 4,
      options.isCrit ? `${finalDmg}!` : `${finalDmg}`,
      options.isCrit ? '#A14663' : '#30343B',
      Boolean(options.isCrit)
    );

    if (!options.fromChain && enemy.chainMarkedTurns > 0) {
      const shared = Math.max(2, Math.round(finalDmg * 0.45));
      for (const other of this.enemies) {
        if (other.id !== enemy.id && other.hp > 0 && other.chainMarkedTurns > 0) {
          cb.onArc(enemy.x, enemy.y, other.x, other.y, '#6E5AA3');
          this.applyDamage(other, shared, { ignoreArmor: true, fromChain: true }, cb);
        }
      }
    }

    if (enemy.hp <= 0) {
      this.handleEnemyDeath(enemy, cb);
    } else if (enemy.type === 'boss_sovereign' && enemy.bossPhase === 1 && enemy.hp < enemy.maxHp * 0.5) {
      enemy.bossPhase = 2;
      enemy.stepDistance *= 1.15;
      cb.onRing(enemy.x, enemy.y, 120, '#8F6A14');
      cb.onText(enemy.x, enemy.y - 46, 'PHASE II', '#8F6A14', true);
      cb.onShake(6);
    }

    return finalDmg;
  }

  private handleEnemyDeath(enemy: EnemyEntity, cb: EnemyDamageCallbacks): void {
    const isBoss = enemy.type === 'boss_warden' || enemy.type === 'boss_sovereign';
    cb.onBurst(enemy.x, enemy.y, enemy.color, isBoss ? 36 : 14);
    cb.onRing(enemy.x, enemy.y, isBoss ? 140 : 48, enemy.color);
    cb.onKill(enemy);

    if (enemy.type === 'explosive') {
      cb.onExplosionSfx();
      cb.onRing(enemy.x, enemy.y, 110, '#B55B34');
      cb.onShake(5);
      for (const other of this.enemies) {
        if (other.id !== enemy.id && other.hp > 0) {
          const d = Math.hypot(other.x - enemy.x, other.y - enemy.y);
          if (d <= 115) {
            this.applyDamage(other, 34, { ignoreArmor: true, fromChain: false }, cb);
          }
        }
      }
    }
  }

  pruneDead(): void {
    this.enemies = this.enemies.filter((e) => e.hp > 0);
  }

  beginEnemyStep(
    options: { frostMult: number },
    cb: EnemyDamageCallbacks & {
      onCoreHit: (damage: number, attacker: EnemyEntity) => void;
    }
  ): void {
    const spawnedMinions: EnemyEntity[] = [];

    for (const e of this.enemies) {
      if (e.hp <= 0) continue;

      if (e.burnTurns > 0 && e.burnDamage > 0) {
        this.applyDamage(e, e.burnDamage, { ignoreArmor: true }, cb);
        e.burnTurns -= 1;
        if (e.hp <= 0) continue;
      }

      // Deeper frost slow scales with Frost Effectiveness upgrades (up to 72% slow)
      const slowPct = Math.min(0.72, 0.45 * options.frostMult);
      const slowFactor = e.frostTurns > 0 ? 1 - slowPct : 1.0;
      const moveY = e.stepDistance * slowFactor;
      e.targetY = Math.min(DANGER_LINE_Y + 4, e.y + moveY);

      if (e.frostTurns > 0) e.frostTurns -= 1;
      if (e.chainMarkedTurns > 0) e.chainMarkedTurns -= 1;

      if (e.type === 'ranged') {
        e.attackCooldown -= 1;
        if (e.attackCooldown <= 0) {
          e.attackCooldown = 2;
          e.telegraphing = false;
          const angle = Math.atan2(CORE_POS.y - e.y, CORE_POS.x - e.x);
          this.projectiles.push({
            id: nextEnemyProjId++,
            x: e.x,
            y: e.y + e.radius,
            vx: Math.cos(angle) * 320,
            vy: Math.sin(angle) * 320,
            radius: 6,
            damage: e.damage,
            color: '#665299',
          });
        } else {
          e.telegraphing = e.attackCooldown === 1;
        }
      }

      if (e.type === 'boss_warden' || e.type === 'boss_sovereign') {
        e.shieldAngle = (e.shieldAngle + Math.PI / 3) % (Math.PI * 2);
        e.attackCooldown -= 1;
        if (e.attackCooldown <= 0) {
          e.attackCooldown = e.bossPhase === 2 ? 1 : 2;
          e.telegraphing = false;
          const angle = Math.atan2(CORE_POS.y - e.y, CORE_POS.x - e.x);
          this.projectiles.push({
            id: nextEnemyProjId++,
            x: e.x,
            y: e.y + e.radius,
            vx: Math.cos(angle) * 310,
            vy: Math.sin(angle) * 310,
            radius: 8,
            damage: Math.round(e.damage * 0.65),
            color: e.color,
          });
          if (this.enemies.length + spawnedMinions.length < 7) {
            const sideX = Math.max(46, Math.min(ARENA_WIDTH - 46, e.x + (e.id % 2 === 0 ? -78 : 78)));
            const dartArch = ENEMY_ARCHETYPES.fast;
            spawnedMinions.push({
              id: nextEnemyId++,
              type: 'fast',
              name: dartArch.name,
              x: sideX,
              y: e.y + 16,
              targetY: e.y + 24,
              vx: 0,
              vy: 0,
              radius: dartArch.radius,
              hp: 34,
              visualHp: 34,
              maxHp: 34,
              armor: 0,
              damage: 10,
              stepDistance: 62,
              scoreValue: 80,
              shardValue: 4,
              xpValue: 18,
              color: dartArch.color,
              burnDamage: 0,
              burnTurns: 0,
              frostTurns: 0,
              chainMarkedTurns: 0,
              hitFlash: 0,
              recoil: 0,
              spawnScale: 0.2,
              attackCooldown: 0,
              shieldAngle: 0,
              bossPhase: 1,
              telegraphing: false,
            });
          }
        } else {
          e.telegraphing = e.attackCooldown === 1;
        }
      }
    }

    if (spawnedMinions.length > 0) {
      this.enemies.push(...spawnedMinions);
    }
    this.pruneDead();
  }

  update(
    dt: number,
    onCoreHit: (damage: number, sourceX: number, sourceY: number) => void,
    onBurst: (x: number, y: number, color: string, count: number) => void
  ): void {
    for (const e of this.enemies) {
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt * 5.2);
      if (e.recoil > 0) e.recoil = Math.max(0, e.recoil - dt * 7.5);
      if (e.visualHp > e.hp) {
        e.visualHp = Math.max(e.hp, e.visualHp - Math.max(12, (e.visualHp - e.hp) * 6.5) * dt);
      } else {
        e.visualHp = e.hp;
      }
      if (e.spawnScale < 1) {
        e.spawnScale = Math.min(1, e.spawnScale + (1 - e.spawnScale) * Math.min(1, dt * 11) + dt * 0.8);
      }
      if (Math.abs(e.targetY - e.y) > 0.4) {
        e.y += (e.targetY - e.y) * Math.min(1, dt * 10);
      } else {
        e.y = e.targetY;
      }

      if (e.y >= DANGER_LINE_Y) {
        onCoreHit(e.damage, e.x, e.y);
        if (e.type === 'explosive') {
          e.hp = 0;
          onBurst(e.x, e.y, '#B55B34', 20);
        } else {
          e.y = DANGER_LINE_Y - 58;
          e.targetY = e.y;
        }
      }
    }

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const d = Math.hypot(p.x - CORE_POS.x, p.y - CORE_POS.y);
      if (d < 28) {
        onCoreHit(p.damage, p.x, p.y);
        onBurst(p.x, p.y, p.color, 10);
        this.projectiles.splice(i, 1);
      } else if (p.y > 680 || p.x < -20 || p.x > ARENA_WIDTH + 20) {
        this.projectiles.splice(i, 1);
      }
    }

    this.pruneDead();
  }
}
