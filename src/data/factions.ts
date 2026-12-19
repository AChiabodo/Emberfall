// ============================================================
// The two houses. Each faction declares its keep, its flavour
// and an AI profile: worker curve, build order, unit mix, night
// raid unit, hero timing and research priority. The AI reads
// this profile, so new faction content works without AI edits.
// ============================================================
import type { FactionDef } from './types';

export const FACTIONS: Record<string, FactionDef> = {
  ash: {
    id: 'ash', name: 'Ash Pact', team: 0, keepId: 'keep',
    blurb: 'Steel and ember. Keeps burn bright by day and hold the line.',
    ai: {
      workerTarget: t => Math.min(10, 5 + Math.floor(t / 45)),
      buildOrder: [
        { id: 'barracks', atTime: 25, reserve: 120, count: 1 },
        { id: 'range', atTime: 70, reserve: 120, count: 1 },
        { id: 'tower', atTime: 110, reserve: 200, count: 2 }
      ],
      unitMix: [{ id: 'guard', weight: 2 }, { id: 'archer', weight: 1 }],
      raidUnit: 'nightshade', raidMoonReserve: 0,
      heroUnit: 'warden', heroAfter: 130,
      researchOrder: [],
      aggression: 1, passiveUntil: 0
    }
  },
  coven: {
    id: 'coven', name: 'Night Coven', team: 1, keepId: 'keep',
    blurb: 'Raiders of the dark. They strike when the torches go out.',
    ai: {
      workerTarget: t => Math.min(10, 5 + Math.floor(t / 45)),
      buildOrder: [
        { id: 'barracks', atTime: 25, reserve: 120, count: 1 },
        { id: 'range', atTime: 70, reserve: 120, count: 1 },
        { id: 'tower', atTime: 110, reserve: 200, count: 2 }
      ],
      unitMix: [{ id: 'guard', weight: 2 }, { id: 'archer', weight: 1 }],
      raidUnit: 'nightshade', raidMoonReserve: 0,
      heroUnit: 'warden', heroAfter: 130,
      researchOrder: [],
      aggression: 1, passiveUntil: 0
    }
  }
};