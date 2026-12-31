// ============================================================
// Terrain as rich, neighbour-aware classic pixel art. Authored at
// native 32x32 art pixels per tile directly onto the 2048x2048
// 'terrain' canvas (no coarse upscaling — 4x the detail of 16px).
// Organic edges, shoreline beaches, deep/shallow water contours,
// layered pine & oak canopies, faceted rock cliffs and timbered
// gold mines. All variation is deterministic via hash2.
// ============================================================
import * as Phaser from 'phaser';
import { MAP_W, MAP_H, WORLD_W, WORLD_H, Tile } from '../config';
import { hash2 } from '../utils/rng';
import type { TileMap } from '../world/TileMap';
import { Px } from './pixel';
import { PAL, type Ramp } from './palette';

const ART = 32; // native art pixels per tile (matches TILE = 32)

/** Smooth organic grass/dirt noise using overlapping deterministic cells */
function cellTone(gx: number, gy: number, salt: number): number {
  return hash2(gx, gy, salt) * 0.6 +
    hash2(Math.floor(gx / 2), Math.floor(gy / 2), salt + 17) * 0.4;
}

/** Organic edge intrusion along one tile side (0=N, 1=E, 2=S, 3=W) */
function organicEdge(
  px: Px, X: number, Y: number, side: number,
  color: number, hi: number | null, maxDepth: number, salt: number
): void {
  const ox = X * ART;
  const oy = Y * ART;
  for (let i = 0; i < ART; i++) {
    const wave = Math.sin((i / ART) * Math.PI * 2 + hash2(X, Y, salt + side) * 6.28);
    const n = hash2(X * ART + i, Y * ART + side, salt);
    const d = Math.max(1, Math.round(maxDepth * (0.45 + 0.35 * wave + 0.4 * n)));
    if (side === 0) {
      px.rect(ox + i, oy, 1, d, color);
      if (hi !== null && n > 0.45) px.px(ox + i, oy + d, hi);
    } else if (side === 2) {
      px.rect(ox + i, oy + ART - d, 1, d, color);
      if (hi !== null && n > 0.45) px.px(ox + i, oy + ART - d - 1, hi);
    } else if (side === 1) {
      px.rect(ox + ART - d, oy + i, d, 1, color);
      if (hi !== null && n > 0.45) px.px(ox + ART - d - 1, oy + i, hi);
    } else {
      px.rect(ox, oy + i, d, 1, color);
      if (hi !== null && n > 0.45) px.px(ox + d, oy + i, hi);
    }
  }
}

/** Base organic ground fill using soft 4px-dithered tonal blobs (no quilt grid) */
function groundBase(px: Px, X: number, Y: number, r: Ramp, alt: Ramp | null, salt: number): void {
  const ox = X * ART;
  const oy = Y * ART;
  const macro = hash2(Math.floor(X / 2), Math.floor(Y / 2), salt + 5);
  const ramp = alt && macro > 0.62 ? alt : r;
  px.rect(ox, oy, ART, ART, ramp.base);

  // Subtle multi-scale mottling clusters
  for (let by = 0; by < ART; by += 4) {
    for (let bx = 0; bx < ART; bx += 4) {
      const t = cellTone(X * 8 + bx / 4, Y * 8 + by / 4, salt);
      if (t < 0.30) {
        px.rect(ox + bx, oy + by, 4, 4, ramp.shadow);
        if ((bx + by) % 8 === 0) px.px(ox + bx + 1, oy + by + 1, ramp.base);
      } else if (t > 0.72) {
        px.rect(ox + bx, oy + by, 4, 4, ramp.light);
        if ((bx + by) % 8 === 0) px.px(ox + bx + 2, oy + by + 2, ramp.base);
      }
    }
  }
  // Fine grain speckles break up any remaining flat patch
  for (let i = 0; i < 20; i++) {
    const h1 = hash2(X * 32 + i * 7, Y * 32 + i * 13, salt + 3);
    const h2 = hash2(X * 32 + i * 11, Y * 32 + i * 5, salt + 9);
    const ax = Math.floor(h1 * ART);
    const ay = Math.floor(h2 * ART);
    px.px(ox + ax, oy + ay, h1 > 0.66 ? ramp.light : h1 < 0.33 ? ramp.shadow : ramp.deep);
  }
}

