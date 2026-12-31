// ============================================================
// Abilities: pure declarative data. Every number the sim or the
// UI reads lives here on the def: castRange (caster -> target
// point/unit), radius (blast area / unit-mode click slop),
// damage, heal, duration, target rule and the autocast rule.
// Effect bodies live in src/systems/abilities.ts and read the
// def; nothing here imports the sim.
// ============================================================
import type { AbilityDef } from './types';

export const ABILITIES: Record<string, AbilityDef> = {
  nova: {
    id: 'nova', name: 'Twilight Nova',
    blurb: 'Burst of twilight force at a point. 50 damage in a wide radius.',
    icon: 'icon_nova', cooldown: 25, mode: 'point',
    castRange: 140, radius: 85, damage: 50, effect: 'nova-blast'
  },
  mend: {
    id: 'mend', name: 'Mend',
    blurb: 'Restore 60 hp to a friendly unit under the cursor.',
    icon: 'icon_mend', cooldown: 6, mode: 'unit',
    castRange: 120, radius: 40, heal: 60, requiresWounded: true,
    auto: 'wounded-ally', effect: 'mend-heal'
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
    icon: 'icon_nightshroud', cooldown: 30, mode: 'self', duration: 12,
    buff: { speedMul: 1.3, sightFlat: 2 }, effect: 'shroud-buff'
  }
};