// ============================================================
// Terrain as neighbour-aware pixel art. Authored at 16x16 art
// pixels per tile on a 1024x1024 canvas, then baked x2 into the
// 2048x2048 'terrain' texture with nearest neighbour, so tiles
// stay chunky and seamless at engine scale. All variation comes
// from hash2 — deterministic per map seed, never Math.random.
// ============================================================
import * as Phaser from 'phaser';
import { TILE, MAP_W, MAP_H, WORLD_W, WORLD_H, Tile } from '../config';
import { hash2 } from '../utils/rng';
import type { TileMap } from '../world/TileMap';
import { Px } from './pixel';
import { PAL, type Ramp } from './palette';

const ART = 16; // art pixels per tile

/** jagged 1-2px intrusion of `color` along one tile edge */
function fringe(px: Px, X: number, Y: number, side: number, color: number, deep: number): void {
  for (let i = 0; i < ART; i++) {
    const h = hash2(X * ART + i, Y * ART + side, 23);
    if (h < 0.45) continue;
    const d = h > 0.8 ? deep : 1;
    if (side === 0) px.rect(X * ART + i, Y * ART, 1, d, color);
    else if (side === 2) px.rect(X * ART + i, Y * ART + ART - d, 1, d, color);
    else if (side === 1) px.rect(X * ART + ART - d, Y * ART + i, d, 1, color);
    else px.rect(X * ART, Y * ART + i, d, 1, color);
  }
}

/** 4x4 tonal patchwork so large fields never look flat */
function patchwork(px: Px, X: number, Y: number, r: Ramp, salt: number): void {
  for (let by = 0; by < 4; by++) {
    for (let bx = 0; bx < 4; bx++) {
      const h = hash2(X * 4 + bx, Y * 4 + by, salt);
      const tone = h < 0.28 ? r.shadow : h < 0.78 ? r.base : r.light;
      px.rect(X * ART + bx * 4, Y * ART + by * 4, 4, 4, tone);
    }
  }
  // speckle break-up so the 4x4 patches never read as a quilt
  for (let i = 0; i < 7; i++) {
    const h = hash2(X * 16 + i * 3, Y * 16 + i * 7, salt + 1);
    const ax = Math.floor(h * ART), ay = Math.floor(hash2(i, X + Y, salt + 2) * ART);
    px.px(X * ART + ax, Y * ART + ay, h > 0.5 ? r.light : r.deep);
  }
}

function drawGrass(px: Px, X: number, Y: number, nb: Tile[]): void {
  patchwork(px, X, Y, PAL.grass, 11);
  for (let i = 0; i < 3; i++) {
    const h = hash2(X * ART + i * 7, Y * ART + i * 13, 31);
    const ax = 1 + Math.floor(h * 13), ay = 2 + Math.floor(hash2(i, X + Y, 37) * 12);
    px.px(X * ART + ax, Y * ART + ay, PAL.grass.shadow);
    px.px(X * ART + ax, Y * ART + ay - 1, PAL.grass.light);
  }
  const f = hash2(X, Y, 41);
  if (f > 0.86) {
    px.px(X * ART + 3 + Math.floor(f * 9), Y * ART + 4 + Math.floor(f * 7),
      f > 0.94 ? PAL.gold.hi : PAL.bone);
  }
  for (let s = 0; s < 4; s++) {
    const n = nb[s];
    if (n === Tile.Grass || n === Tile.Tree) continue;
    if (n === Tile.Water) fringe(px, X, Y, s, PAL.foam, 1);
    else fringe(px, X, Y, s, n === Tile.Dirt || n === Tile.Gold ? PAL.dirt.shadow : PAL.rock.shadow, 2);
  }
}

function drawTree(px: Px, X: number, Y: number, nb: Tile[]): void {
  drawGrass(px, X, Y, nb);
  const h = hash2(X, Y, 43);
  const tall = h > 0.5 ? 1 : 0;
  // trunk + conifer tiers, lit on the left slope
  px.rect(X * ART + 7, Y * ART + 10 + tall, 2, 5 - tall, PAL.timber.shadow);
  for (let t = 0; t < 3; t++) {
    const y = Y * ART + 2 + t * 3 + tall;
    const half = 2 + t * 2;
    px.rect(X * ART + 8 - half, y, half * 2, 3, PAL.grass.deep);
    px.rect(X * ART + 8 - half, y, half, 1, PAL.grass.shadow);
  }
  px.px(X * ART + 8, Y * ART + 1 + tall, PAL.grass.light);
}