function drawGrass(px: Px, X: number, Y: number, nb: Tile[]): void {
  const ox = X * ART;
  const oy = Y * ART;
  groundBase(px, X, Y, PAL.grass, PAL.meadow, 11);

  // Directional grass blade tufts (3-5 per tile)
  const tufts = 3 + Math.floor(hash2(X, Y, 29) * 3);
  for (let i = 0; i < tufts; i++) {
    const ax = 3 + Math.floor(hash2(X * 17 + i * 5, Y * 17 + i * 9, 31) * 26);
    const ay = 5 + Math.floor(hash2(X * 19 + i * 11, Y * 19 + i * 3, 37) * 24);
    px.px(ox + ax, oy + ay, PAL.grass.deep);
    px.px(ox + ax - 1, oy + ay - 1, PAL.grass.shadow);
    px.px(ox + ax, oy + ay - 1, PAL.grass.base);
    px.px(ox + ax + 1, oy + ay - 1, PAL.grass.light);
    px.px(ox + ax - 1, oy + ay - 2, PAL.grass.light);
    px.px(ox + ax + 1, oy + ay - 2, PAL.meadow.hi);
  }

  // Occasional clover patches, pebbles or wildflowers
  const f = hash2(X, Y, 41);
  if (f > 0.78) {
    const fx = ox + 5 + Math.floor(hash2(X, Y, 42) * 20);
    const fy = oy + 5 + Math.floor(hash2(X, Y, 43) * 20);
    const col = f > 0.92 ? PAL.gold.hi : f > 0.85 ? PAL.bone : 0xf4a8b8;
    px.px(fx, fy + 1, PAL.grass.deep);
    px.px(fx, fy, col);
    px.px(fx + 1, fy - 1, PAL.gold.base);
    if (f > 0.88) {
      px.px(fx + 4, fy + 2, col);
      px.px(fx + 4, fy + 3, PAL.grass.deep);
    }
  } else if (f < 0.14) {
    const rx = ox + 8 + Math.floor(hash2(X, Y, 44) * 16);
    const ry = oy + 8 + Math.floor(hash2(X, Y, 45) * 16);
    px.rect(rx, ry, 3, 2, PAL.rock.shadow);
    px.px(rx, ry, PAL.rock.light);
    px.px(rx + 1, ry, PAL.rock.base);
  }

  // Neighbour transitions: sandy bank at water, soft bevel at dirt/rock
  for (let s = 0; s < 4; s++) {
    const n = nb[s];
    if (n === Tile.Grass || n === Tile.Tree) continue;
    if (n === Tile.Water) {
      organicEdge(px, X, Y, s, PAL.sand.base, PAL.sand.shadow, 5, 71);
      organicEdge(px, X, Y, s, PAL.sand.light, null, 2, 73);
    } else if (n === Tile.Dirt || n === Tile.Gold) {
      organicEdge(px, X, Y, s, PAL.dirt.shadow, PAL.grass.deep, 3, 77);
    } else if (n === Tile.Rock) {
      organicEdge(px, X, Y, s, PAL.rock.shadow, PAL.grass.deep, 4, 79);
    }
  }
}

