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

    // --- idle, unloaded workers -> balance between gold mines and forests (wood) ---
    const workers = ctx.workers();
    let woodHarvesters = workers.filter(wk => wk.carryKind === 'wood' &&
      (wk.state === 'harvest' || wk.harvestPhase !== 'idle')).length;
    const goldHarvesters = workers.filter(wk => wk.carryKind === 'gold' &&
      (wk.state === 'harvest' || wk.harvestPhase !== 'idle')).length;
    // Ash relies heavily on wood (~40%); Coven stays leaner (~30%) unless wood is low
    const wantWoodFrac = ctx.world.wood[ctx.team] < 120 ? 0.55
      : ctx.faction === 'ash' ? 0.4 : 0.3;

    for (const wk of workers) {
      if (wk.state !== 'idle' || wk.carry !== 0 || wk.harvestPhase !== 'idle') continue;
      if (sites.some(s => Math.hypot(wk.x - s.x, wk.y - s.y) < AI_TUNING.workerSiteRadius)) continue;
      const total = woodHarvesters + goldHarvesters;
      const pickWood = total > 0 ? (woodHarvesters / total < wantWoodFrac) : false;
      if (pickWood) {
        const tree = w.nearestTree(wk);
        if (tree) {
          w.commandHarvest([wk], tree.x, tree.y);
          woodHarvesters++;
          continue;
        }
      }
      const mine = w.nearestGoldMine(wk);
      if (mine) w.commandHarvest([wk], mine.x, mine.y);
    }

    // --- re-dispatch builders onto stalled sites unless workers are already marching there ---
    for (const s of sites) {
      if (s.buildersHere > 0) continue;
      const enRoute = workers.some(wk =>
        wk.state === 'move' && wk.moveTarget !== null &&
        Math.hypot(wk.moveTarget.x - s.x, wk.moveTarget.y - s.y) < AI_TUNING.workerSiteRadius);
      if (!enRoute) ctx.assignBuilders(s);
    }
  }
}