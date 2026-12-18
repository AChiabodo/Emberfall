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

interface Palette {
  body: number; trim: number; dark: number; skin: number;
  light: number; outline: number; cloth: number;
}

const PALETTES: Palette[] = [
  { // Ash Pact (player) — steel blue
    body: 0x2e6fd8, trim: 0x9fd4ff, dark: 0x16305e, light: 0x6ea6f2,
    skin: 0xe9c6a0, outline: 0x0a1424, cloth: 0x35507e
  },
  { // Night Coven (enemy) — ember red
    body: 0xd23b2f, trim: 0xffb0a4, dark: 0x5e1410, light: 0xf0705f,
    skin: 0xd9b48f, outline: 0x200806, cloth: 0x7e2c22
  }
];

type G = Phaser.GameObjects.Graphics;

function makeG(scene: Phaser.Scene): G {
  return scene.make.graphics({}, false);
}

// shaded sphere: dark rim bottom-right, highlight top-left, crisp outline
function orb(g: G, x: number, y: number, r: number, color: number, light: number, dark: number, outline: number): void {
  g.fillStyle(dark, 1); g.fillCircle(x + 1.4, y + 1.4, r);
  g.fillStyle(color, 1); g.fillCircle(x, y, r);
  g.fillStyle(light, 0.85); g.fillCircle(x - r * 0.35, y - r * 0.4, r * 0.5);
  g.lineStyle(1, outline, 1); g.strokeCircle(x, y, r);
}

function shadow(g: G, x: number, y: number, w: number, h: number): void {
  g.fillStyle(0x000000, 0.3); g.fillEllipse(x, y, w, h);
}

// ------------------------------------------------------------
// Units (32x32)
// ------------------------------------------------------------
function drawWorker(g: G, p: Palette): void {
  shadow(g, 16, 27, 18, 6);
  // torso with team tunic
  orb(g, 16, 19, 7, p.body, p.light, p.dark, p.outline);
  // belt + trim
  g.fillStyle(p.trim, 1); g.fillRect(10, 18, 12, 2);
  // head + helm
  orb(g, 16, 10, 5, p.skin, 0xfff0dd, 0xb98d63, p.outline);
  g.fillStyle(p.dark, 1); g.fillRect(11, 5, 10, 4);
  g.fillStyle(p.trim, 1); g.fillRect(11, 5, 10, 1);
  // pickaxe: haft + steel head
  g.lineStyle(2, 0x8a6b45, 1); g.lineBetween(23, 22, 26, 9);
  g.lineStyle(3, 0xb9c2cc, 1);
  g.beginPath(); g.arc(24, 9, 6, Math.PI * 1.05, Math.PI * 1.95, false); g.strokePath();
  g.lineStyle(1, 0x565b66, 1);
  g.beginPath(); g.arc(24, 9, 6, Math.PI * 1.05, Math.PI * 1.95, false); g.strokePath();
}

function drawGuard(g: G, p: Palette): void {
  shadow(g, 16, 27, 20, 7);
  // torso
  orb(g, 14, 18, 8, p.body, p.light, p.dark, p.outline);
  // helm + plume
  orb(g, 14, 8, 5, 0x9aa0ab, 0xd7dde4, 0x565b66, p.outline);
  g.fillStyle(p.trim, 1); g.fillTriangle(12, 3, 14, 0, 16, 3);
  // shield (team color, boss + trim)
  g.fillStyle(p.dark, 1); g.fillEllipse(22, 18, 10, 13);
  g.fillStyle(p.body, 1); g.fillEllipse(22, 18, 8, 11);
  g.fillStyle(p.trim, 1); g.fillCircle(22, 18, 2);
  g.lineStyle(1, p.outline, 1); g.strokeEllipse(22, 18, 10, 13);
  // sword raised
  g.lineStyle(2, 0xd9d9d9, 1); g.lineBetween(7, 21, 10, 6);
  g.lineStyle(1, 0xffffff, 0.8); g.lineBetween(8, 20, 10, 7);
  g.fillStyle(0x8a6b45, 1); g.fillRect(5, 20, 6, 3);
}

