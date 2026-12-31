// ============================================================
// Military layer: defends the base, gathers idle troops to a rally
// point, commits waves on a cooldown, regroups a beaten army and
// (aggressive style) splits off a harass squad after workers.
// All orders are public World commands; targeting reads enemies().
// ============================================================
import { WORLD_W, WORLD_H } from '../../../config';
import type { Entity } from '../../../entities/Entity';
import { Unit } from '../../../entities/Unit';
import { AI_TUNING } from '../../../data';
import type { AIContext, AILayer } from '../types';

const dist = (a: { x: number; y: number }, b: { x: number; y: number }): number =>
  Math.hypot(a.x - b.x, a.y - b.y);

export class MilitaryLayer implements AILayer {
  readonly id = 'military';

  update(ctx: AIContext): void {
    const w = ctx.world;
    const t = ctx.time;
    const mil = ctx.military();
    if (mil.length === 0) return;
    const anchor = ctx.anchor();

    this.gather(ctx, mil, anchor, t);
    // scripted/faction holds (world.aiPassiveUntil / faction ai.passiveUntil)
    // suppress every attack order, reactive defence included; economy, build,
    // research and training still run. firstWaveDelay only paces waves.
    if (t >= ctx.holdUntil()) this.defend(ctx, mil, anchor, t);
    this.wave(ctx, mil, anchor, t);
    this.retreatOrRegroup(ctx, mil, anchor, t);
    this.harass(ctx, mil, anchor, t);
  }

  /** send the army at the nearest hostile unit near any own building */
  private defend(ctx: AIContext, mil: Unit[], anchor: { x: number; y: number }, t: number): void {
    let threat: Entity | null = null;
    let bd = Infinity;
    const own = ctx.completed();
    for (const e of ctx.enemies()) {
      if (e.kind !== 'unit') continue;
      const nearBase = own.some(b => dist(e, b) <= ctx.behaviour.defenceRadius);
      if (!nearBase) continue;
      const d = dist(e, anchor);
      if (d < bd) { bd = d; threat = e; }
    }
    if (threat && t - ctx.memory.lastDefenceAt >= ctx.behaviour.defenceCooldown) {
      ctx.world.commandAttackMove(mil, threat.x, threat.y);
      ctx.memory.lastDefenceAt = t;
    }
  }

  /** park idle non-support troops at a rally point toward map centre */
  private gather(ctx: AIContext, mil: Unit[], anchor: { x: number; y: number }, t: number): void {
    if (t >= ctx.waveGateAt() && mil.length >= ctx.wavePop()) return; // ready to wave: don't park
    const dx = WORLD_W / 2 - anchor.x, dy = WORLD_H / 2 - anchor.y;
    const len = Math.hypot(dx, dy) || 1;
    const rx = anchor.x + (dx / len) * AI_TUNING.rallyDistance;
    const ry = anchor.y + (dy / len) * AI_TUNING.rallyDistance;
    const liveIds = new Set(mil.map(u => u.id));
    for (const id of ctx.memory.lastGather.keys()) {
      if (!liveIds.has(id)) ctx.memory.lastGather.delete(id);
    }
    for (const u of mil) {
      if (u.def.tags.includes('support') || u.state !== 'idle') continue;
      if (dist(u, { x: rx, y: ry }) <= 48) continue;
      const last = ctx.memory.lastGather.get(u.id) ?? -Infinity;
      if (t - last < AI_TUNING.gatherOrderInterval) continue;
      ctx.memory.lastGather.set(u.id, t);
      ctx.world.commandMove([u], rx, ry);
    }
  }

  /** commit the whole army at the nearest hostile building (else unit) */
  private wave(ctx: AIContext, mil: Unit[], anchor: { x: number; y: number }, t: number): void {
    if (ctx.memory.lastDefenceAt === t) return;
    if (t < ctx.waveGateAt() || t < ctx.memory.regroupUntil ||
      t - ctx.memory.lastWaveAt < ctx.waveCooldown() || mil.length < ctx.wavePop()) return;
    const target = this.nearestTarget(ctx, anchor, true);
    ctx.world.commandAttackMove(mil, target.x, target.y);
    ctx.memory.lastWaveAt = t;
  }

  /** a beaten army away from home walks back and waits before waving again */
  private retreatOrRegroup(ctx: AIContext, mil: Unit[], anchor: { x: number; y: number }, t: number): void {
    if (ctx.memory.lastDefenceAt === t) return;
    const away = mil.filter(u =>
      !u.def.tags.includes('support') &&
      (u.state === 'attack' || u.state === 'attackmove') &&
      dist(u, anchor) > ctx.behaviour.defenceRadius);
    if (away.length === 0) return;
    const avg = away.reduce((s, u) => s + u.hp / u.maxHp, 0) / away.length;
    if (avg < ctx.behaviour.retreatHpFrac) {
      const trailingSupport = mil.filter(u =>
        u.def.tags.includes('support') && dist(u, anchor) > ctx.behaviour.defenceRadius);
      ctx.world.commandMove([...away, ...trailingSupport], anchor.x, anchor.y);
      ctx.memory.regroupUntil = t + ctx.behaviour.retreatRegroup;
    }
  }

  /** aggressive style: peel a squad off to hunt harvesters */
  private harass(ctx: AIContext, mil: Unit[], anchor: { x: number; y: number }, t: number): void {
    const size = ctx.behaviour.harassSquadSize;
    if (size <= 0 || t < ctx.waveGateAt() || t < ctx.memory.regroupUntil ||
      t - ctx.memory.lastHarassAt < ctx.behaviour.harassCooldown ||
      mil.length < ctx.wavePop() + size) return;
    // never peel support casters off as raiders
    const squadPool = mil.filter(u => !u.def.tags.includes('support'));
    if (squadPool.length < size) return;
    let target: { x: number; y: number } | null = null;
    let bd = Infinity;
    for (const e of ctx.enemies()) {
      if (!(e instanceof Unit) || !e.def.tags.includes('harvest')) continue;
      const d = dist(e, anchor);
      if (d < bd) { bd = d; target = { x: e.x, y: e.y }; }
    }
    if (!target) target = this.nearestTarget(ctx, anchor, false);
    const squad = squadPool.slice()
      .sort((a, b) => dist(a, anchor) - dist(b, anchor))
      .slice(0, size);
    ctx.world.commandAttackMove(squad, target.x, target.y);
    ctx.memory.lastHarassAt = t;
  }

  /** nearest hostile building (buildingsFirst) or unit to a point */
  private nearestTarget(ctx: AIContext, from: { x: number; y: number }, buildingsFirst: boolean): { x: number; y: number } {
    let best: { x: number; y: number } | null = null;
    let bd = Infinity;
    const wantBuilding = buildingsFirst;
    for (const e of ctx.enemies()) {
      const isB = e.kind === 'building';
      if (isB !== wantBuilding) continue;
      const d = dist(e, from);
      if (d < bd) { bd = d; best = { x: e.x, y: e.y }; }
    }
    if (best) return best;
    // fallback: any hostile, then map centre
    for (const e of ctx.enemies()) {
      const d = dist(e, from);
      if (d < bd) { bd = d; best = { x: e.x, y: e.y }; }
    }
    return best ?? { x: WORLD_W / 2, y: WORLD_H / 2 };
  }
}