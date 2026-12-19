// ============================================================
// Save schema (v2): seed + entity deltas stored as string ids.
// v1 saves used numeric type ordinals; anything malformed or of
// another version is discarded with a toast, never half-applied.
// ============================================================
import { SAVE_KEY } from './config';
import { unitDef, buildingDef, upgradeDef, asDifficulty, asBehaviour, type AIDifficulty, type AIBehaviour } from './data';

export interface SaveGame {
  v: 2;
  /** mission id when saved inside a campaign mission */
  mission?: string;
  /** active AI difficulty/behaviour (duel skirmish); absent = legacy, use prefs */
  ai?: { difficulty: AIDifficulty; behaviour: AIBehaviour };
  seed: number;
  time: number;
  day: number;
  gold: [number, number];
  moon: [number, number];
  cam: [number, number];
  upgrades: [string[], string[]];
  units: Array<{ id: string; m: number; x: number; y: number; hp: number; xp: number }>;
  buildings: Array<{
    id: string; m: number; tx: number; ty: number; hp: number;
    uc: boolean; cp: number; q: string[]; tp: number;
    r: { x: number; y: number } | null;
    res: { id: string; time: number; progress: number } | null;
  }>;
}

export function validateSave(raw: unknown): SaveGame | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const s = raw as SaveGame;
  if (s.v !== 2 || !Array.isArray(s.units) || !Array.isArray(s.buildings) ||
    !Array.isArray(s.upgrades) || typeof s.seed !== 'number') return null;
  if (s.mission !== undefined && typeof s.mission !== 'string') return null;
  // strict: an unknown difficulty/behaviour id rejects the whole save
  if (s.ai !== undefined) {
    if (typeof s.ai !== 'object' || s.ai === null) return null;
    if (asDifficulty(s.ai.difficulty) !== s.ai.difficulty) return null;
    if (asBehaviour(s.ai.behaviour) !== s.ai.behaviour) return null;
  }
  try {
    for (const u of s.units) unitDef(u.id);
    for (const b of s.buildings) buildingDef(b.id);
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