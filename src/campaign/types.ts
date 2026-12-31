// ============================================================
// Mission definitions: pure data. A mission is a map seed,
// starting entities, rules, ordered objectives and scripted
// triggers — adding mission N+1 (or a mission for a brand-new
// faction) means writing a file like these and listing it in
// src/campaign/index.ts, never touching the engine.
// ============================================================
import type { AIDifficulty, AIBehaviour } from '../data';

export type ObjectiveKind =
  | 'select' | 'harvest' | 'build' | 'train' | 'research'
  | 'kill' | 'raze' | 'survive' | 'rally';

export interface ObjectiveDef {
  id: string;
  text: string;
  kind: ObjectiveKind;
  /** unit/building/upgrade id for build/train/research/raze kinds */
  target?: string;
  /** resource filter for harvest objectives (default: 'any') */
  harvestKind?: 'gold' | 'wood' | 'any';
  /** gold/wood amount for harvest, kills for kill, seconds for survive */
  count?: number;
  optional?: boolean;
  /** hidden until a trigger reveals it */
  hidden?: boolean;
}

export interface TriggerWhen {
  time?: number;          // mission seconds
  phase?: 'night' | 'day';
  objective?: string;     // fires once that objective completes
}

export type ActionDef =
  | { type: 'spawn'; unit: string; team: number; count: number; near: 'playerKeep' | 'enemyKeep' | 'point'; x?: number; y?: number }
  | { type: 'grant'; team?: number; gold?: number; wood?: number; moon?: number }
  | { type: 'narrative'; text: string }
  | { type: 'hint'; text: string }
  | { type: 'reveal'; objective: string }
  | { type: 'aiPassive'; passive: boolean }
  | { type: 'fail'; reason: string }
  | { type: 'complete' };

export interface TriggerDef {
  when: TriggerWhen;
  actions: ActionDef[];
}

export interface ExtraSlotDef {
  team: number;
  faction: string;
  difficulty?: AIDifficulty;
  behaviour?: AIBehaviour;
}

export interface MissionDef {
  id: string;
  index: number;
  title: string;
  /** Any faction id registered in src/data/factions.ts */
  faction: string;
  unlockedBy: string | null;
  briefing: { title: string; speaker?: string; paragraphs: string[] };
  outro: string;
  map: {
    seed: number;
    startGold: number;
    startWood?: number;
    startMoon: number;
    /** tile coordinates; supports any team id 0..MAX_TEAMS-1 */
    buildings: Array<{ id: string; team: number; x: number; y: number; completed?: boolean }>;
    units: Array<{ id: string; team: number; x: number; y: number }>;
  };
  rules: {
    /** starting phase time of the day/night cycle */
    dayT?: number;
    allowedBuildings?: string[] | null;
    allowedUnits?: string[] | null;
    ai: { faction: string; passiveUntil?: number; difficulty?: AIDifficulty; behaviour?: AIBehaviour };
    /** optional extra AI slots for 3- or 4-faction campaign missions */
    extraFactions?: ExtraSlotDef[];
    alliances?: Array<[number, number]>;
    playerFaction?: string;
    enemyFaction?: string;
  };
  objectives: ObjectiveDef[];
  triggers: TriggerDef[];
  hints: Record<string, string>;
}

/** Typed authoring helper so new mission files stay concise and checked. */
export function defineMission(def: MissionDef): MissionDef {
  return def;
}