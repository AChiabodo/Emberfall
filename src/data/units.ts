// ============================================================
// Unit roster with asymmetric Ash Pact vs. Night Coven balance.
// - Ash Pact: heavy Gold + Wood steel-and-fortress line (higher
//   HP/armor, stronger siege, moonstone is a luxury bonus).
// - Night Coven: swift Gold/low-Wood ambushers & alchemy.
//   Moonsinger costs NO moonstone so Coven stays active by day;
//   NightShade, Dreadbrute and Moonmender spend Coven's rich
//   night moonstone flow for devastating dusk power spikes.
// ============================================================
import type { UnitDef } from './types';

const stats = (hp: number, speed: number, sight: number, damage: number,
  range: number, cooldown: number, armor = 0) => ({ hp, speed, sight, damage, range, cooldown, armor });

export const UNITS: Record<string, UnitDef> = {
  worker: {
    id: 'worker', name: 'Worker', faction: 'both',
    blurb: 'Hauls gold from mines, chops lumber from trees, raises buildings.',
    role: 'Worker', notes: 'Right-click gold mines or trees to gather; keep workers safe.',
    cost: { gold: 55, wood: 0, moon: 0 }, trainTime: 5.5, producedAt: ['keep', 'covenkeep'],
    stats: stats(50, 76, 3, 5, 22, 1.2),
    tags: ['worker', 'harvest'], abilities: []
  },
  // --- Ash Pact: sturdy steel, lumber & siege ---
  guard: {
    id: 'guard', name: 'Guard', faction: 'ash',
    blurb: 'Armoured line infantry with shield and sword. Holds the line.',
    role: 'Line infantry', notes: 'Durable steel wall: screens archers and casters from raiders.',
    cost: { gold: 120, wood: 15, moon: 0 }, trainTime: 8.5, producedAt: ['barracks'],
    stats: stats(155, 64, 5, 13, 28, 1.0, 1),
    tags: ['melee'], abilities: []
  },
  archer: {
    id: 'archer', name: 'Archer', faction: 'ash',
    blurb: 'Long bow from behind the line. Costs timber, out-ranges foes.',
    role: 'Ranged', notes: 'Longest infantry reach; screen it or fast raiders close the gap.',
    cost: { gold: 110, wood: 45, moon: 0 }, trainTime: 8.5, producedAt: ['range'],
    stats: stats(75, 68, 6, 12, 160, 1.25),
    tags: ['ranged'], abilities: []
  },
  templar: {
    id: 'templar', name: 'Templar', faction: 'ash',
    blurb: 'Heavy crusader in forged plate. Slow, towering, relentless.',
    role: 'Heavy infantry', notes: 'Heavy armour blunts raiders; kite or focus with siege.',
    cost: { gold: 190, wood: 30, moon: 0 }, trainTime: 12, producedAt: ['barracks'],
    stats: stats(250, 58, 5, 17, 28, 1.1, 3),
    tags: ['melee', 'heavy'], abilities: [], requires: ['forge']
  },
  priest: {
    id: 'priest', name: 'Priest', faction: 'ash',
    blurb: 'Mends wounded allies with ember-light. Never fights alone.',
    role: 'Support caster', notes: 'Auto-mends the line mid-fight; protect it from flanking shades.',
    cost: { gold: 145, wood: 25, moon: 0 }, trainTime: 9.5, producedAt: ['sanctum'],
    stats: stats(95, 66, 6, 0, 120, 1.45),
    tags: ['caster', 'support'], abilities: ['mend']
  },
  embercaller: {
    id: 'embercaller', name: 'Embercaller', faction: 'ash',
    blurb: 'Calls burning light down on clustered foes.',
    role: 'Battle caster', notes: 'Devastating AoE burst; spread your squad or eat the blast.',
    cost: { gold: 155, wood: 30, moon: 0 }, trainTime: 10.5, producedAt: ['sanctum'],
    stats: stats(85, 64, 6, 9, 135, 1.55),
    tags: ['caster', 'ranged'], abilities: ['emberlash']
  },
  catapult: {
    id: 'catapult', name: 'Catapult', faction: 'ash',
    blurb: 'Timber siege engine. Hurls boulders that shatter walls and spires.',
    role: 'Siege', notes: 'Cracks bases from afar; heavy wood cost, needs an escort.',
    cost: { gold: 160, wood: 95, moon: 0 }, trainTime: 15, producedAt: ['range'],
    stats: stats(165, 44, 5, 40, 210, 2.5),
    tags: ['siege'], abilities: []
  },
  warden: {
    id: 'warden', name: 'Warden', faction: 'ash',
    blurb: 'Hero of the Ash Pact. Wields the Twilight Nova.',
    role: 'Hero', notes: 'One per side; Nova wipes tight formations on a cooldown.',
    cost: { gold: 240, wood: 40, moon: 0 }, trainTime: 18, producedAt: ['keep'],
    stats: stats(380, 80, 7, 25, 30, 0.9, 1),
    tags: ['hero', 'melee'], abilities: ['nova']
  },
  // --- Night Coven: fast dusk raiders & moon-alchemy spikes ---
  moonsinger: {
    id: 'moonsinger', name: 'Moonsinger', cardLabel: 'Singer', faction: 'coven',
    blurb: 'Day-and-night acolyte firing shards of cold moonlight.',
    role: 'Ranged', notes: 'Coven backbone — costs no moonstone, so keep recruiting all day.',
    cost: { gold: 115, wood: 25, moon: 0 }, trainTime: 8, producedAt: ['covenkeep', 'moonshrine'],
    stats: stats(85, 72, 6, 12, 145, 1.3),
    tags: ['ranged', 'caster'], abilities: []
  },
  nightshade: {
    id: 'nightshade', name: 'NightShade', faction: 'coven',
    blurb: 'Blazingly fast dusk assassin that sees the dark and shreds flanks.',
    role: 'Skirmisher', notes: 'Recruited at night; lethal vs archers, blunted by towers and armour.',
    cost: { gold: 80, wood: 10, moon: 15 }, trainTime: 6, producedAt: ['covenkeep', 'shadowhall'],
    stats: stats(105, 106, 7, 18, 26, 0.7),
    tags: ['melee', 'night'], abilities: [], nightVision: true, nightOnly: true
  },
  dreadbrute: {
    id: 'dreadbrute', name: 'Dreadbrute', faction: 'coven',
    blurb: 'Towering moon-fed monstrosity. Crushes shield lines with raw bulk.',
    role: 'Monster', notes: 'Moonstone wall-breaker; enormous HP pool, kite with archers.',
    cost: { gold: 165, wood: 15, moon: 40 }, trainTime: 12.5, producedAt: ['moonshrine'],
    stats: stats(360, 62, 5, 29, 30, 1.25, 1),
    tags: ['melee', 'heavy'], abilities: []
  },
  moonmender: {
    id: 'moonmender', name: 'Moonmender', cardLabel: 'Mender', faction: 'coven',
    blurb: 'Weaves moonlight into flesh. Keeps night raids on their feet.',
    role: 'Support caster', notes: 'Keeps Coven monsters alive; burn it down before the heal lands.',
    cost: { gold: 115, wood: 10, moon: 10 }, trainTime: 9, producedAt: ['moonshrine'],
    stats: stats(95, 70, 6, 0, 120, 1.4),
    tags: ['caster', 'support'], abilities: ['mend'], nightVision: true
  },
  hexmother: {
    id: 'hexmother', name: 'Hexmother', faction: 'coven',
    blurb: 'Hero of the Coven. Wraps herself in Night Shroud to outpace pursuit.',
    role: 'Hero', notes: 'One per side; Night Shroud turns her into a terrifying dusk hunter.',
    cost: { gold: 200, wood: 20, moon: 25 }, trainTime: 18, producedAt: ['covenkeep'],
    stats: stats(320, 84, 7, 22, 28, 0.95),
    tags: ['hero', 'melee'], abilities: ['nightshroud'], nightVision: true
  }
};