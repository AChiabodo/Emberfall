// ============================================================
// Building sprites, 3/4 top-down classic WC2 pixel art authored
// at native 32px/tile (baked 1:1 from artSize * 2).
// Ash Pact: warm limestone masonry, slate shingles, ember light,
// heraldic gold trim. Night Coven: obsidian/violet-slate gothic
// spires, crescent finials, glowing moon-cyan runes & braziers.
// ============================================================
import { Px } from './pixel';
import { PAL, teamRamp, teamTrim, type Ramp } from './palette';
import { hash2 } from '../utils/rng';

/** Staggered stone masonry with weathered variation, quoins & mortar joints */
function masonryWall(px: Px, x: number, y: number, w: number, h: number, r: Ramp, salt = 1): void {
  px.rect(x, y, w, h, r.base);
  const rowH = 5;
  for (let row = 0; row * rowH < h; row++) {
    const ry = y + row * rowH;
    const rh = Math.min(rowH, y + h - ry);
    px.rect(x, ry, w, 1, r.shadow);
    const off = (row % 2) * 4;
    for (let cx = x + off; cx < x + w; cx += 8) {
      const bw = Math.min(8, x + w - cx);
      const t = hash2(cx, ry, salt);
      if (t > 0.72) px.rect(cx + 1, ry + 1, Math.max(1, bw - 1), Math.max(1, rh - 1), r.light);
      else if (t < 0.25) px.rect(cx + 1, ry + 1, Math.max(1, bw - 1), Math.max(1, rh - 1), r.shadow);
      if (cx > x) px.rect(cx, ry, 1, rh, r.shadow);
    }
  }
  // Bevel highlight top & left, deep grounding course bottom
  px.rect(x, y, w, 1, r.light);
  px.rect(x, y, 1, h, r.light);
  px.rect(x + w - 1, y, 1, h, r.deep);
  px.rect(x, y + h - 2, w, 2, r.deep);
}

/** Pitched shingled roof with lit left slope, ridge cap and tile rows */
function shingleRoof(
  px: Px, x0: number, x1: number, apexY: number, baseY: number, r: Ramp, ridgeCap = true
): void {
  const cx = Math.round((x0 + x1) / 2);
  px.tri(x0, baseY, cx, apexY, x1, baseY, r.shadow);
  px.tri(x0, baseY, cx, apexY, cx, baseY, r.base);
  // Subtle lit facet on upper-left slope
  px.poly([[x0 + 2, baseY - 2], [cx, apexY + 1], [cx - 2, baseY - 2]], r.light);
  // Individual shingle course lines
  for (let y = apexY + 4; y < baseY; y += 4) {
    const frac = (y - apexY) / (baseY - apexY);
    const half = frac * (cx - x0);
    const lx = Math.round(cx - half);
    const rx = Math.round(cx + half);
    px.rect(lx, y, rx - lx, 1, r.deep);
    for (let sx = lx + ((y % 8 === 0) ? 2 : 5); sx < rx; sx += 6) {
      px.rect(sx, y - 3, 1, 3, r.shadow);
    }
  }
  // Overhanging dark eave shadow beneath base
  px.shadeRect(x0 + 2, baseY, Math.max(0, x1 - x0 - 4), 3, 0.35);
  px.rect(x0, baseY - 2, x1 - x0, 2, r.deep);
  px.line(x0, baseY - 1, cx, apexY, r.hi);
  if (ridgeCap) {
    px.rect(cx - 1, apexY, 2, 3, r.hi);
  }
}

/** Flowing swallowtail heraldic banner */
function banner(px: Px, x: number, y: number, w: number, h: number, team: number): void {
  const t = teamRamp(team);
  px.rect(x - 1, y - 1, w + 2, 2, PAL.gold.base);
  px.rect(x, y, w, h, t.base);
  px.rect(x, y, Math.max(1, Math.floor(w / 2)), h, t.light);
  px.rect(x, y + 1, w, 2, teamTrim(team));
  px.rect(x + w - 1, y, 1, h, t.shadow);
  px.poly([[x, y + h], [x + w / 2, y + h + 4], [x + w, y + h]], t.base);
  px.poly([[x, y + h], [x + w / 2, y + h + 4], [x + w / 2, y + h]], t.light);
  px.px(x + Math.floor(w / 2), y + Math.floor(h / 2), PAL.gold.hi);
}

