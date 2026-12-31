// ============================================================
// Unit sprites — dynamic 3/4 heroic pixel art authored at
// native 32x32 (baked 1:1) with 4 animation frames per unit:
//   frame 0 ('idle'): balanced combat stance
//   frame 1 ('w1'):   walk stride A
//   frame 2 ('w2'):   walk stride B
//   frame 3 ('atk'):  weapon swing / bow draw / cast lunge
// Uses crisp integer-pixel primitives (zero anti-aliasing blur).
// ============================================================
import { Px } from './pixel';
import { PAL, teamRamp, teamTrim, type Ramp } from './palette';

export type UnitAnimFrame = 'idle' | 'w1' | 'w2' | 'atk';
export const UNIT_ANIM_FRAMES: UnitAnimFrame[] = ['idle', 'w1', 'w2', 'atk'];

/** Stride offsets driven by frame — gives lively silhouettes to every unit. */
function strideOf(frame: UnitAnimFrame): { lLeg: number; rLeg: number; bob: number; atk: number } {
  switch (frame) {
    case 'w1': return { lLeg: -2, rLeg: 2, bob: -1, atk: 0 };
    case 'w2': return { lLeg: 2, rLeg: -2, bob: 0, atk: 0 };
    case 'atk': return { lLeg: -1, rLeg: 2, bob: 1, atk: 1 };
    default: return { lLeg: 0, rLeg: 0, bob: 0, atk: 0 };
  }
}

/** 3/4 animated legs + sturdy boots */
function legs34(px: Px, legRamp: Ramp, bootRamp: Ramp, frame: UnitAnimFrame): void {
  const s = strideOf(frame);
  // Back leg (slightly darker for 3/4 depth)
  const bx = 12 + s.lLeg;
  px.rect(bx, 22, 4, 5, legRamp.deep);
  px.rect(bx, 26, 6, 3, bootRamp.deep);
  px.rect(bx, 26, 4, 1, bootRamp.shadow);
  // Front leg (lit facing right)
  const fx = 17 + s.rLeg;
  px.rect(fx, 22, 4, 5, legRamp.base);
  px.rect(fx, 22, 2, 4, legRamp.light);
  px.rect(fx, 26, 6, 3, bootRamp.shadow);
  px.rect(fx + 1, 26, 4, 1, bootRamp.light);
}

/** Crisp 3/4 turned head facing right */
function head34(px: Px, x: number, y: number): void {
  px.rect(x, y, 8, 6, PAL.skin.base);
  px.rect(x, y, 6, 2, PAL.skin.light);
  px.rect(x, y + 5, 8, 1, PAL.skin.shadow);
  // Turned right: visible near eye + far eye on right edge
  px.px(x + 3, y + 3, PAL.outline);
  px.px(x + 6, y + 3, PAL.outline);
  px.px(x + 2, y + 2, PAL.skin.hi);
  px.px(x + 7, y + 4, PAL.skin.shadow);
}

function drawWorker(px: Px, team: number, frame: UnitAnimFrame): void {
  const t = teamRamp(team);
  const s = strideOf(frame);
  const by = s.bob;
  px.contact(16, 29, 10, 3);
  legs34(px, PAL.timber, PAL.timber, frame);

  // Canvas mining pack slung on the back (left)
  px.bevelRect(6, 12 + by, 6, 9, PAL.wood);
  px.rect(5, 9 + by, 7, 3, PAL.cloth.base);
  px.rect(5, 9 + by, 7, 1, PAL.cloth.hi);
  px.px(7, 14 + by, PAL.gold.hi);
  px.px(8, 15 + by, PAL.gold.base);

  // 3/4 belted tunic + leather apron
  px.bevelRect(11, 12 + by, 11, 10, t);
  px.rect(14, 15 + by, 7, 7, PAL.timber.base);
  px.rect(14, 15 + by, 7, 1, PAL.timber.light);
  px.rect(11, 19 + by, 11, 2, PAL.timber.deep);
  px.rect(16, 19 + by, 3, 2, PAL.gold.base);

  // Head + knit miner's cap with turned brim
  head34(px, 12, 7 + by);
  px.pxPoly([[11, 7 + by], [13, 3 + by], [19, 3 + by], [21, 7 + by]], t.base);
  px.rect(13, 3 + by, 5, 2, t.light);
  px.rect(11, 6 + by, 12, 2, t.shadow);
  px.rect(13, 6 + by, 10, 1, t.light);

  // Pickaxe swings forward sharply on atk frame!
  if (s.atk) {
    px.rect(21, 15 + by, 5, 3, PAL.skin.base);
    px.line(23, 18 + by, 29, 11 + by, PAL.timber.light);
    px.pxPoly([[25, 7 + by], [31, 10 + by], [30, 14 + by], [27, 10 + by]], PAL.steel.base);
    px.line(26, 7 + by, 30, 10 + by, PAL.steel.hi);
  } else {
    px.rect(20, 14 + by, 3, 4, t.base);
    px.rect(21, 16 + by, 3, 3, PAL.skin.base);
    px.line(22, 22 + by, 25, 7 + by, PAL.timber.base);
    px.line(21, 22 + by, 24, 7 + by, PAL.timber.light);
    px.pxPoly([[19, 9 + by], [24, 5 + by], [29, 8 + by], [28, 10 + by], [24, 7 + by], [20, 11 + by]], PAL.steel.base);
    px.line(20, 8 + by, 24, 5 + by, PAL.steel.hi);
    px.px(29, 9 + by, PAL.steel.hi);
  }
  px.outlineCrisp();
}

