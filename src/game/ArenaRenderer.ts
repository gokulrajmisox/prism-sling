import { EnemySystem } from './EnemySystem';
import { EffectsPool } from './ObjectPool';
import { OrbController } from './OrbController';
import { ORB_SHELL_REGISTRY } from './OrbShellRegistry';
import { PhysicsController } from './PhysicsController';
import { PRISM_REGISTRY } from './PrismRegistry';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  CELL_H,
  CELL_W,
  CORE_POS,
  DANGER_LINE_Y,
  GRID_COLS,
  GRID_HEIGHT,
  GRID_LEFT,
  GRID_ROWS,
  GRID_TOP,
  GRID_WIDTH,
  PrismSystem,
} from './PrismSystem';
import { ActiveOrb, EnemyEntity, GamePhase, OrbShellId, PlacedPrism } from './types';

export interface RenderState {
  phase: GamePhase;
  time: number;
  shellId: OrbShellId;
  hp: number;
  maxHp: number;
  prismSystem: PrismSystem;
  enemySystem: EnemySystem;
  orbController: OrbController;
  effects: EffectsPool;
  selectedCell: { row: number; col: number } | null;
  compatibleTargetUids: Set<string>;
  fusionSourceUid: string | null;
  trajectoryAssist: boolean;
  shakeX: number;
  shakeY: number;
  parallaxX: number;
  parallaxY: number;
  screenFlash: { color: string; alpha: number };
  reducedMotion: boolean;
}

interface BgFragment {
  x0: number;
  y0: number;
  vx: number;
  vy: number;
  size: number;
  shape: 'triangle' | 'diamond' | 'hex';
  color: string;
  stroke: string;
  alpha: number;
  rot0: number;
  vRot: number;
  depth: number; // parallax depth 0.3..1.0
}

interface BgMote {
  x0: number;
  y0: number;
  vy: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  radius: number;
  color: string;
  alpha: number;
  depth: number;
}

const BG_FRAGMENTS: BgFragment[] = [
  { x0: 46, y0: 95, vx: 4.5, vy: -7.2, size: 22, shape: 'triangle', color: '#A9CBE8', stroke: '#7CAAD1', alpha: 0.2, rot0: 0.4, vRot: 0.12, depth: 0.5 },
  { x0: 365, y0: 145, vx: -5.2, vy: -6.0, size: 26, shape: 'diamond', color: '#C8B9E8', stroke: '#9F8BC9', alpha: 0.18, rot0: 1.1, vRot: -0.09, depth: 0.7 },
  { x0: 92, y0: 290, vx: 3.4, vy: -5.4, size: 18, shape: 'hex', color: '#B7DCCB', stroke: '#86BAA3', alpha: 0.2, rot0: 0.2, vRot: 0.08, depth: 0.4 },
  { x0: 342, y0: 365, vx: -4.0, vy: -8.1, size: 20, shape: 'triangle', color: '#F0D99A', stroke: '#C9AF68', alpha: 0.22, rot0: 2.3, vRot: 0.14, depth: 0.8 },
  { x0: 54, y0: 495, vx: 5.0, vy: -6.8, size: 24, shape: 'diamond', color: '#EFC0A7', stroke: '#C9967B', alpha: 0.18, rot0: 0.8, vRot: -0.11, depth: 0.6 },
  { x0: 372, y0: 550, vx: -3.8, vy: -5.2, size: 19, shape: 'hex', color: '#A7D8D3', stroke: '#75B0AA', alpha: 0.2, rot0: 1.6, vRot: 0.1, depth: 0.55 },
  { x0: 215, y0: 82, vx: 2.6, vy: -4.8, size: 16, shape: 'diamond', color: '#DDAFBE', stroke: '#B88496', alpha: 0.16, rot0: 0.5, vRot: -0.08, depth: 0.35 },
  { x0: 190, y0: 595, vx: -3.0, vy: -6.2, size: 21, shape: 'triangle', color: '#B6BFE8', stroke: '#8793C9', alpha: 0.18, rot0: 2.0, vRot: 0.09, depth: 0.65 },
  { x0: 295, y0: 225, vx: 3.2, vy: -5.8, size: 15, shape: 'hex', color: '#A9CBE8', stroke: '#7CAAD1', alpha: 0.15, rot0: 0.9, vRot: -0.1, depth: 0.45 },
];

const BG_MOTES: BgMote[] = Array.from({ length: 18 }, (_, i) => {
  const colors = ['#A9CBE8', '#B7DCCB', '#C8B9E8', '#F0D99A', '#EFC0A7', '#A7D8D3'];
  return {
    x0: ((i * 73 + 29) % 390) + 15,
    y0: ((i * 119 + 41) % 620) + 20,
    vy: 6 + (i % 5) * 2.4,
    swayAmp: 7 + (i % 4) * 3.5,
    swayFreq: 0.45 + (i % 5) * 0.12,
    phase: i * 1.17,
    radius: 1.6 + (i % 3) * 0.9,
    color: colors[i % colors.length],
    alpha: 0.28 + (i % 4) * 0.08,
    depth: 0.3 + (i % 4) * 0.2,
  };
});

