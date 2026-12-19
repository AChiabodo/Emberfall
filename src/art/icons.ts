// ============================================================
// Command-card icons, resource icons, faction emblems and FX,
// all pixel-art at 16x16 (or 24x24 / FX sizes) baked x2.
// Icons follow the naming convention cmd_<buildingId>,
// icon_<abilityId>, icon_<upgradeId>; texture gen iterates the
// registries, so new content gets icons without edits here.
// ============================================================
import * as Phaser from 'phaser';
import { Px } from './pixel';
import { PAL, teamRamp, teamTrim } from './palette';
import { buildingIds, abilityIds, upgradeIds } from '../data';

function icon(scene: Phaser.Scene, key: string, draw: (px: Px) => void): void {
  const px = new Px(16, 16);
  draw(px);
  px.outline();
  px.bake(scene, key, 2);
}

/** generic glyph so a missing drawer degrades instead of crashing boot */
function missing(px: Px): void {
  px.rect(5, 5, 6, 6, PAL.uiGoldDim);
  px.rect(6, 6, 4, 4, PAL.uiPanelDeep);
}

const BUILDING_ICONS: Record<string, (px: Px) => void> = {
  keep: px => {
    px.rect(4, 5, 3, 9, PAL.stone.base);
    px.rect(9, 5, 3, 9, PAL.stone.base);
    px.rect(3, 3, 2, 2, PAL.stone.base);
    px.rect(6, 3, 2, 2, PAL.stone.base);
    px.rect(8, 3, 2, 2, PAL.stone.base);
    px.rect(11, 3, 2, 2, PAL.stone.base);
    px.rect(6, 8, 4, 6, PAL.stone.shadow);
    px.rect(7, 10, 2, 4, PAL.timber.deep);
    px.tri(6, 7, 8, 4, 10, 7, PAL.roof.base);
  },
  barracks: px => {
    px.tri(3, 8, 8, 2, 13, 8, PAL.roof.base);
    px.rect(4, 8, 8, 6, PAL.timber.base);
    px.rect(4, 8, 8, 1, PAL.timber.light);
    px.rect(7, 10, 2, 4, PAL.timber.deep);
    px.rect(5, 9, 2, 2, PAL.team0.base);
  },
  range: px => {
    px.ellipse(8, 9, 5, 5, PAL.bone);
    px.ellipse(8, 9, 3, 3, PAL.roof.base);
    px.ellipse(8, 9, 1.5, 1.5, PAL.bone);
    px.px(8, 9, PAL.gold.base);
    px.line(9, 8, 14, 2, PAL.timber.base);
    px.px(14, 2, PAL.steel.hi);
  },
  tower: px => {
    px.rect(6, 5, 4, 9, PAL.stone.base);
    px.rect(5, 3, 2, 2, PAL.stone.base);
    px.rect(7, 3, 2, 2, PAL.stone.base);
    px.rect(9, 3, 2, 2, PAL.stone.base);
    px.rect(5, 5, 6, 1, PAL.stone.shadow);
    px.rect(7, 8, 2, 3, PAL.rock.deep);
  }
};

const ABILITY_ICONS: Record<string, (px: Px) => void> = {
  nova: px => {
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      px.px(Math.round(8 + Math.cos(a) * 6), Math.round(8 + Math.sin(a) * 6), PAL.moon.light);
    }
    px.px(8, 4, PAL.moon.hi);
    px.px(8, 12, PAL.moon.hi);
    px.px(4, 8, PAL.moon.hi);
    px.px(12, 8, PAL.moon.hi);
    px.px(8, 8, PAL.moon.hi);
  }
};

/** upgrade glyphs; filled as upgrades are added */
const UPGRADE_ICONS: Record<string, (px: Px) => void> = {};

