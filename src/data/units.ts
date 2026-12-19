// ============================================================
// Unit roster. One record per unit id; behaviour (night rules,
// veterancy, training gates) is declared here, never branched
// on in gameplay code. Numbers are balance data — tune here.
// ============================================================
import type { UnitDef } from './types';

const stats = (hp: number, speed: number, sight: number, damage: number,
  range: number, cooldown: number, armor = 0) => ({ hp, speed, sight, damage, range, cooldown, armor });

export const UNITS: Record<string, UnitDef> = {
  worker: {
    id: 'worker', name: 'Worker', faction: 'both',
    blurb: 'Hauls gold from mines and raises buildings.',
    cost: { gold: 60, moon: 0 }, trainTime: 6, producedAt: ['keep'],
    stats: stats(50, 72, 3, 5, 22, 1.2),
    tags: ['worker', 'harvest'], abilities: []
  },
  guard: {
    id: 'guard', name: 'Guard', faction: 'ash',
    blurb: 'Line infantry with shield and sword. Holds the line.',
    cost: { gold: 130, moon: 0 }, trainTime: 9, producedAt: ['barracks'],
    stats: stats(140, 66, 5, 13, 28, 1.0),
    tags: ['melee'], abilities: []
  },
  archer: {
    id: 'archer', name: 'Archer', faction: 'ash',
    blurb: 'Long bow from behind the line. Fragile up close.',
    cost: { gold: 150, moon: 0 }, trainTime: 9, producedAt: ['range'],
    stats: stats(75, 68, 6, 11, 150, 1.3),
    tags: ['ranged'], abilities: []
  },
  nightshade: {
    id: 'nightshade', name: 'NightShade', faction: 'coven',
    blurb: 'Fast raider that sees the dark and strikes harder after dusk.',
    cost: { gold: 90, moon: 25 }, trainTime: 7, producedAt: ['keep'],
    stats: stats(100, 100, 7, 17, 26, 0.75),
    tags: ['melee', 'night'], abilities: [], nightVision: true, nightOnly: true
  },
  warden: {
    id: 'warden', name: 'Warden', faction: 'ash',
    blurb: 'Hero of the Ash Pact. Wields the Twilight Nova.',
    cost: { gold: 250, moon: 0 }, trainTime: 20, producedAt: ['keep'],
    stats: stats(340, 80, 7, 24, 30, 0.9),
    tags: ['hero', 'melee'], abilities: ['nova']
  }
};