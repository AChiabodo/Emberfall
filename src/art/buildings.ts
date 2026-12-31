// ============================================================
// Building sprites — true 3/4 oblique classic RTS pixel art
// authored at native 32px/tile (baked 1:1 from artSize * 2).
// Every building uses crisp integer-pixel rasterization (zero
// anti-aliasing blur), visible front + shaded side depth planes,
// overhanging hipped/gabled roofs casting shadows onto walls,
// cobblestone/dirt ground skirts, and handcrafted base props.
// ============================================================
import { Px } from './pixel';
import { PAL, teamRamp, teamTrim, type Ramp } from './palette';
import { hash2 } from '../utils/rng';

/** Grounding courtyard apron beneath buildings (dirt + cobbles + soft shadow) */
function apron(px: Px, cx: number, cy: number, rx: number, ry: number, stone = false): void {
  px.contact(cx + 2, cy + 2, rx + 2, ry + 2);
  px.pxEllipse(cx, cy, rx, ry, stone ? PAL.stone.deep : PAL.dirt.shadow);
  px.pxEllipse(cx, cy - 1, Math.max(2, rx - 2), Math.max(2, ry - 2), stone ? PAL.stone.shadow : PAL.dirt.base);
  // Sparse cobblestones peeking through
  for (let i = 0; i < Math.floor(rx * 0.6); i++) {
    const a = hash2(i, cx, 71) * Math.PI * 2;
    const d = 0.25 + hash2(cy, i, 73) * 0.6;
    const sx = Math.round(cx + Math.cos(a) * rx * d);
    const sy = Math.round(cy + Math.sin(a) * ry * d);
    px.rect(sx, sy, 3, 2, stone ? PAL.stone.base : PAL.dirt.light);
  }
}

/** Staggered stone masonry wall with bevelled quoins, weathering & moss */
function masonryFace(
  px: Px, x: number, y: number, w: number, h: number, r: Ramp, shade: 'lit' | 'side', salt = 1
): void {
  const baseCol = shade === 'lit' ? r.base : r.shadow;
  const hiCol = shade === 'lit' ? r.light : r.base;
  const mortar = shade === 'lit' ? r.shadow : r.deep;
  px.rect(x, y, w, h, baseCol);
  const rowH = 5;
  for (let row = 0; row * rowH < h; row++) {
    const ry = y + row * rowH;
    const rh = Math.min(rowH, y + h - ry);
    px.rect(x, ry, w, 1, mortar);
    const off = (row % 2) * 4;
    for (let cx = x + off; cx < x + w; cx += 7) {
      const bw = Math.min(7, x + w - cx);
      const t = hash2(cx, ry, salt);
      if (t > 0.72) px.rect(cx + 1, ry + 1, Math.max(1, bw - 1), Math.max(1, rh - 1), hiCol);
      else if (t < 0.22) px.rect(cx + 1, ry + 1, Math.max(1, bw - 1), Math.max(1, rh - 1), mortar);
      if (cx > x) px.rect(cx, ry, 1, rh, mortar);
    }
  }
  // Corner stone quoins
  for (let ry = y + 1; ry < y + h - 2; ry += 6) {
    px.rect(x, ry, 2, 3, shade === 'lit' ? r.light : r.base);
    px.rect(x + w - 2, ry + 2, 2, 3, mortar);
  }
  // Top cap & grounding damp course
  px.rect(x, y, w, 1, shade === 'lit' ? r.hi : r.light);
  px.rect(x, y + h - 2, w, 2, r.deep);
}

/** 3/4 oblique timber-framed plastered wall with diagonal braces */
function halfTimberFace(px: Px, x: number, y: number, w: number, h: number, plaster: Ramp, shade: 'lit' | 'side'): void {
  const fill = shade === 'lit' ? plaster.base : plaster.shadow;
  const hi = shade === 'lit' ? plaster.light : plaster.base;
  const beam = shade === 'lit' ? PAL.timber.base : PAL.timber.shadow;
  const beamDark = shade === 'lit' ? PAL.timber.deep : PAL.outline;
  px.rectTex(x, y, w, h, fill, hi, shade === 'lit' ? plaster.shadow : plaster.deep, x + y);
  // Horizontal top & mid sill beams
  px.rect(x, y, w, 2, beam);
  px.rect(x, y + Math.floor(h * 0.55), w, 2, beam);
  px.rect(x, y + h - 2, w, 2, beamDark);
  // Vertical oak posts & diagonal braces
  for (let px0 = x; px0 <= x + w - 2; px0 += 10) {
    px.rect(px0, y, 2, h, beamDark);
    if (shade === 'lit') px.rect(px0, y, 1, h, beam);
  }
  if (w >= 18) {
    px.line(x + 2, y + h - 3, x + 9, y + 3, beamDark);
    px.line(x + w - 3, y + h - 3, x + w - 10, y + 3, beamDark);
  }
}

