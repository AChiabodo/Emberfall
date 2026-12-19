import { Team, WORLD_W, WORLD_H } from '../config';
import type { World } from '../world/World';
import { buildingDef, unitDef, factionDef } from '../data';
import { mulberry32 } from '../utils/rng';

/**
 * Enemy commander. Reads the faction's AI profile: worker curve,
 * build order, unit mix by role, night raid unit, hero timing and
 * research priority — so new faction content works without edits.
 * Deliberately imperfect but adaptive.
 */
export class AIController {
  private world: World;
  private readonly team: Team;
  private decisionTimer = 1;
  private waveCooldown = 25;
  private readonly rng: () => number;

  constructor(world: World, team: Team = Team.Enemy) {
    this.world = world;
    this.team = team;
    this.rng = mulberry32(world.seed ^ 0x5f3759df);
  }

  private get ai() { return factionDef(this.world.factionOf(this.team)).ai; }
  private get factionId(): string { return this.world.factionOf(this.team); }

  update(dt: number): void {
    if (this.world.winner !== null) return;
    this.decisionTimer -= dt;
    this.waveCooldown -= dt;
    if (this.decisionTimer <= 0) {
      this.decisionTimer = 1.3;
      this.decide();
    }
  }

  /** Place a building and march the two nearest workers to the site so the
   *  construction actually progresses (buildings need workers on site). */
  private raise(typeId: string, x: number, y: number): void {
    const b = this.world.placeBuilding(typeId, x, y, this.team);
    if (typeof b === 'string') return;
    const ws = this.world.units
      .filter(u => u.alive && u.team === this.team && u.isWorker && u.state !== 'attack')
      .sort((a, c) =>
        Math.hypot(a.x - b.x, a.y - b.y) - Math.hypot(c.x - b.x, c.y - b.y))
      .slice(0, 2);
    this.world.commandMove(ws, b.x, b.y);
  }

  private decide(): void {
    const w = this.world;
    const ai = this.ai;
    const mine = w.unitsOf(this.team);
    const workers = mine.filter(u => u.isWorker);
    const military = mine.filter(u => !u.isWorker);
    const blds = w.buildingsOf(this.team);
    const keepId = factionDef(this.factionId).keepId;
    const keeps = blds.filter(b => b.typeId === keepId && !b.underConstruction);
    const gold = w.gold[this.team];
    const moon = w.moon[this.team];
    const t = w.time;

    // Rebuild the Keep if it was lost
    if (keeps.length === 0) {
      if (workers.length > 0 && gold >= buildingDef(keepId).cost.gold) {
        const spot = w.findFreeSpotNear(keepId, workers[0].x, workers[0].y);
        if (spot) this.raise(keepId, spot.x, spot.y);
      }
      return;
    }
    const keep = keeps[0];

    // Economy — account for already-queued units so we don't overspend
    const workerTarget = ai.workerTarget(t);
    const queuedWorkers = keep.queue.filter(q => q === 'worker').length;
    if (workers.length + queuedWorkers < workerTarget &&
      gold >= unitDef('worker').cost.gold + 40) {
      w.queueUnit(keep, 'worker');
    }

    // Idle workers → nearest gold mine, but never off a construction site:
    // a builder pulled mid-site freezes the site at zero builders
    const sites = blds.filter(b => b.underConstruction);
    for (const wk of workers) {
      if (wk.state !== 'idle' || wk.carry !== 0 || wk.harvestPhase !== 'idle') continue;
      if (sites.some(s => Math.hypot(wk.x - s.x, wk.y - s.y) < 96)) continue;
      const mineTile = w.nearestGoldMine(wk);
      if (mineTile) w.commandHarvest([wk], mineTile.x, mineTile.y);
    }

    // Re-dispatch builders onto stalled sites: workers pulled away for any
    // reason must not leave a site frozen at zero builders forever
    for (const b of blds) {
      if (!b.underConstruction || b.buildersHere > 0) continue;
      const ws = workers
        .filter(u => u.state !== 'attack')
        .sort((a, c) =>
          Math.hypot(a.x - b.x, a.y - b.y) - Math.hypot(c.x - b.x, c.y - b.y))
        .slice(0, 2);
      if (ws.length) w.commandMove(ws, b.x, b.y);
    }

    // Infrastructure from the build order (one raise per decision)
    for (const entry of ai.buildOrder) {
      const have = blds.filter(b => b.typeId === entry.id).length;
      if (have >= entry.count || t < entry.atTime) continue;
      if (gold < buildingDef(entry.id).cost.gold + entry.reserve) continue;
      const spot = w.findFreeSpotNear(entry.id, keep.x, keep.y);
      if (spot) this.raise(entry.id, spot.x, spot.y);
      break;
    }

    // Research from the profile priority list
    for (const upId of ai.researchOrder) {
      if (w.hasUpgrade(this.team, upId)) continue;
      const host = blds.find(b => !b.underConstruction &&
        buildingDef(b.typeId).researches.includes(upId));
      if (host && w.startResearch(host, upId) === null) break;
    }

    // scripted missions can extend the hold via world.aiPassiveUntil
    if (t < Math.max(ai.passiveUntil, this.world.aiPassiveUntil)) return;

    // Army production: queue whatever the profile's mix prefers, from any
    // completed building that trains it
    const armyCap = Math.min(18, 5 + Math.floor(t / 25));
    if (military.length + this.queuedMilitary() < armyCap) {
      const pick = this.preferredUnit();
      if (pick) {
        const host = blds.find(b => !b.underConstruction &&
          buildingDef(b.typeId).trains.includes(pick));
        if (host) w.queueUnit(host, pick);
      }
    }

    // Night raids — the unique twist, used by the AI too
    const raid = ai.raidUnit;
    if (raid && w.dayNight.isNight) {
      const raidDef = unitDef(raid);
      const queued = this.queuedOf(raid);
      const owned = mine.filter(u => u.typeId === raid).length;
      if (queued + owned < 4 &&
        gold >= raidDef.cost.gold && moon >= raidDef.cost.moon + ai.raidMoonReserve) {
        const host = blds.find(b => !b.underConstruction &&
          buildingDef(b.typeId).trains.includes(raid));
        if (host) w.queueUnit(host, raid);
      }
    }

    // Hero
    const heroId = ai.heroUnit;
    if (heroId && w.countUnits(this.team, heroId) === 0 &&
      this.queuedOf(heroId) === 0 && t > ai.heroAfter &&
      gold >= unitDef(heroId).cost.gold + 150) {
      const host = blds.find(b => !b.underConstruction &&
        buildingDef(b.typeId).trains.includes(heroId));
      if (host) w.queueUnit(host, heroId);
    }

    // Attack waves
    if (this.waveCooldown <= 0 && military.length >= this.waveSize()) {
      const target = this.nearestPlayerTarget();
      if (target) {
        w.commandAttackMove(military, target.x, target.y);
        this.waveCooldown = 40;
      }
    }

    // Point-target abilities on clusters (e.g. Twilight Nova)
    for (const hero of military) {
      for (const ab of hero.def.abilities) {
        if ((hero.abilityCooldowns[ab] ?? 0) > 0) continue;
        let nearby = 0;
        for (const u of w.unitsOf(this.otherTeam())) {
          if (Math.hypot(hero.x - u.x, hero.y - u.y) <= 110) nearby++;
        }
        if (nearby >= 2) w.castAbility(hero, ab, hero.x, hero.y);
      }
    }
  }

