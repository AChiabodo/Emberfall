// ============================================================
// Persisted AI preferences (difficulty + behaviour). Stored under
// AI_PREFS_KEY; corrupt, missing or unavailable storage degrades to
// the defaults and never throws, so the menu always loads.
// ============================================================
import { AI_PREFS_KEY } from '../config';
import {
  DIFFICULTY_IDS, BEHAVIOUR_IDS, DEFAULT_DIFFICULTY, DEFAULT_BEHAVIOUR,
  asDifficulty, asBehaviour, type AIDifficulty, type AIBehaviour
} from '../data';

export interface AIPrefs {
  difficulty: AIDifficulty;
  behaviour: AIBehaviour;
}

const defaults = (): AIPrefs => ({ difficulty: DEFAULT_DIFFICULTY, behaviour: DEFAULT_BEHAVIOUR });

let cached: AIPrefs | null = null;

/** Fresh read of storage, validated through the registry accessors. */
export function readAIPrefs(): AIPrefs {
  let raw: string | null = null;
  try { raw = localStorage.getItem(AI_PREFS_KEY); } catch { return defaults(); }
  if (!raw) return defaults();
  try {
    const p = JSON.parse(raw) as { difficulty?: unknown; behaviour?: unknown };
    return { difficulty: asDifficulty(p.difficulty), behaviour: asBehaviour(p.behaviour) };
  } catch { return defaults(); }
}

/** Current (cached) preferences. */
export function getAIPrefs(): AIPrefs {
  if (!cached) cached = readAIPrefs();
  return cached;
}

/** Persist the current preferences. */
export function writeAIPrefs(): void {
  try { localStorage.setItem(AI_PREFS_KEY, JSON.stringify(getAIPrefs())); } catch { /* no storage */ }
}

/** Merge a patch, persist and return the new current prefs. */
export function setAIPrefs(patch: Partial<AIPrefs>): AIPrefs {
  cached = { ...getAIPrefs(), ...patch };
  writeAIPrefs();
  return cached;
}

/** Cycle to the next difficulty (wraps), persist and return it. */
export function cycleDifficulty(): AIDifficulty {
  const i = DIFFICULTY_IDS.indexOf(getAIPrefs().difficulty);
  const next = DIFFICULTY_IDS[(i + 1) % DIFFICULTY_IDS.length];
  return setAIPrefs({ difficulty: next }).difficulty;
}

/** Cycle to the next behaviour (wraps), persist and return it. */
export function cycleBehaviour(): AIBehaviour {
  const i = BEHAVIOUR_IDS.indexOf(getAIPrefs().behaviour);
  const next = BEHAVIOUR_IDS[(i + 1) % BEHAVIOUR_IDS.length];
  return setAIPrefs({ behaviour: next }).behaviour;
}