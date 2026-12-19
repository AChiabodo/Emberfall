// ============================================================
// MissionRunner: subscribes to the typed world event bus and
// evaluates MissionDef objectives/triggers. The engine never
// knows a specific mission exists; everything here is generic
// over the data, so new missions need zero engine changes.
// ============================================================
import type { World } from '../world/World';
import type { Unit } from '../entities/Unit';
import { TILE } from '../config';
import type { MissionDef, ObjectiveDef, TriggerDef } from './types';

/** Presentation callbacks the scene supplies (toasts, overlays, hints). */
export interface MissionHost {
  onObjectiveDone(id: string): void;
  onObjectiveRevealed(id: string): void;
  onNarrative(text: string): void;
  onHint(text: string): void;
  onComplete(): void;
  onFail(reason: string): void;
}

interface TriggerState {
  fired: boolean;
}

export class MissionRunner {
  private progress = new Map<string, number>();
  private done = new Set<string>();
  private revealed = new Set<string>();
  private firedTriggers = new Set<number>();
  private unsubs: Array<() => void> = [];
  private startedAt = 0;
  private over = false;

  constructor(
    private world: World,
    readonly def: MissionDef,
    private host: MissionHost
  ) {}

  /** Call once the world exists; subscribes to events and seeds progress. */
  start(): void {
    this.startedAt = this.world.time;
    const w = this.world;
    const isPlayer = (u: Unit): boolean => u.team === 0;
    this.unsubs.push(
      w.on('select', p => { if (p.count > 0) this.bump('select', p.count); }),
      w.on('deposit', p => { if (isPlayer(p.unit)) this.bump('harvest', p.amount); }),
      w.on('building-completed', p => {
        if (p.building.team !== 0) return;
        this.bump('build', 1, p.building.typeId);
      }),
      w.on('unit-spawned', p => {
        if (isPlayer(p.unit)) this.bump('train', 1, p.unit.typeId);
      }),
      w.on('research-done', p => { if (p.team === 0) this.bump('research', 1, p.id); }),
      w.on('kill', p => { if (p.killer && p.killer.team === 0) this.bump('kill', 1); }),
      w.on('building-razed', p => {
        // pass the id so objectives with a target filter (e.g. the Coven
        // Keep) are not completed by any other raze
        if (p.building.team === 1) this.bump('raze', 1, p.building.typeId);
      })
    );
    for (const o of this.def.objectives) if (o.kind === 'survive') this.progress.set(o.id, 0);
  }

  dispose(): void {
    for (const un of this.unsubs) un();
    this.unsubs = [];
  }

  /** Objectives shown in the HUD panel, in mission order. */
  visibleObjectives(): ObjectiveDef[] {
    return this.def.objectives.filter(o => this.done.has(o.id) || this.revealed.has(o.id) || !o.hidden);
  }

  isActive(o: ObjectiveDef): boolean {
    return !this.done.has(o.id) && (this.revealed.has(o.id) || !o.hidden);
  }

  progressOf(o: ObjectiveDef): number {
    return this.progress.get(o.id) ?? 0;
  }

  isDone(id: string): boolean {
    return this.done.has(id);
  }

  /** Called every tick: survive clocks, rally polls and trigger timing. */
  update(): void {
    if (this.over) return;
    const t = this.world.time - this.startedAt;
    for (const o of this.def.objectives) {
      if (o.kind === 'survive' && !this.done.has(o.id) && this.revealedOrVisible(o)) {
        this.set(o.id, t);
      }
      if (o.kind === 'rally' && !this.done.has(o.id)) {
        const set = this.world.buildings.some(b => b.team === 0 && b.rally !== null);
        if (set) this.set(o.id, 1);
      }
    }
    this.fireTriggers(t);
    this.checkComplete();
  }

  /** GameScene hint for the panel: first active objective, or the done note. */
  activeHint(): string | null {
    for (const o of this.def.objectives) {
      if (this.isActive(o) && this.def.hints[o.id]) return this.def.hints[o.id];
    }
    return null;
  }

  // --- internals -------------------------------------------------

  private revealedOrVisible(o: ObjectiveDef): boolean {
    return this.revealed.has(o.id) || !o.hidden;
  }

  private bump(kind: string, amount: number, target?: string): void {
    for (const o of this.def.objectives) {
      if (o.kind !== kind || this.done.has(o.id)) continue;
      if (!this.revealedOrVisible(o)) continue;
      if (o.target !== undefined && target !== undefined && o.target !== target) continue;
      const want = o.count ?? 1;
      this.set(o.id, (this.progress.get(o.id) ?? 0) + amount);
      if ((this.progress.get(o.id) ?? 0) >= want) {
        this.done.add(o.id);
        this.host.onObjectiveDone(o.id);
      }
    }
  }

  private set(id: string, value: number): void {
    const o = this.def.objectives.find(x => x.id === id);
    if (!o) return;
    this.progress.set(id, value);
    if (!this.done.has(id) && value >= (o.count ?? 1)) {
      this.done.add(id);
      this.host.onObjectiveDone(o.id);
    }
  }

  private fireTriggers(t: number): void {
    this.def.triggers.forEach((tr: TriggerDef, i: number) => {
      if (this.firedTriggers.has(i)) return;
      const when = tr.when;
      const phaseOk = when.phase === undefined ||
        (when.phase === 'night') === this.world.dayNight.isNight;
      const timeOk = when.time === undefined || t >= when.time;
      const objOk = when.objective === undefined || this.done.has(when.objective);
      if (phaseOk && timeOk && objOk) {
        this.firedTriggers.add(i);
        for (const a of tr.actions) this.apply(a);
      }
    });
  }

  private apply(a: import('./types').ActionDef): void {
    switch (a.type) {
      case 'narrative': this.host.onNarrative(a.text); break;
      case 'hint': this.host.onHint(a.text); break;
      case 'reveal': {
        const o = this.def.objectives.find(x => x.id === a.objective);
        if (o && !this.revealed.has(o.id)) {
          this.revealed.add(o.id);
          this.host.onObjectiveRevealed(o.id);
        }
        break;
      }
      case 'aiPassive': this.world.aiPassiveUntil = a.passive ? Number.POSITIVE_INFINITY : 0; break;
      case 'spawn': {
        for (let i = 0; i < a.count; i++) {
          const p = this.anchor(a);
          this.world.createUnit(a.unit, a.team, p.x + (i % 2) * TILE, p.y + Math.floor(i / 2) * TILE);
        }
        break;
      }
      case 'fail': this.over = true; this.host.onFail(a.reason); break;
      case 'complete': this.over = true; this.host.onComplete(); break;
    }
  }

  private anchor(a: Extract<import('./types').ActionDef, { type: 'spawn' }>): { x: number; y: number } {
    if (a.near === 'point') return { x: (a.x ?? 32) * TILE, y: (a.y ?? 32) * TILE };
    const keep = a.near === 'playerKeep' ? this.world.playerKeep : this.world.enemyKeep;
    if (!keep) return { x: 32 * TILE, y: 32 * TILE };
    return { x: keep.x + 96, y: keep.y + 96 };
  }

  private checkComplete(): void {
    if (this.over) return;
    const primary = this.def.objectives.filter(o => !o.optional);
    if (primary.length > 0 && primary.every(o => this.done.has(o.id))) {
      this.over = true;
      this.host.onComplete();
    }
  }
}