  private otherTeam(): Team { return this.team === Team.Player ? Team.Enemy : Team.Player; }

  private queuedOf(id: string): number {
    return this.world.buildingsOf(this.team).reduce((n, b) => n + b.queue.filter(q => q === id).length, 0);
  }

  private queuedMilitary(): number {
    let n = 0;
    for (const b of this.world.buildingsOf(this.team)) {
      for (const q of b.queue) if (!unitDef(q).tags.includes('harvest')) n++;
    }
    return n;
  }

  /** Weighted-random mix entry this faction can currently train, so the
   *  roster rotates instead of always spamming the heaviest unit. */
  private preferredUnit(): string | null {
    const w = this.world;
    const trainable = w.buildingsOf(this.team)
      .filter(b => !b.underConstruction)
      .flatMap(b => buildingDef(b.typeId).trains)
      .filter(id => {
        const d = unitDef(id);
        return !d.tags.includes('harvest') && !d.tags.includes('hero') &&
          (!d.nightOnly || w.dayNight.isNight);
      });
    const matchOf = (entry: { id: string }): string | undefined =>
      trainable.find(id => id === entry.id || unitDef(id).tags.includes(entry.id));
    let total = 0;
    for (const entry of this.ai.unitMix) if (matchOf(entry)) total += entry.weight;
    if (total <= 0) return null;
    let roll = this.rng() * total;
    for (const entry of this.ai.unitMix) {
      const pick = matchOf(entry);
      if (!pick) continue;
      roll -= entry.weight;
      if (roll <= 0) return pick;
    }
    return null;
  }

  private waveSize(): number {
    return Math.min(12, Math.round((5 + Math.floor(this.world.time / 60)) * this.ai.aggression));
  }

  private nearestPlayerTarget(): { x: number; y: number } | null {
    const w = this.world;
    let best: { x: number; y: number } | null = null;
    let bd = Infinity;
    const src = this.enemyAnchor();
    for (const b of w.buildingsOf(this.otherTeam())) {
      const d = Math.hypot(b.x - src.x, b.y - src.y);
      if (d < bd) { bd = d; best = { x: b.x, y: b.y }; }
    }
    for (const u of w.unitsOf(this.otherTeam())) {
      const d = Math.hypot(u.x - src.x, u.y - src.y);
      if (d < bd) { bd = d; best = { x: u.x, y: u.y }; }
    }
    return best ?? { x: WORLD_W / 2, y: WORLD_H / 2 };
  }

  private enemyAnchor(): { x: number; y: number } {
    const keep = this.world.buildingsOf(this.team).find(b => b.typeId === factionDef(this.factionId).keepId);
    return keep ?? { x: WORLD_W - 100, y: 100 };
  }
}