function drawDirt(px: Px, X: number, Y: number, nb: Tile[]): void {
  patchwork(px, X, Y, PAL.dirt, 13);
  for (let i = 0; i < 2; i++) {
    const h = hash2(X * ART + i * 5, Y * ART + i * 9, 47);
    const ax = 1 + Math.floor(h * 13), ay = 1 + Math.floor(hash2(i, X + Y, 51) * 13);
    px.px(X * ART + ax, Y * ART + ay, PAL.rock.shadow);
    px.px(X * ART + ax, Y * ART + ay - 1, PAL.rock.light);
  }
  for (let s = 0; s < 4; s++) {
    const n = nb[s];
    if (n === Tile.Dirt || n === Tile.Gold) continue;
    fringe(px, X, Y, s, n === Tile.Water ? PAL.dirt.shadow
      : n === Tile.Grass || n === Tile.Tree ? PAL.grass.shadow : PAL.rock.shadow, 2);
  }
}

function drawRock(px: Px, X: number, Y: number, nb: Tile[]): void {
  patchwork(px, X, Y, PAL.rock, 17);
  // boulders with lit crowns and deep cracks
  const h = hash2(X, Y, 53);
  px.rect(X * ART + 2, Y * ART + 4 + Math.floor(h * 4), 6, 5, PAL.rock.shadow);
  px.rect(X * ART + 2, Y * ART + 4 + Math.floor(h * 4), 6, 1, PAL.rock.light);
  px.rect(X * ART + 9, Y * ART + 8, 5, 5, PAL.rock.shadow);
  px.rect(X * ART + 9, Y * ART + 8, 5, 1, PAL.rock.light);
  px.line(X * ART + 3, Y * ART + 12, X * ART + 12, Y * ART + 6, PAL.rock.deep);
  for (let s = 0; s < 4; s++) {
    const n = nb[s];
    if (n === Tile.Rock) continue;
    fringe(px, X, Y, s, n === Tile.Water ? PAL.rock.shadow
      : n === Tile.Grass || n === Tile.Tree ? PAL.rock.shadow : PAL.dirt.shadow, 2);
  }
}

function drawWater(px: Px, X: number, Y: number, nb: Tile[]): void {
  px.rect(X * ART, Y * ART, ART, ART, PAL.water.base);
  px.rect(X * ART, Y * ART + 10, ART, 6, PAL.water.shadow);
  // two scattered wave crests, positioned by hash so rows never align
  for (let i = 0; i < 2; i++) {
    const h = hash2(X * 16 + i * 5, Y * 16 + i * 9, 59);
    const wx = 1 + Math.floor(h * 9);
    const wy = 1 + Math.floor(hash2(i, X + Y, 61) * 10);
    px.rect(X * ART + wx, Y * ART + wy, 5, 1, PAL.water.light);
    px.px(X * ART + wx + 5, Y * ART + wy, PAL.water.hi);
  }
  for (let s = 0; s < 4; s++) {
    const n = nb[s];
    if (n !== Tile.Water) {
      fringe(px, X, Y, s, PAL.foam, 2);
      fringe(px, X, Y, s, PAL.water.light, 3);
    }
  }
}

function drawGold(px: Px, X: number, Y: number, nb: Tile[]): void {
  patchwork(px, X, Y, PAL.dirt, 19);
  // rocky outcrop with golden veins and a dark cave mouth
  px.rect(X * ART + 3, Y * ART + 3, 10, 10, PAL.rock.shadow);
  px.rect(X * ART + 4, Y * ART + 3, 8, 3, PAL.rock.base);
  px.rect(X * ART + 4, Y * ART + 3, 4, 1, PAL.rock.light);
  px.rect(X * ART + 8, Y * ART + 8, 4, 5, PAL.rock.deep);
  px.line(X * ART + 5, Y * ART + 11, X * ART + 10, Y * ART + 5, PAL.gold.base);
  px.line(X * ART + 6, Y * ART + 12, X * ART + 12, Y * ART + 8, PAL.gold.shadow);
  px.px(X * ART + 10, Y * ART + 5, PAL.gold.hi);
  px.px(X * ART + 5, Y * ART + 11, PAL.gold.light);
  for (let s = 0; s < 4; s++) {
    const n = nb[s];
    if (n === Tile.Dirt || n === Tile.Gold) continue;
    fringe(px, X, Y, s, n === Tile.Water ? PAL.dirt.shadow
      : n === Tile.Grass || n === Tile.Tree ? PAL.grass.shadow : PAL.rock.shadow, 2);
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

  // bake x2 into the world-sized texture with nearest neighbour
  if (scene.textures.exists('terrain')) scene.textures.remove('terrain');
  const tex = scene.textures.createCanvas('terrain', WORLD_W, WORLD_H)!;
  tex.context.imageSmoothingEnabled = false;
  tex.context.drawImage(px.canvas, 0, 0, WORLD_W, WORLD_H);
  tex.refresh();
  tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
  scene.add.image(0, 0, 'terrain').setOrigin(0, 0).setDepth(0);
}