function drawDirt(px: Px, X: number, Y: number, nb: Tile[]): void {
  const ox = X * ART;
  const oy = Y * ART;
  groundBase(px, X, Y, PAL.dirt, null, 13);

  // Subtle scattered pebbles and worn soil scratches
  const pebbles = 3 + Math.floor(hash2(X, Y, 47) * 4);
  for (let i = 0; i < pebbles; i++) {
    const ax = 3 + Math.floor(hash2(X * 13 + i * 7, Y * 13 + i * 11, 51) * 25);
    const ay = 3 + Math.floor(hash2(X * 13 + i * 17, Y * 13 + i * 5, 53) * 25);
    px.px(ox + ax, oy + ay, PAL.rock.light);
    px.px(ox + ax + 1, oy + ay, PAL.rock.base);
    px.px(ox + ax, oy + ay + 1, PAL.dirt.deep);
    px.px(ox + ax + 1, oy + ay + 1, PAL.rock.shadow);
  }
  // Faint wagon-track depression on some tiles
  if (hash2(X, Y, 57) > 0.65) {
    px.rect(ox + 4, oy + 12, 22, 1, PAL.dirt.shadow);
    px.rect(ox + 6, oy + 13, 18, 1, PAL.dirt.deep);
    px.rect(ox + 5, oy + 20, 20, 1, PAL.dirt.shadow);
  }

  for (let s = 0; s < 4; s++) {
    const n = nb[s];
    if (n === Tile.Dirt || n === Tile.Gold) continue;
    if (n === Tile.Water) {
      organicEdge(px, X, Y, s, PAL.dirt.shadow, PAL.sand.base, 4, 83);
    } else if (n === Tile.Grass || n === Tile.Tree) {
      organicEdge(px, X, Y, s, PAL.grass.base, PAL.grass.deep, 4, 85);
    } else if (n === Tile.Rock) {
      organicEdge(px, X, Y, s, PAL.rock.shadow, PAL.dirt.deep, 4, 89);
    }
  }
}

function drawRock(px: Px, X: number, Y: number, nb: Tile[]): void {
  const ox = X * ART;
  const oy = Y * ART;
  groundBase(px, X, Y, PAL.rock, null, 17);

  // Layered craggy cliff facets with warm key light (top-left) and deep crevices
  const h = hash2(X, Y, 53);
  const bx = ox + 2 + Math.floor(h * 3);
  const by = oy + 3 + Math.floor(hash2(X, Y, 54) * 3);

  // Main upper boulder face
  px.poly([
    [bx + 4, by], [bx + 15, by + 1], [bx + 21, by + 8],
    [bx + 19, by + 17], [bx + 7, by + 19], [bx, by + 11]
  ], PAL.rock.shadow);
  px.poly([
    [bx + 4, by], [bx + 15, by + 1], [bx + 13, by + 10],
    [bx + 4, by + 11], [bx, by + 11]
  ], PAL.rock.base);
  px.poly([
    [bx + 4, by], [bx + 12, by + 1], [bx + 9, by + 6], [bx + 2, by + 7]
  ], PAL.rock.light);
  px.line(bx + 4, by, bx + 14, by + 1, PAL.rock.hi);
  px.line(bx + 4, by, bx + 1, by + 9, PAL.rock.light);
  // Crisp crevice crack
  px.line(bx + 13, by + 5, bx + 11, by + 15, PAL.rock.deep);
  px.line(bx + 11, by + 15, bx + 16, by + 17, PAL.rock.deep);

  // Secondary lower-right boulder
  const rx = ox + 17;
  const ry = oy + 15 + Math.floor(hash2(X, Y, 56) * 3);
  px.poly([
    [rx + 2, ry], [rx + 10, ry + 1], [rx + 12, ry + 8],
    [rx + 9, ry + 12], [rx + 1, ry + 10]
  ], PAL.rock.deep);
  px.poly([
    [rx + 2, ry], [rx + 9, ry + 1], [rx + 7, ry + 6], [rx + 1, ry + 7]
  ], PAL.rock.base);
  px.line(rx + 2, ry, rx + 8, ry + 1, PAL.rock.light);

  // Subtle moss/lichen tufts clinging to rock crowns
  if (hash2(X, Y, 60) > 0.52) {
    px.rect(bx + 4, by + 1, 3, 2, PAL.grass.shadow);
    px.px(bx + 5, by + 1, PAL.grass.base);
    px.px(bx + 6, by + 2, PAL.grass.light);
  }

  for (let s = 0; s < 4; s++) {
    const n = nb[s];
    if (n === Tile.Rock) continue;
    organicEdge(px, X, Y, s, PAL.rock.deep, PAL.rock.shadow, 3, 91);
  }
}