/** Warm amber or cold moonstone lit window with soft glow */
function glowWindow(px: Px, x: number, y: number, w: number, h: number, r: Ramp): void {
  px.glow(x + w / 2, y + h / 2, Math.max(w, h) * 1.4, r.hi, 0.36);
  px.rect(x - 1, y - 1, w + 2, h + 2, PAL.shade);
  px.rect(x, y, w, h, r.base);
  px.rect(x, y, w, Math.max(1, Math.floor(h / 2)), r.light);
  px.px(x, y, r.hi);
  if (w >= 4) px.rect(x + Math.floor(w / 2), y, 1, h, PAL.shade);
}

/** Recessed castle/hall archway with timber portcullis */
function gateArch(px: Px, x: number, y: number, w: number, h: number, trim: Ramp, iron = true): void {
  px.rect(x - 2, y - 2, w + 4, h + 2, trim.shadow);
  px.rect(x - 2, y - 2, w + 4, 2, trim.light);
  px.rect(x, y, w, h, PAL.shade);
  px.rect(x + 1, y + 1, w - 2, h - 1, PAL.timber.deep);
  if (iron) {
    for (let gx = x + 3; gx < x + w - 1; gx += 3) px.rect(gx, y, 1, h, PAL.steel.shadow);
    px.rect(x, y + 4, w, 1, PAL.steel.shadow);
    px.rect(x, y + 9, w, 1, PAL.steel.shadow);
  }
  px.rect(x + w / 2 - 1, y + h / 2, 2, 2, PAL.gold.base);
}

/** Small glowing brazier */
function brazier(px: Px, x: number, y: number, r: Ramp): void {
  px.glow(x + 2, y, 7, r.base, 0.45);
  px.rect(x, y + 2, 4, 3, PAL.steel.shadow);
  px.rect(x + 1, y + 5, 2, 2, PAL.steel.deep);
  px.poly([[x, y + 2], [x + 2, y - 2], [x + 4, y + 2]], r.base);
  px.px(x + 1, y, r.light);
  px.px(x + 2, y - 1, r.hi);
}

// ============================================================
// ASH PACT (3x3 = 96x96, 2x2 = 64x64, 1x1 = 32x44)
// ============================================================

function drawKeep(px: Px, team: number): void {
  px.contact(48, 88, 42, 7);

  // Outer courtyard wall + crenellated battlements
  masonryWall(px, 8, 44, 80, 44, PAL.stone, 11);
  for (let x = 8; x < 88; x += 10) {
    px.bevelRect(x, 38, 6, 7, PAL.stone);
  }

  // Twin flanking watch turrets with slate roofs
  masonryWall(px, 12, 28, 16, 22, PAL.stone, 12);
  masonryWall(px, 68, 28, 16, 22, PAL.stone, 13);
  shingleRoof(px, 9, 31, 12, 29, PAL.roof);
  shingleRoof(px, 65, 87, 12, 29, PAL.roof);
  glowWindow(px, 18, 35, 4, 6, PAL.ember);
  glowWindow(px, 74, 35, 4, 6, PAL.ember);

  // Tall central keep citadel + hipped slate spire + gold finial
  masonryWall(px, 34, 14, 28, 32, PAL.stone, 14);
  shingleRoof(px, 29, 67, 1, 17, PAL.roof);
  px.rect(47, 0, 2, 5, PAL.gold.light);
  px.px(47, 0, PAL.gold.hi);
  // Twin arched ember windows in central tower
  glowWindow(px, 40, 24, 5, 8, PAL.ember);
  glowWindow(px, 51, 24, 5, 8, PAL.ember);

  // Grand arched portcullis gate + stone entrance steps
  gateArch(px, 39, 64, 18, 24, PAL.stone, true);
  px.rect(36, 86, 24, 3, PAL.stone.light);
  px.rect(34, 88, 28, 2, PAL.stone.shadow);

  // Twin blazing gate braziers
  brazier(px, 32, 72, PAL.ember);
  brazier(px, 60, 72, PAL.ember);

  // Side arrow slits + fluttering Ash Pact house banners
  px.rect(18, 60, 3, 9, PAL.shade);
  px.rect(75, 60, 3, 9, PAL.shade);
  banner(px, 24, 50, 7, 18, team);
  banner(px, 65, 50, 7, 18, team);
  px.outline();
}