function drawGuard(px: Px, team: number, frame: UnitAnimFrame): void {
  const t = teamRamp(team);
  const s = strideOf(frame);
  const by = s.bob;
  px.contact(16, 29, 10, 3);
  legs34(px, PAL.steel, PAL.steel, frame);

  // Steel breastplate + 3/4 pauldron + team tabard
  px.bevelRect(11, 12 + by, 11, 10, PAL.steel);
  px.rect(9, 11 + by, 5, 5, PAL.steel.light);
  px.px(10, 11 + by, PAL.steel.hi);
  px.rect(14, 12 + by, 6, 10, t.base);
  px.rect(14, 12 + by, 4, 2, t.light);
  px.rect(16, 14 + by, 2, 6, teamTrim(team));
  px.rect(11, 20 + by, 11, 2, PAL.timber.deep);

  // Knight sallet helm + sweeping team plume
  px.pxPoly([[10, 3 + by], [14, 0 + by], [18, 2 + by], [15, 5 + by]], t.base);
  px.line(11, 2 + by, 15, 0 + by, t.hi);
  px.rect(11, 4 + by, 10, 8, PAL.steel.base);
  px.rect(11, 4 + by, 7, 3, PAL.steel.light);
  px.rect(12, 4 + by, 4, 1, PAL.steel.hi);
  px.rect(14, 7 + by, 7, 2, PAL.outline);
  px.px(16, 8 + by, PAL.skin.shadow);
  px.px(19, 8 + by, PAL.skin.shadow);

  // Kite shield angled slightly forward
  px.pxPoly([[8, 12 + by], [15, 12 + by], [15, 20 + by], [11, 25 + by], [8, 20 + by]], PAL.steel.shadow);
  px.pxPoly([[9, 13 + by], [14, 13 + by], [14, 19 + by], [11, 23 + by], [9, 19 + by]], t.base);
  px.rect(10, 15 + by, 3, 3, PAL.gold.base);
  px.px(10, 15 + by, PAL.gold.hi);

  // Broadsword: upright idle, slashing horizontally forward on atk!
  if (s.atk) {
    px.rect(20, 15 + by, 11, 2, PAL.steel.hi);
    px.rect(20, 17 + by, 10, 1, PAL.steel.base);
    px.rect(19, 13 + by, 2, 6, PAL.gold.base);
    px.px(31, 16 + by, PAL.steel.hi);
  } else {
    px.line(24, 3 + by, 24, 18 + by, PAL.steel.hi);
    px.line(25, 4 + by, 25, 18 + by, PAL.steel.base);
    px.rect(22, 17 + by, 5, 2, PAL.gold.base);
    px.rect(24, 19 + by, 2, 3, PAL.timber.base);
  }
  px.outlineCrisp();
}

