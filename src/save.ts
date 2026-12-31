// ============================================================
// Save schema (v3): seed + entity deltas stored as string ids,
// including per-team wood and worker carry kind. Anything older
// or malformed is discarded with a toast, never half-applied.
// ============================================================
import { SAVE_KEY } from './config';
import { unitDef, buildingDef, upgradeDef, asDifficulty, asBehaviour, validateSetup, type AIDifficulty, type AIBehaviour, type MatchSetup } from './data';

export interface SaveGame {
  v: 3;
  /** mission id when saved inside a campaign mission */
  mission?: string;
  /** active AI difficulty/behaviour (duel skirmish); absent = legacy, use prefs */
  ai?: { difficulty: AIDifficulty; behaviour: AIBehaviour };
  seed: number;
  time: number;
  day: number;
  /** per active team (duel = [team0, team1]); roster setup drives the count */
  gold: number[];
  wood: number[];
  moon: number[];
  cam: [number, number];
  upgrades: string[][];
  /** full roster for >2-team matches; absent = legacy duel */
  setup?: MatchSetup;
  units: Array<{
    id: string; m: number; x: number; y: number; hp: number; xp: number;
    ck?: 'gold' | 'wood';
  }>;
  buildings: Array<{
    id: string; m: number; tx: number; ty: number; hp: number;
    uc: boolean; cp: number; q: string[]; tp: number;
    r: { x: number; y: number } | null;
    res: { id: string; time: number; progress: number } | null;
    /** Moon Distillery batch timer (seconds), optional for legacy saves */
    rt?: number;
  }>;
}

export function validateSave(raw: unknown): SaveGame | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const s = raw as SaveGame;
  if (s.v !== 3 || !Array.isArray(s.units) || !Array.isArray(s.buildings) ||
    !Array.isArray(s.upgrades) || typeof s.seed !== 'number') return null;
  if (s.setup !== undefined && validateSetup(s.setup) === null) return null;
  const teamsCount = s.setup ? s.setup.slots.length : 2;
  if (!Array.isArray(s.gold) || s.gold.length !== teamsCount) return null;
  if (!Array.isArray(s.wood) || s.wood.length !== teamsCount) return null;
  if (!Array.isArray(s.moon) || s.moon.length !== teamsCount) return null;
  if (s.upgrades.length !== teamsCount) return null;
  if (s.mission !== undefined && typeof s.mission !== 'string') return null;
  // strict: an unknown difficulty/behaviour id rejects the whole save
  if (s.ai !== undefined) {
    if (typeof s.ai !== 'object' || s.ai === null) return null;
    if (asDifficulty(s.ai.difficulty) !== s.ai.difficulty) return null;
    if (asBehaviour(s.ai.behaviour) !== s.ai.behaviour) return null;
  }
  try {
    for (const u of s.units) {
      unitDef(u.id);
      if (u.ck !== undefined && u.ck !== 'gold' && u.ck !== 'wood') return null;
    }
    for (const b of s.buildings) {
      buildingDef(b.id);
      if (b.rt !== undefined && (typeof b.rt !== 'number' || !Number.isFinite(b.rt))) return null;
    }
    for (const set of s.upgrades) for (const id of set) upgradeDef(id);
  } catch { return null; }
  return s;
}

/** Read + validate the stored save; null when missing, corrupt or v1. */
export function readSave(): SaveGame | null {
  let raw: string | null = null;
  try { raw = localStorage.getItem(SAVE_KEY); } catch { return null; }
  if (!raw) return null;
  try { return validateSave(JSON.parse(raw)); } catch { return null; }
}