/** 3/4 oblique pitched roof: lit front slope + darker side gable + shingled courses + deep eaves */
function roof3D(
  px: Px, lx: number, rx: number, ridgeY: number, eaveY: number, sideSplit: number, r: Ramp
): void {
  const ridgeLx = lx + 6;
  const ridgeRx = sideSplit - 2;
  // Front-left sunlit main slope
  px.pxPoly([[lx - 2, eaveY], [ridgeLx, ridgeY], [ridgeRx, ridgeY], [sideSplit, eaveY]], r.base);
  // Sun-catching upper facet
  px.pxPoly([[lx + 1, eaveY - 4], [ridgeLx, ridgeY + 1], [ridgeRx - 1, ridgeY + 1], [sideSplit - 3, eaveY - 4]], r.light);
  // Shaded right hipped slope (cool deep shadow)
  px.pxPoly([[ridgeRx, ridgeY], [rx + 2, eaveY], [sideSplit, eaveY]], r.shadow);
  px.pxPoly([[ridgeRx + 2, ridgeY + 4], [rx + 2, eaveY], [sideSplit + 2, eaveY]], r.deep);

  // Overlapping shingle rows across front slope
  const h = eaveY - ridgeY;
  for (let row = 3; row < h - 1; row += 4) {
    const f = row / h;
    const x0 = Math.round(ridgeLx + (lx - 2 - ridgeLx) * f);
    const x1 = Math.round(ridgeRx + (sideSplit - ridgeRx) * f);
    const y = ridgeY + row;
    px.rect(x0, y, x1 - x0, 1, r.shadow);
    for (let sx = x0 + ((row % 8 === 0) ? 2 : 5); sx < x1; sx += 5) {
      px.px(sx, y - 1, r.deep);
      if (hash2(sx, y, 31) > 0.7) px.px(sx + 1, y - 2, r.hi);
    }
    // Right hip shadow rows
    const rx1 = Math.round(ridgeRx + (rx + 2 - ridgeRx) * f);
    px.rect(x1, y, rx1 - x1, 1, r.deep);
  }

  // Timber ridge beam + crisp highlights
  px.rect(ridgeLx, ridgeY, Math.max(2, ridgeRx - ridgeLx), 2, r.hi);
  px.line(lx - 2, eaveY, ridgeLx, ridgeY, r.hi);
  px.line(ridgeRx, ridgeY, rx + 2, eaveY, r.shadow);
  // Overhanging dark eave fascia + cast wall shadow
  px.rect(lx - 2, eaveY - 1, sideSplit - lx + 2, 2, r.deep);
  px.rect(sideSplit, eaveY - 1, rx - sideSplit + 2, 2, PAL.outline);
  px.shadeRect(lx, eaveY + 1, rx - lx, 4, 0.42);
}

/** Tall angled heraldic banner with flagpole & specular finial */
function flagpole(px: Px, x: number, topY: number, h: number, team: number): void {
  const t = teamRamp(team);
  px.rect(x, topY, 2, h, PAL.timber.base);
  px.px(x, topY - 1, PAL.gold.hi);
  px.px(x + 1, topY - 1, PAL.gold.base);
  px.pxPoly([
    [x + 2, topY + 1], [x + 11, topY + 2], [x + 9, topY + 5],
    [x + 12, topY + 8], [x + 2, topY + 9]
  ], t.base);
  px.pxPoly([[x + 2, topY + 1], [x + 9, topY + 2], [x + 8, topY + 5], [x + 2, topY + 4]], t.light);
  px.rect(x + 2, topY + 4, 7, 2, teamTrim(team));
  px.px(x + 5, topY + 4, PAL.gold.hi);
}

