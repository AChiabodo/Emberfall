// ============================================================
// Procedural art: every sprite is drawn in code at boot.
// No external asset files are required.
// ============================================================
import * as Phaser from 'phaser';
import {
  TILE, MAP_W, MAP_H, WORLD_W, WORLD_H,
  Team, Tile, UnitType, BuildingType
} from './config';
import { hash2 } from './utils/rng';
import type { TileMap } from './world/TileMap';

interface Palette { body: number; trim: number; dark: number; skin: number }

const PALETTES: Palette[] = [
  { body: 0x2e6fd8, trim: 0x9fd4ff, dark: 0x1b3f7a, skin: 0xe9c6a0 }, // Ash Pact (player)
  { body: 0xd23b2f, trim: 0xffb0a4, dark: 0x7a1b1b, skin: 0xd9b48f }  // Night Coven (enemy)
];

type G = Phaser.GameObjects.Graphics;

function makeG(scene: Phaser.Scene): G {
  return scene.make.graphics({}, false);
}

// ------------------------------------------------------------
// Units (32x32)
// ------------------------------------------------------------
function drawWorker(g: G, p: Palette): void {
  g.fillStyle(0x000000, 0.25); g.fillEllipse(16, 26, 18, 7);
  g.fillStyle(p.body); g.fillCircle(16, 18, 7);
  g.fillStyle(p.trim); g.fillRect(10, 17, 12, 3);
  g.fillStyle(p.skin); g.fillCircle(16, 9, 5);
  g.fillStyle(p.dark); g.fillRect(11, 5, 10, 4); g.fillRect(13, 2, 6, 4);
  g.lineStyle(2, 0x8a6b45, 1); g.lineBetween(24, 8, 27, 20);
  g.fillStyle(0x9aa0ab); g.fillRect(22, 5, 7, 4);
}

function drawGuard(g: G, p: Palette): void {
  g.fillStyle(0x000000, 0.25); g.fillEllipse(16, 26, 20, 8);
  g.fillStyle(p.body); g.fillCircle(15, 17, 8);
  g.fillStyle(p.dark); g.fillCircle(15, 8, 5); g.fillRect(10, 7, 10, 4);
  g.fillStyle(p.trim); g.fillRect(21, 12, 6, 10);
  g.lineStyle(1, p.dark, 1); g.strokeRect(21, 12, 6, 10);
  g.lineStyle(2, 0xd9d9d9, 1); g.lineBetween(6, 20, 10, 6);
  g.fillStyle(0x8a6b45); g.fillRect(5, 19, 6, 3);
}

function drawArcher(g: G, p: Palette): void {
  g.fillStyle(0x000000, 0.25); g.fillEllipse(16, 26, 18, 7);
  g.fillStyle(p.body); g.fillCircle(15, 18, 7);
  g.fillStyle(p.skin); g.fillCircle(15, 9, 5);
  g.fillStyle(p.dark); g.fillRect(10, 5, 10, 4);
  g.lineStyle(2, 0x8a6b45, 1);
  g.beginPath(); g.arc(22, 16, 8, -1.2, 1.2, false); g.strokePath();
  g.lineStyle(1, 0xdddddd, 1); g.lineBetween(24.9, 8.6, 24.9, 23.4);
  g.lineStyle(1, 0xc9a227, 1); g.lineBetween(15, 16, 26, 16);
}

function drawNightShade(g: G, p: Palette): void {
  g.fillStyle(0x66fff2, 0.10); g.fillCircle(16, 16, 13);
  g.fillStyle(0x000000, 0.25); g.fillEllipse(16, 26, 18, 7);
  g.fillStyle(0x241b3a); g.fillCircle(16, 17, 7);
  g.fillStyle(0x1a1330); g.fillTriangle(8, 14, 16, 2, 24, 14);
  g.fillStyle(0x66fff2); g.fillCircle(13, 12, 1.6); g.fillCircle(19, 12, 1.6);
  g.fillStyle(p.trim); g.fillRect(10, 18, 12, 3);
}

