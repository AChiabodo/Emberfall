// ============================================================
// Mission 1 — The Ash Pact: the 5-8 minute tutorial. Teaches
// select, harvest, build, train, rally, then the first night,
// moonstone and a scripted raid. Everything is data.
// ============================================================
import type { MissionDef } from '../types';

export const MISSION_FIRST_NIGHT: MissionDef = {
  id: 'first-night',
  index: 1,
  title: 'The Ash Pact',
  faction: 'ash',
  unlockedBy: null,
  briefing: {
    title: 'The Ash Pact',
    speaker: 'Warden of the Emberfall',
    paragraphs: [
      'The Accord is signed, but ink dries slow and the dark reads fast.',
      'Raise the Ash Pact on this hill: mine the gold, raise halls, and keep workers moving until the sun drops.',
      'When night falls your Keep will distill moonstone — and the Night Coven will test your walls. Hold until dawn.'
    ]
  },
  outro: 'The raid broke on your walls and the first moonstone is in the lamp. The Pact holds — for now.',
  map: {
    seed: 1337,
    startGold: 350,
    startWood: 180,
    startMoon: 0,
    buildings: [
      { id: 'keep', team: 0, x: 9, y: 52, completed: true },
      { id: 'covenkeep', team: 1, x: 52, y: 9, completed: true }
    ],
    units: [
      { id: 'worker', team: 0, x: 12, y: 53 },
      { id: 'worker', team: 0, x: 8, y: 54 },
      { id: 'worker', team: 0, x: 10, y: 55 },
      { id: 'worker', team: 1, x: 50, y: 10 },
      { id: 'worker', team: 1, x: 51, y: 11 },
      { id: 'worker', team: 1, x: 52, y: 11 }
    ]
  },
  rules: {
    dayT: 20,
    ai: { faction: 'coven', difficulty: 'normal', passiveUntil: 75 }
  },
  objectives: [
    { id: 'select', kind: 'select', text: 'Select your workers.' },
    { id: 'harvest', kind: 'harvest', harvestKind: 'gold', count: 60, text: 'Haul 60 gold from the mine.' },
    { id: 'barracks', kind: 'build', target: 'barracks', text: 'Raise a Barracks.' },
    { id: 'guard', kind: 'train', target: 'guard', text: 'Train a Guard.' },
    { id: 'rally', kind: 'rally', text: 'Set a rally point.' },
    { id: 'night', kind: 'survive', count: 100, hidden: true, text: 'Survive the first night.' }
  ],
  triggers: [
    {
      when: { phase: 'night' },
      actions: [
        { type: 'reveal', objective: 'night' },
        { type: 'narrative', text: 'Night falls. The Keep distills moonstone — and the Coven is coming.' }
      ]
    },
    {
      when: { time: 75 },
      actions: [
        { type: 'spawn', unit: 'nightshade', team: 1, count: 1, near: 'playerKeep' },
        { type: 'hint', text: 'Raider! Put your Guard between it and your workers.' }
      ]
    }
  ],
  hints: {
    select: 'Drag a box, or click units to select them.',
    harvest: 'Workers selected? Right-click a gold tile to send them mining.',
    barracks: 'Choose the Barracks card and click grass — workers must stand on the site.',
    guard: 'Click the Barracks, then the Guard card in the command panel.',
    rally: 'Click the Rally card, then click ground beside your base.',
    night: 'Hold out until dawn — the raid ends with daylight.'
  }
};