/** Hanging vertical wall banner */
function wallBanner(px: Px, x: number, y: number, w: number, h: number, team: number): void {
  const t = teamRamp(team);
  px.rect(x - 1, y - 1, w + 2, 2, PAL.gold.base);
  px.rect(x, y, w, h, t.base);
  px.rect(x, y, Math.max(1, Math.floor(w / 2)), h, t.light);
  px.rect(x + w - 1, y, 1, h, t.shadow);
  px.rect(x, y + 2, w, 2, teamTrim(team));
  px.pxPoly([[x, y + h], [x + w / 2, y + h + 4], [x + w, y + h]], t.base);
  px.px(x + Math.floor(w / 2), y + Math.floor(h * 0.55), PAL.gold.hi);
}

/** Warm amber or cold cyan recessed window with mullions & soft ambient bloom */
function litWin(px: Px, x: number, y: number, w: number, h: number, r: Ramp): void {
  px.glow(x + w / 2, y + h / 2, Math.max(w, h) * 1.5, r.base, 0.34);
  px.rect(x - 1, y - 1, w + 2, h + 2, PAL.outline);
  px.rect(x, y, w, h, r.base);
  px.rect(x, y, Math.max(1, w - 1), Math.max(1, Math.floor(h * 0.55)), r.light);
  px.px(x, y, r.hi);
  if (w >= 4) px.rect(x + Math.floor(w / 2), y, 1, h, PAL.outline);
  if (h >= 5) px.rect(x, y + Math.floor(h / 2), w, 1, PAL.outline);
  px.rect(x - 1, y + h, w + 2, 1, PAL.stone.light);
}

/** Recessed stone archway with oak door / wrought-iron portcullis */
function archGate(px: Px, x: number, y: number, w: number, h: number, trim: Ramp, iron: boolean): void {
  px.rect(x - 2, y - 2, w + 4, h + 2, trim.shadow);
  px.rect(x - 2, y - 2, w + 4, 2, trim.light);
  // Rounded stone keystone arch
  px.pxPoly([[x - 2, y + 3], [x + 2, y - 3], [x + w - 2, y - 3], [x + w + 2, y + 3]], trim.light);
  px.rect(x, y, w, h, PAL.shade);
  px.rect(x + 1, y + 1, w - 2, h - 1, PAL.timber.deep);
  if (iron) {
    for (let gx = x + 3; gx < x + w - 1; gx += 3) px.rect(gx, y, 1, h - 2, PAL.steel.base);
    px.rect(x, y + 4, w, 1, PAL.steel.shadow);
    px.rect(x, y + 9, w, 1, PAL.steel.shadow);
  } else {
    px.rect(x + 2, y + 2, w - 4, h - 2, PAL.timber.base);
    px.rect(x + 2, y + 2, 2, h - 2, PAL.timber.light);
    px.rect(x + Math.floor(w / 2), y + 2, 1, h - 2, PAL.timber.deep);
    px.rect(x + w - 4, y + Math.floor(h / 2), 2, 2, PAL.gold.base);
  }
}

/** Ground props: barrel, crate, lumber pile, hedge */
function barrel(px: Px, x: number, y: number): void {
  px.rect(x, y, 5, 6, PAL.timber.shadow);
  px.rect(x + 1, y, 3, 6, PAL.timber.base);
  px.rect(x + 1, y, 1, 6, PAL.timber.light);
  px.rect(x, y + 1, 5, 1, PAL.steel.shadow);
  px.rect(x, y + 4, 5, 1, PAL.steel.shadow);
  px.rect(x + 1, y, 3, 1, PAL.wood.light);
}

function crate(px: Px, x: number, y: number): void {
  px.rect(x, y, 6, 6, PAL.wood.shadow);
  px.rect(x, y, 5, 5, PAL.wood.base);
  px.rect(x, y, 5, 1, PAL.wood.hi);
  px.line(x, y + 4, x + 4, y, PAL.timber.deep);
  px.rect(x, y, 1, 5, PAL.wood.light);
}

function bush(px: Px, x: number, y: number): void {
  px.pxEllipse(x, y, 4, 3, PAL.foliage.deep);
  px.pxEllipse(x - 1, y - 1, 3, 2, PAL.foliage.base);
  px.px(x - 2, y - 2, PAL.foliage.hi);
  px.px(x, y - 2, PAL.foliage.light);
}

function brazier(px: Px, x: number, y: number, r: Ramp): void {
  px.glow(x + 2, y, 7, r.base, 0.45);
  px.rect(x, y + 2, 4, 3, PAL.steel.shadow);
  px.rect(x + 1, y + 5, 2, 2, PAL.steel.deep);
  px.pxPoly([[x, y + 2], [x + 2, y - 3], [x + 4, y + 2]], r.base);
  px.px(x + 1, y, r.light);
  px.px(x + 2, y - 1, r.hi);
}

