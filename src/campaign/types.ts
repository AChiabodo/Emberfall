// ============================================================
// Mission definitions: pure data. A mission is a map seed,
// starting entities, rules, ordered objectives and scripted
// triggers — adding mission N+1 means writing a file like these
// and listing it in the campaign index, never touching the
// engine (GameScene / World / runner stay generic).
// ============================================================
import type { AIDifficulty, AIBehaviour } from '../data';

export type ObjectiveKind =
  | 'select' | 'harvest' | 'build' | 'train' | 'research'
  | 'kill' | 'raze' | 'survive' | 'rally';

export interface ObjectiveDef {
  id: string;
  text: string;
  kind: ObjectiveKind;
  /** unit/building/upgrade id for build/train/research kinds */
  target?: string;
  /** gold amount for harvest, kills for kill, seconds for survive */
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
  | { type: 'spawn'; unit: string; team: 0 | 1; count: number; near: 'playerKeep' | 'enemyKeep' | 'point'; x?: number; y?: number }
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

export interface MissionDef {
  id: string;
  index: number;
  title: string;
  faction: 'ash' | 'coven';
  unlockedBy: string | null;
  briefing: { title: string; speaker?: string; paragraphs: string[] };
  outro: string;
  map: {
    seed: number;
    startGold: number;
    startMoon: number;
    /** tile coordinates */
    buildings: Array<{ id: string; team: 0 | 1; x: number; y: number; completed?: boolean }>;
    units: Array<{ id: string; team: 0 | 1; x: number; y: number }>;
  };
  rules: {
    /** starting phase time of the day/night cycle */
    dayT?: number;
    allowedBuildings?: string[] | null;
    allowedUnits?: string[] | null;
    ai: { faction: string; passiveUntil?: number; difficulty?: AIDifficulty; behaviour?: AIBehaviour };
    playerFaction?: string;
    enemyFaction?: string;
  };
  objectives: ObjectiveDef[];
  triggers: TriggerDef[];
  hints: Record<string, string>;
}