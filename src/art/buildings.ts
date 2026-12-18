// ============================================================
// Building sprites, 3/4 top-down, authored at art resolution
// (baked x2). Masonry blocks, roof-tile rows, timber framing and
// team banners; warm lit windows read at night on their own.
// Footprints must match BUILDING_DEFS[type].size * TILE.
// ============================================================
import { Px } from './pixel';
import { PAL, teamRamp, teamTrim } from './palette';
import { BuildingType } from '../config';

/** art-pixel canvas size per building (x2 = texture px) */
export const BUILDING_ART_SIZES: Record<BuildingType, [number, number]> = {
  [BuildingType.Keep]: [48, 48],
  [BuildingType.Barracks]: [32, 32],
  [BuildingType.Range]: [32, 32],
  [BuildingType.Tower]: [16, 22]
};

/** staggered masonry courses over a solid stone block */
function masonry(px: Px, x: number, y: number, w: number, h: number): void {
  // solid body first: masonry alone leaves see-through holes in the wall
  px.rect(x, y, w, h, PAL.stone.base);
  for (let row = y; row < y + h; row += 4) {
    px.rect(x, row, w, 1, PAL.stone.shadow);
    const off = ((row - y) / 4) % 2 ? 3 : 0;
    for (let cx = x + off + 3; cx < x + w; cx += 6) px.rect(cx, row, 1, 4, PAL.stone.shadow);
  }
  px.rect(x, y, w, 1, PAL.stone.light);
}

/** pyramid-ish slate roof with a lit left slope */
function slateRoof(px: Px, x0: number, x1: number, apexY: number, baseY: number): void {
  const cx = (x0 + x1) / 2;
  px.tri(x0, baseY, cx, apexY, x1, baseY, PAL.roof.base);
  px.tri(x0, baseY, cx, apexY, cx, baseY, PAL.roof.light);
  // tile rows
  for (let y = apexY + 3; y < baseY; y += 3) {
    const half = ((y - apexY) / (baseY - apexY)) * (cx - x0);
    px.rect(Math.round(cx - half), y, Math.round(half * 2), 1, PAL.roof.shadow);
  }
}

function banner(px: Px, x: number, y: number, team: number): void {
  px.rect(x, y, 3, 9, teamRamp(team).base);
  px.rect(x, y, 3, 2, teamTrim(team));
  px.tri(x, y + 9, x + 1.5, y + 12, x + 3, y + 9, teamRamp(team).base);
}

function drawKeep(px: Px, team: number): void {
  px.contact(24, 45, 20, 3);
  // curtain wall + crenellations
  masonry(px, 4, 22, 40, 22);
  for (let x = 4; x < 44; x += 6) {
    px.rect(x, 19, 4, 3, PAL.stone.base);
    px.rect(x, 19, 4, 1, PAL.stone.light);
  }
  // corner turrets with slate caps
  masonry(px, 6, 14, 7, 10);
  masonry(px, 35, 14, 7, 10);
  slateRoof(px, 5, 14, 7, 14);
  slateRoof(px, 34, 43, 7, 14);
  px.rect(9, 17, 2, 3, PAL.gold.base);
  px.rect(38, 17, 2, 3, PAL.gold.base);
  // central tower + tall roof + lit windows
  masonry(px, 18, 6, 12, 16);
  slateRoof(px, 16, 32, 0, 8);
  px.rect(20, 12, 2, 4, PAL.gold.base);
  px.rect(26, 12, 2, 4, PAL.gold.base);
  px.rect(20, 12, 2, 1, PAL.gold.hi);
  px.rect(26, 12, 2, 1, PAL.gold.hi);
  // gate arch
  px.rect(20, 32, 8, 12, PAL.timber.shadow);
  px.rect(21, 33, 6, 11, PAL.timber.deep);
  px.rect(23, 33, 1, 11, PAL.timber.shadow);
  px.px(26, 38, PAL.gold.base);
  // house banners
  banner(px, 12, 24, team);
  banner(px, 33, 24, team);
  px.outline();
}

function hallWalls(px: Px, team: number): void {
  // timber-framed hall body
  px.rampRect(5, 16, 22, 13, PAL.timber);
  for (let x = 7; x < 27; x += 4) px.rect(x, 16, 1, 13, PAL.timber.shadow);
  px.rect(5, 16, 22, 1, PAL.timber.light);
  banner(px, 24, 17, team);
}

function drawBarracks(px: Px, team: number): void {
  px.contact(16, 29, 13, 2.5);
  hallWalls(px, team);
  slateRoof(px, 3, 29, 4, 17);
  // door with lit lintel
  px.rect(12, 21, 6, 8, PAL.timber.deep);
  px.rect(12, 21, 6, 1, PAL.timber.shadow);
  px.px(16, 25, PAL.gold.base);
  // shield sign board on the wall
  px.rect(7, 19, 5, 5, PAL.timber.deep);
  px.rect(8, 20, 3, 4, teamRamp(team).base);
  px.px(9, 21, teamTrim(team));
  // warm window
  px.rect(21, 19, 3, 3, PAL.timber.shadow);
  px.rect(21, 19, 3, 2, PAL.gold.base);
  px.outline();
}

function drawRange(px: Px, team: number): void {
  px.contact(16, 29, 13, 2.5);
  hallWalls(px, team);
  slateRoof(px, 3, 29, 5, 17);
  // door left
  px.rect(7, 21, 5, 8, PAL.timber.deep);
  px.px(10, 25, PAL.gold.base);
  // archery target board on the front wall
  px.ellipse(21, 22, 4, 4, PAL.bone);
  px.ellipse(21, 22, 3, 3, teamRamp(team).base);
  px.ellipse(21, 22, 1.5, 1.5, PAL.bone);
  px.px(21, 22, PAL.gold.base);
  px.outline();
}

function drawTower(px: Px, team: number): void {
  px.contact(8, 20, 6, 2);
  // tapered stone shaft
  px.rect(4, 4, 8, 10, PAL.stone.base);
  px.rect(3, 12, 10, 8, PAL.stone.base);
  masonry(px, 4, 6, 8, 14);
  // crenellated cap
  px.rect(2, 3, 12, 2, PAL.stone.shadow);
  px.rect(2, 0, 3, 3, PAL.stone.base);
  px.rect(7, 0, 3, 3, PAL.stone.base);
  px.rect(11, 0, 3, 3, PAL.stone.base);
  px.rect(2, 0, 3, 1, PAL.stone.light);
  px.rect(7, 0, 3, 1, PAL.stone.light);
  px.rect(11, 0, 3, 1, PAL.stone.light);
  // arrow slit + torch + banner
  px.rect(7, 8, 2, 4, PAL.rock.deep);
  px.px(10, 6, PAL.gold.hi);
  px.px(10, 7, PAL.gold.base);
  px.rect(12, 8, 3, 7, teamRamp(team).base);
  px.rect(12, 8, 3, 1, teamTrim(team));
  px.outline();
}

const DRAWERS: Record<BuildingType, (px: Px, team: number) => void> = {
  [BuildingType.Keep]: drawKeep,
  [BuildingType.Barracks]: drawBarracks,
  [BuildingType.Range]: drawRange,
  [BuildingType.Tower]: drawTower
};

export function drawBuilding(px: Px, type: BuildingType, team: number): void {
  DRAWERS[type](px, team);
}