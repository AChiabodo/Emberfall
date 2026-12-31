// ============================================================
// Economy layer: keeps the worker curve on target, sends idle
// workers to gold, and re-dispatches builders onto any stalled
// site. Worker identity comes from the harvest tag (Unit.isWorker),
// never a literal id; the trainable worker id is found via that tag.
// ============================================================
import { unitDef, AI_TUNING } from '../../../data';
import type { AIContext, AILayer } from '../types';

export class EconomyLayer implements AILayer {
  readonly id = 'economy';

  update(ctx: AIContext): void {
    const w = ctx.world;
    const t = ctx.time;

    // --- worker training up to min(cap, scaled faction curve), incl. queued ---
    const cap = Math.min(ctx.difficulty.workerCap,
      Math.ceil(ctx.profile.workerTarget(t) * ctx.difficulty.workerTargetScale));
    const queuedWorkers = ctx.completed()
      .reduce((n, b) => n + b.queue.filter(q => unitDef(q).tags.includes('harvest')).length, 0);
    if (ctx.workers().length + queuedWorkers < cap) {
      const host = ctx.completed()
        .find(b => b.def.trains.some(id => unitDef(id).tags.includes('harvest')));
      const wid = host?.def.trains.find(id => unitDef(id).tags.includes('harvest'));
      if (host && wid && ctx.canAfford(unitDef(wid).cost)) ctx.queueUnit(host, wid);
    }

    const sites = ctx.sites();

    // --- idle, unloaded workers -> nearest gold mine, never off a rising site ---
    for (const wk of ctx.workers()) {
      if (wk.state !== 'idle' || wk.carry !== 0 || wk.harvestPhase !== 'idle') continue;
      if (sites.some(s => Math.hypot(wk.x - s.x, wk.y - s.y) < AI_TUNING.workerSiteRadius)) continue;
      const mine = w.nearestGoldMine(wk);
      if (mine) w.commandHarvest([wk], mine.x, mine.y);
    }

    // --- re-dispatch builders onto stalled sites unless workers are already marching there ---
    const workers = ctx.workers();
    for (const s of sites) {
      if (s.buildersHere > 0) continue;
      const enRoute = workers.some(wk =>
        wk.state === 'move' && wk.moveTarget !== null &&
        Math.hypot(wk.moveTarget.x - s.x, wk.moveTarget.y - s.y) < AI_TUNING.workerSiteRadius);
      if (!enRoute) ctx.assignBuilders(s);
    }
  }
}