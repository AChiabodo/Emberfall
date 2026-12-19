// ============================================================
// Abilities: declarative cooldown/target data plus a small
// registry of imperative effects (damage blasts, heals, buffs).
// Twilight Nova keeps its exact feel: 50 dmg, radius 85, cd 25.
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
    icon: 'icon_nova', cooldown: 25, mode: 'point', range: 85, effect: 'nova-blast'
  }
};

const NOVA_DAMAGE = 50;
const NOVA_RADIUS = 85;

/** imperative effect bodies, keyed by AbilityDef.effect */
export const ABILITY_EFFECTS: Record<string, (world: World, caster: Unit, wx: number, wy: number) => void> = {
  'nova-blast': (world, caster, wx, wy) => {
    const ring = world.scene.add.image(wx, wy, 'fx_ring')
      .setTint(0x9fe8ff).setDepth(9500).setScale(0.2).setAlpha(1);
    world.scene.tweens.add({
      targets: ring, scale: NOVA_RADIUS / 42, alpha: 0,
      duration: 420, ease: 'Cubic.easeOut', onComplete: () => ring.destroy()
    });
    world.scene.cameras.main.shake(140, 0.005);
    for (const u of world.units) {
      if (!u.alive || u.team === caster.team) continue;
      if (Phaser.Math.Distance.Between(wx, wy, u.x, u.y) <= NOVA_RADIUS) {
        u.takeDamage(NOVA_DAMAGE, caster);
      }
    }
    sfx.boom();
  }
};