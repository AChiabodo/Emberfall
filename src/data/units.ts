// ============================================================
// Unit roster. One record per unit id; behaviour (night rules,
// veterancy, training gates) is declared here, never branched
// on in gameplay code. Numbers are balance data — tune here.
// Roles/tags drive the AI mix, upgrade targeting and counters:
// melee trades with melee, ranged out-ranges melee, heavy soaks
// while siege cracks buildings, casters support from behind.
// ============================================================
import type { UnitDef } from './types';

const stats = (hp: number, speed: number, sight: number, damage: number,
  range: number, cooldown: number, armor = 0) => ({ hp, speed, sight, damage, range, cooldown, armor });

export const UNITS: Record<string, UnitDef> = {
  worker: {
    id: 'worker', name: 'Worker', faction: 'both',
    blurb: 'Hauls gold from mines and raises buildings.',
    role: 'Worker', notes: 'Keep them alive: no workers, no economy and no buildings to raise.',
    cost: { gold: 60, moon: 0 }, trainTime: 6, producedAt: ['keep', 'covenkeep'],
    stats: stats(50, 72, 3, 5, 22, 1.2),
    tags: ['worker', 'harvest'], abilities: []
  },
  // --- Ash Pact ---
  guard: {
    id: 'guard', name: 'Guard', faction: 'ash',
    blurb: 'Line infantry with shield and sword. Holds the line.',
    role: 'Line infantry', notes: 'Cheap wall of steel: screens archers and casters from raiders.',
    cost: { gold: 130, moon: 0 }, trainTime: 9, producedAt: ['barracks'],
    stats: stats(140, 66, 5, 13, 28, 1.0),
    tags: ['melee'], abilities: []
  },
  archer: {
    id: 'archer', name: 'Archer', faction: 'ash',
    blurb: 'Long bow from behind the line. Fragile up close.',
    role: 'Ranged', notes: 'Out-ranges every melee unit; screen it, or fast raiders close the gap.',
    cost: { gold: 150, moon: 0 }, trainTime: 9, producedAt: ['range'],
    stats: stats(75, 68, 6, 11, 150, 1.3),
    tags: ['ranged'], abilities: []
  },
  templar: {
    id: 'templar', name: 'Templar', faction: 'ash',
    blurb: 'Heavy infantry in forged plate. Slow, armoured, relentless.',
    role: 'Heavy infantry', notes: 'Armour blunts small hits; bring siege or massed archers against it.',
    cost: { gold: 200, moon: 0 }, trainTime: 12, producedAt: ['barracks'],
    stats: stats(220, 60, 5, 16, 28, 1.1, 2),
    tags: ['melee', 'heavy'], abilities: [], requires: ['forge']
  },
  priest: {
    id: 'priest', name: 'Priest', faction: 'ash',
    blurb: 'Mends wounded allies with ember-light. Never fights alone.',
    role: 'Support caster', notes: 'Mends the line mid-fight; loses to anything that reaches it.',
    cost: { gold: 160, moon: 0 }, trainTime: 10, producedAt: ['sanctum'],
    stats: stats(90, 66, 6, 0, 120, 1.5),
    tags: ['caster', 'support'], abilities: ['mend']
  },
  embercaller: {
    id: 'embercaller', name: 'Embercaller', faction: 'ash',
    blurb: 'Calls burning light down on a point. Powerful, slow to recharge.',
    role: 'Battle caster', notes: 'Bursts clustered troops; spread your army or eat the blast.',
    cost: { gold: 170, moon: 0 }, trainTime: 11, producedAt: ['sanctum'],
    stats: stats(85, 64, 6, 8, 130, 1.6),
    tags: ['caster', 'ranged'], abilities: ['emberlash']
  },
  catapult: {
    id: 'catapult', name: 'Catapult', faction: 'ash',
    blurb: 'Siege engine. Hurls a bound stone that cracks walls and towers.',
    role: 'Siege', notes: 'Cracks buildings from range; defenceless until an escort arrives.',
    cost: { gold: 220, moon: 0 }, trainTime: 16, producedAt: ['range'],
    stats: stats(160, 44, 5, 34, 200, 2.6),
    tags: ['siege'], abilities: []
  },
  warden: {
    id: 'warden', name: 'Warden', faction: 'ash',
    blurb: 'Hero of the Ash Pact. Wields the Twilight Nova.',
    role: 'Hero', notes: 'One per side; the Nova clears tight formations on a cooldown.',
    cost: { gold: 250, moon: 0 }, trainTime: 20, producedAt: ['keep'],
    stats: stats(340, 80, 7, 24, 30, 0.9),
    tags: ['hero', 'melee'], abilities: ['nova']
  },
  // --- Night Coven ---
  nightshade: {
    id: 'nightshade', name: 'NightShade', faction: 'coven',
    blurb: 'Fast raider that sees the dark and strikes harder after dusk.',
    role: 'Skirmisher', notes: 'Wins night fights; torches and towers blunt its dusk bonus.',
    cost: { gold: 90, moon: 25 }, trainTime: 7, producedAt: ['covenkeep', 'shadowhall'],
    stats: stats(100, 100, 7, 17, 26, 0.75),
    tags: ['melee', 'night'], abilities: [], nightVision: true, nightOnly: true
  },
  moonsinger: {
    id: 'moonsinger', name: 'Moonsinger', cardLabel: 'Singer', faction: 'coven',
    blurb: 'Casts arrows of frozen moonlight from beyond the line.',
    role: 'Ranged', notes: 'Out-ranges guards but folds to fast melee in the same dark.',
    cost: { gold: 140, moon: 20 }, trainTime: 10, producedAt: ['moonshrine'],
    stats: stats(85, 66, 6, 12, 140, 1.4),
    tags: ['ranged', 'caster'], abilities: []
  },
  dreadbrute: {
    id: 'dreadbrute', name: 'Dreadbrute', faction: 'coven',
    blurb: 'Monstrous heavy paid in moonstone. Soaks hits and crushes line.',
    role: 'Monster', notes: 'Moonstone-priced wall-breaker; kite it with ranged fire.',
    cost: { gold: 180, moon: 60 }, trainTime: 14, producedAt: ['moonshrine'],
    stats: stats(320, 58, 5, 26, 30, 1.3, 1),
    tags: ['melee', 'heavy'], abilities: []
  },
  moonmender: {
    id: 'moonmender', name: 'Moonmender', cardLabel: 'Mender', faction: 'coven',
    blurb: 'Weaves moonlight into flesh. Mends the raiding party at night.',
    role: 'Support caster', notes: 'Keeps night raids alive; burn it down before the heal lands.',
    cost: { gold: 130, moon: 25 }, trainTime: 10, producedAt: ['moonshrine'],
    stats: stats(90, 66, 6, 0, 120, 1.5),
    tags: ['caster', 'support'], abilities: ['mend'], nightVision: true
  },
  hexmother: {
    id: 'hexmother', name: 'Hexmother', faction: 'coven',
    blurb: 'Hero of the Coven. Wraps herself and her shades in night shroud.',
    role: 'Hero', notes: 'One per side; Night Shroud makes her a fast, hard-to-pin target.',
    cost: { gold: 220, moon: 30 }, trainTime: 20, producedAt: ['covenkeep'],
    stats: stats(300, 78, 7, 20, 28, 1.0),
    tags: ['hero', 'melee'], abilities: ['nightshroud'], nightVision: true
  }
};