// ============================================================
// ASH PACT — 3/4 oblique limestone fortresses, blue slate roofs,
// timber framing, warm ember light & heraldic flags
// ============================================================

function drawKeep(px: Px, team: number): void {
  apron(px, 47, 84, 42, 10, true);

  // Back courtyard parapet + central keep tower rising high behind
  masonryFace(px, 14, 38, 52, 44, PAL.stone, 'lit', 11);
  masonryFace(px, 66, 36, 18, 46, PAL.stone, 'side', 12);
  // Crenellations along curtain wall (front + angled side)
  for (let x = 14; x < 64; x += 9) px.bevelRect(x, 32, 6, 7, PAL.stone);
  for (let x = 67; x < 83; x += 7) px.rect(x, 31, 4, 6, PAL.stone.shadow);

  // Corner watch bastions breaking the rectangular silhouette
  masonryFace(px, 6, 28, 16, 52, PAL.stone, 'lit', 13);
  masonryFace(px, 22, 30, 6, 50, PAL.stone, 'side', 14);
  roof3D(px, 4, 29, 10, 29, 21, PAL.roof);
  litWin(px, 12, 40, 4, 6, PAL.ember);

  masonryFace(px, 64, 26, 16, 56, PAL.stone, 'lit', 15);
  masonryFace(px, 80, 28, 8, 54, PAL.stone, 'side', 16);
  roof3D(px, 62, 89, 8, 28, 80, PAL.roof);
  litWin(px, 70, 38, 4, 6, PAL.ember);

  // Towering central citadel spire
  masonryFace(px, 31, 14, 26, 34, PAL.stone, 'lit', 17);
  masonryFace(px, 57, 16, 10, 32, PAL.stone, 'side', 18);
  roof3D(px, 27, 68, 1, 16, 56, PAL.roof);
  flagpole(px, 43, 0, 12, team);
  litWin(px, 36, 23, 5, 7, PAL.ember);
  litWin(px, 47, 23, 5, 7, PAL.ember);

  // Grand arched portcullis gate + entrance steps
  archGate(px, 34, 60, 18, 22, PAL.stone, true);
  px.rect(31, 82, 24, 3, PAL.stone.light);
  px.rect(28, 85, 30, 3, PAL.stone.base);

  // Torch braziers, wall banners & courtyard greenery
  brazier(px, 28, 68, PAL.ember);
  brazier(px, 55, 68, PAL.ember);
  wallBanner(px, 10, 52, 7, 16, team);
  wallBanner(px, 68, 52, 7, 16, team);
  bush(px, 8, 81);
  bush(px, 85, 81);
  barrel(px, 21, 76);
  px.outlineCrisp();
}

function drawBarracks(px: Px, team: number): void {
  apron(px, 32, 54, 27, 8, false);
  // Stone plinth + 3/4 oblique half-timbered walls (lit front + shaded right)
  masonryFace(px, 6, 46, 38, 10, PAL.stone, 'lit', 21);
  masonryFace(px, 44, 44, 13, 11, PAL.stone, 'side', 22);
  halfTimberFace(px, 6, 29, 38, 18, PAL.cloth, 'lit');
  halfTimberFace(px, 44, 28, 13, 17, PAL.cloth, 'side');

  // Deep overhanging 3D shingled roof + dormer window
  roof3D(px, 3, 59, 6, 30, 44, PAL.roof);
  px.rect(19, 17, 9, 7, PAL.cloth.base);
  px.pxPoly([[17, 17], [23, 10], [30, 17]], PAL.roof.light);
  litWin(px, 21, 19, 5, 4, PAL.ember);

  // Oak training doorway, shield crest, warm window & props
  archGate(px, 17, 39, 12, 17, PAL.timber, false);
  litWin(px, 33, 35, 6, 6, PAL.ember);
  litWin(px, 48, 34, 5, 6, PAL.ember);
  wallBanner(px, 9, 32, 6, 13, team);
  flagpole(px, 47, 5, 16, team);
  // Spear rack + barrel + crate outside
  px.line(4, 38, 8, 53, PAL.timber.light);
  px.line(8, 38, 4, 53, PAL.timber.light);
  px.px(4, 37, PAL.steel.hi);
  px.px(8, 37, PAL.steel.hi);
  barrel(px, 53, 50);
  crate(px, 34, 51);
  bush(px, 5, 53);
  px.outlineCrisp();
}

