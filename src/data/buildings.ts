// ============================================================
// Building roster with asymmetric faction economies:
// - Ash Pact: lumber-heavy fortified limestone halls (higher HP,
//   slower 2.4s/moon Keep drip).
// - Night Coven: cheaper low-wood obsidian structures (lower HP,
//   2x faster 1.2s/moon Coven Keep drip + high-output Distillery).
// Footprints (size) match native 32px/tile art in src/art/buildings.ts.
// ============================================================
import type { BuildingDef } from './types';

export const BUILDINGS: Record<string, BuildingDef> = {
  // --- Ash Pact ---
  keep: {
    id: 'keep', name: 'Keep', faction: 'ash',
    blurb: 'Main hall. Drop-off for gold and wood, trains Workers and the Warden.',
    role: 'Main Hall', notes: 'Generates moonstone slowly at night. Lose it and your economy stops.',
    cost: { gold: 450, wood: 180, moon: 0 }, size: 3, hp: 1100, sight: 6,
    trains: ['worker', 'warden'], researches: ['warden-oath'],
    dropoff: true, moonAtNight: true, moonInterval: 2.4, isKeep: true,
    raisedBy: ['worker'], artSize: [48, 48]
  },
  barracks: {
    id: 'barracks', name: 'Barracks', faction: 'ash',
    blurb: 'Trains Guards and (with a Forge) Templars.',
    role: 'Military', notes: 'Build this first so you can defend your workers.',
    cost: { gold: 220, wood: 90, moon: 0 }, size: 2, hp: 720, sight: 5,
    trains: ['guard', 'templar'], researches: [], dropoff: false, moonAtNight: false,
    raisedBy: ['worker'], artSize: [32, 32]
  },
  range: {
    id: 'range', name: 'Range', faction: 'ash',
    blurb: 'Trains Archers and Catapults.',
    role: 'Military', notes: 'Unlocks ranged and siege units. Requires steady wood income.',
    cost: { gold: 240, wood: 120, moon: 0 }, size: 2, hp: 600, sight: 5,
    trains: ['archer', 'catapult'], researches: [], dropoff: false, moonAtNight: false,
    raisedBy: ['worker'], artSize: [32, 32]
  },
  tower: {
    id: 'tower', name: 'Watchtower', cardLabel: 'Tower', faction: 'ash',
    blurb: 'Shoots nearby enemies automatically. Can upgrade to a Ballista Tower.',
    role: 'Defence', notes: 'Good near mines and choke points to stop night raids.',
    cost: { gold: 180, wood: 65, moon: 0 }, size: 1, hp: 480, sight: 7,
    trains: [], researches: ['dawn-torches'], dropoff: false, moonAtNight: false,
    raisedBy: ['worker'], attack: { damage: 16, range: 195, cooldown: 0.9 },
    upgradesTo: { to: 'ballistatower', cost: { gold: 180, wood: 80, moon: 0 }, time: 10 },
    artSize: [16, 22]
  },
  ballistatower: {
    id: 'ballistatower', name: 'Ballista Tower', cardLabel: 'Ballista', faction: 'ash',
    blurb: 'Heavier tower armed with long-range bolts.',
    role: 'Defence', notes: 'Strong against both raiders and siege engines.',
    cost: { gold: 0, wood: 0, moon: 0 }, size: 1, hp: 600, sight: 8,
    trains: [], researches: [], dropoff: false, moonAtNight: false,
    raisedBy: [], attack: { damage: 28, range: 235, cooldown: 0.8 },
    artSize: [16, 22]
  },
  forge: {
    id: 'forge', name: 'Forge', faction: 'ash',
    blurb: 'Researches weapon and armour upgrades. Unlocks Templars.',
    role: 'Upgrades', notes: 'Every Ash Pact army hits much harder after a Forge.',
    cost: { gold: 220, wood: 80, moon: 0 }, size: 2, hp: 650, sight: 5,
    trains: [],
    researches: ['iron-edges', 'iron-edges-2', 'iron-mail'],
    dropoff: false, moonAtNight: false,
    raisedBy: ['worker'], artSize: [32, 32]
  },
  sanctum: {
    id: 'sanctum', name: 'Ember Sanctum', cardLabel: 'Sanctum', faction: 'ash',
    blurb: 'Trains Priests and Embercallers.',
    role: 'Military', notes: 'Adds healing and area damage behind your frontline.',
    cost: { gold: 220, wood: 90, moon: 0 }, size: 2, hp: 580, sight: 5,
    trains: ['priest', 'embercaller'], researches: [], dropoff: false, moonAtNight: false,
    raisedBy: ['worker'], artSize: [32, 32]
  },
  // --- Night Coven ---
  covenkeep: {
    id: 'covenkeep', name: 'Coven Keep', faction: 'coven',
    blurb: 'Coven main hall. Trains Workers, Moonsingers, NightShades and Hexmother.',
    role: 'Main Hall', notes: 'Produces moonstone twice as fast as an Ash Keep at night.',
    cost: { gold: 420, wood: 110, moon: 0 }, size: 3, hp: 900, sight: 6,
    trains: ['worker', 'moonsinger', 'nightshade', 'hexmother'], researches: [],
    dropoff: true, moonAtNight: true, moonInterval: 1.2, isKeep: true,
    raisedBy: ['worker'], artSize: [48, 48]
  },
  shadowhall: {
    id: 'shadowhall', name: 'Shadow Hall', faction: 'coven',
    blurb: 'Trains NightShades and researches Night Sprint.',
    role: 'Military', notes: 'Cheap way to crank out fast raiders after dusk.',
    cost: { gold: 210, wood: 50, moon: 0 }, size: 2, hp: 580, sight: 5,
    trains: ['nightshade'], researches: ['night-sprint'], dropoff: false, moonAtNight: false,
    raisedBy: ['worker'], artSize: [32, 32]
  },
  moonshrine: {
    id: 'moonshrine', name: 'Moon Shrine', faction: 'coven',
    blurb: 'Trains Moonsingers, Dreadbrutes and Moonmenders.',
    role: 'Military / Tech', notes: 'Also researches moonstone damage and income upgrades.',
    cost: { gold: 240, wood: 65, moon: 0 }, size: 2, hp: 560, sight: 5,
    trains: ['moonsinger', 'dreadbrute', 'moonmender'],
    researches: ['moon-ritual', 'moon-ritual-2', 'moon-tithe'],
    dropoff: false, moonAtNight: false,
    raisedBy: ['worker'], artSize: [32, 32]
  },
  thornspire: {
    id: 'thornspire', name: 'Thorn Spire', faction: 'coven',
    blurb: 'Defensive spire with longer range than a Watchtower.',
    role: 'Defence', notes: 'Cheaper to build, though slightly easier to destroy.',
    cost: { gold: 165, wood: 40, moon: 0 }, size: 1, hp: 380, sight: 7,
    trains: [], researches: [], dropoff: false, moonAtNight: false,
    raisedBy: ['worker'], attack: { damage: 15, range: 210, cooldown: 0.85 },
    artSize: [16, 22]
  },
  moonwell: {
    id: 'moonwell', name: 'Moon Well', faction: 'coven',
    blurb: 'Heals nearby Coven units automatically during the night.',
    role: 'Support', notes: 'Pull battered squads back here between night raids.',
    cost: { gold: 150, wood: 40, moon: 0 }, size: 1, hp: 290, sight: 4,
    trains: [], researches: [], dropoff: false, moonAtNight: false,
    raisedBy: ['worker'],
    aura: { radius: 130, heal: 5, tags: ['melee', 'heavy', 'ranged', 'caster', 'hero', 'night'], nightOnly: true },
    artSize: [16, 22]
  },
  distillery: {
    id: 'distillery', name: 'Moon Distillery', cardLabel: 'Distillery', faction: 'coven',
    blurb: 'Converts 30 gold into 15 moonstone every 12s during the night.',
    role: 'Economy', notes: 'Stops if you run out of gold. Great for fielding extra Dreadbrutes.',
    cost: { gold: 180, wood: 55, moon: 0 }, size: 2, hp: 500, sight: 5,
    trains: [], researches: [], dropoff: false, moonAtNight: false,
    raisedBy: ['worker'],
    refine: { gold: 30, moon: 15, interval: 12, nightOnly: true },
    artSize: [32, 32]
  }
};