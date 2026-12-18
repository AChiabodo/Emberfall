// ============================================================
// Texture orchestration: BootScene calls createAllTextures once
// and buildTerrainTexture per world. All drawing lives in src/art/
// (palette + pixel kit + per-domain drawers); this file only wires
// drawers to texture keys so consumers stay untouched.
// No external assets: every pixel is generated here.
// ============================================================
import * as Phaser from 'phaser';
import { UnitType, BuildingType } from './config';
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

export { buildTerrainTexture } from './art/terrain';
