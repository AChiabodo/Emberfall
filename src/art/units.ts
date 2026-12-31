// ============================================================
// Unit sprites, authored at native 32x32 art pixels (baked 1:1).
// Classic WC2 pixel-art craft: crisp warm-plum outer silhouettes,
// top-left key lighting, multi-step material ramps, unmistakable
// weapon/helm/robe silhouettes, expressive faces, soft contact
// shadows and bold team-colour cloth/armour blocks.
// ============================================================
import { Px } from './pixel';
import { PAL, teamRamp, teamTrim, type Ramp } from './palette';

/** Shared sturdy boots + greaves/trousers at 32x32 scale */
function legs(px: Px, legRamp: Ramp, bootRamp: Ramp = PAL.timber): void {
  px.rect(11, 22, 4, 5, legRamp.shadow);
  px.rect(11, 22, 2, 4, legRamp.base);
  px.rect(17, 22, 4, 5, legRamp.shadow);
  px.rect(17, 22, 2, 4, legRamp.base);
  // Boots with lit toe cap
  px.rect(10, 26, 6, 3, bootRamp.deep);
  px.rect(10, 26, 5, 2, bootRamp.shadow);
  px.rect(10, 26, 3, 1, bootRamp.light);
  px.rect(16, 26, 6, 3, bootRamp.deep);
  px.rect(17, 26, 5, 2, bootRamp.shadow);
  px.rect(18, 26, 3, 1, bootRamp.light);
}

/** Shared expressive 3/4 face block */
function face(px: Px, x: number, y: number, w = 8, h = 6): void {
  px.rect(x, y, w, h, PAL.skin.base);
  px.rect(x, y, w, 1, PAL.skin.light);
  px.rect(x, y + h - 1, w, 1, PAL.skin.shadow);
  px.rect(x + w - 2, y + 1, 2, h - 1, PAL.skin.shadow);
  // Expressive eyes
  px.px(x + 2, y + 2, PAL.timber.deep);
  px.px(x + 2, y + 3, PAL.outline);
  px.px(x + 5, y + 2, PAL.timber.deep);
  px.px(x + 5, y + 3, PAL.outline);
  // Highlight on cheek/nose
  px.px(x + 1, y + 3, PAL.skin.hi);
}

function drawWorker(px: Px, team: number): void {
  const t = teamRamp(team);
  px.contact(16, 29, 10, 3);
  legs(px, PAL.timber, PAL.timber);

  // Canvas & leather mining backpack behind torso
  px.bevelRect(5, 12, 6, 10, PAL.wood);
  px.rect(5, 11, 6, 2, PAL.timber.light);
  px.rect(6, 15, 4, 1, PAL.timber.deep);
  // Rolled bedroll atop pack
  px.rect(4, 9, 7, 3, PAL.cloth.base);
  px.rect(4, 9, 7, 1, PAL.cloth.hi);
  px.rect(6, 9, 1, 3, PAL.timber.shadow);
  px.rect(9, 9, 1, 3, PAL.timber.shadow);
  // Tiny gold glint peeking out of the pack
  px.px(6, 13, PAL.gold.hi);
  px.px(7, 14, PAL.gold.base);

  // Sturdy belted tunic + leather apron
  px.bevelRect(10, 12, 12, 10, t);
  px.rect(12, 15, 8, 7, PAL.timber.base);
  px.rect(12, 15, 8, 1, PAL.timber.light);
  px.rect(10, 19, 12, 2, PAL.timber.deep);
  px.rect(14, 19, 4, 2, PAL.gold.base);
  px.px(15, 19, PAL.gold.hi);
  // Shoulder straps
  px.line(11, 12, 12, 15, PAL.timber.light);
  px.line(20, 12, 19, 15, PAL.timber.light);

  // Front arm holding pickaxe handle
  px.rect(20, 14, 4, 4, t.base);
  px.rect(20, 14, 3, 1, t.light);
  px.rect(22, 16, 3, 3, PAL.skin.base);
  px.px(22, 16, PAL.skin.hi);

  // Head + worker's cloth cap with brim
  face(px, 12, 7, 8, 5);
  px.poly([[11, 7], [13, 3], [19, 3], [21, 7]], t.base);
  px.rect(13, 3, 6, 2, t.light);
  px.rect(10, 6, 12, 2, t.shadow);
  px.rect(11, 6, 9, 1, t.light);

  // Heavy angled pickaxe: hickory haft, iron collar, curved steel head
  px.line(23, 22, 25, 7, PAL.timber.base);
  px.line(22, 22, 24, 7, PAL.timber.light);
  px.rect(23, 6, 4, 3, PAL.steel.shadow);
  px.poly([[19, 8], [24, 5], [29, 7], [28, 9], [24, 7], [20, 10]], PAL.steel.base);
  px.line(20, 7, 24, 5, PAL.steel.hi);
  px.line(25, 5, 29, 7, PAL.steel.light);
  px.px(29, 8, PAL.steel.hi);
  px.px(19, 9, PAL.steel.light);
  px.outline();
}