function drawArcher(px: Px, team: number, frame: UnitAnimFrame): void {
  const t = teamRamp(team);
  const s = strideOf(frame);
  const by = s.bob;
  px.contact(16, 29, 9, 3);
  legs34(px, PAL.timber, PAL.timber, frame);

  // Back quiver with feathered arrows
  px.pxPoly([[6, 11 + by], [10, 10 + by], [12, 20 + by], [8, 21 + by]], PAL.timber.base);
  px.px(6, 9 + by, PAL.gold.hi);
  px.px(8, 8 + by, PAL.bone);
  px.px(10, 9 + by, PAL.cloth.hi);

  // Ranger tunic + cloak
  px.bevelRect(11, 12 + by, 10, 10, t);
  px.line(12, 13 + by, 19, 21 + by, PAL.timber.light);
  px.pxPoly([[8, 12 + by], [21, 12 + by], [18, 17 + by], [9, 17 + by]], t.shadow);
  px.line(9, 12 + by, 20, 12 + by, t.light);

  // Ranger hood + face
  head34(px, 12, 7 + by);
  px.pxPoly([[10, 11 + by], [11, 4 + by], [15, 2 + by], [20, 4 + by], [21, 7 + by], [13, 6 + by], [12, 11 + by]], t.shadow);
  px.line(11, 4 + by, 15, 2 + by, t.light);

  // Curved recurve longbow + full draw arrow on atk!
  px.line(22, 4 + by, 27, 10 + by, PAL.timber.base);
  px.line(27, 10 + by, 28, 16 + by, PAL.timber.light);
  px.line(28, 16 + by, 26, 22 + by, PAL.timber.base);
  px.line(26, 22 + by, 21, 27 + by, PAL.timber.shadow);
  const strX = s.atk ? 18 : 22;
  px.line(22, 4 + by, strX, 16 + by, PAL.cloth.hi);
  px.line(strX, 16 + by, 21, 27 + by, PAL.cloth.hi);
  px.line(strX, 16 + by, 30, 16 + by, PAL.wood.light);
  px.pxPoly([[29, 14 + by], [31, 16 + by], [29, 18 + by]], PAL.steel.hi);
  px.outlineCrisp();
}

function drawTemplar(px: Px, team: number, frame: UnitAnimFrame): void {
  const t = teamRamp(team);
  const s = strideOf(frame);
  const by = s.bob;
  px.contact(16, 29, 12, 3.5);
  legs34(px, PAL.steel, PAL.steel, frame);

  // Massive fluted plate torso + pauldrons + tabard
  px.bevelRect(8, 11 + by, 16, 11, PAL.steel);
  px.rect(6, 10 + by, 6, 7, PAL.steel.light);
  px.rect(20, 10 + by, 6, 7, PAL.steel.base);
  px.rect(6, 15 + by, 6, 1, PAL.gold.base);
  px.rect(20, 15 + by, 6, 1, PAL.gold.base);
  px.rect(13, 12 + by, 8, 11, t.base);
  px.rect(16, 13 + by, 2, 8, teamTrim(team));
  px.rect(14, 16 + by, 6, 2, teamTrim(team));

  // Winged great helm
  px.pxPoly([[12, 0 + by], [17, 0 + by], [16, 3 + by], [12, 3 + by]], t.light);
  px.rect(11, 2 + by, 10, 9, PAL.steel.base);
  px.rect(11, 2 + by, 7, 3, PAL.steel.light);
  px.rect(14, 6 + by, 7, 1, PAL.outline);
  px.rect(17, 4 + by, 2, 6, PAL.outline);
  px.rect(13, 5 + by, 8, 1, PAL.gold.base);

  // Tower shield on left
  px.bevelRect(3, 11 + by, 8, 14, PAL.steel);
  px.rect(4, 12 + by, 6, 12, t.base);
  px.rect(6, 14 + by, 2, 8, PAL.gold.base);
  px.rect(5, 17 + by, 4, 2, PAL.gold.light);

  // War greatsword: raised or cleaving down on atk!
  if (s.atk) {
    px.rect(22, 17 + by, 9, 3, PAL.steel.hi);
    px.rect(21, 14 + by, 2, 8, PAL.gold.base);
    px.px(31, 18 + by, PAL.steel.hi);
  } else {
    px.line(26, 1 + by, 26, 19 + by, PAL.steel.hi);
    px.line(27, 2 + by, 27, 19 + by, PAL.steel.base);
    px.rect(24, 18 + by, 6, 2, PAL.gold.base);
  }
  px.outlineCrisp();
}

