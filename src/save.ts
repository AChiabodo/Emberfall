// ============================================================
// Save schema (v4): seed + entity deltas stored as string ids,
// including wood, worker carry/orders, ability cooldowns, buffs,
// explored fog mask, camera zoom, and campaign runner state.
// Anything older or malformed is discarded with a toast.
// ============================================================
import { SAVE_KEY } from './config';
import { unitDef, buildingDef, upgradeDef, asDifficulty, asBehaviour, validateSetup, type AIDifficulty, type AIBehaviour, type MatchSetup } from './data';

export interface SaveRunnerState {
  startedAt: number;
  done: string[];
  revealed: string[];
  progress: Array<[string, number]>;
  fired: number[];
}

export interface SaveGame {
  v: 4;
  /** mission id when saved inside a campaign mission */
  mission?: string;
  /** active AI difficulty/behaviour (duel skirmish); absent = legacy, use prefs */
  ai?: { difficulty: AIDifficulty; behaviour: AIBehaviour };
  seed: number;
  time: number;
  day: number;
  wasNight?: boolean;
  /** per active team (duel = [team0, team1]); roster setup drives the count */
  gold: number[];
  wood: number[];
  moon: number[];
  cam: [number, number];
  zoom?: number;
  /** base64-encoded Uint8Array of Fog.explored */
  explored?: string;
  upgrades: string[][];
  /** full roster for >2-team matches; absent = legacy duel */
  setup?: MatchSetup;
  runner?: SaveRunnerState;
  units: Array<{
    id: string; m: number; x: number; y: number; hp: number; xp: number;
    ck?: 'gold' | 'wood';
    st?: 'idle' | 'move' | 'attackmove' | 'attack' | 'harvest';
    hph?: 'idle' | 'toMine' | 'mining' | 'toDrop';
    mt?: [number, number] | null;
    cr?: number;
    ht?: number;
    mv?: [number, number] | null;
    cd?: Record<string, number>;
    buff?: { until: number; speedMul: number; sightFlat: number } | null;
  }>;
  buildings: Array<{
    id: string; m: number; tx: number; ty: number; hp: number;
    uc: boolean; cp: number; q: string[]; tp: number;
    r: { x: number; y: number } | null;
    res: { id: string; time: number; progress: number } | null;
    /** Moon Distillery batch timer (seconds), optional */
    rt?: number;
    ac?: number;
    mt?: number;
  }>;
}

const isFin = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);