function drawGuard(px: Px, team: number): void {
  const t = teamRamp(team);
  px.contact(16, 29, 10, 3);
  legs(px, PAL.steel, PAL.steel);

  // Raised broadsword on left side (behind shoulder)
  px.line(6, 5, 6, 17, PAL.steel.hi);
  px.line(7, 4, 7, 17, PAL.steel.base);
  px.line(8, 5, 8, 17, PAL.steel.shadow);
  px.px(7, 3, PAL.steel.hi);
  // Gilded crossguard & grip
  px.rect(4, 17, 6, 2, PAL.gold.base);
  px.rect(4, 17, 4, 1, PAL.gold.hi);
  px.rect(6, 19, 2, 4, PAL.timber.base);
  px.px(6, 22, PAL.gold.base);
  // Sword hand in steel gauntlet
  px.rect(5, 18, 4, 3, PAL.steel.base);
  px.px(5, 18, PAL.steel.hi);

  // Steel breastplate + team tabard with bone trim
  px.bevelRect(10, 12, 12, 10, PAL.steel);
  px.rect(8, 12, 4, 5, PAL.steel.light);
  px.px(8, 12, PAL.steel.hi);
  px.rect(20, 12, 4, 5, PAL.steel.shadow);
  px.rect(13, 12, 6, 10, t.base);
  px.rect(13, 12, 6, 2, t.light);
  px.rect(15, 14, 2, 6, teamTrim(team));
  px.rect(10, 20, 12, 2, PAL.timber.deep);
  px.rect(15, 20, 2, 2, PAL.gold.light);

  // Domed knight helm with visor slit & team crest plume
  px.poly([[14, 1], [19, 1], [18, 4], [14, 4]], t.base);
  px.line(14, 1, 18, 1, t.hi);
  px.px(19, 2, t.light);
  px.rect(11, 4, 10, 8, PAL.steel.base);
  px.rect(11, 4, 8, 3, PAL.steel.light);
  px.rect(12, 4, 4, 1, PAL.steel.hi);
  px.rect(19, 5, 2, 7, PAL.steel.shadow);
  // Visor slit
  px.rect(12, 7, 8, 2, PAL.outline);
  px.px(14, 8, PAL.skin.shadow);
  px.px(17, 8, PAL.skin.shadow);
  // Chin guard bevel
  px.line(12, 10, 19, 10, PAL.steel.light);

  // Heraldic kite shield with steel rim, team face & gold boss
  px.poly([[20, 12], [28, 12], [28, 19], [24, 25], [20, 19]], PAL.steel.shadow);
  px.poly([[21, 13], [27, 13], [27, 18], [24, 23], [21, 18]], t.base);
  px.poly([[21, 13], [24, 13], [24, 22], [21, 18]], t.light);
  px.rect(23, 15, 3, 3, PAL.gold.base);
  px.px(23, 15, PAL.gold.hi);
  px.rect(22, 20, 4, 1, teamTrim(team));
  px.outline();
}

