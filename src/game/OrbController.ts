import { ORB_SHELL_REGISTRY } from './OrbShellRegistry';
import { CORE_POS } from './PrismSystem';
import { ComputedMetaStats } from './UpgradeSystem';
import { ActiveOrb, EchoTask, OrbShellId, Vec2 } from './types';

let nextOrbId = 1;

export interface AimState {
  active: boolean;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  dirX: number;
  dirY: number;
  power: number; // 0..1
  valid: boolean;
}

export class OrbController {
  orbs: ActiveOrb[] = [];
  echoQueue: EchoTask[] = [];
  readonly maxOrbsCap = 24;

  aim: AimState = {
    active: false,
    startX: CORE_POS.x,
    startY: CORE_POS.y,
    currentX: CORE_POS.x,
    currentY: CORE_POS.y,
    dirX: 0,
    dirY: -1,
    power: 0,
    valid: false,
  };

  clear(): void {
    this.orbs = [];
    this.echoQueue = [];
    this.cancelAim();
  }

  beginAim(x: number, y: number): void {
    this.aim = {
      active: true,
      startX: x,
      startY: y,
      currentX: x,
      currentY: y,
      dirX: 0,
      dirY: -1,
      power: 0,
      valid: false,
    };
  }

  updateAim(x: number, y: number): void {
    if (!this.aim.active) return;
    this.aim.currentX = x;
    this.aim.currentY = y;

    // Slingshot pull-back vector: drag down/away from aim target -> launch opposite!
    const pullX = this.aim.startX - x;
    const pullY = this.aim.startY - y;
    const pullDist = Math.hypot(pullX, pullY);

    if (pullDist < 16) {
      this.aim.valid = false;
      this.aim.power = 0;
      return;
    }

    let dx = pullX / pullDist;
    let dy = pullY / pullDist;

    // Keep launch angle safely pointing upward into the arena (prevent shooting flat into bottom wall)
    if (dy > -0.16) {
      dy = -0.16;
      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;
    }

    this.aim.dirX = dx;
    this.aim.dirY = dy;
    this.aim.power = Math.min(1, (pullDist - 16) / 108);
    this.aim.valid = true;
  }

  cancelAim(): void {
    this.aim.active = false;
    this.aim.valid = false;
    this.aim.power = 0;
  }

  launchPrimary(params: {
    shellId: OrbShellId;
    metaStats: ComputedMetaStats;
    runDamageMult: number;
    runCritBonus: number;
    runCritDmgBonus?: number;
    runBounceBonus: number;
    runSpeedBonus?: number;
    dailySpeedMult: number;
  }): ActiveOrb | null {
    if (!this.aim.valid) return null;
    const shell = ORB_SHELL_REGISTRY[params.shellId];
    const powerScale = 0.72 + this.aim.power * 0.42;
    const speed =
      465 *
      shell.speedMult *
      params.metaStats.speedMult *
      (1 + (params.runSpeedBonus ?? 0)) *
      params.metaStats.launchPowerMult *
      params.dailySpeedMult *
      powerScale;

    const baseDamage = 20 * shell.damageMult * params.metaStats.damageMult * params.runDamageMult * (0.9 + this.aim.power * 0.2);
    const bounces =
      shell.maxBounces +
      params.metaStats.bonusBounces +
      params.runBounceBonus +
      (params.dailySpeedMult > 1.2 ? 2 : 0);

    const orb: ActiveOrb = {
      id: nextOrbId++,
      x: CORE_POS.x,
      y: CORE_POS.y,
      vx: this.aim.dirX * speed,
      vy: this.aim.dirY * speed,
      radius: shell.radius,
      damage: baseDamage,
      baseSpeed: speed,
      bouncesLeft: bounces,
      pierceLeft: params.shellId === 'heavy' ? 1 : 0,
      critChance: Math.min(0.95, params.metaStats.baseCritChance + params.runCritBonus),
      critMult: params.metaStats.critDamageMult + (params.runCritDmgBonus ?? 0),
      shellId: params.shellId,
      color: shell.color,
      isSubOrb: false,
      splitGen: 0,
      burnStacks: 0,
      frostPower: 0,
      shockChains: 0,
      chainMark: false,
      voidEnergy: 0,
      curveForce: 0,
      curveTimer: 0,
      hitCount: 0,
      age: 0,
      maxAge: 9.5,
      trail: [{ x: CORE_POS.x, y: CORE_POS.y }],
      prismCooldowns: new Map(),
      enemyHitCooldowns: new Map(),
    };

    this.orbs.push(orb);
    this.cancelAim();
    return orb;
  }

  spawnChildOrb(params: {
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
  }): void {
    if (this.orbs.length >= this.maxOrbsCap) return;
    const parent = params.inheritFrom;
    const orb: ActiveOrb = {
      id: nextOrbId++,
      x: params.x,
      y: params.y,
      vx: params.vx,
      vy: params.vy,
      radius: params.radius ?? (parent ? Math.max(7, parent.radius - 1.5) : 8),
      damage: Math.max(4, params.damage),
      baseSpeed: Math.hypot(params.vx, params.vy),
      bouncesLeft: params.bouncesLeft ?? 5,
      pierceLeft: parent ? parent.pierceLeft : 0,
      critChance: parent ? parent.critChance : 0.1,
      critMult: parent ? parent.critMult : 1.75,
      shellId: parent ? parent.shellId : 'standard',
      color: params.color,
      isSubOrb: params.isSubOrb ?? true,
      splitGen: params.splitGen ?? 1,
      burnStacks: parent ? parent.burnStacks : 0,
      frostPower: parent ? parent.frostPower : 0,
      shockChains: parent ? parent.shockChains : 0,
      chainMark: parent ? parent.chainMark : false,
      voidEnergy: 0,
      curveForce: 0,
      curveTimer: 0,
      hitCount: 0,
      age: 0,
      maxAge: 6.5,
      trail: [{ x: params.x, y: params.y }],
      prismCooldowns: new Map(),
      enemyHitCooldowns: new Map(),
    };
    this.orbs.push(orb);
  }

  queueEcho(task: EchoTask): void {
    if (this.echoQueue.length < 10) {
      this.echoQueue.push(task);
    }
  }

  updateEchoes(dt: number, onSpawn: (pos: Vec2, color: string) => void): void {
    for (let i = this.echoQueue.length - 1; i >= 0; i--) {
      const task = this.echoQueue[i];
      task.delay -= dt;
      if (task.delay <= 0) {
        this.echoQueue.splice(i, 1);
        if (this.orbs.length < this.maxOrbsCap) {
          this.orbs.push({
            id: nextOrbId++,
            x: task.x,
            y: task.y,
            vx: task.vx,
            vy: task.vy,
            radius: 8.5,
            damage: task.damage,
            baseSpeed: Math.hypot(task.vx, task.vy),
            bouncesLeft: 5,
            pierceLeft: task.pierceLeft,
            critChance: task.critChance,
            critMult: task.critMult,
            shellId: task.shellId,
            color: task.color,
            isSubOrb: true,
            splitGen: 2,
            burnStacks: task.burnStacks,
            frostPower: task.frostPower,
            shockChains: task.shockChains,
            chainMark: task.chainMark,
            voidEnergy: 0,
            curveForce: 0,
            curveTimer: 0,
            hitCount: 0,
            age: 0,
            maxAge: 6.0,
            trail: [{ x: task.x, y: task.y }],
            prismCooldowns: new Map(),
            enemyHitCooldowns: new Map(),
          });
          onSpawn({ x: task.x, y: task.y }, task.color);
        }
      }
    }
  }
}