function drawBarracks(px: Px, team: number): void {
  px.contact(32, 58, 26, 5);
  // Stone foundation + timber-framed hall walls
  masonryWall(px, 9, 49, 46, 9, PAL.stone, 21);
  px.bevelRect(10, 31, 44, 19, PAL.wood);
  for (let x = 14; x < 52; x += 8) px.rect(x, 31, 2, 19, PAL.timber.deep);
  // Diagonal cross-bracing
  px.line(11, 32, 18, 49, PAL.timber.shadow);
  px.line(46, 32, 53, 49, PAL.timber.shadow);

  // Steep pitched slate roof with dormer gable
  shingleRoof(px, 5, 59, 6, 33, PAL.roof);
  // Small rooftop dormer window
  px.rect(28, 17, 8, 7, PAL.timber.base);
  px.tri(26, 17, 32, 11, 38, 17, PAL.roof.light);
  glowWindow(px, 30, 19, 4, 4, PAL.ember);

  // Heavy oak doorway + shield crest plaque
  gateArch(px, 24, 41, 14, 17, PAL.timber, false);
  // Weapon rack / crossed spears outside left
  px.line(13, 39, 17, 56, PAL.timber.light);
  px.line(17, 39, 13, 56, PAL.timber.light);
  px.px(13, 38, PAL.steel.hi);
  px.px(17, 38, PAL.steel.hi);

  // Warm mullioned window + house banner
  glowWindow(px, 42, 37, 6, 6, PAL.ember);
  banner(px, 48, 34, 6, 14, team);
  px.outline();
}

function drawRange(px: Px, team: number): void {
  px.contact(32, 58, 26, 5);
  masonryWall(px, 9, 50, 46, 8, PAL.stone, 22);
  px.bevelRect(10, 32, 44, 18, PAL.wood);
  for (let x = 14; x < 52; x += 9) px.rect(x, 32, 2, 18, PAL.timber.deep);
  shingleRoof(px, 5, 59, 9, 34, PAL.roof);

  // Open timber doorway
  gateArch(px, 14, 41, 12, 17, PAL.timber, false);

  // Painted straw archery target butt with stuck arrow
  px.rect(36, 50, 2, 7, PAL.timber.deep);
  px.rect(47, 50, 2, 7, PAL.timber.deep);
  px.ellipse(42, 43, 8, 8, PAL.cloth.base);
  px.ellipse(42, 43, 6.5, 6.5, teamRamp(team).base);
  px.ellipse(42, 43, 4, 4, PAL.cloth.hi);
  px.ellipse(42, 43, 2, 2, PAL.gold.base);
  px.line(43, 42, 49, 36, PAL.wood.light);
  px.px(49, 36, PAL.bone);

  // Spare catapult wheel leaning on wall
  px.ellipse(30, 52, 5, 5, PAL.timber.deep);
  px.ellipse(30, 52, 3.5, 3.5, PAL.timber.base);
  px.ellipse(30, 52, 1.5, 1.5, PAL.steel.light);

  banner(px, 50, 33, 5, 13, team);
  px.outline();
}

