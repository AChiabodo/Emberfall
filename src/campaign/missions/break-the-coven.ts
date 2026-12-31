// ============================================================
// Mission 3 — Break the Coven: the counterattack. Push out of
// your hill and raze the enemy Keep. Teaches offence, army
// composition and that the Coven fight the same night war.
// ============================================================
import type { MissionDef } from '../types';

export const MISSION_BREAK_THE_COVEN: MissionDef = {
  id: 'break-the-coven',
  index: 3,
  title: 'Break the Coven',
  faction: 'ash',
  unlockedBy: 'hold-the-dawn',
  briefing: {
    title: 'Break the Coven',
    speaker: 'Warden of the Emberfall',
    paragraphs: [
      'Enough defence. The Coven Keep sits across the map behind thorn spires, and it will not raze itself.',
      'Your Warden walks with you. Fortify, muster an army, and march it south before the dark does your work for you.',
      'Raze the Coven Keep and the war ends in ash.'
    ]
  },
  outro: 'The Coven Keep burns behind you. The Night Coven sue for the Accord in morning light.',
  map: {
    seed: 9001,
    startGold: 800,
    startWood: 360,
    startMoon: 100,
    buildings: [
      { id: 'keep', team: 0, x: 9, y: 52, completed: true },
      { id: 'barracks', team: 0, x: 12, y: 52, completed: true },
      { id: 'range', team: 0, x: 12, y: 48, completed: true },
      { id: 'covenkeep', team: 1, x: 52, y: 9, completed: true },
      { id: 'thornspire', team: 1, x: 50, y: 12, completed: true },
      { id: 'thornspire', team: 1, x: 48, y: 14, completed: true }
    ],
    units: [
      { id: 'worker', team: 0, x: 12, y: 55 },
      { id: 'worker', team: 0, x: 8, y: 55 },
      { id: 'guard', team: 0, x: 13, y: 54 },
      { id: 'archer', team: 0, x: 14, y: 54 },
      { id: 'warden', team: 0, x: 11, y: 55 },
      { id: 'nightshade', team: 1, x: 50, y: 12 },
      { id: 'nightshade', team: 1, x: 49, y: 13 }
    ]
  },
  rules: {
    dayT: 10,
    ai: { faction: 'coven', difficulty: 'normal', passiveUntil: 20 }
  },
  objectives: [
    { id: 'raze', kind: 'raze', target: 'covenkeep', count: 1, text: 'Raze the Coven Keep.' },
    { id: 'cull', kind: 'kill', count: 8, optional: true, text: 'Cut down 8 Coven fighters (optional).' }
  ],
  triggers: [
    {
      when: { time: 60 },
      actions: [
        { type: 'spawn', unit: 'nightshade', team: 1, count: 3, near: 'playerKeep' },
        { type: 'narrative', text: 'The Coven sally out to meet your march.' }
      ]
    },
    {
      when: { time: 140 },
      actions: [
        { type: 'spawn', unit: 'dreadbrute', team: 1, count: 1, near: 'playerKeep' },
        { type: 'hint', text: 'A Dreadbrute walks. Focus it down before it reaches the hill.' }
      ]
    }
  ],
  hints: {
    raze: 'Thorn spires shoot far; keep guards and catapults coordinated around the Warden.',
    cull: 'Veteran ranks persist between engagements — protect your veterans.'
  }
};