function drawRange(px: Px, team: number): void {
  apron(px, 32, 54, 27, 8, false);
  masonryFace(px, 6, 47, 36, 9, PAL.stone, 'lit', 23);
  masonryFace(px, 42, 45, 14, 10, PAL.stone, 'side', 24);
  halfTimberFace(px, 6, 30, 36, 18, PAL.wood, 'lit');
  halfTimberFace(px, 42, 29, 14, 17, PAL.wood, 'side');
  roof3D(px, 3, 58, 9, 31, 42, PAL.roof);

  // Timber porch doorway
  archGate(px, 11, 39, 12, 17, PAL.timber, false);
  // Straw target butt propped prominently on front-right
  px.rect(28, 49, 2, 7, PAL.timber.deep);
  px.rect(39, 49, 2, 7, PAL.timber.deep);
  px.pxEllipse(34, 42, 7, 7, PAL.cloth.base);
  px.pxEllipse(34, 42, 5.5, 5.5, teamRamp(team).base);
  px.pxEllipse(34, 42, 3.5, 3.5, PAL.cloth.hi);
  px.pxEllipse(34, 42, 1.5, 1.5, PAL.gold.base);
  px.line(35, 41, 41, 34, PAL.wood.light);
  px.px(41, 34, PAL.bone);

  // Spare siege wheel leaning against shaded side wall
  px.pxEllipse(50, 50, 5, 5, PAL.timber.deep);
  px.pxEllipse(50, 50, 3.5, 3.5, PAL.timber.base);
  px.px(50, 50, PAL.steel.light);
  // Lumber pile beside left wall
  px.rect(3, 51, 7, 4, PAL.timber.shadow);
  px.rect(3, 51, 6, 2, PAL.wood.light);
  wallBanner(px, 46, 32, 6, 12, team);
  px.outlineCrisp();
}

function drawForge(px: Px, team: number): void {
  apron(px, 32, 54, 27, 8, true);
  masonryFace(px, 6, 27, 38, 29, PAL.stone, 'lit', 25);
  masonryFace(px, 44, 28, 13, 27, PAL.stone, 'side', 26);
  roof3D(px, 3, 58, 11, 29, 44, PAL.roof);

  // Heavy smoking stone chimney on back-right roof
  masonryFace(px, 41, 4, 10, 22, PAL.stone, 'lit', 27);
  masonryFace(px, 51, 5, 4, 21, PAL.stone, 'side', 28);
  px.rect(39, 3, 17, 3, PAL.stone.light);
  px.glow(46, 3, 7, PAL.ember.base, 0.45);
  px.pxEllipse(45, 2, 3, 2, PAL.cloth.shadow);
  px.pxEllipse(49, 0, 2, 1.5, PAL.cloth.base);

  // Roaring arched blast furnace mouth
  px.rect(18, 38, 18, 18, PAL.stone.shadow);
  px.rect(20, 41, 14, 15, PAL.shade);
  px.glow(27, 49, 12, PAL.ember.base, 0.6);
  px.pxPoly([[22, 55], [27, 42], [32, 55]], PAL.ember.shadow);
  px.pxPoly([[24, 55], [27, 45], [30, 55]], PAL.ember.base);
  px.pxPoly([[25, 55], [27, 48], [29, 55]], PAL.ember.hi);

  // Anvil + quench barrel + coal heap
  px.rect(7, 49, 8, 2, PAL.steel.hi);
  px.rect(9, 51, 4, 3, PAL.steel.base);
  px.rect(8, 54, 6, 2, PAL.timber.deep);
  barrel(px, 48, 49);
  wallBanner(px, 46, 32, 6, 13, team);
  px.outlineCrisp();
}

