// ============================================================
// The AI commander's contract: a thin orchestrator ticks a list of
// single-concern layers over one shared context. Every layer only
// issues public World commands and reads tuning from data profiles,
// so adding a layer / style / difficulty is a file or row addition.
// ============================================================
import type { World } from '../../world/World';
import type { Unit } from '../../entities/Unit';
import type { Building } from '../../entities/Building';
import type { Entity } from '../../entities/Entity';
import type {
  AIDifficulty, AIBehaviour, DifficultyProfile, BehaviourProfile, AiProfile, Cost
} from '../../data';
import { Team } from '../../config';

export interface AIConfig {
  difficulty?: AIDifficulty;
  behaviour?: AIBehaviour;
}

export interface AIMemory {
  lastWaveAt: number;
  lastHarassAt: number;
  lastDefenceAt: number;
  regroupUntil: number;
  /** per-unit sim time of the last gather order (rate-limits re-issuing) */
  lastGather: Map<number, number>;
}

/** One concern of the commander; the orchestrator ticks them in order. */
export interface AILayer {
  readonly id: string;
  update(ctx: AIContext): void;
}

/** Shared per-commander state + helpers every layer reads. */
export interface AIContext {
  world: World;
  team: Team;
  faction: string;
  profile: AiProfile;
  difficulty: DifficultyProfile;
  behaviour: BehaviourProfile;
  rng: () => number;
  /** refreshed by the orchestrator each tick so layers read live time */
  time: number;
  memory: AIMemory;

  // --- entity views ---
  workers(): Unit[];
  military(): Unit[];
  buildings(): Building[];
  completed(): Building[];
  sites(): Building[];
  keeps(): Building[];
  /** live entities of hostile teams (Phase 4: world.areEnemies) */
  enemies(): Entity[];
  /** own completed keep, else first building, else first worker, else map centre */
  anchor(): { x: number; y: number };

  // --- economy / gating ---
  canAfford(cost: Cost, goldReserve?: number, moonReserve?: number): boolean;
  armyCap(): number;
  wavePop(): number;
  /** max faction/world hold time: no attack orders (reactive defence included) before it */
  holdUntil(): number;
  waveGateAt(): number;
  waveCooldown(): number;

  // --- actions (all funnel through public World commands) ---
  raise(typeId: string, nearX: number, nearY: number): Building | null;
  assignBuilders(site: Building): void;
  queueUnit(host: Building, id: string): string | null;
  cast(unit: Unit, abilityId: string, x: number, y: number): string | null;
}