function drawArcher(px: Px, team: number): void {
  const t = teamRamp(team);
  px.contact(16, 29, 9, 3);
  legs(px, PAL.timber, PAL.timber);

  // Quiver slung over left shoulder with feathered arrows
  px.poly([[5, 11], [9, 10], [11, 20], [7, 21]], PAL.timber.base);
  px.line(5, 11, 7, 21, PAL.timber.shadow);
  px.px(5, 9, PAL.gold.hi);
  px.px(7, 8, PAL.bone);
  px.px(9, 9, PAL.cloth.hi);
  px.px(6, 10, PAL.cloth.base);
  px.px(8, 10, PAL.gold.light);

  // Tunic + forest ranger cloak folds + diagonal leather strap
  px.bevelRect(10, 12, 11, 10, t);
  px.line(11, 13, 19, 21, PAL.timber.light);
  px.line(10, 13, 18, 21, PAL.timber.shadow);
  px.rect(10, 20, 11, 2, PAL.timber.deep);
  px.px(15, 20, PAL.gold.base);
  // Cloak mantle over shoulders
  px.poly([[8, 12], [22, 12], [20, 16], [10, 16]], t.shadow);
  px.line(9, 12, 21, 12, t.light);
  px.px(15, 13, PAL.gold.base);

  // Pointed ranger hood + face peeking out
  face(px, 12, 7, 7, 5);
  px.poly([[10, 11], [11, 4], [15, 2], [20, 4], [21, 11], [19, 11], [19, 6], [12, 6], [12, 11]], t.shadow);
  px.line(11, 4, 15, 2, t.light);
  px.line(15, 2, 19, 4, t.base);
  px.px(13, 3, t.hi);

  // Large curved recurve longbow + taut bowstring + nocked arrow
  px.line(23, 4, 27, 10, PAL.timber.base);
  px.line(27, 10, 28, 16, PAL.timber.light);
  px.line(28, 16, 26, 22, PAL.timber.base);
  px.line(26, 22, 22, 27, PAL.timber.shadow);
  px.line(22, 4, 22, 27, PAL.cloth.hi);
  // Drawing arm & leather bracer
  px.rect(18, 15, 6, 3, t.base);
  px.rect(20, 15, 3, 3, PAL.timber.base);
  px.rect(23, 15, 2, 3, PAL.skin.base);
  // Nocked arrow pointing right
  px.line(18, 16, 29, 16, PAL.wood.light);
  px.poly([[29, 14], [31, 16], [29, 18]], PAL.steel.hi);
  px.px(17, 15, PAL.bone);
  px.px(17, 17, PAL.bone);
  px.outline();
}

function drawTemplar(px: Px, team: number): void {
  const t = teamRamp(team);
  px.contact(16, 29, 12, 3.5);
  legs(px, PAL.steel, PAL.steel);

  // Towering great broadsword held upright
  px.line(26, 2, 26, 19, PAL.steel.hi);
  px.line(27, 2, 27, 19, PAL.steel.base);
  px.line(28, 3, 28, 19, PAL.steel.shadow);
  px.px(27, 1, PAL.steel.hi);
  px.rect(24, 19, 6, 2, PAL.gold.base);
  px.rect(24, 19, 4, 1, PAL.gold.hi);
  px.rect(26, 21, 2, 4, PAL.timber.deep);

  // Massive fluted plate torso + huge layered pauldrons
  px.bevelRect(8, 11, 16, 11, PAL.steel);
  px.rect(6, 10, 6, 7, PAL.steel.light);
  px.rect(6, 10, 5, 2, PAL.steel.hi);
  px.rect(20, 10, 6, 7, PAL.steel.base);
  px.rect(20, 10, 5, 2, PAL.steel.light);
  // Gold pauldron trim
  px.rect(6, 15, 6, 1, PAL.gold.base);
  px.rect(20, 15, 6, 1, PAL.gold.base);
  // Tabard with crusader emblem
  px.rect(12, 12, 8, 11, t.base);
  px.rect(12, 12, 8, 2, t.light);
  px.rect(15, 13, 2, 8, teamTrim(team));
  px.rect(13, 16, 6, 2, teamTrim(team));
  px.rect(15, 16, 2, 2, PAL.gold.hi);

  // Great helm with vertical cross visor & flowing crest
  px.poly([[14, 0], [18, 0], [17, 3], [14, 3]], t.light);
  px.px(14, 0, t.hi);
  px.rect(11, 2, 10, 9, PAL.steel.base);
  px.rect(11, 2, 7, 3, PAL.steel.light);
  px.rect(11, 2, 4, 1, PAL.steel.hi);
  px.rect(19, 3, 2, 8, PAL.steel.shadow);
  px.rect(12, 6, 8, 1, PAL.outline);
  px.rect(15, 4, 2, 6, PAL.outline);
  px.rect(12, 5, 8, 1, PAL.gold.base);

  // Huge iron-rimmed tower shield protecting left flank
  px.bevelRect(2, 11, 8, 14, PAL.steel);
  px.rect(3, 12, 6, 12, t.base);
  px.rect(3, 12, 3, 12, t.light);
  px.rect(5, 14, 2, 8, PAL.gold.base);
  px.rect(4, 17, 4, 2, PAL.gold.light);
  px.px(5, 17, PAL.gold.hi);
  px.outline();
}

