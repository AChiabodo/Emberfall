// ============================================================
// Unit sprites, authored at 16x16 art pixels (baked x2 -> 32px).
// Readability rule: one silhouette cue per type (tool+pack,
// shield+plume, bow+hood, hood+glow, cape+blade) and team colour
// blocks on cloth/armour — never a global tint.
// ============================================================
import { Px } from './pixel';
import { PAL, teamRamp, teamTrim, type Ramp } from './palette';
import { UnitType } from '../config';

/** small humanoid base: legs + torso block, shared by the crew units */
function body(px: Px, cloth: Ramp, trim: number): void {
  px.rect(6, 12, 2, 2, PAL.timber.shadow);
  px.rect(9, 12, 2, 2, PAL.timber.shadow);
  px.rampRect(5, 7, 6, 5, cloth);
  px.rect(5, 10, 6, 1, trim);
}

function drawWorker(px: Px, team: number): void {
  const t = teamRamp(team);
  px.contact(8, 14, 5, 2);
  body(px, t, teamTrim(team));
  // pack on the back
  px.rect(3, 7, 2, 4, PAL.timber.base);
  px.rect(3, 7, 2, 1, PAL.timber.light);
  // head with cloth cap
  px.rect(6, 2, 4, 2, t.shadow);
  px.rect(6, 4, 4, 2, PAL.skin.base);
  // pickaxe: haft + steel head with upturned tips
  px.line(12, 11, 13, 5, PAL.timber.base);
  px.rect(11, 4, 4, 1, PAL.steel.base);
  px.px(11, 3, PAL.steel.light);
  px.px(14, 3, PAL.steel.light);
  px.outline();
}

function drawGuard(px: Px, team: number): void {
  const t = teamRamp(team);
  px.contact(8, 14, 5, 2);
  // armoured torso with team tabard
  px.rampRect(5, 7, 6, 5, PAL.steel);
  px.rect(7, 7, 2, 5, t.base);
  px.rect(5, 12, 2, 2, PAL.steel.shadow);
  px.rect(9, 12, 2, 2, PAL.steel.shadow);
  // helm + team plume
  px.rect(7, 0, 2, 2, t.light);
  px.rect(6, 2, 4, 4, PAL.steel.base);
  px.rect(6, 2, 4, 1, PAL.steel.light);
  // kite shield on the right arm
  px.rampRect(11, 7, 3, 6, t);
  px.px(12, 9, teamTrim(team));
  // raised sword on the left
  px.line(3, 3, 3, 9, PAL.steel.light);
  px.px(3, 2, PAL.steel.hi);
  px.rect(2, 9, 3, 1, PAL.gold.base);
  px.outline();
}

function drawArcher(px: Px, team: number): void {
  const t = teamRamp(team);
  px.contact(8, 14, 5, 2);
  body(px, t, teamTrim(team));
  // hooded head, face in shadow
  px.rect(6, 1, 4, 1, t.shadow);
  px.rect(6, 2, 4, 4, t.shadow);
  px.rect(7, 4, 2, 2, PAL.skin.base);
  // quiver with gold-tipped arrows
  px.rect(3, 7, 2, 5, PAL.timber.base);
  px.px(3, 6, PAL.gold.light);
  px.px(4, 6, PAL.gold.light);
  // bow limb + string
  px.line(12, 4, 14, 7, PAL.timber.base);
  px.line(14, 7, 14, 9, PAL.timber.base);
  px.line(14, 9, 12, 12, PAL.timber.base);
  px.line(12, 4, 12, 12, PAL.bone);
  px.outline();
}

function drawNightShade(px: Px, team: number): void {
  const trim = teamTrim(team);
  px.contact(8, 14, 4, 2);
  // robed silhouette, hood peak
  px.tri(4, 14, 8, 5, 12, 14, PAL.rock.deep);
  px.rect(5, 8, 6, 6, PAL.rock.deep);
  px.rect(6, 4, 4, 4, PAL.rock.shadow);
  px.rect(7, 3, 2, 1, PAL.rock.shadow);
  // moonlit eyes
  px.px(7, 6, PAL.moon.hi);
  px.px(9, 6, PAL.moon.hi);
  px.px(7, 7, PAL.moon.base);
  px.px(9, 7, PAL.moon.base);
  // team sash
  px.rect(5, 10, 6, 1, trim);
  px.outline();
}

function drawHero(px: Px, team: number): void {
  const t = teamRamp(team);
  px.contact(8, 14, 5, 2);
  // cape behind, armoured front
  px.tri(3, 13, 8, 4, 13, 13, t.shadow);
  px.rampRect(6, 7, 4, 6, t);
  px.rect(6, 10, 4, 1, PAL.gold.base);
  px.px(5, 7, PAL.steel.light);
  px.px(10, 7, PAL.steel.light);
  // head + gold circlet
  px.rect(6, 3, 4, 3, PAL.skin.base);
  px.rect(6, 3, 4, 1, PAL.gold.base);
  // glowing blade point-down at the side
  px.line(12, 2, 12, 9, PAL.steel.hi);
  px.line(13, 3, 13, 9, PAL.steel.base);
  px.px(12, 1, PAL.moon.hi);
  px.rect(11, 10, 3, 1, PAL.gold.base);
  px.outline();
}

const DRAWERS: Record<UnitType, (px: Px, team: number) => void> = {
  [UnitType.Worker]: drawWorker,
  [UnitType.Guard]: drawGuard,
  [UnitType.Archer]: drawArcher,
  [UnitType.NightShade]: drawNightShade,
  [UnitType.Hero]: drawHero
};

export function drawUnit(px: Px, type: UnitType, team: number): void {
  DRAWERS[type](px, team);
}