function drawHero(g: G, p: Palette): void {
  g.fillStyle(0xffd75e, 0.12); g.fillCircle(16, 16, 14);
  g.fillStyle(0x000000, 0.25); g.fillEllipse(16, 27, 22, 8);
  g.fillStyle(p.dark); g.fillTriangle(8, 24, 16, 8, 24, 24);
  g.fillStyle(p.body); g.fillCircle(16, 17, 8);
  g.fillStyle(p.skin); g.fillCircle(16, 9, 5);
  g.fillStyle(0xffd75e);
  g.fillRect(11, 3, 10, 2);
  g.fillTriangle(11, 4, 13, 0, 15, 4);
  g.fillTriangle(17, 4, 19, 0, 21, 4);
  g.lineStyle(2, 0xd9d9d9, 1); g.lineBetween(25, 2, 25, 16);
  g.fillStyle(0x8a6b45); g.fillRect(23, 15, 5, 3);
}

const UNIT_DRAWERS: Record<UnitType, (g: G, p: Palette) => void> = {
  [UnitType.Worker]: drawWorker,
  [UnitType.Guard]: drawGuard,
  [UnitType.Archer]: drawArcher,
  [UnitType.NightShade]: drawNightShade,
  [UnitType.Hero]: drawHero
};

// ------------------------------------------------------------
// Buildings
// ------------------------------------------------------------
function drawKeep(g: G, p: Palette): void {
  g.fillStyle(0x6f7683); g.fillRect(6, 30, 84, 58);
  g.lineStyle(3, 0x4a505c, 1); g.strokeRect(6, 30, 84, 58);
  g.fillStyle(0x7d8492);
  for (let i = 0; i < 6; i++) g.fillRect(6 + i * 15, 22, 10, 12);
  g.fillStyle(0x8a91a0); g.fillRect(36, 8, 24, 30);
  g.lineStyle(2, 0x4a505c, 1); g.strokeRect(36, 8, 24, 30);
  g.fillStyle(p.dark); g.fillTriangle(34, 10, 48, 0, 62, 10);
  g.fillStyle(0x3a2f28); g.fillRect(40, 62, 16, 26);
  g.lineStyle(2, 0x2a211c, 1); g.strokeRect(40, 62, 16, 26);
  g.fillStyle(p.body); g.fillRect(14, 36, 10, 26);
  g.fillStyle(p.trim); g.fillRect(14, 36, 10, 5);
  g.fillStyle(p.body); g.fillRect(72, 36, 10, 26);
  g.fillStyle(p.trim); g.fillRect(72, 36, 10, 5);
  g.fillStyle(0x2c313a); g.fillRect(42, 16, 4, 7); g.fillRect(50, 16, 4, 7);
}

function drawBarracks(g: G, p: Palette): void {
  g.fillStyle(0x7a5a3a); g.fillRect(6, 28, 52, 30);
  g.lineStyle(2, 0x4a3524, 1); g.strokeRect(6, 28, 52, 30);
  g.fillStyle(p.body); g.fillTriangle(2, 30, 32, 6, 62, 30);
  g.lineStyle(2, p.dark, 1); g.strokeTriangle(2, 30, 32, 6, 62, 30);
  g.fillStyle(0x3a2b1d); g.fillRect(26, 40, 12, 18);
  g.lineStyle(2, 0xcfcfcf, 1);
  g.lineBetween(11, 32, 19, 40); g.lineBetween(19, 32, 11, 40);
}

function drawRange(g: G, p: Palette): void {
  g.fillStyle(0x8a6b4a); g.fillRect(6, 28, 52, 30);
  g.lineStyle(2, 0x4a3524, 1); g.strokeRect(6, 28, 52, 30);
  g.fillStyle(0x5f4630); g.fillTriangle(2, 30, 32, 8, 62, 30);
  g.lineStyle(2, 0x3a2b1d, 1); g.strokeTriangle(2, 30, 32, 8, 62, 30);
  g.fillStyle(p.body); g.fillRect(6, 28, 52, 4);
  g.fillStyle(0x3a2b1d); g.fillRect(14, 42, 10, 16);
  g.lineStyle(2, 0xf2f2f2, 1); g.strokeCircle(46, 44, 9);
  g.lineStyle(2, p.body, 1); g.strokeCircle(46, 44, 5);
  g.fillStyle(0xffd75e); g.fillCircle(46, 44, 2);
}