function drawSanctum(px: Px, team: number): void {
  apron(px, 32, 54, 27, 8, true);
  masonryFace(px, 8, 27, 36, 29, PAL.stone, 'lit', 29);
  masonryFace(px, 44, 28, 13, 27, PAL.stone, 'side', 30);
  roof3D(px, 4, 58, 5, 29, 44, PAL.roof);

  // Golden rooftop flame shrine
  px.rect(25, 2, 6, 5, PAL.gold.base);
  brazier(px, 26, 0, PAL.ember);

  // Stained-glass ember rose window
  px.glow(26, 22, 9, PAL.ember.light, 0.5);
  px.pxEllipse(26, 22, 6, 6, PAL.gold.base);
  px.pxEllipse(26, 22, 4.5, 4.5, PAL.ember.base);
  px.pxEllipse(26, 22, 2.5, 2.5, PAL.ember.hi);

  // Marble columns + glowing sacred doorway
  px.rect(11, 35, 4, 21, PAL.stone.light);
  px.rect(37, 35, 4, 21, PAL.stone.light);
  px.rect(19, 37, 14, 19, PAL.shade);
  px.glow(26, 48, 10, PAL.ember.base, 0.5);
  px.pxPoly([[21, 55], [26, 41], [31, 55]], PAL.ember.base);
  px.pxPoly([[23, 55], [26, 46], [29, 55]], PAL.ember.hi);
  brazier(px, 6, 48, PAL.ember);
  brazier(px, 44, 48, PAL.ember);
  wallBanner(px, 46, 32, 6, 13, team);
  px.outlineCrisp();
}

function drawTower(px: Px, team: number): void {
  apron(px, 16, 40, 13, 4, true);
  // 3/4 oblique flared stone shaft (front lit + shaded right edge)
  masonryFace(px, 5, 11, 16, 29, PAL.stone, 'lit', 31);
  masonryFace(px, 21, 12, 7, 27, PAL.stone, 'side', 32);
  // Overhanging timber machicolations + stone crenellations
  px.rect(3, 8, 26, 4, PAL.timber.shadow);
  px.rect(3, 8, 26, 1, PAL.timber.light);
  for (let x = 3; x < 28; x += 6) px.bevelRect(x, 2, 4, 6, PAL.stone);
  px.rect(11, 18, 4, 9, PAL.shade);
  brazier(px, 19, 6, PAL.ember);
  wallBanner(px, 22, 18, 5, 12, team);
  bush(px, 4, 38);
  px.outlineCrisp();
}

function drawBallistaTower(px: Px, team: number): void {
  apron(px, 16, 40, 14, 4, true);
  masonryFace(px, 4, 13, 18, 27, PAL.stone, 'lit', 33);
  masonryFace(px, 22, 14, 7, 25, PAL.stone, 'side', 34);
  px.rect(4, 27, 25, 2, PAL.steel.shadow);
  px.rect(4, 27, 25, 1, PAL.steel.light);
  px.rect(2, 9, 28, 4, PAL.timber.base);
  px.rect(2, 9, 28, 1, PAL.timber.light);
  // Mounted heavy torsion ballista
  px.rect(14, 2, 4, 8, PAL.timber.base);
  px.line(2, 5, 30, 5, PAL.timber.base);
  px.line(2, 4, 30, 4, PAL.timber.light);
  px.rect(2, 3, 2, 4, PAL.steel.light);
  px.rect(28, 3, 2, 4, PAL.steel.light);
  px.line(3, 6, 16, 8, PAL.cloth.hi);
  px.line(29, 6, 16, 8, PAL.cloth.hi);
  px.line(16, 0, 16, 8, PAL.steel.hi);
  px.px(16, 0, PAL.gold.hi);
  litWin(px, 11, 18, 6, 6, PAL.ember);
  wallBanner(px, 23, 19, 5, 12, team);
  px.outlineCrisp();
}

// ============================================================
// NIGHT COVEN — 3/4 oblique gothic obsidian citadels, violet
// slate spires, hammered copper alchemy & glowing moon cyan
// ============================================================

