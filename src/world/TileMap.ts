import { MAP_W, MAP_H, TILE, Tile, SPAWNS } from '../config';
import { hash2, mulberry32 } from '../utils/rng';

/**
 * Tile grid with terrain generation:
 *  - value-noise biome pass (water / rock / grass / dirt / forest)
 *  - guaranteed land corridors between spawns and the central gold cluster
 *  - building occupancy layer
 */
export class TileMap {
  readonly w = MAP_W;
  readonly h = MAP_H;
  tiles = new Uint8Array(MAP_W * MAP_H);
  occupancy = new Int32Array(MAP_W * MAP_H).fill(-1);
  goldTiles: { x: number; y: number }[] = [];

  idx(x: number, y: number): number { return y * this.w + x; }
  inBounds(x: number, y: number): boolean { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
  at(x: number, y: number): Tile { return this.tiles[this.idx(x, y)] as Tile; }
  set(x: number, y: number, t: Tile): void { this.tiles[this.idx(x, y)] = t; }

  isPassableTerrain(t: Tile): boolean {
    return t === Tile.Grass || t === Tile.Dirt || t === Tile.Gold;
  }

  /** Walkable = passable terrain and not claimed by a building. */
  canWalk(x: number, y: number): boolean {
    return this.inBounds(x, y) &&
      this.isPassableTerrain(this.at(x, y)) &&
      this.occupancy[this.idx(x, y)] === -1;
  }

  canWalkPixel(px: number, py: number): boolean {
    return this.canWalk(Math.floor(px / TILE), Math.floor(py / TILE));
  }

  tileAtPixel(px: number, py: number): { x: number; y: number } {
    return { x: Math.floor(px / TILE), y: Math.floor(py / TILE) };
  }

  claim(x: number, y: number, size: number, id: number): void {
    for (let yy = y; yy < y + size; yy++)
      for (let xx = x; xx < x + size; xx++)
        if (this.inBounds(xx, yy)) this.occupancy[this.idx(xx, yy)] = id;
  }

  release(x: number, y: number, size: number): void {
    for (let yy = y; yy < y + size; yy++)
      for (let xx = x; xx < x + size; xx++)
        if (this.inBounds(xx, yy)) this.occupancy[this.idx(xx, yy)] = -1;
  }

  /** Nearest walkable tile within a spiral search (for unreachable goals). */
  nearestWalkable(tx: number, ty: number, range = 4): { x: number; y: number } | null {
    if (this.canWalk(tx, ty)) return { x: tx, y: ty };
    for (let r = 1; r <= range; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          const x = tx + dx, y = ty + dy;
          if (this.canWalk(x, y)) return { x, y };
        }
      }
    }
    return null;
  }

  // ----------------------------------------------------------
  // Generation
  // ----------------------------------------------------------
  generate(seed: number, teamCount = 2): void {
    const rnd = mulberry32(seed);
    this.tiles.fill(Tile.Grass);
    this.goldTiles = [];

    const smooth = (t: number) => t * t * (3 - 2 * t);
    const noise = (x: number, y: number, scale: number): number => {
      const gx = x / scale, gy = y / scale;
      const x0 = Math.floor(gx), y0 = Math.floor(gy);
      const fx = smooth(gx - x0), fy = smooth(gy - y0);
      const v00 = hash2(x0, y0, seed), v10 = hash2(x0 + 1, y0, seed);
      const v01 = hash2(x0, y0 + 1, seed), v11 = hash2(x0 + 1, y0 + 1, seed);
      return (v00 * (1 - fx) + v10 * fx) * (1 - fy) + (v01 * (1 - fx) + v11 * fx) * fy;
    };
    const fbm = (x: number, y: number): number =>
      noise(x, y, 18) * 0.55 + noise(x, y, 9) * 0.3 + noise(x, y, 5) * 0.15;

    // Biome pass
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const e = fbm(x, y);
        const m = noise(x + 999, y + 999, 12);
        if (e < 0.36) this.set(x, y, Tile.Water);
        else if (e > 0.72) this.set(x, y, Tile.Rock);
        else if (noise(x + 500, y + 500, 7) > 0.56 && m > 0.45 && hash2(x * 3, y * 7, seed) < 0.55) {
          this.set(x, y, Tile.Tree);
        } else if (noise(x + 77, y + 77, 10) > 0.63) {
          this.set(x, y, Tile.Dirt);
        } else {
          this.set(x, y, Tile.Grass);
        }
      }
    }

    // Clear spawn areas
    const centre = { x: Math.floor(this.w / 2), y: Math.floor(this.h / 2) };
    const spawns = SPAWNS.slice(0, Math.max(2, teamCount));
    if (teamCount <= 2) {
      // the two-team path is frozen byte-for-byte so existing v2 saves
      // reload onto the same terrain
      for (const s of spawns) this.clearArea(s.x, s.y, 6);
      this.clearArea(centre.x, centre.y, 4);
      this.mineCluster(spawns[0].x + 4, spawns[0].y - 3, 3, rnd);
      this.mineCluster(spawns[1].x - 4, spawns[1].y + 3, 3, rnd);
      this.mineCluster(centre.x, centre.y, 4, rnd);
      this.carveCorridor(spawns[0], spawns[1]);
      this.carveCorridor(spawns[0], centre);
      this.carveCorridor(spawns[1], centre);
      return;
    }
    // >2 teams: clear every spawn, mirror a mine cluster into each corner,
    // and connect each spawn to the centre and to its ring neighbour
    for (const s of spawns) this.clearArea(s.x, s.y, 6);
    this.clearArea(centre.x, centre.y, 4);
    for (const s of spawns) {
      const dx = s.x < this.w / 2 ? 4 : -4;
      const dy = s.y < this.h / 2 ? 3 : -3;
      this.mineCluster(s.x + dx, s.y + dy, 3, rnd);
    }
    this.mineCluster(centre.x, centre.y, 4, rnd);
    spawns.forEach((s, i) => {
      this.carveCorridor(s, centre);
      this.carveCorridor(s, spawns[(i + 1) % spawns.length]);
    });
  }

  private clearArea(cx: number, cy: number, r: number): void {
    for (let y = cy - r; y <= cy + r; y++) {
      for (let x = cx - r; x <= cx + r; x++) {
        if (!this.inBounds(x, y)) continue;
        const t = this.at(x, y);
        if (t === Tile.Water || t === Tile.Rock || t === Tile.Tree) {
          this.set(x, y, hash2(x, y, 3) < 0.3 ? Tile.Dirt : Tile.Grass);
        }
      }
    }
  }

  private mineCluster(cx: number, cy: number, n: number, rnd: () => number): void {
    const offsets = [[0, 0], [1, 1], [-1, 1], [1, -1], [0, 2], [2, 0]];
    for (let i = 0; i < n; i++) {
      const [dx, dy] = offsets[i % offsets.length];
      const x = cx + dx + Math.floor(rnd() * 2) - (rnd() < 0.5 ? 1 : 0);
      const y = cy + dy + Math.floor(rnd() * 2) - (rnd() < 0.5 ? 1 : 0);
      if (!this.inBounds(x, y)) continue;
      const t = this.at(x, y);
      if (t === Tile.Grass || t === Tile.Dirt) {
        this.set(x, y, Tile.Gold);
        this.goldTiles.push({ x, y });
      }
    }
  }

  /**
   * Dijkstra over the grid where rough terrain is expensive but crossable.
   * The resulting path is converted into real terrain (a land bridge/road).
   */
  private carveCorridor(from: { x: number; y: number }, to: { x: number; y: number }): void {
    const W = this.w, H = this.h;
    const cost = (t: Tile): number => {
      switch (t) {
        case Tile.Grass: case Tile.Dirt: case Tile.Gold: return 1;
        case Tile.Tree: return 5;
        case Tile.Rock: return 9;
        case Tile.Water: return 14;
      }
    };
    const dist = new Float64Array(W * H).fill(Infinity);
    const prev = new Int32Array(W * H).fill(-1);
    const visited = new Uint8Array(W * H);
    // simple bucket-less Dijkstra with linear scan (4096 nodes — fine)
    const startIdx = this.idx(from.x, from.y);
    const goalIdx = this.idx(to.x, to.y);
    dist[startIdx] = 0;
    for (;;) {
      let cur = -1, best = Infinity;
      for (let i = 0; i < W * H; i++) {
        if (!visited[i] && dist[i] < best) { best = dist[i]; cur = i; }
      }
      if (cur === -1) break;
      if (cur === goalIdx) break;
      visited[cur] = 1;
      const cx = cur % W, cy = (cur / W) | 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = cx + dx, ny = cy + dy;
          if (!this.inBounds(nx, ny)) continue;
          const ni = this.idx(nx, ny);
          if (visited[ni]) continue;
          const nd = dist[cur] + cost(this.at(nx, ny)) * (dx !== 0 && dy !== 0 ? 1.414 : 1);
          if (nd < dist[ni]) { dist[ni] = nd; prev[ni] = cur; }
        }
      }
    }
    if (prev[goalIdx] === -1 && goalIdx !== startIdx) return;
    let cur = goalIdx;
    while (cur !== -1) {
      const cx = cur % W, cy = (cur / W) | 0;
      const t = this.at(cx, cy);
      if (t === Tile.Water) this.set(cx, cy, Tile.Dirt);
      else if (t === Tile.Rock) this.set(cx, cy, Tile.Dirt);
      else if (t === Tile.Tree) this.set(cx, cy, Tile.Grass);
      cur = prev[cur];
    }
  }
}