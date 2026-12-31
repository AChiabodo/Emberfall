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
    blurb: 'Heart of the house: gold/wood drop-off, moonstone still, hero.',
    role: 'Keep', notes: 'Losing the keep halts your economy; guard it and expand early.',
    cost: { gold: 450, wood: 180, moon: 0 }, size: 3, hp: 1100, sight: 6,
    trains: ['worker', 'warden'], researches: ['warden-oath'],
    dropoff: true, moonAtNight: true, moonInterval: 2.4, isKeep: true,
    raisedBy: ['worker'], artSize: [48, 48]
  },
  barracks: {
    id: 'barracks', name: 'Barracks', faction: 'ash',
    blurb: 'Trains sturdy Guards and forged Templars.',
    role: 'Production', notes: 'First building after the keep: its steel line screens miners.',
    cost: { gold: 220, wood: 90, moon: 0 }, size: 2, hp: 720, sight: 5,
    trains: ['guard', 'templar'], researches: [], dropoff: false, moonAtNight: false,
    raisedBy: ['worker'], artSize: [32, 32]
  },
  range: {
    id: 'range', name: 'Range', faction: 'ash',
    blurb: 'Trains long-reach Archers and timber Catapults.',
    role: 'Production', notes: 'Ranged fire and siege; demands steady lumber harvesting.',
    cost: { gold: 240, wood: 120, moon: 0 }, size: 2, hp: 600, sight: 5,
    trains: ['archer', 'catapult'], researches: [], dropoff: false, moonAtNight: false,
    raisedBy: ['worker'], artSize: [32, 32]
  },
  tower: {
    id: 'tower', name: 'Watchtower', cardLabel: 'Tower', faction: 'ash',
    blurb: 'Fortified watchtower. Upgrades into a Ballista Tower.',
    role: 'Defence', notes: 'Sturdy auto-attacking bastion; place near workers against raids.',
    cost: { gold: 180, wood: 65, moon: 0 }, size: 1, hp: 480, sight: 7,
    trains: [], researches: ['dawn-torches'], dropoff: false, moonAtNight: false,
    raisedBy: ['worker'], attack: { damage: 16, range: 195, cooldown: 0.9 },
    upgradesTo: { to: 'ballistatower', cost: { gold: 180, wood: 80, moon: 0 }, time: 10 },
    artSize: [16, 22]
  },
  ballistatower: {
    id: 'ballistatower', name: 'Ballista Tower', cardLabel: 'Ballista', faction: 'ash',
    blurb: 'Tier-up bastion: heavy bolts and extended dusk reach.',
    role: 'Defence', notes: 'Upgraded in place; crushes raiders and threatens siege engines.',
    cost: { gold: 0, wood: 0, moon: 0 }, size: 1, hp: 600, sight: 8,
    trains: [], researches: [], dropoff: false, moonAtNight: false,
    raisedBy: [], attack: { damage: 28, range: 235, cooldown: 0.8 },
    artSize: [16, 22]
  },
  forge: {
    id: 'forge', name: 'Forge', faction: 'ash',
    blurb: 'Tech building: steel weapon and armour tiers for Ash Pact.',
    role: 'Tech', notes: 'Unlocks Templars and two weapon tiers; guard it fiercely.',
    cost: { gold: 220, wood: 80, moon: 0 }, size: 2, hp: 650, sight: 5,
    trains: [],
    researches: ['iron-edges', 'iron-edges-2', 'iron-mail'],
    dropoff: false, moonAtNight: false,
    raisedBy: ['worker'], artSize: [32, 32]
  },
  sanctum: {
    id: 'sanctum', name: 'Ember Sanctum', cardLabel: 'Sanctum', faction: 'ash',
    blurb: 'Hall of ember-priests: trains Priests and Embercallers.',
    role: 'Caster hall', notes: 'Mends the line and blasts tight enemy packs.',
    cost: { gold: 220, wood: 90, moon: 0 }, size: 2, hp: 580, sight: 5,
    trains: ['priest', 'embercaller'], researches: [], dropoff: false, moonAtNight: false,
    raisedBy: ['worker'], artSize: [32, 32]
  },
  // --- Night Coven ---
  covenkeep: {
    id: 'covenkeep', name: 'Coven Keep', faction: 'coven',
    blurb: 'Heart of the coven: rapid night moonstone still, shades & hero.',
    role: 'Keep', notes: 'Distills moonstone twice as fast as Ash Keeps — protect it.',
    cost: { gold: 420, wood: 110, moon: 0 }, size: 3, hp: 900, sight: 6,
    trains: ['worker', 'moonsinger', 'nightshade', 'hexmother'], researches: [],
    dropoff: true, moonAtNight: true, moonInterval: 1.2, isKeep: true,
    raisedBy: ['worker'], artSize: [48, 48]
  },
  shadowhall: {
    id: 'shadowhall', name: 'Shadow Hall', faction: 'coven',
    blurb: 'Trains NightShades; researches Night Sprint.',
    role: 'Production', notes: 'Cheap low-wood hall that floods the map after dusk.',
    cost: { gold: 210, wood: 50, moon: 0 }, size: 2, hp: 580, sight: 5,
    trains: ['nightshade'], researches: ['night-sprint'], dropoff: false, moonAtNight: false,
    raisedBy: ['worker'], artSize: [32, 32]
  },
  moonshrine: {
    id: 'moonshrine', name: 'Moon Shrine', faction: 'coven',
    blurb: 'Trains Moonsingers, Dreadbrutes, Moonmenders & moon rituals.',
    role: 'Tech', notes: 'Core Coven hall: powers both daytime defence and night monsters.',
    cost: { gold: 240, wood: 65, moon: 0 }, size: 2, hp: 560, sight: 5,
    trains: ['moonsinger', 'dreadbrute', 'moonmender'],
    researches: ['moon-ritual', 'moon-ritual-2', 'moon-tithe'],
    dropoff: false, moonAtNight: false,
    raisedBy: ['worker'], artSize: [32, 32]
  },
  thornspire: {
    id: 'thornspire', name: 'Thorn Spire', faction: 'coven',
    blurb: 'Auto-attacking spire of barbed obsidian thorn.',
    role: 'Defence', notes: 'Cheaper & longer-range than Watchtower, slightly frailer.',
    cost: { gold: 165, wood: 40, moon: 0 }, size: 1, hp: 380, sight: 7,
    trains: [], researches: [], dropoff: false, moonAtNight: false,
    raisedBy: ['worker'], attack: { damage: 15, range: 210, cooldown: 0.85 },
    artSize: [16, 22]
  },
  moonwell: {
    id: 'moonwell', name: 'Moon Well', faction: 'coven',
    blurb: 'Utility: rapidly mends nearby Coven units during the night.',
    role: 'Utility', notes: 'Night-only heal aura (5/s); pull wounded raiders back beside it.',
    cost: { gold: 150, wood: 40, moon: 0 }, size: 1, hp: 290, sight: 4,
    trains: [], researches: [], dropoff: false, moonAtNight: false,
    raisedBy: ['worker'],
    aura: { radius: 130, heal: 5, tags: ['melee', 'heavy', 'ranged', 'caster', 'hero', 'night'], nightOnly: true },
    artSize: [16, 22]
  },
  distillery: {
    id: 'distillery', name: 'Moon Distillery', cardLabel: 'Distillery', faction: 'coven',
    blurb: 'Blood alchemy: at night transmutes 30 gold into 15 moonstone.',
    role: 'Refinery', notes: 'High-output Coven night engine — turns excess gold into monsters.',
    cost: { gold: 180, wood: 55, moon: 0 }, size: 2, hp: 500, sight: 5,
    trains: [], researches: [], dropoff: false, moonAtNight: false,
    raisedBy: ['worker'],
    refine: { gold: 30, moon: 15, interval: 12, nightOnly: true },
    artSize: [32, 32]
  }
};