// ============================================================
// Unit sprites, authored at 16x16 art pixels (baked x2 -> 32px).
// Readability rule: one silhouette cue per type (tool+pack,
// helm+shield, hood+bow, hood+glow, circlet+cape) and team
// colour blocks on cloth/armour — never a global tint.
// Every body gets limbs, boots, belt lines and a highlight row
// so the crew reads as little people, not coloured blocks.
// ============================================================
import { Px } from './pixel';
import { PAL, teamRamp, teamTrim, type Ramp } from './palette';

/** shared legs + boots: two toned legs, darker boot row */
function legs(px: Px, cloth: Ramp): void {
  px.rect(6, 11, 2, 2, cloth.shadow);
  px.rect(9, 11, 2, 2, cloth.shadow);
  px.rect(5, 13, 3, 1, PAL.timber.deep);
  px.rect(9, 13, 3, 1, PAL.timber.deep);
  px.px(5, 13, PAL.timber.shadow);
  px.px(10, 13, PAL.timber.shadow);
}

function drawWorker(px: Px, team: number): void {
  const t = teamRamp(team);
  px.contact(8, 14, 5, 2);
  legs(px, t);
  // torso with belt and shoulder highlight
  px.rampRect(5, 6, 6, 5, t);
  px.rect(5, 10, 6, 1, PAL.timber.deep);
  px.px(7, 10, PAL.gold.base);
  px.px(5, 6, t.light);
  // pack on the back with lid + strap
  px.rect(3, 6, 2, 5, PAL.timber.base);
  px.rect(3, 6, 2, 1, PAL.timber.light);
  px.px(4, 8, PAL.timber.deep);
  px.px(5, 6, PAL.timber.shadow);
  // arm reaching to the tool, skin hand on the haft
  px.rect(10, 7, 2, 2, t.base);
  px.px(11, 8, PAL.skin.base);
  // head: cloth cap with brim, face with eye
  px.rect(6, 1, 4, 2, t.base);
  px.rect(6, 1, 4, 1, t.light);
  px.px(5, 2, t.shadow);
  px.rect(6, 3, 4, 2, PAL.skin.base);
  px.px(9, 3, PAL.timber.deep);
  // pickaxe: angled haft, steel head with upturned tips
  px.line(12, 10, 13, 4, PAL.timber.base);
  px.px(12, 9, PAL.timber.light);
  px.rect(11, 3, 4, 1, PAL.steel.base);
  px.px(11, 2, PAL.steel.light);
  px.px(14, 2, PAL.steel.light);
  px.px(12, 3, PAL.steel.hi);
  px.outline();
}

function drawGuard(px: Px, team: number): void {
  const t = teamRamp(team);
  px.contact(8, 14, 5, 2);
  legs(px, PAL.steel);
  // armoured torso, team tabard with trim edge
  px.rampRect(5, 6, 6, 5, PAL.steel);
  px.px(5, 6, PAL.steel.light);
  px.px(10, 6, PAL.steel.light);
  px.rect(7, 6, 2, 5, t.base);
  px.rect(7, 6, 2, 1, t.light);
  px.px(7, 9, t.shadow);
  px.px(8, 9, t.shadow);
  // helm: domed, visor slit, team plume on the crest
  px.rect(7, 0, 2, 1, t.light);
  px.rect(6, 1, 4, 4, PAL.steel.base);
  px.rect(6, 1, 4, 1, PAL.steel.light);
  px.rect(7, 3, 2, 1, PAL.timber.deep);
  // kite shield on the right arm: rim, team face, gold boss
  px.rampRect(11, 6, 3, 6, t);
  px.rect(11, 6, 1, 6, t.light);
  px.px(12, 8, PAL.gold.base);
  px.px(12, 9, PAL.gold.shadow);
  // raised sword: bright blade, gold crossguard, wrapped grip
  px.line(3, 2, 3, 8, PAL.steel.hi);
  px.px(2, 2, PAL.steel.light);
  px.rect(2, 8, 3, 1, PAL.gold.base);
  px.rect(3, 9, 1, 2, PAL.timber.base);
  px.px(3, 10, PAL.timber.light);
  px.outline();
}