function drawForge(px: Px, team: number): void {
  px.contact(32, 58, 26, 5);
  masonryWall(px, 9, 28, 46, 30, PAL.stone, 23);
  shingleRoof(px, 6, 58, 12, 30, PAL.roof);

  // Tall smoking stone chimney with ember glow
  masonryWall(px, 42, 6, 9, 20, PAL.stone, 24);
  px.rect(40, 4, 13, 3, PAL.stone.shadow);
  px.rect(40, 4, 13, 1, PAL.stone.light);
  px.glow(46, 3, 6, PAL.ember.base, 0.4);
  px.px(44, 2, PAL.cloth.shadow);
  px.px(46, 1, PAL.rock.light);
  px.px(48, 0, PAL.cloth.base);

  // Roaring arched blast furnace mouth
  px.rect(22, 40, 18, 18, PAL.stone.shadow);
  px.rect(24, 43, 14, 15, PAL.shade);
  px.glow(31, 51, 11, PAL.ember.base, 0.55);
  px.poly([[26, 56], [31, 44], [36, 56]], PAL.ember.shadow);
  px.poly([[28, 56], [31, 47], [34, 56]], PAL.ember.base);
  px.poly([[29, 56], [31, 50], [33, 56]], PAL.ember.hi);

  // Iron anvil + quench barrel outside left
  px.rect(12, 52, 8, 2, PAL.steel.light);
  px.rect(14, 54, 4, 3, PAL.steel.shadow);
  px.rect(13, 56, 6, 2, PAL.timber.deep);
  px.rect(12, 35, 6, 6, PAL.timber.deep);
  px.rect(13, 37, 4, 2, PAL.steel.hi);

  banner(px, 49, 32, 6, 15, team);
  px.outline();
}

function drawSanctum(px: Px, team: number): void {
  px.contact(32, 58, 26, 5);
  // Stately carved limestone temple with colonnade
  masonryWall(px, 9, 28, 46, 30, PAL.stone, 25);
  shingleRoof(px, 5, 59, 6, 30, PAL.roof);

  // Rooftop flame finial brazier
  px.rect(29, 3, 6, 5, PAL.gold.base);
  brazier(px, 30, 1, PAL.ember);

  // Radiant stained-glass ember rose window above doorway
  px.glow(32, 24, 8, PAL.ember.light, 0.45);
  px.ellipse(32, 24, 6, 6, PAL.gold.base);
  px.ellipse(32, 24, 4.5, 4.5, PAL.ember.base);
  px.ellipse(32, 24, 2.5, 2.5, PAL.ember.hi);

  // Sacred doorway arch + carved columns
  px.rect(16, 36, 4, 22, PAL.stone.light);
  px.rect(44, 36, 4, 22, PAL.stone.light);
  px.rect(24, 38, 16, 20, PAL.stone.shadow);
  px.rect(26, 40, 12, 18, PAL.shade);
  px.glow(32, 50, 9, PAL.ember.base, 0.45);
  px.poly([[28, 56], [32, 43], [36, 56]], PAL.ember.base);
  px.poly([[30, 56], [32, 48], [34, 56]], PAL.ember.hi);

  // Twin pedestal fire braziers
  brazier(px, 11, 47, PAL.ember);
  brazier(px, 49, 47, PAL.ember);
  banner(px, 48, 30, 6, 14, team);
  px.outline();
}

function drawTower(px: Px, team: number): void {
  px.contact(16, 40, 12, 3.5);
  // Flared stone foundation + tapered masonry shaft
  masonryWall(px, 6, 24, 20, 16, PAL.stone, 31);
  masonryWall(px, 8, 10, 16, 16, PAL.stone, 32);
  // Overhanging timber machicolations + crenellations
  px.rect(4, 7, 24, 4, PAL.stone.shadow);
  px.rect(4, 7, 24, 1, PAL.stone.light);
  for (let x = 4; x < 28; x += 6) px.bevelRect(x, 2, 4, 6, PAL.stone);
  // Arrow slit & corner brazier
  px.rect(14, 17, 4, 8, PAL.shade);
  px.rect(15, 18, 2, 6, PAL.obsidian.deep);
  brazier(px, 21, 9, PAL.ember);
  banner(px, 23, 17, 5, 13, team);
  px.outline();
}

