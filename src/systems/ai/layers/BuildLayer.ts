// ============================================================
// Build layer: rebuilds a lost Keep first, then walks the faction
// build order, raising at most one building per tick past its time
// gate and scaled reserve. Reserves keep the war chest alive.
// ============================================================
import { buildingDef, factionDef } from '../../../data';
import type { AIContext, AILayer } from '../types';

export class BuildLayer implements AILayer {
  readonly id = 'build';

  update(ctx: AIContext): void {
    const t = ctx.time;
    const workers = ctx.workers();
    const keepId = factionDef(ctx.faction).keepId;

    // a lost Keep ends the economy: rebuild it before anything else (one site
    // at a time — a rising Keep already in progress is not a lost Keep)
    if (ctx.keeps().length === 0) {
      const rising = ctx.sites().some(b => b.typeId === keepId);
      if (!rising && workers.length > 0 && ctx.canAfford(buildingDef(keepId).cost)) {
        ctx.raise(keepId, workers[0].x, workers[0].y);
      }
      return;
    }

    if (workers.length === 0) return;
    for (const entry of ctx.profile.buildOrder) {
      const have = ctx.buildings().filter(b => b.typeId === entry.id).length;
      if (have >= entry.count) continue;
      if (t < entry.atTime * ctx.difficulty.buildTimeScale) continue;
      if (!ctx.canAfford(buildingDef(entry.id).cost,
        entry.reserve * ctx.difficulty.buildReserveScale, 0)) continue;
      const a = ctx.anchor();
      if (ctx.raise(entry.id, a.x, a.y)) break; // one raise per tick; skip blocked entries
    }
  }
}