function drawArcher(px: Px, team: number): void {
  const t = teamRamp(team);
  px.contact(8, 14, 5, 2);
  legs(px, t);
  // tunic with shoulder strap across the chest
  px.rampRect(5, 6, 6, 5, t);
  px.px(5, 6, t.light);
  px.line(6, 6, 10, 10, PAL.timber.light);
  px.rect(5, 10, 6, 1, PAL.timber.deep);
  // hood: peak, drape sides, shadowed face with one eye
  px.px(7, 0, t.shadow);
  px.px(8, 0, t.shadow);
  px.rect(6, 1, 4, 4, t.shadow);
  px.rect(6, 1, 4, 1, t.base);
  px.rect(7, 3, 2, 2, PAL.skin.base);
  px.px(8, 3, PAL.timber.deep);
  // quiver on the back with gold-tipped arrows and pale fletching
  px.rect(3, 5, 2, 5, PAL.timber.base);
  px.px(3, 4, PAL.gold.light);
  px.px(4, 4, PAL.gold.light);
  px.px(3, 5, PAL.bone);
  px.px(4, 5, PAL.bone);
  // bow held out front: curved limb, string, drawing arm + nocked arrow
  px.line(12, 3, 14, 7, PAL.timber.base);
  px.line(14, 7, 14, 9, PAL.timber.base);
  px.line(14, 9, 12, 13, PAL.timber.base);
  px.px(13, 4, PAL.timber.light);
  px.px(14, 8, PAL.timber.light);
  px.line(12, 3, 12, 13, PAL.bone);
  px.rect(10, 7, 2, 1, t.base);
  px.px(11, 7, PAL.skin.base);
  px.px(9, 7, PAL.timber.light);
  px.px(10, 7, PAL.steel.light);
  px.outline();
}

function drawNightShade(px: Px, team: number): void {
  // team base (not trim): trim is pale and reads as a shelf on the dark robe
  const trim = teamRamp(team).base;
  px.contact(8, 14, 4, 2);
  // robed silhouette with hood peak and flared hem
  px.tri(4, 14, 8, 4, 12, 14, PAL.rock.deep);
  px.rect(5, 8, 6, 6, PAL.rock.deep);
  px.rect(6, 4, 4, 4, PAL.rock.shadow);
  px.px(7, 3, PAL.rock.shadow);
  px.px(8, 3, PAL.rock.shadow);
  px.px(5, 7, PAL.rock.base);
  px.px(10, 7, PAL.rock.base);
  // hood opening: void face, moonlit eyes with a faint under-glow
  px.rect(7, 5, 2, 3, PAL.rock.deep);
  px.px(7, 6, PAL.moon.hi);
  px.px(9, 6, PAL.moon.hi);
  px.px(7, 7, PAL.moon.base);
  px.px(9, 7, PAL.moon.base);
  // sash with knot, bone-white hands at the sleeves
  px.rect(5, 10, 6, 1, trim);
  px.px(8, 10, teamTrim(team));
  px.px(6, 11, PAL.bone);
  px.px(10, 11, PAL.bone);
  // ragged hem teeth
  px.px(5, 14, PAL.rock.deep);
  px.px(7, 14, PAL.rock.shadow);
  px.px(10, 14, PAL.rock.deep);
  px.outline();
}

function drawHero(px: Px, team: number): void {
  const t = teamRamp(team);
  px.contact(8, 14, 5, 2);
  legs(px, PAL.steel);
  // cape behind with a lighter fold, armoured front over it
  px.tri(3, 13, 8, 3, 13, 13, t.shadow);
  px.line(6, 6, 6, 12, t.base);
  px.rampRect(6, 6, 4, 6, t);
  px.px(6, 6, PAL.steel.light);
  px.px(9, 6, PAL.steel.light);
  px.rect(6, 9, 4, 1, PAL.gold.base);
  px.px(7, 9, PAL.gold.light);
  // head: face, gold circlet, small crest plume
  px.rect(6, 2, 4, 3, PAL.skin.base);
  px.rect(6, 2, 4, 1, PAL.gold.base);
  px.px(8, 3, PAL.timber.deep);
  px.px(7, 1, PAL.gold.light);
  px.px(8, 1, PAL.gold.light);
  // glowing blade point-down: bright edge, base fuller, gold guard
  px.line(12, 1, 12, 9, PAL.steel.hi);
  px.line(13, 2, 13, 9, PAL.steel.base);
  px.px(12, 0, PAL.moon.hi);
  px.rect(11, 9, 3, 1, PAL.gold.base);
  px.px(12, 10, PAL.timber.base);
  px.outline();
}

