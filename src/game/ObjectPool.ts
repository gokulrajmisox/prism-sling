/**
 * Lightweight object pools for particles, floating numbers, shockwaves, and arcs.
 * Prevents GC spikes during projectile-heavy combat on mobile devices.
 */

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  shape: 'circle' | 'diamond' | 'shard';
  rotation: number;
  vRot: number;
}

export interface FloatingText {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
  isCrit: boolean;
}

export interface ShockwaveRing {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
  lineWidth: number;
}

export interface LightningArc {
  active: boolean;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface ShardOrb {
  active: boolean;
  x: number;
  y: number;
  startX: number;
  startY: number;
  ctrlX: number;
  ctrlY: number;
  targetX: number;
  targetY: number;
  progress: number;
  duration: number;
  color: string;
  size: number;
}

export class EffectsPool {
  readonly particles: Particle[] = [];
  readonly texts: FloatingText[] = [];
  readonly rings: ShockwaveRing[] = [];
  readonly arcs: LightningArc[] = [];
  readonly shardOrbs: ShardOrb[] = [];

  constructor(maxParticles = 240, maxTexts = 64, maxRings = 40, maxArcs = 36, maxShards = 42) {
    for (let i = 0; i < maxParticles; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 3,
        color: '#A9CBE8',
        alpha: 1,
        life: 0,
        maxLife: 0.5,
        shape: 'circle',
        rotation: 0,
        vRot: 0,
      });
    }
    for (let i = 0; i < maxTexts; i++) {
      this.texts.push({
        active: false,
        x: 0,
        y: 0,
        vy: -42,
        text: '',
        color: '#30343B',
        scale: 1,
        life: 0,
        maxLife: 0.7,
        isCrit: false,
      });
    }
    for (let i = 0; i < maxRings; i++) {
      this.rings.push({
        active: false,
        x: 0,
        y: 0,
        radius: 6,
        maxRadius: 60,
        color: '#A9CBE8',
        life: 0,
        maxLife: 0.4,
        lineWidth: 2,
      });
    }
    for (let i = 0; i < maxArcs; i++) {
      this.arcs.push({
        active: false,
        x1: 0,
        y1: 0,
        x2: 0,
        y2: 0,
        color: '#9E781E',
        life: 0,
        maxLife: 0.22,
      });
    }
    for (let i = 0; i < maxShards; i++) {
      this.shardOrbs.push({
        active: false,
        x: 0,
        y: 0,
        startX: 0,
        startY: 0,
        ctrlX: 0,
        ctrlY: 0,
        targetX: 370,
        targetY: 22,
        progress: 0,
        duration: 0.6,
        color: '#F0D99A',
        size: 4.5,
      });
    }
  }

  clear(): void {
    for (const p of this.particles) p.active = false;
    for (const t of this.texts) t.active = false;
    for (const r of this.rings) r.active = false;
    for (const a of this.arcs) a.active = false;
    for (const s of this.shardOrbs) s.active = false;
  }

  spawnShardOrbs(x: number, y: number, count: number, reducedMotion = false): void {
    const actual = reducedMotion ? Math.min(2, count) : Math.min(8, Math.max(1, count));
    let spawned = 0;
    for (let i = 0; i < this.shardOrbs.length && spawned < actual; i++) {
      const s = this.shardOrbs[i];
      if (!s.active) {
        const spreadX = (Math.random() - 0.5) * 90;
        const spreadY = (Math.random() - 0.5) * 70;
        s.active = true;
        s.startX = x + (Math.random() - 0.5) * 14;
        s.startY = y + (Math.random() - 0.5) * 14;
        s.x = s.startX;
        s.y = s.startY;
        s.ctrlX = (s.startX + 370) * 0.5 + spreadX;
        s.ctrlY = Math.min(s.startY, 160) + spreadY;
        s.targetX = 376;
        s.targetY = 20;
        s.progress = -spawned * 0.06;
        s.duration = 0.52 + Math.random() * 0.22;
        s.color = spawned % 2 === 0 ? '#F0D99A' : '#A9CBE8';
        s.size = 4 + Math.random() * 1.8;
        spawned++;
      }
    }
  }

  spawnBurst(x: number, y: number, color: string, count: number, speed = 130, reducedMotion = false): void {
    const actualCount = reducedMotion ? Math.max(2, Math.floor(count * 0.35)) : count;
    let spawned = 0;
    for (let i = 0; i < this.particles.length && spawned < actualCount; i++) {
      const p = this.particles[i];
      if (!p.active) {
        const angle = (Math.PI * 2 * spawned) / actualCount + (Math.random() - 0.5) * 0.6;
        const spd = speed * (0.45 + Math.random() * 0.85);
        p.active = true;
        p.x = x;
        p.y = y;
        p.vx = Math.cos(angle) * spd;
        p.vy = Math.sin(angle) * spd;
        p.size = 2.6 + Math.random() * 3.4;
        p.color = color;
        p.alpha = 0.9;
        p.maxLife = 0.34 + Math.random() * 0.28;
        p.life = p.maxLife;
        p.shape = spawned % 3 === 0 ? 'diamond' : spawned % 3 === 1 ? 'shard' : 'circle';
        p.rotation = Math.random() * Math.PI * 2;
        p.vRot = (Math.random() - 0.5) * 8;
        spawned++;
      }
    }
  }

  spawnText(x: number, y: number, text: string, color: string, isCrit = false): void {
    for (let i = 0; i < this.texts.length; i++) {
      const t = this.texts[i];
      if (!t.active) {
        t.active = true;
        t.x = x + (Math.random() - 0.5) * 14;
        t.y = y;
        t.vy = isCrit ? -58 : -44;
        t.text = text;
        t.color = color;
        t.scale = isCrit ? 1.25 : 1.0;
        t.maxLife = isCrit ? 0.85 : 0.68;
        t.life = t.maxLife;
        t.isCrit = isCrit;
        return;
      }
    }
  }

  spawnRing(x: number, y: number, maxRadius: number, color: string, lineWidth = 2.2): void {
    for (let i = 0; i < this.rings.length; i++) {
      const r = this.rings[i];
      if (!r.active) {
        r.active = true;
        r.x = x;
        r.y = y;
        r.radius = 8;
        r.maxRadius = maxRadius;
        r.color = color;
        r.maxLife = 0.38;
        r.life = r.maxLife;
        r.lineWidth = lineWidth;
        return;
      }
    }
  }

  spawnArc(x1: number, y1: number, x2: number, y2: number, color: string): void {
    for (let i = 0; i < this.arcs.length; i++) {
      const a = this.arcs[i];
      if (!a.active) {
        a.active = true;
        a.x1 = x1;
        a.y1 = y1;
        a.x2 = x2;
        a.y2 = y2;
        a.color = color;
        a.maxLife = 0.24;
        a.life = a.maxLife;
        return;
      }
    }
  }

  update(dt: number): void {
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.pow(0.08, dt);
      p.vy *= Math.pow(0.08, dt);
      p.rotation += p.vRot * dt;
      p.alpha = Math.max(0, p.life / p.maxLife);
    }

    for (let i = 0; i < this.texts.length; i++) {
      const t = this.texts[i];
      if (!t.active) continue;
      t.life -= dt;
      if (t.life <= 0) {
        t.active = false;
        continue;
      }
      t.y += t.vy * dt;
      t.vy *= Math.pow(0.25, dt);
    }

    for (let i = 0; i < this.rings.length; i++) {
      const r = this.rings[i];
      if (!r.active) continue;
      r.life -= dt;
      if (r.life <= 0) {
        r.active = false;
        continue;
      }
      const progress = 1 - r.life / r.maxLife;
      const eased = 1 - Math.pow(1 - progress, 3);
      r.radius = 8 + (r.maxRadius - 8) * eased;
    }

    for (let i = 0; i < this.arcs.length; i++) {
      const a = this.arcs[i];
      if (!a.active) continue;
      a.life -= dt;
      if (a.life <= 0) a.active = false;
    }

    for (let i = 0; i < this.shardOrbs.length; i++) {
      const s = this.shardOrbs[i];
      if (!s.active) continue;
      s.progress += dt / s.duration;
      if (s.progress >= 1) {
        s.active = false;
        continue;
      }
      const t = Math.max(0, s.progress);
      // Smooth ease-in-out quadratic Bezier toward HUD shard counter
      const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const inv = 1 - e;
      s.x = inv * inv * s.startX + 2 * inv * e * s.ctrlX + e * e * s.targetX;
      s.y = inv * inv * s.startY + 2 * inv * e * s.ctrlY + e * e * s.targetY;
    }
  }
}
