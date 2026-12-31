// ============================================================
// Mission 4 — Dusk of the Coven: playable Night Coven chapter.
// Demonstrates that the campaign engine is faction-agnostic:
// build a Moon Distillery, harvest wood, recruit NightShades
// under dusk cover and shatter the Ash Pact frontier keep.
// ============================================================
import { defineMission } from '../types';

export const MISSION_DUSK_OF_THE_COVEN = defineMission({
  id: 'dusk-of-the-coven',
  index: 4,
  title: 'Dusk of the Coven',
  faction: 'coven',
  unlockedBy: 'break-the-coven',
  briefing: {
    title: 'Dusk of the Coven',
    speaker: 'Hexmother of the Veil',
    paragraphs: [
      'Now the other side of the Accord. The Ash Pact fortify the ridge with heavy stone and lumber.',
      'Raise a Moon Distillery before night peaks to transmute gold into moonstone. Recruit Moonsingers by day and flood their walls with NightShades after dusk.',
      'Shatter the Ash Keep and prove the night never kneels.'
    ]
  },
  outro: 'Ash towers fall silent beneath a full moon. The Coven reign over the twilight ridge.',
  map: {
    seed: 7777,
    startGold: 480,
    startWood: 180,
    startMoon: 35,
    buildings: [
      { id: 'covenkeep', team: 0, x: 9, y: 52, completed: true },
      { id: 'shadowhall', team: 0, x: 12, y: 51, completed: true },
      { id: 'keep', team: 1, x: 52, y: 9, completed: true },
      { id: 'tower', team: 1, x: 49, y: 12, completed: true },
      { id: 'barracks', team: 1, x: 49, y: 8, completed: true }
    ],
    units: [
      { id: 'worker', team: 0, x: 12, y: 54 },
      { id: 'worker', team: 0, x: 8, y: 55 },
      { id: 'worker', team: 0, x: 10, y: 55 },
      { id: 'moonsinger', team: 0, x: 13, y: 54 },
      { id: 'moonsinger', team: 0, x: 14, y: 55 },
      { id: 'hexmother', team: 0, x: 11, y: 55 },
      { id: 'guard', team: 1, x: 50, y: 13 },
      { id: 'guard', team: 1, x: 49, y: 14 },
      { id: 'archer', team: 1, x: 51, y: 14 }
    ]
  },
  rules: {
    dayT: 45,
    ai: { faction: 'ash', passiveUntil: 60, difficulty: 'normal', behaviour: 'balanced' }
  },
  objectives: [
    { id: 'distillery', kind: 'build', target: 'distillery', text: 'Raise a Moon Distillery.' },
    { id: 'shades', kind: 'train', target: 'nightshade', count: 2, text: 'Recruit 2 NightShades at night.' },
    { id: 'raze', kind: 'raze', target: 'keep', count: 1, text: 'Raze the Ash Pact Keep.' },
    { id: 'timber', kind: 'harvest', harvestKind: 'wood', count: 60, optional: true, text: 'Chop 60 wood (optional).' }
  ],
  triggers: [
    {
      when: { phase: 'night' },
      actions: [
        { type: 'grant', team: 0, moon: 20 },
        { type: 'narrative', text: 'The moon rises — +20 moonstone blesses your Coven Keep.' }
      ]
    },
    {
      when: { objective: 'distillery' },
      actions: [
        { type: 'hint', text: 'Your Distillery turns 30g into 15 moonstone every 12s after dusk!' }
      ]
    }
  ],
  hints: {
    distillery: 'Select a Worker and place the Moon Distillery to supercharge night income.',
    shades: 'NightShades train during night from the Coven Keep or Shadow Hall.',
    raze: 'Send Moonsingers and Dreadbrutes ahead while Hexmother leads with Night Shroud.',
    timber: 'Right-click any forest tree with a Worker to chop lumber.'
  }
});