function drawTemplar(px: Px, team: number): void {
  const t = teamRamp(team);
  px.contact(8, 14, 5, 2);
  legs(px, PAL.steel);
  // bulkier plate body with pauldrons and a team tabard
  px.rampRect(4, 6, 8, 5, PAL.steel);
  px.rect(4, 6, 2, 2, PAL.steel.light);
  px.rect(10, 6, 2, 2, PAL.steel.light);
  px.rect(6, 6, 4, 5, t.base);
  px.rect(6, 6, 4, 1, t.light);
  px.rect(4, 10, 8, 1, PAL.steel.shadow);
  // great helm: tall dome, vertical sight slit, team crest
  px.rect(6, 0, 4, 5, PAL.steel.base);
  px.rect(6, 0, 4, 1, PAL.steel.light);
  px.rect(7, 2, 1, 3, PAL.timber.deep);
  px.px(8, 0, t.light);
  // tower shield left, long sword right
  px.rampRect(2, 5, 3, 7, t);
  px.rect(2, 5, 1, 7, t.light);
  px.px(3, 8, PAL.gold.base);
  px.line(13, 1, 13, 9, PAL.steel.hi);
  px.px(12, 1, PAL.steel.light);
  px.rect(12, 9, 3, 1, PAL.gold.base);
  px.px(13, 10, PAL.timber.base);
  px.outline();
}

function drawPriest(px: Px, team: number): void {
  const t = teamRamp(team);
  px.contact(8, 14, 4, 2);
  // bone-white robe with team stole and hood-down head
  px.tri(4, 14, 8, 4, 12, 14, PAL.bone);
  px.rect(5, 8, 6, 6, PAL.bone);
  px.rect(7, 6, 2, 8, t.base);
  px.rect(7, 6, 2, 1, t.light);
  px.rect(6, 2, 4, 3, PAL.skin.base);
  px.rect(6, 1, 4, 1, PAL.bone);
  px.px(8, 3, PAL.timber.deep);
  // raised censer staff with a glowing ember tip
  px.line(12, 4, 12, 12, PAL.timber.base);
  px.px(12, 3, PAL.gold.hi);
  px.px(11, 3, PAL.gold.base);
  px.px(13, 3, PAL.gold.base);
  px.px(12, 2, PAL.gold.light);
  px.px(6, 11, PAL.skin.base);
  px.outline();
}

function drawEmbercaller(px: Px, team: number): void {
  const t = teamRamp(team);
  px.contact(8, 14, 4, 2);
  // charcoal robe with team hem, hood up
  px.tri(4, 14, 8, 4, 12, 14, PAL.rock.shadow);
  px.rect(5, 8, 6, 6, PAL.rock.shadow);
  px.rect(5, 13, 6, 1, t.base);
  px.rect(6, 3, 4, 4, PAL.rock.deep);
  px.rect(6, 3, 4, 1, PAL.rock.shadow);
  px.rect(7, 5, 2, 2, PAL.rock.deep);
  px.px(7, 6, PAL.gold.hi);
  px.px(9, 6, PAL.gold.hi);
  // staff with a burning ember cluster in the raised hand
  px.line(12, 5, 12, 13, PAL.timber.base);
  px.px(11, 4, PAL.gold.base);
  px.px(12, 3, PAL.gold.hi);
  px.px(13, 4, PAL.gold.base);
  px.px(12, 4, 0xf0a05a);
  px.px(6, 10, PAL.skin.base);
  px.outline();
}

function drawCatapult(px: Px, team: number): void {
  const t = teamRamp(team);
  px.contact(8, 14, 6, 2);
  // wheels: light rims so they read against grass, deep hubs
  px.ellipse(4, 12, 2.5, 2.5, PAL.timber.light);
  px.ellipse(11, 12, 2.5, 2.5, PAL.timber.light);
  px.ellipse(4, 12, 1.1, 1.1, PAL.timber.deep);
  px.ellipse(11, 12, 1.1, 1.1, PAL.timber.deep);
  // chassis: lit top plank over the base beam and a dark underside
  px.rect(2, 8, 12, 2, PAL.timber.base);
  px.rect(2, 8, 12, 1, PAL.timber.light);
  px.rect(2, 10, 12, 1, PAL.timber.deep);
  // iron banding binding the beam to the axles
  px.px(5, 9, PAL.steel.shadow);
  px.px(5, 10, PAL.steel.shadow);
  px.px(10, 9, PAL.steel.shadow);
  px.px(10, 10, PAL.steel.shadow);
  // team block on the chassis side + pennant on the upright
  px.rect(7, 9, 3, 1, t.base);
  px.px(7, 9, t.light);
  px.px(8, 9, t.light);
  // rear winch upright (A-frame) carrying the arm pivot
  px.line(3, 8, 4, 4, PAL.timber.base);
  px.line(6, 8, 4, 4, PAL.timber.base);
  px.px(4, 4, PAL.timber.light);
  px.px(3, 3, t.base);
  px.px(2, 3, t.base);
  px.px(3, 2, t.light);
  // throwing arm raised toward the front, rope back to the frame
  px.line(4, 5, 11, 2, PAL.timber.base);
  px.px(5, 4, PAL.timber.light);
  px.px(6, 4, PAL.timber.light);
  px.line(8, 3, 7, 7, PAL.bone);
  // sling cup at the arm tip holding a bound stone
  px.rect(10, 2, 3, 1, PAL.steel.shadow);
  px.px(11, 1, PAL.steel.light);
  px.px(12, 1, PAL.bone);
  px.outline();
}

