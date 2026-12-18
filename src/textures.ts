// ============================================================
// Texture orchestration: BootScene calls createAllTextures once
// and buildTerrainTexture per world. All drawing lives in src/art/
// (palette + pixel kit + per-domain drawers); this file only wires
// drawers to texture keys so consumers stay untouched.
// No external assets: every pixel is generated here.
// ============================================================
import * as Phaser from 'phaser';
import {
  TILE, MAP_W, MAP_H, WORLD_W, WORLD_H,
  Team, Tile, UnitType, BuildingType
} from './config';
import { hash2 } from './utils/rng';
import type { TileMap } from './world/TileMap';
import { Px } from './art/pixel';
import { drawUnit } from './art/units';
import { drawBuilding, BUILDING_ART_SIZES } from './art/buildings';
import { drawIcons, drawEmblems, drawFx } from './art/icons';

const UNIT_TYPES: UnitType[] = [
  UnitType.Worker, UnitType.Guard, UnitType.Archer, UnitType.NightShade, UnitType.Hero
];
const BUILDING_TYPES: BuildingType[] = [
  BuildingType.Keep, BuildingType.Barracks, BuildingType.Range, BuildingType.Tower
];

export function createAllTextures(scene: Phaser.Scene): void {
  for (let team = 0; team < 2; team++) {
    for (const type of UNIT_TYPES) {
      const px = new Px(16, 16);
      drawUnit(px, type, team);
      px.bake(scene, `unit_${type}_${team}`, 2);
    }
    for (const type of BUILDING_TYPES) {
      const [w, h] = BUILDING_ART_SIZES[type];
      const px = new Px(w, h);
      drawBuilding(px, type, team);
      px.bake(scene, `bld_${type}_${team}`, 2);
    }
  }
  drawIcons(scene);
  drawEmblems(scene);
  drawFx(scene);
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