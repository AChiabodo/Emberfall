import { MAP_W, MAP_H, TILE } from '../config';

/**
 * Fog of war: `explored` persists for the whole match,
 * `visible` is recomputed periodically from your units/buildings.
 * Only the player's vision is tracked (the AI deliberately knows the map).
 */
export class Fog {
  explored = new Uint8Array(MAP_W * MAP_H);
  visible = new Uint8Array(MAP_W * MAP_H);

  private idx(x: number, y: number): number { return y * MAP_W + x; }

  resetVisible(): void { this.visible.fill(0); }

  /** Stamp a circular area (tile-center coordinates, radius in tiles). */
  stamp(cx: number, cy: number, r: number): void {
    const x0 = Math.max(0, Math.floor(cx - r));
    const x1 = Math.min(MAP_W - 1, Math.ceil(cx + r));
    const y0 = Math.max(0, Math.floor(cy - r));
    const y1 = Math.min(MAP_H - 1, Math.ceil(cy + r));
    const r2 = r * r;
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx, dy = y - cy;
        if (dx * dx + dy * dy <= r2) {
          const i = this.idx(x, y);
          this.visible[i] = 1;
          this.explored[i] = 1;
        }
      }
    }
  }

  isVisible(x: number, y: number): boolean {
    if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) return false;
    return this.visible[this.idx(x, y)] === 1;
  }

  isExplored(x: number, y: number): boolean {
    if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) return false;
    return this.explored[this.idx(x, y)] === 1;
  }

  isVisiblePixel(px: number, py: number): boolean {
    return this.isVisible(Math.floor(px / TILE), Math.floor(py / TILE));
  }
}