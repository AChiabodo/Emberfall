// ============================================================
// Research layer: starts the first not-yet-owned upgrade from the
// faction's priority list whose host is complete and affordable.
// Moon and gold reserves stop research from starving the army and
// the build order — moon is the army's money on a moon economy.
// ============================================================
import { upgradeDef } from '../../../data';
import type { AIContext, AILayer } from '../types';

export class ResearchLayer implements AILayer {
  readonly id = 'research';

  update(ctx: AIContext): void {
    for (const upId of ctx.profile.researchOrder) {
      if (ctx.world.hasUpgrade(ctx.team, upId)) continue;
      const host = ctx.completed().find(b => b.def.researches.includes(upId) && !b.research);
      if (!host) continue;
      const def = upgradeDef(upId);
      if (def.requires?.some(r => !ctx.world.requirementMet(ctx.team, r))) continue;
      if (!ctx.canAfford(def.cost, ctx.difficulty.techGoldReserve, ctx.difficulty.moonReserve)) continue;
      ctx.world.startResearch(host, upId);
      break; // one research started per tick
    }
  }
}