function drawTower(g: G, p: Palette): void {
  g.fillStyle(0x8f95a0); g.fillRect(8, 12, 16, 28);
  g.lineStyle(2, 0x565b66, 1); g.strokeRect(8, 12, 16, 28);
  g.fillStyle(0x7d8492); g.fillRect(5, 6, 22, 8);
  g.fillStyle(0x565b66); g.fillRect(6, 3, 4, 4); g.fillRect(14, 3, 4, 4); g.fillRect(22, 3, 4, 4);
  g.fillStyle(0x2c313a); g.fillRect(14, 20, 4, 8);
  g.lineStyle(2, 0x5a4632, 1); g.lineBetween(16, 8, 16, 1);
  g.fillStyle(p.body); g.fillTriangle(16, 1, 26, 4, 16, 7);
}

const BUILDING_DRAWERS: Record<BuildingType, (g: G, p: Palette) => void> = {
  [BuildingType.Keep]: drawKeep,
  [BuildingType.Barracks]: drawBarracks,
  [BuildingType.Range]: drawRange,
  [BuildingType.Tower]: drawTower
};

const BUILDING_SIZES: Record<BuildingType, [number, number]> = {
  [BuildingType.Keep]: [96, 96],
  [BuildingType.Barracks]: [64, 64],
  [BuildingType.Range]: [64, 64],
  [BuildingType.Tower]: [32, 44]
};

// ------------------------------------------------------------
// Icons & FX
// ------------------------------------------------------------
function drawIcons(scene: Phaser.Scene): void {
  let g = makeG(scene);
  // gold coin
  g.fillStyle(0xffd34d); g.fillCircle(8, 8, 7);
  g.lineStyle(1, 0xb8860b, 1); g.strokeCircle(8, 8, 7);
  g.lineStyle(2, 0xfff2b0, 1); g.lineBetween(5, 6, 7, 4);
  g.generateTexture('icon_gold', 16, 16); g.destroy();

  // moonstone
  g = makeG(scene);
  g.fillStyle(0x9fe8ff); g.fillCircle(8, 8, 7);
  g.fillStyle(0x6fb9d6); g.fillCircle(6, 6, 2); g.fillCircle(10, 9, 1.5); g.fillCircle(5, 11, 1.2);
  g.lineStyle(1, 0x4a90a8, 1); g.strokeCircle(8, 8, 7);
  g.generateTexture('icon_moon', 16, 16); g.destroy();

  // sun
  g = makeG(scene);
  g.fillStyle(0xffd34d); g.fillCircle(8, 8, 5);
  g.lineStyle(2, 0xffd34d, 1);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    g.lineBetween(8 + Math.cos(a) * 6.5, 8 + Math.sin(a) * 6.5, 8 + Math.cos(a) * 8, 8 + Math.sin(a) * 8);
  }
  g.generateTexture('icon_sun', 16, 16); g.destroy();

  // stop
  g = makeG(scene);
  g.fillStyle(0xd23b2f); g.fillCircle(8, 8, 7);
  g.fillStyle(0xffffff); g.fillRect(4, 7, 8, 2);
  g.generateTexture('icon_stop', 16, 16); g.destroy();

  // attack-move (crossed arrows)
  g = makeG(scene);
  g.lineStyle(2, 0xffd34d, 1);
  g.lineBetween(3, 13, 13, 3); g.lineBetween(3, 3, 13, 13);
  g.fillStyle(0xffd34d);
  g.fillTriangle(11, 1, 15, 2, 13, 5);
  g.fillTriangle(1, 11, 2, 15, 5, 13);
  g.generateTexture('icon_attackmove', 16, 16); g.destroy();

  // nova ring
  g = makeG(scene);
  g.lineStyle(2, 0x9fe8ff, 1); g.strokeCircle(8, 8, 6);
  g.fillStyle(0x9fe8ff, 0.35); g.fillCircle(8, 8, 4);
  g.generateTexture('icon_nova', 16, 16); g.destroy();

  // projectile
  g = makeG(scene);
  g.fillStyle(0xffffff); g.fillCircle(4, 4, 3);
  g.generateTexture('proj', 8, 8); g.destroy();

  // spark
  g = makeG(scene);
  g.fillStyle(0xffffff); g.fillCircle(6, 6, 4);
  g.generateTexture('fx_spark', 12, 12); g.destroy();

  // nova ring FX (large)
  g = makeG(scene);
  g.lineStyle(5, 0xffffff, 1); g.strokeCircle(48, 48, 42);
  g.lineStyle(2, 0xffffff, 0.6); g.strokeCircle(48, 48, 30);
  g.generateTexture('fx_ring', 96, 96); g.destroy();
}

// ------------------------------------------------------------
// Terrain: one big canvas texture for the whole map (fast)
// ------------------------------------------------------------
function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

