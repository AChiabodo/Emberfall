// ============================================================
// Texture orchestration: BootScene calls createAllTextures once
// and buildTerrainTexture per world. All drawing lives in src/art/;
// this file iterates the content registries so adding a unit or
// building needs no edit here. No external assets: every pixel is
// generated in code.
// ============================================================
import * as Phaser from 'phaser';
import { Px } from './art/pixel';
import { drawUnit } from './art/units';
import { drawBuilding } from './art/buildings';
import { drawIcons, drawEmblems, drawFx } from './art/icons';
import { drawUiTextures } from './art/ui';
import { unitIds, buildingIds, buildingDef } from './data';
import { MAX_TEAMS } from './config';

export function createAllTextures(scene: Phaser.Scene): void {
  // every team ramp gets unit/building textures keyed by team index
  for (let team = 0; team < MAX_TEAMS; team++) {
    for (const id of unitIds()) {
      const px = new Px(16, 16);
      drawUnit(px, id, team);
      px.bake(scene, `unit_${id}_${team}`, 2);
    }
    for (const id of buildingIds()) {
      const [w, h] = buildingDef(id).artSize;
      const px = new Px(w, h);
      drawBuilding(px, id, team);
      px.bake(scene, `bld_${id}_${team}`, 2);
    }
  }
  drawIcons(scene);
  drawUiTextures(scene);
  drawEmblems(scene);
  drawFx(scene);
}

export { buildTerrainTexture } from './art/terrain';