// ============================================================
// Abilities: declarative cooldown/target data plus a small
// registry of imperative effects (damage blasts, heals, buffs).
// Every number the sim or the UI reads lives here on the def:
// castRange (caster -> target point), radius (blast / click
// slop), damage, heal, duration and the autocast rule.
// ============================================================
import type { AbilityDef } from './types';
import type { World } from '../world/World';
import type { Unit } from '../entities/Unit';
import { sfx } from '../utils/audio';
import * as Phaser from 'phaser';

export const ABILITIES: Record<string, AbilityDef> = {
  nova: {
    id: 'nova', name: 'Twilight Nova',
    blurb: 'Burst of twilight force at a point. 50 damage in a wide radius.',
    icon: 'icon_nova', cooldown: 25, mode: 'point',
    castRange: 140, radius: 85, damage: 50, effect: 'nova-blast'
  },
  mend: {
    id: 'mend', name: 'Mend',
    blurb: 'Restore 60 hp to the allied unit under the cursor.',
    icon: 'icon_mend', cooldown: 6, mode: 'unit',
    castRange: 120, radius: 40, heal: 60, auto: 'wounded-ally', effect: 'mend-heal'
  },
  emberlash: {
    id: 'emberlash', name: 'Ember Lash',
    blurb: 'Call burning light down: 25 damage in a small radius.',
    icon: 'icon_emberlash', cooldown: 12, mode: 'point',
    castRange: 130, radius: 60, damage: 25, effect: 'ember-blast'
  },
  nightshroud: {
    id: 'nightshroud', name: 'Night Shroud',
    blurb: 'Wrap the Hexmother in shadow: faster and wider-eyed for 12s.',
    icon: 'icon_nightshroud', cooldown: 30, mode: 'self', duration: 12, effect: 'shroud-buff'
  }
};

/** imperative effect bodies, keyed by AbilityDef.effect; all numbers come from the def */
export const ABILITY_EFFECTS: Record<string,
  (world: World, caster: Unit, wx: number, wy: number, def: AbilityDef) => void> = {
  'nova-blast': (world, caster, wx, wy, def) => {
    const ring = world.scene.add.image(wx, wy, 'fx_ring')
      .setTint(0x9fe8ff).setDepth(9500).setScale(0.2).setAlpha(1);
    world.scene.tweens.add({
      targets: ring, scale: (def.radius ?? 0) / 42, alpha: 0,
      duration: 420, ease: 'Cubic.easeOut', onComplete: () => ring.destroy()
    });
    world.scene.cameras.main.shake(140, 0.005);
    for (const u of world.units) {
      if (!u.alive || u.team === caster.team) continue;
      if (Phaser.Math.Distance.Between(wx, wy, u.x, u.y) <= (def.radius ?? 0)) {
        u.takeDamage(def.damage ?? 0, caster);
      }
    }
    sfx.boom();
  },
  'ember-blast': (world, caster, wx, wy, def) => {
    const ring = world.scene.add.image(wx, wy, 'fx_ring')
      .setTint(0xf0a05a).setDepth(9500).setScale(0.2).setAlpha(1);
    world.scene.tweens.add({
      targets: ring, scale: (def.radius ?? 0) / 42, alpha: 0,
      duration: 320, ease: 'Cubic.easeOut', onComplete: () => ring.destroy()
    });
    for (const u of world.units) {
      if (!u.alive || u.team === caster.team) continue;
      if (Phaser.Math.Distance.Between(wx, wy, u.x, u.y) <= (def.radius ?? 0)) {
        u.takeDamage(def.damage ?? 0, caster);
      }
    }
    world.host.spark(wx, wy, 0xf0a05a);
    sfx.boom();
  },
  'mend-heal': (world, caster, wx, wy, def) => {
    let best: Unit | null = null;
    let bd = def.radius ?? 0;
    for (const u of world.units) {
      // mend reaches allies across an alliance, not just the caster's team
      if (u.team !== caster.team && !world.isAllied(caster.team, u.team)) continue;
      const d = Phaser.Math.Distance.Between(wx, wy, u.x, u.y);
      if (d <= bd) { bd = d; best = u; }
    }
    if (!best) return;
    best.hp = Math.min(best.maxHp, best.hp + (def.heal ?? 0));
    world.host.spark(best.x, best.y - 12, 0x9acd5a);
    sfx.ready();
  },
  'shroud-buff': (world, caster, wx, wy, def) => {
    caster.buff = {
      speedMul: 1.3, sightFlat: 2,
      until: world.time + (def.duration ?? 0)
    };
    const ring = world.scene.add.image(caster.x, caster.y, 'fx_ring')
      .setTint(0x7fd0d8).setDepth(9500).setScale(0.2).setAlpha(0.9);
    world.scene.tweens.add({
      targets: ring, scale: 1.4, alpha: 0,
      duration: 500, onComplete: () => ring.destroy()
    });
    sfx.night();
  }
};