function drawCovenKeep(px: Px, team: number): void {
  apron(px, 47, 84, 42, 10, true);
  masonryFace(px, 14, 38, 52, 44, PAL.obsidian, 'lit', 41);
  masonryFace(px, 66, 36, 18, 46, PAL.obsidian, 'side', 42);
  for (let x = 14; x < 64; x += 9) {
    px.pxPoly([[x, 38], [x + 3, 30], [x + 6, 38]], PAL.obsidian.light);
  }
  // Spired corner bastions
  masonryFace(px, 6, 28, 16, 52, PAL.obsidian, 'lit', 43);
  masonryFace(px, 22, 30, 6, 50, PAL.obsidian, 'side', 44);
  roof3D(px, 3, 30, 5, 29, 21, PAL.covenRoof);
  litWin(px, 12, 40, 4, 6, PAL.moon);

  masonryFace(px, 64, 26, 16, 56, PAL.obsidian, 'lit', 45);
  masonryFace(px, 80, 28, 8, 54, PAL.obsidian, 'side', 46);
  roof3D(px, 61, 89, 3, 28, 80, PAL.covenRoof);
  litWin(px, 70, 38, 4, 6, PAL.moon);

  // Towering gothic central spire + transparent glowing crescent crown
  masonryFace(px, 31, 15, 26, 33, PAL.obsidian, 'lit', 47);
  masonryFace(px, 57, 17, 10, 31, PAL.obsidian, 'side', 48);
  roof3D(px, 26, 68, 0, 17, 56, PAL.covenRoof);
  px.glow(43, 4, 9, PAL.moon.base, 0.55);
  px.crescent(43, 5, 4.5, 3.5, 2.2, -1, PAL.moon.base, PAL.moon.hi);
  litWin(px, 36, 23, 5, 7, PAL.moon);
  litWin(px, 47, 23, 5, 7, PAL.moon);

  archGate(px, 34, 60, 18, 22, PAL.obsidian, true);
  px.glow(43, 73, 12, PAL.moon.base, 0.3);
  px.rect(31, 82, 24, 3, PAL.obsidian.light);
  px.px(43, 82, PAL.moon.hi);
  brazier(px, 28, 68, PAL.moon);
  brazier(px, 55, 68, PAL.moon);
  wallBanner(px, 10, 52, 7, 16, team);
  wallBanner(px, 68, 52, 7, 16, team);
  px.outlineCrisp();
}

function drawShadowHall(px: Px, team: number): void {
  apron(px, 32, 54, 27, 8, true);
  masonryFace(px, 6, 46, 38, 10, PAL.obsidian, 'lit', 51);
  masonryFace(px, 44, 44, 13, 11, PAL.obsidian, 'side', 52);
  halfTimberFace(px, 6, 29, 38, 18, PAL.obsidian, 'lit');
  halfTimberFace(px, 44, 28, 13, 17, PAL.obsidian, 'side');
  roof3D(px, 3, 59, 4, 30, 44, PAL.covenRoof);
  // Horned gothic roof spikes
  px.pxPoly([[2, 30], [5, 21], [8, 30]], PAL.obsidian.light);
  px.pxPoly([[55, 30], [58, 21], [61, 30]], PAL.obsidian.light);
  archGate(px, 17, 39, 12, 17, PAL.obsidian, true);
  litWin(px, 33, 35, 6, 6, PAL.moon);
  litWin(px, 48, 34, 5, 6, PAL.moon);
  wallBanner(px, 9, 32, 6, 13, team);
  flagpole(px, 47, 5, 16, team);
  px.outlineCrisp();
}

function drawMoonShrine(px: Px, team: number): void {
  apron(px, 32, 46, 27, 12, true);
  px.pxEllipse(32, 42, 23, 12, PAL.obsidian.deep);
  px.pxEllipse(32, 41, 20, 10, PAL.stone.shadow);
  px.pxEllipse(32, 40, 16, 8, PAL.stone.base);
  px.glow(32, 39, 18, PAL.moon.base, 0.45);
  px.pxEllipse(32, 39, 10, 4.5, PAL.moon.base);
  px.pxEllipse(32, 39, 6, 2.5, PAL.moon.hi);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const sx = Math.round(32 + Math.cos(a) * 19);
    const sy = Math.round(39 + Math.sin(a) * 9);
    px.bevelRect(sx - 2, sy - 7, 4, 10, PAL.obsidian);
    px.px(sx, sy - 4, PAL.moon.hi);
  }
  px.rect(29, 24, 6, 14, PAL.obsidian.shadow);
  px.glow(32, 15, 14, PAL.moon.base, 0.6);
  px.crescent(32, 15, 10, 7.8, 4.5, -1.5, PAL.moon.base, PAL.moon.hi);
  wallBanner(px, 12, 42, 5, 10, team);
  wallBanner(px, 47, 42, 5, 10, team);
  px.outlineCrisp();
}