function wrapPos(val: number, span: number, pad: number): number {
  const total = span + pad * 2;
  const shifted = ((val + pad) % total + total) % total;
  return shifted - pad;
}

/**
 * Refined Light-Theme Frosted Glass 2D Canvas Renderer.
 * Palette:
 * - Warm Porcelain (#EEECE6) arena floor
 * - Soft Cloud (#F7F6F2) luminous highlights
 * - Mist Grey (#DADDE0) fine geometric gridlines
 * - Charcoal Ink (#30343B) high-legibility silhouettes & labels
 * - Curated Pastel accents for prisms, orbs, and soft ambient shadows
 */
export class ArenaRenderer {
  static draw(ctx: CanvasRenderingContext2D, s: RenderState): void {
    ctx.save();
    ctx.translate(s.shakeX, s.shakeY);

    // 1. Animated Warm Porcelain Environment (multi-layer drifting pastel light & fragments)
    this.drawAnimatedBackground(ctx, s);

    // Inner framed arena walls
    ctx.strokeStyle = '#DADDE0';
    ctx.lineWidth = 1.5;
    this.roundRect(ctx, 8, 10, ARENA_WIDTH - 16, ARENA_HEIGHT - 22, 16);
    ctx.stroke();

    // 2. Danger Defense Line
    ctx.save();
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = 'rgba(181, 91, 52, 0.36)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(24, DANGER_LINE_Y);
    ctx.lineTo(ARENA_WIDTH - 24, DANGER_LINE_Y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#8C929B';
    ctx.font = '500 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('Defense Line', ARENA_WIDTH - 24, DANGER_LINE_Y - 6);
    ctx.restore();

    // 3. 4x4 Optical Prism Placement Grid
    this.drawPrismGrid(ctx, s);

    // 4. Linked Portal & Chain Tether Energy Lines
    this.drawEnergyLinks(ctx, s);

    // 5. Passive Aura Fields (Magnet, Gravity, Time)
    this.drawPrismAuras(ctx, s);

    // 6. Placed Frosted Glass Prisms
    for (const prism of s.prismSystem.placed) {
      this.drawPlacedPrism(ctx, prism, s);
    }

    // 7. Enemies & Bosses
    for (const enemy of s.enemySystem.enemies) {
      this.drawEnemy(ctx, enemy, s.time);
    }

    // 8. Enemy Projectiles
    for (const proj of s.enemySystem.projectiles) {
      ctx.save();
      ctx.fillStyle = 'rgba(102, 82, 153, 0.18)';
      ctx.beginPath();
      ctx.arc(proj.x, proj.y, proj.radius + 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = proj.color;
      ctx.beginPath();
      ctx.arc(proj.x, proj.y, proj.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F7F6F2';
      ctx.beginPath();
      ctx.arc(proj.x, proj.y, proj.radius * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 9. Player Core & Slingshot Aiming Guide
    this.drawCoreAndSlingshot(ctx, s);

    // 10. Active Orbs & Smooth Pastel Ribbon Trails
    for (const orb of s.orbController.orbs) {
      this.drawOrb(ctx, orb);
    }

    // 11. Pooled Visual Effects (Shockwaves, Lightning Arcs, Particles, Shard Orbs, Damage Numbers)
    this.drawEffects(ctx, s.effects);

    // 12. Subtle Screen Flash on major events (Fusion / Boss / Core Hit)
    if (s.screenFlash.alpha > 0.005) {
      ctx.fillStyle = s.screenFlash.color;
      ctx.globalAlpha = s.screenFlash.alpha;
      ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  private static drawAnimatedBackground(ctx: CanvasRenderingContext2D, s: RenderState): void {
    const t = s.reducedMotion ? 0 : s.time;
    const px = s.reducedMotion ? 0 : s.parallaxX;
    const py = s.reducedMotion ? 0 : s.parallaxY;

    // Warm ivory / porcelain base
    ctx.fillStyle = '#EEECE6';
    ctx.fillRect(-16, -16, ARENA_WIDTH + 32, ARENA_HEIGHT + 32);

    // Layer 1: Slow drifting ambient pastel light gradients (sky, mint, lavender)
    const drift1X = Math.sin(t * 0.28) * 32 + px * 8;
    const drift1Y = Math.cos(t * 0.22) * 18 + py * 6;
    const topGlow = ctx.createRadialGradient(
      ARENA_WIDTH * 0.42 + drift1X,
      100 + drift1Y,
      12,
      ARENA_WIDTH * 0.42 + drift1X,
      110 + drift1Y,
      270
    );
    topGlow.addColorStop(0, 'rgba(169, 203, 232, 0.26)');
    topGlow.addColorStop(0.55, 'rgba(200, 185, 232, 0.11)');
    topGlow.addColorStop(1, 'rgba(238, 236, 230, 0)');
    ctx.fillStyle = topGlow;
    ctx.fillRect(0, 0, ARENA_WIDTH, 390);

    const drift2X = Math.cos(t * 0.24) * 28 - px * 6;
    const drift2Y = Math.sin(t * 0.19) * 16 - py * 5;
    const midGlow = ctx.createRadialGradient(
      ARENA_WIDTH * 0.78 + drift2X,
      320 + drift2Y,
      10,
      ARENA_WIDTH * 0.78 + drift2X,
      320 + drift2Y,
      220
    );
    midGlow.addColorStop(0, 'rgba(240, 217, 154, 0.18)');
    midGlow.addColorStop(1, 'rgba(238, 236, 230, 0)');
    ctx.fillStyle = midGlow;
    ctx.fillRect(0, 100, ARENA_WIDTH, 420);

    const bottomGlow = ctx.createRadialGradient(
      CORE_POS.x - drift1X * 0.4,
      CORE_POS.y + drift2Y * 0.3,
      10,
      CORE_POS.x,
      CORE_POS.y,
      210
    );
    bottomGlow.addColorStop(0, 'rgba(183, 220, 203, 0.28)');
    bottomGlow.addColorStop(1, 'rgba(238, 236, 230, 0)');
    ctx.fillStyle = bottomGlow;
    ctx.fillRect(0, 380, ARENA_WIDTH, 280);

    // Layer 2: Delicate optical caustics / subtle concentric light arcs
    ctx.save();
    ctx.beginPath();
    this.roundRect(ctx, 8, 10, ARENA_WIDTH - 16, ARENA_HEIGHT - 22, 16);
    ctx.clip();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.46)';
    ctx.lineWidth = 1;
    const arcCenterX = ARENA_WIDTH * 0.5 + Math.sin(t * 0.18) * 18 + px * 5;
    const arcCenterY = 330 + Math.cos(t * 0.15) * 14 + py * 5;
    for (let i = 0; i < 3; i++) {
      const r = 135 + i * 78 + Math.sin(t * 0.4 + i) * 5;
      ctx.beginPath();
      ctx.arc(arcCenterX, arcCenterY, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Subtle diagonal refractive light rays drifting smoothly
    const rayShift = ((t * 14) % 240) - 120;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.26)';
    ctx.lineWidth = 18;
    for (let i = -1; i <= 2; i++) {
      const rx = i * 240 + rayShift + px * 6;
      ctx.beginPath();
      ctx.moveTo(rx - 140, -20);
      ctx.lineTo(rx + 180, ARENA_HEIGHT + 20);
      ctx.stroke();
    }

    // Layer 3: Slowly drifting translucent frosted pastel prism fragments (zero abrupt resets!)
    for (const f of BG_FRAGMENTS) {
      const x = wrapPos(f.x0 + f.vx * t + px * 16 * f.depth, ARENA_WIDTH, 42);
      const y = wrapPos(f.y0 + f.vy * t + py * 14 * f.depth, ARENA_HEIGHT, 42);
      const rot = f.rot0 + f.vRot * t;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.globalAlpha = f.alpha;
      ctx.fillStyle = f.color;
      ctx.strokeStyle = f.stroke;
      ctx.lineWidth = 1;
      ctx.beginPath();
      if (f.shape === 'triangle') {
        for (let k = 0; k < 3; k++) {
          const a = (k * Math.PI * 2) / 3 - Math.PI / 2;
          const vx = Math.cos(a) * f.size;
          const vy = Math.sin(a) * f.size;
          if (k === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
      } else if (f.shape === 'diamond') {
        ctx.moveTo(0, -f.size);
        ctx.lineTo(f.size * 0.72, 0);
        ctx.lineTo(0, f.size);
        ctx.lineTo(-f.size * 0.72, 0);
      } else {
        for (let k = 0; k < 6; k++) {
          const a = (k * Math.PI) / 3;
          const vx = Math.cos(a) * f.size * 0.85;
          const vy = Math.sin(a) * f.size * 0.85;
          if (k === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Layer 4: Subtle floating ambient light motes
    for (const m of BG_MOTES) {
      const x = wrapPos(
        m.x0 + Math.sin(t * m.swayFreq + m.phase) * m.swayAmp + px * 10 * m.depth,
        ARENA_WIDTH,
        18
      );
      const y = wrapPos(m.y0 - m.vy * t + py * 10 * m.depth, ARENA_HEIGHT, 18);
      const pulse = 0.75 + 0.25 * Math.sin(t * 1.4 + m.phase);
      ctx.save();
      ctx.globalAlpha = m.alpha * pulse;
      ctx.fillStyle = m.color;
      ctx.beginPath();
      ctx.arc(x, y, m.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  private static drawPrismGrid(ctx: CanvasRenderingContext2D, s: RenderState): void {
    // Soft elevated glass tray behind the 4x4 grid
    ctx.save();
    ctx.fillStyle = 'rgba(247, 246, 242, 0.72)';
    this.roundRect(ctx, GRID_LEFT - 6, GRID_TOP - 6, GRID_WIDTH + 12, GRID_HEIGHT + 12, 14);
    ctx.fill();
    ctx.strokeStyle = '#DADDE0';
    ctx.lineWidth = 1;
    ctx.stroke();

    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const x = GRID_LEFT + c * CELL_W;
        const y = GRID_TOP + r * CELL_H;
        const isSelected = s.selectedCell && s.selectedCell.row === r && s.selectedCell.col === c;
        const placed = s.prismSystem.getAtCell(r, c);
        const isFusionTarget = placed && s.compatibleTargetUids.has(placed.uid);
        const isFusionSource = placed && s.fusionSourceUid === placed.uid;

        ctx.fillStyle = isFusionTarget
          ? 'rgba(240, 217, 154, 0.42)'
          : isFusionSource
            ? 'rgba(200, 185, 232, 0.36)'
            : isSelected
              ? 'rgba(169, 203, 232, 0.28)'
              : 'rgba(255, 255, 255, 0.34)';

        this.roundRect(ctx, x + 3, y + 3, CELL_W - 6, CELL_H - 6, 9);
        ctx.fill();

        ctx.strokeStyle = isFusionTarget
          ? '#9E781E'
          : isFusionSource
            ? '#665299'
            : isSelected
              ? '#3E6E99'
              : '#DADDE0';
        ctx.lineWidth = isSelected || isFusionTarget || isFusionSource ? 1.6 : 1;
        ctx.stroke();

        // Subtle optical crosshair dot in empty cells
        if (!placed) {
          ctx.fillStyle = '#CFD4DA';
          ctx.beginPath();
          ctx.arc(x + CELL_W / 2, y + CELL_H / 2, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  private static drawEnergyLinks(ctx: CanvasRenderingContext2D, s: RenderState): void {
    // Portal pair soft energy ribbon
    const drawnPairs = new Set<string>();
    for (const p of s.prismSystem.placed) {
      if (p.portalPairUid) {
        const key = [p.uid, p.portalPairUid].sort().join('-');
        if (drawnPairs.has(key)) continue;
        drawnPairs.add(key);
        const other = s.prismSystem.getByUid(p.portalPairUid);
        if (!other) continue;
        const a = s.prismSystem.getCellCenter(p.row, p.col);
        const b = s.prismSystem.getCellCenter(other.row, other.col);
        ctx.save();
        ctx.strokeStyle = 'rgba(46, 120, 93, 0.35)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.lineDashOffset = s.reducedMotion ? 0 : -s.time * 24;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Chain-marked enemies subtle lavender tether
    const marked = s.enemySystem.enemies.filter((e) => e.chainMarkedTurns > 0);
    if (marked.length >= 2) {
      ctx.save();
      ctx.strokeStyle = 'rgba(110, 90, 163, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      for (let i = 0; i < marked.length - 1; i++) {
        ctx.beginPath();
        ctx.moveTo(marked[i].x, marked[i].y);
        ctx.lineTo(marked[i + 1].x, marked[i + 1].y);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private static drawPrismAuras(ctx: CanvasRenderingContext2D, s: RenderState): void {
    for (const p of s.prismSystem.placed) {
      const id = p.prismId;
      const sec = p.fused?.secondaryPrismId;
      if (
        id === 'magnet' ||
        id === 'gravity' ||
        id === 'time' ||
        sec === 'magnet' ||
        sec === 'gravity' ||
        sec === 'time'
      ) {
        const pos = s.prismSystem.getCellCenter(p.row, p.col);
        const def = PRISM_REGISTRY[id];
        const pulse = s.reducedMotion ? 0 : Math.sin(s.time * 2.2 + p.row) * 4;
        const radius = (id === 'time' ? 115 : 95) + pulse;
        ctx.save();
        ctx.strokeStyle = def.color;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 1.25;
        ctx.setLineDash([4, 6]);
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  private static drawPlacedPrism(ctx: CanvasRenderingContext2D, prism: PlacedPrism, s: RenderState): void {
    const def = PRISM_REGISTRY[prism.prismId];
    const pos = s.prismSystem.getCellCenter(prism.row, prism.col);
    const scale = prism.placeScale * (1 + prism.pulse * 0.14);
    const r = def.radius;

    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.scale(scale, scale);

    // 1. Soft pastel ambient shadow beneath frosted glass prism
    ctx.save();
    ctx.translate(0, 4);
    ctx.fillStyle = 'rgba(48, 52, 59, 0.08)';
    this.traceCategoryShape(ctx, def.category, r);
    ctx.fill();
    ctx.restore();

    // 2. Activation / Fusion halo ring
    if (prism.pulse > 0.02 || prism.fusionGlow > 0.02) {
      ctx.save();
      ctx.strokeStyle = prism.fusionGlow > 0.05 ? '#9E781E' : def.accentColor;
      ctx.globalAlpha = Math.max(prism.pulse * 0.5, prism.fusionGlow * 0.7);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r + 5 + (1 - prism.pulse) * 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 3. Frosted Glass Body (translucent pastel + delicate top-left specular highlight)
    ctx.fillStyle = def.color;
    ctx.globalAlpha = 0.78;
    this.traceCategoryShape(ctx, def.category, r);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Inner specular frosted sheen
    ctx.save();
    this.traceCategoryShape(ctx, def.category, r - 2.5);
    ctx.clip();
    const grad = ctx.createLinearGradient(-r, -r, r, r);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.68)');
    grad.addColorStop(0.55, 'rgba(255, 255, 255, 0.14)');
    grad.addColorStop(1, 'rgba(48, 52, 59, 0.05)');
    ctx.fillStyle = grad;
    ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.restore();

    // Crisp thin colored edge (double gilded edge if Fused!)
    ctx.strokeStyle = prism.fused ? prism.fused.color : def.accentColor;
    ctx.lineWidth = prism.fused ? 2.2 : 1.6;
    this.traceCategoryShape(ctx, def.category, r);
    ctx.stroke();

    // 4. Inner Distinct Geometric Glyph (oriented with smooth `visualAngle` if rotatable)
    ctx.save();
    if (def.rotatable) {
      ctx.rotate(prism.visualAngle + Math.PI / 2);
    }
    this.drawPrismGlyph(ctx, prism, def.accentColor);
    ctx.restore();

    // 5. Void charge pip indicator
    if (prism.prismId === 'void' || prism.fused?.secondaryPrismId === 'void') {
      const needed = prism.tier >= 2 ? 2 : 3;
      for (let i = 0; i < needed; i++) {
        const px = (i - (needed - 1) / 2) * 7;
        ctx.fillStyle = i < prism.voidCharge ? '#665299' : '#DADDE0';
        ctx.beginPath();
        ctx.arc(px, r - 4, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 6. Tier / Fusion Corner Indicator (crisp charcoal/gold dots)
    if (prism.tier > 1 || prism.fused) {
      ctx.fillStyle = '#F7F6F2';
      ctx.strokeStyle = '#8F6A14';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(r - 4, -r + 4, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#8F6A14';
      ctx.font = '700 8.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(prism.fused ? '✦' : `${prism.tier}`, r - 4, -r + 4.5);
    }

    ctx.restore();
  }

  private static traceCategoryShape(ctx: CanvasRenderingContext2D, category: string, r: number): void {
    ctx.beginPath();
    if (category === 'directional') {
      // Crisp chamfered diamond
      ctx.moveTo(0, -r - 1);
      ctx.lineTo(r + 1, 0);
      ctx.lineTo(0, r + 1);
      ctx.lineTo(-r - 1, 0);
      ctx.closePath();
    } else if (category === 'damage') {
      // Balanced rounded triangle
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3 - Math.PI / 2;
        const px = Math.cos(a) * (r + 2);
        const py = Math.sin(a) * (r + 2) + 2;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else if (category === 'utility') {
      // Precision Hexagon
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 - Math.PI / 6;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else {
      // Advanced Octagon
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 + Math.PI / 8;
        const px = Math.cos(a) * (r + 0.5);
        const py = Math.sin(a) * (r + 0.5);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    }
  }

  private static drawPrismGlyph(ctx: CanvasRenderingContext2D, prism: PlacedPrism, ink: string): void {
    ctx.strokeStyle = ink;
    ctx.fillStyle = ink;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    switch (prism.prismId) {
      case 'reflector':
        // Horizontal mirror bar with normal tick
        ctx.beginPath();
        ctx.moveTo(-11, 2);
        ctx.lineTo(11, 2);
        ctx.moveTo(0, 2);
        ctx.lineTo(0, -8);
        ctx.moveTo(-4, -4);
        ctx.lineTo(0, -8);
        ctx.lineTo(4, -4);
        ctx.stroke();
        break;
      case 'splitter':
        ctx.beginPath();
        ctx.moveTo(0, 8);
        ctx.lineTo(0, 0);
        ctx.lineTo(-8, -8);
        ctx.moveTo(0, 0);
        ctx.lineTo(8, -8);
        ctx.stroke();
        break;
      case 'refractor':
        ctx.beginPath();
        ctx.moveTo(-5, 8);
        ctx.lineTo(-1, 0);
        ctx.lineTo(7, -8);
        ctx.moveTo(2, -8);
        ctx.lineTo(7, -8);
        ctx.lineTo(7, -3);
        ctx.stroke();
        break;
      case 'rotator':
      case 'gate':
        ctx.beginPath();
        ctx.moveTo(0, 9);
        ctx.lineTo(0, -9);
        ctx.moveTo(-5, -3);
        ctx.lineTo(0, -9);
        ctx.lineTo(5, -3);
        if (prism.prismId === 'gate') {
          ctx.moveTo(-8, 6);
          ctx.lineTo(8, 6);
        }
        ctx.stroke();
        break;
      case 'curve':
        ctx.beginPath();
        ctx.arc(2, 0, 8, Math.PI * 0.65, Math.PI * 1.85);
        ctx.stroke();
        break;
      case 'flame':
        ctx.beginPath();
        ctx.moveTo(0, -8);
        ctx.quadraticCurveTo(7, 0, 0, 8);
        ctx.quadraticCurveTo(-7, 0, 0, -8);
        ctx.stroke();
        break;
      case 'frost':
        for (let i = 0; i < 3; i++) {
          const a = (i * Math.PI) / 3;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * -8, Math.sin(a) * -8);
          ctx.lineTo(Math.cos(a) * 8, Math.sin(a) * 8);
          ctx.stroke();
        }
        break;
      case 'shock':
        ctx.beginPath();
        ctx.moveTo(3, -9);
        ctx.lineTo(-4, 0);
        ctx.lineTo(2, 0);
        ctx.lineTo(-3, 9);
        ctx.stroke();
        break;
      case 'pierce':
        ctx.beginPath();
        ctx.moveTo(0, -9);
        ctx.lineTo(0, 9);
        ctx.moveTo(-5, -4);
        ctx.lineTo(0, -9);
        ctx.lineTo(5, -4);
        ctx.stroke();
        break;
      case 'burst':
      case 'nova':
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 3, Math.sin(a) * 3);
          ctx.lineTo(Math.cos(a) * 9, Math.sin(a) * 9);
          ctx.stroke();
        }
        break;
      case 'critical':
        ctx.beginPath();
        ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
        ctx.moveTo(0, -10);
        ctx.lineTo(0, -4);
        ctx.moveTo(0, 4);
        ctx.lineTo(0, 10);
        ctx.stroke();
        break;
      case 'magnet':
        ctx.beginPath();
        ctx.arc(0, -1, 6, 0, Math.PI);
        ctx.moveTo(-6, -1);
        ctx.lineTo(-6, -7);
        ctx.moveTo(6, -1);
        ctx.lineTo(6, -7);
        ctx.stroke();
        break;
      case 'echo':
        ctx.beginPath();
        ctx.arc(-3, 0, 5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.arc(4, 0, 5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
        break;
      case 'gravity':
        ctx.beginPath();
        ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0, 0, 8.5, 0.4, Math.PI - 0.4);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, 8.5, Math.PI + 0.4, Math.PI * 2 - 0.4);
        ctx.stroke();
        break;
      case 'time':
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -5);
        ctx.moveTo(0, 0);
        ctx.lineTo(4, 2);
        ctx.stroke();
        break;
      case 'portal':
        ctx.beginPath();
        ctx.ellipse(0, 0, 5.5, 9, 0, 0, Math.PI * 2);
        ctx.stroke();
        break;
      case 'mirror':
        ctx.beginPath();
        ctx.moveTo(0, -9);
        ctx.lineTo(0, 9);
        ctx.moveTo(-7, -3);
        ctx.lineTo(-3, 0);
        ctx.lineTo(-7, 3);
        ctx.moveTo(7, -3);
        ctx.lineTo(3, 0);
        ctx.lineTo(7, 3);
        ctx.stroke();
        break;
      case 'void':
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0, 0, 9, 0, Math.PI * 1.4);
        ctx.stroke();
        break;
      case 'chain':
        ctx.beginPath();
        ctx.arc(-4, -3, 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(4, 3, 4, 0, Math.PI * 2);
        ctx.stroke();
        break;
      case 'bloom':
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * 4.5, Math.sin(a) * 4.5, 3, 0, Math.PI * 2);
          ctx.stroke();
        }
        break;
      case 'wild':
        ctx.font = '700 13px "Outfit", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('?', 0, 1);
        break;
      case 'legendary':
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4;
          const rad = i % 2 === 0 ? 10 : 4.2;
          if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath();
        ctx.fill();
        break;
    }
  }

  private static drawEnemy(ctx: CanvasRenderingContext2D, e: EnemyEntity, time: number): void {
    ctx.save();
    const recoilY = -e.recoil * 4.5;
    const recoilScale = 1 + e.recoil * 0.08;
    ctx.translate(e.x, e.y + recoilY);
    ctx.scale(e.spawnScale * recoilScale, e.spawnScale * (1 - e.recoil * 0.05));

    // Soft ground shadow
    ctx.fillStyle = 'rgba(48, 52, 59, 0.1)';
    ctx.beginPath();
    ctx.ellipse(0, e.radius * 0.72, e.radius * 0.85, e.radius * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();

    // Telegraph aim laser for Snipers & Bosses about to fire
    if (e.telegraphing) {
      ctx.save();
      ctx.strokeStyle = 'rgba(161, 70, 99, 0.32)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(0, e.radius);
      ctx.lineTo(CORE_POS.x - e.x, CORE_POS.y - e.y);
      ctx.stroke();
      ctx.restore();
    }

    // Status Auras (Frost rime / Burn embers / Chain ring)
    if (e.frostTurns > 0) {
      ctx.strokeStyle = '#3E6E99';
      ctx.fillStyle = 'rgba(169, 203, 232, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    if (e.burnTurns > 0) {
      ctx.strokeStyle = '#B55B34';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 7, time * 2, time * 2 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Distinct Geometric Enemy Silhouette (non-color-only readability!)
    const fill = e.hitFlash > 0.1 ? '#FFFFFF' : this.getEnemyPastelFill(e.type);
    const stroke = e.hitFlash > 0.1 ? '#30343B' : e.color;
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = e.type === 'armored' || e.type.startsWith('boss') ? 2.5 : 1.8;

    ctx.beginPath();
    if (e.type === 'fast') {
      // Sleek downward dart
      ctx.moveTo(0, e.radius + 2);
      ctx.lineTo(e.radius * 0.85, -e.radius * 0.85);
      ctx.lineTo(0, -e.radius * 0.35);
      ctx.lineTo(-e.radius * 0.85, -e.radius * 0.85);
      ctx.closePath();
    } else if (e.type === 'armored') {
      // Heavy bevel hexagon
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const px = Math.cos(a) * e.radius;
        const py = Math.sin(a) * e.radius;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else if (e.type === 'ranged') {
      // Lens Diamond
      ctx.moveTo(0, -e.radius);
      ctx.lineTo(e.radius, 0);
      ctx.lineTo(0, e.radius);
      ctx.lineTo(-e.radius, 0);
      ctx.closePath();
    } else if (e.type === 'explosive') {
      // 8-point volatile star mine
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8 + time * 0.8;
        const rad = i % 2 === 0 ? e.radius + 2 : e.radius * 0.68;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
    } else if (e.type === 'elite' || e.type.startsWith('boss')) {
      // Crowned octagon fortress
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 + Math.PI / 8;
        const px = Math.cos(a) * e.radius;
        const py = Math.sin(a) * e.radius;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else {
      // Basic Rounded Square Drone
      this.roundRect(ctx, -e.radius * 0.88, -e.radius * 0.88, e.radius * 1.76, e.radius * 1.76, 6);
    }
    ctx.fill();
    ctx.stroke();

    // Boss Rotating Energy Shield Arc
    if (e.type === 'boss_warden' || e.type === 'boss_sovereign') {
      ctx.strokeStyle = e.color;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 7, e.shieldAngle - 0.65, e.shieldAngle + 0.65);
      ctx.stroke();
    }

    // Crisp numeric HP inside enemy for instant mobile readability
    ctx.fillStyle = '#30343B';
    ctx.font = `700 ${e.radius >= 30 ? 13 : 10.5}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${Math.max(0, Math.ceil(e.hp))}`, 0, 0.5);

    // Compact HP bar above enemy with smooth trailing damage ghost bar
    const barW = Math.max(28, e.radius * 1.75);
    const barH = 4;
    const bx = -barW / 2;
    const by = -e.radius - 10;
    const hpRatio = Math.max(0, Math.min(1, e.hp / e.maxHp));
    const visRatio = Math.max(hpRatio, Math.min(1, e.visualHp / e.maxHp));
    ctx.fillStyle = '#DADDE0';
    this.roundRect(ctx, bx, by, barW, barH, 2);
    ctx.fill();
    if (visRatio > hpRatio + 0.01) {
      ctx.fillStyle = '#EFC0A7';
      this.roundRect(ctx, bx, by, barW * visRatio, barH, 2);
      ctx.fill();
    }
    if (hpRatio > 0) {
      ctx.fillStyle = e.color;
      this.roundRect(ctx, bx, by, barW * hpRatio, barH, 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private static getEnemyPastelFill(type: EnemyEntity['type']): string {
    switch (type) {
      case 'fast':
        return '#D8E7F4';
      case 'armored':
        return '#DFE3E8';
      case 'ranged':
        return '#E5DEF5';
      case 'explosive':
        return '#F7DFD2';
      case 'elite':
        return '#F2DBE3';
      case 'boss_warden':
        return '#DDE2F5';
      case 'boss_sovereign':
        return '#F7EBC9';
      default:
        return '#F7F6F2';
    }
  }

  private static drawCoreAndSlingshot(ctx: CanvasRenderingContext2D, s: RenderState): void {
    const shell = ORB_SHELL_REGISTRY[s.shellId];
    const hpRatio = Math.max(0, s.hp / s.maxHp);

    ctx.save();
    // Subtle launch zone ring
    ctx.strokeStyle = '#DADDE0';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(CORE_POS.x, CORE_POS.y, 40, 0, Math.PI * 2);
    ctx.stroke();

    // Core HP radial progress arc around launch cradle
    ctx.strokeStyle = hpRatio > 0.4 ? '#367A5F' : '#B55B34';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(CORE_POS.x, CORE_POS.y, 40, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * hpRatio);
    ctx.stroke();

    // Slingshot Predictive Trajectory & Elastic Band
    const aim = s.orbController.aim;
    if (aim.active && aim.valid && (s.phase === 'AIMING' || s.phase === 'BUILD')) {
      const pts = s.trajectoryAssist
        ? PhysicsController.predictTrajectory(CORE_POS, { x: aim.dirX, y: aim.dirY }, s.prismSystem, 480)
        : [
            CORE_POS,
            { x: CORE_POS.x + aim.dirX * 120, y: CORE_POS.y + aim.dirY * 120 },
          ];

      ctx.save();
      ctx.strokeStyle = shell.color;
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 7]);
      ctx.lineDashOffset = s.reducedMotion ? 0 : -s.time * 42;
      ctx.beginPath();
      pts.forEach((p, idx) => {
        if (idx === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.stroke();
      ctx.restore();

      // Pull-back elastic sling visual
      const pullVisualX = CORE_POS.x - aim.dirX * (aim.power * 44);
      const pullVisualY = CORE_POS.y - aim.dirY * (aim.power * 44);
      ctx.strokeStyle = '#8C929B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(CORE_POS.x - 18, CORE_POS.y);
      ctx.lineTo(pullVisualX, pullVisualY);
      ctx.lineTo(CORE_POS.x + 18, CORE_POS.y);
      ctx.stroke();

      // Power percentage callout
      ctx.fillStyle = '#30343B';
      ctx.font = '600 10.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${Math.round(aim.power * 100)}%`, CORE_POS.x, CORE_POS.y + 56);

      // Drawn Orb held in slingshot
      this.drawStaticCoreOrb(ctx, pullVisualX, pullVisualY, shell.radius, shell.color, shell.glowColor, shell.coreColor);
    } else if (s.phase === 'BUILD') {
      // Resting Orb ready to pull
      const breathe = s.reducedMotion ? 0 : Math.sin(s.time * 3) * 1.4;
      this.drawStaticCoreOrb(
        ctx,
        CORE_POS.x,
        CORE_POS.y,
        shell.radius + breathe * 0.5,
        shell.color,
        shell.glowColor,
        shell.coreColor
      );
      ctx.fillStyle = '#8C929B';
      ctx.font = '500 11px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Drag down to aim & sling', CORE_POS.x, CORE_POS.y + 56);
    }

    ctx.restore();
  }

  private static drawStaticCoreOrb(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    color: string,
    glow: string,
    core: string
  ): void {
    // Soft pastel halo
    ctx.fillStyle = glow;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.arc(x, y, radius + 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.fillStyle = core;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner specular bead
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x - radius * 0.25, y - radius * 0.25, radius * 0.26, 0, Math.PI * 2);
    ctx.fill();
  }

  private static drawOrb(ctx: CanvasRenderingContext2D, orb: ActiveOrb): void {
    const shell = ORB_SHELL_REGISTRY[orb.shellId];

    // Smooth tapered pastel ribbon trail
    if (orb.trail.length > 1) {
      for (let i = 1; i < orb.trail.length; i++) {
        const t = i / orb.trail.length;
        ctx.strokeStyle = orb.color;
        ctx.globalAlpha = t * 0.34;
        ctx.lineWidth = orb.radius * 1.35 * t;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(orb.trail[i - 1].x, orb.trail[i - 1].y);
        ctx.lineTo(orb.trail[i].x, orb.trail[i].y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // Subtle velocity-aligned stretch
    const angle = Math.atan2(orb.vy, orb.vx);
    const speed = Math.hypot(orb.vx, orb.vy);
    const stretch = Math.min(1.24, 1 + (speed - 350) * 0.0005);

    ctx.save();
    ctx.translate(orb.x, orb.y);
    ctx.rotate(angle);
    ctx.scale(stretch, 1 / Math.sqrt(stretch));

    ctx.fillStyle = shell.glowColor;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.arc(0, 0, orb.radius + 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.fillStyle = shell.coreColor;
    ctx.strokeStyle = orb.color;
    ctx.lineWidth = orb.isSubOrb ? 2 : 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, orb.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  private static drawEffects(ctx: CanvasRenderingContext2D, effects: EffectsPool): void {
    // Shockwave Rings
    for (const r of effects.rings) {
      if (!r.active) continue;
      const alpha = Math.max(0, r.life / r.maxLife);
      ctx.save();
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = alpha * 0.6;
      ctx.lineWidth = r.lineWidth;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Chain Lightning / Tether Arcs
    for (const a of effects.arcs) {
      if (!a.active) continue;
      const alpha = Math.max(0, a.life / a.maxLife);
      const midX = (a.x1 + a.x2) / 2 + (Math.random() - 0.5) * 14;
      const midY = (a.y1 + a.y2) / 2 + (Math.random() - 0.5) * 14;
      ctx.save();
      ctx.strokeStyle = a.color;
      ctx.globalAlpha = alpha * 0.85;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(a.x1, a.y1);
      ctx.lineTo(midX, midY);
      ctx.lineTo(a.x2, a.y2);
      ctx.stroke();
      ctx.restore();
    }

    // Soft Pastel Particle Bursts
    for (const p of effects.particles) {
      if (!p.active) continue;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.globalAlpha = p.alpha * 0.85;
      ctx.fillStyle = p.color;
      if (p.shape === 'diamond') {
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.lineTo(p.size, 0);
        ctx.lineTo(0, p.size);
        ctx.lineTo(-p.size, 0);
        ctx.closePath();
        ctx.fill();
      } else if (p.shape === 'shard') {
        ctx.fillRect(-p.size, -p.size * 0.45, p.size * 2, p.size * 0.9);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.75, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Flying Prism Shard collection motes gliding toward HUD counter
    for (const s of effects.shardOrbs) {
      if (!s.active || s.progress < 0) continue;
      const fade = s.progress > 0.85 ? (1 - s.progress) / 0.15 : 1;
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.globalAlpha = Math.max(0, fade);
      // Soft halo
      ctx.fillStyle = s.color;
      ctx.globalAlpha = Math.max(0, fade) * 0.35;
      ctx.beginPath();
      ctx.arc(0, 0, s.size * 1.9, 0, Math.PI * 2);
      ctx.fill();
      // Crisp crystal diamond
      ctx.globalAlpha = Math.max(0, fade) * 0.95;
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#8F6A14';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(0, -s.size);
      ctx.lineTo(s.size * 0.75, 0);
      ctx.lineTo(0, s.size);
      ctx.lineTo(-s.size * 0.75, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Floating Damage & Prism Callout Numbers
    for (const t of effects.texts) {
      if (!t.active) continue;
      const alpha = Math.min(1, (t.life / t.maxLife) * 1.4);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = t.color;
      ctx.font = t.isCrit
        ? '700 14px "JetBrains Mono", monospace'
        : '600 11.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(t.text, t.x, t.y);
      ctx.restore();
    }
  }

  private static roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ): void {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }
}
