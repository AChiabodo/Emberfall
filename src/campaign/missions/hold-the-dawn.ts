// ============================================================
// Mission 2 — Hold the Dawn: defence against two scripted
// night waves. Teaches that night is the pressure window and
// that the economy must survive it.
// ============================================================
import type { MissionDef } from '../types';

export const MISSION_HOLD_THE_DAWN: MissionDef = {
  id: 'hold-the-dawn',
  index: 2,
  title: 'Hold the Dawn',
  faction: 'ash',
  unlockedBy: 'first-night',
  briefing: {
    title: 'Hold the Dawn',
    speaker: 'Warden of the Emberfall',
    paragraphs: [
      'The Coven learned from the first raid. They will come twice: once with the first dark, once before the second dawn.',
      'Your halls are raised and two guards stand with you. Mine fast, reinforce, and let the moonstone pay for it.',
      'Two nights. Hold the dawn.'
    ]
  },
  outro: 'Two raids, two dawns. The Coven fall back to the deep woods to count their dead.',
  map: {
    seed: 4242,
    startGold: 500,
    startWood: 220,
    startMoon: 0,
    buildings: [
      { id: 'keep', team: 0, x: 9, y: 52, completed: true },
      { id: 'barracks', team: 0, x: 12, y: 52, completed: true },
      { id: 'covenkeep', team: 1, x: 52, y: 9, completed: true }
    ],
    units: [
      { id: 'worker', team: 0, x: 12, y: 55 },
      { id: 'worker', team: 0, x: 8, y: 55 },
      { id: 'guard', team: 0, x: 13, y: 54 },
      { id: 'guard', team: 0, x: 14, y: 55 },
      { id: 'worker', team: 1, x: 50, y: 10 },
      { id: 'worker', team: 1, x: 51, y: 11 },
      { id: 'worker', team: 1, x: 52, y: 11 }
    ]
  },
  rules: {
    dayT: 30,
    ai: { faction: 'coven', difficulty: 'normal', passiveUntil: 210 }
  },
  objectives: [
    { id: 'survive', kind: 'survive', count: 215, text: 'Survive two nights.' },
    { id: 'haul', kind: 'harvest', harvestKind: 'gold', count: 250, optional: true, text: 'Haul 250 gold (optional).' }
  ],
  triggers: [
    {
      when: { time: 50 },
      actions: [
        { type: 'spawn', unit: 'nightshade', team: 1, count: 3, near: 'playerKeep' },
        { type: 'narrative', text: 'First wave at the wall. Guards, hold the line.' }
      ]
    },
    {
      when: { time: 90 },
      actions: [{ type: 'narrative', text: 'They regroup for a second push before the next dawn.' }]
    },
    {
      when: { time: 165 },
      actions: [
        { type: 'spawn', unit: 'nightshade', team: 1, count: 2, near: 'playerKeep' },
        { type: 'hint', text: 'Final wave. Moonstone units hit harder after dusk.' }
      ]
    }
  ],
  hints: {
    survive: 'Workers keep mining through the nights — economy wins wars.',
    haul: 'Extra gold buys guards faster than towers.'
  }
};