function drawTree(px: Px, X: number, Y: number, nb: Tile[]): void {
  drawGrass(px, X, Y, nb);
  const ox = X * ART;
  const oy = Y * ART;
  const kind = hash2(X, Y, 43);
  const shiftX = Math.floor(hash2(X, Y, 44) * 5) - 2;
  const shiftY = Math.floor(hash2(X, Y, 45) * 4) - 2;
  const cx = ox + 16 + shiftX;
  const cy = oy + 16 + shiftY;

  // Ground cast shadow (shifted down-right from top-left key light)
  px.contact(cx + 3, oy + 26, 11, 5);

  // Undergrowth ferns around trunk base
  px.px(cx - 5, oy + 25, PAL.foliage.shadow);
  px.px(cx - 4, oy + 24, PAL.foliage.base);
  px.px(cx + 4, oy + 25, PAL.foliage.shadow);
  px.px(cx + 5, oy + 24, PAL.foliage.base);

  // Trunk with bark shading & roots
  px.rect(cx - 2, oy + 17, 5, 9, PAL.timber.shadow);
  px.rect(cx - 2, oy + 17, 2, 9, PAL.timber.base);
  px.px(cx - 1, oy + 18, PAL.timber.light);
  px.rect(cx + 2, oy + 17, 1, 9, PAL.timber.deep);
  px.px(cx - 3, oy + 25, PAL.timber.shadow);
  px.px(cx + 3, oy + 25, PAL.timber.deep);

  if (kind < 0.56) {
    // Lush layered conifer pine (classic WC2 woodland look)
    const tiers = [
      { y: cy - 11, w: 6, h: 6 },
      { y: cy - 6, w: 9, h: 6 },
      { y: cy - 1, w: 12, h: 6 },
      { y: cy + 4, w: 13, h: 5 }
    ];
    for (const t of tiers) {
      px.poly([
        [cx, t.y - 2],
        [cx + t.w, t.y + t.h],
        [cx + t.w - 3, t.y + t.h + 1],
        [cx, t.y + t.h - 1],
        [cx - t.w + 3, t.y + t.h + 1],
        [cx - t.w, t.y + t.h]
      ], PAL.pine.deep);
      px.poly([
        [cx, t.y - 2],
        [cx + t.w - 2, t.y + t.h - 1],
        [cx - t.w + 1, t.y + t.h - 1]
      ], PAL.pine.shadow);
      px.poly([
        [cx, t.y - 2],
        [cx - 1, t.y + t.h - 2],
        [cx - t.w + 2, t.y + t.h - 2]
      ], PAL.pine.base);
      // sunlit pine bough needles on left edge
      px.line(cx - 1, t.y - 1, cx - t.w + 2, t.y + t.h - 2, PAL.pine.light);
      if (t.w >= 9) {
        px.px(cx - 3, t.y + 2, PAL.pine.hi);
        px.px(cx + 1, t.y + 1, PAL.pine.base);
      }
    }
    px.px(cx, cy - 13, PAL.pine.hi);
    px.px(cx - 1, cy - 12, PAL.pine.light);
  } else {
    // Broad leafy oak with clustered sunlit crown blobs
    px.ellipse(cx, cy + 2, 12, 9, PAL.foliage.deep);
    px.ellipse(cx - 5, cy + 2, 7, 6, PAL.foliage.shadow);
    px.ellipse(cx + 5, cy + 2, 7, 6, PAL.foliage.deep);
    px.ellipse(cx, cy - 4, 10, 8, PAL.foliage.shadow);
    px.ellipse(cx - 3, cy - 4, 7, 6, PAL.foliage.base);
    px.ellipse(cx + 4, cy - 2, 6, 5, PAL.foliage.base);
    px.ellipse(cx - 4, cy - 6, 5, 4, PAL.foliage.light);
    px.ellipse(cx + 1, cy - 8, 5, 3, PAL.foliage.light);
    // Crisp dappled leaf highlights
    const spots = [[-6, -6], [-4, -8], [-2, -7], [1, -9], [-1, -4], [3, -4], [-5, -2]];
    for (const [dx, dy] of spots) px.px(cx + dx, cy + dy, PAL.foliage.hi);
    // Warm sunlit oak rim
    px.px(cx - 8, cy - 1, PAL.foliage.light);
    px.px(cx - 7, cy - 4, PAL.foliage.hi);
  }
}