function drawBallistaTower(px: Px, team: number): void {
  px.contact(16, 40, 13, 3.5);
  masonryWall(px, 5, 24, 22, 16, PAL.stone, 33);
  masonryWall(px, 7, 12, 18, 14, PAL.stone, 34);
  // Iron reinforcement corner bands
  px.rect(5, 28, 22, 2, PAL.steel.shadow);
  px.rect(5, 28, 22, 1, PAL.steel.light);
  px.rect(4, 9, 24, 4, PAL.timber.base);
  px.rect(4, 9, 24, 1, PAL.timber.light);

  // Heavy mounted torsion ballista on battlement
  px.rect(14, 2, 4, 8, PAL.timber.base);
  px.line(3, 5, 29, 5, PAL.timber.base);
  px.line(3, 4, 29, 4, PAL.timber.light);
  px.rect(3, 3, 2, 4, PAL.steel.light);
  px.rect(27, 3, 2, 4, PAL.steel.light);
  px.line(4, 6, 16, 8, PAL.cloth.hi);
  px.line(28, 6, 16, 8, PAL.cloth.hi);
  // Glowing steel bolt tip
  px.line(16, 0, 16, 8, PAL.steel.hi);
  px.px(16, 0, PAL.gold.hi);
  glowWindow(px, 13, 18, 6, 6, PAL.ember);
  banner(px, 23, 18, 5, 12, team);
  px.outline();
}

// ============================================================
// NIGHT COVEN (Obsidian / Violet-Slate / Glowing Moon Cyan)
// ============================================================

function drawCovenKeep(px: Px, team: number): void {
  px.contact(48, 88, 42, 7);

  // Obsidian curtain wall + jagged gothic battlements
  masonryWall(px, 8, 44, 80, 44, PAL.obsidian, 41);
  for (let x = 8; x < 88; x += 10) {
    px.poly([[x, 44], [x + 3, 35], [x + 6, 44]], PAL.obsidian.base);
    px.line(x, 44, x + 3, 35, PAL.obsidian.light);
  }

  // Twin needle-spired corner towers with crescent finials
  masonryWall(px, 12, 28, 16, 22, PAL.obsidian, 42);
  masonryWall(px, 68, 28, 16, 22, PAL.obsidian, 43);
  shingleRoof(px, 8, 32, 6, 29, PAL.covenRoof, false);
  shingleRoof(px, 64, 88, 6, 29, PAL.covenRoof, false);
  px.glow(20, 5, 5, PAL.moon.base, 0.5);
  px.glow(76, 5, 5, PAL.moon.base, 0.5);
  px.px(20, 4, PAL.moon.hi);
  px.px(76, 4, PAL.moon.hi);
  glowWindow(px, 18, 35, 4, 6, PAL.moon);
  glowWindow(px, 74, 35, 4, 6, PAL.moon);

  // Central obsidian spire keep + luminous crescent crown
  masonryWall(px, 34, 15, 28, 31, PAL.obsidian, 44);
  shingleRoof(px, 28, 68, 0, 17, PAL.covenRoof, false);
  px.glow(48, 2, 7, PAL.moon.base, 0.55);
  px.crescent(48, 4, 4, 3.2, 2, -1, PAL.moon.base, PAL.moon.hi);
  glowWindow(px, 40, 24, 5, 8, PAL.moon);
  glowWindow(px, 51, 24, 5, 8, PAL.moon);

  // Horned moonlit archway + rune steps
  gateArch(px, 39, 64, 18, 24, PAL.obsidian, true);
  px.glow(48, 76, 10, PAL.moon.base, 0.28);
  px.rect(36, 86, 24, 3, PAL.obsidian.light);
  px.px(48, 86, PAL.moon.hi);

  brazier(px, 32, 72, PAL.moon);
  brazier(px, 60, 72, PAL.moon);
  banner(px, 24, 50, 7, 18, team);
  banner(px, 65, 50, 7, 18, team);
  px.outline();
}

