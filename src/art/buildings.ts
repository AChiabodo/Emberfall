// ============================================================
// Building sprites, 3/4 top-down, authored at art resolution
// (baked x2). Masonry blocks, roof-tile rows, timber framing and
// team banners; warm lit windows read at night on their own.
// Footprints must match the building def's size * TILE.
// ============================================================
import { Px } from './pixel';
import { PAL, teamRamp, teamTrim } from './palette';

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
function slateRoof(px: Px, x0: number, x1: number, apexY: number, baseY: number, ramp = PAL.roof): void {
  const cx = (x0 + x1) / 2;
  px.tri(x0, baseY, cx, apexY, x1, baseY, ramp.base);
  px.tri(x0, baseY, cx, apexY, cx, baseY, ramp.light);
  // tile rows
  for (let y = apexY + 3; y < baseY; y += 3) {
    const half = ((y - apexY) / (baseY - apexY)) * (cx - x0);
    px.rect(Math.round(cx - half), y, Math.round(half * 2), 1, ramp.shadow);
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

function drawForge(px: Px, team: number): void {
  px.contact(16, 29, 13, 2.5);
  // stone hall with a chimney and a glowing furnace mouth
  px.rampRect(5, 14, 22, 15, PAL.stone);
  for (let x = 7; x < 27; x += 4) px.rect(x, 14, 1, 15, PAL.stone.shadow);
  px.rect(5, 14, 22, 1, PAL.stone.light);
  px.tri(4, 14, 16, 6, 28, 14, PAL.roof.base);
  px.tri(4, 14, 16, 6, 16, 14, PAL.roof.light);
  // chimney with ember glow
  px.rect(21, 4, 4, 8, PAL.stone.shadow);
  px.rect(21, 4, 4, 1, PAL.stone.light);
  px.px(22, 3, PAL.gold.base);
  px.px(23, 2, PAL.gold.light);
  // furnace mouth: fire in an arch
  px.rect(12, 20, 8, 9, PAL.stone.shadow);
  px.rect(13, 22, 6, 7, PAL.timber.deep);
  px.px(15, 26, PAL.gold.hi);
  px.px(16, 25, PAL.gold.base);
  px.px(17, 26, PAL.gold.base);
  px.px(16, 27, 0xf0a05a);
  // anvil sign board
  px.rect(6, 18, 5, 5, PAL.timber.deep);
  px.rect(7, 20, 3, 1, PAL.steel.light);
  px.px(8, 19, PAL.steel.base);
  banner(px, 24, 16, team);
  px.outline();
}

function drawBallistaTower(px: Px, team: number): void {
  px.contact(8, 20, 6, 2);
  // taller stone shaft with a mounted ballista on the cap
  px.rect(4, 6, 8, 8, PAL.stone.base);
  px.rect(3, 14, 10, 6, PAL.stone.base);
  masonry(px, 4, 8, 8, 12);
  px.rect(2, 4, 12, 2, PAL.stone.shadow);
  px.rect(2, 2, 3, 2, PAL.stone.base);
  px.rect(11, 2, 3, 2, PAL.stone.base);
  px.rect(2, 4, 12, 1, PAL.stone.light);
  // ballista: prod, stock and a bound bolt
  px.line(3, 2, 13, 2, PAL.timber.base);
  px.line(8, 0, 8, 4, PAL.timber.light);
  px.px(3, 1, PAL.steel.light);
  px.px(13, 1, PAL.steel.light);
  px.px(8, 1, PAL.gold.base);
  px.rect(6, 12, 4, 4, PAL.rock.deep);
  px.rect(7, 16, 2, 3, teamRamp(team).base);
  px.outline();
}

function drawCovenKeep(px: Px, team: number): void {
  px.contact(24, 45, 20, 3);
  // dark-stone keep: rock ramp instead of light stone, crescent finials
  masonryDark(px, 4, 22, 40, 22);
  for (let x = 4; x < 44; x += 6) {
    px.rect(x, 19, 4, 3, PAL.rock.base);
    px.rect(x, 19, 4, 1, PAL.rock.light);
  }
  masonryDark(px, 6, 14, 7, 10);
  masonryDark(px, 35, 14, 7, 10);
  slateRoof(px, 5, 14, 7, 14, PAL.rock);
  slateRoof(px, 34, 43, 7, 14, PAL.rock);
  px.px(9, 6, PAL.moon.hi);
  px.px(38, 6, PAL.moon.hi);
  masonryDark(px, 18, 6, 12, 16);
  slateRoof(px, 16, 32, 0, 8, PAL.rock);
  px.px(23, 0, PAL.moon.hi);
  px.px(24, 0, PAL.moon.hi);
  // lit windows burn cold moon-light here
  px.rect(20, 12, 2, 4, PAL.moon.base);
  px.rect(26, 12, 2, 4, PAL.moon.base);
  px.rect(20, 12, 2, 1, PAL.moon.hi);
  px.rect(26, 12, 2, 1, PAL.moon.hi);
  px.rect(9, 17, 2, 3, PAL.moon.base);
  px.rect(38, 17, 2, 3, PAL.moon.base);
  // gate arch
  px.rect(20, 32, 8, 12, PAL.timber.shadow);
  px.rect(21, 33, 6, 11, PAL.timber.deep);
  px.rect(23, 33, 1, 11, PAL.timber.shadow);
  px.px(26, 38, PAL.gold.base);
  banner(px, 12, 24, team);
  banner(px, 33, 24, team);
  px.outline();
}

/** masonry over a dark rock body (coven variant of masonry) */
function masonryDark(px: Px, x: number, y: number, w: number, h: number): void {
  px.rect(x, y, w, h, PAL.rock.base);
  for (let row = y; row < y + h; row += 4) {
    px.rect(x, row, w, 1, PAL.rock.shadow);
    const off = ((row - y) / 4) % 2 ? 3 : 0;
    for (let cx = x + off + 3; cx < x + w; cx += 6) px.rect(cx, row, 1, 4, PAL.rock.shadow);
  }
  px.rect(x, y, w, 1, PAL.rock.light);
}

function drawShadowHall(px: Px, team: number): void {
  px.contact(16, 29, 13, 2.5);
  // charcoal-timber hall with a low dark roof
  px.rampRect(5, 16, 22, 13, PAL.rock);
  for (let x = 7; x < 27; x += 4) px.rect(x, 16, 1, 13, PAL.rock.shadow);
  px.rect(5, 16, 22, 1, PAL.rock.light);
  slateRoof(px, 3, 29, 4, 17, PAL.rock);
  px.rect(12, 21, 6, 8, PAL.timber.deep);
  px.rect(12, 21, 6, 1, PAL.timber.shadow);
  px.px(16, 25, PAL.moon.base);
  // shade-banner board instead of a shield sign
  px.rect(7, 19, 5, 5, PAL.timber.deep);
  px.rect(8, 20, 3, 4, teamRamp(team).base);
  px.px(9, 21, PAL.moon.light);
  px.rect(21, 19, 3, 3, PAL.timber.shadow);
  px.rect(21, 19, 3, 2, PAL.moon.base);
  banner(px, 24, 17, team);
  px.outline();
}

function drawMoonShrine(px: Px, team: number): void {
  px.contact(16, 29, 13, 2.5);
  // ring of pale stones around a crescent spire
  px.ellipse(16, 22, 11, 6, PAL.stone.shadow);
  px.ellipse(16, 21, 10, 5, PAL.stone.base);
  px.ellipse(16, 21, 8, 4, PAL.stone.light);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    px.rect(Math.round(16 + Math.cos(a) * 9), Math.round(21 + Math.sin(a) * 4), 2, 3, PAL.stone.shadow);
  }
  // crescent spire: bright moon blade over a dark stem
  px.rect(15, 8, 2, 10, PAL.rock.shadow);
  px.ellipse(16, 7, 4, 4, PAL.moon.base);
  px.ellipse(18, 6, 3, 3, PAL.rock.shadow);
  px.px(15, 6, PAL.moon.hi);
  px.px(14, 8, PAL.moon.light);
  px.px(16, 4, PAL.moon.hi);
  px.rect(12, 18, 3, 4, teamRamp(team).base);
  px.rect(20, 18, 3, 4, teamRamp(team).base);
  px.outline();
}

function drawThornSpire(px: Px, team: number): void {
  px.contact(8, 20, 6, 2);
  // dark tapered spire with barbed thorns
  px.rect(4, 6, 8, 6, PAL.rock.shadow);
  px.rect(3, 12, 10, 8, PAL.rock.shadow);
  masonryDark(px, 4, 8, 8, 12);
  px.rect(2, 4, 12, 2, PAL.rock.deep);
  px.rect(2, 4, 12, 1, PAL.rock.shadow);
  // thorn barbs
  px.tri(2, 4, 4, 0, 5, 4, PAL.rock.deep);
  px.tri(7, 4, 8, 0, 9, 4, PAL.rock.deep);
  px.tri(11, 4, 12, 0, 14, 4, PAL.rock.deep);
  px.px(4, 1, PAL.steel.light);
  px.px(8, 1, PAL.steel.light);
  px.px(12, 1, PAL.steel.light);
  px.rect(7, 9, 2, 4, PAL.moon.base);
  px.px(10, 7, PAL.gold.hi);
  px.rect(12, 8, 3, 7, teamRamp(team).base);
  px.rect(12, 8, 3, 1, teamTrim(team));
  px.outline();
}

function drawMoonWell(px: Px, team: number): void {  px.contact(8, 20, 6, 2);
  // small stone well: ring, post and a basin of moon-lit water
  px.rect(3, 12, 10, 6, PAL.stone.shadow);
  px.rect(3, 12, 10, 2, PAL.stone.light);
  px.ellipse(8, 13, 4, 2, PAL.moon.base);
  px.px(8, 13, PAL.moon.hi);
  px.px(6, 12, PAL.moon.light);
  px.px(10, 12, PAL.moon.light);
  px.rect(4, 4, 1, 9, PAL.timber.base);
  px.rect(11, 4, 1, 9, PAL.timber.base);
  px.rect(4, 4, 8, 1, PAL.timber.light);
  px.line(8, 5, 8, 10, PAL.bone);
  px.px(8, 10, PAL.timber.shadow);
  px.rect(6, 16, 4, 2, teamRamp(team).base);
  px.outline();
}

/** 2x2 Coven refinery: stone furnace house with a copper alembic still that
 *  transmutes gold into moonstone at night. Footprint matches size 2 * TILE. */
function drawDistillery(px: Px, team: number): void {
  px.contact(16, 29, 13, 2.5);
  // dark stone furnace house
  px.rampRect(4, 17, 24, 12, PAL.rock);
  for (let x = 7; x < 27; x += 5) px.rect(x, 17, 1, 12, PAL.rock.shadow);
  px.rect(4, 17, 24, 1, PAL.rock.light);
  // eaves slab + left chimney venting moon vapour
  px.rect(3, 15, 26, 2, PAL.rock.shadow);
  px.rect(3, 15, 26, 1, PAL.rock.light);
  px.rect(6, 8, 4, 7, PAL.rock.base);
  px.rect(6, 8, 4, 1, PAL.rock.light);
  px.px(7, 6, PAL.moon.light);
  px.px(8, 5, PAL.moon.base);
  // copper alembic pot on the roof: belly, neck, dome
  px.ellipse(20, 13, 6, 4, PAL.gold.shadow);
  px.ellipse(20, 12, 5, 3, PAL.gold.base);
  px.ellipse(19, 11, 3, 2, PAL.gold.light);
  px.rect(19, 6, 3, 5, PAL.gold.base);
  px.rect(19, 6, 3, 1, PAL.gold.light);
  px.rect(18, 4, 5, 2, PAL.gold.base);
  px.rect(18, 4, 5, 1, PAL.gold.hi);
  // condenser coil snaking down to the moonstone catch basin
  px.line(22, 7, 26, 10, PAL.gold.base);
  px.line(26, 10, 24, 13, PAL.gold.shadow);
  px.rect(23, 16, 7, 2, PAL.stone.shadow);
  px.ellipse(26, 16, 3, 1, PAL.moon.base);
  px.px(26, 16, PAL.moon.hi);
  px.px(25, 16, PAL.moon.light);
  px.px(27, 16, PAL.moon.light);
  // furnace mouth glowing cold moon-light
  px.rect(10, 22, 6, 7, PAL.timber.deep);
  px.rect(11, 23, 4, 5, PAL.moon.shadow);
  px.px(13, 25, PAL.moon.hi);
  px.px(13, 26, PAL.moon.base);
  // team banner on the wall
  px.rect(24, 19, 3, 6, teamRamp(team).base);
  px.rect(24, 19, 3, 1, teamTrim(team));
  px.outline();
}

/** drawer per building id; artSize lives on the def, footprint matches it */
function drawSanctum(px: Px, team: number): void {
  px.contact(16, 29, 13, 2.5);
  // stone hall with a tall slate roof and an ember-lit doorway
  px.rampRect(5, 13, 22, 16, PAL.stone);
  for (let x = 7; x < 27; x += 4) px.rect(x, 13, 1, 16, PAL.stone.shadow);
  px.rect(5, 13, 22, 1, PAL.stone.light);
  px.tri(3, 13, 16, 3, 29, 13, PAL.roof.base);
  px.tri(3, 13, 16, 3, 16, 13, PAL.roof.light);
  // roof-ridge ember brazier
  px.rect(15, 1, 2, 3, PAL.stone.shadow);
  px.px(15, 0, PAL.gold.hi);
  px.px(16, 0, PAL.gold.base);
  // doorway arch filled with ember light
  px.rect(12, 19, 8, 10, PAL.stone.shadow);
  px.rect(13, 21, 6, 8, PAL.timber.deep);
  px.px(15, 26, PAL.gold.hi);
  px.px(16, 25, PAL.gold.base);
  px.px(17, 26, PAL.gold.base);
  px.px(16, 27, 0xf0a05a);
  // paired ember sconces
  px.rect(7, 18, 2, 3, PAL.timber.deep);
  px.px(7, 17, PAL.gold.base);
  px.rect(23, 18, 2, 3, PAL.timber.deep);
  px.px(23, 17, PAL.gold.base);
  banner(px, 24, 15, team);
  px.outline();
}

export const BUILDING_DRAWERS: Record<string, (px: Px, team: number) => void> = {
  keep: drawKeep,
  barracks: drawBarracks,
  range: drawRange,
  tower: drawTower,
  forge: drawForge,
  sanctum: drawSanctum,
  ballistatower: drawBallistaTower,
  covenkeep: drawCovenKeep,
  shadowhall: drawShadowHall,
  moonshrine: drawMoonShrine,
  thornspire: drawThornSpire,
  moonwell: drawMoonWell,
  distillery: drawDistillery
};

export function drawBuilding(px: Px, typeId: string, team: number): void {
  BUILDING_DRAWERS[typeId](px, team);
}