function drawWater(px: Px, X: number, Y: number, nb: Tile[]): void {
  const ox = X * ART;
  const oy = Y * ART;
  const nearLand = nb.some(n => n !== Tile.Water);
  px.rect(ox, oy, ART, ART, nearLand ? PAL.water.base : PAL.water.shadow);

  // Organic deep-water contour bands
  for (let by = 0; by < ART; by += 4) {
    for (let bx = 0; bx < ART; bx += 4) {
      const t = cellTone(X * 8 + bx / 4, Y * 8 + by / 4, 59);
      if (nearLand) {
        if (t > 0.65) px.rect(ox + bx, oy + by, 4, 4, PAL.water.light);
        else if (t < 0.25) px.rect(ox + bx, oy + by, 4, 4, PAL.water.shadow);
      } else {
        if (t > 0.72) px.rect(ox + bx, oy + by, 4, 4, PAL.water.base);
        else if (t < 0.28) px.rect(ox + bx, oy + by, 4, 4, PAL.water.deep);
      }
    }
  }

  // Shimmering wave crests (broken curves, never aligned grid stripes)
  const waves = 3 + Math.floor(hash2(X, Y, 61) * 2);
  for (let i = 0; i < waves; i++) {
    const wx = ox + 3 + Math.floor(hash2(X * 19 + i * 7, Y * 19 + i * 11, 63) * 19);
    const wy = oy + 4 + Math.floor(hash2(X * 17 + i * 13, Y * 17 + i * 5, 67) * 24);
    const len = 5 + Math.floor(hash2(i, X + Y, 69) * 5);
    px.rect(wx, wy, len, 1, PAL.water.light);
    px.px(wx + 1, wy - 1, PAL.water.hi);
    px.px(wx + len - 2, wy, PAL.water.hi);
    px.rect(wx + 1, wy + 1, Math.max(2, len - 2), 1, PAL.water.shadow);
  }

  // Shoreline surf: layered turquoise shallow shelf + crisp foam crest
  for (let s = 0; s < 4; s++) {
    if (nb[s] === Tile.Water) continue;
    organicEdge(px, X, Y, s, PAL.water.light, PAL.water.base, 6, 95);
    organicEdge(px, X, Y, s, PAL.foam, PAL.water.hi, 2, 97);
  }
}

