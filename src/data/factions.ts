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
    blurb: 'Armoured defenders with strong ranged and siege support. Built for steady daytime pushes.',
    ai: {
      workerTarget: t => Math.min(10, 5 + Math.floor(t / 45)),
      buildOrder: [
        { id: 'barracks', atTime: 25, reserve: 120, count: 1 },
        { id: 'range', atTime: 70, reserve: 120, count: 1 },
        { id: 'forge', atTime: 55, reserve: 100, count: 1 },
        { id: 'sanctum', atTime: 80, reserve: 100, count: 1 },
        { id: 'tower', atTime: 110, reserve: 200, count: 2 }
      ],
      unitMix: [
        { id: 'guard', weight: 3 }, { id: 'archer', weight: 2 },
        { id: 'templar', weight: 2 }, { id: 'catapult', weight: 1 },
        { id: 'priest', weight: 1 }, { id: 'embercaller', weight: 1 }
      ],
      raidUnit: null, raidMoonReserve: 0, raidCount: 0,
      heroUnit: 'warden', heroAfter: 130, heroReserve: 150,
      researchOrder: ['iron-edges', 'iron-mail', 'iron-edges-2', 'dawn-torches', 'warden-oath'],
      passiveUntil: 0
    }
  },
  coven: {
    id: 'coven', name: 'Night Coven', team: 1, keepId: 'covenkeep',
    blurb: 'Fast night raiders powered by moonstone alchemy. Strongest once the sun goes down.',
    ai: {
      workerTarget: t => Math.min(10, 5 + Math.floor(t / 45)),
      buildOrder: [
        { id: 'shadowhall', atTime: 25, reserve: 120, count: 1 },
        { id: 'moonshrine', atTime: 55, reserve: 120, count: 1 },
        { id: 'distillery', atTime: 70, reserve: 80, count: 1 },
        { id: 'moonwell', atTime: 90, reserve: 60, count: 1 },
        { id: 'thornspire', atTime: 110, reserve: 200, count: 2 }
      ],
      unitMix: [
        { id: 'nightshade', weight: 3 }, { id: 'moonsinger', weight: 2 },
        { id: 'dreadbrute', weight: 2 }, { id: 'moonmender', weight: 1 }
      ],
      raidUnit: 'nightshade', raidMoonReserve: 0, raidCount: 4,
      heroUnit: 'hexmother', heroAfter: 130, heroReserve: 150,
      researchOrder: ['night-sprint', 'moon-ritual', 'moon-tithe', 'moon-ritual-2'],
      passiveUntil: 0
    }
  }
};