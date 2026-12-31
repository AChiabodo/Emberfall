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
    blurb: 'Gathers gold and wood, and constructs buildings.',
    role: 'Worker', notes: 'Weak in a fight. Keep them mining and away from raids.',
    cost: { gold: 55, wood: 0, moon: 0 }, trainTime: 5.5, producedAt: ['keep', 'covenkeep'],
    stats: stats(50, 76, 3, 5, 22, 1.2),
    tags: ['worker', 'harvest'], abilities: []
  },
  // --- Ash Pact: sturdy steel, lumber & siege ---
  guard: {
    id: 'guard', name: 'Guard', faction: 'ash',
    blurb: 'Sword-and-shield infantry. Tough front line for the Ash Pact.',
    role: 'Infantry', notes: 'Solid against melee raiders. Put them ahead of your archers.',
    cost: { gold: 120, wood: 15, moon: 0 }, trainTime: 8.5, producedAt: ['barracks'],
    stats: stats(175, 64, 5, 13, 28, 1.0, 2),
    tags: ['melee'], abilities: []
  },
  archer: {
    id: 'archer', name: 'Archer', faction: 'ash',
    blurb: 'Longbowman with great range and steady damage.',
    role: 'Ranged', notes: 'Hits from afar, dies fast up close. Always bring an escort.',
    cost: { gold: 110, wood: 45, moon: 0 }, trainTime: 8.5, producedAt: ['range'],
    stats: stats(75, 68, 6, 12, 160, 1.25),
    tags: ['ranged'], abilities: []
  },
  templar: {
    id: 'templar', name: 'Templar', faction: 'ash',
    blurb: 'Heavy knight in full plate. Slow, but very hard to kill.',
    role: 'Heavy infantry', notes: 'Shrugs off light hits. Weak to kiting and siege fire.',
    cost: { gold: 190, wood: 30, moon: 0 }, trainTime: 12, producedAt: ['barracks'],
    stats: stats(275, 58, 5, 17, 28, 1.1, 4),
    tags: ['melee', 'heavy'], abilities: [], requires: ['forge']
  },
  priest: {
    id: 'priest', name: 'Priest', faction: 'ash',
    blurb: 'Healer who keeps your frontline alive in combat.',
    role: 'Healer', notes: 'No attack of its own. Auto-heals nearby wounded allies.',
    cost: { gold: 145, wood: 25, moon: 0 }, trainTime: 9.5, producedAt: ['sanctum'],
    stats: stats(95, 66, 6, 0, 120, 1.45),
    tags: ['caster', 'support'], abilities: ['mend']
  },
  embercaller: {
    id: 'embercaller', name: 'Embercaller', faction: 'ash',
    blurb: 'Battle mage armed with Ember Lash area damage.',
    role: 'Mage', notes: 'Punishes clumped enemies. Fragile if caught out of position.',
    cost: { gold: 155, wood: 30, moon: 0 }, trainTime: 10.5, producedAt: ['sanctum'],
    stats: stats(85, 64, 6, 9, 135, 1.55),
    tags: ['caster', 'ranged'], abilities: ['emberlash']
  },
  catapult: {
    id: 'catapult', name: 'Catapult', faction: 'ash',
    blurb: 'Slow siege weapon that tears through buildings and towers.',
    role: 'Siege', notes: 'Massive building damage from long range. Needs guards around it.',
    cost: { gold: 160, wood: 95, moon: 0 }, trainTime: 15, producedAt: ['range'],
    stats: stats(165, 44, 7, 40, 210, 2.5),
    tags: ['siege'], abilities: []
  },
  warden: {
    id: 'warden', name: 'Warden', faction: 'ash',
    blurb: 'Ash Pact hero. Can cast Twilight Nova to clear enemy squads.',
    role: 'Hero', notes: 'Limit 1. Strong fighter and even stronger with Warden Oath.',
    cost: { gold: 240, wood: 40, moon: 0 }, trainTime: 18, producedAt: ['keep'],
    stats: stats(380, 80, 7, 25, 30, 0.9, 1),
    tags: ['hero', 'melee'], abilities: ['nova']
  },
  // --- Night Coven: fast dusk raiders & moon-alchemy spikes ---
  moonsinger: {
    id: 'moonsinger', name: 'Moonsinger', cardLabel: 'Singer', faction: 'coven',
    blurb: 'Ranged fighter available day and night.',
    role: 'Ranged', notes: 'Costs no moonstone — your go-to unit while waiting for dusk.',
    cost: { gold: 115, wood: 25, moon: 0 }, trainTime: 8, producedAt: ['covenkeep', 'moonshrine'],
    stats: stats(85, 72, 6, 12, 145, 1.3),
    tags: ['ranged', 'caster'], abilities: []
  },
  nightshade: {
    id: 'nightshade', name: 'NightShade', faction: 'coven',
    blurb: 'Fast night assassin. Gains full vision, damage and speed after dusk.',
    role: 'Raider', notes: 'Recruitable only at night. Great for picking off workers and archers.',
    cost: { gold: 105, wood: 10, moon: 15 }, trainTime: 6.5, producedAt: ['covenkeep', 'shadowhall'],
    stats: stats(105, 102, 7, 14, 26, 0.85),
    tags: ['melee', 'night'], abilities: [], nightVision: true, nightOnly: true
  },
  dreadbrute: {
    id: 'dreadbrute', name: 'Dreadbrute', faction: 'coven',
    blurb: 'Hulking melee brute with huge health and crushing attacks.',
    role: 'Heavy melee', notes: 'Costs plenty of moonstone. Kite it with archers instead of trading blows.',
    cost: { gold: 165, wood: 15, moon: 40 }, trainTime: 12.5, producedAt: ['moonshrine'],
    stats: stats(300, 62, 5, 24, 30, 1.25, 1),
    tags: ['melee', 'heavy'], abilities: []
  },
  moonmender: {
    id: 'moonmender', name: 'Moonmender', cardLabel: 'Mender', faction: 'coven',
    blurb: 'Coven healer that keeps raiding squads fighting longer.',
    role: 'Healer', notes: 'Keeps full sight in the dark. Target it first in enemy armies.',
    cost: { gold: 115, wood: 10, moon: 10 }, trainTime: 9, producedAt: ['moonshrine'],
    stats: stats(95, 70, 6, 0, 120, 1.4),
    tags: ['caster', 'support'], abilities: ['mend'], nightVision: true
  },
  hexmother: {
    id: 'hexmother', name: 'Hexmother', faction: 'coven',
    blurb: 'Night Coven hero. Uses Night Shroud to scout and strike quickly.',
    role: 'Hero', notes: 'Limit 1. Sees clearly at night and leads fast flanking attacks.',
    cost: { gold: 200, wood: 20, moon: 25 }, trainTime: 18, producedAt: ['covenkeep'],
    stats: stats(320, 84, 7, 22, 28, 0.95),
    tags: ['hero', 'melee'], abilities: ['nightshroud'], nightVision: true
  }
};