function drawPriest(px: Px, team: number, frame: UnitAnimFrame): void {
  const t = teamRamp(team);
  const s = strideOf(frame);
  const by = s.bob;
  px.contact(16, 29, 9, 3);
  const sway = frame === 'w1' ? -1 : frame === 'w2' ? 1 : 0;
  px.pxPoly([[10, 12 + by], [21, 12 + by], [24 + sway, 27], [8 + sway, 27]], PAL.cloth.base);
  px.pxPoly([[10, 12 + by], [16, 12 + by], [14 + sway, 27], [8 + sway, 27]], PAL.cloth.light);
  px.rect(9 + sway, 25, 14, 2, PAL.gold.base);
  px.rect(14, 12 + by, 4, 14, t.base);
  px.px(15, 17 + by, PAL.gold.hi);
  head34(px, 12, 6 + by);
  px.rect(11, 4 + by, 10, 3, PAL.cloth.hi);

  const gx = s.atk ? 27 : 25;
  const gy = s.atk ? 5 + by : 7 + by;
  px.line(gx, gy + 1, gx - 1, 27, PAL.timber.base);
  px.glow(gx, gy, s.atk ? 10 : 7, PAL.ember.hi, s.atk ? 0.65 : 0.42);
  px.pxEllipse(gx, gy, 3.5, 3.5, PAL.gold.base);
  px.pxEllipse(gx, gy, 2, 2, PAL.ember.hi);
  px.outlineCrisp();
}

function drawEmbercaller(px: Px, team: number, frame: UnitAnimFrame): void {
  const t = teamRamp(team);
  const s = strideOf(frame);
  const by = s.bob;
  px.contact(16, 29, 9, 3);
  const sway = frame === 'w1' ? -1 : frame === 'w2' ? 1 : 0;
  px.pxPoly([[9, 12 + by], [22, 12 + by], [24 + sway, 27], [7 + sway, 27]], PAL.obsidian.shadow);
  px.pxPoly([[9, 12 + by], [15, 12 + by], [13 + sway, 27], [7 + sway, 27]], PAL.obsidian.base);
  px.rect(8 + sway, 24, 15, 2, PAL.ember.base);
  px.rect(14, 13 + by, 4, 11, t.base);
  px.pxPoly([[10, 12 + by], [11, 5 + by], [16, 1 + by], [21, 5 + by], [22, 12 + by]], PAL.obsidian.base);
  px.rect(13, 6 + by, 7, 5, PAL.shade);
  px.px(15, 8 + by, PAL.ember.hi);
  px.px(18, 8 + by, PAL.ember.hi);

  const gx = s.atk ? 27 : 25;
  const gy = s.atk ? 5 + by : 7 + by;
  px.line(gx, gy + 3, gx - 2, 27, PAL.obsidian.deep);
  px.glow(gx, gy, s.atk ? 11 : 8, PAL.ember.base, s.atk ? 0.72 : 0.5);
  px.pxEllipse(gx, gy, s.atk ? 4.5 : 3.5, s.atk ? 4.5 : 3.5, PAL.ember.base);
  px.pxEllipse(gx, gy - 1, 2, 2, PAL.ember.hi);
  px.outlineCrisp();
}

function drawCatapult(px: Px, team: number, frame: UnitAnimFrame): void {
  const t = teamRamp(team);
  const s = strideOf(frame);
  const by = s.bob;
  px.contact(16, 28, 13, 3.5);
  const wheel = (wx: number, wy: number): void => {
    px.pxEllipse(wx, wy, 5, 5, PAL.timber.deep);
    px.pxEllipse(wx, wy, 4, 4, PAL.timber.base);
    px.pxEllipse(wx, wy, 3, 3, PAL.shade);
    // Rotating spokes across walk frames!
    if (frame === 'w1') {
      px.line(wx - 2, wy - 2, wx + 2, wy + 2, PAL.timber.light);
      px.line(wx + 2, wy - 2, wx - 2, wy + 2, PAL.timber.light);
    } else {
      px.line(wx - 3, wy, wx + 3, wy, PAL.timber.light);
      px.line(wx, wy - 3, wx, wy + 3, PAL.timber.light);
    }
    px.pxEllipse(wx, wy, 1.5, 1.5, PAL.steel.light);
  };
  px.rampRect(4, 16 + by, 24, 5, PAL.timber);
  px.rect(11, 17 + by, 10, 2, t.base);
  px.rect(5, 16 + by, 2, 5, PAL.steel.shadow);
  px.rect(25, 16 + by, 2, 5, PAL.steel.shadow);
  px.pxPoly([[6, 16 + by], [10, 7 + by], [13, 7 + by], [15, 16 + by]], PAL.timber.base);
  px.line(9, 7 + by, 9, 2 + by, PAL.timber.light);
  px.pxPoly([[9, 2 + by], [3, 4 + by], [9, 6 + by]], t.base);

  // Throwing arm snaps upright-forward on atk!
  if (s.atk) {
    px.line(10, 12 + by, 20, 1 + by, PAL.timber.base);
    px.line(10, 11 + by, 20, 0 + by, PAL.timber.light);
    px.pxEllipse(21, 2 + by, 3, 2, PAL.steel.base);
  } else {
    px.line(10, 12 + by, 23, 5 + by, PAL.timber.base);
    px.line(10, 11 + by, 23, 4 + by, PAL.timber.light);
    px.pxEllipse(24, 5 + by, 4, 3, PAL.rock.shadow);
    px.pxEllipse(24, 4 + by, 3, 2, PAL.rock.light);
  }
  wheel(9, 24);
  wheel(23, 24);
  px.outlineCrisp();
}

