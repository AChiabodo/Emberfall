// ============================================================
// Building roster. Footprints (size) must match the art drawn
// at artSize * TILE in src/art/buildings.ts. raisedBy declares
// which units may raise the building; upgradesTo is a tier chain
// that keeps position, queue and rally on completion.
// ============================================================
import type { BuildingDef } from './types';

export const BUILDINGS: Record<string, BuildingDef> = {
  // --- Ash Pact ---
  keep: {
    id: 'keep', name: 'Keep', faction: 'ash',
    blurb: 'Heart of the house: drop-off, moonstone still, hero recruitment.',
    role: 'Keep', notes: 'Losing the keep costs the economy; guard it and keep workers hauling.',
    cost: { gold: 500, moon: 0 }, size: 3, hp: 950, sight: 6,
    trains: ['worker', 'warden'], researches: ['warden-oath'],
    dropoff: true, moonAtNight: true, isKeep: true,
    raisedBy: ['worker'], artSize: [48, 48]
  },
  barracks: {
    id: 'barracks', name: 'Barracks', faction: 'ash',
    blurb: 'Trains line infantry; Templars answer to the Forge.',
    role: 'Production', notes: 'First building after the keep: its guards screen the miners.',
    cost: { gold: 250, moon: 0 }, size: 2, hp: 650, sight: 5,
    trains: ['guard', 'templar'], researches: [], dropoff: false, moonAtNight: false,
    raisedBy: ['worker'], artSize: [32, 32]
  },
  range: {
    id: 'range', name: 'Range', faction: 'ash',
    blurb: 'Trains archers and catapults.',
    role: 'Production', notes: 'Ranged fire and siege for the line; pair with guards.',
    cost: { gold: 300, moon: 0 }, size: 2, hp: 550, sight: 5,
    trains: ['archer', 'catapult'], researches: [], dropoff: false, moonAtNight: false,
    raisedBy: ['worker'], artSize: [32, 32]
  },
  tower: {
    id: 'tower', name: 'Watchtower', cardLabel: 'Tower', faction: 'ash',
    blurb: 'Auto-attacking watchtower. Upgrades into a ballista tower.',
    role: 'Defence', notes: 'Shoots on its own; place near workers to blunt night raids.',
    cost: { gold: 220, moon: 0 }, size: 1, hp: 420, sight: 7,
    trains: [], researches: ['dawn-torches'], dropoff: false, moonAtNight: false,
    raisedBy: ['worker'], attack: { damage: 15, range: 190, cooldown: 0.9 },
    upgradesTo: { to: 'ballistatower', cost: { gold: 200, moon: 0 }, time: 10 },
    artSize: [16, 22]
  },
  ballistatower: {
    id: 'ballistatower', name: 'Ballista Tower', cardLabel: 'Ballista', faction: 'ash',
    blurb: 'Tier-up watchtower: heavier bolts, longer reach.',
    role: 'Defence', notes: 'Upgraded in place; the same tower, harder and farther.',
    cost: { gold: 0, moon: 0 }, size: 1, hp: 520, sight: 8,
    trains: [], researches: [], dropoff: false, moonAtNight: false,
    raisedBy: [], attack: { damage: 26, range: 230, cooldown: 0.8 },
    artSize: [16, 22]
  },
  forge: {
    id: 'forge', name: 'Forge', faction: 'ash',
    blurb: 'Tech building: steel weapon and armour upgrades for the Ash Pact.',
    role: 'Tech', notes: 'Only the Forge sharpens steel — guard it.',
    cost: { gold: 260, moon: 0 }, size: 2, hp: 600, sight: 5,
    trains: [],
    researches: ['iron-edges', 'iron-edges-2', 'iron-mail'],
    dropoff: false, moonAtNight: false,
    raisedBy: ['worker'], artSize: [32, 32]
  },
  sanctum: {
    id: 'sanctum', name: 'Ember Sanctum', cardLabel: 'Sanctum', faction: 'ash',
    blurb: 'Hall of ember-priests: trains Priests and Embercallers.',
    role: 'Caster hall', notes: 'Casters fold to fast raiders — keep a line in front of them.',
    cost: { gold: 260, moon: 0 }, size: 2, hp: 550, sight: 5,
    trains: ['priest', 'embercaller'], researches: [], dropoff: false, moonAtNight: false,
    raisedBy: ['worker'], artSize: [32, 32]
  },
  // --- Night Coven ---
  covenkeep: {
    id: 'covenkeep', name: 'Coven Keep', faction: 'coven',
    blurb: 'Heart of the coven: drop-off, moonstone still, shades and hero.',
    role: 'Keep', notes: 'The coven economy lives and dies with this keep.',
    cost: { gold: 500, moon: 0 }, size: 3, hp: 950, sight: 6,
    trains: ['worker', 'nightshade', 'hexmother'], researches: [],
    dropoff: true, moonAtNight: true, isKeep: true,
    raisedBy: ['worker'], artSize: [48, 48]
  },
  shadowhall: {
    id: 'shadowhall', name: 'Shadow Hall', faction: 'coven',
    blurb: 'Trains shades; researches sprint tech for night raids.',
    role: 'Production', notes: 'Doubles shade output and unlocks the sprint tech.',
    cost: { gold: 250, moon: 0 }, size: 2, hp: 650, sight: 5,
    trains: ['nightshade'], researches: ['night-sprint'], dropoff: false, moonAtNight: false,
    raisedBy: ['worker'], artSize: [32, 32]
  },
  moonshrine: {
    id: 'moonshrine', name: 'Moon Shrine', faction: 'coven',
    blurb: 'Moon-gated tech: singers, brutes, menders and moon rituals.',
    role: 'Tech', notes: 'Spends moonstone on troops and rituals; needs night income.',
    cost: { gold: 300, moon: 0 }, size: 2, hp: 600, sight: 5,
    trains: ['moonsinger', 'dreadbrute', 'moonmender'],
    researches: ['moon-ritual', 'moon-ritual-2', 'moon-tithe'],
    dropoff: false, moonAtNight: false,
    raisedBy: ['worker'], artSize: [32, 32]
  },
  thornspire: {
    id: 'thornspire', name: 'Thorn Spire', faction: 'coven',
    blurb: 'Auto-attacking spire of barbed moon-thorn.',
    role: 'Defence', notes: 'Static thorn fire; cats and ranged units crack it safely.',
    cost: { gold: 220, moon: 0 }, size: 1, hp: 420, sight: 7,
    trains: [], researches: [], dropoff: false, moonAtNight: false,
    raisedBy: ['worker'], attack: { damage: 14, range: 200, cooldown: 0.9 },
    artSize: [16, 22]
  },
  moonwell: {
    id: 'moonwell', name: 'Moon Well', faction: 'coven',
    blurb: 'Utility: at night, mends nearby coven units standing beside it.',
    role: 'Utility', notes: 'Night-only heal aura; raids park beside it to recover.',
    cost: { gold: 180, moon: 0 }, size: 1, hp: 300, sight: 4,
    trains: [], researches: [], dropoff: false, moonAtNight: false,
    raisedBy: ['worker'],
    aura: { radius: 120, heal: 3, tags: ['melee', 'heavy', 'ranged', 'caster', 'hero', 'night'], nightOnly: true },
    artSize: [16, 22]
  },
  distillery: {
    id: 'distillery', name: 'Moon Distillery', cardLabel: 'Distillery', faction: 'coven',
    blurb: 'Alchemy of the dark: at night it transmutes gold into moonstone.',
    role: 'Refinery', notes: 'A second night economy paid in gold — it stalls when the war chest empties, so guard it.',
    cost: { gold: 200, moon: 0 }, size: 2, hp: 550, sight: 5,
    trains: [], researches: [], dropoff: false, moonAtNight: false,
    raisedBy: ['worker'],
    refine: { gold: 40, moon: 10, interval: 18, nightOnly: true },
    artSize: [32, 32]
  }
};