export function validateSave(raw: unknown): SaveGame | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const s = raw as SaveGame;
  if (s.v !== 4 || !Array.isArray(s.units) || !Array.isArray(s.buildings) ||
    !Array.isArray(s.upgrades) || !isFin(s.seed) || !isFin(s.time) || !isFin(s.day)) return null;
  if (s.wasNight !== undefined && typeof s.wasNight !== 'boolean') return null;
  if (!Array.isArray(s.cam) || s.cam.length !== 2 || !isFin(s.cam[0]) || !isFin(s.cam[1])) return null;
  if (s.zoom !== undefined && (!isFin(s.zoom) || s.zoom <= 0)) return null;
  if (s.explored !== undefined && typeof s.explored !== 'string') return null;
  if (s.setup !== undefined && validateSetup(s.setup) === null) return null;
  const teamsCount = s.setup ? s.setup.slots.length : 2;
  const validTeams = new Set(s.setup ? s.setup.slots.map(sl => sl.team) : [0, 1]);
  if (!Array.isArray(s.gold) || s.gold.length !== teamsCount || !s.gold.every(isFin)) return null;
  if (!Array.isArray(s.wood) || s.wood.length !== teamsCount || !s.wood.every(isFin)) return null;
  if (!Array.isArray(s.moon) || s.moon.length !== teamsCount || !s.moon.every(isFin)) return null;
  if (s.upgrades.length !== teamsCount || !s.upgrades.every(Array.isArray)) return null;
  if (s.mission !== undefined && typeof s.mission !== 'string') return null;
  // strict: an unknown difficulty/behaviour id rejects the whole save
  if (s.ai !== undefined) {
    if (typeof s.ai !== 'object' || s.ai === null) return null;
    if (asDifficulty(s.ai.difficulty) !== s.ai.difficulty) return null;
    if (asBehaviour(s.ai.behaviour) !== s.ai.behaviour) return null;
  }
  if (s.runner !== undefined) {
    const rn = s.runner;
    if (typeof rn !== 'object' || rn === null || !isFin(rn.startedAt) ||
      !Array.isArray(rn.done) || !rn.done.every(x => typeof x === 'string') ||
      !Array.isArray(rn.revealed) || !rn.revealed.every(x => typeof x === 'string') ||
      !Array.isArray(rn.fired) || !rn.fired.every(n => Number.isInteger(n)) ||
      !Array.isArray(rn.progress) || !rn.progress.every(p => Array.isArray(p) && p.length === 2 && typeof p[0] === 'string' && isFin(p[1]))) {
      return null;
    }
  }
  try {
    const UNIT_STATES = new Set(['idle', 'move', 'attackmove', 'attack', 'harvest']);
    const HARVEST_PHASES = new Set(['idle', 'toMine', 'mining', 'toDrop']);
    for (const u of s.units) {
      unitDef(u.id);
      if (!Number.isInteger(u.m) || !validTeams.has(u.m)) return null;
      if (!isFin(u.x) || !isFin(u.y) || !isFin(u.hp) || !isFin(u.xp) || u.xp < 0) return null;
      if (u.ck !== undefined && u.ck !== 'gold' && u.ck !== 'wood') return null;
      if (u.st !== undefined && !UNIT_STATES.has(u.st)) return null;
      if (u.hph !== undefined && !HARVEST_PHASES.has(u.hph)) return null;
      if (u.mt !== undefined && u.mt !== null &&
        (!Array.isArray(u.mt) || u.mt.length !== 2 || !Number.isInteger(u.mt[0]) || !Number.isInteger(u.mt[1]))) return null;
      if (u.cr !== undefined && (!isFin(u.cr) || u.cr < 0)) return null;
      if (u.ht !== undefined && (!isFin(u.ht) || u.ht < 0)) return null;
      if (u.mv !== undefined && u.mv !== null &&
        (!Array.isArray(u.mv) || u.mv.length !== 2 || !isFin(u.mv[0]) || !isFin(u.mv[1]))) return null;
      if (u.cd !== undefined) {
        if (typeof u.cd !== 'object' || u.cd === null) return null;
        for (const v of Object.values(u.cd)) if (!isFin(v)) return null;
      }
      if (u.buff !== undefined && u.buff !== null) {
        if (typeof u.buff !== 'object' || !isFin(u.buff.until) ||
          !isFin(u.buff.speedMul) || !isFin(u.buff.sightFlat)) return null;
      }
    }
    for (const b of s.buildings) {
      buildingDef(b.id);
      if (!Number.isInteger(b.m) || !validTeams.has(b.m)) return null;
      if (!Number.isInteger(b.tx) || !Number.isInteger(b.ty) || !isFin(b.hp)) return null;
      if (typeof b.uc !== 'boolean' || !isFin(b.cp) || !isFin(b.tp)) return null;
      if (!Array.isArray(b.q)) return null;
      for (const qid of b.q) unitDef(qid);
      if (b.r !== null && (typeof b.r !== 'object' || !isFin(b.r.x) || !isFin(b.r.y))) return null;
      if (b.res !== null) {
        if (typeof b.res !== 'object' || typeof b.res.id !== 'string' ||
          !isFin(b.res.time) || !isFin(b.res.progress)) return null;
        if (b.res.id !== '__tier') upgradeDef(b.res.id);
      }
      if (b.rt !== undefined && !isFin(b.rt)) return null;
      if (b.ac !== undefined && !isFin(b.ac)) return null;
      if (b.mt !== undefined && !isFin(b.mt)) return null;
    }
    for (const set of s.upgrades) for (const id of set) upgradeDef(id);
  } catch { return null; }
  return s;
}

/** Encode a Uint8Array fog mask into compact base64 for localStorage. */
export function encodeBytes(arr: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < arr.length; i++) bin += String.fromCharCode(arr[i]);
  return btoa(bin);
}

/** Decode base64 back into a Uint8Array, returning null if corrupted/wrong size. */
export function decodeBytes(b64: string, expectedLen: number): Uint8Array | null {
  try {
    const bin = atob(b64);
    if (bin.length !== expectedLen) return null;
    const out = new Uint8Array(expectedLen);
    for (let i = 0; i < expectedLen; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

/** Read + validate the stored save; null when missing, corrupt or outdated. */
export function readSave(): SaveGame | null {
  let raw: string | null = null;
  try { raw = localStorage.getItem(SAVE_KEY); } catch { return null; }
  if (!raw) return null;
  try { return validateSave(JSON.parse(raw)); } catch { return null; }
}