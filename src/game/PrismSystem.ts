import { FusionSystem } from './FusionSystem';
import { PRISM_REGISTRY } from './PrismRegistry';
import { InventoryPrism, PlacedPrism, PrismId, Vec2 } from './types';

export const ARENA_WIDTH = 420;
export const ARENA_HEIGHT = 660;

// 4x4 Prism Grid geometry inside the 420x660 portrait arena
export const GRID_COLS = 4;
export const GRID_ROWS = 4;
export const GRID_LEFT = 50;
export const GRID_TOP = 210;
export const CELL_W = 80;
export const CELL_H = 68;
export const GRID_WIDTH = GRID_COLS * CELL_W; // 320
export const GRID_HEIGHT = GRID_ROWS * CELL_H; // 272

export const CORE_POS: Vec2 = { x: ARENA_WIDTH / 2, y: 582 };
export const DANGER_LINE_Y = 532;

let nextPrismUid = 1;

export function makePrismUid(): string {
  return `p_${nextPrismUid++}`;
}

export class PrismSystem {
  placed: PlacedPrism[] = [];
  inventory: InventoryPrism[] = [];
  maxPlaced = 6;

  reset(startingPrisms: PrismId[], maxPlaced: number): void {
    this.placed = [];
    this.inventory = [];
    this.maxPlaced = maxPlaced;

    // Auto-place the first prism in an intuitive tactical spot so the board feels alive immediately
    startingPrisms.forEach((pid, idx) => {
      if (idx === 0) {
        const angleRad = (1 * Math.PI) / 4 - Math.PI / 2;
        this.placed.push({
          uid: makePrismUid(),
          prismId: pid,
          row: 2,
          col: 1,
          rotation: 1,
          tier: 1,
          pulse: 0,
          visualAngle: angleRad,
          placeScale: 1,
          fusionGlow: 0,
          voidCharge: 0,
          bloomTimer: 0,
          bloomCount: 0,
        });
      } else {
        this.inventory.push({
          uid: makePrismUid(),
          prismId: pid,
          tier: 1,
        });
      }
    });
  }

  restoreFromSave(
    placedData: Array<Pick<PlacedPrism, 'uid' | 'prismId' | 'row' | 'col' | 'rotation' | 'tier' | 'fused' | 'voidCharge'>>,
    inventoryData: InventoryPrism[],
    maxPlaced: number
  ): void {
    this.maxPlaced = maxPlaced;
    let maxUidNum = 0;
    const trackUid = (uid: string) => {
      const m = /^p_(\d+)$/.exec(uid);
      if (m) {
        const n = Number(m[1]);
        if (Number.isFinite(n) && n > maxUidNum) maxUidNum = n;
      }
    };
    for (const p of placedData) trackUid(p.uid);
    for (const i of inventoryData) trackUid(i.uid);
    if (maxUidNum >= nextPrismUid) {
      nextPrismUid = maxUidNum + 1;
    }

    this.placed = placedData.map((p) => ({
      ...p,
      pulse: 0,
      visualAngle: (p.rotation * Math.PI) / 4 - Math.PI / 2,
      placeScale: 0.6,
      fusionGlow: 0,
      bloomTimer: 0,
      bloomCount: 0,
    }));
    this.inventory = inventoryData.map((i) => ({ ...i }));
    this.relinkPortals();
  }

  getCellCenter(row: number, col: number): Vec2 {
    return {
      x: GRID_LEFT + col * CELL_W + CELL_W / 2,
      y: GRID_TOP + row * CELL_H + CELL_H / 2,
    };
  }

  pointToCell(x: number, y: number): { row: number; col: number } | null {
    if (x < GRID_LEFT || x > GRID_LEFT + GRID_WIDTH || y < GRID_TOP || y > GRID_TOP + GRID_HEIGHT) {
      return null;
    }
    const col = Math.floor((x - GRID_LEFT) / CELL_W);
    const row = Math.floor((y - GRID_TOP) / CELL_H);
    if (row < 0 || row >= GRID_ROWS || col < 0 || col >= GRID_COLS) return null;
    return { row, col };
  }

  getAtCell(row: number, col: number): PlacedPrism | undefined {
    return this.placed.find((p) => p.row === row && p.col === col);
  }

  getByUid(uid: string): PlacedPrism | undefined {
    return this.placed.find((p) => p.uid === uid);
  }

  addToInventory(prismId: PrismId, tier = 1): InventoryPrism {
    const item: InventoryPrism = { uid: makePrismUid(), prismId, tier };
    this.inventory.push(item);
    return item;
  }

  placeFromInventory(invUid: string, row: number, col: number): { ok: boolean; prism?: PlacedPrism; reason?: string } {
    if (this.getAtCell(row, col)) return { ok: false, reason: 'Cell is occupied' };
    if (this.placed.length >= this.maxPlaced) return { ok: false, reason: `Grid limit (${this.maxPlaced}) reached` };
    const idx = this.inventory.findIndex((i) => i.uid === invUid);
    if (idx === -1) return { ok: false, reason: 'Prism not in tray' };

    const item = this.inventory[idx];
    this.inventory.splice(idx, 1);

    const initRot = item.prismId === 'reflector' ? 1 : 0;
    const placed: PlacedPrism = {
      uid: item.uid,
      prismId: item.prismId,
      row,
      col,
      rotation: initRot,
      tier: item.tier,
      fused: item.fused,
      pulse: 0.7,
      visualAngle: (initRot * Math.PI) / 4 - Math.PI / 2,
      placeScale: 0.35, // Smooth pop-in animation!
      fusionGlow: 0,
      voidCharge: 0,
      bloomTimer: 0,
      bloomCount: 0,
    };
    this.placed.push(placed);
    this.relinkPortals();
    return { ok: true, prism: placed };
  }