function drawHero(px: Px, team: number, frame: UnitAnimFrame): void {
  const t = teamRamp(team);
  const s = strideOf(frame);
  const by = s.bob;
  const sway = frame === 'w1' ? -2 : frame === 'w2' ? 2 : 0;
  px.contact(16, 29, 11, 3.5);
  px.pxPoly([[5 + sway, 27], [10, 10 + by], [22, 10 + by], [25 + sway, 27], [16, 25]], t.shadow);
  px.pxPoly([[6 + sway, 26], [10, 10 + by], [16, 10 + by], [13 + sway, 26]], t.base);
  legs34(px, PAL.steel, PAL.steel, frame);
  px.bevelRect(10, 11 + by, 12, 11, PAL.steel);
  px.rect(12, 12 + by, 8, 10, t.base);
  px.rect(14, 18 + by, 4, 3, PAL.gold.light);
  head34(px, 12, 5 + by);
  px.rect(11, 4 + by, 10, 2, PAL.gold.base);
  px.pxPoly([[11, 4 + by], [9, 1 + by], [13, 3 + by]], PAL.gold.light);
  px.pxPoly([[21, 4 + by], [23, 1 + by], [19, 3 + by]], PAL.gold.light);

  if (s.atk) {
    px.glow(27, 15 + by, 9, PAL.moon.light, 0.55);
    px.rect(20, 14 + by, 11, 2, PAL.moon.hi);
    px.rect(20, 16 + by, 10, 1, PAL.steel.base);
  } else {
    px.glow(26, 10 + by, 7, PAL.moon.light, 0.35);
    px.line(25, 1 + by, 25, 18 + by, PAL.moon.hi);
    px.line(26, 1 + by, 26, 18 + by, PAL.steel.hi);
    px.rect(23, 18 + by, 6, 2, PAL.gold.base);
  }
  px.outlineCrisp();
}

function drawNightShade(px: Px, team: number, frame: UnitAnimFrame): void {
  const t = teamRamp(team);
  const floatY = frame === 'w1' ? -2 : frame === 'w2' ? 0 : frame === 'atk' ? -1 : -1;
  const sway = frame === 'w1' ? -2 : frame === 'w2' ? 2 : 0;
  px.contact(16, 29, 9, 2.5);
  px.glow(16, 24 + floatY, 9, PAL.moon.base, 0.3);
  px.pxPoly([
    [6 + sway, 26 + floatY], [9, 12 + floatY], [16, 4 + floatY], [22, 12 + floatY],
    [25 + sway, 25 + floatY], [20, 23 + floatY], [17, 27 + floatY], [13, 23 + floatY], [9, 27 + floatY]
  ], PAL.obsidian.deep);
  px.pxPoly([[8 + sway, 24 + floatY], [10, 12 + floatY], [16, 6 + floatY], [16, 22 + floatY]], PAL.obsidian.shadow);
  px.rect(10, 17 + floatY, 12, 3, t.base);
  px.pxPoly([[10, 12 + floatY], [11, 5 + floatY], [17, 2 + floatY], [22, 6 + floatY], [21, 12 + floatY]], PAL.obsidian.shadow);
  px.rect(13, 7 + floatY, 7, 5, PAL.shade);
  px.px(15, 9 + floatY, PAL.moon.hi);
  px.px(19, 9 + floatY, PAL.moon.hi);
  // Twin moon-daggers slash forward on atk
  if (frame === 'atk') {
    px.line(21, 15 + floatY, 31, 12 + floatY, PAL.moon.hi);
    px.line(21, 18 + floatY, 30, 20 + floatY, PAL.moon.light);
  } else {
    px.line(4, 17 + floatY, 10, 14 + floatY, PAL.moon.light);
    px.line(28, 14 + floatY, 22, 17 + floatY, PAL.moon.hi);
  }
  px.outlineCrisp();
}

