// ============================================================
// Production layer: spends gold AND moon on the army (moon is the
// Coven army's money — affordability is checked against both),
// buys the hero past its reserve, and keeps night raiders in the
// profile's count. The weighted unit mix rotates the roster so the
// AI does not spam one heavy unit.
// ============================================================
import { unitDef } from '../../../data';
import type { Building } from '../../../entities/Building';
import type { AIContext, AILayer } from '../types';

export class ProductionLayer implements AILayer {
  readonly id = 'production';

  update(ctx: AIContext): void {
    const w = ctx.world;
    const t = ctx.time;
    const completed = ctx.completed();
    const queuedOf = (id: string): number =>
      ctx.buildings().reduce((n, b) => n + b.queue.filter(q => q === id).length, 0);
    const queuedNonWorker = (): number =>
      ctx.buildings().reduce(
        (n, b) => n + b.queue.filter(q => !unitDef(q).tags.includes('harvest')).length, 0);

    // --- army: fill up to the difficulty army cap from the weighted mix ---
    if (ctx.military().length + queuedNonWorker() < ctx.armyCap()) {
      const pick = this.pickArmyUnit(ctx, completed);
      if (pick) {
        const hosts = completed.filter(b => b.def.trains.includes(pick));
        if (hosts.length) {
          const host = hosts.reduce((a, b) => (a.queue.length <= b.queue.length ? a : b));
          ctx.queueUnit(host, pick);
        }
      }
    }

    // --- hero: past heroAfter, none owned/queued, past the hero reserve ---
    const heroId = ctx.profile.heroUnit;
    if (heroId && (!w.rules.units || w.rules.units.includes(heroId))) {
      const heroDef = unitDef(heroId);
      if (t > ctx.profile.heroAfter &&
        w.countUnits(ctx.team, heroId) + queuedOf(heroId) === 0 &&
        ctx.canAfford(heroDef.cost, ctx.profile.heroReserve, 0)) {
        const host = completed.find(b => b.def.trains.includes(heroId));
        if (host) ctx.queueUnit(host, heroId);
      }
    }

    // --- night raid: keep raidCount (x behaviour weight) shades in reserve ---
    const raidId = ctx.profile.raidUnit;
    if (raidId && w.dayNight.isNight && (!w.rules.units || w.rules.units.includes(raidId))) {
      const raidDef = unitDef(raidId);
      const want = Math.max(1, Math.round(ctx.profile.raidCount * ctx.behaviour.raidWeightMul));
      if (w.countUnits(ctx.team, raidId) + queuedOf(raidId) < want &&
        w.gold[ctx.team] >= raidDef.cost.gold &&
        w.wood[ctx.team] >= raidDef.cost.wood &&
        w.moon[ctx.team] >= raidDef.cost.moon + ctx.profile.raidMoonReserve) {
        const host = completed.find(b => b.def.trains.includes(raidId));
        if (host) ctx.queueUnit(host, raidId);
      }
    }
  }

  /**
   * Weighted-random mix entry from all unlocked trainable units. Saving for
   * an expensive roll prevents cheap units from starving siege/elite units;
   * a tiny army (<2) falls back to anything affordable right now.
   */
  private pickArmyUnit(ctx: AIContext, completed: Building[]): string | null {
    const night = ctx.world.dayNight.isNight;
    const unlocked = new Set<string>();
    const affordable = new Set<string>();
    for (const b of completed) {
      for (const id of b.def.trains) {
        const d = unitDef(id);
        if (d.tags.includes('harvest') || d.tags.includes('hero')) continue;
        if (d.nightOnly && !night) continue;
        if (d.requires?.some(r => !ctx.world.requirementMet(ctx.team, r))) continue;
        if (ctx.world.rules.units && !ctx.world.rules.units.includes(id)) continue;
        unlocked.add(id);
        if (ctx.canAfford(d.cost)) affordable.add(id); // moon counts as army money
      }
    }
    if (affordable.size === 0) return null;
    const pool = ctx.military().length >= 2 ? unlocked : affordable;
    const matchOf = (entryId: string): string | undefined => {
      for (const id of pool) {
        if (id === entryId || unitDef(id).tags.includes(entryId)) return id;
      }
      return undefined;
    };
    const entries = ctx.profile.unitMix
      .map(e => ({ weight: e.weight, id: matchOf(e.id) }))
      .filter(e => e.id !== undefined);
    let total = 0;
    for (const e of entries) total += e.weight;
    if (total <= 0) return null;
    let roll = ctx.rng() * total;
    let picked = entries[entries.length - 1].id as string;
    for (const e of entries) {
      roll -= e.weight;
      if (roll <= 0) { picked = e.id as string; break; }
    }
    const pickedDef = unitDef(picked);
    if (affordable.has(picked)) return picked;
    // Save up only when gold is the bottleneck; never stall waiting on wood or daytime moonstone.
    if (pickedDef.cost.moon > ctx.world.moon[ctx.team] || pickedDef.cost.wood > ctx.world.wood[ctx.team]) {
      const fallback = entries.find(e => affordable.has(e.id as string));
      return fallback ? (fallback.id as string) : null;
    }
    return null;
  }
}