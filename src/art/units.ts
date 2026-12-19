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

/** drawer per unit id; texture gen iterates the registry, never an enum */
export const UNIT_DRAWERS: Record<string, (px: Px, team: number) => void> = {
  worker: drawWorker,
  guard: drawGuard,
  archer: drawArcher,
  nightshade: drawNightShade,
  warden: drawHero
};

export function drawUnit(px: Px, typeId: string, team: number): void {
  UNIT_DRAWERS[typeId](px, team);
}