function drawPriest(px: Px, team: number): void {
  const t = teamRamp(team);
  px.contact(16, 29, 9, 3);

  // Flowing ceremonial ivory robe with team stole & gold hem
  px.poly([[10, 12], [22, 12], [24, 27], [8, 27]], PAL.cloth.base);
  px.poly([[10, 12], [16, 12], [14, 27], [8, 27]], PAL.cloth.light);
  px.rect(9, 25, 14, 2, PAL.gold.base);
  px.rect(9, 25, 10, 1, PAL.gold.hi);
  // Team embroidered stole down centre
  px.rect(14, 12, 4, 14, t.base);
  px.rect(14, 12, 2, 14, t.light);
  px.px(15, 16, PAL.gold.hi);
  px.px(16, 17, PAL.gold.base);
  px.px(15, 21, PAL.gold.hi);
  // Gilded shoulder mantle
  px.poly([[8, 12], [24, 12], [22, 16], [10, 16]], PAL.cloth.hi);
  px.line(9, 15, 23, 15, PAL.gold.base);

  // Head + bright ivory coif/hood halo
  face(px, 12, 6, 8, 6);
  px.rect(11, 4, 10, 3, PAL.cloth.hi);
  px.rect(11, 4, 10, 1, PAL.bone);
  px.px(11, 7, PAL.cloth.base);
  px.px(20, 7, PAL.cloth.shadow);

  // Raised censer staff radiating warm ember healing light
  px.line(25, 8, 25, 27, PAL.timber.base);
  px.line(24, 8, 24, 27, PAL.timber.light);
  px.glow(25, 7, 7, PAL.ember.hi, 0.42);
  px.ellipse(25, 7, 3.5, 3.5, PAL.gold.base);
  px.ellipse(25, 7, 2.2, 2.2, PAL.ember.base);
  px.px(25, 6, PAL.ember.hi);
  px.px(24, 5, PAL.gold.hi);
  // Open casting hand
  px.rect(9, 17, 3, 3, PAL.skin.base);
  px.glow(10, 18, 4, PAL.gold.hi, 0.3);
  px.outline();
}

function drawEmbercaller(px: Px, team: number): void {
  const t = teamRamp(team);
  px.contact(16, 29, 9, 3);

  // Charred volcanic vestments with blazing ember hem
  px.poly([[9, 12], [22, 12], [24, 27], [7, 27]], PAL.obsidian.shadow);
  px.poly([[9, 12], [15, 12], [13, 27], [7, 27]], PAL.obsidian.base);
  px.rect(8, 25, 15, 2, t.base);
  px.rect(8, 24, 15, 1, PAL.ember.base);
  // Rune sash
  px.rect(13, 13, 5, 11, t.shadow);
  px.px(15, 15, PAL.ember.hi);
  px.px(15, 19, PAL.ember.light);

  // Peaked ember hood concealing glowing golden eyes
  px.poly([[10, 12], [11, 5], [16, 1], [21, 5], [22, 12]], PAL.obsidian.base);
  px.line(11, 5, 16, 1, PAL.obsidian.hi);
  px.rect(12, 6, 8, 5, PAL.shade);
  px.px(13, 8, PAL.ember.hi);
  px.px(14, 8, PAL.ember.light);
  px.px(17, 8, PAL.ember.hi);
  px.px(18, 8, PAL.ember.light);
  // Gold embroidered hood rim
  px.line(11, 11, 21, 11, PAL.ember.base);

  // Gnarled obsidian staff cradling a roaring flame orb
  px.line(25, 10, 24, 27, PAL.obsidian.deep);
  px.line(24, 10, 23, 27, PAL.obsidian.base);
  px.glow(25, 7, 8, PAL.ember.base, 0.5);
  px.ellipse(25, 7, 4, 4, PAL.ember.shadow);
  px.ellipse(25, 7, 3, 3, PAL.ember.base);
  px.ellipse(25, 6, 2, 2, PAL.ember.light);
  px.px(25, 5, PAL.ember.hi);
  px.px(23, 3, PAL.ember.hi);
  px.px(27, 4, PAL.ember.light);
  px.outline();
}

