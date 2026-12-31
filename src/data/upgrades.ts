// ============================================================
// Research upgrades. Declarative stat modifiers applied through
// the pipeline in stats.ts — defs are never mutated. researchedAt
// names the buildings hosting the research; requires gates chains.
// Two-tier weapon/armor lines per house plus night-twist techs:
// Ash buys night defence and moonstone hero oaths; Coven buys
// night power and faster moon income.
// ============================================================
import type { UpgradeDef } from './types';

export const UPGRADES: Record<string, UpgradeDef> = {
  // --- Ash Pact: blacksmith-style additive tiers ---
  'iron-edges': {
    id: 'iron-edges', name: 'Iron Edges', cardLabel: 'Edges', faction: 'ash',
    blurb: 'Ash Pact units deal +2 damage.',
    cost: { gold: 150, wood: 40, moon: 0 }, researchTime: 8, researchedAt: ['forge'],
    requires: [], effects: [{ target: { factions: ['ash'] }, stat: 'damage', op: 'add', value: 2 }]
  },
  'iron-edges-2': {
    id: 'iron-edges-2', name: 'Iron Edges II', cardLabel: 'Edges II', faction: 'ash',
    blurb: 'Ash Pact units deal another +2 damage.',
    cost: { gold: 225, wood: 65, moon: 0 }, researchTime: 10, researchedAt: ['forge'],
    requires: ['iron-edges'],
    effects: [{ target: { factions: ['ash'] }, stat: 'damage', op: 'add', value: 2 }]
  },
  'iron-mail': {
    id: 'iron-mail', name: 'Iron Mail', faction: 'ash',
    blurb: 'Ash Pact units gain +2 armour.',
    cost: { gold: 200, wood: 50, moon: 0 }, researchTime: 9, researchedAt: ['forge'],
    requires: ['iron-edges'],
    effects: [{ target: { factions: ['ash'] }, stat: 'armor', op: 'add', value: 2 }]
  },
  'dawn-torches': {
    id: 'dawn-torches', name: 'Dawn Torches', cardLabel: 'Torches', faction: 'ash',
    blurb: 'Ash Pact units see 2 tiles further at night.',
    cost: { gold: 100, wood: 60, moon: 0 }, researchTime: 7, researchedAt: ['tower'],
    requires: [],
    effects: [{ target: { factions: ['ash'] }, stat: 'nightSightFlat', op: 'add', value: 2 }]
  },
  'warden-oath': {
    id: 'warden-oath', name: 'Warden Oath', cardLabel: 'Oath', faction: 'ash',
    blurb: 'Gives your Warden +80 HP and +8 damage.',
    cost: { gold: 100, wood: 0, moon: 40 }, researchTime: 9, researchedAt: ['keep'],
    requires: [],
    effects: [
      { target: { tags: ['hero'] }, stat: 'hp', op: 'add', value: 80 },
      { target: { tags: ['hero'] }, stat: 'damage', op: 'add', value: 8 }
    ]
  },
  // --- Night Coven: night power and moon economy ---
  'night-sprint': {
    id: 'night-sprint', name: 'Night Sprint', cardLabel: 'Sprint', faction: 'coven',
    blurb: 'Coven melee units move 15% faster at night.',
    cost: { gold: 100, wood: 20, moon: 0 }, researchTime: 7, researchedAt: ['shadowhall'],
    requires: [],
    effects: [{ target: { factions: ['coven'], tags: ['melee'] }, stat: 'nightSpeed', op: 'add', value: 0.15 }]
  },
  'moon-ritual': {
    id: 'moon-ritual', name: 'Moon Ritual', cardLabel: 'Ritual', faction: 'coven',
    blurb: 'Adds +0.20x damage multiplier to NightShades at night.',
    cost: { gold: 120, wood: 20, moon: 20 }, researchTime: 8, researchedAt: ['moonshrine'],
    requires: [],
    effects: [{ target: { tags: ['night'] }, stat: 'nightDamage', op: 'add', value: 0.2 }]
  },
  'moon-ritual-2': {
    id: 'moon-ritual-2', name: 'Moon Ritual II', cardLabel: 'Ritual II', faction: 'coven',
    blurb: 'Adds another +0.20x night damage and +10% night speed to NightShades.',
    cost: { gold: 180, wood: 30, moon: 30 }, researchTime: 10, researchedAt: ['moonshrine'],
    requires: ['moon-ritual'],
    effects: [
      { target: { tags: ['night'] }, stat: 'nightDamage', op: 'add', value: 0.2 },
      { target: { tags: ['night'] }, stat: 'nightSpeed', op: 'add', value: 0.1 }
    ]
  },
  'moon-tithe': {
    id: 'moon-tithe', name: 'Moon Tithe', faction: 'coven',
    blurb: 'Keeps produce moonstone 50% faster at night.',
    cost: { gold: 140, wood: 25, moon: 20 }, researchTime: 9, researchedAt: ['moonshrine'],
    requires: [],
    effects: [{ target: { all: true }, stat: 'moonIncome', op: 'add', value: 0.5 }]
  }
};