function drawShadowHall(px: Px, team: number): void {
  px.contact(32, 58, 26, 5);
  masonryWall(px, 9, 48, 46, 10, PAL.obsidian, 51);
  px.bevelRect(10, 30, 44, 19, PAL.obsidian);
  for (let x = 14; x < 52; x += 8) px.rect(x, 30, 2, 19, PAL.obsidian.deep);

  // Jagged gothic purple-slate roof with horned gables
  shingleRoof(px, 4, 60, 4, 32, PAL.covenRoof, false);
  px.poly([[3, 32], [6, 23], [9, 32]], PAL.obsidian.light);
  px.poly([[55, 32], [58, 23], [61, 32]], PAL.obsidian.light);
  px.glow(32, 6, 6, PAL.moon.base, 0.4);
  px.px(32, 3, PAL.moon.hi);

  // Arched dark doorway + glowing cyan slit windows
  gateArch(px, 24, 40, 14, 18, PAL.obsidian, true);
  glowWindow(px, 14, 37, 5, 7, PAL.moon);
  glowWindow(px, 42, 37, 5, 7, PAL.moon);
  banner(px, 48, 33, 6, 14, team);
  px.outline();
}

function drawMoonShrine(px: Px, team: number): void {
  px.contact(32, 56, 26, 6);
  // Concentric luminous stone-circle lunar dais
  px.ellipse(32, 43, 24, 13, PAL.obsidian.deep);
  px.ellipse(32, 42, 22, 11, PAL.stone.shadow);
  px.ellipse(32, 41, 19, 9, PAL.stone.base);
  px.ellipse(32, 41, 15, 7, PAL.stone.light);
  px.glow(32, 40, 18, PAL.moon.base, 0.38);
  px.ellipse(32, 40, 10, 4.5, PAL.moon.base);
  px.ellipse(32, 40, 6, 2.5, PAL.moon.hi);

  // Ring of carved standing monolith stones
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const sx = Math.round(32 + Math.cos(a) * 19);
    const sy = Math.round(39 + Math.sin(a) * 9);
    px.bevelRect(sx - 2, sy - 6, 4, 9, PAL.stone);
    px.px(sx, sy - 3, PAL.moon.hi);
  }

  // Giant floating glowing crescent monolith above the altar
  px.rect(29, 26, 6, 14, PAL.obsidian.shadow);
  px.glow(32, 16, 14, PAL.moon.base, 0.55);
  px.crescent(32, 16, 10, 7.8, 4.5, -1.5, PAL.moon.base, PAL.moon.hi);
  px.px(25, 13, PAL.moon.hi);
  px.px(24, 18, PAL.moon.hi);

  banner(px, 14, 44, 5, 10, team);
  banner(px, 45, 44, 5, 10, team);
  px.outline();
}

function drawThornSpire(px: Px, team: number): void {
  px.contact(16, 40, 12, 3.5);
  // Twisted obsidian spire wrapped in jagged iron thorns
  px.poly([[6, 40], [10, 12], [22, 12], [26, 40]], PAL.obsidian.shadow);
  masonryWall(px, 9, 14, 14, 26, PAL.obsidian, 61);
  // Barbed spikes jutting outward
  px.poly([[9, 20], [2, 16], [9, 24]], PAL.obsidian.deep);
  px.poly([[23, 20], [30, 16], [23, 24]], PAL.obsidian.deep);
  px.poly([[7, 11], [11, 2], [14, 11]], PAL.obsidian.base);
  px.poly([[18, 11], [21, 2], [25, 11]], PAL.obsidian.base);
  // Crackling luminous moon-crystal core
  px.glow(16, 9, 8, PAL.moon.base, 0.6);
  px.poly([[16, 2], [20, 9], [16, 16], [12, 9]], PAL.moon.base);
  px.poly([[16, 4], [18, 9], [16, 12], [14, 9]], PAL.moon.hi);
  glowWindow(px, 14, 22, 4, 8, PAL.moon);
  banner(px, 23, 18, 5, 12, team);
  px.outline();
}