function drawCatapult(px: Px, team: number): void {
  const t = teamRamp(team);
  px.contact(16, 28, 13, 3.5);

  // Heavy iron-rimmed spoked wheels (rear + front)
  const wheel = (wx: number, wy: number): void => {
    px.ellipse(wx, wy, 5, 5, PAL.timber.deep);
    px.ellipse(wx, wy, 4, 4, PAL.timber.base);
    px.ellipse(wx, wy, 3, 3, PAL.shade);
    // Spokes
    px.line(wx - 3, wy, wx + 3, wy, PAL.timber.light);
    px.line(wx, wy - 3, wx, wy + 3, PAL.timber.light);
    // Iron hub & rim highlights
    px.ellipse(wx, wy, 1.5, 1.5, PAL.steel.light);
    px.px(wx - 2, wy - 4, PAL.steel.hi);
    px.px(wx + 2, wy - 4, PAL.steel.light);
  };

  // Mortised timber chassis beam with iron brackets
  px.rampRect(4, 16, 24, 5, PAL.timber);
  px.rect(4, 20, 24, 1, PAL.timber.deep);
  // Team battle stripe along chassis
  px.rect(11, 17, 10, 2, t.base);
  px.rect(11, 17, 10, 1, t.light);
  // Iron corner straps & rivets
  px.rect(5, 16, 2, 5, PAL.steel.shadow);
  px.rect(25, 16, 2, 5, PAL.steel.shadow);
  px.px(5, 17, PAL.steel.hi);
  px.px(25, 17, PAL.steel.hi);

  // Rear A-frame torsion tower + battle pennant
  px.poly([[6, 16], [10, 7], [13, 7], [15, 16], [12, 16], [11, 10], [9, 16]], PAL.timber.base);
  px.line(6, 16, 10, 7, PAL.timber.light);
  // Coiled torsion rope drum
  px.rect(9, 14, 5, 3, PAL.cloth.base);
  px.rect(9, 14, 5, 1, PAL.cloth.hi);
  // Pennant fluttering behind
  px.line(9, 7, 9, 2, PAL.timber.light);
  px.poly([[9, 2], [3, 4], [9, 6]], t.base);
  px.line(9, 2, 4, 4, t.light);

  // Angled heavy throwing arm + sling cradling a mossy boulder
  px.line(10, 12, 23, 5, PAL.timber.deep);
  px.line(10, 11, 23, 4, PAL.timber.base);
  px.line(10, 10, 23, 3, PAL.timber.light);
  px.line(16, 7, 15, 15, PAL.cloth.base);
  // Iron scoop cup holding bound stone
  px.ellipse(24, 5, 4, 3, PAL.rock.shadow);
  px.ellipse(24, 4, 3, 2, PAL.rock.base);
  px.px(23, 3, PAL.rock.hi);
  px.rect(21, 6, 6, 2, PAL.steel.base);

  wheel(9, 24);
  wheel(23, 24);
  px.outline();
}