function drawGold(px: Px, X: number, Y: number, nb: Tile[]): void {
  const ox = X * ART;
  const oy = Y * ART;
  groundBase(px, X, Y, PAL.dirt, null, 19);

  // Soft shadow around ore mound
  px.contact(ox + 16, oy + 25, 13, 6);

  // Craggy rocky hillock housing the mine entrance
  px.poly([
    [ox + 3, oy + 25], [ox + 2, oy + 14], [ox + 8, oy + 5],
    [ox + 22, oy + 4], [ox + 29, oy + 12], [ox + 29, oy + 25]
  ], PAL.rock.shadow);
  px.poly([
    [ox + 2, oy + 14], [ox + 8, oy + 5], [ox + 22, oy + 4],
    [ox + 18, oy + 11], [ox + 6, oy + 14]
  ], PAL.rock.base);
  px.poly([
    [ox + 8, oy + 5], [ox + 20, oy + 4], [ox + 16, oy + 8], [ox + 7, oy + 9]
  ], PAL.rock.light);
  px.line(ox + 8, oy + 5, ox + 20, oy + 4, PAL.rock.hi);

  // Timbered mine-shaft arch & deep tunnel mouth
  px.rect(ox + 10, oy + 13, 12, 13, PAL.rock.deep);
  px.rect(ox + 11, oy + 15, 10, 11, PAL.shade);
  // Heavy wooden support beams & cross lintel
  px.rampRect(ox + 9, oy + 12, 14, 3, PAL.timber);
  px.rampRect(ox + 9, oy + 14, 3, 12, PAL.timber);
  px.rampRect(ox + 20, oy + 14, 3, 12, PAL.timber);
  // Iron bracket rivets on lintel
  px.px(ox + 10, oy + 13, PAL.steel.light);
  px.px(ox + 21, oy + 13, PAL.steel.light);

  // Tiny mine-cart rails emerging from the tunnel
  px.line(ox + 13, oy + 23, ox + 12, oy + 30, PAL.steel.shadow);
  px.line(ox + 18, oy + 23, ox + 19, oy + 30, PAL.steel.shadow);
  px.rect(ox + 12, oy + 26, 8, 1, PAL.timber.deep);
  px.rect(ox + 11, oy + 28, 10, 1, PAL.timber.deep);

  // Gleaming gold veins & stacked nugget piles flanking the mine
  const drawNugget = (nx: number, ny: number, w: number, h: number): void => {
    px.rect(nx, ny, w, h, PAL.gold.shadow);
    px.rect(nx, ny, w - 1, h - 1, PAL.gold.base);
    px.rect(nx, ny, Math.max(1, w - 2), 1, PAL.gold.light);
    px.px(nx, ny, PAL.gold.hi);
  };
  drawNugget(ox + 4, oy + 19, 5, 4);
  drawNugget(ox + 5, oy + 16, 4, 3);
  drawNugget(ox + 23, oy + 18, 5, 5);
  drawNugget(ox + 24, oy + 15, 3, 3);
  drawNugget(ox + 14, oy + 8, 5, 3);
  // Shimmering vein streaks through the rock crown
  px.line(ox + 5, oy + 11, ox + 9, oy + 7, PAL.gold.light);
  px.line(ox + 21, oy + 8, ox + 26, oy + 13, PAL.gold.base);
  px.px(ox + 9, oy + 7, PAL.gold.hi);
  px.px(ox + 25, oy + 12, PAL.gold.hi);
  // Warm lantern hanging from lintel
  px.glow(ox + 16, oy + 17, 6, PAL.gold.hi, 0.35);
  px.px(ox + 16, oy + 16, PAL.gold.hi);
  px.px(ox + 16, oy + 17, PAL.gold.base);

  for (let s = 0; s < 4; s++) {
    const n = nb[s];
    if (n === Tile.Dirt || n === Tile.Gold) continue;
    organicEdge(px, X, Y, s, n === Tile.Water ? PAL.dirt.shadow
      : n === Tile.Grass || n === Tile.Tree ? PAL.grass.shadow : PAL.rock.shadow, null, 3, 101);
  }
}

export function buildTerrainTexture(scene: Phaser.Scene, map: TileMap): void {
  const px = new Px(MAP_W * ART, MAP_H * ART);
  const at = (x: number, y: number): Tile =>
    (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) ? Tile.Rock : map.at(x, y);

  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const t = map.at(x, y);
      const nb = [at(x, y - 1), at(x + 1, y), at(x, y + 1), at(x - 1, y)];
      switch (t) {
        case Tile.Water: drawWater(px, x, y, nb); break;
        case Tile.Grass: drawGrass(px, x, y, nb); break;
        case Tile.Dirt: drawDirt(px, x, y, nb); break;
        case Tile.Rock: drawRock(px, x, y, nb); break;
        case Tile.Tree: drawTree(px, x, y, nb); break;
        case Tile.Gold: drawGold(px, x, y, nb); break;
      }
    }
  }

  // Baked 1:1 native 32px/tile pixel art into the 2048x2048 world canvas
  if (scene.textures.exists('terrain')) scene.textures.remove('terrain');
  const tex = scene.textures.createCanvas('terrain', WORLD_W, WORLD_H)!;
  tex.context.imageSmoothingEnabled = false;
  tex.context.drawImage(px.canvas, 0, 0, WORLD_W, WORLD_H);
  tex.refresh();
  tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
  scene.add.image(0, 0, 'terrain').setOrigin(0, 0).setDepth(0);
}