function drawMoonsinger(px: Px, team: number, frame: UnitAnimFrame): void {
  const t = teamRamp(team);
  const s = strideOf(frame);
  const by = s.bob;
  const sway = frame === 'w1' ? -1 : frame === 'w2' ? 1 : 0;
  px.contact(16, 29, 9, 3);
  px.pxPoly([[10, 12 + by], [21, 12 + by], [24 + sway, 27], [7 + sway, 27]], PAL.moon.base);
  px.pxPoly([[10, 12 + by], [16, 12 + by], [14 + sway, 27], [7 + sway, 27]], PAL.moon.light);
  px.rect(8 + sway, 23, 15, 4, t.base);
  px.rect(14, 12 + by, 4, 11, PAL.cloth.hi);
  head34(px, 12, 6 + by);
  px.rect(11, 4 + by, 10, 3, PAL.obsidian.light);
  px.rect(12, 4 + by, 8, 1, PAL.moon.hi);
  const gx = s.atk ? 27 : 25;
  px.line(gx, 9 + by, gx, 27, PAL.timber.light);
  px.glow(gx, 6 + by, s.atk ? 10 : 8, PAL.moon.base, s.atk ? 0.65 : 0.45);
  px.crescent(gx, 6 + by, 5, 3.8, 2.5, -0.5, PAL.moon.base, PAL.moon.hi);
  px.outlineCrisp();
}

function drawDreadbrute(px: Px, team: number, frame: UnitAnimFrame): void {
  const t = teamRamp(team);
  const s = strideOf(frame);
  const by = s.bob;
  px.contact(16, 29, 13, 4);
  px.pxEllipse(16, 18 + by, 11, 9, PAL.obsidian.deep);
  px.pxEllipse(15, 16 + by, 10, 8, PAL.obsidian.shadow);
  px.pxEllipse(14, 13 + by, 8, 6, PAL.obsidian.base);
  // Spiked bone pauldrons (muted bone so silhouette stays menacing)
  px.pxPoly([[3, 14 + by], [7, 8 + by], [12, 12 + by], [9, 17 + by]], PAL.cloth.base);
  px.pxPoly([[21, 12 + by], [25, 7 + by], [29, 14 + by], [24, 17 + by]], PAL.cloth.base);
  px.line(12, 13 + by, 16, 17 + by, PAL.moon.base);
  px.line(19, 13 + by, 16, 17 + by, PAL.moon.hi);
  px.rect(12, 5 + by, 9, 7, PAL.obsidian.deep);
  px.pxPoly([[12, 6 + by], [9, 2 + by], [13, 4 + by]], PAL.bone);
  px.pxPoly([[21, 6 + by], [24, 2 + by], [20, 4 + by]], PAL.bone);
  px.px(15, 8 + by, PAL.moon.hi);
  px.px(19, 8 + by, PAL.moon.hi);
  px.rect(9, 20 + by, 14, 4, t.base);
  // Massive smashing claws swing forward on atk
  const fx = s.atk ? 26 : 23;
  px.rect(4, 19 + by, 5, 7, PAL.obsidian.shadow);
  px.rect(fx, 18 + by, 5, 7, PAL.obsidian.shadow);
  px.px(fx + 2, 25 + by, PAL.bone);
  px.px(fx + 4, 24 + by, PAL.bone);
  px.rect(10 + s.lLeg, 26, 5, 3, PAL.obsidian.deep);
  px.rect(17 + s.rLeg, 26, 5, 3, PAL.obsidian.deep);
  px.outlineCrisp();
}