function drawArcher(g: G, p: Palette): void {
  shadow(g, 16, 27, 18, 6);
  // torso + hood
  orb(g, 14, 19, 7, p.cloth, p.light, p.dark, p.outline);
  orb(g, 14, 10, 5, p.dark, p.body, 0x000000, p.outline);
  g.fillStyle(p.skin, 1); g.fillCircle(15, 11, 3);
  // bow limb
  g.lineStyle(2, 0x8a6b45, 1);
  g.beginPath(); g.arc(22, 16, 9, -1.25, 1.25, false); g.strokePath();
  g.lineStyle(1, 0x5a4632, 1);
  g.beginPath(); g.arc(22, 16, 9, -1.25, 1.25, false); g.strokePath();
  // string + nocked arrow
  g.lineStyle(1, 0xe8e8e8, 1); g.lineBetween(24.6, 7.6, 24.6, 24.4);
  g.lineStyle(2, 0xc9a227, 1); g.lineBetween(14, 16, 26, 16);
  g.fillStyle(0xd9d9d9, 1); g.fillTriangle(26, 14, 30, 16, 26, 18);
  // quiver
  g.fillStyle(0x6b4a2f, 1); g.fillRect(4, 14, 4, 9);
  g.fillStyle(0xc9a227, 1); g.fillRect(4, 12, 4, 2);
}

function drawNightShade(g: G, p: Palette): void {
  // faint moonlit aura
  g.fillStyle(0x66fff2, 0.10); g.fillCircle(16, 16, 14);
  shadow(g, 16, 27, 16, 5);
  // robed body
  g.fillStyle(0x241b3a, 1); g.fillTriangle(7, 26, 16, 8, 25, 26);
  g.fillStyle(0x1a1330, 1); g.fillTriangle(10, 26, 16, 12, 22, 26);
  g.lineStyle(1, 0x0c0818, 1);
  g.beginPath(); g.moveTo(7, 26); g.lineTo(16, 8); g.lineTo(25, 26); g.closePath(); g.strokePath();
  // hood
  g.fillStyle(0x2e2450, 1); g.fillCircle(16, 11, 6);
  g.fillStyle(0x120c22, 1); g.fillCircle(16, 12, 4);
  // glowing eyes
  g.fillStyle(0x66fff2, 1); g.fillCircle(14, 12, 1.6); g.fillCircle(18, 12, 1.6);
  g.fillStyle(0xb8fffa, 0.8); g.fillCircle(14, 12, 0.7); g.fillCircle(18, 12, 0.7);
  // team sash
  g.fillStyle(p.trim, 1); g.fillRect(10, 19, 12, 2);
}

