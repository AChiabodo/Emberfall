// ============================================================
// Abilities — pure declarative data. All sim & UI numbers live
// here; effect bodies live in src/systems/abilities.ts.
// ============================================================
import type { AbilityDef } from './types';

export const ABILITIES: Record<string, AbilityDef> = {
  nova: {
    id: 'nova', name: 'Twilight Nova',
    blurb: 'Blasts a target area for 50 damage. Great against packed armies.',
    icon: 'icon_nova', cooldown: 25, mode: 'point',
    castRange: 140, radius: 85, damage: 50, effect: 'nova-blast'
  },
  mend: {
    id: 'mend', name: 'Mend',
    blurb: 'Heals a wounded ally for 60 HP. Casts automatically when ready.',
    icon: 'icon_mend', cooldown: 6, mode: 'unit',
    castRange: 120, radius: 40, heal: 60, requiresWounded: true,
    auto: 'wounded-ally', effect: 'mend-heal'
  },
  emberlash: {
    id: 'emberlash', name: 'Ember Lash',
    blurb: 'Drops a burst of fire for 25 damage in a small area.',
    icon: 'icon_emberlash', cooldown: 12, mode: 'point',
    castRange: 130, radius: 60, damage: 25, effect: 'ember-blast'
  },
  nightshroud: {
    id: 'nightshroud', name: 'Night Shroud',
    blurb: 'Boosts movement speed (+30%) and sight (+2 tiles) for 12s.',
    icon: 'icon_nightshroud', cooldown: 30, mode: 'self', duration: 12,
    buff: { speedMul: 1.3, sightFlat: 2 }, effect: 'shroud-buff'
  }
};