// ============================================================
// AI commander tuning: difficulty and behaviour profiles plus the
// cross-profile constants the layers share. Every number the AI
// reads lives here (or in factions.ts / matches.ts) so a new
// difficulty, style or knob is a data row, never a code edit.
// Difficulty scales decision tempo, caps and cadence; behaviour
// scales how the army is spent. Only Hard carries a modest income
// edge (incomeMul) — Easy and Normal are honest economies.
// ============================================================

export type AIDifficulty = 'easy' | 'normal' | 'hard';
export type AIBehaviour = 'balanced' | 'aggressive';

export interface DifficultyProfile {
  id: AIDifficulty;
  name: string;
  blurb: string;
  /** seconds between commander decision ticks */
  thinkInterval: number;
  /** hard ceiling on living + queued workers */
  workerCap: number;
  /** multiplier on the faction worker curve */
  workerTargetScale: number;
  /** multiplier on build-order entry times (higher = slower expansion) */
  buildTimeScale: number;
  /** multiplier on build-order gold reserves (higher = more cautious spending) */
  buildReserveScale: number;
  armyCapBase: number;
  armyCapPerMin: number;
  armyCapMax: number;
  /** army size a wave waits for before committing */
  wavePop: number;
  /** seconds between committed waves */
  waveCooldown: number;
  /** earliest sim second the first wave may leave (before faction passiveUntil) */
  firstWaveDelay: number;
  /** income multiplier applied in World.deposit/addMoon (Hard's only cheat) */
  incomeMul: number;
  /** moonstone held back so research never starves the army */
  moonReserve: number;
  /** gold held back so research never starves the build order */
  techGoldReserve: number;
}

export interface BehaviourProfile {
  id: AIBehaviour;
  name: string;
  blurb: string;
  /** multiplier on wave population */
  waveSizeMul: number;
  /** multiplier on wave cooldown */
  waveCooldownMul: number;
  /** multiplier on the first-wave delay */
  firstWaveDelayMul: number;
  /** army average hp fraction below which it regroups home */
  retreatHpFrac: number;
  /** seconds the army waits after regrouping before waving again */
  retreatRegroup: number;
  /** px radius around own buildings treated as "under attack" */
  defenceRadius: number;
  /** seconds between defence reactions */
  defenceCooldown: number;
  /** workers-sized squad split off to harass (0 = never harass) */
  harassSquadSize: number;
  /** seconds between harass sorties */
  harassCooldown: number;
  /** multiplier on night-raid population */
  raidWeightMul: number;
}

/** Cross-profile constants shared by every layer; each is a why-commented knob. */
export const AI_TUNING = {
  /** hostiles a point blast must cover to be worth its cooldown */
  abilityMinTargets: 2,
  /** hostiles near a caster that justify a self-cast buff */
  selfCastEnemies: 1,
  /** px radius scanned around a caster for self-cast triggers */
  selfCastRadius: 140,
  /** px: a worker this close to a rising site is left building, not harvested */
  workerSiteRadius: 96,
  /** px the rally/gather point sits from the anchor toward map centre */
  rallyDistance: 96,
  /** seconds between re-issuing a gather order to the same idle unit */
  gatherOrderInterval: 2,
  /** workers marched to a fresh site so construction actually progresses */
  buildersPerSite: 2
} as const;

export const AI_DIFFICULTIES: Record<AIDifficulty, DifficultyProfile> = {
  easy: {
    id: 'easy', name: 'Easy',
    blurb: 'Relaxed pace: the Coven gathers slowly and strikes late.',
    thinkInterval: 2.0, workerCap: 6, workerTargetScale: 0.75,
    buildTimeScale: 1.5, buildReserveScale: 1.15,
    armyCapBase: 4, armyCapPerMin: 1.2, armyCapMax: 9,
    wavePop: 3, waveCooldown: 55, firstWaveDelay: 150,
    incomeMul: 1, moonReserve: 15, techGoldReserve: 250
  },
  normal: {
    id: 'normal', name: 'Normal',
    blurb: 'The intended duel: an honest economy with measured pressure.',
    thinkInterval: 1.2, workerCap: 10, workerTargetScale: 1.0,
    buildTimeScale: 1.0, buildReserveScale: 1.0,
    armyCapBase: 5, armyCapPerMin: 2.0, armyCapMax: 14,
    wavePop: 3, waveCooldown: 32, firstWaveDelay: 85,
    incomeMul: 1, moonReserve: 25, techGoldReserve: 180
  },
  hard: {
    id: 'hard', name: 'Hard',
    blurb: 'Faster decisions and a +15% income edge; the dark presses hardest.',
    thinkInterval: 0.8, workerCap: 12, workerTargetScale: 1.15,
    buildTimeScale: 0.75, buildReserveScale: 0.85,
    armyCapBase: 7, armyCapPerMin: 2.8, armyCapMax: 20,
    wavePop: 4, waveCooldown: 20, firstWaveDelay: 50,
    incomeMul: 1.15, moonReserve: 35, techGoldReserve: 120
  }
};

export const AI_BEHAVIOURS: Record<AIBehaviour, BehaviourProfile> = {
  balanced: {
    id: 'balanced', name: 'Balanced',
    blurb: 'Builds an army, then commits it in timed waves.',
    waveSizeMul: 1, waveCooldownMul: 1, firstWaveDelayMul: 1,
    retreatHpFrac: 0.3, retreatRegroup: 20,
    defenceRadius: 220, defenceCooldown: 5,
    harassSquadSize: 0, harassCooldown: 0, raidWeightMul: 1
  },
  aggressive: {
    id: 'aggressive', name: 'Aggressive',
    blurb: 'Small, frequent strikes; retreats early and sends raiders after workers.',
    waveSizeMul: 0.75, waveCooldownMul: 0.65, firstWaveDelayMul: 0.6,
    retreatHpFrac: 0.2, retreatRegroup: 10,
    defenceRadius: 160, defenceCooldown: 3,
    harassSquadSize: 2, harassCooldown: 18, raidWeightMul: 1.5
  }
};

/** ids in declaration order — the menu cycles and audits read these. */
export const DIFFICULTY_IDS = Object.keys(AI_DIFFICULTIES) as AIDifficulty[];
export const BEHAVIOUR_IDS = Object.keys(AI_BEHAVIOURS) as AIBehaviour[];

export const DEFAULT_DIFFICULTY: AIDifficulty = 'normal';
export const DEFAULT_BEHAVIOUR: AIBehaviour = 'balanced';

/** Unknown / corrupt values degrade to the default; never throws. */
export function asDifficulty(v: unknown): AIDifficulty {
  return typeof v === 'string' && (DIFFICULTY_IDS as string[]).includes(v)
    ? (v as AIDifficulty) : DEFAULT_DIFFICULTY;
}
export function asBehaviour(v: unknown): AIBehaviour {
  return typeof v === 'string' && (BEHAVIOUR_IDS as string[]).includes(v)
    ? (v as AIBehaviour) : DEFAULT_BEHAVIOUR;
}

export function difficultyDef(id: AIDifficulty): DifficultyProfile { return AI_DIFFICULTIES[id]; }
export function behaviourDef(id: AIBehaviour): BehaviourProfile { return AI_BEHAVIOURS[id]; }