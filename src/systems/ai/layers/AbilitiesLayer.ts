// ============================================================
// Abilities layer: fires point blasts at the position whose radius
// circle covers the most hostiles, and self-casts buffs when enemies
// are close. Unit-mode abilities (mend) autocast via World.autoCast and
// are skipped here. Ownership is enforced by World.castAbility: a
// unit only casts ids listed on its def, so no error-driven casts.
// ============================================================
import { abilityDef, AI_TUNING, type AbilityDef } from '../../../data';
import type { Unit } from '../../../entities/Unit';
import type { AIContext, AILayer } from '../types';

const dist = (a: { x: number; y: number }, b: { x: number; y: number }): number =>
  Math.hypot(a.x - b.x, a.y - b.y);

export class AbilitiesLayer implements AILayer {
  readonly id = 'abilities';

  update(ctx: AIContext): void {
    if (ctx.time < ctx.holdUntil()) return;
    // collect hostile units once per tick instead of per candidate
    const foes = ctx.enemies().filter((e): e is Unit => e.kind === 'unit');
    for (const u of ctx.military()) {
      for (const id of u.def.abilities) {
        const ab = abilityDef(id);
        if ((u.abilityCooldowns[id] ?? 0) > 0) continue;
        if (ab.mode === 'point') this.castPoint(ctx, u, id, ab, foes);
        else if (ab.mode === 'self') this.castSelf(ctx, u, id, foes);
        // unit-mode (mend) autocasts via World.autoCast — skip
      }
    }
  }

  private castPoint(ctx: AIContext, u: Unit, id: string, ab: AbilityDef, foes: Unit[]): void {
    const reach = ab.castRange ?? 0;
    const radius = ab.radius ?? 0;
    let best: { x: number; y: number } | null = null;
    let bestCount = 0;
    for (const h of foes) {
      if (dist(h, u) > reach) continue;
      let count = 0;
      for (const e of foes) {
        if (dist(e, h) <= radius) count++;
      }
      if (count > bestCount) { bestCount = count; best = { x: h.x, y: h.y }; }
    }
    if (best && bestCount >= AI_TUNING.abilityMinTargets) ctx.cast(u, id, best.x, best.y);
  }

  private castSelf(ctx: AIContext, u: Unit, id: string, foes: Unit[]): void {
    let near = 0;
    for (const e of foes) {
      if (dist(e, u) <= AI_TUNING.selfCastRadius) near++;
    }
    if (near >= AI_TUNING.selfCastEnemies) ctx.cast(u, id, u.x, u.y);
  }
}