export function buildTerrainTexture(scene: Phaser.Scene, map: TileMap): void {
  if (scene.textures.exists('terrain')) scene.textures.remove('terrain');
  const tex = scene.textures.createCanvas('terrain', WORLD_W, WORLD_H)!;
  const ctx = tex.context;

  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const t = map.at(x, y);
      const px = x * TILE, py = y * TILE;
      const h = hash2(x, y, 7);

      switch (t) {
        case Tile.Water: {
          ctx.fillStyle = '#1d4e89';
          ctx.fillRect(px, py, TILE, TILE);
          ctx.fillStyle = '#2a6ab0';
          ctx.fillRect(px + 4 + h * 8, py + 7, 10, 2);
          ctx.fillRect(px + 14 - h * 8, py + 19, 12, 2);
          break;
        }
        case Tile.Grass: {
          ctx.fillStyle = '#3c7a3c';
          ctx.fillRect(px, py, TILE, TILE);
          ctx.fillStyle = '#2f6330';
          ctx.fillRect(px + h * 20, py + ((h * 53) % 20), 3, 3);
          ctx.fillRect(px + ((h * 91) % 24), py + 6 + ((h * 37) % 20), 2, 2);
          ctx.fillStyle = '#4a8f4a';
          ctx.fillRect(px + 4 + ((h * 67) % 22), py + 14 + ((h * 29) % 14), 2, 2);
          break;
        }
        case Tile.Dirt: {
          ctx.fillStyle = '#7a674a';
          ctx.fillRect(px, py, TILE, TILE);
          ctx.fillStyle = '#6a5840';
          ctx.fillRect(px + h * 22, py + ((h * 47) % 22), 3, 2);
          ctx.fillRect(px + ((h * 83) % 24), py + 4 + ((h * 31) % 22), 2, 2);
          break;
        }
        case Tile.Rock: {
          ctx.fillStyle = '#6e7480';
          ctx.fillRect(px, py, TILE, TILE);
          ctx.fillStyle = '#878d99';
          ctx.fillRect(px + 4, py + 4, 14, 8);
          ctx.fillStyle = '#565b66';
          ctx.fillRect(px + 6, py + 20, 18, 4);
          ctx.fillRect(px + 20, py + 8, 4, 14);
          break;
        }
        case Tile.Tree: {
          ctx.fillStyle = '#3c7a3c';
          ctx.fillRect(px, py, TILE, TILE);
          ctx.fillStyle = '#5a4632';
          ctx.fillRect(px + 13, py + 18, 6, 11);
          ctx.fillStyle = '#245224';
          circle(ctx, px + 16, py + 13, 11);
          ctx.fillStyle = '#2f6b2f';
          circle(ctx, px + 12 + h * 6, py + 10, 6);
          break;
        }
        case Tile.Gold: {
          ctx.fillStyle = '#7a674a';
          ctx.fillRect(px, py, TILE, TILE);
          ctx.fillStyle = '#d8a93c';
          circle(ctx, px + 9, py + 12, 5);
          circle(ctx, px + 21, py + 18, 6);
          circle(ctx, px + 15, py + 25, 4);
          ctx.fillStyle = '#ffe9a8';
          circle(ctx, px + 8 + h * 4, py + 10, 2);
          circle(ctx, px + 20, py + 16 + h * 3, 2);
          break;
        }
      }
    }
  }
  tex.refresh();
  scene.add.image(0, 0, 'terrain').setOrigin(0, 0).setDepth(0);
}

// ------------------------------------------------------------
// Master entry — called once by BootScene
// ------------------------------------------------------------
export function createAllTextures(scene: Phaser.Scene): void {
  for (let team = 0; team < 2; team++) {
    const p = PALETTES[team];
    for (const key of Object.keys(UNIT_DRAWERS)) {
      const type = Number(key) as UnitType;
      const g = makeG(scene);
      UNIT_DRAWERS[type](g, p);
      g.generateTexture(`unit_${type}_${team}`, 32, 32);
      g.destroy();
    }
    for (const key of Object.keys(BUILDING_DRAWERS)) {
      const type = Number(key) as BuildingType;
      const [w, h] = BUILDING_SIZES[type];
      const g = makeG(scene);
      BUILDING_DRAWERS[type](g, p);
      g.generateTexture(`bld_${type}_${team}`, w, h);
      g.destroy();
    }
  }
  drawIcons(scene);
}