export function drawIcons(scene: Phaser.Scene): void {
  for (const id of buildingIds()) icon(scene, `cmd_${id}`, BUILDING_ICONS[id] ?? missing);
  for (const id of abilityIds()) icon(scene, `icon_${id}`, ABILITY_ICONS[id] ?? missing);
  for (const id of upgradeIds()) icon(scene, `icon_${id}`, UPGRADE_ICONS[id] ?? missing);

  // fixed utility glyphs (resources, orders)
  icon(scene, 'icon_gold', px => {
    px.ellipse(8, 11, 5, 2, PAL.gold.shadow);
    px.ellipse(8, 9, 5, 2, PAL.gold.base);
    px.ellipse(8, 7, 4, 2, PAL.gold.light);
    px.ellipse(7, 6, 2, 1, PAL.gold.hi);
  });
  icon(scene, 'icon_moon', px => {
    px.tri(8, 2, 13, 8, 8, 14, PAL.moon.base);
    px.tri(8, 2, 3, 8, 8, 14, PAL.moon.light);
    px.tri(8, 4, 11, 8, 8, 11, PAL.moon.hi);
  });
  icon(scene, 'icon_sun', px => {
    px.ellipse(8, 8, 4, 4, PAL.gold.base);
    px.ellipse(7, 7, 2, 2, PAL.gold.hi);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      px.line(Math.round(8 + Math.cos(a) * 6), Math.round(8 + Math.sin(a) * 6),
        Math.round(8 + Math.cos(a) * 7.5), Math.round(8 + Math.sin(a) * 7.5), PAL.gold.light);
    }
  });
  icon(scene, 'icon_stop', px => {
    px.ellipse(8, 8, 6, 6, PAL.team1.base);
    px.ellipse(8, 8, 6, 6, PAL.team1.shadow);
    px.ellipse(8, 8, 5, 5, PAL.team1.base);
    px.rect(5, 7, 6, 2, PAL.bone);
  });
  icon(scene, 'icon_attackmove', px => {
    px.line(4, 12, 11, 4, PAL.steel.light);
    px.line(12, 12, 5, 4, PAL.steel.light);
    px.px(11, 3, PAL.steel.hi);
    px.px(5, 3, PAL.steel.hi);
    px.px(3, 13, PAL.gold.base);
    px.px(12, 13, PAL.gold.base);
  });
  icon(scene, 'cmd_rally', px => {
    px.line(5, 2, 5, 13, PAL.bone);
    px.tri(5, 2, 12, 5, 5, 8, PAL.gold.base);
    px.px(8, 4, PAL.gold.hi);
    px.rect(3, 13, 4, 1, PAL.timber.base);
  });
}

/** faction emblems: shield + sigil, 24x24 art baked x2 */
export function drawEmblems(scene: Phaser.Scene): void {
  for (let team = 0; team < 2; team++) {
    const t = teamRamp(team);
    const px = new Px(24, 24);
    px.rect(4, 3, 16, 10, t.base);
    px.tri(4, 13, 20, 13, 12, 22, t.base);
    px.rect(4, 3, 16, 2, t.light);
    px.rect(4, 3, 2, 10, t.light);
    px.rect(6, 4, 12, 1, teamTrim(team));
    if (team === 0) {
      // ember flame sigil
      px.tri(12, 5, 16, 11, 8, 11, PAL.gold.base);
      px.ellipse(12, 11, 4, 4, PAL.gold.base);
      px.ellipse(12, 12, 2, 2, PAL.gold.light);
      px.px(12, 12, PAL.gold.hi);
    } else {
      // crescent sigil
      px.ellipse(12, 10, 5, 5, PAL.moon.base);
      px.ellipse(14, 9, 4, 4, t.base);
      px.px(10, 8, PAL.moon.hi);
    }
    px.outline();
    px.bake(scene, `emblem_${team}`, 2);
  }
}

/** projectiles, sparks and the nova ring */
export function drawFx(scene: Phaser.Scene): void {
  const proj = new Px(4, 4);
  proj.ellipse(2, 2, 2, 2, PAL.bone);
  proj.px(2, 2, 0xffffff);
  proj.bake(scene, 'proj', 2);

  const spark = new Px(6, 6);
  spark.line(3, 0, 3, 5, PAL.bone);
  spark.line(0, 3, 5, 3, PAL.bone);
  spark.px(1, 1, PAL.gold.light);
  spark.px(5, 5, PAL.gold.light);
  spark.px(3, 3, 0xffffff);
  spark.bake(scene, 'fx_spark', 2);

  const ring = new Px(48, 48);
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    ring.px(Math.round(24 + Math.cos(a) * 21), Math.round(24 + Math.sin(a) * 21), PAL.bone);
    ring.px(Math.round(24 + Math.cos(a) * 20), Math.round(24 + Math.sin(a) * 20), PAL.bone);
    if (i % 2 === 0) {
      ring.px(Math.round(24 + Math.cos(a) * 14), Math.round(24 + Math.sin(a) * 14), PAL.moon.light);
    }
  }
  ring.bake(scene, 'fx_ring', 2);
}