function drawThornSpire(px: Px, team: number): void {
  apron(px, 16, 40, 13, 4, true);
  masonryFace(px, 8, 14, 12, 26, PAL.obsidian, 'lit', 61);
  masonryFace(px, 20, 15, 5, 25, PAL.obsidian, 'side', 62);
  px.pxPoly([[8, 22], [1, 17], [8, 26]], PAL.obsidian.deep);
  px.pxPoly([[25, 22], [31, 17], [25, 26]], PAL.obsidian.deep);
  px.pxPoly([[7, 13], [11, 2], [14, 13]], PAL.obsidian.light);
  px.pxPoly([[18, 13], [21, 2], [25, 13]], PAL.obsidian.base);
  px.glow(16, 9, 9, PAL.moon.base, 0.6);
  px.pxPoly([[16, 2], [20, 9], [16, 16], [12, 9]], PAL.moon.base);
  px.pxPoly([[16, 4], [18, 9], [16, 12], [14, 9]], PAL.moon.hi);
  litWin(px, 12, 23, 4, 7, PAL.moon);
  wallBanner(px, 21, 20, 5, 11, team);
  px.outlineCrisp();
}

function drawMoonWell(px: Px, team: number): void {
  apron(px, 16, 37, 14, 5, true);
  px.rect(5, 24, 22, 13, PAL.stone.shadow);
  px.bevelRect(4, 22, 24, 5, PAL.stone);
  px.glow(16, 24, 11, PAL.moon.base, 0.55);
  px.pxEllipse(16, 24, 9, 4, PAL.moon.base);
  px.pxEllipse(16, 24, 6, 2.5, PAL.moon.light);
  px.px(14, 23, PAL.moon.hi);
  px.rect(6, 7, 3, 16, PAL.timber.base);
  px.rect(23, 7, 3, 16, PAL.timber.base);
  px.pxPoly([[3, 9], [16, 2], [29, 9], [29, 11], [3, 11]], PAL.covenRoof.base);
  px.line(3, 9, 16, 2, PAL.covenRoof.hi);
  px.line(16, 10, 16, 20, PAL.cloth.hi);
  px.rect(14, 19, 4, 3, PAL.timber.shadow);
  px.rect(12, 31, 8, 5, teamRamp(team).base);
  px.outlineCrisp();
}

function drawDistillery(px: Px, team: number): void {
  apron(px, 32, 54, 27, 8, true);
  masonryFace(px, 6, 31, 38, 25, PAL.obsidian, 'lit', 71);
  masonryFace(px, 44, 30, 13, 25, PAL.obsidian, 'side', 72);
  px.rect(4, 29, 55, 4, PAL.obsidian.light);
  px.rect(4, 32, 55, 1, PAL.outline);

  // Left vapor chimney
  masonryFace(px, 9, 12, 9, 18, PAL.obsidian, 'lit', 73);
  px.rect(7, 10, 13, 3, PAL.obsidian.light);
  px.glow(13, 6, 7, PAL.moon.light, 0.4);
  px.pxEllipse(13, 6, 3, 2, PAL.moon.light);
  px.px(15, 2, PAL.moon.hi);

  // Gleaming hammered copper alembic dome & condenser coil
  px.pxEllipse(36, 25, 12, 8, PAL.copper.shadow);
  px.pxEllipse(36, 23, 10, 6.5, PAL.copper.base);
  px.pxEllipse(33, 21, 5.5, 3, PAL.copper.light);
  px.px(31, 20, PAL.copper.hi);
  px.rect(33, 9, 6, 10, PAL.copper.base);
  px.rect(33, 9, 2, 10, PAL.copper.light);
  px.bevelRect(31, 6, 10, 4, PAL.copper);

  px.line(40, 13, 50, 19, PAL.copper.light);
  px.line(50, 19, 46, 26, PAL.copper.base);
  px.line(46, 26, 51, 34, PAL.copper.shadow);
  px.rect(44, 36, 13, 7, PAL.obsidian.deep);
  px.glow(50, 36, 9, PAL.moon.base, 0.6);
  px.pxEllipse(50, 36, 5, 2, PAL.moon.base);
  px.px(50, 32, PAL.moon.hi);

  // Cold moon-fire boiler furnace
  px.rect(16, 40, 14, 16, PAL.obsidian.shadow);
  px.rect(18, 42, 10, 14, PAL.shade);
  px.glow(23, 50, 10, PAL.moon.base, 0.6);
  px.pxPoly([[19, 55], [23, 44], [27, 55]], PAL.moon.base);
  px.pxPoly([[21, 55], [23, 48], [25, 55]], PAL.moon.hi);
  barrel(px, 47, 48);
  wallBanner(px, 34, 41, 6, 12, team);
  px.outlineCrisp();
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