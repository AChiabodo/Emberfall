import { Team, UnitType, BuildingType, UNIT_DEFS, BUILDING_DEFS, WORLD_W, WORLD_H } from '../config';
import type { World } from '../world/World';

/**
 * Enemy commander. Deliberately imperfect but adaptive:
 *  - keeps a worker economy running, rebuilds its Keep if razed
 *  - tiers into Barracks → Range → Watchtowers
 *  - sends attack waves that grow over time
 *  - exploits the unique twist: raids with Nightshades after nightfall
 *  - fires the hero's Twilight Nova on clustered enemies
 */
export class AIController {
  private world: World;
  private readonly team = Team.Enemy;
  private decisionTimer = 1;
  private waveCooldown = 25;

  constructor(world: World) {
    this.world = world;
  }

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
  private raise(type: BuildingType, x: number, y: number): void {
    const b = this.world.placeBuilding(type, x, y, this.team);
    if (typeof b === 'string') return;
    const ws = this.world.units
      .filter(u => u.alive && u.team === this.team && u.def.harvest && u.state !== 'attack')
      .sort((a, c) =>
        Math.hypot(a.x - b.x, a.y - b.y) - Math.hypot(c.x - b.x, c.y - b.y))
      .slice(0, 2);
    this.world.commandMove(ws, b.x, b.y);
  }

  private decide(): void {
    const w = this.world;
    const mine = w.unitsOf(this.team);
    const workers = mine.filter(u => u.def.harvest);
    const military = mine.filter(u => !u.def.harvest);
    const blds = w.buildingsOf(this.team);
    const keeps = blds.filter(b => b.type === BuildingType.Keep && !b.underConstruction);
    const gold = w.gold[this.team];
    const moon = w.moon[this.team];
    const t = w.time;

    // Rebuild the Keep if it was lost
    if (keeps.length === 0) {
      if (workers.length > 0 && gold >= BUILDING_DEFS[BuildingType.Keep].costGold) {
        const spot = w.findFreeSpotNear(BuildingType.Keep, workers[0].x, workers[0].y);
        if (spot) this.raise(BuildingType.Keep, spot.x, spot.y);
      }
      return;
    }
    const keep = keeps[0];

    // Economy — account for already-queued units so we don't overspend
    const workerTarget = Math.min(10, 5 + Math.floor(t / 45));
    const queuedWorkers = keep.queue.filter(q => q === UnitType.Worker).length;
    if (workers.length + queuedWorkers < workerTarget &&
      gold >= UNIT_DEFS[UnitType.Worker].costGold + 40) {
      w.queueUnit(keep, UnitType.Worker);
    }

    // Idle workers → nearest gold mine
    for (const wk of workers) {
      if (wk.state === 'idle' && wk.carry === 0 && wk.harvestPhase === 'idle') {
        const mineTile = w.nearestGoldMine(wk);
        if (mineTile) w.commandHarvest([wk], mineTile.x, mineTile.y);
      }
    }

    // Infrastructure (one new building per decision, with a gold reserve)
    const hasBarracks = blds.some(b => b.type === BuildingType.Barracks);
    const hasRange = blds.some(b => b.type === BuildingType.Range);
    const towerCount = blds.filter(b => b.type === BuildingType.Tower).length;
    if (!hasBarracks && t > 25 && gold >= BUILDING_DEFS[BuildingType.Barracks].costGold + 120) {
      const spot = w.findFreeSpotNear(BuildingType.Barracks, keep.x, keep.y);
      if (spot) this.raise(BuildingType.Barracks, spot.x, spot.y);
    } else if (!hasRange && t > 70 && gold >= BUILDING_DEFS[BuildingType.Range].costGold + 120) {
      const spot = w.findFreeSpotNear(BuildingType.Range, keep.x, keep.y);
      if (spot) this.raise(BuildingType.Range, spot.x, spot.y);
    } else if (towerCount < 2 && t > 110 && gold >= BUILDING_DEFS[BuildingType.Tower].costGold + 200) {
      const spot = w.findFreeSpotNear(BuildingType.Tower, keep.x, keep.y);
      if (spot) this.raise(BuildingType.Tower, spot.x, spot.y);
    }

    // Army production (queue-aware)
    const armyCap = Math.min(18, 5 + Math.floor(t / 25));
    const barracks = blds.find(b => b.type === BuildingType.Barracks && !b.underConstruction);
    if (barracks && military.length + barracks.queue.length < armyCap) {
      w.queueUnit(barracks, UnitType.Guard);
    }
    const range = blds.find(b => b.type === BuildingType.Range && !b.underConstruction);
    if (range && military.length + range.queue.length < armyCap &&
      gold >= UNIT_DEFS[UnitType.Archer].costGold + 60) {
      w.queueUnit(range, UnitType.Archer);
    }

    // Night raids — the unique twist, used by the AI too
    const nightshades = military.filter(u => u.type === UnitType.NightShade).length +
      keep.queue.filter(q => q === UnitType.NightShade).length;
    if (w.dayNight.isNight && nightshades < 4 &&
      gold >= UNIT_DEFS[UnitType.NightShade].costGold &&
      moon >= UNIT_DEFS[UnitType.NightShade].costMoon) {
      w.queueUnit(keep, UnitType.NightShade);
    }

    // Hero
    const queuedHero = keep.queue.filter(q => q === UnitType.Hero).length;
    if (queuedHero === 0 && w.countUnits(this.team, UnitType.Hero) === 0 && t > 130 &&
      gold >= UNIT_DEFS[UnitType.Hero].costGold + 150) {
      w.queueUnit(keep, UnitType.Hero);
    }

    // Attack waves
    if (this.waveCooldown <= 0 && military.length >= this.waveSize()) {
      const target = this.nearestPlayerTarget();
      if (target) {
        w.commandAttackMove(military, target.x, target.y);
        this.waveCooldown = 40;
      }
    }

    // Hero ability on clusters
    const hero = military.find(u => u.type === UnitType.Hero);
    if (hero && hero.novaCooldown <= 0) {
      let nearby = 0;
      for (const u of w.unitsOf(Team.Player)) {
        if (Math.hypot(hero.x - u.x, hero.y - u.y) <= 110) nearby++;
      }
      if (nearby >= 2) w.castNova(hero, hero.x, hero.y);
    }
  }

  private waveSize(): number {
    return Math.min(12, 5 + Math.floor(this.world.time / 60));
  }

  private nearestPlayerTarget(): { x: number; y: number } | null {
    const w = this.world;
    let best: { x: number; y: number } | null = null;
    let bd = Infinity;
    const src = w.enemyKeep ?? { x: WORLD_W - 100, y: 100 };
    for (const b of w.buildingsOf(Team.Player)) {
      const d = Math.hypot(b.x - src.x, b.y - src.y);
      if (d < bd) { bd = d; best = { x: b.x, y: b.y }; }
    }
    for (const u of w.unitsOf(Team.Player)) {
      const d = Math.hypot(u.x - src.x, u.y - src.y);
      if (d < bd) { bd = d; best = { x: u.x, y: u.y }; }
    }
    return best ?? { x: WORLD_W / 2, y: WORLD_H / 2 };
  }
}