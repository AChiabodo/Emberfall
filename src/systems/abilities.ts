// ============================================================
// Ability execution: the imperative effect bodies keyed by
// AbilityDef.effect, plus the resolved-target shape World hands
// them. Target selection and validation live in World (one rule
// for every cast); an effect only applies itself to the target it
// is given and never re-searches the battlefield.
// ============================================================
import type { World } from '../world/World';
import type { Unit } from '../entities/Unit';
import type { AbilityDef } from '../data';
import { sfx } from '../utils/audio';

/** Where an ability lands: cast coordinates plus, for unit mode, the unit resolved once by World. */
export interface AbilityTarget {
  x: number;
  y: number;
  unit?: Unit;
}

export type AbilityEffect = (world: World, caster: Unit, target: AbilityTarget, def: AbilityDef) => void;

export const ABILITY_EFFECTS: Record<string, AbilityEffect> = {
  'nova-blast': (world, caster, target, def) => {
    const ring = world.scene.add.image(target.x, target.y, 'fx_ring')
      .setTint(0x9fe8ff).setDepth(9500).setScale(0.2).setAlpha(1);
    world.scene.tweens.add({
      targets: ring, scale: (def.radius ?? 0) / 42, alpha: 0,
      duration: 420, ease: 'Cubic.easeOut', onComplete: () => ring.destroy()
    });
    world.scene.cameras.main.shake(140, 0.005);
    // hostility comes from the world's alliance rule, never a team equality
    for (const u of world.hostilesInRadius(caster.team, target.x, target.y, def.radius ?? 0)) {
      u.takeDamage(def.damage ?? 0, caster);
    }
    sfx.boom();
  },
  'ember-blast': (world, caster, target, def) => {
    const ring = world.scene.add.image(target.x, target.y, 'fx_ring')
      .setTint(0xf0a05a).setDepth(9500).setScale(0.2).setAlpha(1);
    world.scene.tweens.add({
      targets: ring, scale: (def.radius ?? 0) / 42, alpha: 0,
      duration: 320, ease: 'Cubic.easeOut', onComplete: () => ring.destroy()
    });
    for (const u of world.hostilesInRadius(caster.team, target.x, target.y, def.radius ?? 0)) {
      u.takeDamage(def.damage ?? 0, caster);
    }
    world.host.spark(target.x, target.y, 0xf0a05a);
    sfx.boom();
  },
  'mend-heal': (world, _caster, target, def) => {
    const u = target.unit;
    if (!u) return;
    world.healUnit(u, def.heal ?? 0);
    world.host.spark(u.x, u.y - 12, 0x9acd5a);
    sfx.ready();
  },
  'shroud-buff': (world, caster, _target, def) => {
    const buff = def.buff;
    if (!buff) return;
    caster.buff = {
      speedMul: buff.speedMul, sightFlat: buff.sightFlat,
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

export function hasAbilityEffect(effect: string): boolean {
  return effect in ABILITY_EFFECTS;
}

/** Run the effect body for a cast whose target World already resolved and validated. */
export function applyAbility(world: World, caster: Unit, def: AbilityDef, target: AbilityTarget): void {
  ABILITY_EFFECTS[def.effect]?.(world, caster, target, def);
}