function drawMoonmender(px: Px, team: number, frame: UnitAnimFrame): void {
  const t = teamRamp(team);
  const s = strideOf(frame);
  const by = s.bob;
  const sway = frame === 'w1' ? -1 : frame === 'w2' ? 1 : 0;
  px.contact(16, 29, 9, 3);
  px.pxPoly([[9, 12 + by], [22, 12 + by], [24 + sway, 27], [7 + sway, 27]], PAL.obsidian.shadow);
  px.pxPoly([[9, 12 + by], [16, 12 + by], [13 + sway, 27], [7 + sway, 27]], PAL.obsidian.base);
  px.rect(8 + sway, 24, 15, 3, t.base);
  px.crescent(16, 18 + by, 4, 3, 2, -0.5, PAL.moon.base, PAL.moon.hi);
  px.pxPoly([[10, 12 + by], [11, 5 + by], [16, 2 + by], [21, 5 + by], [22, 12 + by]], PAL.obsidian.base);
  px.rect(13, 7 + by, 7, 5, PAL.shade);
  px.px(15, 9 + by, PAL.moon.hi);
  px.px(19, 9 + by, PAL.moon.hi);
  const r = s.atk ? 8 : 6;
  px.glow(8, 17 + by, r, PAL.moon.light, 0.5);
  px.glow(24, 17 + by, r, PAL.moon.light, 0.5);
  px.pxEllipse(8, 17 + by, 2.5, 2, PAL.moon.hi);
  px.pxEllipse(24, 17 + by, 2.5, 2, PAL.moon.hi);
  px.outlineCrisp();
}

function drawHexmother(px: Px, team: number, frame: UnitAnimFrame): void {
  const t = teamRamp(team);
  const floatY = frame === 'w1' ? -2 : frame === 'w2' ? 0 : -1;
  const sway = frame === 'w1' ? -2 : frame === 'w2' ? 2 : 0;
  px.contact(16, 29, 11, 3.5);
  px.pxPoly([[5 + sway, 27 + floatY], [9, 10 + floatY], [16, 3 + floatY], [22, 10 + floatY], [26 + sway, 27 + floatY]], PAL.obsidian.deep);
  px.pxPoly([[7 + sway, 25 + floatY], [10, 11 + floatY], [16, 5 + floatY], [16, 25 + floatY]], PAL.obsidian.shadow);
  px.rect(11, 18 + floatY, 10, 4, t.base);
  px.rect(14, 12 + floatY, 4, 14, t.shadow);
  px.pxPoly([[11, 6 + floatY], [8, 1 + floatY], [13, 4 + floatY]], PAL.moon.base);
  px.pxPoly([[21, 6 + floatY], [24, 1 + floatY], [19, 4 + floatY]], PAL.moon.base);
  px.rect(11, 5 + floatY, 10, 2, t.base);
  px.rect(13, 7 + floatY, 7, 5, PAL.shade);
  px.px(15, 9 + floatY, PAL.moon.hi);
  px.px(19, 9 + floatY, PAL.moon.hi);
  const orbX = frame === 'atk' ? 27 : 26;
  const orbY = frame === 'atk' ? 10 + floatY : 13 + floatY;
  px.glow(orbX, orbY, frame === 'atk' ? 11 : 8, PAL.moon.base, 0.65);
  px.pxEllipse(orbX, orbY, 4, 4, PAL.moon.base);
  px.pxEllipse(orbX - 1, orbY - 1, 2, 2, PAL.moon.hi);
  px.line(6, 7 + floatY, 7, 25 + floatY, PAL.obsidian.base);
  px.px(6, 6 + floatY, PAL.moon.hi);
  px.outlineCrisp();
}

export const UNIT_DRAWERS: Record<string, (px: Px, team: number, frame: UnitAnimFrame) => void> = {
  worker: drawWorker,
  guard: drawGuard,
  archer: drawArcher,
  nightshade: drawNightShade,
  warden: drawHero,
  templar: drawTemplar,
  priest: drawPriest,
  embercaller: drawEmbercaller,
  catapult: drawCatapult,
  moonsinger: drawMoonsinger,
  dreadbrute: drawDreadbrute,
  hexmother: drawHexmother,
  moonmender: drawMoonmender
};

export function drawUnit(px: Px, typeId: string, team: number, frame: UnitAnimFrame = 'idle'): void {
  UNIT_DRAWERS[typeId](px, team, frame);
}