function drawMoonsinger(px: Px, team: number): void {
  const t = teamRamp(team);
  px.contact(8, 14, 4, 2);
  // pale robe, hood down, crescent harp held upright
  px.tri(4, 14, 8, 4, 12, 14, PAL.moon.light);
  px.rect(5, 8, 6, 6, PAL.moon.light);
  px.rect(6, 12, 4, 2, t.base);
  px.rect(6, 2, 4, 3, PAL.skin.base);
  px.rect(6, 1, 4, 1, PAL.moon.base);
  px.px(8, 3, PAL.timber.deep);
  // crescent on a staff: two offset circles read as a moon blade
  px.line(12, 4, 12, 13, PAL.timber.base);
  px.ellipse(12, 4, 2.5, 2.5, PAL.moon.base);
  px.ellipse(13, 3, 2, 2, PAL.rock.deep);
  px.px(11, 3, PAL.moon.hi);
  px.px(6, 10, PAL.skin.base);
  px.outline();
}

function drawDreadbrute(px: Px, team: number): void {
  const t = teamRamp(team);
  px.contact(8, 14, 6, 2);
  // hunched monstrous bulk: huge shoulders, tiny head, moonlit eyes
  px.ellipse(8, 9, 6, 5, PAL.rock.shadow);
  px.ellipse(8, 7, 5, 4, PAL.rock.base);
  px.rect(4, 6, 3, 4, PAL.rock.base);
  px.rect(9, 6, 3, 4, PAL.rock.base);
  px.rect(6, 1, 4, 4, PAL.rock.deep);
  px.px(6, 3, PAL.moon.hi);
  px.px(9, 3, PAL.moon.hi);
  // team hide wrap and claws
  px.rect(6, 8, 4, 2, t.base);
  px.rect(6, 8, 4, 1, t.light);
  px.px(3, 12, PAL.bone);
  px.px(4, 13, PAL.bone);
  px.px(12, 12, PAL.bone);
  px.px(11, 13, PAL.bone);
  px.rect(5, 13, 2, 1, PAL.rock.deep);
  px.rect(9, 13, 2, 1, PAL.rock.deep);
  px.outline();
}

function drawHexmother(px: Px, team: number): void {
  const t = teamRamp(team);
  px.contact(8, 14, 5, 2);
  // tall robed hero: hood, crescent circlet, floating moon orb at her side
  px.tri(4, 14, 8, 3, 12, 14, PAL.rock.deep);
  px.rect(5, 7, 6, 7, PAL.rock.deep);
  px.rect(6, 2, 4, 4, PAL.rock.shadow);
  px.px(7, 1, PAL.rock.shadow);
  px.px(8, 1, PAL.rock.shadow);
  px.rect(6, 2, 4, 1, t.base);
  px.px(6, 1, PAL.moon.hi);
  px.px(9, 1, PAL.moon.hi);
  px.rect(7, 4, 2, 2, PAL.rock.deep);
  px.px(7, 5, PAL.moon.hi);
  px.px(9, 5, PAL.moon.hi);
  px.rect(5, 10, 6, 1, t.base);
  px.px(8, 10, PAL.bone);
  // orb: bright core with a dim halo ring
  px.ellipse(13, 8, 2, 2, PAL.moon.base);
  px.px(13, 8, PAL.moon.hi);
  px.px(11, 8, PAL.moon.light);
  px.px(13, 6, PAL.moon.light);
  px.outline();
}

function drawMoonmender(px: Px, team: number): void {
  const t = teamRamp(team);
  px.contact(8, 14, 4, 2);
  // hooded mender: dark robe, crescent emblem, glowing open hands
  px.tri(4, 14, 8, 4, 12, 14, PAL.rock.shadow);
  px.rect(5, 8, 6, 6, PAL.rock.shadow);
  px.rect(6, 3, 4, 4, PAL.rock.deep);
  px.rect(6, 3, 4, 1, PAL.rock.shadow);
  px.rect(7, 5, 2, 2, PAL.rock.deep);
  px.px(7, 6, PAL.moon.light);
  px.px(9, 6, PAL.moon.light);
  // crescent emblem on the chest
  px.ellipse(8, 10, 2, 2, PAL.moon.base);
  px.px(9, 9, PAL.rock.shadow);
  px.rect(5, 13, 6, 1, t.base);
  // open hands pouring light
  px.px(5, 11, PAL.moon.hi);
  px.px(10, 11, PAL.moon.hi);
  px.px(6, 12, PAL.moon.light);
  px.px(9, 12, PAL.moon.light);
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