function drawMoonWell(px: Px, team: number): void {
  px.contact(16, 39, 13, 4);
  // Carved stone well basin brimming with glowing moonwater
  px.rect(5, 24, 22, 13, PAL.stone.shadow);
  px.bevelRect(4, 22, 24, 5, PAL.stone);
  px.glow(16, 24, 11, PAL.moon.base, 0.5);
  px.ellipse(16, 24, 9, 4, PAL.moon.base);
  px.ellipse(16, 24, 6, 2.5, PAL.moon.light);
  px.px(14, 23, PAL.moon.hi);
  px.px(18, 25, PAL.moon.hi);

  // Arched vine-draped timber canopy posts
  px.rect(6, 7, 3, 16, PAL.timber.base);
  px.rect(23, 7, 3, 16, PAL.timber.base);
  px.poly([[3, 9], [16, 2], [29, 9], [29, 11], [3, 11]], PAL.covenRoof.base);
  px.line(3, 9, 16, 2, PAL.covenRoof.hi);
  px.line(16, 10, 16, 20, PAL.cloth.hi);
  px.rect(14, 19, 4, 3, PAL.timber.shadow);
  // Mossy vines & team cloth drape
  px.px(7, 13, PAL.foliage.base);
  px.px(8, 16, PAL.foliage.light);
  px.px(24, 14, PAL.foliage.base);
  px.rect(12, 31, 8, 5, teamRamp(team).base);
  px.outline();
}

function drawDistillery(px: Px, team: number): void {
  px.contact(32, 58, 26, 5);
  // Obsidian alchemical boiler house
  masonryWall(px, 8, 32, 48, 26, PAL.obsidian, 71);
  px.rect(6, 30, 52, 4, PAL.obsidian.shadow);
  px.rect(6, 30, 52, 1, PAL.obsidian.light);

  // Left vapor chimney puffing pale moon-mist
  masonryWall(px, 11, 14, 9, 17, PAL.obsidian, 72);
  px.rect(9, 12, 13, 3, PAL.obsidian.shadow);
  px.glow(15, 7, 7, PAL.moon.light, 0.35);
  px.ellipse(15, 7, 3, 2, PAL.moon.light);
  px.px(17, 3, PAL.moon.hi);

  // Gleaming hammered copper alembic dome & neck
  px.ellipse(40, 26, 12, 8, PAL.copper.shadow);
  px.ellipse(40, 24, 10, 6.5, PAL.copper.base);
  px.ellipse(37, 22, 6, 3.5, PAL.copper.light);
  px.px(35, 21, PAL.copper.hi);
  px.rect(37, 10, 6, 10, PAL.copper.base);
  px.rect(37, 10, 2, 10, PAL.copper.light);
  px.bevelRect(35, 7, 10, 4, PAL.copper);

  // Coiled copper condenser pipe dripping glowing moonstone into vat
  px.line(44, 14, 53, 20, PAL.copper.light);
  px.line(53, 20, 49, 26, PAL.copper.base);
  px.line(49, 26, 53, 32, PAL.copper.shadow);
  px.rect(46, 34, 12, 6, PAL.stone.shadow);
  px.glow(52, 34, 8, PAL.moon.base, 0.55);
  px.ellipse(52, 34, 5, 2, PAL.moon.base);
  px.px(52, 31, PAL.moon.hi);
  px.px(51, 34, PAL.moon.hi);

  // Glowing cold moon-fire boiler furnace arch
  px.rect(18, 42, 14, 16, PAL.obsidian.shadow);
  px.rect(20, 44, 10, 14, PAL.shade);
  px.glow(25, 51, 9, PAL.moon.base, 0.55);
  px.poly([[21, 56], [25, 45], [29, 56]], PAL.moon.base);
  px.poly([[23, 56], [25, 49], [27, 56]], PAL.moon.hi);

  banner(px, 47, 41, 6, 14, team);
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