// ============================================================
// Match rosters: which teams field which faction and controller.
// A match is N slots with alliance relations, not two named sides,
// so later maps can host more than two players. The default duel is
// the 1v1 skirmish; alliance fields a 2v2 (human + allied AI vs two
// enemy AIs). AI slot options fall back to the player's prefs when a
// slot omits difficulty/behaviour.
// ============================================================
import type { AIDifficulty, AIBehaviour } from './ai';
import { asBehaviour, asDifficulty } from './ai';
import { MAX_TEAMS } from '../config';
import { FACTIONS } from './factions';

export interface TeamSlot {
  team: number;
  faction: string;
  controller: 'human' | 'ai';
  difficulty?: AIDifficulty;
  behaviour?: AIBehaviour;
}

export interface MatchSetup {
  id: string;
  name: string;
  slots: TeamSlot[];
  /** pairs of team ids that are allies; everyone else is hostile */
  alliances: Array<[number, number]>;
}

export const MATCH_SETUPS: Record<string, MatchSetup> = {
  duel: {
    id: 'duel', name: 'Duel 1v1',
    slots: [
      { team: 0, faction: 'ash', controller: 'human' },
      { team: 1, faction: 'coven', controller: 'ai' }
    ],
    alliances: []
  },
  alliance: {
    id: 'alliance', name: 'Alliance 2v2',
    slots: [
      { team: 0, faction: 'ash', controller: 'human' },
      { team: 1, faction: 'ash', controller: 'ai', difficulty: 'normal', behaviour: 'balanced' },
      { team: 2, faction: 'coven', controller: 'ai', difficulty: 'normal', behaviour: 'aggressive' },
      { team: 3, faction: 'coven', controller: 'ai', difficulty: 'hard', behaviour: 'balanced' }
    ],
    alliances: [[0, 1], [2, 3]]
  }
};

export const DEFAULT_MATCH_SETUP = 'duel';
export const MATCH_SETUP_IDS = Object.keys(MATCH_SETUPS);

/** unknown id degrades to the default duel; own-key lookup so prototype keys cannot slip in */
export function matchSetup(id: string): MatchSetup {
  return Object.prototype.hasOwnProperty.call(MATCH_SETUPS, id)
    ? MATCH_SETUPS[id] : MATCH_SETUPS[DEFAULT_MATCH_SETUP];
}

/** validate a stored setup shape; null when malformed */
export function validateSetup(raw: unknown): MatchSetup | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const s = raw as MatchSetup;
  if (typeof s.id !== 'string' || !Array.isArray(s.slots) || s.slots.length === 0) return null;
  if (!Array.isArray(s.alliances)) return null;
  const seen = new Set<number>();
  for (const slot of s.slots) {
    if (!Number.isInteger(slot.team) || slot.team < 0 || slot.team >= MAX_TEAMS) return null;
    if (seen.has(slot.team)) return null;
    seen.add(slot.team);
    if (typeof slot.faction !== 'string' ||
      !Object.prototype.hasOwnProperty.call(FACTIONS, slot.faction)) return null;
    if (slot.controller !== 'human' && slot.controller !== 'ai') return null;
    if (slot.difficulty !== undefined && asDifficulty(slot.difficulty) !== slot.difficulty) return null;
    if (slot.behaviour !== undefined && asBehaviour(slot.behaviour) !== slot.behaviour) return null;
  }
  // team ids are 0..n-1: map generation and SPAWNS index by team id
  for (let i = 0; i < s.slots.length; i++) if (!seen.has(i)) return null;
  for (const pair of s.alliances) {
    if (!Array.isArray(pair) || pair.length !== 2) return null;
    if (!seen.has(pair[0]) || !seen.has(pair[1])) return null;
  }
  return s;
}