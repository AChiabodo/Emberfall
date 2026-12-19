import { TILE } from '../config';
import type { TileMap } from './TileMap';

export interface PathPoint { x: number; y: number }

/** Minimal binary min-heap keyed by a single number. */
class MinHeap {
  private keys: number[] = [];
  private vals: number[] = [];

  get size(): number { return this.keys.length; }

  push(key: number, val: number): void {
    this.keys.push(key);
    this.vals.push(val);
    let i = this.keys.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.keys[p] <= this.keys[i]) break;
      this.swap(p, i);
      i = p;
    }
  }

  pop(): number {
    const top = this.vals[0];
    const lastK = this.keys.pop()!;
    const lastV = this.vals.pop()!;
    if (this.keys.length > 0) {
      this.keys[0] = lastK;
      this.vals[0] = lastV;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1, r = l + 1;
        let m = i;
        if (l < this.keys.length && this.keys[l] < this.keys[m]) m = l;
        if (r < this.keys.length && this.keys[r] < this.keys[m]) m = r;
        if (m === i) break;
        this.swap(m, i);
        i = m;
      }
    }
    return top;
  }

  private swap(a: number, b: number): void {
    const k = this.keys[a]; this.keys[a] = this.keys[b]; this.keys[b] = k;
    const v = this.vals[a]; this.vals[a] = this.vals[b]; this.vals[b] = v;
  }
}

const DIRS = [
  [1, 0], [-1, 0], [0, 1], [0, -1],
  [1, 1], [1, -1], [-1, 1], [-1, -1]
];

/**
 * A* on the tile grid, 8-directional, no corner cutting.
 * Returns tile-space waypoints (excluding the start tile), or null.
 */
export function findPath(
  map: TileMap,
  sx: number, sy: number,
  tx: number, ty: number
): PathPoint[] | null {
  if (!map.inBounds(sx, sy) || !map.inBounds(tx, ty)) return null;
  if (sx === tx && sy === ty) return [];

  const W = map.w, H = map.h;
  const open = new MinHeap();
  const g = new Float32Array(W * H).fill(Infinity);
  const parent = new Int32Array(W * H).fill(-1);
  const closed = new Uint8Array(W * H);

  const startIdx = sy * W + sx;
  const goalIdx = ty * W + tx;
  const h = (x: number, y: number): number => {
    const dx = Math.abs(x - tx), dy = Math.abs(y - ty);
    return (dx + dy) + (1.414 - 2) * Math.min(dx, dy); // octile
  };

  g[startIdx] = 0;
  open.push(h(sx, sy), startIdx);
  let expanded = 0;

  while (open.size > 0) {
    const cur = open.pop();
    if (cur === goalIdx) {
      // reconstruct
      const path: PathPoint[] = [];
      let c = cur;
      while (c !== startIdx && c !== -1) {
        path.push({ x: c % W, y: (c / W) | 0 });
        c = parent[c];
      }
      path.reverse();
      return path;
    }
    if (closed[cur]) continue;
    closed[cur] = 1;
    if (++expanded > 6000) return null;

    const cx = cur % W, cy = (cur / W) | 0;
    for (const [dx, dy] of DIRS) {
      const nx = cx + dx, ny = cy + dy;
      if (!map.canWalk(nx, ny)) continue;
      // never cut a BUILDING corner diagonally; terrain (rock/water/tree)
      // pinches stay crossable so a carved corridor remains connected for
      // long attack paths instead of reading as an unreachable island
      if (dx !== 0 && dy !== 0 &&
        (map.occupancy[map.idx(cx + dx, cy)] !== -1 || map.occupancy[map.idx(cx, cy + dy)] !== -1)) continue;
      const ni = ny * W + nx;
      if (closed[ni]) continue;
      const step = dx !== 0 && dy !== 0 ? 1.414 : 1;
      const ng = g[cur] + step;
      if (ng < g[ni]) {
        g[ni] = ng;
        parent[ni] = cur;
        open.push(ng + h(nx, ny), ni);
      }
    }
  }
  return null;
}

/** Convert a tile path into pixel-space waypoints (tile centers). */
export function pathToPixels(path: PathPoint[]): PathPoint[] {
  return path.map(p => ({ x: p.x * TILE + TILE / 2, y: p.y * TILE + TILE / 2 }));
}