  movePlaced(uid: string, toRow: number, toCol: number): boolean {
    const prism = this.getByUid(uid);
    if (!prism) return false;
    const occupant = this.getAtCell(toRow, toCol);
    if (occupant) {
      // Smooth swap!
      occupant.row = prism.row;
      occupant.col = prism.col;
      occupant.placeScale = 0.78;
    }
    prism.row = toRow;
    prism.col = toCol;
    prism.placeScale = 0.72;
    this.relinkPortals();
    return true;
  }

  rotatePlaced(uid: string, delta = 1): boolean {
    const prism = this.getByUid(uid);
    if (!prism) return false;
    prism.rotation = (prism.rotation + delta + 8) % 8;
    prism.pulse = 0.55;
    return true;
  }

  stashPlaced(uid: string): boolean {
    const idx = this.placed.findIndex((p) => p.uid === uid);
    if (idx === -1) return false;
    const [removed] = this.placed.splice(idx, 1);
    this.inventory.push({
      uid: removed.uid,
      prismId: removed.prismId,
      tier: removed.tier,
      fused: removed.fused,
    });
    this.relinkPortals();
    return true;
  }

  upgradePlaced(uid: string): PlacedPrism | null {
    const prism = this.getByUid(uid);
    if (!prism || prism.tier >= 3) return null;
    prism.tier += 1;
    prism.placeScale = 0.65;
    prism.fusionGlow = 1;
    prism.pulse = 1;
    return prism;
  }

  /**
   * Executes fusion between a source prism (either on grid or in tray) and a target prism on grid.
   */
  fusePrisms(
    sourceUid: string,
    targetUid: string
  ): { ok: boolean; result?: PlacedPrism; recipeId?: string; resultName?: string } {
    if (sourceUid === targetUid) return { ok: false };
    const target = this.getByUid(targetUid);
    if (!target) return { ok: false };

    const placedSourceIdx = this.placed.findIndex((p) => p.uid === sourceUid);
    const invSourceIdx = this.inventory.findIndex((i) => i.uid === sourceUid);
    const source = placedSourceIdx >= 0 ? this.placed[placedSourceIdx] : invSourceIdx >= 0 ? this.inventory[invSourceIdx] : null;
    if (!source) return { ok: false };

    const match = FusionSystem.checkCompatibility(source, target);
    if (!match) return { ok: false };

    // Remove source
    if (placedSourceIdx >= 0) {
      this.placed.splice(placedSourceIdx, 1);
    } else if (invSourceIdx >= 0) {
      this.inventory.splice(invSourceIdx, 1);
    }

    // Transform target into the fused prism with animated glow & scale bounce
    target.prismId = match.resultBase;
    target.tier = match.resultTier;
    target.fused = match.fusedMeta;
    target.placeScale = 0.45;
    target.fusionGlow = 1.0;
    target.pulse = 1.0;
    this.relinkPortals();

    return {
      ok: true,
      result: target,
      recipeId: match.recipe?.id,
      resultName: match.resultName,
    };
  }

  relinkPortals(): void {
    const portals = this.placed.filter(
      (p) => p.prismId === 'portal' || p.fused?.secondaryPrismId === 'portal'
    );
    for (const p of this.placed) p.portalPairUid = undefined;
    for (let i = 0; i + 1 < portals.length; i += 2) {
      portals[i].portalPairUid = portals[i + 1].uid;
      portals[i + 1].portalPairUid = portals[i].uid;
    }
  }

  resetTurnTimers(): void {
    for (const p of this.placed) {
      p.bloomTimer = 0;
      p.bloomCount = 0;
    }
  }

  /** Smooth delta-time interpolation for rotation, placement scale, pulse, and fusion glow */
  updateVisuals(dt: number, reducedMotion: boolean): void {
    for (const p of this.placed) {
      // Smooth pulse decay
      if (p.pulse > 0) p.pulse = Math.max(0, p.pulse - dt * 2.4);
      if (p.fusionGlow > 0) p.fusionGlow = Math.max(0, p.fusionGlow - dt * 0.9);

      // Smooth spring placement scale
      if (reducedMotion) {
        p.placeScale = 1;
      } else if (p.placeScale < 1) {
        p.placeScale = Math.min(1, p.placeScale + (1 - p.placeScale) * Math.min(1, dt * 14) + dt * 0.6);
      }

      // Shortest-arc smooth angular interpolation
      const targetAngle = (p.rotation * Math.PI) / 4 - Math.PI / 2;
      if (reducedMotion) {
        p.visualAngle = targetAngle;
      } else {
        let diff = targetAngle - p.visualAngle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        p.visualAngle += diff * Math.min(1, dt * 16);
      }
    }
  }

  getDisplayName(p: { prismId: PrismId; tier: number; fused?: { fusedName: string } }): string {
    const base = p.fused ? p.fused.fusedName : PRISM_REGISTRY[p.prismId].name;
    return p.tier > 1 ? `${base} Mk.${p.tier}` : base;
  }
}