function drawHero(px: Px, team: number): void {
  const t = teamRamp(team);
  px.contact(16, 29, 11, 3.5);

  // Sweeping heroic cape billowing behind
  px.poly([[5, 27], [10, 10], [22, 10], [26, 27], [21, 25], [16, 27], [11, 25]], t.shadow);
  px.poly([[6, 26], [10, 10], [16, 10], [13, 26]], t.base);
  px.line(7, 25, 11, 11, t.light);
  legs(px, PAL.steel, PAL.steel);

  // Gleaming sculpted hero plate + golden sash
  px.bevelRect(10, 11, 12, 11, PAL.steel);
  px.rect(7, 11, 5, 5, PAL.steel.light);
  px.rect(20, 11, 5, 5, PAL.steel.base);
  px.rect(12, 12, 8, 10, t.base);
  px.rect(12, 12, 4, 10, t.light);
  px.rect(10, 19, 12, 2, PAL.gold.base);
  px.rect(14, 18, 4, 3, PAL.gold.light);
  px.px(15, 19, PAL.moon.hi);

  // Determined face + golden horned/laurel crown circlet
  face(px, 12, 5, 8, 6);
  px.rect(11, 4, 10, 2, PAL.gold.base);
  px.rect(11, 4, 10, 1, PAL.gold.hi);
  px.poly([[11, 4], [9, 1], [13, 3]], PAL.gold.light);
  px.poly([[21, 4], [23, 1], [19, 3]], PAL.gold.light);
  px.px(16, 2, PAL.moon.hi);

  // Glowing rune-etched Twilight greatsword
  px.glow(26, 11, 8, PAL.moon.light, 0.35);
  px.line(25, 1, 25, 18, PAL.moon.hi);
  px.line(26, 1, 26, 18, PAL.steel.hi);
  px.line(27, 2, 27, 18, PAL.steel.base);
  px.px(26, 0, PAL.moon.hi);
  px.rect(23, 18, 6, 2, PAL.gold.base);
  px.rect(23, 18, 5, 1, PAL.gold.hi);
  px.rect(25, 20, 2, 4, PAL.timber.deep);
  px.outline();
}

function drawNightShade(px: Px, team: number): void {
  const t = teamRamp(team);
  px.contact(16, 29, 9, 2.5);

  // Swirling nocturnal shadow smoke at tattered hem
  px.glow(16, 25, 9, PAL.moon.base, 0.25);

  // Fluttering tattered dark cloak & agile assassin stance
  px.poly([[6, 27], [9, 12], [16, 5], [22, 12], [25, 26], [21, 24], [18, 28], [14, 24], [10, 28]], PAL.obsidian.deep);
  px.poly([[8, 24], [10, 12], [16, 6], [16, 23]], PAL.obsidian.shadow);
  px.line(9, 13, 15, 6, PAL.obsidian.light);
  // Team crimson/accent sash & scarf
  px.rect(10, 18, 12, 3, t.base);
  px.rect(10, 18, 10, 1, t.light);
  px.poly([[11, 18], [8, 24], [12, 22]], t.shadow);
  px.px(16, 19, teamTrim(team));

  // Crescent-peaked hood concealing void face & blazing cyan eyes
  px.poly([[10, 12], [11, 5], [17, 2], [22, 6], [21, 12]], PAL.obsidian.shadow);
  px.line(11, 5, 17, 2, PAL.obsidian.hi);
  px.rect(12, 7, 8, 5, PAL.shade);
  px.glow(16, 9, 5, PAL.moon.base, 0.45);
  px.px(14, 9, PAL.moon.hi);
  px.px(15, 9, PAL.moon.light);
  px.px(18, 9, PAL.moon.hi);
  px.px(19, 9, PAL.moon.light);

  // Twin curved moon-daggers dripping cyan mist
  px.line(4, 17, 10, 14, PAL.steel.light);
  px.line(5, 18, 10, 15, PAL.moon.light);
  px.px(4, 17, PAL.moon.hi);
  px.line(28, 15, 22, 18, PAL.steel.light);
  px.line(28, 14, 22, 17, PAL.moon.hi);
  px.px(28, 14, PAL.moon.hi);
  px.px(25, 19, PAL.moon.base);
  px.outline();
}

