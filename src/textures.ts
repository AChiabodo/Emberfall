// ============================================================
// Texture orchestration: BootScene calls createAllTextures once
// and buildTerrainTexture per world. All drawing lives in src/art/;
// bakes 4 crisp animation frames per unit (idle/w1/w2/atk) at
// native 32px/tile resolution. Zero external assets.
// ============================================================
import * as Phaser from 'phaser';
import { Px } from './art/pixel';
import { drawUnit, UNIT_ANIM_FRAMES } from './art/units';
import { drawBuilding } from './art/buildings';
import { drawIcons, drawEmblems, drawFx } from './art/icons';
import { drawUiTextures } from './art/ui';
import { unitIds, buildingIds, buildingDef } from './data';
import { MAX_TEAMS } from './config';

export function createAllTextures(scene: Phaser.Scene): void {
  for (let team = 0; team < MAX_TEAMS; team++) {
    for (const id of unitIds()) {
      for (const frame of UNIT_ANIM_FRAMES) {
        const px = new Px(32, 32);
        drawUnit(px, id, team, frame);
        const key = frame === 'idle' ? `unit_${id}_${team}` : `unit_${id}_${team}_${frame}`;
        px.bake(scene, key, 1);
      }
    }
    for (const id of buildingIds()) {
      const [w, h] = buildingDef(id).artSize;
      const px = new Px(w * 2, h * 2);
      drawBuilding(px, id, team);
      px.bake(scene, `bld_${id}_${team}`, 1);
    }
  }
  drawIcons(scene);
  drawUiTextures(scene);
  drawEmblems(scene);
  drawFx(scene);
}

export { buildTerrainTexture } from './art/terrain';