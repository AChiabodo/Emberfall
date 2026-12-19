// ============================================================
// Building roster. Footprints (size) must match the art drawn
// at artSize * TILE in src/art/buildings.ts. raisedBy declares
// which units may raise the building; upgradesTo is a tier chain.
// ============================================================
import type { BuildingDef } from './types';

export const BUILDINGS: Record<string, BuildingDef> = {
  keep: {
    id: 'keep', name: 'Keep', faction: 'both',
    blurb: 'Heart of the house: drop-off, moonstone still, hero and shade recruitment.',
    cost: { gold: 500, moon: 0 }, size: 3, hp: 950, sight: 6,
    trains: ['worker', 'warden', 'nightshade'], researches: [],
    dropoff: true, moonAtNight: true, isKeep: true,
    raisedBy: ['worker'], artSize: [48, 48]
  },
  barracks: {
    id: 'barracks', name: 'Barracks', faction: 'both',
    blurb: 'Trains line infantry.',
    cost: { gold: 250, moon: 0 }, size: 2, hp: 650, sight: 5,
    trains: ['guard'], researches: [], dropoff: false, moonAtNight: false,
    raisedBy: ['worker'], artSize: [32, 32]
  },
  range: {
    id: 'range', name: 'Range', faction: 'both',
    blurb: 'Trains archers.',
    cost: { gold: 300, moon: 0 }, size: 2, hp: 550, sight: 5,
    trains: ['archer'], researches: [], dropoff: false, moonAtNight: false,
    raisedBy: ['worker'], artSize: [32, 32]
  },
  tower: {
    id: 'tower', name: 'Watchtower', faction: 'both',
    blurb: 'Auto-attacking watchtower.',
    cost: { gold: 220, moon: 0 }, size: 1, hp: 420, sight: 7,
    trains: [], researches: [], dropoff: false, moonAtNight: false,
    raisedBy: ['worker'], attack: { damage: 15, range: 190, cooldown: 0.9 },
    artSize: [16, 22]
  }
};