function drawMoonsinger(px: Px, team: number): void {
  const t = teamRamp(team);
  px.contact(16, 29, 9, 3);

  // Flowing silver-moon robes with layered starlight hem
  px.poly([[10, 12], [21, 12], [24, 27], [7, 27]], PAL.moon.base);
  px.poly([[10, 12], [16, 12], [14, 27], [7, 27]], PAL.moon.light);
  px.rect(8, 23, 15, 4, t.base);
  px.rect(8, 23, 12, 1, t.light);
  px.rect(9, 26, 13, 1, PAL.cloth.hi);
  // Starlight stole
  px.rect(14, 12, 4, 11, PAL.cloth.hi);
  px.px(15, 15, PAL.moon.hi);
  px.px(16, 19, PAL.moon.base);

  // Serene face + silver lunar circlet & braided hair
  face(px, 12, 6, 8, 6);
  px.rect(11, 4, 10, 3, PAL.obsidian.light);
  px.rect(12, 4, 8, 1, PAL.moon.hi);
  px.rect(10, 7, 2, 6, PAL.obsidian.base);
  px.rect(20, 7, 2, 6, PAL.obsidian.base);
  px.px(16, 3, PAL.moon.hi);

  // Tall ornate crescent-moon staff humming with pale cyan light
  px.line(25, 9, 25, 27, PAL.timber.shadow);
  px.line(24, 9, 24, 27, PAL.timber.light);
  px.glow(25, 6, 8, PAL.moon.base, 0.45);
  px.crescent(25, 6, 5, 3.8, 2.5, -0.5, PAL.moon.base, PAL.moon.hi);
  px.px(22, 4, PAL.moon.hi);
  px.px(21, 7, PAL.moon.hi);
  px.outline();
}

function drawDreadbrute(px: Px, team: number): void {
  const t = teamRamp(team);
  px.contact(16, 29, 13, 4);

  // Massive hunched stone-hide body & muscular arms
  px.ellipse(16, 18, 11, 9, PAL.obsidian.deep);
  px.ellipse(15, 16, 10, 8, PAL.obsidian.shadow);
  px.ellipse(14, 13, 8, 6, PAL.obsidian.base);
  px.ellipse(12, 11, 4, 3, PAL.obsidian.light);
  // Asymmetrical spiked bone pauldrons
  px.poly([[3, 14], [7, 8], [12, 12], [9, 17]], PAL.bone);
  px.poly([[3, 14], [5, 7], [7, 11]], PAL.cloth.hi);
  px.poly([[21, 12], [25, 7], [29, 14], [24, 17]], PAL.bone);
  px.poly([[25, 11], [27, 6], [29, 13]], PAL.cloth.hi);

  // Glowing moon-rune scars across chest
  px.line(12, 13, 16, 17, PAL.moon.base);
  px.line(19, 13, 16, 17, PAL.moon.hi);
  px.px(16, 17, PAL.moon.hi);

  // Snarling horned skull-maw + piercing cyan eyes
  px.rect(11, 5, 10, 7, PAL.obsidian.deep);
  px.rect(12, 4, 8, 3, PAL.obsidian.base);
  px.poly([[11, 6], [8, 2], [12, 4]], PAL.bone);
  px.poly([[21, 6], [24, 2], [20, 4]], PAL.bone);
  px.px(13, 8, PAL.moon.hi);
  px.px(14, 8, PAL.moon.light);
  px.px(18, 8, PAL.moon.hi);
  px.px(19, 8, PAL.moon.light);
  // Fang row
  px.px(13, 11, PAL.bone);
  px.px(16, 11, PAL.bone);
  px.px(18, 11, PAL.bone);

  // Tattered team war-belt & massive bone-clawed fists
  px.rect(9, 20, 14, 4, t.base);
  px.rect(9, 20, 12, 1, t.light);
  px.rect(4, 19, 5, 7, PAL.obsidian.shadow);
  px.px(4, 26, PAL.bone);
  px.px(6, 27, PAL.bone);
  px.px(8, 26, PAL.bone);
  px.rect(23, 19, 5, 7, PAL.obsidian.shadow);
  px.px(23, 26, PAL.bone);
  px.px(25, 27, PAL.bone);
  px.px(27, 26, PAL.bone);
  // Thick clawed feet
  px.rect(10, 26, 5, 3, PAL.obsidian.deep);
  px.rect(17, 26, 5, 3, PAL.obsidian.deep);
  px.outline();
}