function drawHero(g: G, p: Palette): void {
  // radiant aura
  g.fillStyle(0xffd75e, 0.14); g.fillCircle(16, 16, 15);
  shadow(g, 16, 28, 22, 7);
  // cape
  g.fillStyle(p.dark, 1); g.fillTriangle(7, 25, 16, 8, 25, 25);
  // torso (armour)
  orb(g, 16, 18, 8, p.body, p.light, p.dark, p.outline);
  g.fillStyle(p.trim, 1); g.fillRect(12, 15, 8, 2);
  // head + circlet
  orb(g, 16, 9, 5, p.skin, 0xfff0dd, 0xb98d63, p.outline);
  g.fillStyle(0xffd75e, 1); g.fillRect(11, 5, 10, 2);
  g.fillTriangle(11, 5, 13, 1, 15, 5);
  g.fillTriangle(17, 5, 19, 1, 21, 5);
  g.fillTriangle(21, 5, 23, 2, 24, 5);
  // sword point-down at side
  g.lineStyle(2, 0xd9d9d9, 1); g.lineBetween(26, 3, 26, 17);
  g.lineStyle(1, 0xffffff, 0.8); g.lineBetween(26, 4, 26, 16);
  g.fillStyle(0x8a6b45, 1); g.fillRect(24, 16, 5, 3);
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
function stoneWall(g: G, x: number, y: number, w: number, h: number, base: number, line: number): void {
  g.fillStyle(base, 1); g.fillRect(x, y, w, h);
  g.lineStyle(1, line, 0.7);
  for (let ry = y + 8; ry < y + h; ry += 8) g.lineBetween(x, ry, x + w, ry);
  for (let ry = y, row = 0; ry < y + h; ry += 8, row++) {
    for (let rx = x + (row % 2 ? 8 : 16); rx < x + w; rx += 16) {
      g.lineBetween(rx, ry, rx, Math.min(ry + 8, y + h));
    }
  }
  // top light edge
  g.fillStyle(0xffffff, 0.10); g.fillRect(x, y, w, 3);
  g.fillStyle(0x000000, 0.18); g.fillRect(x, y + h - 4, w, 4);
}

function drawKeep(g: G, p: Palette): void {
  shadow(g, 48, 90, 88, 12);
  // curtain wall
  stoneWall(g, 6, 30, 84, 58, 0x767d8a, 0x4a505c);
  // crenellations
  g.fillStyle(0x8a91a0, 1);
  for (let i = 0; i < 6; i++) g.fillRect(6 + i * 15, 22, 10, 10);
  g.fillStyle(0x000000, 0.25);
  for (let i = 0; i < 6; i++) g.fillRect(6 + i * 15, 30, 10, 3);
  g.lineStyle(1, 0x4a505c, 1);
  for (let i = 0; i < 6; i++) g.strokeRect(6 + i * 15, 22, 10, 10);
  // central tower
  stoneWall(g, 36, 6, 24, 34, 0x828996, 0x4a505c);
  g.fillStyle(p.dark, 1); g.fillTriangle(33, 8, 48, 0, 63, 8);
  g.fillStyle(p.body, 0.9); g.fillTriangle(36, 8, 48, 1, 60, 8);
  // tower windows
  g.fillStyle(0x2c313a, 1); g.fillRect(42, 14, 4, 8); g.fillRect(50, 14, 4, 8);
  g.fillStyle(0xffd34d, 0.5); g.fillRect(43, 16, 2, 4); g.fillRect(51, 16, 2, 4);
  // gate arch
  g.fillStyle(0x3a2f28, 1);
  g.fillRect(40, 64, 16, 24);
  g.fillCircle(48, 64, 8);
  g.lineStyle(2, 0x241c16, 1); g.strokeRect(40, 66, 16, 22);
  g.fillStyle(0x574639, 1); g.fillRect(42, 70, 12, 18);
  // banners
  g.fillStyle(p.body, 1); g.fillRect(14, 36, 10, 26); g.fillRect(72, 36, 10, 26);
  g.fillStyle(p.trim, 1); g.fillRect(14, 36, 10, 5); g.fillRect(72, 36, 10, 5);
  g.fillStyle(p.dark, 1);
  g.fillTriangle(14, 62, 19, 68, 24, 62); g.fillTriangle(72, 62, 77, 68, 82, 62);
  // corner buttresses
  g.fillStyle(0x666d79, 1); g.fillRect(4, 40, 6, 48); g.fillRect(86, 40, 6, 48);
  g.fillStyle(0x000000, 0.2); g.fillRect(9, 40, 2, 48); g.fillRect(91, 40, 2, 48);
}

function drawBarracks(g: G, p: Palette): void {
  shadow(g, 32, 60, 60, 9);
  // plank walls
  g.fillStyle(0x7a5a3a, 1); g.fillRect(6, 28, 52, 30);
  g.lineStyle(1, 0x5d442c, 0.9);
  for (let px = 12; px < 58; px += 6) g.lineBetween(px, 28, px, 58);
  g.fillStyle(0x000000, 0.18); g.fillRect(6, 52, 52, 6);
  g.lineStyle(2, 0x4a3524, 1); g.strokeRect(6, 28, 52, 30);
  // shingled roof
  g.fillStyle(p.body, 1); g.fillTriangle(2, 30, 32, 6, 62, 30);
  g.fillStyle(p.light, 0.5); g.fillTriangle(8, 28, 32, 9, 40, 16);
  g.lineStyle(2, p.dark, 1); g.strokeTriangle(2, 30, 32, 6, 62, 30);
  g.lineStyle(1, p.dark, 0.6);
  g.lineBetween(12, 22, 52, 22); g.lineBetween(8, 26, 56, 26);
  // door + crossed blades motif
  g.fillStyle(0x3a2b1d, 1); g.fillRect(26, 40, 12, 18);
  g.lineStyle(2, 0x241a10, 1); g.strokeRect(26, 40, 12, 18);
  g.lineStyle(2, 0xcfcfcf, 1);
  g.lineBetween(11, 33, 19, 41); g.lineBetween(19, 33, 11, 41);
  g.lineStyle(2, 0xcfcfcf, 1);
  g.lineBetween(45, 33, 53, 41); g.lineBetween(53, 33, 45, 41);
}

function drawRange(g: G, p: Palette): void {
  shadow(g, 32, 60, 60, 9);
  g.fillStyle(0x8a6b4a, 1); g.fillRect(6, 28, 52, 30);
  g.lineStyle(1, 0x6b5136, 0.9);
  for (let px = 12; px < 58; px += 6) g.lineBetween(px, 28, px, 58);
  g.fillStyle(0x000000, 0.18); g.fillRect(6, 52, 52, 6);
  g.lineStyle(2, 0x4a3524, 1); g.strokeRect(6, 28, 52, 30);
  g.fillStyle(0x5f4630, 1); g.fillTriangle(2, 30, 32, 8, 62, 30);
  g.lineStyle(2, 0x3a2b1d, 1); g.strokeTriangle(2, 30, 32, 8, 62, 30);
  g.fillStyle(p.body, 1); g.fillRect(6, 28, 52, 4);
  // door
  g.fillStyle(0x3a2b1d, 1); g.fillRect(14, 42, 10, 16);
  // target board
  g.fillStyle(0xe8e0d0, 1); g.fillCircle(46, 44, 10);
  g.fillStyle(p.body, 1); g.fillCircle(46, 44, 7);
  g.fillStyle(0xe8e0d0, 1); g.fillCircle(46, 44, 4);
  g.fillStyle(0xffd34d, 1); g.fillCircle(46, 44, 1.8);
  g.lineStyle(1, 0x4a3524, 1); g.strokeCircle(46, 44, 10);
}

function drawTower(g: G, p: Palette): void {
  shadow(g, 16, 41, 26, 7);
  stoneWall(g, 8, 12, 16, 28, 0x828996, 0x565b66);
  // crenellated cap
  g.fillStyle(0x7d8492, 1); g.fillRect(5, 6, 22, 8);
  g.fillStyle(0x8a91a0, 1);
  g.fillRect(5, 2, 5, 5); g.fillRect(13, 2, 5, 5); g.fillRect(21, 2, 5, 5);
  g.lineStyle(1, 0x565b66, 1);
  g.strokeRect(5, 6, 22, 8);
  // arrow slit + torch
  g.fillStyle(0x2c313a, 1); g.fillRect(14, 18, 4, 9);
  g.fillStyle(0xff8c3b, 1); g.fillCircle(16, 10, 2.4);
  g.fillStyle(0xffd34d, 1); g.fillCircle(16, 10, 1.2);
  // banner
  g.fillStyle(p.body, 1); g.fillRect(24, 10, 6, 10);
  g.fillStyle(p.trim, 1); g.fillRect(24, 10, 6, 2);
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
// UI icons (32x32 pictograms) & faction emblems (48x48)
// ------------------------------------------------------------
function drawUiIcons(scene: Phaser.Scene): void {
  let g = makeG(scene);
  // barracks: house + blade
  g.fillStyle(0x8a6b4a, 1); g.fillRect(7, 16, 18, 12);
  g.fillStyle(0xc9a227, 1); g.fillTriangle(4, 17, 16, 5, 28, 17);
  g.fillStyle(0x3a2b1d, 1); g.fillRect(13, 21, 6, 7);
  g.lineStyle(2, 0xe8e8e8, 1); g.lineBetween(9, 8, 15, 14); g.lineBetween(15, 8, 9, 14);
  g.lineStyle(1, 0x4a3524, 1); g.strokeRect(7, 16, 18, 12);
  g.generateTexture('cmd_barracks', 32, 32); g.destroy();

  // range: target + arrow
  g = makeG(scene);
  g.fillStyle(0xe8e0d0, 1); g.fillCircle(16, 18, 11);
  g.fillStyle(0x2e6fd8, 1); g.fillCircle(16, 18, 8);
  g.fillStyle(0xe8e0d0, 1); g.fillCircle(16, 18, 5);
  g.fillStyle(0xffd34d, 1); g.fillCircle(16, 18, 2.2);
  g.lineStyle(2, 0x8a6b45, 1); g.lineBetween(16, 18, 27, 6);
  g.fillStyle(0xd9d9d9, 1); g.fillTriangle(24, 3, 30, 4, 26, 9);
  g.generateTexture('cmd_range', 32, 32); g.destroy();

  // tower: crenellated shaft
  g = makeG(scene);
  g.fillStyle(0x828996, 1); g.fillRect(11, 10, 10, 18);
  g.fillStyle(0x8a91a0, 1);
  g.fillRect(8, 5, 4, 5); g.fillRect(14, 5, 4, 5); g.fillRect(20, 5, 4, 5);
  g.fillRect(8, 9, 16, 4);
  g.fillStyle(0x2c313a, 1); g.fillRect(14, 15, 4, 7);
  g.lineStyle(1, 0x565b66, 1); g.strokeRect(11, 10, 10, 18);
  g.generateTexture('cmd_tower', 32, 32); g.destroy();

  // keep: twin-tower silhouette + banner
  g = makeG(scene);
  g.fillStyle(0x767d8a, 1); g.fillRect(8, 12, 16, 16);
  g.fillStyle(0x828996, 1); g.fillRect(5, 8, 6, 20); g.fillRect(21, 8, 6, 20);
  g.fillStyle(0x8a91a0, 1);
  g.fillRect(5, 5, 2, 3); g.fillRect(8, 5, 2, 3); g.fillRect(21, 5, 2, 3); g.fillRect(24, 5, 2, 3);
  g.fillStyle(0x2e6fd8, 1); g.fillTriangle(13, 12, 16, 4, 19, 12);
  g.fillStyle(0x3a2f28, 1); g.fillRect(14, 21, 4, 7);
  g.lineStyle(1, 0x4a505c, 1); g.strokeRect(8, 12, 16, 16);
  g.generateTexture('cmd_keep', 32, 32); g.destroy();

  // gold: coin stack
  g = makeG(scene);
  g.fillStyle(0xb8860b, 1); g.fillEllipse(16, 24, 20, 7);
  g.fillStyle(0xffd34d, 1); g.fillEllipse(16, 21, 20, 7);
  g.fillStyle(0xb8860b, 1); g.fillEllipse(16, 16, 16, 6);
  g.fillStyle(0xffd34d, 1); g.fillEllipse(16, 13, 16, 6);
  g.fillStyle(0xfff2b0, 1); g.fillEllipse(13, 12, 6, 2.5);
  g.generateTexture('icon_gold', 32, 32); g.destroy();

  // moonstone: faceted gem
  g = makeG(scene);
  g.fillStyle(0x9fe8ff, 1);
  g.fillTriangle(16, 4, 26, 14, 16, 28);
  g.fillTriangle(16, 4, 6, 14, 16, 28);
  g.fillStyle(0x6fb9d6, 1); g.fillTriangle(16, 4, 26, 14, 16, 28);
  g.fillStyle(0xd8f6ff, 1); g.fillTriangle(16, 6, 22, 13, 16, 20);
  g.fillStyle(0xffffff, 0.9); g.fillCircle(12, 10, 1.6);
  g.generateTexture('icon_moon', 32, 32); g.destroy();

  // sun
  g = makeG(scene);
  g.fillStyle(0xffd34d, 1); g.fillCircle(16, 16, 8);
  g.fillStyle(0xfff2b0, 1); g.fillCircle(14, 14, 4);
  g.lineStyle(3, 0xffd34d, 1);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    g.lineBetween(16 + Math.cos(a) * 10.5, 16 + Math.sin(a) * 10.5,
      16 + Math.cos(a) * 14.5, 16 + Math.sin(a) * 14.5);
  }
  g.generateTexture('icon_sun', 32, 32); g.destroy();

  // stop
  g = makeG(scene);
  g.fillStyle(0xd23b2f, 1); g.fillCircle(16, 16, 13);
  g.lineStyle(2, 0x7a1b1b, 1); g.strokeCircle(16, 16, 13);
  g.fillStyle(0xffffff, 1); g.fillRect(9, 14, 14, 4);
  g.generateTexture('icon_stop', 32, 32); g.destroy();

  // attack-move: crossed swords
  g = makeG(scene);
  g.lineStyle(3, 0xd9d9d9, 1);
  g.lineBetween(6, 26, 24, 8); g.lineBetween(26, 26, 8, 8);
  g.lineStyle(1, 0x8a8f98, 1);
  g.lineBetween(7, 25, 23, 9); g.lineBetween(25, 25, 9, 9);
  g.fillStyle(0xc9a227, 1);
  g.fillTriangle(4, 24, 9, 28, 6, 29); g.fillTriangle(28, 24, 23, 28, 26, 29);
  g.generateTexture('icon_attackmove', 32, 32); g.destroy();

  // nova: ring + star
  g = makeG(scene);
  g.lineStyle(3, 0x9fe8ff, 1); g.strokeCircle(16, 16, 11);
  g.lineStyle(1, 0x9fe8ff, 0.6); g.strokeCircle(16, 16, 7);
  g.fillStyle(0xd8f6ff, 1);
  g.fillTriangle(16, 8, 19, 16, 16, 24);
  g.fillTriangle(16, 8, 13, 16, 16, 24);
  g.fillTriangle(8, 16, 16, 13, 24, 16);
  g.fillTriangle(8, 16, 16, 19, 24, 16);
  g.generateTexture('icon_nova', 32, 32); g.destroy();

  // rally flag
  g = makeG(scene);
  g.lineStyle(3, 0xd8dee9, 1); g.lineBetween(10, 4, 10, 27);
  g.fillStyle(0x53d153, 1); g.fillTriangle(10, 4, 27, 9, 10, 15);
  g.fillStyle(0x8a93a5, 1); g.fillRect(5, 27, 10, 3);
  g.generateTexture('cmd_rally', 32, 32); g.destroy();

  // projectile & sparks
  g = makeG(scene);
  g.fillStyle(0xffffff, 1); g.fillCircle(4, 4, 3);
  g.generateTexture('proj', 8, 8); g.destroy();

  g = makeG(scene);
  g.fillStyle(0xffffff, 1); g.fillCircle(6, 6, 4);
  g.generateTexture('fx_spark', 12, 12); g.destroy();

  g = makeG(scene);
  g.lineStyle(5, 0xffffff, 1); g.strokeCircle(48, 48, 42);
  g.lineStyle(2, 0xffffff, 0.6); g.strokeCircle(48, 48, 30);
  g.generateTexture('fx_ring', 96, 96); g.destroy();

  // faction emblems (shield + sigil) for the menu
  for (let team = 0; team < 2; team++) {
    const p = PALETTES[team];
    g = makeG(scene);
    // shield body
    g.fillStyle(p.dark, 1);
    g.fillTriangle(4, 8, 44, 8, 24, 46);
    g.fillRect(4, 8, 40, 18);
    g.fillStyle(p.body, 1);
    g.fillTriangle(7, 11, 41, 11, 24, 42);
    g.fillRect(7, 11, 34, 15);
    g.lineStyle(2, p.trim, 1);
    g.strokeRect(4, 8, 40, 18);
    g.lineStyle(2, p.trim, 1);
    g.beginPath(); g.moveTo(4, 26); g.lineTo(24, 46); g.lineTo(44, 26); g.strokePath();
    if (team === 0) {
      // ember flame sigil
      g.fillStyle(0xffd34d, 1);
      g.fillTriangle(24, 6, 32, 20, 16, 20);
      g.fillCircle(24, 20, 8);
      g.fillStyle(0xff8c3b, 1); g.fillCircle(24, 21, 5);
      g.fillStyle(0xfff2b0, 1); g.fillCircle(24, 21, 2.5);
    } else {
      // crescent sigil
      g.fillStyle(0x9fe8ff, 1); g.fillCircle(24, 18, 10);
      g.fillStyle(p.body, 1); g.fillCircle(28, 16, 9);
      g.fillStyle(0xd8f6ff, 1); g.fillCircle(20, 14, 2);
    }
    g.generateTexture(`emblem_${team}`, 48, 48); g.destroy();
  }
}

// ------------------------------------------------------------
// Terrain: one big canvas texture for the whole map (fast)
// ------------------------------------------------------------
function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

const GRASS_BASE = '#3f7a3a';
const GRASS_DARK = '#2f5f2c';
const GRASS_LIGHT = '#54944c';
const DIRT_BASE = '#7a674a';
const DIRT_DARK = '#665539';
const DIRT_LIGHT = '#8d7a58';

export function buildTerrainTexture(scene: Phaser.Scene, map: TileMap): void {
  if (scene.textures.exists('terrain')) scene.textures.remove('terrain');
  const tex = scene.textures.createCanvas('terrain', WORLD_W, WORLD_H)!;
  const ctx = tex.context;

  const at = (x: number, y: number): Tile =>
    (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) ? Tile.Rock : map.at(x, y);

  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const t = map.at(x, y);
      const px = x * TILE, py = y * TILE;
      const h = hash2(x, y, 7);

      // --- base fill per biome ---
      switch (t) {
        case Tile.Water:
          ctx.fillStyle = '#1d4e89'; ctx.fillRect(px, py, TILE, TILE);
          ctx.fillStyle = '#16406f'; ctx.fillRect(px, py + 20, TILE, 12);
          break;
        case Tile.Grass:
          ctx.fillStyle = GRASS_BASE; ctx.fillRect(px, py, TILE, TILE);
          break;
        case Tile.Dirt:
          ctx.fillStyle = DIRT_BASE; ctx.fillRect(px, py, TILE, TILE);
          break;
        case Tile.Rock:
          ctx.fillStyle = '#6e7480'; ctx.fillRect(px, py, TILE, TILE);
          break;
        case Tile.Tree:
          ctx.fillStyle = GRASS_BASE; ctx.fillRect(px, py, TILE, TILE);
          break;
        case Tile.Gold:
          ctx.fillStyle = DIRT_BASE; ctx.fillRect(px, py, TILE, TILE);
          break;
      }

      // --- per-tile detail ---
      switch (t) {
        case Tile.Water: {
          ctx.strokeStyle = '#2a6ab0'; ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(px + 3, py + 8 + h * 6);
          ctx.quadraticCurveTo(px + 12, py + 4 + h * 6, px + 24, py + 9 + h * 6);
          ctx.stroke();
          ctx.strokeStyle = '#3f83c9';
          ctx.beginPath();
          ctx.moveTo(px + 6, py + 20 + h * 5);
          ctx.quadraticCurveTo(px + 16, py + 16 + h * 5, px + 27, py + 21 + h * 5);
          ctx.stroke();
          ctx.fillStyle = '#7db4e0';
          circle(ctx, px + 8 + h * 14, py + 14 + h * 8, 1.2);
          break;
        }
        case Tile.Grass: {
          // tonal patches
          ctx.fillStyle = GRASS_DARK;
          circle(ctx, px + 6 + h * 18, py + 8 + ((h * 53) % 16), 5 + h * 3);
          ctx.fillStyle = GRASS_LIGHT;
          circle(ctx, px + 20 - h * 12, py + 22 - ((h * 37) % 12), 4 + h * 2);
          // blades
          ctx.strokeStyle = GRASS_LIGHT; ctx.lineWidth = 1;
          for (let i = 0; i < 4; i++) {
            const bx = px + 3 + ((h * (31 + i * 17)) % 26);
            const by = py + 4 + ((h * (47 + i * 13)) % 24);
            ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + 1.5, by - 3); ctx.stroke();
          }
          // occasional flowers
          if (h > 0.82) {
            ctx.fillStyle = h > 0.92 ? '#ffe9a8' : '#e8e0d0';
            circle(ctx, px + 8 + h * 14, py + 10 + h * 12, 1.6);
          }
          break;
        }
        case Tile.Dirt: {
          ctx.fillStyle = DIRT_DARK;
          circle(ctx, px + 8 + h * 14, py + 10 + h * 10, 5 + h * 3);
          ctx.fillStyle = DIRT_LIGHT;
          circle(ctx, px + 22 - h * 10, py + 22 - h * 8, 4 + h * 2);
          // pebbles
          ctx.fillStyle = '#5a4a33';
          circle(ctx, px + 5 + h * 20, py + 6 + h * 18, 1.6);
          circle(ctx, px + 24 - h * 16, py + 25 - h * 12, 1.2);
          break;
        }
        case Tile.Rock: {
          ctx.fillStyle = '#7d838f';
          circle(ctx, px + 10 + h * 8, py + 10 + h * 6, 8 + h * 3);
          ctx.fillStyle = '#565b66';
          circle(ctx, px + 22 - h * 8, py + 22 - h * 6, 7 + h * 2);
          ctx.fillStyle = '#949aa6';
          circle(ctx, px + 8 + h * 6, py + 7 + h * 4, 3);
          // cracks
          ctx.strokeStyle = '#4a4f59'; ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(px + 4, py + 26 - h * 8);
          ctx.lineTo(px + 16, py + 20 + h * 6);
          ctx.lineTo(px + 28, py + 26 - h * 4);
          ctx.stroke();
          break;
        }
        case Tile.Tree: {
          // trunk + shadow
          ctx.fillStyle = 'rgba(0,0,0,0.25)';
          ctx.beginPath(); ctx.ellipse(px + 16, py + 26, 9, 4, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#5a4632'; ctx.fillRect(px + 13, py + 16, 6, 12);
          ctx.fillStyle = '#4a3826'; ctx.fillRect(px + 13, py + 16, 2, 12);
          // layered canopy
          ctx.fillStyle = '#1e4a1e'; circle(ctx, px + 16, py + 13, 12);
          ctx.fillStyle = '#2c622c'; circle(ctx, px + 14 + h * 4, py + 11, 9);
          ctx.fillStyle = '#3a7a3a'; circle(ctx, px + 12 + h * 5, py + 9, 5);
          ctx.fillStyle = '#54944c'; circle(ctx, px + 11 + h * 4, py + 7, 2.5);
          break;
        }
        case Tile.Gold: {
          // rocky rim
          ctx.fillStyle = DIRT_DARK;
          circle(ctx, px + 16, py + 18, 13);
          // nugget cluster
          ctx.fillStyle = '#d8a93c';
          circle(ctx, px + 9, py + 13, 5); circle(ctx, px + 21, py + 18, 6); circle(ctx, px + 15, py + 25, 4);
          ctx.fillStyle = '#f0c25a';
          circle(ctx, px + 8, py + 11, 3); circle(ctx, px + 20, py + 16, 3.5);
          ctx.fillStyle = '#ffe9a8';
          circle(ctx, px + 8 + h * 3, py + 10, 1.6); circle(ctx, px + 20, py + 15 + h * 2, 1.4);
          // sparkles
          ctx.fillStyle = '#fff6d8';
          circle(ctx, px + 24 - h * 6, py + 8 + h * 6, 1);
          circle(ctx, px + 6 + h * 8, py + 24 - h * 6, 1);
          break;
        }
      }

      // --- biome edge blending ---
      const nb: Tile[] = [at(x, y - 1), at(x + 1, y), at(x, y + 1), at(x - 1, y)];
      const landish = (tt: Tile): boolean => tt !== Tile.Water;
      if (t === Tile.Water) {
        // shore highlight against land
        ctx.fillStyle = 'rgba(125,180,224,0.55)';
        if (!landish(nb[0])) ctx.fillRect(px, py, TILE, 4);
        if (!landish(nb[2])) ctx.fillRect(px, py + TILE - 4, TILE, 4);
        if (!landish(nb[1])) ctx.fillRect(px + TILE - 4, py, 4, TILE);
        if (!landish(nb[3])) ctx.fillRect(px, py, 4, TILE);
      } else if (t === Tile.Grass || t === Tile.Tree) {
        const blend = (tt: Tile, horiz: boolean, atStart: boolean): void => {
          if (tt === Tile.Grass || tt === Tile.Tree) return;
          ctx.fillStyle = tt === Tile.Water ? 'rgba(29,78,137,0.45)' : 'rgba(102,85,57,0.45)';
          if (horiz) ctx.fillRect(atStart ? px : px + TILE - 7, py, 7, TILE);
          else ctx.fillRect(px, atStart ? py : py + TILE - 7, TILE, 7);
        };
        blend(nb[0], false, true); blend(nb[2], false, false);
        blend(nb[1], true, true); blend(nb[3], true, false);
      } else {
        // dirt/rock/gold soften into grass neighbours
        ctx.fillStyle = 'rgba(63,122,58,0.35)';
        if (nb[0] === Tile.Grass || nb[0] === Tile.Tree) ctx.fillRect(px, py, TILE, 6);
        if (nb[2] === Tile.Grass || nb[2] === Tile.Tree) ctx.fillRect(px, py + TILE - 6, TILE, 6);
        if (nb[1] === Tile.Grass || nb[1] === Tile.Tree) ctx.fillRect(px + TILE - 6, py, 6, TILE);
        if (nb[3] === Tile.Grass || nb[3] === Tile.Tree) ctx.fillRect(px, py, 6, TILE);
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
  drawUiIcons(scene);
}