function drawMoonmender(px: Px, team: number): void {
  const t = teamRamp(team);
  px.contact(16, 29, 9, 3);

  // Deep indigo hooded cloak + silver moon-crescent stole
  px.poly([[9, 12], [22, 12], [24, 27], [7, 27]], PAL.obsidian.shadow);
  px.poly([[9, 12], [16, 12], [13, 27], [7, 27]], PAL.obsidian.base);
  px.rect(8, 24, 15, 3, t.base);
  px.rect(8, 24, 13, 1, t.light);
  // Large crescent emblem on chest
  px.crescent(16, 18, 4, 3, 2, -0.5, PAL.moon.base, PAL.moon.hi);

  // Hood + soft moonlit eyes
  px.poly([[10, 12], [11, 5], [16, 2], [21, 5], [22, 12]], PAL.obsidian.base);
  px.line(11, 5, 16, 2, PAL.obsidian.hi);
  px.rect(12, 7, 8, 5, PAL.shade);
  px.px(14, 9, PAL.moon.hi);
  px.px(18, 9, PAL.moon.hi);

  // Floating luminous healing dew-bowl / hands overflowing with light
  px.glow(8, 18, 6, PAL.moon.light, 0.45);
  px.glow(24, 18, 6, PAL.moon.light, 0.45);
  px.ellipse(8, 18, 2.5, 2, PAL.moon.hi);
  px.ellipse(24, 18, 2.5, 2, PAL.moon.hi);
  px.px(7, 15, PAL.moon.light);
  px.px(25, 15, PAL.moon.light);
  px.outline();
}

function drawHexmother(px: Px, team: number): void {
  const t = teamRamp(team);
  px.contact(16, 29, 11, 3.5);

  // Sweeping obsidian feathered matriarch mantle & tall gown
  px.poly([[5, 27], [9, 10], [16, 3], [22, 10], [26, 27], [20, 26], [16, 28], [11, 26]], PAL.obsidian.deep);
  px.poly([[7, 25], [10, 11], [16, 5], [16, 25]], PAL.obsidian.shadow);
  px.rect(11, 18, 10, 4, t.base);
  px.rect(11, 18, 10, 1, t.light);
  px.rect(14, 12, 4, 14, t.shadow);
  px.px(15, 15, PAL.bone);
  px.px(16, 20, PAL.moon.hi);

  // Horned crescent diadem crown + veiled glowing eyes
  px.poly([[11, 6], [8, 1], [13, 4]], PAL.moon.base);
  px.poly([[21, 6], [24, 1], [19, 4]], PAL.moon.base);
  px.rect(11, 5, 10, 2, t.base);
  px.px(16, 3, PAL.moon.hi);
  px.rect(12, 7, 8, 5, PAL.shade);
  px.px(14, 9, PAL.moon.hi);
  px.px(15, 9, PAL.moon.light);
  px.px(18, 9, PAL.moon.hi);
  px.px(19, 9, PAL.moon.light);

  // Orbiting radiant moon-orb beside her raised hand
  px.glow(26, 13, 9, PAL.moon.base, 0.55);
  px.ellipse(26, 13, 4, 4, PAL.moon.base);
  px.ellipse(25, 12, 2.5, 2.5, PAL.moon.light);
  px.px(25, 11, PAL.moon.hi);
  px.px(26, 7, PAL.moon.light);
  px.px(29, 13, PAL.moon.light);
  // Thorn sceptre on left
  px.line(6, 7, 7, 25, PAL.obsidian.base);
  px.px(5, 6, PAL.moon.hi);
  px.px(7, 6, PAL.moon.hi);
  px.outline();
}

/** drawer per unit id; texture gen iterates the registry, never an enum */
export const UNIT_DRAWERS: Record<string, (px: Px, team: number) => void> = {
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

export function drawUnit(px: Px, typeId: string, team: number): void {
  UNIT_DRAWERS[typeId](px, team);
}